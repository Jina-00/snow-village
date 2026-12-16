import * as THREE from 'three';
import { scene } from './scene';
import { state, type Tool } from './state';
import { subtree } from './items';
import { canEdit } from './persist';
import { creatorName } from './net';
import { rootOf } from './snowman';

/** Hovering any snowman outlines it (white if mine, coral if not) with a one-line tip of whose it is. */
const tip = document.createElement('div'); tip.className = 'hovertip sv-flat'; tip.hidden = true; document.body.append(tip);
const outline = new THREE.Group(); scene.add(outline);
const outlineMine = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, transparent: true, opacity: 0.9, depthWrite: false });
const outlineTheirs = new THREE.MeshBasicMaterial({ color: 0xffb3a6, side: THREE.BackSide, transparent: true, opacity: 0.9, depthWrite: false });
// a small piece sits half inside its ball, which would hide a back-face rim: draw it as a see-through white shell on top instead
const outlinePiece = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false });
let hoverKey: string | null = null;
const scaleM = new THREE.Matrix4(), moveM = new THREE.Matrix4();

/** called on pointer move (not while dragging): pass null to clear. In the erase tool the outline is exactly what a tap would remove. */
export function hoverSnowman(id: string | null, clientX = 0, clientY = 0, tool: Tool = 'none') {
  const erase = tool === 'erase';
  const root = id ? (erase ? id : rootOf(id)) : null;
  if (!root || !state.items.get(root)) { hoverKey = null; tip.hidden = true; outline.clear(); return; }
  const d = state.items.get(root)!.d, owner = state.items.get(rootOf(root) ?? root)?.d ?? d, mine = canEdit(owner);
  const key = root + (erase ? ':e' : tool === 'none' ? '' : ':t');
  if (key !== hoverKey) {
    hoverKey = key;
    tip.textContent = '';
    // one short line: invite me to name mine (only when not decorating/erasing), otherwise just say what/whose it is
    const name = owner.name, text = mine ? (name || (tool === 'none' ? '이름을 지어줄까?' : '')) : (name || `${creatorName(owner.by)}의 눈사람`);
    tip.hidden = !text;
    if (text) { const b = document.createElement('b'); b.textContent = text; tip.append(b); }
    tip.classList.toggle('theirs', !mine);
    buildOutline(root, mine, erase);
  }
  tip.hidden = !tip.firstChild; tip.style.left = clientX + 'px'; tip.style.top = clientY + 'px';
}
function buildOutline(root: string, mine: boolean, erase: boolean) {
  outline.clear();
  // erase: a ball takes everything on it along, a decoration goes alone; otherwise the whole snowman
  const ids = erase ? (state.items.get(root)!.d.kind === 'ball' ? subtree(root) : [root]) : subtree(root);
  for (const k of ids) {
    const it = state.items.get(k); if (!it || (!erase && it.d.kind !== 'ball')) continue;
    it.obj.traverse(o => {
      const src = o as THREE.Mesh; if (!src.isMesh) return;
      const piece = it.d.kind !== 'ball', m = new THREE.Mesh(src.geometry, piece ? outlinePiece : mine ? outlineMine : outlineTheirs);
      m.renderOrder = piece ? 10 : 0;
      m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false;
      src.geometry.computeBoundingBox();
      // small pieces get a fatter shell, or the rim would be thinner than a pixel; scaled about the piece's own middle
      m.userData.src = src; m.userData.root = it.obj; m.userData.grow = it.d.kind === 'ball' ? 1.06 : 1.3;
      m.userData.mid = src.geometry.boundingBox!.getCenter(new THREE.Vector3()); outline.add(m);
    });
  }
  updateOutline();
}
export function updateOutline() {
  for (const m of outline.children) {
    const src = m.userData.src as THREE.Object3D, rootObj = m.userData.root as THREE.Object3D;
    if (!rootObj.parent) { hoverSnowman(null); return; } // removed meanwhile
    src.updateWorldMatrix(true, false);
    const g = m.userData.grow as number, c = m.userData.mid as THREE.Vector3;
    m.matrixWorld.copy(src.matrixWorld).multiply(moveM.makeTranslation(c.x, c.y, c.z)).multiply(scaleM.makeScale(g, g, g)).multiply(moveM.makeTranslation(-c.x, -c.y, -c.z));
  }
}
