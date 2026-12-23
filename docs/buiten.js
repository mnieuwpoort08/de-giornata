/* Laat De Giornata werken buiten Claude: voorlezen met de stem van je apparaat,
   en de raad via de lokale server (localhost), als daar een sleutel is ingesteld. */
(() => {
  if (window.claude && typeof window.claude.use === 'function') return;
  let tts = null, sample = null;

  function maakStem() {
    const s = window.speechSynthesis;
    if (!s || !window.SpeechSynthesisUtterance) return null;
    let luister = () => {}, ronde = 0, klaar = null;
    s.getVoices();
    const stop = () => { ronde++; s.cancel(); luister({ state: 'idle' }); if (klaar) klaar(); klaar = null; };
    addEventListener('pagehide', stop);
    return {
      onState(f) { luister = f; },
      stop: async () => stop(),
      speak(delen, { language }) {
        stop();
        const mijn = ronde;
        // Korte stukken: sommige browsers kappen lange teksten halverwege af.
        const zinnen = delen.flatMap(d => d.text.match(/[^.!?]+[.!?]*[’”"]?\s*/g) || [d.text]).filter(z => z.trim());
        const stem = s.getVoices().find(v => v.lang.toLowerCase().startsWith(language));
        return new Promise(goed => {
          klaar = goed;
          luister({ state: 'speaking' });
          zinnen.forEach((z, i) => {
            const u = new SpeechSynthesisUtterance(z);
            u.lang = stem ? stem.lang : 'nl-NL'; if (stem) u.voice = stem; u.rate = .96;
            const einde = () => { if (mijn === ronde && i === zinnen.length - 1) { luister({ state: 'idle' }); klaar = null; goed(); } };
            u.onend = einde; u.onerror = einde;
            s.speak(u);
          });
        });
      }
    };
  }

  async function maakRaad() {
    if (!['localhost', '127.0.0.1'].includes(location.hostname)) return null;
    try { const r = await fetch('/api/raad'); if (!r.ok || !(await r.json()).klaar) return null; } catch (e) { return null; }
    return async (opdracht, { signal }) => {
      const r = await fetch('/api/raad', { method: 'POST', signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ opdracht }) });
      if (r.status === 429) throw { code: 'rate_limited' };
      if (!r.ok) throw { code: 'mislukt' };
      return r.json();
    };
  }

  window.claude = { use: naam => Promise.resolve(
    naam === 'tts' ? (tts = tts || maakStem()) :
    naam === 'sample' ? (sample = sample || maakRaad()) : null) };
})();
