import * as THREE from 'three';
import { scene, canvas } from './scene';
import { M } from './materials';
import { ballGeo } from './items';
import { state, type Item } from './state';
import { heightAt, PLAY_HALF } from './world';
import { obstacles, villageBalls } from './village';
import { sfx } from './audio';
import { flinch, setReleaseHandler, type Avatar } from './avatar';
import { isTouch, motion } from './util';
import { player, flinchMe } from './player';
import { remoteHit } from './net';
import { track } from './track';

/**
 * Snowball fight (play only): small snowballs thrown the way a villager faces, a puff of snow where they land.
 * Nothing here is saved or touches anyone's pieces: hitting a snowman only makes a splat (ownership stays as is).
 * Each screen decides its own hits. Meshes and particles come from fixed pools built on the first throw
 * (ballGeo may not exist yet while the modules first load, see tools/carry.ts ghostOf), and nothing is
 * allocated per frame.
 * For tests/e2e the canvas #c carries data-sb-thrown / data-sb-flying / data-sb-hits (written on change only).
 */
const POOL = 24;
const SB_R = 0.12;                       // thrown snowball radius
const SPEED_H = 11, SPEED_V = 1.8, G = 9.8; // leaves from the hand (≈0.7 m up at the end of the swing): ≈6 m
const LIFE = 2;                          // s in the air at most
const STEP = 0.15;                       // m per collision sub-step (no tunnelling through thin trunks)
const SPIN = 8;                          // rad/s
const BODY_R = 0.35, BODY_H = 1.5;       // a villager as a cylinder
const SELF_SAFE = 0.15;                  // s before someone else's snowball can hit me (it starts at their hand)

interface Shot { on: boolean; mesh: THREE.Mesh | null; p: THREE.Vector3; v: THREE.Vector3; axis: THREE.Vector3; age: number; owner: unknown }
/** owner: null = mine, otherwise the remote villager who threw it (net.ts Remote, only compared by identity) */
const shots: Shot[] = [];
for (let i = 0; i < POOL; i++) shots.push({ on: false, mesh: null, p: new THREE.Vector3(), v: new THREE.Vector3(), axis: new THREE.Vector3(), age: 0, owner: null });

/* ---- splat particles: one Points, a ring buffer of SPARKS points ---- */
const SPARKS = 240; // 8 hits at once × 30
const sPos = new Float32Array(SPARKS * 3), sCol = new Float32Array(SPARKS * 4), sSize = new Float32Array(SPARKS);
const sVel = new Float32Array(SPARKS * 3), sAge = new Float32Array(SPARKS), sLife = new Float32Array(SPARKS), sBase = new Float32Array(SPARKS);
let sparkGeo: THREE.BufferGeometry | null = null, sparkNext = 0, sparkLive = false;
// --snow-cap #ffffff and --frost #b9c8f2 (src/ds/tokens.css), the same 3:1 mix as the bubble's snowflakes
const FROST_R = 0xb9 / 255, FROST_G = 0xc8 / 255, FROST_B = 0xf2 / 255;
/* the puff glows: added on top of the scene (brighter where specks overlap), so its colour is scaled down a
   little to keep the white from burning out; it fades by dimming the colour to 0 (alpha means nothing when adding) */
const GLOW = 0.75;
const sTint = new Float32Array(SPARKS * 3); // each speck's own colour at full strength
/** a soft round glow: bright core fading out to nothing at the edge (made once, when the pool is built) */
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.85)');
  g.addColorStop(0.55, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let built = false;
function build() {
  if (built) return; built = true;
  for (const s of shots) {
    const m = new THREE.Mesh(ballGeo, M.snow);
    m.scale.setScalar(SB_R); m.castShadow = false; m.visible = false;
    s.mesh = m; scene.add(m);
  }
  sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3).setUsage(THREE.DynamicDrawUsage));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 4).setUsage(THREE.DynamicDrawUsage));
  sparkGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.PointsMaterial({ size: 1, map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, vertexColors: true, sizeAttenuation: true });
  // per-point size (0 = unused); alpha comes from the 4-component vertex colour
  mat.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aSize;\n' + sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;'); };
  const pts = new THREE.Points(sparkGeo, mat);
  pts.frustumCulled = false; pts.renderOrder = 3;
  scene.add(pts);
}

/* ---- test-visible counters on #c ---- */
let thrown = 0, flying = 0, hits = 0, myHits = 0;
/** my own throws and how many of them landed on someone or a snowman */
export const snowballCounts = () => ({ thrown, hits: myHits });
const written = { thrown: -1, flying: -1, hits: -1 };
function writeCounts() {
  if (written.thrown !== thrown) { written.thrown = thrown; canvas.dataset.sbThrown = String(thrown); }
  if (written.flying !== flying) { written.flying = flying; canvas.dataset.sbFlying = String(flying); }
  if (written.hits !== hits) { written.hits = hits; canvas.dataset.sbHits = String(hits); }
}
writeCounts();

/** a throw of mine began (F / the button): counted at once in data-sb-thrown, flies when it leaves the hand */
export function countThrow() { thrown++; writeCounts(); track('snowball_thrown'); }
/** the snowball leaves a villager's hand (avatar.ts startThrow → release): it flies the way they faced */
setReleaseHandler((a: Avatar, x, y, z) => launch(x, y, z, a.throwHeading, a.throwOwner));

/** a snowball in the air from (x, y, z) facing `heading`; owner null = mine */
export function launch(x: number, y: number, z: number, heading: number, owner: unknown) {
  build();
  let s: Shot | null = null;
  for (const c of shots) if (!c.on) { s = c; break; }
  if (!s) { s = shots[0]; for (const c of shots) if (c.age > s.age) s = c; flying--; } // all in the air: reuse the oldest
  const sx = Math.sin(heading), sz = Math.cos(heading);
  s.p.set(x, Math.max(y, heightAt(x, z) + SB_R + 0.05), z);
  s.v.set(sx * SPEED_H, SPEED_V, sz * SPEED_H);
  s.axis.set(sz, 0, -sx); // across the flight: it tumbles forward
  s.age = 0; s.owner = owner; s.on = true;
  s.mesh!.position.copy(s.p); s.mesh!.visible = true;
  flying++;
  writeCounts();
}

/* what the current sub-step hit (module scratch, so the item test below needs no closure) */
const hitN = new THREE.Vector3();
let probe = hitN, found = false; // probe: the shot position being tested
function testItem(it: Item) {
  const b = it.d;
  if (found || b.kind !== 'ball') return;
  const r = b.r! + SB_R, dx = probe.x - b.x, dy = probe.y - b.y, dz = probe.z - b.z, d2 = dx * dx + dy * dy + dz * dz;
  if (d2 < r * r) { const d = Math.sqrt(d2) || 1; hitN.set(dx / d, dy / d, dz / d); found = true; }
}

let splatK = 0;
const NONE = 0, TARGET = 1, GROUND = 2;
/** what the shot's current position touches, in the plan's order; sets hitN to the surface normal */
function collide(s: Shot): number {
  const p = s.p;
  // villagers (not the thrower)
  const av = remoteHit(p.x, p.y, p.z, SB_R, s.owner, BODY_R, BODY_H);
  if (av) { flinch(av); hitN.set(-s.v.x, 0, -s.v.z).normalize(); return TARGET; }
  if (s.owner !== null && s.age > SELF_SAFE) {
    const q = player.pos, dx = p.x - q.x, dz = p.z - q.z, rr = BODY_R + SB_R;
    if (dx * dx + dz * dz < rr * rr && p.y > q.y - SB_R && p.y < q.y + BODY_H + SB_R) {
      flinchMe(); hitN.set(-s.v.x, 0, -s.v.z).normalize(); splatK = Math.max(splatK, 1.2); return TARGET;
    }
  }
  // snowballs and snowmen (anyone's: nothing changes, it only splats), then the village snowman
  probe = p; found = false;
  state.items.forEach(testItem);
  if (found) return TARGET;
  for (let i = 0; i < villageBalls.length; i++) {
    const b = villageBalls[i], r = b.r + SB_R, dx = p.x - b.x, dy = p.y - b.y, dz = p.z - b.z, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < r * r) { const d = Math.sqrt(d2) || 1; hitN.set(dx / d, dy / d, dz / d); return TARGET; }
  }
  // houses and trunks: tall round footprints
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i], dx = p.x - o.x, dz = p.z - o.z;
    if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue;
    const r = o.r + SB_R, d2 = dx * dx + dz * dz;
    if (d2 < r * r) { const d = Math.sqrt(d2) || 1; hitN.set(dx / d, 0, dz / d); return TARGET; }
  }
  if (p.y - SB_R < heightAt(p.x, p.z)) { hitN.set(0, 1, 0); return GROUND; }
  return NONE;
}

function end(s: Shot) { s.on = false; s.mesh!.visible = false; flying--; }

function step(s: Shot, dt: number) {
  s.age += dt;
  const n = Math.max(1, Math.ceil(s.v.length() * dt / STEP)), h = dt / n;
  for (let i = 0; i < n; i++) {
    s.v.y -= G * h; s.p.addScaledVector(s.v, h);
    if (Math.abs(s.p.x) > PLAY_HALF || Math.abs(s.p.z) > PLAY_HALF) { end(s); return; }
    const hit = collide(s);
    if (hit !== NONE) {
      end(s);
      const ground = hit === GROUND;
      if (!ground) { hits++; if (s.owner === null) myHits++; }
      // others' snowballs sound quieter the further away they land
      const far = s.owner === null ? 1 : Math.max(0, 1 - Math.hypot(s.p.x - player.pos.x, s.p.z - player.pos.z) / 20);
      splatK = Math.max(splatK, (ground ? 0.5 : 1) * far);
      spawnSparks(s.p, ground);
      return;
    }
  }
  if (s.age > LIFE) { end(s); return; }
  s.mesh!.position.copy(s.p);
  if (!motion.reduced) s.mesh!.rotateOnWorldAxis(s.axis, SPIN * dt);
}

function spawnSparks(p: THREE.Vector3, ground: boolean) {
  const count = motion.reduced ? 8 : ground ? (isTouch ? 10 : 16) : (isTouch ? 18 : 30);
  const nx = hitN.x, ny = hitN.y, nz = hitN.z, slow = motion.reduced ? 0.5 : 1;
  for (let k = 0; k < count; k++) {
    const i = sparkNext; sparkNext = (sparkNext + 1) % SPARKS; // the oldest point is reused when full
    // a random direction in the hemisphere around the normal, pulled only a little toward it (≈85° cone)
    const uz = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, rs = Math.sqrt(1 - uz * uz);
    let ux = Math.cos(a) * rs, uy = Math.sin(a) * rs, w = uz;
    if (ux * nx + uy * ny + w * nz < 0) { ux = -ux; uy = -uy; w = -w; }
    let dx = nx * 0.25 + ux, dy = ny * 0.25 + uy, dz = nz * 0.25 + w;
    const len = Math.hypot(dx, dy, dz) || 1; dx /= len; dy /= len; dz /= len;
    const sp = (ground ? 1.4 + Math.random() * 1.8 : 2.2 + Math.random() * 2.3) * slow;
    sPos[i * 3] = p.x; sPos[i * 3 + 1] = p.y; sPos[i * 3 + 2] = p.z;
    sVel[i * 3] = dx * sp; sVel[i * 3 + 1] = dy * sp; sVel[i * 3 + 2] = dz * sp;
    sAge[i] = 0;
    sLife[i] = motion.reduced ? 0.35 : ground ? 0.45 + Math.random() * 0.15 : 0.55 + Math.random() * 0.2;
    sBase[i] = 0.18 + Math.random() * 0.14;
    const frost = Math.random() < 0.25;
    sTint[i * 3] = (frost ? FROST_R : 1) * GLOW; sTint[i * 3 + 1] = (frost ? FROST_G : 1) * GLOW; sTint[i * 3 + 2] = (frost ? FROST_B : 1) * GLOW;
    sCol[i * 4] = sTint[i * 3]; sCol[i * 4 + 1] = sTint[i * 3 + 1]; sCol[i * 4 + 2] = sTint[i * 3 + 2]; sCol[i * 4 + 3] = 1;
    sSize[i] = sBase[i];
  }
  sparkLive = true;
}

function updateSparks(dt: number) {
  if (!sparkLive || !sparkGeo) return;
  const damp = Math.pow(0.95, dt * 60); // 0.95 per frame at 60 fps: 2.2–4.5 m/s carries ≈1.0–1.5 m
  let live = false;
  for (let i = 0; i < SPARKS; i++) {
    if (sLife[i] <= 0) continue;
    const age = (sAge[i] += dt), life = sLife[i];
    if (age >= life) { sLife[i] = 0; sSize[i] = 0; sCol[i * 4] = sCol[i * 4 + 1] = sCol[i * 4 + 2] = sCol[i * 4 + 3] = 0; continue; }
    live = true;
    const j = i * 3;
    sVel[j] *= damp; sVel[j + 1] = sVel[j + 1] * damp - 6 * dt; sVel[j + 2] *= damp;
    sPos[j] += sVel[j] * dt; sPos[j + 1] += sVel[j + 1] * dt; sPos[j + 2] += sVel[j + 2] * dt;
    const t = age / life;
    const f = t < 0.4 ? 1 : 1 - (t - 0.4) / 0.6; // full, then dims to nothing
    sCol[i * 4] = sTint[i * 3] * f; sCol[i * 4 + 1] = sTint[i * 3 + 1] * f; sCol[i * 4 + 2] = sTint[i * 3 + 2] * f;
    sSize[i] = sBase[i] * (1 - 0.3 * t);
  }
  sparkLive = live;
  sparkGeo.attributes.position.needsUpdate = true;
  sparkGeo.attributes.color.needsUpdate = true;
  sparkGeo.attributes.aSize.needsUpdate = true;
}

export function updateSnowballs(dt: number) {
  if (!flying && !sparkLive) return;
  splatK = 0;
  if (flying) for (let i = 0; i < POOL; i++) if (shots[i].on) step(shots[i], dt);
  updateSparks(dt);
  if (splatK > 0) sfx.splat(splatK); // one splat a frame, however many landed
  writeCounts();
}
