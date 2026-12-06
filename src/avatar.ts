import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import villagerUrl from './assets/villager.glb?url';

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
export interface Avatar { group: THREE.Group; color: string; phase: number; mode: Mode; model: Model | null; standIn: StandIn | null }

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
  const mode = a.mode; a.mode = 'idle'; setMode(a.model, a, mode);
}

export function buildAvatar(color: string): Avatar {
  const a: Avatar = { group: new THREE.Group(), color, phase: 0, mode: 'idle', model: null, standIn: null };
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
    setMode(m, a, rolling ? 'roll' : moving ? 'walk' : 'idle');
    if (a.mode === 'walk' && m.walk) m.walk.timeScale = cps / WALK_CPS;
    else if (a.mode === 'roll' && m.roll) m.roll.timeScale = moving ? cps * 0.8 / ROLL_CPS : 0; // hold the push pose when still
    m.mixer.update(dt);
  } else if (a.standIn) animateStandIn(a, a.standIn, speed, dt);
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
