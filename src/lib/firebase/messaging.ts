// Firebase Cloud Messaging & Web Push Utilities
import { getFirebaseApp, isFirebaseConfigured, firebaseConfig } from "./config";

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
  error?: string | null;
}> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return { granted: false, token: null, status: "denied", error: "Notifications not supported in this browser." };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return { granted: false, token: null, status: permission };
    }

    // Register service worker
    const registration = await registerServiceWorker();

    let fcmToken: string | null = typeof window !== "undefined" ? localStorage.getItem("fcm_token") : null;
    let tokenError: string | null = null;

    // If Firebase is configured and supported, retrieve FCM token
    if (isFirebaseConfigured && registration) {
      try {
        const { getMessaging, getToken, isSupported } = await import("firebase/messaging");
        const supported = await isSupported();
        if (supported) {
          const app = getFirebaseApp();
          if (app) {
            const messaging = getMessaging(app);
            const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY?.trim() || undefined;
            try {
              const token = await getToken(messaging, {
                serviceWorkerRegistration: registration,
                vapidKey,
              });
              if (token) {
                fcmToken = token;
                localStorage.setItem("fcm_token", token);
              }
            } catch (tokenErr: unknown) {
              const errMsg = tokenErr instanceof Error ? tokenErr.message : String(tokenErr);
              tokenError = errMsg;
              console.info("FCM token retrieval notice (may require VAPID key):", errMsg);
            }
          }
        }
      } catch (fcmErr) {
        console.info("FCM setup notice:", fcmErr);
      }
    }

    localStorage.setItem("homework_push_enabled", "true");
    if (fcmToken) {
      registerDeviceTokenOnServer(fcmToken);
    }
    playNotificationChime();
    triggerHapticFeedback();

    return { granted: true, token: fcmToken, status: "granted", error: tokenError };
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

// Get stored FCM token if already obtained
export function getStoredFcmToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("fcm_token");
}

// Get connected project details for display
export function getFirebaseProjectDetails() {
  return {
    projectId: firebaseConfig.projectId,
    senderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId,
    isConfigured: isFirebaseConfigured,
  };
}

// Register device token on server for remote FCM cross-device pushes
export async function registerDeviceTokenOnServer(
  token: string,
  meta?: {
    role?: string;
    schoolId?: string;
    classSections?: string[];
    teacherId?: string;
  }
) {
  if (!token || typeof window === 'undefined') return;

  // Sync token to service worker to suppress self-notifications
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'SET_LOCAL_TOKEN',
      token,
    });
  }

  try {
    await fetch('/api/register-device', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        role: meta?.role || 'parent',
        schoolId: meta?.schoolId || '',
        classSections: meta?.classSections || [],
        teacherId: meta?.teacherId || '',
      }),
    });
  } catch (err) {
    console.info('Token registration on server notice:', err);
  }
}

// Show an instant local notification alert (audio chime, vibration, and system notification when backgrounded)
export function showLocalNotificationAlert(payload: PushNotificationPayload) {
  if (typeof window === "undefined") return;

  // Sound + Haptics
  playNotificationChime();
  triggerHapticFeedback();

  // If running inside Capacitor native app, OS system notifications are handled by native FCM
  const isCapacitorNative = !!(window as any).Capacitor?.isNativePlatform?.();
  if (isCapacitorNative) {
    return;
  }

  // If the browser tab is currently open and visible, the user already sees the in-app banner/toast
  if (typeof document !== "undefined" && document.visibilityState === "visible") {
    return;
  }

  // If browser notifications are not granted, return early
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  const defaultIcon = "/icon.svg";
  const icon = payload.icon || defaultIcon;

  try {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then((reg) => {
        if (reg && reg.showNotification) {
          reg.showNotification(payload.title, {
            body: payload.body,
            icon,
            badge: defaultIcon,
            tag: payload.tag || "homework-notification",
            data: { ...payload.data, url: payload.url || "/" },
          });
        }
      }).catch(() => {});
      return;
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
    console.warn("Direct Notification constructor fallback:", err);
  }
}

// Send a push notification (works across SW background, native browser API, in-app toast, AND server FCM dispatch)
export async function sendPushNotification(
  payload: PushNotificationPayload,
  options?: {
    skipLocalAlert?: boolean;
    topic?: string;
    senderToken?: string;
    senderId?: string;
  }
) {
  if (typeof window === "undefined") return;

  // If not skipping local alert, display on this device
  if (!options?.skipLocalAlert) {
    showLocalNotificationAlert(payload);
  }

  const currentToken = options?.senderToken || getStoredFcmToken() || '';

  // Inform service worker about current local token so it can suppress background self-alerts
  if (currentToken && 'serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'SET_LOCAL_TOKEN',
      token: currentToken,
    });
  }

  // Dispatch to Next.js server push route to trigger real Firebase Cloud Messaging across all mobile devices
  try {
    fetch('/api/send-push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: payload.title,
        body: payload.body,
        tag: payload.tag || 'homework-alert',
        url: payload.url || '/',
        topic: options?.topic || 'topic_parents',
        senderToken: currentToken,
        senderId: options?.senderId || '',
      }),
    }).catch(() => {});
  } catch {
    // Non-blocking
  }
}

// Listen for incoming foreground Firebase messages
export async function listenToForegroundMessages(
  callback: (payload: PushNotificationPayload) => void
) {
  if (typeof window === "undefined") return () => {};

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
              const currentToken = getStoredFcmToken();
              // Suppress if authored by this device
              if (message.data?.senderToken && currentToken && message.data.senderToken === currentToken) {
                return;
              }
              const payload: PushNotificationPayload = {
                title: notification.title || "School Notification",
                body: notification.body || "",
                icon: notification.icon || "/icon.svg",
                data: message.data,
                tag: message.data?.tag || "fcm-push",
              };
              callback(payload);
            }
          });
        }
      }
    } catch (err) {
      console.warn("Foreground FCM message setup:", err);
    }
  }

  return () => {
    if (unsubscribeFCM) {
      unsubscribeFCM();
    }
  };
}
