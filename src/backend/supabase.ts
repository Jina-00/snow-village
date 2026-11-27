import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { Db, DocRef, Peer, Room, Snapshot, User } from '../state';

/**
 * Supabase stand-ins for the window.claude runtime (db / room / user), used when the page is
 * served on its own (e.g. Vercel). Ownership is enforced by row-level security in
 * supabase/schema.sql: everybody can read the village, each person can only write their own row.
 */
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = URL && KEY ? createClient(URL, KEY) : null;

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
function makeRoom(sb: SupabaseClient): Room {
  const tabId = Math.random().toString(36).slice(2, 12);
  const ch: RealtimeChannel = sb.channel('village-room', { config: { presence: { key: tabId } } });
  const mine: Record<string, unknown> = {};
  let joined = false, timer = 0, last = 0;
  const peerFns: ((c: { peers: readonly Peer[]; joined: readonly Peer[] }) => void)[] = [];
  const connFns: (() => void)[] = [];

  const peers = (): Peer[] => Object.entries(ch.presenceState()).map(([key, metas]) => {
    const presence = { ...(metas[metas.length - 1] as Record<string, any>) };
    delete presence.presence_ref;
    return { peer: key, sameTab: key === tabId, isMe: key === tabId || (!!sessionUid && presence.who === sessionUid), presence };
  });
  let pendingJoin: string[] = [];
  const notify = () => {
    const all = peers(), j = all.filter(p => pendingJoin.includes(p.peer)); pendingJoin = [];
    peerFns.forEach(f => f({ peers: all, joined: j }));
  };
  const push = () => { timer = 0; last = performance.now(); if (joined) ch.track({ ...mine }).catch(() => {}); };

  ch.on('presence', { event: 'sync' }, notify)
    .on('presence', { event: 'join' }, ({ key }) => { pendingJoin.push(key); })
    .subscribe(status => {
      joined = status === 'SUBSCRIBED';
      if (joined) push();
      connFns.forEach(f => f());
    });

  return {
    async presence(patch) {
      Object.assign(mine, patch);
      // position updates arrive almost every frame: send at most ~8 per second (trailing)
      if (timer) return;
      const wait = Math.max(0, 120 - (performance.now() - last));
      timer = window.setTimeout(push, wait);
    },
    onPeers(fn) { peerFns.push(fn); if (joined) notify(); },
    onConnection(fn) { connFns.push(fn); },
    connected: () => joined,
  };
}

/* ---------- user ---------- */
export interface AuthUser extends User { signedIn(): boolean; signIn(): Promise<void>; signOut(): Promise<void> }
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
    async signIn() {
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
      if (error) throw error;
    },
    async signOut() { await sb.auth.signOut(); },
  };
}

/** a window.claude-shaped runtime backed by Supabase, or null when it isn't configured */
export async function supabaseRuntime() {
  const sb = supabase; if (!sb) return null;
  const { data } = await sb.auth.getSession();
  sessionUid = data.session?.user.id ?? '';
  // signing in or out changes who owns what: start over cleanly
  sb.auth.onAuthStateChange((_e, s) => { if ((s?.user.id ?? '') !== sessionUid) location.reload(); });
  const made: Record<string, unknown> = { db: makeDb(sb), room: makeRoom(sb), user: makeUser(sb) };
  return { use: async (name: string) => made[name] ?? null };
}
