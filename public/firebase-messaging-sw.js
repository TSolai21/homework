// Firebase Messaging Service Worker
/* eslint-disable no-undef */

// Load Firebase compat scripts for background messaging
importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js");

const firebaseConfig = {
  apiKey: "AIzaSyBq1XmGEO95ht9Uky2kJ4fsV_dZyAXsmZQ",
  authDomain: "homework2376.firebaseapp.com",
  projectId: "homework2376",
  storageBucket: "homework2376.firebasestorage.app",
  messagingSenderId: "338061880180",
  appId: "1:338061880180:web:668bd34febe84a6d7eda21",
};

// Track local device token to suppress self-notifications
let localFcmToken = "";
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SET_LOCAL_TOKEN") {
    localFcmToken = event.data.token || "";
  }
});

// Initialize Firebase in Service Worker
try {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    console.log("[firebase-messaging-sw.js] Background FCM message received:", payload);
    // Suppress notification if authored by this device
    if (payload.data?.senderToken && localFcmToken && payload.data.senderToken === localFcmToken) {
      console.log("[firebase-messaging-sw.js] Suppressing self-notification on author device.");
      return;
    }

    const title = payload.notification?.title || payload.data?.title || "School Notification";
    const body = payload.notification?.body || payload.data?.body || "You have an update from school.";
    const icon = payload.notification?.icon || payload.data?.icon || "/icon.svg";
    const url = payload.data?.url || "/";

    const options = {
      body,
      icon,
      badge: "/icon.svg",
      tag: payload.data?.tag || "homework-push",
      data: { url, ...payload.data },
      requireInteraction: true, // Display on lock screen and stay until dismissed
      vibrate: [200, 100, 200],
      actions: [
        { action: "open", title: "View Update" },
        { action: "dismiss", title: "Dismiss" },
      ],
    };

    return self.registration.showNotification(title, options);
  });
} catch (e) {
  console.info("[firebase-messaging-sw.js] Firebase compat initialized or skipped:", e);
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Fallback listener for standard Web Push events
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data = {};
  try {
    data = event.data.json();
  } catch {
    data = { body: event.data.text() };
  }

  const title = data.notification?.title || data.title || "School Notification";
  const body = data.notification?.body || data.body || "You have an update from school.";
  const icon = data.notification?.icon || data.icon || "/icon.svg";
  const tag = data.tag || "school-push";
  const url = data.data?.url || data.url || "/";
  const senderToken = data.data?.senderToken || data.senderToken;

  if (senderToken && localFcmToken && senderToken === localFcmToken) {
    console.log("[firebase-messaging-sw.js] Suppressing push self-notification on author device.");
    return;
  }

  const options = {
    body,
    icon,
    badge: "/icon.svg",
    tag,
    requireInteraction: true,
    vibrate: [200, 100, 200],
    data: { url, ...data.data },
    actions: [
      { action: "open", title: "View Update" },
      { action: "dismiss", title: "Dismiss" },
    ],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Handle Notification click
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  if (event.action === "dismiss") {
    return;
  }

  const targetUrl = event.notification.data?.url || "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
