// Echte Kamera. Liest Name, Datum und Angaben mit den geprüften Regeln aus Fassung 8 und meldet nur den Stand an die Oberfläche.
// Kein Bild verlässt das Gerät: Die Texterkennung läuft im Hintergrund auf dem iPhone, Bilder werden nicht gespeichert.
import { gedruckteDaten, DatumSammler, leseCode, ohneLangeNummern } from './regeln.js?v=10.1';
import { NamenSammler } from './name.js?v=10.1';
import { Wechsel, worteAus } from './wechsel.js?v=10.1';
import { AngabenSammler } from './angaben.js?v=10.1';

const REIHE = [180, 90, 270, 0], HILFE_NACH = 25000, WEG_NACH = 1200, LANGE = 4000;   // Millisekunden: ohne Ergebnis bis zur Hilfe, ohne Schrift im Bild bis „weggelegt“, vorige Packung noch im Bild bis zum Hinweis
// Die Texterkennung lädt nur einmal, auch wenn die Kamera zwischendurch aus ist
let leser = null, bereit = false, dran = null;
function leserStarten() {
  if (leser) return;
  leser = new Worker(new URL('./leser.js?v=10.1', import.meta.url), { type: 'module' });
  leser.onmessage = ({ data: e }) => { if (e.art === 'bereit') { bereit = true; dran?.leserBereit(); } else if (e.art === 'gelesen' || e.art === 'fehler') dran?.antwort(e); else aus(); };
  leser.onerror = () => aus();
  const aus = () => { leser?.terminate(); leser = null; bereit = false; dran?.kaputt(); };
}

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
  keins() { this.#p.daten.verwerfen(this.#p.daten.stand.daten); this.#p.beginn = performance.now(); this.#zeige(); }
  weiter() { this.#p.beginn = performance.now(); this.#zeige(); }

  leserBereit() { if (this.#p) this.#p.beginn = performance.now(); this.#zeige(); this.#weiterlesen(); }
  kaputt() { if (this.#laeuft) this.#ende({ phase: 'fehler', hinweis: 'Die Texterkennung startet hier nicht.' }); }

  #neu(alt) {
    this.#nr++;
    this.#p = { wechsel: new Wechsel(alt || null), schluessel: null, drehung: alt?.drehung ?? 0, runde: 0, gute: new Map(), stufe: null }; this.#leere();
  }
  #leere() { Object.assign(this.#p, { daten: new DatumSammler(), namen: new NamenSammler(), mehr: new AngabenSammler(), texte: new Map(), beginn: performance.now(), bilder: 0, leerSeit: null, leere: 0, beides: null, gewaehlt: null }); }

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
    if (!p.wechsel.offen) { const neu = p.wechsel.pruefen({ zeilen: e.zeilen, schluessel }); if (p.wechsel.offen) p.beginn = performance.now(); if (!neu) return this.#zeige(); }
    if (schluessel?.startsWith('PZN:') && p.schluessel?.startsWith('PZN:') && schluessel !== p.schluessel) this.#leere();   // andere Packung im Rahmen: von vorn
    // Unfertige Packung weggelegt: Name und Datum verwerfen, sonst bekäme die nächste Packung Angaben der alten. Kurzes Umdrehen zählt nicht als Weglegen.
    const zeichen = e.zeilen.reduce((a, z) => a + (z.sicherheit > .6 ? z.text.replace(/\s/g, '').length : 0), 0), jetzt = performance.now();
    if (zeichen >= 8) p.leerSeit = null; else { p.leerSeit ??= jetzt; p.leere = p.leerSeit === jetzt ? 1 : p.leere + 1; if (p.leere >= 3 && jetzt - p.leerSeit > WEG_NACH && p.bilder) { this.#leere(); p.schluessel = null; p.gute.clear(); p.stufe = null; return this.#zeige(); } }
    p.schluessel = schluessel ?? p.schluessel; p.bilder++;
    const guete = e.zeilen.reduce((a, z) => a + (z.sicherheit > .6 ? z.sicherheit * z.text.replace(/\s/g, '').length : 0), 0) + (funde.length ? 1000 : 0);
    if (!e.weich) p.gute.set(e.drehung, guete); else if (funde.length) p.gute.set(e.drehung, Math.max(guete, p.gute.get(e.drehung) ?? 0));   // weiche Bilder verlieren Kleingedrucktes und zählen sonst nicht
    p.drehung = [...p.gute].sort((a, b) => b[1] - a[1])[0]?.[0] ?? p.drehung;
    if (funde.some(f => f.sicher)) p.stufe = e.weich ?? 0;
    p.daten.aufnehmen(funde, codes.find(c => c.datum != null)?.datum ?? null, !!e.weich); p.namen.aufnehmen(e.zeilen); p.mehr.aufnehmen(e.zeilen, schluessel);
    if (!e.weich) for (const z of e.zeilen) if (z.sicherheit >= .8 && (p.texte.has(z.text) || p.texte.size < 150)) p.texte.set(z.text, (p.texte.get(z.text) ?? 0) + 1);
    this.#zeige();
  }
  #name() { const n = this.#p.namen, name = n.vollname; if (!name) return null; const st = n.angaben.filter(a => a === n.staerke && !name.split(' ').includes(a.match(/^[\d.,]+/)?.[0]) || /^für /i.test(a)).map(a => a.replace(/^Für/, 'für')); return ohneLangeNummern([name, ...st].join(' ')); }

  #zeige() {
    const p = this.#p; if (!p || !this.#laeuft) return;
    if (!bereit) return this.#melden({ phase: 'laden', name: null, datum: null });
    if (!p.wechsel.offen) return this.#melden({ phase: 'weglegen', name: null, datum: null, lange: performance.now() - p.beginn > LANGE });
    const stand = p.daten.stand, sicher = p.gewaehlt != null || stand.art === 'sicher', datum = sicher ? p.gewaehlt ?? stand.daten[0] : null, name = this.#name();
    if (sicher && name) p.beides ??= p.bilder;        // ein paar Bilder mehr, damit Zusatz und Stärke dazukommen
    if (sicher && name && (p.namen.kennt ? p.namen.anzahl >= 4 || p.bilder - p.beides >= 3 : p.bilder - p.beides >= (p.namen.gestuetzt ? 9 : 24))) return this.#fertig(name, datum);
    const fragen = !sicher && stand.art === 'frage' && p.bilder >= 6, hilfe = p.bilder > 0 && performance.now() - p.beginn > HILFE_NACH && !(sicher && name);
    this.#melden({ phase: fragen ? 'datum' : hilfe ? 'hilfe' : 'suchen', name, datum, daten: stand.daten, halb: { menge: this.#menge(), stoff: this.#stoff(), pzn: p.mehr.pzn } });
  }
  #menge() { const g = this.#p.mehr.groesse; return g ?? ''; }
  // Steht der Wirkstoff nicht ausdrücklich da, steckt er oft im Namen (Paracetamol-ratiopharm)
  #stoff() { const p = this.#p, w = p.mehr.wirkstoff ?? (t => t?.art === 'Wirkstoff' && t.name.length >= 5 ? t.name : null)(Sortieren.suche(p.namen.vollname ?? '')); return w ? w[0].toUpperCase() + w.slice(1) : null; }
  #fertig(name, datum) {
    const p = this.#p, z = Sortieren.sortiere({ name: `${p.namen.vollname} ${p.namen.angaben.join(' ')}`, texte: [...p.texte].sort((a, b) => b[1] - a[1]).map(([t]) => t) });
    this.#laeuft = false;
    this.#melden({ packung: { name, datum, menge: this.#menge(), stoff: this.#stoff(), pzn: p.mehr.pzn, thema: z.thema ?? null, kind: !!z.kind, tier: !!z.tier, zweck: z.zweck ?? null, rezept: z.rezept?.pflicht === 'ja' } });
  }
}
