// Erkennt, wann die vorige Packung aus dem Rahmen ist. Vorher zählt nichts, sonst bekäme die nächste Packung deren Datum.
export class Wechsel {
  leer = 0;
  /** alt: { schluessel, drehung } der vorigen Packung oder null */
  constructor(alt) { this.alt = alt; this.offen = !alt; }
  /** Ein Bild prüfen. Drei fast leere Bilder hintereinander oder ein anderer Code heißen: neue Packung. */
  pruefen({ zeilen, schluessel }) {
    if (this.offen) return true;
    if (schluessel && this.alt.schluessel && schluessel !== this.alt.schluessel && schluessel.slice(0, 4) === this.alt.schluessel.slice(0, 4)) return this.offen = true;
    const zeichen = zeilen.reduce((a, z) => a + (z.sicherheit > 0.6 ? z.text.replace(/\s/g, '').length : 0), 0);
    this.leer = zeichen < 8 ? this.leer + 1 : 0;
    if (this.leer >= 3) this.offen = true;
    return false;
  }
}
