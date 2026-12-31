// Regeln der Hausapotheke fürs Web, übertragen aus Kern/ (Datum.swift, Codes.swift, Lesung.swift)
const MONATE = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
export const SICHER_AB = 0.9;

export const nummer = d => d.jahr * 12 + d.monat - 1;                 // Monat als fortlaufende Zahl
export const text = n => `${MONATE[n % 12]} ${Math.floor(n / 12)}`;
export const kurz = n => `${String(n % 12 + 1).padStart(2, '0')}/${Math.floor(n / 12)}`;
export const jetzt = () => { const d = new Date(); return nummer({ jahr: d.getFullYear(), monat: d.getMonth() + 1 }); };

const NAMEN = ['jan(?:uary?)?','feb(?:ruary?)?','m[äa]r(?:z|ch)?|mrz','apr(?:il)?','ma[iy]','jun[ie]?','jul[iy]?','aug(?:ust)?','sept?(?:ember)?','o[kc]t(?:ober)?','nov(?:ember)?','de[zc](?:ember)?'];
/** Seltenere Schreibweisen: 05/23, 31.05.23, 0523, 2023-05, Mai 2023. Sicher nur mit Trennzeichen und Stichwort im Bild. */
function kurze(z, hinweis) {
  const t = z.text, aus = [];
  // Jahr 20 zählt nicht: das ist fast immer ein abgeschnittenes 05/2029
  for (const m of t.matchAll(/(?<![\d/.,\-])(?:(?:0?[1-9]|[12]\d|3[01])\s?[/.\-]\s?)?(0[1-9]|1[0-2])\s?[/.\-]\s?(\d\d)(?![\d]|[/.,\-]\d|\s*(?:mg|ml|g\b|%|€|µg))/gi)) if (m[2] !== '20') aus.push({ monat: m[1], jahr: '20' + m[2], sicher: hinweis });
  if (aus.length) return aus;
  for (const m of t.matchAll(/(?<!\d)(20[1-4]\d)\s?[/.\-]\s?(0[1-9]|1[0-2])(?!\d)/g)) aus.push({ monat: m[2], jahr: m[1], sicher: false });
  NAMEN.forEach((n, i) => { const m = t.match(new RegExp(`(?<![a-zäöü])(?:${n})\\.?\\s*(20)?(\\d\\d)(?!\\d)`, 'i')); if (m && (m[1] || m[2] !== '20')) aus.push({ monat: i + 1, jahr: '20' + m[2], sicher: false }); });
  const m = !aus.length && hinweis && t.match(/(?<![\p{L}\d/.,\-])(0[1-9]|1[0-2])\s?(\d\d)(?![\d/.,\-])(?!\p{L}|\s*(?:mg|ml|g\b|%|€|µg))/iu);
  if (m && m[2] !== '20') aus.push({ monat: m[1], jahr: '20' + m[2], sicher: false });
  return aus;
}

/** zeilen: [{text, sicherheit, hoehe}] → [{datum, sicher}] ; datum ist die Monatsnummer */
export function gedruckteDaten(zeilen, heute = jetzt()) {
  const funde = [];
  const merke = (monat, jahr, sicher, kurz = false) => {
    const n = nummer({ jahr: +jahr, monat: +monat });
    if (Math.abs(n - heute) <= 120) funde.push(kurz ? { datum: n, sicher, kurz } : { datum: n, sicher });
  };
  const gesperrt = /^(0[1-9]|1[0-2])[/.\-]?(20\d\d)$/;
  const stichwort = z => /verw|haltb|mhd|\bexp(?![a-zäöü])|best before|\bbis\b/i.test(z.text), hinweis = zeilen.some(stichwort);
  const los = z => /\b(los|lot|ch\.?-? ?b|charge)/i.test(z.text);
  const eng = zeilen.map(z => z.text.replace(/\s/g, ''));
  zeilen.forEach((z, i) => {
    if (/\b(stand|rev|herst|prod|mfg|mfd)/i.test(z.text) && !stichwort(z)) return;   // Druckstand oder Herstellung, keine Haltbarkeit
    const direkt = [...z.text.matchAll(/(?<!\d)(0[1-9]|1[0-2])\s*[/.\-]?\s*(20\d\d)(?!\d|\s?:\s?\d)/g)];   // "08.06.20 17:03" ist kein 06/2017
    let m;
    if (direkt.length) direkt.forEach(t => merke(t[1], t[2], z.sicherheit >= SICHER_AB));
    else if ((m = eng[i].match(gesperrt))) merke(m[1], m[2], false);
    else if ((m = eng[i].match(/^(0[1-9]|1[0-2])[1lI|](20\d\d)$/))) merke(m[1], m[2], false);   // Schrägstrich als 1 gelesen
    else if (i + 1 < zeilen.length && eng[i].length === 2 && (m = (eng[i] + eng[i + 1]).match(gesperrt))) merke(m[1], m[2], false);
    else if (!los(z) || stichwort(z)) kurze(z, hinweis).forEach(f => merke(f.monat, f.jahr, f.sicher && z.sicherheit >= SICHER_AB, true));
  });
  return funde;
}

/** Grün nur aus dem Code oder nach zwei sicheren Bildern, ohne dass ein anderes Datum auftauchte. */
class Topf {
  sichere = new Map(); unsichere = new Map(); nie = new Set(); bilder = 0; ausCode = null; lang = false;
  aufnehmen(funde, code = null) {
    this.ausCode ??= code; this.bilder++;
    // Kurze Schreibweisen gelten nur, solange kein Datum mit voller Jahreszahl da ist
    if (!this.lang && funde.some(f => !f.kurz)) { this.lang = true; this.sichere.clear(); this.unsichere.clear(); }
    if (this.lang) funde = funde.filter(f => !f.kurz);
    const s = new Set(funde.filter(f => f.sicher).map(f => f.datum));
    const u = new Set(funde.map(f => f.datum).filter(d => !s.has(d)));
    s.forEach(d => this.sichere.set(d, (this.sichere.get(d) ?? 0) + 1));
    u.forEach(d => this.unsichere.set(d, (this.unsichere.get(d) ?? 0) + 1));
  }
  get stand() {
    if (this.ausCode != null) return { art: 'sicher', daten: [this.ausCode] };
    const gewicht = d => 3 * (this.sichere.get(d) ?? 0) + (this.unsichere.get(d) ?? 0);
    const alle = [...new Set([...this.sichere.keys(), ...this.unsichere.keys()])].filter(d => !this.nie.has(d)).sort((a, b) => gewicht(b) - gewicht(a) || b - a);
    if (!alle.length) return { art: 'sucht', daten: [] };
    if (alle.length === 1 && (this.sichere.get(alle[0]) ?? 0) >= 2) return { art: 'sicher', daten: alle };
    // Zur Wahl steht nur, was mehrfach gelesen wurde und nicht viel seltener als das häufigste. Ein einzelner Lesefehler wird nicht angeboten.
    const oft = d => (this.sichere.get(d) ?? 0) + (this.unsichere.get(d) ?? 0), wahl = alle.filter(d => oft(d) >= 2 && gewicht(d) * 4 >= gewicht(alle[0]));
    if (wahl.length) return { art: 'frage', daten: wahl.slice(0, 2) };
    return this.bilder >= 12 ? { art: 'frage', daten: alle.slice(0, 1) } : { art: 'sucht', daten: [] };   // lange gesucht: dann auch das einmal Gelesene
  }
}

/**
 * Weich gelesene Bilder helfen bei Punktschrift, verlesen sich aber öfter. Deshalb zwei Töpfe:
 * Reichen die scharfen Bilder allein für ein sicheres Datum, zählt das. Sonst entscheiden alle Bilder zusammen nach derselben strengen Regel.
 */
export class DatumSammler {
  scharf = new Topf(); alle = new Topf();
  aufnehmen(funde, code = null, weich = false) { this.alle.aufnehmen(funde, code); if (!weich) this.scharf.aufnehmen(funde, code); }
  /** Der Nutzer sagt: Keins davon stimmt */
  verwerfen(daten) { for (const t of [this.scharf, this.alle]) daten.forEach(d => t.nie.add(d)); }
  get stand() { const s = this.scharf.stand; return s.art === 'sicher' ? s : this.alle.stand; }
}

// Codes
const nurZiffern = s => /^\d+$/.test(s);
export const pznGueltig = s => nurZiffern(s) && s.length === 8 && [...s.slice(0, 7)].reduce((a, z, i) => a + z * (i + 1), 0) % 11 === +s[7];
function handelsnummer(s) {
  if (!nurZiffern(s) || (s.length !== 13 && s.length !== 14)) return null;
  const summe = [...s.slice(0, -1)].reverse().reduce((a, z, i) => a + z * (i % 2 ? 1 : 3), 0);
  if ((10 - summe % 10) % 10 !== +s.at(-1)) return null;
  const ean = s.slice(-13);
  if (!ean.startsWith('4150')) return 'EAN:' + ean;
  const pzn = ean.slice(4, 12);
  return pznGueltig(pzn) ? 'PZN:' + pzn : null;
}
function ablauf(s) {
  if (!/^\d{6}$/.test(s)) return null;
  const monat = +s.slice(2, 4);
  return monat >= 1 && monat <= 12 ? nummer({ jahr: 2000 + +s.slice(0, 2), monat }) : null;
}
/** art: 'code39' | 'ean13' | 'dataMatrix'. Charge und Seriennummer werden verworfen. */
export function leseCode(inhalt, art) {
  if (art === 'code39') { const s = inhalt.replace(/[-* ]/g, ''); return pznGueltig(s) ? { schluessel: 'PZN:' + s, datum: null } : null; }
  if (art === 'ean13') { const k = handelsnummer(inhalt); return k && { schluessel: k, datum: null }; }
  let schluessel = null, datum = null;
  const felder = inhalt.split(/[\x1d\x1e\x04]/);
  if (felder.some(f => f.startsWith('9N'))) {
    for (const f of felder) {
      if (f.startsWith('9N')) {
        const p = f.slice(2), summe = [...p.slice(0, -2)].reduce((a, z, i) => a + z.charCodeAt(0) * (i + 2), 0);
        if (p.length !== 12 || !p.startsWith('11') || summe % 97 !== +p.slice(-2) || !pznGueltig(p.slice(2, 10))) return null;
        schluessel = 'PZN:' + p.slice(2, 10);
      } else if (f.startsWith('D')) datum = ablauf(f.slice(1)) ?? datum;
    }
    return schluessel && { schluessel, datum };
  }
  let r = inhalt.replace(/^\]d2/, '');
  while (r) {
    if (r[0] === '\x1d') { r = r.slice(1); continue; }
    const ai = r.slice(0, 2); r = r.slice(2);
    const fest = { '01': 14, '11': 6, '17': 6 }[ai], wert = fest ? r.slice(0, fest) : r.split('\x1d')[0];
    r = r.slice(wert.length);
    if (ai === '01') { schluessel = wert.length === 14 ? handelsnummer(wert) : null; if (!schluessel) return null; }
    else if (ai === '17') datum = ablauf(wert);
  }
  return schluessel && { schluessel, datum };
}

export const ohneLangeNummern = s => s.split(' ').map(w => { const z = (w.match(/\d/g) ?? []).length; return (w.length >= 10 && z >= 4 && !w.includes('/')) || z >= 10 ? '…' : w; }).join(' ');
