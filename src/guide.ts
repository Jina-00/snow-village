import { h, render } from 'preact';
import { clearKeys, endRoll } from './player';
import { hoverSnowman } from './hover';
import { isViewer } from './persist';
import { trapFocus, cycleTab } from './modal';
import { VillageGuide, guideCards } from './ui/VillageGuide';
import { villageGuide } from './ui/signals';

/*
 * The village guide: five cards shown once, on the first visit (design-system VillageGuide).
 * Someone who can only look around (signed out in the shared village) gets the first and last card,
 * and still sees all five once they can build.
 */
const SEEN = 'snowman-guide-v1'; // 'viewer': saw the short one · 'full': saw all of it
let root: HTMLElement;

export function moveGuide(by: number) {
  const g = villageGuide.value; if (!g) return;
  const step = g.step + by;
  if (step >= 0 && step < guideCards(g.viewer).length) villageGuide.value = { ...g, step };
}
export function closeGuideCards() {
  const g = villageGuide.value; if (!g) return;
  villageGuide.value = null; trapFocus(root, false);
  try { localStorage.setItem(SEEN, g.viewer ? 'viewer' : 'full'); } catch { /* storage blocked: it shows again next time */ }
  document.querySelector<HTMLElement>('#c')?.focus();
}

/** call once boot has settled who I am (viewer or not) */
export function initGuide() {
  const viewer = isViewer();
  let seen: string | null = null;
  try { seen = localStorage.getItem(SEEN); } catch { /* treat as a first visit */ }
  if (seen === 'full' || (seen === 'viewer' && viewer)) return;

  root = document.createElement('div'); root.id = 'guide-root'; document.body.append(root);
  render(h(VillageGuide, {}), root);
  // while the guide is open nothing else hears the keyboard: no walking, no shortcuts
  addEventListener('keydown', e => {
    if (!villageGuide.value) return;
    if (e.key === 'Escape') { e.preventDefault(); closeGuideCards(); }
    else if (e.key === 'Tab') cycleTab(root.querySelector<HTMLElement>('.sv-card')!, e);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); moveGuide(e.key === 'ArrowLeft' ? -1 : 1); }
    e.stopImmediatePropagation();
  }, true);
  addEventListener('keyup', e => { if (villageGuide.value) e.stopImmediatePropagation(); }, true);

  hoverSnowman(null); clearKeys(); endRoll();
  villageGuide.value = { step: 0, viewer };
  trapFocus(root, true);
}
