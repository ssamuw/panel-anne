/* Service worker del panel de Anne: permite instalarla y usarla sin conexión.
   La página se pide primero a internet (para recibir actualizaciones) y,
   si no hay conexión, se sirve la copia guardada. Los datos de Anne NO
   están aquí: viven en el almacenamiento del navegador y no se tocan. */
const CACHE = 'ani-1.1.0';
const ARCHIVOS = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ani-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const conTiempo = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('lento')), ms); p.then(r => { clearTimeout(t); res(r); }, e => { clearTimeout(t); rej(e); }); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin !== location.origin) return;
  const esPagina = r.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html');
  if (esPagina) {
    e.respondWith(
      conTiempo(fetch(r, {cache:'no-store'}), 4000)
        .then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(cc => cc.put('./index.html', c)); } return res; })
        .catch(() => caches.match('./index.html').then(m => m || caches.match('./')))
    );
    return;
  }
  e.respondWith(
    caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(cc => cc.put(r, c)); } return res; }))
  );
});
