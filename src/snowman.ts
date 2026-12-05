import { state, type ItemData } from './state';

/** Which balls and decorations make up one snowman: its bottom (root) ball holds the name and message. */
/** the ball `id` rests on (highest ball in its column below it), if any */
export function ballBelow(id: string): string | null {
  const b = state.items.get(id)!.d; let best: string | null = null, by = -Infinity;
  state.items.forEach((it, k) => {
    const o = it.d; if (k === id || o.kind !== 'ball' || o.y >= b.y) return;
    if (Math.hypot(o.x - b.x, o.z - b.z) < o.r! * 0.9 && o.y > by) { best = k; by = o.y; }
  });
  return best;
}
/** a ball nothing else holds up: not attached to another ball and not resting on one */
export function isRoot(id: string, d: ItemData) {
  if (d.on && state.items.get(d.on)?.d.kind === 'ball') return false;
  return !ballBelow(id);
}
/** the bottom ball of whatever snowman a piece (ball or decoration) belongs to */
export function rootOf(id: string): string | null {
  let cur = id, d = state.items.get(cur)?.d; if (!d) return null;
  if (d.kind !== 'ball') { if (!d.on || !state.items.has(d.on)) return null; cur = d.on; }
  for (let i = 0; i < 16; i++) {
    const b = state.items.get(cur)!.d;
    const next = b.on && state.items.get(b.on)?.d.kind === 'ball' ? b.on : ballBelow(cur);
    if (!next) break; cur = next;
  }
  return cur;
}
