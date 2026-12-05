import * as THREE from 'three';

// Seeded random so wear patterns are the same on every render.
function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

function canvas(size) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
  return [c, c.getContext('2d')];
}

function texture(c, srgb, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 16;
  return t;
}

// Old oak planks, with grain, knots and dark seams.
export function woodFloor() {
  const size = 2048;
  const r = rng(97);
  const [c, g] = canvas(size);
  const [bc, bg] = canvas(size);
  const [rc, rg] = canvas(size); // roughness: varnished boards, dull scuffs and seams
  rg.fillStyle = '#929292';
  rg.fillRect(0, 0, size, size);
  // old boards were milled unevenly: rows of mixed widths that still tile
  const widths = Array.from({ length: 7 }, () => 0.75 + r() * 0.5);
  const sum = widths.reduce((a, b) => a + b, 0);
  let rowY = 0;
  for (let p = 0; p < 7; p++) {
    const plankH = (widths[p] / sum) * size;
    const y0 = Math.round(rowY);
    rowY += plankH;
    let x = -r() * size;
    while (x < size) {
      const len = size * (1.4 + r() * 1.6); // long boards: few end joints in view
      // every board its own tone, from honey to chocolate
      const tone = 0.62 + r() * 0.75, warm = 0.88 + r() * 0.24;
      const col = (rr, gg, bb) => `rgb(${Math.min(255, rr * tone * warm) | 0},${gg * tone | 0},${bb * tone / warm | 0})`;
      g.fillStyle = col(98, 64, 36);
      g.fillRect(x, y0, len, plankH);
      bg.fillStyle = '#808080';
      bg.fillRect(x, y0, len, plankH);
      // flat-sawn boards show cathedral grain: nested arches along the board
      if (r() > 0.35) {
        const ax = x + r() * len, ay = y0 + plankH * (0.35 + r() * 0.3), reach = len * (0.15 + r() * 0.2);
        for (let k = 1; k <= 9; k++) {
          const sp = k * plankH * 0.05;
          g.globalAlpha = 0.12 + r() * 0.14;
          g.strokeStyle = col(48, 22, 8);
          g.lineWidth = 1 + r() * 2;
          g.beginPath();
          g.moveTo(ax - reach - k * 12, ay - sp);
          g.quadraticCurveTo(ax + reach * 0.4, ay - sp * 0.2, ax - reach - k * 12, ay + sp);
          g.stroke();
        }
      }
      // broad heartwood streaks first, then fine grain over them
      for (let i = 0; i < 11; i++) {
        const yy = y0 + r() * plankH;
        g.globalAlpha = 0.16 + r() * 0.26;
        g.strokeStyle = r() > 0.35 ? col(40, 18, 6) : col(176, 114, 66);
        g.lineWidth = 4 + r() * 22;
        const f = 0.002 + r() * 0.004;
        g.beginPath();
        for (let xx = x; xx <= x + len; xx += 24) g.lineTo(xx, yy + Math.sin(xx * f + i) * (6 + 6 * Math.sin(xx * 0.0011 + i)));
        g.stroke();
      }
      for (let i = 0; i < 70; i++) {
        const yy = y0 + r() * plankH;
        const amp = 1 + r() * 7;
        const freq = 0.002 + r() * 0.01;
        g.globalAlpha = 0.1 + r() * 0.35;
        g.strokeStyle = r() > 0.45 ? col(50, 24, 10) : col(168, 108, 64);
        g.lineWidth = 0.4 + r() * 1.6;
        g.beginPath();
        for (let xx = x; xx <= x + len; xx += 16) g.lineTo(xx, yy + Math.sin(xx * freq + i) * amp);
        g.stroke();
        // dark grain lines are open pores: they dip in the bump map too
        if (i % 3 === 0) {
          bg.globalAlpha = 0.25;
          bg.strokeStyle = '#3a3a3a';
          bg.lineWidth = 1;
          bg.beginPath();
          for (let xx = x; xx <= x + len; xx += 16) bg.lineTo(xx, yy + Math.sin(xx * freq + i) * amp);
          bg.stroke();
          bg.globalAlpha = 1;
        }
      }
      if (r() > 0.3) {
        const kx = x + r() * len, ky = y0 + plankH * (0.25 + r() * 0.5);
        for (let k = 9; k > 0; k--) {
          g.globalAlpha = 0.2;
          g.strokeStyle = col(40, 20, 10);
          g.lineWidth = 2;
          g.beginPath();
          g.ellipse(kx, ky, k * 5, k * 2.2, 0, 0, Math.PI * 2);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
      g.fillStyle = '#1c120b';
      const seam = 2 + r() * 4;
      g.fillRect(x, y0, seam, plankH);
      bg.fillStyle = '#000';
      bg.fillRect(x, y0, seam, plankH);
      rg.fillStyle = '#fff';
      rg.fillRect(x, y0, seam + 4, plankH);
      // each board kept a different amount of varnish
      rg.globalAlpha = 0.5;
      rg.fillStyle = `rgb(${90 + r() * 90 | 0},${90 + r() * 90 | 0},${90 + r() * 90 | 0})`;
      rg.fillRect(x + seam + 4, y0 + 4, len - seam - 4, plankH - 4);
      rg.globalAlpha = 1;
      x += len;
    }
    g.fillStyle = '#1c120b';
    g.fillRect(0, y0, size, 4);
    bg.fillStyle = '#000';
    bg.fillRect(0, y0, size, 4);
    rg.fillStyle = '#fff';
    rg.fillRect(0, y0 - 3, size, 10);
    // dirt packed into the long seam, soft at its edges
    g.globalAlpha = 0.35;
    g.fillStyle = '#120a05';
    g.fillRect(0, y0 - 5, size, 14);
    g.globalAlpha = 1;
  }
  // worn varnish: scuffs that read lighter and rougher
  for (let i = 0; i < 1400; i++) {
    g.globalAlpha = 0.03 + r() * 0.06;
    g.fillStyle = '#c9a77c';
    g.beginPath();
    const sx = r() * size, sy = r() * size, sl = 20 + r() * 90, sw = 1 + r() * 3, sa = (r() - 0.5) * 0.2;
    g.ellipse(sx, sy, sl, sw, sa, 0, Math.PI * 2);
    g.fill();
    rg.globalAlpha = 0.5;
    rg.fillStyle = '#e0e0e0';
    rg.beginPath();
    rg.ellipse(sx, sy, sl, sw + 1, sa, 0, Math.PI * 2);
    rg.fill();
    rg.globalAlpha = 1;
  }
  // fine scratches every which way, pale where they cut the varnish
  for (let i = 0; i < 2600; i++) {
    const x = r() * size, y = r() * size, a = (r() - 0.5) * 1.2 + (r() > 0.7 ? 1.57 : 0), l = 8 + r() * 50;
    g.globalAlpha = 0.04 + r() * 0.08;
    g.strokeStyle = r() > 0.3 ? '#d8b48a' : '#1a0e06';
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  // decades of grime: broad dark blotches that dull the varnish
  for (let i = 0; i < 40; i++) {
    const x = r() * size, y = r() * size, rad = 200 + r() * 500;
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, `rgba(30,18,8,${0.05 + r() * 0.08})`);
    grad.addColorStop(1, 'rgba(30,18,8,0)');
    g.globalAlpha = 1;
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  // old water stains with a rusty tide line
  for (let i = 0; i < 7; i++) {
    const x = r() * size, y = r() * size, rx = 40 + r() * 140, ry = rx * (0.5 + r() * 0.5);
    g.fillStyle = 'rgba(70,36,14,0.07)';
    g.beginPath();
    g.ellipse(x, y, rx, ry, r() * 3, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(110,52,18,0.18)';
    g.lineWidth = 2 + r() * 3;
    g.stroke();
  }
  // dust and grit settled into the grain
  for (let i = 0; i < 4000; i++) {
    g.globalAlpha = 0.1 + r() * 0.25;
    g.fillStyle = r() > 0.5 ? '#e0c8a4' : '#140b05';
    g.fillRect(r() * size, r() * size, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  g.globalAlpha = 1;
  return new THREE.MeshStandardMaterial({
    map: texture(c, true, 7),
    bumpMap: texture(bc, false, 7),
    bumpScale: 3,
    roughnessMap: texture(rc, false, 7),
    roughness: 1,
    metalness: 0,
  });
}

// Crumpled paper: many short creases, each a sharp ridge or valley that fades along its length.
// Returns a height map (for bumpMap) and a shade map lit from the top left (baked into the colour),
// both at the paper's size. Worked out at low resolution and smoothed up, which softens the folds.
const crumpleCache = new Map();
export function crumple(w, h, seed = 7, creases = 30) {
  const key = `${w}x${h}:${seed}:${creases}`;
  if (crumpleCache.has(key)) return crumpleCache.get(key);
  const r = rng(seed * 31 + creases);
  const gw = 320, gh = Math.round((gw * h) / w);
  const H = new Float32Array(gw * gh);
  // facets: each cell of a Voronoi pattern is a flat piece tilted its own way
  const cells = Array.from({ length: Math.round(creases * 5) }, () => [r() * gw, r() * gh, (r() - 0.5) * 0.05, (r() - 0.5) * 0.05]);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      let best = Infinity, cell = null;
      for (const c of cells) {
        const d = (x - c[0]) ** 2 + (y - c[1]) ** 2;
        if (d < best) (best = d), (cell = c);
      }
      H[y * gw + x] = cell[2] * (x - cell[0]) + cell[3] * (y - cell[1]);
    }
  }
  for (let n = 0; n < creases; n++) {
    const cx = r() * gw, cy = r() * gh, a = r() * Math.PI;
    const ux = Math.cos(a), uy = Math.sin(a);
    const half = gw * (0.05 + r() * 0.22), width = gw * (0.012 + r() * 0.035), amp = (r() > 0.5 ? 1 : -1) * (0.4 + r() * 0.6);
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const dx = x - cx, dy = y - cy;
        const t = Math.abs(dx * ux + dy * uy) / half;
        const d = Math.abs(-dx * uy + dy * ux) / width;
        if (t < 1 && d < 1) H[y * gw + x] += amp * (1 - d) * (1 - t * t);
      }
    }
  }
  // soften: paper bends, it does not crack, so facet edges become rounded folds
  const T = new Float32Array(H.length);
  for (let pass = 0; pass < 1; pass++) {
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        let sum = 0, n = 0;
        for (let k = -1; k <= 1; k++) {
          const xx = x + k;
          if (xx >= 0 && xx < gw) (sum += H[y * gw + xx]), n++;
        }
        T[y * gw + x] = sum / n;
      }
    }
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        let sum = 0, n = 0;
        for (let k = -1; k <= 1; k++) {
          const yy = y + k;
          if (yy >= 0 && yy < gh) (sum += T[yy * gw + x]), n++;
        }
        H[y * gw + x] = sum / n;
      }
    }
  }
  let lo = Infinity, hi = -Infinity;
  for (const v of H) (lo = Math.min(lo, v)), (hi = Math.max(hi, v));
  const [hc, sc] = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: gw, height: gh }));
  const hImg = hc.getContext('2d').createImageData(gw, gh);
  const sImg = sc.getContext('2d').createImageData(gw, gh);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const i = y * gw + x;
      const at = (xx, yy) => H[Math.min(gh - 1, Math.max(0, yy)) * gw + Math.min(gw - 1, Math.max(0, xx))];
      const sx = at(x + 1, y) - at(x - 1, y), sy = at(x, y + 1) - at(x, y - 1);
      const hv = ((H[i] - lo) / (hi - lo || 1)) * 255;
      const sv = Math.min(255, Math.max(0, 128 - (sx + sy) * 300));
      hImg.data.set([hv, hv, hv, 255], i * 4);
      sImg.data.set([sv, sv, sv, 255], i * 4);
    }
  }
  hc.getContext('2d').putImageData(hImg, 0, 0);
  sc.getContext('2d').putImageData(sImg, 0, 0);
  const up = (src) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, w, h);
    return c;
  };
  const out = { height: up(hc), shade: up(sc) };
  crumpleCache.set(key, out);
  return out;
}

// Old paper: yellowed, darker toward the edges, foxed with brown specks, coffee rings,
// crumples and a ragged edge. Drawn once per size and seed, then copied under the ink.
// The ragged edge is transparent, so materials using it need alphaTest.
const paperCache = new Map();
export function agedPaper(w, h, seed = 7, creases = 30, base = '#dfcaa0') {
  const key = `${w}x${h}:${seed}:${creases}:${base}`;
  if (paperCache.has(key)) return paperCache.get(key);
  const r = rng(seed);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d');
  const m = Math.min(w, h);
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  // uneven tone: soft blotches of deeper yellow
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, rad = m * (0.1 + r() * 0.3);
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, `rgba(196,178,140,${0.04 + r() * 0.07})`);
    grad.addColorStop(1, 'rgba(205,180,128,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }
  // mottled brown age stains, deepest toward the edges, as on the reference sheets
  for (let i = 0; i < 18; i++) {
    const side = r() < 0.7, x = side ? (r() < 0.5 ? r() * w * 0.2 : w - r() * w * 0.2) : r() * w, y = side ? r() * h : r() < 0.5 ? r() * h * 0.2 : h - r() * h * 0.2;
    const rad = m * (0.06 + r() * 0.16);
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, `rgba(132,82,36,${0.06 + r() * 0.1})`);
    grad.addColorStop(1, 'rgba(132,82,36,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }
  // edges browned by light and hands
  const edge = m * 0.09;
  for (const [x0, y0, x1, y1] of [[0, 0, edge, 0], [w, 0, w - edge, 0], [0, 0, 0, edge], [0, h, 0, h - edge]]) {
    const grad = g.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, 'rgba(96,54,20,0.7)');
    grad.addColorStop(0.35, 'rgba(118,72,30,0.3)');
    grad.addColorStop(1, 'rgba(128,86,40,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }
  // corners darkest, where hands hold the sheet
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) {
    const grad = g.createRadialGradient(x, y, 0, x, y, m * 0.22);
    grad.addColorStop(0, 'rgba(90,50,18,0.45)');
    grad.addColorStop(1, 'rgba(90,50,18,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }
  // foxing
  // large faint stain blobs
  for (let i = 0; i < 5; i++) {
    const x = r() * w, y = r() * h, rad = m * (0.04 + r() * 0.08);
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, `rgba(140,100,60,${0.04 + r() * 0.06})`);
    grad.addColorStop(1, 'rgba(140,96,48,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }
  // foxing grows in clusters: a few spots, each with smaller specks scattered round it
  const spots = [];
  for (let k = 0; k < 9; k++) {
    const cx = r() * w, cy = r() * h, n = 2 + Math.floor(r() * 9), spread = m * (0.02 + r() * 0.06);
    for (let j = 0; j < n; j++) spots.push([cx + (r() + r() - 1) * spread, cy + (r() + r() - 1) * spread, j === 0 ? 1 : 0.35 + r() * 0.5]);
  }
  for (const [x, y, size] of spots) {
    const rad = (0.6 + r() * r() * m * 0.012) * size;
    g.fillStyle = `rgba(150,92,40,${0.12 + r() * 0.3})`;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(150,92,40,0.06)';
    g.beginPath();
    g.arc(x, y, rad * 3, 0, Math.PI * 2);
    g.fill();
  }
  // coffee rings from a cup set down twice: a dark wobbly tide line, a faint stained middle
  const rx = w * 0.84, ry = h * 0.16, rr = m * 0.15;
  for (let k = 0; k < 2; k++) {
    const ox = rx + (r() - 0.5) * rr * 0.9, oy = ry + (r() - 0.5) * rr * 0.9;
    const ring = (rad, wid, col) => {
      g.strokeStyle = col;
      g.lineWidth = wid;
      // broken arcs whose width swells and thins, as a drying tide line does
      for (let a = r() * 6; a < r() * 6 + Math.PI * 2; a += 0.06) {
        if (Math.sin(a * 2.3 + k * 4) < -0.55) continue;
        const q = rad * (1 + Math.sin(a * 3 + k) * 0.03);
        g.lineWidth = wid * (0.4 + 0.6 * Math.abs(Math.sin(a * 1.7 + k)));
        g.beginPath();
        g.moveTo(ox + Math.cos(a) * q, oy + Math.sin(a) * q);
        g.lineTo(ox + Math.cos(a + 0.07) * q, oy + Math.sin(a + 0.07) * q);
        g.stroke();
      }
    };
    g.fillStyle = 'rgba(150,100,50,0.08)';
    g.beginPath();
    g.arc(ox, oy, rr, 0, Math.PI * 2);
    g.fill();
    g.filter = 'blur(1.5px)';
    ring(rr, m * 0.016, 'rgba(130,78,32,0.2)');
    g.filter = 'none';
    ring(rr - m * 0.005, m * 0.005, 'rgba(100,58,22,0.4)');
  }
  // paper fibres
  for (let i = 0; i < 500; i++) {
    const x = r() * w, y = r() * h, a = r() * Math.PI;
    g.strokeStyle = `rgba(110,90,60,${0.05 + r() * 0.07})`;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
    g.stroke();
  }
  // crumples: baked shading so the folds read in any light (the bump map adds the rest)
  if (creases) {
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.9;
    g.drawImage(crumple(w, h, seed, creases).shade, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  // torn edge: a wavy outline (slow waves plus small jags) with one deeper tear; outside it is cut away
  const tear = m * 0.022;
  const wave = () => {
    const a = r() * 6, b = r() * 6;
    return (t) => tear * (0.5 + 0.3 * Math.sin(t * 9 + a) + 0.2 * Math.sin(t * 31 + b)) + r() * tear * 0.35;
  };
  const outline = [];
  for (const [ax, ay, bx, by, nx, ny] of [[0, 0, w, 0, 0, 1], [w, 0, w, h, -1, 0], [w, h, 0, h, 0, -1], [0, h, 0, 0, 1, 0]]) {
    const f = wave(), len = Math.hypot(bx - ax, by - ay), rip = r();
    for (let s = 0; s < len; s += 4) {
      const t = s / len, deep = Math.max(0, 1 - Math.abs(t - rip) / 0.04) * tear * 2.5; // the tear
      const d = f(t) + deep;
      outline.push([ax + (bx - ax) * t + nx * d, ay + (by - ay) * t + ny * d]);
    }
  }
  const trace = () => {
    g.beginPath();
    outline.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  };
  // a burnt brown rim just inside the torn edge
  g.save();
  trace();
  g.clip();
  g.filter = `blur(${Math.max(2, m * 0.006)}px)`;
  g.strokeStyle = 'rgba(78,40,14,0.75)';
  g.lineWidth = m * 0.022;
  trace();
  g.stroke();
  g.filter = 'none';
  g.restore();
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = '#000'; // opaque: destination-in keeps the paper only as solid as this fill
  trace();
  g.fill();
  g.globalCompositeOperation = 'source-over';
  paperCache.set(key, c);
  return c;
}

// What the window throws onto the floor: slanted bright bands between the glazing bars, with
// leaves and a branch from a tree outside breaking them up. Used as a spotlight's map, so it shapes the light.
export function windowGobo() {
  const size = 512;
  const r = rng(41);
  const [c, g] = canvas(size);
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  // tall window panes seen at a slant: parallel bright bands about 40 degrees off the board line
  g.save();
  g.translate(size / 2, size / 2);
  g.rotate(-0.7);
  g.filter = 'blur(6px)';
  g.fillStyle = '#fff';
  for (let i = -3; i <= 3; i++) g.fillRect(i * 118 - 40, -size, 80, size * 2);
  g.restore();
  // branch and leaf clusters, soft as shadows from a few metres away are
  g.filter = 'blur(2px)';
  g.strokeStyle = 'rgba(0,0,0,0.9)';
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(size, size * 0.15);
  g.bezierCurveTo(size * 0.7, size * 0.25, size * 0.55, size * 0.5, size * 0.3, size * 0.62);
  g.stroke();
  for (let i = 0; i < 70; i++) {
    const t = r();
    const bx = size * (1 - 0.7 * t) + (r() - 0.5) * 140, by = size * (0.15 + 0.47 * t) + (r() - 0.5) * 140;
    g.fillStyle = `rgba(0,0,0,${0.55 + r() * 0.4})`;
    g.beginPath();
    g.ellipse(bx, by, 10 + r() * 18, 5 + r() * 8, r() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.filter = 'none';
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
