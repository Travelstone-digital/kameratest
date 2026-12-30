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

async function lies({ bild, drehung, nr }) {
  const t = performance.now(), quer = drehung % 180 !== 0;
  flaeche.width = quer ? bild.height : bild.width; flaeche.height = quer ? bild.width : bild.height;
  stift.translate(flaeche.width / 2, flaeche.height / 2); stift.rotate(drehung * Math.PI / 180);
  stift.drawImage(bild, -bild.width / 2, -bild.height / 2); bild.close();
  let codes = [];
  try {
    const punkte = stift.getImageData(0, 0, flaeche.width, flaeche.height);
    codes = (await readBarcodes(punkte, { formats: ['DataMatrix', 'Code39', 'EAN13'], tryHarder: true, textMode: 'Plain', maxNumberOfSymbols: 4 }))
      .filter(c => c.isValid !== false && ART[c.format]).map(c => ({ inhalt: c.text, art: ART[c.format] }));
  } catch (e) { console.warn('Code', e); }
  const r = await ocr.recognize(flaeche, { flatten: true, strategy: 'per-box', minimumConfidence: 0.1, noCache: true });
  const zeilen = (r.results ?? []).map(z => ({ text: z.text, sicherheit: z.confidence ?? 0, x: z.box.x, y: z.box.y, b: z.box.width, h: z.box.height }));
  postMessage({ art: 'gelesen', nr, drehung, zeilen, codes, ms: Math.round(performance.now() - t) });
}

onmessage = async e => {
  try { await lies(e.data); } catch (f) { postMessage({ art: 'fehler', nr: e.data.nr, text: String(f?.message ?? f) }); }
};
start().catch(f => postMessage({ art: 'startfehler', text: String(f?.message ?? f) }));
