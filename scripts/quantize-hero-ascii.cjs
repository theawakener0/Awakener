// Builds src/components/hero-ascii.txt from scripts/hero-ascii-source.txt
// (the externally generated 300x68, 70-ramp artwork).
//
// Two transforms, both documented in the hero plan:
//  1. Resample 300 -> 250 columns. The source was generated assuming a
//     terminal character aspect of 2.0; the hero renders JetBrains Mono
//     at 0.6em advance / line-height 1 (aspect 1.67), so the verbatim
//     file would appear ~20% too wide. 300 / 1.2 = 250 corrects it
//     while keeping the source's 68 rows.
//  2. Quantize the 70-step ramp down to 22 steps (mostly punctuation
//     in the light half, denser letterforms only in the dark half).
//     This roughly halves the gzipped size of the inlined <pre> text
//     and calms the texture back toward the original minimal look,
//     while keeping the source's spatial detail and contrast.
//
// Usage: node scripts/quantize-hero-ascii.cjs [input] [output]
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Light -> dense, exactly the ramp the source file was generated with.
const SOURCE_RAMP = ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$';
const TARGET_RAMP = ' .,:!~-|+/fxuX0da*MW%@';
const OUT_COLS = 250;

const SRC = process.argv[2] || path.join(__dirname, 'hero-ascii-source.txt');
const OUT = process.argv[3] || path.join(__dirname, '..', 'src', 'components', 'hero-ascii.txt');

const lines = fs.readFileSync(SRC, 'utf8').replace(/\n$/, '').split('\n');
const inCols = Math.max(...lines.map((l) => l.length));
const rows = lines.length;

// Brightness grid: source ramp index normalised to [0, 1].
const grid = lines.map((line) => {
  const row = new Float32Array(inCols);
  for (let c = 0; c < line.length; c++) {
    const i = SOURCE_RAMP.indexOf(line[c]);
    row[c] = i >= 0 ? i / (SOURCE_RAMP.length - 1) : 0;
  }
  return row;
});

const outLines = [];
for (let r = 0; r < rows; r++) {
  let line = '';
  for (let x = 0; x < OUT_COLS; x++) {
    // Box-average the source columns covered by this output column.
    const sx0 = (x * inCols) / OUT_COLS;
    const sx1 = ((x + 1) * inCols) / OUT_COLS;
    let sum = 0;
    let n = 0;
    for (let sx = Math.floor(sx0); sx < Math.ceil(sx1) && sx < inCols; sx++) {
      sum += grid[r][sx];
      n++;
    }
    const v = n > 0 ? sum / n : 0;
    const idx = Math.min(TARGET_RAMP.length - 1, Math.round(v * (TARGET_RAMP.length - 1)));
    line += TARGET_RAMP[idx];
  }
  outLines.push(line.trimEnd());
}

const text = outLines.join('\n') + '\n';
fs.writeFileSync(OUT, text);
console.log(
  `hero ASCII: ${inCols}x${rows} -> ${OUT_COLS}x${rows}, ` +
    `${SOURCE_RAMP.length} -> ${TARGET_RAMP.length} ramp steps, ` +
    `${Buffer.byteLength(text)} bytes (${zlib.gzipSync(text).length} gzipped) -> ${path.relative(process.cwd(), OUT)}`
);
