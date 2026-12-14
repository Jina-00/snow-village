import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  supabase, hasSession, signInSocial, nicknameState, saveNickname, authMessage,
  nickLength, nickValid, NICK_MAX, NICK_RE, SOCIAL_READY, PAGES, type Social,
} from '../backend/auth-client';
import { Icon } from '../ui/Icon';
import { GoogleMark, KakaoMark /* , NaverMark */ } from './BrandMarks';
import { CursorSnow } from './CursorSnow';
import { track, setUserProps, useBeacon, flushEvents } from '../track';

/** set on the way to the provider, so only a return from sign-in counts as auth_completed */
const AUTH_PENDING = 'sv-auth-pending';
/** a failed sign-in comes back with error_code in the address: read it before anything rewrites it */
const RETURN_ERROR = (() => {
  const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1));
  return q.get('error_code') || h.get('error_code') || q.get('error') || h.get('error');
})();
const errorCode = (e: unknown) => String((e as { code?: string } | null)?.code || 'unknown');

/*
 * Onboarding: landing → sign-in → nickname (first sign-up only) → the village.
 * One component for both pages: / starts on the landing, /login/ starts on the sign-in card
 * (and is where social sign-in comes back to). Moving between the two is a history entry, not
 * a page load, so the sky cross-fades into the snowfield. Design: docs/work/20261208-onboarding-redesign.
 */

export type Step = 'landing' | 'login' | 'nick';

type Flake = { left: string; size: string; op: string; dur: string; delay: string; y: string; blur: boolean };
/** the same seeded flakes as the design: 70 small ones behind, 22 big ones in front */
function flakes(n: number, seed: number, front: boolean): Flake[] {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out: Flake[] = [];
  for (let i = 0; i < n; i++) {
    const size = front ? 5 + r() * 6 : 2 + r() * 4, dur = front ? 7 + r() * 5 : 11 + r() * 10;
    out.push({
      left: (r() * 100).toFixed(2) + '%', size: size.toFixed(1) + 'px',
      op: (front ? 0.7 + r() * 0.3 : 0.45 + r() * 0.4).toFixed(2),
      dur: dur.toFixed(1) + 's', delay: '-' + (r() * dur).toFixed(1) + 's',
      blur: front && r() < 0.5, y: (r() * 96).toFixed(1) + '%',
    });
  }
  return out;
}

function Snow({ list, front }: { list: Flake[]; front?: boolean }) {
  return (
    <div class={'ob-snow' + (front ? ' ob-snow-front' : '')} aria-hidden="true">
      {list.map((f, i) => (
        <span key={i} class={'ob-flake' + (f.blur ? ' ob-blur' : '')}
          style={{ left: f.left, width: f.size, height: f.size, opacity: f.op, animationDuration: f.dur, animationDelay: f.delay, '--y': f.y }} />
      ))}
    </div>
  );
}

/** dev only: ?step=nick opens a step directly, to look at it without signing in */
const devStep = (): Step | null => {
  if (!import.meta.env.DEV) return null;
  const s = new URLSearchParams(location.search).get('step');
  return s === 'landing' || s === 'login' || s === 'nick' ? s : null;
};

/**
 * The snowman in the middle: the village's own 3D snowman (snowman3d.ts, Three.js loaded only here and lazily).
 * The still stands in until the first 3D frame, and stays if WebGL isn't there.
 */
function Snowman() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    let stop: (() => void) | null = null, gone = false;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    import('./snowman3d').then(({ mountSnowman }) => {
      if (gone || !ref.current) return;
      try { stop = mountSnowman(ref.current, { still, onReady: () => !gone && setLive(true) }); }
      catch { /* no WebGL: keep the still */ }
    }, () => { /* chunk failed to load: keep the still */ });
    return () => { gone = true; stop?.(); };
  }, []);
  return (
    <div class={'ob-snowman' + (live ? ' is-live' : '')} data-live={live ? '3d' : 'still'}>
      <picture>
        <source srcset="/landing/snowman.webp" type="image/webp" />
        <img src="/landing/snowman.png" width={792} height={574} alt="" decoding="async" fetchpriority="high" />
      </picture>
      <canvas ref={ref} class="ob-snowman-3d" aria-hidden="true" />
      <span class="sr-only">모자와 목도리를 한 눈사람</span>
    </div>
  );
}

const pathStep = (): Step => (location.pathname.startsWith(PAGES.login) ? 'login' : 'landing');

export function Onboarding({ start }: { start: Step }) {
  const solo = !supabase;
  const [step, setStep] = useState<Step>(() => devStep() ?? start);
  // with an account system, wait for the session check before showing what to press
  const [ready, setReady] = useState(solo);
  const [busy, setBusy] = useState<Social | ''>('');
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const back = useMemo(() => flakes(70, 7, false), []);
  const front = useMemo(() => flakes(22, 19, true), []);
  const cardRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);
  const reducedMotion = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  // the snowfield behind the cards isn't seen on the landing: fetch it only once the landing has loaded,
  // so it is ready for the cross-fade without competing with the sky and the snowman (page.css .ob-field-ready)
  const [fieldReady, setFieldReady] = useState(false);
  useEffect(() => {
    const go = () => { if ('requestIdleCallback' in window) requestIdleCallback(() => setFieldReady(true), { timeout: 1500 }); else setTimeout(() => setFieldReady(true), 300); };
    if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
    return () => removeEventListener('load', go);
  }, []);

  // signed in already: first sign-up → nickname, otherwise straight on to the village
  useEffect(() => {
    if (solo) return;
    const failed = RETURN_ERROR ? sessionStorage.getItem(AUTH_PENDING) as Social | null : null;
    if (failed) {
      sessionStorage.removeItem(AUTH_PENDING);
      track('auth_failed', { provider: failed, error_code: RETURN_ERROR! });
    }
    (async () => {
      try {
        if (await hasSession()) {
          const n = await nicknameState();
          const provider = sessionStorage.getItem(AUTH_PENDING) as Social | null;
          if (provider) {
            sessionStorage.removeItem(AUTH_PENDING);
            setUserProps({ auth_provider: provider });
            track('auth_completed', { provider, is_new_user: n.needed });
          }
          if (!n.needed) { await flushEvents(); location.replace(PAGES.village); return; }
          setName(Array.from(n.suggest.replace(/[^가-힣A-Za-z0-9]/g, '')).slice(0, NICK_MAX).join(''));
          setStep('nick');
        }
      } catch { /* treat as signed out */ }
      setReady(true);
    })();
  }, []);

  // browser back/forward between / and /login/
  useEffect(() => {
    const onPop = () => setStep(s => (s === 'nick' ? s : pathStep()));
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);

  // keyboard focus follows the step: the card's first control, or the nickname field
  useEffect(() => {
    if (firstStep.current) { firstStep.current = false; if (step === 'landing') return; }
    if (!ready) return;
    const el = cardRef.current?.querySelector<HTMLElement>(step === 'nick' ? 'input' : '.ob-title');
    el?.focus({ preventScroll: true });
  }, [step, ready]);

  useEffect(() => {
    document.title = step === 'landing' ? '눈사람 마을' : step === 'login' ? '로그인 · 눈사람 마을' : '이름 정하기 · 눈사람 마을';
  }, [step]);

  const goLogin = () => { track('onboarding_cta_clicked'); setError(''); setStep('login'); history.pushState({ ob: 1 }, '', PAGES.login); };
  const goLanding = () => {
    setError(''); setStep('landing');
    if (history.state?.ob) history.back(); else history.pushState(null, '', PAGES.landing);
  };
  const enterVillage = () => location.assign(PAGES.village);
  async function enterAsGuest() {
    useBeacon(true); track('guest_entered'); await flushEvents();
    enterVillage();
  }

  async function social(p: Social) {
    if (busy) return;
    if (solo) { enterVillage(); return; } // solo mode has no accounts
    setError('');
    if (!SOCIAL_READY[p]) {
      track('auth_failed', { provider: p, error_code: 'provider_not_ready' });
      setError(authMessage({ code: 'provider_not_ready' })); return;
    }
    setBusy(p);
    try {
      useBeacon(true); track('auth_started', { provider: p }); await flushEvents();
      sessionStorage.setItem(AUTH_PENDING, p);
      await signInSocial(p);
    } catch (e) {
      useBeacon(false); sessionStorage.removeItem(AUTH_PENDING);
      track('auth_failed', { provider: p, error_code: errorCode(e) });
      setError(authMessage(e)); setBusy('');
    }
  }

  const len = nickLength(name);
  const typed = name.trim();
  // jamo still being composed (ㄱ, ㅏ) are fine while typing; anything else outside the set is not
  const badChars = !!typed && !NICK_RE.test(typed.replace(/[ㄱ-ㅎㅏ-ㅣ]/g, ''));
  const ok = nickValid(name);

  async function submitNick(e: Event) {
    e.preventDefault();
    if (!ok || saving) return;
    setSaving(true); setError('');
    try {
      await saveNickname(name);
      setUserProps({}, { signup_date: new Date().toLocaleDateString('sv-SE') }); // YYYY-MM-DD, local
      track('nickname_saved', { name_length: nickLength(name) });
      await flushEvents();
      location.replace(PAGES.village);
    } catch (err) {
      track('nickname_save_failed', { error_code: errorCode(err) });
      setError(authMessage(err)); setSaving(false);
    }
  }

  const moved = step !== 'landing';
  return (
    <main class={`ob ob-${step}${fieldReady ? ' ob-field-ready' : ''}`} data-step={step}>
      <div class="ob-bg ob-bg-sky" aria-hidden="true" />
      <div class="ob-bg ob-bg-field" aria-hidden="true" />
      <div class="ob-tint" aria-hidden="true" />
      <div class="ob-shade" aria-hidden="true" />
      <div class="ob-grain" aria-hidden="true" />
      <Snow list={back} />

      <div class="ob-hl ob-hl-l" aria-hidden="true"><span>나랑</span><span>눈사람</span></div>
      <p class="ob-hl ob-hl-r" aria-hidden="true">만들래?</p>
      {step === 'landing' && <h1 class="sr-only">나랑 눈사람 만들래?</h1>}

      {/* the snowman is on the landing only; the sign-in and nickname cards stand alone on the snowfield */}
      {!moved && <Snowman />}

      {step === 'landing' && ready && (
        <button id="landing-start" type="button" class="sv-button ob-cta" onClick={goLogin}>
          눈사람 만들러 가기 <Icon name="arrow-right" size={18} />
        </button>
      )}

      {step === 'login' && ready && (
        <section id="auth" class="ob-panel" aria-labelledby="auth-title">
          <div class="sv-glass sv-card ob-card" ref={cardRef}>
            <button type="button" class="ob-back" aria-label="처음으로" onClick={goLanding}><Icon name="arrow-left" size={18} /></button>
            <Icon name="snowflake" size={30} class="ob-snowico" />
            <div>
              <h1 id="auth-title" class="ob-title" tabIndex={-1}>마을에 들어가기</h1>
              <p class="ob-sub">사용할 계정을 선택해줘</p>
            </div>
            <div class="ob-apps">
              <button id="auth-google" type="button" class="ob-app" aria-busy={busy === 'google'} disabled={!!busy} onClick={() => social('google')}>
                <span class="ob-tile ob-tile-google"><GoogleMark /></span><span>구글</span>
              </button>
              <button id="auth-kakao" type="button" class="ob-app" aria-busy={busy === 'kakao'} disabled={!!busy} onClick={() => social('kakao')}>
                <span class="ob-tile ob-tile-kakao"><KakaoMark /></span><span>카카오</span>
              </button>
              {/* 네이버 로그인은 붙이기 전까지 숨겨둔다 (auth-client.ts TODO(naver))
              <button id="auth-naver" type="button" class="ob-app" aria-busy={busy === 'naver'} disabled={!!busy} onClick={() => social('naver')}
                aria-describedby={!solo && !SOCIAL_READY.naver ? 'auth-naver-note' : undefined}>
                <span class="ob-tile ob-tile-naver"><NaverMark /></span><span>네이버</span>
              </button>
              */}
            </div>
            {/* {!solo && !SOCIAL_READY.naver && <span id="auth-naver-note" class="sr-only">준비 중</span>} */}
            <p id="auth-error" class="ob-error" role="alert">{error}</p>
            <div class="ob-divider" />
            <button id="auth-guest" type="button" class="ob-guest" onClick={enterAsGuest}>그냥 둘러볼게!</button>
          </div>
        </section>
      )}

      {step === 'nick' && ready && (
        <section id="nick" class="ob-panel" aria-labelledby="nick-title">
          <form class="sv-glass sv-card ob-card ob-card-nick" ref={cardRef as never} noValidate onSubmit={submitNick}>
            <div>
              <h1 id="nick-title" class="ob-title">이름이 뭐야?</h1>
              <p class="ob-sub">마을 사람들에게 보여질 이름이야!</p>
            </div>
            <div>
              <label class="sr-only" for="nick-input">닉네임</label>
              <input id="nick-input" class="sv-field ob-field" type="text" autocomplete="nickname" maxLength={NICK_MAX} placeholder="예: 눈송이"
                aria-describedby="nick-help" aria-invalid={badChars} value={name} onInput={e => setName(e.currentTarget.value)} />
              <p id="nick-help" class={'ob-help' + (badChars ? ' is-bad' : '')} aria-live="polite">
                <span>{badChars ? '한글, 영문, 숫자만 쓸 수 있어' : '2–10자 · 한글, 영문, 숫자'}</span><span>{len}/{NICK_MAX}</span>
              </p>
            </div>
            {error && <p class="ob-error" role="alert">{error}</p>}
            <button id="nick-submit" type="submit" class="sv-button ob-go" disabled={!ok || saving} aria-busy={saving}>
              {saving ? '잠시만…' : '눈사람 만들러 가기'} <Icon name="arrow-right" size={18} />
            </button>
          </form>
        </section>
      )}

      <Snow list={front} front />
      {/* snow from the pointer on every step (under the card once it is up), never with reduced motion */}
      {!reducedMotion && <CursorSnow />}
    </main>
  );
}
