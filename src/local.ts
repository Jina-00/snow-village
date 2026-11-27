import { state } from './state';
import { applyAdd } from './items';
import { ensureMe } from './persist';

/** Solo mode (no shared db): keep the village in this browser so a reload doesn't lose it. */
const KEY = 'snowman-village-v1';
let timer = 0, loading = false;
export function saveLocal() {
  if (loading) return;
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    const out: Record<string, unknown> = {};
    state.items.forEach((it, id) => (out[id] = it.d));
    try { localStorage.setItem(KEY, JSON.stringify(out)); } catch { /* storage unavailable: session-only */ }
  }, 300);
}
export function loadLocal() {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { return; }
  if (!raw) return;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    loading = true;
    // balls first so decorations always find what they sit on
    const entries = Object.entries(data).sort(([, a]: any, [, b]: any) => (a?.kind === 'ball' ? 0 : 1) - (b?.kind === 'ball' ? 0 : 1));
    // pieces saved before ownership existed were made in this browser: they're mine
    const me = ensureMe();
    for (const [id, d] of entries) applyAdd(id.slice(0, 64), d && typeof d === 'object' && !(d as any).by ? { ...d, by: me } : d);
  } catch { /* corrupt: ignore */ } finally { loading = false; }
}
