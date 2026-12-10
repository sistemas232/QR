// Service worker del Generador de código QR.
// Permite instalar la página como app y usarla sin conexión.
// Estrategia: red primero (así siempre se ve la última versión publicada) y, si no hay conexión, la copia guardada.
const CACHE = 'generador-qr-v1';
const BASE = ['./', './index.html', './manifest.webmanifest', './icono.png', './icono-192.png', './icono-512.png'];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(claves => Promise.all(claves.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fuente = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fuente) return;

  if (fuente) {
    // Las fuentes no cambian: caché primero
    ev.respondWith(caches.match(req).then(c => c || fetch(req).then(res => {
      const copia = res.clone();
      caches.open(CACHE).then(cc => cc.put(req, copia));
      return res;
    })));
    return;
  }

  ev.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return res;
    }).catch(() => caches.match(req).then(c => c || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
