/** modal focus: the page behind `root` goes inert (no focus, no clicks) while it is open */
export function trapFocus(root: HTMLElement, on: boolean) {
  for (const n of document.body.children) if (n !== root) (n as HTMLElement).inert = on;
}
/** Tab / Shift+Tab cycle inside the panel (inert alone would let focus leave to the browser chrome) */
export function cycleTab(panel: HTMLElement, e: KeyboardEvent) {
  const f = [...panel.querySelectorAll<HTMLElement>('button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])')].filter(n => !n.matches(':disabled, [hidden]'));
  const a = document.activeElement, first = f[0], last = f[f.length - 1];
  if (!first) { e.preventDefault(); return; }
  if (!panel.contains(a) || a === panel || a === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
}
