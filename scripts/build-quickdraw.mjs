// Builds api/quickdraw.json: two real doodles for each of the 345 Quick, Draw! objects, as SVG
// path data in the sketch API's 0..100 box. The API shows them to Gemini as a shape reference.
// Data: Quick, Draw! by Google, CC BY 4.0 (https://github.com/googlecreativelab/quickdraw-dataset).
// Run once: npm run quickdraw
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

const LIST = 'https://raw.githubusercontent.com/googlecreativelab/quickdraw-dataset/master/categories.txt';
const FILE = (name) => `https://storage.googleapis.com/quickdraw_dataset/full/simplified/${encodeURIComponent(name)}.ndjson`;
const BYTES = 400_000; // only the start of each file: a few hundred doodles is plenty to choose from
const KEEP = 2;
const MAX_POINTS = 140; // keeps the prompt short

// Simplified doodles sit in a 0..255 box, top left. Centre them in 15..85 and round to whole units.
export function toPath(drawing) {
  const xs = drawing.flatMap((s) => s[0]), ys = drawing.flatMap((s) => s[1]);
  const w = Math.max(...xs), h = Math.max(...ys);
  const k = 70 / Math.max(w, h, 1);
  const ox = 15 + (70 - w * k) / 2, oy = 15 + (70 - h * k) / 2;
  return drawing
    .map(([sx, sy]) => sx.map((x, i) => `${i ? 'L' : 'M'}${Math.round(ox + x * k)} ${Math.round(oy + sy[i] * k)}`).join(' '))
    .join(' ');
}
assert.equal(toPath([[[0, 255], [0, 255]]]), 'M15 15 L85 85');
assert.equal(toPath([[[0, 255], [0, 0]]]), 'M15 50 L85 50');

// Each doodle as a coarse grid of the cells its lines cross, to compare shapes.
const GRID = 16;
function cells(drawing) {
  const xs = drawing.flatMap((s) => s[0]), ys = drawing.flatMap((s) => s[1]);
  const k = (GRID - 1) / Math.max(Math.max(...xs), Math.max(...ys), 1);
  const on = new Float32Array(GRID * GRID);
  for (const [sx, sy] of drawing) {
    for (let i = 1; i < sx.length; i++) {
      const steps = Math.ceil(Math.hypot(sx[i] - sx[i - 1], sy[i] - sy[i - 1]) * k) + 1;
      for (let t = 0; t <= steps; t++) {
        const x = sx[i - 1] + ((sx[i] - sx[i - 1]) * t) / steps, y = sy[i - 1] + ((sy[i] - sy[i - 1]) * t) / steps;
        on[Math.round(y * k) * GRID + Math.round(x * k)] = 1;
      }
    }
  }
  return on;
}

// Recognised doodles only (the game's own classifier knew what they were), with dots and specks
// dropped, short enough for the prompt, and with at least the usual number of strokes, so the parts
// are there. Of those, the most typical: the ones whose grid lines up best with the average grid
// (cosine similarity, so a sparse doodle does not win by drawing little). Picking by stroke count
// alone favoured scribbles.
const span = (v) => Math.max(...v) - Math.min(...v);
function pick(lines) {
  const ok = lines
    .map((l) => { try { return JSON.parse(l); } catch { return null; } })
    .filter((d) => d?.recognized)
    .map((d) => d.drawing.filter(([x, y]) => Math.max(span(x), span(y)) >= 10))
    .filter((dr) => dr.length && dr.reduce((n, s) => n + s[0].length, 0) <= MAX_POINTS);
  if (!ok.length) return [];
  const median = ok.map((d) => d.length).sort((a, b) => a - b)[Math.floor(ok.length / 2)];
  const grids = ok.map(cells);
  const mean = new Float32Array(GRID * GRID);
  for (const g of grids) g.forEach((v, i) => (mean[i] += v / grids.length));
  const norm = (g) => Math.sqrt(g.reduce((sum, v) => sum + v * v, 0)) || 1;
  const like = (g) => g.reduce((sum, v, i) => sum + v * mean[i], 0) / (norm(g) * norm(mean));
  return ok
    .map((d, i) => ({ d, like: like(grids[i]) }))
    .filter(({ d }) => d.length >= median)
    .sort((a, b) => b.like - a.like)
    .slice(0, KEEP)
    .map(({ d }) => toPath(d));
}

async function category(name) {
  const r = await fetch(FILE(name), { headers: { Range: `bytes=0-${BYTES}` } });
  if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
  const lines = (await r.text()).split('\n').slice(0, -1); // the last line is cut off by the range
  return pick(lines);
}

const names = (await (await fetch(LIST)).text()).split('\n').map((s) => s.trim()).filter(Boolean);
const out = {};
for (let i = 0; i < names.length; i += 8) {
  const batch = names.slice(i, i + 8);
  const done = await Promise.all(batch.map(category));
  batch.forEach((n, j) => done[j].length && (out[n.toLowerCase()] = done[j]));
  process.stdout.write(`\r${Object.keys(out).length}/${names.length}`);
}
writeFileSync(new URL('../api/quickdraw.json', import.meta.url), JSON.stringify(out));
console.log(`\nwrote api/quickdraw.json: ${Object.keys(out).length} objects`);
