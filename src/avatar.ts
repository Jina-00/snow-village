import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import villagerUrl from './assets/villager.glb?url';
import { motion } from './util';
import { M } from './materials';

/**
 * A villager: the rigged model in src/assets/villager.glb (1 unit tall, faces +z, clips "walk" and "roll").
 * Its "accent" material (hood, scarf, mittens) takes the player's colour; the other materials are shared.
 * Until the file has loaded (or if it fails to) a small primitive stand-in is shown instead.
 */
const HEIGHT = 1.5;          // model height in the village
const FADE = 0.2;            // s, cross-fade between standing / walking / pushing
const WALK_CPS = 1 / 0.83;   // walk clip cycles per second at timeScale 1
const ROLL_CPS = 1 / 1.17;   // roll clip cycles per second at timeScale 1

type Mode = 'idle' | 'walk' | 'roll';
interface Model { root: THREE.Object3D; mixer: THREE.AnimationMixer; walk: THREE.AnimationAction | null; roll: THREE.AnimationAction | null }
interface StandIn { body: THREE.Group; legs: THREE.Mesh[]; arms: THREE.Mesh[] }
/** the right arm's bones in the model (rotated by hand while throwing, on top of the mixer) */
interface Arm { upper: THREE.Object3D; fore: THREE.Object3D; hand: THREE.Object3D; rest: THREE.Quaternion; foreRest: THREE.Quaternion; touched: boolean }
/** hitT / throwT: seconds since a snowball hit them / since they started a throw (-1 = not happening).
 *  A throw: the right arm goes up with a small snowball in the hand, swings forward and lets go (see THROW_*). */
export interface Avatar {
  group: THREE.Group; color: string; phase: number; mode: Mode; model: Model | null; standIn: StandIn | null; hitT: number; throwT: number;
  arm: Arm | null; throwHeading: number; throwOwner: unknown; released: boolean; held: THREE.Mesh | null; hand: THREE.Vector3;
}

let template: { scene: THREE.Object3D; walk: THREE.AnimationClip | null; roll: THREE.AnimationClip | null } | null = null;
const waiting = new Set<Avatar>();
const accentMats = new Map<string, THREE.MeshStandardMaterial>();
let accentBase: THREE.MeshStandardMaterial | null = null;

new GLTFLoader().load(villagerUrl, gltf => {
  gltf.scene.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    if ((m.material as THREE.Material).name === 'accent') accentBase = m.material as THREE.MeshStandardMaterial;
  });
  const clip = (n: string) => gltf.animations.find(a => a.name === n) || null;
  template = { scene: gltf.scene, walk: clip('walk'), roll: clip('roll') };
  waiting.forEach(attachModel); waiting.clear();
}, undefined, err => { console.warn('villager.glb 불러오기 실패, 기본 모형을 씁니다', err); waiting.clear(); });

function accentMat(c: string) {
  let m = accentMats.get(c);
  if (!m && accentBase) { m = accentBase.clone(); m.color.set(c); accentMats.set(c, m); }
  return m;
}

function attachModel(a: Avatar) {
  if (!template) return;
  if (a.standIn) { a.group.remove(a.standIn.body); a.standIn.legs.forEach(l => a.group.remove(l)); a.standIn = null; }
  const root = cloneSkinned(template.scene);
  root.scale.setScalar(HEIGHT);
  const acc = accentMat(a.color);
  root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && acc && (m.material as THREE.Material).name === 'accent') m.material = acc; });
  a.group.add(root);
  const mixer = new THREE.AnimationMixer(root);
  a.model = { root, mixer, walk: template.walk && mixer.clipAction(template.walk), roll: template.roll && mixer.clipAction(template.roll) };
  // GLTFLoader drops the ':' of "mixamorig:RightArm"; match on the end of the name
  const bone = (n: string) => { let f: THREE.Object3D | null = null; root.traverse(o => { if (!f && o.name.toLowerCase().endsWith(n)) f = o; }); return f as THREE.Object3D | null; };
  const upper = bone('rightarm'), fore = bone('rightforearm'), hand = bone('righthand');
  a.arm = upper && fore && hand && upper.parent ? { upper, fore, hand, rest: upper.quaternion.clone(), foreRest: fore.quaternion.clone(), touched: false } : null;
  const mode = a.mode; a.mode = 'idle'; setMode(a.model, a, mode);
}

export function buildAvatar(color: string): Avatar {
  const a: Avatar = {
    group: new THREE.Group(), color, phase: 0, mode: 'idle', model: null, standIn: null, hitT: -1, throwT: -1,
    arm: null, throwHeading: 0, throwOwner: null, released: true, held: null, hand: new THREE.Vector3(),
  };
  if (template) attachModel(a);
  else { a.standIn = buildStandIn(a.group, color); waiting.add(a); }
  return a;
}

function setMode(m: Model, a: Avatar, mode: Mode) {
  if (mode === a.mode) return;
  const pick = (k: Mode) => k === 'walk' ? m.walk : k === 'roll' ? m.roll : null;
  const cur = pick(a.mode), next = pick(mode);
  if (cur) cur.fadeOut(FADE);
  if (next) next.reset().fadeIn(FADE).play();
  a.mode = mode;
}

/** Walk cycle; `speed` in world units per second (0 = standing), `rolling` while pushing a snowball. */
export function animateAvatar(a: Avatar, speed: number, dt: number, rolling = false) {
  const moving = speed > 0.15;
  const cps = (4 + speed * 2.4) / (Math.PI * 2); // steps per second, same cadence as the old walk
  if (a.model) {
    const m = a.model;
    // undo last frame's throwing arm; the mixer (if a clip plays) writes the bone again below
    if (a.arm?.touched) { a.arm.upper.quaternion.copy(a.arm.rest); a.arm.fore.quaternion.copy(a.arm.foreRest); a.arm.touched = false; }
    setMode(m, a, rolling ? 'roll' : moving ? 'walk' : 'idle');
    if (a.mode === 'walk' && m.walk) m.walk.timeScale = cps / WALK_CPS;
    else if (a.mode === 'roll' && m.roll) m.roll.timeScale = moving ? cps * 0.8 / ROLL_CPS : 0; // hold the push pose when still
    m.mixer.update(dt);
  } else if (a.standIn) animateStandIn(a, a.standIn, speed, dt);
  tiltBody(a, dt);
}

/** start a throw facing `heading`: arm up with a snowball in the hand, swing, let go at THROW_REL.
 *  owner is handed back to the release handler (null = mine). A throw still in the hand is let go at once. */
export function startThrow(a: Avatar, heading: number, owner: unknown) {
  if (a.throwT >= 0 && !a.released) release(a);
  a.throwT = 0; a.throwHeading = heading; a.throwOwner = owner; a.released = false;
}
/** a little flinch backwards when a snowball hits */
export function flinch(a: Avatar) { a.hitT = 0; }
/** called once per throw at the moment the snowball leaves the hand (snowballs.ts sets it) */
let onRelease: (a: Avatar, x: number, y: number, z: number) => void = () => {};
export function setReleaseHandler(f: typeof onRelease) { onRelease = f; }
function release(a: Avatar) { a.released = true; if (a.held) a.held.visible = false; onRelease(a, a.hand.x, a.hand.y, a.hand.z); }

/* the throw, in seconds: arm up (the ball shows in the hand), swing forward and let go, arm back down.
   Ends well inside the 0.6 s cooldown. */
export const THROW_UP = 0.12, THROW_REL = 0.24, THROW_END = 0.45;
/* where the (straightened) arm points (avatar space, +z forward, x toward the arm's own side): up, out and back
   so the ball shows beside the big hood, then forward. The model is small-bodied: shoulder ≈0.67 m, arm ≈0.3 m */
const WIND = new THREE.Vector3(0.55, 0.8, -0.3).normalize(), FWD = new THREE.Vector3(0.15, 0.2, 1).normalize();
const STAND_WIND = -3.5, STAND_FWD = -1.45; // stand-in arm: rotation.x, hanging down = 0
const LEAN_BACK = -0.06, LEAN = 0.16;     // rad: a little back while winding up, forward as it lets go
const FLINCH_T = 0.35, FLINCH_UP = 0.06, FLINCH = -0.22, REBOUND = 0.03; // s, s, rad back, rad
const HELD_R = 0.12;
const heldGeo = new THREE.SphereGeometry(1, 16, 12);
const ease = (u: number) => u * u * (3 - 2 * u);
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _dir = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qd = new THREE.Quaternion(), _qi = new THREE.Quaternion();
const _handLocal = new THREE.Vector3(), _aim = new THREE.Vector3();

/** lean and flinch add up on the model's own x rotation (the outer group's y turn belongs to player/net); the
 *  throwing arm goes on top of whatever the mixer posed */
function tiltBody(a: Avatar, dt: number) {
  let tilt = 0, armW = 0, armK = 0; // arm weight 0..1, and how far from WIND (0) to FWD (1)
  const throwing = a.throwT >= 0;
  if (throwing) {
    const t = (a.throwT += dt);
    if (t < THROW_UP) { const u = ease(t / THROW_UP); tilt += LEAN_BACK * u; armW = u; }
    else if (t < THROW_REL) { const u = ease((t - THROW_UP) / (THROW_REL - THROW_UP)); tilt += LEAN_BACK + (LEAN - LEAN_BACK) * u; armW = 1; armK = u; }
    else if (t < THROW_END) { const u = (t - THROW_REL) / (THROW_END - THROW_REL); tilt += LEAN * (1 - u) ** 3; armW = 1 - ease(u); armK = 1; }
    else a.throwT = -1;
  }
  if (a.hitT >= 0) {
    const t = (a.hitT += dt);
    if (t >= FLINCH_T) a.hitT = -1;
    else if (t < FLINCH_UP) tilt += FLINCH * t / FLINCH_UP;
    else { const u = (t - FLINCH_UP) / (FLINCH_T - FLINCH_UP); tilt += FLINCH * (1 - u) ** 3 + REBOUND * Math.sin(Math.PI * u); }
  }
  if (motion.reduced) { tilt = 0; armW = 0; } // no swing: the ball still leaves from the hand
  tilt = Math.max(-0.3, Math.min(0.3, tilt));
  const body = a.model ? a.model.root : a.standIn ? a.standIn.body : null;
  if (body && body.rotation.x !== tilt) body.rotation.x = tilt;
  if (!throwing) return;
  swingArm(a, armW, armK);
  if (!a.released) {
    if (a.throwT < 0 || a.throwT >= THROW_REL) release(a);
    else showHeld(a);
  }
}

/** pose the right arm (weight w, from wind-up toward forward by k) and note where the hand is */
function swingArm(a: Avatar, w: number, k: number) {
  const g = a.group;
  g.updateMatrixWorld(true);
  const arm = a.arm;
  if (a.model && arm) {
    if (w > 0.001) {
      const side = Math.sign(g.worldToLocal(arm.upper.getWorldPosition(_dir)).x) || -1;
      _aim.copy(WIND).lerp(FWD, k); _aim.x = Math.abs(_aim.x) * side; _aim.normalize().transformDirection(g.matrixWorld);
      aimBone(arm.upper, arm.fore, w); // upper arm, then the forearm straight along it
      aimBone(arm.fore, arm.hand, w);
      arm.touched = true;
    }
    arm.hand.getWorldPosition(a.hand);
  } else if (a.standIn) {
    const limb = a.standIn.arms[0]; // the villager's right arm (facing +z, right is −x)
    const target = STAND_WIND + (STAND_FWD - STAND_WIND) * k;
    limb.rotation.x += (target - limb.rotation.x) * w;
    limb.updateMatrixWorld(true);
    a.hand.copy(_handLocal.set(0, -0.36, 0)); limb.localToWorld(a.hand);
  } else g.getWorldPosition(a.hand).y += 1;
}

/** turn `bone` (by weight w) so the direction from it to `child` points along _aim (world space) */
function aimBone(bone: THREE.Object3D, child: THREE.Object3D, w: number) {
  const p0 = bone.getWorldPosition(_v1), p1 = child.getWorldPosition(_v2);
  _qd.setFromUnitVectors(p1.sub(p0).normalize(), _aim);
  _qd.copy(_qi.identity().slerp(_qd, w));
  bone.getWorldQuaternion(_q1).premultiply(_qd);
  bone.parent!.getWorldQuaternion(_q2).invert();
  bone.quaternion.copy(_q2.multiply(_q1));
  bone.updateMatrixWorld(true);
}

/** the small snowball sitting in the hand until it is thrown (one mesh per villager, made on the first throw) */
function showHeld(a: Avatar) {
  if (!a.held) {
    a.held = new THREE.Mesh(heldGeo, M.snow); a.held.scale.setScalar(HELD_R); a.held.castShadow = false;
    a.group.add(a.held);
  }
  a.held.visible = true;
  a.group.worldToLocal(a.held.position.copy(a.hand));
}

/* ---- primitive stand-in (coat and beanie in the player's colour), shown until the model loads ---- */
const coatGeo = new THREE.CapsuleGeometry(0.27, 0.42, 4, 12);
const headGeo = new THREE.SphereGeometry(0.21, 16, 12);
const hatGeo = new THREE.SphereGeometry(0.225, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
const pomGeo = new THREE.SphereGeometry(0.075, 10, 8);
const scarfGeo = new THREE.TorusGeometry(0.2, 0.06, 8, 20); scarfGeo.rotateX(Math.PI / 2);
const limbGeo = new THREE.CapsuleGeometry(0.075, 0.26, 3, 8); limbGeo.translate(0, -0.17, 0); // pivot at the top
const eyeGeo = new THREE.SphereGeometry(0.025, 6, 6);
const skin = new THREE.MeshStandardMaterial({ color: 0xf2d5c4, roughness: 0.8 });
const dark = new THREE.MeshStandardMaterial({ color: 0x24324f, roughness: 0.9 });
const white = new THREE.MeshStandardMaterial({ color: 0xf7f9ff, roughness: 0.9 });
const mats = new Map<string, THREE.MeshStandardMaterial>();
const coatMat = (c: string) => { let m = mats.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }); mats.set(c, m); } return m; };

function buildStandIn(group: THREE.Group, color: string): StandIn {
  const body = new THREE.Group(); group.add(body);
  const coat = new THREE.Mesh(coatGeo, coatMat(color)); coat.position.y = 0.62; body.add(coat);
  const head = new THREE.Mesh(headGeo, skin); head.position.y = 1.16; body.add(head);
  const hat = new THREE.Mesh(hatGeo, coatMat(color)); hat.position.y = 1.2; body.add(hat);
  const pom = new THREE.Mesh(pomGeo, white); pom.position.y = 1.44; body.add(pom);
  const scarf = new THREE.Mesh(scarfGeo, white); scarf.position.y = 0.97; body.add(scarf);
  for (const sx of [-0.075, 0.075]) { const e = new THREE.Mesh(eyeGeo, dark); e.position.set(sx, 1.18, 0.195); body.add(e); }
  const legs = [-0.12, 0.12].map(sx => { const l = new THREE.Mesh(limbGeo, dark); l.position.set(sx, 0.36, 0); group.add(l); return l; });
  const arms = [-0.33, 0.33].map(sx => { const a = new THREE.Mesh(limbGeo, coatMat(color)); a.position.set(sx, 0.86, 0); a.rotation.z = sx > 0 ? 0.25 : -0.25; body.add(a); return a; });
  group.traverse(o => { o.castShadow = true; });
  return { body, legs, arms };
}

function animateStandIn(a: Avatar, s: StandIn, speed: number, dt: number) {
  const k = Math.min(1, speed / 3);
  a.phase += dt * (4 + speed * 2.4) * (k > 0.05 ? 1 : 0);
  const w = Math.sin(a.phase) * k;
  s.legs[0].rotation.x = w * 0.7; s.legs[1].rotation.x = -w * 0.7;
  s.arms[0].rotation.x = -w * 0.6; s.arms[1].rotation.x = w * 0.6;
  s.body.position.y = Math.abs(Math.cos(a.phase)) * 0.05 * k;
  if (k <= 0.05) { // settle back to standing
    for (const l of [...s.legs, ...s.arms]) l.rotation.x *= 0.8;
  }
}
