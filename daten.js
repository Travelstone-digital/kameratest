// Bestand und Boxen. Alles bleibt in diesem Browser, es gibt keinen Server.
const Daten = (() => {
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const monat = n => `${MONATE[n % 12]} ${Math.floor(n / 12)}`;               // Monat als fortlaufende Zahl, wie in regeln.js
  const jetzt = () => { const d = new Date(); return d.getFullYear() * 12 + d.getMonth(); };
  const BALD = 3;                                                              // Monate, ab denen eine Packung als „bald“ gilt
  // Muss gekühlt werden und kommt deshalb in keine Box
  const KALT = { nr: 'kalt', name: 'Kühlschrank', themen: [] }, HOECHSTENS = 6;
  const ORT = 'hausapotheke9';
  let speichern = true, stand = { fertig: false, anzahl: 3, kinder: true, arzt: true, packungen: [] };

  const sichern = () => { if (speichern) try { localStorage.setItem(ORT, JSON.stringify(stand)); return true; } catch { return false; } return true; };
  const laden = () => { try { const s = JSON.parse(localStorage.getItem(ORT)); if (s && Array.isArray(s.packungen)) stand = { ...stand, ...s }; } catch {} };

  const boxen = (s = stand) => [...Boxen.einteilung(s.anzahl, {}, s.arzt).map(b => ({ nr: String(b.nr), name: b.name, themen: b.themen })), ...(s.kinder ? [{ nr: 'K', name: Boxen.KINDER.name, themen: [] }] : [])];
  const gesamt = (s = stand) => s.anzahl + (s.kinder ? 1 : 0);
  /** Gesamtzahl der Boxen wählen. Reicht sie nicht, fällt zuerst die Kinder-Box weg, dann die für Verordnetes. */
  function mitAnzahl(n, { kinder, arzt }) { if (kinder && n < Boxen.mindest(arzt) + 1) kinder = false; if (n < Boxen.mindest(arzt)) arzt = false; return { anzahl: n - (kinder ? 1 : 0), kinder, arzt }; }
  /** Kinder oder Verordnetes ein- und ausschalten. Die Gesamtzahl bleibt, wenn sie reicht. */
  function mitSchalter(k, s) { const w = { kinder: s.kinder, arzt: s.arzt, [k]: !s[k] }; return { ...w, anzahl: Math.max(gesamt(s) - (w.kinder ? 1 : 0), Boxen.mindest(w.arzt)) }; }
  /** Alle Orte mit Inhalt: die Boxen und, wenn nötig, der Kühlschrank */
  const orte = () => [...boxen(), ...(stand.packungen.some(p => boxVon(p) === KALT) ? [KALT] : [])];
  const wo = b => !b ? 'ohne Box' : b === KALT ? 'im Kühlschrank' : `in Box ${b.nr}`;
  /** Box einer Packung. Selbst gewählte Box gilt, solange es sie gibt. */
  function boxVon(p, s = stand) {
    if (p.tier) return null;
    const alle = boxen(s), eigene = p.box && alle.find(b => b.nr === p.box); if (eigene) return eigene;
    if (p.kalt) return KALT;
    const z = Boxen.ziel({ thema: p.thema, kind: p.kind, zweck: p.zweck }, s.anzahl, s.kinder, {}, s.arzt);
    return z ? alle.find(b => b.nr === String(z.nr)) : null;
  }
  const abgelaufen = p => p.datum != null && p.datum < jetzt();
  /** Wie lange noch? */
  function frist(p) {
    if (p.datum == null) return { art: 'ohne', kurz: 'ohne Datum', lang: 'Kein Datum eingetragen' };
    const r = p.datum - jetzt(), bis = `bis ${monat(p.datum)}`;
    if (r < 0) return { art: 'alt', kurz: bis, lang: 'Abgelaufen' };
    if (r <= BALD) { const t = r === 0 ? 'nur noch diesen Monat' : r === 1 ? 'noch 1 Monat' : `noch ${r} Monate`; return { art: 'bald', kurz: `${bis}, ${t}`, lang: t[0].toUpperCase() + t.slice(1) }; }
    const j = Math.floor(r / 12); return { art: 'gut', kurz: bis, lang: j < 1 ? `Noch ${r} Monate` : j === 1 ? 'Noch über 1 Jahr' : `Noch über ${j} Jahre` };
  }
  let zaehler = 0;
  const neu = p => { const q = { id: `${Date.now().toString(36)}${(zaehler++).toString(36)}`, name: '', menge: '', datum: null, thema: null, kind: false, tier: false, zweck: null, box: null, stoff: null, pzn: null, rezept: false, hersteller: null, kalt: false, ohneDatum: false, ...p }; stand.packungen.push(q); sichern(); return q; };
  const weg = id => { const i = stand.packungen.findIndex(p => p.id === id); if (i < 0) return null; const [p] = stand.packungen.splice(i, 1); sichern(); return () => { stand.packungen.splice(i, 0, p); sichern(); }; };
  const aendern = (id, w) => { Object.assign(stand.packungen.find(p => p.id === id), w); sichern(); };
  /** Neue Einteilung übernehmen. Gibt zurück, welche Packungen die Box wechseln. */
  function einteilen(w) {
    const alt = { ...stand }, neuS = { ...stand, ...w, fertig: true };
    const um = stand.packungen.map(p => ({ p, von: boxVon(p, alt), nach: boxVon(p, neuS) })).filter(x => x.von?.nr !== x.nach?.nr);
    Object.assign(stand, w, { fertig: true }); sichern(); return um;
  }
  const nachDatum = (a, b) => (a.datum ?? 1e9) - (b.datum ?? 1e9) || a.name.localeCompare(b.name, 'de');
  const nachName = (a, b) => a.name.localeCompare(b.name, 'de') || nachDatum(a, b);
  const haltbarZuerst = l => [...l.filter(p => !abgelaufen(p)), ...l.filter(abgelaufen)];
  /** Liste in Gruppen. box: Nummer oder null für alle. nach: 'box' | 'datum' | 'name' */
  function gruppen({ box = null, nach = 'datum', suche = '', altZuerst = box == null && !suche } = {}) {
    const worte = einfach(suche).split(' ').filter(Boolean);
    let l = stand.packungen.filter(p => (box == null || boxVon(p)?.nr === box) && worte.every(w => einfach(`${p.name} ${p.menge} ${p.stoff ?? ''}`).includes(w)));
    if (nach === 'box') return [...boxen(), KALT, null].map(b => ({ box: b, titel: b ? b.name : 'Ohne Box', l: haltbarZuerst(l.filter(p => (boxVon(p)?.nr ?? null) === (b?.nr ?? null)).sort(nachDatum)) })).filter(g => g.l.length);
    if (nach === 'name') { l.sort(nachName); return [{ titel: '', l: l.filter(p => !abgelaufen(p)) }, { titel: 'Abgelaufen', alt: true, l: l.filter(abgelaufen) }].filter(g => g.l.length); }
    l.sort(nachDatum);
    const g = [{ titel: 'Läuft bald ab', l: l.filter(p => frist(p).art === 'bald') }, { titel: 'Länger haltbar', l: l.filter(p => frist(p).art === 'gut') }, { titel: 'Ohne Datum', l: l.filter(p => p.datum == null) }];
    const a = { titel: 'Abgelaufen', alt: true, l: l.filter(abgelaufen) };
    return (altZuerst ? [a, ...g] : [...g, a]).filter(x => x.l.length);   // auf dem Bildschirm fällt zuerst auf, was weg kann. In der Suche und im Ausdruck einer Box steht Haltbares oben
  }
  const einfach = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  /* ---------- Dieselbe Packung? ---------- */
  const staerke = p => einfach(p.name.match(/\d+(?:[.,]\d+)?\s*(?:mg|µg|g|%|I\.?\s?E\.?)(?![a-zäöü])/i)?.[0] ?? '').replace(/ /g, '');
  function gleich(a, b) {
    if (a.pzn && b.pzn) { if (a.pzn !== b.pzn) return false; } else { const x = staerke(a), y = staerke(b); if (!!a.kind !== !!b.kind || einfach(a.name).split(' ')[0] !== einfach(b.name).split(' ')[0] || x && y && x !== y) return false; }
    return a.datum == null || b.datum == null || a.datum === b.datum;
  }
  /** Was muss der Mensch noch ergänzen? */
  const offen = p => !p.tier && (!boxVon(p) || p.datum == null && !p.ohneDatum);

  /* ---------- Sicherung: die ganze Liste als Datei, lesbar nur für diese App ---------- */
  const KENNUNG = 'hausapotheke-sicherung';
  function sicherung() {
    const { anzahl, kinder, arzt, packungen } = stand;
    return JSON.stringify({ art: KENNUNG, fassung: 1, am: new Date().toISOString(), anzahl, kinder, arzt, packungen }, null, 1);
  }
  const gesichert = () => { stand.gesichert = { am: Date.now(), zahl: stand.packungen.length }; sichern(); };
  /** Datei prüfen. Übernimmt nur bekannte Angaben, damit eine fremde oder kaputte Datei nichts anrichten kann. Gibt null zurück, wenn es keine Sicherung ist. */
  function lesen(text) {
    let s; try { s = JSON.parse(text); } catch { return null; }
    if (s?.art !== KENNUNG || !Array.isArray(s.packungen)) return null;
    const wort = (w, n) => typeof w === 'string' ? w.slice(0, n) : '', thema = t => Object.hasOwn(Boxen.THEMEN, t) ? t : null;
    const packungen = s.packungen.filter(p => p && wort(p.name, 200).trim()).slice(0, 5000).map((p, i) => ({
      id: `s${Date.now().toString(36)}${i.toString(36)}`, name: wort(p.name, 200).trim(), menge: wort(p.menge, 100), datum: Number.isInteger(p.datum) && p.datum > 0 && p.datum < 12 * 2200 ? p.datum : null,
      thema: thema(p.thema), zweck: thema(p.zweck), kind: p.kind === true, tier: p.tier === true, rezept: p.rezept === true, kalt: p.kalt === true, ohneDatum: p.ohneDatum === true, hersteller: wort(p.hersteller, 60) || null, box: /^([1-8]|K)$/.test(p.box) ? String(p.box) : null, stoff: wort(p.stoff, 100) || null, pzn: wort(p.pzn, 20) || null,
    }));
    const arzt = s.arzt !== false, am = new Date(s.am);
    return { am: Number.isNaN(am.getTime()) ? null : am, neu: { fertig: true, anzahl: Boxen.grenze(Number(s.anzahl), arzt), kinder: s.kinder !== false, arzt, packungen } };
  }
  /** Liste durch eine gelesene Sicherung ersetzen. Gibt zurück, wie es rückgängig geht. */
  function ersetzen(neuer) { const alt = stand; stand = { ...stand, ...neuer, gesichert: { am: Date.now(), zahl: neuer.packungen.length } }; sichern(); return () => { stand = alt; sichern(); }; }

  /** Erfundener Bestand nur für die Vorschau */
  function beispiel(anzahl = 3) {
    speichern = false; const j = jetzt(), P = [];
    const x = (name, menge, plus, thema, mehr = {}) => P.push({ id: 'b' + P.length, name, menge, datum: j + plus, thema, kind: false, tier: false, zweck: null, box: null, stoff: null, pzn: null, rezept: false, hersteller: null, kalt: false, ohneDatum: false, ...mehr });
    x('Hustensaft Efeu', '100 ml', -1, 'erkaeltung', { stoff: 'Efeublätter' }); x('Nasenspray 1 mg/ml', '10 ml', 2, 'erkaeltung', { stoff: 'Xylometazolin' }); x('Paracetamol 500 mg', '20 Tabletten', 18, 'schmerz', { stoff: 'Paracetamol' }); x('Ibuprofen 400 mg', '20 Tabletten', 34, 'schmerz', { stoff: 'Ibuprofen' });
    x('Halstabletten', '24 Stück', 9, 'erkaeltung'); x('Schmerzgel Diclofenac', '100 g', 14, 'muskel', { stoff: 'Diclofenac' }); x('Cetirizin 10 mg', '50 Tabletten', 22, 'allergie', { stoff: 'Cetirizin' });
    x('Kohletabletten', '30 Stück', -8, 'magen', { stoff: 'Medizinische Kohle' }); x('Loperamid 2 mg', '12 Kapseln', 27, 'magen', { stoff: 'Loperamid' }); x('Elektrolytpulver', '10 Beutel', 6, 'magen'); x('Wund- und Heilsalbe', '50 g', 1, 'wunden', { stoff: 'Dexpanthenol' }); x('Wunddesinfektion Spray', '50 ml', 20, 'wunden', { stoff: 'Octenidin' }); x('Augentropfen Hyaluron', '10 ml', 11, 'augen', { stoff: 'Hyaluronsäure' }); x('Vitamin D 1000 I.E.', '100 Tabletten', 16, 'vitamine', { stoff: 'Colecalciferol' });
    x('Amoxicillin 1000 mg', '10 Tabletten', -14, 'antibiotika', { stoff: 'Amoxicillin', rezept: true }); x('Ramipril 5 mg', '100 Tabletten', 12, 'dauer', { stoff: 'Ramipril', rezept: true }); x('Simvastatin 20 mg', '100 Tabletten', 25, 'dauer', { stoff: 'Simvastatin', rezept: true }); x('Metoprolol 47,5 mg', '100 Tabletten', 30, 'dauer', { stoff: 'Metoprolol', rezept: true });
    x('Paracetamol Zäpfchen 125 mg', '10 Zäpfchen', 3, 'schmerz', { stoff: 'Paracetamol', kind: true }); x('Fiebersaft Ibuprofen 2 %', '100 ml', 10, 'schmerz', { stoff: 'Ibuprofen', kind: true }); x('Nasentropfen für Babys', '10 ml', 15, 'erkaeltung', { stoff: 'Xylometazolin', kind: true });
    x('Augentropfen Latanoprost', '2,5 ml', 8, 'dauer', { stoff: 'Latanoprost', rezept: true, kalt: true });
    stand = { fertig: true, anzahl, kinder: true, arzt: true, packungen: P };
  }
  const leer = () => { speichern = false; stand = { fertig: false, anzahl: 3, kinder: true, arzt: true, packungen: [] }; };
  return { get stand() { return stand; }, KALT, HOECHSTENS, laden, sichern, boxen, orte, wo, gesamt, mitAnzahl, mitSchalter, boxVon, frist, abgelaufen, monat, jetzt, MONATE, neu, weg, aendern, einteilen, gruppen, einfach, gleich, offen, sicherung, gesichert, lesen, ersetzen, beispiel, leer };
})();
