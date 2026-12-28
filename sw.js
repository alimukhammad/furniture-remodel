// Offline support: use the network when there is one, and the saved copy when there is not.
const CACHE = 'kitchen-planner-3';
const FILES = [
  './',
  'index.html',
  'css/style.css',
  'manifest.webmanifest',
  'vendor/three/three.min.js',
  'vendor/onest/onest-latin.woff2',
  'vendor/onest/onest-latin-ext.woff2',
  'vendor/onest/onest-cyrillic.woff2',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/platform.js',
  'js/data.js',
  'js/geometry.js',
  'js/scene.js',
  'js/camera.js',
  'js/plan.js',
  'js/panel.js',
  'js/prices.js',
  'js/marks.js',
  'js/appliances.js',
  'js/designs.js',
  'js/setup.js',
  'js/app.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('kitchen-planner-') && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
        }
        return res;
      })
      .catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()),
  );
});
