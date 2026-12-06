/* Service worker : l'application fonctionne hors ligne. Changer la version à chaque mise à jour. */
const CACHE = 'agon-v9';
const FILES = ['./', './index.html', './css/style.css', './js/exercises.js', './js/engine.js', './js/program.js', './js/foods.js', './js/app.js', './js/art.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png', './img/intro.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request))
  );
});
