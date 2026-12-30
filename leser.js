// Liest Bilder im Hintergrund, damit das Livebild flüssig bleibt. Alles läuft auf dem Gerät.
import * as ort from './bib/ort/ort.wasm.bundle.min.mjs';
import { PaddleOcrService } from './bib/ppu-paddle-ocr/web/paddle-ocr.service.web.js';
import { readBarcodes, prepareZXingModule } from './bib/zxing/reader/index.js';

const hier = d => new URL(d, import.meta.url).href;
ort.env.wasm.wasmPaths = { wasm: hier('bib/ort/ort-wasm-simd-threaded.wasm'), mjs: hier('bib/ort/ort-wasm-simd-threaded.mjs') };
ort.env.wasm.numThreads = 1;
prepareZXingModule({ overrides: { locateFile: () => hier('bib/zxing/zxing_reader.wasm') } });

const ART = { DataMatrix: 'dataMatrix', Code39: 'code39', EAN13: 'ean13' };
let ocr, flaeche, stift;

async function start() {
  ocr = new PaddleOcrService({
    model: { detection: hier('modelle/PP-OCRv6_tiny_det.ort'), recognition: hier('modelle/PP-OCRv6_tiny_rec.ort'), charactersDictionary: hier('modelle/ppocrv6_tiny_dict.txt') },
    processing: { engine: 'canvas-native' }, session: { executionProviders: ['wasm'], graphOptimizationLevel: 'all' },
  });
  await ocr.initialize();
  flaeche = new OffscreenCanvas(16, 16); stift = flaeche.getContext('2d', { willReadFrequently: true });
  postMessage({ art: 'bereit' });
}

// Weich: verkleinern, bis Druckpunkte zu Strichen verschmelzen (Punktschrift wie "MHD: 05-2023"). In zwei Stufen, weil Safari keinen Weichzeichner für Zeichenflächen kennt.
// weich 0 = scharf, 1 = stark (Packung nah), 2 = mittel. [Zielgröße, Zwischengröße]
const STUFEN = [[1, 1], [0.5, 0.36], [0.6, 0.6]];
const zwischen = new OffscreenCanvas(16, 16), zstift = zwischen.getContext('2d');

async function lies({ bild, drehung, nr, weich = 0 }) {
  const t = performance.now(), quer = drehung % 180 !== 0, [mass, stufe] = STUFEN[weich];
  const b = Math.round(bild.width * mass), h = Math.round(bild.height * mass); let quelle = bild;
  if (stufe < mass) {
    zwischen.width = Math.round(bild.width * stufe); zwischen.height = Math.round(bild.height * stufe);
    zstift.imageSmoothingEnabled = true; zstift.imageSmoothingQuality = 'high'; zstift.drawImage(bild, 0, 0, zwischen.width, zwischen.height); quelle = zwischen;
  }
  flaeche.width = quer ? h : b; flaeche.height = quer ? b : h;
  stift.imageSmoothingEnabled = true; stift.imageSmoothingQuality = 'high';
  stift.translate(flaeche.width / 2, flaeche.height / 2); stift.rotate(drehung * Math.PI / 180);
  stift.drawImage(quelle, -b / 2, -h / 2, b, h); bild.close();
  let codes = [];
  if (!weich) try {
    const punkte = stift.getImageData(0, 0, flaeche.width, flaeche.height);
    codes = (await readBarcodes(punkte, { formats: ['DataMatrix', 'Code39', 'EAN13'], tryHarder: true, textMode: 'Plain', maxNumberOfSymbols: 4 }))
      .filter(c => c.isValid !== false && ART[c.format]).map(c => ({ inhalt: c.text, art: ART[c.format] }));
  } catch (e) { console.warn('Code', e); }
  const r = await ocr.recognize(flaeche, { flatten: true, strategy: 'per-box', minimumConfidence: 0.1, noCache: true });
  const zeilen = (r.results ?? []).map(z => ({ text: z.text, sicherheit: z.confidence ?? 0, x: z.box.x / mass, y: z.box.y / mass, b: z.box.width / mass, h: z.box.height / mass }));
  postMessage({ art: 'gelesen', nr, drehung, weich, zeilen, codes, ms: Math.round(performance.now() - t) });
}

onmessage = async e => {
  try { await lies(e.data); } catch (f) { postMessage({ art: 'fehler', nr: e.data.nr, text: String(f?.message ?? f) }); }
};
start().catch(f => postMessage({ art: 'startfehler', text: String(f?.message ?? f) }));
