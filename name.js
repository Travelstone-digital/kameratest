// Setzt aus den gelesenen Zeilen Name, Zusatz, Stärke, Form und Hersteller zusammen.
// Eingabe je Zeile: { text, sicherheit, x, y, b, h } (Lage im gelesenen Bild)

const liste = s => s.trim().split(/\s*,\s*/);
const HERSTELLER = liste(`ratiopharm, 1 a pharma, a pharma, pharma, hexal, altapharma, stada, aliud, sandoz, heumann, zentiva, neuraxpharm, bayer, abtei, doppelherz,
 taxofit, mivolis, das gesunde plus, klinge, klinge pharma, medice, hansaplast, trommsdorff, hermes, betapharm, dexcel, aristo, tad, winthrop, sanofi, gsk, krewel,
 engelhard, bionorica, klosterfrau, queisser, dr theiss, beiersdorf, merz, pfizer, teva, abz, abz pharma, tetesept, kneipp, rossmann, wepa, puren, basics, axicorp, micro labs,
 mylan, viatris, novartis, berlin chemie, boehringer ingelheim, opella, stada consumer health, adgc, zirkulin, sunlife, altruan, gehe, gesund leben, gall pharma, avitale`);
const FORMEN = liste(`tabletten, tablette, filmtabletten, filmtablette, schmelztabletten, brausetabletten, lutschtabletten, kautabletten, retardtabletten, dragees, kapseln, hartkapseln,
 weichkapseln, zäpfchen, suppositorien, tropfen, augentropfen, ohrentropfen, nasentropfen, lösung, injektionslösung, suspension, pulver, granulat, salbe, augensalbe, creme, gel,
 emulsion, lotion, spray, nasenspray, rachenspray, sirup, saft, hustensaft, elixir, elixier, pastillen, pflaster, ampullen, beutel, sticks, tee`);
const ZUSATZ = liste(`forte, plus, duo, complex, komplex, akut, mite, retard, comp, direkt, extra, express, junior, sensitiv, intensiv, spezial, classic, extrakt, long, n, t, ts, dha, warme, balsam, baby, babys, kleinkind, kleinkinder, kind, kinder, kids`);
const BEIWERK = liste(`verwendbar, verwendbarbis, haltbar, mindestens, dosierung, verordnete, verordnet, anwendung, anwenden, anzuwenden, einnehmen, einnahme, herstellung, packungsbeilage,
 packungsgröße, gebrauchsinformation, apothekenpflichtig, verschreibungspflichtig, aufbewahren, aufbewahrung, erwachsene, erwachsenen, jugendliche, jugendlichen, kinder, kindern,
 säuglinge, kleinkinder, enthält, enthalten, arzneimittel, nahrungsergänzungsmittel, nahrungsergänzung, lebensmittel, konservierungsstoffe, konservierungsmittel, wirkstoff, wirkstoffe,
 zutaten, unzugänglich, schmerzen, linderung, behandlung, unterstützung, kosmetikum, medizinprodukt, diätmanagement, beachten, magensaftresistente, chargenbezeichnung, bestandteile,
 seriennummer, therapie, öffnen, drücken, sicherheit, originalverschlossen, morgens, mittags, abends, schilddrüsenhormon, hydrochlorid, schleimhaut, zulassungsnummer, unternehmer`);
// Gängige Namen in Deutschland, damit kleine Lesefehler ausgeglichen werden. Selbst zusammengestellt, nicht vollständig.
const MARKEN = liste(`ACC akut, Actimaris, Agiolax, Allergodil, Almased, Amoxi, Antistax, Aspirin, Aspirin Complex, Azithromycin, Basica, Baldriparan, Bepanthen, Bepanthol, Betaisodona, Biolectra, BoxaGrippal, Capval, FeniHydrocort, Salbubronch, Sultanol,
 Bromhexin, Bronchicum, Bronchipret, Buscopan, Buscomint, Canesten, Centrum, Cetebe, Cetirizin, Clotrimazol, Contramutan, Ciprofloxacin, Diclofenac, Dobendan, Dolormin, Dulcolax, Dolo-Dobendan,
 Doxycyclin, Elotrans, Emser, Esberitox, Eucerin, Espumisan, Faktu, Femibion, Fenistil, Formigran, Gaviscon, Gelomyrtol, Gingium, Grippostad, GeloRevoice, Heparin, Hylo Comod, Hoggar Night,
 Ibu, Ibuprofen, Iberogast, Imodium, Imodium akut, Ibuflam, Ibu-ratiopharm, Isla Moos, Kamistad, Kohle-Compretten, Kytta, Kijimea, Lasea, Laxoberal, Lefax, Lemocin, Levocetirizin, Locabiosol,
 Loperamid, Loratadin, Lorano, L-Thyroxin, L-Thyrox, Magnetrans, Magnesium Verla, Meditonsin, Metamizol, Metoprolol, Mobilat, Mucosolvan, MCP, Monapax, Mutaflor, Naproxen, NasenDuo, Nasivin, Neo-Angin,
 Neuralgin, Nicotinell, Nicorette, Novalgin, Nurofen, Octenisept, Omeprazol, OMNi-BiOTiC, Orthomol, Olynth, Otriven, Pantoprazol, Pantozol, Paracetamol, Perenterol, Posiformin, Posterisan,
 Prospan, Proff, Ramipril, Rennie, Riopan, Rhinomer, Rubaxx, Sab Simplex, Sedariston, Silomat, Simvastatin, Sinupret, Soledum, Spasmex, Systral, Talcid, Tannacomp, Tantum Verde, Tavegil,
 Thomapyrin, Thomapyrin Tension Duo, Thermacare, Titralac, Traumeel, Trimipramin, Tromcardin, Tyrosur, Umckaloabo, Vagisan, Venostasin, Vitasprint, Vividrin, Voltaren, Vomacur, Vomex A, Wala, Wick Medinait,
 Wick Vaporub, Wobenzym, Xylometazolin, Zinkorotat, Zovirax, Zyrtec, Schwangerschafts-Vitamine,
 Esomeprazol, Lansoprazol, Rabeprazol, Atorvastatin, Lovastatin, Pravastatin, Rosuvastatin, Fluvastatin, Bisoprolol, Nebivolol, Propranolol, Enalapril, Lisinopril, Captopril, Amlodipin, Nifedipin,
 Nitrendipin, Lercanidipin, Candesartan, Valsartan, Losartan, Telmisartan, Irbesartan, Olmesartan, Torasemid, Furosemid, Hydrochlorothiazid, Metformin, Clarithromycin, Roxithromycin, Erythromycin,
 Cefuroxim, Cefaclor, Cefixim, Cefpodoxim, Levofloxacin, Moxifloxacin, Ofloxacin, Norfloxacin, Amoxicillin, Ampicillin, Clindamycin, Minocyclin, Aciclovir, Valaciclovir, Famciclovir, Dexibuprofen,
 Dexketoprofen, Ketoprofen, Flurbiprofen, Desloratadin, Fexofenadin, Oxymetazolin, Fluconazol, Itraconazol, Bifonazol, Miconazol, Ketoconazol, Econazol, Citalopram, Escitalopram, Sertralin,
 Mirtazapin, Quetiapin, Olanzapin, Clozapin, Opipramol, Doxepin, Amitriptylin, Clomipramin, Imipramin, Prednisolon, Prednison, Methylprednisolon, Hydrocortison, Dexamethason, Betamethason,
 Naratriptan, Sumatriptan, Rizatriptan, Zolmitriptan, Tramadol, Tilidin, Allopurinol, Colchicin, Levothyroxin, Carbimazol, Diazepam, Oxazepam, Lorazepam, Bromazepam, Domperidon, Metoclopramid,
 Dimenhydrinat, Salbutamol, Budesonid, Formoterol, Montelukast, Ambroxol, Acetylcystein`);

export const schlicht = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[^a-z0-9%+ ]/g, m => /[-/.,•→]/.test(m) ? ' ' : '').replace(/\s+/g, ' ').trim();
const eng = s => schlicht(s).replace(/ /g, '').replace(/(?<=[a-z]{3})0(?!\d)/g, 'o').replace(/(?<=[a-z]{7})1(?!\d)/g, 'l');   // Null und Eins am Wortende sind O und L
export function abstand(a, b, grenze = 9) {
  if (Math.abs(a.length - b.length) > grenze) return grenze + 1;
  let v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, v[j] + 1, v[j - 1] + (a[i - 1] !== b[j - 1]));
    v = n;
  }
  return v[b.length];
}
const fehlerErlaubt = n => n >= 12 ? 3 : n >= 8 ? 2 : n >= 5 ? 1 : 0;
const aehnlich = (a, b) => abstand(a, b, 3) <= fehlerErlaubt(Math.min(a.length, b.length));
const H = HERSTELLER.map(eng), F = FORMEN.map(eng), Z = new Set(ZUSATZ.map(eng)), W = BEIWERK.map(eng), M = MARKEN.map(m => [eng(m), m]);
M.push(['simplex', 'Sab Simplex'], ['biotic', 'OMNi-BiOTiC']);   // wenn nur die große zweite Hälfte gelesen wurde
export const markenliste = M;   // nur für den Test: ohne Liste prüfen
const buchstaben = s => (s.match(/\p{L}/gu) ?? []).length;
const ziffern = s => s.replace(/\D/g, '');   // "OMNi-BiOTiC 6" ist nicht einfach "OMNi-BiOTiC"
// Streng: höchstens ein falscher Buchstabe, bei sehr langen Namen zwei, und nur wenn genau ein bekannter Name passt.
// Sonst würde aus Lansoprazol ein Pantoprazol.
const marke = s => {
  const e = eng(s); if (e.length < 3) return null;
  const genau = M.find(([m]) => m === e); if (genau) return genau[1];
  const erlaubt = e.length >= 13 ? 2 : e.length >= 5 ? 1 : 0; let beste = erlaubt + 1, treffer = null;
  if (erlaubt) for (const [m, name] of M) {
    if (m.length < 5 || ziffern(m) !== ziffern(e)) continue;
    const d = abstand(m, e, 2);
    if (d < beste) { beste = d; treffer = name; } else if (d === beste && name !== treffer) treffer = null;
  }
  return beste <= erlaubt ? treffer : null;
};

const EINHEIT = '(mg|µg|μg|mcg|mikrogramm|g|ml|i\\.? ?e\\.?|%)';
const STAERKE = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*${EINHEIT}(?![a-zäöü])(?:\\s*/\\s*(\\d+(?:[.,]\\d+)?)?\\s*(mg|ml|g)(?![a-zäöü]))?`, 'gi');
export function staerken(text) {
  return [...text.matchAll(STAERKE)].filter(t => /^(mg|µg|μg|mcg|mikro|i|%)/i.test(t[2]))
    .map(t => `${t[1].replace('.', ',')} ${/^(µ|μ|mc|mik)/i.test(t[2]) ? 'µg' : /^i/i.test(t[2]) ? 'I.E.' : t[2].toLowerCase()}${t[4] ? `/${t[3] ? t[3] + ' ' : ''}${t[4].toLowerCase()}` : ''}`);
}

/** Was ist diese Zeile? titel | hersteller | form | beiwerk */
export function art(text) {
  if (/^\s*(bei|zur|zum|für|fur|mit|ohne|und|von|als|im|am|in|der|die|das|bereich|z\.? ?b\.?|nicht|wirkt|wir\w{0,2}s?t?of\w*|ch|sn|pc|lot|exp|pzn|zul|n\d)(?![a-zäöüß])/i.test(text) || /gmbh|\bstr\.|www|\.de\b|pzn|zul\.?-?nr|ch\.?-? ?b/i.test(text)) return 'beiwerk';
  const ohneMenge = text.replace(STAERKE, ' ').replace(/\bN ?[1-3]\b/g, ' ');
  const woerter = schlicht(ohneMenge).split(' ').filter(w => /[a-z]/.test(w));
  if (!woerter.length) return 'beiwerk';
  if (marke(ohneMenge) || woerter.every(w => Z.has(w))) return 'titel';
  if (H.some(h => h === woerter.join('') || h.length >= 6 && aehnlich(h, woerter.join('')))) return 'hersteller';
  if (woerter.some(w => w.length >= 6 && W.some(b => aehnlich(b, w)))) return 'beiwerk';
  const f = w => F.some(x => x === w || w.length >= 7 && aehnlich(x, w));
  if (woerter.every(w => f(w) || H.includes(w)) || f(woerter[0]) && woerter.length > 1) return 'form';
  return buchstaben(ohneMenge) >= 3 ? 'titel' : Z.has(woerter.join('')) ? 'titel' : 'beiwerk';
}

// Für wen? "für Kinder unzugänglich" steht auf jeder Packung und zählt nicht.
export const alter = text => /nicht|geeignet|unzug|aufbewahr|arzneim|reichweite|unter \d/i.test(text) ? null : /\b(baby|babys|säuglinge?n?|saugling\w*)\b/i.test(text) ? 'für Babys' : /\bkleinkind(er|ern)?\b/i.test(text) ? 'für Kleinkinder' : null;

const sauber = s => s.replace(/[®°™©*'"’`´_|]+/g, '').replace(/^[\s,;.•→:-]+|[\s,;.•:]+$/g, '').replace(/\s+/g, ' ');
const ohneAnhang = s => sauber(s.replace(STAERKE, ' ').replace(/\s+(bei|zur|zum|für|mit|als) ?\p{Lu}.*$/u, '').replace(/(ratiopharm|pharma|hexal|stada)\d\b/i, '$1').replace(/\s*-?\s*\b1 ?A ?Pharma.*$/i, '')).replace(/(\p{Lu})(Dragees|Tabletten|Kapseln|Tropfen)\b/u, '$1 $2');

/** Ein Bild auswerten → { titel, hoehe, hersteller, staerken, formen } */
export function lesen(zeilen) {
  const alle = zeilen.filter(z => z.sicherheit >= 0.7 && z.b > 0).map(z => {
    const quer = z.h > 1.3 * z.b && buchstaben(z.text) > 2;   // Zeile steht hochkant: nächste Zeile liegt links davon
    return { text: z.text, s: z.sicherheit, art: art(z.text), quer, dick: quer ? z.b : z.h, oben: quer ? -(z.x + z.b) : z.y, links: quer ? z.y : z.x, lang: quer ? z.h : z.b };
  });
  const aus = { titel: null, hoehe: 0, hersteller: null, staerken: alle.flatMap(z => staerken(z.text)), formen: [], alter: [] };
  for (const z of alle) for (const w of schlicht(z.text).split(' ')) { const i = F.indexOf(w), j = i >= 0 || w.length < 9 ? i : F.findIndex(f => abstand(f, w, 1) <= 1); if (j >= 0) aus.formen.push(FORMEN[j]); }
  aus.hersteller = alle.filter(z => z.art === 'hersteller').sort((a, b) => b.dick - a.dick)[0]?.text ?? null;
  const wert = z => z.dick * z.s * (bekannt(sauber(z.text.replace(STAERKE, ' '))) ? 1.6 : 1);
  const kopf = alle.filter(z => z.art === 'titel' && buchstaben(z.text) >= 3).sort((a, b) => wert(b) - wert(a))[0];
  if (!kopf) return aus;
  aus.alter = alle.filter(z => z.dick >= 0.3 * kopf.dick).map(z => alter(z.text)).filter(Boolean);   // nicht aus dem Kleingedruckten

  const nah = alle.filter(z => z !== kopf && z.quer === kopf.quer);
  const ueberlappt = (a, b) => Math.min(a.links + a.lang, b.links + b.lang) - Math.max(a.links, b.links) >= 0.3 * Math.min(a.lang, b.lang);
  const zusatz = z => schlicht(z.text).split(' ').every(w => Z.has(w)) || /^\s*\+/.test(z.text) && z.art !== 'beiwerk';
  const passt = (z, grenze) => z.dick >= (zusatz(z) ? 0.2 : grenze) * kopf.dick && (z.art === 'titel' || zusatz(z));
  const teile = [kopf];
  // gleiche Höhe, rechts daneben
  const rechts = nah.filter(z => passt(z, 0.4) && z.links >= kopf.links + kopf.lang * 0.8 && z.links - kopf.links - kopf.lang < kopf.dick && z.oben + z.dick > kopf.oben && z.oben < kopf.oben + kopf.dick).sort((a, b) => a.oben - b.oben);
  teile.push(...rechts);
  // links daneben, etwa "OMNi" vor "BiOTiC"
  const links = nah.find(z => passt(z, 0.6) && z.links + z.lang <= kopf.links + kopf.dick * 0.3 && kopf.links - z.links - z.lang < kopf.dick && z.oben + z.dick * 0.5 > kopf.oben && z.oben + z.dick * 0.5 < kopf.oben + kopf.dick);
  if (links) teile.unshift(links);
  // einzelne große Zahl neben oder unter dem Namen, etwa die 6
  const zahl = nah.find(z => /^\s*\d{1,3}\s*$/.test(z.text) && z.dick >= 0.6 * kopf.dick && z.links >= kopf.links && z.links - kopf.links - kopf.lang < kopf.dick && z.oben + z.dick > kopf.oben && z.oben - kopf.oben - kopf.dick < 0.5 * kopf.dick);
  // darunter, Zeile für Zeile; nach einem Trennstrich gehört die nächste Zeile immer dazu
  let letzte = kopf;
  for (const z of nah.filter(z => !rechts.includes(z) && z.oben + z.dick / 2 > kopf.oben + kopf.dick / 2 && ueberlappt(z, kopf)).sort((a, b) => a.oben + a.dick / 2 - b.oben - b.dick / 2)) {
    const strich = /-\s*$/.test(sauber(letzte.text)) && z.dick >= 0.4 * letzte.dick && z.art !== 'beiwerk';
    if (z.oben - letzte.oben - letzte.dick > 0.9 * Math.max(letzte.dick, z.dick)) break;
    if (!strich && !passt(z, 0.5)) { if (z.art === 'beiwerk' && buchstaben(z.text) >= 5) break; continue; }
    teile.push(z); letzte = z;
    if (teile.length >= 4) break;
  }
  // darüber, falls die größte Zeile nicht die erste ist
  const drueber = nah.filter(z => !teile.includes(z) && passt(z, 0.6) && ueberlappt(z, kopf) && z.oben < kopf.oben && kopf.oben - z.oben - z.dick < 0.6 * kopf.dick).sort((a, b) => b.oben - a.oben)[0];
  if (drueber) teile.unshift(drueber);

  let titel = '';
  for (const t of teile) { const s = ohneAnhang(t.text); if (s && eng(s) && !eng(titel).includes(eng(s))) titel += /-$/.test(titel) ? s : (titel ? ' ' : '') + s; }
  if (zahl && !titel.split(' ').includes(zahl.text.trim())) titel += ' ' + zahl.text.trim();
  aus.titel = verbessern(titel).replace(/\+(?=\S)/g, '+ ').replace(/[\s-]+$/, ''); aus.hoehe = wert(kopf);
  return aus;
}

const bekannt = titel => { const w = titel.split(/[\s-]+/); return w.some((x, i) => marke(x) || w[i + 1] && marke(x + ' ' + w[i + 1])); };

/** Kleine Lesefehler über die Liste gängiger Namen ausgleichen */
export function verbessern(titel) {
  titel = titel.replace(/(\p{L}{5,})([1-9]\d{0,2})$/u, (ganz, wort, zahl) => M.some(([m]) => m === eng(wort)) ? `${wort} ${zahl}` : ganz);
  const ganz = marke(titel); if (ganz) return ganz;
  const w = titel.split(' ');
  for (const n of [2, 1]) for (let i = 0; i + n <= w.length; i++) {
    if (n === 2 && (!buchstaben(w[i + 1]) || Z.has(eng(w[i + 1])))) continue;
    const teil = w.slice(i, i + n).join(' '), m = eng(teil).length >= 5 && marke(teil);
    if (m) return [...w.slice(0, i), m, ...w.slice(i + n)].join(' ');
  }
  return titel.replace(/[\s-]+$/, '');
}

// Hersteller einheitlich schreiben; ein einzelnes „Pharma“ sagt nichts
const firma = t => { const e = eng(t.replace(STAERKE, ' ')), i = H.findIndex(h => h === e || h.length >= 6 && aehnlich(h, e)); return i < 0 || H[i] === 'pharma' ? null : (HERSTELLER[i] === 'a pharma' ? '1 a pharma' : HERSTELLER[i]).replace(/\b[a-z]/g, b => b.toUpperCase()); };
const haeufigster = karte => [...karte].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0]?.[0] ?? null;
const zaehle = (karte, dinge) => new Set(dinge).forEach(d => d && karte.set(d, (karte.get(d) ?? 0) + 1));

/** Sammelt über mehrere Bilder. Ein Titel zählt erst, wenn er in zwei Bildern (fast) gleich gelesen wurde. */
export class NamenSammler {
  gruppen = []; st = new Map(); fo = new Map(); he = new Map(); al = new Map(); klein = new Set();
  aufnehmen(zeilen) {
    for (const z of zeilen) if (z.sicherheit >= 0.9 && /\d/.test(z.text)) this.klein.add(eng(z.text));
    const r = lesen(zeilen);
    zaehle(this.st, r.staerken); zaehle(this.fo, r.formen); zaehle(this.al, r.alter); if (r.hersteller) zaehle(this.he, [firma(r.hersteller)]);
    if (!r.titel) return r;
    const e = eng(r.titel);
    let g = this.gruppen.find(g => [...g.formen.keys()].some(t => { const k = eng(t); return aehnlich(k, e) || Math.min(k.length, e.length) >= 5 && (k.includes(e) || e.includes(k)); }));
    if (!g) this.gruppen.push(g = { n: 0, hoehe: 0, formen: new Map() });
    g.n++; g.hoehe = Math.max(g.hoehe, r.hoehe); const v = g.formen.get(r.titel) ?? { n: 0, hoehe: 0 }; g.formen.set(r.titel, { n: v.n + 1, hoehe: Math.max(v.hoehe, r.hoehe) });
    return r;
  }
  get beste() {
    // Ein bekannter Name geht vor, wenn er nicht nur winzig danebensteht
    const g = this.gruppen.filter(g => g.n >= 2), max = Math.max(0, ...g.map(x => x.hoehe));
    const rang = x => x.hoehe * (x.hoehe >= 0.15 * max && [...x.formen.keys()].some(bekannt) ? 10 : 1);
    return g.sort((a, b) => rang(b) - rang(a))[0] ?? null;
  }
  get anzahl() { return this.beste?.n ?? 0; }
  get name() {
    const g = this.beste; if (!g) return null;
    // "OMNi-BiOTiC 6" gilt schon nach einem Bild, wenn der Name samt Zahl auch im Text der Packung steht
    const belegt = t => /\s\d{1,3}$/.test(t) && [...this.klein].some(k => k.length > eng(t).length && k.includes(eng(t)));
    // längste Fassung, aber nur aus Bildern, in denen der Name groß zu sehen war
    // Angeschnitten und nah ("Nasen") ist größer als vollständig ("NasenDuo"): dann zählt nur die bekannte Fassung
    const kennt = [...g.formen].filter(([t, v]) => (v.n >= 2 || belegt(t)) && bekannt(t)), alle = kennt.length ? kennt : [...g.formen], hoch = Math.max(...alle.map(([, v]) => v.hoehe));
    const gross = alle.filter(([t, v]) => (v.n >= 2 || belegt(t)) && v.hoehe >= 0.8 * hoch).sort((a, b) => eng(b[0]).length - eng(a[0]).length);
    return (gross[0] ?? alle.sort((a, b) => b[1].n - a[1].n || b[1].hoehe - a[1].hoehe)[0])[0];
  }
  // Kombimittel haben zwei Stärken; "500 mg" neben "500 mg/5 ml" ist dieselbe
  get staerke() {
    // "25 mg" neben viel öfter gelesenem "125 mg" ist nur angeschnitten
    const st = [...this.st], teil = ([t, n]) => st.some(([o, m]) => o !== t && o.length > t.length && o.endsWith(t) && /\d$/.test(o.slice(0, -t.length)) && n < m / 2);
    const oft = st.filter(e => e[1] >= 2 && !teil(e)).sort((a, b) => b[1] - a[1]).map(([t]) => t);
    return oft.filter(t => !oft.some(o => o !== t && o.split('/').some(x => x.trim() === t))).slice(0, 2).join(' + ') || null;
  }
  get angaben() {
    const name = this.name ?? '', drin = s => s && eng(name).includes(eng(s));
    // Der Hersteller muss oft genug dabei sein, sonst stammt er von einer Packung im Hintergrund
    const firma = haeufigster(this.he), nah = firma && this.he.get(firma) >= 0.25 * this.anzahl;
    const wer = /baby|säugling|kleinkind/i.test(name) ? null : haeufigster(this.al);
    return [this.staerke, haeufigster(this.fo), wer, nah ? firma : null].filter(s => s && !drin(s)).map(s => s[0].toUpperCase() === s[0] ? s : s[0].toUpperCase() + s.slice(1));
  }
}
