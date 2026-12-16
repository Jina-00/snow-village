import { canvas } from './scene';
import { cam } from './camera';
import { state } from './state';
import { ballHit, anyHit } from './picking';
import { hideGhost, showGhost, addItem, removeItem } from './items';
import { decoData } from './decorations';
import { stick } from './player';
import { canEdit } from './persist';
import { hoverSnowman } from './hover';
import { noteDecoration } from './village-stats';
import { clickSnowman } from './card';
import { startDrag, moveDrag, finishDrag, cancelDrag } from './tools/drag';
import { toast, resetCursor } from './ui';
import { sfx, unlockAudio } from './audio';

/*
 * Pointer input.
 *  default ('none'): drag empty snow = turn the view (touch: walk that way), drag one of my snowballs =
 *                    move it / stick it onto another, click my snowman = its card. A press on my ball
 *                    is held as 'press' until it moves MOVE px (then it becomes a drag) or is released
 *                    (then it is a click), so a click never nudges the snowman.
 *  deco / erase:     tap a ball to decorate it / tap a piece to remove it.
 *  two fingers:      turn the view and pinch to zoom. Right/middle button or Shift-drag always turns the view.
 */
type Gesture = 'orbit' | 'pinch' | 'tap' | 'press' | 'drag' | 'walk' | null;
const pointers = new Map<number, { x: number; y: number }>();
let gesture: Gesture = null, touch = false, theirs = false;
const last = { x: 0, y: 0 }, down = { x: 0, y: 0 };
let pinch: { d: number; mx: number; my: number } | null = null;
const MOVE = 7; // px before a press counts as a drag

function hover(e: PointerEvent) {
  // whose snowman is under the pointer (outline + tip), in every tool
  hoverSnowman(anyHit(e), e.clientX, e.clientY, state.tool);
  if (state.tool === 'deco') {
    const h = ballHit(e), ok = !!h && canEdit(h.it.d);
    if (ok) showGhost(decoData(state.deco, h!)); else hideGhost();
    canvas.style.cursor = h && !ok ? 'not-allowed' : 'crosshair';
  } else if (state.tool === 'erase') {
    const id = anyHit(e); canvas.style.cursor = id && canEdit(state.items.get(id)?.d) ? 'pointer' : id ? 'not-allowed' : 'default';
  } else {
    const h = ballHit(e); canvas.style.cursor = h && canEdit(h.it.d) ? 'grab' : '';
  }
}
function tap(e: PointerEvent) {
  hideGhost();
  if (state.tool === 'none') { clickSnowman(anyHit(e)); return; }
  if (state.tool === 'erase') { const id = anyHit(e); if (id) removeItem(id); return; }
  const h = ballHit(e); if (!h) { toast('눈덩이 위를 눌러야 붙일 수 있어.'); return; }
  if (!canEdit(h.it.d)) { toast('다른 사람이 만든 눈사람은 꾸밀 수 없어.'); return; }
  const deco = decoData(state.deco, h);
  if (addItem(deco)) noteDecoration(deco.kind, deco.c ?? 0);
  sfx.pop();
}
function stopWalk() { stick.on = false; stick.x = stick.y = 0; }

export function initInput() {
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    unlockAudio();
    canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    last.x = down.x = e.clientX; last.y = down.y = e.clientY;
    touch = e.pointerType === 'touch'; theirs = false;
    if (pointers.size === 2) {
      hideGhost(); cancelDrag(); stopWalk();
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; gesture = 'pinch'; return;
    }
    if (pointers.size > 2) return;
    if (e.button === 1 || e.button === 2 || e.shiftKey) { gesture = 'orbit'; canvas.style.cursor = 'grabbing'; hoverSnowman(null); return; }
    if (e.button !== 0) return;
    if (state.tool === 'none') {
      const h = ballHit(e);
      if (h && canEdit(h.it.d)) { gesture = 'press'; return; } // click or drag: decided on move/up
      theirs = !!h; // someone else's snowball: a click is fine, dragging it is refused below
    }
    gesture = 'tap';
  });
  canvas.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId);
    if (p) { p.x = e.clientX; p.y = e.clientY; }
    if (gesture === 'pinch' && pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      cam.dist *= pinch.d / Math.max(d, 1); cam.theta -= (mx - pinch.mx) * 0.006; cam.phi -= (my - pinch.my) * 0.005;
      pinch.d = d; pinch.mx = mx; pinch.my = my; return;
    }
    const dx = e.clientX - last.x, dy = e.clientY - last.y; last.x = e.clientX; last.y = e.clientY;
    if (gesture === 'press' && Math.hypot(e.clientX - down.x, e.clientY - down.y) > MOVE) {
      // it moved: pick up the ball that was under the pointer when it went down
      if (startDrag({ clientX: down.x, clientY: down.y })) { gesture = 'drag'; hoverSnowman(null); }
      else gesture = 'tap'; // can't drag right now (e.g. holding one with W): treat it like empty snow
    }
    if (gesture === 'tap' && Math.hypot(e.clientX - down.x, e.clientY - down.y) > MOVE) {
      hideGhost(); hoverSnowman(null);
      if (theirs && state.tool === 'none') toast('다른 사람이 만든 눈사람은 옮길 수 없어.');
      if (touch) gesture = 'walk';
      else { gesture = 'orbit'; canvas.style.cursor = 'grabbing'; }
    }
    if (gesture === 'walk') {
      // a virtual stick centred where the finger went down: further = faster, up the screen = forward
      const sx = e.clientX - down.x, sy = e.clientY - down.y, len = Math.hypot(sx, sy);
      stick.on = len > MOVE; stick.len = len; stick.x = sx / (len || 1); stick.y = sy / (len || 1);
      return;
    }
    if (gesture === 'orbit') { cam.theta -= dx * 0.006; cam.phi -= dy * 0.005; return; }
    if (gesture === 'drag') { moveDrag(e); return; }
    if (!p || e.pointerType === 'mouse') hover(e);
  });
  canvas.addEventListener('pointerup', e => {
    pointers.delete(e.pointerId);
    if (gesture === 'pinch') { if (pointers.size === 0) gesture = null; return; }
    if (gesture === 'tap' || gesture === 'press') tap(e);
    else if (gesture === 'drag') finishDrag();
    else if (gesture === 'walk') stopWalk();
    gesture = null; resetCursor();
  });
  canvas.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); cancelDrag(); stopWalk(); gesture = null; });
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !gesture) { hideGhost(); hoverSnowman(null); } });
  canvas.addEventListener('wheel', e => { e.preventDefault(); cam.dist *= Math.exp(e.deltaY * 0.0012); }, { passive: false });
}
