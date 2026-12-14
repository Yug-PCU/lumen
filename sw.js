/* Offline support: cache the app shell; network-first so updates show immediately, cache when offline. */
const CACHE = 'lumen-v1';
const SHELL = [
  './', './index.html', './css/styles.css', './manifest.webmanifest', './assets/icon.svg',
  './js/core.js', './js/store.js', './js/catalog.js', './js/generators.js', './js/widgets.js',
  './js/lessons.js', './js/content.js', './js/tutor.js', './js/player.js', './js/pages.js', './js/app.js',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.ok && (res.type === 'basic' || res.type === 'cors')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html')))
  );
});
