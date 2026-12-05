import * as THREE from 'three';
import { PLAY_HALF } from './world';

/**
 * Grooves left by rolling snowballs. Track depth lives in a single-channel byte grid covering the
 * play area (0 = untouched, 255 = deepest); the ground shader sinks its vertices by that amount and
 * bends its normals along the groove walls so the track reads as snow dug out.
 */
export const TRAIL_SIZE = PLAY_HALF * 2; // world units covered, centred on the origin
export const TRAIL_DEPTH = 0.28;         // world units of sink at full intensity
const PX = 2048;
const data = new Uint8Array(PX * PX);
export const trailTex = new THREE.DataTexture(data, PX, PX, THREE.RedFormat, THREE.UnsignedByteType);
trailTex.minFilter = THREE.LinearFilter; trailTex.magFilter = THREE.LinearFilter; trailTex.generateMipmaps = false;
trailTex.needsUpdate = true;
let dirty = false, anyTrail = false;

const toPx = (v: number) => (v / TRAIL_SIZE + 0.5) * PX;

/** How far (world units) the snow surface is pressed down at a point (for things resting in a track). */
export function trailDepthAt(x: number, z: number) {
  const i = Math.floor(toPx(x)), j = Math.floor(toPx(z));
  if (i < 0 || j < 0 || i >= PX || j >= PX) return 0;
  return (data[j * PX + i] / 255) * TRAIL_DEPTH;
}

/** Press a groove between two ground points for a ball whose radius goes from r to rEnd. */
export function drawTrail(x0: number, z0: number, x1: number, z1: number, r: number, rEnd = r) {
  // radius (and so groove width and depth) is interpolated along the segment so a growing
  // ball leaves a smoothly widening track instead of a step at every pointer event
  const half = (rr: number) => Math.max(1.5, (rr * 1.5) / TRAIL_SIZE * PX / 2);
  const dep = (rr: number) => Math.min(1, 0.4 + rr * 0.45); // heavier balls dig deeper
  const ax = toPx(x0), ay = toPx(z0), bx = toPx(x1), by = toPx(z1);
  const hw = Math.max(half(r), half(rEnd));
  const i0 = Math.max(0, Math.floor(Math.min(ax, bx) - hw - 1)), j0 = Math.max(0, Math.floor(Math.min(ay, by) - hw - 1));
  const i1 = Math.min(PX, Math.ceil(Math.max(ax, bx) + hw + 1)), j1 = Math.min(PX, Math.ceil(Math.max(ay, by) + hw + 1));
  if (i1 <= i0 || j1 <= j0) return;
  const sx = bx - ax, sy = by - ay, len2 = sx * sx + sy * sy || 1;
  // stamp per pixel keeping the deeper value, so overlapping segment joints never add up
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const qx = i + 0.5 - ax, qy = j + 0.5 - ay;
    const t = Math.max(0, Math.min(1, (qx * sx + qy * sy) / len2));
    const rr = r + (rEnd - r) * t;
    const d = Math.hypot(qx - t * sx, qy - t * sy) / half(rr);
    if (d >= 1) continue;
    // U-shaped cross-section: flat packed floor, smooth walls
    const e = Math.min(1, Math.max(0, (d - 0.3) / 0.7)), v = Math.round(255 * dep(rr) * (1 - e * e * (3 - 2 * e)));
    const k = j * PX + i;
    if (v > data[k]) data[k] = v;
  }
  dirty = anyTrail = true;
}

let fadeT = 0;
export function updateTrails(dt: number) {
  fadeT += dt;
  if (fadeT > 2 && anyTrail) { // falling snow slowly fills the grooves back in
    fadeT = 0; let left = false;
    for (let k = 0; k < data.length; k++) { const v = data[k]; if (v) { data[k] = v - Math.max(1, v >> 5); left = true; } }
    anyTrail = left; dirty = true;
  }
  if (dirty) { trailTex.needsUpdate = true; dirty = false; }
}

const S = TRAIL_SIZE.toFixed(1), D = TRAIL_DEPTH.toFixed(3), E = (2 / PX).toFixed(6);
/** trail depth (0..1) at a trail-map uv, zero outside the covered square */
const SAMPLE = `
float trailAt(vec2 tu) {
  float inside = step(0.0, tu.x) * step(tu.x, 1.0) * step(0.0, tu.y) * step(tu.y, 1.0);
  return texture2D(trailMap, tu).r * inside;
}
/** surface offset in units of depth: groove below 0, a low lip of pushed-aside snow along its edges */
float trailHeight(vec2 tu) {
  float t = trailAt(tu), r = ${(7 / PX).toFixed(6)};
  float nb = 0.25 * (trailAt(tu + vec2(r, 0.0)) + trailAt(tu - vec2(r, 0.0)) + trailAt(tu + vec2(0.0, r)) + trailAt(tu - vec2(0.0, r)));
  float lip = clamp(nb - t, 0.0, 1.0) * (1.0 - smoothstep(0.0, 0.35, t));
  return -t + lip * 0.6;
}`;

/** Patch a MeshStandardMaterial so tracks sink the surface, shade their walls and look packed. */
export function applyTrailShader(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.trailMap = { value: trailTex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D trailMap;\nvarying vec2 vTrailUv;${SAMPLE}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vTrailUv = transformed.xz / ${S} + 0.5;
  transformed.y += trailHeight(vTrailUv) * ${D};`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D trailMap;\nvarying vec2 vTrailUv;\nfloat trailAmt;\nvec2 trailGrad;${SAMPLE}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  {
    vec2 tu = vTrailUv;
    trailAmt = trailAt(tu);
    // slope of the groove (and its lip) in world units
    float e = ${E};
    float dx = trailHeight(tu + vec2(e, 0.0)) - trailHeight(tu - vec2(e, 0.0));
    float dz = trailHeight(tu + vec2(0.0, e)) - trailHeight(tu - vec2(0.0, e));
    trailGrad = vec2(dx, dz) * ${D} / (2.0 * e * ${S});
    // packed snow at the bottom is a little darker and bluer
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.84, 0.95), smoothstep(0.0, 0.6, trailAmt) * 0.7);
  }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    // smoother (less grainy) where packed, then tilt along the groove walls
    normal = normalize(mix(normal, normalize(vNormal), smoothstep(0.0, 0.5, trailAmt) * 0.7));
    vec3 tilt = (viewMatrix * vec4(-trailGrad.x, 0.0, -trailGrad.y, 0.0)).xyz * 1.8; // exaggerated a little so walls read at a distance
    normal = normalize(normal + tilt);
  }`);
  };
}
