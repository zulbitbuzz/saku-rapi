// Menyimpan aplikasi di HP supaya tetap bisa dibuka tanpa internet.
// Saat online, ambil versi terbaru; kalau server lambat (lebih dari 3 detik) atau offline,
// langsung pakai salinan tersimpan supaya aplikasi tidak macet di logo.
const CACHE = 'saku-rapi-v2';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const WAIT = 3000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const fromCache = req => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const net = fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(new Promise(resolve => {
    let done = false;
    const useCache = () => fromCache(e.request).then(r => { if (r && !done) { done = true; resolve(r); } return r; });
    const timer = setTimeout(useCache, WAIT);
    net.then(res => { clearTimeout(timer); if (!done) { done = true; resolve(res); } })
       .catch(() => { clearTimeout(timer); useCache().then(r => { if (!done) { done = true; resolve(r || Response.error()); } }); });
  }));
});
