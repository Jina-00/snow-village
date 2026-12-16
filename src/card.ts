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
import { trapFocus, cycleTab } from './modal';
import { CardDialog } from './ui/CardDialog';
import { cardFor, feedbackOpen } from './ui/signals';
import { track } from './track';

/** The card: only my own snowman has one (design-system CardDialog, src/ui/CardDialog.tsx). Click it, or press E beside it. */
let root: HTMLElement;
let openedAt = 0; // when the card last opened (performance.now), to ignore a tap's trailing click
const isOpen = () => cardFor.value != null;

export function closeCard() {
  if (!isOpen()) return;
  cardFor.value = null; document.body.classList.remove('card-open'); trapFocus(root, false);
  (document.querySelector('#c') as HTMLElement).focus();
}
/** a tap opens the card on pointerup, and the browser then sends a click to the same spot, which is now the
 *  scrim: ignore clicks that land right after opening, or the card would close again at once on phones */
export function onScrimClick() { if (performance.now() - openedAt > 500) closeCard(); }

export function openCard(rootId: string) {
  const it = state.items.get(rootId); if (!it || !canEdit(it.d)) return; // only my own snowman has a card
  if (feedbackOpen.value) return; // one card at a time
  openedAt = performance.now();
  hoverSnowman(null); clearKeys(); endRoll();
  cardFor.value = rootId;
  // only my own snowman has a card today, so is_mine is always true
  track('snowman_card_opened', { is_mine: true, has_name: !!it.d.name, has_message: !!it.d.msg });
  document.body.classList.add('card-open'); trapFocus(root, true);
}

/** the card's save: re-checks ownership, trims and caps what was typed */
export function saveCard(rootId: string, rawName: string, rawMsg: string) {
  const cur = state.items.get(rootId); if (!cur || !canEdit(cur.d)) { closeCard(); return; }
  const next: ItemData = { ...cur.d };
  const n = rawName.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX), m = rawMsg.trim().slice(0, MSG_MAX);
  if (n) next.name = n; else delete next.name;
  if (m) next.msg = m; else delete next.msg;
  writeItem(rootId, next); sfx.pop();
  track('snowman_card_saved', { has_name: !!n, name_length: n.length, message_length: m.length });
  toast(n ? `‘${n}’ 이름으로 저장했어!` : '저장했어!', 1600);
  rebuildTags(); closeCard();
}

export function initCard() {
  root = document.createElement('div'); root.id = 'card-root'; document.body.append(root);
  render(h(CardDialog, {}), root);
  // while the card is open nothing else hears the keyboard: no walking, no shortcuts
  addEventListener('keydown', e => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); closeCard(); }
    else if (e.key === 'Tab') cycleTab(root.querySelector<HTMLElement>('.sv-card')!, e);
    e.stopImmediatePropagation();
  }, true);
  addEventListener('keyup', e => { if (isOpen()) e.stopImmediatePropagation(); }, true);
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'e' && e.key !== 'ㄷ') return;
    if (e.repeat || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest('input, textarea')) return;
    const id = nearestMineSnowman();
    if (id) openCard(id); else toast('내 눈사람 옆에서 E를 누르면 카드를 쓸 수 있어.');
  });
}

/** a click on the scene in the default state: open my snowman's card; someone else's snowman does nothing */
export function clickSnowman(id: string | null) {
  const root = id ? rootOf(id) : null;
  if (!root || !canEdit(state.items.get(root)?.d)) return false; // someone else's snowman: nothing happens
  openCard(root); return true;
}
