import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import Sketch from './Sketch.jsx';
import Typewriter from './Typewriter.jsx';
import { Books, InkBottle, WoodFloor } from './Props.jsx';
import { EXAMPLE } from './example.js';
import { windowGobo, woodFloor } from './materials.js';

function Floor() {
  const mat = useMemo(woodFloor, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0.08]} receiveShadow material={mat}>
      <planeGeometry args={[40, 40]} />
    </mesh>
  );
}

// Characters per typed line. Phones type bigger, so fewer fit. Read once at load.
const PHONE = typeof window !== 'undefined' && window.innerWidth / window.innerHeight < 0.9;
// Late afternoon sun through a window to the upper right: one warm spotlight whose map is the window
// and a tree outside, so the light lands as a broken pool with soft leaf shadows.
function WindowLight({ aim }) {
  const map = useMemo(windowGobo, []);
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <primitive object={target} position={aim} />
      <spotLight
      target={target}
      position={[7, 7.5, -3.5]}
      angle={0.72}
      penumbra={0.35}
      decay={0}
      intensity={8}
      color="#ffd9a0"
      map={map}
      castShadow
      shadow-mapSize={[4096, 4096]}
      shadow-radius={3}
      shadow-bias={-0.0004}
      shadow-normalBias={0.02}
      />
    </>
  );
}

const LINE = PHONE ? 16 : 26;
const FONT = PHONE ? 80 : 54;
const CLEAN = /[^\p{L}\p{N} '-]/gu;

function wrap(text) {
  const out = [];
  let line = '';
  for (const w of text.split(' ')) {
    if (line && (line + ' ' + w).length > LINE) (out.push(line), (line = ''));
    line = line ? `${line} ${w}` : w.slice(0, LINE);
  }
  return line ? [...out, line] : out;
}
const replyLines = (p) => wrap(`${p.name}. ${p.note}`.trim());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Visitors get plain words; the technical detail goes to the console.
function visitorNote(err) {
  if (err.status === 429 || /quota|rate/i.test(err.message)) return 'Too many people are typing at once. Wait a minute, then try again.';
  if (/GEMINI_API_KEY/.test(err.message)) return 'The studio is closed: this copy of the site has no AI key yet.';
  return 'Something went wrong while sketching. Try again in a moment.';
}

// Wide screens: the sketch lies on the floor to the right. Tall screens: behind the machine.
function Layout({ children }) {
  const { size, camera } = useThree();
  const tall = size.width / size.height < 0.9;
  useEffect(() => {
    camera.position.set(...(tall ? [0.25, 19, 12.2] : [0.9, 8.45, 3.55]));
    camera.lookAt(...(tall ? [0.25, 0.6, 1.2] : [0.9, 0.3, -0.05]));
  }, [tall, camera]);
  return children(tall);
}

export default function App() {
  const [lines, setLines] = useState(() => [EXAMPLE.word, ...replyLines(EXAMPLE), '']);
  const [ghost, setGhost] = useState(null); // text the machine is typing by itself
  const [piece, setPiece] = useState({ ...EXAMPLE, n: 1 });
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const [note, setNote] = useState('');
  const input = useRef();
  const machine = useRef();

  const focus = () => input.current?.focus({ preventScroll: true });
  useEffect(focus, []);

  function press(ch) {
    if (busy) return;
    machine.current?.strike(ch);
    setWord((w) => (w + ch).replace(CLEAN, '').slice(0, LINE));
    focus();
  }

  function onChange(e) {
    const next = e.target.value.replace(CLEAN, '').slice(0, LINE);
    if (next.length > word.length) machine.current?.strike(next.at(-1));
    setWord(next);
  }

  async function typeOut(textLines) {
    for (const l of textLines) {
      for (let i = 1; i <= l.length; i++) {
        machine.current?.strike(l[i - 1]);
        setGhost(l.slice(0, i));
        await sleep(42);
      }
      setLines((ls) => [...ls, l]);
      setGhost('');
      await sleep(160);
    }
    setGhost(null);
  }

  async function cast(e) {
    e.preventDefault();
    const w = word.trim();
    if (!w || busy) return;
    setBusy(true);
    setNote('');
    setWord('');
    setLines((ls) => [...ls, w.toUpperCase()]);
    setGhost('');
    let dots = '';
    const wait = setInterval(() => {
      dots = dots.length >= 12 ? '' : dots + ' .';
      if (dots) machine.current?.strike('.');
      setGhost(dots);
    }, 420);
    let reply;
    try {
      const r = await fetch('/api/sketch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: w }),
      });
      const data = await r.json().catch(() => ({ error: `Server returned ${r.status}.` }));
      if (!r.ok) throw Object.assign(new Error(data.error), { status: r.status });
      setPiece((p) => ({ ...data, id: Date.now(), n: p.n + 1 }));
      reply = replyLines(data);
    } catch (err) {
      console.error('Typecast:', err.message);
      reply = wrap('The pencil broke. Try another word.');
      setNote(visitorNote(err));
    }
    clearInterval(wait);
    setGhost('');
    setSaid(reply.join(' '));
    await typeOut([...reply, '']);
    setBusy(false);
    focus();
  }

  const current = ghost ?? word.toUpperCase();

  return (
    <main className="desk" onClick={focus}>
      <header className="masthead">
        <h1>Typecast</h1>
        <p>
          Type a word on the machine. Gemini sketches it in pencil on the sheet beside it.
          <span className="credit">Shapes guided by Quick, Draw! doodles, Google, CC BY 4.0. Typewriter by Kuba "Volant" Wójcik, paper by carrot_Stinky, books by FrodoUndead, ink by Matthew Collings, floor by Blaine Frazier, on Sketchfab, CC BY 4.0.</span>
        </p>
      </header>

      <Canvas className="scene" shadows camera={{ fov: 30, position: [1.1, 6.6, 5.6] }} gl={{ antialias: true }} dpr={[1, 2]}>
        <color attach="background" args={['#1d130c']} />
        <fog attach="fog" args={['#1d130c', 22, 40]} />
        {/* faint cool fill from the room, so shadows stay brown-grey, not red-black */}
        <hemisphereLight args={['#8fa4c0', '#3a2414', 0.26]} />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={0.45} color="#ffe2c0" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
          <Lightformer form="rect" intensity={1.1} color="#ffb870" position={[-6, 2.5, 1]} rotation-y={Math.PI / 2} scale={[4, 6, 1]} />
          <Lightformer form="rect" intensity={0.3} position={[6, 2, -1]} rotation-y={-Math.PI / 2} scale={[4, 8, 1]} />
        </Environment>
        {/* the painted floor stands in while the plank floor model loads */}
        <Suspense fallback={<Floor />}>
          <WoodFloor rotation={[0, 0.08, 0]} />
        </Suspense>
        <Layout>
          {(tall) => (
            <>
              <WindowLight aim={tall ? [0.3, 0, 1.2] : [1.8, 0, 0.2]} />
              <Suspense fallback={null}>
                <Typewriter ref={machine} lines={lines} current={current} hint={busy ? '' : PHONE ? 'type a word' : 'type a word, press return'} onPress={press} font={FONT} position={[0, 0, tall ? 0 : 0.4]} />
                <Sketch piece={piece} number={piece.n} position={tall ? [0.35, 0.004, 3.5] : [3.3, 0.004, 0.5]} rotation={tall ? 0.04 : -0.12} scale={tall ? 1.15 : 0.98} />
                {/* at the sheet's top right corner, as if it had just inked the drawing */}
                <InkBottle position={tall ? [1.6, 0, 2.3] : [4.05, 0, -0.85]} rotation={[0, 0.6, 0]} />
                <Books positions={tall ? [[-2.4, 0, -1.6], [2.6, 0, -1.9]] : [[-2.75, 0, -1.25], [-2.7, 0, 2.15]]} />
              </Suspense>
              <ContactShadows position={[0, 0.002, 0]} opacity={0.55} scale={16} blur={2.4} far={2.6} resolution={1024} color="#120a05" />
              <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={0.25} maxPolarAngle={1.2} minAzimuthAngle={-0.6} maxAzimuthAngle={0.6} target={tall ? [0.25, 0.6, 1.2] : [0.9, 0.3, -0.05]} />
            </>
          )}
        </Layout>
      </Canvas>

      <form onSubmit={cast}>
        <label className="sr-only" htmlFor="word">Type a word, then press Return</label>
        <input
          id="word"
          ref={input}
          className="key-input"
          value={word}
          disabled={busy}
          maxLength={LINE}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          enterKeyHint="go"
          onChange={onChange}
        />
      </form>
      <p className="sr-only" aria-live="polite">{said}</p>
      {note && <p className="note" role="status">{note}</p>}
      <button type="button" className="tap" onClick={focus}>Tap to type</button>
    </main>
  );
}
