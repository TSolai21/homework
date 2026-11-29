// Firebase Messaging Service Worker
/* eslint-disable no-undef */

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle incoming background Push messages
self.addEventListener("push", (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data = { body: event.data.text() };
    }
  }

  const title = data.notification?.title || data.title || "School Notification";
  const body = data.notification?.body || data.body || "You have an update from school.";
  const icon = data.notification?.icon || data.icon || "/icon.svg";
  const tag = data.tag || "school-push";
  const url = data.data?.url || data.url || "/";

  const options = {
    body,
    icon,
    badge: "/icon.svg",
    tag,
    vibrate: [100, 50, 100],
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
