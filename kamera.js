// Echte Kamera im Dauerlauf. Sobald der Name feststeht, meldet sie die Packung (packung), danach kommen Datum und Weiteres nach (nachtrag), bis die nächste Packung da ist (ende).
// Kein Bild verlässt das Gerät: Die Texterkennung läuft im Hintergrund auf dem iPhone, Bilder werden nicht gespeichert.
import { gedruckteDaten, DatumSammler, leseCode, ohneLangeNummern } from './regeln.js?v=12';
import { NamenSammler } from './name.js?v=12';
import { Wechsel, worteAus } from './wechsel.js?v=12';
import { AngabenSammler } from './angaben.js?v=12';
import { KuehlSammler } from './kuehl.js?v=12';

const REIHE = [180, 90, 270, 0], HILFE_NACH = 25000, WEG_NACH = 1200, LOSE_NACH = 400, LANGE = 4000;   // Millisekunden: ohne Ergebnis bis zur Hilfe, ohne Schrift im Bild bis „weggelegt“, vorige Packung noch im Bild bis zum Hinweis. LOSE_NACH: nach so einer Lücke gilt ein Datum nicht mehr von selbst
// Die Texterkennung lädt nur einmal, auch wenn die Kamera zwischendurch aus ist
let leser = null, bereit = false, dran = null;
function leserStarten() {
  if (leser) return;
  leser = new Worker(new URL('./leser.js?v=12', import.meta.url), { type: 'module' });
  leser.onmessage = ({ data: e }) => { if (e.art === 'bereit') { bereit = true; dran?.leserBereit(); } else if (e.art === 'gelesen' || e.art === 'fehler') dran?.antwort(e); else aus(); };
  leser.onerror = () => aus();
  const aus = () => { leser?.terminate(); leser = null; bereit = false; dran?.kaputt(); };
}

/** Dieselbe Packung, nur von einer anderen Seite gelesen? Auch ein halber Name zählt („tamol-ratiopharm“). Die Firma allein zählt nicht, eine andere Stärke ist eine andere Packung. */
export function gleicherName(a, b) {
  const kern = t => t.toLowerCase().replace(/ratioph\p{L}*|\b(stada|hexal|aliud|heumann|zentiva|aristo|basics|pharma|abz|al)\b/gu, ''), buch = t => kern(t).replace(/[^\p{L}]/gu, ''), zahlen = t => (t.match(/\d+(?:[.,]\d+)?(?=\s*(?:mg|g|%|µg)?\b)/g) ?? []);
  const x = buch(a.replace(/\d+(?:[.,]\d+)?\s*(mg|ml|g|µg|%)/gi, '')), y = buch(b.replace(/\d+(?:[.,]\d+)?\s*(mg|ml|g|µg|%)/gi, '')), m = zahlen(a), n = zahlen(b);
  if (m.length && n.length && !m.some(z => n.includes(z))) return false;
  return x.length >= 4 && y.length >= 4 ? x.includes(y) || y.includes(x) || anfang(x, y) >= 6 : x === y;
}
// Steht auf fast jeder Packung und sagt deshalb nicht, welche es ist. Verglichen werden die ersten fünf Buchstaben wie in wechsel.js.
const ALLGEMEIN = new Set('table filmt kapse drage tropf salbe creme saft spray lösun suspe zäpfc stück packu wirks wirkst arznei arzne mitte medik anwen einne einna hinwe gebra infor beach apoth pharm ratio hexal stada aliud kinde erwac jugen jahre monat verwe haltb aufbe lager siehe unter nicht über oder eine einer enthä besta sonst zulas inhab herst gmbh deuts germa verfa charg bitte lesen tägli morge mitta abend dosie schme'.split(' '));
const eigene = worte => new Set([...worte].filter(w => !ALLGEMEIN.has(w)));
const anfang = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };

export class Kamera {
  #melden; #video; #rahmen; #strom = null; #spur = null; #laeuft = false; #unterwegs = false; #nr = 0; #p = null; #licht = false; #schnitt = document.createElement('canvas'); #startet = null;
  constructor(melden) { this.#melden = melden; }

  async an(video, rahmen) {
    this.#video = video; this.#rahmen = rahmen; dran = this; this.#laeuft = true;
    const v = this.#p; this.#neu(v && (v.wechsel.offen ? { schluessel: v.schluessel, drehung: v.drehung, worte: worteAus([...v.texte.keys()]) } : { ...v.wechsel.alt, drehung: v.drehung }));
    if (!navigator.mediaDevices?.getUserMedia) return this.#ende({ phase: 'fehler', hinweis: 'Dieser Browser gibt die Kamera nicht frei. Bitte öffne die Seite in Safari.' });
    leserStarten();
    try {
      if (this.#spur?.readyState !== 'live') { this.#strom = null; await (this.#startet ??= this.#oeffnen().finally(() => { this.#startet = null; })); }
      if (!this.#laeuft) return;                      // inzwischen geschlossen
      this.#video.muted = true; this.#video.srcObject = this.#strom; await this.#video.play();
    } catch (e) {
      if (!this.#laeuft || e.name === 'AbortError') return;
      return this.#ende(e.name === 'NotAllowedError' ? { phase: 'verboten' } : { phase: 'fehler', hinweis: 'Die Kamera lässt sich nicht starten.' });
    }
    this.#melden({ licht: this.#spur.getCapabilities?.().torch ? this.#licht : null }); this.#p.beginn = performance.now(); this.#zeige(); this.#weiterlesen();
  }
  async #oeffnen() {
    const wunsch = { width: { ideal: 1920 }, height: { ideal: 1080 } }, hole = v => navigator.mediaDevices.getUserMedia({ audio: false, video: { ...wunsch, ...v } }), hinten = { facingMode: { ideal: 'environment' } };
    let s = await hole(hinten);
    // Die Kamera mit mehreren Linsen stellt aus der Nähe scharf
    const alle = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    const besser = alle.find(d => /tripl|dreifach/i.test(d.label)) ?? alle.find(d => /dual.*(wide|weit)/i.test(d.label));
    if (besser && besser.deviceId !== s.getVideoTracks()[0].getSettings().deviceId) { s.getTracks().forEach(t => t.stop()); s = await hole({ deviceId: { exact: besser.deviceId } }).catch(() => hole(hinten)); }
    if (!this.#laeuft) { s.getTracks().forEach(t => t.stop()); return; }
    this.#strom = s; this.#spur = s.getVideoTracks()[0]; this.#licht = false;
  }
  #ende(stand) { this.aus(); this.#melden(stand); }
  pause() { this.#laeuft = false; this.#nr++; }       // Bild bleibt bereit für die nächste Packung, gelesen wird nichts
  aus() { this.pause(); this.#strom?.getTracks().forEach(t => t.stop()); this.#strom = this.#spur = null; if (this.#video) this.#video.srcObject = null; if (dran === this) dran = null; }
  wieder() { if (!this.#laeuft) return; if (this.#spur?.readyState !== 'live') this.an(this.#video, this.#rahmen); else { this.#video.play().catch(() => {}); this.#weiterlesen(); } }
  async licht() { try { await this.#spur.applyConstraints({ advanced: [{ torch: !this.#licht }] }); this.#licht = !this.#licht; this.#melden({ licht: this.#licht }); } catch { this.#melden({ licht: null }); } }
  waehle(d) { this.#p.gewaehlt = d; this.#zeige(); }
  keins() { this.#p.daten.verwerfen(this.#p.daten.stand.daten); this.#p.gewaehlt = null; this.#p.beginn = performance.now(); this.#zeige(); }
  weiter() { this.#p.beginn = performance.now(); this.#zeige(); }

  leserBereit() { if (this.#p) this.#p.beginn = performance.now(); this.#zeige(); this.#weiterlesen(); }
  kaputt() { if (this.#laeuft) this.#ende({ phase: 'fehler', hinweis: 'Die Texterkennung startet hier nicht.' }); }

  #neu(alt) {
    this.#nr++;
    this.#p = { wechsel: new Wechsel(alt || null), schluessel: null, drehung: alt?.drehung ?? 0, runde: 0, gute: new Map(), stufe: null }; this.#leere();
  }
  #sammler() { return { daten: new DatumSammler(), namen: new NamenSammler(), mehr: new AngabenSammler(), kuehl: new KuehlSammler(), texte: new Map(), worte: new Set(), bilder: 0 }; }
  #leere() { Object.assign(this.#p, this.#sammler(), { beginn: performance.now(), leerSeit: null, leere: 0, gewaehlt: null, nameSeit: null, datumSeit: null, gemeldet: false, sorte: null, anders: null, folge: null, vor: null, fremd: 0, lose: false, zweifel: false, letzte: '' }); }
  /** Die gemeldete Packung ist weg. Was noch fehlt, bleibt offen. */
  #schluss() { const p = this.#p, war = p.gemeldet; this.#leere(); p.schluessel = null; p.gute.clear(); p.stufe = null; if (war) this.#melden({ ende: true }); }

  // Drehung: jedes zweite Bild die bisher beste, dazwischen reihum die anderen. Bei der besten reihum scharf, mittel und weich (Punktschrift).
  #naechstes() { const p = this.#p, r = p.runde++; return { drehung: r % 2 === 0 ? p.drehung : REIHE.filter(d => d !== p.drehung)[((r - 1) / 2) % 3], weich: r % 4 === 0 && p.stufe != null ? p.stufe : [0, 0, 2, 0, 1, 0][r % 6] }; }
  #ausschnitt() {   // Rahmen auf dem Bildschirm in Bildpunkte der Kamera umrechnen (object-fit: cover)
    const v = this.#video.getBoundingClientRect(), r = this.#rahmen.getBoundingClientRect(), b = this.#video.videoWidth, h = this.#video.videoHeight, m = Math.max(v.width / b, v.height / h), rand = 12;
    const X = Math.max(0, (r.left - v.left - rand - (v.width - b * m) / 2) / m), Y = Math.max(0, (r.top - v.top - rand - (v.height - h * m) / 2) / m);
    return [X, Y, Math.min(b - X, (r.width + 2 * rand) / m), Math.min(h - Y, (r.height + 2 * rand) / m)];
  }
  async #weiterlesen() {
    if (!this.#laeuft || !bereit || this.#unterwegs || document.hidden || !this.#video?.videoWidth) return;
    this.#unterwegs = true;
    try {
      const [x, y, b, h] = this.#ausschnitt(), s = Math.min(1, 1600 / Math.max(b, h)), c = this.#schnitt;
      c.width = Math.round(b * s); c.height = Math.round(h * s); c.getContext('2d').drawImage(this.#video, x, y, b, h, 0, 0, c.width, c.height);
      const bild = await createImageBitmap(c); leser.postMessage({ bild, ...this.#naechstes(), nr: this.#nr }, [bild]);
    } catch { this.#unterwegs = false; setTimeout(() => this.#weiterlesen(), 300); }
  }
  antwort(e) {
    this.#unterwegs = false;
    if (e.art === 'gelesen' && e.nr === this.#nr && this.#laeuft) try { this.#auswerten(e); } catch (f) { console.error('Auswertung', f); }   // ein Fehler bei einem Bild darf nicht alles anhalten
    if (e.zeilen?.length) this.#weiterlesen(); else setTimeout(() => this.#weiterlesen(), e.art === 'fehler' ? 300 : 120);
  }
  #auswerten(e) {
    const p = this.#p, funde = gedruckteDaten(e.zeilen), codes = e.codes.map(c => leseCode(c.inhalt, c.art)).filter(Boolean);
    const schluessel = codes.find(c => c.schluessel.startsWith('PZN:'))?.schluessel ?? codes[0]?.schluessel ?? null;
    if (!p.wechsel.offen) { const neu = p.wechsel.pruefen({ zeilen: e.zeilen, schluessel }); if (p.wechsel.offen) { p.beginn = performance.now(); p.vor = p.wechsel.leer < 3 && !(schluessel && p.wechsel.alt.schluessel && schluessel !== p.wechsel.alt.schluessel) ? p.wechsel.alt : null; } if (!neu) return this.#zeige(); }
    if (schluessel?.startsWith('PZN:') && p.schluessel?.startsWith('PZN:') && schluessel !== p.schluessel) this.#schluss();   // andere Packung im Rahmen: von vorn
    // Unfertige Packung weggelegt: Name und Datum verwerfen, sonst bekäme die nächste Packung Angaben der alten. Kurzes Umdrehen zählt nicht als Weglegen.
    const zeichen = e.zeilen.reduce((a, z) => a + (z.sicherheit > .6 ? z.text.replace(/\s/g, '').length : 0), 0), jetzt = performance.now();
    if (zeichen >= 8) p.leerSeit = null; else { p.leerSeit ??= jetzt; p.leere = p.leerSeit === jetzt ? 1 : p.leere + 1; if (p.leere >= 3 && jetzt - p.leerSeit > WEG_NACH && p.bilder) { this.#schluss(); return this.#zeige(); } if (p.leere >= 2 && jetzt - p.leerSeit > LOSE_NACH) p.lose = true; }
    p.schluessel = schluessel ?? p.schluessel;
    const guete = e.zeilen.reduce((a, z) => a + (z.sicherheit > .6 ? z.sicherheit * z.text.replace(/\s/g, '').length : 0), 0) + (funde.length ? 1000 : 0);
    if (!e.weich) p.gute.set(e.drehung, guete); else if (funde.length) p.gute.set(e.drehung, Math.max(guete, p.gute.get(e.drehung) ?? 0));   // weiche Bilder verlieren Kleingedrucktes und zählen sonst nicht
    p.drehung = [...p.gute].sort((a, b) => b[1] - a[1])[0]?.[0] ?? p.drehung;
    if (funde.some(f => f.sicher)) p.stufe = e.weich ?? 0;
    const codedatum = codes.find(c => c.datum != null)?.datum ?? null, worte = worteAus(e.zeilen.filter(z => z.sicherheit > .8).map(z => z.text));
    const dieselbe = !p.gemeldet || this.#dieselbe(worte, schluessel);   // true, false oder null: zu wenig Text, um es zu sagen
    if (dieselbe === false || dieselbe === null && p.folge) {
      // Kein Wort passt zur gemeldeten Packung: Rückseite oder schon die nächste? Deren Name entscheidet. Ein Datum von hier gilt nur, wenn der Mensch es bestätigt.
      p.fremd++; p.folge ??= this.#sammler(); this.#fuettern(p.folge, e, funde, codedatum, schluessel, worte);
      const n = p.folge?.namen;
      if (n?.name && (n.kennt ? n.anzahl >= 3 : n.gestuetzt && n.anzahl >= 9) && !this.#gleicherName(n.name)) { const f = p.folge; this.#schluss(); Object.assign(p, f, { schluessel }); }
      return this.#zeige();
    }
    if ((funde.length || codedatum != null) && p.gemeldet && p.lose) p.zweifel ||= p.datumSeit == null;
    if (p.gemeldet && dieselbe) { p.folge = null; p.fremd = 0; p.lose = false; }
    this.#fuettern(p, e, funde, codedatum, schluessel, worte); this.#zeige();
  }
  #fuettern(p, e, funde, codedatum, schluessel, worte) {
    p.bilder++; p.daten.aufnehmen(funde, codedatum, !!e.weich); p.namen.aufnehmen(e.zeilen); p.mehr.aufnehmen(e.zeilen, schluessel); p.kuehl.aufnehmen(e.zeilen); for (const w of worte) p.worte.add(w);
    if (!e.weich) for (const z of e.zeilen) if (z.sicherheit >= .8 && (p.texte.has(z.text) || p.texte.size < 150)) p.texte.set(z.text, (p.texte.get(z.text) ?? 0) + 1);
  }
  /** Gehört das Bild zur gemeldeten Packung? null: zu wenig Text, etwa die Lasche mit dem Datum */
  #dieselbe(worte, schluessel) {
    const p = this.#p; if (schluessel && schluessel === p.schluessel) return true;
    const da = eigene(worte), name = eigene(worteAus([p.namen.name ?? ''])); if ([...name].some(w => da.has(w))) return true;
    if (da.size < 2) return null;
    return [...da].filter(w => p.worte.has(w)).length * 3 >= da.size;
  }
  #gleicherName(n) { return gleicherName(n, this.#p.namen.name ?? ''); }
  #name() { const n = this.#p.namen, name = n.vollname; if (!name) return null; const st = n.angaben.filter(a => a === n.staerke && !name.split(' ').includes(a.match(/^[\d.,]+/)?.[0]) || /^für /i.test(a)).map(a => a.replace(/^Für/, 'für')); return ohneLangeNummern([name, ...st].join(' ')); }
  #firma() { const n = this.#p.namen; return n.angaben.find(a => a !== n.staerke && !/^(für|ab) /i.test(a)) ?? null; }

  #zeige() {
    const p = this.#p; if (!p || !this.#laeuft) return;
    if (!bereit) return this.#melden({ phase: 'laden', name: null, datum: null });
    if (!p.wechsel.offen) return this.#melden({ phase: 'weglegen', name: null, datum: null, lange: performance.now() - p.beginn > LANGE });
    const stand = p.daten.stand, sicher = p.gewaehlt != null || stand.art === 'sicher' && !p.zweifel, datum = sicher ? p.gewaehlt ?? stand.daten[0] : null, name = this.#name();
    if (name) p.nameSeit ??= p.bilder;
    if (!p.gemeldet) {
      // Ohne Lücke im Bild und derselbe Name: Die vorige Packung wurde nur umgedreht. Als weitere zählt sie nur mit anderem Datum.
      if (name && p.vor?.name && gleicherName(name, p.vor.name) && !(datum != null && datum !== p.vor.datum)) {
        if (datum != null || p.bilder >= 12) { this.#neu({ ...p.vor, worte: new Set([...p.vor.worte, ...p.worte]) }); return this.#zeige(); }
        return this.#melden({ phase: 'suchen', sieht: true, name: null, datum: null });
      }
      const seit = p.bilder - (p.nameSeit ?? p.bilder), z = name ? this.#sortiert() : null;
      // Ein paar Bilder mehr, damit Zusatz, Stärke und Anwendung dazukommen. Ist die Box unklar, noch etwas länger.
      if (name && (p.namen.kennt ? p.namen.anzahl >= 4 || seit >= 3 : seit >= (p.namen.gestuetzt ? 9 : 24)) && (z.thema || z.tier || seit >= 12)) { p.gemeldet = true; p.sorte = z; const q = this.#packung(name, datum); p.letzte = JSON.stringify([q, []]); this.#melden({ packung: q }); }
      else return this.#melden({ phase: p.bilder > 0 && performance.now() - p.beginn > HILFE_NACH ? 'hilfe' : 'suchen', sieht: p.bilder >= 2, name, datum, halb: { menge: this.#menge(), stoff: this.#stoff(), pzn: p.mehr.pzn } });
    } else {
      // Eine andere Box erst, wenn sie dreimal hintereinander herauskommt
      const z = this.#sortiert(), art = x => [x.thema, x.kind, x.tier].join();
      if ((z.thema || z.tier) && art(z) !== art(p.sorte)) { p.anders = p.anders?.art === art(z) ? { art: art(z), n: p.anders.n + 1 } : { art: art(z), n: 1 }; if (p.anders.n >= 3) { p.sorte = z; p.anders = null; } } else p.anders = null;
      if (p.fremd >= 2) { const daten = datum == null ? p.folge?.daten.stand.daten ?? [] : [], neu = 'fremd' + daten; if (neu !== p.letzte) { p.letzte = neu; this.#melden({ fremd: true, daten }); } return; }   // die Box darf nicht stehen bleiben, solange die nächste Packung im Bild sein könnte
      const daten = datum == null && p.bilder >= 6 ? stand.daten ?? [] : [], q = this.#packung(name, datum), neu = JSON.stringify([q, daten]);
      if (neu !== p.letzte) { p.letzte = neu; this.#melden({ nachtrag: q, daten }); }
    }
    // Alles da: ab jetzt nur noch auf die nächste Packung warten
    if (datum != null) { p.datumSeit ??= p.bilder; if (p.gewaehlt != null || p.bilder - p.datumSeit >= 3) { this.#neu({ schluessel: p.schluessel, drehung: p.drehung, worte: eigene(p.worte), name, datum }); this.#zeige(); } }
  }
  #menge() { const g = this.#p.mehr.groesse; return g ?? ''; }
  // Steht der Wirkstoff nicht ausdrücklich da, steckt er oft im Namen (Paracetamol-ratiopharm)
  #stoff() { const p = this.#p, w = p.mehr.wirkstoff ?? (t => t?.art === 'Wirkstoff' && t.name.length >= 5 ? t.name : null)(Sortieren.suche(p.namen.vollname ?? '')); return w ? w[0].toUpperCase() + w.slice(1) : null; }
  #sortiert() {
    const p = this.#p, z = Sortieren.sortiere({ name: `${p.namen.vollname} ${p.namen.angaben.join(' ')}`, texte: [...p.texte].sort((a, b) => b[1] - a[1]).map(([t]) => t) });
    return { thema: z.thema ?? null, kind: !!z.kind, tier: !!z.tier, zweck: z.zweck ?? null, rezept: z.rezept?.pflicht === 'ja' };
  }
  #packung(name, datum) { const p = this.#p; return { name, datum, menge: this.#menge(), stoff: this.#stoff(), pzn: p.mehr.pzn, hersteller: this.#firma(), kalt: p.kuehl.kalt, ...p.sorte }; }
}
