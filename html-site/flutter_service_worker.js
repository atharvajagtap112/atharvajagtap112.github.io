// The old Flutter build registered a service worker at this path. Returning
// visitors' browsers re-check it, find this one, and it removes itself and the
// old caches, then reloads open tabs onto the new site.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
