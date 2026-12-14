import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { Db, DocRef, Peer, Room, Snapshot, User } from '../state';
import { supabase, signOut, PAGES } from './auth-client';
import { NETSTATS, netStats } from '../debug';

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
          let ready = false; const early: Change[] = [];
          const ch = sb.channel('db-' + name)
            .on('postgres_changes', { event: '*', schema: 'public', table: name }, (p: any) => {
              let c: Change;
              if (p.eventType === 'DELETE') c = { type: 'removed', doc: doc(p.old) };
              else c = { type: p.eventType === 'INSERT' ? 'added' : 'modified', doc: doc(p.new) };
              if (ready) emit([c]); else early.push(c);
            })
            .subscribe(async status => {
              if (status === 'SUBSCRIBED' && !ready) {
                // subscribe first, then load everything, so nothing slips between the two
                const { data, error } = await sb.from(name).select('id, items, t');
                if (error) { err?.(error); return; }
                ready = true;
                emit([...(data || []).map(r => ({ type: 'added' as const, doc: doc(r) })), ...early]);
                early.length = 0;
              } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') err?.(new Error(status));
            });
          return () => { sb.removeChannel(ch); };
        },
      };
    },
  };
}

/* ---------- room (live presence) ---------- */
/*
 * Presence (track) is rate limited by Supabase — a handful of quick updates and the rest are
 * dropped — so it only carries who is here ({ c, who }, which rarely changes). The fast-changing
 * part (position, rolling ball, speech) goes out as broadcast messages, throttled, plus a slow
 * heartbeat so idle villagers stay visible. Every message is billed once per receiver, so nothing is
 * resent when someone joins (that made one arrival cost N² messages): a newcomer sees walkers at once
 * and everybody else by their next heartbeat.
 */
const SLOW_KEYS = ['c', 'who'];
const SEND_MS = 200, HEARTBEAT_MS = 4000;
/** things that happen once: they don't wait for the next batch */
const ONCE_KEYS = ['say', 'throw'];
/** same value as before? (presence values are primitives or flat arrays; compared directly, carrying calls this every frame) */
const same = (a: unknown, b: unknown) => a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]));
/** exported for scripts/loadtest/ */
export function makeRoom(sb: SupabaseClient): Room {
  const tabId = Math.random().toString(36).slice(2, 12);
  const ch: RealtimeChannel = sb.channel('village-room', { config: { presence: { key: tabId }, broadcast: { self: false } } });
  const mine: Record<string, unknown> = {};
  const live = new Map<string, Record<string, unknown>>(); // latest broadcast state per tab
  let joined = false, timer = 0, last = 0, tracked = '';
  const peerFns: ((c: { peers: readonly Peer[]; joined: readonly Peer[] }) => void)[] = [];
  const connFns: (() => void)[] = [];

  const peers = (): Peer[] => {
    const st = ch.presenceState();
    live.forEach((_, k) => { if (!st[k]) live.delete(k); }); // they left
    return Object.entries(st).map(([key, metas]) => {
      const slow = { ...(metas[metas.length - 1] as Record<string, any>) };
      delete slow.presence_ref;
      const presence = key === tabId ? { ...mine } : { ...(live.get(key) || {}), ...slow };
      return { peer: key, sameTab: key === tabId, isMe: key === tabId || (!!sessionUid && presence.who === sessionUid), presence };
    });
  };
  let pendingJoin: string[] = [];
  const notify = () => {
    const all = peers(), j = all.filter(p => pendingJoin.includes(p.peer)); pendingJoin = [];
    peerFns.forEach(f => f({ peers: all, joined: j }));
  };
  const trackSlow = () => {
    const slow: Record<string, unknown> = {}; SLOW_KEYS.forEach(k => { if (k in mine) slow[k] = mine[k]; });
    const s = JSON.stringify(slow);
    if (s !== tracked) { tracked = s; ch.track(slow).catch(() => { tracked = ''; }); }
  };
  const push = () => {
    timer = 0; last = performance.now();
    if (!joined) return;
    trackSlow();
    if (NETSTATS) netStats.sent++;
    ch.send({ type: 'broadcast', event: 'state', payload: { k: tabId, s: mine } }).catch(() => {});
  };
  const schedule = () => {
    if (timer) return;
    timer = window.setTimeout(push, Math.max(0, SEND_MS - (performance.now() - last)));
  };

  ch.on('presence', { event: 'sync' }, notify)
    .on('presence', { event: 'join' }, ({ key }) => {
      if (key === tabId) return;
      pendingJoin.push(key);
      // browsers slow a long-hidden tab's timers to once a minute: if my heartbeat is that overdue, send now
      if (joined && performance.now() - last > HEARTBEAT_MS * 2) push();
    })
    .on('broadcast', { event: 'state' }, ({ payload }) => {
      const k = payload?.k, s = payload?.s;
      if (typeof k !== 'string' || k === tabId || !s || typeof s !== 'object') return;
      if (NETSTATS) netStats.recv++;
      live.set(k, s); notify();
    })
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
      if (now && joined) { clearTimeout(timer); push(); }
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
