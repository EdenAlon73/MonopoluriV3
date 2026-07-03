const CACHE = 'monopoluri-v2';
const SHELL = ['/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Strategy:
// - Navigations/HTML and app data: network-first (cache-first HTML that
//   references old hashed chunks is how deploys white-screen), with cache
//   fallback so the app still opens offline.
// - /_next/static/*: cache-first — content-hashed, immutable, safe forever.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const cachePut = (res) => {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  };

  if (url.pathname.startsWith('/_next/static/')) {
    e.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then(cachePut))
    );
    return;
  }

  e.respondWith(
    fetch(req)
      .then(cachePut)
      .catch(() => caches.match(req))
  );
});
