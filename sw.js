// Offline-Betrieb: zuerst Netz (max. 3 s), sonst die gespeicherte Version
const CACHE = 'my-gym-tracker-v1';
const FILES = ['./', './manifest.webmanifest', './icon-180.png', './icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('my-gym-tracker-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  const net = fetch(e.request).then(async r => {
    if (r.ok) { const copy = r.clone(); await (await caches.open(CACHE)).put(key, copy); }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const cached = await caches.match(key);
    if (!cached) return net;
    const late = new Promise(ok => setTimeout(ok, 3000, cached));
    return Promise.race([net.then(r => r.ok ? r : cached, () => cached), late]).then(r => r.clone());
  })());
});
