export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
export const isTouch = matchMedia('(pointer:coarse)').matches;

export function mulberry(a: number) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/* ---------- world layout: several plazas joined by lanes through the forest ---------- */
export interface Plaza { id: string; name: string; x: number; z: number; r: number }
export const PLAZAS: Plaza[] = [
  { id: 'snowflake', name: '눈꽃 광장', x: 0, z: 0, r: 17 },
  { id: 'cedar', name: '삼나무 광장', x: 0, z: -62, r: 14 },
  { id: 'icicle', name: '고드름 광장', x: 62, z: 0, r: 14 },
  { id: 'starlight', name: '별빛 광장', x: 0, z: 62, r: 14 },
  { id: 'rabbit', name: '토끼 광장', x: -62, z: 0, r: 14 },
];
/** lanes from the central plaza out to each of the others, plus a ring between neighbours */
export const LANES: [number, number][] = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [2, 3], [3, 4], [4, 1]];
export const LANE_HALF = 3.2;
export const WORLD_HALF = 140;   // ground extent
export const PLAY_HALF = 84;     // where snow can be rolled and walked (dense ground, trail map)

function segDist(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const sx = bx - ax, sz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * sx + (z - az) * sz) / (sx * sx + sz * sz)));
  return Math.hypot(x - ax - t * sx, z - az - t * sz);
}
/** distance outside the nearest open ground (plaza or lane); <= 0 means on it */
export function openDist(x: number, z: number) {
  let d = Infinity;
  for (const p of PLAZAS) d = Math.min(d, Math.hypot(x - p.x, z - p.z) - p.r);
  for (const [i, j] of LANES) { const a = PLAZAS[i], b = PLAZAS[j]; d = Math.min(d, segDist(x, z, a.x, a.z, b.x, b.z) - LANE_HALF); }
  return d;
}
export function nearestPlaza(x: number, z: number) {
  let best = PLAZAS[0], bd = Infinity;
  for (const p of PLAZAS) { const d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = p; } }
  return best;
}
/** Seeded terrain: flat plazas and lanes in valleys, wooded hills rising between them. */
export function heightAt(x: number, z: number) {
  const fd = openDist(x, z);
  if (fd <= 0) return 0;
  const n = Math.sin(x * 0.13) * Math.cos(z * 0.11) * 1.1 + Math.sin(x * 0.31 + z * 0.17) * 0.35 + 0.5;
  return n * smooth(0, 14, fd) * 1.6 + smooth(3, 34, fd) * 9 + smooth(80, 140, Math.max(Math.abs(x), Math.abs(z))) * 8;
}
export const num = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const r3 = (v: number) => +v.toFixed(3);
