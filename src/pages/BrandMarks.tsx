/*
 * Sign-in marks, drawn to each company's own sign-in button guidelines (colours and shapes unchanged):
 * - Google: the four-colour "G" (Google Identity · Sign in with Google branding guidelines)
 * - Kakao: the black speech-bubble symbol on #FEE500 (Kakao Developers · 카카오 로그인 디자인 가이드)
 * - Naver: the white "N" on #03C75A (NAVER Developers · 네이버 로그인 버튼 사용 가이드)
 * The tile colours are tokens (--brand-*). If a guide's asset changes, swap the path here.
 */
export function GoogleMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.2-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export function KakaoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true">
      <path fill="var(--brand-kakao-ink)" d="M9 1.2C4.03 1.2 0 4.31 0 8.15c0 2.39 1.56 4.5 3.93 5.75l-1 3.65c-.09.32.28.58.56.39l4.38-2.89c.37.04.75.06 1.13.06 4.97 0 9-3.11 9-6.96C18 4.31 13.97 1.2 9 1.2" />
    </svg>
  );
}

export function NaverMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#fff" d="M16.273 12.845 7.376 0H0v24h7.726V11.156L16.624 24H24V0h-7.727v12.845z" />
    </svg>
  );
}
