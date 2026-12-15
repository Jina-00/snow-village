import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * The Supabase client and the sign-in calls, shared by all three pages: the landing (/),
 * the sign-in page (/login/) and the village (/village/). Nothing here touches Three.js,
 * so the landing and sign-in pages stay light. Null when the keys aren't set (solo mode).
 */
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = URL && KEY ? createClient(URL, KEY) : null;

/** where each page lives (vite.config.ts inputs) */
export const PAGES = { landing: '/', login: '/login/', village: '/village/' } as const;
const at = (path: string) => location.origin + path;

export async function hasSession() {
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}

/** social sign-in providers on the onboarding card. Naver has no built-in Supabase provider yet. */
export type Social = 'google' | 'kakao' | 'naver';
export const SOCIAL_READY: Record<Social, boolean> = { google: true, kakao: true, naver: false };

/**
 * The browser built into KakaoTalk, Instagram, Facebook, Line, Naver and Daum. Google refuses to sign
 * people in from an embedded browser (disallowed_useragent), and most shared links open in one.
 */
export function inAppBrowser(ua = navigator.userAgent): 'kakaotalk' | 'other' | null {
  if (/KAKAOTALK/i.test(ua)) return 'kakaotalk';
  return /Instagram|FBAN|FBAV|FB_IAB|Line\/|NAVER\(inapp|DaumApps/i.test(ua) ? 'other' : null;
}

/** KakaoTalk can hand the page to the phone's own browser; the others need the person to do it from the menu */
export function openOutsideKakao() {
  location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href);
}

/**
 * Kakao goes through a custom OIDC provider so that only the email is asked for: the built-in
 * one always adds nickname and profile picture to the consent screen. Scopes are set in Supabase.
 */
const PROVIDER_ID = { google: 'google', kakao: 'custom:kakao' } as const;

/**
 * Off to the provider. Everyone comes back to /login/, which decides between the nickname step
 * (first sign-up) and the village.
 */
export async function signInSocial(provider: Social) {
  if (!supabase) return;
  // TODO(naver): Supabase has no Naver provider. Needs a custom OIDC provider or an Edge Function
  // that trades Naver's code for a Supabase session; until then the button says "준비 중".
  if (provider === 'naver') throw Object.assign(new Error('naver not ready'), { code: 'provider_not_ready' });
  const { error } = await supabase.auth.signInWithOAuth({ provider: PROVIDER_ID[provider], options: { redirectTo: at(PAGES.login) } });
  if (error) throw error;
}

/** kept for callers that only know Google */
export const signInGoogle = () => signInSocial('google');

/**
 * Has this person picked a nickname yet? False only right after the first sign-up: saveNickname
 * marks user metadata (nick_set), which providers don't overwrite on later sign-ins.
 * Returns the name we already have (from Google) to fill the field with; Kakao sends only an email.
 */
export async function nicknameState(): Promise<{ needed: boolean; suggest: string }> {
  if (!supabase) return { needed: false, suggest: '' };
  const { data } = await supabase.auth.getUser();
  const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
  const raw = [meta.name, meta.full_name, meta.nickname].find(v => typeof v === 'string') as string | undefined;
  return { needed: !!data.user && meta.nick_set !== true, suggest: (raw ?? '').trim() };
}

export const NICK_MIN = 2, NICK_MAX = 10;
/** 2–10 characters, Hangul syllables, Latin letters and digits only */
export const NICK_RE = /^[가-힣A-Za-z0-9]+$/;
export const nickLength = (s: string) => Array.from(s.trim()).length;
export const nickValid = (s: string) => { const n = nickLength(s); return n >= NICK_MIN && n <= NICK_MAX && NICK_RE.test(s.trim()); };

/** Save the nickname: profiles.name (what name tags show) and the nick_set mark. */
export async function saveNickname(name: string) {
  if (!supabase) return;
  const nick = name.trim();
  if (!nickValid(nick)) throw Object.assign(new Error('bad nickname'), { code: 'bad_nickname' });
  const { data, error } = await supabase.auth.updateUser({ data: { name: nick, nick_set: true } });
  if (error) throw error;
  const id = data.user?.id;
  if (id) {
    // the row exists already (handle_new_user); RLS lets people update only their own
    const { error: e2 } = await supabase.from('profiles').update({ name: nick, updated_at: new Date().toISOString() }).eq('id', id);
    if (e2) throw e2;
  }
}

export async function signInEmail(email: string, password: string) {
  if (!supabase) return;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/**
 * Create an account. The name goes into user metadata, where the handle_new_user trigger
 * (supabase/schema.sql) picks it up for profiles.name.
 * Returns 'confirm' when the project asks people to confirm their email first.
 */
export async function signUpEmail(email: string, password: string, name: string): Promise<'in' | 'confirm'> {
  if (!supabase) return 'in';
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { name }, emailRedirectTo: at(PAGES.village) },
  });
  if (error) throw error;
  // with confirmation on, an already-registered address comes back as a user with no identities
  if (data.user && !data.user.identities?.length) throw Object.assign(new Error('already registered'), { code: 'user_already_exists' });
  return data.session ? 'in' : 'confirm';
}

export async function signOut() {
  if (supabase) await supabase.auth.signOut();
}

/** Supabase auth errors in plain Korean, for the sign-in page */
export function authMessage(e: unknown): string {
  const err = e as { code?: string; message?: string; status?: number } | null;
  const code = err?.code || '', msg = (err?.message || '').toLowerCase();
  if (code === 'invalid_credentials' || msg.includes('invalid login')) return '이메일이나 비밀번호가 맞지 않아.';
  if (code === 'email_not_confirmed' || msg.includes('not confirmed')) return '메일함에서 인증 링크를 먼저 눌러줘.';
  if (code === 'user_already_exists' || msg.includes('already registered')) return '이미 가입한 이메일이야. 로그인해줘.';
  if (code === 'weak_password' || msg.includes('password should')) return '비밀번호를 더 길게 만들어줘.';
  if (code === 'email_address_invalid' || msg.includes('invalid email')) return '이메일 주소를 다시 확인해줘.';
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || err?.status === 429) return '잠시 후 다시 해줘.';
  if (code === 'in_app_browser') return '구글 로그인은 이 앱 안에서는 안 돼. 오른쪽 위 메뉴에서 "다른 브라우저로 열기"를 눌러줘. 카카오로는 바로 들어올 수 있어!';
  if (code === 'provider_not_ready') return '네이버 로그인은 준비 중이야. 다른 계정으로 들어와 줘!';
  if (msg.includes('provider is not enabled') || code === 'validation_failed') return '이 로그인은 아직 준비 중이야. 다른 계정으로 들어와 줘!';
  if (code === 'email_provider_disabled' || code === 'signup_disabled') return '지금은 이메일 가입을 받지 않아. 구글로 계속해줘.';
  return '잘 안 됐어. 잠시 후 다시 해줘.';
}
