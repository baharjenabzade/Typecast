import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { agedPaper, crumple } from './materials.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const SHEET_W = 1.9;
export const SHEET_H = 2.5;
const TW = 768;
const TH = Math.round((TW * SHEET_H) / SHEET_W);
const PAD = 50; // drawing box: 0..100 maps to PAD..TW-PAD, from the top
const BOX = TW - PAD * 2;
const GRAPHITE = '#3a3a3a';
const CREASES = 120; // this sheet was screwed up once and smoothed out again

function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

const KIND = { outline: [1.15, 0.9], detail: [0.8, 0.8], shading: [0.5, 0.6] }; // width, darkness
const STEP = 0.6; // sample spacing along a path, in 0..100 units
let probe; // one hidden <path>, so the browser can measure the model's path data

function sample(d) {
  if (!probe) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
    probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.append(probe);
    document.body.append(svg);
  }
  probe.setAttribute('d', d);
  let total = 0;
  try {
    total = probe.getTotalLength();
  } catch {
    return [];
  }
  // A jump between neighbouring samples is an M (pen lifted): start a new line there.
  const lines = [];
  let line = [];
  let prev = null;
  for (let l = 0; l <= total + STEP / 2; l += STEP) {
    const p = probe.getPointAtLength(Math.min(l, total));
    if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) > STEP * 2.5) (lines.push(line), (line = []));
    line.push([p.x, p.y]);
    prev = p;
  }
  lines.push(line);
  return lines.filter((ln) => ln.length > 1);
}

// Turns the model's SVG paths into hand-drawn pixel polylines, with a little wobble on every point.
function toPaths(paths, seed) {
  const r = rng(seed);
  const px = (v) => PAD + (v / 100) * BOX;
  return paths.flatMap(({ d, kind }) => {
    const [width, alpha] = KIND[kind] ?? KIND.outline;
    return sample(d).map((ln) => {
      const drift = [(r() - 0.5) * 2, (r() - 0.5) * 2]; // each stroke lands a hair off
      const pts = ln.map(([x, y]) => [px(x) + drift[0] + (r() - 0.5) * 1.2, px(y) + drift[1] + (r() - 0.5) * 1.2]);
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      return { pts, len, weight: width * (0.9 + r() * 0.2), alpha };
    });
  });
}

// Draws every path up to a running length budget, so the sketch appears stroke by stroke.
function paint(g, paths, budget, label) {
  g.clearRect(0, 0, TW, TH);
  g.drawImage(agedPaper(TW, TH, 23, CREASES, '#e8e0cc'), 0, 0);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = GRAPHITE;
  for (const p of paths) {
    if (budget <= 0) break;
    for (const [width, alpha, dx] of [[5 * p.weight, p.alpha, 0], [2, p.alpha * 0.45, 1.8]]) {
      let left = budget;
      g.lineWidth = width;
      g.globalAlpha = alpha;
      g.beginPath();
      g.moveTo(p.pts[0][0] + dx, p.pts[0][1]);
      for (let i = 1; i < p.pts.length && left > 0; i++) {
        const [x0, y0] = p.pts[i - 1];
        const [x1, y1] = p.pts[i];
        const seg = Math.hypot(x1 - x0, y1 - y0);
        const t = Math.min(1, left / (seg || 1));
        g.lineTo(x0 + (x1 - x0) * t + dx, y0 + (y1 - y0) * t);
        left -= seg;
      }
      g.stroke();
    }
    budget -= p.len;
  }
  if (budget > 0 && label) {
    g.globalAlpha = 0.5;
    g.fillStyle = '#5a4a3a';
    g.font = 'italic 700 34px "Courier Prime", monospace';
    g.fillText(label, PAD, TH - 120);
  }
  g.globalAlpha = 1;
}

// A flat sheet whose bottom-left and top-right corners curl up a little, as old paper does.
const sheet = (() => {
  const geo = new THREE.PlaneGeometry(SHEET_W, SHEET_H, 24, 32);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const lift = (cx, cy, reach, h) => h * Math.max(0, 1 - Math.hypot(x - cx, y - cy) / reach) ** 2;
    pos.setZ(i, lift(SHEET_W / 2, SHEET_H / 2, 0.7, 0.06) + lift(-SHEET_W / 2, -SHEET_H / 2, 1.1, 0.2));
  }
  geo.computeVertexNormals();
  return geo;
})();

export default function Sketch({ piece, number = 1, rotation = 0, ...props }) {
  const canvas = useMemo(() => Object.assign(document.createElement('canvas'), { width: TW, height: TH }), []);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [canvas]);
  const bump = useMemo(() => new THREE.CanvasTexture(crumple(TW, TH, 23, CREASES).height), []);
  const paths = useMemo(() => toPaths(piece.paths, piece.id % 9973 || 1), [piece]);
  const total = paths.reduce((a, p) => a + p.len, 0);
  const label = `No. ${number}: ${piece.name}`;
  const duration = Math.min(4.5, Math.max(1.6, total / 1500)); // seconds
  const start = useRef(null);
  const done = useRef(false);

  useEffect(() => {
    start.current = null;
    done.current = false;
    const repaint = () => {
      paint(canvas.getContext('2d'), paths, reduced ? Infinity : 0, reduced ? label : '');
      tex.needsUpdate = true;
    };
    repaint();
    if (reduced) document.fonts.load('italic 700 34px "Courier Prime"').then(repaint);
  }, [canvas, tex, paths, label]);

  useFrame(({ clock }) => {
    if (reduced || done.current) return;
    if (start.current === null) start.current = clock.elapsedTime;
    const t = Math.min(1, (clock.elapsedTime - start.current) / duration);
    paint(canvas.getContext('2d'), paths, t >= 1 ? Infinity : total * t, label);
    tex.needsUpdate = true;
    done.current = t >= 1;
  });

  return (
    <mesh geometry={sheet} rotation={[-Math.PI / 2, 0, rotation]} castShadow receiveShadow {...props}>
      <meshStandardMaterial map={tex} color="#dcd7ce" bumpMap={bump} bumpScale={3} roughness={0.92} alphaTest={0.5} />
    </mesh>
  );
}
