import { state, type User } from './state';
import { toast } from './ui';
import type { AuthUser } from './backend/supabase';
import { signinShown } from './ui/signals';

/** Sign-in button and the "로그인하면 만들 수 있어요" nudge, only shown in shared (db-backed) mode. */
let auth: AuthUser | null = null;

export function initAuth(user: User | null) {
  const isSupabase = (u: unknown): u is AuthUser => !!u && typeof (u as AuthUser).signIn === 'function';
  auth = user && isSupabase(user) ? user : null;
  signinShown.value = !!state.db && !!auth && !auth.signedIn();
}
/** the sign-in button (src/ui/TopBar.tsx) */
export async function signIn() {
  if (!auth) return;
  try { await auth.signIn(); } catch { toast('로그인하지 못했어요. 잠시 후 다시 해보세요.'); }
}

/** nudge a signed-out visitor toward the sign-in button (what they tried to do decides the wording) */
export function promptSignIn(msg = 'Google로 로그인하면 눈사람을 만들 수 있어요.') {
  if (auth) toast(msg);
}
