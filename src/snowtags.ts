import * as THREE from 'three';
import { camera, scene } from './scene';
import { state, type ItemData } from './state';
import { subtree, writeItem, ballGeo, NAME_MAX, MSG_MAX } from './items';
import { canEdit } from './persist';
import { creatorName } from './net';
import { player, clearKeys, endRoll } from './player';
import { toast } from './ui';
import { sfx } from './audio';
import { isTouch } from './util';

/**
 * Snowman labels from the glass UI (design-system/, src/ds/glass.css):
 *  - NameTag (.sv-tag): a flat translucent pill over the snowman, shown when you come within 6 m
 *    (hidden again past 7 m so it doesn't flicker at the edge); a lamp dot if it holds a message,
 *    a "나" chip if it's mine. My own snowman without a name shows no tag, only a small
 *    "[E] 카드 쓰기" hint within 3.5 m; once named, it shows the tag and no hint;
 *  - SpeechBubble (.sv-glass.sv-bubble) + reveal: within 3.5 m (out again at 4.5 m) its message rises
 *    with a puff of flakes (motion in src/ds/bundle.css) — only for the nearest snowman, one at a time.
 * Hovering any snowman outlines it with a tip. Clicking one opens its card (someone else's is read only).
 */
const D = { tagIn: 6, tagOut: 7, nearIn: 3.5, nearOut: 4.5 }; // metres from the snowman's surface
const NAME_SHOW = 12;                                          // name characters before an ellipsis
interface Group {
  root: string; d: ItemData; top: number; balls: number; key: string;
  pin: HTMLDivElement; anchor: HTMLDivElement; reveal: HTMLDivElement; tag: HTMLSpanElement; hint: HTMLSpanElement | null;
  mine: boolean; tagShown: boolean; near: boolean; hintShown: boolean;
}
const groups = new Map<string, Group>();
const layer = document.querySelector('#labels') as HTMLElement;

/** the ball `id` rests on (highest ball in its column below it), if any */
function ballBelow(id: string): string | null {
  const b = state.items.get(id)!.d; let best: string | null = null, by = -Infinity;
  state.items.forEach((it, k) => {
    const o = it.d; if (k === id || o.kind !== 'ball' || o.y >= b.y) return;
    if (Math.hypot(o.x - b.x, o.z - b.z) < o.r! * 0.9 && o.y > by) { best = k; by = o.y; }
  });
  return best;
}
/** a ball nothing else holds up: not attached to another ball and not resting on one */
function isRoot(id: string, d: ItemData) {
  if (d.on && state.items.get(d.on)?.d.kind === 'ball') return false;
  return !ballBelow(id);
}
/** the bottom ball of whatever snowman a piece (ball or decoration) belongs to */
export function rootOf(id: string): string | null {
  let cur = id, d = state.items.get(cur)?.d; if (!d) return null;
  if (d.kind !== 'ball') { if (!d.on || !state.items.has(d.on)) return null; cur = d.on; }
  for (let i = 0; i < 16; i++) {
    const b = state.items.get(cur)!.d;
    const next = b.on && state.items.get(b.on)?.d.kind === 'ball' ? b.on : ballBelow(cur);
    if (!next) break; cur = next;
  }
  return cur;
}
const clip = (s: string) => (s.length > NAME_SHOW ? s.slice(0, NAME_SHOW) + '…' : s);

function mk<K extends 'div' | 'span' | 'p' | 'b' | 'i'>(tag: K, cls?: string, text?: string) {
  const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n;
}
/** NameTag: optional lamp dot (message), the name, a "나" chip when it's mine */
function nameTag(d: ItemData, mine: boolean) {
  const t = mk('span', 'sv-tag is-hidden');
  if (d.msg) { const dot = mk('span', 'sv-lamp'); dot.setAttribute('aria-label', '메시지 있음'); t.append(dot); }
  if (d.name) t.append(document.createTextNode(clip(d.name)));
  if (mine) t.append(mk('span', 'sv-me', '나'));
  t.title = d.name ? `${d.name} · ${mine ? '내 눈사람' : creatorName(d.by) + '님의 눈사람'}` : (mine ? '내 눈사람' : '');
  return t;
}
/** the "write its card" hint beside my own snowman's tag */
function cardHint() {
  const h = mk('span', 'sv-hint is-hidden');
  if (isTouch) h.textContent = '탭해서 카드 쓰기';
  else { h.append(mk('span', 'sv-kbd', 'E'), document.createTextNode('카드 쓰기')); }
  return h;
}
/** SpeechBubble: author line, the message (text only: it may be someone else's), two glass dots for a tail */
function speechBubble(d: ItemData, mine: boolean) {
  const wrap = mk('div');
  const b = mk('div', 'sv-glass sv-bubble' + (mine ? ' mine' : ''));
  const cap = mk('div', 'cap');
  if (mine) cap.append(mk('span', 'sv-lamp'));
  cap.append(document.createTextNode(mine ? '나 · 내가 쓴 메시지' : `${creatorName(d.by)} · 남겨 둔 메시지`));
  b.append(cap, mk('p', 'body', d.msg || ''));
  const tail = mk('div', 'sv-tail' + (mine ? ' mine' : '')); tail.append(mk('i'), mk('i'));
  wrap.append(b, tail);
  return wrap;
}
/** the flakes that fly up when the bubble rises; same seed, same pattern for a given snowman */
function burst(seed: number) {
  const count = 24, spread = 100, lift = 48;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const wrap = mk('span', 'snv-burst');
  for (let i = 0; i < count; i++) {
    const t = (i / (count - 1)) * 2 - 1, crystal = i % 5 === 1;
    const f = mk('span', 'snv-flake' + (crystal ? ' snv-flake--star' : '') + (i % 3 === 2 ? ' snv-flake--ice' : ''));
    f.style.cssText = `--x:${Math.round(t * (spread * 0.7 + rnd() * spread * 0.6))}px;` +
      `--y:${Math.round(-(28 + (1 - Math.abs(t)) * lift + rnd() * 26))}px;` +
      `--s:${(crystal ? 0.7 + rnd() * 0.6 : 0.45 + rnd() * 0.9).toFixed(2)};` +
      `--d:${Math.round(rnd() * 200)}ms;--rot:${Math.round(rnd() * 200 - 100)}deg`;
    f.append(mk('i')); wrap.append(f);
  }
  return wrap;
}
const seedOf = (id: string) => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h || 1; };

/** (re)build one snowman's anchor: [reveal > bubble] [tag] [puff] [flakes] */
function fill(g: Group) {
  const mine = g.mine;
  g.anchor.textContent = '';
  g.reveal = mk('div', 'snv-reveal');
  if (g.d.msg) g.reveal.append(speechBubble(g.d, mine));
  g.tag = nameTag(g.d, mine);
  const row = mk('div', 'label-row'); row.append(g.tag);
  g.hint = null;
  if (mine && !g.d.name) {
    // my snowman with no name yet: no tag, only the "write its card" hint
    g.tag.style.display = 'none';
    g.hint = cardHint(); row.append(g.hint);
    g.hint.addEventListener('click', () => openCard(g.root));
  } else {
    // a named tag opens the card: mine to edit (or E beside it), someone else's to read
    g.tag.addEventListener('click', () => openCard(g.root));
  }
  g.anchor.append(g.reveal, row);
  if (g.d.msg) g.anchor.append(mk('span', 'snv-puff'), burst(seedOf(g.root)));
  g.tagShown = false; g.near = false; g.hintShown = false; g.anchor.classList.remove('is-near');
}

function rebuild() {
  const seen = new Set<string>();
  state.items.forEach((it, id) => {
    if (it.d.kind !== 'ball' || !isRoot(id, it.d)) return;
    const mine = canEdit(it.d);
    if (!it.d.name && !it.d.msg && !mine) return; // nothing to show on someone else's: no tag
    const sub = subtree(id).map(k => state.items.get(k)!.d).filter(o => o.kind === 'ball');
    seen.add(id);
    let g = groups.get(id);
    if (!g) {
      const pin = mk('div', 'snv-pin'), anchor = mk('div', 'snv-anchor');
      pin.append(anchor); layer.append(pin);
      g = { root: id, d: it.d, top: 0, balls: 0, key: '', pin, anchor, reveal: mk('div'), tag: mk('span'), hint: null, mine, tagShown: false, near: false, hintShown: false };
      groups.set(id, g);
    }
    g.d = it.d; g.balls = sub.length; g.top = Math.max(...sub.map(o => o.y + o.r!));
    g.mine = mine;
    const key = [it.d.name, it.d.msg, it.d.by, creatorName(it.d.by), mine].join('|');
    if (key !== g.key) { g.key = key; fill(g); }
  });
  groups.forEach((g, id) => { if (!seen.has(id)) { g.pin.remove(); groups.delete(id); } });
}

const v = new THREE.Vector3();
/** project a world point to the page; null when behind the camera or off screen */
function toScreen(x: number, y: number, z: number) {
  v.set(x, y, z).project(camera);
  if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) return null;
  return { left: (v.x + 1) / 2 * innerWidth, top: (1 - v.y) / 2 * innerHeight };
}
/** my snowman E would open right now: the nearest of mine within reach (kept by updateTags) */
let mineNear: Group | null = null;
export function updateTags() {
  // only the nearest snowman with a message may reveal it (with hysteresis so it doesn't flicker)
  let nearest: Group | null = null, nd = Infinity;
  // likewise only the nearest of my own snowmen gets the card hint, so E has one clear target
  let mine: Group | null = null, md = Infinity;
  groups.forEach(g => {
    const d = Math.hypot(g.d.x - player.pos.x, g.d.z - player.pos.z) - g.d.r!;
    (g as Group & { dist: number }).dist = d;
    if (g.d.msg && d < (g.near ? D.nearOut : D.nearIn) && d < nd) { nd = d; nearest = g; }
    if (g.mine && d < (g === mineNear ? D.nearOut : D.nearIn) && d < md) { md = d; mine = g; }
  });
  mineNear = mine;
  groups.forEach(g => {
    const d = (g as Group & { dist: number }).dist;
    const tagOn = g.tagShown ? d < D.tagOut : d < D.tagIn;
    if (tagOn !== g.tagShown) { g.tagShown = tagOn; g.tag.classList.toggle('is-hidden', !tagOn); }
    const hintOn = !!g.hint && g === mineNear;
    if (hintOn !== g.hintShown) { g.hintShown = hintOn; g.hint!.classList.toggle('is-hidden', !hintOn); }
    const nearOn = g === nearest;
    if (nearOn !== g.near) { g.near = nearOn; g.anchor.classList.toggle('is-near', nearOn); }
    // far away and fully faded: take it out of layout entirely
    const p = d < D.tagOut + 2 ? toScreen(g.d.x, g.top + 0.35, g.d.z) : null;
    g.pin.style.display = p ? '' : 'none';
    if (p) { g.pin.style.left = p.left + 'px'; g.pin.style.top = p.top + 'px'; }
  });
  updateOutline();
}

/* ---------- hover: outline the snowman under the pointer and say whose it is ---------- */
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
function updateOutline() {
  for (const m of outline.children) {
    const src = m.userData.src as THREE.Object3D;
    if (!src.parent) { hoverSnowman(null); return; } // removed meanwhile
    m.position.copy(src.position); m.quaternion.copy(src.quaternion); m.scale.copy(src.scale).multiplyScalar(1.06);
  }
}

/* ---------- the card (design-system CardDialog): mine to edit, someone else's to read ---------- */
const card = document.createElement('div');
card.id = 'snowcard'; card.hidden = true;
const scrim = document.createElement('div'); scrim.className = 'sv-scrim';
const panel = document.createElement('div'); panel.className = 'sv-glass sv-card';
panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'sc-title');
card.append(scrim, panel); document.body.append(card);
let openId: string | null = null;

function el(tag: string, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElement {
  const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e;
}
const svg = (d: string) => `<svg class="sv-ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
function closeCard() {
  if (card.hidden) return;
  card.hidden = true; openId = null; document.body.classList.remove('card-open'); trapFocus(false);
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
  const it = state.items.get(rootId); if (!it) return;
  hoverSnowman(null); clearKeys(); endRoll();
  openId = rootId;
  const d = it.d;
  panel.textContent = '';
  const close = el('button', { className: 'sv-close', type: 'button', title: '닫기 (Esc)' }) as HTMLButtonElement;
  close.innerHTML = svg('M6 6l12 12M18 6 6 18'); close.setAttribute('aria-label', '닫기 (Esc)'); close.addEventListener('click', closeCard);
  if (!canEdit(d)) {
    // someone else's snowman: read only, no fields and no save. Remote text goes in as text, clipped.
    const nm = typeof d.name === 'string' ? d.name.slice(0, NAME_MAX) : '';
    const ms = typeof d.msg === 'string' ? d.msg.slice(0, MSG_MAX) : '';
    panel.append(el('div', { className: 'card-form' },
      el('div', { className: 'card-head' }, el('h2', { id: 'sc-title', textContent: nm || '이름 없는 눈사람' }), close),
      el('p', { className: 'sv-fine', textContent: `만든 사람 · ${creatorName(d.by).slice(0, 64)}` }),
      ms ? el('div', {}, el('p', { className: 'sv-label', textContent: '남겨 둔 메시지' }), el('p', { className: 'sv-field card-read', textContent: ms }))
        : el('p', { className: 'sv-fine', textContent: '남겨 둔 메시지가 없어요.' }),
      el('p', { className: 'sv-fine', textContent: '다른 사람이 만든 눈사람은 바꿀 수 없어요.' })));
    card.hidden = false; document.body.classList.add('card-open'); trapFocus(true);
    setTimeout(() => close.focus(), 0);
    return;
  }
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
    rebuild(); closeCard();
  });
  panel.append(form);
  card.hidden = false; document.body.classList.add('card-open'); trapFocus(true);
  setTimeout(() => name.focus(), 0);
}

/** my own snowman nearest the walker (within a few steps), for E: the same one updateTags picked */
function nearestMine(): string | null {
  if (mineNear && groups.get(mineNear.root) === mineNear) return mineNear.root;
  let best: string | null = null, bd = D.nearIn;
  state.items.forEach((it, id) => {
    if (it.d.kind !== 'ball' || !canEdit(it.d)) return;
    const d = Math.hypot(it.d.x - player.pos.x, it.d.z - player.pos.z) - it.d.r!;
    if (d < bd && isRoot(id, it.d)) { bd = d; best = id; }
  });
  return best;
}

export function initTags() {
  setInterval(rebuild, 400); rebuild();
  scrim.addEventListener('click', closeCard);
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
    const id = nearestMine();
    if (id) openCard(id); else toast('내 눈사람 옆에서 E를 누르면 카드를 쓸 수 있어요.');
  });
}
export const cardOpenFor = () => openId;

/** a click on the scene in the default state: open the card of the snowman clicked (read only if not mine) */
export function clickSnowman(id: string | null) {
  const root = id ? rootOf(id) : null;
  if (!root) return false;
  openCard(root); return true;
}
