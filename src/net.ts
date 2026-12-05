import * as THREE from 'three';
import { scene, camera } from './scene';
import { mat } from './materials';
import { ballGeo, applyAdd, applyRemove } from './items';
import { state, COLORS, type Peer, type Db, type Room, type User } from './state';
import { $, hashStr, num } from './util';
import { heightAt, nearestPlaza, PLAY_HALF } from './world';
import { buildAvatar, animateAvatar, type Avatar } from './avatar';
import { Stepper } from './footprints';
import { trailDepthAt } from './trails';
import { Bubble, cleanSay } from './chat';
import { player, resendPosition } from './player';
import { toast } from './ui';
import { loadLocal } from './local';
import { ensureMe, saveMine, VILLAGE } from './persist';
import { drawTrail } from './trails';
import { supabaseRuntime } from './backend/supabase';
import { initAuth } from './auth';

/* ---------- live room: other villagers ---------- */
export function sendPresence(patch: Record<string, unknown>) {
  if (state.room) state.room.presence({ c: state.myColor, who: state.uid, ...patch }).catch(() => {});
}
const names = new Map<string, string>();
let peers: Peer[] = [];
interface Remote { av: Avatar; label: HTMLDivElement; tag: HTMLSpanElement; tagText: Text; tagShown: boolean; ghost: THREE.Mesh | null; c: string; pos: THREE.Vector3 | null; heading: number; steps: Stepper; lastRoll: number[] | null; seen: boolean; bubble: Bubble; lastSay: string }
const remote = new Map<string, Remote>();
const colorOf = (c: unknown) => (typeof c === 'string' && COLORS.includes(c) ? c : '#cfd8e6');
const nameOf = (p: Peer) => { const w = p.presence?.who; return (typeof w === 'string' && names.get(w)) || '이웃'; };

async function resolveNames() {
  if (!state.user) return;
  const ids = [...new Set(peers.map(p => p.presence?.who).filter((w): w is string => typeof w === 'string'))];
  if (!ids.length) return;
  try { const ps = await state.user.profiles(ids); ids.forEach(id => { const n = ps?.[id]?.name; if (n) names.set(id, n); }); } catch { /* names optional */ }
  renderChips();
}
/* PeoplePanel (design system): plain name pills, '나' a little brighter, the rest folded into +N */
function who(label: string, title: string, me = false) {
  const el = document.createElement('span'); el.className = 'who' + (me ? ' me' : '');
  const t = document.createElement('span'); t.textContent = label; el.append(t); // inner span so a squeezed name ends in …
  el.title = title; return el;
}
const SHOWN = () => (matchMedia('(max-width:560px)').matches ? 3 : 4);
// names were folded to fit the width at render time: fold again when the window changes size
let chipsTimer = 0;
addEventListener('resize', () => { clearTimeout(chipsTimer); chipsTimer = window.setTimeout(renderChips, 120); });
export function renderChips() {
  const box = $('#chips'); box.textContent = '';
  const seen = new Set<string>(), shown: HTMLElement[] = [];
  const list = peers.slice().sort((a, b) => Number(b.isMe && b.sameTab) - Number(a.isMe && a.sameTab));
  list.forEach(p => {
    const key = typeof p.presence?.who === 'string' ? p.presence.who : p.peer;
    if (seen.has(key)) return; seen.add(key);
    const me = p.isMe, n = me ? '나' : nameOf(p);
    const myName = (state.uid && names.get(state.uid)) || '';
    shown.push(who(n.length > 8 ? n.slice(0, 8) + '…' : n, me ? (myName ? myName + ' (나)' : '나') : n, me));
  });
  if (!seen.size) { shown.push(who('나', '나', true)); seen.add('me'); }
  // alone (no live room): nobody else can come, so the people panel steps aside
  $('#people').hidden = !state.room && !(state.db && !state.uid);
  const fold = (max: number) => {
    box.textContent = '';
    box.append(...shown.slice(0, max));
    if (shown.length > max) { const more = who(`+${shown.length - max}`, `${shown.length - max}명 더`); more.classList.add('more'); box.append(more); }
  };
  let max = Math.min(SHOWN(), shown.length); fold(max);
  // the panel only gets the room the title leaves (narrow phones): fold people into +N until every name fits whole
  const cut = () => box.scrollWidth > box.clientWidth || Array.from(box.querySelectorAll<HTMLElement>('.who>span')).some(s => s.scrollWidth > s.clientWidth);
  while (max > 1 && cut()) fold(--max);
  const others = seen.size - 1;
  $('#mode').textContent = state.room && state.room.connected()
    ? (others > 0 ? `${others}명과 함께 만드는 중` : '함께 만들기 준비됨')
    : (state.db ? '저장됨 · 실시간 연결 대기' : '혼자 보는 중 · 이 브라우저에 저장');
  if (state.db && !state.uid) $('#mode').textContent += ' · 보기 전용';
}
function syncRemote() {
  const live = new Set<string>();
  peers.forEach(p => {
    if (p.sameTab) return; const pr = p.presence || {}; live.add(p.peer);
    let r = remote.get(p.peer);
    const c = colorOf(pr.c);
    if (r && r.c !== c) { scene.remove(r.av.group); r.av = buildAvatar(c); r.c = c; scene.add(r.av.group); r.av.group.visible = false; r.seen = false; }
    if (!r) {
      const av = buildAvatar(c); av.group.visible = false;
      // PlayerName (design system): small translucent pill with the villager's colour dot
      const label = document.createElement('div'); label.className = 'snv-pin';
      const tag = document.createElement('span'); tag.className = 'sv-pname is-hidden';
      const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = c;
      const tagText = document.createTextNode('');
      tag.append(dot, tagText); label.append(tag); $('#labels').append(label);
      r = { av, label, tag, tagText, tagShown: false, ghost: null, c, pos: null, heading: 0, steps: new Stepper(), lastRoll: null, seen: false, bubble: new Bubble(), lastSay: '' }; remote.set(p.peer, r); scene.add(av.group);
    }
    { const n = nameOf(p); r.tagText.data = n.length > 12 ? n.slice(0, 12) + '…' : n; r.tag.title = n; }
    // what they said: [text, sent-at ms, sequence]; shown once per new message, skipped if stale (e.g. on joining)
    const say = pr.say;
    if (Array.isArray(say) && typeof say[0] === 'string' && num(say[1], 0, 1e14)) {
      const key = String(say[1]) + ':' + String(say[2]);
      if (key !== r.lastSay) {
        const fresh = r.lastSay !== '' || Math.abs(Date.now() - say[1]) < 15000;
        r.lastSay = key;
        const text = cleanSay(say[0]);
        if (fresh && text) r.bubble.say(text);
      }
    }
    const pp = Array.isArray(pr.pos) && num(pr.pos[0], -PLAY_HALF, PLAY_HALF) && num(pr.pos[1], -PLAY_HALF, PLAY_HALF) && num(pr.pos[2], -20, 20) ? pr.pos as number[] : null;
    r.pos = pp ? new THREE.Vector3(pp[0], 0, pp[1]) : null; if (pp) r.heading = pp[2];
    if (r.pos && !r.seen) { r.av.group.position.copy(r.pos); r.seen = true; }
    r.av.group.visible = !!r.pos;
    const rl = Array.isArray(pr.roll) && pr.roll.length === 4 && num(pr.roll[0], -110, 110) && num(pr.roll[1], -5, 40) && num(pr.roll[2], -110, 110) && num(pr.roll[3], 0.1, 1.6) ? pr.roll as number[] : null;
    if (rl) {
      if (!r.ghost) { r.ghost = new THREE.Mesh(ballGeo, mat('snow', true, r.c)); scene.add(r.ghost); }
      r.ghost.position.set(rl[0], rl[1], rl[2]); r.ghost.scale.setScalar(rl[3]);
      // their ball is on the ground (not lifted onto a stack): press a track like ours
      const onGround = Math.abs(rl[1] - (heightAt(rl[0], rl[2]) + rl[3] * 0.86)) < 0.05;
      if (r.lastRoll && onGround && Math.hypot(rl[0] - r.lastRoll[0], rl[2] - r.lastRoll[2]) < 3) drawTrail(r.lastRoll[0], r.lastRoll[2], rl[0], rl[2], r.lastRoll[3], rl[3]);
      r.lastRoll = rl;
    } else { if (r.ghost) { scene.remove(r.ghost); r.ghost = null; } r.lastRoll = null; }
  });
  remote.forEach((r, k) => { if (!live.has(k)) { scene.remove(r.av.group); if (r.ghost) scene.remove(r.ghost); r.label.remove(); r.bubble.remove(); remote.delete(k); } });
}

/** how many other villagers are near each plaza right now */
export function plazaCounts() {
  const out = new Map<string, number>();
  remote.forEach(r => { if (r.pos) { const id = nearestPlaza(r.pos.x, r.pos.z).id; out.set(id, (out.get(id) || 0) + 1); } });
  return out;
}

const pv = new THREE.Vector3(), bubbleAt = new THREE.Vector3();
export function updateRemote(dt: number) {
  remote.forEach(r => {
    const g = r.av.group;
    if (!r.pos) { r.label.style.display = 'none'; return; }
    // glide toward the latest reported spot; walk animation from how far we moved
    const ox = g.position.x, oz = g.position.z;
    const k = Math.min(1, dt * 8);
    g.position.x += (r.pos.x - ox) * k; g.position.z += (r.pos.z - oz) * k;
    if (Math.hypot(r.pos.x - g.position.x, r.pos.z - g.position.z) > 6) g.position.set(r.pos.x, 0, r.pos.z); // teleported
    g.position.y = heightAt(g.position.x, g.position.z) - trailDepthAt(g.position.x, g.position.z);
    g.rotation.y += Math.atan2(Math.sin(r.heading - g.rotation.y), Math.cos(r.heading - g.rotation.y)) * k;
    const speed = dt > 0 ? Math.hypot(g.position.x - ox, g.position.z - oz) / dt : 0;
    animateAvatar(r.av, speed, dt);
    if (speed > 0.3) r.steps.step(g.position.x, g.position.z, g.rotation.y);
    r.bubble.place(bubbleAt.set(g.position.x, g.position.y + 2.05, g.position.z)); // above the name tag
    // names show within 6 m of me (hidden again past 7 m), like snowman tags
    const dist = Math.hypot(g.position.x - player.pos.x, g.position.z - player.pos.z);
    const on = r.tagShown ? dist < 7 : dist < 6;
    if (on !== r.tagShown) { r.tagShown = on; r.tag.classList.toggle('is-hidden', !on); }
    pv.copy(g.position); pv.y += 1.75; pv.project(camera);
    if (dist > 9 || pv.z > 1 || Math.abs(pv.x) > 1.1 || Math.abs(pv.y) > 1.1) { r.label.style.display = 'none'; return; }
    r.label.style.display = ''; r.label.style.left = ((pv.x + 1) / 2 * innerWidth) + 'px'; r.label.style.top = ((1 - pv.y) / 2 * innerHeight) + 'px';
  });
}

/* ---------- boot capabilities ---------- */
export async function boot() {
  const C = window.claude?.use ? window.claude : await supabaseRuntime().catch(() => null);
  if (!C || !C.use) { ensureMe(); loadLocal(); renderChips(); return; }
  const [db, room, user] = await Promise.all([C.use('db'), C.use('room'), C.use('user')]) as [Db | null, Room | null, User | null];
  state.db = db; state.room = room; state.user = user;
  if (user) {
    try { const id = await user.id(); if (id) state.uid = id; } catch { /* anonymous */ }
    if (state.uid && !state.uid.startsWith('local-')) {
      state.myColor = COLORS[hashStr(state.uid) % COLORS.length];
      try { const ps = await user.profiles([state.uid]); const n = ps?.[state.uid]?.name; if (n) names.set(state.uid, n); } catch { /* optional */ }
    }
  }
  initAuth(user);
  if (db && state.uid?.startsWith('local-')) state.uid = null; // a temporary id from before we connected
  if (db) {
    // signed out: the shared village is shown read-only (me = null owns nothing)
    const me = state.uid;
    if (me) {
      // pieces made while we were still connecting carry a temporary id: they're mine
      let claimed = false;
      state.items.forEach((it, id) => { if (it.d.by?.startsWith('local-')) { applyAdd(id, { ...it.d, by: me }); claimed = true; } });
      if (claimed) saveMine();
    } else state.items.forEach((it, id) => { if (it.d.by?.startsWith('local-')) applyRemove(id); });
    // one document per villager: village/<id> = { items: { pieceId: piece } }
    const owned = new Map<string, Set<string>>();
    let mineLoaded = false;
    db.collection(VILLAGE).onSnapshot(snap => {
      snap.docChanges().forEach(ch => {
        const owner = ch.doc.id, before = owned.get(owner) || new Set<string>();
        if (owner === me) { if (mineLoaded) return; mineLoaded = true; } // later echoes of my own saves
        if (ch.type === 'removed') { before.forEach(id => applyRemove(id)); owned.delete(owner); return; }
        const items = ch.doc.data()?.items, now = new Set<string>();
        if (items && typeof items === 'object') {
          for (const [rawId, d] of Object.entries(items).slice(0, 2000)) {
            const id = rawId.slice(0, 64), cur = state.items.get(id);
            if (cur && cur.d.by && cur.d.by !== owner) continue; // an id that belongs to someone else
            now.add(id);
            applyAdd(id, d && typeof d === 'object' ? { ...(d as object), by: owner } : null); // the document decides the owner
          }
        }
        before.forEach(id => { if (!now.has(id)) applyRemove(id); });
        owned.set(owner, now);
      });
      if (!mineLoaded) mineLoaded = true; // I have no document yet
      renderChips(); refreshNames();
    }, () => toast('마을 소식을 더 받지 못하고 있어요. 새로고침해 주세요.'));
  } else { ensureMe(); loadLocal(); }
  if (room) {
    room.onPeers(ch => { peers = ch.peers.slice(); renderChips(); syncRemote(); if (ch.joined.length) resolveNames(); }, () => renderChips());
    room.onConnection(() => { renderChips(); if (room.connected()) resendPosition(); });
    sendPresence({ roll: null }); resendPosition();
  }
  renderChips();
}

/* ---------- creator names for snowman tags ---------- */
const asked = new Set<string>();
/** the display name for whoever made something (resolved lazily; ids are stored, names never are) */
export function creatorName(id: string | undefined) {
  if (!id || id === state.uid) return '나';
  if (id.startsWith('local-')) return '이웃';
  const n = names.get(id);
  if (!n && !asked.has(id)) { asked.add(id); queueMicrotask(refreshNames); }
  return n || '이웃';
}
let refreshing = false;
async function refreshNames() {
  if (!state.user || refreshing) return;
  const ids = [...asked].filter(id => !names.has(id)); if (!ids.length) return;
  refreshing = true;
  try { const ps = await state.user.profiles(ids); ids.forEach(id => { const n = ps?.[id]?.name; if (n) names.set(id, n); }); } catch { /* names optional */ }
  refreshing = false;
}

/** how I appear to myself on my own name tag */
export const myName = () => (state.uid && names.get(state.uid)) || '나';
