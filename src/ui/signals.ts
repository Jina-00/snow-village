import { signal } from '@preact/signals';
import type { DecoKind, Tool } from '../state';
import type { FeedbackKind } from '../backend/feedback-client';

/**
 * Screen UI state as signals. The game modules keep calling the plain functions in ui.ts
 * (setTool, toast, updateCount …), which write here; the Preact components in src/ui/ read these.
 * Nothing in the per-frame scene labels (#labels) goes through here.
 */
export const tool = signal<Tool>('none');
export const deco = signal<DecoKind>('stone');
export const color = signal(0);
/** phones: the key guide starts open and folds once you walk */
export const guideOpen = signal(true);
export const toastText = signal('');
export const toastShown = signal(false);
export const rolling = signal(false);
/** the throw button rests (0.6 s) after a throw: its icon dims */
export const throwCooling = signal(false);
export const muted = signal(false);
export const count = signal(0);
/** id of the plaza I'm standing in, and whether the plaza list is open */
export const plazaId = signal('');
export const plazaOpen = signal(false);
/** bumped when the plaza head-counts may have changed (read plazaCounts() after it) */
export const plazaTick = signal(0);
/** bumped when the people in the room, their names or the connection changed */
export const peopleTick = signal(0);
export const signinShown = signal(false);
/** signed in (shared mode): the sign-out icon in the top bar */
export const signoutShown = signal(false);

function media(q: string) {
  const m = matchMedia(q), s = signal(m.matches);
  // read live, not once at load: devtools device mode or a convertible can switch mid-session
  m.addEventListener('change', () => (s.value = m.matches));
  return s;
}
/** phones (Mobile design): the key guide sits under the title instead of in the dock */
export const narrow = media('(max-width:560px)');
export const coarse = media('(pointer:coarse)');
/** the first-visit village guide: which of its cards is showing, and for whom; null when closed */
export const villageGuide = signal<{ step: number; viewer: boolean } | null>(null);
/** the snowman whose card is open, or null */
export const cardFor = signal<string | null>(null);
/** the feedback card: who may send (null: no entry at all, known after boot), and what it is showing */
export const feedbackAvail = signal<'send' | 'signin' | null>(null);
export const feedbackOpen = signal(false);
export const feedbackKind = signal<FeedbackKind | null>(null);
export const feedbackSending = signal(false);
export const feedbackError = signal('');
