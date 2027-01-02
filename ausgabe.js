// Artikelliste als PDF und Excel, ohne fremde Bibliothek. Beides entsteht auf dem Gerät.
const Ausgabe = (() => {
  const { monat, frist, abgelaufen, orte, KALT } = Daten;
  const nummer = b => !b ? '–' : b === KALT ? 'kühl' : b.nr;
  const heute = () => new Date().toLocaleDateString('de-DE');
  const teile = (box, titelAlle = 'Alle Packungen') => {
    const l = (o, b) => Daten.gruppen(o).flatMap(g => g.l.map(p => ({ p, box: nummer(Daten.boxVon(p)) }))), einzeln = b => ({ box: b, titel: b.name, l: l({ box: b.nr, nach: 'datum' }) });
    if (box) return [einzeln(orte().find(b => b.nr === box))];
    const alle = l({ nach: 'box' }), alt = alle.filter(x => abgelaufen(x.p));
    return [{ titel: titelAlle, l: alle, mitBox: true }, ...orte().map(einzeln).filter(t => t.l.length), ...(alt.length ? [{ titel: 'Abgelaufen', l: alt, mitBox: true }] : [])];
  };
  const bytes = t => typeof t === 'string' ? new TextEncoder().encode(t) : t;
  const kette = a => { const n = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { n.set(x, i); i += x.length; } return n; };

  /* PDF */
  const CP = { '€': 128, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151 };
  const win = s => [...s].map(z => { const c = CP[z] ?? z.codePointAt(0); return c < 256 ? c : 63; });
  const hex = s => '<' + win(s).map(c => c.toString(16).padStart(2, '0')).join('') + '>';
  function pdf(box) {
    const stift = document.createElement('canvas').getContext('2d');
    const breit = (t, g, fett) => { stift.font = `${fett ? 'bold ' : ''}100px Arial, Helvetica`; return stift.measureText(t).width * g / 100; };   // Arial ist so breit wie die Helvetica im PDF
    const brechen = (t, g, fett, max) => { const z = ['']; for (const w of t.split(' ')) { const v = z.at(-1) ? `${z.at(-1)} ${w}` : w; if (breit(v, g, fett) <= max) z[z.length - 1] = v; else if (z.at(-1)) z.push(w); else z[z.length - 1] = w; } return z; };
    const seiten = []; let s, y, nr;
    const text = (t, x, yy, g = 13, fett = false, f = '0 0 0') => s.push(`BT /F${fett ? 2 : 1} ${g} Tf ${f} rg ${x.toFixed(1)} ${yy.toFixed(1)} Td ${hex(t)} Tj ET`);
    for (const t of teile(box)) {
      nr = 0; const x = t.mitBox ? [50, 95, 330, 440] : [50, 50, 310, 430], b = t.mitBox ? 220 : 245;
      const kopf = () => {
        s = []; seiten.push(s); nr++; let links = 50;
        if (t.box && t.box !== KALT) { s.push('0 0 0 RG 2 w 51 731 60 60 re S'); text(t.box.nr, 81 - breit(t.box.nr, 46, true) / 2, 745, 46, true); links = 128; text(`Box ${t.box.nr}`, links, 772, 14); }
        text(t.titel + (nr > 1 ? ' (weiter)' : ''), links, 745, 24, true);
        y = 700; if (t.mitBox) text('Box', x[0], y, 11, true); text('Name', x[1], y, 11, true); text('Inhalt', x[2], y, 11, true); text('Haltbar bis', x[3], y, 11, true);
        s.push('0 0 0 RG 1.2 w 50 692 m 545 692 l S'); y = 672;
      };
      kopf();
      for (const { p, box: bn } of t.l) {
        const n = brechen(p.name, 13, true, b), m = brechen(p.menge || '–', 13, false, x[3] - x[2] - 10), h = Math.max(n.length, m.length, abgelaufen(p) ? 2 : 1) * 16;
        if (y - h < 60) kopf();
        if (t.mitBox) text(bn, x[0], y, 13, true);
        n.forEach((z, i) => text(z, x[1], y - i * 16, 13, true)); m.forEach((z, i) => text(z, x[2], y - i * 16));
        text(p.datum == null ? 'ohne Datum' : monat(p.datum), x[3], y); if (abgelaufen(p)) text('abgelaufen', x[3], y - 16, 13, true);
        y -= h - 16; s.push(`0.75 0.75 0.75 RG 0.6 w 50 ${y - 8} m 545 ${y - 8} l S`); y -= 26;
      }
    }
    seiten.forEach((z, i) => { s = z; text(`Hausapotheke, Stand ${heute()}`, 50, 34, 10); const t = `Seite ${i + 1} von ${seiten.length}`; text(t, 545 - breit(t, 10), 34, 10); });
    const n = seiten.length, o = ['<</Type/Catalog/Pages 2 0 R/Lang(de)>>', `<</Type/Pages/Count ${n}/Kids[${seiten.map((_, i) => `${5 + 2 * i} 0 R`).join(' ')}]>>`, ...['', '-Bold'].map(f => `<</Type/Font/Subtype/Type1/BaseFont/Helvetica${f}/Encoding/WinAnsiEncoding>>`),
      ...seiten.flatMap((z, i) => { const c = z.join('\n'); return [`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${6 + 2 * i} 0 R>>`, `<</Length ${c.length}>>stream\n${c}\nendstream\n`]; })];
    let d = '%PDF-1.4\n'; const ab = o.map((x, i) => { const a = d.length; d += `${i + 1} 0 obj${x}endobj\n`; return a; }), start = d.length;
    d += `xref\n0 ${o.length + 1}\n0000000000 65535 f \n${ab.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${o.length + 1}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`;
    return bytes(d);
  }

  /* Excel: eine ZIP-Datei mit XML, unkomprimiert */
  const TAB = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (const x of b) c = TAB[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const z16 = n => [n & 255, n >> 8 & 255], z32 = n => [...z16(n & 65535), ...z16(n >>> 16)];
  function zip(dateien) {
    const teil = [], ende = []; let ort = 0;
    for (const [name, inhalt] of dateien) {
      const n = bytes(name), d = bytes(inhalt), kopf = [...z16(20), ...z16(0x800), ...z16(0), ...z16(0), ...z16(0x21), ...z32(crc(d)), ...z32(d.length), ...z32(d.length), ...z16(n.length), ...z16(0)];
      const a = kette([Uint8Array.from([80, 75, 3, 4, ...kopf]), n, d]); teil.push(a);
      ende.push(kette([Uint8Array.from([80, 75, 1, 2, ...z16(20), ...kopf, ...z16(0), ...z16(0), ...z16(0), ...z32(0), ...z32(ort)]), n])); ort += a.length;
    }
    const e = kette(ende); return kette([...teil, e, Uint8Array.from([80, 75, 5, 6, 0, 0, 0, 0, ...z16(ende.length), ...z16(ende.length), ...z32(e.length), ...z32(ort), 0, 0])]);
  }
  const x = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const tag = d => Math.round((Date.UTC(Math.floor(d / 12), d % 12 + 1, 0) - Date.UTC(1899, 11, 30)) / 864e5);   // letzter Tag des Monats
  function excel(box) {
    const K = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const t = teile(box), namen = t.map(b => (b.box && b.box !== KALT ? `Box ${b.box.nr} ${b.titel}` : b.titel).replace(/[[\]:*?/\\]/g, ' ').slice(0, 31).trim());
    const z = (s, r, w, st = 0) => `<c r="${s}${r}" t="inlineStr" s="${st}"><is><t xml:space="preserve">${x(w)}</t></is></c>`;
    const blatt = (b, i) => { const n = b.l.length + 1;
      return `${X}<worksheet ${K}><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"${i ? '' : ' tabSelected="1"'}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${[7, 36, 18, 14, 14, 24].map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${['Box', 'Name', 'Inhalt', 'Haltbar bis', 'Zustand', 'Wirkstoff'].map((w, j) => z('ABCDEF'[j], 1, w, 1)).join('')}</row>${b.l.map(({ p, box: bn }, j) => { const r = j + 2; return `<row r="${r}">${z('A', r, bn)}${z('B', r, p.name)}${z('C', r, p.menge ?? '')}${p.datum == null ? '' : `<c r="D${r}" s="2"><v>${tag(p.datum)}</v></c>`}${z('E', r, frist(p).art === 'alt' ? 'abgelaufen' : frist(p).art === 'bald' ? 'läuft bald ab' : '')}${z('F', r, p.stoff ?? '')}</row>`; }).join('')}</sheetData><autoFilter ref="A1:F${n}"/><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/></worksheet>`; };
    return zip([
      ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${t.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${X}<workbook ${K} xmlns:r="${R}"><sheets>${namen.map((n, i) => `<sheet name="${x(n)}" sheetId="${i + 1}" r:id="b${i + 1}"/>`).join('')}</sheets><definedNames>${t.map((b, i) => `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${x(namen[i].replace(/'/g, "''"))}'!$A$1:$F$${b.l.length + 1}</definedName>`).join('')}</definedNames></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${t.map((_, i) => `<Relationship Id="b${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="st" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `${X}<styleSheet ${K}><numFmts count="1"><numFmt numFmtId="164" formatCode="mm\\/yyyy"/></numFmts><fonts count="2"><font><sz val="12"/><name val="Arial"/></font><font><b/><sz val="12"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf></cellXfs></styleSheet>`],
      ...t.map((b, i) => [`xl/worksheets/sheet${i + 1}.xml`, blatt(b, i)]),
    ]);
  }
  /** Teilen auf dem iPhone, sonst herunterladen */
  async function teilen(art, box) {
    if (art === 'sicherung') return gib(new File([Daten.sicherung()], `Hausapotheke Sicherung ${new Date().toLocaleDateString('sv')}.json`, { type: 'application/json' }));
    const name = `Hausapotheke${box === KALT.nr ? ' Kühlschrank' : box ? ` Box ${box}` : ''}.${art === 'pdf' ? 'pdf' : 'xlsx'}`, typ = art === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    return gib(new File([art === 'pdf' ? pdf(box) : excel(box)], name, { type: typ }));
  }
  /** Gibt false zurück, wenn das Teilen abgebrochen wurde */
  async function gib(datei) {
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [datei] })) { try { await navigator.share({ files: [datei] }); } catch (e) { if (e.name !== 'AbortError') throw e; return false; } return true; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = datei.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
  }
  return { pdf, excel, teilen };
})();
