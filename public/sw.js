/* PokéScan Service Worker: App-Shell & letzte API-Antworten offline verfügbar halten */
const CACHE = 'pokecard-v11';
const NET_TIMEOUT_MS = 30000;

async function fetchWithTimeout(req) {
  const ctrl = new AbortController();
  const tm = setTimeout(() => ctrl.abort(), NET_TIMEOUT_MS);
  try {
    return await fetch(req, { signal: ctrl.signal });
  } finally {
    clearTimeout(tm);
  }
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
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
  const isStatic = sameOrigin && (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icon') || url.pathname.startsWith('/logos/') || url.pathname === '/pokedex.json');
  const isApi = url.pathname.startsWith('/api/');

  if (isStatic) {
    event.respondWith(
      caches.open(CACHE).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const resp = await fetchWithTimeout(req);
        if (resp.ok) c.put(req, resp.clone());
        return resp;
      })
    );
    return;
  }

  // Private/authentifizierte API-Antworten NIE cachen (sonst kann eine leere/fremde Antwort aus dem Cache kommen)
  if (isApi) {
    const p = url.pathname;
    const publicApi = p.startsWith('/api/sets') || p.startsWith('/api/cards') || p === '/api/op/sets' || p.startsWith('/api/mtg/sets') || p.startsWith('/api/op/cards') || p.startsWith('/api/mtg/cards');
    if (!publicApi) return;
  }

  if (isApi || req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE).then(async (c) => {
        try {
          const ctrl = new AbortController();
          const tm = setTimeout(() => ctrl.abort(), req.mode === 'navigate' ? 10000 : NET_TIMEOUT_MS);
          let resp;
          try {
            resp = await fetch(req, { signal: ctrl.signal });
          } finally {
            clearTimeout(tm);
          }
          if (resp.ok && req.mode === 'navigate') c.put('/', resp.clone());
          else if (resp.ok) c.put(req, resp.clone());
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

/* Push-Benachrichtigungen (Preisalarm) */
self.addEventListener('push', (event) => {
  let data = { title: 'PokéScan', body: 'Neue Preisänderung', url: '/' };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (e) {
    /* ignore */
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'PokéScan', {
      body: data.body || '',
      icon: '/icon.png',
      badge: '/icon.png',
      tag: 'pokecard-alert',
      data: { url: data.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.includes(self.location.origin)) {
          c.focus();
          if (c.navigate) c.navigate(url);
          return;
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
