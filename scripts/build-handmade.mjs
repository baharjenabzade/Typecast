// Builds api/handmade.json: the project owner's own pen drawings (references/handmade-sheet.jpg,
// scanned) traced into SVG path data in the sketch API's 0..100 box. They are the style the site
// aims for, so the sketch prompt prefers them to the Quick, Draw! doodles when a word has one.
// Run after changing the sheet or the boxes below: npm run handmade
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';

// Each drawing's box on the sheet, in pixels (x0, y0, x1, y1), its label left out.
const S = 2204 / 1568; // the boxes were read off a 1568-px-wide view of the sheet
const BOXES = {
  flower: [[125, 320, 245, 500], [485, 290, 690, 545], [930, 300, 1095, 515]],
  sun: [[1220, 200, 1475, 465]],
  mouse: [[55, 780, 300, 995], [385, 770, 635, 993], [825, 735, 1155, 950]],
  moon: [[1250, 655, 1375, 845]],
  elephant: [[40, 1190, 275, 1362], [385, 1145, 680, 1330], [830, 1095, 1150, 1356]],
  star: [[1245, 1105, 1450, 1280]],
  cup: [[65, 1625, 275, 1760]],
  dog: [[400, 1475, 645, 1755]],
  fish: [[840, 1630, 1040, 1745]],
  salt: [[1222, 1585, 1322, 1745]],
};

// Ink is a pixel clearly darker than the paper around it (the scan's lighting is uneven).
function inkMask(img, [x0, y0, x1, y1]) {
  const w = x1 - x0, h = y1 - y0, R = 20;
  const g = new Float64Array((w + 1) * (h + 1)); // integral image of grey values
  const grey = (x, y) => { const i = ((y0 + y) * img.width + x0 + x) * 4; return (img.data[i] + img.data[i + 1] + img.data[i + 2]) / 3; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[(y + 1) * (w + 1) + x + 1] = grey(x, y) + g[y * (w + 1) + x + 1] + g[(y + 1) * (w + 1) + x] - g[y * (w + 1) + x];
  const ink = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ax = Math.max(0, x - R), ay = Math.max(0, y - R), bx = Math.min(w, x + R + 1), by = Math.min(h, y + R + 1);
    const mean = (g[by * (w + 1) + bx] - g[ay * (w + 1) + bx] - g[by * (w + 1) + ax] + g[ay * (w + 1) + ax]) / ((bx - ax) * (by - ay));
    ink[y * w + x] = grey(x, y) < Math.min(mean - 30, 160) ? 1 : 0;
  }
  // Thicken by 2 px, so faint stretches of a pen line do not break it in two.
  const fat = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    if (ink[y * w + x]) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const X = x + dx, Y = y + dy;
      if (X >= 0 && Y >= 0 && X < w && Y < h) fat[Y * w + X] = 1;
    }
  return { ink: fat, w, h };
}

// Zhang-Suen thinning: the ink becomes 1-pixel centre lines.
export function thin(m, w, h) {
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x]);
  for (let changed = true; changed; ) {
    changed = false;
    for (const step of [0, 1]) {
      const kill = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!m[y * w + x]) continue;
        const p = [at(x, y - 1), at(x + 1, y - 1), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1), at(x - 1, y + 1), at(x - 1, y), at(x - 1, y - 1)];
        const b = p.reduce((s, v) => s + v, 0);
        let a = 0;
        for (let i = 0; i < 8; i++) a += !p[i] && p[(i + 1) % 8];
        const c = step ? p[0] * p[2] * p[6] + p[0] * p[4] * p[6] : p[0] * p[2] * p[4] + p[2] * p[4] * p[6];
        if (b >= 2 && b <= 6 && a === 1 && (step ? p[0] * p[2] * p[6] === 0 && p[0] * p[4] * p[6] === 0 : p[0] * p[2] * p[4] === 0 && p[2] * p[4] * p[6] === 0) && c >= 0) kill.push(y * w + x);
      }
      for (const i of kill) m[i] = 0;
      if (kill.length) changed = true;
    }
  }
  return m;
}

const N8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

// Centre lines as polylines: start at line ends, then at anything left over (closed loops).
export function trace(m, w, h) {
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x];
  const degree = (x, y) => N8.filter(([dx, dy]) => on(x + dx, y + dy)).length;
  const seen = new Uint8Array(w * h), lines = [];
  const walk = (x, y) => {
    const line = [[x, y]];
    seen[y * w + x] = 1;
    let dir = null;
    for (;;) {
      const next = N8.filter(([dx, dy]) => on(x + dx, y + dy) && !seen[(y + dy) * w + x + dx])
        .sort((a, b) => (dir ? Math.hypot(a[0] - dir[0], a[1] - dir[1]) - Math.hypot(b[0] - dir[0], b[1] - dir[1]) : 0))[0];
      if (!next) break;
      dir = next; x += next[0]; y += next[1];
      seen[y * w + x] = 1;
      line.push([x, y]);
    }
    return line;
  };
  for (const ends of [true, false])
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (m[y * w + x] && !seen[y * w + x] && (!ends || degree(x, y) === 1)) lines.push(walk(x, y));
  return lines;
}

// Ramer-Douglas-Peucker: drop points that sit within eps of the line through their neighbours.
export function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0], [bx, by] = pts.at(-1), len = Math.hypot(bx - ax, by - ay) || 1;
  let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / len;
    if (d > far) { far = d; at = i; }
  }
  return far > eps ? [...simplify(pts.slice(0, at + 1), eps).slice(0, -1), ...simplify(pts.slice(at), eps)] : [pts[0], pts.at(-1)];
}
assert.deepEqual(simplify([[0, 0], [1, 0.1], [2, 0], [3, 5]], 0.5), [[0, 0], [2, 0], [3, 5]]);

// Centred in 15..85 like the Quick, Draw! references, whole units.
function toPath(lines) {
  const xs = lines.flat().map((p) => p[0]), ys = lines.flat().map((p) => p[1]);
  const mx = Math.min(...xs), my = Math.min(...ys), w = Math.max(...xs) - mx, h = Math.max(...ys) - my;
  const k = 70 / Math.max(w, h, 1), ox = 15 + (70 - w * k) / 2, oy = 15 + (70 - h * k) / 2;
  return lines.map((l) => l.map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(ox + (x - mx) * k)} ${Math.round(oy + (y - my) * k)}`).join(' ')).join(' ');
}

const img = jpeg.decode(readFileSync(new URL('../references/handmade-sheet.jpg', import.meta.url)), { useTArray: true });
const out = {};
for (const [name, boxes] of Object.entries(BOXES)) {
  out[name] = boxes.map((b) => {
    const box = b.map((v) => Math.round(v * S));
    const { ink, w, h } = inkMask(img, box);
    const size = Math.max(w, h);
    const lines = trace(thin(ink, w, h), w, h)
      .filter((l) => l.length > size * 0.02) // specks and scan dust
      .map((l) => simplify(l, size * 0.006));
    return toPath(lines);
  });
  console.log(name, out[name].map((p) => p.split(/[ML]/).length - 1).join(', '), 'points');
}
writeFileSync(new URL('../api/handmade.json', import.meta.url), JSON.stringify(out));
