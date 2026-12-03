import { canvas } from './scene';
import { state, type DecoKind, type Tool } from './state';
import { $, isTouch } from './util';
import { hideGhost } from './items';

const DECO_NAMES: Record<DecoKind, string> = { stone: '돌멩이', stick: '나뭇가지', carrot: '당근 코', button: '단추', hat: '모자', bucket: '양동이', scarf: '목도리' };
/** decorations that take one of the four colours; the others hide the colour box */
const COLOURED = new Set<DecoKind>(['button', 'hat', 'bucket', 'scarf']);

/* The key guide over the dock (design-system KeyGuide): what you can do right now. Static text only. */
const kbd = (t: string) => `<span class="sv-kbd">${t}</span>`;
const row = (keys: string, what: string) => `<span class="k">${keys}${what}</span>`;
const GUIDE = {
  desk: row(kbd('←') + kbd('↑') + kbd('↓') + kbd('→'), '걷기') + row(kbd('Q'), '누른 채 걸으면 굴리기') + row(kbd('W'), '들기·놓기') + row(kbd('드래그'), '내 눈덩이 옮기기'),
  touch: row(kbd('드래그'), '걷기') + row(kbd('굴리기 + 드래그'), '굴리며 걷기') + row(kbd('눈덩이 드래그'), '옮기기·쌓기') + row(kbd('두 손가락'), '시점 돌리기'),
  erase: isTouch ? row('', '지울 것을 탭하세요 · 지우기를 다시 누르면 끝나요') : row('', '지울 것을 누르세요') + row(kbd('Esc'), '끝내기'),
};
function renderKeys() {
  const el = $('#keys');
  el.hidden = state.tool === 'deco';
  const html = state.tool === 'erase' ? GUIDE.erase : isTouch ? GUIDE.touch : GUIDE.desk;
  if (el.innerHTML !== html) el.innerHTML = html;
  el.classList.toggle('touch', isTouch && state.tool === 'none');
}

export function setTool(t: Tool) {
  state.tool = t;
  document.querySelectorAll<HTMLButtonElement>('#tools [data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === t)));
  $('#tray').hidden = t !== 'deco';
  $('#colors').hidden = t !== 'deco' || !COLOURED.has(state.deco);
  $('#btn-roll').hidden = !isTouch || t === 'deco';
  renderKeys();
  hideGhost(); resetCursor();
}
/** the same tool button again (or Esc) goes back to the default state */
export function toggleTool(t: Exclude<Tool, 'none'>) { setTool(state.tool === t ? 'none' : t); }
export function setDeco(k: DecoKind, quiet = false) {
  state.deco = k;
  document.querySelectorAll<HTMLButtonElement>('#tray [data-deco]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.deco === k)));
  if (quiet) return;
  setTool('deco');
  toast(`${DECO_NAMES[k]}를 골랐어요.`, 1200);
}
export function setColor(i: number) {
  state.color = i;
  document.querySelectorAll<HTMLButtonElement>('#colors [data-color]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.color! === i)));
  hideGhost();
}
export function resetCursor() {
  canvas.style.cursor = state.tool === 'erase' ? 'pointer' : state.tool === 'deco' ? 'crosshair' : '';
}
export function updateCount() { $('#count').textContent = String(state.items.size); }
let toastT = 0;
export function toast(t: string, ms = 3200) {
  const el = $('#toast'); el.textContent = t; el.hidden = false;
  clearTimeout(toastT); toastT = window.setTimeout(() => (el.hidden = true), ms);
}

/** reflect Q (roll) on the touch roll button; lifting has no button any more */
export function setActionState(which: 'roll' | 'lift', on: boolean) {
  if (which === 'roll') $('#btn-roll').setAttribute('aria-pressed', String(on));
}

export function initUI(actions: { photo(): void; mute(): void; rollDown(): void; rollUp(): void }) {
  // touch: roll while the thumb stays on the button (the other hand drags to walk)
  const roll = $('#btn-roll');
  roll.addEventListener('pointerdown', e => {
    e.preventDefault(); roll.setPointerCapture(e.pointerId); actions.rollDown();
  });
  const up = () => actions.rollUp();
  roll.addEventListener('pointerup', up); roll.addEventListener('pointercancel', up); roll.addEventListener('lostpointercapture', up);
  roll.addEventListener('contextmenu', e => e.preventDefault());
  document.querySelectorAll<HTMLButtonElement>('#tools [data-tool]').forEach(b => b.addEventListener('click', () => { toggleTool(b.dataset.tool as 'deco' | 'erase'); canvas.focus(); }));
  document.querySelectorAll<HTMLButtonElement>('#tray [data-deco]').forEach(b => b.addEventListener('click', () => { setDeco(b.dataset.deco as DecoKind); canvas.focus(); }));
  document.querySelectorAll<HTMLButtonElement>('#colors [data-color]').forEach(b => b.addEventListener('click', () => setColor(+b.dataset.color!)));
  $('#btn-photo').addEventListener('click', actions.photo);
  $('#btn-sound').addEventListener('click', actions.mute);
  const TOOLS: Record<string, 'deco' | 'erase'> = { '3': 'deco', '4': 'erase' };
  const DECOS: Record<string, DecoKind> = { z: 'stone', x: 'stick', c: 'carrot', v: 'button', b: 'hat', n: 'bucket', h: 'scarf' };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, textarea')) return;
    const k = e.key.toLowerCase();
    if (TOOLS[k]) toggleTool(TOOLS[k]);
    else if (DECOS[k]) setDeco(DECOS[k]);
    else if (k === 'p') actions.photo();
    else if (k === 'm') actions.mute();
    else if (e.key === 'Escape' && state.tool !== 'none') setTool('none');
  });
  setDeco('stone', true); setTool('none'); setColor(0);
}
