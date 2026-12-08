import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import cottageUrl from './assets/cottage.glb?url';
import pineUrl from './assets/pine.glb?url';
import spruceUrl from './assets/spruce.glb?url';
import firUrl from './assets/fir.glb?url';
import { OFF, PR_CAP } from './debug';
import { scene, aniso, roofGrain, roofGlint } from './scene';
import { frostTex, woodTex, gableTex, glowTex } from './textures';
import { mulberry } from './util';
import { heightAt, openDist, PLAZAS, LANES } from './world';
import { build } from './items';
import type { ItemData } from './state';

/* Village scenery (same for everyone: seeded): steep snow-laden houses in a valley ringed by frosted cedars. */
const rnd = mulberry(20261126);

const snowMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, roughness: 1, roughnessMap: roofGlint, map: roofGrain, bumpMap: roofGrain, bumpScale: 0.13,
  sheen: 1, sheenColor: 0xdde7ff, sheenRoughness: 0.85, // powdery rim, same as the snowballs
});
const wood = woodTex(aniso), gable = gableTex(aniso);
// lit windows: the panes glow warm through emissive maps that share the walls' UVs
const LAMP = 0xffb066;
const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, map: wood, emissive: LAMP, emissiveMap: woodTex(aniso, true), emissiveIntensity: 1.5 });
const gableMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, map: gable, side: THREE.DoubleSide, emissive: LAMP, emissiveMap: gableTex(aniso, true), emissiveIntensity: 1.5 });
for (const t of [wallMat.emissiveMap!, gableMat.emissiveMap!]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
// light spilling out: a haze in front of the windows
const glow = glowTex();
const haloMat = new THREE.MeshBasicMaterial({ visible: !OFF.has('halos'), color: 0xffb066, map: glow, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
// a haze plane seen edge-on reads as a bright line beside the window: fade it out as you look along it
haloMat.onBeforeCompile = sh => {
  sh.vertexShader = 'varying float vFacing;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));`);
  sh.fragmentShader = 'varying float vFacing;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `diffuseColor.a *= smoothstep(0.2, 0.6, vFacing);
    #include <opaque_fragment>`);
};
const planeGeo = new THREE.PlaneGeometry(1, 1);
const shedMat = new THREE.MeshStandardMaterial({ color: 0xa3302a, roughness: 0.85 });
const tanMat = new THREE.MeshStandardMaterial({ color: 0xa88866, roughness: 0.9 });
const lumpGeo = new THREE.SphereGeometry(1, 16, 10);

function shadowed<T extends THREE.Object3D>(o: T) { o.traverse(m => { const glowy = (m as THREE.Mesh).material === haloMat; m.castShadow = !glowy; m.receiveShadow = !glowy; }); return o; }

/** Thick, rounded snow load on an A-frame: a chevron slab extruded along the ridge. */
function snowRoof(span: number, rise: number, len: number, thick: number) {
  const hw = span / 2, s = new THREE.Shape();
  const ix = hw - thick * 1.4, iy = rise - thick * (rise / hw + 1) * 0.9;
  s.moveTo(-hw, 0); s.lineTo(0, rise); s.lineTo(hw, 0); s.lineTo(ix, 0); s.lineTo(0, iy); s.lineTo(-ix, 0); s.closePath();
  const bev = thick * 0.55;
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 4 });
  g.translate(0, bev * 0.6, -len / 2);
  return { geo: g, inner: { ix, iy } };
}

/** The procedural house: kept as the fallback if cottage.glb can't be loaded. */
function house(kind: 'gassho' | 'low' | 'shed', r: () => number) {
  const g = new THREE.Group();
  let w: number, d: number, h: number, rise: number, thick: number;
  if (kind === 'gassho') { w = 3.4 + r() * 1.2; d = 4 + r() * 1.6; h = 1.6 + r() * 0.5; rise = w * (1.05 + r() * 0.2); thick = 0.55; }
  else if (kind === 'low') { w = 3.6 + r() * 1.6; d = 3 + r() * 1.4; h = 2.1 + r() * 0.8; rise = w * 0.32; thick = 0.45; }
  else { w = 2 + r() * 0.6; d = 2.2 + r() * 0.6; h = 1.5 + r() * 0.3; rise = w * 0.35; thick = 0.4; }
  const wallM = kind === 'shed' ? shedMat : r() < 0.2 ? tanMat : wallMat;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallM);
  if (wallM === wallMat) { const uv = walls.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(w / 1.6)), uv.getY(i)); }
  walls.position.y = h / 2; g.add(walls);
  if (wallM === wallMat) {
    // haze in front of each wall, at window height
    for (const [px, pz, ry, span] of [[w / 2 + 0.06, 0, Math.PI / 2, d], [-w / 2 - 0.06, 0, -Math.PI / 2, d], [0, d / 2 + 0.06, 0, w], [0, -d / 2 - 0.06, Math.PI, w]] as const) {
      const halo = new THREE.Mesh(planeGeo, haloMat); halo.scale.set(span * 1.25, h * 1.2, 1);
      halo.position.set(px, h * 0.55, pz); halo.rotation.y = ry; halo.renderOrder = 2; g.add(halo);
    }
  }

  const over = 0.5, roof = snowRoof(w + over * 2, rise, d + over, thick);
  const rm = new THREE.Mesh(roof.geo, snowMat); rm.position.y = h; g.add(rm);
  // wooden gable ends show inside the snow chevron
  if (kind !== 'shed') {
    const gs = new THREE.Shape(); const gw = Math.min(w / 2, roof.inner.ix), gh = roof.inner.iy * (gw / roof.inner.ix);
    gs.moveTo(-gw, 0); gs.lineTo(0, gh); gs.lineTo(gw, 0); gs.closePath();
    const gg = new THREE.ShapeGeometry(gs);
    const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6, uv.getY(i) * 0.6);
    for (const z of [d / 2 + 0.01, -d / 2 - 0.01]) { const m = new THREE.Mesh(gg, kind === 'low' ? wallMat : gableMat); m.position.set(0, h, z); g.add(m); }
  }
  // drifts banked against the walls
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const side = r() < 0.5 ? -1 : 1, along = (r() - 0.5) * d;
    const l = new THREE.Mesh(lumpGeo, snowMat);
    const sx = 0.7 + r() * 0.9; l.scale.set(sx, 0.35 + r() * 0.45, 0.8 + r() * 1.2);
    l.position.set(side * (w / 2 + 0.1), 0, along); g.add(l);
  }
  g.userData.footprint = Math.max(w, d) / 2 + 0.3; // walls plus a little eave, for bumping into
  // string lights, kept just OUTSIDE the snow load: the roof's rounded bevel pushes its surface out by
  // `bev` beyond the chevron outline (and lifts it bev*0.6), so measure from there
  const hw = (w + over * 2) / 2, len = d + over, bev = thick * 0.55, lift = bev * 0.6, lights: THREE.Vector3[] = [];
  const STEP = 0.32, GAP = 0.09; // spacing between bulbs; how far they sit off the snow
  // along both eaves, hanging under the roof's edge and sagging a little between hooks
  for (const sx of [-1, 1]) {
    const n = Math.max(2, Math.round(len / STEP));
    for (let i = 0; i <= n; i++) {
      const z = -len / 2 + (i / n) * len, sag = Math.sin(((i % 4) / 4) * Math.PI) * 0.07;
      lights.push(new THREE.Vector3(sx * (hw + bev * 0.7), h + lift - bev - GAP - sag, z));
    }
  }
  // up both slopes of each gable end, offset outward from the slope and in front of the end face
  const edge = Math.hypot(hw, rise), nx = rise / edge, ny = hw / edge; // outward normal of the right slope
  for (const sz of [-1, 1]) {
    const z = sz * (len / 2 + bev + GAP), n = Math.max(2, Math.round(edge / STEP));
    for (const sx of [-1, 1]) for (let i = 0; i <= n; i++) {
      if (sx < 0 && i === n) continue; // the apex once
      const t = i / n, ex = sx * hw * (1 - t), ey = rise * t;
      lights.push(new THREE.Vector3(ex + sx * nx * (bev + GAP), h + lift + ey + ny * (bev + GAP), z));
    }
  }
  g.userData.lights = lights;
  g.userData.eave = h;
  return shadowed(g);
}

/* Cottages: src/assets/cottage.glb, one textured mesh 1 unit wide and 0.92 tall standing on its origin, door
   facing +z. Its emissive map lights the windows and the lantern. Every house shares it as one InstancedMesh. */
const COTTAGE_EAVE = 0.376;  // top of the walls, where the snow roof starts (model units)
const COTTAGE_WALL = 0.36;   // half the walls' width; the drifts and roof reach 0.5
/** where string lights hang along the snow roof's edge: x,y,z triples in model units, measured from cottage.glb
 *  (both side eaves front to back, then the front and back gables left to right) */
const COTTAGE_LIGHTS = [
  0.437, 0.339, 0.341, 0.435, 0.346, 0.283, 0.44, 0.353, 0.225, 0.457, 0.34, 0.167, 0.448, 0.354, 0.109, 0.435, 0.367, 0.052, 0.451, 0.352, -0.006, 0.432, 0.363, -0.064,
  0.449, 0.351, -0.122, 0.462, 0.337, -0.18, 0.455, 0.35, -0.237, 0.442, 0.359, -0.295, 0.467, 0.335, -0.353, 0.467, 0.334, -0.411, 0.449, 0.353, -0.469,
  -0.389, 0.364, 0.341, -0.394, 0.356, 0.283, -0.387, 0.368, 0.225, -0.406, 0.351, 0.167, -0.401, 0.351, 0.109, -0.387, 0.379, 0.052, -0.401, 0.368, -0.006, -0.39, 0.373, -0.064,
  -0.398, 0.359, -0.122, -0.408, 0.343, -0.18, -0.405, 0.35, -0.237, -0.394, 0.371, -0.295, -0.406, 0.348, -0.353, -0.41, 0.335, -0.411, -0.394, 0.351, -0.469,
  -0.37, 0.357, 0.363, -0.313, 0.381, 0.359, -0.256, 0.466, 0.341, -0.199, 0.584, 0.332, -0.143, 0.666, 0.335, -0.086, 0.693, 0.337, -0.029, 0.734, 0.339, 0.028, 0.736, 0.338,
  0.085, 0.704, 0.337, 0.142, 0.682, 0.338, 0.199, 0.662, 0.337, 0.256, 0.483, 0.339, 0.313, 0.425, 0.359, 0.37, 0.351, 0.382, 0.427, 0.348, 0.369,
  -0.37, 0.351, -0.493, -0.313, 0.378, -0.499, -0.256, 0.463, -0.481, -0.199, 0.577, -0.47, -0.143, 0.669, -0.471, -0.086, 0.697, -0.471, -0.029, 0.747, -0.473, 0.028, 0.747, -0.473,
  0.085, 0.718, -0.471, 0.142, 0.685, -0.473, 0.199, 0.662, -0.47, 0.256, 0.488, -0.48, 0.313, 0.457, -0.49, 0.37, 0.395, -0.511, 0.427, 0.345, -0.491,
];
let cottageMat: THREE.MeshStandardMaterial | null = null;
let lampLevel = 1.5; // the windows' glow until day/night first sets it

/** spots whose light falls on the snow around them (houses and decorated trees), for the light pool */
export const lightAnchors: { pos: THREE.Vector3; kind: 'house' | 'tree' }[] = [];
/** where each house's string lights hang, in world space (filled as houses are placed) */
const houseLights: THREE.Vector3[] = [];
/** Round footprints the walkers bump into (houses, tree trunks). */
export const obstacles: { x: number; z: number; r: number }[] = [];

/* cottages ringing each plaza, door to the middle, leaving gaps where the lanes come in and the middle free for snowmen */
const housePos: [number, number][] = [];
const cottages: { matrix: THREE.Matrix4; seed: number; plaza: number }[] = [];
{
  const o = new THREE.Object3D(), v = new THREE.Vector3();
  PLAZAS.forEach((pz, pi) => {
    const laneAngles = LANES.filter(l => l.includes(pi)).map(([i, j]) => { const q = PLAZAS[i === pi ? j : i]; return Math.atan2(q.z - pz.z, q.x - pz.x); });
    const n = pi === 0 ? 10 : 7;
    let placed = 0;
    for (let k = 0; k < n * 3 && placed < n; k++) {
      const a = (placed + rnd() * 0.6) / n * Math.PI * 2 + pi;
      if (laneAngles.some(la => Math.abs(Math.atan2(Math.sin(a - la), Math.cos(a - la))) < 0.42)) { placed++; continue; }
      const R = pz.r + 3.5 + rnd() * 5;
      const x = pz.x + Math.cos(a) * R, z = pz.z + Math.sin(a) * R;
      const S = 5.4 + rnd() * 1.2, w = COTTAGE_WALL * S; // 5–6 m tall, the door a head above a villager
      // stand on the lowest ground under the walls so no corner floats on a slope
      const y = Math.min(heightAt(x, z), heightAt(x - w, z - w), heightAt(x + w, z - w), heightAt(x - w, z + w), heightAt(x + w, z + w)) - 0.05;
      o.position.set(x, y, z); o.scale.setScalar(S); o.rotation.set(0, 0, 0);
      o.lookAt(pz.x, y, pz.z); o.rotateY((rnd() - 0.5) * 0.6); // door roughly toward the plaza
      o.updateMatrix();
      cottages.push({ matrix: o.matrix.clone(), seed: Math.floor(rnd() * 1e9), plaza: pi });
      housePos.push([x, z]);
      for (let i = 0; i < COTTAGE_LIGHTS.length; i += 3) houseLights.push(v.fromArray(COTTAGE_LIGHTS, i).applyMatrix4(o.matrix).clone());
      // haze in front of each wall, at window height
      for (const [hx, hz, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]] as const) {
        const halo = new THREE.Mesh(planeGeo, haloMat); halo.scale.set(0.9, 0.42, 1);
        halo.position.set(hx * (COTTAGE_WALL + 0.06), 0.25, hz * (COTTAGE_WALL + 0.06)); halo.rotation.y = ry; halo.renderOrder = 2;
        halo.applyMatrix4(o.matrix); scene.add(halo);
      }
      lightAnchors.push({ pos: new THREE.Vector3(x, y + COTTAGE_EAVE * S + 0.3, z), kind: 'house' });
      obstacles.push({ x, z, r: w + 0.5 });
      placed++;
    }
  });
}
/** the cottages' wall colour: the model's walls are royal blue, which reads purple under the night sky */
const WALL_BROWN = new THREE.Color(0xb8865c);
/** repaint the blue wall texels brown, keeping the planks' light and shade (median wall blue is 0.275, linear) */
function brownWalls(mat: THREE.MeshStandardMaterial) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uWall = { value: WALL_BROWN };
    sh.fragmentShader = 'uniform vec3 uWall;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 c = diffuseColor.rgb;
        // the deep, saturated wall blue only (red and green under ~a third of blue); pale bluish snow in shade stays snow
        // (dark navy in the corner grooves too, so no blue line is left where two walls meet)
        float wall = smoothstep(0.42, 0.28, max(c.r, c.g) / max(c.b, 1e-3)) * smoothstep(0.006, 0.02, c.b);
        diffuseColor.rgb = mix(c, uWall * clamp(c.b / 0.275, 0.3, 1.35), wall);
      }`);
  };
}
new GLTFLoader().load(cottageUrl, gltf => {
  let mesh: THREE.Mesh | undefined;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; });
  if (!mesh) { cottageFallback(); return; }
  const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  const mat = cottageMat = mesh.material as THREE.MeshStandardMaterial;
  mat.metalness = 0; mat.roughness = 0.9; mat.emissiveIntensity = lampLevel;
  brownWalls(mat);
  // one InstancedMesh per plaza: each has its own bounds, so plazas off screen (and out of the sun's
  // shadow box) are culled instead of drawing every house in the valley every frame
  PLAZAS.forEach((_, pi) => {
    const mine = cottages.filter(c => c.plaza === pi);
    if (!mine.length) return;
    const im = new THREE.InstancedMesh(geo, mat, mine.length);
    mine.forEach((c, i) => im.setMatrixAt(i, c.matrix));
    im.computeBoundingSphere();
    im.castShadow = true; im.receiveShadow = true;
    scene.add(im);
  });
}, undefined, err => { console.warn('cottage.glb 불러오기 실패, 기본 집으로 대신합니다', err); cottageFallback(); });
/** the procedural houses in the cottages' places (without their string lights) */
function cottageFallback() {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  for (const c of cottages) {
    const r = mulberry(c.seed), g = house(r() < 0.55 ? 'gassho' : 'low', r);
    c.matrix.decompose(p, q, s);
    g.position.copy(p); g.quaternion.copy(q); g.rotateY(Math.PI / 2); // ridge along the ring
    scene.add(g);
  }
}

/* frosted cedars: tall rounded spires, instanced */
function cedarGeometry() {
  const pts: THREE.Vector2[] = [];
  const H = 1;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, y = t * H;
    // plump, slightly bulging body with a blunt rounded tip and a tucked-in skirt
    const body = Math.pow(Math.max(0, 1 - t), 0.62) * (1 + 0.18 * Math.sin(Math.min(1, t * 1.6) * Math.PI));
    const skirt = Math.min(1, 0.72 + t * 6);
    const r = 0.25 * body * skirt;
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), y));
  }
  const g = new THREE.LatheGeometry(pts, 14);
  // darker at the foot, frosted brighter toward the tip
  const col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < g.attributes.position.count; i++) { const k = 0.7 + 0.3 * Math.min(1, g.attributes.position.getY(i) * 1.6); col.set([k, k, k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const frost = frostTex(41, aniso); frost.repeat.set(3, 5);
const cedarMat = new THREE.MeshStandardMaterial({ color: 0xe4efff, roughness: 1, map: frost, vertexColors: true });
/**
 * Snowy conifers that stand near the plazas and lanes instead of cedars: src/assets/*.glb, each one mesh 1 unit tall
 * standing on its origin. height: its height for a cedar spot of height h (5–13 m), lower for the wide ones.
 * profile: its outer radius at each tenth of its height (measured from the model), for the fairy lights.
 */
const CONIFERS = [
  { url: pineUrl, share: 0.4, height: (h: number) => 3.4 + (h - 5) * 0.35, profile: [0.293, 0.402, 0.431, 0.42, 0.336, 0.317, 0.26, 0.212, 0.151, 0.067] },
  { url: spruceUrl, share: 0.35, height: (h: number) => 4.6 + (h - 5) * 0.45, profile: [0.174, 0.257, 0.269, 0.253, 0.222, 0.171, 0.146, 0.126, 0.088, 0.072] },
  { url: firUrl, share: 0.25, height: (h: number) => 3.2 + (h - 5) * 0.3, profile: [0.326, 0.37, 0.434, 0.437, 0.391, 0.306, 0.325, 0.302, 0.242, 0.272] },
];
const CONIFER_RANGE = 18;  // m from open ground: inside this, a conifer instead of a cedar
const CONIFER_SCALE = 1.15; // all conifers this much bigger than their height() …
/** … unless that would put its branches over a house or into the plaza: then just as big as fits (never below height()) */
function coniferHeight(kind: number, h: number, x: number, z: number, fd: number) {
  const c = CONIFERS[kind], base = c.height(h), reach = Math.max(...c.profile.slice(0, 5));
  let room = fd + 1.5; // may lean a little over the edge of open ground
  for (const o of houseFoot) room = Math.min(room, Math.hypot(x - o.x, z - o.z) - o.r - 0.3);
  return Math.max(base, Math.min(base * CONIFER_SCALE, room / reach));
}
const houseFoot = obstacles.slice(); // only houses so far
/** [x, z, height, width, kind, conifer height]: kind is an index into CONIFERS, or -1 for a cedar */
const spots: [number, number, number, number, number, number][] = [];
const kindRnd = mulberry(5150); // its own stream, so the village layout stays as it was
function pickKind() { let r = kindRnd(), k = 0; while (k < CONIFERS.length - 1 && r >= CONIFERS[k].share) r -= CONIFERS[k++].share; return k; }
function coniferRadius(kind: number, t: number) {
  const pr = CONIFERS[kind].profile, f = Math.min(9, Math.max(0, t * 10 - 0.5)), i = Math.min(8, Math.floor(f));
  return pr[i] + (pr[i + 1] - pr[i]) * (f - i);
}
const tooClose = (x: number, z: number) => housePos.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 4.5);
for (let tries = 0; spots.length < 700 && tries < 30000; tries++) {
  const x = (rnd() * 2 - 1) * 125, z = (rnd() * 2 - 1) * 125, fd = openDist(x, z);
  if (fd < 1.5 || tooClose(x, z)) continue;
  if (fd < 12 && rnd() < 0.7) continue; // a few at the forest edge, dense on the hills between plazas
  const h = 5 + rnd() * 6 + (fd > 12 ? 2 : 0), wd = h * (0.19 + rnd() * 0.06);
  const kind = fd < CONIFER_RANGE ? pickKind() : -1;
  const ch = kind < 0 ? 0 : coniferHeight(kind, h, x, z, fd);
  spots.push([x, z, h, wd, kind, ch]);
  if (fd < 25) obstacles.push({ x, z, r: kind < 0 ? wd * 0.55 : ch * Math.max(...CONIFERS[kind].profile.slice(0, 5)) * 0.7 });
}
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
const cedarMats: THREE.Matrix4[] = [];
const coniferMats = CONIFERS.map(() => [] as THREE.Matrix4[]), coniferAsCedar = CONIFERS.map(() => [] as THREE.Matrix4[]);
for (const [x, z, h, wd, kind, ch] of spots) {
  q.setFromAxisAngle(up, rnd() * Math.PI * 2);
  const cedar = m4.compose(p.set(x, heightAt(x, z) - 0.3, z), q, sc.set(wd * 4, h, wd * 4)).clone();
  if (kind < 0) { cedarMats.push(cedar); continue; }
  coniferMats[kind].push(m4.compose(p.set(x, heightAt(x, z) - 0.12, z), q, sc.set(ch, ch, ch)).clone());
  coniferAsCedar[kind].push(cedar);
}
function addTrees(geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[]) {
  if (OFF.has('trees') || !mats.length) return;
  const im = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  im.castShadow = true; im.receiveShadow = true;
  scene.add(im);
}
const cedarGeo = cedarGeometry();
addTrees(cedarGeo, cedarMat, cedarMats);
/** how much of the cedars' frost to sprinkle over the conifers' needles (0: plain green, 1: as frosted as a cedar) */
const NEEDLE_FROST = 0.45;
const needleFrost = frostTex(57, aniso);
/** frost the needles only: green texels (not snow, not bark) take on the cedars' frost speckle */
function frostNeedles(mat: THREE.MeshStandardMaterial) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uFrost = { value: needleFrost };
    sh.uniforms.uFrostAmt = { value: NEEDLE_FROST };
    sh.fragmentShader = 'uniform sampler2D uFrost;\nuniform float uFrostAmt;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 c = diffuseColor.rgb;
        float needle = smoothstep(1.3, 2.2, c.g / (c.r + 0.004)) * (1.0 - smoothstep(0.25, 0.5, dot(c, vec3(0.333))));
        vec3 frost = texture2D(uFrost, vMapUv * 9.0).rgb;
        diffuseColor.rgb = mix(c, mix(c, frost * vec3(0.92, 0.97, 1.0), 0.55), needle * uFrostAmt * 1.6);
      }`);
  };
}
// conifers: plain cedars stand in until each model loads (or if it fails)
CONIFERS.forEach((c, k) => new GLTFLoader().load(c.url, gltf => {
  let mesh: THREE.Mesh | undefined;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; });
  if (!mesh) { addTrees(cedarGeo, cedarMat, coniferAsCedar[k]); return; }
  const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  const mat = mesh.material as THREE.MeshStandardMaterial;
  mat.metalness = 0; mat.roughness = 1;
  frostNeedles(mat);
  addTrees(geo, mat, coniferMats[k]);
}, undefined, err => { console.warn('나무 모델 불러오기 실패, 삼나무로 대신합니다', c.url, err); addTrees(cedarGeo, cedarMat, coniferAsCedar[k]); }));

/* fairy lights wound round the cedars near the plazas and lanes: one point each, glowing and twinkling */
const BULB_COLORS = [0xffd36b, 0xff5a4a, 0xfff3d6, 0xff8fb0, 0x8fd8ff, 0xffb347];
/** the cedar's radius at fraction t of its height (same profile as cedarGeometry), times its width */
function cedarRadius(t: number) {
  const body = Math.pow(Math.max(0, 1 - t), 0.62) * (1 + 0.18 * Math.sin(Math.min(1, t * 1.6) * Math.PI));
  return 0.25 * body * Math.min(1, 0.72 + t * 6) * 4; // ×4: the instance scale applied to the unit profile
}
const bulbPos: number[] = [], bulbCol: number[] = [], bulbPhase: number[] = [];
{
  const lr = mulberry(777), c = new THREE.Color();
  for (const [x, z, cedarH, wd, kind, coniferH] of spots) {
    if (openDist(x, z) > 14 || lr() < 0.35) continue; // decorate the trees people walk past
    const pine = kind >= 0, h = pine ? coniferH : cedarH;
    const turns = 3 + lr() * 1.5, n = Math.round(h * 4), off = lr() * Math.PI * 2, base = heightAt(x, z) - (pine ? 0.12 : 0.3);
    lightAnchors.push({ pos: new THREE.Vector3(x, base + h * 0.35, z), kind: 'tree' });
    for (let k = 0; k < n; k++) {
      const t = 0.1 + (k / n) * 0.75, a = off + t * turns * Math.PI * 2;
      const rr = pine ? h * coniferRadius(kind, t) * 1.02 + 0.03 : wd * cedarRadius(t) * 1.04 + 0.03;
      bulbPos.push(x + Math.cos(a) * rr, base + t * h, z + Math.sin(a) * rr);
      c.setHex(BULB_COLORS[Math.floor(lr() * BULB_COLORS.length)]); bulbCol.push(c.r, c.g, c.b);
      bulbPhase.push(lr() * Math.PI * 2);
    }
  }
  // houses: warmer strings (gold, warm white, a little red)
  const HOUSE_COLORS = [0xffd36b, 0xfff1d0, 0xffd36b, 0xff6a4a, 0xffb347];
  for (const v of houseLights) {
    bulbPos.push(v.x, v.y, v.z);
    c.setHex(HOUSE_COLORS[Math.floor(lr() * HOUSE_COLORS.length)]); bulbCol.push(c.r, c.g, c.b);
    bulbPhase.push(lr() * Math.PI * 2);
  }
}
/** pixels per metre at distance 1 for the 50° camera, so bulbs keep their world size */
function bulbScale() { return innerHeight * Math.min(devicePixelRatio, PR_CAP) * 0.5 / Math.tan(THREE.MathUtils.degToRad(25)); }
const bulbGeo = new THREE.BufferGeometry();
bulbGeo.setAttribute('position', new THREE.Float32BufferAttribute(bulbPos, 3));
bulbGeo.setAttribute('color', new THREE.Float32BufferAttribute(bulbCol, 3));
bulbGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(bulbPhase, 1));
const bulbMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uGlow: { value: 1 }, uScale: { value: bulbScale() } },
  vertexShader: /* glsl */`
    attribute vec3 color; attribute float aPhase;
    uniform float uTime; uniform float uScale;
    varying vec3 vColor; varying float vTw;
    void main() {
      vColor = color;
      vTw = 0.6 + 0.4 * sin(uTime * (1.6 + fract(aPhase * 5.3) * 2.0) + aPhase);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = max(3.0, 0.9 * uScale / -mv.z);   // ~0.9 m across including the halo
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    uniform float uGlow; varying vec3 vColor; varying float vTw;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float core = smoothstep(0.13, 0.04, d);          // the bulb itself
      float halo = pow(smoothstep(0.5, 0.0, d), 2.2);  // its glow
      float a = (core * 1.4 + halo * 0.9 * uGlow) * vTw;
      vec3 c = mix(vColor, vec3(1.0), core * 0.5);
      gl_FragColor = vec4(c * a, a);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const bulbs = new THREE.Points(bulbGeo, bulbMat); bulbs.frustumCulled = false; bulbs.renderOrder = 3;
if (!OFF.has('bulbs')) scene.add(bulbs);
addEventListener('resize', () => { bulbMat.uniforms.uScale.value = bulbScale(); });
/** each frame: let the lights twinkle */
export function updateTreeLights(t: number) { bulbMat.uniforms.uTime.value = t; }

/** how bright the windows and their haze are (day/night sets this) */
export function setLamps(intensity: number, halo: number, treeGlow = 1) {
  lampLevel = intensity; if (cottageMat) cottageMat.emissiveIntensity = intensity;
  wallMat.emissiveIntensity = intensity; gableMat.emissiveIntensity = intensity; haloMat.opacity = halo;
  bulbMat.uniforms.uGlow.value = treeGlow;
}

/** the village snowman's three balls (centre + radius), for thrown snowballs to hit (snowballs.ts) */
export const villageBalls: { x: number; y: number; z: number; r: number }[] = [];

/** a snowman that belongs to the village, by the north path (nobody owns it, it isn't saved) */
export function addVillageSnowman() {
  const x = -8, z = -10, y0 = heightAt(x, z);
  const parts: ItemData[] = [{ kind: 'ball', x, y: y0 + 0.75, z, r: 0.85, a: 1 }, { kind: 'ball', x, y: y0 + 1.9, z, r: 0.6, a: 2 }, { kind: 'ball', x, y: y0 + 2.75, z, r: 0.42, a: 3 }];
  parts.forEach(p => scene.add(build(p)));
  villageBalls.length = 0;
  parts.forEach(p => villageBalls.push({ x: p.x, y: p.y, z: p.z, r: p.r! }));
  const head = new THREE.Vector3(x, y0 + 2.75, z), face = new THREE.Vector3(0.55, 0, 1).normalize();
  const add = (kind: ItemData['kind'], dir: THREE.Vector3, extra: Partial<ItemData> & { c0?: THREE.Vector3; r0?: number } = {}) => {
    dir.normalize(); const c = extra.c0 || head, r = extra.r0 || 0.42;
    const A = c.clone().addScaledVector(dir, r * 0.98);
    const { c0: _c, r0: _r, ...rest } = extra;
    scene.add(build({ kind, x: A.x, y: A.y, z: A.z, nx: dir.x, ny: dir.y, nz: dir.z, ...rest }));
  };
  add('stone', face.clone().add(new THREE.Vector3(-0.35, 0.3, 0)), { s: 0.06 });
  add('stone', face.clone().add(new THREE.Vector3(0.3, 0.3, -0.15)), { s: 0.06 });
  add('carrot', face.clone());
  const mid = new THREE.Vector3(x, y0 + 1.9, z);
  add('stick', new THREE.Vector3(-0.9, 0.1, 0.4), { c0: mid, r0: 0.6, v: 0.3 });
  add('stick', new THREE.Vector3(0.9, 0.1, -0.4), { c0: mid, r0: 0.6, v: 0.75 });
  [0.25, -0.05].forEach(h => add('stone', face.clone().add(new THREE.Vector3(0, h, 0)), { c0: mid, r0: 0.6, s: 0.065 }));
  // a scarf at the neck and a hat, showing off the new decorations
  scene.add(build({ kind: 'scarf', x, y: y0 + 2.43, z, nx: face.x, ny: 0, nz: face.z, s: 0.28, c: 0 }));
  scene.add(build({ kind: 'hat', x, y: y0 + 2.75 + 0.4, z, nx: 0.05, ny: 1, nz: 0.05, s: 0.42, c: 0 }));
}
