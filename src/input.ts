import { canvas } from './scene';
import { cam } from './camera';
import { state } from './state';
import { groundHit, ballHit, anyHit } from './picking';
import { hideGhost, showGhost, addItem, removeItem } from './items';
import { decoData } from './decorations';
import { walkTo } from './player';
import { canEdit } from './persist';
import { hoverSnowman, clickSnowman } from './snowtags';
import { startDrag, moveDrag, finishDrag, cancelDrag } from './tools/drag';
import { toast, resetCursor } from './ui';
import { sfx, unlockAudio } from './audio';

type Gesture = 'orbit' | 'pinch' | 'tap' | 'drag' | null;
const pointers = new Map<number, { x: number; y: number }>();
let gesture: Gesture = null, last = { x: 0, y: 0 }, down = { x: 0, y: 0 };
let pinch: { d: number; mx: number; my: number } | null = null;

function hover(e: PointerEvent) {
  // whose snowman is under the pointer (outline + tip), in every tool
  hoverSnowman(anyHit(e), e.clientX, e.clientY);
  if (state.tool === 'deco') { const h = ballHit(e); if (h && canEdit(h.it.d)) showGhost(decoData(state.deco, h)); else hideGhost(); }
  else if (state.tool === 'erase') { const id = anyHit(e); canvas.style.cursor = id && canEdit(state.items.get(id)?.d) ? 'pointer' : id ? 'not-allowed' : 'default'; }
  else if (state.tool === 'attach') { const h = ballHit(e); canvas.style.cursor = h ? (canEdit(h.it.d) ? 'grab' : 'not-allowed') : 'default'; }
}
function tap(e: PointerEvent) {
  hideGhost();
  if (state.tool === 'look') { clickSnowman(anyHit(e)); return; }
  if (state.tool === 'erase') { const id = anyHit(e); if (id) removeItem(id); return; }
  if (state.tool === 'deco') {
    const h = ballHit(e); if (!h) { toast('눈덩이 위를 눌러야 붙일 수 있어요.'); return; }
    if (!canEdit(h.it.d)) { toast('다른 사람이 만든 눈사람은 꾸밀 수 없어요.'); return; }
    addItem(decoData(state.deco, h)); sfx.pop();
  }
}

export function initInput() {
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    unlockAudio();
    canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    last = { x: e.clientX, y: e.clientY }; down = { ...last };
    if (pointers.size === 2) {
      hideGhost(); cancelDrag();
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; gesture = 'pinch'; return;
    }
    if (pointers.size > 2) return;
    if (e.button === 1 || e.button === 2 || e.shiftKey) { gesture = 'orbit'; canvas.style.cursor = 'grabbing'; hoverSnowman(null); return; }
    if (e.button !== 0) return;
    if (state.tool === 'attach') { gesture = startDrag(e) ? 'drag' : 'orbit'; hoverSnowman(null); return; }
    gesture = 'tap';
  });
  canvas.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId);
    if (p) { p.x = e.clientX; p.y = e.clientY; }
    if (gesture === 'pinch' && pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      cam.dist *= pinch.d / Math.max(d, 1); cam.theta -= (mx - pinch.mx) * 0.006; cam.phi -= (my - pinch.my) * 0.005; pinch = { d, mx, my }; return;
    }
    const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY };
    if (gesture === 'tap' && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) { gesture = 'orbit'; hideGhost(); hoverSnowman(null); canvas.style.cursor = 'grabbing'; }
    if (gesture === 'orbit') { cam.theta -= dx * 0.006; cam.phi -= dy * 0.005; return; }
    if (gesture === 'drag') { moveDrag(e); return; }
    if (!p || e.pointerType === 'mouse') hover(e);
  });
  canvas.addEventListener('pointerup', e => {
    pointers.delete(e.pointerId);
    if (gesture === 'pinch') { if (pointers.size === 0) gesture = null; return; }
    if (gesture === 'tap') tap(e);
    else if (gesture === 'drag') finishDrag();
    gesture = null; resetCursor();
  });
  canvas.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); cancelDrag(); gesture = null; });
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !gesture) { hideGhost(); hoverSnowman(null); } });
  canvas.addEventListener('wheel', e => { e.preventDefault(); cam.dist *= Math.exp(e.deltaY * 0.0012); }, { passive: false });
  canvas.addEventListener('dblclick', e => { const g = groundHit(e); if (g) walkTo(g.x, g.z); });
}
