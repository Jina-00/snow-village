import { h, render } from 'preact';
import { canvas } from './scene';
import { state, type DecoKind, type Tool } from './state';
import { $ } from './util';
import { hideGhost } from './items';
import { App, type UIActions } from './ui/App';
import * as ui from './ui/signals';

/**
 * The screen UI's entry points for the rest of the game. The markup is Preact (src/ui/), mounted once
 * into #app; these functions only write state and signals, and the components follow.
 */
const DECO_NAMES: Record<DecoKind, string> = { stone: '돌멩이', stick: '나뭇가지', carrot: '당근 코', button: '단추', hat: '모자', bucket: '양동이', scarf: '목도리' };

export function setTool(t: Tool) {
  state.tool = t; ui.tool.value = t;
  hideGhost(); resetCursor();
}
/** the same tool button again (or Esc) goes back to the default state */
export function toggleTool(t: Exclude<Tool, 'none'>) { setTool(state.tool === t ? 'none' : t); }
export function setDeco(k: DecoKind, quiet = false) {
  state.deco = k; ui.deco.value = k;
  if (quiet) return;
  setTool('deco');
  toast(`${DECO_NAMES[k]}를 골랐어!`, 1200);
}
export function setColor(i: number) {
  state.color = i; ui.color.value = i;
  hideGhost();
}
export function resetCursor() {
  canvas.style.cursor = state.tool === 'erase' ? 'pointer' : state.tool === 'deco' ? 'crosshair' : '';
}
export function updateCount() { ui.count.value = state.items.size; }
let toastT = 0;
export function toast(t: string, ms = 3200) {
  ui.toastText.value = t; ui.toastShown.value = true;
  clearTimeout(toastT); toastT = window.setTimeout(() => (ui.toastShown.value = false), ms);
}

/** reflect Q (roll) on the touch roll button; lifting has no button any more */
export function setActionState(which: 'roll' | 'lift', on: boolean) {
  if (which === 'roll') ui.rolling.value = on;
}

/** dim the touch throw button while a throw cools down */
export function setThrowCooling(on: boolean) { ui.throwCooling.value = on; }

export function setGuide(open: boolean) { ui.guideOpen.value = open; }
export function closeGuide() { if (ui.guideOpen.value) setGuide(false); }

/** the top bar's 의견 보내기 button; feedback.ts plugs itself in once it is ready */
let showFeedback = () => {};
export function onOpenFeedback(f: () => void) { showFeedback = f; }
export function openFeedback() { showFeedback(); }

export function initUI(actions: UIActions) {
  render(h(App, { actions }), $('#app'));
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
