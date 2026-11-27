import { state, type User } from './state';
import { $ } from './util';
import { toast } from './ui';
import type { AuthUser } from './backend/supabase';

/** Sign-in button and the "로그인하면 만들 수 있어요" nudge, only shown in shared (db-backed) mode. */
let auth: AuthUser | null = null;

export function initAuth(user: User | null) {
  const isSupabase = (u: unknown): u is AuthUser => !!u && typeof (u as AuthUser).signIn === 'function';
  auth = user && isSupabase(user) ? user : null;
  const btn = $('#signin') as HTMLButtonElement;
  if (!state.db || !auth) { btn.hidden = true; return; }
  const refresh = () => { btn.hidden = auth!.signedIn(); };
  refresh();
  btn.onclick = async () => { try { await auth!.signIn(); } catch { toast('로그인하지 못했어요. 잠시 후 다시 해보세요.'); } };
}

/** nudge a signed-out visitor toward the sign-in button */
export function promptSignIn() {
  if (auth) toast('Google로 로그인하면 눈사람을 만들 수 있어요.');
}
