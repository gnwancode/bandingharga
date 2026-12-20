/**
 * Worker OCR berjalan di child process (di luar bundler Next.js)
 * karena tesseract.js v7 tidak kompatibel dengan Turbopack bundling.
 * Dipanggil oleh app/api/ocr/route.ts via: node --import tsx scripts/ocr-worker.ts <imagePath>
 */
import path from "node:path";
import { createWorker } from "tesseract.js";
import { extractPrices } from "../lib/ocr";

const imagePath = process.argv[2];
if (!imagePath) {
  console.error("usage: ocr-worker <imagePath>");
  process.exit(1);
}

const CACHE = path.join(process.cwd(), ".cache", "tesseract");

async function main() {
  const worker = await createWorker("eng", 1, {
    cachePath: CACHE,
    logger: () => {},
  });
  const { data } = await worker.recognize(imagePath);
  await worker.terminate();

  const { total, lines, candidates } = extractPrices(data.text);
  console.log(
    JSON.stringify({ ok: true, text: data.text, total, lines, candidates })
  );
}

main().catch((e) => {
  console.error("OCR worker error:", e instanceof Error ? e.message : String(e));
  process.exit(1);
});
