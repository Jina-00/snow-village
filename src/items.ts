import * as THREE from 'three';
import { scene } from './scene';
import { mat } from './materials';
import { buildDeco } from './decorations';
import { state, type ItemData, type Kind } from './state';
import { num, newId } from './util';
import { PLAY_HALF } from './world';
import { carryState, cancelCarry } from './tools/carry';
import { dragState, cancelDrag } from './tools/drag';
import { toast, updateCount } from './ui';
import { saveMine, canEdit, ensureMe, isViewer } from './persist';
import { promptSignIn } from './auth';
import { sfx } from './audio';

/* lumpy hand-packed snowball */
export const ballGeo = new THREE.SphereGeometry(1, 40, 28);
{
  const p = ballGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 1 + 0.028 * Math.sin(v.x * 7.1) * Math.sin(v.y * 6.3 + 1) * Math.sin(v.z * 8.2 + 2) + 0.012 * Math.sin(v.x * 19 + v.z * 13);
    v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z);
  }
  ballGeo.computeVertexNormals();
  // the UV seam and poles duplicate vertices: average their normals so the ball shades as one surface
  const nrm = ballGeo.attributes.normal, sum = new Map<string, THREE.Vector3>(), key = (i: number) =>
    `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  for (let i = 0; i < p.count; i++) {
    const k = key(i), s = sum.get(k) ?? sum.set(k, new THREE.Vector3()).get(k)!;
    s.x += nrm.getX(i); s.y += nrm.getY(i); s.z += nrm.getZ(i);
  }
  for (let i = 0; i < p.count; i++) { const s = sum.get(key(i))!; v.copy(s).normalize(); nrm.setXYZ(i, v.x, v.y, v.z); }
}

export function build(d: ItemData, ghost = false, tint?: string): THREE.Object3D {
  let o: THREE.Object3D;
  if (d.kind === 'ball') {
    o = new THREE.Mesh(ballGeo, mat('snow', ghost, tint)); o.scale.setScalar(d.r!);
    o.rotation.set(d.a || 0, (d.a || 0) * 1.7, 0); o.position.set(d.x, d.y, d.z);
  } else o = buildDeco(d, ghost);
  o.traverse(m => { if ((m as THREE.Mesh).isMesh) { m.castShadow = !ghost; m.receiveShadow = !ghost; } });
  return o;
}

export const NAME_MAX = 20, MSG_MAX = 80;
const KINDS = new Set<Kind>(['ball', 'stone', 'stick', 'carrot', 'button', 'hat', 'bucket', 'scarf']);
const SIZE: Partial<Record<Kind, [number, number, number]>> = { stone: [0.03, 0.2, 0.08], button: [0.03, 0.2, 0.07], hat: [0.1, 1.6, 0.4], bucket: [0.1, 1.6, 0.4], scarf: [0.1, 1.6, 0.4] };
/** Shared data is untrusted: accept only well-formed, in-range items. */
export function valid(d: any): ItemData | null {
  if (!d || !KINDS.has(d.kind)) return null;
  if (!num(d.x, -PLAY_HALF, PLAY_HALF) || !num(d.y, -5, 40) || !num(d.z, -PLAY_HALF, PLAY_HALF)) return null;
  const o: ItemData = { kind: d.kind, x: d.x, y: d.y, z: d.z };
  o.on = typeof d.on === 'string' ? d.on.slice(0, 64) : null;
  if (typeof d.by === 'string' && d.by) o.by = d.by.slice(0, 128);
  if (d.kind === 'ball') {
    if (!num(d.r, 0.1, 1.6)) return null;
    o.r = d.r; o.a = num(d.a, -10, 10) ? d.a : 0;
    // a snowman's name and hidden message live on its bottom ball
    if (typeof d.name === 'string' && d.name.trim()) o.name = d.name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
    if (typeof d.msg === 'string' && d.msg.trim()) o.msg = d.msg.trim().slice(0, MSG_MAX);
  } else {
    if (!num(d.nx, -1, 1) || !num(d.ny, -1, 1) || !num(d.nz, -1, 1)) return null;
    const l = Math.hypot(d.nx, d.ny, d.nz); if (l < 0.5) return null;
    o.nx = d.nx / l; o.ny = d.ny / l; o.nz = d.nz / l;
    const sz = SIZE[o.kind]; if (sz) o.s = num(d.s, sz[0], sz[1]) ? d.s : sz[2];
    if (d.kind === 'stick') o.v = num(d.v, 0, 1) ? d.v : 0.5;
    if (d.kind === 'button' || d.kind === 'hat' || d.kind === 'bucket' || d.kind === 'scarf') o.c = num(d.c, 0, 3) ? Math.round(d.c) : 0;
  }
  return o;
}

export function applyAdd(id: string, raw: any) {
  const carry = carryState();
  if (carry && carry.ex.has(id) && raw && raw.by !== state.uid) cancelCarry();
  const drag = dragState(); // someone else moved what we're dragging: let go
  if (drag && drag.ex.has(id) && raw && raw.by !== state.uid) cancelDrag();
  const d = valid(raw);
  const old = state.items.get(id);
  if (d && old && JSON.stringify(old.d) === JSON.stringify(d)) return; // unchanged echo
  applyRemove(id); if (!d) return;
  const obj = build(d); obj.userData.id = id; obj.traverse(m => (m.userData.id = id));
  scene.add(obj); state.items.set(id, { d, obj }); changed();
}
export function applyRemove(id: string) {
  const it = state.items.get(id); if (!it) return;
  scene.remove(it.obj); state.items.delete(id); changed();
}
function changed() { updateCount(); }

export function handleErr(e: any) {
  const c = e && e.code;
  if (c === 'quota_exceeded') toast('마을이 가득 찼어요. 지우기 도구로 몇 개를 정리해 주세요.');
  else if (c === 'resource_exhausted') toast('너무 빨라요. 잠깐 쉬었다가 다시 해보세요.');
  else if (c === 'invalid_argument') toast('이 마을을 고칠 권한이 없어요. 보기만 할 수 있어요.');
  else toast('저장하지 못했어요. 잠시 후 다시 해보세요.');
}
/** Make or change one of MY pieces, then save. */
export function writeItem(id: string, d: ItemData) {
  if (isViewer()) { promptSignIn(); return; }
  d.t = Date.now(); d.by = ensureMe();
  applyAdd(id, d); saveMine();
}
export function addItem(d: ItemData) { if (isViewer()) { promptSignIn(); return ''; } const id = newId(); writeItem(id, d); return id; }
export function removeItem(id: string) {
  const it = state.items.get(id); if (!it) return;
  if (!canEdit(it.d)) { toast('다른 사람이 만든 눈사람은 지울 수 없어요.'); return; }
  const doomed = it.d.kind === 'ball' ? subtree(id) : [id];
  doomed.forEach(k => applyRemove(k));
  saveMine(); sfx.erase();
}

/** Everything that moves or goes away with a ball: stacked on it, attached to it, decorations. */
export function subtree(id: string) {
  const set = new Set([id]), out = [id]; let grew = true;
  while (grew) {
    grew = false;
    state.items.forEach((o, k) => {
      if (set.has(k)) return;
      let hit = !!(o.d.on && set.has(o.d.on));
      if (!hit && o.d.kind === 'ball' && !o.d.on) {
        for (const q of set) {
          const b = state.items.get(q);
          if (b && b.d.kind === 'ball' && Math.abs(o.d.x - b.d.x) < 0.02 && Math.abs(o.d.z - b.d.z) < 0.02 && o.d.y > b.d.y) { hit = true; break; }
        }
      }
      if (hit) { set.add(k); out.push(k); grew = true; }
    });
  }
  return out;
}

/** How many balls tall the stack containing `id` is (for the "snowman done" moment). */
export function stackHeight(id: string) {
  const below = (k: string): string | null => {
    const b = state.items.get(k)!.d;
    if (b.on && state.items.get(b.on)?.d.kind === 'ball') return b.on;
    let best: string | null = null, by = -Infinity;
    state.items.forEach((o, q) => {
      if (q === k || o.d.kind !== 'ball' || o.d.y >= b.y) return;
      if (Math.hypot(o.d.x - b.x, o.d.z - b.z) < o.d.r! * 0.9 && o.d.y > by) { best = q; by = o.d.y; }
    });
    return best;
  };
  let cur = id;
  for (let i = 0; i < 8; i++) { const n = below(cur); if (!n) break; cur = n; }
  return subtree(cur).filter(k => state.items.get(k)?.d.kind === 'ball').length;
}

/* ghost previews */
let ghost: THREE.Object3D | null = null, ghostKey = '';
export function showGhost(d: ItemData) { const k = JSON.stringify(d); if (k === ghostKey) return; hideGhost(); ghost = build(d, true); scene.add(ghost); ghostKey = k; }
export function hideGhost() { if (ghost) { scene.remove(ghost); ghost = null; ghostKey = ''; } }
