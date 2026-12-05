import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// Desk props from public/models, credited in the masthead and README:
// books.glb: "Antique Book Set" by FrodoUndead (Sketchfab, CC BY 4.0), converted from its .blend.
// ink.glb: "Ink Bottle with Quill" by Matthew Collings (Sketchfab, CC BY 4.0).
// floor.glb: "Wooden Floor" by Blaine Frazier (Sketchfab, CC BY 4.0). Both with textures shrunk for the web.

// One model, or one named part of it, scaled and set down so it stands on the floor (y = 0) and is
// centred on its own position.
function Prop({ url, part, size, ...props }) {
  const { scene } = useGLTF(url);
  const object = useMemo(() => {
    const src = part ? scene.getObjectByName(part) : scene;
    if (!src) throw new Error(`${url} has no part named ${part}`);
    const o = src.clone(true);
    o.position.set(0, 0, 0);
    o.scale.multiplyScalar(size);
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    o.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    o.traverse((m) => m.isMesh && (m.castShadow = m.receiveShadow = true));
    return o;
  }, [scene, part, size, url]);
  return (
    <group {...props}>
      <primitive object={object} />
    </group>
  );
}

// Two of the set's flat stacks (the book file's Cube.131 and Cube.017; the loader drops the dots).
export function Books({ positions }) {
  return (
    <>
      <Prop url="/models/books.glb" part="Cube131" size={0.42} position={positions[0]} rotation={[0, 0.35, 0]} />
      <Prop url="/models/books.glb" part="Cube017" size={0.42} position={positions[1]} rotation={[0, -0.5, 0]} />
    </>
  );
}

// The plank floor (public/models/floor.glb, a 6 m square of boards),
// scaled so a board is about plank-sized next to the typewriter, its top face at y = 0.
const FLOOR = 50; // world units across
export function WoodFloor(props) {
  const { scene } = useGLTF('/models/floor.glb');
  const object = useMemo(() => {
    const o = scene.clone(true);
    o.rotation.x = -Math.PI / 2; // the file lies in its XY plane, boards facing +Z: turn them to face up
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    const k = FLOOR / (box.max.x - box.min.x);
    o.scale.multiplyScalar(k);
    o.position.set(-((box.min.x + box.max.x) / 2) * k, -box.max.y * k, -((box.min.z + box.max.z) / 2) * k);
    o.traverse((m) => {
      if (!m.isMesh) return;
      m.receiveShadow = true;
      m.material.roughness = 0.62; // worn varnish: a soft sheen where the window light lands
    });
    return o;
  }, [scene]);
  return (
    <group {...props}>
      <primitive object={object} />
    </group>
  );
}

export function InkBottle(props) {
  return <Prop url="/models/ink.glb" size={11} {...props} />;
}

useGLTF.preload('/models/books.glb');
useGLTF.preload('/models/ink.glb');
useGLTF.preload('/models/floor.glb');
