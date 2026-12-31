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
    deckel: mach(() => { ton(520, 330, 0, .07, .2, 'triangle'); rausch(0, .04, .3, 2600); }),
    geschafft: mach(() => [392, 494, 587, 784].forEach((f, i) => ton(f, f, .12 + i * .09, .34, .13, 'triangle'))),
  };
  const STAUCH = [{ transform: 'none' }, { transform: 'scale(1.045,.93)', offset: .22 }, { transform: 'scale(.985,1.025)', offset: .52 }, { transform: 'scale(1.006,.994)', offset: .78 }, { transform: 'none' }];

  /** Packung fällt in die Box. von: Ort im Kamerabild (Rechteck) oder null. */
  function hinein(buehne, von) {
    const box = buehne.querySelector('.gbox'), pack = buehne.querySelector('.rein .pack'); if (!pack) return;
    if (!box) { los(pack, [{ transform: 'scale(.8)', opacity: 0 }, {}], { duration: 300 }); return; }
    const zu = pack.getBoundingClientRect(), hoch = buehne.clientHeight * .42, s = von ? Math.min(3, von.width * .62 / zu.width) : 1.1;
    const dx = von ? von.x + von.width / 2 - zu.x - zu.width / 2 : 0, dy = von ? von.y + von.height / 2 - zu.y - zu.height / 2 : -hoch * 1.6;
    los(box, [{ transform: 'translate(-50%,60px)', opacity: 0 }, { transform: 'translate(-50%,0)', opacity: 1 }], { duration: 260 });
    los(pack, [{ transform: `translate(${dx}px,${dy}px) scale(${s})`, easing: 'ease-out' }, { transform: `translate(0,${-hoch}px) scale(1.12) rotate(-5deg)`, offset: .45, easing: 'cubic-bezier(.5,.05,.9,.6)' }, { transform: 'none' }], { duration: 620 });
    klang.erkannt();
    setTimeout(() => { if (!box.isConnected) return; klang.plumps(); los(box.querySelector('.koerper'), STAUCH, { duration: 460, easing: 'ease-out' }); box.querySelectorAll('.in').forEach((g, i) => los(g, [{ transform: 'none' }, { transform: `translateY(${-5 - i % 3 * 2}px)`, offset: .35 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' })); }, ruhig.matches ? 0 : 600);
  }
  /** Der seltene große Moment: nichts mehr abgelaufen, alle Deckel gehen zu. */
  function deckelzu(regal) {
    const d = [...regal.querySelectorAll('.deckel')], pause = 110;
    d.forEach((x, i) => { los(x, [{ transform: 'translateY(-46px)', opacity: 0 }, { transform: 'translateY(-40px)', opacity: 1, offset: .35, easing: 'cubic-bezier(.5,.05,.9,.6)' }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 250 + i * pause }); los(x.closest('svg').querySelector('.drin'), [{ transform: 'none' }, { transform: 'scale(1,.5)' }], { duration: 120, delay: 490 + i * pause }); setTimeout(() => { if (!x.isConnected) return; klang.deckel(); los(x.closest('svg'), STAUCH, { duration: 380, easing: 'ease-out' }); }, ruhig.matches ? 0 : 620 + i * pause); });
    setTimeout(() => regal.isConnected && klang.geschafft(), ruhig.matches ? 0 : 640 + d.length * pause);
  }
  return { los, wecken, klang, hinein, deckelzu };
})();
