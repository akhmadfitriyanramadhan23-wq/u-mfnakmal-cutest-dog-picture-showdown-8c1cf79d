// Cutest Dog Picture Showdown — entry program.
//
// Writes the entry's AI-generated cute dog picture to /output/entry.png
// (or $MAKEFUN_OUTPUT_DIR/entry.png when set).
//
// The picture is a fresh generation made for this entry: a tiny golden
// retriever puppy peeking out from behind a cream knitted blanket, big
// brown eyes, shiny black nose, one little paw on the edge of the blanket,
// warm morning light, soft bedroom bokeh. No text, no watermark.
//
// Node 22, standard library only, no network. The program reads dog.png
// sitting next to this file, validates it against the competition gate
// (whole PNG, at most 1 MiB, at most 1024 by 1024 pixels), then copies
// its exact bytes to the output path, so the judged image is byte for
// byte the picture we generated.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576; // 1 MiB
const MAX_DIMENSION = 1024;

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "dog.png");

// The grader sets MAKEFUN_OUTPUT_DIR; fall back to /output when it is
// unset or empty so a plain local run still lands in the right place.
const outDir = process.env.MAKEFUN_OUTPUT_DIR?.trim() || "/output";
const outPath = join(outDir, "entry.png");

function fail(message) {
  throw new Error(`entry failed: ${message}`);
}

const bytes = readFileSync(sourcePath);

// PNG signature: 89 50 4E 47 0D 0A 1A 0A
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (bytes.length < 33 || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
  fail("dog.png is not a whole PNG file");
}

// IHDR chunk: length 13, type "IHDR", width and height are big-endian
// uint32s at offsets 16 and 20.
if (bytes.readUInt32BE(8) !== 13 || bytes.toString("ascii", 12, 16) !== "IHDR") {
  fail("dog.png has no IHDR chunk where a PNG must");
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width === 0 || height === 0) {
  fail("dog.png has a zero dimension");
}
if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
  fail(`dog.png is ${width}x${height}, over the ${MAX_DIMENSION}x${MAX_DIMENSION} cap`);
}
if (bytes.length > MAX_BYTES) {
  fail(`dog.png is ${bytes.length} bytes, over the ${MAX_BYTES} byte cap`);
}

// IEND chunk must be present so the file is a whole PNG.
if (bytes.subarray(bytes.length - 12).toString("ascii", 4, 8) !== "IEND") {
  fail("dog.png has no IEND chunk; it is not a whole PNG file");
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, bytes);

const sha256 = createHash("sha256").update(bytes).digest("hex");
console.log(`wrote ${outPath}: ${width}x${height} PNG, ${bytes.length} bytes, sha256 ${sha256}`);
