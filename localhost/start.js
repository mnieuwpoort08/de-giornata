// Draait De Giornata op je eigen computer. Geen installatie nodig, alleen Node 18 of nieuwer.
const http = require('http'), fs = require('fs'), path = require('path');
const MAP = path.join(__dirname, '..', 'docs');
const env = path.join(__dirname, '.env');
if (fs.existsSync(env)) for (const r of fs.readFileSync(env, 'utf8').split(/\r?\n/)) {
  const m = r.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}
const POORT = Number(process.env.POORT) || 4321;
const SLEUTEL = process.env.ANTHROPIC_API_KEY || '', MODEL = process.env.MODEL || 'claude-sonnet-5-6';
const SOORT = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const json = (res, code, d) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(d)); };

async function raad(req, res) {
  if (req.method === 'GET') return json(res, 200, { klaar: !!SLEUTEL });
  if (req.method !== 'POST' || !SLEUTEL) return json(res, 404, {});
  // Alleen de app zelf mag vragen stellen, niet een andere website in je browser.
  if (req.headers.origin !== 'http://' + req.headers.host || !/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 403, {});
  let tekst = '';
  for await (const stuk of req) { tekst += stuk; if (tekst.length > 20000) return json(res, 413, {}); }
  try {
    const { opdracht } = JSON.parse(tekst);
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': SLEUTEL, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2000, messages: [{ role: 'user', content: String(opdracht) }] })
    });
    const d = await r.json();
    if (!r.ok) { console.error('De raad gaf een fout:', r.status, d.error && d.error.message); return json(res, r.status === 429 ? 429 : 502, {}); }
    json(res, 200, { text: d.content.filter(c => c.type === 'text').map(c => c.text).join(''), truncated: d.stop_reason === 'max_tokens' });
  } catch (e) { console.error('De raad is niet bereikbaar:', e.message); json(res, 502, {}); }
}

http.createServer((req, res) => {
  if (![`localhost:${POORT}`, `127.0.0.1:${POORT}`].includes(req.headers.host)) { res.writeHead(403); return res.end(); }
  let pad;
  try { pad = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end(); }
  if (pad === '/api/raad') return raad(req, res);
  const bestand = path.join(MAP, pad === '/' ? 'index.html' : pad);
  if (!bestand.startsWith(MAP + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(bestand, (fout, inhoud) => {
    if (fout) { res.writeHead(404); return res.end('Niet gevonden'); }
    res.writeHead(200, { 'content-type': SOORT[path.extname(bestand)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(inhoud);
  });
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Poort ${POORT} is bezet. Zet POORT=4322 in localhost/.env en probeer het opnieuw.` : e.message); process.exit(1); })
  .listen(POORT, '127.0.0.1', () => {
    console.log(`De Giornata draait op http://localhost:${POORT}\nRaadkamer: ${SLEUTEL ? 'aan' : 'uit (zet een sleutel in localhost/.env, zie README)'}\nStoppen: Ctrl+C`);
  });
