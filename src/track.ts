import { initAll, track as ampTrack } from '@amplitude/unified';

/**
 * Amplitude를 아는 유일한 모듈. 이벤트 이름과 수집 범위는
 * docs/work/20261209-amplitude-analytics/event-taxonomy.md가 기준이다.
 * 키가 없으면(혼자 모드 개발, E2E, build:artifact) 아무것도 보내지 않는다.
 */
const KEY = import.meta.env.VITE_AMPLITUDE_API_KEY as string | undefined;
let ready = false;

export function initAnalytics() {
  if (!KEY) {
    // E2E는 콘솔 에러가 나면 실패하므로 warn으로 알린다
    console.warn('[amplitude] VITE_AMPLITUDE_API_KEY is not set — no events will be sent');
    return;
  }
  ready = true;
  initAll(KEY, { // 키는 첫 번째 위치 인자로 넘긴다
    serverZone: 'US',
    analytics: {
      // 텍사노미 3절: 세션·페이지 보기·유입 경로만 자동 수집
      autocapture: {
        sessions: true,
        pageViews: true,
        attribution: true,
        formInteractions: false,
        elementInteractions: false,
        fileDownloads: false,
      },
      trackingOptions: { ipAddress: false },
    },
    // 처리방침: 세션 리플레이(화면 녹화)는 하지 않는다
    sessionReplay: { sampleRate: 0 },
  });
}

export function track(name: 'ball_rolled') {
  if (ready) ampTrack(name);
}
