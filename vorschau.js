// Startet die App. Mit echter Kamera auf dem iPhone, am Computer als Vorschau mit erfundenen Packungen.
(() => {
  const echt = !window.NUR_VORSCHAU && (/[?&]echt/.test(location.search) || (location.protocol === 'https:' && matchMedia('(pointer: coarse)').matches));
  if (echt) {
    Daten.laden();
    App.hinweis = 'Testfassung 12, nur zum Ausprobieren. Bilder und Liste bleiben auf diesem iPhone.';
    App.kamera = melden => {
      let k = null, wo = null;   // wo: Ort des Livebilds, solange die Kamera laufen soll
      const holen = import('./kamera.js?v=12').then(m => { k = new m.Kamera(melden); if (wo) k.an(...wo); }, () => melden({ phase: 'fehler', hinweis: 'Die Kamera lässt sich hier nicht starten.' }));
      return { echt: true, holen, an(...a) { wo = a; k?.an(...a); }, aus() { wo = null; k?.aus(); }, pause() { wo = null; k?.pause(); }, licht: () => k?.licht(), waehle: d => k?.waehle(d), keins: () => k?.keins(), weiter: () => k?.weiter(), wieder: () => k?.wieder() };
    };
    App.los(); return;
  }
  if (window.NUR_VORSCHAU) App.hinweis = 'Vorschau mit erfundenen Packungen. Die Kamera ist hier nur gespielt.';

  /* Gespielte Kamera im Dauerlauf: zeigt gezeichnete Packungen nacheinander und liest sie nach kurzer Zeit */
  const j = Daten.jetzt(), FOLGE = [
    { name: 'Ibuprofen 600 mg', menge: '20 Tabletten', datum: j + 34, thema: 'schmerz', stoff: 'Ibuprofen' },
    { name: 'Magentropfen', menge: '50 ml', datum: j + 13, thema: 'magen', frage: [j + 13] },
    { name: 'Halsspray', menge: '30 ml', datum: j - 2, thema: 'erkaeltung' },
    { name: 'Fiebersaft für Kinder', menge: '100 ml', datum: j + 9, thema: 'schmerz', kind: true },
    { name: 'Insulin', menge: '5 Ampullen', datum: j + 11, thema: 'dauer', kalt: true, rezept: true },
    { name: 'Halstabletten', menge: '24 Tabletten', datum: null, thema: 'erkaeltung' },
    { name: 'Pflegecreme', menge: '75 ml', datum: j + 20, thema: null },
  ], FEST = { ergebnis: 0, unsicher: 1, alt: 2, kind: 3, kalt: 4, ohne: 5, box: 6 };
  let i = 0, art = null;
  App.kamera = melden => {
    let uhren = [], p = null; const nach = (ms, f) => uhren.push(setTimeout(f, ms)), halt = () => { uhren.forEach(clearTimeout); uhren = []; };
    const voll = (q, datum) => { const { frage, ...w } = q; return { menge: '', kind: false, tier: false, zweck: null, stoff: null, pzn: null, rezept: false, hersteller: null, kalt: false, ...w, datum }; };
    function naechste(probe) {
      const einzeln = art != null; if (!einzeln && i >= FOLGE.length) return melden({ phase: 'weglegen' });
      p = art === 'hilfe' ? null : FOLGE[einzeln ? FEST[art] : i++]; melden({ phase: 'suchen', sieht: false, name: null, licht: false });
      const bild = document.createElement('div'); bild.className = 'probe'; bild.innerHTML = Dinge.packung(p ?? { name: 'Unscharf' });
      nach(300, () => { probe.replaceChildren(bild); Bewegen.los(bild, [{ transform: 'translate(160%,-50%)' }, { transform: 'translate(-50%,-50%)' }], { duration: 350 }); });
      if (!p) return nach(1200, () => melden({ phase: 'hilfe' }));
      nach(800, () => melden({ phase: 'suchen', sieht: true, name: p.name })); nach(1300, () => melden({ packung: voll(p, null) }));
      nach(1900, () => p.frage ? melden({ nachtrag: voll(p, null), daten: p.frage }) : p.datum != null && melden({ nachtrag: voll(p, p.datum), daten: [] }));
      if (!einzeln) { nach(4600, () => { bild.remove(); melden({ ende: true }); }); nach(5000, () => naechste(probe)); }
    }
    return {
      an(_, rahmen, probe) { halt(); if (art === 'verboten') return melden({ phase: 'verboten' }); naechste(probe); },
      aus: halt, pause: halt, licht: () => melden({ licht: !App.stand.scan.licht }), waehle() {}, keins() {},
    };
  };

  const g = document.getElementById('geraet'), v = document.getElementById('vorschau'); document.body.classList.add('vorschau'); v.hidden = false; g.classList.add('hell');
  const neu = (n = 3) => { art = null; i = 0; Daten.beispiel(n); App.los(); }, mit = (f, n) => () => { neu(n); f(); }, T = App.tu, szene = a => mit(() => { art = a; T.scannen(); });
  const ohne = () => { Object.assign(Daten.stand.packungen[4], { datum: null }); Object.assign(Daten.stand.packungen[5], { thema: null }); App.los(); };
  const TEILE = {
    'Ansehen': { 'Start': () => neu(), 'Alles haltbar': mit(() => { Daten.stand.packungen = Daten.stand.packungen.filter(p => !Daten.abgelaufen(p) && Daten.frist(p).art !== 'bald'); App.los(); }), 'Box 1': mit(() => T.box('1')), 'Haltbarkeit': mit(() => T.haltbar()), 'Eine Packung': mit(() => { T.haltbar(); T.packung('b1'); }), 'Suche': mit(() => T.suche()), 'Artikelliste': mit(() => T.artikelliste()), 'Liste speichern': mit(() => { T.artikelliste(); T.teilenblatt(); }) },
    'Scannen': { 'Der Reihe nach': mit(() => T.scannen()), 'Alles klar': szene('ergebnis'), 'Datum unsicher': szene('unsicher'), 'Datum fehlt': szene('ohne'), 'Abgelaufen': szene('alt'), 'Kühlschrank': szene('kalt'), 'Box unklar': szene('box'), 'Nicht lesbar': szene('hilfe'), 'Kamera nicht erlaubt': szene('verboten'), 'Angaben ändern': mit(() => { T.packung('b1'); T.bearbeiten(); }) },
    'Ergänzen': { 'Etwas fehlt': mit(ohne), 'Datum nachtragen': mit(() => { ohne(); T.nachtragen(); }), 'Box nachtragen': mit(() => { ohne(); T.nachtragen(); T.ohnedatum(); }) },
    'Boxen': { 'Erster Start': () => { Daten.leer(); App.los(); }, 'Noch nichts drin': () => { Daten.leer(); App.los(); T.einrichtenfertig(); }, 'Sechs Boxen': () => neu(5), 'Boxen ändern': mit(() => T.einrichten()), 'Umräumen': mit(() => { T.einrichten(); T.anzahl('5'); T.einrichtenfertig(); }), 'Liste sichern': mit(() => { T.einrichten(); T.sicherblatt(); }), 'Liste laden': mit(() => App.geladen(Daten.sicherung())) },
  };
  const knopf = (t, f) => { const k = document.createElement('button'); k.textContent = t; k.onclick = f; return k; }, titel = t => { const h = document.createElement('h3'); h.textContent = t; return h; };
  const oben = document.createElement('p'); oben.textContent = 'Fassung 12. Vorschau mit erfundenen Packungen. Auf dem iPhone geöffnet, arbeitet hier die echte Kamera.'; v.append(oben);
  for (const [t, l] of Object.entries(TEILE)) v.append(titel(t), ...Object.entries(l).map(([n, f]) => knopf(n, f)));
  const groesse = [['Normal', 17], ['Groß', 23], ['Sehr groß', 33], ['Größte Stufe', 53]].map(([n, p]) => { const k = knopf(n, () => { document.documentElement.style.font = `${p}px sans-serif`; groesse.forEach(x => x.setAttribute('aria-pressed', x === k)); }); return k; }); groesse[0].setAttribute('aria-pressed', true);
  const um = (n, k) => { const b = knopf(n, () => { b.setAttribute('aria-pressed', g.classList.toggle(k)); }); b.setAttribute('aria-pressed', false); return b; };
  v.append(titel('Schrift am iPhone'), ...groesse, titel('Gerät'), um('Dunkel', 'dunkel'), um('Kleines iPhone', 'klein')); document.documentElement.style.font = '17px sans-serif'; neu();
  // Für die Übersicht: ?bild=Name&schrift=23&dunkel&klein zeigt nur diesen Bildschirm
  const q = new URLSearchParams(location.search); if (q.has('bild')) { document.body.classList.add('nurbild'); v.hidden = true; if (q.has('schrift')) document.documentElement.style.font = q.get('schrift') + 'px sans-serif'; for (const k of ['dunkel', 'klein']) if (q.has(k)) g.classList.add(k); Object.assign({}, ...Object.values(TEILE))[q.get('bild')]?.(); }
})();
