// Firebase Cloud Messaging & Web Push Utilities
import { getFirebaseApp, isFirebaseConfigured } from "./config";

export interface PushNotificationPayload {
  title: string;
  body: string;
  icon?: string;
  tag?: string;
  data?: Record<string, unknown>;
  url?: string;
}

// Play an instant pleasant UI chime using Web Audio API (zero audio file dependencies)
export function playNotificationChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const playTone = (freq: number, startTime: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime + startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startTime);
      osc.stop(ctx.currentTime + startTime + duration);
    };

    // Pleasant double harmonic chime (C6 -> G6)
    playTone(1046.5, 0, 0.22);
    playTone(1567.98, 0.12, 0.35);
  } catch {
    // Ignore audio autoplay restrictions
  }
}

// Trigger haptic vibration on mobile devices
export function triggerHapticFeedback() {
  if (typeof window !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate([80, 40, 100]);
    } catch {
      // Ignore vibration errors
    }
  }
}

// Register Service Worker for Push
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  try {
    const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
      scope: "/",
    });
    return reg;
  } catch (err) {
    console.warn("Service worker registration failed:", err);
    return null;
  }
}

// Request Notification Permission & Get FCM Token
export async function requestNotificationPermission(): Promise<{
  granted: boolean;
  token: string | null;
  status: NotificationPermission;
}> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return { granted: false, token: null, status: "denied" };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return { granted: false, token: null, status: permission };
    }

    // Register service worker
    const registration = await registerServiceWorker();

    let fcmToken: string | null = null;

    // If Firebase is configured and supported, retrieve FCM token
    if (isFirebaseConfigured && registration) {
      try {
        const { getMessaging, getToken, isSupported } = await import("firebase/messaging");
        const supported = await isSupported();
        if (supported) {
          const app = getFirebaseApp();
          if (app) {
            const messaging = getMessaging(app);
            const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
            fcmToken = await getToken(messaging, {
              serviceWorkerRegistration: registration,
              vapidKey: vapidKey || undefined,
            });
            if (fcmToken) {
              localStorage.setItem("fcm_token", fcmToken);
            }
          }
        }
      } catch (fcmErr) {
        console.info("FCM token retrieval using local browser push fallback:", fcmErr);
      }
    }

    localStorage.setItem("homework_push_enabled", "true");
    playNotificationChime();
    triggerHapticFeedback();

    return { granted: true, token: fcmToken, status: "granted" };
  } catch (err) {
    console.error("Error requesting notification permission:", err);
    return { granted: false, token: null, status: "denied" };
  }
}

// Check current notification permission state
export function getNotificationPermissionStatus(): NotificationPermission {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "denied";
  }
  return Notification.permission;
}

// Send a push notification (works across SW background, native browser API, and in-app toast)
export async function sendPushNotification(payload: PushNotificationPayload) {
  if (typeof window === "undefined") return;

  // Sound + Haptics
  playNotificationChime();
  triggerHapticFeedback();

  // Custom in-app event for active UI components
  window.dispatchEvent(
    new CustomEvent("app-push-notification", {
      detail: payload,
    })
  );

  // If browser notifications are not granted, return early
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  const defaultIcon = "/icon.svg";
  const icon = payload.icon || defaultIcon;

  try {
    // Try showing through service worker registration first
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(payload.title, {
          body: payload.body,
          icon,
          badge: defaultIcon,
          tag: payload.tag || "homework-notification",
          data: { ...payload.data, url: payload.url || "/" },
        });
        return;
      }
    }
  } catch {
    // Fall back to direct window Notification constructor
  }

  try {
    new Notification(payload.title, {
      body: payload.body,
      icon,
      badge: defaultIcon,
      tag: payload.tag || "homework-notification",
    });
  } catch (err) {
    console.warn("Direct Notification constructor failed:", err);
  }
}

// Listen for incoming foreground Firebase messages
export async function listenToForegroundMessages(
  callback: (payload: PushNotificationPayload) => void
) {
  if (typeof window === "undefined") return () => {};

  // Listen to custom window notifications
  const handleCustomEvent = (e: Event) => {
    const customEvt = e as CustomEvent<PushNotificationPayload>;
    if (customEvt.detail) {
      callback(customEvt.detail);
    }
  };
  window.addEventListener("app-push-notification", handleCustomEvent);

  let unsubscribeFCM: (() => void) | null = null;

  if (isFirebaseConfigured) {
    try {
      const { getMessaging, onMessage, isSupported } = await import("firebase/messaging");
      const supported = await isSupported();
      if (supported) {
        const app = getFirebaseApp();
        if (app) {
          const messaging = getMessaging(app);
          unsubscribeFCM = onMessage(messaging, (message) => {
            const notification = message.notification;
            if (notification) {
              const payload: PushNotificationPayload = {
                title: notification.title || "School Notification",
                body: notification.body || "",
                icon: notification.icon || "/icon.svg",
                data: message.data,
              };
              callback(payload);
              sendPushNotification(payload);
            }
          });
        }
      }
    } catch (err) {
      console.warn("Foreground FCM message setup:", err);
    }
  }

  return () => {
    window.removeEventListener("app-push-notification", handleCustomEvent);
    if (unsubscribeFCM) {
      unsubscribeFCM();
    }
  };
}
