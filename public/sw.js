/* PokéScan Service Worker: App-Shell & letzte API-Antworten offline verfügbar halten */
const CACHE = 'pokecard-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('pokecard-') && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isStatic = sameOrigin && (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icon'));
  const isApi = url.pathname.startsWith('/api/');

  if (isStatic) {
    event.respondWith(
      caches.open(CACHE).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const resp = await fetch(req);
        if (resp.ok) c.put(req, resp.clone());
        return resp;
      })
    );
    return;
  }

  if (isApi || req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE).then(async (c) => {
        try {
          const resp = await fetch(req);
          if (resp.ok) c.put(req, resp.clone());
          return resp;
        } catch (e) {
          const hit = await c.match(req);
          if (hit) return hit;
          if (req.mode === 'navigate') {
            const shell = await c.match('/');
            if (shell) return shell;
          }
          throw e;
        }
      })
    );
  }
});
