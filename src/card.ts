import { h, render } from 'preact';
import { state, type ItemData } from './state';
import { writeItem, NAME_MAX, MSG_MAX } from './items';
import { canEdit } from './persist';
import { clearKeys, endRoll } from './player';
import { toast } from './ui';
import { sfx } from './audio';
import { rootOf } from './snowman';
import { hoverSnowman } from './hover';
import { rebuildTags, nearestMineSnowman } from './snowtags';
import { CardDialog } from './ui/CardDialog';
import { cardFor } from './ui/signals';

/** The card: only my own snowman has one (design-system CardDialog, src/ui/CardDialog.tsx). Click it, or press E beside it. */
let root: HTMLElement;
let openedAt = 0; // when the card last opened (performance.now), to ignore a tap's trailing click
const isOpen = () => cardFor.value != null;

export function closeCard() {
  if (!isOpen()) return;
  cardFor.value = null; document.body.classList.remove('card-open'); trapFocus(false);
  (document.querySelector('#c') as HTMLElement).focus();
}
/** modal focus: the page behind the card goes inert (no focus, no clicks) while it is open */
function trapFocus(on: boolean) {
  for (const n of document.body.children) if (n !== root) (n as HTMLElement).inert = on;
}
/** Tab / Shift+Tab cycle inside the card (inert alone would let focus leave to the browser chrome) */
function cycleTab(e: KeyboardEvent) {
  const panel = root.querySelector<HTMLElement>('.sv-card')!;
  const f = [...panel.querySelectorAll<HTMLElement>('button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])')].filter(n => !n.matches(':disabled'));
  const a = document.activeElement, first = f[0], last = f[f.length - 1];
  if (!first) { e.preventDefault(); return; }
  if (!panel.contains(a) || a === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
}
/** a tap opens the card on pointerup, and the browser then sends a click to the same spot, which is now the
 *  scrim: ignore clicks that land right after opening, or the card would close again at once on phones */
export function onScrimClick() { if (performance.now() - openedAt > 500) closeCard(); }

export function openCard(rootId: string) {
  const it = state.items.get(rootId); if (!it || !canEdit(it.d)) return; // only my own snowman has a card
  openedAt = performance.now();
  hoverSnowman(null); clearKeys(); endRoll();
  cardFor.value = rootId;
  document.body.classList.add('card-open'); trapFocus(true);
}

/** the card's save: re-checks ownership, trims and caps what was typed */
export function saveCard(rootId: string, rawName: string, rawMsg: string) {
  const cur = state.items.get(rootId); if (!cur || !canEdit(cur.d)) { closeCard(); return; }
  const next: ItemData = { ...cur.d };
  const n = rawName.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX), m = rawMsg.trim().slice(0, MSG_MAX);
  if (n) next.name = n; else delete next.name;
  if (m) next.msg = m; else delete next.msg;
  writeItem(rootId, next); sfx.pop();
  toast(n ? `‘${n}’ 이름으로 저장했어요.` : '저장했어요.', 1600);
  rebuildTags(); closeCard();
}

export function initCard() {
  root = document.createElement('div'); root.id = 'card-root'; document.body.append(root);
  render(h(CardDialog, {}), root);
  // while the card is open nothing else hears the keyboard: no walking, no shortcuts
  addEventListener('keydown', e => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); closeCard(); }
    else if (e.key === 'Tab') cycleTab(e);
    e.stopImmediatePropagation();
  }, true);
  addEventListener('keyup', e => { if (isOpen()) e.stopImmediatePropagation(); }, true);
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'e' && e.key !== 'ㄷ') return;
    if (e.repeat || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest('input, textarea')) return;
    const id = nearestMineSnowman();
    if (id) openCard(id); else toast('내 눈사람 옆에서 E를 누르면 카드를 쓸 수 있어요.');
  });
}

/** a click on the scene in the default state: open my snowman's card; someone else's snowman does nothing */
export function clickSnowman(id: string | null) {
  const root = id ? rootOf(id) : null;
  if (!root || !canEdit(state.items.get(root)?.d)) return false; // someone else's snowman: nothing happens
  openCard(root); return true;
}
