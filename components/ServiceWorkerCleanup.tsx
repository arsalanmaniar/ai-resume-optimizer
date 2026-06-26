"use client";

import { useEffect } from "react";

/**
 * Unregisters any service worker controlling this origin and clears its caches.
 *
 * This app has no PWA/service worker. A leftover worker from a previous app on
 * the same origin (commonly http://localhost:3000) can intercept navigations and
 * cause "Failed to convert value to 'Response'" / network errors. Calling the
 * ServiceWorker APIs from the page (not via the worker's fetch handler) removes
 * it immediately, and reloads once so the page runs uncontrolled.
 */
export default function ServiceWorkerCleanup() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    (async () => {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        if (registrations.length === 0) return;

        await Promise.all(registrations.map((r) => r.unregister()));

        if (typeof caches !== "undefined") {
          const keys = await caches.keys();
          await Promise.all(keys.map((key) => caches.delete(key)));
        }

        // A controlled page keeps being controlled until it reloads. Reload once.
        if (navigator.serviceWorker.controller) {
          window.location.reload();
        }
      } catch {
        // Best-effort cleanup; never block the app on this.
      }
    })();
  }, []);

  return null;
}
