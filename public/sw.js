// Kill-switch service worker.
//
// This app does NOT use a service worker / PWA. A previous app that ran on the
// same origin (e.g. http://localhost:3000) may have registered a `/sw.js` that
// the browser keeps alive and that intercepts navigations — producing
// "Failed to convert value to 'Response'" and network errors, plus a 404 when
// the browser tries to re-fetch the old script.
//
// Serving THIS file at /sw.js lets the browser's update check replace the stale
// worker with one that immediately unregisters itself, clears all caches, and
// stops controlling pages. It deliberately registers NO fetch handler, so it
// never intercepts requests.

self.addEventListener("install", () => {
  // Activate immediately without waiting for old clients to close.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Delete every Cache Storage entry left by the old worker.
      if (self.caches) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      // Unregister this worker so nothing controls the page anymore.
      await self.registration.unregister();
      // Reload any controlled clients so they run free of the service worker.
      const clients = await self.clients.matchAll({ type: "window" });
      for (const client of clients) {
        client.navigate(client.url);
      }
    })()
  );
});
