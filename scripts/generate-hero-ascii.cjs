// Regenerates src/components/hero-ascii.txt from src/assets/castle.jpg.
// Run manually (not at build time): node scripts/generate-hero-ascii.cjs
// Bright pixels map to dense characters, dark pixels to sparse ones.
//
// WARNING: this no longer reproduces the shipped hero-ascii.txt. The
// current asset is derived from scripts/hero-ascii-source.txt by
// scripts/quantize-hero-ascii.cjs (250 cols, 68 rows, 22-step ramp).
// Running this script overwrites it with the older 240-col, 10-step
// version — use quantize-hero-ascii.cjs to rebuild the current asset.
const { createCanvas, loadImage } = require('canvas');
const fs = require('fs');
const path = require('path');

const COLS = Number(process.env.HERO_ASCII_COLS) || 240;
const RAMP = ' .:-=+*#%@';
// JetBrains Mono advance is ~0.6em; hero renders at line-height: 1,
// so sample fewer rows than pixels would suggest to avoid stretching.
const CHAR_W = 0.6;
const LINE_HEIGHT = 1;

const SRC = path.join(__dirname, '..', 'src', 'assets', 'castle.jpg');
const OUT = path.join(__dirname, '..', 'src', 'components', 'hero-ascii.txt');

(async () => {
  const img = await loadImage(SRC);
  const rows = Math.round(COLS * (img.height / img.width) * (CHAR_W / LINE_HEIGHT));

  const canvas = createCanvas(COLS, rows);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, COLS, rows);
  const data = ctx.getImageData(0, 0, COLS, rows).data;

  const lum = new Float32Array(COLS * rows);
  for (let i = 0; i < lum.length; i++) {
    lum[i] = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / (3 * 255);
  }

  const lines = [];
  for (let r = 0; r < rows; r++) {
    let line = '';
    for (let c = 0; c < COLS; c++) {
      const v = lum[r * COLS + c];
      line += RAMP[Math.min(RAMP.length - 1, Math.floor(v * RAMP.length))];
    }
    lines.push(line.trimEnd());
  }

  fs.writeFileSync(OUT, lines.join('\n') + '\n');
  console.log(`hero ASCII: ${COLS}x${rows} -> ${path.relative(process.cwd(), OUT)}`);
})();
