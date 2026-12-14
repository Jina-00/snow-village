# 눈사람 마을 (snowman-village)

여러 사람이 함께 눈덩이를 굴리고 쌓아 눈사람을 만드는 3D 웹앱. Three.js + Vite + TypeScript. 화면 UI(위 띠·도크·카드)는 Preact + `@preact/signals`로 그리고, 3D 장면과 장면 라벨은 DOM을 직접 조작한다. 공유 저장과 실시간 동기화는 Supabase가 맡고, 키가 없으면 혼자 모드(localStorage)로 돈다. UI 문구는 모두 한국어 반말로 쓴다("~해줘", "~할 수 있어", 이름에 "님" 없이).

## 명령어
- `npm run dev` — 개발 서버 (http://localhost:5173 랜딩, `/login/` 로그인, `/village/` 마을)
- `npm run build` — `tsc --noEmit && vite build`. **변경하면 반드시 통과시킨다**
- `npm run test:e2e` — Playwright E2E(`tests/e2e/`). 혼자 모드 개발 서버를 5180 포트에 직접 띄우고 데스크톱(1280×800)과 모바일(390×844 터치)에서 돈다. 화면 UI를 바꾸면 돌린다. 처음 한 번은 `npx playwright install chromium`
- `npm run build:artifact` — 마을만 HTML 한 파일로 번들(`dist/village/index.html`, Claude artifact 런타임용)
- 혼자 모드로 띄우기: `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run dev` (셸 환경변수가 .env.local보다 우선)

## 구조 (src/)
- `main.ts` — 모듈 조립과 프레임 루프
- 장면: `scene.ts` `camera.ts` `post.ts` `daynight.ts` `snowfall.ts` `village.ts`(마을과 기본 눈사람) `glowlights.ts` `materials.ts` `textures.ts`
- 월드: `world.ts`(광장·길 배치, 지형 높이 `heightAt`)
- 오브젝트: `items.ts`(눈덩이·장식 생성/적용) `decorations.ts` `snowman.ts`(어떤 눈덩이가 한 눈사람인지, `rootOf`) `footprints.ts` `trails.ts`
- 장면 라벨: `snowtags.ts`(이름표·메시지 말풍선, 프레임마다 위치) `hover.ts`(마우스 올림 외곽선·툴팁)
- 플레이어/입력: `player.ts`(방향키 이동, Q 굴리기, W 들기) `avatar.ts`(마을 사람 모형) `input.ts`(포인터) `picking.ts` `tools/{roll,carry,drag}.ts`
- UI 컴포넌트(Preact): `ui/App.tsx`(`#app`에 한 번 마운트) `ui/TopBar.tsx`(제목·광장 목록·아이콘·지금 마을에) `ui/Dock.tsx`(도크·트레이·색·굴리기 버튼) `ui/KeyGuide.tsx` `ui/CardDialog.tsx` `ui/Icon.tsx` `ui/signals.ts`(화면 UI 상태)
- 페이지: `index.html`(랜딩, `src/landing/main.tsx`) `login/index.html`(로그인·회원가입, `src/login/main.tsx`) `village/index.html`(마을, `main.ts`). 랜딩·로그인은 첫 로딩에 Three.js를 넣지 않고 `src/pages/`(온보딩 `Onboarding.tsx`: 랜딩 → 로그인 → 최초 가입 닉네임, `BrandMarks.tsx`, `page.css`, 랜딩 가운데 3D 눈사람 `snowman3d.ts`는 지연 로드. 마을 기본 눈사람과 같은 `snowman-parts.ts`·`ballgeo.ts`·`materials.ts`·`decorations.ts`를 씀)와 `backend/auth-client.ts`(Supabase 클라이언트, 구글·카카오 소셜 로그인, 닉네임 저장. 네이버는 TODO)만 쓴다. 배경·눈사람 그림은 `public/landing/`, HS산토끼체는 `public/fonts/`
- UI 로직: `ui.ts`(`setTool`·`toast`·`updateCount` 등 signal에 쓰는 함수, 단축키, 마운트) `card.ts`(카드 열기·저장·포커스 가두기) `chat.ts`(채팅 입력은 직접 조작: 한글 IME·포커스) `plazas-ui.ts` `people-ui.ts` `capture.ts` `audio.ts` + `village/index.html` + `style.css`
- 데이터: `state.ts`(전역 state, 런타임 인터페이스 Db/Room/User) `net.ts`(boot, 원격 아바타, presence/broadcast) `persist.ts`(내 문서 저장, 소유권) `local.ts`(혼자 모드 저장) `auth.ts`
- 기타: `util.ts`(DOM `$`, 난수, `num` 검사, `newId`) `debug.ts`
- 백엔드: `backend/supabase.ts`가 `window.claude` 런타임(db/room/user)을 Supabase로 흉내 낸다. 스키마와 RLS는 `supabase/schema.sql`
- 디자인 시스템(하나뿐): 값과 부품 CSS는 `src/ds/`에만 둔다. `src/ds/tokens.css`(색·간격·글꼴 토큰, 주석에 쓰임새 설명) `src/ds/glass.css`(글래스 UI 부품 `.sv-*`) `src/ds/bundle.css`(장면 라벨 등장 연출). 기준 디자인은 Figma 「눈사람 마을 · 디자인 시스템」(https://www.figma.com/design/eJXTv51JVHODognC4M2R5J)이고, 변수 이름이 토큰 이름과 같다
- 디자인 시스템 문서: `design-system/` — 원칙, 부품별 규칙(`components/<부품>/README.md`, 미리보기 `preview.html`), 아이콘. 값은 두지 않는다. `design-system/README.md`부터 읽는다

## 규칙
- 색·간격·반경·그림자는 `src/ds/tokens.css` 토큰을 쓰고 새 하드코딩 값을 만들지 않는다
- 화면 UI를 만들거나 고칠 때는 `design-system/README.md`와 해당 부품의 `design-system/components/<부품>/README.md`를 먼저 읽고 따른다. 면은 유리 판(`.sv-glass`, 도크·장식 트레이·말풍선·카드만)과 반투명 판(`.sv-flat`, 나머지 전부) 두 가지뿐이고, 글꼴은 Pretendard 하나다(예외: 온보딩 화면의 타이틀·버튼과 눈사람 카드의 제목, 흰 알약 버튼 `.sv-button`은 HS산토끼체 `--font-display`). 값은 `src/ds/tokens.css` 토큰을 쓰고, 새 토큰도 이 파일에만 추가한다(Figma 변수도 같은 이름으로 맞춘다)
- 소유권: 각 사람은 `village/<uid>` 문서 하나만 쓴다. 남의 눈사람은 수정할 수 없다(`canEdit`). 이 규칙을 깨는 변경은 하지 않는다
- 원격 데이터는 신뢰하지 않는다. 길이 자르기, 타입 검사 등 `net.ts`의 방어 패턴을 따른다
- Preact는 화면 UI에만 쓴다. 프레임마다 위치가 바뀌는 `#labels` 층(이름표·말풍선·원격 이름)은 Preact 상태로 옮기지 않는다. 게임 모듈은 컴포넌트를 직접 부르지 않고 `ui.ts` 함수나 `ui/signals.ts`를 거친다. E2E가 보는 id·aria·data 속성은 유지한다
- 성능: 프레임마다 할당을 피한다(벡터 재사용). `?off=...`와 `?pr=` 디버그 스위치는 `debug.ts`에 있다
- `.env.local`은 읽거나 커밋하지 않는다

## 작업 흐름
기능 작업은 `/ship <요구사항>`으로 기획 → 디자인 → 개발 → QA → 검토 → 커밋을 돌린다(`.claude/skills/ship`). 산출물은 `docs/work/<slug>/`에 쌓인다.

## 커밋 규칙
- **사용자 검토 승인 없이는 커밋하지 않는다.** 푸시는 사용자가 따로 요청할 때만 한다
- 한 커밋에는 논리적 변경 하나만 담는다. 기능 코드와 무관한 정리는 따로 커밋한다
- 커밋 메시지(제목과 본문)는 **한국어로** 쓴다. type 접두사와 코드 식별자(파일 이름, 함수 이름 등)만 영어 그대로 둔다
- 제목: `<type>: <요약>`. 요약은 "~ 추가", "~ 수정"처럼 명사형으로 짧게 끝내고("~했다/~한다" 쓰지 않음), 마침표 없음, 전체 50자 이내
  - type: `feat`(기능) `fix`(버그) `refactor`(동작 변화 없는 구조 변경) `perf`(성능) `style`(CSS/시각 다듬기) `docs`(문서, 기획 산출물만) `test` `chore`(설정, 의존성, 빌드)
  - 좋음: `feat: 음소거 버튼에 툴팁 추가` / `fix: 라이브 방 연결 시 위치 다시 보내기`
- 본문: 제목 다음 한 줄을 비우고, 한 줄이 한글 40자 안팎을 넘지 않게 줄을 바꾼다. **무엇을 했는지보다 왜 했는지**(문제, 원인, 선택한 방법)를 쓴다. 사소한 변경이면 생략해도 된다
- 끝에는 한 줄을 비우고 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`을 붙인다
- 스테이징은 파일 이름을 지정해서 한다(`git add -A` 금지). `.env*`, `dist/`, `.vercel/`, 스크린샷과 QA 임시 파일은 커밋하지 않는다
- `docs/work/<slug>/`의 기획·디자인·개발 노트·QA 리포트(md)는 기능 커밋과 함께 커밋하고, `qa/` 폴더(스크린샷, 스크립트)는 커밋하지 않는다
- 커밋 전에 `npm run build`가 통과해야 한다. 훅을 건너뛰지 않는다(`--no-verify` 금지), 이미 만든 커밋을 amend하지 않는다

## 브랜치 규칙
- 기능마다 최신 `master`에서 `feature/<slug>` 브랜치를 만들어 작업한다(slug는 영문 kebab-case, 예: `feature/mute-tooltip`). 버그 수정도 같은 방식으로 `feature/`를 쓴다
- `master`에 직접 커밋하지 않는다
- 기능 브랜치에서는 작업 단위마다 커밋해도 된다
- 완료(QA PASS + 사용자 검토 승인)되면 `master`로 병합한다
  1. `git checkout master`
  2. `git merge --no-ff feature/<slug>` — 병합 커밋 메시지: `merge: feature/<slug>` + 본문에 기능 한 줄 요약(한국어)
  3. 병합 후 `npm run build`가 통과하는지 확인한다
  4. `git branch -d feature/<slug>`로 병합된 브랜치를 지운다(`-D` 금지)
  5. 결과를 보고한 뒤 작업이 모두 끝났으면 세션을 닫을지 사용자에게 묻는다. 닫으라고 하면 마지막 도구 호출로 `scripts/close-session.sh`를 실행한다(30초 뒤 Claude 세션만 종료, 터미널은 남음). 남은 일이나 도는 작업이 있으면 묻지 않고, 답 없이 닫지 않는다
- 병합 충돌이 나면 혼자 풀지 말고 충돌 파일을 사용자에게 보여준다
- 원격 푸시는 사용자가 요청할 때만 한다
