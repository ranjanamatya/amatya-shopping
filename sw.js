/*
 * Makes the app open without internet (useful inside shops).
 * It shows the saved copy straight away and fetches updates in the background,
 * so after you change a file, the new version appears on the second open.
 */
const CACHE = 'amatya-shopping-v1';
const FILES = [
  './',
  'index.html',
  'css/styles.css',
  'js/catalog.js',
  'js/app.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // Only this app's old caches. Other sites on the same address keep theirs.
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('amatya-shopping-') && key !== CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const saved = await cache.match(request, { ignoreSearch: true });
    const update = fetch(request.url, { cache: 'no-cache' }).then(async (response) => {
      if (response.ok) await cache.put(request, response.clone());
      return response;
    });
    if (saved) {
      event.waitUntil(update.catch(() => {}));
      return saved;
    }
    return update;
  }));
});
