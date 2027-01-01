// Erkennt, wann die vorige Packung aus dem Rahmen ist. Vorher zählt nichts, sonst bekäme die nächste Packung deren Datum.
/** Wörter zum Wiedererkennen einer Packung: ab vier Buchstaben, nur der Anfang, damit kleine Lesefehler nicht stören */
export const worteAus = zeilen => new Set(zeilen.flatMap(t => t.toLowerCase().match(/\p{L}{4,}/gu) ?? []).map(w => w.slice(0, 5)));
export class Wechsel {
  leer = 0; fremd = 0;
  /** alt: { schluessel, drehung, worte } der vorigen Packung oder null. worte darf fehlen. */
  constructor(alt) { this.alt = alt; this.offen = !alt; }
  /** Ein Bild prüfen. Drei fast leere Bilder hintereinander oder ein anderer Code heißen: neue Packung. */
  pruefen({ zeilen, schluessel }) {
    if (this.offen) return true;
    if (schluessel && this.alt.schluessel && schluessel !== this.alt.schluessel && schluessel.slice(0, 4) === this.alt.schluessel.slice(0, 4)) return this.offen = true;
    const zeichen = zeilen.reduce((a, z) => a + (z.sicherheit > 0.6 ? z.text.replace(/\s/g, '').length : 0), 0);
    this.leer = zeichen < 8 ? this.leer + 1 : 0;
    if (this.leer >= 3) this.offen = true;
    // Gleich die nächste hingehalten, ohne Lücke: mehrere Bilder mit Text, in denen kaum ein Wort der vorigen Packung vorkommt („Tabletten“ steht auf vielen)
    if (this.alt.worte?.size >= 3) {
      const w = worteAus(zeilen.filter(z => z.sicherheit > 0.8).map(z => z.text));
      if ([...w].filter(x => this.alt.worte.has(x)).length * 3 >= w.size) { if (w.size) this.fremd = 0; } else if (w.size >= 2) this.fremd++;
      if (this.fremd >= 3) this.offen = true;
    }
    return false;
  }
}
