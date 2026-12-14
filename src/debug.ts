/**
 * Performance switches for measuring: add ?off=grain,glow,bulbs,halos,stars,snow,shadows,trees,prints
 * to the address to leave those features out (nothing is off without the parameter).
 */
export const OFF = new Set((new URLSearchParams(location.search).get('off') || '').split(',').map(s => s.trim()).filter(Boolean));
/** ?pr=1.5 caps the render pixel ratio (for measuring) */
export const PR_CAP = (() => { const v = parseFloat(new URLSearchParams(location.search).get('pr') || ''); return v > 0 && v <= 3 ? v : 1.5; })(); // default 1.5: looks the same as 2, ~15% faster
/** ?netstats=1 prints how many live-room broadcasts this tab sent and received each second (nothing counts without it) */
export const NETSTATS = new URLSearchParams(location.search).get('netstats') === '1';
export const netStats = { sent: 0, recv: 0 };
if (NETSTATS) setInterval(() => {
  console.log(`[netstats] sent ${netStats.sent}/s · received ${netStats.recv}/s`);
  netStats.sent = netStats.recv = 0;
}, 1000);
/** dev server only: ?fb=ok|fail|rate shows the feedback card as if signed in and fakes the server's answer */
export const FB = import.meta.env.DEV
  ? (['ok', 'fail', 'rate'] as const).find(v => v === new URLSearchParams(location.search).get('fb')) ?? null
  : null;
