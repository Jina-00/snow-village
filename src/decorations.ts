import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import hatUrl from './assets/hat.glb?url';
import carrotUrl from './assets/carrot.glb?url';
import buttonUrl from './assets/button.glb?url';
import scarfUrl from './assets/scarf.glb?url';
import bucketUrl from './assets/bucket.glb?url';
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

/* GLB decorations: each file is one textured mesh in unit space, loaded once and shared by every item of its
 * kind. Until it arrives an item is drawn with the shapes above inside its group, and the group goes in
 * `pending`; then the shapes are swapped for the model where they stand (same group, so its id, place and
 * tilt stay). If the file can't be loaded the shapes stay. */
type ModelKind = 'hat' | 'carrot' | 'button' | 'scarf' | 'bucket';
/** a model's meshes (one per material: named in the file), and the texture they share */
const models: Partial<Record<ModelKind, { parts: { geo: THREE.BufferGeometry; name: string }[]; tex: THREE.Texture | null }>> = {};
const pending: Record<ModelKind, Set<THREE.Group> | null> = { hat: new Set(), carrot: new Set(), button: new Set(), scarf: new Set(), bucket: new Set() };

/* Top hat: src/assets/hat.glb, brim's underside centred on the origin, brim 1 unit across (built by
 * docs/work/20261208-top-hat-glb/build.py). The band is painted red in the texture; the shader turns red texels
 * inside the band's ring into the chosen colour, keeping their weave as brightness, and red that bled onto the
 * felt elsewhere into felt. */
const HAT_BRIM = 1.32; // brim diameter, in head radii (same as the shape hat)
const hatMats = new Map<string, THREE.MeshStandardMaterial>();
function hatMat(c: number, ghost: boolean) {
  const k = c + (ghost ? 'g' : '');
  let m = hatMats.get(k);
  if (!m) {
    // double-sided: the scanned shell has a few hairline slits (band foot, brim rim) that would show the sky
    m = new THREE.MeshStandardMaterial({ map: models.hat!.tex, roughness: 0.9, side: THREE.DoubleSide });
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

/* Carrot: src/assets/carrot.glb, standing on its base centred on the origin with the tip at y = 1 (built by
 * docs/work/20261208-carrot-glb/build.py). Scaled to the shape carrot's length, a little slimmer than the model. */
const CARROT_LEN = 0.36, CARROT_GIRTH = 0.8;
const carrotMats: THREE.MeshStandardMaterial[] = [];
function carrotMat(ghost: boolean) {
  const i = ghost ? 1 : 0;
  if (!carrotMats[i]) {
    const m = carrotMats[i] = new THREE.MeshStandardMaterial({ map: models.carrot!.tex, roughness: 0.6 });
    if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
  }
  return carrotMats[i];
}

/* Button: src/assets/button.glb, lying face up with its back on the origin, radius 1 (built by
 * docs/work/20261208-button-glb/build.py). Its texture is grey shading only; the material gives the colour. */
// The face is dished (0.38 thick in the middle, 0.47 at the rim) and the attach point sits 3% inside the ball,
// so the snow's lumps would poke through the middle: lift the model a little off the attach point.
const BUTTON_LIFT = 0.2;
const buttonMats = new Map<string, THREE.MeshStandardMaterial>();
function buttonMat(c: number, ghost: boolean) {
  const k = c + (ghost ? 'g' : '');
  let m = buttonMats.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ map: models.button!.tex, color: DECO_COLORS[c], roughness: 0.5 });
    if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
    buttonMats.set(k, m);
  }
  return m;
}

/* Scarf: src/assets/scarf.glb, the ring's hole centred on the origin with radius 1, ring half as tall as about
 * 0.55, knot and tails toward +z (built by docs/work/20261208-scarf-glb/build.py). Its texture is grey knit
 * shading; the material gives the colour. Sized like the shape scarf: the hole hugs the neck, and the ring is
 * as tall as the shape's tube, which grows slowly with the neck so big scarves don't turn into tyres. */
const SCARF_HALF = 0.55;
const scarfTube = (s: number) => Math.max(0.05, 0.05 + s * 0.12);
const scarfMats = new Map<string, THREE.MeshStandardMaterial>();
function scarfMat(c: number, ghost: boolean) {
  const k = c + (ghost ? 'g' : '');
  let m = scarfMats.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ map: models.scarf!.tex, color: DECO_COLORS[c], roughness: 0.95 });
    if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
    scarfMats.set(k, m);
  }
  return m;
}

/* Bucket: src/assets/bucket.glb, upside down with its rim on the origin, rim 1 unit across, 0.85 tall (built by
 * docs/work/20261208-bucket-glb/build.py). Two meshes: 'bucket' (both shells and the lug plates) and 'handle'
 * (wire and knobs). The texture is grey shading; the body takes the chosen colour as painted metal, the handle
 * stays steel. Its rim is as wide as the shape bucket's. */
const BUCKET_RIM = 1.04; // rim diameter, in head radii
const bucketMats = new Map<string, THREE.MeshStandardMaterial>();
function bucketMat(c: number, ghost: boolean, handle: boolean) {
  const k = (handle ? 'h' : c) + (ghost ? 'g' : '');
  let m = bucketMats.get(k);
  if (!m) {
    m = handle
      ? new THREE.MeshStandardMaterial({ map: models.bucket!.tex, color: 0x9a9ea6, roughness: 0.45, metalness: 0.6 })
      : new THREE.MeshStandardMaterial({ map: models.bucket!.tex, color: DECO_COLORS[c], roughness: 0.4, metalness: 0.4 });
    if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
    bucketMats.set(k, m);
  }
  return m;
}

/** size the group for the model, which is in unit space (the shapes are sized in their geometry) */
function fit(kind: ModelKind, g: THREE.Group) {
  if (kind === 'hat') g.scale.setScalar(g.userData.s * HAT_BRIM);
  else if (kind === 'button') g.scale.setScalar(g.userData.s);
  else if (kind === 'bucket') g.scale.setScalar(g.userData.s * BUCKET_RIM);
  else if (kind === 'scarf') {
    // the snow swells above and below the neck, so the hole sits a little out from it and the ring stands taller
    // than the shape's tube, or the knitted ring sinks into the balls and only the knot shows
    const s = g.userData.s, tube = scarfTube(s), hole = s + tube * 0.3;
    g.scale.set(hole, tube * 1.5 / SCARF_HALF, hole);
  }
  else g.scale.set(CARROT_LEN * CARROT_GIRTH, CARROT_LEN, CARROT_LEN * CARROT_GIRTH);
}
function partMat(kind: ModelKind, g: THREE.Group, part: string) {
  const c = g.userData.c as number, ghost = g.userData.ghost as boolean;
  switch (kind) {
    case 'hat': return hatMat(c, ghost);
    case 'button': return buttonMat(c, ghost);
    case 'scarf': return scarfMat(c, ghost);
    case 'bucket': return bucketMat(c, ghost, part === 'handle');
    default: return carrotMat(ghost);
  }
}
/** put the model's meshes in the group */
function addModel(kind: ModelKind, g: THREE.Group) {
  for (const p of models[kind]!.parts) {
    const m = new THREE.Mesh(p.geo, partMat(kind, g, p.name));
    m.castShadow = m.receiveShadow = !g.userData.ghost; m.userData.id = g.userData.id;
    if (kind === 'button') m.position.y = BUTTON_LIFT;
    g.add(m);
  }
  fit(kind, g);
}
/** the model if it's here, else the shapes (and the group waits for the model) */
function modelOr(kind: ModelKind, g: THREE.Group, shapes: () => void) {
  if (models[kind]) addModel(kind, g);
  else { shapes(); pending[kind]?.add(g); }
}
function loadModel(kind: ModelKind, url: string, file: string) {
  new GLTFLoader().load(url, gltf => {
    const meshes: THREE.Mesh[] = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    if (!meshes.length) { console.warn(`${file}에 메시가 없어 기본 모양을 씁니다`); pending[kind] = null; return; }
    const mats = meshes.map(m => m.material as THREE.MeshStandardMaterial);
    models[kind] = {
      parts: meshes.map((m, i) => ({ geo: m.geometry.clone().applyMatrix4(m.matrixWorld), name: mats[i].name })),
      tex: mats[0].map,
    };
    pending[kind]!.forEach(g => { g.clear(); addModel(kind, g); });
    pending[kind] = null;
  }, undefined, err => { console.warn(`${file} 불러오기 실패, 기본 모양을 씁니다`, err); pending[kind] = null; });
}
loadModel('hat', hatUrl, 'hat.glb');
loadModel('carrot', carrotUrl, 'carrot.glb');
loadModel('button', buttonUrl, 'button.glb');
loadModel('scarf', scarfUrl, 'scarf.glb');
loadModel('bucket', bucketUrl, 'bucket.glb');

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
    case 'carrot': {
      const g = new THREE.Group(); g.userData.ghost = ghost;
      modelOr('carrot', g, () => g.add(new THREE.Mesh(carrotGeo, mat('carrot', ghost))));
      g.quaternion.setFromUnitVectors(UP, n); g.position.copy(A).addScaledVector(n, -0.04);
      o = g; break;
    }
    case 'button': {
      const s = d.s || 0.07, g = new THREE.Group();
      g.userData.c = c; g.userData.ghost = ghost; g.userData.s = s;
      modelOr('button', g, () => {
        g.add(new THREE.Mesh(buttonGeo, mat('c' + c, ghost)));
        const dark = mat('felt', ghost);
        for (const [hx, hz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) { const h = new THREE.Mesh(holeGeo, dark); h.position.set(hx, 0.34, hz); g.add(h); }
        g.scale.setScalar(s);
      });
      g.quaternion.setFromUnitVectors(UP, n); g.position.copy(A).addScaledVector(n, -s * 0.05);
      o = g; break;
    }
    case 'hat': {
      const s = d.s || 0.4, g = new THREE.Group();
      g.userData.c = c; g.userData.ghost = ghost; g.userData.s = s;
      modelOr('hat', g, () => {
        g.add(new THREE.Mesh(hatBrim, mat('felt', ghost)), new THREE.Mesh(hatCrown, mat('felt', ghost)), new THREE.Mesh(hatBand, mat('c' + c, ghost)));
        g.scale.setScalar(s);
      });
      g.quaternion.setFromUnitVectors(UP, n); g.position.copy(A).addScaledVector(n, -s * 0.08);
      o = g; break;
    }
    case 'bucket': {
      const s = d.s || 0.4, g = new THREE.Group();
      g.userData.c = c; g.userData.ghost = ghost; g.userData.s = s;
      modelOr('bucket', g, () => {
        const m = mat('m' + c, ghost), rim = new THREE.Mesh(bucketRim, m);
        // upside down: the wide rim sits on the head, the handle flops back over the body
        const handle = new THREE.Mesh(bucketHandle, mat('stone', ghost)); handle.position.y = 0.3; handle.rotation.x = -1.1;
        g.add(new THREE.Mesh(bucketBody, m), rim, handle);
        g.scale.setScalar(s);
      });
      g.quaternion.setFromUnitVectors(UP, n); g.position.copy(A).addScaledVector(n, -s * 0.12);
      o = g; break;
    }
    case 'scarf': {
      const s = d.s || 0.4, tube = scarfTube(s), g = new THREE.Group();
      g.userData.c = c; g.userData.ghost = ghost; g.userData.s = s;
      modelOr('scarf', g, () => {
        const m = mat('c' + c, ghost);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(s + tube * 0.4, tube, 10, 32), m); ring.rotation.x = Math.PI / 2; g.add(ring);
        const L = 0.45 + s * 0.6;
        for (const [ox, rz] of [[-0.08, 0.12], [0.1, -0.2]]) {
          const t = new THREE.Mesh(scarfTail, m); t.scale.set(1 + s * 0.6, L / 0.5, 1); t.position.set(ox + s * 0.25, 0, s + tube * 1.2); t.rotation.set(-0.15, 0, rz); g.add(t);
        }
      });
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
