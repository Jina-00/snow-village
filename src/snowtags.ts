import * as THREE from 'three';
import { camera, scene } from './scene';
import { state, type ItemData } from './state';
import { subtree, writeItem, ballGeo, NAME_MAX, MSG_MAX } from './items';
import { canEdit } from './persist';
import { creatorName } from './net';
import { player } from './player';
import { toast } from './ui';
import { sfx } from './audio';

/**
 * Snowman labels from the 눈사람 마을 design system (src/ds/bundle.css, .snv-* classes):
 *  - NameTag: a cobalt glass tag with a snow cap over the snowman, shown when you come within 6 m
 *    (hidden again past 7 m so it doesn't flicker at the edge); a lamp dot if it hides a message,
 *    a "나" chip if it's mine;
 *  - SpeechBubble + ProximityReveal: within 3.5 m (out again at 4.5 m) its message rises as a snow
 *    bubble with a puff of flakes — only for the nearest snowman, one at a time.
 * Hovering any snowman outlines it with a tip; clicking it (or E beside it) opens its card.
 */
const D = { tagIn: 6, tagOut: 7, nearIn: 3.5, nearOut: 4.5 }; // metres from the snowman's surface
const NAME_SHOW = 12;                                          // name characters before an ellipsis
interface Group {
  root: string; d: ItemData; top: number; balls: number; key: string;
  pin: HTMLDivElement; anchor: HTMLDivElement; reveal: HTMLDivElement; tag: HTMLSpanElement;
  tagShown: boolean; near: boolean;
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
  const t = mk('span', 'snv-tag snv-tag--hidden');
  if (d.msg) { const dot = mk('span', 'snv-tag__dot'); dot.setAttribute('aria-label', '메시지 있음'); t.append(dot); }
  if (d.name) t.append(document.createTextNode(clip(d.name)));
  if (mine) t.append(mk('span', 'snv-tag__me', '나'));
  t.title = d.name ? `${d.name} · ${mine ? '내 눈사람' : creatorName(d.by) + '님의 눈사람'}` : '';
  return t;
}
/** SpeechBubble: author line, the message (text only: it may be someone else's), snowball tail */
function speechBubble(d: ItemData, mine: boolean) {
  const b = mk('div', 'snv-bubble' + (mine ? ' snv-bubble--mine' : ''));
  const meta = mk('p', 'snv-bubble__meta');
  meta.append(mk('b', undefined, mine ? '나' : creatorName(d.by)), mk('i'), document.createTextNode(mine ? '내가 쓴 메시지' : '남겨 둔 메시지'));
  b.append(meta, mk('p', 'snv-bubble__text', d.msg || ''), mk('span', 'snv-bubble__tail'));
  return b;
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
  const mine = g.d.by === state.uid || !g.d.by;
  g.anchor.textContent = '';
  g.reveal = mk('div', 'snv-reveal');
  if (g.d.msg) g.reveal.append(speechBubble(g.d, mine));
  g.tag = nameTag(g.d, mine);
  g.tag.addEventListener('click', () => openCard(g.root));
  g.anchor.append(g.reveal, g.tag);
  if (g.d.msg) g.anchor.append(mk('span', 'snv-puff'), burst(seedOf(g.root)));
  g.tagShown = false; g.near = false; g.anchor.classList.remove('is-near');
}

function rebuild() {
  const seen = new Set<string>();
  state.items.forEach((it, id) => {
    if (it.d.kind !== 'ball' || !isRoot(id, it.d)) return;
    if (!it.d.name && !it.d.msg) return; // nothing to show: no tag (the design system's rule)
    const sub = subtree(id).map(k => state.items.get(k)!.d).filter(o => o.kind === 'ball');
    seen.add(id);
    let g = groups.get(id);
    if (!g) {
      const pin = mk('div', 'snv-pin'), anchor = mk('div', 'snv-anchor');
      pin.append(anchor); layer.append(pin);
      g = { root: id, d: it.d, top: 0, balls: 0, key: '', pin, anchor, reveal: mk('div'), tag: mk('span'), tagShown: false, near: false };
      groups.set(id, g);
    }
    g.d = it.d; g.balls = sub.length; g.top = Math.max(...sub.map(o => o.y + o.r!));
    const key = [it.d.name, it.d.msg, it.d.by, creatorName(it.d.by)].join('|');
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
export function updateTags() {
  // only the nearest snowman with a message may reveal it (with hysteresis so it doesn't flicker)
  let nearest: Group | null = null, nd = Infinity;
  groups.forEach(g => {
    const d = Math.hypot(g.d.x - player.pos.x, g.d.z - player.pos.z) - g.d.r!;
    (g as Group & { dist: number }).dist = d;
    if (g.d.msg && d < (g.near ? D.nearOut : D.nearIn) && d < nd) { nd = d; nearest = g; }
  });
  groups.forEach(g => {
    const d = (g as Group & { dist: number }).dist;
    const tagOn = g.tagShown ? d < D.tagOut : d < D.tagIn;
    if (tagOn !== g.tagShown) { g.tagShown = tagOn; g.tag.classList.toggle('snv-tag--hidden', !tagOn); }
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
const tip = document.createElement('div'); tip.className = 'hovertip'; tip.hidden = true; document.body.append(tip);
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

/* ---------- the card ---------- */
const card = document.createElement('div');
card.id = 'snowcard'; card.className = 'panel'; card.hidden = true;
card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'false'); card.setAttribute('aria-labelledby', 'sc-title');
document.body.append(card);
let openId: string | null = null;

function el(tag: string, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElement {
  const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e;
}
function closeCard() { card.hidden = true; openId = null; (document.querySelector('#c') as HTMLElement).focus(); }

export function openCard(rootId: string) {
  const it = state.items.get(rootId); if (!it) return;
  hoverSnowman(null);
  openId = rootId;
  const d = it.d, mine = canEdit(d);
  card.textContent = '';
  const close = el('button', { className: 'sc-close', type: 'button', title: '닫기 (Esc)', textContent: '×' }) as HTMLButtonElement;
  close.setAttribute('aria-label', '닫기'); close.addEventListener('click', closeCard);
  card.append(close, el('h2', { id: 'sc-title', textContent: d.name || '이름 없는 눈사람' }),
    el('p', { className: 'sc-maker', textContent: d.by === state.uid || !d.by ? '내가 만든 눈사람' : `만든 사람 · ${creatorName(d.by)}` }));

  if (!mine) {
    if (d.msg) {
      const reveal = el('button', { className: 'sc-btn', type: 'button', textContent: '✉ 숨은 메시지 열어보기' });
      reveal.addEventListener('click', () => { reveal.replaceWith(el('blockquote', { className: 'sc-msg', textContent: d.msg })); sfx.chime(); });
      card.append(reveal);
    } else card.append(el('p', { className: 'sc-note', textContent: '숨겨진 메시지가 없어요.' }));
    card.append(el('p', { className: 'sc-note', textContent: '다른 사람이 만든 눈사람은 바꿀 수 없어요.' }));
  } else {
    const name = el('input', { id: 'sc-name', maxLength: NAME_MAX, value: d.name || '', placeholder: '예: 눈돌이', autocomplete: 'off' }) as HTMLInputElement;
    const msg = el('textarea', { id: 'sc-msg', maxLength: MSG_MAX, value: d.msg || '', rows: 3, placeholder: '눈사람에게 숨겨 둘 메시지. 다른 사람이 카드를 열면 볼 수 있어요.' }) as HTMLTextAreaElement;
    const count = el('small', { className: 'sc-count' });
    const upd = () => (count.textContent = `${msg.value.length}/${MSG_MAX}`); upd(); msg.addEventListener('input', upd);
    const save = el('button', { className: 'sc-btn primary', type: 'submit', textContent: '저장' });
    const form = el('form', {},
      el('label', { htmlFor: 'sc-name', textContent: '이름' }), name,
      el('label', { htmlFor: 'sc-msg', textContent: '숨은 메시지' }), msg, count,
      el('p', { className: 'sc-note', textContent: '이 카드를 여는 사람은 누구나 메시지를 볼 수 있어요. 비밀번호나 개인정보는 쓰지 마세요.' }),
      save);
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
    card.append(form);
    setTimeout(() => name.focus(), 0);
  }
  card.hidden = false;
}

/** the snowman nearest the walker (within a few steps), for E */
function nearestRoot(): string | null {
  let best: string | null = null, bd = 3.5;
  state.items.forEach((it, id) => {
    if (it.d.kind !== 'ball') return;
    const d = Math.hypot(it.d.x - player.pos.x, it.d.z - player.pos.z) - it.d.r!;
    if (d < bd && isRoot(id, it.d)) { bd = d; best = id; }
  });
  return best;
}

export function initTags() {
  setInterval(rebuild, 400); rebuild();
  card.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); closeCard(); } e.stopPropagation(); });
  card.addEventListener('keyup', e => e.stopPropagation());
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'e' && e.key !== 'ㄷ') return;
    if (e.repeat || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest('input, textarea')) return;
    if (!card.hidden) { closeCard(); return; }
    const id = nearestRoot();
    if (id) openCard(id); else toast('가까이에 눈사람이 없어요. 눈사람 옆에서 E를 눌러 보세요.');
  });
}
export const cardOpenFor = () => openId;

/** a click on the scene in look mode: open the card of the snowman clicked, if any */
export function clickSnowman(id: string | null) {
  const root = id ? rootOf(id) : null;
  if (!root) return false;
  openCard(root); return true;
}
