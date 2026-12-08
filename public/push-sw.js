// Notification-only worker: shows alerts, no page caching.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

function isSilenced() {
  return new Promise((resolve) => {
    const request = indexedDB.open("tl-alert-preferences", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("settings");
    request.onerror = () => resolve(true);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("settings", "readonly");
      const read = tx.objectStore("settings").get("silenced");
      read.onsuccess = () => resolve(read.result === true);
      read.onerror = () => resolve(true);
      tx.oncomplete = () => db.close();
    };
  });
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (_) {
    data = { title: "TalkLoop", body: event.data ? event.data.text() : "" };
  }
  const isCall = data.kind === "call";
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const foreground = windows.some((w) => w.visibilityState === "visible");
      const silent = (await isSilenced()) || foreground;
      await self.registration.showNotification(data.title || "TalkLoop", {
      body: data.body || "",
      tag: data.tag || `alert-${Date.now()}`,
      renotify: !silent,
      silent,
      icon: "/icon-512.png",
      badge: "/icon-192.png",
      requireInteraction: isCall,
      ...(!silent ? { vibrate: isCall ? [400, 200, 400, 200, 400] : [200] } : {}),
      data: { url: "/" },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const w of wins) {
        if (new URL(w.url).origin === self.location.origin && "focus" in w) {
          await w.navigate(new URL("/", self.location.origin).href);
          return w.focus();
        }
      }
      return self.clients.openWindow("/");
    })(),
  );
});
