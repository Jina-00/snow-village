import { state, type User } from './state';
import { toast } from './ui';
import type { AuthUser } from './backend/supabase';
import { PAGES } from './backend/auth-client';
import { signinShown, signoutShown } from './ui/signals';
import { track, resetUser, useBeacon, flushEvents, type Events } from './track';

/**
 * Sign-in / sign-out buttons and the "로그인하면 만들 수 있어" nudge, only in shared (db-backed) mode.
 * Signing in itself happens on its own page (/login/, src/login/main.tsx).
 */
let auth: AuthUser | null = null;

export function initAuth(user: User | null) {
  const isSupabase = (u: unknown): u is AuthUser => !!u && typeof (u as AuthUser).signedIn === 'function';
  auth = user && isSupabase(user) ? user : null;
  signinShown.value = !!state.db && !!auth && !auth.signedIn();
  signoutShown.value = !!auth && auth.signedIn();
}

/** the sign-in button (src/ui/TopBar.tsx): over to the sign-in page */
export function signIn() {
  location.assign(PAGES.login);
}

/** the sign-out button: supabase.ts sends everyone who signs out back to the landing page */
export async function signOut() {
  if (!auth) return;
  try {
    useBeacon(true);
    await auth.signOut();
    track('signed_out');
    await flushEvents(); // before reset, or the event loses its user id
    resetUser();
  } catch { toast('로그아웃하지 못했어. 잠시 후 다시 해줘.'); }
}

/** nudge a signed-out visitor toward the sign-in button (what they tried to do decides the wording) */
export function promptSignIn(action: Events['signin_prompted']['action'], msg = '로그인하면 눈사람을 만들 수 있어. 위의 로그인 버튼을 눌러줘.') {
  if (!auth) return;
  toast(msg);
  track('signin_prompted', { action });
}
