// Bewegung und Ton. Beides ist kurz, denn bei 200 Packungen nervt alles Lange. Klänge entstehen hier, es gibt keine Tondateien.
const Bewegen = (() => {
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  const los = (el, bilder, o) => el && !ruhig.matches && el.animate ? el.animate(bilder, { fill: 'backwards', easing: 'cubic-bezier(.23,1,.32,1)', ...o }) : null;
  let k = null;
  const wecken = () => { try { k ??= new (window.AudioContext ?? window.webkitAudioContext)(); k.resume(); } catch {} };   // Safari erlaubt Ton erst nach einem Tippen
  const ton = (f1, f2, t, dauer, laut, art = 'sine') => { const o = k.createOscillator(), g = k.createGain(), a = k.currentTime + t; o.type = art; o.frequency.setValueAtTime(f1, a); o.frequency.exponentialRampToValueAtTime(f2, a + dauer); g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(laut, a + .006); g.gain.exponentialRampToValueAtTime(.0001, a + dauer); o.connect(g).connect(k.destination); o.start(a); o.stop(a + dauer + .02); };
  const rausch = (t, dauer, laut, tief) => { const b = k.createBuffer(1, k.sampleRate * dauer, k.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; const q = k.createBufferSource(), f = k.createBiquadFilter(), g = k.createGain(); q.buffer = b; f.type = 'lowpass'; f.frequency.value = tief; g.gain.value = laut; q.connect(f).connect(g).connect(k.destination); q.start(k.currentTime + t); };
  const mach = f => () => { if (k?.state === 'running') try { f(); } catch {} };
  // Der kleine Lautsprecher am iPhone gibt tiefe Töne kaum wieder, darum liegt der Aufprall höher als ein echter Karton
  const klang = {
    erkannt: mach(() => ton(990, 990, 0, .09, .14)),
    plumps: mach(() => { ton(430, 190, 0, .16, .4, 'triangle'); ton(170, 80, 0, .2, .4); rausch(0, .08, .45, 1900); ton(560, 420, .1, .06, .07); }),
  };
  klang.achtung = mach(() => { ton(300, 300, 0, .16, .3, 'triangle'); ton(225, 225, .2, .26, .3, 'triangle'); });
  /** Packung fällt in die Box. Kurz, die Nummer steht von Anfang an da. */
  function hinein(bild) { klang.erkannt(); los(bild?.querySelector('.packung'), [{ transform: 'translateY(-70px)' }, { transform: 'none' }], { duration: 420 }); setTimeout(() => { if (bild?.isConnected) klang.plumps(); }, ruhig.matches ? 0 : 200); }
  return { los, wecken, klang, hinein };
})();
