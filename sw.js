// Monster Maker offline helper. Lets the game open with no internet once it has been opened once.
// When you upload a new index.html, bump VERSION so tablets pick up the update.
const VERSION = 'mm-v5';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // the game page: try the internet first (to get updates), fall back to the saved copy after 3 seconds or when offline
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        // no-cache = always ask the website if there is a newer game (skips the browser's 10-minute copy)
        const net = await Promise.race([fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }), new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 3000))]);
        if (net.ok) cache.put('./index.html', net.clone());
        return net;
      } catch (_) {
        return (await cache.match('./index.html')) || Response.error();
      }
    })());
    return;
  }
  // everything else (icons, manifest): saved copy first
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
