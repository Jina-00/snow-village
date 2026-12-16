import * as THREE from 'three';
import { camera } from './scene';
import { state, type ItemData } from './state';
import { subtree } from './items';
import { canEdit } from './persist';
import { creatorName } from './net';
import { player } from './player';
import { isTouch } from './util';
import { isRoot } from './snowman';
import { updateOutline } from './hover';
import { openCard } from './card';
/**
 * Snowman labels from the glass UI (design-system/, src/ds/glass.css):
 *  - NameTag (.sv-tag): a flat translucent pill over the snowman, shown when you come within 6 m
 *    (hidden again past 7 m so it doesn't flicker at the edge); a lamp dot if it holds a message,
 *    a "나" chip if it's mine. My own snowman without a name shows no tag, only a small
 *    "[E] 카드 쓰기" hint within 3.5 m; once named, it shows the tag and no hint;
 *  - SpeechBubble (.sv-glass.sv-bubble) + reveal: within 3.5 m (out again at 4.5 m) its message rises
 *    with a puff of flakes (motion in src/ds/bundle.css) — only for the nearest snowman, one at a time.
 * The hover outline lives in hover.ts, the card in card.ts, and which balls form a snowman in snowman.ts.
 */
const D = { tagIn: 6, tagOut: 7, nearIn: 3.5, nearOut: 4.5 }; // metres from the snowman's surface
const NAME_SHOW = 12;                                          // name characters before an ellipsis
interface Group {
  root: string; d: ItemData; top: number; balls: number; key: string;
  pin: HTMLDivElement; anchor: HTMLDivElement; reveal: HTMLDivElement; tag: HTMLSpanElement; hint: HTMLSpanElement | null;
  mine: boolean; tagShown: boolean; near: boolean; hintShown: boolean;
  dist: number; px: number; py: number; shown: boolean; sweep: number;
}
const groups = new Map<string, Group>();
const layer = document.querySelector('#labels') as HTMLElement;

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
  t.title = d.name ? `${d.name} · ${mine ? '내 눈사람' : creatorName(d.by) + '의 눈사람'}` : (mine ? '내 눈사람' : '');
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

/** the bubble and flakes are heavy (glass blur, 24 animated layers): only the nearest snowman holds them */
function mountReveal(g: Group) {
  if (g.sweep) { clearTimeout(g.sweep); g.sweep = 0; }
  if (!g.d.msg || g.reveal.firstChild) return;
  g.reveal.append(speechBubble(g.d, g.mine));
  g.anchor.append(mk('span', 'snv-puff'), burst(seedOf(g.root)));
}
function unmountReveal(g: Group) {
  g.sweep = window.setTimeout(() => {
    g.sweep = 0; g.reveal.textContent = '';
    g.anchor.querySelectorAll('.snv-puff,.snv-burst').forEach(n => n.remove());
  }, 900); // after the fade-out
}

/** (re)build one snowman's anchor: [reveal > bubble] [tag] [puff] [flakes] */
function fill(g: Group) {
  const mine = g.mine;
  if (g.sweep) { clearTimeout(g.sweep); g.sweep = 0; }
  g.anchor.textContent = '';
  g.reveal = mk('div', 'snv-reveal');
  g.tag = nameTag(g.d, mine);
  const row = mk('div', 'label-row'); row.append(g.tag);
  g.hint = null;
  if (mine && !g.d.name) {
    // my snowman with no name yet: no tag, only the "write its card" hint
    g.tag.style.display = 'none';
    g.hint = cardHint(); row.append(g.hint);
    g.hint.addEventListener('click', () => openCard(g.root));
  } else if (mine) {
    // already named: the tag alone (click it, or E beside it, to edit the card)
    g.tag.addEventListener('click', () => openCard(g.root));
  } else g.tag.classList.add('is-static'); // someone else's tag is only a label: taps go through to the snow
  g.anchor.append(g.reveal, row);
  g.tagShown = false; g.near = false; g.hintShown = false; g.anchor.classList.remove('is-near');
}

export function rebuildTags() {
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
      pin.style.cssText = 'left:0;top:0;display:none'; pin.append(anchor); layer.append(pin);
      g = { root: id, d: it.d, top: 0, balls: 0, key: '', pin, anchor, reveal: mk('div'), tag: mk('span'), hint: null, mine, tagShown: false, near: false, hintShown: false, dist: Infinity, px: NaN, py: NaN, shown: false, sweep: 0 };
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
function toScreen(x: number, y: number, z: number, loose = false) {
  v.set(x, y, z).project(camera);
  if (v.z > 1) return null;
  if (!loose && (Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1)) return null;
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
    g.dist = d;
    if (g.d.msg && d < (g.near ? D.nearOut : D.nearIn) && d < nd) { nd = d; nearest = g; }
    if (g.mine && d < (g === mineNear ? D.nearOut : D.nearIn) && d < md) { md = d; mine = g; }
  });
  mineNear = mine;
  groups.forEach(g => {
    const d = g.dist;
    const tagOn = g.tagShown ? d < D.tagOut : d < D.tagIn;
    if (tagOn !== g.tagShown) { g.tagShown = tagOn; g.tag.classList.toggle('is-hidden', !tagOn); }
    const hintOn = !!g.hint && g === mineNear;
    if (hintOn !== g.hintShown) { g.hintShown = hintOn; g.hint!.classList.toggle('is-hidden', !hintOn); }
    const nearOn = g === nearest;
    if (nearOn !== g.near) {
      g.near = nearOn;
      if (nearOn) mountReveal(g); else unmountReveal(g);
      g.anchor.classList.toggle('is-near', nearOn);
      g.pin.style.zIndex = nearOn ? '1' : ''; // the message bubble stays above other snowmen's name tags
    }
    // far away and faded out: take it out of layout entirely; move by transform (no layout) and only on change
    // the one showing its message is kept fully on screen (a tall snowman's top may be off the edge up close)
    const p = d < D.tagOut + 1 ? toScreen(g.d.x, g.top + 0.35, g.d.z, g.near) : null;
    if (!p) { if (g.shown) { g.shown = false; g.pin.style.display = 'none'; } return; }
    if (!g.shown) { g.shown = true; g.pin.style.display = ''; }
    let px = p.left, py = p.top;
    if (g.near) {
      const w = g.pin.offsetWidth / 2 + 8, h = g.pin.offsetHeight + 8;
      px = Math.min(Math.max(px, w), Math.max(w, innerWidth - w));
      py = Math.min(Math.max(py, h), Math.max(h, innerHeight - 8));
    }
    const x = Math.round(px), y = Math.round(py);
    if (x !== g.px || y !== g.py) { g.px = x; g.py = y; g.pin.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
  });
  updateOutline();
}

/** my own snowman nearest the walker (within a few steps), for E: the same one updateTags picked */
export function nearestMineSnowman(): string | null {
  if (mineNear && groups.get(mineNear.root) === mineNear) return mineNear.root;
  let best: string | null = null, bd = D.nearIn;
  state.items.forEach((it, id) => {
    if (it.d.kind !== 'ball' || !canEdit(it.d)) return;
    const d = Math.hypot(it.d.x - player.pos.x, it.d.z - player.pos.z) - it.d.r!;
    if (d < bd && isRoot(id, it.d)) { bd = d; best = id; }
  });
  return best;
}

export function initTags() { setInterval(rebuildTags, 400); rebuildTags(); }
