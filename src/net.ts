import * as THREE from 'three';
import { scene, camera } from './scene';
import { M, mat } from './materials';
import { ballGeo, applyAdd, applyRemove } from './items';
import { state, COLORS, type Peer, type Db, type Room, type User } from './state';
import { $, hashStr, num } from './util';
import { heightAt, isPlazaId, nearestPlaza, PLAY_HALF, PLAZAS } from './world';
import { isRoot } from './snowman';
import { buildAvatar, animateAvatar, startThrow, type Avatar } from './avatar';
import { Stepper } from './footprints';
import { trailDepthAt } from './trails';
import { Bubble, cleanSay } from './chat';
import { player, resendPosition, spawnAt } from './player';
import { toast } from './ui';
import { loadLocal } from './local';
import { ensureMe, saveMine, VILLAGE } from './persist';
import { drawTrail } from './trails';
import { supabaseRuntime, supabase } from './backend/supabase';
import { track, type Events } from './track';
import { notePeers, villageMode } from './village-stats';
import { initAuth } from './auth';
import { refreshPeople } from './people-ui';

/* ---------- live room: other villagers ---------- */
export function sendPresence(patch: Record<string, unknown>) {
  if (state.room) state.room.presence({ c: state.myColor, who: state.uid, ...patch }).catch(() => {});
}
const names = new Map<string, string>();
let peers: Peer[] = [];
interface Remote { av: Avatar; label: HTMLDivElement; tag: HTMLSpanElement; tagText: Text; tagShown: boolean; ghost: THREE.Mesh | null; c: string; pos: THREE.Vector3 | null; heading: number; steps: Stepper; lastRoll: number[] | null; seen: boolean; plaza: string | null; posAt: number; gap: number; bubble: Bubble; lastSay: string; lastThrow: string; lastThrowAt: number }
const remote = new Map<string, Remote>();
/** the same Remotes as a plain array, kept in step with `remote` (snowball hit tests walk it every frame without allocating) */
const remoteList: Remote[] = [];
const colorOf = (c: unknown) => (typeof c === 'string' && COLORS.includes(c) ? c : '#cfd8e6');
export const nameOf = (p: Peer) => { const w = p.presence?.who; return (typeof w === 'string' && names.get(w)) || '이웃'; };

async function resolveNames() {
  if (!state.user) return;
  const ids = [...new Set(peers.map(p => p.presence?.who).filter((w): w is string => typeof w === 'string'))];
  if (!ids.length) return;
  try { const ps = await state.user.profiles(ids); ids.forEach(id => { const n = ps?.[id]?.name; if (n) names.set(id, n); }); } catch { /* names optional */ }
  refreshPeople();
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
      r = { av, label, tag, tagText, tagShown: false, ghost: null, c, pos: null, heading: 0, steps: new Stepper(), lastRoll: null, seen: false, plaza: null, posAt: 0, gap: 0.2, bubble: new Bubble(), lastSay: '', lastThrow: '', lastThrowAt: -1e9 }; remote.set(p.peer, r); remoteList.push(r); scene.add(av.group);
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
    // how often their spot changes (200 ms, or 400 ms in a crowd): updateRemote glides to match
    if (pp && r.pos && (pp[0] !== r.pos.x || pp[1] !== r.pos.z)) {
      const now = performance.now(), gap = (now - r.posAt) / 1000; r.posAt = now;
      if (gap < 0.6) r.gap += (Math.max(0.2, Math.min(0.4, gap)) - r.gap) * 0.4; // a longer one means they had stopped
    }
    r.pos = pp ? new THREE.Vector3(pp[0], 0, pp[1]) : null; if (pp) r.heading = pp[2];
    if (r.pos && !r.seen) { r.av.group.position.copy(r.pos); r.seen = true; }
    r.av.group.visible = !!r.pos;
    // the live room names their plaza even when it's too far to send me positions; other runtimes only have pos
    r.plaza = isPlazaId(pr.z) ? pr.z : r.pos ? nearestPlaza(r.pos.x, r.pos.z).id : null;
    // out of earshot: hide everything of theirs, and treat whatever comes next as a first sighting
    if (!r.pos && r.seen) { r.seen = false; r.lastSay = ''; r.lastThrow = ''; r.bubble.hide(); }
    // a snowball they threw: [x, z, heading, sequence, sent-at ms]. Drawn once per new throw, from near where
    // they are, not stale, not too often. Speed and gravity are ours: remote values never set the physics
    const th = pr.throw;
    if (Array.isArray(th) && th.length === 5 && num(th[0], -PLAY_HALF, PLAY_HALF) && num(th[1], -PLAY_HALF, PLAY_HALF) && num(th[2], -20, 20) && num(th[3], 0, 1e9) && num(th[4], 0, 1e14)) {
      const key = String(th[4]) + ':' + String(th[3]);
      if (key !== r.lastThrow) {
        const fresh = r.lastThrow !== '' || Math.abs(Date.now() - th[4]) < 3000;
        r.lastThrow = key;
        const now = performance.now(), often = now - r.lastThrowAt < 400;
        const near = !!r.pos && Math.hypot(th[0] - r.pos.x, th[1] - r.pos.z) <= 3;
        if (fresh && near && !often) { r.lastThrowAt = now; startThrow(r.av, th[2], r); } // same swing; the ball leaves their hand on my screen
      }
    }
    const rl = Array.isArray(pr.roll) && pr.roll.length === 4 && num(pr.roll[0], -110, 110) && num(pr.roll[1], -5, 40) && num(pr.roll[2], -110, 110) && num(pr.roll[3], 0.1, 1.6) ? pr.roll as number[] : null;
    if (rl) {
      if (!r.ghost) { r.ghost = new THREE.Mesh(ballGeo, mat('snow', true, r.c)); scene.add(r.ghost); }
      r.ghost.position.set(rl[0], rl[1], rl[2]); r.ghost.scale.setScalar(rl[3]);
      // their ball is on the ground (not lifted onto a stack): press a track like ours
      const onGround = Math.abs(rl[1] - (heightAt(rl[0], rl[2]) + rl[3] * 0.86)) < 0.05;
      // on the ground it's a new ball being rolled: real snow. Held up it's one being moved, whose original
      // still stands where it was on my screen: keep that one see-through, so it doesn't look like two balls
      r.ghost.material = onGround ? M.snow : mat('snow', true, r.c);
      r.ghost.castShadow = r.ghost.receiveShadow = onGround;
      if (r.lastRoll && onGround && Math.hypot(rl[0] - r.lastRoll[0], rl[2] - r.lastRoll[2]) < 3) drawTrail(r.lastRoll[0], r.lastRoll[2], rl[0], rl[2], r.lastRoll[3], rl[3]);
      r.lastRoll = rl;
    } else { if (r.ghost) { scene.remove(r.ghost); r.ghost = null; } r.lastRoll = null; }
  });
  remote.forEach((r, k) => { if (!live.has(k)) { scene.remove(r.av.group); if (r.ghost) scene.remove(r.ghost); r.label.remove(); r.bubble.remove(); remote.delete(k); remoteList.splice(remoteList.indexOf(r), 1); } });
}

/** how many other villagers are near each plaza right now */
export function plazaCounts() {
  const out = new Map<string, number>();
  remote.forEach(r => { if (r.plaza) out.set(r.plaza, (out.get(r.plaza) || 0) + 1); });
  return out;
}

/** the villager (as drawn on my screen, a cylinder bodyR × bodyH) that a snowball of radius rad at (x, y, z)
 *  touches, skipping whoever threw it; no allocation (called every collision sub-step) */
export function remoteHit(x: number, y: number, z: number, rad: number, skip: unknown, bodyR: number, bodyH: number): Avatar | null {
  for (let i = 0; i < remoteList.length; i++) {
    const r = remoteList[i];
    if (r === skip || !r.pos || !r.av.group.visible) continue;
    const g = r.av.group.position, dx = x - g.x, dz = z - g.z, rr = bodyR + rad;
    if (dx * dx + dz * dz < rr * rr && y > g.y - rad && y < g.y + bodyH + rad) return r.av;
  }
  return null;
}

const pv = new THREE.Vector3(), bubbleAt = new THREE.Vector3();
export function updateRemote(dt: number) {
  remote.forEach(r => {
    const g = r.av.group;
    if (!r.pos) { r.label.style.display = 'none'; return; }
    // glide toward the latest reported spot; walk animation from how far we moved
    const ox = g.position.x, oz = g.position.z;
    const k = Math.min(1, dt * 1.2 / r.gap); // the further apart the spots, the softer the glide, so the walk stays even
    g.position.x += (r.pos.x - ox) * k; g.position.z += (r.pos.z - oz) * k;
    if (Math.hypot(r.pos.x - g.position.x, r.pos.z - g.position.z) > 6) g.position.set(r.pos.x, 0, r.pos.z); // teleported
    g.position.y = heightAt(g.position.x, g.position.z) - trailDepthAt(g.position.x, g.position.z);
    g.rotation.y += Math.atan2(Math.sin(r.heading - g.rotation.y), Math.cos(r.heading - g.rotation.y)) * k;
    const speed = dt > 0 ? Math.hypot(g.position.x - ox, g.position.z - oz) / dt : 0;
    animateAvatar(r.av, speed, dt, !!r.lastRoll);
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
let loaded = false;
/** snowmen (bottom balls) standing in each plaza's area */
function snowmenPerPlaza() {
  const n = new Map(PLAZAS.map(p => [p.id, 0]));
  state.items.forEach((it, id) => {
    if (it.d.kind !== 'ball' || !isRoot(id, it.d)) return;
    const p = nearestPlaza(it.d.x, it.d.z).id; n.set(p, n.get(p)! + 1);
  });
  return n;
}
/** newcomers start in the plaza with the fewest snowmen (ties: random) instead of always the first one */
function spawnInQuietPlaza() {
  const n = snowmenPerPlaza(), least = Math.min(...n.values());
  const pool = PLAZAS.filter(p => n.get(p.id) === least);
  spawnAt(pool[Math.floor(Math.random() * pool.length)]);
}
/** once, when the village is ready to use: in shared mode that is after the first snapshot */
function villageLoaded(fallback: Events['village_loaded']['fallback_reason']) {
  if (loaded) return;
  loaded = true;
  spawnInQuietPlaza();
  let mine = 0;
  state.items.forEach(it => { if (state.uid && it.d.by === state.uid) mine++; });
  track('village_loaded', {
    mode: villageMode(), load_ms: Math.round(performance.now()), fallback_reason: fallback,
    items_total: state.items.size, my_items: mine,
  });
}

export async function boot() {
  const C = window.claude?.use ? window.claude : await supabaseRuntime().catch(() => null);
  if (!C || !C.use) { ensureMe(); loadLocal(); refreshPeople(); villageLoaded(supabase ? 'backend_unavailable' : 'no_keys'); return; }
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
      refreshPeople(); refreshNames(); villageLoaded(null);
    }, () => { track('sync_lost'); villageLoaded(null); toast('마을 소식을 더 받지 못하고 있어. 새로고침해줘.'); });
  } else { ensureMe(); loadLocal(); villageLoaded(null); }
  if (room) {
    room.onPeers(ch => { peers = ch.peers.slice(); notePeers(); refreshPeople(); syncRemote(); if (ch.joined.length) resolveNames(); }, () => refreshPeople());
    room.onConnection(() => { refreshPeople(); if (room.connected()) resendPosition(); });
    sendPresence({ roll: null }); resendPosition();
  }
  refreshPeople();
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
/** my profile name, or '' when it isn't known yet */
export const myProfileName = () => (state.uid && names.get(state.uid)) || '';
/** everyone in the live room right now (me included) */
export const currentPeers = (): readonly Peer[] => peers;
