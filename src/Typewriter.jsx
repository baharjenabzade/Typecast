import { useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import * as THREE from 'three';
import { agedPaper, crumple } from './materials.js';
import { useWrinkledSheet } from './paper.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The model (public/typewriter, made by scripts/prepare-model.py) is in its own units;
// S brings it to scene size. Keys are objects named key_<char code>, plus "space".
const S = 0.42;
const PIVOT = [0.46, -1.92]; // y, z where the key levers hinge, at the back of the machine
const PRESS = 0.035; // radians a key tips when struck
const RIM_R = 0.215; // key rim radius, model units
const LEGEND_R = 0.19;

// Platen in model units: the strike line sits on its top front edge.
const STRIKE = [3.1, -3.05]; // y, z
const PAPER_TILT = -0.62; // leans back onto the paper table

// Paper: world size and its canvas, so text position maps to carriage travel.
const PAPER_W = 2.1;
const PAPER_H = 1.9;
const TEX_W = 1024;
const TEX_H = Math.round((TEX_W * PAPER_H) / PAPER_W);
const PX_PER_UNIT = TEX_W / PAPER_W;
const MARGIN_PX = 92;
const FONT_PX = 54; // desktop; phones pass a larger size so the paper stays legible
const BASELINE_PX = TEX_H - 270; // the strike line, just above the platen
const CREASES = 0; // no baked creases, so the text stays readable; the sheet itself is lightly wrinkled
const SHEET = { depth: 0.6, turn: true };
const BASELINE_UP = (TEX_H - BASELINE_PX) / PX_PER_UNIT; // world units from paper bottom to the strike line

// Crisp legends painted over the model's own (which blur at web texture sizes).
function legendTexture(ch) {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const font = '700 150px "Courier Prime"';
  const paint = () => {
    const grad = g.createRadialGradient(128, 110, 20, 128, 128, 128);
    grad.addColorStop(0, '#1d1b19');
    grad.addColorStop(1, '#0d0c0b');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#ece3cf';
    g.font = `${font}, monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(ch, 128, 140);
    t.needsUpdate = true;
  };
  paint();
  document.fonts.load(font).then(paint); // repaint once the typewriter face has loaded
  return t;
}

function drawPaper(canvas, lines, current, hint, font) {
  const lineH = font * 1.42;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, TEX_W, TEX_H);
  g.drawImage(agedPaper(TEX_W, TEX_H, 5, CREASES), 0, 0);
  g.font = `700 ${font}px "Courier Prime", monospace`;
  g.textBaseline = 'alphabetic';
  const all = [...lines, current];
  for (let i = all.length - 1, y = BASELINE_PX; i >= 0 && y > 0; i--, y -= lineH) {
    const line = all[i];
    if (i === all.length - 1 && !line && hint) {
      g.globalAlpha = 0.32;
      g.fillStyle = '#2b221c'; // ribbon ink, faded toward brown
      g.fillText(hint, MARGIN_PX, y);
      continue;
    }
    [...line].forEach((ch, j) => {
      // Uneven strikes: each letter gets its own ink weight and a hair of drift.
      const h = (ch.charCodeAt(0) * 31 + j * 17 + i * 7) % 100;
      g.globalAlpha = 0.72 + (h % 28) / 100;
      g.fillStyle = '#2a2420'; // ribbon ink, near black
      g.fillText(ch, MARGIN_PX + j * font * 0.6, y + ((h % 5) - 2) * 0.6);
    });
  }
  g.globalAlpha = 1;
}

// Splits the loaded model into the static body, the moving carriage and pressable keys.
function useMachine() {
  const obj = useLoader(OBJLoader, '/typewriter/typewriter.obj');
  const [map, normalMap, roughMetal, alphaMap] = useTexture([
    '/typewriter/color.webp',
    '/typewriter/normal.webp',
    '/typewriter/rough-metal.webp',
    '/typewriter/alpha.webp',
  ]);
  return useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [map, normalMap, roughMetal]) t.anisotropy = 8;
    const mat = new THREE.MeshStandardMaterial({
      map,
      normalMap,
      roughnessMap: roughMetal,
      metalnessMap: roughMetal,
      alphaMap,
      alphaTest: 0.5,
      roughness: 1,
      metalness: 1,
    });
    const body = [];
    const keys = [];
    let carriage = null;
    for (const m of obj.children) {
      m.material = mat;
      m.castShadow = m.receiveShadow = true;
      if (m.name === 'platen-rest-moveable') carriage = m;
      else if (m.name.startsWith('key_') || m.name === 'space') {
        // Re-centre on the hinge so a press is a small rotation, like a real key lever.
        // The loaded model is cached and this memo can rerun, so move each key only once.
        if (!m.geometry.userData.hinged) {
          m.geometry.translate(0, -PIVOT[0], -PIVOT[1]);
          m.geometry.userData.hinged = true;
        }
        m.geometry.computeBoundingBox();
        const ch = m.name === 'space' ? ' ' : String.fromCharCode(+m.name.slice(4));
        const b = m.geometry.boundingBox;
        keys.push({ ch, mesh: m, top: [(b.min.x + b.max.x) / 2, b.max.y - 0.012, b.max.z - RIM_R] });
      } else body.push(m);
    }
    return { body, keys, carriage };
  }, [obj, map, normalMap, roughMetal, alphaMap]);
}

function Key({ k, onPress, pressedAt }) {
  const pivot = useRef();
  const legend = useMemo(() => (k.ch === ' ' ? null : legendTexture(k.ch)), [k.ch]);
  useFrame(() => {
    const t = (performance.now() - (pressedAt.current.get(k.ch) ?? -1e9)) / 150;
    pivot.current.rotation.x = t < 1 ? PRESS * Math.sin(t * Math.PI) : 0;
  });
  return (
    <group ref={pivot} position={[0, PIVOT[0], PIVOT[1]]}>
      <primitive
        object={k.mesh}
        onPointerDown={(e) => (e.stopPropagation(), onPress(k.ch))}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      />
      {legend && (
        <mesh position={k.top} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[LEGEND_R, 40]} />
          <meshStandardMaterial map={legend} roughness={0.35} metalness={0.1} />
        </mesh>
      )}
    </group>
  );
}

export default function Typewriter({ ref, lines, current, hint, onPress, font = FONT_PX, ...props }) {
  const { body, keys, carriage } = useMachine();
  const pressedAt = useRef(new Map());
  const carriageRef = useRef();

  useImperativeHandle(ref, () => ({
    strike(ch) {
      pressedAt.current.set(ch === ' ' ? ' ' : ch.toUpperCase(), performance.now());
    },
  }));

  const sheet = useWrinkledSheet(PAPER_W, PAPER_H, SHEET);
  const canvas = useMemo(() => Object.assign(document.createElement('canvas'), { width: TEX_W, height: TEX_H }), []);
  const paperTex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [canvas]);

  const paperBump = useMemo(() => (CREASES ? new THREE.CanvasTexture(crumple(TEX_W, TEX_H, 5, CREASES).height) : null), []);

  useEffect(() => {
    const paint = () => {
      drawPaper(canvas, lines, current, hint, font);
      paperTex.needsUpdate = true;
    };
    paint();
    document.fonts.load(`700 ${font}px "Courier Prime"`).then(paint);
  }, [canvas, paperTex, lines, current, hint, font]);

  // The carriage carries the paper so the next letter always sits at the strike point (x = 0).
  const carriageX = PAPER_W / 2 - MARGIN_PX / PX_PER_UNIT - (current.length * font * 0.6) / PX_PER_UNIT;

  useFrame((_, dt) => {
    const c = carriageRef.current;
    c.position.x = reduced ? carriageX : THREE.MathUtils.damp(c.position.x, carriageX, 14, dt);
  });

  // Paper hangs from the strike line, leaning back; its text baseline lands on the strike line.
  const strike = [STRIKE[0] * S, STRIKE[1] * S];
  const up = PAPER_H / 2 - BASELINE_UP;
  const paperPos = [0, strike[0] + Math.cos(PAPER_TILT) * up, strike[1] + Math.sin(PAPER_TILT) * up];

  return (
    <group {...props}>
      <group scale={S}>
        {body.map((m) => (
          <primitive key={m.uuid} object={m} />
        ))}
        {keys.map((k) => (
          <Key key={k.ch} k={k} onPress={onPress} pressedAt={pressedAt} />
        ))}
      </group>
      <group ref={carriageRef} position={[carriageX, 0, 0]}>
        <primitive object={carriage} scale={S} />
        <mesh geometry={sheet} position={paperPos} rotation={[PAPER_TILT, 0, 0]} castShadow>
          <meshStandardMaterial map={paperTex} color="#e4ddd0" emissiveMap={paperTex} emissive="#ffffff" emissiveIntensity={0.03} bumpMap={paperBump} bumpScale={2} roughness={0.92} alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}
