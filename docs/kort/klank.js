/* Giornata: klank. Alles wordt live gemaakt met WebAudio; er zijn geen geluidsbestanden.
   window.KLANK = { aan, sfeer, licht, tik, goed, mis, lamp, hoofdstuk, blad }
   KLANK.proef(ctx) geeft een losse motor op een eigen context, alleen bedoeld om te testen. */
(function () {
  'use strict';

  var VOORUIT = 3;       // zoveel seconden worden gebeurtenissen vooruit gepland
  var WISSEL = 0.45;     // tijdconstante van de kruisfade: na 1,5 s is 96% gewisseld
  var UITLOOP = 3.4;     // daarna mag een oude sfeer worden opgeruimd

  // Eindniveau per sfeer, gemeten: piek rond -30 dBFS met het licht aan.
  var NIVEAU = {
    wind: 0.0721, vuur: 0.0814, zee: 0.0377, regen: 0.0842, storm: 0.0213, stad: 0.0549, binnen: 0.0947,
    kaars: 0.107, tuin: 0.0738, nacht: 0.0741, kathedraal: 0.0412, bergen: 0.093, rivier: 0.0591
  };
  // Aandeel galm per sfeer.
  var RUIMTE = {
    wind: 0.25, vuur: 0.12, zee: 0.2, regen: 0.15, storm: 0.3, stad: 0.4, binnen: 0.3,
    kaars: 0.45, tuin: 0.2, nacht: 0.3, kathedraal: 1.1, bergen: 0.6, rivier: 0.15
  };

  // Boventonen (sterkte van de 1e, 2e, 3e ... harmonische): de klankkleur van elk bed.
  var KLEUREN = {
    zacht: [1, 0.28, 0.1, 0.03],
    hol: [1, 0, 0.3, 0, 0.1, 0, 0.03],
    glas: [1, 0.04, 0, 0.12, 0, 0, 0.03],
    strijk: [1, 0.5, 0.34, 0.2, 0.14, 0.08, 0.05, 0.03],
    orgel: [1, 0.65, 0.28, 0.4, 0.08, 0.16, 0.03, 0.12],
    hoorn: [0.8, 1, 0.6, 0.28, 0.12, 0.05],
    donker: [1, 0.7, 0.45, 0.3, 0.15, 0.08]
  };

  function tussen(a, b) { return a + Math.random() * (b - a); }
  function kies(rij) { return rij[Math.floor(Math.random() * rij.length)]; }
  function hz(noot) { return 440 * Math.pow(2, (noot - 69) / 12); }
  function klem(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  /* ---------- de motor: alle klank op één context ---------- */

  function maakMotor(ctx) {
    var sr = ctx.sampleRate;
    var buffers = {}, golven = {};
    var losse = new Set();      // lopende eenmalige stemmen
    var levend = 0;             // teller van alle nog aangesloten knopen
    var huidig = null, stervend = [];
    var laatst = {};

    function knoop(k) { levend++; return k; }
    function los(rij) {
      for (var i = 0; i < rij.length; i++) {
        try { rij[i].disconnect(); } catch (e) { /* al los */ }
        levend--;
      }
      rij.length = 0;
    }
    function versterker(w) { var g = ctx.createGain(); g.gain.value = w; return g; }
    function filter(soort, f, q) {
      var b = ctx.createBiquadFilter();
      b.type = soort; b.frequency.value = f; b.Q.value = q === undefined ? 0.5 : q;
      return b;
    }

    /* vaste keten: [sfeer > lichtfilter > lichtsterkte] + [eenmalig] > hoofd > laagaf > compressor */
    var hoofd = versterker(0), laagaf = filter('highpass', 58, 0.6);
    var pers = ctx.createDynamicsCompressor(), eind = versterker(0.7);
    pers.threshold.value = -12; pers.knee.value = 8; pers.ratio.value = 4;
    pers.attack.value = 0.004; pers.release.value = 0.22;
    hoofd.connect(laagaf); laagaf.connect(pers); pers.connect(eind); eind.connect(ctx.destination);

    var sfeerIn = versterker(1), lichtFilter = filter('lowpass', 12000, 0.4), lichtSterkte = versterker(1);
    var sfeerGalm = versterker(0), eenIn = versterker(1), eenGalm = versterker(1);
    var galm = ctx.createConvolver(), galmUit = versterker(1);
    galm.buffer = maakGalm();
    sfeerIn.connect(lichtFilter); lichtFilter.connect(lichtSterkte); lichtSterkte.connect(hoofd);
    lichtSterkte.connect(sfeerGalm); sfeerGalm.connect(galm);
    eenIn.connect(hoofd); eenGalm.connect(galm);
    galm.connect(galmUit); galmUit.connect(hoofd);

    /* ---------- eenmalig berekende buffers ---------- */

    function maakGalm() {
      var n = Math.floor(sr * 2.1), b = ctx.createBuffer(2, n, sr);
      for (var k = 0; k < 2; k++) {
        var d = b.getChannelData(k), lp = 0, start = Math.floor(sr * (0.011 + k * 0.003));
        for (var i = start; i < n; i++) {
          var t = (i - start) / sr;
          // hoge tonen sterven sneller uit, zoals in een zaal met hout en stof
          var a = 0.5 * Math.exp(-t * 1.6) + 0.05;
          lp += a * ((Math.random() * 2 - 1) - lp);
          d[i] = lp * Math.exp(-t * 3.1) * Math.min(1, t / 0.006) * Math.min(1, (n - i) / (sr * 0.2));
        }
      }
      return b;
    }

    // Een lus zonder naad: het staartje wordt over het begin heen gevloeid.
    function ruis(naam) {
      if (buffers[naam]) return buffers[naam];
      var duur = { wit: 3.1, roze: 7.3, bruin: 9.1 }[naam], n = Math.floor(sr * duur), x = Math.floor(sr * 0.25);
      var b = ctx.createBuffer(2, n, sr);
      for (var k = 0; k < 2; k++) {
        var r = new Float32Array(n + x), i, som = 0, p0 = 0, p1 = 0, p2 = 0, z = 0;
        for (i = 0; i < n + x; i++) {
          var w = Math.random() * 2 - 1;
          if (naam === 'wit') r[i] = w * 0.5;
          else if (naam === 'roze') {
            p0 = 0.99765 * p0 + w * 0.099046; p1 = 0.963 * p1 + w * 0.2965164; p2 = 0.57 * p2 + w * 1.0526913;
            r[i] = (p0 + p1 + p2 + w * 0.1848) * 0.16;
          } else { z = z * 0.996 + w * 0.06; r[i] = z; }
        }
        var d = b.getChannelData(k);
        for (i = 0; i < n; i++) {
          if (i < x) { var h = i / x * Math.PI / 2; d[i] = r[i] * Math.sin(h) + r[n + i] * Math.cos(h); } else d[i] = r[i];
          som += d[i];
        }
        som /= n;
        for (i = 0; i < n; i++) d[i] -= som;
      }
      return (buffers[naam] = b);
    }

    // Een lus met veel kleine gebeurtenissen (druppels, knetters, belletjes), rondlopend geschreven.
    function spikkels(naam, duur, aantal, korrel) {
      if (buffers[naam]) return buffers[naam];
      var n = Math.floor(sr * duur), b = ctx.createBuffer(2, n, sr);
      var l = b.getChannelData(0), r = b.getChannelData(1);
      for (var j = 0; j < aantal; j++) {
        var k = korrel(j, aantal), begin = Math.floor((k.t === undefined ? Math.random() : k.t / duur) * n) % n;
        var m = Math.floor(sr * k.duur * 6), fase = 0, op = Math.max(1, sr * (k.op || 0.0006)), pan = k.pan === undefined ? Math.random() : k.pan;
        var sterk = k.g, val = Math.exp(-1 / (sr * k.duur)), stap = 2 * Math.PI * k.f / sr, bij = 2 * Math.PI * (k.glij || 0) / sr / sr;
        var links = 1 - pan * 0.8, rechts = 0.2 + pan * 0.8, puur = 1 - k.ruis, q = begin;
        for (var i = 0; i < m; i++) {
          fase += stap; stap += bij;
          var s = Math.sin(fase) * puur;
          if (k.ruis) s += (Math.random() * 2 - 1) * k.ruis;
          s *= i < op ? sterk * i / op : sterk;
          sterk *= val;
          l[q] += s * links; r[q] += s * rechts;
          if (++q === n) q = 0;
        }
      }
      return (buffers[naam] = b);
    }

    function papier() {
      if (buffers.papier) return buffers.papier;
      var n = Math.floor(sr * 0.72), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), ritsel = 0, doel = 0;
      for (var i = 0; i < n; i++) {
        var t = i / sr;
        if (Math.random() < 260 / sr) doel = Math.pow(Math.random(), 2.2);
        ritsel += (doel - ritsel) * 0.006 * 48000 / sr;
        // oppakken, zwaai door de lucht, neervlijen
        var zwaai = Math.exp(-Math.pow((t - 0.2) / 0.11, 2)) * 0.85, neer = t > 0.4 ? Math.exp(-(t - 0.4) / 0.055) * Math.min(1, (t - 0.4) / 0.008) * 0.6 : 0;
        var pak = Math.exp(-Math.pow((t - 0.05) / 0.025, 2)) * 0.4;
        d[i] = (Math.random() * 2 - 1) * (zwaai * (0.22 + ritsel) + neer * (0.4 + ritsel) + pak * ritsel) * Math.min(1, (n - i) / (sr * 0.03)) * Math.min(1, i / 200);
      }
      return (buffers.papier = b);
    }

    function golf(naam) {
      if (golven[naam]) return golven[naam];
      var h = KLEUREN[naam], re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1);
      for (var i = 0; i < h.length; i++) im[i + 1] = h[i];
      return (golven[naam] = ctx.createPeriodicWave(re, im));
    }

    /* ---------- bouwstenen: één stem die zichzelf opruimt ---------- */

    // Hangt een bron met staart aan een uitgang. plek = een sfeer, of niets voor een eenmalig geluid.
    function speel(bron, rij, plek, naar, t, tot, pan) {
      var i, alles = [knoop(bron)];
      if (pan && ctx.createStereoPanner) {
        var p = ctx.createStereoPanner(); p.pan.value = pan; rij.push(p);
      }
      for (i = 0; i < rij.length; i++) { alles[i].connect(rij[i]); alles.push(knoop(rij[i])); }
      for (i = 0; i < naar.length; i++) alles[alles.length - 1].connect(naar[i]);
      var stemmen = plek ? plek.stemmen : losse, stem = { bron: bron, tot: tot, weg: weg };
      function weg() { if (stemmen.delete(stem)) { bron.onended = null; los(alles); } }
      bron.onended = weg;
      stemmen.add(stem);
      if (bron.buffer) bron.start(t, Math.random() * Math.max(0, bron.buffer.duration - 0.8) * (bron.vast ? 0 : 1)); else bron.start(t);
      if (tot) bron.stop(tot);
    }

    function boog(param, t, g, op, tau) {
      param.setValueAtTime(0, t);
      param.linearRampToValueAtTime(g, t + op);
      param.setTargetAtTime(0, t + op, tau);
      return t + op + tau * 8;
    }

    // Toon met aanslag en uitklank. o: f, g, op, tau, golf, pan, naar, glij:[frequentie, tijdconstante]
    function toon(plek, t, o) {
      var b = ctx.createOscillator(), g = versterker(0);
      if (o.golf) b.setPeriodicWave(golf(o.golf));
      b.frequency.setValueAtTime(o.f, t);
      if (o.glij) b.frequency.setTargetAtTime(o.glij[0], t, o.glij[1]);
      var tot = boog(g.gain, t, o.g, o.op || 0.003, o.tau);
      speel(b, [g], plek, o.naar || [plek ? plek.uit : eenIn], t, tot, o.pan);
    }

    // Kort stukje gefilterde ruis. o: ruis, soort, f, q, g, op, tau, pan, naar, glij
    function pluk(plek, t, o) {
      var b = ctx.createBufferSource(), fl = filter(o.soort || 'bandpass', o.f, o.q), g = versterker(0);
      b.buffer = ruis(o.ruis || 'wit'); b.loop = true;
      if (o.glij) { fl.frequency.setValueAtTime(o.f, t); fl.frequency.setTargetAtTime(o.glij[0], t, o.glij[1]); }
      var tot = boog(g.gain, t, o.g, o.op || 0.002, o.tau);
      speel(b, [fl, g], plek, o.naar || [plek ? plek.uit : eenIn], t, tot, o.pan);
      return g.gain;
    }

    // Verre torenklok met de kleine terts die bij een echte klok hoort.
    function torenklok(plek, t, f, g, tau, pan) {
      [[0.5, 0.45, 1.3], [1, 1, 1], [1.19, 0.5, 0.7], [2, 0.55, 0.5], [2.98, 0.2, 0.25]].forEach(function (d) {
        toon(plek, t, { f: f * d[0], g: g * d[1], op: 0.006, tau: tau * d[2], pan: pan });
      });
    }

    /* ---------- sferen ---------- */

    function maakSfeer(naam) {
      var s = { naam: naam, uit: knoop(versterker(0)), stemmen: new Set(), reeksen: [], dood: false };
      s.uit.connect(sfeerIn);
      var nu = ctx.currentTime;

      // Doorlopende ruislaag.
      s.laag = function (buf, soort, f, q, g, tempo) {
        var b = ctx.createBufferSource(), fl = filter(soort, f, q), v = versterker(g);
        b.buffer = typeof buf === 'string' ? ruis(buf) : buf; b.loop = true;
        if (tempo) b.playbackRate.value = tempo;
        speel(b, [fl, v], s, [s.uit], nu, 0);
        return { f: fl.frequency, g: v.gain };
      };
      // Terugkerende gebeurtenis; doe(t) mag zelf de tijd tot de volgende teruggeven.
      s.reeks = function (eerst, min, max, doe) { s.reeksen.push({ t: nu + eerst, min: min, max: max, doe: doe }); };
      // Langzaam wisselend akkoord.
      s.bed = function (kleur, g, duur, akkoorden) {
        var i = 0;
        s.reeks(0.02, duur, duur, function (t) {
          var ak = akkoorden[i % akkoorden.length], op = i ? duur * 0.4 : 1.2, af = duur * 0.5; i++;
          ak.forEach(function (noot, j) {
            var b = ctx.createOscillator(), v = versterker(0), sterk = g / (1 + j * 0.22);
            b.setPeriodicWave(golf(kleur)); b.frequency.value = hz(noot); b.detune.value = tussen(-4, 4);
            v.gain.setValueAtTime(0, t);
            v.gain.linearRampToValueAtTime(sterk, t + op + j * 0.3);
            v.gain.setValueAtTime(sterk, t + duur);
            v.gain.linearRampToValueAtTime(0, t + duur + af);
            speel(b, [v], s, [s.uit], t, t + duur + af + 0.05, (j % 2 ? 1 : -1) * 0.12 * j);
          });
        });
      };
      s.plan = function (tot) {
        var nu2 = ctx.currentTime;
        s.reeksen.forEach(function (r) {
          if (r.t < nu2) r.t = nu2 + 0.03;
          for (var n = 0; r.t < tot && n < 400; n++) {
            var eigen = r.doe(r.t);
            r.t += typeof eigen === 'number' ? eigen : tussen(r.min, r.max);
          }
        });
      };
      s.stop = function (tau, na) {
        var t = ctx.currentTime;
        s.dood = true; s.reeksen = [];
        s.uit.gain.cancelScheduledValues(t);
        s.uit.gain.setTargetAtTime(0, t, tau);
        s.stemmen.forEach(function (st) {
          if (!st.tot || st.tot > t + na) { try { st.bron.stop(t + na); } catch (e) { /* al klaar */ } }
        });
        // Een stille wekker ruimt alles op, ook stemmen die nooit begonnen zijn.
        if (s.wekker) { s.wekker.onended = null; s.wekker.disconnect(); }
        var w = s.wekker = ctx.createOscillator(), stil = versterker(0);
        w.connect(stil); stil.connect(sfeerIn); w.start(t); w.stop(t + na + 0.05);
        w.onended = function () {
          s.stemmen.forEach(function (st) { st.weg(); });
          los([s.uit]); w.disconnect(); stil.disconnect();
          stervend = stervend.filter(function (x) { return x !== s; });
        };
      };
      SFEREN[naam](s);
      s.uit.gain.setValueAtTime(0, nu);
      s.uit.gain.setTargetAtTime(NIVEAU[naam], nu, WISSEL);
      return s;
    }

    function vogel(s, t, g) {
      var b = ctx.createOscillator(), v = versterker(0), i, n, f, q = t;
      v.gain.setValueAtTime(0, t);
      if (Math.random() < 0.6) {           // merel: ronde, glijdende fluittonen
        n = 3 + Math.floor(Math.random() * 4); f = tussen(1750, 2300);
        for (i = 0; i < n; i++) {
          var d = tussen(0.09, 0.22), a = f * kies([1, 1.122, 1.26, 1.335, 0.89]);
          b.frequency.setValueAtTime(a, q); b.frequency.linearRampToValueAtTime(a * tussen(0.9, 1.14), q + d);
          v.gain.setTargetAtTime(g * tussen(0.6, 1), q, 0.018); v.gain.setTargetAtTime(0, q + d * 0.7, 0.022);
          q += d + tussen(0.05, 0.13);
        }
      } else {                              // koolmees: twee tonen, heen en weer
        n = 3 + Math.floor(Math.random() * 3); f = tussen(3300, 3700);
        for (i = 0; i < n * 2; i++) {
          b.frequency.setValueAtTime(i % 2 ? f * 0.8 : f, q);
          v.gain.setTargetAtTime(g * 0.55, q, 0.012); v.gain.setTargetAtTime(0, q + 0.07, 0.014);
          q += i % 2 ? 0.19 : 0.14;
        }
      }
      speel(b, [v], s, [s.uit], t, q + 0.25, tussen(-0.8, 0.8));
    }

    function windvlagen(s, l, f0, f1, g0, g1, min, max) {
      s.reeks(0.1, min, max, function (t) {
        var k = Math.random();
        l.f.setTargetAtTime(f0 * Math.pow(f1 / f0, k), t, max * 0.3);
        l.g.setTargetAtTime(g0 + (g1 - g0) * k, t, max * 0.28);
      });
    }

    var SFEREN = {
      // Holle vlagen die om een gebouw heen fluiten.
      wind: function (s) {
        windvlagen(s, s.laag('roze', 'bandpass', 420, 1.6, 0.5), 260, 900, 0.12, 1.1, 1.8, 4);
        windvlagen(s, s.laag('roze', 'bandpass', 1100, 12, 0.3, 0.83), 620, 1500, 0.05, 2, 1.4, 3.4);
        s.bed('hol', 0.032, 11, [[50, 57, 64], [48, 55, 62], [45, 57, 60], [50, 57, 65]]);
      },
      // Haard: dof brommen, fijn geknetter, af en toe een knap.
      vuur: function (s) {
        var l = s.laag('bruin', 'bandpass', 260, 0.5, 0.25);
        s.reeks(0, 0.25, 0.8, function (t) { l.g.setTargetAtTime(tussen(0.12, 0.36), t, 0.15); });
        s.laag(spikkels('knetter', 11, 190, function () {
          var d = Math.random();
          return { f: tussen(900, 3800), ruis: 0.75, duur: tussen(0.0008, 0.005), g: 0.08 + 0.55 * d * d * d * d, op: 0.0003 };
        }), 'highpass', 500, 0.4, 0.42);
        s.reeks(1.2, 0.8, 3.2, function (t) {
          var pan = tussen(-0.5, 0.5), n = 1 + Math.floor(Math.random() * 3);
          for (var i = 0; i < n; i++) pluk(s, t + i * tussen(0.03, 0.09), { f: tussen(700, 1900), q: 1.5, g: tussen(0.3, 0.75), op: 0.001, tau: tussen(0.006, 0.018), pan: pan });
        });
        s.bed('zacht', 0.062, 12, [[50, 57, 66], [47, 54, 62], [43, 55, 62, 66], [45, 57, 64]]);
      },
      // Golven die aanrollen, breken en als schuim wegtrekken.
      zee: function (s) {
        var laag = s.laag('bruin', 'lowpass', 260, 0.4, 0.2), schuim = s.laag('roze', 'bandpass', 900, 0.35, 0.06);
        s.reeks(0.3, 6.5, 9, function (t) {
          var h = tussen(0.7, 1);
          laag.g.setTargetAtTime(0.5 * h, t, 1.1); laag.g.setTargetAtTime(0.16, t + 2.9, 1.3);
          schuim.f.setTargetAtTime(600, t, 0.8); schuim.f.setTargetAtTime(2300, t + 2, 0.45); schuim.f.setTargetAtTime(3800, t + 3.6, 1.4);
          schuim.g.setTargetAtTime(0.25 * h, t + 0.6, 0.8); schuim.g.setTargetAtTime(0.95 * h, t + 2.1, 0.25);
          schuim.g.setTargetAtTime(0.05, t + 3, 1.15);
        });
        s.bed('zacht', 0.054, 14, [[50, 57, 61, 66], [43, 54, 59, 62], [45, 52, 61, 64]]);
      },
      // Gestage regen op een ruit, met een druppel uit de goot.
      regen: function (s) {
        var l = s.laag('wit', 'bandpass', 3600, 0.3, 0.2);
        s.reeks(0, 2, 5, function (t) { l.g.setTargetAtTime(tussen(0.14, 0.27), t, 1.3); });
        s.laag(spikkels('druppels', 9, 760, function () {
          var d = Math.random();
          return { f: tussen(1400, 5200), glij: 20000, ruis: 0.25, duur: tussen(0.002, 0.007), g: 0.05 + 0.4 * d * d * d };
        }), 'highpass', 700, 0.4, 0.55);
        s.reeks(1.5, 1.4, 3.8, function (t) {
          var f = tussen(620, 980);
          toon(s, t, { f: f, glij: [f * 1.7, 0.03], g: 0.22, op: 0.002, tau: 0.028, pan: 0.45 });
        });
        s.bed('strijk', 0.034, 10, [[57, 60, 64, 71], [53, 57, 64, 67], [50, 57, 60, 65], [52, 59, 62, 67]]);
      },
      // Zware wind, slagregen en donder ver weg.
      storm: function (s) {
        windvlagen(s, s.laag('bruin', 'bandpass', 380, 0.8, 0.7), 260, 720, 0.4, 1.3, 1, 2.6);
        windvlagen(s, s.laag('roze', 'bandpass', 800, 3.5, 0.3), 520, 1500, 0.1, 1.4, 0.8, 2.2);
        windvlagen(s, s.laag('wit', 'highpass', 2600, 0.3, 0.1), 2000, 3400, 0.07, 0.24, 0.7, 1.8);
        s.reeks(2.5, 9, 19, function (t) {
          var pan = tussen(-0.5, 0.5);
          pluk(s, t, { ruis: 'bruin', soort: 'lowpass', f: 1100, glij: [240, 0.5], q: 0.4, g: 1.1, op: 0.09, tau: 0.5, pan: pan });
          pluk(s, t + tussen(0.5, 0.9), { ruis: 'bruin', soort: 'lowpass', f: 480, glij: [150, 1.4], q: 0.4, g: 1.2, op: 0.35, tau: 1.2, pan: -pan });
        });
        s.bed('donker', 0.1, 9, [[38, 45, 50], [36, 43, 50], [38, 45, 53], [41, 48, 53]]);
      },
      // Oude stad: gemompel, hoeven op keien, een torenklok achter de daken.
      stad: function (s) {
        s.laag('bruin', 'bandpass', 280, 0.5, 0.16);
        var a = s.laag('roze', 'bandpass', 520, 3, 0.3), b = s.laag('roze', 'bandpass', 1250, 4, 0.12, 0.9);
        s.reeks(0, 0.11, 0.3, function (t) {
          var k = Math.random() < 0.22 ? 0.08 : tussen(0.2, 0.8);
          a.g.setTargetAtTime(k, t, 0.05); a.f.setTargetAtTime(tussen(330, 720), t, 0.06);
          b.g.setTargetAtTime(k * tussen(0.15, 0.55), t, 0.05); b.f.setTargetAtTime(tussen(950, 1900), t, 0.06);
        });
        s.reeks(1.6, 13, 24, function (t) {
          var kant = kies([-1, 1]), n = 14, stap = tussen(0.25, 0.3);
          for (var i = 0; i < n; i++) {
            var dicht = Math.sin((i + 1) / (n + 1) * Math.PI), q = t + i * stap + (i % 2 ? 0.035 : 0);
            toon(s, q, { f: i % 2 ? 760 : 930, glij: [i % 2 ? 640 : 800, 0.02], g: 0.32 * dicht, op: 0.002, tau: 0.02, pan: kant * (i / n * 1.4 - 0.7) });
          }
        });
        s.reeks(4.5, 16, 28, function (t) { torenklok(s, t, 392, 0.17, 1.1, -0.45); torenklok(s, t + 1.7, 392, 0.13, 1.1, -0.45); });
        s.bed('strijk', 0.05, 10, [[43, 54, 59, 62], [52, 55, 62, 66], [48, 55, 59, 64], [50, 57, 60, 66]]);
      },
      // Een kamer met een staande klok en hout dat werkt.
      binnen: function (s) {
        s.laag('bruin', 'bandpass', 260, 0.5, 0.13);
        var tak = 0;
        s.reeks(0.6, 1, 1, function (t) {
          tak ^= 1;
          pluk(s, t, { f: tak ? 1900 : 1450, q: 2.5, g: 0.5, op: 0.001, tau: 0.007, pan: 0.3 });
          toon(s, t, { f: tak ? 520 : 415, g: 0.2, op: 0.002, tau: 0.022, pan: 0.3 });
          return 1;
        });
        s.reeks(tussen(4, 8), 9, 21, function (t) {      // krakende vloer
          var f = tussen(150, 230);
          for (var i = 0; i < 6; i++) pluk(s, t + i * tussen(0.035, 0.06), { ruis: 'roze', f: f * (3 + i * 0.25), q: 9, g: 0.7 * Math.sin((i + 1) / 7 * Math.PI), op: 0.003, tau: 0.014, pan: -0.4 });
        });
        s.bed('zacht', 0.046, 13, [[50, 57, 61, 64], [47, 54, 57, 62], [52, 55, 59, 66], [45, 55, 61, 64]]);
      },
      // Bijna niets: een ijle glazen toon, een vlam die ademt, een tikje was.
      kaars: function (s) {
        var l = s.laag('roze', 'bandpass', 380, 0.8, 0.2);
        s.reeks(0, 0.09, 0.5, function (t) { l.g.setTargetAtTime(tussen(0.04, 0.4), t, 0.07); });
        s.reeks(2, 1.8, 5, function (t) { pluk(s, t, { f: tussen(2200, 3600), q: 2, g: tussen(0.12, 0.3), op: 0.001, tau: 0.004, pan: tussen(-0.2, 0.2) }); });
        s.reeks(3, 5, 9, function (t) { toon(s, t, { f: hz(kies([74, 76, 81, 83, 86])), g: 0.09, op: 0.25, tau: 0.9, pan: tussen(-0.5, 0.5) }); });
        s.bed('glas', 0.055, 12, [[62, 69, 76], [59, 66, 74], [57, 64, 73], [55, 66, 71]]);
      },
      // Blaadjes, merel en mees.
      tuin: function (s) {
        windvlagen(s, s.laag('roze', 'bandpass', 2400, 0.5, 0.08), 1700, 3200, 0.03, 0.17, 1.5, 4);
        s.reeks(0.7, 1.1, 3.6, function (t) { vogel(s, t, tussen(0.1, 0.36)); });
        s.bed('zacht', 0.042, 11, [[55, 62, 66, 71], [50, 57, 66, 69], [52, 59, 66, 67], [48, 59, 64, 67]]);
      },
      // Krekels in het donker, heel soms een uil.
      nacht: function (s) {
        s.laag('bruin', 'bandpass', 380, 0.5, 0.11);
        s.laag(spikkels('krekels', 9.6, 144, function (j) {
          // twee krekels: elke sjirp bestaat uit vier korte pulsen
          var tweede = j >= 80, i = tweede ? j - 80 : j, sjirp = Math.floor(i / 4), per = tweede ? 0.6 : 0.48;
          return { t: sjirp * per + (i % 4) * 0.032 + (tweede ? 0.21 : 0), f: tweede ? 3650 : 4150, ruis: 0, duur: 0.0085, op: 0.006, g: (tweede ? 0.35 : 0.6) * (0.55 + 0.15 * (i % 4)) * (0.65 + 0.35 * Math.sin(sjirp * 1.7)), pan: tweede ? 0.95 : 0.1 };
        }), 'bandpass', 3900, 0.7, 0.5);
        s.reeks(5, 14, 27, function (t) {
          [[0, 0.09], [0.55, 0.05], [0.8, 0.22]].forEach(function (u) {
            toon(s, t + u[0], { f: 372, glij: [350, 0.2], golf: 'zacht', g: 0.24, op: 0.06, tau: u[1], pan: 0.6 });
          });
        });
        s.bed('hol', 0.044, 14, [[50, 57, 60, 64], [45, 55, 60, 64], [43, 57, 59, 62]]);
      },
      // Orgelbourdon in een leeg schip, een zware klok ver boven je.
      kathedraal: function (s) {
        s.laag('roze', 'bandpass', 240, 0.6, 0.1);
        s.bed('orgel', 0.085, 9, [[38, 50, 57, 62], [43, 50, 55, 62], [40, 52, 55, 59], [45, 52, 57, 64]]);
        s.reeks(3.2, 11, 17, function (t) { torenklok(s, t, hz(57), 0.24, 1.8, 0.15); });
        s.reeks(1.5, 7, 15, function (t) {               // voetstap op steen
          for (var i = 0; i < 4; i++) pluk(s, t + i * 0.62, { f: 950, q: 1.4, g: 0.26 - i * 0.045, op: 0.002, tau: 0.013, pan: -0.3 - i * 0.12 });
        });
      },
      // IJle hoogtewind, hoornkwinten en koebellen in het dal.
      bergen: function (s) {
        windvlagen(s, s.laag('roze', 'bandpass', 1500, 2.2, 0.15), 1100, 2700, 0.07, 0.62, 2.2, 5);
        s.reeks(1, 2.2, 6, function (t) {
          var f = kies([587, 659, 784]), pan = tussen(-0.8, 0.8), n = 2 + Math.floor(Math.random() * 3);
          for (var i = 0, q = t; i < n; i++, q += tussen(0.22, 0.5)) {
            var g = tussen(0.05, 0.13);
            toon(s, q, { f: f, g: g, op: 0.003, tau: 0.16, pan: pan });
            toon(s, q, { f: f * 1.51, g: g * 0.6, op: 0.003, tau: 0.09, pan: pan });
          }
        });
        s.bed('hoorn', 0.045, 12, [[50, 57, 64], [55, 62, 69], [52, 59, 66], [57, 62, 69]]);
      },
      // Stromend water met opborrelende belletjes.
      rivier: function (s) {
        var a = s.laag('roze', 'bandpass', 950, 0.8, 0.3), b = s.laag('wit', 'bandpass', 2600, 0.6, 0.12);
        s.reeks(0, 0.3, 0.9, function (t) {
          a.f.setTargetAtTime(tussen(750, 1300), t, 0.25); a.g.setTargetAtTime(tussen(0.22, 0.36), t, 0.2);
          b.g.setTargetAtTime(tussen(0.09, 0.19), t, 0.15);
        });
        s.laag(spikkels('belletjes', 7.7, 240, function () {
          var d = Math.random(), f = tussen(380, 1500);
          return { f: f, glij: f * tussen(2, 7), ruis: 0, duur: tussen(0.012, 0.04), g: 0.05 + 0.3 * d * d, op: 0.004 };
        }), 'lowpass', 3800, 0.4, 0.85);
        s.bed('zacht', 0.038, 11, [[50, 57, 62, 66], [55, 59, 62, 69], [52, 59, 64, 67], [45, 57, 61, 64]]);
      }
    };

    /* ---------- eenmalige geluiden ---------- */

    var DROOG = [eenIn], NAT = [eenIn, eenGalm];

    var EENMALIG = {
      tik: function (t) {
        pluk(null, t, { f: 2500, q: 1.1, g: 1.35, op: 0.001, tau: 0.005, naar: DROOG });
        toon(null, t, { f: 920, glij: [700, 0.01], g: 0.2, op: 0.0015, tau: 0.012, naar: DROOG });
      },
      // Klokkenakkoord op D zonder terts: past bij elke sfeer. Eronder bloeit een zachte toon op.
      goed: function (t) {
        [62, 69, 71, 76].forEach(function (n, i) {
          var q = t + i * 0.075, f = hz(n), g = 0.072 - i * 0.009, pan = (i - 1.5) * 0.22;
          toon(null, q, { f: f, golf: 'glas', g: g, op: 0.006, tau: 0.75 - i * 0.08, pan: pan, naar: NAT });
          toon(null, q, { f: f * 2.76, g: g * 0.16, op: 0.004, tau: 0.16, pan: pan, naar: NAT });
        });
        [50, 57, 66].forEach(function (n, i) {
          toon(null, t + 0.05, { f: hz(n), golf: 'zacht', g: 0.036, op: 0.5 + i * 0.12, tau: 0.5, naar: NAT });
        });
      },
      mis: function (t) {
        toon(null, t, { f: 196, glij: [158, 0.03], golf: 'zacht', g: 0.27, op: 0.004, tau: 0.055, naar: NAT });
        toon(null, t, { f: 437, glij: [400, 0.03], g: 0.075, op: 0.003, tau: 0.028, naar: NAT });
        pluk(null, t, { ruis: 'roze', soort: 'lowpass', f: 650, q: 0.4, g: 0.25, op: 0.002, tau: 0.014, naar: DROOG });
      },
      lamp: function (t) {
        // schakelaar: neer en veer
        pluk(null, t, { f: 1700, q: 1.2, g: 0.5, op: 0.001, tau: 0.006, naar: DROOG });
        toon(null, t, { f: 310, glij: [230, 0.01], g: 0.12, op: 0.002, tau: 0.018, naar: DROOG });
        pluk(null, t + 0.052, { f: 2900, q: 1.6, g: 0.22, op: 0.001, tau: 0.004, naar: DROOG });
        // gloeidraad
        var b = ctx.createOscillator(), g = versterker(0), q = t + 0.07;
        b.setPeriodicWave(golf('donker')); b.frequency.value = 100;
        g.gain.setValueAtTime(0, q);
        [0.05, 0.012, 0.06, 0.03, 0.05].forEach(function (w, i) { g.gain.setTargetAtTime(w, q + i * 0.055, 0.012); });
        g.gain.setTargetAtTime(0, q + 0.32, 0.12);
        speel(b, [g], null, DROOG, q, q + 1.4, 0);
        // licht
        [50, 57, 62, 66, 69, 76].forEach(function (n, i) {
          toon(null, t + 0.16, { f: hz(n), golf: i < 4 ? 'zacht' : 'glas', g: 0.054 - i * 0.005, op: 0.7 + i * 0.13, tau: 0.85 - i * 0.06, pan: (i % 2 ? 1 : -1) * 0.08 * i, naar: NAT });
        });
      },
      hoofdstuk: function (t) {
        // [verhouding, sterkte, aanzwellen, uitklank]; de paren vlak bij elkaar geven de zweving
        [[1, 0.075, 0.012, 2.1], [1.006, 0.05, 0.02, 1.9], [1.51, 0.05, 0.03, 1.6], [2.02, 0.055, 0.05, 1.3], [2.034, 0.035, 0.07, 1.2],
          [2.74, 0.03, 0.16, 0.95], [3.46, 0.024, 0.26, 0.8], [4.31, 0.014, 0.34, 0.6], [5.83, 0.008, 0.38, 0.45]].forEach(function (d, i) {
          toon(null, t, { f: 73.4 * d[0], g: d[1] * 0.6, op: d[2], tau: d[3], pan: (i % 2 ? 1 : -1) * 0.05 * i, naar: NAT });
        });
        pluk(null, t, { ruis: 'bruin', soort: 'lowpass', f: 420, q: 0.4, g: 0.08, op: 0.006, tau: 0.05, naar: NAT });
      },
      blad: function (t) {
        var b = ctx.createBufferSource(), hp = filter('highpass', 650, 0.5), bp = filter('peaking', 1900, 0.8), lp = filter('lowpass', 5200, 0.4), g = versterker(0.13);
        b.buffer = papier(); b.vast = true; b.playbackRate.value = tussen(0.92, 1.08);
        bp.gain.value = 6;
        bp.frequency.setValueAtTime(1500, t); bp.frequency.linearRampToValueAtTime(3300, t + 0.25); bp.frequency.linearRampToValueAtTime(1300, t + 0.5);
        speel(b, [hp, bp, lp, g], null, DROOG, t, t + 0.85, 0);
      }
    };

    return {
      ctx: ctx,
      volume: function (w, tau) {
        var t = ctx.currentTime;
        hoofd.gain.cancelScheduledValues(t); hoofd.gain.setTargetAtTime(w, t, tau);
      },
      sfeer: function (naam) {
        if (!Object.prototype.hasOwnProperty.call(NIVEAU, naam)) naam = null;
        if ((huidig ? huidig.naam : null) === naam) return;
        if (huidig) {
          huidig.stop(WISSEL, UITLOOP); stervend.push(huidig); huidig = null;
          // bij snel bladeren niet blijven stapelen: de oudste gaat vlug weg
          if (stervend.length > 2) stervend.slice(0, -2).forEach(function (s) { if (!s.vlug) { s.vlug = true; s.stop(0.05, 0.45); } });
        }
        if (!naam) return;
        huidig = maakSfeer(naam);
        sfeerGalm.gain.setTargetAtTime(RUIMTE[naam], ctx.currentTime, WISSEL);
        huidig.plan(ctx.currentTime + VOORUIT);
      },
      licht: function (x, meteen) {
        var t = ctx.currentTime, f = 620 * Math.pow(12000 / 620, x), g = 0.62 + 0.38 * x;
        if (meteen) { lichtFilter.frequency.value = f; lichtSterkte.gain.value = g; return; }
        lichtFilter.frequency.cancelScheduledValues(t); lichtSterkte.gain.cancelScheduledValues(t);
        lichtFilter.frequency.setTargetAtTime(f, t, 0.45); lichtSterkte.gain.setTargetAtTime(g, t, 0.45);
      },
      eenmalig: function (naam, wacht) {
        var t = ctx.currentTime;
        if (laatst[naam] !== undefined && t - laatst[naam] < 0.04) return;
        laatst[naam] = t;
        EENMALIG[naam](t + (wacht || 0.004));
      },
      plan: function (tot) { if (huidig) huidig.plan(tot === undefined ? ctx.currentTime + VOORUIT : tot); },
      dempLosse: function () {
        var t = ctx.currentTime + 0.6;
        losse.forEach(function (st) { try { st.bron.stop(t); } catch (e) { /* al klaar */ } });
      },
      telling: function () { return { knopen: levend, eenmalig: losse.size, stervend: stervend.length, sfeer: huidig && huidig.naam }; }
    };
  }

  /* ---------- de buitenkant: tik van de gebruiker, zichtbaarheid, aan en uit ---------- */

  var wil = { aan: true, sfeer: null, licht: 1 };
  var ctx = null, motor = null, actief = false, gebaar = false, klok = 0, slaap = 0, gewekt = 0;

  function veilig(f) { return function (a) { try { f(a); } catch (e) { /* geluid mag de app nooit storen */ } }; }
  function stilletjes(p) { if (p && p.catch) p.catch(function () { /* volgende tik opnieuw */ }); }

  function start() {
    if (!wil.aan || !gebaar || document.hidden) return;
    if (!ctx || ctx.state === 'closed') {
      var Maak = window.AudioContext || window.webkitAudioContext;
      if (!Maak) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* onbekend */ }
      ctx = new Maak();
      motor = maakMotor(ctx); motor.licht(wil.licht, true); actief = false;
    }
    if (ctx.state !== 'running') { gewekt = Date.now(); stilletjes(ctx.resume()); }
    if (actief) return;
    clearTimeout(slaap);
    actief = true;
    motor.volume(1, 0.12);
    motor.licht(wil.licht);
    motor.sfeer(wil.sfeer);
    clearInterval(klok);
    klok = setInterval(veilig(function () { if (actief && ctx.state === 'running') motor.plan(); }), 1000);
  }

  function rust(snel) {
    if (!ctx || !motor) return;
    if (actief) {
      actief = false;
      clearInterval(klok);
      motor.volume(0, snel ? 0.02 : 0.12);
      if (!snel) motor.dempLosse();
    }
    clearTimeout(slaap);
    // bij uitzetten eerst de galm laten leeglopen, zodat er later niets nagalmt
    slaap = setTimeout(veilig(function () { if (!actief && ctx.state === 'running') stilletjes(ctx.suspend()); }), snel ? 130 : 2700);
  }

  function eenmalig(naam) {
    return veilig(function () {
      if (!actief) return;
      var loopt = ctx.state === 'running';
      if (!loopt && Date.now() - gewekt > 500) return;
      motor.eenmalig(naam, loopt ? 0.004 : 0.03);
    });
  }

  var bijTik = veilig(function () { gebaar = true; if (!actief || !ctx || ctx.state !== 'running') start(); });
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(function (n) { window.addEventListener(n, bijTik, { capture: true, passive: true }); });
  document.addEventListener('visibilitychange', veilig(function () { if (document.hidden) rust(true); else start(); }));
  window.addEventListener('pagehide', veilig(function () { rust(true); }));
  window.addEventListener('pageshow', veilig(start));

  window.KLANK = {
    aan: veilig(function (ja) { wil.aan = !!ja; if (wil.aan) start(); else rust(false); }),
    sfeer: veilig(function (naam) { wil.sfeer = naam || null; if (actief) motor.sfeer(wil.sfeer); }),
    licht: veilig(function (x) { x = Number(x); if (x !== x) return; wil.licht = klem(x); if (actief) motor.licht(wil.licht); }),
    tik: eenmalig('tik'), goed: eenmalig('goed'), mis: eenmalig('mis'),
    lamp: eenmalig('lamp'), hoofdstuk: eenmalig('hoofdstuk'), blad: eenmalig('blad'),
    proef: function (c) { return c ? maakMotor(c) : { ctx: ctx, motor: motor, actief: actief }; }
  };
})();
