// Oberfläche. Der Grundgedanke: eine Packung nach der anderen zeigen und sofort sehen, in welche Box sie kommt. Ohne Tippen.
// Zeichnungen kommen aus dinge.js, Bewegung und Ton aus bewegen.js, der Bestand aus daten.js.
const App = (() => {
  const app = document.getElementById('app'), $ = s => app.querySelector(s), D = Daten;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`);
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const ZUR = svg('M15 5l-7 7 7 7'), VOR = svg('M9 5l7 7-7 7'), LUPE = svg('M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L21 21'), SCAN = svg('M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 9v6M12 9v6M16 9v6');
  const zahlwort = (n, e = 'Packung', m = 'Packungen') => `${n} ${n === 1 ? e : m}`;
  const hinweis = () => App.hinweis ? `<p class="leise hinweis">${esc(App.hinweis)}</p>` : '';
  const zurueck = (t = 'Zurück') => `<button class="zurueck" data-tu="zurueck">${ZUR}${t}</button>`;
  let weg = [{ s: 'start' }], blatt = null, meldung = null, entwurf = null, quelle = null;
  let scan = null;   // Stand der Kamera: { phase: 'laden'|'suchen'|'hilfe'|'weglegen'|'verboten'|'fehler', name, datum, halb, sieht, hinweis, licht }
  let lauf = null;   // eine Scanrunde: { art: null|'neu'|'alt'|'tier'|'doppelt', p: gezeigte Packung, folgt: kommen noch Angaben?, daten: mögliche Daten, rein: Ids, raus: Zahl }
  const fragen = new Map();   // Id → Daten, die die Kamera vermutet hat. Hilft beim Nachtragen.
  const hier = () => weg.at(-1), finde = id => D.stand.packungen.find(p => p.id === id);

  /* ---------- Bausteine ---------- */
  /** Kalenderblatt: Farbe sagt, wie es um die Packung steht. Für Sprachausgabe steht es auch in Worten da. */
  const tag = p => { const f = D.frist(p); return p.datum == null ? '<span class="tag"><i>Datum</i><b>?</b></span>' : `<span class="tag ${f.art}"><i>${Math.floor(p.datum / 12)}</i><b>${D.MONATE[p.datum % 12].slice(0, 3)}</b></span>`; };
  const zeile = (p, mitBox) => `<button class="zeile" data-tu="packung" data-w="${p.id}">${tag(p)}<span><strong>${esc(p.name)}</strong><small>${mitBox ? p.tier ? 'für Tiere' : D.wo(D.boxVon(p)) : esc(p.menge || D.frist(p).lang)}</small></span></button>`;
  const liste = (l, leer, mitBox) => l.length ? l.map(p => zeile(p, mitBox)).join('') : `<p class="leise leer">${leer}</p>`;
  const kiste = (b, tu) => `<button class="kiste" data-tu="${tu}" data-w="${b.nr}"><b><span class="sr">Box </span>${b.nr}</b><span>${esc(b.name)}</span></button>`;
  const band = () => meldung ? `<div class="meldung" role="status"><span>${esc(meldung.text)}</span><button data-tu="rueckgaengig">Rückgängig</button></div>` : '';
  const kacheln = (tu, l, an) => `<div class="kacheln">${l.map(([w, t, lang]) => `<button data-tu="${tu}" data-w="${w}" aria-pressed="${w === an}" ${lang ? `aria-label="${lang}"` : ''}>${t}</button>`).join('')}</div>`;
  const nachDatum = o => D.gruppen({ nach: 'datum', ...o }).flatMap(g => g.l);

  /* ---------- Bildschirme ---------- */
  const seiten = {
    start() {
      const l = D.stand.packungen, alt = l.filter(D.abgelaufen).length, bald = l.filter(p => D.frist(p).art === 'bald').length, offen = l.filter(D.offen).length;
      const lage = alt || bald ? `<span class="tag ${alt ? 'alt' : 'bald'}"><i></i><b>${alt || bald}</b></span><span>${alt ? 'abgelaufen' : bald === 1 ? 'läuft bald ab' : 'laufen bald ab'}</span>` : '<span class="gut">Alles haltbar</span>';
      return `<div class="rolle"><div class="kopf"><h1 tabindex="-1">Hausapotheke</h1>${l.length ? `<button class="lupe" data-tu="suche" aria-label="Packung suchen">${LUPE}</button>` : ''}</div>
        <button class="haupt gross" data-tu="scannen">${SCAN}Packung scannen</button>
        ${l.length ? `<button class="lage" data-tu="haltbar">${lage}${VOR}</button>` : '<p class="erst">Halte eine Packung vor die Kamera. Die App sagt dir, in welche Box sie kommt.</p>'}
        ${offen ? `<button class="lage klein" data-tu="nachtragen"><span>Bei ${offen === 1 ? 'einer Packung' : `${offen} Packungen`} fehlt etwas</span>${VOR}</button>` : ''}
        <div class="kisten">${D.boxen().map(b => kiste(b, 'box')).join('')}</div>
        <div class="unten"><button class="text" data-tu="einrichten">Boxen und Sicherung</button>${hinweis()}</div></div>${band()}`;
    },
    einrichten() {
      const e = entwurf, erst = !D.stand.fertig, n = D.gesamt(e);
      const schalter = (k, t) => `<button class="schalter" role="switch" aria-checked="${e[k]}" data-tu="schalter" data-w="${k}"><span>${t}</span><i></i></button>`;
      return `<div class="rolle">${erst ? '' : zurueck()}<h1 tabindex="-1">${erst ? 'Willkommen' : 'Deine Boxen'}</h1><p class="abstand">Wie viele Boxen hast du?</p>
        <div class="zahlen">${[2, 3, 4, 5, 6].map(x => `<button data-tu="anzahl" data-w="${x}" aria-pressed="${x === n}">${x}</button>`).join('')}</div>
        ${schalter('arzt', 'Eigene Box für Verordnetes')}${schalter('kinder', 'Eigene Box für Kinder')}
        <div class="plan">${D.boxen({ ...D.stand, ...e }).map(b => `<b>${b.nr}</b><span>${esc(b.name)}</span>`).join('')}</div>
        <div class="unten">${erst ? '<p class="leise">Schreib die Nummern auf deine Boxen. Du kannst das später ändern.</p>' : ''}<button class="haupt" data-tu="einrichtenfertig">Fertig</button><button class="text" data-tu="${erst ? 'ladewahl' : 'sicherblatt'}">${erst ? 'Sicherung laden' : 'Liste sichern oder laden'}</button>${erst ? hinweis() : ''}</div></div>`;
    },
    haltbar(o) {
      const g = a => D.gruppen({ nach: 'datum' }).find(x => x.titel === a)?.l ?? [], alt = g('Abgelaufen'), gut = g('Länger haltbar'), ohne = g('Ohne Datum');
      return `<div class="rolle">${zurueck()}<h1 tabindex="-1">Haltbarkeit</h1><section><h2 class="${alt.length ? 'rot' : ''}">Abgelaufen</h2>${liste(alt, 'Nichts ist abgelaufen.', true)}</section><section><h2>Läuft bald ab</h2>${liste(g('Läuft bald ab'), 'In den nächsten 3 Monaten läuft nichts ab.', true)}</section>
        ${ohne.length ? `<section><h2>Datum fehlt</h2>${liste(ohne, '', true)}</section>` : ''}${gut.length ? `<section class="mehr"><button class="auf" data-tu="auf" aria-expanded="${!!o.auf}">${VOR}Länger haltbar (${gut.length})</button>${o.auf ? liste(gut, '', true) : ''}</section>` : ''}</div>${band()}`;
    },
    box(o) {
      const b = D.boxen().find(x => x.nr === o.box); if (!b) return seiten.start(); const l = nachDatum({ box: b.nr, altZuerst: true });
      return `<div class="rolle">${zurueck()}<h1 tabindex="-1">Box ${b.nr}</h1><p class="abstand">${esc(b.name)}</p>${liste(l, 'Diese Box ist noch leer.')}${l.length ? `<div class="unten"><button class="text" data-tu="artikelliste" data-w="${b.nr}">Artikelliste ansehen</button></div>` : ''}</div>${band()}`;
    },
    suche(o) {
      return `<div class="rolle">${zurueck()}<h1 tabindex="-1">Was suchst du?</h1><label class="feldsuche">${LUPE}<input type="search" placeholder="Name eintippen" aria-label="Name der Packung" autocomplete="off" autocorrect="off" enterkeyhint="search" value="${esc(o.suche)}"></label><div id="treffer" aria-live="polite">${treffer(o)}</div><div class="unten"><button class="text" data-tu="artikelliste">Artikelliste aller Boxen</button></div></div>${band()}`;
    },
    packung(o) {
      const p = finde(o.id); if (!p) return seiten.start(); const b = D.boxVon(p), f = D.frist(p), wert = (t, w) => w ? `<div><dt>${t}</dt><dd>${esc(w)}</dd></div>` : '';
      return `<div class="rolle">${zurueck()}<h1 tabindex="-1">${esc(p.name)}</h1>${p.menge ? `<p class="abstand">${esc(p.menge)}</p>` : ''}
        <div class="stand">${tag(p)}<div><h2 class="${f.art === 'alt' ? 'rot' : ''}">${f.lang}</h2>${p.datum == null ? '' : `<p>${f.art === 'alt' ? 'war haltbar' : 'haltbar'} bis ${D.monat(p.datum)}</p>`}</div></div>
        <p class="liegt">${p.tier ? 'Für Tiere, getrennt aufbewahren' : b ? `Liegt ${D.wo(b)}` : 'Noch ohne Box'}</p>
        <dl>${wert('Wirkstoff', p.stoff)}${wert('Hersteller', p.hersteller)}${wert('Rezept', p.rezept && 'verschreibungspflichtig')}${wert('Packungsnummer', p.pzn)}</dl>
        <div class="unten"><button class="haupt" data-tu="entfernen">${f.art === 'alt' ? 'Ist entsorgt' : 'Ist aufgebraucht'}</button><button class="text" data-tu="bearbeiten">Angaben ändern</button></div></div>`;
    },
    artikelliste(o) {
      const ohne = D.stand.packungen.filter(p => !D.boxVon(p));
      const teil = b => {
        const g = new Map(); for (const p of b ? nachDatum({ box: b.nr, altZuerst: false }) : ohne) { const k = JSON.stringify([p.name, p.menge, p.datum]); g.set(k, [...g.get(k) ?? [], p]); }   // gleiche Packungen in einer Zeile
        return `<h2>${!b ? 'Ohne Box' : b === D.KALT ? 'Kühlschrank' : `Box ${b.nr}: ${esc(b.name)}`}</h2>${[...g.values()].map(l => { const p = l[0], alt = D.abgelaufen(p); return `<div class="artikel"><strong>${esc(p.name)}</strong><span class="${alt ? 'rot' : ''}">${p.datum == null ? 'ohne Datum' : `${String(p.datum % 12 + 1).padStart(2, '0')}/${Math.floor(p.datum / 12)}`}</span><small>${[p.stoff && `Wirkstoff: ${esc(p.stoff)}`, [esc(p.menge), zahlwort(l.length), alt && 'abgelaufen'].filter(Boolean).join(', ')].filter(Boolean).join('<br>')}</small></div>`; }).join('') || '<p class="leise leer">Leer</p>'}`;
      };
      return `<div class="rolle">${zurueck()}<h1 tabindex="-1">Artikelliste</h1><div class="papier"><p class="leise">Stand ${new Date().toLocaleDateString('de-DE')}, rechts: haltbar bis</p>${[...D.orte(), ...(ohne.length ? [null] : [])].filter(b => !o.box || b?.nr === o.box).map(teil).join('')}</div><div class="unten"><button class="haupt" data-tu="teilenblatt">Als Datei speichern</button></div></div>`;
    },
    nachtragen(o) {
      const l = D.stand.packungen.filter(D.offen), p = l[0]; if (!p) return seiten.start();
      const ohneBox = !D.boxVon(p), jahr = Math.floor(D.jetzt() / 12), vermutet = fragen.get(p.id) ?? [];
      return `<div class="rolle">${zurueck('Später')}<h1 tabindex="-1">${esc(p.name)}</h1>${l.length > 1 ? `<p class="leise abstand">Danach noch ${zahlwort(l.length - 1)}</p>` : ''}
        ${ohneBox ? `<h2 class="frage">In welche Box?</h2><div class="kisten">${D.boxen().map(b => kiste(b, 'nachbox')).join('')}</div>` : `<h2 class="frage">${vermutet.length === 1 ? `Steht dort ${D.monat(vermutet[0])}?` : 'Bis wann ist sie haltbar?'}</h2>
        ${vermutet.length ? `<div class="antworten">${vermutet.map(d => `<button class="haupt" data-tu="nachdatum" data-w="${d}">${vermutet.length === 1 ? 'Ja, stimmt' : D.monat(d)}</button>`).join('')}</div><p class="leise abstand">Sonst wähle selbst:</p>` : ''}
        ${kacheln('nachjahr', Array.from({ length: 9 }, (_, i) => [jahr - 2 + i, jahr - 2 + i]), o.jahr)}${o.jahr ? kacheln('nachmonat', D.MONATE.map((m, i) => [i, m.slice(0, 3), m]), null) : ''}
        <div class="unten"><button class="text" data-tu="ohnedatum">Datum nicht bekannt</button></div>`}</div>`;
    },
    bearbeiten() {
      const e = entwurf, jahr = Math.floor(D.jetzt() / 12), von = Math.min(jahr - 6, e.datum == null ? jahr : Math.floor(e.datum / 12)), b = D.boxVon(e);
      const wahl = (id, leer, l, w) => `<select class="eingabe" id="${id}" aria-label="${leer}"><option value="">${leer}</option>${l.map(([v, t]) => `<option value="${v}" ${v === w ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
      return `<div class="rolle">${zurueck('Abbrechen')}<h1 tabindex="-1">${e.id ? 'Angaben ändern' : 'Packung eintippen'}</h1>
        <label class="feld"><span>Name</span><input class="eingabe" id="ename" autocomplete="off" autocorrect="off" spellcheck="false" value="${esc(e.name)}"></label>
        <div class="feld"><span>Haltbar bis</span><div class="paar">${wahl('emonat', 'Monat', D.MONATE.map((m, i) => [i, m]), e.monat)}${wahl('ejahr', 'Jahr', Array.from({ length: jahr + 11 - von }, (_, i) => [von + i, von + i]), e.jahr)}</div></div>
        <div class="feld"><span>${b === D.KALT ? 'Kommt in den Kühlschrank' : b && !e.tier ? `Box ${b.nr}, ${esc(b.name)}` : 'Box'}</span><div class="zahlen">${D.boxen().map(x => `<button data-tu="ebox" data-w="${x.nr}" aria-pressed="${b?.nr === x.nr}" aria-label="Box ${x.nr}, ${esc(x.name)}">${x.nr}</button>`).join('')}</div></div>
        <button class="schalter" role="switch" aria-checked="${!!e.kalt && b === D.KALT}" data-tu="ekalt"><span>Kommt in den Kühlschrank</span><i></i></button>
        <label class="feld"><span>Inhalt, zum Beispiel 20 Tabletten</span><input class="eingabe" id="emenge" autocomplete="off" value="${esc(e.menge)}"></label>
        <div class="unten"><p class="fehler" role="alert">${esc(e.fehler ?? '')}</p><button class="haupt" data-tu="sichern">Speichern</button></div></div>`;
    },
    bilanz() {
      const rein = lauf.rein.map(finde).filter(Boolean), offen = D.stand.packungen.filter(D.offen).length, zahl = (t, n, k = '') => n ? `<p class="posten ${k}"><span>${t}</span><b>${n}</b></p>` : '';
      return `<div class="rolle"><h1 tabindex="-1">${rein.length ? `${zahlwort(rein.length)} aufgenommen` : 'Nichts aufgenommen'}</h1><div class="abstand">${D.orte().map(b => zahl(D.wo(b), rein.filter(p => D.boxVon(p)?.nr === b.nr).length)).join('')}${zahl('abgelaufen, aussortiert', lauf.raus, 'rot')}</div>
        <div class="unten">${offen ? `<p>Bei ${offen === 1 ? 'einer Packung' : `${offen} Packungen`} fehlt noch etwas.</p><button class="haupt" data-tu="nachtragen">Jetzt ergänzen</button><button class="text" data-tu="heim">Später</button>` : '<button class="haupt" data-tu="heim">Zum Start</button>'}</div></div>`;
    },
    scannen: () => `<div class="scan"><div class="bild"><video id="video" playsinline muted autoplay></video><div id="probe"></div><div id="rahmen"></div><button class="licht" data-tu="licht" ${scan.licht == null ? 'hidden' : ''}>${scan.licht ? 'Licht aus' : 'Licht an'}</button></div><div class="antwort" aria-live="polite">${antwort()}</div><div class="leiste">${leiste()}</div></div>`,
  };
  const treffer = o => liste(nachDatum({ suche: o.suche }), D.stand.packungen.length ? 'Davon ist nichts da.' : 'Noch ist nichts drin.', true);

  /* ---------- Scannen ---------- */
  /** Liest die Kamera gerade schon die nächste Packung? Dann darf die vorige Box nicht stehen bleiben, sonst landet die neue Packung dort. */
  const liestNaechste = () => scan.phase === 'suchen' && scan.sieht && !lauf.folgt || !!lauf.fremd;
  function antwort() {
    const z = scan, l = lauf, p = l.p, satz = (h, t = '') => `<h1 tabindex="-1">${h}</h1>${t ? `<p class="leise">${t}</p>` : ''}`;
    if (z.phase === 'verboten') return satz('Die Kamera ist nicht erlaubt', 'Erlaube sie in den Einstellungen deines iPhones unter Safari, Kamera. Oder tippe die Packung ein.');
    if (z.phase === 'fehler') return satz(esc(z.hinweis), 'Du kannst die Packung auch eintippen.');
    if (z.phase === 'laden' && !p) return satz('Einen Moment', 'Die Kamera startet.');
    if (z.phase === 'hilfe' && !l.folgt) return satz('Das kann ich nicht lesen', 'Drehe die Packung, geh näher heran oder tippe sie ein.');
    if (l.fremd?.length && p && l.art === 'neu') return `<h1 tabindex="-1">Noch dieselbe Packung?</h1><h2>${esc(p.name)}</h2><div class="datumfrage"><p>Ist sie haltbar bis ${D.monat(l.fremd[0])}?</p><div><button data-tu="datum" data-w="${l.fremd[0]}">Ja</button><button data-tu="keins">Nein</button></div></div>`;
    if (liestNaechste()) return satz('Wird gelesen', 'Halte die Seite mit dem Namen ins Bild.');
    if (!p) return satz('Packung vor die Kamera halten', 'Die Box erscheint von selbst. Danach einfach die nächste Packung nehmen.');
    const name = `<h2>${esc(p.name)}</h2>`, bis = p.datum == null ? '' : `<p>haltbar bis ${D.monat(p.datum)}</p>`, b = D.boxVon(p);
    if (l.art === 'alt') return `<h1 tabindex="-1" class="rot">Abgelaufen</h1><p class="zusatz">Nicht einräumen</p><div class="allein">${Dinge.packung(p)}</div>${name}<p>war haltbar bis ${D.monat(p.datum)}</p><button class="text" data-tu="trotzdem">Trotzdem aufnehmen</button>`;
    if (l.art === 'tier') return `<h1 tabindex="-1">Kommt in keine Box</h1><p class="zusatz">Für Tiere, getrennt aufbewahren</p><div class="allein">${Dinge.packung(p)}</div>${name}${bis}`;
    if (l.art === 'doppelt') return `<h1 tabindex="-1">Gerade schon gescannt</h1><p class="zusatz">Liegt ${D.wo(b)}</p><div class="allein">${Dinge.packung(p)}</div>${name}${bis}<button class="text" data-tu="nocheine">Das ist noch eine davon</button>`;
    // Datum: gelesen, zum Bestätigen oder später
    const datum = p.datum != null ? bis : l.daten.length ? `<div class="datumfrage"><p>${l.daten.length === 1 ? `Steht dort ${D.monat(l.daten[0])}?` : 'Welches Datum steht dort?'}</p><div>${l.daten.slice(0, 2).map(d => `<button data-tu="datum" data-w="${d}">${l.daten.length === 1 ? 'Ja' : D.monat(d)}</button>`).join('')}<button data-tu="keins">Nein</button></div></div>` : `<p class="leise">${l.folgt ? 'Zeig noch das Datum' : 'Datum trägst du am Ende ein'}</p>`;
    if (!b) return `<h1 tabindex="-1">In welche Box?</h1>${name}<div class="kisten eng">${D.boxen().map(x => kiste(x, 'boxwahl')).join('')}</div>${datum}`;
    return `<h1 tabindex="-1">${b === D.KALT ? 'Kommt in den Kühlschrank' : `Kommt in Box ${b.nr}`}</h1>${b === D.KALT ? Dinge.kuehlschrank(p) : Dinge.box(p, b.nr)}${name}${datum}`;
  }
  const leiste = () => `${lauf.p?.id && ['neu', 'doppelt'].includes(lauf.art) && !liestNaechste() && !['hilfe', 'fehler', 'verboten'].includes(scan.phase) ? '<button class="text" data-tu="aendernneu">Ändern</button>' : '<button class="text" data-tu="eintippen">Eintippen</button>'}<button class="haupt" data-tu="fertig">Fertig</button>`;
  /** Nur den unteren Teil erneuern, das Livebild bleibt stehen */
  function male(fall = false) {
    if (hier().s !== 'scannen') return; const a = $('.antwort'), neu = antwort(), fuss = leiste();
    if (a.stand !== neu) { a.innerHTML = a.stand = neu; a.scrollTop = 0; } const f = $('.leiste'); if (f.stand !== fuss) f.innerHTML = f.stand = fuss;
    $('#rahmen').classList.toggle('gut', !!lauf.folgt); if (fall) Bewegen.hinein($('.ort'));
  }
  function scanstand(z) {
    if (hier().s !== 'scannen') return;
    if (z.packung) return gefunden(z.packung);
    if (z.nachtrag) return nachtrag(z.nachtrag, z.daten);
    if (z.fremd) { lauf.fremd = z.daten; return male(); }
    if (z.ende) { lauf.folgt = false; lauf.daten = []; lauf.fremd = null; scan.sieht = false; scan.name = null; return male(); }
    Object.assign(scan, z); if (z.phase === 'weglegen') { lauf.folgt = false; scan.sieht = false; }
    if (liestNaechste() && lauf.p && !lauf.fremd) { lauf.davor = { p: lauf.p, art: lauf.art }; lauf.p = lauf.art = null; }
    if (z.phase === 'weglegen') lauf.fremd = null;
    if (z.phase === 'weglegen' && !lauf.p && lauf.davor) Object.assign(lauf, lauf.davor);   // nur umgedreht: Die Box ist wieder da
    if ('licht' in z) { const k = $('[data-tu=licht]'); k.hidden = scan.licht == null; k.textContent = scan.licht ? 'Licht aus' : 'Licht an'; }
    male();
  }
  /** Eine Packung ist erkannt: gleich aufnehmen und die Box zeigen */
  function gefunden(p) {
    const vorige = finde(lauf.letzte); lauf.folgt = true; lauf.daten = []; lauf.davor = lauf.fremd = null; scan.phase = 'suchen';
    if (p.tier) { lauf.art = 'tier'; lauf.p = p; return male(); }
    if (p.datum != null && D.abgelaufen(p)) return aussortiert(p);
    if (vorige && D.gleich(vorige, p)) { if (vorige.datum == null && p.datum != null) D.aendern(vorige.id, { datum: p.datum }); lauf.art = 'doppelt'; lauf.p = vorige; lauf.nochmal = p; return male(); }
    aufnehmen(p);
  }
  function aufnehmen(p) { const q = D.neu(p); lauf.art = 'neu'; lauf.p = q; lauf.letzte = q.id; lauf.rein.push(q.id); navigator.storage?.persist?.().catch(() => {}); male(true); }   // persist bittet den Browser, die Liste nicht von selbst zu löschen
  function aussortiert(p) { lauf.art = 'alt'; lauf.p = { ...p, id: null }; lauf.raus++; lauf.letzte = null; male(); Bewegen.klang.achtung(); }
  /** Dieselbe Packung, aber jetzt mit mehr Angaben */
  function nachtrag(q, daten = []) {
    if (!lauf.folgt || !lauf.p) return; lauf.fremd = null; const p = lauf.p, vorher = D.boxVon(p)?.nr;
    if (lauf.art === 'doppelt') { Object.assign(lauf.nochmal, q); if (p.datum == null && q.datum != null) D.aendern(p.id, { datum: q.datum }); return male(); }
    if (lauf.art !== 'neu') return;
    if (q.tier) { D.weg(p.id); lauf.rein = lauf.rein.filter(i => i !== p.id); lauf.letzte = null; lauf.art = 'tier'; lauf.p = { ...q, id: null }; return male(); }
    if (q.datum != null && D.abgelaufen(q) && p.datum == null) { D.weg(p.id); lauf.rein = lauf.rein.filter(i => i !== p.id); return aussortiert({ ...p, ...q }); }
    const { datum, ...rest } = q; D.aendern(p.id, { ...rest, datum: p.datum ?? datum, kalt: p.kalt || q.kalt });
    lauf.daten = p.datum == null ? daten : []; if (p.datum != null) fragen.delete(p.id); else if (daten.length) fragen.set(p.id, daten);
    male(D.boxVon(p)?.nr !== vorher);
  }

  /* ---------- Blätter von unten ---------- */
  const letzte = () => D.stand.gesichert ? `Zuletzt am ${new Date(D.stand.gesichert.am).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}.` : 'Noch nie gesichert.';
  const blaetter = {
    teilen: o => `<h2>${o.box ? `Liste von Box ${o.box}` : 'Ganze Liste'}</h2><p class="leise">Gib sie nur an Leute, denen du vertraust.</p><button class="haupt" data-tu="teilen" data-w="pdf">PDF zum Ausdrucken</button><button class="text" data-tu="teilen" data-w="excel">Excel-Tabelle</button><button class="text" data-tu="blattzu">Abbrechen</button>`,
    sichern: () => `<h2>Liste sichern</h2><p>Die Liste liegt nur in diesem Browser. Sie kann verloren gehen, wenn du dort die Websitedaten löschst oder die Seite lange nicht öffnest. Speichere deshalb ab und zu eine Sicherung, am besten in der App „Dateien“. Wer die Datei hat, kann die Liste lesen.</p>${D.stand.packungen.length ? `<p class="leise">${letzte()}</p>` : ''}<p class="fehler" role="alert">${esc(blatt.fehler ?? '')}</p>${D.stand.packungen.length ? '<button class="haupt" data-tu="sichernjetzt">Sicherung speichern</button>' : ''}<button class="text" data-tu="ladewahl">Sicherung laden</button><button class="text" data-tu="blattzu">Abbrechen</button>`,
    laden: () => `<h2>Liste ersetzen?</h2><p>Die Sicherung${blatt.am ? ` vom ${blatt.am.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''} hat ${zahlwort(blatt.neu.packungen.length)}. Deine jetzige Liste mit ${zahlwort(D.stand.packungen.length)} wird dadurch ersetzt.</p><button class="haupt" data-tu="ersetzen">Liste ersetzen</button><button class="text" data-tu="blattzu">Abbrechen</button>`,
    umraeumen: () => `<h2>${zahlwort(blatt.l.length, 'Packung wechselt', 'Packungen wechseln')} die Box</h2><ul>${blatt.l.map(x => `<li><strong>${esc(x.p.name)}</strong><br>${x.von ? `von Box ${x.von.nr} ` : ''}${x.nach ? `in Box ${x.nach.nr}` : 'braucht eine neue Box'}</li>`).join('')}</ul><button class="haupt" data-tu="blattzu">Erledigt</button>`,
  };
  const schleier = () => blatt ? `<div class="schleier"><div class="blatt" role="dialog" aria-modal="true">${blaetter[blatt.art](hier())}</div></div>` : '';

  /* ---------- Zeigen ---------- */
  function zeige(ziel = 0) {
    const o = hier(); app.innerHTML = seiten[o.s](o) + schleier(); const r = $('.rolle'); if (r) r.scrollTop = ziel;
    const k = blatt ? $('.schleier h2') : $('h1'); k?.setAttribute('tabindex', '-1'); k?.focus({ preventScroll: true });
  }
  const geh = (s, o = {}) => { hier().hoehe = $('.rolle')?.scrollTop ?? 0; if (s !== 'packung') meldung = null; weg.push({ s, ...o }); zeige(); };
  const nurBild = () => zeige($('.rolle')?.scrollTop ?? 0);
  const halte = s => { nurBild(); $(s)?.focus({ preventScroll: true }); };
  const heim = () => { quelle?.aus(); quelle = null; weg = [{ s: 'start' }]; zeige(); };
  function starteScan() {
    scan = { phase: quelle ? 'weglegen' : 'laden', name: null, datum: null, licht: null }; weg = [{ s: 'start' }, { s: 'scannen' }]; zeige();
    quelle ??= App.kamera(scanstand); Bewegen.wecken(); quelle.an($('#video'), $('#rahmen'), $('#probe')); male();
  }
  const lies = () => { const e = entwurf; e.name = $('#ename').value.trim(); e.menge = $('#emenge').value.trim(); const m = $('#emonat').value, j = $('#ejahr').value; e.monat = m === '' ? null : +m; e.jahr = j === '' ? null : +j; };
  const formular = p => { entwurf = { name: '', menge: '', thema: null, box: null, ...p, monat: p.datum == null ? null : p.datum % 12, jahr: p.datum == null ? null : Math.floor(p.datum / 12) }; };
  /** Gelesene Datei: leere Liste gleich füllen, sonst erst fragen */
  function geladen(text) {
    const s = D.lesen(text);
    if (!s) { blatt = { art: 'sichern', fehler: 'Diese Datei ist keine Sicherung der Hausapotheke.' }; return nurBild(); }
    blatt = { art: 'laden', ...s }; if (!D.stand.packungen.length) return tu.ersetzen(); nurBild();
  }
  const ergaenzt = (p, w) => { D.aendern(p.id, w); if (w.datum != null) fragen.delete(p.id); if (D.stand.packungen.some(D.offen)) { hier().jahr = null; zeige(); } else tu.zurueck(); };
  const dran = () => D.stand.packungen.find(D.offen);

  /** wunsch merkt sich die Schalter, damit kurz „2“ antippen nicht die Kinder-Box kostet */
  const boxenwahl = () => { const { anzahl, kinder, arzt } = D.stand; entwurf = { anzahl, kinder, arzt, wunsch: { kinder, arzt } }; };

  const tu = {
    zurueck() {
      const o = weg.pop(); if (!weg.length) weg = [{ s: 'start' }];
      if (hier().s === 'scannen') return starteScan(); if (hier().s === 'bilanz' && !D.stand.packungen.some(D.offen)) return heim();
      if (o.s !== 'packung') meldung = null; zeige(hier().hoehe);
    },
    heim, box: w => geh('box', { box: w }), haltbar: () => geh('haltbar'), packung: w => geh('packung', { id: w }), artikelliste: w => geh('artikelliste', { box: w }),
    suche() { geh('suche', { suche: '' }); $('input').focus(); },
    auf() { hier().auf = !hier().auf; halte('.auf'); },
    einrichten() { boxenwahl(); geh('einrichten'); },
    anzahl(w) { const { wunsch } = entwurf; entwurf = { ...D.mitAnzahl(+w, wunsch), wunsch }; halte(`[data-tu=anzahl][data-w="${w}"]`); },
    schalter(w) { const e = D.mitSchalter(w, entwurf); entwurf = { ...e, wunsch: { kinder: e.kinder, arzt: e.arzt } }; halte(`[data-tu=schalter][data-w=${w}]`); },
    einrichtenfertig() { const { wunsch, ...e } = entwurf, l = D.einteilen(e); weg = [{ s: 'start' }]; blatt = l.length ? { art: 'umraeumen', l } : null; zeige(); },
    scannen() { meldung = null; lauf = { art: null, p: null, folgt: false, daten: [], rein: [], raus: 0, letzte: null }; starteScan(); },
    licht: () => quelle.licht(),
    datum(w) { lauf.fremd = null; if (D.abgelaufen({ datum: +w })) nachtrag({ ...lauf.p, datum: +w }); else { D.aendern(lauf.p.id, { datum: +w }); fragen.delete(lauf.p.id); lauf.daten = []; male(); } quelle?.waehle(+w); },
    keins() { if (lauf.fremd) { lauf.fremd = []; return male(); } fragen.delete(lauf.p.id); lauf.daten = []; quelle?.keins(); male(); },
    boxwahl(w) { D.aendern(lauf.p.id, { box: w }); male(true); },
    trotzdem() { const { id, ...p } = lauf.p; lauf.raus--; aufnehmen(p); },
    nocheine() { aufnehmen({ ...lauf.p, ...lauf.nochmal, id: undefined, datum: lauf.nochmal.datum ?? null }); },
    eintippen() { const { name, datum, halb } = scan; quelle?.pause(); formular({ ...halb, name: name ?? '', datum: datum ?? null }); geh('bearbeiten'); },
    aendernneu() { quelle?.pause(); formular(finde(lauf.p.id)); geh('bearbeiten'); },
    bearbeiten() { formular(finde(hier().id)); geh('bearbeiten'); },
    ebox(w) { lies(); entwurf.box = w; entwurf.tier = false; halte(`[data-tu=ebox][data-w="${w}"]`); },
    ekalt() { lies(); const an = D.boxVon(entwurf) === D.KALT; entwurf.kalt = !an; entwurf.box = null; halte('[data-tu=ekalt]'); },
    sichern() {
      lies(); const e = entwurf; e.fehler = !e.name ? 'Bitte gib einen Namen ein.' : (e.monat == null) !== (e.jahr == null) ? 'Bitte wähle Monat und Jahr.' : '';
      if (!e.fehler && !D.boxVon(e) && !e.tier) { const r = Sortieren.sortiere({ name: `${e.name} ${e.menge}`, texte: [] }); if (r.tier) e.tier = true; else if (r.thema) Object.assign(e, { thema: r.thema, kind: !!r.kind, zweck: r.zweck ?? null }); if (!D.boxVon(e) && !e.tier) e.fehler = 'Bitte wähle eine Box.'; }
      if (e.fehler) { nurBild(); $('.fehler').scrollIntoView({ block: 'nearest' }); return; }
      const { fehler, monat, jahr, ...p } = e; p.datum = monat == null ? null : jahr * 12 + monat; if (p.datum != null) p.ohneDatum = false; weg.pop();
      if (p.id) { D.aendern(p.id, p); fragen.delete(p.id); if (hier().s !== 'scannen') return zeige(hier().hoehe); starteScan(); lauf.p = finde(p.id); lauf.daten = []; return male(); }
      starteScan(); if (p.tier) { lauf.art = 'tier'; lauf.p = p; male(); } else if (D.abgelaufen(p)) aussortiert(p); else aufnehmen(p);   // eingetippt: die Box zeigen wie nach dem Scannen
    },
    fertig() { quelle?.aus(); quelle = null; if (!lauf.rein.length && !lauf.raus) return heim(); weg = [{ s: 'bilanz' }]; zeige(); },
    nachtragen: () => geh('nachtragen'),
    nachbox: w => ergaenzt(dran(), { box: w }), nachdatum: w => ergaenzt(dran(), { datum: +w }), ohnedatum: () => ergaenzt(dran(), { ohneDatum: true }),
    nachjahr(w) { hier().jahr = +w; halte(`[data-tu=nachjahr][data-w="${w}"]`); }, nachmonat: w => ergaenzt(dran(), { datum: hier().jahr * 12 + +w }),
    entfernen() { const p = finde(hier().id), zurueckholen = D.weg(p.id); weg.pop(); meldung = { text: `${p.name} ist raus.`, zurueckholen }; zeige(hier().hoehe); },
    rueckgaengig() { meldung.zurueckholen(); meldung = null; nurBild(); },
    teilenblatt() { blatt = { art: 'teilen' }; nurBild(); }, blattzu() { blatt = null; nurBild(); }, sicherblatt() { blatt = { art: 'sichern' }; nurBild(); },
    async sichernjetzt() { try { if (await Ausgabe.teilen('sicherung') === false) return; D.gesichert(); blatt = null; } catch (e) { console.error(e); blatt = { art: 'sichern', fehler: 'Das Speichern hat nicht geklappt. Versuche es noch einmal.' }; } nurBild(); },
    ladewahl() {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
      i.onchange = async () => { const d = i.files[0]; if (d) geladen(d.size < 5e6 ? await d.text().catch(() => '') : ''); }; i.click();
    },
    ersetzen() { const leer = !D.stand.packungen.length, n = blatt.neu.packungen.length, zurueckholen = D.ersetzen(blatt.neu); blatt = null; meldung = leer ? null : { text: `${zahlwort(n)} geladen.`, zurueckholen }; weg = [{ s: 'start' }]; zeige(); },
    async teilen(w) { try { await Ausgabe.teilen(w, hier().box); } catch (e) { console.error(e); } blatt = null; nurBild(); },
  };
  app.addEventListener('click', e => { if (e.target.classList.contains('schleier') && blatt?.art !== 'umraeumen') return tu.blattzu(); const k = e.target.closest('[data-tu]'); if (k && !k.disabled) tu[k.dataset.tu](k.dataset.w); });
  app.addEventListener('input', e => { if (e.target.type !== 'search') return; hier().suche = e.target.value; $('#treffer').innerHTML = treffer(hier()); });
  app.addEventListener('keydown', e => { if (e.key === 'Escape' && blatt) tu.blattzu(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && hier().s === 'scannen') quelle?.wieder?.(); });

  const los = () => { if (!D.stand.fertig) { boxenwahl(); weg = [{ s: 'einrichten' }]; } else weg = [{ s: 'start' }]; blatt = meldung = null; fragen.clear(); quelle?.aus(); quelle = null; zeige(); };
  return { los, tu, zeige, scanstand, geladen, get stand() { return { weg, scan, entwurf, blatt, lauf }; }, kamera: null, hinweis: '' };
})();
