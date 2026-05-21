/**
 * Generates local JPEG previews in public/images/tovary/ (no external URLs).
 * Run: node scripts/generate-tovar-jpegs.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import jpeg from 'jpeg-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = path.join(root, 'public', 'images', 'tovary');

const W = 720;
const H = 720;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/** Two corner colors + optional accent for brand stripe */
function renderFrame(data, w, h, c1, c2, accent, phase) {
  let p = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x / w;
      const dy = y / h;
      const u = (dx + dy) * 0.5 + Math.sin(dx * 6 + phase) * 0.03 + Math.cos(dy * 5) * 0.02;
      const t = clamp(u, 0, 1);
      let r = lerp(c1[0], c2[0], t);
      let g = lerp(c1[1], c2[1], t);
      let b = lerp(c1[2], c2[2], t);
      // soft vignette
      const cx = dx - 0.5;
      const cy = dy - 0.5;
      const vig = 1 - (cx * cx + cy * cy) * 0.35;
      r *= vig;
      g *= vig;
      b *= vig;
      // orange accent band (bottom)
      if (dy > 0.78 && Math.abs(dx - 0.5) < 0.42) {
        const stripe = (dy - 0.78) / 0.22;
        r = lerp(r, accent[0], stripe * 0.55);
        g = lerp(g, accent[1], stripe * 0.55);
        b = lerp(b, accent[2], stripe * 0.55);
      }
      data[p++] = clamp(r, 0, 255);
      data[p++] = clamp(g, 0, 255);
      data[p++] = clamp(b, 0, 255);
      data[p++] = 255;
    }
  }
}

/** Palettes tuned per category vibe */
const specs = [
  { c1: [14, 22, 38], c2: [55, 92, 130], phase: 0.2 }, // 1 fridge
  { c1: [22, 32, 48], c2: [78, 118, 156], phase: 0.6 }, // 2
  { c1: [48, 44, 42], c2: [120, 72, 38], phase: 1.1 }, // 3 stove
  { c1: [58, 52, 48], c2: [140, 88, 48], phase: 0.4 }, // 4
  { c1: [28, 72, 88], c2: [64, 140, 168], phase: 0.9 }, // 5 AC
  { c1: [32, 88, 102], c2: [72, 152, 178], phase: 1.3 }, // 6
  { c1: [42, 42, 48], c2: [96, 96, 108], phase: 0.15 }, // 7 vacuum
  { c1: [36, 38, 52], c2: [88, 92, 118], phase: 0.85 }, // 8
  { c1: [18, 26, 42], c2: [62, 98, 138], phase: 1.5 }, // 9 fridge
  { c1: [30, 78, 92], c2: [58, 132, 158], phase: 0.7 }, // 10 AC
  { c1: [52, 46, 44], c2: [128, 78, 42], phase: 0.25 }, // 11 stove
  { c1: [40, 42, 55], c2: [92, 96, 122], phase: 1.0 }, // 12 vacuum
];

const accent = [255, 102, 0];

fs.mkdirSync(outDir, { recursive: true });

for (let i = 0; i < 12; i++) {
  const frame = Buffer.alloc(W * H * 4);
  const s = specs[i];
  renderFrame(frame, W, H, s.c1, s.c2, accent, s.phase);
  const encoded = jpeg.encode({ data: frame, width: W, height: H }, 88);
  const file = path.join(outDir, `tovar-${i + 1}.jpg`);
  fs.writeFileSync(file, encoded.data);
  console.log('Wrote', file, `(${(encoded.data.length / 1024).toFixed(1)} KB)`);
}

// «О нас» — локальная иллюстрация витрины (без внешних URL)
const aboutFrame = Buffer.alloc(W * H * 4);
renderFrame(aboutFrame, W, H, [32, 28, 26], [88, 72, 58], accent, 0.5);
const aboutEnc = jpeg.encode({ data: aboutFrame, width: W, height: H }, 88);
const aboutPath = path.join(root, 'public', 'images', 'o-nas-vitrina.jpg');
fs.mkdirSync(path.dirname(aboutPath), { recursive: true });
fs.writeFileSync(aboutPath, aboutEnc.data);
console.log('Wrote', aboutPath, `(${(aboutEnc.data.length / 1024).toFixed(1)} KB)`);
