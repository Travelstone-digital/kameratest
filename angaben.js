// Weitere Angaben für die Artikelliste, von der Packung selbst gelesen: Packungsgröße, Wirkstoff, Packungsnummer.
// Welche Angaben auf jeder Arzneipackung stehen müssen, regelt § 10 Arzneimittelgesetz. Jede Angabe zählt erst, wenn sie in zwei Bildern gleich gelesen wurde.
import { pznGueltig } from './regeln.js?v=10.1';

const STUECK = ['tabletten', 'filmtabletten', 'schmelztabletten', 'brausetabletten', 'lutschtabletten', 'kautabletten', 'retardtabletten', 'vaginaltabletten', 'dragees', 'kapseln', 'hartkapseln', 'weichkapseln', 'zapfchen', 'suppositorien',
  'pflaster', 'ampullen', 'beutel', 'sticks', 'pastillen', 'kaugummis', 'fertigspritzen', 'compretten', 'stuck', 'einzeldosen'];
const glatt = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function abstand(a, b) {
  let v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, v[j] + 1, v[j - 1] + (a[i - 1] !== b[j - 1])); v = n; }
  return v[b.length];
}
const istStueck = w => STUECK.some(s => s === w || w.length >= 7 && Math.abs(s.length - w.length) <= 2 && abstand(s, w) <= 2);
// "1 Filmtablette enthält", "100 g Creme enthalten", "6 Tabletten entsprechen 51 g", "3 x täglich 2 Tabletten" sind keine Packungsgrößen
const KEINE = /enth|entsp|spr?ech|tagl|taglich|morgens|abends|dosier|einnahme|pro |\bje\b|alle \d|stunden|std/;

/** Packungsgröße aus einer Zeile: { wert, art: 'Stück' | 'ml' | 'g' } */
export function groesse(text, naechste = '') {
  const t = glatt(text).replace(/(?<=\d)o(?=[\so]|$)/g, '0');   // "10o Tabletten"
  if (KEINE.test(t) || /^\s*(enth|entsp)/.test(glatt(naechste))) return null;
  const s = t.match(/(?<![\d.,\/x-])\s*\b([1-9]\d{0,2})\s*([a-z]{5,})/);
  if (s && istStueck(s[2]) && +s[1] >= 2 && !/^\s*\d+\s*-/.test(t) && !(/n ?3\b/.test(t) && +s[1] < 20)) return +s[1] <= 8 && !/\bn ?[123]\b/.test(t) ? null : { wert: +s[1], art: 'Stück' };   // N3 mit 10 Stück: die 100 war angeschnitten. Bis 8 Stück ohne N1, N2, N3 ist es oft die Höchstmenge am Tag
  const m = t.match(/(?<![\d.,\/a-z])([1-9]\d{0,3})\s?(ml|g)(?![a-z\/])(?!\s*\/)/);
  if (m && !/\d\s*(mg|g|ug|µg|%|i\.?e\.?)?\s*\/\s*\d*\s*(ml|g)/.test(t) && +m[1] >= (m[2] === 'g' ? 5 : 8)) return { wert: +m[1], art: m[2] };
  return null;
}
/** "Wirkstoff: Trimipraminmesilat" → Trimipraminmesilat */
export function wirkstoff(text) {
  const m = text.match(/wirkstoffe?\s*[:.]?\s+(\p{L}[\p{L}-]{4,}(?: \p{L}[\p{L}-]{3,})?)/iu); if (!m) return null;
  return /^(je|pro|enth|eine?r?|und|ist|sind|siehe|pflanz|zur|zum)/i.test(m[1]) ? null : m[1].replace(/\s+(je|pro|enth\S*|zur|zum|und)$/i, '');
}
export function gedrucktePzn(text) {
  const n = text.match(/PZN\W*((?:\d ?){8})(?!\d)/i)?.[1].replace(/ /g, '');
  return n && pznGueltig(n) ? n : null;
}

const zaehle = (karte, dinge) => new Set(dinge).forEach(d => d && karte.set(d, (karte.get(d) ?? 0) + 1));
export class AngabenSammler {
  gr = new Map(); fest = 0; wi = new Map(); pz = new Map(); code = null;
  aufnehmen(zeilen, schluessel = null) {
    const z = zeilen.filter(x => x.sicherheit >= .7);
    zaehle(this.gr, z.map((x, i) => { const g = groesse(x.text, z[i + 1]?.text); return g && `${g.wert} ${g.art}`; }));
    if (z.some(x => /tablette|kapsel|dragee|zapfchen|compretten/.test(glatt(x.text)))) this.fest++;
    // "Trimipra minmesilat" und "Trimipraminmesilat" sind dasselbe
    for (const w of new Set(z.filter(x => x.sicherheit >= .85).map(x => wirkstoff(x.text)).filter(Boolean))) { const e = glatt(w).replace(/[^a-z]/g, ''), da = this.wi.get(e) ?? { n: 0, text: w }; da.n++; if (w.split(' ').length < da.text.split(' ').length) da.text = w; this.wi.set(e, da); }
    zaehle(this.pz, z.map(x => gedrucktePzn(x.text)));
    if (schluessel?.startsWith('PZN:')) this.code = schluessel.slice(4);
  }
  get groesse() {
    const oft = [...this.gr].filter(([, n]) => n >= 2).map(([t, n]) => { const [w, art] = t.split(' '); return { t, n, w, art }; });
    // Stückzahl vor Milliliter vor Gramm: "20 g Pulver zur Herstellung von 100 ml Suspension" sind 100 ml
    // Bei Tabletten zählt nur die Stückzahl, "50 g" sind dort verlesene 50 µg
    for (const art of this.fest >= 2 ? ['Stück'] : ['Stück', 'ml', 'g']) { const da = oft.filter(x => x.art === art && !oft.some(o => o !== x && o.art === art && o.w.length > x.w.length && (o.w.startsWith(x.w) || o.w.endsWith(x.w)))).sort((a, b) => b.n - a.n); if (da.length) return da[0].t; }
    return null;
  }
  get wirkstoff() { const oft = [...this.wi].filter(([, x]) => x.n >= 2); return oft.filter(([e]) => !oft.some(([o]) => o !== e && o.startsWith(e))).sort((a, b) => b[1].n - a[1].n)[0]?.[1].text ?? null; }
  get pzn() { return this.code ?? [...this.pz].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; }
}
