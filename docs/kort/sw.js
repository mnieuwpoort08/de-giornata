/* Werkt ook zonder internet. De pagina komt van het net (kort wachten), al het andere eerst uit de voorraad. Beelden blijven bij een nieuwe versie bewaard. */
const V = '6', NAAM = 'giornata-kort-' + V, BEELD = 'giornata-beeld-1';
const BASIS = ['./', ...['kort.css', 'gang.css', 'lessen.js', 'scenes.js', 'klank.js', 'doek.js', 'kort.js'].map(f => f + '?v=' + V), 'manifest.webmanifest', 'icoon-192.png?v=2', ...['damast.svg', 'deur.webp', 'kleed-1.webp', 'kleed-2.webp', 'lambris.webp', 'lamp.svg', 'lijst-uit.webp', 'lijst.webp', 'vloer.webp'].map(f => 'beeld/' + f)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAAM).then(c => c.addAll(BASIS.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('giornata-') && n !== NAAM && n !== BEELD).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  const beeld = u.pathname.includes('/img/') || u.hostname.endsWith('gstatic.com') || u.hostname === 'fonts.googleapis.com', eigen = u.origin === location.origin && u.pathname.includes('/kort/');
  if (!beeld && !eigen) return;
  e.respondWith((async () => {
    const c = await caches.open(beeld ? BEELD : NAAM), pagina = e.request.mode === 'navigate';
    const haal = () => fetch(e.request, pagina ? { cache: 'no-cache' } : undefined).then(r => { if (r.ok || r.type === 'opaque') c.put(pagina ? './' : e.request, r.clone()).catch(() => {}); return r; });
    if (!pagina) return (await c.match(e.request)) || haal();
    const oud = await c.match('./'); if (!oud) return haal();
    const net = haal().catch(() => oud); return Promise.race([net, new Promise(ok => setTimeout(() => ok(oud), 1200))]);
  })());
});
