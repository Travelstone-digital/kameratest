// Startet die App. Mit echter Kamera auf dem iPhone, am Computer als Vorschau mit erfundenen Packungen.
(() => {
  const echt = !window.NUR_VORSCHAU && (/[?&]echt/.test(location.search) || (location.protocol === 'https:' && matchMedia('(pointer: coarse)').matches));
  if (echt) {
    Daten.laden();
    App.hinweis = 'Testfassung 10.1, nur zum Ausprobieren. Bilder und Liste bleiben auf diesem iPhone.';
    App.kamera = melden => {
      let k = null, wo = null;   // wo: Ort des Livebilds, solange die Kamera laufen soll
      const holen = import('./kamera.js?v=10.1').then(m => { k = new m.Kamera(melden); if (wo) k.an(...wo); }, () => melden({ phase: 'fehler', hinweis: 'Die Kamera lässt sich hier nicht starten.' }));
      return { echt: true, holen, an(...a) { wo = a; k?.an(...a); }, aus() { wo = null; k?.aus(); }, pause() { wo = null; k?.pause(); }, licht: () => k?.licht(), waehle: d => k?.waehle(d), keins: () => k?.keins(), weiter: () => k?.weiter(), wieder: () => k?.wieder() };
    };
    App.los(); return;
  }

  /* Gespielte Kamera: zeigt gemalte Packungen und liest sie nach kurzer Zeit */
  const j = Daten.jetzt(), FOLGE = [
    { name: 'Ibuprofen 400 mg', menge: '20 Tabletten', datum: j + 34, thema: 'schmerz', stoff: 'Ibuprofen' },
    { name: 'Magnesium 400 mg', menge: '30 Kapseln', datum: j + 13, thema: 'vitamine', frage: [j + 13, j + 25] },
    { name: 'Halsspray', menge: '30 ml', datum: j - 2, thema: 'erkaeltung' },
    { name: 'Fiebersaft für Kinder', menge: '100 ml', datum: j + 9, thema: 'schmerz', kind: true },
    { name: 'Pflegecreme', menge: '75 ml', datum: j + 20, thema: null },
  ], FEST = { ergebnis: 0, unsicher: 1, alt: 2, kind: 3, box: 4 };
  let i = 0, art = null;
  App.kamera = melden => {
    let uhren = [], p; const nach = (ms, f) => uhren.push(setTimeout(f, ms)), halt = () => { uhren.forEach(clearTimeout); uhren = []; };
    const fertig = () => { const { frage, ...q } = p; art = null; melden({ packung: { menge: '', kind: false, tier: false, zweck: null, stoff: null, pzn: null, rezept: false, ...q } }); };
    return {
      an(_, rahmen, probe) {
        halt(); if (art === 'verboten') return melden({ phase: 'verboten' });
        p = art === 'hilfe' ? null : FOLGE[art in FEST ? FEST[art] : i++ % FOLGE.length]; melden({ phase: 'suchen', licht: false });
        const bild = document.createElement('div'); bild.className = 'probe'; bild.innerHTML = Zeichnen.pack({ name: 'Unscharf', menge: '', ...p, datum: null });
        if (art === 'hilfe') bild.style.filter = 'blur(9px)'; nach(500, () => { probe.append(bild); Bewegen.los(bild, [{ transform: 'translate(-50%,120%) rotate(12deg)' }, { transform: 'translate(-50%,-50%) rotate(-2deg)' }], { duration: 500 }); });
        if (art === 'hilfe') { art = null; return nach(1600, () => melden({ phase: 'hilfe' })); }
        nach(1500, () => { melden({ name: p.name }); });
        nach(2600, () => { if (p.frage) return melden({ phase: 'datum', daten: p.frage }); melden({ datum: p.datum }); rahmen.classList.add('gut'); nach(600, fertig); });
      },
      aus: halt, pause: halt, licht: () => melden({ licht: !App.stand.scan.licht }), waehle(d) { p.datum = d; fertig(); }, keins: () => melden({ phase: 'hilfe', datum: null }), weiter() { melden({ phase: 'suchen' }); p ??= FOLGE[0]; nach(1500, () => melden({ name: p.name, datum: p.datum })); nach(2200, fertig); },
    };
  };

  const g = document.getElementById('geraet'), v = document.getElementById('vorschau'); document.body.classList.add('vorschau'); v.hidden = false; g.classList.add('hell');
  const neu = (n = 3) => { Daten.beispiel(n); App.los(); }, mit = (f, n) => () => { neu(n); f(); }, T = App.tu, szene = (a, ohneKnopf = false) => mit(() => { art = a; i = FEST[a] + 1 || 0; Daten.stand.ohneKnopf = ohneKnopf; T.scannen(); });
  const TEILE = {
    'Ansehen': { 'Start': () => neu(), 'Box 1': mit(() => T.box('1')), 'Haltbarkeit': mit(() => T.liste('datum')), 'Artikelliste': mit(() => T.liste('box')), 'Eine Packung': mit(() => T.packung('b1')), 'Liste teilen': mit(() => { T.liste('box'); T.teilenblatt(); }) },
    'Scannen': { 'Alles klar': szene('ergebnis'), 'Automatisch weiter': szene('ergebnis', true), 'Datum unsicher': szene('unsicher'), 'Abgelaufen': szene('alt'), 'Box unklar': szene('box'), 'Nicht lesbar': szene('hilfe'), 'Kamera nicht erlaubt': szene('verboten') },
    'Boxen': { 'Erster Start': () => { Daten.leer(); App.los(); }, 'Noch nichts drin': () => { Daten.leer(); App.los(); T.einrichtenfertig(); }, 'Acht Boxen': () => neu(8), 'Umräumen': mit(() => { T.einrichten(); T.mehr(); T.einrichtenfertig(); }) },
  };
  const knopf = (t, f) => { const k = document.createElement('button'); k.textContent = t; k.onclick = f; return k; }, titel = t => { const h = document.createElement('h3'); h.textContent = t; return h; };
  const oben = document.createElement('p'); oben.textContent = 'Fassung 10.1. Vorschau mit erfundenen Packungen. Auf dem iPhone geöffnet, arbeitet hier die echte Kamera.'; v.append(oben);
  for (const [t, l] of Object.entries(TEILE)) v.append(titel(t), ...Object.entries(l).map(([n, f]) => knopf(n, f)));
  const groesse = [['Normal', 17], ['Groß', 23], ['Sehr groß', 33], ['Größte Stufe', 53]].map(([n, p]) => { const k = knopf(n, () => { document.documentElement.style.font = `${p}px sans-serif`; groesse.forEach(x => x.setAttribute('aria-pressed', x === k)); }); return k; }); groesse[0].setAttribute('aria-pressed', true);
  const um = (n, k) => { const b = knopf(n, () => { b.setAttribute('aria-pressed', g.classList.toggle(k)); }); b.setAttribute('aria-pressed', false); return b; };
  v.append(titel('Schrift am iPhone'), ...groesse, titel('Gerät'), um('Dunkel', 'dunkel'), um('Kleines iPhone', 'klein')); document.documentElement.style.font = '17px sans-serif'; neu();
  // Für die Übersicht: ?bild=Name&schrift=23&dunkel&klein zeigt nur diesen Bildschirm
  const q = new URLSearchParams(location.search); if (q.has('bild')) { document.body.classList.add('nurbild'); v.hidden = true; if (q.has('schrift')) document.documentElement.style.font = q.get('schrift') + 'px sans-serif'; for (const k of ['dunkel', 'klein']) if (q.has(k)) g.classList.add(k); Object.assign({}, ...Object.values(TEILE))[q.get('bild')]?.(); }
})();
