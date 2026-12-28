/* Het levende schilderij: diepte, een lamp die echte schaduwen maakt, verf die oplicht, en vuur, sneeuw, regen, zand of mist waar dat past.
   Diepte komt uit ../img/diepte-<naam>.jpg (licht = dichtbij), de regie uit scenes.js. */
window.DOEK = (() => {
'use strict';
const stil = () => matchMedia('(prefers-reduced-motion: reduce)').matches, klem = (v, a, b) => Math.max(a, Math.min(b, v));
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform sampler2D t, dp; uniform vec2 r, im, lamp, kijk, V; uniform float T, vloed, dim, hoog, soort, zoom, kan, vlam, kaal; uniform vec4 bron[3];
const vec3 BG = vec3(.047,.082,.066);
float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }
float D(vec2 u){ return texture2D(dp, clamp(u, .004, .996)).r; }
float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
float stip(vec2 u, float n, vec2 v, float g, float rek){ u = u * n + v * T; vec2 c = floor(u), f = fract(u) - .5; float a = hs(c), b = hs(c + 17.3); vec2 o = (vec2(a, b) - .5) * .7; o += .12 * vec2(sin(T * .9 + a * 40.), cos(T * .7 + b * 40.)); vec2 d = f - o; d.y *= rek; return smoothstep(g * (.4 + a), 0., length(d)) * step(.45, b) * (.55 + .45 * sin(T * (1. + a * 2.) + b * 30.)); }
// Kijkt door het vlak heen: zoekt vanaf dichtbij het eerste punt dat in de weg staat.
vec2 door(vec2 uv, vec2 w){ float s = 1. / 9., h = 1., vh = 1., vd = 1.; vec2 p = uv + w * .6, q = p; for (int i = 0; i < 9; i++) { h -= s; p = uv + w * (h - .4); float d = D(p); if (d >= h) { float a = vh - vd, b = d - h; return mix(q, p, clamp(a / (a + b + 1e-4), 0., 1.)); } vh = h; vd = d; q = p; } return p; }
void main(){
  vec2 f = vec2(gl_FragCoord.x, r.y - gl_FragCoord.y), v = vec2(r.x, r.y * hoog);
  if (kaal < .5 && hoog < .999 && f.y >= v.y) { gl_FragColor = vec4(BG + (hs(f + fract(T) * 31.) - .5) * .018, 1.); return; }
  float s = max(v.x / im.x, v.y / im.y) * zoom; vec2 ruim = max(vec2(0.), 1. - v / (im * s)), sch = 1. / (im * s);
  vec2 uv0 = (f - v * .5) * sch + .5 + (kijk - .5) * ruim, luv = (lamp * v - v * .5) * sch + .5 + (kijk - .5) * ruim;
  uv0 = .5 + (uv0 - .5) * .94; luv = .5 + (luv - .5) * .94;
  vec2 uv = door(uv0, V);
  float dd = D(uv);
  for (int i = 0; i < 3; i++) { vec4 b = bron[i]; if (b.w == 1.) { float n = distance(uv * vec2(1.26, 1.), b.xy * vec2(1.26, 1.)) / (b.z * 2.2); uv.x += sin(uv.y * 90. - T * 5.) * .0016 * smoothstep(1., .0, n); } }
  if (soort == 4.) uv.x += sin(uv.y * 70. + T * 2.4) * .0009 * smoothstep(.35, .0, dd);
  vec3 k = texture2D(t, clamp(uv, .002, .998)).rgb;
  float L = lum(k), m = min(r.x, v.y), fl = 1. + .05 * sin(T * 9.1) * sin(T * 5.3) + .03 * sin(T * 17.);
  // lamp in je hand
  vec2 naar = luv - uv, ri = normalize(naar * vec2(1.26, 1.) + 1e-4) * vec2(.794, 1.);
  float d = distance(f, lamp * v) / m, hart = smoothstep(.60 * fl, .06, d);
  float bol = clamp((dd - D(uv + ri * .016)) * 7., -1., 1.), verf = clamp((L - lum(texture2D(t, clamp(uv + ri * .0016, .002, .998)).rgb)) * 5., -1., 1.);
  bol *= smoothstep(.10, .46, dd);
  float occ = 0., j = hs(f + fract(T) * 7.) * .12;
  if (vloed < .98) for (int i = 1; i < 7; i++) { float a = float(i) / 7. * .8 + j; occ = max(occ, D(uv + naar * a) - dd - .05 - a * .42); }
  float schaduw = 1. - .86 * smoothstep(.0, .15, occ) * smoothstep(.03, .26, dd);
  float reik = mix(.72, 1.16, smoothstep(.0, .9, dd));
  float g = hart * schaduw * reik * fl * vlam;
  float vorm = 1. + bol * .55 + verf * .5;
  vec3 nacht = k * vec3(.045, .064, .078) + vec3(.004, .008, .008);
  vec3 bij = k * vec3(1.16, 1.02, .82) * g * 1.34 * vorm + vec3(1., .86, .6) * pow(max(0., verf * .6 + bol * .4), 2.) * g * .22;
  vec3 donker = nacht + bij + vec3(.95, .62, .25) * .05 * smoothstep(.7, 0., d) * vlam;
  donker = donker / (1. + .16 * donker * donker);
  // het licht is aan
  float glans = verf * .16 + bol * .14 * hart;
  vec3 dag = k * (1. + glans) * mix(1., 1.12, hart * .5) * mix(.9, 1.05, smoothstep(0., .8, dd));
  vec3 c = mix(donker, dag, vloed);
  // lichtbronnen in het schilderij zelf
  for (int i = 0; i < 3; i++) { vec4 b = bron[i]; if (b.w < .5) continue; float n = distance(uv * vec2(1.26, 1.), b.xy * vec2(1.26, 1.)) / max(b.z, .01); float w = b.w == 1. ? .72 + .28 * ns(vec2(T * 6. + b.x * 40., 1.)) * (1. + .4 * sin(T * 13. + b.y * 30.)) : .9 + .1 * sin(T * .6 + b.x * 9.); vec3 kl = b.w == 1. ? vec3(1., .52, .18) : b.w == 2. ? vec3(1., .86, .6) : vec3(.62, .76, 1.); float gl = exp(-n * n * 1.6) + .35 * exp(-n * 1.3); c += (k * 1.1 + kl * .16) * kl * gl * w * mix(.62, .3, vloed); }
  // deeltjes, voor en achter de dingen
  vec2 q = f / r.x + V * 6.; float x = 0., ver = smoothstep(.62, .4, dd), g2 = clamp(max(g, vloed * .85), 0., 1.); vec3 kl = vec3(1., .86, .6);
  if (soort == 1.) { x = stip(q, 7., vec2(.12, .55), .07, .7) + stip(q, 13., vec2(-.1, .9), .08, .7) * ver; kl = vec3(1., .5, .14); g2 = max(g2, .7); }
  else if (soort == 2.) { x = stip(q, 6., vec2(.16, -.5), .08, 1.) + stip(q, 13., vec2(.3, -1.), .10, 1.) * ver + .6 * stip(q, 26., vec2(.4, -1.6), .13, 1.) * ver; kl = vec3(.95, .97, 1.); }
  else if (soort == 3.) { x = .5 * stip(q + vec2(q.y * .16, 0.), 20., vec2(0., -17.), .10, .12) + .35 * stip(q + vec2(q.y * .13, 0.), 34., vec2(0., -24.), .12, .14) * ver; kl = vec3(.75, .85, .95); float b = step(.985, hs(vec2(floor(T * .7), 3.))) * step(.4, fract(T * 9.)); c += k * vec3(.7, .85, 1.1) * b * .9; }
  else if (soort == 4.) { x = .7 * stip(q, 12., vec2(-.8, -.05), .06, 2.) + .6 * stip(q, 22., vec2(-1.7, -.1), .08, 2.) * ver; kl = vec3(1., .84, .58); c += vec3(.9, .66, .38) * .10 * ns(q * vec2(3., 9.) + vec2(-T * .5, 0.)) * smoothstep(.5, .1, dd) * g2; }
  else if (soort == 5.) { float mi = ns(q * vec2(2.6, 6.) + vec2(T * .12, 0.)) * .6 + ns(q * vec2(5., 12.) - vec2(T * .17, 0.)) * .4; c = mix(c, vec3(.74, .80, .80) * (.12 + .8 * g2), .42 * mi * mi * smoothstep(.75, .25, dd) * smoothstep(.15, .7, uv.y)); x = .35 * stip(q, 9., vec2(.05, .06), .035, 1.); }
  else if (soort == 6.) { x = stip(q, 6., vec2(.05, .09), .045, 1.) + .7 * stip(q, 11., vec2(-.07, .12), .05, 1.) * ver; kl = vec3(1., .92, .52); g2 = max(g2, .55); }
  else x = .6 * stip(q, 9., vec2(.05, .06), .035, 1.) + .4 * stip(q, 16., vec2(-.06, .08), .045, 1.) * ver;
  c += kl * x * (.12 + .88 * g2) * kan;
  c *= 1. - dim;
  c = mix(c, BG, smoothstep(.62, 1., f.y / v.y) * (1. - step(.999, hoog) * .55) * (1. - kaal));
  c *= mix(mix(.55, 1., smoothstep(0., .13, f.y / r.y)), 1., kaal);
  vec2 ra = f / r - .5; c *= mix(1., 1. - dot(ra, ra) * .9, kaal);
  c += (hs(f + fract(T) * 31.) - .5) * .018;
  gl_FragColor = vec4(c, 1.);
}`;
// Kantelen van de telefoon: werkt vanzelf op Android, op een iPhone na toestemming (zie kantel()).
const K = { x: 0, y: 0, b0: null, g0: null, aan: 0 };
addEventListener('deviceorientation', e => { if (e.beta == null || e.gamma == null) return; if (K.b0 === null) { K.b0 = e.beta; K.g0 = e.gamma; } K.b0 += (e.beta - K.b0) * .004; K.g0 += (e.gamma - K.g0) * .004; K.x = klem((e.gamma - K.g0) / 22, -1, 1); K.y = klem((e.beta - K.b0) / 22, -1, 1); K.aan = 1; });
let A = null;
function start() {
  const el = document.createElement('canvas'), gl = el.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return null;
  const maak = (soort, bron) => { const x = gl.createShader(soort); gl.shaderSource(x, bron); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram(); gl.attachShader(p, maak(gl.VERTEX_SHADER, VS)); gl.attachShader(p, maak(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['t', 'dp', 'r', 'im', 'lamp', 'kijk', 'V', 'T', 'vloed', 'dim', 'hoog', 'soort', 'zoom', 'kan', 'vlam', 'kaal', 'bron'].forEach(n => { U[n] = gl.getUniformLocation(p, n); });
  const tex = e => { gl.activeTexture(gl.TEXTURE0 + e); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(e ? [102, 102, 102] : [12, 21, 17])); };
  tex(0); tex(1); gl.uniform1i(U.t, 0); gl.uniform1i(U.dp, 1);
  const N = { vloed: 0, dim: 0, hoog: .62, zoom: 1.06, kaal: 0, lx: .5, ly: .5, kx: .5, ky: .5, kan: 0, vx: 0, vy: 0 }, D = { ...N }; let im = [1560, 1240], scene = {}, bronnen = new Float32Array(12), naam = '', geladen = false, vast = null, vinger = 0, t0 = 0, loopt = 0, kwijt = false, begin = 0, traag = 0, schaal = 1.6;
  el.addEventListener('webglcontextlost', () => { if (!kwijt) weg(); });
  const weg = () => { kwijt = true; cancelAnimationFrame(loopt); loopt = 0; herstel(zelf); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !kwijt && gl.isContextLost()) weg(); });
  // Buiten beeld (in de gang) of bijna donker (in het verhaal) tekent hij niet of minder
  let zicht = true, rond = 0; if (window.IntersectionObserver) new IntersectionObserver(x => { zicht = x[x.length - 1].isIntersecting; }).observe(el);
  // Van een punt in het schilderij (0..1) naar kijkrichting en plek op het scherm
  function mik(px, py) { const w = el.width || 390, h = (el.height || 844) * N.hoog, s = Math.max(w / im[0], h / im[1]) * N.zoom, rx = Math.max(0, 1 - w / (im[0] * s)), ry = Math.max(0, 1 - h / (im[1] * s)); const ux = .5 + (px - .5) / .94, uy = .5 + (py - .5) / .94; const kx = rx > .001 ? klem(.5 + (ux - .5) / rx, 0, 1) : .5, ky = ry > .001 ? klem(.5 + (uy - .5) / ry, 0, 1) : .5; return [kx, ky, klem(.5 + (ux - .5 - (kx - .5) * rx) * im[0] * s / w, .06, .94), klem(.5 + (uy - .5 - (ky - .5) * ry) * im[1] * s / h, .08, .8)]; }
  function teken(t) {
    loopt = 0; if (!el.isConnected || kwijt) return;
    const dt = Math.min(.05, (t - t0) / 1000 || .016), rust = stil(), s = t / 1000; if (t0 && !document.hidden && t - t0 < 200) { traag += ((t - t0) - traag) * .05; if (traag > 40 && schaal > 1.1 && s - begin > 1.5) { schaal = Math.max(1.1, schaal * .85); traag = 20; } } t0 = t;
    if (!document.hidden && zicht && !(N.dim > .7 && Math.abs(N.dim - D.dim) < .02 && ++rond % 4)) {
      const dq = Math.min(devicePixelRatio || 1, schaal), w = Math.round(el.clientWidth * dq), h = Math.round(el.clientHeight * dq); if (w && h && (el.width !== w || el.height !== h)) { el.width = w; el.height = h; }
      const w0 = Math.max(0, s - begin - .5), route = scene.r && scene.r.length ? scene.r : [[.35, .5], [.65, .45], [.5, .5]], f = scene.f || [.5, .5];
      if (vast) { const q = mik(...f); D.kx = q[0]; D.ky = q[1]; D.lx = N.lx = vast[0]; D.ly = N.ly = vast[1]; }
      else if (t > vinger) { const stapn = w0 / 3.4, i = Math.floor(stapn), z = Math.min(1, (stapn - i) * 1.5), e = z * z * (3 - 2 * z), a = route[i % route.length], b = route[(i + 1) % route.length], doel = D.vloed > .5 || rust ? f : [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e], q = mik(doel[0], doel[1]); D.kx = q[0]; D.ky = q[1]; D.lx = q[2] + (rust ? 0 : .02 * Math.sin(s * 1.7)); D.ly = q[3] + (rust ? 0 : .015 * Math.sin(s * 2.3)); }
      else { D.kx = klem(N.kx + (D.lx - .5) * .5, 0, 1); D.ky = klem(N.ky + (D.ly - .5) * .3, 0, 1); }
      D.vx = rust ? 0 : klem(Math.sin(s * .42) * .55 + (N.lx - .5) * .5 * (1 - N.vloed) + K.x * 1.3, -1.3, 1.3) * .034; D.vy = rust ? 0 : klem(Math.cos(s * .33) * .4 + K.y, -1.2, 1.2) * .024;
      const naar = (k, v) => { N[k] = rust ? D[k] : N[k] + (D[k] - N[k]) * (1 - Math.exp(-dt * v)); }, hand = t < vinger ? 13 : 3.2;
      naar('vloed', 1.9); naar('dim', 7); naar('hoog', 5); naar('zoom', .9); naar('lx', hand); naar('ly', hand); naar('kx', 1.6); naar('ky', 1.6); naar('vx', 4); naar('vy', 4); D.kan = geladen ? 1 : 0; naar('kan', 2); N.kaal = D.kaal;
      const v = s - begin - .25, vlam = rust ? 1 : v < 0 ? 0 : v < .07 ? .8 : v < .16 ? .12 : v < .27 ? 1 : v < .36 ? .35 : Math.min(1, .7 + (v - .36) * .5);
      gl.viewport(0, 0, el.width, el.height); gl.uniform2f(U.r, el.width, el.height); gl.uniform2f(U.im, im[0], im[1]); gl.uniform2f(U.lamp, N.lx, N.ly); gl.uniform2f(U.kijk, N.kx, N.ky); gl.uniform2f(U.V, N.vx, N.vy); gl.uniform4fv(U.bron, bronnen);
      gl.uniform1f(U.T, rust ? 3 : s % 1000); gl.uniform1f(U.vloed, N.vloed); gl.uniform1f(U.dim, geladen ? N.dim : 1); gl.uniform1f(U.hoog, N.hoog); gl.uniform1f(U.soort, scene.d || 0); gl.uniform1f(U.zoom, N.zoom); gl.uniform1f(U.kan, rust ? 0 : N.kan); gl.uniform1f(U.vlam, vlam); gl.uniform1f(U.kaal, N.kaal);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    loopt = requestAnimationFrame(teken);
  }
  const wijs = e => { const b = el.getBoundingClientRect(); D.lx = klem((e.clientX - b.left) / b.width, 0, 1); D.ly = klem((e.clientY - b.top) / (b.height * N.hoog), 0, 1); vinger = performance.now() + 2200; };
  const zelf = { el, wijs, D, N, lamp(v) { vast = v; }, stand: () => ({ naam, vast }),
    laad(n) {
      begin = performance.now() / 1000; vinger = 0; scene = (window.SCENES || {})[n] || {}; bronnen.fill(0); (scene.b || []).slice(0, 3).forEach((b, i) => bronnen.set([b[0], b[1], b[2], b[3]], i * 4));
      const p0 = mik(...((scene.r || [])[0] || [.5, .5])); N.kx = p0[0]; N.ky = p0[1]; N.lx = p0[2]; N.ly = p0[3]; schaal = 1.6; if (n === naam && geladen) return; naam = n; geladen = false;
      const haal = u => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
      const vlak = () => { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([102, 102, 102])); };
      haal('../img/' + n + '.jpg').then(i => i || haal('../img/klein-' + n + '.jpg')).then(i => { if (naam !== n || kwijt) return; const vak = el.parentNode; if (!i) { if (vak) vak.classList.add('mis'); return; } im = [i.naturalWidth, i.naturalHeight]; gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); vlak(); geladen = true; begin = performance.now() / 1000; const q = mik(...((scene.r || [])[0] || [.5, .5])); N.kx = q[0]; N.ky = q[1]; N.lx = q[2]; N.ly = q[3];
        return haal('../img/diepte-' + n + '.jpg?v=2').then(d => { if (d && naam === n && !kwijt) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, d); } }); }).catch(() => {}); },
    draai() { t0 = 0; if (!loopt) loopt = requestAnimationFrame(teken); } };
  return zelf;
}
// De telefoon kan het beeld weggooien als de app op de achtergrond staat: dan een nieuw doek, of anders het gewone plaatje.
function herstel(oud) {
  const vak = oud.el.parentNode, st = oud.stand(); if (A === oud) A = null; if (!vak) return;
  try { A = start(); } catch (e) { A = null; }
  if (A) { Object.assign(A.D, oud.D); Object.assign(A.N, oud.N); A.lamp(st.vast); A.laad(st.naam); vak.replaceChild(A.el, oud.el); requestAnimationFrame(() => A && A.draai()); }
  else { const i = new Image(); i.src = '../img/' + st.naam + '.jpg'; i.alt = ''; vak.replaceChild(i, oud.el); vak.classList.add('plat', 'aan'); }
}
/* Geeft een vak met het schilderij erin. zet({ vloed, dim, hoog, zoom, kaal }) stuurt het licht; kaal = zonder verloop, voor in een lijst. */
function doek(naam, alt, begin) {
  const vak = document.createElement('div'); vak.className = 'doek'; if (alt) { vak.setAttribute('role', 'img'); vak.setAttribute('aria-label', alt); } else vak.setAttribute('aria-hidden', 'true');
  if (!A) { try { A = start(); } catch (e) { A = null; } }
  if (!A) { const i = new Image(); i.src = '../img/' + naam + '.jpg'; i.alt = ''; const f = ((window.SCENES || {})[naam] || {}).f; if (f) i.style.objectPosition = f[0] * 100 + '% 50%'; vak.append(i); vak.classList.add('plat'); const zet = o => { if (o.vloed != null) vak.classList.toggle('aan', o.vloed > .5); if (o.dim != null) i.style.opacity = 1 - o.dim; if (o.hoog != null) i.style.height = o.hoog * 100 + '%'; if (o.kaal != null) vak.classList.toggle('kaal', !!o.kaal); }; zet(begin || {}); return { el: vak, zet, wijs() {} }; }
  const a = A, doe = o => { for (const k in o) if (k !== 'meteen' && k !== 'lamp') { A.D[k] = o[k]; if (o.meteen) A.N[k] = o[k]; } }, mijn = () => A && A.el.parentNode === vak, zet = o => { if (mijn()) doe(o); };
  doe({ vloed: 0, dim: 0, hoog: .62, zoom: 1.06, kaal: 0, ...begin, meteen: true }); a.N.kan = 0; a.lamp((begin && begin.lamp) || null); a.laad(naam); vak.append(a.el); requestAnimationFrame(() => a.draai());
  return { el: vak, zet, wijs: e => { if (mijn()) A.wijs(e); } };
}
// iPhone vraagt eerst toestemming om te mogen meebewegen
doek.magKantelen = () => typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
doek.kantel = async () => { try { return (await DeviceOrientationEvent.requestPermission()) === 'granted'; } catch (e) { return false; } };
return doek;
})();
