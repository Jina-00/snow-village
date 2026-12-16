import * as THREE from 'three';
import { scene } from './scene';
import { cam } from './camera';
import { buildAvatar, animateAvatar, startThrow, flinch } from './avatar';
import { Stepper } from './footprints';
import { obstacles } from './village';
import { state } from './state';
import { posChanged } from './util';
import { heightAt, nearestPlaza, PLAY_HALF, type Plaza } from './world';
import { trailDepthAt } from './trails';
import { sendPresence } from './net';
import { sfx, unlockAudio } from './audio';
import { startRoll, rollTo, finishRoll, rollState } from './tools/roll';
import { carryState, liftInFront, dropCarry, updateCarry } from './tools/carry';
import { dragState } from './tools/drag';
import { setActionState, setThrowCooling } from './ui';
import { cardFor } from './ui/signals';
import { countThrow } from './snowballs';
import { isViewer } from './persist';
import { promptSignIn } from './auth';

/** The local villager: arrow keys (or a touch drag) to walk, camera follows. */
const WALK = 3.4, RUN = 6.2, R = 0.32;
const START = { x: 2, z: 6 };
export const player = {
  pos: new THREE.Vector3(START.x, 0, START.z), heading: Math.PI, speed: 0,
  target: null as THREE.Vector3 | null,
};
let avatar = buildAvatar(state.myColor), avatarColor = state.myColor;
scene.add(avatar.group);
const stepper = new Stepper();
let stepCount = 0;
const keys = new Set<string>();
const ARROWS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

addEventListener('keydown', e => {
  if (!ARROWS.has(e.key) || (e.target as HTMLElement).tagName === 'INPUT') return;
  e.preventDefault(); keys.add(e.key); player.target = null;
});
addEventListener('keyup', e => keys.delete(e.key));
addEventListener('blur', () => keys.clear());
let shift = false;
addEventListener('keydown', e => { if (e.key === 'Shift') shift = true; });
addEventListener('keyup', e => { if (e.key === 'Shift') shift = false; });
export function clearKeys() { keys.clear(); shift = false; stick.on = false; }
/** touch walking: a virtual stick set by input.ts (unit direction on screen + how far the finger went, px) */
export const stick = { on: false, x: 0, y: 0, len: 0 };
/** called the moment the villager starts walking (standing → moving), for panels that close when you walk away */
const walkStart: (() => void)[] = [];
export function onWalkStart(f: () => void) { walkStart.push(f); }

/* Q (hold): push a snowball in front while walking.  W: lift the ball in front / set it down.  F: throw a snowball. */
const typing = (e: KeyboardEvent) => (e.target as HTMLElement).tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey;
addEventListener('keydown', e => {
  if (typing(e) || e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'q' || k === 'ㅂ') { e.preventDefault(); beginRoll(); }
  else if (k === 'w' || k === 'ㅈ') { e.preventDefault(); toggleLift(); }
  else if ((k === 'f' || k === 'ㄹ') && !e.isComposing && e.keyCode !== 229 && !(e.target as HTMLElement).closest?.('textarea')) { e.preventDefault(); throwNow(); }
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'q' || k === 'ㅂ') endRoll(); });
addEventListener('blur', () => endRoll());

const ballOffset = (r: number) => R + r + 0.05;
export function beginRoll() {
  unlockAudio();
  if (isViewer()) { promptSignIn('roll'); return; }
  if (rollState() || carryState()) return;
  const d = ballOffset(0.25);
  startRoll(player.pos.x + Math.sin(player.heading) * d, player.pos.z + Math.cos(player.heading) * d);
  setActionState('roll', true);
}
export function endRoll() { if (!rollState()) return; finishRoll(); setActionState('roll', false); }
export function toggleLift() {
  unlockAudio();
  if (rollState() || dragState()) return;
  const g = { x: player.pos.x, z: player.pos.z, heading: player.heading };
  if (carryState()) dropCarry(g); else liftInFront(g);
  setActionState('lift', !!carryState());
}

/** throw a snowball the way I face (F, or the touch button). Play only: nothing is saved */
const COOLDOWN = 600; // ms; longer than the live room's 200 ms presence batch, so one throw isn't overwritten by the next
let lastThrow = -1e9, throwSeq = 0, coolTimer = 0;
export function throwNow() {
  unlockAudio();
  if (isViewer()) { promptSignIn('throw', '로그인하면 눈덩이를 던질 수 있어.'); return; }
  if (rollState() || carryState() || dragState() || cardFor.value != null) return; // hands busy, or the card is open
  const now = performance.now();
  if (now - lastThrow < COOLDOWN) return;
  lastThrow = now;
  const x = +player.pos.x.toFixed(2), z = +player.pos.z.toFixed(2), h = +player.heading.toFixed(2);
  countThrow(); startThrow(avatar, h, null); // the arm goes up; the snowball leaves the hand ~0.24 s later
  sendPresence({ throw: [x, z, h, ++throwSeq, Date.now()] }); // like `say`: sequence + time, net.ts drops repeats
  sfx.toss();
  setThrowCooling(true); clearTimeout(coolTimer); coolTimer = window.setTimeout(() => setThrowCooling(false), COOLDOWN);
}
/** someone else's snowball hit me */
export function flinchMe() { flinch(avatar); }

export function travelTo(p: Plaza) {
  const a = Math.random() * Math.PI * 2;
  player.pos.set(p.x + Math.cos(a) * 3, 0, p.z + Math.sin(a) * 3); player.target = null;
}
/** first arrival: stand in the plaza and snap the camera there (no glide across the map); only if I haven't moved yet */
export function spawnAt(p: Plaza) {
  if (player.pos.x !== START.x || player.pos.z !== START.z) return;
  travelTo(p); cam.target.set(player.pos.x, 1.2, player.pos.z); cam.goal.copy(cam.target);
}
export const currentPlaza = () => nearestPlaza(player.pos.x, player.pos.z);

const fwd = new THREE.Vector3(), right = new THREE.Vector3(), move = new THREE.Vector3();
let sendT = 0, lastSent: number[] | null = null;
/** send my position again on the next tick (e.g. once the live room connects: earlier sends went nowhere) */
export function resendPosition() { lastSent = null; sendT = 0; }
export function updatePlayer(dt: number) {
  if (avatarColor !== state.myColor) { // colour known once signed in
    scene.remove(avatar.group); avatar = buildAvatar(state.myColor); avatarColor = state.myColor; scene.add(avatar.group);
  }
  // camera-relative directions on the ground
  fwd.set(-Math.sin(cam.theta), 0, -Math.cos(cam.theta)); right.set(Math.cos(cam.theta), 0, -Math.sin(cam.theta));
  move.set(0, 0, 0);
  if (keys.has('ArrowUp')) move.add(fwd);
  if (keys.has('ArrowDown')) move.sub(fwd);
  if (keys.has('ArrowRight')) move.add(right);
  if (keys.has('ArrowLeft')) move.sub(right);
  let stickSpeed = 0;
  if (move.lengthSq() === 0 && stick.on) {
    // up the screen is forward; further from where the finger went down is faster (up to a run)
    move.copy(fwd).multiplyScalar(-stick.y).addScaledVector(right, stick.x);
    stickSpeed = stick.len < 70 ? WALK * Math.max(0.35, stick.len / 70) : WALK + (RUN - WALK) * Math.min(1, (stick.len - 70) / 70);
  }
  if (move.lengthSq() === 0 && player.target) {
    move.set(player.target.x - player.pos.x, 0, player.target.z - player.pos.z);
    if (move.length() < 0.25) { player.target = null; move.set(0, 0, 0); }
  }
  let speed = 0;
  if (move.lengthSq() > 0) {
    move.normalize(); speed = (stickSpeed || (shift ? RUN : WALK)) * (rollState() ? 0.7 : carryState() ? 0.8 : 1);
    const ox = player.pos.x, oz = player.pos.z;
    player.pos.addScaledVector(move, speed * dt);
    collide();
    player.pos.x = Math.max(-PLAY_HALF + 1, Math.min(PLAY_HALF - 1, player.pos.x));
    player.pos.z = Math.max(-PLAY_HALF + 1, Math.min(PLAY_HALF - 1, player.pos.z));
    // turn smoothly toward where we're going
    const want = Math.atan2(move.x, move.z);
    player.heading += Math.atan2(Math.sin(want - player.heading), Math.cos(want - player.heading)) * Math.min(1, dt * (rollState() ? 6 : 12));
    // keep it within ±π: it's sent to others, who reject out-of-range values (and would stop drawing me)
    player.heading = Math.atan2(Math.sin(player.heading), Math.cos(player.heading));
    const rl = rollState();
    if (rl) {
      // the pushed ball goes ahead of us; if it would run into something, we stop instead
      const d = ballOffset(rl.r), bx = player.pos.x + Math.sin(player.heading) * d, bz = player.pos.z + Math.cos(player.heading) * d;
      if (ballBlocked(bx, bz, rl.r)) { player.pos.x = ox; player.pos.z = oz; } // can still turn away
      else rollTo(bx, bz);
    }
    speed = Math.hypot(player.pos.x - ox, player.pos.z - oz) / dt;
    // walking by touch: the camera slowly swings round behind the walker
    if (stickSpeed) { const behind = player.heading + Math.PI; cam.theta += Math.atan2(Math.sin(behind - cam.theta), Math.cos(behind - cam.theta)) * Math.min(1, dt * 0.9); }
  }
  if (speed > 0.1 && player.speed <= 0.1) for (const f of walkStart) f();
  player.speed = speed;
  player.pos.y = heightAt(player.pos.x, player.pos.z) - trailDepthAt(player.pos.x, player.pos.z);
  avatar.group.position.copy(player.pos); avatar.group.rotation.y = player.heading;
  animateAvatar(avatar, speed, dt, !!rollState());
  // footprints stay every print, the crunch only on every other one so the rhythm is slower
  if (speed > 0.3) { if (stepper.step(player.pos.x, player.pos.z, player.heading) && (stepCount++ & 1) === 0) sfx.step(); }
  updateCarry({ x: player.pos.x, z: player.pos.z, heading: player.heading });
  cam.goal.set(player.pos.x, player.pos.y + 1.2, player.pos.z);

  sendT -= dt;
  if (sendT <= 0) {
    const x = +player.pos.x.toFixed(2), z = +player.pos.z.toFixed(2), h = +player.heading.toFixed(2);
    if (posChanged(lastSent, x, z, h, move.lengthSq() > 0)) { lastSent = [x, z, h]; sendPresence({ pos: lastSent }); }
    sendT = 0.1;
  }
}

/** push the walker out of houses, tree trunks and snowballs sitting on the ground */
function collide() {
  const p = player.pos;
  const push = (x: number, z: number, r: number) => {
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), min = r + R;
    if (d < min && d > 1e-4) { p.x = x + dx / d * min; p.z = z + dz / d * min; }
  };
  for (const o of obstacles) if (Math.abs(o.x - p.x) < 8 && Math.abs(o.z - p.z) < 8) push(o.x, o.z, o.r);
  const ex = carryState()?.ex;
  state.items.forEach((it, k) => {
    const b = it.d; if (b.kind !== 'ball' || ex?.has(k)) return;
    if (b.y - b.r! < heightAt(b.x, b.z) + 0.6) push(b.x, b.z, b.r! * 0.9);
  });
}

/** would a ball of radius r centred at (x, z) on the ground overlap a house, trunk or another ball? */
function ballBlocked(x: number, z: number, r: number) {
  if (Math.abs(x) > PLAY_HALF - r || Math.abs(z) > PLAY_HALF - r) return true;
  for (const o of obstacles) if (Math.hypot(o.x - x, o.z - z) < o.r + r * 0.9) return true;
  let hit = false;
  state.items.forEach(it => {
    const b = it.d; if (hit || b.kind !== 'ball' || b.y - b.r! > heightAt(b.x, b.z) + 0.6) return;
    if (Math.hypot(b.x - x, b.z - z) < (b.r! + r) * 0.92) hit = true;
  });
  return hit;
}
