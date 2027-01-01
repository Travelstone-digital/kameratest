// Oberfläche. Sechs Bildschirme: Boxen festlegen, Start, Scannen, Ergebnis, Liste, Packung. Zeichnungen kommen aus zeichnen.js, Bewegung und Ton aus bewegen.js.
const App = (() => {
  const app = document.getElementById('app'), $ = s => app.querySelector(s), D = Daten, Z = Zeichnen;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`);
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const ZUR = svg('M15 5l-7 7 7 7'), HAKEN = svg('M5 12.5l4.5 4.5L19 7.5'), PLUS = svg('M12 4v16M4 12h16'), MINUS = svg('M4 12h16');
  const zahlwort = (n, e = 'Packung', m = 'Packungen') => `${n} ${n === 1 ? e : m}`;
  const nr = (b, k = '') => `<b class="nr ${k} f${b?.nr ?? 'x'}">${b?.nr ?? '?'}</b>`;
  const hinweis = () => App.hinweis ? `<p class="leise hinweis">${esc(App.hinweis)}</p>` : '';
  const zurueck = t => `<div class="leiste"><button data-tu="zurueck">${ZUR}${t}</button>`;
  let weg = [{ s: 'start' }], blatt = null, meldung = null, scan = null, entwurf = null, quelle = null, flug = null, offen = null, zuletzt = null, doppelt = false, uhr = 0, pausiert = false;   // zuletzt: vorige Packung dieser Runde (mit id, wenn aufgenommen); doppelt: gleiche Packung noch einmal erkannt; uhr: automatisch weiter; flug: Packung soll gleich in die Box fallen; offen: Deckel waren beim letzten Start offen
  const hier = () => weg.at(-1), ZEIT = 3000;   // Millisekunden: so lange steht das Ergebnis ohne Knopf
  /** Ohne Knopf weiter? Nur wenn alles klar ist. Abgelaufenes, Tiermittel und Rückfragen warten immer. */
  const vonselbst = () => !!D.stand.ohneKnopf && hier().s === 'ergebnis' && !doppelt && !entwurf.tier && !!D.boxVon(entwurf) && !D.abgelaufen(entwurf);

  /* ---------- Bildschirme ---------- */
  const seiten = {
    start() {
      const l = D.stand.packungen, alt = l.filter(D.abgelaufen), bald = l.filter(p => D.frist(p).art === 'bald').length, boxen = D.boxen(), verb = bald === 1 ? 'läuft' : 'laufen';
      const satz = !l.length ? 'Hausapotheke' : alt.length === 1 ? `${esc(Z.kurz(alt[0].name))} ist abgelaufen.` : alt.length ? `${alt.length} Packungen sind abgelaufen.` : 'Alles haltbar.';
      return `<div class="uhr"></div><div class="rolle"><div class="lage"><h1 class="kopf" tabindex="-1">${satz}</h1>${alt.length ? `<button class="zeigen" data-tu="${alt.length === 1 ? 'packung' : 'liste'}" data-w="${alt.length === 1 ? alt[0].id : 'datum'}">Zeigen</button>` : ''}</div>
        ${l.length ? `${bald ? `<p class="leise dazu">${alt.length ? `Dazu ${verb} ${bald} bald ab.` : `${bald} ${verb} bald ab.`}</p>` : ''}<button class="suchfeld" data-tu="liste" data-w="suche">Suchen</button>` : '<p class="leise">Halte die erste Packung vor die Kamera. Die App sagt dir, in welche Box sie kommt.</p>'}
        <div class="regal${boxen.length > 4 ? ' drei' : ''}">${boxen.map(b => { const d = l.filter(p => D.boxVon(p)?.nr === b.nr), n = d.filter(D.abgelaufen).length; return `<button class="fach" data-tu="box" data-w="${b.nr}"><span class="sr">Box ${b.nr}</span>${Z.box(b.nr, d, !alt.length)}<span class="brett"><strong>${esc(b.name)}</strong>${n ? `<span class="altband">${n} abgelaufen</span>` : `<span class="leise">${d.length ? zahlwort(d.length) : 'leer'}</span>`}</span></button>`; }).join('')}</div>
        ${l.length ? '<div class="kacheln"><button class="kachel" data-tu="liste" data-w="datum">Haltbarkeit</button><button class="kachel" data-tu="liste" data-w="box">Artikelliste</button></div>' : ''}
        <button class="still" data-tu="einrichten">Boxen ändern</button>${hinweis()}</div>
        <div class="fuss">${band()}<button class="haupt" data-tu="scannen">Packung scannen</button></div>`;
    },
    einrichten() {
      const e = entwurf, erst = !D.stand.fertig, min = Boxen.mindest(e.arzt);
      const schalter = (k, t) => `<button class="schalter" role="switch" aria-checked="${e[k]}" data-tu="schalter" data-w="${k}">${t}<i></i></button>`;
      return `<div class="uhr"></div>${erst ? '' : zurueck('Zurück') + '</div>'}<div class="rolle"><h1 class="${erst ? 'kopf' : ''}" tabindex="-1">Wie viele Boxen hast du?</h1>
        <div class="zahl"><button data-tu="weniger" aria-label="Eine Box weniger" ${e.anzahl <= min ? 'disabled' : ''}>${MINUS}</button><output>${e.anzahl}</output><button data-tu="mehr" aria-label="Eine Box mehr" ${e.anzahl >= Boxen.MAX ? 'disabled' : ''}>${PLUS}</button></div>
        ${schalter('kinder', 'Dazu eine Box für Kinder')}${schalter('arzt', 'Eine Box nur für ärztlich Verordnetes')}<br>
        ${D.boxen({ ...D.stand, ...e }).map(b => `<div class="vorschaubox">${nr(b, 'klein')}${esc(b.name)}</div>`).join('')}${hinweis()}</div>
        <div class="fuss"><button class="haupt" data-tu="einrichtenfertig">${erst ? 'Weiter' : 'Sichern'}</button></div>`;
    },
    liste(o) {
      const b = o.box ? D.boxen().find(x => x.nr === o.box) : null, g = D.gruppen({ box: o.box ?? null, nach: o.nach, suche: o.suche, altZuerst: !!o.box || !o.suche }), n = g.reduce((s, x) => s + x.l.length, 0);
      const knopf = (k, t) => `<button data-tu="nach" data-w="${k}" aria-pressed="${o.nach === k}">${t}</button>`;
      const oben = `<div class="uhr"></div>${zurueck('Start')}${n ? '<button data-tu="teilenblatt">Teilen</button>' : ''}</div>`;
      return `${oben}<div class="rolle">${b ? `<div class="boxkopf">${Z.box(b.nr, D.stand.packungen.filter(p => D.boxVon(p)?.nr === b.nr))}<div><p class="leise">Box ${b.nr}</p><h1 tabindex="-1">${esc(b.name)}</h1></div></div>` : `<h1 tabindex="-1">Artikelliste</h1><br><input class="suchfeld" type="search" placeholder="Suchen" aria-label="Suchen" autocomplete="off" autocorrect="off" enterkeyhint="search" value="${esc(o.suche)}">`}
        <div class="wahl" role="group" aria-label="Sortieren">${b ? '' : knopf('box', 'Box')}${knopf('datum', 'Haltbarkeit')}${knopf('name', 'Name')}</div>
        <div id="treffer">${treffer(o, g, n)}</div></div>${meldung ? `<div class="fuss">${band()}</div>` : ''}`;
    },
    packung(o) {
      const p = D.stand.packungen.find(x => x.id === o.id); if (!p) return seiten.start();
      const b = D.boxVon(p), f = D.frist(p), zeile = (t, w) => w ? `<div><dt>${t}</dt><dd>${esc(w)}</dd></div>` : '';
      return `<div class="uhr"></div>${zurueck('Zurück')}<button data-tu="bearbeiten">Ändern</button></div><div class="rolle"><div class="schau">${Z.pack(p)}</div><h1 tabindex="-1">${esc(p.name)}</h1>
        <div class="ort">${nr(b)}<div>${p.tier ? '<strong>Keine Box</strong>Für Tiere, getrennt aufbewahren' : b ? `<strong>Box ${b.nr}</strong>${esc(b.name)}` : '<strong>Noch keine Box</strong>Tippe auf Ändern'}</div></div>
        <p class="frist ${f.art}">${f.lang}</p>${p.datum == null ? '' : `<p>${f.art === 'alt' ? 'War haltbar' : 'Haltbar'} bis ${D.monat(p.datum)}</p>`}
        <dl class="daten">${zeile('Inhalt', p.menge)}${zeile('Wirkstoff', p.stoff)}${zeile('Rezept', p.rezept && 'verschreibungspflichtig')}${zeile('Packungsnummer', p.pzn)}</dl></div>
        <div class="fuss"><button class="${f.art === 'alt' ? 'haupt' : 'neben'}" data-tu="entfernen">Aus der Liste nehmen</button></div>`;
    },
    bearbeiten() {
      const e = entwurf, jahr = Math.floor(D.jetzt() / 12), von = Math.min(jahr - 6, e.datum == null ? jahr : Math.floor(e.datum / 12)), b = D.boxVon(e);
      const wahl = (id, leer, l, w) => `<select class="eingabe" id="${id}" aria-label="${leer}"><option value="">${leer}</option>${l.map(([v, t]) => `<option value="${v}" ${v === w ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
      return `<div class="uhr"></div>${zurueck('Abbrechen').replace(ZUR, '&nbsp;')}</div><div class="rolle"><h1 tabindex="-1">${e.id ? 'Packung ändern' : 'Packung eintragen'}</h1>
        <label class="feld"><span>Name</span><input class="eingabe" id="ename" autocomplete="off" autocorrect="off" spellcheck="false" value="${esc(e.name)}"></label>
        <div class="feld"><span>Haltbar bis</span><div class="paar">${wahl('emonat', 'Monat', D.MONATE.map((m, i) => [i, m]), e.monat)}${wahl('ejahr', 'Jahr', Array.from({ length: jahr + 11 - von }, (_, i) => [von + i, von + i]), e.jahr)}</div></div>
        <div class="feld"><span>Box${b && !e.tier ? ` ${b.nr}, ${esc(b.name)}` : ''}</span><div class="nrwahl">${D.boxen().map(x => `<button class="f${x.nr}" data-tu="ebox" data-w="${x.nr}" aria-pressed="${b?.nr === x.nr}" aria-label="Box ${x.nr}, ${esc(x.name)}">${x.nr}</button>`).join('')}</div></div>
        <label class="feld"><span>Inhalt, zum Beispiel 20 Tabletten</span><input class="eingabe" id="emenge" autocomplete="off" value="${esc(e.menge)}"></label>
        <p class="fehler" role="alert">${esc(e.fehler ?? '')}</p></div><div class="fuss"><button class="haupt" data-tu="sichern">Sichern</button></div>`;
    },
    scannen: () => scanseite(), ergebnis: () => ergebnis(),
  };
  const treffer = (o, g, n) => {
    const q = o.suche.trim(), alt = g.flatMap(x => x.l).filter(D.abgelaufen).length, gut = n - alt;
    const satz = !q ? '' : `<p class="antwort" aria-live="polite">${!n ? 'Nein, nicht vorhanden.' : gut ? `Ja, ${zahlwort(gut)}${alt ? `, dazu ${alt} abgelaufen` : ''}.` : `Nur abgelaufen: ${zahlwort(alt)}.`}</p>`;
    if (!n && !q) return '<br><p class="leise">Hier ist noch nichts drin.</p>';
    return satz + g.map(x => `${x.titel ? `<div class="gruppe${x.alt ? ' alt' : ''}">${o.nach === 'box' ? nr(x.box, 'klein') : ''}<h2>${esc(x.titel)}</h2></div>` : ''}${x.l.map(p => { const f = D.frist(p); return `<button class="packung${f.art === 'alt' ? ' vorbei' : ''}" data-tu="packung" data-w="${p.id}">${o.box || o.nach === 'box' ? '' : nr(D.boxVon(p), 'klein')}<i class="foto">${Z.pack(p)}</i><span><strong>${esc(p.name)}</strong><span class="zwei"><span class="${f.art === 'gut' ? '' : 'bald'}">${f.art === 'alt' && !x.alt ? 'abgelaufen, ' : ''}${f.art === 'bald' && o.nach === 'datum' ? `bis ${D.monat(p.datum)}` : f.kurz}</span>${p.menge ? `<span class="leise">${esc(p.menge)}</span>` : ''}</span></span></button>`; }).join('')}`).join('');
  };
  const band = () => meldung ? `<div class="meldung" role="status"><span>${esc(meldung.text)}</span><button data-tu="rueckgaengig">Rückgängig</button></div>` : '';

  /* ---------- Scannen ---------- */
  // Zustand der Kamera: { phase: 'laden'|'suchen'|'datum'|'hilfe'|'weglegen'|'verboten'|'fehler', name, datum, daten, hinweis, licht }
  function scanfuss() {
    const z = scan, li = (ok, t) => `<li class="${ok ? 'gut' : ''}"><i>${HAKEN}</i>${esc(t)}</li>`, funde = `<ul class="funde">${li(z.name, z.name || 'Name')}${li(z.datum != null, z.datum == null ? 'Haltbar bis' : `bis ${D.monat(z.datum)}`)}</ul>`;
    const eintippen = '<button class="neben" data-tu="eintippen">Lieber eintippen</button>';
    if (z.phase === 'verboten') return `<p>Die Kamera ist nicht erlaubt.</p><p class="kleiner">Du kannst sie in den Einstellungen deines iPhones unter Safari, Kamera erlauben. Oder du tippst alles ein.</p><div class="antworten"><button data-tu="eintippen">Packung eintippen</button></div>`;
    if (z.phase === 'fehler') return `<p>${esc(z.hinweis)}</p><div class="antworten"><button data-tu="eintippen">Packung eintippen</button></div>`;
    const wahl = `<button class="schalter" role="switch" aria-checked="${!!D.stand.ohneKnopf}" data-tu="ohneknopf">Automatisch weiter<i></i></button>`;
    if (z.phase === 'laden') return `<p>Einen Moment, die Kamera startet.</p>${eintippen}${wahl}`;
    const p = D.stand.ohneKnopf && zuletzt?.id ? D.stand.packungen.find(x => x.id === zuletzt.id) : null, davor = p ? `<div class="davor">${nr(D.boxVon(p), 'klein')}<span>${esc(p.name)}</span><button data-tu="davoraendern">Ändern</button></div>` : '';
    if (z.phase === 'weglegen') return `<p>${z.lange ? 'Nimm die letzte Packung kurz aus dem Bild.' : 'Gemerkt. Jetzt die nächste Packung zeigen.'}</p>${davor}${eintippen}${wahl}`;
    if (z.phase === 'datum' && z.daten.length === 1) return `<p>Steht dort ${D.monat(z.daten[0])}?</p><div class="antworten"><button data-tu="datum" data-w="${z.daten[0]}">Ja, stimmt</button><button data-tu="keins">Nein</button></div>`;
    if (z.phase === 'datum') return `<p>Ich bin nicht sicher. Welches Datum steht drauf?</p><div class="antworten">${z.daten.map(d => `<button data-tu="datum" data-w="${d}">${D.monat(d)}</button>`).join('')}</div><button class="neben" data-tu="keins">Keins davon</button>`;
    if (z.phase === 'hilfe') return `<p>${z.name ? 'Das Datum kann ich nicht lesen.' : 'Das kann ich nicht lesen.'}</p>${z.name || z.datum != null ? funde : ''}<div class="antworten"><button data-tu="eintippen">${z.name ? 'Datum eintippen' : 'Eintippen'}</button></div><button class="neben" data-tu="weitersuchen">Weiter versuchen</button>`;
    const nichts = !z.name && z.datum == null;
    return `<p>${nichts ? (davor ? 'Jetzt die nächste Packung zeigen' : 'Packung in den Rahmen halten') : z.datum == null ? 'Jetzt die Seite mit dem Datum zeigen' : !z.name ? 'Jetzt die Vorderseite zeigen' : 'Packung in den Rahmen halten'}</p>${nichts && davor || funde}${eintippen}${wahl}`;
  }
  const scanseite = () => `<div class="scan seite"><div class="uhr"></div><div class="leiste"><button data-tu="zurueck">Fertig</button><button data-tu="licht" ${scan.licht == null ? 'hidden' : ''}>${scan.licht ? 'Licht aus' : 'Licht an'}</button></div>
      <h1 class="sr" tabindex="-1" hidden>Packung scannen</h1><div class="bild"><video id="video" playsinline muted autoplay></video><div id="probe"></div><div id="rahmen"></div></div><div class="scanfuss" aria-live="polite">${scanfuss()}</div></div>`;
  function scanstand(z) {
    if (hier().s !== 'scannen') return; const vorher = scanfuss(); Object.assign(scan, z);
    if (z.packung) return gefunden(z.packung);
    const neu = scanfuss(); if (neu !== vorher) $('.scanfuss').innerHTML = neu;
    if ('licht' in z) { const k = $('[data-tu=licht]'); k.hidden = scan.licht == null; k.textContent = scan.licht ? 'Licht aus' : 'Licht an'; }
  }
  const gleich = (a, b) => a.datum === b.datum && (a.pzn && b.pzn ? a.pzn === b.pzn : D.einfach(a.name).split(' ')[0] === D.einfach(b.name).split(' ')[0]);
  function gefunden(p) { entwurf = { box: null, ...p }; doppelt = !!zuletzt && gleich(zuletzt, p); flug = { von: $('#rahmen')?.getBoundingClientRect() ?? null }; hier().s = 'ergebnis'; quelle?.pause(); zeige(); }

  /* ---------- Ergebnis ---------- */
  function ergebnis() {
    const p = entwurf, b = D.boxVon(p), alt = D.abgelaufen(p);
    const daten = `<h2>${esc(p.name)}</h2>${p.menge ? `<p>${esc(p.menge)}</p>` : ''}<p class="bis">${alt ? 'war haltbar' : 'haltbar'} bis ${D.monat(p.datum)}</p>`;
    if (doppelt) return `<div class="seite erg"><div class="uhr"></div><h1 tabindex="-1">Noch so eine?</h1><p>Die Packung davor war genauso.</p><div class="buehne"><div class="rein allein">${Z.pack(p)}</div></div><div class="blatt">${daten}<button class="haupt" data-tu="nocheine">Ja, noch eine</button><button class="neben" data-tu="dieselbe">Nein, es ist dieselbe</button></div></div>`;
    if (p.tier) return `<div class="seite erg"><div class="uhr"></div><h1 tabindex="-1">Kommt in keine Box</h1><p>Für Tiere. Bitte getrennt von euren Mitteln aufbewahren.</p><div class="buehne"><div class="rein allein">${Z.pack(p)}</div></div><div class="blatt">${daten}<button class="haupt" data-tu="naechste" data-w="weg">Nächste Packung</button><div class="paar"><button class="neben" data-tu="aendernneu">Ändern</button><button class="neben" data-tu="fertig" data-w="weg">Fertig</button></div></div></div>`;
    if (!b) return `<div class="seite"><div class="uhr"></div><div class="rolle"><h1 class="kopf" tabindex="-1">In welche Box?</h1><p>Hier bin ich nicht sicher.</p><br>${daten}<br>${D.boxen().map(x => `<button class="box" data-tu="boxwahl" data-w="${x.nr}">${nr(x)}<span><strong>${esc(x.name)}</strong></span></button>`).join('')}</div><div class="fuss"><button class="neben" data-tu="fertig" data-w="weg">Nicht aufnehmen</button></div></div>`;
    const drin = D.stand.packungen.filter(x => D.boxVon(x)?.nr === b.nr);
    return `<div class="seite erg"><div class="uhr"></div><h1 tabindex="-1">Kommt in Box ${b.nr}</h1><p>${esc(b.name)}</p><div class="buehne"><div class="gbox"><div class="koerper">${Z.hinten(b.nr, drin)}<div class="rein ${Z.form(p)}">${Z.pack(p)}</div>${Z.vorne(b.nr)}</div></div></div>
      <div class="blatt">${alt ? '<span class="altband">Abgelaufen</span>' : ''}${daten}${alt
        ? '<button class="haupt" data-tu="naechste">Einsortieren</button><div class="paar"><button class="neben" data-tu="naechste" data-w="weg">Kommt weg</button><button class="neben" data-tu="aendernneu">Ändern</button></div>'
        : `${vonselbst() ? '<div class="weiter"><p>Gleich geht es weiter</p><i><b></b></i></div>' : '<button class="haupt" data-tu="naechste">Nächste Packung</button>'}<div class="paar"><button class="neben" data-tu="aendernneu">Ändern</button><button class="neben" data-tu="fertig">Fertig</button></div>`}</div></div>`;
  }

  /* ---------- Blätter von unten ---------- */
  const blaetter = {
    teilen: o => `<h2>${o.box ? `Liste von Box ${o.box} teilen` : 'Artikelliste teilen'}</h2><p class="leise">${o.box ? 'Eine Seite für diese Box.' : 'Einmal alles, dann eine Seite je Box.'} Gib sie nur an Leute, denen du vertraust.</p><button class="haupt" data-tu="teilen" data-w="pdf">PDF zum Ausdrucken</button><button class="neben" data-tu="teilen" data-w="excel">Excel-Tabelle</button><button class="neben" data-tu="blattzu">Abbrechen</button>`,
    umraeumen: () => `<h2>${zahlwort(blatt.l.length, 'Packung wechselt', 'Packungen wechseln')} die Box</h2><ul>${blatt.l.map(x => `<li><strong>${esc(x.p.name)}</strong><br>${x.von ? `von Box ${x.von.nr} ` : ''}${x.nach ? `in Box ${x.nach.nr}` : 'braucht eine neue Box'}</li>`).join('')}</ul><button class="haupt" data-tu="blattzu">Erledigt</button>`,
  };
  const schleier = () => blatt ? `<div class="schleier"><div class="blatt" role="dialog" aria-modal="true">${blaetter[blatt.art](hier())}</div></div>` : '';

  /* ---------- Zeigen und Bewegen ---------- */
  function zeige(ziel = 0) {
    clearTimeout(uhr); const o = hier(), voll = ['scannen', 'ergebnis'].includes(o.s), h = seiten[o.s](o);
    app.innerHTML = (voll ? h : `<div class="seite">${h}</div>`) + schleier();
    if (!voll || o.s === 'ergebnis') { const r = $('.rolle'); if (r) r.scrollTop = ziel; }
    if (o.s === 'ergebnis' && flug) Bewegen.hinein($('.buehne') ?? app, flug.von); flug = null;
    if (vonselbst()) { uhr = setTimeout(() => tu.naechste(), ZEIT); Bewegen.los($('.weiter b'), [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: ZEIT, easing: 'linear' }); }
    if (o.s === 'start' && !blatt && D.stand.packungen.length) { const zu = !D.stand.packungen.some(D.abgelaufen); if (zu && offen) Bewegen.deckelzu($('.regal')); offen = !zu; }
    (blatt ? $('.schleier h2') : $('h1'))?.setAttribute('tabindex', '-1'); (blatt ? $('.schleier h2') : $('h1'))?.focus({ preventScroll: true });
  }
  const geh = (s, o = {}) => { hier().hoehe = $('.rolle')?.scrollTop ?? 0; weg.push({ s, ...o }); zeige(); };
  const heim = () => { quelle?.aus(); quelle = null; zuletzt = null; doppelt = false; weg = [{ s: 'start' }]; zeige(); };
  const nurBild = () => { const r = $('.rolle')?.scrollTop ?? 0; zeige(r); };
  function starteScan() {
    scan = { phase: quelle ? 'weglegen' : 'laden', name: null, datum: null, daten: [], licht: null }; if (hier().s === 'scannen') zeige(); else geh('scannen');
    quelle ??= App.kamera(scanstand); Bewegen.wecken();
    quelle.an($('#video'), $('#rahmen'), $('#probe'));
  }
  const aufnehmen = () => { const { fehler, monat, jahr, ...p } = entwurf; zuletzt = D.neu(p); };
  const lies = () => { const e = entwurf; e.name = $('#ename').value.trim(); e.menge = $('#emenge').value.trim(); const m = $('#emonat').value, j = $('#ejahr').value; e.monat = m === '' ? null : +m; e.jahr = j === '' ? null : +j; };
  const formular = p => { entwurf = { name: '', menge: '', thema: null, box: null, ...p, monat: p.datum == null ? null : p.datum % 12, jahr: p.datum == null ? null : Math.floor(p.datum / 12) }; };

  const tu = {
    zurueck() { if (hier().s === 'scannen') return heim(); const o = weg.pop(); if (!weg.length) weg = [{ s: 'start' }]; if (['scannen', 'ergebnis'].includes(hier().s)) { if (o.s === 'bearbeiten' && hier().s === 'ergebnis') { entwurf = hier().p; return zeige(); } hier().s = 'scannen'; return starteScan(); } zeige(hier().hoehe); },
    box: w => geh('liste', { box: w, nach: 'datum', suche: '' }),
    liste(w) { geh('liste', { nach: w === 'suche' ? 'datum' : w, suche: '' }); if (w === 'suche') $('input').focus(); },
    nach(w) { hier().nach = w; nurBild(); $(`[data-tu=nach][data-w=${w}]`).focus({ preventScroll: true }); },
    packung: w => geh('packung', { id: w }),
    einrichten() { meldung = null; const { anzahl, kinder, arzt } = D.stand; entwurf = { anzahl, kinder, arzt }; geh('einrichten'); },
    mehr() { entwurf.anzahl++; nurBild(); }, weniger() { entwurf.anzahl--; nurBild(); },
    schalter(w) { entwurf[w] = !entwurf[w]; if (w === 'arzt') entwurf.anzahl = Boxen.grenze(entwurf.anzahl + (entwurf.arzt ? 1 : -1), entwurf.arzt); nurBild(); $(`[data-w=${w}]`).focus({ preventScroll: true }); },
    einrichtenfertig() { const l = D.einteilen(entwurf); weg = [{ s: 'start' }]; blatt = l.length ? { art: 'umraeumen', l } : null; zeige(); },
    scannen() { meldung = null; starteScan(); },
    licht: () => quelle.licht(), datum: w => quelle.waehle(+w), keins: () => quelle.keins(), weitersuchen: () => quelle.weiter(),
    eintippen() { const { name, datum } = scan; quelle?.pause(); formular({ ...(scan.halb ?? {}), name: name ?? '', datum }); geh('bearbeiten'); },
    aendernneu() { hier().p = entwurf; formular(entwurf); geh('bearbeiten'); },
    bearbeiten() { meldung = null; formular(D.stand.packungen.find(p => p.id === hier().id)); geh('bearbeiten'); },
    ebox(w) { lies(); entwurf.box = w; entwurf.tier = false; nurBild(); $(`[data-tu=ebox][data-w="${w}"]`).focus({ preventScroll: true }); },
    sichern() {
      lies(); const e = entwurf; e.fehler = !e.name ? 'Bitte gib einen Namen ein.' : (e.monat == null) !== (e.jahr == null) ? 'Bitte wähle Monat und Jahr.' : !e.id && e.monat == null ? 'Bitte wähle, bis wann die Packung haltbar ist.' : '';
      if (!e.fehler && !D.boxVon(e) && !e.tier) { const r = Sortieren.sortiere({ name: `${e.name} ${e.menge}`, texte: [] }); if (r.tier) e.tier = true; else if (r.thema) Object.assign(e, { thema: r.thema, kind: !!r.kind, zweck: r.zweck ?? null }); if (!D.boxVon(e) && !e.tier) e.fehler = 'Bitte wähle eine Box.'; }
      if (e.fehler) { nurBild(); const r = $('.rolle'); r.scrollTop = r.scrollHeight; return; }
      const { fehler, monat, jahr, ...p } = e; p.datum = monat == null ? null : jahr * 12 + monat; weg.pop();
      if (p.id) { D.aendern(p.id, p); return hier().s === 'scannen' ? starteScan() : zeige(); }
      entwurf = p; hier().s = 'ergebnis'; flug = { von: null }; zeige();   // eingetippt oder berichtigt: die Box zeigen wie nach dem Scannen
    },
    boxwahl(w) { entwurf.box = w; flug = { von: null }; zeige(); },
    naechste(w) { if (w !== 'weg') aufnehmen(); else zuletzt = { ...entwurf, id: null }; hier().s = 'scannen'; starteScan(); },
    nocheine() { doppelt = false; flug = { von: null }; zeige(); }, dieselbe() { doppelt = false; hier().s = 'scannen'; starteScan(); },
    ohneknopf() { D.stand.ohneKnopf = !D.stand.ohneKnopf; D.sichern(); $('.scanfuss').innerHTML = scanfuss(); $('[data-tu=ohneknopf]').focus({ preventScroll: true }); },
    davoraendern() { quelle?.pause(); formular(D.stand.packungen.find(p => p.id === zuletzt.id)); geh('bearbeiten'); },
    fertig(w) { if (w !== 'weg') aufnehmen(); heim(); },
    entfernen() { Bewegen.wecken(); const p = D.stand.packungen.find(x => x.id === hier().id), zurueckholen = D.weg(p.id); meldung = { text: `${p.name} ist raus.`, zurueckholen }; weg.pop(); zeige(hier().hoehe); },
    rueckgaengig() { meldung.zurueckholen(); meldung = null; nurBild(); },
    teilenblatt() { blatt = { art: 'teilen' }; nurBild(); }, blattzu() { blatt = null; nurBild(); },
    async teilen(w) { try { await Ausgabe.teilen(w, hier().box); } catch (e) { console.error(e); } blatt = null; nurBild(); },
  };
  app.addEventListener('click', e => { if (e.target.classList.contains('schleier') && blatt?.art === 'teilen') return tu.blattzu(); const k = e.target.closest('[data-tu]'); if (k && !k.disabled) tu[k.dataset.tu](k.dataset.w); });
  app.addEventListener('input', e => { if (e.target.type !== 'search') return; const o = hier(); o.suche = e.target.value; const g = D.gruppen({ nach: o.nach, suche: o.suche }); $('#treffer').innerHTML = treffer(o, g, g.reduce((s, x) => s + x.l.length, 0)); });
  app.addEventListener('keydown', e => { if (e.key === 'Escape' && blatt) tu.blattzu(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (vonselbst()) { clearTimeout(uhr); aufnehmen(); hier().s = 'scannen'; pausiert = true; } return; }   // iPhone gesperrt, während es von selbst weitergeht: Packung nicht verlieren
    if (pausiert) { pausiert = false; return starteScan(); }
    if (hier().s === 'scannen') quelle?.wieder?.();
  });

  const los = () => { if (!D.stand.fertig) { const { anzahl, kinder, arzt } = D.stand; entwurf = { anzahl, kinder, arzt }; weg = [{ s: 'einrichten' }]; } else weg = [{ s: 'start' }]; blatt = meldung = offen = zuletzt = null; doppelt = pausiert = false; quelle?.aus(); quelle = null; zeige(); };
  return { los, tu, zeige, scanstand, get stand() { return { weg, scan, entwurf, blatt }; }, kamera: null, hinweis: '' };
})();
