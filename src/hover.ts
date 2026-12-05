import * as THREE from 'three';
import { scene } from './scene';
import { state } from './state';
import { subtree, ballGeo } from './items';
import { canEdit } from './persist';
import { creatorName } from './net';
import { rootOf } from './snowman';

/** Hovering any snowman outlines it (white if mine, coral if not) with a one-line tip of whose it is. */
const tip = document.createElement('div'); tip.className = 'hovertip sv-flat'; tip.hidden = true; document.body.append(tip);
const outline = new THREE.Group(); scene.add(outline);
const outlineMine = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, transparent: true, opacity: 0.9, depthWrite: false });
const outlineTheirs = new THREE.MeshBasicMaterial({ color: 0xffb3a6, side: THREE.BackSide, transparent: true, opacity: 0.9, depthWrite: false });
let hoverRoot: string | null = null;

/** called on pointer move (not while dragging): pass null to clear */
export function hoverSnowman(id: string | null, clientX = 0, clientY = 0) {
  const root = id ? rootOf(id) : null;
  if (!root) { hoverRoot = null; tip.hidden = true; outline.clear(); return; }
  const d = state.items.get(root)!.d, mine = canEdit(d);
  if (root !== hoverRoot) {
    hoverRoot = root;
    tip.textContent = '';
    // one short line: invite me to name mine, otherwise just say what/whose it is
    const b = document.createElement('b');
    b.textContent = mine ? (d.name || '이름을 지어줄까요?') : (d.name || `${creatorName(d.by)}님의 눈사람`);
    tip.append(b); tip.classList.toggle('theirs', !mine);
    buildOutline(root, mine);
  }
  tip.hidden = false; tip.style.left = clientX + 'px'; tip.style.top = clientY + 'px';
}
function buildOutline(root: string, mine: boolean) {
  outline.clear();
  for (const k of subtree(root)) {
    const it = state.items.get(k); if (!it || it.d.kind !== 'ball') continue;
    const m = new THREE.Mesh(ballGeo, mine ? outlineMine : outlineTheirs);
    m.userData.src = it.obj; outline.add(m);
  }
  updateOutline();
}
export function updateOutline() {
  for (const m of outline.children) {
    const src = m.userData.src as THREE.Object3D;
    if (!src.parent) { hoverSnowman(null); return; } // removed meanwhile
    m.position.copy(src.position); m.quaternion.copy(src.quaternion); m.scale.copy(src.scale).multiplyScalar(1.06);
  }
}
