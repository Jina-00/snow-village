import { smooth } from './util';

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
/** how far (x, z) is from the line where plaza b takes over from plaza a; negative once b is nearer */
export function borderDist(x: number, z: number, a: Plaza, b: Plaza) {
  return ((x - b.x) ** 2 + (z - b.z) ** 2 - (x - a.x) ** 2 - (z - a.z) ** 2) / (2 * Math.hypot(b.x - a.x, b.z - a.z));
}
export const isPlazaId = (v: unknown): v is string => typeof v === 'string' && PLAZAS.some(p => p.id === v);
/** Seeded terrain: flat plazas and lanes in valleys, wooded hills rising between them. */
export function heightAt(x: number, z: number) {
  const fd = openDist(x, z);
  if (fd <= 0) return 0;
  const n = Math.sin(x * 0.13) * Math.cos(z * 0.11) * 1.1 + Math.sin(x * 0.31 + z * 0.17) * 0.35 + 0.5;
  return n * smooth(0, 14, fd) * 1.6 + smooth(3, 34, fd) * 9 + smooth(80, 140, Math.max(Math.abs(x), Math.abs(z))) * 8;
}
