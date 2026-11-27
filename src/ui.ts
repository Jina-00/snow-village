import { canvas } from './scene';
import { state, type DecoKind, type Tool } from './state';
import { $, isTouch } from './util';
import { hideGhost } from './items';

const DECO_NAMES: Record<DecoKind, string> = { stone: '돌멩이', stick: '나뭇가지', carrot: '당근 코', button: '단추', hat: '모자', bucket: '양동이', scarf: '목도리' };
const DECO_HINTS: Record<DecoKind, string> = {
  stone: '눈덩이를 눌러 돌멩이를 붙여요. 눈이나 입으로 써보세요.',
  stick: '눈덩이를 눌러 나뭇가지 팔을 꽂아요.',
  carrot: '눈덩이를 눌러 당근 코를 붙여요.',
  button: '눈덩이를 눌러 색 단추를 달아요. 아래에서 색을 고를 수 있어요.',
  hat: '눈사람 아무 곳이나 누르면 맨 위 머리에 모자를 씌워요.',
  bucket: '눈사람 아무 곳이나 누르면 맨 위 머리에 양동이를 씌워요.',
  scarf: '몸통을 누르면 머리와 몸통 사이 목에 목도리를 둘러요.',
};
const HINTS: Record<Exclude<Tool, 'deco'>, string> = {
  look: isTouch
    ? '굴리기를 켜고 두 번 탭한 곳으로 걸으면 눈덩이가 굴러가며 커져요. 들기로 눈덩이를 들어 다른 눈덩이 앞에서 다시 누르면 쌓여요.'
    : 'Q를 누른 채 방향키로 걸으면 눈덩이가 굴러가며 커져요. W로 들고 쌓아요. 눈사람을 클릭하거나 옆에서 E를 누르면 이름을 지을 수 있어요.',
  attach: '눈덩이를 잡고 끌어서 다른 눈덩이의 원하는 자리에 갖다 대면 그대로 붙어요. 위, 옆, 아래 어디든 돼요. 빈 눈밭에 놓으면 그 자리로 옮겨져요.',
  erase: '지울 눈덩이나 장식을 누르세요. 눈덩이를 지우면 그 위에 쌓이거나 붙은 것도 같이 지워져요.',
};
const EMPTY = isTouch ? '아직 눈덩이가 없어요. 굴리기를 켜고 두 번 탭해서 걸어 보세요.' : '아직 눈덩이가 없어요. Q를 누른 채 방향키로 걸어서 첫 눈덩이를 굴려 보세요.';

export function setHint(t: string) { $('#hint').textContent = t; }
export function setTool(t: Tool) {
  state.tool = t;
  document.querySelectorAll<HTMLButtonElement>('#tools button[data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === t)));
  $('#tray').hidden = t !== 'deco';
  const base = t === 'deco' ? DECO_HINTS[state.deco] : HINTS[t];
  setHint(base + (isTouch ? ' (두 번 탭: 그곳으로 걷기)' : ' (방향키: 걷기 · 드래그: 회전)'));
  hideGhost(); resetCursor();
  if (t === 'look' && state.items.size === 0) updateCount();
}
export function setDeco(k: DecoKind, quiet = false) {
  state.deco = k;
  document.querySelectorAll<HTMLButtonElement>('#tray button[data-deco]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.deco === k)));
  if (quiet) return;
  setTool('deco');
  toast(`${DECO_NAMES[k]}를 골랐어요.`, 1200);
}
export function setColor(i: number) {
  state.color = i;
  document.querySelectorAll<HTMLButtonElement>('#tray .swatches button').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.color! === i)));
  hideGhost();
}
export function resetCursor() {
  canvas.style.cursor = state.tool === 'look' ? 'grab' : state.tool === 'erase' ? 'pointer' : state.tool === 'attach' ? 'default' : 'crosshair';
}
export function updateCount() {
  $('#count').textContent = String(state.items.size);
  if (state.items.size === 0 && state.tool === 'look') setHint(EMPTY);
  else if (state.items.size > 0 && $('#hint').textContent === EMPTY) setTool(state.tool);
}
let toastT = 0;
export function toast(t: string, ms = 3200) {
  const el = $('#toast'); el.textContent = t; el.hidden = false;
  clearTimeout(toastT); toastT = window.setTimeout(() => (el.hidden = true), ms);
}

/** reflect Q / W state on the toolbar buttons */
export function setActionState(which: 'roll' | 'lift', on: boolean) {
  document.querySelector(which === 'roll' ? '#btn-roll' : '#btn-lift')!.setAttribute('aria-pressed', String(on));
}

export function initUI(actions: { photo(): void; mute(): void; rollDown(): void; rollUp(): void; lift(): void }) {
  // on-screen Q / W: hold to roll with a mouse, tap to toggle on touch (walk by double-tapping meanwhile)
  const roll = $('#btn-roll');
  roll.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (isTouch || e.pointerType === 'touch') { if (roll.getAttribute('aria-pressed') === 'true') actions.rollUp(); else actions.rollDown(); return; }
    actions.rollDown();
    const up = () => { actions.rollUp(); removeEventListener('pointerup', up); };
    addEventListener('pointerup', up);
  });
  $('#btn-lift').addEventListener('click', () => actions.lift());
  document.querySelectorAll<HTMLButtonElement>('#tools button[data-tool]').forEach(b => b.addEventListener('click', () => { setTool(b.dataset.tool as Tool); canvas.focus(); }));
  document.querySelectorAll<HTMLButtonElement>('#tray button[data-deco]').forEach(b => b.addEventListener('click', () => { setDeco(b.dataset.deco as DecoKind); canvas.focus(); }));
  document.querySelectorAll<HTMLButtonElement>('#tray .swatches button').forEach(b => b.addEventListener('click', () => setColor(+b.dataset.color!)));
  $('#btn-photo').addEventListener('click', actions.photo);
  $('#btn-sound').addEventListener('click', actions.mute);
  const TOOLS: Record<string, Tool> = { '1': 'look', '2': 'attach', '3': 'deco', '4': 'erase' };
  const DECOS: Record<string, DecoKind> = { z: 'stone', x: 'stick', c: 'carrot', v: 'button', b: 'hat', n: 'bucket', h: 'scarf' };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (TOOLS[k]) setTool(TOOLS[k]);
    else if (DECOS[k]) setDeco(DECOS[k]);
    else if (k === 'p') actions.photo();
    else if (k === 'm') actions.mute();
  });
  setDeco('stone', true); setTool('look'); setColor(0);
}
