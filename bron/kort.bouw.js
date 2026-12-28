/* Maakt docs/kort/lessen.js uit de gewone lessen en de korte teksten. Draai: node bron/kort.bouw.js */
const fs = require('fs'), path = require('path'), docs = path.join(__dirname, '..', 'docs');
global.window = {};
const nr = f => +f.split('-')[1];
['lessen.js', 'extra.js', ...fs.readdirSync(docs).filter(f => /^les-\d/.test(f)).sort((a, b) => nr(a) - nr(b)), 'verhaal.js'].forEach(f => (0, eval)(fs.readFileSync(path.join(docs, f), 'utf8')));
const K = require('./kort.teksten.js');
const uit = window.VERHAAL.map(h => ({ t: h.t, z: h.z, w: h.w.map(([n, brug]) => { const l = window.LESSEN[n - 1], [a, v, goed, f1, f2, r, m] = K[n]; return { n, t: l.t, w: l.w, img: l.img, brug, a, v, o: [goed, f1, f2], r, m, s: l.v, q: l.c.q, qw: l.c.w }; }) }));
fs.writeFileSync(path.join(docs, 'kort', 'lessen.js'), '/* Gemaakt met bron/kort.bouw.js */\nwindow.KORT = ' + JSON.stringify(uit) + ';\n');
