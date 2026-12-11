/* Service worker : l'application fonctionne hors ligne. Changer la version à chaque mise à jour. */
const CACHE = 'agon-v25';
const FILES = ['./', './index.html', './css/style.css', './js/exercises.js', './js/engine.js', './js/program.js', './js/foods.js', './js/products.js', './js/config.js', './js/research.js', './js/team.js', './js/cloud.js', './privacy.html', './js/app.js', './js/i18n.js', './js/i18n/en.js', './js/i18n/en-app.js', './js/i18n/en-exercises.js', './js/i18n/en-foods.js', './js/settings.js', './js/art.js', './js/photos.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png', './img/intro.svg', './img/emblem.svg', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'agon-photos').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Photos du bandeau (Unsplash, js/photos.js) : gardées dans le téléphone après le premier affichage.
  if (new URL(e.request.url).hostname === 'images.unsplash.com') {
    e.respondWith(caches.open('agon-photos').then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { c.put(e.request, r.clone()); return r; }))));
    return;
  }
  // Uniquement les fichiers de l'app : jamais les réponses du serveur de comptes (données privées).
  if (new URL(e.request.url).origin !== self.location.origin) return;
  if (new URL(e.request.url).hash || e.request.url.includes('access_token')) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request))
  );
});
