// Hanya rangka aplikasi disimpan untuk luar talian; data murid tidak pernah dicache.
const CACHE = 'spkskkbn-v1';
const RANGKA = ['./', 'css/gaya.css', 'js/app.js', 'js/api.js', 'js/tetapan.js', 'js/xlsx.js', 'js/templat.js', 'manifest.webmanifest', 'icons/ikon-192.png', 'icons/favicon-48.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(RANGKA)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('spkskkbn-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const s = r.clone(); caches.open(CACHE).then(c => c.put(e.request, s)); } return r; })
    .catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
