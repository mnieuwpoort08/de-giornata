/* De wandeling: het museum als gebouw. Gemaakt met three.js (MIT-licentie). */
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshMatcapMaterial, ShaderMaterial,
  CanvasTexture, Texture, DataTexture, RepeatWrapping, SRGBColorSpace, NoColorSpace, LinearMipmapLinearFilter, Raycaster, Vector2, Vector3, Color, BoxGeometry, LatheGeometry, CylinderGeometry, PlaneGeometry, ExtrudeGeometry, Shape, DoubleSide, WebGLRenderTarget } from 'three';

const W = 9.6, H = 4.7, T = .5, DEUR = 2.7, DH = 3.25, OOG = 1.62, DADO = .92, LB = 1.5, LH = LB * 620 / 780;
const LICHT = {
  dag: { amb: .43, lamp: .50, lucht: ['#f6faf6', '#d3e2e4'], plafond: .96, warm: [1, .975, .92] },
  schemer: { amb: .31, lamp: .60, lucht: ['#f3c9a6', '#a88fa8'], plafond: .8, warm: [1, .93, .86] },
  avond: { amb: .17, lamp: .66, lucht: ['#33426a', '#131a30'], plafond: .5, warm: [1, .92, .82] } };
const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296);
const klem = (x, a, b) => Math.min(b, Math.max(a, x));
const vloei = t => t * t * (3 - 2 * t);

function doek(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }

/* ---------- Materialen ---------- */
function matcap(stops, spec, streep) {      // bol met licht van linksboven; geeft metaal, leer en marmer zonder zware lichtberekening
  const n = 128, d = new Uint8Array(n * n * 4), k = stops.map(s => new Color(s).convertLinearToSRGB());
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let nx = (x + .5) / n * 2 - 1, ny = (y + .5) / n * 2 - 1; const r = Math.hypot(nx, ny); if (r > .995) { nx *= .995 / r; ny *= .995 / r; }
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), dif = klem(nx * -.38 + ny * .74 + nz * .55, 0, 1);
    let v = .1 + dif * .72 + (streep ? .16 * Math.sin(ny * 7 + nx * 2.4 + 1) * (1 - nz * .4) : 0) + .1 * Math.pow(1 - nz, 2);
    v = klem(v, 0, .999) * (k.length - 1); const i = Math.floor(v), f = v - i, a = k[i], b = k[i + 1];
    const s = Math.pow(klem(nx * -.28 + ny * .56 + nz * .78, 0, 1), spec[0]) * spec[1], q = (y * n + x) * 4;
    d[q] = klem(a.r + (b.r - a.r) * f + s, 0, 1) * 255; d[q + 1] = klem(a.g + (b.g - a.g) * f + s * .95, 0, 1) * 255; d[q + 2] = klem(a.b + (b.b - a.b) * f + s * .8, 0, 1) * 255; d[q + 3] = 255;
  }
  const t = new DataTexture(d, n, n); t.colorSpace = SRGBColorSpace; t.magFilter = 1006; t.minFilter = 1006; t.needsUpdate = true; return t;
}
function tegel(c, rx, ry, aniso) { const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; if (rx) t.repeat.set(rx, ry); return t; }
function damast(kleur) {                    // zijden wandbespanning: eigen patroon van bladeren in een golvend net
  return doek(512, 512, (c, w) => {
    const k = new Color(kleur), l = '#' + k.clone().lerp(new Color('#ffe9c0'), .10).getHexString(), d = '#' + k.clone().multiplyScalar(.80).getHexString();
    c.fillStyle = kleur; c.fillRect(0, 0, w, w);
    const motief = (x, y) => { c.save(); c.translate(x, y);
      for (const s of [1, -1]) { c.save(); c.scale(s, 1);
        c.fillStyle = l; c.globalAlpha = .55;
        c.beginPath(); c.moveTo(0, -100); c.bezierCurveTo(26, -70, 46, -44, 22, -6); c.bezierCurveTo(14, 8, 6, 14, 0, 18); c.fill();
        c.beginPath(); c.moveTo(6, 26); c.bezierCurveTo(50, 10, 84, -14, 82, -58); c.bezierCurveTo(98, -8, 84, 40, 30, 52); c.bezierCurveTo(16, 54, 8, 44, 6, 26); c.fill();
        c.beginPath(); c.moveTo(4, 58); c.bezierCurveTo(36, 62, 58, 80, 48, 104); c.bezierCurveTo(44, 86, 22, 82, 4, 92); c.fill();
        c.fillStyle = d; c.globalAlpha = .5; c.beginPath(); c.moveTo(0, -74); c.bezierCurveTo(12, -54, 20, -36, 8, -14); c.lineTo(0, -6); c.fill();
        c.beginPath(); c.moveTo(20, 34); c.bezierCurveTo(50, 28, 74, 8, 82, -28); c.bezierCurveTo(80, 14, 60, 38, 20, 44); c.fill(); c.restore(); }
      c.restore(); };
    for (const [x, y] of [[128, 128], [384, 384]]) for (const dx of [0, 512, -512]) for (const dy of [0, 512, -512]) motief(x + dx, y + dy);
    c.strokeStyle = l; c.globalAlpha = .34; c.lineWidth = 7;
    for (const [o, r] of [[0, 1], [256, -1], [512, 1], [256, 1], [0, -1], [512, -1]]) { c.beginPath(); for (let y = -8; y <= 520; y += 8) c.lineTo(o + r * 100 * Math.cos(y / 512 * Math.PI * 2) , y); c.stroke(); }
    c.globalAlpha = .05; for (let i = 0; i < 512; i += 2) { c.fillStyle = i % 4 ? '#000' : '#fff'; c.fillRect(0, i, 512, 1); }
  });
}
function parket() {                         // Hongaarse punt in eiken en noten
  return doek(1024, 1024, (c, w) => {
    const r = rnd(7), kol = 256, st = 64, rijen = w / st;
    c.fillStyle = '#3b2415'; c.fillRect(0, 0, w, w);
    for (let k = 0; k < 4; k++) { const kl = Array.from({ length: rijen }, () => [21 + r() * 6, 40 + r() * 14, 21 + r() * 10, r() * 99 | 0]);
      for (let i = -5; i < rijen + 5; i++) { const [a, s, l, z] = kl[(i + rijen * 9) % rijen], y = i * st, up = k % 2 ? 1 : -1, y0 = y + (up > 0 ? 0 : kol * .8), y1 = y + (up > 0 ? kol * .8 : 0), x = k * kol;
        const pad = () => { c.beginPath(); c.moveTo(x + 1, y0 + 1); c.lineTo(x + kol - 1, y1 + 1); c.lineTo(x + kol - 1, y1 + st - 1); c.lineTo(x + 1, y0 + st - 1); c.closePath(); };
        c.save(); pad(); c.fillStyle = `hsl(${a} ${s}% ${l}%)`; c.fill(); c.clip(); const q = rnd(z + k * 131);
        for (let g = 0; g < 16; g++) { const o = q() * st, b = q() * 5 - 2.5; c.strokeStyle = q() < .7 ? 'rgba(30,14,4,.20)' : 'rgba(255,214,150,.12)'; c.lineWidth = .7 + q() * 1.8; c.beginPath(); c.moveTo(x, y0 + o); c.quadraticCurveTo(x + kol / 2, (y0 + y1) / 2 + o + b * 2, x + kol, y1 + o + b); c.stroke(); }
        c.restore(); c.strokeStyle = 'rgba(255,220,160,.10)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 2, y0 + 2); c.lineTo(x + kol - 2, y1 + 2); c.stroke(); } }
  });
}
const lambrisering = () => doek(512, 340, (c, w, h) => {   // één vak van 1,4 m
  c.fillStyle = '#ded9c8'; c.fillRect(0, 0, w, h);
  const vak = (i, a, b, d) => { c.lineWidth = d; c.strokeStyle = a; c.beginPath(); c.moveTo(i, h - i); c.lineTo(i, i); c.lineTo(w - i, i); c.stroke(); c.strokeStyle = b; c.beginPath(); c.moveTo(w - i, i); c.lineTo(w - i, h - i); c.lineTo(i, h - i); c.stroke(); };
  vak(48, '#a9a48f', '#fbf8ec', 5); vak(56, '#f8f4e6', '#b5af9b', 6); vak(64, '#aaa48e', '#f3efdf', 3); c.fillStyle = 'rgba(255,252,240,.18)'; c.fillRect(70, 70, w - 140, h - 140);
});
const snijwerk = () => doek(128, 256, (c, w, h) => {     // van binnen (onder) naar buiten: glad, parelrand, blad, touw
  c.fillStyle = '#e9e9e9'; c.fillRect(0, 0, w, h); const bol = (x, y, a, b, r = 0) => { const g = c.createRadialGradient(x - a * .3, y - b * .35, 1, x, y, Math.max(a, b)); g.addColorStop(0, '#fff'); g.addColorStop(.65, '#dcdcdc'); g.addColorStop(1, '#8a8a8a'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
  c.fillStyle = '#9c9c9c'; c.fillRect(0, 150, w, 22); for (let q = 0; q < 8; q++) bol(8 + q * 16, 161, 7, 9);
  c.fillStyle = '#bdbdbd'; c.fillRect(0, 60, w, 58); for (const x of [0, 64, 128]) { bol(x, 86, 15, 25); } for (const x of [32, 96]) { bol(x - 8, 92, 7, 21, .5); bol(x + 8, 92, 7, 21, -.5); }
  c.fillStyle = '#a2a2a2'; c.fillRect(0, 12, w, 18); for (let q = 0; q < 9; q++) bol(q * 16, 21, 5, 11, .7); });

/* ---------- Vormen ---------- */
class Bouw {                                // verzamelt vierhoeken tot één geometrie
  constructor() { this.p = []; this.u = []; this.v = []; this.k = []; }
  vier(a, b, c, d, uv, uv1, kl = [1, 1, 1, 1]) {
    const P = [a, b, c, a, c, d], i = [0, 1, 2, 0, 2, 3];
    P.forEach((q, j) => { this.p.push(...q); this.u.push(...(uv ? uv[i[j]] : [0, 0])); this.v.push(...(uv1 ? uv1[i[j]] : [0, 0])); const s = kl[i[j]]; this.k.push(...(Array.isArray(s) ? s : [s, s, s])); });
  }
  af() { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new Float32BufferAttribute(this.u, 2)); g.setAttribute('uv1', new Float32BufferAttribute(this.v, 2)); g.setAttribute('color', new Float32BufferAttribute(this.k, 3)); g.computeVertexNormals(); return g; }
}
// Lijstwerk langs een wand: profiel [uit de muur, hoogte], met licht van boven
function sierlijst(b, w, van, tot, prof, kleur, sterk = 1) {
  const P = (s, o, y) => [w.a[0] + w.d[0] * s + w.n[0] * o, y, w.a[1] + w.d[1] * s + w.n[1] * o], c = new Color(kleur);
  for (let i = 0; i < prof.length - 1; i++) {
    const [o0, y0] = prof[i], [o1, y1] = prof[i + 1], l = Math.hypot(o1 - o0, y1 - y0) || 1, no = (y1 - y0) / l, ny = -(o1 - o0) / l;
    const s = klem(.66 + .3 * ny + .16 * no, .3, 1.05) * sterk, k = [c.r * s, c.g * s, c.b * s];
    b.vier(P(van, o0, y0), P(tot, o0, y0), P(tot, o1, y1), P(van, o1, y1), null, null, [k, k, k, k]);
  }
}
const KROON = [[0, -.44], [.03, -.44], [.045, -.40], [.05, -.33], [.09, -.30], [.10, -.24], [.17, -.17], [.26, -.12], [.28, -.07], [.34, -.05], [.36, 0]];
const PLINT = [[.045, 0], [.045, .17], [.03, .2], [.022, .235], [0, .24]];
const RAIL = [[0, -.05], [.03, -.045], [.045, -.02], [.06, 0], [.06, .02], [.03, .035], [0, .04]];
const PROFIEL = {
  goud: [[-.012, .012], [0, .024], [.016, .026], [.02, .04], [.034, .046], [.052, .04], [.066, .062], [.09, .088], [.118, .094], [.136, .078], [.15, .05], [.156, 0]],
  noten: [[-.012, .012], [0, .02], [.012, .022], [.03, .04], [.062, .056], [.09, .054], [.104, .066], [.116, .05], [.12, 0]],
  zwart: [[-.012, .012], [0, .02], [.012, .022], [.02, .034], [.05, .046], [.056, .06], [.07, .06], [.088, .05], [.108, .06], [.114, .044], [.116, 0]] };
function lijstvorm(prof) {
  const g = new BufferGeometry(), p = [], u = [], ix = [], hx = LB / 2, hy = LH / 2, hoek = d => [[-hx - d, -hy - d], [hx + d, -hy - d], [hx + d, hy + d], [-hx - d, hy + d]];
  for (let s = 0; s < 4; s++) { const start = p.length / 3;
    prof.forEach(([d, z], i) => { const q = hoek(d), a = q[s], b = q[(s + 1) % 4]; p.push(a[0], a[1], z, b[0], b[1], z); const m = Math.hypot(b[0] - a[0], b[1] - a[1]) / .1; u.push(-m / 2, i / (prof.length - 1), m / 2, i / (prof.length - 1)); });
    for (let i = 0; i < prof.length - 1; i++) { const a = start + i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setAttribute('uv', new Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function linnen() {                         // stofdoek over een werk dat nog niet onthuld is
  const g = new PlaneGeometry(LB + .60, LH + .58, 64, 36), p = g.attributes.position, k = [], bh = (LH + .58) / 2;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i); const t = klem((bh - y) / (2 * bh), 0, 1), rand = klem((Math.abs(x) - LB / 2 - .165) / .135, 0, 1);
    const plooi = Math.sin(x * 15 + Math.sin(x * 4.3) * 1.6 + t * 1.2) * (.014 + .055 * t) + Math.sin(x * 31 + 2) * .008 * t + Math.sin((x * .9 + y) * 9) * .007 * (1 - t) + Math.sin((x - y) * 7) * .008 * t;
    const z = Math.max(.112, .15 + plooi) * Math.min(1, .75 + t * 6); const zak = .035 * Math.cos(x * 3.2) * t + .02 * Math.sin(x * 15) * t * t;
    p.setXYZ(i, x * (1 + .02 * t), y - zak - (rand * .05 * t), klem(z * (1 - rand * rand) + .014, .012, 1)); }
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const s = klem(.16 + .86 * klem(n.getX(i) * -.42 + n.getY(i) * .52 + n.getZ(i) * .72, 0, 1), 0, 1); k.push(s * .80, s * .74, s * .61); }
  g.setAttribute('color', new Float32BufferAttribute(k, 3)); return g;
}
const rond = (w, h, d, r) => { const s = new Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); const g = new ExtrudeGeometry(s, { depth: d - .06, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 4, curveSegments: 6 }); g.translate(0, 0, -(d - .06) / 2); return g; };

/* ---------- Het gebouw ---------- */
export function open(host, o) {
  const L = LICHT[o.licht] || LICHT.dag, stil = o.stil, renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const cv = renderer.domElement; cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'Museumzalen. Gebruik de pijltjestoetsen om te lopen, of de knoppen Vorige en Volgende onder de zaal.'); host.prepend(cv);
  renderer.autoClear = false; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const scene = new Scene(), gebouw = new Group(), vloeren = new Group(); scene.add(gebouw, vloeren);
  const cam = new PerspectiveCamera(60, 1, .05, 120); cam.rotation.order = 'YXZ';
  const doelbeeld = new WebGLRenderTarget(4, 4, { type: 1016 }), spiegel = { value: doelbeeld.texture }, pixel = { value: new Vector2(1, 1) }; const weg = [doelbeeld]; const houd = x => (weg.push(x), x);
  const C = { goud: houd(matcap(['#2a1804', '#6e4717', '#b98a3c', '#e6c77e', '#fff1c4'], [26, .55], true)), noten: houd(matcap(['#120805', '#331a0d', '#5f351b', '#8a5630', '#b98253'], [34, .28], false)), zwart: houd(matcap(['#060505', '#141211', '#2a2522', '#4b433c', '#857a6c'], [40, .35], false)), marmer: houd(matcap(['#6d6a64', '#a19d94', '#cfcac0', '#eeeae0', '#fffdf6'], [18, .16], false)), leer: houd(matcap(['#1a0709', '#3b1318', '#64232a', '#8c3a40', '#b86a68'], [16, .16], false)) };
  const snij = houd(tegel(snijwerk(), 1, 1, aniso));
  const M = { goud: new MeshMatcapMaterial({ matcap: C.goud }), goudlijst: new MeshMatcapMaterial({ matcap: C.goud, map: snij }), noten: new MeshMatcapMaterial({ matcap: C.noten }), zwart: new MeshMatcapMaterial({ matcap: C.zwart }), marmer: new MeshMatcapMaterial({ matcap: C.marmer }), leer: new MeshMatcapMaterial({ matcap: C.leer }), stuc: new MeshBasicMaterial({ vertexColors: true }), gloei: new MeshBasicMaterial({ color: '#fff0c8' }) };
  const dim = .55 + .45 * L.plafond; for (const k of ['goud', 'goudlijst', 'noten', 'zwart', 'marmer', 'leer', 'stuc']) M[k].color.setRGB(dim * L.warm[0], dim * L.warm[1], dim * L.warm[2]);
  const G = { goud: lijstvorm(PROFIEL.goud), noten: lijstvorm(PROFIEL.noten), zwart: lijstvorm(PROFIEL.zwart), doek: linnen(), beeld: new PlaneGeometry(LB, LH, 1, 8), arm: new BoxGeometry(.02, .02, .2), kap: new CylinderGeometry(.034, .034, .58, 14, 1), spleet: new PlaneGeometry(.54, .03), kaart: new PlaneGeometry(.3, .19) };
  G.kap.rotateZ(Math.PI / 2); G.spleet.rotateX(Math.PI / 2); Object.values(G).forEach(houd); Object.values(M).forEach(houd);
  { const p = G.beeld.attributes.position, k = []; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / LH + .5, s = .80 + .20 * t; k.push(s, s * .995, s * .98); } G.beeld.setAttribute('color', new Float32BufferAttribute(k, 3)); }
  const mParket = houd(tegel(parket(), 0, 0, aniso)), mDado = houd(tegel(lambrisering(), 0, 0, aniso)), linnenM = houd(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })); linnenM.color.setRGB(.5 + .5 * L.plafond, .49 + .5 * L.plafond, .47 + .5 * L.plafond);

  const zalen = [], werken = [], raak = []; let z = 0;
  o.zalen.forEach((Z, i) => {
    const n = Z.werken.length, eerst = !i, laatst = i === o.zalen.length - 1, zij = Math.max(0, n - 4), li = Math.ceil(zij / 2), re = zij - li, lang = Math.max(9.4, li * 2.75 + 1.9), z0 = z, z1 = z - lang; z = z1 - T;
    const zaal = { o: Z.o, naam: Z.naam, z0, z1, zc: (z0 + z1) / 2, werken: [], g: new Group() }; zalen.push(zaal); gebouw.add(zaal.g);
    // Plekken, in de volgorde van een rondje door de zaal
    const X = W / 2, eind = (W / 2 + DEUR / 2) / 2 + .08, plek = [], maat = q => [1.06, .92, 1.12, .96][q % 4];
    const aan = (x, zz, hoek, s) => plek.push({ x, z: zz, hoek, s });
    aan(-eind, z0, Math.PI, .98); for (let q = 0; q < li; q++) aan(-X, z0 - (q + .5) * lang / li, Math.PI / 2, maat(q)); aan(-eind, z1, 0, .98); aan(eind, z1, 0, .98); for (let q = re - 1; q >= 0; q--) aan(X, z0 - (q + .5) * lang / re, -Math.PI / 2, maat(q + 1)); aan(eind, z0, Math.PI, .98);
    const volg = [li + 1, li + 2]; for (let q = 0; q < Math.max(li, re); q++) { if (q < li) volg.push(li - q); if (q < re) volg.push(li + 3 + q); } volg.push(0, n - 1);   // eerst wat je bij binnenkomst ziet
    plek.forEach((q, i) => { q.r = i; });
    // Wanden: a is het beginpunt, d de richting, n naar binnen
    const wanden = [{ a: [-X, z0], d: [0, -1], n: [1, 0], l: lang }, { a: [-X, z1], d: [1, 0], n: [0, 1], l: W, deur: !laatst, raam: laatst }, { a: [X, z1], d: [0, 1], n: [-1, 0], l: lang }, { a: [X, z0], d: [-1, 0], n: [0, -1], l: W, deur: !eerst, ingang: eerst }];
    const mDam = houd(tegel(damast(Z.kleur), 0, 0, aniso)), stuc = new Bouw();
    Z.werken.forEach((w, q) => { const p = plek[volg[q]]; if (!p) return; const k = { ...w, ...p, zaal, y: 1.92 }; zaal.werken.push(k); }); zaal.werken.sort((a, b) => a.r - b.r).forEach(k => { k.i = werken.length; werken.push(k); });
    zaal.lichtkaart = [];
    wanden.forEach(w => {
      const px = 1024, py = 320, c = doek(px, py, () => {}), tx = houd(new CanvasTexture(c)); tx.colorSpace = NoColorSpace; tx.channel = 1;
      const verf = () => { const x = c.getContext('2d'), sx = px / w.l, sy = py / H, wa = L.warm; x.globalCompositeOperation = 'source-over'; x.shadowColor = 'transparent';
        const g = x.createLinearGradient(0, 0, 0, py), t = v => `rgb(${wa.map(q => klem(v * L.amb * q * 1.0, 0, 1) * 255 | 0)})`; g.addColorStop(0, t(.62)); g.addColorStop(.12, t(.95)); g.addColorStop(.4, t(1.02)); g.addColorStop(.75, t(.82)); g.addColorStop(1, t(.6)); x.fillStyle = g; x.fillRect(0, 0, px, py);
        const e = x.createLinearGradient(0, 0, px, 0); e.addColorStop(0, 'rgba(0,0,0,.42)'); e.addColorStop(.07, 'rgba(0,0,0,.1)'); e.addColorStop(.2, 'rgba(0,0,0,0)'); e.addColorStop(.8, 'rgba(0,0,0,0)'); e.addColorStop(.93, 'rgba(0,0,0,.1)'); e.addColorStop(1, 'rgba(0,0,0,.42)'); x.fillStyle = e; x.fillRect(0, 0, px, py);
        for (const k of zaal.werken) { const s = (k.x - w.a[0]) * w.d[0] + (k.z - w.a[1]) * w.d[1], af = Math.abs((k.x - w.a[0]) * w.n[0] + (k.z - w.a[1]) * w.n[1]); if (af > .1) continue; const cx = s * sx, cy = (H - k.y) * sy, bw = LB * k.s * sx, bh = LH * k.s * sy;
          if (k.licht) { x.globalCompositeOperation = 'lighter'; x.save(); x.translate(cx, cy - bh * .55); x.scale(sx / sy, 1); const r = 1.75 * sy, q = x.createRadialGradient(0, 0, 0, 0, r * .28, r); q.addColorStop(0, `rgba(255,214,150,${L.lamp * k.licht})`); q.addColorStop(.35, `rgba(255,205,140,${L.lamp * .55 * k.licht})`); q.addColorStop(1, 'rgba(255,200,130,0)'); x.fillStyle = q; x.fillRect(-r, -r, 2 * r, 2.4 * r); x.restore(); x.globalCompositeOperation = 'source-over'; }
          for (const [bl, dy, al] of [[34, .10, .55], [12, .05, .5]]) { x.save(); x.shadowColor = `rgba(0,0,0,${al})`; x.shadowBlur = bl * sy / 68; x.shadowOffsetX = 5000; x.shadowOffsetY = dy * sy; x.fillStyle = '#000'; x.fillRect(cx - bw * .57 - 5000, cy - bh * .57, bw * 1.14, bh * 1.14); x.restore(); } }
        tx.needsUpdate = true; };
      verf(); zaal.lichtkaart.push(verf);
      const P = (s, y, uit = 0) => [w.a[0] + w.d[0] * s + w.n[0] * uit, y, w.a[1] + w.d[1] * s + w.n[1] * uit], zij = new Bouw(), dado = new Bouw();
      const vlak = (b, s0, s1, y0, y1, f, v0) => b.vier(P(s0, y0), P(s1, y0), P(s1, y1), P(s0, y1), [[s0 * f, (y0 - v0) * f], [s1 * f, (y0 - v0) * f], [s1 * f, (y1 - v0) * f], [s0 * f, (y1 - v0) * f]], [[s0 / w.l, y0 / H], [s1 / w.l, y0 / H], [s1 / w.l, y1 / H], [s0 / w.l, y1 / H]]);
      const opening = w.deur || w.ingang || w.raam, a = (W - DEUR) / 2, b = (W + DEUR) / 2, delen = opening ? [[0, a], [b, W]] : [[0, w.l]];
      delen.forEach(([s0, s1]) => { vlak(zij, s0, s1, DADO, H, 1.45, 0);
        const vak = Math.max(1, Math.round((s1 - s0) / 1.4)), u = vak / (s1 - s0); dado.vier(P(s0, 0), P(s1, 0), P(s1, DADO), P(s0, DADO), [[0, 0], [u * (s1 - s0), 0], [u * (s1 - s0), 1], [0, 1]], [[s0 / w.l, 0], [s1 / w.l, 0], [s1 / w.l, DADO / H], [s0 / w.l, DADO / H]]);
        sierlijst(stuc, w, s0, s1, PLINT, '#d9d4c3', .82); sierlijst(stuc, w, s0, s1, RAIL.map(([q, y]) => [q, y + DADO]), '#e4dfce', .95); });
      if (opening) { vlak(zij, a, b, DH, H, 1.45, 0);
        const post = .2, diep = w.raam || w.ingang ? .12 : T / 2 + .09, u = .09;     // omlijsting van de deur
        for (const [s0, s1, s2, y1] of [[a - post, a, 1, DH], [b, b + post, -1, DH]]) sierPost(stuc, P, s0, s1, 0, y1, u, w.deur ? -T / 2 : -.02, s2);
        const kap = [[0, DH], [u, DH], [u, DH + .2], [u + .05, DH + .22], [u + .05, DH + .27], [u + .12, DH + .32], [u + .14, DH + .38], [0, DH + .4]]; sierlijst(stuc, w, a - post - .06, b + post + .06, kap, '#e2ddcc', .95);
        for (const [s, r] of [[a - post - .06, 1], [b + post + .06, -1]]) { const pt = kap.map(([q, y]) => P(s, y, q)); for (let q = 1; q < pt.length - 1; q++) stuc.vier(pt[0], pt[q], pt[q + 1], pt[q + 1], null, null, [.55, .55, .55, .55]); }
        if (w.deur) stuc.vier(P(a, DH, 0), P(b, DH, 0), P(b, DH, -T / 2), P(a, DH, -T / 2), null, null, [.5, .5, .46, .46]); }
      sierlijst(stuc, w, 0, w.l, KROON.map(([q, y]) => [q, y + H]), '#e9e5d6', .96);
      const mw = houd(new MeshBasicMaterial({ map: mDam, lightMap: tx, lightMapIntensity: Math.PI * 2.1 })), md = houd(new MeshBasicMaterial({ map: mDado, lightMap: tx, lightMapIntensity: Math.PI * 1.75 }));
      zaal.g.add(new Mesh(houd(zij.af()), mw), new Mesh(houd(dado.af()), md));
      if (w.raam) raam(zaal, w, P); if (w.ingang) ingang(zaal, P);
      if (w.deur) { const naam = i + (w.n[1] > 0 ? 1 : -1); opschrift(zaal, P(W / 2, DH + .62, .02), w.n[1] > 0 ? 0 : Math.PI, o.zalen[naam].naam, Z.licht); }
    });
    // Plafond met daklicht
    const b = new Bouw(), rx = X - 2.1, rz0 = z0 - 1.9, rz1 = z1 + 1.9, hk = H + .55, pl = L.plafond, r = (a, k0) => a.map(q => new Color('#ece8da').multiplyScalar(q * k0 * pl).toArray());
    const ring = (x0, za, zb, y, x2, zc, zd, y2, k0, k1) => { b.vier([-x0, y, za], [-x2, y2, zc], [x2, y2, zc], [x0, y, za], null, null, r([k0, k1, k1, k0], 1)); b.vier([x0, y, zb], [x2, y2, zd], [-x2, y2, zd], [-x0, y, zb], null, null, r([k0, k1, k1, k0], 1)); b.vier([-x0, y, zb], [-x2, y2, zd], [-x2, y2, zc], [-x0, y, za], null, null, r([k0, k1, k1, k0], .93)); b.vier([x0, y, za], [x2, y2, zc], [x2, y2, zd], [x0, y, zb], null, null, r([k0, k1, k1, k0], .97)); };
    ring(X, z0, z1, H, rx + .25, rz0 + .25, rz1 - .25, H, .5, .78); ring(rx + .25, rz0 + .25, rz1 - .25, H, rx + .2, rz0 + .2, rz1 - .2, H - .07, .66, .7); ring(rx + .2, rz0 + .2, rz1 - .2, H - .07, rx, rz0, rz1, H - .07, .82, .9); ring(rx, rz0, rz1, H - .07, rx, rz0, rz1, hk, .86, 1.05);
    zaal.g.add(new Mesh(houd(b.af()), new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })));
    const gl = rz0 - rz1, glas = houd(new CanvasTexture(doek(512, 512, (c, w) => { const g = c.createRadialGradient(256, 256, 20, 256, 256, 380); g.addColorStop(0, L.lucht[0]); g.addColorStop(1, L.lucht[1]); c.fillStyle = g; c.fillRect(0, 0, w, w); if (o.licht === 'avond') { const q = rnd(i + 3); c.fillStyle = '#fff'; for (let s = 0; s < 60; s++) { c.globalAlpha = q() * .8; c.fillRect(q() * w, q() * w, 1.6, 1.6); } c.globalAlpha = 1; } const nx = 4, nz = Math.round(gl / 1.25); c.strokeStyle = o.licht === 'avond' ? '#0b0f1c' : '#8d968f'; for (let q = 0; q <= nx; q++) { c.lineWidth = q === 2 ? 11 : 7; c.beginPath(); c.moveTo(q * w / nx, 0); c.lineTo(q * w / nx, w); c.stroke(); } c.lineWidth = 7 * 5 / gl; for (let q = 0; q <= nz; q++) { c.beginPath(); c.moveTo(0, q * w / nz); c.lineTo(w, q * w / nz); c.stroke(); } }))); glas.colorSpace = SRGBColorSpace; glas.anisotropy = aniso;
    const dak = new Mesh(houd(new PlaneGeometry(rx * 2, gl)), houd(new MeshBasicMaterial({ map: glas }))); dak.rotation.x = Math.PI / 2; dak.position.set(0, hk, zaal.zc); zaal.g.add(dak);
    zaal.g.add(new Mesh(houd(stuc.af()), M.stuc));
    // Vloer: hout met glans, het spiegelbeeld schijnt er bij een lage blik doorheen
    const lk = houd(new CanvasTexture(doek(256, 256, (c, w) => { const v = L.amb * 1.25; c.fillStyle = `rgb(${v * 150 | 0},${v * 146 | 0},${v * 138 | 0})`; c.fillRect(0, 0, w, w); let g = c.createRadialGradient(128, 128, 10, 128, 128, 170); g.addColorStop(0, `rgba(255,248,232,${.42 * L.plafond})`); g.addColorStop(.6, `rgba(255,244,224,${.16 * L.plafond})`); g.addColorStop(1, 'rgba(255,240,220,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); for (const [x0, y0, x1, y1] of [[0, 0, 26, 0], [256, 0, 230, 0], [0, 0, 0, 20], [0, 256, 0, 236]]) { g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); } const s = 256 / lang; g = null; c.save(); c.translate(128, 128); c.scale(256 / W, s); g = c.createRadialGradient(0, 0, .1, 0, 0, 1); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(.55, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.scale(.62, 1.35); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }))); lk.colorSpace = NoColorSpace;
    const vl = new Mesh(houd(new PlaneGeometry(1, 1)), houd(new ShaderMaterial({ uniforms: { r: spiegel, px: pixel, m: { value: mParket }, l: { value: lk }, s: { value: new Vector2(W / 1.9, (lang + (laatst ? 0 : T)) / 1.9) }, k: { value: lang / (lang + (laatst ? 0 : T)) }, o: { value: new Vector2(0, -z0 / 1.9) } },
      vertexShader: 'varying vec2 u;varying vec3 p;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: 'uniform sampler2D m,l,r;uniform vec2 s,o,px;uniform float k;varying vec2 u;varying vec3 p;void main(){vec3 c=texture2D(m,vec2(u.x*s.x,(1.-u.y)*s.y+o.y)).rgb;vec3 q=texture2D(l,vec2(u.x,clamp(1.-(1.-u.y)/k,0.02,1.))).rgb;vec3 v=cameraPosition-p;float d=length(v);v/=d;float f=pow(1.-clamp(v.y,0.,1.),2.4);vec2 g=gl_FragCoord.xy*px;g.x+=(c.r-.12)*.012;vec2 b=vec2(.0032,.0105)*(.55+.45*clamp(v.y*3.,0.,1.));vec3 e=vec3(0.);float n=0.;for(int i=-2;i<=2;i++)for(int j=-3;j<=3;j++){float w=exp(-float(i*i)*.3-float(j*j)*.18);e+=min(texture2D(r,g+vec2(float(i),float(j))*b).rgb,vec3(1.1))*w;n+=w;}e/=n;gl_FragColor=vec4(c*q*1.7+e*mix(.07,.50,f)*(.62+c.r*2.2),1.);\n#include <colorspace_fragment>\n}' })));
    vl.rotation.x = -Math.PI / 2; const vt = laatst ? 0 : T; vl.scale.set(W, lang + vt, 1); vl.position.set(0, 0, zaal.zc - vt / 2); vloeren.add(vl); vl.userData.vloer = true; raak.push(vl);
    // Bank
    const bk = new Group(), zit = new Mesh(houd(rond(.62, .15, 1.9, .06)), M.leer); zit.position.y = .43; bk.add(zit); const rand = new Mesh(houd(new BoxGeometry(.58, .06, 1.82)), M.noten); rand.position.y = .32; bk.add(rand); const poot = houd(new CylinderGeometry(.034, .02, .3, 12)); for (const x of [-.24, .24]) for (const q of [-.8, 0, .8]) { const m = new Mesh(poot, M.noten); m.position.set(x, .15, q); bk.add(m); }
    const knoopG = houd(new CylinderGeometry(.013, .013, .01, 10)); for (const x of [-.15, .15]) for (let q = -3; q <= 3; q++) { const m = new Mesh(knoopG, M.goud); m.position.set(x, .535, q * .27); bk.add(m); } bk.position.set(0, 0, zaal.zc); zaal.g.add(bk);
    // Werken
    zaal.werken.forEach(k => hang(k, zaal.g));
    if (laatst || eerst) for (const x of [-1, 1]) vaas(zaal.g, x * 4.42, eerst ? z0 - .42 : z1 + .42);
  });

  function sierPost(b, P, s0, s1, y0, y1, u, achter, kant) {
    const f = (s, uit) => [s, uit], pr = [[s0, 0], [s0, u], [s0 + .045, u], [s0 + .055, u - .03], [s1 - .055, u - .03], [s1 - .045, u], [s1, u], [s1, 0]], sh = [.6, .95, .62, .84, .7, .95, .74];
    for (let i = 0; i < pr.length - 1; i++) { const [a, ao] = pr[i], [c, co] = pr[i + 1], k = sh[i] * .86; b.vier(P(a, y0, ao), P(c, y0, co), P(c, y1, co), P(a, y1, ao), null, null, [.84, .84, .98, .98].map(q => [k * q * .93, k * q * .88, k * q * .77])); }
    const s = kant > 0 ? s1 : s0; b[kant > 0 ? 'vier' : 'vier'](...(kant > 0 ? [P(s, y0, u), P(s, y0, achter), P(s, y1, achter), P(s, y1, u)] : [P(s, y0, achter), P(s, y0, u), P(s, y1, u), P(s, y1, achter)]), null, null, [.6, .52, .62, .7]);
  }
  function opschrift(zaal, p, hoek, tekst, donker) {
    const t = houd(new CanvasTexture(doek(1024, 160, (c, w, h) => { c.font = '400 112px "Libre Caslon Display","Libre Caslon Text",Baskerville,Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (!donker) { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillText(tekst, w / 2 + 3, h / 2 + 5); } const g = c.createLinearGradient(0, 30, 0, 130); g.addColorStop(0, '#f7e3ae'); g.addColorStop(.5, '#cfa75c'); g.addColorStop(1, '#a37a37'); c.fillStyle = donker ? '#22302f' : g; c.fillText(tekst, w / 2, h / 2); }))); t.colorSpace = SRGBColorSpace; t.anisotropy = aniso;
    const m = new Mesh(houd(new PlaneGeometry(2.7, .422)), houd(new MeshBasicMaterial({ map: t, transparent: true }))); m.position.set(...p); m.rotation.y = hoek; zaal.g.add(m);
  }
  function vaas(g, x, zz) {
    const pr = [[0, 0], [.13, 0], [.13, .03], [.06, .06], [.045, .12], [.08, .16], [.17, .27], [.205, .4], [.2, .5], [.13, .6], [.085, .65], [.09, .7], [.15, .75], [.14, .77], [.06, .74]].map(p => new Vector2(...p)), v = new Mesh(houd(new LatheGeometry(pr, 40)), M.marmer); v.position.set(x, 1.08, zz); g.add(v);
    for (const [w, h, y] of [[.56, .1, .05], [.44, .86, .53], [.54, .07, .99], [.5, .05, 1.05]]) { const m = new Mesh(houd(new BoxGeometry(w, h, w)), M.marmer); m.position.set(x, y, zz); g.add(m); }
  }
  function raam(zaal, w, P) {              // hoog venster met uitzicht op de tuin
    const lu = { dag: ['#8fb6cf', '#dfeae0', '#f3ecd0'], schemer: ['#5d6a96', '#e4a27c', '#f9d9a0'], avond: ['#0f1730', '#2a3557', '#54506e'] }[o.licht] || ['#8fb6cf', '#dfeae0', '#f3ecd0'];
    const t = houd(new CanvasTexture(doek(768, 924, (c, w, h) => { let g = c.createLinearGradient(0, 0, 0, h * .7); lu.forEach((k, i) => g.addColorStop(i / 2, k)); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rnd(5), nacht = o.licht === 'avond', a = nacht ? .35 : o.licht === 'schemer' ? .7 : 1, kl = (R, G, B) => `rgb(${R * a | 0},${G * a | 0},${B * a | 0})`;
      [[.56, 26, 150, 168, 168], [.62, 34, 118, 140, 122], [.69, 30, 92, 112, 78]].forEach(([y, am, R, G, B], i) => { c.fillStyle = kl(R, G, B); c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, h * y - Math.sin(x / (120 + i * 40) + i * 2) * am - Math.sin(x / 47 + i) * 6); c.lineTo(w, h); c.fill(); });
      c.fillStyle = kl(196, 178, 134); c.beginPath(); c.moveTo(w * .5 - 22, h * .72); c.lineTo(w * .5 + 22, h * .72); c.lineTo(w * .5 + 190, h); c.lineTo(w * .5 - 190, h); c.fill();
      for (let i = 5; i >= 0; i--) { const f = 1 / (1 + i * .55), y = h * (.72 + .3 * f * f), H_ = 560 * f, dx = 60 + 250 * f; for (const s of [-1, 1]) { const x = w / 2 + s * dx; for (let q = 0; q < 220 * f + 60; q++) { const v = r(), b = Math.sin(Math.PI * Math.pow(v, .72)) * H_ * .085 * (r() * 2 - 1); c.fillStyle = r() < .3 ? kl(104, 122, 70) : kl(40 + r() * 20, 62 + r() * 20, 42); c.beginPath(); c.ellipse(x + b, y - v * H_, 5 * f + 2, 13 * f + 3, 0, 0, 7); c.fill(); } } }
      c.strokeStyle = nacht ? '#3a3a38' : '#e6e1d0'; c.lineWidth = 16; for (const x of [8, w / 3, w * 2 / 3, w - 8]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } c.lineWidth = 12; for (let q = 0; q <= 5; q++) { c.beginPath(); c.moveTo(0, 6 + q * (h - 12) / 5); c.lineTo(w, 6 + q * (h - 12) / 5); c.stroke(); } }))); t.colorSpace = SRGBColorSpace; t.anisotropy = aniso;
    const m = new Mesh(houd(new PlaneGeometry(DEUR, DH)), houd(new MeshBasicMaterial({ map: t }))); m.position.set(0, DH / 2, zaal.z1 - .04); zaal.g.add(m);
    const st = houd(new CanvasTexture(doek(256, 64, (c, w, h) => { for (let x = 0; x < w; x++) { const s = .55 + .45 * Math.sin(x / w * Math.PI * 2 * 5 + Math.sin(x / 19)); c.fillStyle = `rgb(${(70 + 90 * s) * L.warm[0] * dim | 0},${(24 + 28 * s) * dim | 0},${(28 + 30 * s) * dim | 0})`; c.fillRect(x, 0, 1, h); } }))); st.colorSpace = SRGBColorSpace;
    for (const s of [-1, 1]) { const q = new PlaneGeometry(.72, DH + .1, 24, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .05 * Math.sin(i % 25 / 24 * Math.PI * 10)); const g = new Mesh(houd(q), houd(new MeshBasicMaterial({ map: st }))); g.position.set(s * (DEUR / 2 - .1), DH / 2 + .05, zaal.z1 + .17); zaal.g.add(g); }
    const roe = houd(new CylinderGeometry(.028, .028, DEUR + 1.1, 16)); roe.rotateZ(Math.PI / 2); const rr = new Mesh(roe, M.goud); rr.position.set(0, DH + .1, zaal.z1 + .2); zaal.g.add(rr);
  }
  function ingang(zaal) {
    for (const s of [-1, 1]) { const v = new Mesh(houd(new BoxGeometry(DEUR / 2 - .01, DH, .06)), M.noten); v.position.set(s * DEUR / 4, DH / 2, zaal.z0 - .0); zaal.g.add(v);
      for (const [y, h] of [[.5, .62], [1.55, 1.1], [2.7, .8]]) for (const [d, i, dz] of [[0, 'noten', .045], [.07, 'zwart', .03], [.1, 'noten', .05]]) { const p = new Mesh(houd(new BoxGeometry(.98 - d * 2, h - d * 2, dz)), M[i]); p.position.set(s * DEUR / 4, y, zaal.z0 - .03 - dz / 2 + .012); zaal.g.add(p); }
      const k = new Mesh(houd(new CylinderGeometry(.03, .03, .09, 16).rotateX(Math.PI / 2)), M.goud); k.position.set(s * .09, 1.08, zaal.z0 - .1); zaal.g.add(k); }
    opschrift(zaal, [0, DH + .62, zaal.z0 - .02], Math.PI, 'De Giornata');
  }
  function hang(k, g) {
    const v = k.v = new Group(); v.position.set(k.x, k.y, k.z); v.rotation.y = k.hoek; v.translateZ(.004); g.add(v); const s = new Group(); s.scale.setScalar(k.s); v.add(s); k.binnen = s; k.stijl = PROFIEL[k.stijl] ? k.stijl : 'goud';
    s.add(new Mesh(G[k.stijl], k.stijl === 'goud' ? M.goudlijst : M[k.stijl]));
    k.mat = houd(new MeshBasicMaterial({ color: '#4a4136', vertexColors: true })); k.vlak = new Mesh(G.beeld, k.mat); k.vlak.position.z = .013; k.vlak.userData.werk = k; s.add(k.vlak); raak.push(k.vlak);
    k.lampG = new Group(); const y = LH / 2 + .2; const arm = new Mesh(G.arm, M.goud); arm.position.set(0, y, .1); const kap = new Mesh(G.kap, M.goud); kap.position.set(0, y + .01, .2); const sp = new Mesh(G.spleet, M.gloei); sp.position.set(0, y - .026, .2); k.lampG.add(arm, kap, sp); s.add(k.lampG);
    const t = houd(new CanvasTexture(doek(360, 228, (c, w, h) => { c.fillStyle = '#f4f1e6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d5cdb6'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4); c.fillStyle = '#26302a'; const zet = (f, tx, y, max, lh) => { c.font = f; const rg = ['']; tx.split(' ').forEach(q => { const p = rg[rg.length - 1], n = p ? p + ' ' + q : q; if (c.measureText(n).width > w - 48 && p) rg.push(q); else rg[rg.length - 1] = n; }); rg.slice(0, max).forEach(r => { c.fillText(r, 24, y); y += lh; }); return y; };
      const y = zet('400 32px "Libre Caslon Display",Baskerville,Georgia,serif', k.titel, 52, 3, 37); c.fillStyle = '#59625a'; zet('italic 21px "Libre Caslon Text",Baskerville,Georgia,serif', k.regel || '', y + 6, 2, 27); }))); t.colorSpace = SRGBColorSpace; t.anisotropy = aniso;
    const kt = new Mesh(G.kaart, houd(new MeshBasicMaterial({ map: t }))); kt.material.color.setScalar(.62 + .36 * L.plafond); kt.position.set((LB / 2 + .14) * k.s + .24, -LH / 2 * k.s + .02, .006); v.add(kt);
    k.dicht = !k.klaar || k.nieuw; k.licht = k.dicht ? 0 : 1; k.lampG.visible = !!k.klaar && !k.dicht;
    if (k.dicht) { k.laken = new Mesh(G.doek, linnenM); k.laken.position.y = -.05; s.add(k.laken); }
  }
  zalen.forEach(q => q.lichtkaart.forEach(f => f()));

  /* ---------- Beelden laden: dichtstbijzijnde zaal eerst ---------- */
  let dicht = false, laders = 0; const maxAf = 512;
  function laad(k, groot) {
    const naam = groot ? 'groot' : 'klein'; if (k[naam] || !k.klaar || !k.img) return; k[naam] = 'bezig'; laders++;
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { laders--; if (dicht) return; const t = new Texture(im); t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; t.minFilter = LinearMipmapLinearFilter; t.needsUpdate = true; k[naam] = t;
      if (groot || !k.groot || k.groot === 'bezig') { k.mat.map = t; k.mat.color.setScalar(.98); k.mat.needsUpdate = true; } vraag(); verder(); };
    im.onerror = () => { laders--; if (!groot) laad(k, true); verder(); }; im.src = 'img/' + (groot ? '' : 'klein-') + k.img + '.jpg';
  }
  function verder() { if (dicht || laders > 3) return; const z = pos.z, zi = zalen.indexOf(inZaal(z)), q = werken.filter(k => k.klaar && !k.klein && Math.abs(zalen.indexOf(k.zaal) - zi) < 3).sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z)); q.slice(0, 4 - laders).forEach(k => laad(k)); }
  function scherp(k) { laad(k, true); werken.forEach(q => { if (q !== k && q.groot && q.groot !== 'bezig' && q.klein && q.klein !== 'bezig' && Math.abs(q.i - k.i) > 2) { q.mat.map = q.klein; q.mat.needsUpdate = true; q.groot.dispose(); q.groot = null; } }); }

  /* ---------- Lopen en kijken ---------- */
  const pos = new Vector3(0, OOG, zalen[0].z0 - 1.1), blik = { y: 0, p: -.02 }, vaart = { y: 0, p: 0 }; let sleep = null, traag = 0, doel = null, nu = null, kamer = null, vlucht = [], klok = 0, nodig = true, raf = 0, hfov = 1;
  const toetsen = new Set();
  const inZaal = zz => zalen.find(q => zz <= q.z0 + T / 2 && zz > q.z1 - T / 2) || (zz > 0 ? zalen[0] : zalen[zalen.length - 1]);
  function klemPos(p) { const q = inZaal(p.z), m = .55; const deur = Math.abs(p.x) < DEUR / 2 - .3, i = zalen.indexOf(q); p.x = klem(p.x, -W / 2 + m, W / 2 - m);
    const voor = i > 0 && deur ? 1e9 : q.z0 - m, achter = i < zalen.length - 1 && deur ? -1e9 : q.z1 + m; if (p.z > voor) p.z = voor; if (p.z < achter) p.z = achter; if (p.z > q.z0 - m || p.z < q.z1 + m) p.x = klem(p.x, -DEUR / 2 + .35, DEUR / 2 - .35);
    const dz = p.z - q.zc; if (Math.abs(p.x) < .62 && Math.abs(dz) < 1.25) { if (.62 - Math.abs(p.x) < 1.25 - Math.abs(dz)) p.x = p.x < 0 ? -.62 : .62; else p.z = q.zc + (dz < 0 ? -1.25 : 1.25); } return p; }
  function route(naar) { const a = inZaal(pos.z), b = inZaal(naar.z), ia = zalen.indexOf(a), ib = zalen.indexOf(b), st = Math.sign(ib - ia), pt = [];
    const langs = (p, q, zl) => { const t = (zl.zc - p.z) / ((q.z - p.z) || 1e-6), x = p.x + (q.x - p.x) * t, over = (p.z - zl.zc) * (q.z - zl.zc) < 0 && Math.abs(x) < 1.0, dwars = Math.abs(p.z - zl.zc) < 1.3 && Math.abs(q.z - zl.zc) < 1.3 && p.x * q.x < 0; if (over) pt.push(new Vector3((q.x || p.x || 1) < 0 ? -1.15 : 1.15, OOG, zl.zc)); else if (dwars) { const zz = zl.zc + (p.z + q.z > 2 * zl.zc ? 1.7 : -1.7); pt.push(new Vector3(p.x * .4, OOG, zz), new Vector3(q.x * .4, OOG, zz)); } };
    let p = pos.clone(); for (let i = ia; i !== ib; i += st) { const zd = st > 0 ? zalen[i].z1 - T / 2 : zalen[i].z0 + T / 2, d = new Vector3(0, OOG, zd); langs(p, d, zalen[i]); pt.push(d); p = d; } langs(p, naar, b); pt.push(naar); return pt; }
  function ga(naar, kijk, erna) {
    nu = null; o.opWerk(null); const pt = route(naar), alle = [pos.clone(), ...pt], len = [0]; for (let i = 1; i < alle.length; i++) len.push(len[i - 1] + alle[i].distanceTo(alle[i - 1])); const tot = len[len.length - 1];
    if (stil || tot < .02 && !kijk) { pos.copy(naar); if (kijk) { blik.y = kijk.y; blik.p = kijk.p; } doel = null; erna && erna(); vraag(); return; }
    doel = { alle, len, tot, t: 0, duur: klem(.7 + tot / 3.3, .9, 7), y0: blik.y, p0: blik.p, kijk, erna }; vaart.y = vaart.p = 0; vraag();
  }
  const kort = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  function langsPad(D, s) { let i = 1; while (i < D.len.length - 1 && D.len[i] < s) i++; const f = (s - D.len[i - 1]) / ((D.len[i] - D.len[i - 1]) || 1); return D.alle[i - 1].clone().lerp(D.alle[i], klem(f, 0, 1)); }
  function naarWerk(k, direct) { const smal = cam.aspect < 1, b = (LB * k.s + .42), af = klem(b / 2 / Math.tan(hfov / 2) * (smal ? 1.02 : 1.0), 1.5, 3.6), afH = (LH * k.s + .5) / 2 / Math.tan(cam.fov * Math.PI / 360) * (smal ? 1.35 : 1.42), d = Math.max(Math.min(af, 3.6), smal ? 0 : afH);
    const n = new Vector3(Math.sin(k.hoek), 0, Math.cos(k.hoek)), p = new Vector3(k.x, OOG, k.z).addScaledVector(n, Math.min(d, 3.7)), kijk = { y: k.hoek, p: Math.atan2(k.y - (smal ? .52 : .16) - OOG, d) };
    const af2 = () => { nu = k; scherp(k); o.opWerk(k.n); vraag(); }; if (direct) { pos.copy(p); blik.y = kijk.y; blik.p = kijk.p; doel = null; af2(); } else { laad(k, true); ga(p, kijk, af2); } }
  function onthul(q) { const l = q.werken.filter(k => k.klaar && k.dicht && !vlucht.some(v => v.k === k)); l.sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z)); l.forEach((k, i) => { laad(k); vlucht.push({ k, t: -(.5 + i * .28) }); }); if (l.length) o.onthuld(l.map(k => k.n)); }
  function vraag() { nodig = true; if (!raf && !dicht) { klok = performance.now(); raf = requestAnimationFrame(beeld); } }
  function beeld(t) {
    raf = 0; if (dicht) return; const dt = Math.min(.1, (t - klok) / 1000 || .016); klok = t; let bezig = false;
    if (doel) { const D = doel; D.t = Math.min(1, D.t + dt / D.duur); const e = vloei(D.t), s = e * D.tot; pos.copy(langsPad(D, s));
      const v = langsPad(D, Math.min(D.tot, s + 1.1)), lopen = D.tot > 2.6 && D.t < .72, dx = v.x - pos.x, dz = v.z - pos.z; let ry = D.y0, rp = 0;
      if (lopen && Math.hypot(dx, dz) > .2) { ry = Math.atan2(-dx, -dz); rp = -.03; } else if (D.kijk) { ry = D.kijk.y; rp = D.kijk.p; } else ry = blik.y;
      const h = 1 - Math.exp(-dt * (lopen ? 3.2 : 4.6)); blik.y += kort(blik.y, ry) * h; blik.p += (rp - blik.p) * h; bezig = true;
      if (D.t >= 1) { const rest = D.kijk ? Math.abs(kort(blik.y, D.kijk.y)) + Math.abs(blik.p - D.kijk.p) : 0; if (rest < .004) { if (D.kijk) { blik.y = D.kijk.y; blik.p = D.kijk.p; } doel = null; D.erna && D.erna(); } } }
    const vr = (toetsen.has('v') ? 1 : 0) - (toetsen.has('a') ? 1 : 0), dr = (toetsen.has('l') ? 1 : 0) - (toetsen.has('r') ? 1 : 0), zs = (toetsen.has('zr') ? 1 : 0) - (toetsen.has('zl') ? 1 : 0);
    if (vr || dr || zs) { doel = null; if (nu) { nu = null; o.opWerk(null); } blik.y += dr * dt * 1.7; const s = 2.6 * dt; pos.x += (-Math.sin(blik.y) * vr + Math.cos(blik.y) * zs) * s; pos.z += (-Math.cos(blik.y) * vr - Math.sin(blik.y) * zs) * s; klemPos(pos); bezig = true; }
    if (!sleep && (Math.abs(vaart.y) > .01 || Math.abs(vaart.p) > .01)) { blik.y += vaart.y * dt; blik.p = klem(blik.p + vaart.p * dt, -1.1, 1.1); const r = Math.exp(-dt * 5); vaart.y *= r; vaart.p *= r; bezig = true; }
    for (const v of vlucht) { v.t += dt; bezig = true; const k = v.k; if (v.t > 0) { const f = Math.min(1, v.t / 1.05), e = f * f; k.laken.position.y = -.05 - e * (k.y / k.s - .1); k.laken.position.z = .06 * Math.sin(f * Math.PI) + e * .12; k.laken.scale.set(1 + .1 * e, 1 - .82 * e * e, 1 + 2 * e); k.laken.rotation.z = .06 * Math.sin(f * 4) * (k.i % 2 ? 1 : -1); if (!k.lampG.visible && f > .35) { k.lampG.visible = true; } const l = klem((v.t - .45) / .6, 0, 1); if (Math.round(l * 5) !== Math.round(k.licht * 5) || l === 1 && k.licht !== 1) { k.licht = l; k.zaal.lichtkaart.forEach(q => q()); } if (v.t > 1.1) { k.binnen.remove(k.laken); k.laken = null; k.dicht = false; v.klaar = true; } } }
    vlucht = vlucht.filter(v => !v.klaar);
    const q = inZaal(pos.z); if (q !== kamer) { kamer = q; o.opZaal(q.o); if (!stil) onthul(q); else { q.werken.filter(k => k.klaar && k.dicht).forEach(k => { k.binnen.remove(k.laken); k.laken = null; k.dicht = false; k.licht = 1; k.lampG.visible = true; }); q.lichtkaart.forEach(f => f()); o.onthuld(q.werken.filter(k => k.klaar).map(k => k.n)); } const zi = zalen.indexOf(q); werken.forEach(k => { if (Math.abs(zalen.indexOf(k.zaal) - zi) > 3 && k.klein && k.klein !== 'bezig') { k.mat.map = null; k.mat.color.set('#4a4136'); k.mat.needsUpdate = true; k.klein.dispose(); k.klein = null; if (k.groot && k.groot !== 'bezig') { k.groot.dispose(); k.groot = null; } } }); verder(); }
    const ik = zalen.indexOf(q); zalen.forEach((r, i) => { const ver = Math.abs(i - ik); r.werken.forEach(k => { k.v.visible = ver < 3; }); });
    cam.position.copy(pos); cam.rotation.set(blik.p, blik.y, 0); teken();
    if (bezig) { traag = dt > .036 ? traag + 1 : Math.max(0, traag - 1); if (traag > 24 && renderer.getPixelRatio() > 1) { traag = 0; renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - .4)); maat(true); } }
    if (bezig || sleep) { raf = requestAnimationFrame(beeld); } nodig = false;
  }
  function teken() {
    vloeren.visible = false; gebouw.scale.y = -1; renderer.setRenderTarget(doelbeeld); renderer.clear(); renderer.render(scene, cam);
    renderer.setRenderTarget(null); renderer.clear(); gebouw.scale.y = 1; vloeren.visible = true; renderer.render(scene, cam);
  }
  function maat(zacht) { const b = host.clientWidth, h = host.clientHeight; if (!b || !h) return; renderer.setSize(b, h, false); const pr = renderer.getPixelRatio(); doelbeeld.setSize(Math.ceil(b * pr / 2.5), Math.ceil(h * pr / 2.5)); pixel.value.set(1 / (b * pr), 1 / (h * pr)); cam.aspect = b / h; const wens = 58 * Math.PI / 180; cam.fov = klem(2 * Math.atan(Math.tan(wens / 2) / cam.aspect) * 180 / Math.PI, 52, 76); hfov = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect); cam.updateProjectionMatrix(); if (nu && zacht !== true) naarWerk(nu, true); vraag(); }

  /* ---------- Bediening ---------- */
  sleep = null; const straal = new Raycaster(), punt = new Vector2();
  const neer = e => { if (e.button) return; cv.setPointerCapture(e.pointerId); sleep = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), ver: 0, lt: performance.now() }; vaart.y = vaart.p = 0; vraag(); };
  const schuif = e => { if (!sleep || e.pointerId !== sleep.id) return; const dx = e.clientX - sleep.x, dy = e.clientY - sleep.y, t = performance.now(), dt = Math.max(8, t - sleep.lt) / 1000; sleep.ver = Math.max(sleep.ver, Math.hypot(e.clientX - sleep.sx, e.clientY - sleep.sy)); if (sleep.ver > 7) { if (doel) doel = null; const f = hfov / host.clientWidth * 1.15; blik.y += dx * f; blik.p = klem(blik.p + dy * f, -1.1, 1.1); vaart.y = vaart.y * .5 + dx * f / dt * .5; vaart.p = vaart.p * .5 + dy * f / dt * .5; } sleep.x = e.clientX; sleep.y = e.clientY; sleep.lt = t; };
  const op = e => { if (!sleep || e.pointerId !== sleep.id) return; const s = sleep; sleep = null; if (performance.now() - s.lt > 90 || stil) vaart.y = vaart.p = 0; vraag(); if (s.ver > 7 || e.type === 'pointercancel') return;
    const r = cv.getBoundingClientRect(); punt.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); straal.setFromCamera(punt, cam);
    const mogelijk = raak.filter(m => { let p = m; while (p) { if (!p.visible) return false; p = p.parent; } return true; }), hit = straal.intersectObjects(mogelijk, false).find(h => { const k = h.object.userData.werk; if (k) return Math.abs(zalen.indexOf(k.zaal) - zalen.indexOf(kamer)) < 2; return true; });
    const k = hit && hit.object.userData.werk; if (k) { naarWerk(k); return; }
    // Vloer: alleen als er geen muur tussen zit. Anders het schilderij dat het dichtst bij de vinger hangt.
    let vrij = !!hit; if (hit) { const a = zalen.indexOf(kamer), c = zalen.indexOf(inZaal(hit.point.z)), st = Math.sign(c - a), O = straal.ray.origin, D = straal.ray.direction; for (let i = a; i !== c && vrij; i += st) { const zd = st > 0 ? zalen[i].z1 : zalen[i].z0, f = (zd - O.z) / D.z; if (Math.abs(O.x + D.x * f) > DEUR / 2 || O.y + D.y * f > DH) vrij = false; } }
    if (vrij) { ga(klemPos(new Vector3(hit.point.x, OOG, hit.point.z))); return; }
    let best = null, ver = 90; const v = new Vector3(); for (const q of kamer.werken) { v.set(q.x, q.y, q.z).project(cam); if (v.z > 1) continue; const d = Math.hypot((v.x - punt.x) * r.width / 2, (v.y - punt.y) * r.height / 2); if (d < ver) { ver = d; best = q; } } if (best) naarWerk(best); };
  const TOETS = { ArrowUp: 'v', KeyW: 'v', ArrowDown: 'a', KeyS: 'a', ArrowLeft: 'l', ArrowRight: 'r', KeyA: 'zl', KeyD: 'zr' };
  const in_ = e => { const k = TOETS[e.code]; if (!k || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); toetsen.add(k); vraag(); }, uit_ = e => { const k = TOETS[e.code]; if (k) toetsen.delete(k); }, los = () => toetsen.clear();
  cv.addEventListener('pointerdown', neer); cv.addEventListener('pointermove', schuif); cv.addEventListener('pointerup', op); cv.addEventListener('pointercancel', op); cv.addEventListener('keydown', in_); addEventListener('keyup', uit_); cv.addEventListener('blur', los);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dicht) o.opFout(); });
  const ro = new ResizeObserver(() => maat()); ro.observe(host);

  const zaalIn = (oo, direct) => { const q = zalen.find(x => x.o === oo); if (!q) return; const i = zalen.indexOf(q), p = new Vector3(i ? 0 : 0, OOG, q.z0 - (i ? .1 : 1.1)); if (direct || stil) { pos.copy(p); blik.y = 0; blik.p = cam.aspect < 1 ? -.07 : .02; doel = null; nu = null; o.opWerk(null); vraag(); } else ga(p, { y: 0, p: cam.aspect < 1 ? -.07 : .02 }); };
  maat(); if (o.start && o.start.pos) { pos.fromArray(o.start.pos); blik.y = o.start.y; blik.p = o.start.p; } else zaalIn(o.start && o.start.zaal || o.zalen[0].o, true);
  maat(); verder();
  if (o.start && o.start.werk) { const k = werken.find(q => q.n === o.start.werk); if (k) naarWerk(k, true); }
  return {
    zaal: zaalIn,
    stap(r) { const l = werken; let i; if (nu) i = nu.i + r; else { const q = kamer.werken, d = k => Math.hypot(k.x - pos.x, k.z - pos.z); i = r > 0 ? (q.find(k => k.klaar) || q[0]).i : q.slice().sort((a, b) => d(a) - d(b))[0].i; } naarWerk(l[(i + l.length) % l.length]); },
    werk(n) { const k = werken.find(q => q.n === n); if (k) naarWerk(k); },
    waar(n) { const k = werken.find(q => q.n === n), v = new Vector3(k.x, k.y, k.z).project(cam); return [(v.x + 1) / 2 * host.clientWidth, (1 - v.y) / 2 * host.clientHeight]; },
    stand: () => ({ pos: pos.toArray(), y: blik.y, p: blik.p, werk: nu && nu.n }),
    sluit() { dicht = true; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keyup', uit_); werken.forEach(k => { for (const q of ['klein', 'groot']) if (k[q] && k[q].dispose) k[q].dispose(); }); weg.forEach(x => x.dispose && x.dispose()); renderer.dispose(); renderer.forceContextLoss(); cv.remove(); }
  };
}
