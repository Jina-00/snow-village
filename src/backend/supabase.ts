import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { Db, DocRef, Peer, Room, Snapshot, User } from '../state';
import { supabase, signOut, PAGES } from './auth-client';
import { NETSTATS, netStats } from '../debug';
import { PLAZAS, borderDist, nearestPlaza, type Plaza } from '../world';

/**
 * Supabase stand-ins for the window.claude runtime (db / room / user), used when the page is
 * served on its own (e.g. Vercel). Ownership is enforced by row-level security in
 * supabase/schema.sql: everybody can read the village, each person can only write their own row.
 */
export { supabase };

let sessionUid = '';

/** turn Supabase/Postgres errors into the codes handleErr() already understands */
function mapErr(e: any) {
  const code = e?.code, status = e?.status;
  const out: any = new Error(e?.message || 'db error');
  if (code === '23514') out.code = 'quota_exceeded';             // check constraint (size limit)
  else if (code === '42501' || status === 401 || status === 403) out.code = 'invalid_argument'; // RLS
  else if (status === 429) out.code = 'resource_exhausted';
  else out.code = 'unknown';
  return out;
}

/* ---------- db ---------- */
function makeDb(sb: SupabaseClient): Db {
  return {
    collection(name: string) {
      return {
        doc(id: string): DocRef {
          return {
            async set(d: any) {
              const { error } = await sb.from(name).upsert({ id, items: d.items ?? {}, t: d.t ?? Date.now() });
              if (error) throw mapErr(error);
            },
            async delete() {
              const { error } = await sb.from(name).delete().eq('id', id);
              if (error) throw mapErr(error);
            },
          };
        },
        onSnapshot(fn: (s: Snapshot) => void, err?: (e: unknown) => void) {
          type Change = ReturnType<Snapshot['docChanges']>[number];
          const doc = (row: any) => ({ id: String(row.id), data: () => ({ items: row.items, t: row.t }) });
          const emit = (changes: Change[]) => fn({ docChanges: () => changes });
          let ready = false, loadedOnce = false, run = 0;
          const early: Change[] = [], known = new Set<string>();
          const deliver = (changes: Change[]) => {
            changes.forEach(c => { if (c.type === 'removed') known.delete(c.doc.id); else known.add(c.doc.id); });
            emit(changes);
          };
          // everything again after each (re)connect: changes made while the socket was down are never replayed
          const load = async () => {
            const mine = ++run; ready = false;
            const { data, error } = await sb.from(name).select('id, items, t');
            if (mine !== run) return; // reconnected again meanwhile
            if (error) {
              err?.(error);
              if (loadedOnce) { ready = true; deliver(early.splice(0)); }
              return;
            }
            ready = true; loadedOnce = true;
            const here = new Set((data || []).map(r => String(r.id)));
            const gone = [...known].filter(id => !here.has(id)).map(id => ({ type: 'removed' as const, doc: doc({ id }) }));
            deliver([...gone, ...(data || []).map(r => ({ type: 'added' as const, doc: doc(r) })), ...early.splice(0)]);
          };
          const ch = sb.channel('db-' + name)
            .on('postgres_changes', { event: '*', schema: 'public', table: name }, (p: any) => {
              let c: Change;
              if (p.eventType === 'DELETE') c = { type: 'removed', doc: doc(p.old) };
              else c = { type: p.eventType === 'INSERT' ? 'added' : 'modified', doc: doc(p.new) };
              if (ready) deliver([c]); else early.push(c);
            })
            .subscribe(status => {
              // subscribe first, then load everything, so nothing slips between the two
              if (status === 'SUBSCRIBED') load();
              else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') err?.(new Error(status));
            });
          return () => { sb.removeChannel(ch); };
        },
      };
    },
  };
}

/* ---------- room (live presence) ---------- */
/*
 * Two layers of channels, because a broadcast is billed once per receiver:
 * - the village channel carries presence only: who is here and in which plaza ({ c, who, z }). Presence is
 *   rate limited by Supabase, so nothing that changes often goes in it.
 * - one channel per plaza carries the fast-changing part (position, rolling ball, speech) as broadcasts. I
 *   send to my own plaza's channel only, and listen to it plus any neighbour whose border is close.
 * Sends are throttled, with a slow heartbeat so idle villagers stay visible. Joining a plaza channel says
 * hello, and the people who live there answer once, so the newcomer doesn't wait for their heartbeat.
 */
const SLOW_KEYS = ['c', 'who'];
const SEND_MS = 200, HEARTBEAT_MS = 8000;
/** with this many in my plaza (me included) every message has many receivers, so I send half as often */
const CROWD = 8, CROWD_SEND_MS = 400;
/** listen to a neighbouring plaza from this far before its border, until this far after turning away */
const LISTEN_IN = 8, LISTEN_OUT = 12;
/** my plaza changes only this far past the border, so pacing along it doesn't flap */
const SWITCH_PAST = 2;
/** things that happen once: they don't wait for the next batch */
const ONCE_KEYS = ['say', 'throw'];
/** same value as before? (presence values are primitives or flat arrays; compared directly, carrying calls this every frame) */
const same = (a: unknown, b: unknown) => a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]));
/** exported for scripts/loadtest/ */
export function makeRoom(sb: SupabaseClient): Room {
  const tabId = Math.random().toString(36).slice(2, 12);
  const village: RealtimeChannel = sb.channel('village-room', { config: { presence: { key: tabId } } });
  const mine: Record<string, unknown> = {};
  const live = new Map<string, { s: Record<string, unknown>; from: string }>(); // latest state per tab, and which plaza channel it came on
  const where = new Map<string, unknown>(); // the plaza each tab's presence last named
  const plazas = new Map<string, { ch: RealtimeChannel; ready: boolean }>(); // the plaza channels I'm on
  const leaving = new Set<string>(); // the client hands back a channel that is still closing, so wait for it
  let home: Plaza | null = null;
  let joined = false, timer = 0, last = 0, tracked = '', interval = SEND_MS;
  const peerFns: ((c: { peers: readonly Peer[]; joined: readonly Peer[] }) => void)[] = [];
  const connFns: (() => void)[] = [];

  const peers = (): Peer[] =>
    Object.entries(village.presenceState()).map(([key, metas]) => {
      const slow = { ...(metas[metas.length - 1] as Record<string, any>) };
      delete slow.presence_ref;
      const presence = key === tabId ? { ...mine, ...slow } : { ...(live.get(key)?.s || {}), ...slow };
      return { peer: key, sameTab: key === tabId, isMe: key === tabId || (!!sessionUid && presence.who === sessionUid), presence };
    });
  let pendingJoin: string[] = [];
  const notify = () => {
    const all = peers(), j = all.filter(p => pendingJoin.includes(p.peer)); pendingJoin = [];
    peerFns.forEach(f => f({ peers: all, joined: j }));
  };
  const trackSlow = () => {
    const slow: Record<string, unknown> = {}; SLOW_KEYS.forEach(k => { if (k in mine) slow[k] = mine[k]; });
    if (home) slow.z = home.id;
    const s = JSON.stringify(slow);
    if (s === tracked) return;
    tracked = s;
    // a dropped update (rate limit, timeout) is tried again with the next send
    village.track(slow).then(r => { if (r && r !== 'ok') tracked = ''; }, () => { tracked = ''; });
  };
  const broadcast = (ch: RealtimeChannel, event: 'state' | 'hello', payload: object) => {
    if (NETSTATS) netStats.sent++;
    ch.send({ type: 'broadcast', event, payload }).catch(() => {});
  };
  const push = () => {
    clearTimeout(timer); timer = 0; last = performance.now();
    if (!joined) return;
    trackSlow();
    let here = 1; where.forEach(z => { if (z === home?.id) here++; });
    interval = here >= CROWD ? CROWD_SEND_MS : SEND_MS;
    const at = home && plazas.get(home.id);
    if (at?.ready) broadcast(at.ch, 'state', { k: tabId, s: mine }); // not yet: sent as soon as it is
  };
  const schedule = () => {
    if (timer) return;
    timer = window.setTimeout(push, Math.max(0, interval - (performance.now() - last)));
  };

  const listen = (id: string) => {
    const p = { ch: sb.channel('village-room:' + id, { config: { broadcast: { self: false } } }), ready: false };
    plazas.set(id, p);
    p.ch.on('broadcast', { event: 'state' }, ({ payload }) => {
      const k = payload?.k, s = payload?.s;
      if (typeof k !== 'string' || k === tabId || !s || typeof s !== 'object') return;
      if (NETSTATS) netStats.recv++;
      live.set(k, { s, from: id }); notify();
    })
      .on('broadcast', { event: 'hello' }, () => {
        if (NETSTATS) netStats.recv++;
        if (home?.id !== id) return; // only the people who send here have something to show
        // straight away when I can: a long-hidden tab's timers run once a minute
        if (performance.now() - last >= interval) push(); else schedule();
      })
      .subscribe(status => {
        p.ready = status === 'SUBSCRIBED' && plazas.get(id) === p;
        if (!p.ready) return;
        broadcast(p.ch, 'hello', {});
        if (home?.id === id) push();
      });
  };
  const unlisten = (id: string) => {
    const p = plazas.get(id); if (!p) return;
    plazas.delete(id); leaving.add(id);
    live.forEach((v, k) => { if (v.from === id) live.delete(k); }); // nothing more will come: don't leave them standing
    sb.removeChannel(p.ch).finally(() => { leaving.delete(id); retarget(); });
    notify();
  };
  /** pick my plaza and the channels to be on from where I stand (runs on every presence patch) */
  const retarget = () => {
    const pos = mine.pos;
    if (!Array.isArray(pos)) return;
    const x = Number(pos[0]), z = Number(pos[1]);
    const near = nearestPlaza(x, z);
    if (!home || (near !== home && borderDist(x, z, home, near) < -SWITCH_PAST)) home = near;
    for (const p of PLAZAS) {
      const d = p === home ? 0 : borderDist(x, z, home, p);
      if (plazas.has(p.id)) { if (d > LISTEN_OUT) unlisten(p.id); }
      else if (d <= LISTEN_IN && !leaving.has(p.id)) listen(p.id);
    }
  };

  village.on('presence', { event: 'sync' }, () => {
    const st = village.presenceState();
    for (const key in st) {
      const z = (st[key][st[key].length - 1] as Record<string, unknown>).z;
      if (key === tabId || where.get(key) === z) continue;
      where.set(key, z);
      if (typeof z === 'string' && !plazas.has(z)) live.delete(key); // moved to a plaza I don't hear: hide them
    }
    notify();
  })
    // a changed presence also arrives as join + leave: currentPresences tells a real arrival or departure apart
    .on('presence', { event: 'join' }, ({ key, currentPresences }) => { if (key !== tabId && !currentPresences?.length) pendingJoin.push(key); })
    .on('presence', { event: 'leave' }, ({ key, currentPresences }) => { if (!currentPresences?.length) { live.delete(key); where.delete(key); } })
    .subscribe(status => {
      joined = status === 'SUBSCRIBED';
      if (joined) { tracked = ''; push(); }
      connFns.forEach(f => f());
    });
  window.setInterval(() => { if (joined && performance.now() - last > HEARTBEAT_MS) schedule(); }, 1000);

  return {
    async presence(patch) {
      let changed = false, now = false;
      for (const k in patch) {
        if (same(mine[k], patch[k])) continue;
        changed = true;
        // a say or a throw, and picking up or letting go of a ball
        if (ONCE_KEYS.includes(k) || (k === 'roll' && !mine[k] !== !patch[k])) now = true;
      }
      if (!changed) return; // e.g. holding a ball while standing still
      Object.assign(mine, patch);
      retarget();
      if (now && joined) push();
      else schedule(); // position updates arrive almost every frame: coalesce (trailing)
    },
    onPeers(fn) { peerFns.push(fn); if (joined) notify(); },
    onConnection(fn) { connFns.push(fn); },
    connected: () => joined,
  };
}

/* ---------- user ---------- */
export interface AuthUser extends User { signedIn(): boolean; signOut(): Promise<void> }
function makeUser(sb: SupabaseClient): AuthUser {
  return {
    async id() { return sessionUid; },
    async profiles(ids) {
      const out: Record<string, { name?: string }> = {};
      if (!ids.length) return out;
      const { data } = await sb.from('profiles').select('id, name').in('id', ids);
      (data || []).forEach((r: any) => { out[r.id] = { name: r.name || undefined }; });
      return out;
    },
    signedIn: () => !!sessionUid,
    signOut, // signing in happens on its own page (/login/, src/login/)
  };
}

/** a window.claude-shaped runtime backed by Supabase, or null when it isn't configured */
export async function supabaseRuntime() {
  const sb = supabase; if (!sb) return null;
  const { data } = await sb.auth.getSession();
  sessionUid = data.session?.user.id ?? '';
  // signing in or out changes who owns what: start over cleanly (signing out goes back to the landing page)
  sb.auth.onAuthStateChange((e, s) => {
    if ((s?.user.id ?? '') === sessionUid) return;
    if (e === 'SIGNED_OUT') location.replace(PAGES.landing); else location.reload();
  });
  const made: Record<string, unknown> = { db: makeDb(sb), room: makeRoom(sb), user: makeUser(sb) };
  return { use: async (name: string) => made[name] ?? null };
}
