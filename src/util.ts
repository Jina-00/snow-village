export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
export const isTouch = matchMedia('(pointer:coarse)').matches;
/** prefers-reduced-motion, kept current (read every frame by the 3D side, so asked once, not per frame) */
const reduceQ = matchMedia('(prefers-reduced-motion: reduce)');
export const motion = { reduced: reduceQ.matches };
reduceQ.addEventListener('change', () => { motion.reduced = reduceQ.matches; });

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
export const num = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const r3 = (v: number) => +v.toFixed(3);
/** is my pose [x, z, heading] worth another live-room message? While walking, only past 0.1 m or 0.1 rad; once I stop, the exact spot */
export function posChanged(last: readonly number[] | null, x: number, z: number, h: number, walking: boolean) {
  if (!last) return true;
  if (!walking) return x !== last[0] || z !== last[1] || h !== last[2];
  return Math.hypot(x - last[0], z - last[1]) > 0.1 || Math.abs(Math.atan2(Math.sin(h - last[2]), Math.cos(h - last[2]))) > 0.1;
}
