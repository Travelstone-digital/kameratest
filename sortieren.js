// Sortieren: Name und gelesene Texte einer Packung → Thema.
// Reihenfolge: bekanntes Produkt, Wirkstoff im Namen, Anwendung auf der Packung, Wirkstoff im Text. Sonst nachfragen, nie still raten.
// Die Listen sind selbst zusammengestellt, nicht vollständig und nicht pharmazeutisch geprüft. Sie bestimmen nur die Box, keine Einnahme.
const Sortieren = (() => {
  const liste = s => s.trim().split(/\s*,\s*/);
  const PRODUKTE = {
    schmerz: `Aspirin, Dolormin, Neuralgin, Novalgin, Nurofen, Thomapyrin, Thomapyrin Tension Duo, Formigran, Ibuflam, Ibu-ratiopharm, Togal, Spalt, Titralgan, Eudorlin, Aktren, Ben-u-ron, Vivimed`,
    muskel: `Kytta, Mobilat, Rubaxx, Traumeel, Thermacare, ABC Wärme-Creme, Wärme-Creme, Wärmecreme, Wärmepflaster, Finalgon, Franzbranntwein, Pferdesalbe, Dolobene, Voltaren Schmerzgel, Proff`,
    erkaeltung: `Nasenspray-ratiopharm, Nasentropfen-ratiopharm, Hustenstiller-ratiopharm, ACC, ACC akut, Aspirin Complex, BoxaGrippal, Bronchicum, Bronchipret, Capval, Contramutan, Dobendan, Dolo-Dobendan, Emser, Esberitox, Gelomyrtol, GeloRevoice, Grippostad, Isla Moos,
     Lemocin, Locabiosol, Meditonsin, Monapax, Mucosolvan, NasenDuo, Nasivin, Neo-Angin, Olynth, Otriven, Prospan, Rhinomer, Silomat, Sinupret, Soledum, Tantum Verde, Umckaloabo, Wick Medinait, Wick Vaporub, Pinimenthol, Mucoangin`,
    allergie: `Allergodil, Fenistil, Lorano, Tavegil, Vividrin, Zyrtec, Reactine, Livocab`,
    magen: `Agiolax, Buscopan, Buscomint, Dulcolax, Elotrans, Espumisan, Gaviscon, Iberogast, Imodium, Imodium akut, Kijimea, Kohle-Compretten, Laxoberal, Lefax, Mutaflor, OMNi-BiOTiC, Pantozol, Perenterol, Rennie,
     Riopan, Sab Simplex, Talcid, Tannacomp, Titralac, Vomacur, Vomex A, Vomex, Superpep, Movicol, Lactostop, Hepar-SL, Dulcosoft, Microlax`,
    wunden: `Actimaris, Neuroderm, Tannosynt, Bepanthen, Bepanthol, Betaisodona, Canesten, Eucerin, Faktu, FeniHydrocort, Octenisept, Posterisan, Systral, Tyrosur, Vagisan, Zovirax, Compeed, Linola, Fucidine, Nyda, Lamisil, Ilon, Hametum, Zinksalbe, Soventol, Ebenol`,
    augen: `Hylo Comod, Dexafluid, Posiformin, Euphrasia, Berberil, Artelac, Systane, Otalgan, Otowaxol, Audispray, Vidisic, Corneregel`,
    dauer: `Acarizax, Fynzur, Flutide, Broncho-Spray, InfectoDexaKrupp, Viani, Berodual, Symbicort, Foster, Spiriva, Euthyrox, L-Thyrox, L-Thyroxin, Salbubronch, Sultanol, Spasmex, Marcumar, Eliquis, Xarelto, Jardiance, Januvia, Lantus, Novorapid, Beloc-Zok, Concor`,
    vitamine: `Almased, Basica, Biolectra, Centrum, Cetebe, Femibion, Magnetrans, Magnesium Verla, Orthomol, Schwangerschafts-Vitamine, Schwangerschaftsvitamine, Tromcardin, Vitasprint, Zinkorotat, Vigantol, Dekristol, Ferro sanol, Eryfer`,
    sonstiges: `Antistax, Baldriparan, Gingium, Hoggar Night, Kamistad, Lasea, Nicorette, Nicotinell, Sedariston, Venostasin, Wala, Wobenzym, Tebonin, Neurapas, Vivinox, Dynexan`,
  };
  const WIRKSTOFFE = {
    schmerz: `ibuprofen, ibu, dexibuprofen, ketoprofen, dexketoprofen, paracetamol, acetylsalicylsäure, ass, naproxen, metamizol, diclofenac, voltaren`,
    erkaeltung: `ambroxol, acetylcystein, bromhexin, xylometazolin, oxymetazolin, dextromethorphan, flurbiprofen, efeublätter, guaifenesin`,
    allergie: `cetirizin, levocetirizin, loratadin, desloratadin, fexofenadin, azelastin, cromoglicinsäure, dimetinden`,
    magen: `loperamid, domperidon, metoclopramid, mcp, dimenhydrinat, butylscopolamin, simeticon, macrogol, bisacodyl, lactulose, pankreatin, natriumpicosulfat, racecadotril, medizinische kohle, saccharomyces`,
    wunden: `dexpanthenol, povidon iod, hydrocortison, clotrimazol, bifonazol, terbinafin, nystatin, heparin, zinkoxid, octenidin`,
    augen: `bibrocathol`,
    antibiotika: `amoxi, amoxiclav, cotrim, cotrimoxazol, metronidazol, nitrofurantoin, fosfomycin, fluconazol, itraconazol`,
    dauer: `levothyroxin, fluticason, beclometason, mometason, finasterid, metformin, sertralin, opipramol, doxepin, prednisolon, prednison, methylprednisolon, dexamethason, betamethason, allopurinol, colchicin, carbimazol, salbutamol, budesonid, formoterol,
     montelukast, insulin, tamsulosin, risperidon, clopidogrel, phenprocoumon, trospium, furosemid, torasemid, tramadol, tilidin, hydromorphon, oxycodon, fentanyl, venlafaxin, duloxetin, pregabalin, gabapentin, levodopa`,
    vitamine: `vitamin, vitamine, multivitamin, magnesium, zink, calcium, eisen, folsäure, omega 3, selen, vitamin d3, vitamin b12`,
    sonstiges: `baldrian, melatonin, johanniskraut, ginkgo, nikotin, doxylamin, hopfen`,
    muskel: `capsaicin, beinwell, arnika`,
  };
  // Wofür Verordnetes ist, falls es keine eigene Box dafür gibt. Alles andere kommt zu Sonstiges.
  const ZWECK = {
    erkaeltung: `Flutide, Broncho-Spray, InfectoDexaKrupp, Viani, Berodual, Symbicort, Foster, Spiriva, Salbubronch, Sultanol, salbutamol, budesonid, formoterol, fluticason, beclometason, montelukast`,
    allergie: `Acarizax`, wunden: `Fynzur`,
  };
  // Endungen, die ganze Wirkstoffgruppen verraten
  const ENDUNGEN = [[/(pril|sartan|olol|dipin|thiazid|gliptin|gliflozin|xaban|citalopram|triptylin|ipramin|azepam|tiapin|zapin|(?<!ny)statin)$/, 'dauer'], [/triptan$/, 'schmerz'], [/piprazol$/, 'dauer'], [/(?<!pi)prazol$/, 'magen'],
    [/(cillin|mycin|cyclin|floxacin|ciclovir)$|^cef[a-z]{4,}/, 'antibiotika'], [/conazol$/, 'wunden']];
  const ANWENDUNG = {
    augen: /augen(tropfen|salbe|gel|bad)|ohren(tropfen|spray)|bindehaut|trockene augen/,
    magen: /durchfall|sodbrennen|verstopfung(?! der nase)|ubelkeit|erbrechen|reisekrankheit|blahung|bauch|magen(?!saft)|\bdarm/,
    allergie: /heuschnupfen|allergisch(er|e) (schnupfen|rhinitis)|antiallergi|bei allergi/,
    erkaeltung: /husten|(?<!heu)(?<!allergischer )schnupfen|verstopfte nase|erkaltung|halsschmerz|bronchi|schleimlos|nasen(spray|tropfen)|nebenhohlen|rachen/,
    wunden: /wunden|wundheil|desinfektion|antiseptik|(haut|fuss|nagel)pilz|ekzem|juckreiz|sonnenbrand|hamorrhoid|lippenherpes|lause|warzen/,
    muskel: /gelenk|muskel|verspannung|ruckenschmerz|prellung|verstauch|rheuma|warmecreme|warmebalsam|durchblutungsfordernd/,
    dauer: /blutdruck|herzinsuffizienz|schilddrus|diabetes|cholesterin|depressi|asthma|epilep/,
    antibiotika: /antibiotik|bakterielle/,
    vitamine: /nahrungserganzung|vitamin|mineralstoff|spurenelement/,
    sonstiges: /zahnpflege|zahncreme|zahnpasta|naturkosmetik|deodorant|duschgel|shampoo|einschlaf|schlafstorung|beruhigung|raucherentwohnung|innere unruhe/,
  };
  // Tierarznei gehört in keine Box für Menschen
  const TIER = /\b(metacam|rimadyl|frontline|bravecto|milbemax|drontal|onsior|loxicom|nexgard|advocate)\b|\bad us vet|\bfur tiere\b|\btierarznei|\b(fur|bei) (hunden?|katzen|kaninchen|meerschweinchen|pferden?)\b/;
  // Kindermittel: Der Name sagt es, das Produkt ist nur für Kinder, oder die Packung nennt nur Babys und Kleinkinder.
  // "Für Kinder ab 6 Jahren und Erwachsene" oder "für Kinder unzugänglich aufbewahren" zählt nicht.
  const KIND_NAME = /\b(babys?|kinder[a-z]*|kids|junior|kleinkind(er)?|sauglinge?)\b/;
  const KIND_PRODUKT = /\b(infectodexakrupp|zymafluor|d fluoretten|osanit|dentinox|viburcol|oralpadon|infectodiarrstop|kummelzapfchen|carum carvi|penaten|bubchen|mirfulan)\b/;
  const KIND_TEXT = /\b(sauglinge?n?|babys?|kleinkind(er|ern)?|neugeborenen?)\b|\bkinder[n]? (von|bis)\b/;
  const KIND_NICHT = /unzuganglich|nicht (fur|bei|geeignet|anwenden)|schwanger|stillz|unter \d/;
  const ERWACHSEN = /\ber?[vwn]+achs/;
  function istKind(name, zeilen) {
    const n = schlicht(name), alles = [n, ...zeilen].join(' | ');
    if (KIND_NAME.test(n) || KIND_PRODUKT.test(n)) return true;
    const mg = Number(alles.match(/\b(\d{2,4}) mg\b/)?.[1] ?? 0);
    if (/\b(ibuprofen|ibuflam|ibu|nurofen|paracetamol|ben u ron)\b/.test(n)) {   // Fiebersaft und niedrig dosierte Zäpfchen
      if (/saft|suspension|sirup/.test(alles) && !/magensaft/.test(alles)) return true;
      if (/zapfchen/.test(alles) && mg && mg <= (/paracetamol|ben u ron/.test(n) ? 250 : 150)) return true;
    }
    return !zeilen.some(z => ERWACHSEN.test(z)) && zeilen.some(z => KIND_TEXT.test(z) && !KIND_NICHT.test(z));
  }
  // Verschreibungspflicht: Der Aufdruck ist Pflicht und zählt zuerst, danach die amtliche Liste der Wirkstoffe
  const IMMER = new Set(AMTLICH.IMMER.split(' ')), TEILS = new Set(AMTLICH.TEILS.split(' '));
  function amtlich(text, menge = IMMER) {
    for (const wort of schlicht(text).split(' ')) for (let l = wort.length; l >= 6; l--) { const w = wort.slice(0, l); if ((l === wort.length || l >= 8) && menge.has(w)) return w; }   // auch "Levothyroxinnatrium"
    return null;
  }
  function rezept(name, texte) {
    const zeilen = texte.map(eng);
    if (zeilen.some(z => /^verschreibungs?[po]/.test(z))) return { pflicht: 'ja', quelle: 'Aufdruck' };
    if (zeilen.some(z => /^apothekenpfl/.test(z))) return { pflicht: 'nein', quelle: 'Aufdruck' };
    for (const z of [name, ...texte]) { const w = amtlich(z); if (w) return { pflicht: 'ja', quelle: `amtliche Liste „${w}“` }; }
    for (const z of [name, ...texte]) { const w = amtlich(z, TEILS); if (w) return { pflicht: 'teils', quelle: `amtliche Liste „${w}“` }; }
    return { pflicht: '?', quelle: '' };
  }
  const SCHMERZ = /schmerz|fieber|migrane/;   // zählt zuletzt: Buscopan plus und BoxaGrippal nennen auch Schmerzen
  const AUF_DIE_HAUT = /\b(creme|salbe|gel|lotion|emulsion|schmerzgel|wundsalbe|heilsalbe|balsam|hautspray)\b|(salbe|creme)\b/;
  const TABLETTE = /tablette|kapsel|dragee|zapfchen|saft|sirup|brause/;

  const schlicht = s => String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const eng = s => schlicht(s).replace(/ /g, '');
  const eintraege = (o, art) => Object.entries(o).flatMap(([thema, s]) => liste(s).map(n => ({ thema, name: n, e: eng(n), art })));
  const ALLE = [...eintraege(PRODUKTE, 'Produkt'), ...eintraege(WIRKSTOFFE, 'Wirkstoff')].sort((a, b) => b.e.length - a.e.length || (a.art === 'Produkt' ? -1 : 1));
  function abstand(a, b) {
    let v = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, v[j] + 1, v[j - 1] + (a[i - 1] !== b[j - 1])); v = n; }
    return v[b.length];
  }

  // Treffer im Text: kurze Namen nur als ganzes Wort, lange auch innerhalb ("Pantoprazol-ADGC"). Der längste gewinnt.
  // Ein verordneter Wirkstoff geht vor: Aus "Amoxiclav Basics" wurde sonst über das Vitaminpräparat Basica die Vitamin-Box.
  // "Capecitabin ACC": Hinter einem Wirkstoff ist ACC die Firma, nicht das Hustenmittel.
  function suche(text) {
    const w = schlicht(text).split(' '), e = w.join('');
    const alle = ALLE.filter(x => x.e.length >= 6 ? e.includes(x.e) : (x.e === 'acc' ? w.includes('acc') && !w.slice(0, w.indexOf('acc')).some(v => v.length >= 6) : w.includes(x.e)) || x.name.includes('-') && e.includes(x.e));
    for (const wort of w) for (const [muster, thema] of ENDUNGEN) if (wort.length >= 6 && muster.test(wort)) alle.push({ thema, name: wort, art: 'Wirkstoff' });
    return alle.find(x => x.art === 'Wirkstoff' && Boxen.VERORDNET.includes(x.thema)) ?? alle[0] ?? null;
  }
  // Schreibfehler: nur ein Vorschlag, nie sicher
  function fast(text) {
    let beste = null, d0 = 3;
    for (const wort of [eng(text), ...schlicht(text).split(' ')]) if (wort.length >= 5) for (const x of ALLE) if (x.e.length >= 5 && Math.abs(x.e.length - wort.length) <= 2) {
      const d = abstand(wort, x.e); if (d <= (wort.length >= 9 ? 2 : 1) && d < d0) { d0 = d; beste = x; }
    }
    return beste;
  }
  // Dieselbe Substanz gehört je nach Form woanders hin
  function nachForm(t, formen, name) {
    if (/augen|ohren/.test(formen) && t.thema !== 'allergie') return 'augen';
    if (/nasen(spray|tropfen)/.test(formen) && /^(fluticason|beclometason|mometason|budesonid)$/.test(t.e)) return 'allergie';   // Kortison für die Nase
    const haut = AUF_DIE_HAUT.test(formen) && !TABLETTE.test(formen);
    if (haut) return t.thema === 'schmerz' ? 'muskel' : ['antibiotika', 'dauer', 'vitamine', 'allergie'].includes(t.thema) ? 'wunden' : t.thema;
    if (['ass', 'acetylsalicylsaure'].includes(t.e) && Number(schlicht(name).match(/\b(\d{2,4})\b/)?.[1] ?? 500) <= 100) return 'dauer';   // ASS 100 ist ein Herzmittel
    return t.thema;
  }

  const ZWECKE = eintraege(ZWECK, 'Zweck');
  const zweck = text => { const e = eng(text); return ZWECKE.find(x => e.includes(x.e))?.thema ?? null; };

  /** thema null = nachfragen; kind = Kindermittel; zweck = wofür, nur bei bekanntem Verordnetem; rezept.pflicht: ja, nein, teils, ? */
  function sortiere({ name = '', texte = [] }) {
    const r = einordnen({ name, texte });
    return r.tier ? r : { ...r, zweck: zweck(name) ?? zweck(r.grund), kind: istKind(name, texte.map(schlicht)), rezept: rezept(name, texte) };
  }
  function einordnen({ name, texte }) {
    const zeilen = texte.map(schlicht), formen = [schlicht(name), ...zeilen.filter(z => z.length < 60)].join(' | ');
    if ([schlicht(name), ...zeilen].some(z => TIER.test(z))) return { thema: null, tier: true, sicher: true, grund: 'Tierarznei', vorschlaege: [] };
    const t = suche(name);
    if (t) return { thema: nachForm(t, formen, name), sicher: true, grund: `${t.art} „${t.name}“`, vorschlaege: [] };
    const a = amtlich(name);   // unbekannter Name, aber ein Wirkstoff aus der amtlichen Liste
    if (a) return { thema: nachForm({ thema: 'dauer', e: a }, formen, name), sicher: true, grund: `amtliche Liste „${a}“`, vorschlaege: [] };
    const punkte = Object.entries(ANWENDUNG).map(([thema, m]) => [thema, [schlicht(name), ...zeilen].filter(z => m.test(z)).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
    if (punkte.length === 1 || punkte.length > 1 && punkte[0][1] >= 2 * punkte[1][1]) return { thema: punkte[0][0], sicher: true, grund: 'Anwendung auf der Packung', vorschlaege: [] };
    for (const z of texte) { const w = suche(z); if (w?.art === 'Wirkstoff') { const thema = nachForm(w, formen, name); return { thema, sicher: !punkte.length || punkte.some(p => p[0] === thema), grund: `Wirkstoff „${w.name}“`, vorschlaege: [...new Set([thema, ...punkte.map(p => p[0])])].slice(0, 3) }; } }
    const amt = rezept('', texte);
    if (amt.pflicht === 'ja') return { thema: nachForm({ thema: 'dauer', e: '' }, formen, name), sicher: true, grund: `verschreibungspflichtig, ${amt.quelle}`, vorschlaege: [] };
    if (punkte.length) return { thema: null, sicher: false, grund: 'Mehrere Anwendungen', vorschlaege: punkte.slice(0, 3).map(p => p[0]) };
    if ([schlicht(name), ...zeilen].some(z => SCHMERZ.test(z))) return { thema: 'schmerz', sicher: true, grund: 'Anwendung auf der Packung', vorschlaege: [] };
    const f = fast(name);
    if (f) return { thema: null, sicher: false, grund: `ähnlich wie „${f.name}“`, vorschlaege: [nachForm(f, formen, name)] };
    return { thema: null, sicher: false, grund: 'Nicht erkannt', vorschlaege: [] };
  }
  return { sortiere, suche, ALLE };
})();
