// Boxen: Jede Packung gehört fest zu einem Thema. Die Boxen sind nur eine Einteilung dieser Themen,
// deshalb muss beim Ändern der Anzahl nichts neu gescannt werden.
const Boxen = (() => {
  const THEMEN = {
    schmerz: { name: 'Schmerz & Fieber', kurz: 'Schmerz' },
    dauer: { name: 'Dauermedizin', kurz: 'Dauermedizin' },
    antibiotika: { name: 'Antibiotika & Kuren', kurz: 'Antibiotika' },
    magen: { name: 'Magen & Darm', kurz: 'Magen' },
    wunden: { name: 'Haut & Wunden', kurz: 'Haut' },
    augen: { name: 'Augen & Ohren', kurz: 'Augen' },
    erkaeltung: { name: 'Erkältung & Husten', kurz: 'Erkältung' },
    vitamine: { name: 'Vitamine & Mineralstoffe', kurz: 'Vitamine' },
    sonstiges: { name: 'Sonstiges', kurz: 'Sonstiges' },
    muskel: { name: 'Muskeln & Gelenke', kurz: 'Gelenke' },
    allergie: { name: 'Allergie', kurz: 'Allergie' },
  };
  const VERORDNET = ['dauer', 'antibiotika'];
  const MIN = 2, MAX = 8;
  const FARBEN = [null,
    { wort: 'Rot', grund: '#c1121f', schrift: '#ffffff' },
    { wort: 'Blau', grund: '#1746a2', schrift: '#ffffff' },
    { wort: 'Orange', grund: '#ff9f1c', schrift: '#1c1716' },
    { wort: 'Lila', grund: '#d5a8ee', schrift: '#1c1716' },
    { wort: 'Türkis', grund: '#35b8b0', schrift: '#1c1716' },
    { wort: 'Grau', grund: '#565a61', schrift: '#ffffff' },
    { wort: 'Weiß', grund: '#ffffff', schrift: '#1c1716' },
    { wort: 'Braun', grund: '#5a3216', schrift: '#ffffff' },
  ];
  // Die Kinder-Box liegt quer zu allen Themen. Sie hat einen Buchstaben statt einer Nummer, deshalb ändert sich an den anderen nichts.
  const KINDER = { nr: 'K', name: 'Baby & Kinder', farbe: { wort: 'Rosa', grund: '#ffc9d9', schrift: '#1c1716' } };
  // Einteilung bei acht Boxen
  const VOLL = { schmerz: 1, dauer: 2, antibiotika: 2, magen: 3, wunden: 4, augen: 4, erkaeltung: 5, vitamine: 6, sonstiges: 6, muskel: 7, allergie: 8 };
  // Eine Box weniger: Immer wird die Box mit der höchsten Nummer in eine andere gelegt.
  // Alle übrigen behalten Nummer, Farbe und Inhalt. Verordnetes bleibt in jeder Stufe für sich.
  const AUFLOESEN = { 8: 5, 7: 1, 6: 3, 5: 1, 4: 3, 3: 1 };
  const NAMEN = {
    1: { 8: 'Schmerz & Fieber', 4: 'Schmerz & Erkältung', 2: 'Alles Übrige' },
    2: { 8: 'Ärztlich Verordnetes' },
    3: { 8: 'Magen & Darm', 5: 'Magen, Darm & Sonstiges', 3: 'Magen, Haut & Sonstiges' },
    4: { 8: 'Haut, Wunden & Augen' },
    5: { 8: 'Erkältung', 7: 'Erkältung & Allergie' },
    6: { 8: 'Vitamine & Sonstiges' }, 7: { 8: 'Muskeln & Gelenke' }, 8: { 8: 'Allergie' },
  };
  const grenze = n => Math.min(MAX, Math.max(MIN, Math.round(n) || 6));

  function boxVon(thema, n, eigene = {}) {
    if (eigene[thema] >= 1 && eigene[thema] <= n) return eigene[thema];
    let b = VOLL[thema]; while (b > n) b = AUFLOESEN[b];
    return b;
  }
  function vorschlagName(nr, n) { return NAMEN[nr][Object.keys(NAMEN[nr]).map(Number).filter(k => k >= n).sort((a, b) => a - b)[0]]; }
  function eigenerName(themen) {
    if (!themen.length) return 'Leer';
    if (themen.length === 1) return THEMEN[themen[0]].name;
    const k = themen.map(t => THEMEN[t].kurz);
    return k.length > 3 ? `${k.slice(0, 3).join(', ')} & mehr` : `${k.slice(0, -1).join(', ')} & ${k.at(-1)}`;
  }
  /** eigene: { thema: Boxnummer }, vom Nutzer verschoben. Ist die Box gerade nicht da, gilt der Vorschlag. */
  function einteilung(n, eigene = {}) {
    n = grenze(n);
    return Array.from({ length: n }, (_, i) => {
      const nr = i + 1, da = Object.keys(THEMEN).filter(t => boxVon(t, n, eigene) === nr), soll = Object.keys(THEMEN).filter(t => boxVon(t, n) === nr);
      return { nr, themen: da, name: da.join() === soll.join() ? vorschlagName(nr, n) : eigenerName(da), farbe: FARBEN[nr],
        gemischt: da.some(t => VERORDNET.includes(t)) && da.some(t => !VERORDNET.includes(t)) };
    });
  }
  /** Box für ein Ergebnis von Sortieren.sortiere, null = nachfragen */
  const ziel = (r, n, kinder = false, eigene = {}) => r.tier ? null : kinder && r.kind ? KINDER : r.thema ? einteilung(n, eigene).find(b => b.themen.includes(r.thema)) : null;
  /** Was muss man wirklich umräumen? */
  function umraeumen(n1, n2, eigene1 = {}, eigene2 = eigene1) {
    const wege = new Map();
    for (const t of Object.keys(THEMEN)) {
      const von = boxVon(t, n1, eigene1), nach = boxVon(t, n2, eigene2);
      if (von !== nach) { const k = `${von}>${nach}`; if (!wege.has(k)) wege.set(k, { von, nach, themen: [] }); wege.get(k).themen.push(t); }
    }
    return [...wege.values()];
  }
  return { THEMEN, VERORDNET, FARBEN, KINDER, ziel, MIN, MAX, AUFLOESEN, grenze, boxVon, einteilung, umraeumen };
})();
