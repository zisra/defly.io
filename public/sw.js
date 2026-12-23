// The game used to keep itself in the browser with a service worker. Browsers that
// still have it ask for this file, which removes the old copy and itself.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
      const pages = await self.clients.matchAll({ type: "window" });
      await self.registration.unregister();
      // The open page is the old copy.
      for (const page of pages) {
        if (new URL(page.url).pathname === "/") page.navigate(page.url);
      }
    })(),
  );
});
