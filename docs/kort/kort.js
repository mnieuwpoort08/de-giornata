/* Giornata Kort: elke dag één klein verhaal. Deelt de voortgang met de grote versie op hetzelfde apparaat. */
(() => {
'use strict';
const app = document.getElementById('app'), WERK = window.KORT.flatMap((h, i) => h.w.map((l, j) => ({ ...l, h: i, j }))), N = WERK.length;
const h = (t, p, ...k) => { const [naam, ...kl] = t.split('.'), e = document.createElement(naam); if (kl.length) e.className = kl.join(' '); for (const x in p || {}) { const v = p[x]; if (v == null || v === false) continue; if (x.startsWith('on')) e.addEventListener(x.slice(2), v); else if (x === 'style') e.style.cssText = v; else e.setAttribute(x, v === true ? '' : v); } e.append(...k.flat(3).filter(x => x != null && x !== false)); return e; };

/* ---------- Voortgang, zelfde bewaarplek als de grote versie ---------- */
const LS = 'giornata'; let geheugen = null;
const lees = () => { try { const o = JSON.parse(localStorage.getItem(LS)); if (o && o.docs && typeof o.docs === 'object') return o; } catch (e) { /* leeg of kapot */ } return geheugen || { uid: null, docs: {}, pend: {} }; };
const kaart = () => lees().docs.voortgang || {};
const dag = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function bewaar(n) {
  const S = lees(), v = S.docs.voortgang = S.docs.voortgang || {}; S.pend = S.pend || {}; const p = S.pend.voortgang = S.pend.voortgang || {};
  if (v['les-' + n]) return;
  const zet = (k, w) => { v[k] = w; p[k] = Date.now() + '.k'; };
  zet('les-' + n, dag()); zet('laatst', n); if (v.zelf === n) zet('zelf', null);
  geheugen = S; try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { /* dan alleen voor nu */ }
}
// Neemt de code over die het grote museum maakt. Wat hier al staat, blijft staan.
function neemOver(code) {
  const m = /GIORNATA1\.([\w-]+)/.exec(code.replace(/\s+/g, '')); if (!m) throw 0;
  const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))), S = lees(); let nieuw = 0; S.pend = S.pend || {};
  for (const k in d) if (/^(voortgang|notities|raad|avond-\d{4}-\d\d)$/.test(k) && d[k] && typeof d[k] === 'object') for (const q in d[k]) {
    const v = d[k][q], H = S.docs[k] = S.docs[k] || {}; if (H[q] != null || v == null || /^(__proto__|constructor|prototype)$/.test(q)) continue;
    if (/^(les|daad|terug)-\d+$/.test(q) && k === 'voortgang' && !/^\d{4}-\d\d-\d\d$/.test(v)) continue;
    if (/^h-\d+$/.test(q) && !(v && Number.isInteger(v.i) && /^\d{4}-\d\d-\d\d$/.test(v.d))) continue;
    if (k !== 'voortgang' && k !== 'raad' && typeof v !== 'string' && v !== true) continue;
    if (k === 'raad' && !(typeof v.v === 'string' && typeof v.a === 'string' && typeof v.d === 'string')) continue;
    H[q] = v; (S.pend[k] = S.pend[k] || {})[q] = Date.now() + '.k'; if (k === 'voortgang' && /^les-/.test(q)) nieuw++; }
  geheugen = S; try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { /* dan alleen voor nu */ }
  return nieuw;
}
const klaar = n => !!kaart()['les-' + n], gedaan = () => { const k = kaart(); return WERK.filter(l => k['les-' + l.n]); };
const volgende = () => { const k = kaart(), z = WERK.find(l => l.n === k.zelf && !k['les-' + l.n]); return z || WERK.find(l => !k['les-' + l.n]); };
const vandaagAf = () => { const k = kaart(), d = dag(); return WERK.some(l => k['les-' + l.n] === d); };
function reeks() { const k = kaart(), s = new Set(WERK.map(l => k['les-' + l.n])), d = new Date(); d.setHours(12); let t = 0; if (!s.has(dag(d))) d.setDate(d.getDate() - 1); while (s.has(dag(d))) { t++; d.setDate(d.getDate() - 1); } return t; }

/* ---------- Bouwstenen ---------- */
const plaat = l => '../img/' + l.img + '.jpg', klein = l => '../img/klein-' + l.img + '.jpg';
const haalVast = l => { if (l) new Image().src = plaat(l); };
const knop = (t, f) => h('button.knop', { type: 'button', onclick: f }, t);
const kop = (t, soort = 'h1') => h(soort, { tabindex: -1 }, t);
const zet = (...k) => { app.replaceChildren(...k); scrollTo(0, 0); };
const richt = () => { const k = app.querySelector('h1,h2'); if (k) k.focus({ preventScroll: true }); };
const hussel = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const net = q => '“' + q.replace(/“/g, '‘').replace(/”/g, '’') + '”';
const lampen = g => g + (g === 1 ? ' lamp aan' : ' lampen aan');
const plat = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Geluid: kleine klokjes en een lichtknop, uit te zetten bij Ik ---------- */
const AAN = 'giornata-geluid'; let klank = null, geluid = true; try { geluid = localStorage.getItem(AAN) !== 'uit'; } catch (e) { /* aan */ }
function toonTjes(lijst) {
  if (!geluid) return;
  try {
    klank = klank || new (window.AudioContext || window.webkitAudioContext)(); if (klank.state === 'suspended') klank.resume();
    const t = klank.currentTime + .02;
    lijst.forEach(([f, bij, duur, hard, soort]) => { const o = klank.createOscillator(), g = klank.createGain(); o.type = soort || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + bij); g.gain.exponentialRampToValueAtTime(hard, t + bij + .012); g.gain.exponentialRampToValueAtTime(.0001, t + bij + duur); o.connect(g).connect(klank.destination); o.start(t + bij); o.stop(t + bij + duur + .05); });
  } catch (e) { /* dan stil */ }
}
const KLANK = { goed: () => toonTjes([[523, 0, 1.1, .09], [784, .09, 1.3, .08], [1047, .18, 1.6, .05], [1568, .18, 1.2, .015]]), mis: () => toonTjes([[147, 0, .7, .12], [139, .05, .8, .07]]), lamp: () => toonTjes([[1900, 0, .03, .06, 'square'], [220, .12, 1.8, .06], [330, .16, 1.8, .045], [440, .2, 2, .035], [660, .26, 2.2, .02]]), hoofdstuk: () => toonTjes([[98, 0, 2.6, .14], [147, .04, 2.4, .07], [196, .5, 2.2, .05], [294, .9, 2.4, .035]]) };
const tril = v => { try { navigator.vibrate && navigator.vibrate(v); } catch (e) { /* niets */ } };

/* ---------- Welkom: één tik en je bent bezig ---------- */
function welkom() {
  const l = volgende(), d = DOEK('masker', '', { hoog: .78, zoom: 1.02 });
  const s = h('div.scherm.welkom', null, h('div.beeld', null, d.el), h('div.groet', null, h('p.merk', null, 'Giornata'), kop('Steek elke dag een lamp aan'), h('p', null, 'Honderd schilderijen in het donker. Lees het verhaal, en het licht gaat aan.'),
    h('a.knop', { href: '#les-' + l.n }, 'Begin'), h('div.rij', null, !los && (appel || vraagOp) ? h('button', { type: 'button', onclick: () => tip(s) }, 'Zet op beginscherm') : null, h('button', { type: 'button', onclick: () => codeVel(s) }, 'Ik heb een code'))));
  schijn(s, d); zet(s);
}
// Met je vinger stuur je de lamp
const schijn = (s, d) => { ['pointerdown', 'pointermove'].forEach(k => s.addEventListener(k, e => { if (!e.target.closest('.lees,.onder,.groet') || k === 'pointermove') d.wijs(e); }, { passive: true })); };
function codeVel(s) {
  if (s.querySelector('.tip')) return;
  const veld = h('textarea', { id: 'code', rows: 3, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' }), uit = h('p.waar', { role: 'status' });
  const t = h('div.tip', { role: 'region', 'aria-label': 'Voortgang overnemen' }, h('h2', { tabindex: -1 }, 'Neem je voortgang mee'), h('p', null, 'In het grote museum staat onderaan de pagina Museum de knop ‘Kopieer mijn code’. Plak die code hier.'), h('label.sr', { for: 'code' }, 'Je code'), veld, uit,
    knop('Neem over', () => { try { const n = neemOver(veld.value); if (!gedaan().length) { uit.textContent = 'In deze code zitten nog geen werken.'; return; } t.remove(); location.hash.slice(1) ? location.hash = '#' : pad(); } catch (e) { uit.textContent = 'Deze code klopt niet. Kopieer hem opnieuw, helemaal van begin tot eind.'; } }), h('div.rij', null, h('button', { type: 'button', onclick: () => t.remove() }, 'Sluit')));
  s.append(t); t.querySelector('h2').focus();
}

/* ---------- Knoppen onderin ---------- */
const TEKEN = { leren: '<path d="M6 25c0-6 20-4 20-10S9 11 9 6"/><circle cx="6" cy="26" r="2.5"/><circle cx="9" cy="5" r="2.5"/>', quiz: '<path d="M10 12a6 6 0 1 1 9 5c-2 1-3 2-3 5"/><circle cx="16" cy="26.5" r="1" fill="currentColor"/>', citaten: '<path d="M5 6h22v16H15l-6 5v-5H5z"/><path d="M10 12h12M10 16.500h8"/>', ik: '<circle cx="16" cy="11" r="5"/><path d="M6 27c1-7 5-9 10-9s9 2 10 9"/>' };
function tabs(nu) {
  return h('nav.tabs', { 'aria-label': 'Menu' }, [['leren', 'Leren', '#'], ['quiz', 'Quiz', '#quizkeuze'], ['citaten', 'Citaten', '#citaten'], ['ik', 'Ik', '#ik']].map(([k, naam, href]) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 32 32'); svg.setAttribute('aria-hidden', 'true'); svg.innerHTML = TEKEN[k];
    return h('a', { href, 'aria-current': k === nu ? 'page' : null }, svg, naam); }));
}
const blad = (nu, titel, rechts, inhoud, dok) => zet(h('div.app', null, h('header.kop', null, kop(titel), rechts && h('span', null, rechts)), h('div.inhoud' + (dok ? '.metdok' : ''), null, inhoud), dok, tabs(nu)));

/* ---------- Leren: een donkere gang, waar steeds meer lampen branden ---------- */
function pad() {
  const v = volgende(), r = reeks(), af = vandaagAf(), aan = gedaan().length; let hier = null;
  const delen = window.KORT.map((H, i) => {
    const g = H.w.filter(l => klaar(l.n)).length, nog = !g && !(v && v.h === i);
    return h('section' + (nog ? '.dicht' : ''), null, h('div.hoofdstuk', null, h('h2', null, H.t), nog ? null : h('p', null, H.z), h('div.lampjes', null, H.w.map(l => h('i', { class: klaar(l.n) ? 'aan' : null, 'aria-hidden': 'true' })), h('span.sr', null, g + ' van ' + H.w.length + ' gelezen'))), h('ol.gang', null, H.w.map((l, j) => {
      const nu = v && l.n === v.n, a = klaar(l.n), kant = j % 2 ? '.rechts' : '.links';
      const binnen = [h('span.werk', null, a || nu ? h('img', { src: nu ? plaat(l) : klein(l), alt: '', loading: nu ? 'eager' : 'lazy' }) : null), h('span.naam', null, nu ? h('i', null, af ? 'Voor morgen' : 'Vandaag') : null, h('b', null, l.t), nu ? h('span', null, l.brug) : a ? null : h('span.sr', null, 'Nog donker'))];
      const li = h('li' + (nu ? '.nu' : kant + (a ? '.klaar' : '.later')), null, a || nu ? h('a', { href: '#les-' + l.n }, binnen) : h('div', null, binnen)); if (nu) hier = li; return li; }))); });
  const dok = v ? h('div.dok', null, h('a.knop', { href: '#les-' + v.n }, af ? 'Nog eentje' : 'Begin')) : null;
  blad('leren', 'Giornata', r > 1 ? r + ' dagen op rij' : lampen(aan), delen, dok);
  if (hier) { const t = hier.getBoundingClientRect(); scrollTo(0, Math.max(0, t.top + scrollY - 96)); }
}

/* ---------- Eén werk: zoeken in het donker, het licht gaat aan, het hele verhaal, het citaat ---------- */
function speel(l, opt) {
  let stap = 0, gok = null, bezig = false, kijker = null; const opties = hussel(l.o), stappen = opt.quiz ? 2 : 4;
  const d = DOEK(l.img, 'Schilderij bij ' + l.t, { hoog: .6 }), beeld = h('div.beeld', null, d.el), vel = h('div.vel', { 'aria-live': 'polite' });
  const blokjes = h('div.balk', null, Array.from({ length: opt.quiz ? opt.van : stappen }, () => h('i', { 'aria-hidden': 'true' })), h('a.sluit', { href: opt.quiz ? '#quizkeuze' : '#', 'aria-label': 'Stoppen' }));
  function verder() { if (bezig || (stap === 0 && gok === null)) return; if (stap === stappen - 1) return opt.klaar(gok === l.o[0]); stap++; teken(true); }
  function terug() { if (stap > 0 && !bezig) { stap--; teken(true); } }
  function teken(beweeg) {
    blokjes.querySelectorAll('i').forEach((b, i) => b.classList.toggle('vol', i <= (opt.quiz ? opt.nr : stap)));
    let boven, onder; if (kijker) { kijker.disconnect(); kijker = null; }
    if (stap === 0) {
      boven = [kop(l.t, 'h2'), h('p', null, l.a), h('p.vraag', null, l.v)];
      onder = h('div.keuzes', null, opties.map(o => h('button.keuze', { type: 'button', onclick: e => {
        if (bezig) return; bezig = true; gok = o; const goed = o === l.o[0]; tril(goed ? 18 : [12, 60, 12]); (goed ? KLANK.goed : KLANK.mis)(); d.zet({ vloed: 1, zoom: 1 });
        e.currentTarget.parentNode.querySelectorAll('button').forEach(b => { if (b.textContent === l.o[0]) b.classList.add('goed'); else if (b === e.currentTarget) b.classList.add('mis'); else b.classList.add('stil'); });
        setTimeout(() => { bezig = false; if (s.isConnected && stap === 0) verder(); }, 950); } }, o)));
    } else if (stap === 1) {
      const goed = gok === l.o[0];
      boven = [h('p.uitslag', null, goed ? 'Goed gegokt.' : 'Het ging anders.'), h('h2.groots', { tabindex: -1 }, l.o[0]), h('p', null, l.r)];
      onder = knop(!opt.quiz ? 'Lees het hele verhaal' : opt.nr === opt.van - 1 ? 'Naar de uitslag' : 'Verder', verder);
    } else if (stap === 2) {      // het hele verhaal, met de knop pas onder de laatste regel
      boven = h('div.blad', null, h('h2.groots', { tabindex: -1 }, l.t), h('p.waar', null, l.w), l.s.map(p => h('p.alinea', null, p)), h('div.onder', null, knop('Verder', verder)));
    } else {
      boven = [h('h2.citaat' + (l.q.length > 95 ? '.lang' : ''), { tabindex: -1 }, net(l.q)), h('p.waar', null, l.qw), h('p.onthoud', null, h('b', null, 'Om te onthouden'), l.m)];
      onder = [knop(klaar(l.n) ? 'Klaar' : 'Steek de lamp aan', verder), h('div.rij', null, h('button', { type: 'button', onclick: e => deel(l, e.currentTarget) }, 'Deel dit citaat'))];
    }
    s.dataset.stap = stap; const lees = h('div.lees.stap', null, boven); vel.replaceChildren(lees, onder ? h('div.onder', null, onder) : ''); lees.scrollTop = 0;
    if (stap === 2) {
      d.zet({ vloed: 1, hoog: .62, dim: 0, zoom: 1.04 }); lees.addEventListener('scroll', () => { const p = Math.min(1, lees.scrollTop / (lees.clientHeight * .5)); d.zet({ dim: p * .8 }); blokjes.classList.toggle('vast', p > .5); }, { passive: true });
      if (window.IntersectionObserver && !plat()) { kijker = new IntersectionObserver(x => x.forEach(i => { if (i.isIntersecting) i.target.classList.add('aan'); }), { root: lees, rootMargin: '0px 0px -22% 0px' }); s.classList.add('licht'); lees.querySelectorAll('.alinea').forEach(a => kijker.observe(a)); }
    } else {
      blokjes.classList.remove('vast');
      const vul = () => { if (!s.isConnected) return; const H = s.clientHeight, vrij = H - vel.offsetHeight; d.zet(stap === 3 ? { vloed: 1, hoog: 1, dim: .74, zoom: 1.12 } : { vloed: stap ? 1 : gok ? 1 : 0, dim: 0, hoog: Math.max(.3, Math.min(.86, (vrij + 90) / H)), zoom: stap ? 1 : 1.1 }); };
      s.isConnected ? vul() : requestAnimationFrame(vul);
    }
    if (beweeg) richt();
  }
  const s = h('div.scherm.spel', null, beeld, vel, blokjes); let x0 = null, y0 = 0; schijn(s, d);
  vel.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  vel.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.8) return; if (dx < 0) { if (stap < stappen - 1 && stap !== 2) verder(); } else terug(); }, { passive: true });
  teken(false); zet(s);
}
// Een nieuw hoofdstuk opent met een eigen titelblad
function titelblad(l, door) {
  const H = window.KORT[l.h], d = DOEK(H.w[Math.min(2, H.w.length - 1)].img, '', { hoog: 1, dim: .25, zoom: 1.25 }); KLANK.hoofdstuk();
  const s = h('div.scherm.titelblad', null, h('div.beeld', null, d.el), h('div.groet', null, h('p.merk', null, 'Hoofdstuk ' + (l.h + 1) + ' van ' + window.KORT.length), kop(H.t), h('p', null, H.z), knop('Ga naar binnen', () => { door(); richt(); })), h('a.sluit', { href: '#', 'aria-label': 'Stoppen' }));
  schijn(s, d); zet(s);
}
function les(n) {
  const l = WERK.find(x => x.n === n), v = volgende();
  if (!l || (!klaar(n) && l !== v)) return location.replace('#');
  const nieuw = !klaar(n);
  const door = () => speel(l, { klaar: () => { if (!nieuw) { location.hash = '#ik'; return; } bewaar(n); opgehangen(l); } });
  if (nieuw && l.j === 0) titelblad(l, door); else door();
}
function opgehangen(l) {
  const v = volgende(), H = window.KORT[l.h], uit = H.w.every(x => klaar(x.n)), g = gedaan().length; haalVast(v);
  const img = h('img', { src: '../img/lijst-' + l.img + '.jpg', alt: 'Schilderij bij ' + l.t + ', in een lijst' });
  zet(h('div.scherm.hangt', null, h('div.muur', null, h('span.lamp', { 'aria-hidden': 'true' }), h('span.bundel', { 'aria-hidden': 'true' }), img, plat() ? null : h('span.goudstof', { 'aria-hidden': 'true' }, Array.from({ length: 26 }, (_, i) => h('i', { style: `--x:${Math.round(Math.cos(i * 2.4) * (60 + i * 6))}px;--y:${Math.round(Math.sin(i * 2.4) * (50 + i * 5) - 40)}px;--w:${(i % 7) * 40}ms` })))), h('div.vel', null, h('div.lees', null, kop(uit ? 'Hoofdstuk uit' : 'De lamp is aan'), h('p', null, uit ? 'Alle lampen van ‘' + H.t + '’ branden.' : g + ' van ' + N + '.' + (v ? ' Hierna: ' + v.t + '.' : '')), week()),
    h('div.onder', null, v ? h('a.knop', { href: '#les-' + v.n }, 'Nog eentje') : null, h('div.rij', null, h('a', { href: '#' }, 'Klaar voor vandaag'))))));
  setTimeout(() => { (uit ? KLANK.hoofdstuk : KLANK.lamp)(); tril(25); }, plat() ? 0 : 500); richt();
}

/* ---------- Deel een citaat als plaatje ---------- */
async function deel(l, b) {
  const was = b.textContent; b.textContent = 'Even geduld';
  try {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), i = new Image(); i.src = plaat(l); await i.decode(); try { await Promise.all([document.fonts.load('400 72px "Libre Caslon Display"'), document.fonts.load('italic 400 32px "Libre Caslon Text"')]); } catch (e) { /* dan een ander lettertype */ }
    const z = Math.max(W / i.width, H / i.height); x.drawImage(i, (W - i.width * z) / 2, (H - i.height * z) / 2, i.width * z, i.height * z);
    const v = x.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(12,21,17,.05)'); v.addColorStop(.42, 'rgba(12,21,17,.5)'); v.addColorStop(1, 'rgba(12,21,17,.94)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
    const breek = (t, f, m) => { x.font = f; const r = []; let q = ''; t.split(' ').forEach(w => { if (q && x.measureText(q + ' ' + w).width > m) { r.push(q); q = w; } else q = q ? q + ' ' + w : w; }); return [...r, q]; };
    let g = 92, regels; do { g -= 4; regels = breek(net(l.q), `400 ${g}px "Libre Caslon Display", "Libre Caslon Text", Georgia, serif`, W - 160); } while (regels.length * g * 1.2 > 720 && g > 40);
    const bron = breek(l.qw, 'italic 400 34px "Libre Caslon Text", Georgia, serif', W - 160); let y = H - 150 - bron.length * 46 - regels.length * g * 1.2;
    x.fillStyle = '#f6efdc'; x.font = `400 ${g}px "Libre Caslon Display", "Libre Caslon Text", Georgia, serif`; regels.forEach(q => { y += g * 1.2; x.fillText(q, 80, y); }); y += 24; x.fillStyle = '#e3c483'; x.font = 'italic 400 34px "Libre Caslon Text", Georgia, serif'; bron.forEach(q => { y += 46; x.fillText(q, 80, y); });
    const f = new File([await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9))], 'citaat.jpg', { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') throw e; } } else { const a = h('a', { href: URL.createObjectURL(f), download: 'citaat.jpg' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    b.textContent = was;
  } catch (e) { b.textContent = 'Delen lukt hier niet'; setTimeout(() => { b.textContent = was; }, 2200); }
}

// De afgelopen zeven dagen, met een gouden stip voor elke dag dat je iets las
function week() {
  const k = kaart(), s = new Set(WERK.map(l => k['les-' + l.n])), d = new Date(); d.setHours(12); d.setDate(d.getDate() - 6); let t = 0;
  const rij = Array.from({ length: 7 }, () => { const ja = s.has(dag(d)); if (ja) t++; const e = h('li', { class: ja ? 'ja' : null }, d.toLocaleDateString('nl-NL', { weekday: 'short' }).slice(0, 2)); d.setDate(d.getDate() + 1); return e; });
  return h('div', null, h('ol.week', { 'aria-hidden': 'true' }, rij), h('p.sr', null, 'Deze week ' + t + ' van de 7 dagen gelezen.'));
}

/* ---------- Quiz over wat je al hebt ---------- */
function quiz() {
  const lijst = hussel(gedaan()).slice(0, 5); let nr = 0, goed = 0;
  if (lijst.length < 3) return location.replace('#quizkeuze');
  const door = () => speel(lijst[nr], { quiz: true, nr, van: lijst.length, klaar: ja => { if (ja) goed++; if (++nr < lijst.length) { haalVast(lijst[nr + 1]); door(); return richt(); } uitslag(); } });
  const uitslag = () => { const d = DOEK(lijst[lijst.length - 1].img, '', { vloed: 1, hoog: .78, zoom: 1.04 }), alles = goed === lijst.length; (goed >= lijst.length / 2 ? KLANK.lamp : KLANK.mis)();
    zet(h('div.scherm.welkom', null, h('div.beeld', null, d.el), h('div.groet', null, kop(goed + ' van de ' + lijst.length + ' goed'), h('p', null, alles ? 'Alles onthouden. Vertel er vandaag eentje door.' : goed >= lijst.length / 2 ? 'Mooi. Wat je miste, komt vanzelf terug.' : 'Geeft niet. Door het nog eens te zien, blijft het hangen.'), knop('Nog een keer', () => { quiz(); richt(); }), h('div.rij', null, h('a', { href: '#quizkeuze' }, 'Klaar'))))); richt(); };
  haalVast(lijst[1]); door();
}

function quizkeuze() {
  const g = gedaan(), l = g[Math.floor(Math.random() * g.length)] || volgende();
  blad('quiz', 'Quiz', null, h('div.midden', null, h('div.groot', null, h('img', { src: klein(l), alt: '' })), g.length < 3 ? [h('h2', null, 'Nog even verzamelen'), h('p', null, 'Lees ' + (3 - g.length) + (3 - g.length === 1 ? ' verhaal' : ' verhalen') + ', dan kun je hier jezelf testen.'), h('a.knop', { href: '#les-' + volgende().n }, 'Lees er een')]
    : [h('h2', null, 'Weet je het nog?'), h('p', null, Math.min(5, g.length) + ' vragen over wat je al gelezen hebt.'), h('a.knop', { href: '#quiz' }, 'Start de quiz')]));
}

/* ---------- Citaten die je al kunt gebruiken ---------- */
function citaten() {
  const g = gedaan(), k = kaart(); g.sort((a, b) => k['les-' + b.n].localeCompare(k['les-' + a.n]) || WERK.indexOf(b) - WERK.indexOf(a));
  blad('citaten', 'Citaten', g.length || null, g.length ? h('ul.citaten', null, g.map(l => { const uit = h('span', null, 'Kopieer');
    return h('li', null, h('p.citaat' + (l.q.length > 95 ? '.lang' : ''), null, net(l.q)), h('p.waar', null, l.qw), h('div.rij', null, h('button', { type: 'button', 'aria-live': 'polite', onclick: async () => { const t = net(l.q) + ' ' + l.qw; try { await navigator.clipboard.writeText(t); uit.textContent = 'Gekopieerd'; } catch (e) { uit.textContent = 'Kopiëren lukt hier niet'; } setTimeout(() => { uit.textContent = 'Kopieer'; }, 1800); } }, uit), h('button', { type: 'button', onclick: e => deel(l, e.currentTarget) }, 'Deel'), h('a', { href: '#les-' + l.n }, 'Het verhaal'))); }))
    : h('div.midden', null, h('h2', null, 'Hier komen je citaten'), h('p', null, 'Bij elk verhaal krijg je er een, om zelf te gebruiken.'), h('a.knop', { href: '#les-' + volgende().n }, 'Lees het eerste verhaal')));
}

/* ---------- Ik: hoever je bent, en al je schilderijen ---------- */
function ik() {
  const g = gedaan(), v = volgende(), r = reeks();
  const pagina = [h('div.cijfers', null, h('p', null, h('b', null, String(g.length)), 'van ' + N + ' verhalen'), h('p', null, h('b', null, String(r)), r === 1 ? 'dag op rij' : 'dagen op rij'), h('p', null, h('b', null, String(v ? v.h + 1 : window.KORT.length)), 'van ' + window.KORT.length + ' hoofdstukken')), week(),
    h('h2', null, 'Mijn schilderijen'), g.length ? h('ul.tegels', null, g.map(l => h('li', null, h('a', { href: '#les-' + l.n }, h('img', { src: klein(l), alt: l.t, loading: 'lazy' }))))) : h('p', null, 'Hier hangt straks elk schilderij waarvan de lamp brandt.'),
    h('div.meer', null, h('button', { type: 'button', 'aria-pressed': String(geluid), onclick: e => { geluid = !geluid; try { localStorage.setItem(AAN, geluid ? 'aan' : 'uit'); } catch (x) { /* niets */ } e.currentTarget.textContent = 'Geluid staat ' + (geluid ? 'aan' : 'uit'); e.currentTarget.setAttribute('aria-pressed', String(geluid)); KLANK.goed(); } }, 'Geluid staat ' + (geluid ? 'aan' : 'uit')), !los && (appel || vraagOp) && h('button', { type: 'button', onclick: () => tip(app.firstChild) }, 'Zet op beginscherm'), h('button', { type: 'button', onclick: () => codeVel(app.firstChild) }, 'Voortgang overnemen'), h('a', { href: '../' }, 'Naar het grote museum'))];
  blad('ik', 'Ik', null, pagina);
}

/* ---------- Tip: zet hem op je beginscherm ---------- */
const los = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const appel = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
var vraagOp = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); vraagOp = e; if (!location.hash.slice(1) && !gedaan().length && !app.querySelector('.tip')) welkom(); });
function tip(s) {
  if (s.querySelector('.tip')) return;
  if (vraagOp) { const v = vraagOp; vraagOp = null; v.prompt(); return; }
  const t = h('div.tip', { role: 'region', 'aria-label': 'Op je beginscherm' }, h('h2', { tabindex: -1 }, 'Zet hem op je beginscherm'), h('ol.zo', null, h('li', null, 'Tik op de deelknop van je browser.'), h('li', null, 'Kies ‘Zet op beginscherm’.'), h('li', null, 'Open hem voortaan via dat icoon. Je voortgang wordt daar apart bewaard.')), knop('Begrepen', () => t.remove()));
  s.append(t); t.querySelector('h2').focus();
}

/* ---------- Welke pagina ---------- */
let eerste = true; history.scrollRestoration = 'manual';
function toon() { if (!eerste && document.startViewTransition && !plat() && !document.hidden) { const t = document.startViewTransition(maakToon); [t.ready, t.finished, t.updateCallbackDone].forEach(p => p.catch(() => {})); } else maakToon(); }
function maakToon() { const p = location.hash.slice(1), m = /^les-(\d+)$/.exec(p); if (m) les(+m[1]); else if (p === 'ik') ik(); else if (p === 'citaten') citaten(); else if (p === 'quizkeuze') quizkeuze(); else if (p === 'quiz') quiz(); else if (gedaan().length) pad(); else welkom(); if (!eerste) richt(); eerste = false; }
addEventListener('hashchange', toon);
let laatsteDag = dag(); addEventListener('visibilitychange', () => { if (!document.hidden && dag() !== laatsteDag) { laatsteDag = dag(); if (!location.hash.slice(1)) toon(); } });
toon();
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(() => haalVast(volgende())).catch(() => {}));
})();
