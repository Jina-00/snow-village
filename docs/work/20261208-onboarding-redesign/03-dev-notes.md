# 개발 노트 — 온보딩 리디자인

브랜치 `feature/onboarding-redesign` (worktree `/Users/jina/.codex/worktrees/onboarding-redesign/snowman`).
master 작업 트리의 미커밋 변경(랜딩·로그인 1차, 20261207-landing-auth)을 옮겨 온 위에서 작업했다.

## 무엇을 했나
- `src/pages/Onboarding.tsx` 한 컴포넌트로 랜딩 → 로그인 → 닉네임 흐름. `/`는 랜딩, `/login/`은 로그인 카드부터 시작.
  랜딩 → 로그인은 페이지 이동이 아니라 `history.pushState`라 별 하늘이 눈 고원으로 교차 페이드되고, 뒤로 가기도 된다.
- 눈사람은 **랜딩에만** 둔다(사용자 요청: 로그인·닉네임에서 제거). 그래서 spec의 뒤뚱 이동·말풍선은 넣지 않았다.
- 카드는 디자인 시스템의 `.sv-glass.sv-card`를 그대로 쓰고, 레이아웃·간격·문구만 디자인에서 가져왔다.
- 새 토큰(`src/ds/tokens.css` 끝, "온보딩" 묶음): `--font-display`(HS산토끼체), `--ob-night`, `--ob-display-size`,
  `--ob-text-shadow`, `--ob-cta-*`, `--shadow-ob-cta`, `--ob-drop-shadow`, `--brand-*`, `--radius-tile`.
  1차 랜딩에서만 쓰던 `--space-8/12`, `--display-size`, `--lead-*`, `--scrim-landing`은 지웠다.
- 글꼴 규칙의 예외를 `CLAUDE.md`와 `design-system/README.md`에 적었다.
- 에셋: `public/landing/`에 `bg-sky`·`bg-snowfield`(webp + jpg 대체), `snowman`(webp + png 대체),
  `public/fonts/HSSanTokki2.woff2`(KS X 1001 한글 2350자 + ASCII 서브셋, 784KB → 90KB). 예전 `scene-*.jpg`·`Scene.tsx`는 지웠다.

## 마을과 같은 느낌으로 (사용자 요청, 여러 번 다듬음)
- **안개 낀 푸른 밤**: 배경 그림(검은 별 하늘·회색 눈 고원) 위에 반투명 페리윙클 막(`.ob-tint`, `--ob-haze-*` → `--ob-sky-tint`, 불투명도 `--ob-sky-tint-strength` .75).
  사용자가 준 마을 스크린샷 색(하늘 ≈108,135,202 · 눈밭 ≈153,174,227)에 맞췄다. 결과 하늘 ≈95,123,190. 그림 파일은 그대로.
  처음엔 코발트 `screen` 막이었는데 하늘이 너무 짙고 눈이 너무 하얘서 바꿨다.
- **랜딩 위쪽 어둡게**: `.ob-shade`(`--ob-shade`, 깊은 코발트 → 58%에서 사라짐). 로그인으로 넘어가면 하늘과 함께 사라진다.
- **눈 결 그레인**: `.ob-grain`, SVG fractalNoise 두 겹(고운 반점 `--ob-grain-fine` 288px 타일 = 마을 post.ts의 1.6배 픽셀, 넓은 얼룩 `--ob-grain-soft`), overlay, `--ob-grain-strength` .5.
  z-index 2라 배경과 눈사람을 덮고 글자·버튼·카드는 위에 남는다.
- **그림자는 흰색**: 헤드라인(`--ob-text-shadow`), 버튼(`--shadow-ob-cta`, 닉네임 버튼에도), 카드 글자(`--ob-card-text-shadow`)를 흰 빛 번짐으로. 사용자 요청으로 한 번 약하게 줄였다(.22–.28).
- **더 투명한 카드**: `.ob-card`에서 유리 변수를 덮어쓴다. 면 `--ob-card-fill-*`(.10/.03), 블러 `--ob-blur-card` 12px, 너머 밝기 `--ob-dim-card` .82.
  → 감사(아래)에서 카드를 다시 맞췄다.
- 바탕색 `--ob-night` = `--night-ground`, theme-color `#1b2560`, 버튼 글자 `--ink`.
- 그래서 1440 기준 스크린샷(검은 하늘)과는 색이 다르다. 배치·크기·문구는 그대로.

## 3D 눈사람 (랜딩 가운데)
- 사용자 요청: PNG 대신 서비스에서 만드는 Three.js 눈사람. `src/pages/snowman3d.ts`가 마을 기본 눈사람을 그대로 만든다.
  눈덩이 3개, 돌 눈, 당근 코, 나뭇가지 팔, 돌 단추, 빨간 목도리, 모자.
- 공유를 위해 떼어 낸 것(마을 동작은 그대로):
  - `src/snowman-parts.ts`: `villageSnowmanParts(x, y0, z)`. `village.ts addVillageSnowman`이 이걸 쓴다.
  - `src/ballgeo.ts`: `ballGeo`. `items.ts`가 다시 내보낸다.
  - `materials.ts`: 이제 `scene.ts`에 기대지 않고 `ballGrain`을 직접 만든다. `scene.ts`가 anisotropy를 올린다.
- 조명은 마을 `scene.ts`와 같은 값이다. 하늘빛 반구광 + 따뜻한 해, Neutral 톤 매핑, 투명 캔버스, 발밑 그림자만 받는 원판.
  발밑 기준으로 ±2.2° / 3.4s 흔들리고, reduced-motion이면 멈춘다(GLB 장식이 도착할 4초만 그린 뒤 정지).
- **지연 로드**: 랜딩 첫 로딩에는 Three.js가 없다(Onboarding 8KB). 마운트 후 `import('./snowman3d')`로 받는다.
  Three.js는 마을과 같은 청크라 마을에 들어갈 때 캐시를 다시 쓴다.
  첫 프레임 전에는 PNG가 자리를 지키고, WebGL·청크 로드가 실패하면 PNG가 남는다. 상태는 `.ob-snowman[data-live="3d"|"still"]`.
- 크기: 사용자 요청으로 키웠다. 상자 높이 `min(60vh,540px)`(모바일 `min(40vh,320px)`), 카메라 맞춤 높이 3.75. 위치 bottom 22%.

## 배치 (사용자 요청으로 다듬음)
- 헤드라인은 눈사람 상자(`--sm-h` 높이, 발 위치 `--sm-foot`)를 기준으로 놓는다. 데스크톱은 모자 옆, 글자 크기도 `--sm-h`에 비례(`--ob-display-ratio`, min/max 토큰).
  그래서 화면 비율이 달라도 글자와 눈사람이 어긋나지 않는다(1440×900, 1920×1080, 1366×680, 1146×1000에서 확인).
- 모바일(≤760px): 헤드라인 세 줄 가운데 정렬, 56px, 눈사람 상자 위(64px 간격)에 쌓는다. 눈사람은 `min(36vh,300px)`, 발 19%.
  390×844에서 헤드라인 138–320px, 눈사람 상자 384px부터. 짧은 화면(664px)에서도 겹치지 않는다.
- 로그인·닉네임 카드는 모든 화면에서 정중앙(`.ob-panel` top/left 50%).

## 마우스를 따라 내리는 눈
- `src/pages/CursorSnow.tsx`: 포인터를 움직이면 지나간 자리에서 눈송이가 떨어져 흔들리다 사라진다(2.6초). 2D 캔버스 한 장, pointer-events 없음.
- 랜딩·로그인·닉네임 모두에서 나온다. 랜딩에선 맨 앞(z 5), 카드가 뜨면 카드 뒤(z 3)라 카드 글자를 가리지 않는다.
- 입자 260개 고정 풀(Float32Array)을 돌려 쓰고 프레임마다 할당하지 않는다. 남은 눈송이가 없으면 루프가 멈춘다.
- reduced-motion이면 마운트하지 않는다.
- 주의: 수명 `LIFE`는 `Math.fround(2.6)`. Float32Array에 넣은 2.6은 2.5999999가 되어 그냥 2.6과 비교하면 빈 칸을 못 알아본다(처음엔 이 때문에 아무것도 안 그려졌다).

## 인증
- `auth-client.ts`: `signInSocial('google' | 'kakao' | 'naver')`, 돌아오는 곳은 `/login/`.
  구글·카카오는 Supabase 기본 provider로 연결. **네이버는 기본 provider가 없어 TODO**(누르면 "준비 중" 안내).
- 최초 가입 판별: `user_metadata.nick_set`이 없으면 닉네임 단계. 저장하면 `profiles.name` 갱신 + `nick_set: true`.
  이 표시가 없는 **기존 가입자도 다음 로그인 때 한 번** 닉네임 화면을 본다(이름 칸에 기존 이름이 채워짐).
- 닉네임: 2–10자, 한글 음절·영문·숫자(`NICK_RE`). 조합 중인 자모는 입력 중에만 허용, 저장 버튼은 비활성.
- **이메일 로그인·가입은 새 카드에서 뺐다**(디자인에 없음). 함수는 `auth-client.ts`에 남아 있다.
- 혼자 모드(키 없음): 카드의 모든 버튼이 바로 마을로 들어간다. 닉네임 단계 없음.
- 개발 서버에서만 `?step=landing|login|nick`으로 단계를 바로 연다(QA용).
- Supabase 설정 안내는 `supabase/schema.sql` 끝(카카오 provider, Redirect URL `/login/`).

## 접근성·움직임
- `prefers-reduced-motion: reduce`: 눈은 떨어지지 않고 흩어진 채 멈춤, 3D·PNG 눈사람 흔들림 끔, 배경·카드 전환 끔.
- 단계가 바뀌면 포커스를 카드 제목(로그인)·입력칸(닉네임)으로 옮긴다. 뒤로 버튼은 히트 영역 44px.

## 디자인과 다른 점
- 닉네임 기준 스크린샷의 버튼은 흐리게(비활성처럼) 찍혀 있지만, spec대로 2자 이상이면 활성으로 둔다(캔버스가 `disabled="false"`를 비활성으로 그린 것으로 보임).
- 카드 모서리는 디자인 시스템 `--radius-card`(36px). 캔버스는 28px.
- 랜딩 헤드라인이 기준보다 약 10px 아래. spec 값(top 31%)을 따랐다. 버튼은 캔버스 최종 위치(900px 높이에서 아래 128px)에 맞춰 `bottom:14.2%`.

## 검증
- `npm run build` 통과. `tests/e2e/landing.spec.ts`(데스크톱·모바일)는 3D 눈사람이 뜨는지(`data-live="3d"`)도 본다.
- 1440×900 비교: `qa/compare-*.png`(왼쪽 디자인, 오른쪽 앱, 푸른 톤 전), 안개 톤 `qa/haze-*.png`, 그레인 확대 `qa/grain-zoom.png`, 투명 카드 `qa/glass.png`, 3D 눈사람 `qa/bigger.png`. 캡처 스크립트 `qa/capture.mjs`.
- 전체 E2E: 46 통과, 8 실패. 실패한 것만 단독 재실행하면 5개 통과(부하로 인한 시간 초과).
  남은 3개 중 `ownership.spec.ts` 2개(이름표 클릭·공 클릭으로 내 카드 열기)는 master 커밋(8c46f1a)에서도 똑같이 실패한다. 이번 작업과 무관한 기존 실패다.
  `layout.spec.ts:86`(창 좁히기)은 단독 3회 반복에서 모두 통과했다(부하 시 흔들리는 테스트).
- `landing.spec.ts` 10개 모두 통과(최신 변경 후).
- 실제 구글·카카오 로그인은 Supabase 프로젝트 설정이 필요해 확인하지 못했다.

## 감사 수정 (2026-12-09, `/impeccable audit` 14/20의 P1–P3)
- **P1 카드 작은 글자**: 그림자 없이 잰 대비 2.1–3.1:1 → 3.5–4.2:1(글자를 숨긴 배경 위에 글자 색을 합성해 픽셀로 잼).
  처음엔 너머 밝기를 .46으로 낮춰 4.6–6.6:1을 맞췄지만 카드가 너무 어둡다는 의견이 있어, 사용자가 세 안 비교(`qa/opt-compare.png`)에서 **C안**을 골랐다.
  C안: `--ob-dim-card` .68, 면을 옅은 코발트(`--ob-card-fill-*` .18/.12)로 바꿔 회색이 아닌 밤빛, 18px 미만 글자에 DESIGN.md의 코발트 그림자(`--ob-small-text-shadow`).
  부제·도움말 `--on-glass-muted` → `--on-glass-soft`, '그냥 둘러볼게!' → `--on-glass`.
  ⚠ 그림자를 빼고 재면 WCAG 4.5:1에는 못 미친다(그림자로 읽기는 쉬움). 밝기를 우선한 사용자 선택.
- **P2 앞 눈송이**: 카드 단계에서는 `.ob-snow-front`도 z 3, 카드 뒤로 지나간다(포인터 눈과 같음).
- **P2 자리 표시글**: `.ob-field::placeholder`를 `--on-glass-soft`로 하고 코발트 그림자(그림자 없이 가운데값 3.3:1).
- **P2 눈 고원 배경 지연**: 랜딩에선 `background-image`를 주지 않고, 로드 후 idle(최대 1.5초)에 `.ob-field-ready`를 붙여 받는다.
  하늘·눈사람이 먼저, 눈 고원(약 460KB)은 약 1.6초 뒤. 로그인 단계로 가면 바로 받는다.
- **P3**: 눈송이 92개의 상시 `will-change` 제거. 온보딩 글자 크기를 rem으로(브라우저 기본 글자 크기를 따름, 기본 16px에선 그대로).
  DESIGN.md에 HS산토끼체 예외, 흰 '눈빛', 온보딩 부품 설명을 추가했다.
- 확인: 빌드 통과, 검사기 세 화면 0건, `landing.spec.ts` 10개 통과. 캡처 `qa/fix-*.png`, 측정 `qa/contrast.mjs`.
