import { noteStack } from '../village-stats';
import * as THREE from 'three';
import { canvas } from '../scene';
import { state, type ItemData } from '../state';
import { r3 } from '../util';
import { heightAt } from '../world';
import { ballHit, groundHit, ray, setRay } from '../picking';
import { applyAdd, subtree, stackHeight } from '../items';
import { saveMine, canEdit } from '../persist';
import { sendPresence } from '../net';
import { toast } from '../ui';
import { sfx } from '../audio';
import { carryState } from './carry';

/**
 * Mouse "attach" tool: grab a snowball (with everything stacked on or stuck to it) and drag it.
 * Over another ball it hugs that ball's surface at exactly the spot under the pointer, so it can
 * go on top, on a side, low or high; over open snow it is set down there.
 */
interface Drag { id: string; ids: string[]; ex: Set<string>; d: ItemData; orig: Map<string, THREE.Vector3>; delta: THREE.Vector3; target: string | null; moved: boolean }
let drag: Drag | null = null;
export const dragState = () => drag;
type P = { clientX: number; clientY: number };

export function startDrag(e: P) {
  if (carryState()) return false; // already holding one with W
  const h = ballHit(e); if (!h) return false;
  if (!canEdit(h.it.d)) { toast('다른 사람이 만든 눈사람은 옮길 수 없어.'); return false; }
  const ids = subtree(h.id);
  drag = { id: h.id, ids, ex: new Set(ids), d: h.it.d, orig: new Map(ids.map(k => [k, state.items.get(k)!.obj.position.clone()])), delta: new THREE.Vector3(), target: null, moved: false };
  canvas.style.cursor = 'grabbing'; return true;
}
export function moveDrag(e: P) {
  if (!drag) return;
  const b = drag.d, r = b.r!; let p: THREE.Vector3, target: string | null = null;
  setRay(e);
  const cand: THREE.Object3D[] = []; state.items.forEach((it, k) => { if (it.d.kind === 'ball' && !drag!.ex.has(k) && canEdit(it.d)) cand.push(it.obj); }); // attach only to my own
  const h = ray.intersectObjects(cand, false)[0];
  if (h) {
    // sit against the other ball where the pointer touches it, sunk in a little so it sticks
    const t = state.items.get(h.object.userData.id)!.d, c = new THREE.Vector3(t.x, t.y, t.z), n = h.point.clone().sub(c).normalize();
    p = c.addScaledVector(n, (t.r! + r) * 0.78); p.y = Math.max(p.y, heightAt(p.x, p.z) + r * 0.86); target = h.object.userData.id;
  } else {
    const g = groundHit(e); if (!g) return;
    p = new THREE.Vector3(g.x, heightAt(g.x, g.z) + r * 0.86 + 0.6, g.z); // held up a little while dragged
  }
  drag.moved = true; drag.target = target;
  drag.delta.set(p.x - b.x, p.y - b.y, p.z - b.z);
  drag.ids.forEach(k => { const it = state.items.get(k); if (it) it.obj.position.copy(drag!.orig.get(k)!).add(drag!.delta); });
  sendPresence({ roll: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +r.toFixed(2)] });
}
export function finishDrag() {
  const c = drag; drag = null; sendPresence({ roll: null });
  if (!c) return;
  if (!c.moved) { toast('눈덩이를 잡은 채로 끌어서 다른 눈덩이에 갖다 대줘.'); return; }
  if (!c.target) c.delta.y -= 0.6; // set it down on the snow
  c.ids.forEach(k => {
    const it = state.items.get(k); if (!it) return;
    const d: ItemData = { ...it.d, x: r3(it.d.x + c.delta.x), y: r3(it.d.y + c.delta.y), z: r3(it.d.z + c.delta.z) };
    if (k === c.id) { if (c.target) d.on = c.target; else delete d.on; }
    if (d.on === null) delete d.on;
    d.t = Date.now();
    applyAdd(k, d);
  });
  saveMine();
  sfx.thump(c.d.r! * (c.target ? 1 : 0.5));
  const h = c.target ? stackHeight(c.id) : 0;
  if (h >= 2) { sfx.chime(); noteStack(h, 'drag'); }
}
export function cancelDrag() {
  if (!drag) return;
  drag.ids.forEach(k => { const it = state.items.get(k); if (it) it.obj.position.copy(drag!.orig.get(k)!); });
  drag = null; sendPresence({ roll: null });
}
