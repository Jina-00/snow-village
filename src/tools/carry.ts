import * as THREE from 'three';
import { scene } from '../scene';
import { mat } from '../materials';
import { state, type ItemData } from '../state';
import { r3 } from '../util';
import { heightAt } from '../world';
import { applyAdd, ballGeo, subtree, stackHeight } from '../items';
import { saveMine, canEdit } from '../persist';
import { sendPresence } from '../net';
import { toast, setActionState } from '../ui';
import { sfx } from '../audio';
import { noteStack } from '../village-stats';

/**
 * Lifting a snowball (W): the ball in front of the walker — the top one if it's a stack — is
 * picked up with whatever is stuck to it, carried in front, and set down with W again: on top of
 * the stack in front if there is one, otherwise on the snow.
 */
interface Carry { id: string; ids: string[]; ex: Set<string>; d: ItemData; orig: Map<string, THREE.Vector3>; delta: THREE.Vector3 }
let carry: Carry | null = null;
export const carryState = () => carry;
const REACH = 1.3;
// drop preview, created on first use (items.ts imports this module, so ballGeo isn't ready at load)
let ghostMesh: THREE.Mesh | null = null;
const ghostOf = () => { if (!ghostMesh) { ghostMesh = new THREE.Mesh(ballGeo, mat('snow', true)); ghostMesh.visible = false; scene.add(ghostMesh); } return ghostMesh; };

type Ground = { x: number; z: number; heading: number };
const ahead = (p: Ground, dist: number) => ({ x: p.x + Math.sin(p.heading) * dist, z: p.z + Math.cos(p.heading) * dist });

/** the highest ball of the stack standing in front of the walker, if any within reach */
function stackInFront(p: Ground, exclude?: Set<string>, reach = REACH, cone = 0.35): [string, ItemData] | null {
  let best: [string, ItemData] | null = null, bestScore = Infinity;
  const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
  state.items.forEach((it, k) => {
    const b = it.d; if (b.kind !== 'ball' || exclude?.has(k) || !canEdit(b)) return; // only my own snowmen
    const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), gap = d - b.r!;
    if (gap > reach || d < 1e-3 || (dx * fx + dz * fz) / d < cone) return; // too far, or not in front
    if (gap < bestScore) { best = [k, b]; bestScore = gap; }
  });
  if (!best) return null;
  // climb to the top of that column
  let top: [string, ItemData] = best;
  for (let i = 0; i < 8; i++) {
    let up: [string, ItemData] | null = null;
    state.items.forEach((it, k) => {
      const o = it.d; if (o.kind !== 'ball' || k === top[0] || exclude?.has(k) || o.y <= top[1].y) return;
      if (Math.hypot(o.x - top[1].x, o.z - top[1].z) < top[1].r! * 0.9 && (!up || o.y < up[1].y)) up = [k, o];
    });
    if (!up) break; top = up;
  }
  return top;
}

export function liftInFront(p: Ground) {
  const s = stackInFront(p); if (!s) { toast('앞에 들 수 있는 내 눈덩이가 없어. 내 눈덩이 가까이 가서 W를 눌러줘.'); return false; }
  const [id, d] = s;
  if (d.r! > 1.1) { toast('너무 커서 들 수 없어. 더 작은 눈덩이를 들어줘.'); return false; }
  const ids = subtree(id);
  carry = { id, ids, ex: new Set(ids), d, orig: new Map(ids.map(k => [k, state.items.get(k)!.obj.position.clone()])), delta: new THREE.Vector3() };
  sfx.pop();
  return true;
}

/** where the carried ball would land if dropped now */
function dropSpot(p: Ground) {
  const r = carry!.d.r!;
  // generous when setting down: anything roughly ahead within a couple of steps counts as a stack
  const target = stackInFront(p, carry!.ex, r * 2 + 1.6, 0.15);
  if (target) {
    const t = target[1];
    return { x: t.x, y: t.y + (t.r! + r) * 0.8, z: t.z, on: target[0] };
  }
  const g = ahead(p, 0.35 + r + 0.15);
  return { x: g.x, y: heightAt(g.x, g.z) + r * 0.86, z: g.z, on: null as string | null };
}

/** each frame: hold the ball up in front of the walker and preview where it would go */
export function updateCarry(p: Ground) {
  if (!carry) { if (ghostMesh) ghostMesh.visible = false; return; }
  const ghost = ghostOf();
  const r = carry.d.r!, h = ahead(p, 0.3 + r * 0.9);
  const hold = new THREE.Vector3(h.x, heightAt(h.x, h.z) + 0.75 + r * 0.9, h.z);
  carry.delta.set(hold.x - carry.d.x, hold.y - carry.d.y, hold.z - carry.d.z);
  carry.ids.forEach(k => { const it = state.items.get(k); if (it) it.obj.position.copy(carry!.orig.get(k)!).add(carry!.delta); });
  const s = dropSpot(p);
  ghost.visible = true; ghost.scale.setScalar(r); ghost.position.set(s.x, s.y, s.z);
  sendPresence({ roll: [+hold.x.toFixed(2), +hold.y.toFixed(2), +hold.z.toFixed(2), +r.toFixed(2)] });
}

export function dropCarry(p: Ground) {
  const c = carry; if (!c) return;
  const s = dropSpot(p);
  carry = null; ghostOf().visible = false; sendPresence({ roll: null });
  const delta = new THREE.Vector3(s.x - c.d.x, s.y - c.d.y, s.z - c.d.z);
  c.ids.forEach(k => {
    const it = state.items.get(k); if (!it) return;
    const d: ItemData = { ...it.d, x: r3(it.d.x + delta.x), y: r3(it.d.y + delta.y), z: r3(it.d.z + delta.z) };
    if (k === c.id) { if (s.on) d.on = s.on; else delete d.on; }
    if (d.on === null) delete d.on;
    d.t = Date.now();
    applyAdd(k, d);
  });
  saveMine();
  sfx.thump(c.d.r! * (s.on ? 1 : 0.5));
  if (s.on) {
    const h = stackHeight(c.id);
    if (h >= 2) noteStack(h, 'carry');
    if (h === 2) { sfx.chime(); toast('눈사람이 됐어! 꾸미기 도구로 얼굴을 만들어줘.'); }
    else if (h === 3) { sfx.chime(); toast('3단 눈사람 완성! 모자와 목도리를 씌워 볼까?'); }
  }
}
export function cancelCarry() {
  if (!carry) return;
  carry.ids.forEach(k => { const it = state.items.get(k); if (it) it.obj.position.copy(carry!.orig.get(k)!); });
  carry = null; ghostOf().visible = false; sendPresence({ roll: null }); setActionState('lift', false);
}
