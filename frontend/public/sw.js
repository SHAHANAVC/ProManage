/* ProManage Service Worker for Web Push Notifications */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {
    title: "ProManage",
    body: "You have a new notification.",
    icon: "/images/icon.png",
    badge: "/images/icon.png",
    tag: "promanage-notification",
    data: { url: "/" },
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        ...payload,
        ...parsed,
        body: parsed.body || parsed.message || payload.body,
        data: {
          url: "/",
          ...(parsed.data || {}),
          link: parsed.link || parsed.data?.link || "",
          type: parsed.type || parsed.data?.type || "general",
          notificationId: parsed.notificationId || parsed.data?.notificationId,
        },
      };
    } catch {
      const text = event.data.text();
      if (text) {
        payload.body = text;
      }
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon || "/images/icon.png",
      badge: payload.badge || "/images/icon.png",
      tag: payload.tag || "promanage-notification",
      data: payload.data,
      renotify: false,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const notificationData = event.notification.data || {};
  const targetUrl = new URL(notificationData.url || "/", self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          if (typeof client.postMessage === "function") {
            client.postMessage({
              type: "PROMANAGE_PUSH_CLICK",
              link: notificationData.link || "",
              notificationId: notificationData.notificationId || null,
            });
          }
          return client.focus();
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
