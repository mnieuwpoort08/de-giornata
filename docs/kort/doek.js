/* Het schilderij in het donker: een lamp zoekt eroverheen, en als je het weet gaat het licht aan. Met zand, vonken, sneeuw of regen waar dat past. */
window.DOEK = (() => {
'use strict';
const SOORT = { nineve: 1, vuur: 1, kachel: 1, olifanten: 2, sneeuw: 2, stekels: 2, storm: 3, schipbreuk: 3, ramses: 4, goud: 4, steppe: 4 };
const stil = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform sampler2D t; uniform vec2 r, im, lamp, kijk; uniform float T, vloed, dim, hoog, soort, zoom, kan;
const vec3 BG = vec3(.047,.082,.066);
float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float stip(vec2 u, float n, vec2 v, float g, float rek){ u = u * n + v * T; vec2 c = floor(u), f = fract(u) - .5; float a = hs(c), b = hs(c + 17.3); vec2 o = (vec2(a, b) - .5) * .7; o += .12 * vec2(sin(T * .9 + a * 40.), cos(T * .7 + b * 40.)); vec2 d = f - o; d.y *= rek; return smoothstep(g * (.4 + a), 0., length(d)) * step(.45, b) * (.55 + .45 * sin(T * (1. + a * 2.) + b * 30.)); }
void main(){
  vec2 f = vec2(gl_FragCoord.x, r.y - gl_FragCoord.y), v = vec2(r.x, r.y * hoog);
  float s = max(v.x / im.x, v.y / im.y) * zoom; vec2 ruim = max(vec2(0.), 1. - v / (im * s));
  vec2 uv = (f - v * .5) / (im * s) + .5 + (kijk - .5) * ruim;
  if (soort == 1. || soort == 4.) uv.x += sin(uv.y * 70. + T * 2.4) * .0011 * smoothstep(.2, .8, uv.y);
  vec3 k = texture2D(t, clamp(uv, .001, .999)).rgb;
  float m = min(r.x, v.y), fl = 1. + .05 * sin(T * 9.1) * sin(T * 5.3) + .03 * sin(T * 17.);
  float d = distance(f, lamp * v) / m, l = smoothstep(.50 * fl, .12, d);
  vec3 nacht = k * vec3(.055, .075, .085), licht = k * mix(vec3(1.), vec3(1.10, 1.01, .86), 1. - vloed);
  float g = clamp(max(l, vloed), 0., 1.);
  vec3 c = mix(nacht, licht, g) + vec3(.95, .62, .25) * .06 * smoothstep(.62, 0., d) * (1. - vloed);
  vec2 q = f / r.x; float x = 0.; vec3 kl = vec3(1., .86, .6);
  if (soort == 1.) { x = stip(q, 7., vec2(.12, .55), .07, .7) + stip(q, 13., vec2(-.1, .9), .08, .7); kl = vec3(1., .5, .14); }
  else if (soort == 2.) { x = stip(q, 8., vec2(.18, -.55), .075, 1.) + stip(q, 15., vec2(.3, -1.), .10, 1.) + .6 * stip(q, 26., vec2(.4, -1.6), .13, 1.); kl = vec3(.95, .97, 1.); }
  else if (soort == 3.) { x = .55 * stip(q + vec2(q.y * .16, 0.), 22., vec2(0., -17.), .10, .12); kl = vec3(.75, .85, .95); }
  else if (soort == 4.) { x = .7 * stip(q, 12., vec2(-.8, -.05), .06, 2.) + .6 * stip(q, 22., vec2(-1.7, -.1), .08, 2.); kl = vec3(1., .84, .58); }
  else x = .55 * stip(q, 9., vec2(.05, .06), .035, 1.) + .4 * stip(q, 16., vec2(-.06, .08), .045, 1.);
  c += kl * x * (.18 + .82 * g) * kan;
  c *= 1. - dim;
  c = mix(c, BG, smoothstep(.62, 1., f.y / v.y) * (1. - step(.999, hoog) * .55));
  c *= mix(.55, 1., smoothstep(0., .13, f.y / r.y));
  gl_FragColor = vec4(c, 1.);
}`;
let A = null;
function start() {
  const el = document.createElement('canvas'), gl = el.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return null;
  const maak = (soort, bron) => { const x = gl.createShader(soort); gl.shaderSource(x, bron); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram(); gl.attachShader(p, maak(gl.VERTEX_SHADER, VS)); gl.attachShader(p, maak(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); gl.useProgram(p); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['t', 'r', 'im', 'lamp', 'kijk', 'T', 'vloed', 'dim', 'hoog', 'soort', 'zoom', 'kan'].forEach(n => { U[n] = gl.getUniformLocation(p, n); });
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
  const N = { vloed: 0, dim: 0, hoog: .62, zoom: 1.06, lx: .5, ly: .5, kx: .5, ky: .5, kan: 0 }, D = { ...N }; let im = [1560, 1240], soort = 0, naam = '', geladen = false, vinger = 0, t0 = 0, loopt = 0, kwijt = false, begonnen = 0;
  el.addEventListener('webglcontextlost', () => { kwijt = true; cancelAnimationFrame(loopt); loopt = 0; A = null; });
  function teken(t) {
    loopt = 0; if (!el.isConnected || kwijt) return;
    const dt = Math.min(.05, (t - t0) / 1000 || .016), rust = stil(), s = t / 1000; t0 = t;
    if (!document.hidden) {
      const dp = Math.min(devicePixelRatio || 1, 1.6), w = Math.round(el.clientWidth * dp), h = Math.round(el.clientHeight * dp); if (w && h && (el.width !== w || el.height !== h)) { el.width = w; el.height = h; }
      if (t > vinger) { const w = s - begonnen; D.lx = rust ? .5 : .5 + .34 * Math.sin(w * .55); D.ly = rust ? .45 : .42 + .2 * Math.sin(w * .83); }
      D.kx = N.lx; D.ky = N.ly;
      const naar = (k, v) => { N[k] = rust ? D[k] : N[k] + (D[k] - N[k]) * (1 - Math.exp(-dt * v)); };
      naar('vloed', 2.4); naar('dim', 7); naar('hoog', 5); naar('zoom', 1.2); naar('lx', t < vinger ? 12 : 3); naar('ly', t < vinger ? 12 : 3); naar('kx', 1.4); naar('ky', 1.4); D.kan = geladen ? 1 : 0; naar('kan', 2);
      gl.viewport(0, 0, el.width, el.height); gl.uniform2f(U.r, el.width, el.height); gl.uniform2f(U.im, im[0], im[1]); gl.uniform2f(U.lamp, N.lx, N.ly); gl.uniform2f(U.kijk, N.kx, N.ky);
      gl.uniform1f(U.T, rust ? 3 : s % 1000); gl.uniform1f(U.vloed, N.vloed); gl.uniform1f(U.dim, geladen ? N.dim : 1); gl.uniform1f(U.hoog, N.hoog); gl.uniform1f(U.soort, soort); gl.uniform1f(U.zoom, N.zoom); gl.uniform1f(U.kan, rust ? 0 : N.kan);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    loopt = requestAnimationFrame(teken);
  }
  const wijs = e => { const b = el.getBoundingClientRect(); D.lx = (e.clientX - b.left) / b.width; D.ly = Math.min(1, (e.clientY - b.top) / (b.height * N.hoog)); vinger = performance.now() + 1600; };
  return { el, wijs, D, N,
    laad(n) { begonnen = performance.now() / 1000; N.lx = N.kx = .5; N.ly = N.ky = .42; if (n === naam && geladen) return; naam = n; geladen = false; soort = SOORT[n] || 0; const i = new Image(); i.onload = () => { if (naam !== n) return; im = [i.naturalWidth, i.naturalHeight]; try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); geladen = true; } catch (e) { /* blijft donker */ } }; i.src = '../img/' + n + '.jpg'; },
    draai() { if (!loopt) loopt = requestAnimationFrame(teken); } };
}
/* Geeft een vak met het schilderij erin. zet({ vloed, dim, hoog, zoom, meteen }) stuurt het licht. */
return function doek(naam, alt, begin) {
  const vak = document.createElement('div'); vak.className = 'doek'; vak.setAttribute('role', 'img'); vak.setAttribute('aria-label', alt || '');
  if (!A) { try { A = start(); } catch (e) { A = null; } }
  if (!A) { const i = new Image(); i.src = '../img/' + naam + '.jpg'; i.alt = ''; vak.append(i); vak.classList.add('plat'); const zet = o => { if (o.vloed != null) vak.classList.toggle('aan', o.vloed > .5); if (o.dim != null) i.style.opacity = 1 - o.dim; if (o.hoog != null) i.style.height = o.hoog * 100 + '%'; }; zet(begin || {}); return { el: vak, zet, wijs() {} }; }
  const a = A, zet = o => { for (const k in o) if (k !== 'meteen') { a.D[k] = o[k]; if (o.meteen) a.N[k] = o[k]; } };
  zet({ vloed: 0, dim: 0, hoog: .62, zoom: 1.06, meteen: true }); zet({ ...begin, meteen: true }); a.N.kan = 0; a.laad(naam); vak.append(a.el); requestAnimationFrame(() => a.draai());
  return { el: vak, zet, wijs: a.wijs };
};
})();
