import { h, render } from 'preact';
import { isViewer } from './persist';
import { clearKeys, endRoll, currentPlaza } from './player';
import { hoverSnowman } from './hover';
import { trapFocus, cycleTab } from './modal';
import { toast, onOpenFeedback } from './ui';
import { FB } from './debug';
import { supabase } from './backend/auth-client';
import { sendFeedback, FEEDBACK_KINDS, type FeedbackKind, type FeedbackResult } from './backend/feedback-client';
import { FeedbackDialog } from './ui/FeedbackDialog';
import { cardFor, villageGuide, coarse, narrow, feedbackOpen, feedbackAvail, feedbackKind, feedbackSending, feedbackError } from './ui/signals';

/** The feedback card (design-system FeedbackDialog, src/ui/FeedbackDialog.tsx): a note to the developer. */

/** what I've typed but not sent. Memory only: a contact address is never left on the device */
export const draft = { body: '', contact: '' };
const ERRORS: Record<Exclude<FeedbackResult, 'ok'>, string> = {
  fail: '지금은 보낼 수 없어. 잠시 뒤에 다시 해줘.',
  too_soon: '조금 쉬었다가 다시 보내줘.',
  daily_limit: '오늘은 더 보낼 수 없어. 내일 다시 보내줘.',
  signin: '로그인이 풀렸어. 다시 로그인하고 보내줘.',
};
let root: HTMLElement;
let openedAt = 0; // like the snowman card: ignore the click that trails the opening tap

/** who can send: nobody without a server (solo, artifact), signed-out visitors are asked to sign in */
function feedbackAvailable(): 'send' | 'signin' | null {
  if (FB) return 'send'; // dev server only: pretend to be signed in
  if (window.claude?.use || !supabase) return null;
  return isViewer() ? 'signin' : 'send';
}

export function openFeedback() {
  if (!feedbackAvail.value || feedbackOpen.value || cardFor.value != null || villageGuide.value) return;
  openedAt = performance.now();
  hoverSnowman(null); clearKeys(); endRoll();
  feedbackOpen.value = true;
  document.body.classList.add('card-open'); trapFocus(root, true);
}
export function closeFeedback() {
  if (!feedbackOpen.value) return;
  feedbackOpen.value = false; feedbackError.value = '';
  document.body.classList.remove('card-open'); trapFocus(root, false);
  document.querySelector<HTMLElement>('#c')?.focus();
}
export function onScrimClick() { if (performance.now() - openedAt > 500) closeFeedback(); }

export function pickKind(k: FeedbackKind) {
  if (feedbackSending.value) return;
  feedbackKind.value = k; feedbackError.value = '';
}

/** what the fields hold at the moment of pressing 보내기 (a Korean syllable still composing is in there) */
export async function submitFeedback(body: string, contact: string) {
  const kind = feedbackKind.value;
  if (feedbackSending.value || !kind || !body.trim()) return;
  draft.body = body; draft.contact = contact;
  feedbackError.value = ''; feedbackSending.value = true;
  const device = coarse.value || narrow.value ? 'phone' : 'desktop';
  const result = await (FB ? pretend(FB) : sendFeedback({ kind, body, contact, device, plaza: currentPlaza().id }))
    .catch((): FeedbackResult => 'fail');
  feedbackSending.value = false;
  if (result === 'ok') {
    draft.body = ''; draft.contact = ''; feedbackKind.value = null;
    closeFeedback();
    toast(contact.trim() ? '보냈어! 적어 준 연락처로 답장할게.' : '보냈어! 고마워.');
  } else if (feedbackOpen.value) feedbackError.value = ERRORS[result];
  else toast(ERRORS[result]); // closed while sending: the draft stays for next time
}
/** ?fb= (debug.ts): answer like the server would, without one */
const pretend = (fb: NonNullable<typeof FB>) => new Promise<FeedbackResult>(done =>
  setTimeout(done, 300, fb === 'ok' ? 'ok' : fb === 'rate' ? 'too_soon' : 'fail'));

/** call once boot has settled who I am */
export function initFeedback() {
  const avail = feedbackAvailable();
  if (!avail) return;
  root = document.createElement('div'); root.id = 'feedback-root'; document.body.append(root);
  render(h(FeedbackDialog, {}), root);
  onOpenFeedback(openFeedback);
  feedbackAvail.value = avail;
  // while the card is open nothing else hears the keyboard. Stopping here also keeps the event from the
  // card's own fields, so the keys that need handling (contact Enter, arrows on the chips) are handled here
  addEventListener('keydown', e => {
    if (!feedbackOpen.value) return;
    const t = e.target as HTMLElement;
    if (e.key === 'Escape') { if (!e.isComposing) { e.preventDefault(); closeFeedback(); } }
    else if (e.key === 'Tab') cycleTab(root.querySelector<HTMLElement>('.sv-card')!, e);
    else if (e.key === 'Enter' && t.id === 'fb-contact') {
      e.preventDefault(); // never submits from here
      if (coarse.value && !e.isComposing && e.keyCode !== 229) t.blur(); // put the keyboard away so 보내기 shows
    } else if (e.key.startsWith('Arrow') && t.getAttribute('role') === 'radio') {
      e.preventDefault();
      if (!feedbackSending.value) {
        const by = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1, n = FEEDBACK_KINDS.length;
        const next = FEEDBACK_KINDS[(FEEDBACK_KINDS.indexOf(t.dataset.kind as FeedbackKind) + by + n) % n];
        pickKind(next);
        root.querySelector<HTMLElement>(`[data-kind="${next}"]`)?.focus();
      }
    }
    e.stopImmediatePropagation();
  }, true);
  addEventListener('keyup', e => { if (feedbackOpen.value) e.stopImmediatePropagation(); }, true);
}
