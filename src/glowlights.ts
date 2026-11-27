import * as THREE from 'three';
import { OFF } from './debug';
import { scene } from './scene';
import { cam } from './camera';
import { lightAnchors } from './village';

/**
 * The fairy lights' glow on the snow. Real point lights, so snow bumps, tracks, footprints and
 * nearby snowmen all catch it — but only a fixed handful, moved to whichever decorated houses and
 * trees are closest to the camera (a fixed count also avoids shader recompiles). Night only.
 */
const COUNT = 6;
const LOOK = {
  house: { color: 0xffc27a, power: 65, distance: 11 },
  tree: { color: 0xffd0c0, power: 32, distance: 8 },
} as const;

interface Slot { light: THREE.PointLight; anchor: number; level: number; base: number; phase: number }
const slots: Slot[] = [];
for (let i = 0; i < COUNT; i++) {
  const light = new THREE.PointLight(0xffffff, 0, 8, 2);
  light.castShadow = false; if (!OFF.has('glow')) scene.add(light);
  slots.push({ light, anchor: -1, level: 0, base: 0, phase: i * 1.7 });
}
let strength = 0, pickT = 0;

/** 0 by day, up to 1 at night (from the day/night cycle) */
export function setGlowStrength(night: number) { strength = Math.max(0, Math.min(1, night)); }

/** choose the anchors nearest the camera and hand them to slots, keeping slots that still fit */
function pick() {
  const t = cam.target;
  const near = lightAnchors.map((a, i) => ({ i, d: a.pos.distanceToSquared(t) }))
    .filter(o => o.d < 45 * 45).sort((a, b) => a.d - b.d).slice(0, COUNT).map(o => o.i);
  const wanted = new Set(near);
  const free = slots.filter(s => !wanted.has(s.anchor));
  const taken = new Set(slots.filter(s => wanted.has(s.anchor)).map(s => s.anchor));
  for (const i of near) {
    if (taken.has(i)) continue;
    const s = free.shift(); if (!s) break;
    // a slot only jumps once it has faded out, so lights never pop between places
    if (s.level > 0.05) { s.anchor = -2; continue; }
    const a = lightAnchors[i], look = LOOK[a.kind];
    s.anchor = i; s.light.position.copy(a.pos); s.light.color.setHex(look.color);
    s.light.distance = look.distance; s.base = look.power;
  }
  for (const s of free) if (s.anchor !== -1 && !wanted.has(s.anchor)) s.anchor = -2; // fade out, then reuse
}

/** each frame: fade slots in/out and let them flicker a little with the bulbs */
export function updateGlowLights(t: number, dt: number) {
  pickT -= dt;
  if (pickT <= 0) { pick(); pickT = 0.5; }
  for (const s of slots) {
    const target = s.anchor >= 0 ? 1 : 0;
    s.level += (target - s.level) * Math.min(1, dt * 3);
    if (s.anchor === -2 && s.level < 0.05) s.anchor = -1;
    const flicker = 1 + 0.08 * Math.sin(t * 2.3 + s.phase) * Math.sin(t * 3.7 + s.phase * 2);
    // stays 'visible' at zero intensity: toggling visibility would change the light count and recompile shaders
    s.light.intensity = s.base * s.level * strength * flicker;
  }
}
