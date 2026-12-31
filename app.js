import { gedruckteDaten, DatumSammler, leseCode, text, kurz, ohneLangeNummern, jetzt } from './regeln.js';
import { NamenSammler } from './name.js';
import { Wechsel } from './wechsel.js';

const FASSUNG = 'Kameratest 7';
const $ = id => document.getElementById(id);
document.querySelector('#anfang h1').textContent = document.title = FASSUNG;   // zeigt, dass wirklich die neue Fassung läuft
const video = $('video'), schnitt = document.createElement('canvas');
let leser, bereit = false, strom = null, spur = null, laeuft = false, unterwegs = false, nr = 0, kamera = '';
let packung, fertige = JSON.parse(sessionStorage.getItem('test') ?? '[]');

function neuePackung(alt = null) {
  nr++;
  packung = { wechsel: new Wechsel(alt), schluessel: null, daten: new DatumSammler(), namen: new NamenSammler(), beginn: performance.now(), bilder: 0, ms: 0, gruenNach: null, beides: null, ausCode: false, gelesen: new Map(), texte: new Map(), ziel: null, gewaehlt: null, drehung: alt?.drehung ?? 0, runde: 0, gute: new Map() };
  zeige();
}

// Drehung: jedes zweite Bild die bisher beste, dazwischen reihum die anderen. Bei der besten reihum scharf, mittel und weich (Punktschrift).
const REIHE = [180, 90, 270, 0];
const naechstes = () => { const r = packung.runde++; return { drehung: r % 2 === 0 ? packung.drehung : REIHE.filter(d => d !== packung.drehung)[((r - 1) / 2) % 3], weich: r % 4 === 0 && packung.stufe != null ? packung.stufe : [0, 0, 2, 0, 1, 0][r % 6] }; };   // stufe: Schärfe, bei der das Datum schon lesbar war

function ausschnitt() {
  // Rahmen auf dem Bildschirm in Bildpunkte der Kamera umrechnen (object-fit: cover)
  const v = video.getBoundingClientRect(), r = $('rahmen').getBoundingClientRect(), b = video.videoWidth, h = video.videoHeight;
  const m = Math.max(v.width / b, v.height / h), rand = 12;
  const x = (r.left - v.left - rand - (v.width - b * m) / 2) / m, y = (r.top - v.top - rand - (v.height - h * m) / 2) / m;
  const X = Math.max(0, x), Y = Math.max(0, y);
  return [X, Y, Math.min(b - X, (r.width + 2 * rand) / m), Math.min(h - Y, (r.height + 2 * rand) / m)];
}

// Anzahl der Boxen, gemerkt auf diesem iPhone
let anzahl = 6; try { anzahl = Boxen.grenze(localStorage.getItem('boxen') ?? 6); } catch {}
let kinder = true; try { kinder = localStorage.getItem('kinderbox') !== 'nein'; } catch {}
function zeigeBoxen(n = anzahl) {
  anzahl = Boxen.grenze(n); try { localStorage.setItem('boxen', anzahl); } catch {}
  $('zahl').value = $('anzahl').value = anzahl; $('weniger').disabled = anzahl <= Boxen.MIN; $('mehr').disabled = anzahl >= Boxen.MAX;
  $('boxen').replaceChildren(...[...Boxen.einteilung(anzahl), ...(kinder ? [Boxen.KINDER] : [])].map(b => { const li = document.createElement('li'), nr = document.createElement('b'); nr.textContent = b.nr; li.append(nr, b.name); li.style.background = b.farbe.grund; li.style.color = b.farbe.schrift; return li; }));
}
$('anzahl').oninput = e => zeigeBoxen(e.target.value); $('weniger').onclick = () => zeigeBoxen(anzahl - 1); $('mehr').onclick = () => zeigeBoxen(anzahl + 1);
$('kinderbox').checked = kinder; $('kinderbox').onchange = e => { kinder = e.target.checked; try { localStorage.setItem('kinderbox', kinder ? 'ja' : 'nein'); } catch {} zeigeBoxen(); };
zeigeBoxen();

async function schleife() {
  if (!laeuft || !bereit || unterwegs || document.hidden || !video.videoWidth || !$('urteil').hidden) return;
  unterwegs = true;
  try {
    const [x, y, b, h] = ausschnitt(), s = Math.min(1, 1600 / Math.max(b, h));
    schnitt.width = Math.round(b * s); schnitt.height = Math.round(h * s);
    schnitt.getContext('2d').drawImage(video, x, y, b, h, 0, 0, schnitt.width, schnitt.height);
    const bild = await createImageBitmap(schnitt);
    leser.postMessage({ bild, ...naechstes(), nr }, [bild]);
  } catch (e) { unterwegs = false; setTimeout(schleife, 300); }
}

function gelesen(e) {
  unterwegs = false;
  try { auswerten(e); } catch (f) { console.error('Auswertung', f); }   // ein Fehler bei einem Bild darf die Schleife nicht anhalten
  if (e.zeilen?.length) schleife(); else setTimeout(schleife, 120);   // leeres Bild: Akku schonen
}

function auswerten(e) {
  if (e.nr === nr && $('urteil').hidden) {
    const p = packung, funde = gedruckteDaten(e.zeilen), codes = e.codes.map(c => leseCode(c.inhalt, c.art)).filter(Boolean);
    const schluessel = codes.find(c => c.schluessel.startsWith('PZN:'))?.schluessel ?? codes[0]?.schluessel ?? null;
    if (!p.wechsel.offen) {
      if (p.wechsel.pruefen({ zeilen: e.zeilen, schluessel })) p.beginn = performance.now();
      else { if (p.wechsel.offen) p.beginn = performance.now(); zeige(); return; }
    }
    if (schluessel?.startsWith('PZN:') && p.schluessel?.startsWith('PZN:') && schluessel !== p.schluessel) {   // andere Packung im Rahmen: von vorn
      p.daten = new DatumSammler(); p.namen = new NamenSammler(); p.gruenNach = p.beides = p.ziel = p.gewaehlt = null; p.texte.clear(); p.ausCode = false; p.beginn = performance.now();
    }
    p.schluessel = schluessel ?? p.schluessel;
    const code = codes.find(c => c.datum != null)?.datum ?? null;
    p.bilder++; p.ms += e.ms;
    const guete = e.zeilen.reduce((a, z) => a + (z.sicherheit > .6 ? z.sicherheit * z.text.replace(/\s/g, '').length : 0), 0) + (funde.length ? 1000 : 0);
    if (!e.weich) p.gute.set(e.drehung, guete); else if (funde.length) p.gute.set(e.drehung, Math.max(guete, p.gute.get(e.drehung) ?? 0));   // weiche Bilder verlieren Kleingedrucktes und zählen sonst nicht
    p.drehung = [...p.gute].sort((a, b) => b[1] - a[1])[0]?.[0] ?? p.drehung;   // leer, wenn das erste Bild ein weiches ohne Datum war
    if (funde.some(f => f.sicher)) p.stufe = e.weich ?? 0;
    p.daten.aufnehmen(funde, code, !!e.weich); p.ausCode ||= code != null;
    p.namen.aufnehmen(e.zeilen);
    if (!e.weich) for (const z of e.zeilen) if (z.sicherheit >= .8 && (p.texte.has(z.text) || p.texte.size < 150)) p.texte.set(z.text, (p.texte.get(z.text) ?? 0) + 1);
    for (const z of e.zeilen) if (z.sicherheit >= .5 && z.text.length <= 28 && (z.text.match(/\d/g) ?? []).length >= 3) p.gelesen.set(z.text, (p.gelesen.get(z.text) ?? 0) + 1);
    zeige();
  }
}

function zeige() {
  const name = packung.namen.vollname, stand = packung.daten.stand, sicher = packung.gewaehlt != null || stand.art === 'sicher', datum = packung.gewaehlt ?? stand.daten[0];
  $('zname').classList.toggle('gut', !!name); $('titel').textContent = name ? ohneLangeNummern(name) : 'Name wird gesucht'; $('angaben').textContent = name ? packung.namen.angaben.join(' · ') : '';
  $('zdatum').classList.toggle('gut', sicher);
  $('zdatum').lastElementChild.textContent = sicher ? `Bis ${text(datum)}` : 'Datum wird gesucht';
  if (sicher) packung.gruenNach ??= performance.now() - packung.beginn;
  // ein paar Bilder mehr, damit Zusatz und Stärke dazukommen, aber höchstens drei, falls die Vorderseite schon weg ist
  if (sicher && name) packung.beides ??= packung.bilder;
  const fertig = sicher && !!name && (packung.namen.kennt ? packung.namen.anzahl >= 4 || packung.bilder - packung.beides >= 3 : packung.bilder - packung.beides >= (packung.namen.gestuetzt ? 9 : 24));
  if (fertig) packung.ziel ??= Sortieren.sortiere({ name: `${name} ${packung.namen.angaben.join(' ')}`, texte: [...packung.texte].sort((a, b) => b[1] - a[1]).map(([t]) => t) });
  zeigeZiel(fertig, datum);
  $('rahmen').classList.toggle('gut', fertig); $('urteil').hidden = !fertig; $('weiter').hidden = fertig;
  const fragen = !sicher && stand.art === 'frage' && packung.bilder >= 6;
  if (fragen !== !$('frage').hidden || $('wahl').dataset.daten !== stand.daten.join()) {
    $('wahl').dataset.daten = stand.daten.join();
    $('wahl').replaceChildren(...(fragen ? stand.daten : []).map(d => { const k = document.createElement('button'); k.textContent = text(d); k.onclick = () => { packung.gewaehlt = d; zeige(); }; return k; }));
  }
  $('frage').hidden = !fragen;
  $('lage').textContent = !bereit ? 'Die Texterkennung lädt noch …' : !packung.wechsel.offen ? 'Packung weglegen, dann die nächste zeigen' : packung.bilder ? '' : 'Packung in den Rahmen halten';
}

// Nach dem Erkennen: ganze Bildfläche in der Farbe der Box. Abgelaufenes behält seine Box und bekommt ein schwarz-gelbes Band.
function zeigeZiel(an, datum) {
  $('ziel').hidden = !an; if (!an) return;
  const r = packung.ziel, box = Boxen.ziel(r, anzahl, kinder), alt = datum < jetzt();
  $('ziel').style.background = box ? box.farbe.grund : '#ffffff'; $('ziel').style.color = box ? box.farbe.schrift : '#1c1716';
  $('band').hidden = !alt; $('ziel').classList.toggle('alt', alt); $('bandseit').textContent = alt ? `War haltbar bis ${text(datum)}` : '';
  $('zielwas').textContent = r.tier ? 'Keine Box' : box ? `Box ${box.farbe.wort}` : 'Welche Box?';
  $('zielnr').textContent = r.tier ? '✕' : box?.nr ?? '?';
  $('zielname').textContent = r.tier ? 'Für Tiere' : box?.name ?? 'Das weiß ich noch nicht';
  $('zielgrund').textContent = r.tier ? 'Getrennt von euren Mitteln aufbewahren' : box ? [r.thema && Boxen.THEMEN[r.thema].name, r.rezept.pflicht === 'ja' && 'verschreibungspflichtig'].filter(Boolean).join(', ') : r.vorschlaege.map(t => Boxen.THEMEN[t].name).join(' oder ');
}
const zielText = p => !p.ziel ? '' : p.ziel.tier ? ', keine Box (Tierarznei)' : (b => `${b ? `, Box ${b.nr} von ${anzahl}${kinder ? ' + K' : ''}` : ', Box unklar'} (${[p.ziel.thema && Boxen.THEMEN[p.ziel.thema].name, p.ziel.grund, p.ziel.kind && 'Kindermittel', p.ziel.rezept.pflicht === 'ja' && `Rezept: ${p.ziel.rezept.quelle}`].filter(Boolean).join(', ')})`)(Boxen.ziel(p.ziel, anzahl, kinder));

function merke(urteil, datum = packung.gewaehlt ?? packung.daten.stand.daten[0] ?? null) {
  const p = packung; if (urteil === 'richtig' && p.gewaehlt != null) urteil = 'gefragt';
  fertige.push({ urteil, name: ohneLangeNummern(p.namen.vollname ?? '?'), angaben: ohneLangeNummern(p.namen.angaben.join(', ')), datum: datum == null ? '?' : kurz(datum), box: ohneLangeNummern(zielText(p)), code: p.ausCode, sek: +((p.gruenNach ?? performance.now() - p.beginn) / 1000).toFixed(1), bilder: p.bilder, ms: p.bilder ? Math.round(p.ms / p.bilder) : 0 });
  // Hat etwas nicht geklappt, gehören die häufigsten Zeilen mit Ziffern in den Bericht. Lange Nummern werden unkenntlich.
  if (urteil !== 'richtig' && urteil !== 'gefragt') fertige.at(-1).gelesen = [...p.gelesen].sort((a, b) => b[1] - a[1]).map(([t]) => ohneLangeNummern(t)).filter(t => /\d/.test(t)).slice(0, 8);
  sessionStorage.setItem('test', JSON.stringify(fertige));
  neuePackung({ schluessel: p.schluessel, drehung: p.drehung }); schleife();
}

const bericht = () => [
  `${FASSUNG}: ${fertige.length} Packungen`,
  ...fertige.map((f, i) => `${i + 1}. ${f.name}${f.angaben ? ` [${f.angaben}]` : ''}, ${f.datum}${f.code ? ' (Code)' : ''}${f.box ?? ''}: ${f.urteil}, ${f.sek} s, ${f.bilder} Bilder, ${f.ms} ms je Bild${f.gelesen?.length ? `\n   Gelesen: ${f.gelesen.join(' | ')}` : ''}`),
  `Kamera: ${kamera || 'unbekannt'}`,
].join('\n');

async function kameraAn() {
  const wunsch = { width: { ideal: 1920 }, height: { ideal: 1080 } };
  strom = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...wunsch, facingMode: { ideal: 'environment' } } });
  // Die Kamera mit mehreren Linsen stellt aus der Nähe scharf
  const alle = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
  const besser = alle.find(d => /tripl|dreifach/i.test(d.label)) ?? alle.find(d => /dual.*(wide|weit)/i.test(d.label));
  if (besser && besser.deviceId !== strom.getVideoTracks()[0].getSettings().deviceId) {
    strom.getTracks().forEach(t => t.stop());
    try { strom = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...wunsch, deviceId: { exact: besser.deviceId } } }); }
    catch { strom = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...wunsch, facingMode: { ideal: 'environment' } } }); }
  }
  spur = strom.getVideoTracks()[0]; video.srcObject = strom; await video.play();
  kamera = `${spur.label} ${video.videoWidth}x${video.videoHeight}`;
  $('licht').hidden = !spur.getCapabilities?.().torch; lichtZeigen(false);
}
const lichtZeigen = an => { $('licht').setAttribute('aria-pressed', an); $('licht').textContent = an ? 'Licht aus' : 'Licht an'; };
const kameraAus = () => { laeuft = false; strom?.getTracks().forEach(t => t.stop()); strom = null; video.srcObject = null; };
const seite = s => ['anfang', 'kamera', 'ergebnis'].forEach(i => { $(i).hidden = i !== s; });

function leserStarten() {
  if (leser) return;
  leser = new Worker('leser.js', { type: 'module' });
  leser.onmessage = ({ data: e }) => {
    if (e.art === 'bereit') { bereit = true; packung.beginn = performance.now(); zeige(); schleife(); }
    else if (e.art === 'gelesen') gelesen(e);
    else if (e.art === 'fehler') { unterwegs = false; console.warn(e.text); setTimeout(schleife, 300); }
    else abbruch('Die Texterkennung startet hier nicht. ' + e.text);
  };
  leser.onerror = e => abbruch('Die Texterkennung startet hier nicht. ' + (e.message ?? ''));
}
function abbruch(t) { kameraAus(); leser?.terminate(); leser = null; bereit = unterwegs = false; seite('anfang'); $('hinweis').textContent = t; }

async function starten() {
  $('hinweis').textContent = '';
  if (!navigator.mediaDevices?.getUserMedia) { $('hinweis').textContent = 'Dieser Browser gibt die Kamera nicht frei. Bitte öffne die Seite in Safari.'; return; }
  seite('kamera'); neuePackung(); leserStarten();
  try { await kameraAn(); if (!leser) { kameraAus(); return; } laeuft = true; packung.beginn = performance.now(); schleife(); }
  catch (e) {
    kameraAus(); seite('anfang');
    if (!leser) return;   // Grund steht schon da
    $('hinweis').textContent = e.name === 'NotAllowedError' ? 'Die Kamera ist nicht erlaubt. Lade die Seite neu und tippe bei der Frage auf „Erlauben“.' : 'Die Kamera lässt sich nicht starten: ' + e.message;
  }
}

$('los').onclick = starten;
$('stimmt').onclick = () => merke('richtig');
$('namefalsch').onclick = () => merke('NAME FALSCH');
$('datumfalsch').onclick = () => merke('DATUM FALSCH');
$('boxfalsch').onclick = () => merke('BOX FALSCH');
$('weiter').onclick = () => merke('nicht erkannt');
$('licht').onclick = async () => { const an = $('licht').getAttribute('aria-pressed') !== 'true'; try { await spur.applyConstraints({ advanced: [{ torch: an }] }); lichtZeigen(an); } catch { $('licht').hidden = true; } };
$('ende').onclick = () => { kameraAus(); $('bericht').textContent = bericht(); seite('ergebnis'); };
$('zurueck').onclick = starten;
$('kopieren').onclick = async () => { try { await navigator.clipboard.writeText(bericht()); $('kopieren').textContent = 'Kopiert'; } catch { getSelection().selectAllChildren($('bericht')); $('kopieren').textContent = 'Text ist markiert, bitte kopieren'; } setTimeout(() => { $('kopieren').textContent = 'Ergebnis kopieren'; }, 3000); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !laeuft) return;
  if (spur?.readyState === 'ended') starten(); else { video.play().catch(() => {}); schleife(); }
});
