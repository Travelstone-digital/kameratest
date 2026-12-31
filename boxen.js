// Boxen: Jede Packung gehört fest zu einem Thema. Die Boxen sind nur eine Einteilung dieser Themen,
// deshalb muss beim Ändern der Anzahl nichts neu gescannt werden.
const Boxen = (() => {
  const THEMEN = {
    schmerz: { name: 'Schmerz & Fieber', kurz: 'Schmerz' },
    dauer: { name: 'Ärztlich verordnet', kurz: 'Verordnetes' },
    antibiotika: { name: 'Antibiotikum', kurz: 'Antibiotika' },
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
  // Aufbau nach den häufigsten Beschwerden. Plätze 1 bis 8 in der Reihenfolge, in der sie dazukommen. Verordnetes ist immer Box 3 und abschaltbar.
  const HEIM = { erkaeltung: 1, magen: 2, schmerz: 3, wunden: 4, vitamine: 5, sonstiges: 5, muskel: 6, allergie: 7, augen: 8 };
  // Eine Box weniger: Immer geht die mit der höchsten Nummer in einer anderen auf. Alle übrigen behalten Nummer, Farbe und Inhalt.
  const AUFLOESEN = { 8: 4, 7: 1, 6: 3, 5: 2, 4: 2, 3: 1 };
  const NAMEN = {
    1: { 8: 'Erkältung', 6: 'Erkältung & Allergie', 2: 'Erkältung & Schmerzen' },
    2: { 8: 'Magen & Darm', 4: 'Magen, Darm & Sonstiges', 3: 'Magen, Darm, Haut & Sonstiges' },
    3: { 8: 'Schmerz & Fieber', 5: 'Schmerz & Gelenke' },
    4: { 8: 'Haut & Wunden', 7: 'Haut, Wunden & Augen' },
    5: { 8: 'Vitamine & Sonstiges' }, 6: { 8: 'Muskeln & Gelenke' }, 7: { 8: 'Allergie' }, 8: { 8: 'Augen & Ohren' },
  };
  const ARZT = 3, mindest = verordnet => verordnet ? 3 : MIN;
  const grenze = (n, verordnet = true) => Math.min(MAX, Math.max(mindest(verordnet), Math.round(n) || 3));
  const nummer = (platz, verordnet) => verordnet && platz >= ARZT ? platz + 1 : platz;

  function boxVon(thema, n, eigene = {}, verordnet = true) {
    if (eigene[thema] >= 1 && eigene[thema] <= n) return eigene[thema];
    if (VERORDNET.includes(thema)) { if (verordnet) return ARZT; thema = 'sonstiges'; }
    let p = HEIM[thema]; while (p > (verordnet ? n - 1 : n)) p = AUFLOESEN[p];
    return nummer(p, verordnet);
  }
  function vorschlagName(nr, n, verordnet) {
    if (verordnet && nr === ARZT) return 'Ärztlich verordnet';
    const m = verordnet ? n - 1 : n, namen = NAMEN[verordnet && nr > ARZT ? nr - 1 : nr];
    return namen[Object.keys(namen).map(Number).filter(k => k >= m).sort((a, b) => a - b)[0]];
  }
  function eigenerName(themen) {
    if (!themen.length) return 'Leer';
    if (themen.length === 1) return THEMEN[themen[0]].name;
    const k = themen.map(t => THEMEN[t].kurz);
    return k.length > 3 ? `${k.slice(0, 3).join(', ')} & mehr` : `${k.slice(0, -1).join(', ')} & ${k.at(-1)}`;
  }
  /** eigene: { thema: Boxnummer }, vom Nutzer verschoben. Ist die Box gerade nicht da, gilt der Vorschlag. */
  function einteilung(n, eigene = {}, verordnet = true) {
    n = grenze(n, verordnet);
    return Array.from({ length: n }, (_, i) => {
      const nr = i + 1, da = Object.keys(THEMEN).filter(t => boxVon(t, n, eigene, verordnet) === nr), soll = Object.keys(THEMEN).filter(t => boxVon(t, n, {}, verordnet) === nr);
      return { nr, themen: da, name: da.join() === soll.join() ? vorschlagName(nr, n, verordnet) : eigenerName(da), farbe: FARBEN[nr],
        gemischt: verordnet && da.some(t => VERORDNET.includes(t)) && da.some(t => !VERORDNET.includes(t)) };
    });
  }
  /** Box für ein Ergebnis von Sortieren.sortiere, null = nachfragen */
  // Ohne eigene Box für Verordnetes zählt, wofür es ist (r.zweck), sonst Sonstiges
  const ziel = (r, n, kinder = false, eigene = {}, verordnet = true) => {
    if (r.tier) return null; if (kinder && r.kind) return KINDER; if (!r.thema) return null;
    const thema = !verordnet && VERORDNET.includes(r.thema) ? r.zweck ?? 'sonstiges' : r.thema;
    return einteilung(n, eigene, verordnet).find(b => b.themen.includes(thema));
  };
  /** Was muss man wirklich umräumen? */
  function umraeumen(n1, n2, eigene1 = {}, eigene2 = eigene1, verordnet = true) {
    const wege = new Map();
    for (const t of Object.keys(THEMEN)) {
      const von = boxVon(t, n1, eigene1, verordnet), nach = boxVon(t, n2, eigene2, verordnet);
      if (von !== nach) { const k = `${von}>${nach}`; if (!wege.has(k)) wege.set(k, { von, nach, themen: [] }); wege.get(k).themen.push(t); }
    }
    return [...wege.values()];
  }
  return { THEMEN, VERORDNET, FARBEN, KINDER, ziel, MIN, MAX, mindest, AUFLOESEN, grenze, boxVon, einteilung, umraeumen };
})();
