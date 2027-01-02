// Muss die Packung in den Kühlschrank? Liest nur den Aufdruck. Zählt erst, wenn es in zwei Bildern steht.
const glatt = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').replace(/kuhl ?- ?schrank/g, 'kuhlschrank');
// Gilt der Hinweis erst nach dem Öffnen oder Anmischen, gehört die geschlossene Packung nicht in den Kühlschrank
const SPAETER = /(nach (dem )?(anbruch|offn|ersten? offn|zubereit|herstell|rekonst|anmisch|auflos)|zubereitet|gebrauchsfertig|fertige (losung|suspension|saft)|angebrochen|(?<!un)geoffnet)[^.!;]{0,60}$/;
const ORT = /kuhlschrank|(?<![\d.,])\+?2 ?[°ºo'*]? ?c? ?(-|–|bis|und) ?\+?8 ?[°ºo'*]? ?c\b/g;
/** true: kühlen, false: ausdrücklich nicht, null: steht nicht da */
export function kuehl(text) {
  const t = glatt(text); let nein = /nicht (im|in den|in) kuhlschrank|nicht kuhlen/.test(t);
  for (const m of t.matchAll(ORT)) { const davor = t.slice(Math.max(0, m.index - 90), m.index); if (!/nicht (im|in den|in) $/.test(davor) && !SPAETER.test(davor)) return true; }
  return nein ? false : null;
}
export class KuehlSammler {
  ja = 0; nein = 0;
  aufnehmen(zeilen) { const k = kuehl(zeilen.filter(z => z.sicherheit >= .7).map(z => z.text).join(' ')); if (k) this.ja++; else if (k === false) this.nein++; }
  get kalt() { return this.ja >= 2 && this.ja > this.nein; }
}
