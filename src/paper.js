import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// A real wrinkled sheet: "Wrinkled Piece Of Paper" by carrot_Stinky on Sketchfab (CC BY 4.0),
// converted to public/models/paper.glb (long side 1, lying flat, wrinkles about 1% of that deep).
// Returns its geometry fitted to a w x h sheet in the XY plane, facing +Z like a PlaneGeometry, with
// UVs laid flat across it so a canvas texture maps onto it as onto a plane.
// depth scales the wrinkles; turn lays the sheet landscape; lift(x, y) adds height, e.g. curled corners.
export function useWrinkledSheet(w, h, { depth = 1, turn = false, lift } = {}) {
  const { scene } = useGLTF('/models/paper.glb');
  return useMemo(() => {
    let src;
    scene.traverse((o) => o.isMesh && (src ??= o.geometry));
    const geo = src.clone();
    geo.rotateX(Math.PI / 2); // the file is Y-up; the sheet goes back into XY
    if (turn) geo.rotateZ(Math.PI / 2);
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox;
    const sx = w / (max.x - min.x), sy = h / (max.y - min.y), cx = (min.x + max.x) / 2, cy = (min.y + max.y) / 2, cz = min.z; // the flat underside rests at z = 0
    const k = Math.max(w, h) * depth; // wrinkle height, in the sheet's own scale
    const pos = geo.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = (pos.getX(i) - cx) * sx, y = (pos.getY(i) - cy) * sy;
      pos.setXYZ(i, x, y, (pos.getZ(i) - cz) * k + (lift ? lift(x, y) : 0));
      uv[i * 2] = x / w + 0.5;
      uv[i * 2 + 1] = y / h + 0.5;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }, [scene, w, h, depth, turn, lift]);
}

useGLTF.preload('/models/paper.glb');
