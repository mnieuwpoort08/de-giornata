/* Giornata Kort: elke dag één klein verhaal. Deelt de voortgang met de grote versie op hetzelfde apparaat. */
(() => {
'use strict';
const app = document.getElementById('app'), WERK = window.KORT.flatMap((h, i) => h.w.map((l, j) => ({ ...l, h: i, j }))), N = WERK.length;
const h = (t, p, ...k) => { const [naam, ...kl] = t.split('.'), e = document.createElement(naam); if (kl.length) e.className = kl.join(' '); for (const x in p || {}) { const v = p[x]; if (v == null || v === false) continue; if (x.startsWith('on')) e.addEventListener(x.slice(2), v); else if (x === 'style') e.style.cssText = v; else e.setAttribute(x, v === true ? '' : v); } e.append(...k.flat().filter(x => x != null && x !== false)); return e; };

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
const telling = () => { const g = gedaan().length, r = reeks(); return g + ' van ' + N + ' verzameld' + (r > 1 ? ', ' + r + ' dagen op rij' : ''); };

/* ---------- Beginscherm ---------- */
function begin() {
  const l = volgende(), g = gedaan().length, af = vandaagAf(), toon = l || WERK[N - 1];
  const links = h('div.rij', null, g > 0 && h('a', { href: '#verzameling' }, 'Mijn verzameling'), g > 2 && l && h('a', { href: '#quiz' }, 'Korte quiz'));
  const tekst = !l ? [kop('Je hebt ze alle ' + N), h('p', null, 'Van Ramses tot nu. Blader terug wanneer je wilt.')]
    : [kop(l.t), h('p.waar', null, l.w), h('p', null, af ? 'Je bent klaar voor vandaag. Dit hangt er morgen.' : l.brug)];
  const s = h('div.scherm', null, h('div.beeld.kijk', null, h('img', { src: plaat(toon), alt: 'Schilderij bij ' + toon.t, fetchpriority: 'high' })),
    h('div.vel', null, h('div.lees', null, tekst), h('div.onder', null, l ? h('a.knop', { href: '#les-' + l.n }, af ? 'Toch nog eentje' : 'Begin') : h('a.knop', { href: '#quiz' }, 'Korte quiz'), g > 0 ? links : h('p.waar', { style: 'text-align:center;margin-top:12px' }, 'Duurt een minuut'))));
  zet(s); tip(s);
}

/* ---------- Eén werk: gok, ontknoping, om te onthouden ---------- */
function speel(l, opt) {
  let stap = 0, gok = null; const opties = hussel(l.o), stappen = opt.quiz ? 2 : 3;
  const img = h('img', { src: plaat(l), alt: 'Schilderij bij ' + l.t }), beeld = h('div.beeld', null, img), vel = h('div.vel', { 'aria-live': 'polite' });
  const blokjes = h('div.balk', null, Array.from({ length: opt.quiz ? opt.van : stappen }, () => h('i', { 'aria-hidden': 'true' })), h('a.sluit', { href: '#', 'aria-label': 'Stoppen' }));
  beeld.append(blokjes);
  const stand = [['30%', 1.12], ['70%', 1.3], ['50%', 1]];
  function verder() { if (stap === 0 && gok === null) return; if (stap === stappen - 1) return opt.klaar(gok === l.o[0]); stap++; teken(true); }
  function terug() { if (stap > 0) { stap--; teken(true); } }
  function teken(beweeg) {
    img.style.setProperty('--x', stand[stap][0]); img.style.setProperty('--z', stand[stap][1]);
    blokjes.querySelectorAll('i').forEach((b, i) => b.classList.toggle('vol', i <= (opt.quiz ? opt.nr : stap)));
    let boven, onder;
    if (stap === 0) {
      boven = [kop(l.t, 'h2'), h('p', null, l.a), h('p.vraag', null, l.v)];
      onder = h('div.keuzes', null, opties.map(o => h('button.keuze', { type: 'button', onclick: () => { gok = o; verder(); } }, o)));
    } else if (stap === 1) {
      const goed = gok === l.o[0];
      boven = [h('p.uitslag', null, goed ? 'Goed gegokt.' : 'Het ging anders.'), h('h2', { tabindex: -1 }, l.o[0]), h('p', null, l.r)];
      onder = knop(opt.quiz && opt.nr === opt.van - 1 ? 'Naar de uitslag' : 'Verder', verder);
    } else {
      boven = [h('h2.citaat' + (l.q.length > 95 ? '.lang' : ''), { tabindex: -1 }, '“' + l.q.replace(/“/g, '‘').replace(/”/g, '’') + '”'), h('p.waar', null, l.qw), h('p.onthoud', null, h('b', null, 'Om te onthouden'), l.m)];
      onder = knop(klaar(l.n) ? 'Klaar' : 'Hang het op', verder);
    }
    vel.replaceChildren(h('div.lees.stap', null, boven), h('div.onder', null, onder));
    if (beweeg) richt();
  }
  const s = h('div.scherm', null, beeld, vel); let x0 = null, y0 = 0;
  s.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  s.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.8) return; if (dx < 0) { if (stap < stappen - 1) verder(); } else terug(); }, { passive: true });
  teken(false); zet(s);
}
function les(n) {
  const l = WERK.find(x => x.n === n), v = volgende();
  if (!l || (!klaar(n) && l !== v)) return location.replace('#');
  const nieuw = !klaar(n);
  speel(l, { klaar: () => { if (!nieuw) { location.hash = '#verzameling'; return; } bewaar(n); opgehangen(l); } });
}
function opgehangen(l) {
  const v = volgende(), H = window.KORT[l.h], uit = H.w.every(x => klaar(x.n)); haalVast(v);
  const img = h('img', { src: '../img/lijst-' + l.img + '.jpg', alt: 'Schilderij bij ' + l.t + ', in een lijst' });
  zet(h('div.scherm', null, h('div.muur', null, img), h('div.vel', null, h('div.lees', null, kop('Het hangt'), h('p', null, telling() + '.'), uit ? h('p', null, 'Hoofdstuk uit: ' + H.t + '.') : v && h('p', null, 'Hierna: ' + v.t + '.')),
    h('div.onder', null, h('a.knop', { href: '#' }, 'Tot morgen'), h('div.rij', null, h('a', { href: '../#les-' + l.n }, 'Lees het hele verhaal'), v && h('a', { href: '#les-' + v.n }, 'Nog eentje'))))));
  richt();
}

/* ---------- Quiz over wat je al hebt ---------- */
function quiz() {
  const lijst = hussel(gedaan()).slice(0, 5); let nr = 0, goed = 0;
  if (lijst.length < 3) return location.replace('#');
  const door = () => speel(lijst[nr], { quiz: true, nr, van: lijst.length, klaar: ja => { if (ja) goed++; if (++nr < lijst.length) { haalVast(lijst[nr + 1]); door(); return richt(); } uitslag(); } });
  const uitslag = () => { const l = lijst[lijst.length - 1];
    zet(h('div.scherm', null, h('div.beeld.kijk', null, h('img', { src: plaat(l), alt: '' })), h('div.vel', null, h('div.lees', null, kop(goed + ' van de ' + lijst.length + ' goed'), h('p', null, goed === lijst.length ? 'Alles onthouden. Vertel er vandaag eentje door.' : goed >= lijst.length / 2 ? 'Mooi. Wat je miste, komt vanzelf terug.' : 'Geeft niet. Door het nog eens te zien, blijft het hangen.')), h('div.onder', null, knop('Nog een keer', () => { quiz(); richt(); }), h('div.rij', null, h('a', { href: '#' }, 'Terug')))))); richt(); };
  haalVast(lijst[1]); door();
}

/* ---------- Verzameling ---------- */
function verzameling() {
  const v = volgende();
  zet(h('div.lijst', null, h('div.kop', null, kop('Mijn verzameling'), h('a', { href: '#' }, 'Terug')), h('p.waar', null, telling()),
    window.KORT.map((H, i) => { const g = H.w.filter(l => klaar(l.n)).length; if (!g && !(v && v.h === i)) return null;
      return h('section', null, h('h2', null, H.t), h('p.tel', null, g + ' van ' + H.w.length), h('ul.tegels', null, H.w.map(l => h('li', null, klaar(l.n) ? h('a', { href: '#les-' + l.n }, h('img', { src: klein(l), alt: l.t, loading: 'lazy' })) : v && l.n === v.n ? h('a.nu', { href: '#les-' + l.n }, 'Volgende') : h('span.dicht', null, h('span.sr', null, 'Nog niet verzameld')))))); }),
    h('div.voet', null, h('a.knop', { href: '../' }, 'Naar het grote museum'), h('p', null, 'Daar staan de hele verhalen, de 3D-wandeling en de knop om je voortgang mee te nemen naar een ander apparaat.'))));
}

/* ---------- Tip: zet hem op je beginscherm ---------- */
const los = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const appel = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let vraagOp = null, tipWeg = false; try { tipWeg = !!localStorage.getItem('giornata-kort-tip'); } catch (e) { /* niets */ }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); vraagOp = e; const s = app.querySelector('.scherm'); if (!location.hash.slice(1) && s) tip(s); });
function tip(s) {
  if (los || tipWeg || !(appel || vraagOp) || s.querySelector('.tip')) return;
  const weg = () => { tipWeg = true; try { localStorage.setItem('giornata-kort-tip', '1'); } catch (e) { /* niets */ } t.remove(); };
  const t = h('div.tip', { role: 'region', 'aria-label': 'Op je beginscherm' }, h('h2', null, 'Zet hem op je beginscherm'),
    h('p', null, appel ? 'Tik op de deelknop van je browser en kies ‘Zet op beginscherm’. Open hem daarna steeds via dat icoon, want daar wordt je voortgang apart bewaard.' : 'Dan open je hem met één tik, ook zonder internet.'),
    vraagOp ? knop('Zet op beginscherm', () => { const v = vraagOp; vraagOp = null; weg(); v.prompt(); }) : knop('Begrepen', weg), vraagOp && h('div.rij', null, h('button', { type: 'button', onclick: weg }, 'Nu niet')));
  s.append(t);
}

/* ---------- Welke pagina ---------- */
let eerste = true;
function toon() { const p = location.hash.slice(1), m = /^les-(\d+)$/.exec(p); if (m) les(+m[1]); else if (p === 'verzameling') verzameling(); else if (p === 'quiz') quiz(); else begin(); if (!eerste) richt(); eerste = false; }
addEventListener('hashchange', toon);
let laatsteDag = dag(); addEventListener('visibilitychange', () => { if (!document.hidden && dag() !== laatsteDag) { laatsteDag = dag(); if (!location.hash.slice(1)) begin(); } });
toon();
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(() => haalVast(volgende())).catch(() => {}));
})();
