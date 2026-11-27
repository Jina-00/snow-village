import { state, type ItemData } from './state';
import { saveLocal } from './local';
import { handleErr } from './items';

/**
 * Who owns what, and saving.
 * Shared mode: every villager keeps all their pieces in ONE document, `village/<their id>`, and the
 * db rules let each person write only their own document — so nobody can change someone else's
 * snowman, whatever their page does. Solo mode: the whole village goes to this browser.
 *
 * Publish with these capabilities (the rules are what enforce ownership; the artifact's owner keeps
 * the ability to tidy up anyone's pieces):
 *   { db: { rules: [ { path: 'village', read: 'view', write: 'owner' },
 *                    { path: 'village/{self}', read: 'view', write: 'interact' } ] },
 *     room: {}, user: { scopes: ['profile'] }, downloads: true }
 */
export const VILLAGE = 'village';
const LOCAL_ME = 'snowman-me';

/** this viewer's id: the platform's user id when shared, otherwise a stable id kept in this browser */
export function ensureMe() {
  if (state.uid) return state.uid;
  let id: string | null = null;
  try { id = localStorage.getItem(LOCAL_ME); } catch { /* no storage */ }
  if (!id) { id = 'local-' + Math.random().toString(36).slice(2, 10); try { localStorage.setItem(LOCAL_ME, id); } catch { /* session only */ } }
  state.uid = id; return id;
}
/** a shared village (db exists), but nobody is signed in: everyone can look, nobody can build */
export const isViewer = () => !!state.db && !state.uid;
/** pieces with no owner recorded (made before ownership existed) stay editable by anyone */
export const canEdit = (d: ItemData | undefined) => !!d && (!d.by || d.by === state.uid) && !isViewer();

let timer = 0, inFlight = false, again = false;
/** call after any change to my pieces; coalesces bursts into one write, one at a time */
export function saveMine() {
  if (!state.db) { saveLocal(); return; }
  clearTimeout(timer);
  timer = window.setTimeout(flush, 250);
}
async function flush() {
  const db = state.db, me = state.uid; if (!db || !me) return;
  if (inFlight) { again = true; return; }
  inFlight = true;
  const items: Record<string, ItemData> = {};
  state.items.forEach((it, id) => { if (it.d.by === me) { const { by: _b, ...rest } = it.d; items[id] = rest as ItemData; } });
  try { await db.collection(VILLAGE).doc(me).set({ items, t: Date.now() }); }
  catch (e) { handleErr(e); }
  finally { inFlight = false; if (again) { again = false; flush(); } }
}
