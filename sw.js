// Service worker : met l'application en cache pour l'utiliser sans Internet.
// Les données (IndexedDB) ne sont jamais touchées par ce fichier.
// Quand tu modifies un fichier de l'app, change CACHE_VERSION pour forcer la mise à jour.
const CACHE_VERSION = 'v6';
const CACHE_NAME = 'depenses-voyage-' + CACHE_VERSION;
const APP_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(APP_FILES.map((u) =>
        // cache: 'reload' contourne le cache HTTP du navigateur pour récupérer la vraie dernière version
        fetch(new Request(u, {cache: 'reload'})).then((res) => { if (!res.ok) throw new Error(u); return cache.put(u, res); })
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('depenses-voyage-') && k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Cache d'abord (rapide, marche hors ligne), puis mise à jour en arrière-plan.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      const res = await network;
      if (res) return res;
      if (req.mode === 'navigate') return cache.match('./index.html');
      return new Response('Hors ligne', { status: 503, statusText: 'Hors ligne' });
    })
  );
});
