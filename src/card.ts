import { state, type ItemData } from './state';
import { writeItem, NAME_MAX, MSG_MAX } from './items';
import { canEdit } from './persist';
import { clearKeys, endRoll } from './player';
import { toast } from './ui';
import { sfx } from './audio';
import { rootOf } from './snowman';
import { hoverSnowman } from './hover';
import { rebuildTags, nearestMineSnowman } from './snowtags';

/** The card: only my own snowman has one (design-system CardDialog). Click it, or press E beside it. */
const card = document.createElement('div');
card.id = 'snowcard'; card.hidden = true;
const scrim = document.createElement('div'); scrim.className = 'sv-scrim';
const panel = document.createElement('div'); panel.className = 'sv-glass sv-card';
panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'sc-title');
card.append(scrim, panel); document.body.append(card);
let openedAt = 0; // when the card last opened (performance.now), to ignore a tap's trailing click

function el(tag: string, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElement {
  const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e;
}
const svg = (d: string) => `<svg class="sv-ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
function closeCard() {
  if (card.hidden) return;
  card.hidden = true; document.body.classList.remove('card-open'); trapFocus(false);
  (document.querySelector('#c') as HTMLElement).focus();
}
/** modal focus: the page behind the card goes inert (no focus, no clicks) while it is open */
function trapFocus(on: boolean) {
  for (const n of document.body.children) if (n !== card) (n as HTMLElement).inert = on;
}
/** Tab / Shift+Tab cycle inside the card (inert alone would let focus leave to the browser chrome) */
function cycleTab(e: KeyboardEvent) {
  const f = [...panel.querySelectorAll<HTMLElement>('button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])')].filter(n => !n.matches(':disabled'));
  const a = document.activeElement, first = f[0], last = f[f.length - 1];
  if (!first) { e.preventDefault(); return; }
  if (!panel.contains(a) || a === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
}

export function openCard(rootId: string) {
  const it = state.items.get(rootId); if (!it || !canEdit(it.d)) return; // only my own snowman has a card
  openedAt = performance.now();
  hoverSnowman(null); clearKeys(); endRoll();
  const d = it.d;
  panel.textContent = '';
  const close = el('button', { className: 'sv-close', type: 'button', title: '닫기 (Esc)' }) as HTMLButtonElement;
  close.innerHTML = svg('M6 6l12 12M18 6 6 18'); close.setAttribute('aria-label', '닫기 (Esc)'); close.addEventListener('click', closeCard);
  const name = el('input', { id: 'sc-name', className: 'sv-field', maxLength: NAME_MAX, value: d.name || '', placeholder: '예: 눈돌이', autocomplete: 'off' }) as HTMLInputElement;
  const msg = el('textarea', { id: 'sc-msg', className: 'sv-field', maxLength: MSG_MAX, value: d.msg || '', placeholder: '다가오는 사람에게 말풍선으로 보여 줄 말' }) as HTMLTextAreaElement;
  const count = el('span', { className: 'sv-count' });
  const upd = () => (count.textContent = `${msg.value.length}/${MSG_MAX}`); upd(); msg.addEventListener('input', upd);
  const form = el('form', { className: 'card-form' },
    el('div', { className: 'card-head' }, el('h2', { id: 'sc-title', textContent: '내 눈사람 카드' }), close),
    el('div', {}, el('label', { className: 'sv-label', htmlFor: 'sc-name', textContent: '이름' }), name),
    el('div', {}, el('label', { className: 'sv-label', htmlFor: 'sc-msg', textContent: '남길 메시지' }), msg, count),
    el('div', { className: 'card-foot' },
      el('p', { className: 'sv-fine', textContent: '이 눈사람에 다가오는 사람은 누구나 볼 수 있어요. 비밀번호나 개인정보는 쓰지 마세요.' }),
      el('button', { className: 'sv-save', type: 'submit', textContent: '저장' })));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const cur = state.items.get(rootId); if (!cur || !canEdit(cur.d)) { closeCard(); return; }
    const next: ItemData = { ...cur.d };
    const n = name.value.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX), m = msg.value.trim().slice(0, MSG_MAX);
    if (n) next.name = n; else delete next.name;
    if (m) next.msg = m; else delete next.msg;
    writeItem(rootId, next); sfx.pop();
    toast(n ? `‘${n}’ 이름으로 저장했어요.` : '저장했어요.', 1600);
    rebuildTags(); closeCard();
  });
  panel.append(form);
  card.hidden = false; document.body.classList.add('card-open'); trapFocus(true);
  setTimeout(() => name.focus(), 0);
}

export function initCard() {
  // a tap opens the card on pointerup, and the browser then sends a click to the same spot, which is now the
  // scrim: ignore clicks that land right after opening, or the card would close again at once on phones
  scrim.addEventListener('click', () => { if (performance.now() - openedAt > 500) closeCard(); });
  // while the card is open nothing else hears the keyboard: no walking, no shortcuts
  addEventListener('keydown', e => {
    if (card.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeCard(); }
    else if (e.key === 'Tab') cycleTab(e);
    e.stopImmediatePropagation();
  }, true);
  addEventListener('keyup', e => { if (!card.hidden) e.stopImmediatePropagation(); }, true);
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
