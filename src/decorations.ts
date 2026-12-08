import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import hatUrl from './assets/hat.glb?url';
import { mat } from './materials';
import { state, DECO_COLORS, type DecoKind, type Item, type ItemData } from './state';
import { r3 } from './util';

const UP = new THREE.Vector3(0, 1, 0), ZV = new THREE.Vector3(0, 0, 1);
const stoneGeo = new THREE.SphereGeometry(1, 12, 8);
const carrotGeo = new THREE.ConeGeometry(0.06, 0.36, 10); carrotGeo.translate(0, 0.18, 0); // base at origin, tip at +y
const buttonGeo = new THREE.CylinderGeometry(1, 1, 0.35, 18); buttonGeo.translate(0, 0.175, 0);
const holeGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 6);
function cyl(r1: number, r2: number, L: number) { const g = new THREE.CylinderGeometry(r1, r2, L, 6); g.translate(0, L / 2, 0); return g; }

/* unit-sized hat / bucket / scarf parts, scaled per item */
const hatBrim = new THREE.CylinderGeometry(0.66, 0.66, 0.05, 28); hatBrim.translate(0, 0.025, 0);
const hatCrown = new THREE.CylinderGeometry(0.4, 0.43, 0.62, 28); hatCrown.translate(0, 0.36, 0);
const hatBand = new THREE.CylinderGeometry(0.436, 0.44, 0.12, 28); hatBand.translate(0, 0.12, 0);
const bucketBody = new THREE.CylinderGeometry(0.36, 0.52, 0.58, 24); bucketBody.translate(0, 0.29, 0);
const bucketRim = new THREE.TorusGeometry(0.52, 0.03, 8, 28); bucketRim.rotateX(Math.PI / 2);
const bucketHandle = new THREE.TorusGeometry(0.46, 0.018, 6, 24, Math.PI);
const scarfTail = new THREE.BoxGeometry(0.16, 0.5, 0.05); scarfTail.translate(0, -0.25, 0);

/* Top hat: src/assets/hat.glb, one textured mesh with its brim's underside centred on the origin, brim 1 unit
 * across (built by docs/work/20261208-top-hat-glb/build.py). The band is painted red in the texture; the shader
 * turns red texels inside the band's ring into the chosen colour, keeping their weave as brightness, and red
 * that bled onto the felt elsewhere into felt. Until the model arrives hats are drawn with the shapes above,
 * then swapped in place. */
const HAT_BRIM = 1.32; // brim diameter, in head radii (same as the shape hat)
let hatGeo: THREE.BufferGeometry | null = null, hatTex: THREE.Texture | null = null;
let pendingHats: Set<THREE.Group> | null = new Set();
const hatMats = new Map<string, THREE.MeshStandardMaterial>();
function hatMat(c: number, ghost: boolean) {
  const k = c + (ghost ? 'g' : '');
  let m = hatMats.get(k);
  if (!m) {
    // double-sided: the scanned shell has a few hairline slits (band foot, brim rim) that would show the sky
    m = new THREE.MeshStandardMaterial({ map: hatTex, roughness: 0.9, side: THREE.DoubleSide });
    if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
    const band = { value: new THREE.Color(DECO_COLORS[c]) };
    m.onBeforeCompile = sh => {
      sh.uniforms.uBand = band;
      sh.vertexShader = 'varying vec3 vHat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHat = position;');
      sh.fragmentShader = 'uniform vec3 uBand;\nvarying vec3 vHat;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        float red = smoothstep(0.06, 0.2, diffuseColor.r - max(diffuseColor.g, diffuseColor.b));
        float rad = length(vHat.xz);
        float inBand = step(0.04, vHat.y) * step(vHat.y, 0.16) * step(0.27, rad) * step(rad, 0.38);
        vec3 weave = uBand * clamp(diffuseColor.r / 0.75, 0.55, 1.1);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.023, 0.026, 0.038), weave, inBand), red);
      }`);
    };
    m.customProgramCacheKey = () => 'hat';
    hatMats.set(k, m);
  }
  return m;
}
function hatMesh(g: THREE.Group) {
  const m = new THREE.Mesh(hatGeo!, hatMat(g.userData.c, g.userData.ghost));
  m.castShadow = m.receiveShadow = !g.userData.ghost; m.userData.id = g.userData.id;
  return m;
}
new GLTFLoader().load(hatUrl, gltf => {
  let mesh: THREE.Mesh | undefined;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; });
  if (!mesh) { console.warn('hat.glb에 메시가 없어 기본 모자를 씁니다'); pendingHats = null; return; }
  hatGeo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  hatTex = (mesh.material as THREE.MeshStandardMaterial).map;
  // hats built while loading: swap the shapes for the model where they stand
  pendingHats!.forEach(g => { g.clear(); g.scale.setScalar(g.userData.s * HAT_BRIM); g.add(hatMesh(g)); });
  pendingHats = null;
}, undefined, err => { console.warn('hat.glb 불러오기 실패, 기본 모자를 씁니다', err); pendingHats = null; });

function colorOf(d: ItemData) { return Number.isInteger(d.c) && d.c! >= 0 && d.c! <= 3 ? d.c! : 0; }

export function buildDeco(d: ItemData, ghost: boolean): THREE.Object3D {
  const n = new THREE.Vector3(d.nx, d.ny, d.nz), A = new THREE.Vector3(d.x, d.y, d.z);
  const c = colorOf(d);
  let o: THREE.Object3D;
  switch (d.kind) {
    case 'stone': {
      const s = d.s || 0.08; o = new THREE.Mesh(stoneGeo, mat('stone', ghost)); o.scale.set(s, s * 0.9, s * 0.55);
      o.quaternion.setFromUnitVectors(ZV, n); o.position.copy(A).addScaledVector(n, s * 0.15);
      break;
    }
    case 'carrot':
      o = new THREE.Mesh(carrotGeo, mat('carrot', ghost)); o.quaternion.setFromUnitVectors(UP, n); o.position.copy(A).addScaledVector(n, -0.04);
      break;
    case 'button': {
      const s = d.s || 0.07, g = new THREE.Group(), m = mat('c' + c, ghost);
      const body = new THREE.Mesh(buttonGeo, m); g.add(body);
      const dark = mat('felt', ghost);
      for (const [hx, hz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) { const h = new THREE.Mesh(holeGeo, dark); h.position.set(hx, 0.34, hz); g.add(h); }
      g.scale.setScalar(s); g.quaternion.setFromUnitVectors(UP, n); g.position.copy(A).addScaledVector(n, -s * 0.05);
      o = g; break;
    }
    case 'hat': {
      const s = d.s || 0.4, g = new THREE.Group();
      g.userData.c = c; g.userData.ghost = ghost; g.userData.s = s;
      if (hatGeo) { g.add(hatMesh(g)); g.scale.setScalar(s * HAT_BRIM); }
      else {
        g.add(new THREE.Mesh(hatBrim, mat('felt', ghost)), new THREE.Mesh(hatCrown, mat('felt', ghost)), new THREE.Mesh(hatBand, mat('c' + c, ghost)));
        g.scale.setScalar(s); pendingHats?.add(g);
      }
      g.quaternion.setFromUnitVectors(UP, n); g.position.copy(A).addScaledVector(n, -s * 0.08);
      o = g; break;
    }
    case 'bucket': {
      const s = d.s || 0.4, g = new THREE.Group(), m = mat('m' + c, ghost);
      const rim = new THREE.Mesh(bucketRim, m);
      // upside down: the wide rim sits on the head, the handle flops back over the body
      const handle = new THREE.Mesh(bucketHandle, mat('stone', ghost)); handle.position.y = 0.3; handle.rotation.x = -1.1;
      g.add(new THREE.Mesh(bucketBody, m), rim, handle);
      g.scale.setScalar(s); g.quaternion.setFromUnitVectors(UP, n); g.position.copy(A).addScaledVector(n, -s * 0.12);
      o = g; break;
    }
    case 'scarf': {
      const s = d.s || 0.4, tube = Math.max(0.05, 0.05 + s * 0.12), g = new THREE.Group(), m = mat('c' + c, ghost);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(s + tube * 0.4, tube, 10, 32), m); ring.rotation.x = Math.PI / 2; g.add(ring);
      const L = 0.45 + s * 0.6;
      for (const [ox, rz] of [[-0.08, 0.12], [0.1, -0.2]]) {
        const t = new THREE.Mesh(scarfTail, m); t.scale.set(1 + s * 0.6, L / 0.5, 1); t.position.set(ox + s * 0.25, 0, s + tube * 1.2); t.rotation.set(-0.15, 0, rz); g.add(t);
      }
      g.position.copy(A); g.rotation.y = Math.atan2(n.x, n.z);
      o = g; break;
    }
    default: { // stick
      const v = d.v ?? 0.5, L = 0.9 + v * 0.5, dir = n.clone().add(new THREE.Vector3(0, 0.35, 0)).normalize();
      const g = new THREE.Group(), m = mat('wood', ghost);
      g.add(new THREE.Mesh(cyl(0.022, 0.034, L), m));
      const t1 = new THREE.Mesh(cyl(0.012, 0.018, 0.3), m); t1.position.y = L * 0.62; t1.rotation.z = 0.7; g.add(t1);
      const t2 = new THREE.Mesh(cyl(0.01, 0.015, 0.22), m); t2.position.y = L * 0.82; t2.rotation.z = -0.6; g.add(t2);
      const t3 = new THREE.Mesh(cyl(0.008, 0.012, 0.16), m); t3.position.y = L * 0.97; t3.rotation.z = 0.35; g.add(t3);
      g.quaternion.setFromUnitVectors(UP, dir); g.rotateY(v * Math.PI * 2);
      g.position.copy(A).addScaledVector(dir, -0.14);
      o = g;
    }
  }
  return o;
}

/* ---------- placement on a ball ---------- */
export interface BallHit { h: THREE.Intersection; it: Item; id: string }

/** The ball resting directly on top of `id` (lowest one in its column), if any. */
function ballAbove(id: string): [string, ItemData] | null {
  const b = state.items.get(id)!.d; let best: [string, ItemData] | null = null;
  state.items.forEach((it, k) => {
    const o = it.d; if (o.kind !== 'ball' || k === id || o.y <= b.y) return;
    if (Math.hypot(o.x - b.x, o.z - b.z) < b.r! * 0.9 && (!best || o.y < best[1].y)) best = [k, o];
  });
  return best;
}
/** The ball `id` rests on (highest one in its column below it), if any. */
function ballBelow(id: string): [string, ItemData] | null {
  const b = state.items.get(id)!.d; let best: [string, ItemData] | null = null;
  state.items.forEach((it, k) => {
    const o = it.d; if (o.kind !== 'ball' || k === id || o.y >= b.y) return;
    if (Math.hypot(o.x - b.x, o.z - b.z) < o.r! * 0.9 && (!best || o.y > best[1].y)) best = [k, o];
  });
  return best;
}
function topOfStack(id: string): [string, ItemData] {
  let cur: [string, ItemData] = [id, state.items.get(id)!.d];
  for (let i = 0; i < 8; i++) { const up = ballAbove(cur[0]); if (!up) break; cur = up; }
  return cur;
}
const round = (d: ItemData) => {
  for (const k of ['x', 'y', 'z', 's'] as const) if (typeof d[k] === 'number') d[k] = r3(d[k]!);
  for (const k of ['nx', 'ny', 'nz'] as const) if (typeof d[k] === 'number') d[k] = +d[k]!.toFixed(4);
  return d;
};

export function decoData(kind: DecoKind, hit: BallHit): ItemData {
  const b = hit.it.d, r = b.r!, c = new THREE.Vector3(b.x, b.y, b.z);
  const n = hit.h.point.clone().sub(c).normalize();
  if (kind === 'hat' || kind === 'bucket') {
    const [tid, t] = topOfStack(hit.id);
    const tilt = new THREE.Vector3(n.x, 0, n.z).multiplyScalar(0.22).add(UP).normalize();
    const A = new THREE.Vector3(t.x, t.y, t.z).addScaledVector(tilt, t.r! * 0.93);
    return round({ kind, x: A.x, y: A.y, z: A.z, nx: tilt.x, ny: tilt.y, nz: tilt.z, s: t.r!, c: state.color, on: tid });
  }
  if (kind === 'scarf') {
    const face = new THREE.Vector3(n.x, 0, n.z); if (face.lengthSq() < 1e-4) face.set(0, 0, 1); face.normalize();
    // neck between the pressed ball and the one above it, or else the one below it
    const above = ballAbove(hit.id), below = above ? null : ballBelow(hit.id);
    const pair: [ItemData, [string, ItemData]] | null = above ? [b, above] : below ? [below[1], [hit.id, b]] : null;
    let lower = b, on = hit.id, y: number, ring: number;
    if (pair) {
      // neck = plane where the two spheres meet
      lower = pair[0]; const u = pair[1][1], lr = lower.r!, d = u.y - lower.y, h = (d * d + lr * lr - u.r! * u.r!) / (2 * d);
      y = lower.y + h; ring = Math.sqrt(Math.max(lr * lr - h * h, (u.r! * 0.5) ** 2)); on = pair[1][0];
    } else {
      const h = Math.min(Math.max(hit.h.point.y - b.y, -r * 0.6), r * 0.6);
      y = b.y + h; ring = Math.sqrt(r * r - h * h);
    }
    return round({ kind, x: lower.x, y, z: lower.z, nx: face.x, ny: 0, nz: face.z, s: Math.min(1.6, Math.max(0.1, ring)), c: state.color, on });
  }
  const A = c.clone().addScaledVector(n, r * 0.97);
  const d: ItemData = { kind, x: A.x, y: A.y, z: A.z, nx: n.x, ny: n.y, nz: n.z, on: hit.id };
  if (kind === 'stone') d.s = Math.min(0.13, Math.max(0.05, r * 0.13));
  if (kind === 'button') { d.s = Math.min(0.12, Math.max(0.045, r * 0.11)); d.c = state.color; }
  if (kind === 'stick') d.v = +Math.random().toFixed(3);
  return round(d);
}
