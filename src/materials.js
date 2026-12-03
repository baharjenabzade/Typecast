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
  t.anisotropy = 8;
  return t;
}

// Old oak planks, with grain, knots and dark seams.
export function woodFloor() {
  const size = 2048;
  const r = rng(97);
  const [c, g] = canvas(size);
  const [bc, bg] = canvas(size);
  // old boards were milled unevenly: rows of mixed widths that still tile
  const widths = Array.from({ length: 8 }, () => 0.7 + r() * 0.6);
  const sum = widths.reduce((a, b) => a + b, 0);
  let rowY = 0;
  const nails = [];
  for (let p = 0; p < 8; p++) {
    const plankH = (widths[p] / sum) * size;
    const y0 = Math.round(rowY);
    rowY += plankH;
    let x = -r() * size;
    while (x < size) {
      const len = size * (0.45 + r() * 0.6);
      const tone = 0.8 + r() * 0.3;
      const col = (rr, gg, bb) => `rgb(${rr * tone | 0},${gg * tone | 0},${bb * tone | 0})`;
      g.fillStyle = col(112, 80, 50);
      g.fillRect(x, y0, len, plankH);
      bg.fillStyle = '#808080';
      bg.fillRect(x, y0, len, plankH);
      for (let i = 0; i < 70; i++) {
        const yy = y0 + r() * plankH;
        const amp = 1 + r() * 5;
        const freq = 0.002 + r() * 0.01;
        g.globalAlpha = 0.08 + r() * 0.22;
        g.strokeStyle = r() > 0.5 ? col(60, 38, 22) : col(150, 112, 76);
        g.lineWidth = 0.4 + r() * 1.2;
        g.beginPath();
        for (let xx = x; xx <= x + len; xx += 16) g.lineTo(xx, yy + Math.sin(xx * freq + i) * amp);
        g.stroke();
      }
      if (r() > 0.55) {
        const kx = x + r() * len, ky = y0 + plankH * (0.25 + r() * 0.5);
        for (let k = 9; k > 0; k--) {
          g.globalAlpha = 0.12;
          g.strokeStyle = col(48, 28, 16);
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
      nails.push([x + 10 + r() * 6, y0 + plankH * 0.25], [x + 10 + r() * 6, y0 + plankH * 0.75]);
      x += len;
    }
    g.fillStyle = '#1c120b';
    g.fillRect(0, y0, size, 4);
    bg.fillStyle = '#000';
    bg.fillRect(0, y0, size, 4);
    // dirt packed into the long seam, soft at its edges
    g.globalAlpha = 0.35;
    g.fillStyle = '#120a05';
    g.fillRect(0, y0 - 5, size, 14);
    g.globalAlpha = 1;
  }
  // a walked path where the varnish is gone: broad, pale and dry
  const path = g.createLinearGradient(0, size * 0.3, 0, size * 0.75);
  path.addColorStop(0, 'rgba(201,167,124,0)');
  path.addColorStop(0.5, 'rgba(201,167,124,0.08)');
  path.addColorStop(1, 'rgba(201,167,124,0)');
  g.fillStyle = path;
  g.fillRect(0, 0, size, size);
  // worn varnish: scuffs that read lighter and rougher
  for (let i = 0; i < 1400; i++) {
    g.globalAlpha = 0.03 + r() * 0.06;
    g.fillStyle = '#c9a77c';
    g.beginPath();
    g.ellipse(r() * size, r() * size, 20 + r() * 90, 1 + r() * 3, (r() - 0.5) * 0.2, 0, Math.PI * 2);
    g.fill();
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
  // rusty nail heads, each bleeding a short orange streak along the grain
  for (const [x, y] of nails) {
    if (x < 0 || x > size) continue;
    const streak = g.createLinearGradient(x, y, x + 40 + r() * 60, y);
    streak.addColorStop(0, 'rgba(140,62,20,0.55)');
    streak.addColorStop(1, 'rgba(140,62,20,0)');
    g.fillStyle = streak;
    g.fillRect(x, y - 3, 100, 6);
    const halo = g.createRadialGradient(x, y, 0, x, y, 14);
    halo.addColorStop(0, 'rgba(120,56,20,0.4)');
    halo.addColorStop(1, 'rgba(150,70,24,0)');
    g.fillStyle = halo;
    g.fillRect(x - 14, y - 14, 28, 28);
    g.fillStyle = r() > 0.5 ? '#2e1a0e' : '#4a2814';
    g.beginPath();
    g.arc(x, y, 4.5, 0, Math.PI * 2);
    g.fill();
    bg.fillStyle = '#b0b0b0';
    bg.beginPath();
    bg.arc(x, y, 4.5, 0, Math.PI * 2);
    bg.fill();
  }
  g.globalAlpha = 1;
  return new THREE.MeshStandardMaterial({
    map: texture(c, true, 7),
    bumpMap: texture(bc, false, 7),
    bumpScale: 2,
    roughness: 0.78,
    metalness: 0,
  });
}

// Old paper: yellowed, darker toward the edges, foxed with brown specks, one water ring,
// a fold crease and a ragged edge. Drawn once per size and seed, then copied under the ink.
// The ragged edge is transparent, so materials using it need alphaTest.
const paperCache = new Map();
export function agedPaper(w, h, seed = 7) {
  const key = `${w}x${h}:${seed}`;
  if (paperCache.has(key)) return paperCache.get(key);
  const r = rng(seed);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d');
  const m = Math.min(w, h);
  g.fillStyle = '#ebe2c8';
  g.fillRect(0, 0, w, h);
  // uneven tone: soft blotches of deeper yellow
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, rad = m * (0.1 + r() * 0.3);
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, `rgba(205,180,128,${0.06 + r() * 0.1})`);
    grad.addColorStop(1, 'rgba(205,180,128,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }
  // edges browned by light and hands
  const edge = m * 0.1;
  for (const [x0, y0, x1, y1] of [[0, 0, edge, 0], [w, 0, w - edge, 0], [0, 0, 0, edge], [0, h, 0, h - edge]]) {
    const grad = g.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, 'rgba(128,86,40,0.42)');
    grad.addColorStop(1, 'rgba(128,86,40,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }
  // foxing
  for (let i = 0; i < 70; i++) {
    const x = r() * w, y = r() * h, rad = 1 + r() * r() * m * 0.012;
    g.fillStyle = `rgba(150,92,40,${0.12 + r() * 0.3})`;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(150,92,40,0.06)';
    g.beginPath();
    g.arc(x, y, rad * 3, 0, Math.PI * 2);
    g.fill();
  }
  // a water ring from a cup set down long ago
  const rx = w * (0.6 + r() * 0.25), ry = h * (0.15 + r() * 0.7), rr = m * 0.13;
  g.strokeStyle = 'rgba(140,95,45,0.2)';
  g.lineWidth = m * 0.008;
  g.beginPath();
  g.arc(rx, ry, rr, 0.3, Math.PI * 1.85);
  g.stroke();
  g.fillStyle = 'rgba(160,115,60,0.05)';
  g.beginPath();
  g.arc(rx, ry, rr, 0, Math.PI * 2);
  g.fill();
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
  // one fold crease: a dark and a light line side by side
  const fy = h * (0.35 + r() * 0.3);
  g.lineWidth = 1.5;
  g.strokeStyle = 'rgba(110,80,45,0.22)';
  g.beginPath();
  g.moveTo(0, fy);
  g.lineTo(w, fy + h * 0.02);
  g.stroke();
  g.strokeStyle = 'rgba(255,250,235,0.35)';
  g.beginPath();
  g.moveTo(0, fy + 2);
  g.lineTo(w, fy + h * 0.02 + 2);
  g.stroke();
  // ragged edge: small bites taken out all round, and one torn corner
  g.globalCompositeOperation = 'destination-out';
  const bite = (x, y) => {
    g.beginPath();
    g.arc(x, y, 1 + r() * m * 0.007, 0, Math.PI * 2);
    g.fill();
  };
  for (let x = 0; x < w; x += 3 + r() * 6) (bite(x, r() * 3), bite(x, h - r() * 3));
  for (let y = 0; y < h; y += 3 + r() * 6) (bite(r() * 3, y), bite(w - r() * 3, y));
  g.beginPath();
  g.moveTo(w, h - m * 0.09);
  for (let t = 0; t <= 1; t += 0.1) g.lineTo(w - m * 0.09 * t + r() * 3, h - m * 0.09 * (1 - t) + r() * 3);
  g.lineTo(w, h);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  paperCache.set(key, c);
  return c;
}
