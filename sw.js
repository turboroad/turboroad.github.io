// Turbo Road service worker: makes the game installable and playable offline.
const CACHE = 'turbo-road-v67';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-180.png',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // The visit counter must always reach the network, never a saved copy.
  if (/goatcounter\.com|gc\.zgo\.at/.test(e.request.url)) return;
  // The page itself: try the network first so updates arrive, fall back to the saved copy offline.
  // Info pages (how-to-play.html, en/׳³ג€™׳’ג€ֲ¬ײ²ֲ¦) go straight to the network: only the game page is kept offline.
  const path = new URL(e.request.url).pathname;
  if (e.request.mode === 'navigate' && !/^\/(index\.html)?$/.test(path)) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return r; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Everything else (library, fonts, icons): saved copy first, then network, saving what comes back.
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }))
  );
});
