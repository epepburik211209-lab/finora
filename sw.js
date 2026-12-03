const C = 'finora-v1';
const FILES = ['./','index.html','style.css','core.js','ui.js','views.js','more.js','app.js','favicon.svg','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
/* Ambil dari jaringan dulu, pakai cache kalau offline. */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const x = r.clone(); caches.open(C).then(c => c.put(e.request, x)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
