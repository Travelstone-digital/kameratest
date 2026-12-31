// Zeichnet Packungen und Boxen. Alles sind eigene Zeichnungen aus Name, Inhalt und Datum. Es wird kein Foto gespeichert.
const Zeichnen = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`), F = 'font-family="-apple-system,Segoe UI,sans-serif"';
  // Farbe, Untergrund, Muster der gezeichneten Packung. Welche es wird, hängt nur vom Namen ab und bleibt deshalb immer gleich.
  const KLEIDER = [['#14365f', '#ffffff', 'punkt'], ['#d23c2a', '#ffffff', 'schraeg'], ['#ffffff', '#2b7f7a', 'schraeg'], ['#3aa0c9', '#ffffff', 'welle'], ['#ffffff', '#d9683a', 'streif'], ['#6b4fa0', '#ffffff', 'streif'], ['#e39a12', '#ffffff', 'punkt'], ['#ffffff', '#1f5fa8', 'schraeg'], ['#b23a55', '#ffffff', 'welle'], ['#2f7d4a', '#ffffff', 'streif'], ['#ffffff', '#3d63a8', 'welle'], ['#e0607e', '#ffffff', 'punkt']];
  const FEST = ['#2f7d4a', '#1786b8', '#1f4f9c', '#c4512d', '#a3306d', '#6b4fa0', '#d68a1c'];   // für Flasche, Spray und Tube
  const summe = s => { let h = 7; for (const z of s) h = (h * 31 + z.charCodeAt(0)) >>> 0; return h; };
  const dunkler = (f, t) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(f.slice(i, i + 2), 16) * (1 - t))).join()})`;

  function form(p) {
    const t = `${p.name} ${p.menge ?? ''}`.toLowerCase();
    if (/tablett|kapsel|dragee|zäpfchen|beutel|stück|pflaster|pulver|ampull|pastille/.test(t)) return 'schachtel';
    if (/spray|tropfen/.test(t)) return 'spray';
    if (/salbe|creme|gel\b|paste|lotion|emulgel/.test(t)) return 'tube';
    if (/saft|sirup|suspension|lösung|flasche|\d\s?ml\b/.test(t)) return 'flasche';
    return 'schachtel';
  }
  /** Aussehen einer Packung. Abgelaufene sind schwarz-weiß. */
  function art(p) {
    const a = form(p), h = summe(p.name.toLowerCase()), alt = Daten.abgelaufen(p);
    let [c, u, m] = KLEIDER[h % KLEIDER.length]; if (a !== 'schachtel') { c = FEST[h % FEST.length]; u = '#ffffff'; }
    if (alt) { const dunkel = u !== '#ffffff'; c = dunkel ? '#e2e2e5' : '#6f6f74'; u = dunkel ? '#707075' : '#cdcdd1'; }
    const [w, g] = a === 'schachtel' ? [[104, 58], [96, 62], [78, 74], [100, 54]][(h >>> 5) % 4] : a === 'tube' ? [42, 104] : a === 'flasche' ? [54, 102] : [46, 90];
    return { a, c, u, m, alt, w, h: g, w0: alt ? '#cdcdd1' : '#ffffff' };   // w0: Grundton heller Flächen
  }
  function worte(p) {   // große Zeile: erstes Wort, kleine Zeile: der Rest
    const l = p.name.trim().split(/\s+/); let n = l.shift() ?? ''; if (n.length < 4 && l.length) n += ' ' + l.shift();
    if (n.length > 14 && n.includes('-')) { const i = n.indexOf('-'); if (i > 3) { l.unshift(n.slice(i + 1)); n = n.slice(0, i); } }
    return [n.slice(0, 22), (l.join(' ') || p.menge || '').slice(0, 20)];
  }
  /** Name für den Satz auf dem Start: ohne Stärke und Form, höchstens drei Wörter */
  function kurz(name) {
    const l = name.trim().split(/\s+/), aus = [l.shift() ?? '']; if (aus[0].length < 4 && l.length) aus.push(l.shift());
    for (const w of l) { if (aus.length > 2 || /^\d/.test(w) || /^(tablett|filmtabl|kapsel|zäpfchen|saft|spray|salbe|creme|gel$|für$)/i.test(w)) break; aus.push(w); }
    return aus.join(' ').replace(/\s+(und|mit|von|-)$/i, '');
  }
  let lfd = 0;
  function pack(p, klasse = '') {
    const { a, c, u, m, alt, w, h, w0 } = art(p), [n, k] = worte(p), tinte = '#16181c'; let s, B = w, H = h;
    const text = (t, x, y, platz, gr, farbe, fett = 700) => t && `<text x="${x}" y="${y}" ${F} font-size="${Math.min(gr, platz / (t.length * .58)).toFixed(1)}" font-weight="${fett}" fill="${farbe}">${esc(t)}</text>`;
    if (a === 'schachtel') {
      const t = 8, dunkel = u !== w0, schrift = dunkel ? '#ffffff' : tinte, id = 'k' + lfd++; B = w + t; H = h + t;
      const muster = { streif: `<rect x="0" y="${t + h * .76}" width="${w}" height="${h * .24}" fill="${c}"/>`, punkt: `<circle cx="${w * .88}" cy="${t + h * .84}" r="${h * .27}" fill="${c}"/>`, schraeg: `<path d="M${w * .66} ${t + h}L${w} ${t + h * .5}V${t + h}Z" fill="${c}"/>`, welle: `<path d="M0 ${t + h * .82}Q${w * .25} ${t + h * .68} ${w * .5} ${t + h * .82}T${w} ${t + h * .82}V${t + h}H0Z" fill="${c}"/>` }[m];
      s = `<clipPath id="${id}"><rect y="${t}" width="${w}" height="${h}"/></clipPath><path d="M0 ${t}L${t} 0H${w + t}L${w} ${t}Z" fill="${dunkler(u, .06)}"/><path d="M${w} ${t}L${w + t} 0V${h}L${w} ${h + t}Z" fill="${dunkler(u, .24)}"/><g clip-path="url(#${id})"><rect y="${t}" width="${w}" height="${h}" fill="${u}"/>${muster}</g>${dunkel ? '' : `<path d="M.4 ${t + .4}H${w - .4}V${h + t - .4}H.4Z" fill="none" stroke="#0000002b" stroke-width=".8"/>`}${text(n, 6, t + h * .34, w - 13, 17, schrift)}${text(k, 6, t + h * .57, w * .8, 10, schrift, 500)}`;
    } else if (a === 'flasche') s = `<rect x="${w * .27}" width="${w * .46}" height="17" rx="3" fill="#f4f4f5" stroke="#0002"/><path d="M${w * .31} 17H${w * .69}V24Q${w} 28 ${w} 42V${h - 6}Q${w} ${h} ${w - 6} ${h}H6Q0 ${h} 0 ${h - 6}V42Q0 28 ${w * .31} 24Z" fill="${alt ? '#58585c' : '#7b4014'}"/><rect y="46" width="${w}" height="${h - 58}" fill="${w0}"/><rect y="${h - 22}" width="${w}" height="10" fill="${c}"/>${text(n, 4, 60, w - 8, 12, tinte)}${text(k, 4, 71, w - 8, 8, tinte, 500)}`;
    else if (a === 'tube') s = `<rect width="${w}" height="9" rx="1.5" fill="${dunkler(c, .2)}"/><path d="M1 8H${w - 1}L${w * .84} ${h - 18}H${w * .16}Z" fill="${w0}" stroke="#0002" stroke-width=".8"/><path d="M1 8H${w - 1}L${w * .955} 30H${w * .045}Z" fill="${c}"/><rect x="${w * .2}" y="${h - 18}" width="${w * .6}" height="18" rx="3" fill="${c}"/><g transform="translate(${w * .63} ${h - 23})rotate(-90)">${text(n, 0, 0, h - 58, 13, tinte)}</g>`;
    else s = `<rect x="${w * .41}" width="${w * .18}" height="24" rx="3" fill="#f1f1f3" stroke="#0002"/><path d="M${w * .2} 22H${w * .8}V32H${w * .2}Z" fill="#e2e3e6" stroke="#0002"/><rect y="31" width="${w}" height="${h - 31}" rx="7" fill="${w0}" stroke="#0002"/><path d="M0 ${h - 24}H${w}V${h - 7}Q${w} ${h} ${w - 7} ${h}H7Q0 ${h} 0 ${h - 7}Z" fill="${c}"/>${text(n, 4, 47, w - 8, 11, tinte)}${text(k, 4, 57, w - 8, 8, tinte, 500)}`;
    return `<svg class="pack ${klasse}" viewBox="0 0 ${B} ${H}" width="${B}" height="${H}" aria-hidden="true">${s}</svg>`;
  }

  /* Box, von vorn gesehen und oben offen. Farbe kommt aus der Klasse .f1 bis .fK. */
  const hinten = '<path class="bf" d="M22 32H138L154 60H6Z"/><path d="M22 32H138L154 60H6Z" fill="#000" opacity=".52"/><path class="bf" d="M22 32H138L141 38H19Z"/><path d="M22 32H138L141 38H19Z" fill="#000" opacity=".28"/>';
  const vorne = nr => `<path class="bf rand" d="M7 60H153L147 140Q146.5 147 139 147H21Q13.500 147 13 140Z"/><rect class="bf" x="1" y="54" width="158" height="13" rx="5"/><rect x="1" y="54" width="158" height="13" rx="5" fill="#000" opacity=".16"/><text class="bs" x="80" y="131" text-anchor="middle" ${F} font-size="68" font-weight="700">${nr}</text>`;
  const deckel = '<g class="deckel"><path class="bf" d="M10 40Q10 30 20 30H140Q150 30 150 40V56H10Z"/><path d="M10 40Q10 30 20 30H140Q150 30 150 40V56H10Z" fill="#fff" opacity=".18"/><rect class="bf" x="0" y="53" width="160" height="15" rx="6"/><rect x="0" y="53" width="160" height="15" rx="6" fill="#000" opacity=".16"/></g>';
  // Was oben herausschaut. Je mehr drin ist, desto voller: vorne bis zu 7 Packungen, ab der 8. eine zweite Reihe dahinter. Abgelaufenes steht vorne.
  function inhalt(l) {
    const s = [...l.filter(p => !Daten.abgelaufen(p)).reverse(), ...l.filter(Daten.abgelaufen).slice(0, 4)], vorn = s.slice(-7), rest = s.slice(0, -7).slice(-6);
    const reihe = (r, tief, eng) => { const n = r.length, x0 = 80 - eng * (n - 1) / 2; return r.map((p, i) => { const k = art(p), z = summe(p.name), h = 33 + (z % 5) * 5 + tief, x = x0 + i * eng - 10, y = 66 - h; return `<g class="in"><rect x="${x}" y="${y}" width="20" height="${h}" rx="1.500" fill="${k.a === 'schachtel' ? k.u : k.alt ? '#8a8a8f' : '#ffffff'}" stroke="#0003" stroke-width=".7"/><rect x="${x}" y="${y + 6}" width="20" height="7" fill="${/^#(fff|e2e2)/.test(k.c) ? '#ffffffb0' : k.c}"/></g>`; }).join(''); };
    return reihe(rest, 9, 19) + reihe(vorn, 0, vorn.length > 5 ? 18 : 23);
  }
  const box = (nr, l, zu = false) => `<svg class="kiste f${nr}${zu ? ' zu' : ''}" viewBox="0 0 160 148" aria-hidden="true">${hinten}<g class="drin">${inhalt(l)}</g>${vorne(nr)}${zu && l.length ? deckel : ''}</svg>`;
  return { pack, box, hinten: (nr, l) => `<svg class="kiste f${nr}" viewBox="0 0 160 148" aria-hidden="true">${hinten}<g>${inhalt(l)}</g></svg>`, vorne: nr => `<svg class="kiste f${nr}" viewBox="0 0 160 148" aria-hidden="true">${vorne(nr)}</svg>`, form, kurz };
})();
