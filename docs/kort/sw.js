/* Werkt ook zonder internet: de app komt eerst van het net en anders uit de voorraad, schilderijen eerst uit de voorraad. */
const NAAM = 'giornata-kort-4', BASIS = ['./', 'kort.css', 'kort.js', 'doek.js', 'lessen.js', 'manifest.webmanifest', 'icoon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAAM).then(c => c.addAll(BASIS))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('giornata-kort-') && n !== NAAM).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const vast = u.pathname.includes('/img/') || u.hostname.endsWith('gstatic.com') || u.hostname === 'fonts.googleapis.com', eigen = u.origin === location.origin && u.pathname.includes('/kort/');
  if (!vast && !eigen) return;
  e.respondWith(caches.open(NAAM).then(async c => {
    const haal = () => fetch(e.request, eigen ? { cache: 'no-cache' } : undefined).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()).catch(() => {}); return r; });
    const oud = () => c.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? c.match('./') : undefined));
    if (vast) return (await c.match(e.request)) || haal();
    const net = haal(), traag = new Promise(ok => setTimeout(ok, 3000));
    try { const r = await Promise.race([net, traag]); return r || (await oud()) || net; } catch (x) { net.catch(() => {}); return (await oud()) || Response.error(); }
  }));
});
