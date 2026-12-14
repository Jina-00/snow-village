import type * as Amplitude from '@amplitude/analytics-browser';
import { supabase } from './backend/auth-client';

/**
 * Amplitude를 아는 유일한 모듈. 이벤트 이름·속성·수집 범위는 구글 시트 「이벤트 텍사노미」가 기준이다.
 * 키가 없으면(혼자 모드 개발, E2E, build:artifact) 아무것도 보내지 않는다.
 * SDK는 나중에 불러오고, 그 전의 호출은 큐에 쌓아 둔다.
 */
const KEY = import.meta.env.VITE_AMPLITUDE_API_KEY as string | undefined;

type Provider = 'google' | 'kakao' | 'naver';
type None = Record<string, never>;
export interface Events {
  onboarding_cta_clicked: None;
  auth_started: { provider: Provider };
  auth_failed: { provider: Provider; error_code: string };
  auth_completed: { provider: Provider; is_new_user: boolean };
  nickname_saved: { name_length: number };
  guest_entered: None;
  village_loaded: {
    mode: 'shared' | 'solo' | 'viewer'; load_ms: number; fallback_reason: null | 'no_keys' | 'backend_unavailable';
    items_total: number; my_items: number;
  };
  signin_prompted: { action: 'build' | 'roll' | 'throw' };
  ball_rolled: { radius: number; nth_in_session: number };
  roll_cancelled: { roll_distance: number };
  snowman_stacked: { height: number; method: 'carry' | 'drag'; sec_since_first_ball: number | null };
  decoration_added: { deco_kind: string; color_index: number };
  snowman_card_saved: { has_name: boolean; name_length: number; message_length: number };
  village_left: {
    duration_s: number; balls_rolled: number; snowmen_stacked: number; decorations_added: number;
    throws: number; hits: number; max_peers: number; fps_p50: number; fps_p10: number;
  };
  save_failed: { error_code: string };
  sync_lost: None;
  client_error: { kind: 'error' | 'rejection'; message: string; source: string };
  webgl_context_lost: None;
  nickname_save_failed: { error_code: string };
  signed_out: None;
  item_erased: { kind: string; removed_count: number };
  snowman_card_opened: { is_mine: boolean; has_name: boolean; has_message: boolean };
  chat_sent: { length: number };
  snowball_thrown: None;
  plaza_traveled: { from_plaza: string; to_plaza: string };
  photo_taken: { is_saved: boolean };
}
type Props<K extends keyof Events> = Events[K] extends None ? [] : [Events[K]];
type Sdk = typeof Amplitude;

let sdk: Sdk | null = null;
let ready: Promise<void> | null = null;
let queue: ((a: Sdk) => void)[] | null = [];
let villageContext: (() => Record<string, unknown>) | null = null;

function run(fn: (a: Sdk) => void) {
  if (!ready) return;
  if (sdk) fn(sdk); else queue?.push(fn);
}

const page = () => (location.pathname.startsWith('/village') ? 'village' : location.pathname.startsWith('/login') ? 'login' : 'landing');
const isTouch = () => matchMedia('(pointer: coarse)').matches;

/** 문자열은 100자, client_error.message만 200자 */
function clip(props: Record<string, unknown>) {
  for (const k in props) {
    const v = props[k];
    if (typeof v === 'string') props[k] = v.slice(0, k === 'message' ? 200 : 100);
  }
  return props;
}

export function track<K extends keyof Events>(name: K, ...[props]: Props<K>) {
  if (!ready) return;
  const all = clip({ page: page(), app_version: __APP_VERSION__, is_touch: isTouch(), ...villageContext?.(), ...props });
  const time = Date.now(); // 큐에 머문 시간만큼 밀리지 않게
  run(a => a.track(name, all, { time }));
}

/** 마을만: mode, plaza, peers_count를 모든 이벤트에 붙인다 */
export function setVillageContext(fn: () => Record<string, unknown>) { villageContext = fn; }

export function setUserProps(set: { auth_provider?: Provider; is_touch?: boolean }, setOnce: { signup_date?: string } = {}) {
  run(a => {
    const id = new a.Identify();
    for (const [k, v] of Object.entries(set)) id.set(k, v);
    for (const [k, v] of Object.entries(setOnce)) id.setOnce(k, v);
    a.identify(id);
  });
}
export function addUserProp(name: 'snowmen_stacked_total', by = 1) {
  run(a => a.identify(new a.Identify().add(name, by)));
}
export function resetUser() { run(a => a.reset()); }

/** 곧 다른 페이지로 넘어갈 때 이벤트가 끊기지 않게 beacon으로 보낸다 */
export function useBeacon(on: boolean) { run(a => a.setTransport(on ? 'beacon' : 'fetch')); }
export async function flushEvents(timeout = 700) {
  if (!ready) return;
  await Promise.race([
    ready.then(async () => { await sdk?.flush().promise; }).catch(() => {}),
    new Promise<void>(done => setTimeout(done, timeout)),
  ]);
}

/**
 * 로그인한 계정의 uid와 처리 정지 여부. getSession이 끝나면 로그인 토큰이 주소에서 지워진 뒤라
 * 페이지 보기 자동 수집에 섞이지 않는다.
 */
async function account(): Promise<{ uid?: string; off: boolean; signedOut?: boolean }> {
  if (!supabase) return { off: false };
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return { off: false, signedOut: true };
  const { data: off, error } = await supabase.rpc('my_analytics_off');
  if (error) return { off: false }; // 확인할 수 없으면 계정에 묶지 않고 보낸다
  return { uid, off: off === true };
}

async function load(key: string) {
  const who = await account().catch((): Awaited<ReturnType<typeof account>> => ({ off: false }));
  if (who.off) { queue = null; return; } // 처리 정지를 요청한 계정: SDK를 불러오지도 않는다
  const a = await import('@amplitude/analytics-browser');
  a.init(key, who.uid, {
    serverZone: 'US',
    // 수집 범위는 시트와 이 코드만 정한다: 대시보드의 원격 설정이 덮어쓰지 않게 끈다
    remoteConfig: { fetchRemoteConfig: false },
    // 시트 'SDK 설정': 세션·페이지 보기·유입 경로만 자동 수집 (세션 리플레이 등 다른 플러그인은 넣지 않는다)
    autocapture: {
      sessions: true,
      pageViews: true,
      attribution: true,
      formInteractions: false,
      elementInteractions: false,
      fileDownloads: false,
      pageUrlEnrichment: false,
      networkTracking: false,
      webVitals: false,
      frustrationInteractions: false,
    },
    trackingOptions: { ipAddress: false },
  });
  if (who.signedOut && a.getUserId()) a.reset();
  sdk = a;
  queue?.forEach(fn => fn(a));
  queue = null;
}

const MAX_SAME_ERROR = 3;
const seen = new Map<string, number>();
function reportError(kind: 'error' | 'rejection', message: string, source: string) {
  const n = seen.get(message) ?? 0;
  if (n >= MAX_SAME_ERROR) return;
  seen.set(message, n + 1);
  track('client_error', { kind, message, source });
}

export function initAnalytics() {
  if (!KEY) {
    // E2E는 콘솔 에러가 나면 실패하므로 warn으로 알린다
    console.warn('[amplitude] VITE_AMPLITUDE_API_KEY is not set — no events will be sent');
    return;
  }
  if (ready) return;
  ready = load(KEY).catch(e => { queue = null; console.warn('[amplitude] failed to load', e); });
  addEventListener('error', e => reportError('error', e.message, (e.filename || '').split('?')[0].split('/').pop() || ''));
  addEventListener('unhandledrejection', e => reportError('rejection', String((e.reason as Error)?.message ?? e.reason), ''));
}
