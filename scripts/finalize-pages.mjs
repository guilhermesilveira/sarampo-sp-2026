import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const workerPath = resolve(import.meta.dirname, "../dist/pages/_worker.js");
const worker = await readFile(workerPath, "utf8");
const lazyChunkMarker = /\s*globalThis\.__VINEXT_LAZY_CHUNKS__ = \[[^\n]+\];\n/;

if (!lazyChunkMarker.test(worker)) {
  throw new Error("Vinext lazy-chunk marker was not found in the Pages worker bundle");
}

await writeFile(workerPath, worker.replace(lazyChunkMarker, "\n"), "utf8");
