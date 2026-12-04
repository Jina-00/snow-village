# QA 리포트: 메인 화면 UI 글래스 디자인 시스템 교체 (feature/main-screen-wireframe, 7262046)
결과: PASS (3차 QA 기준. 1·2차 FAIL은 아래 기록)

FAIL: AC-11, AC-12, AC-14, AC-17. 기획과 다름: AC-1~8, AC-15, AC-18, AC-19, AC-20, AC-21, AC-22. 수동 확인 필요: AC-9, AC-10.

판정 기준: `01-plan.md`의 수용 기준을 본다. `02-design.md`는 없다. 실제 구현은 `design-system/`(글래스 UI)과 그 부품 README를 따른다. 구현이 기획과 다르지만 디자인 시스템과 맞고 기능도 깨지지 않은 경우는 FAIL이 아니라 "기획과 다름"으로 적었다. 글꼴 AC는 기획서의 HS활공굴림이 아니라 Pretendard(`"Pretendard Variable"`, `--font-ui`)를 기준으로 봤다.

## build
- `npm run build`(`tsc --noEmit && vite build`) 통과. `npx tsc --noEmit`도 따로 돌려 통과를 확인했다.

## 스모크
- 5173 포트에는 이 QA 전부터 다른 vite 서버(PID 73003)가 떠 있었다. 이 서버의 환경변수는 확인할 수 없어서 혼자 모드라고 보장할 수 없었다. 그래서 `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY=`로 5174 포트에 서버를 따로 띄워 검사하고 끝난 뒤 껐다. 73003은 건드리지 않았다.
- `qa/run_smoke.py`(smoke.py를 5174 포트로 실행): 9개 항목 모두 PASS, 종료 코드 0
  - 캔버스 1280×800, WebGL 컨텍스트 있음, `#title #tools #dock #count #mode` 있음, `#mode`="혼자 보는 중 · 이 브라우저에 저장"
  - 콘솔 error 0, pageerror 0. warning은 SwiftShader의 `GPU stall due to ReadPixels`뿐이다(헤드리스 렌더러 메시지라 판정에서 뺐다)
- 시나리오 전체(데스크톱과 모바일): 콘솔 error 0, pageerror 0
- 스크린샷: `qa/smoke-initial.png`, `qa/smoke-walked.png`, 결과 파일 `qa/smoke.json`

## 수용 기준
스크립트: `qa/scenarios.py`(결과 `qa/results.json`), `qa/extra.py`(결과 `qa/extra.json`), `qa/toast_overlap.py`. 겹침 검사 대상은 `#title #plazas #hud-icons #people #toast #chat #keys #colors #tray #tools #btn-roll #snowcard .sv-card`이다. 기획서의 `#hint`는 이번 구현에서 `#keys`(KeyGuide)로 바뀌었다. 사진·소리 버튼(`#hud-icons`)과 굴리기 버튼(`#btn-roll`)은 새로 생긴 부품이라 검사에 넣었다.

| AC | 결과 | 근거(스크린샷/로그) | 재현 절차(FAIL일 때) |
|---|---|---|---|
| AC-1 | 기획과 다름 | `02-design.md`가 없다. 대신 `wireframe.html`과 `design.html`(HTML 시안)이 있다. ASCII가 아니고, 1280과 390 기본 상태는 있다 | |
| AC-2 | 기획과 다름 | 시안에는 기본, 카드(내 것), 남의 눈사람, 꾸미기 상태만 있다. 채팅 열림과 토스트 상태는 없다(`grep 채팅/토스트` 결과 0) | |
| AC-3 | 기획과 다름 | 390 폭 예산 숫자, 보기 전용 그림, 6명 이상 그림이 없다(`grep 보기 전용` 결과 0) | |
| AC-4 | 기획과 다름 | 상태별로 "겹치지 않는 이유"를 적은 줄이 없다 | |
| AC-5 | 기획과 다름 | 면적 추정치가 없다. 실측은 AC-13 참고 | |
| AC-6 | 기획과 다름 | 역할, 우선순위, 표면 표가 시안에 없다. 표면 규칙은 design-system README(유리/반투명)로 바뀌었다 | |
| AC-7 | 기획과 다름 | `design.html`에 "새 토큰 제안" 절이 있다. 부품별 매핑은 design-system `tokens.css` 주석이 대신한다 | |
| AC-8 | 기획과 다름 | 선택 표현은 `chip-fill-on`과 `shadow-chip-on`이다(design-system README). lamp는 메시지 점과 내 메시지에만 쓴다. hold 표현은 터치 굴리기 버튼 `aria-pressed`뿐이다 | |
| AC-9 | 수동 확인 필요 | 승인 기록이 저장소에 없다. 코드와 문서가 커밋 하나(7262046)에 같이 들어 있어서 "승인 전 src 변경 없음"을 git으로 확인할 수 없다 | |
| AC-10 | 수동 확인 필요 | 상태별 스크린샷을 다 찍어 두었다(아래 목록). 와이어프레임과 맞는지는 눈으로 판단해야 한다 | |
| AC-11 | **FAIL** | 데스크톱은 기본, 광장 목록, 광장 목록+토스트, 토스트, 채팅, 트레이, 카드 모두 겹침 0이다. 모바일에서는 **광장 목록 + 토스트가 `#plazas`∩`#toast` 122.5×54px로 겹친다**(`qa/shot-mob-plazas-toast-long.png`, `qa/toast_overlap.py`). 토스트가 "1명"과 "삼나무 광장" 줄을 가린다 | 390×844에서 `#where`를 탭해 광장 목록을 연다. 근처에 내 눈사람이 없는 곳에서 E(또는 M, 장식 선택 등 토스트가 뜨는 동작)를 누르면 토스트(top 76px)가 목록(y 62~223) 위에 뜬다 |
| AC-12 | **FAIL** | (a) 기획대로 가짜 칩 8개를 넣으면 `#people`이 x=-29, 폭 407로 화면 밖까지 넘치고 `#title`과 80×42px 겹친다(`qa/shot-mob-people8-plazas.png`, `qa/shot-mob-signin-plazas.png`). (b) 실제 `renderChips` 상한(모바일 3명 + "+5", 이름 8자 + …)대로 넣어도 `#title`과 `#people`이 2.2×42px 겹친다. 이름이 한 글자씩 세로로 줄바꿈되고 "Google로 로그인"도 3줄로 깨진다. 사진·소리 아이콘은 아래로 밀린다(`qa/shot-mob-real3-plazas.png`). (c) 2명("나", "진아")만 있어도 "눈사람 0"이 2줄, "진아"가 세로로, 로그인 버튼이 2줄로 깨진다. 박스 겹침은 0이다(`qa/shot-mob-people2.png`). (d) 로그인 버튼과 "나"만 있는 보기 전용 흉내는 겹침 0이다(`qa/shot-mob-signin-only.png`) | 390×844에서 `#people`의 hidden을 풀고 `#chips`에 `.who` 3개(8자 이름)와 `.more`("+5")를 넣은 뒤 `#where`를 탭한다. `qa/extra.py`로 재현할 수 있다 |
| AC-13 | PASS | 기본 상태에서 보이는 부품 면적 합: 데스크톱 5.06%(기준 10% 이하), 390×844 15.3%(기준 22% 이하). `results.json` → `default.area_pct` | |
| AC-14 | **FAIL** (Pretendard 기준) | `document.fonts.check('14px "Pretendard Variable"')`=true이고 Pretendard Variable이 로드되어 있다. `#title #where #plazas button #people .who #signin #toast #keys #tools button #tray button #snowcard input/textarea/h2 .sv-save .hovertip`은 모두 `"Pretendard Variable", …`이다. **`#chat-input`만 `Arial`이다.** 글자가 없는 아이콘 버튼 `#colors button`과 `.sv-close`도 Arial이지만 보이는 글자가 없어 영향이 없다. 기획서의 `HSHwalgongGulim`은 어디에도 없다(기획과 다름: 글꼴이 Pretendard로 바뀜) | 아무 화면에서나 Enter를 눌러 채팅을 열고 `getComputedStyle(#chat-input).fontFamily`를 확인한다. 한글 입력이 시스템 대체 글꼴로 나온다 |
| AC-15 | 기획과 다름 | `Jua`, `Gowun`, 옛 자체 변수 9개는 0건이다(`--night-ground`는 ds 토큰이라 해당하지 않는다). `index.html`에 `fonts.googleapis`가 없다. 다만 `style.css`에 사용자 정의 속성 정의가 2건 있다: 21행 `#plazas{--dim-flat:var(--dim-menu);--blur-flat:var(--blur-menu)…}`, 55행 `#btn-roll[aria-pressed="true"]{--glass-fill-top:var(--chip-fill-on)}`. 새 값이 아니라 ds 토큰을 부품 안에서 덮어쓰는 design-system 방식이지만, AC 문장("정의가 없다")과는 맞지 않는다 | |
| AC-16 | PASS | `src/style.css`에 hex, `rgb()`, `rgba()`가 0건이다. 새 토큰(`--dim-menu`, `--blur-menu`, `--deco-0~3` 등)에는 `tokens.css`에 쓰임새 주석이 붙어 있다. 참고로 `src/ds/glass.css`(design-system `bundle.css`를 옮긴 파일)에는 하드코딩 색이 47건 있다 | |
| AC-17 | **FAIL** | 390×844 터치 에뮬레이션(`pointer:coarse`=true) 측정값. 통과: 도구 64×56, 장식 60×52, 카드 닫기 44×44, 사진·소리 44×44, 굴리기 68×68. 미달: **`#where` 106×30**, **`#signin` 110×30**, **색 견본 32×32**, **광장 목록 버튼 200×29** | 390×844, hasTouch로 열고 꾸미기 → 단추를 누른 뒤 `#colors .sv-swatch`, `#where`, `#plazas button`의 `getBoundingClientRect()`를 잰다 |
| AC-18 | 기획과 다름 (부분 PASS) | PASS: 꾸미기를 누르면 트레이가 도구 바로 위 8px에 펼쳐진다(`qa/shot-mob-tray.png`). 말하기를 누르면 채팅 입력이 보인다. E로 카드를 열면 도크와 굴리기 버튼이 숨고, 아래 시트가 높이 411px(48.7%)로 화면 아래에 붙는다(`qa/shot-mob-card.png`). 다름: 채팅을 열어도 키 안내(`#keys`, 기획의 "힌트")가 숨지 않는다(`qa/shot-mob-chat.png`). 겹침은 없다 | |
| AC-19 | 기획과 다름 | 카드가 오른쪽 열이 아니라 가운데 모달이다(x 410~870, y 216~583, `qa/shot-desk-card.png`). design-system `CardDialog` README("데스크톱은 가운데 모달")를 따른 것이다. 열려 있는 동안 도크는 숨고 위 띠와는 겹치지 않는다 | |
| AC-20 | 기획과 다름 (나머지 PASS) | PASS: G 열기/닫기(`#where` aria-expanded 연동), E 카드, Enter 채팅, Esc로 채팅·카드·도구 닫기, 3 꾸미기, 4 지우기, Z X C V B N H 장식 7종, P 사진(다운로드 발생, "사진을 저장했어요."), M 소리(aria-pressed, aria-label 변경), 카드 저장 후 토스트 "'눈돌이' 이름으로 저장했어요.", 스크림 탭으로 닫기, 콘솔 에러 0. 다름: 1과 2 키(둘러보기, 붙이기)가 없어져 눌러도 반응이 없다. 터치 굴리기 버튼이 토글이 아니라 누르고 있는 동안만 켜진다(누르는 중 aria-pressed=true, 떼면 false). 남의 눈사람 카드가 없어졌다(회귀 의심 참고) | |
| AC-21 | 기획과 다름 (부분 PASS) | 혼자 모드에서 `#people`이 숨는다(PASS). 모드 라벨 `#mode`는 `sr-only`라서 화면에 보이지 않는다. 모바일에서도 짧은 "혼자"가 아니라 "혼자 보는 중 · 이 브라우저에 저장"이다. design-system `TitlePanel`은 장소와 눈사람 수만 보여 주도록 정해져 있다 | |
| AC-22 | 기획과 다름 | `#toast`, `#snowcard`, `.sv-card` 모두 보통 모드와 reduce 모드 똑같이 `transition: all 0s`(전환 없음), `animation: none`이다(`results.json` → `motion`). 움직임은 원래 없어서 요구는 사실상 충족되지만, 기획이 남기라고 한 "투명도 전환"도 없다 | |
| AC-23 | PASS | `npm run build` 통과 | |

### 사용자가 따로 요청한 확인
- 390px 위쪽 패널 겹침: 혼자 모드 기본 상태(제목 182px, 아이콘 90px)는 겹침 0이다. 접속자 패널이 보이는 공유 모드 배치에서는 AC-12대로 겹치거나 줄이 깨진다. → FAIL
- 채팅 열림, 장식 트레이 펼침, 눈사람 카드 열림: 두 뷰포트 모두 겹침 0이다. 390 트레이는 내용 폭 432 > 보이는 폭 378이라 가로로 스크롤된다. "목도리"가 잘리는데 더 있다는 표시가 없다(`qa/shot-mob-tray.png`)
- 토스트 위치: 위 가운데, top = safe-area + 76px로 고정되어 있다(`src/style.css` 36행). 기획(도크 안 힌트 칸)과 다르다. 1280에서는 광장 목록과 만나지 않지만 390에서는 겹친다(AC-11)
- 콘솔 에러: 스모크와 시나리오 전체에서 error 0, pageerror 0
- 키보드: 방향키 걷기에서 오류가 없다. Q를 누른 채 ↑ 1.8초 → `#count` 0→1(데스크톱, 모바일 모두). W 들기 → ← 걷기 → W 놓기 → localStorage `snowman-village-v1`에 저장된 눈덩이 좌표가 바뀐다. 모두 PASS
- 포커스 표시: 아래 "접근성" 참고

## 접근성
- PASS: 포커스 링. Tab 순서는 `#where` → 사진 → 소리 → 꾸미기 → 지우기 → 말하기이고, 모두 `:focus-visible`에서 `outline: 2px solid rgb(243,246,255)`가 표시된다(`qa/shot-desk-focus-first.png`, `qa/shot-desk-focus-tools.png`)
- PASS: 채팅을 열면 `#chat-input`에 포커스가 가고, Esc로 닫으면 `#c`로 돌아온다. 카드를 열면 `#sc-name`에 포커스가 가고, 닫으면 `#c`로 돌아온다
- PASS: 카드는 `role="dialog"`, `aria-modal="true"`, `aria-labelledby="sc-title"`("내 눈사람 카드")이다. `#toast`는 `role="status"`이다. `#btn-sound`는 aria-pressed와 aria-label이 상태에 따라 바뀐다. `#where`의 aria-expanded가 목록 열림과 맞게 바뀐다
- **문제: 카드에 포커스 가두기가 없다.** `aria-modal="true"`인데 Tab을 누르면 `sc-msg → 저장 → body → #c → #where → 사진 → 소리`처럼 스크림 뒤 요소로 포커스가 나간다. 카드가 열려 있는 동안 keydown은 capture 단계에서 전파만 막고 기본 동작은 막지 않는다. 그래서 뒤쪽 버튼에서 Enter나 Space를 누르면 그 버튼이 실행될 수 있다(`src/snowtags.ts` `openCard`/`initTags`)
- **문제: 광장 목록 키보드 포커스가 사라진다.** 목록이 열려 있는 동안 `render()`가 500ms마다 버튼을 다시 만든다. 그래서 Tab으로 들어간 포커스가 약 1초 뒤 `BODY`로 떨어진다. `role="menu"`인데 ↓ 키로 항목 사이를 이동할 수도 없다(`qa/extra.json` → `plaza_focus`). 같은 이유로 Playwright 클릭도 "element was detached"로 실패했다. 마우스 클릭도 누르는 순간과 떼는 순간 사이에 다시 그려지면 놓칠 수 있다. 원인 파일 `src/plazas-ui.ts`는 이번 커밋에서 바뀌지 않았으니 기존 결함이다
- 참고: 캔버스 `#c`에 포커스가 있을 때는 표시가 없다(`#c{outline:none}`). 게임 입력 대상이라 의도한 것일 수 있다
- 참고: `#tray`와 `#colors`는 `role="radiogroup"`인데, 안의 요소가 `role="radio"`/`aria-checked`가 아니라 `aria-pressed` 버튼이다. 역할이 맞지 않는다

## 수동 확인 필요
- AC-9: 02-design.md(또는 시안) 승인 기록, 승인과 구현의 순서
- AC-10: 스크린샷과 `wireframe.html`/`design.html`이 시각적으로 맞는지. `qa/shot-{desk,mob}-{default,plazas,toast,chat,tray,card}.png`, `qa/shot-desk-plazas-toast.png`, `qa/shot-mob-plazas-toast-long.png`
- 공유 모드 실시간 동기화, 실제 접속자 칩 렌더링, Google 로그인과 보기 전용 흐름(이번에는 DOM 주입으로 배치만 봤다)
- 실제 휴대폰 터치감, iOS 화면 키보드가 채팅이나 카드 입력칸을 가리는지
- 낮 장면(밝은 눈밭)에서 유리·반투명 판 글자 대비, 특히 `on-glass-muted`와 흰 포커스 링
- 390에서 카드 시트가 열렸을 때 바로 앞의 내 눈사람이 시트 뒤로 가려지는지(`qa/shot-mob-card.png`에서는 캐릭터 머리 위 라벨만 보인다)

## 회귀 의심
1. **`#signin`의 `hidden`이 무시된다.** `src/ds/glass.css`의 `.sv-chip{display:inline-flex}`가 UA의 `[hidden]{display:none}`을 덮어쓴다. `#signin.hidden=true`인데도 computed display가 `flex`이고 `checkVisibility()`=true다. 다른 부품에는 `[hidden]{display:none}` 규칙이 있지만 `src/style.css`에는 `#signin[hidden]` 규칙이 없다. 그래서 공유 모드에서 **로그인한 뒤에도 "Google로 로그인" 버튼이 보일 것**으로 보인다(`qa/shot-mob-people2.png`는 hidden=true 상태인데 버튼이 보인다). 혼자 모드에서는 `#people`이 통째로 숨어서 드러나지 않는다
2. **남의 눈사람 카드가 없어졌다.** `openCard`와 `clickSnowman`이 `canEdit`가 아니면 바로 돌아간다(`src/snowtags.ts`). 전에는 남의 눈사람을 누르면 "숨은 메시지 열어보기"와 "다른 사람이 만든 눈사람은 바꿀 수 없어요."가 나왔다. 기획서 모드표의 "남의 것은 보기 전용(지금 동작 그대로)"과 다르다. 이제 메시지는 가까이 가면 뜨는 말풍선으로만 보인다
3. 도구 1, 2(둘러보기, 붙이기)와 더블클릭으로 걸어가기(`src/input.ts` `dblclick` 삭제)가 없어졌다. 기획 범위 밖("새 기능, 새 단축키 없음")의 동작 변경이다
4. 390 접속자 패널이 줄바꿈 방지 없이 줄어든다. `.who`, `#signin`, `.meta`에 `white-space:nowrap`과 `flex:none`이 없다. `#title{min-width:0}` 때문에 제목 패널이 줄어들면서 내용이 넘친다. 모바일 짧은 문구("로그인")도 없다(`src/style.css` 위 띠 규칙과 `@media (max-width:560px)`, `src/ds/glass.css` `.sv-people`). 원인 후보다
5. 문서 불일치: `DESIGN.md`의 typography는 아직 `HSHwalgongGulim`이다. 실제 구현과 design-system은 Pretendard다
6. `src/style.css`에 간격 하드코딩이 남아 있다(토스트 top 76px, padding 9px 16px, `#plazas button` 7px 10px 등). AC-16은 색만 보지만 CLAUDE.md는 간격도 토큰을 쓰도록 정하고 있다

## 스크린샷과 스크립트 (모두 `docs/work/20261130-main-screen-wireframe/qa/`)
- 스크립트: `run_smoke.py`, `scenarios.py`, `extra.py`, `toast_overlap.py`
- 결과: `smoke.json`, `results.json`, `extra.json`
- 데스크톱: `shot-desk-default/plazas/plazas-toast/toast/chat/tray/card/focus-first/focus-tools/people4-signin.png`
- 모바일: `shot-mob-default/plazas/plazas-toast/plazas-toast-long/chat/tray/card/people8-plazas/signin-plazas/signin-only/real3-plazas/real3-signin-plazas/people2.png`

## 2차 QA (2026-12-03)
결과: FAIL

FAIL: AC-11, AC-12, AC-17, 항목 7(남의 눈사람 카드). 해당 없음: AC-1~9. 수동 확인 필요: AC-10.

판정 기준(사용자 결정): 기획서(01-plan.md)와 design-system/이 다르면 design-system/이 기준이다. 가운데 모달 카드, 모바일 아래 시트, Pretendard, sr-only 모드 라벨, KeyGuide는 디자인 시스템을 기준으로 판정했다. 와이어프레임 단계 AC(1~9)는 다시 보지 않았다.

### 검사한 작업 트리 (중요)
- QA를 하는 동안 작업 트리가 두 번 바뀌었다. 20:43~20:49에는 지시받은 수정(토스트, 위 띠, 글꼴, 터치 영역, `[hidden]`, 포커스 가두기, 보기 전용 카드, 트레이)이 들어간 상태였다. 21:05~21:11에 지시받지 않은 변경이 더 들어갔다: `#btn-help`(사용법) 추가, 모바일에서 `#keys`를 제목 아래(`#hud-left`)로 옮김, 모바일에서 접속자 이름 목록 숨김, 모바일 굴리기 버튼 위치 변경, `onWalkStart`(걷기 시작하면 광장 목록·사용법을 접음). 같은 때 **보기 전용 카드가 다시 빠졌고**(`src/snowtags.ts`), **`#plazas button`의 터치 최소 높이 규칙이 지워졌다**(`src/style.css`). 커밋 `b61dd2b`(DESIGN.md 글꼴 수정)도 그 사이에 생겼다
- 최종 판정은 21:11 이후 바뀌지 않은 트리(`git diff | shasum` = `5aaf05be…`, HEAD `b61dd2b`)에서 다시 돌린 결과로 했다. 12-04 11:47에 다시 확인했을 때도 같은 해시였다. 20:43 트리에서 본 결과가 최종 트리와 다르면 "(20:43 트리)"라고 따로 적었다
- 혼자 모드 서버는 5174 포트(`VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY=`)에 띄웠고 검사가 끝난 뒤 껐다. 5173(PID 73003, 사용자 서버)은 건드리지 않았다

### build
- `npm run build` 통과(최종 트리에서 다시 돌림, tsc와 vite 모두 성공)

### 스모크
- `qa/2nd/run_smoke.py`: 9개 항목 모두 PASS, 종료 코드 0. 캔버스 1280×800, WebGL 있음, `#mode`="혼자 보는 중 · 이 브라우저에 저장"
- 콘솔 error 0, pageerror 0(스모크와 2차 스크립트 전체). warning은 SwiftShader `GPU stall due to ReadPixels`뿐이다
- 스크린샷 `qa/2nd/smoke-initial.png`, `qa/2nd/smoke-walked.png`, 결과 `qa/2nd/smoke.json`
- 상태별 스크린샷(최종 트리): `qa/2nd/shot-desk-{default,plazas,plazas-toast,toast,chat,tray,card}.png`, `qa/2nd/shot-mob-{default,plazas,plazas-toast,chat,tray,card}.png`

### 이번 수정 항목
| 항목 | 결과 | 근거 | 재현 절차(FAIL일 때) |
|---|---|---|---|
| 1. AC-11 토스트 이동 | **FAIL**(모바일) | 데스크톱 PASS: 토스트가 `#dock` 안 `#keys` 바로 앞이다. 광장 목록을 연 채 M·E 토스트를 띄워도 겹침 0, 화면 밖 넘침 0이다. 토스트는 도구 모음 위 8px에 뜨고, 떠 있는 동안 `#keys`는 display:none, 사라지면 다시 보인다. 꾸미기 중 토스트가 떠도 트레이와 색상 박스는 그대로이고 크기 변화도 없다(`qa/2nd/ac11.json`, `desk-plazas-toast-{M,E}.png`, `desk-deco-toast.png`). 모바일 FAIL: (a) **E 토스트(긴 문구)가 굴리기 버튼과 26×36px 겹쳐 첫 글자 "내"가 가려진다**(`mob-plazas-toast-E.png`). (b) **채팅 입력칸이 굴리기 버튼과 68×43px 겹친다**(`shot-mob-chat.png`). (c) 광장 목록이 `#keys`(이제 제목 아래) 위를 167×107px 덮는다. `#title{z-index:1}` 주석을 보면 일부러 덮게 한 것이다. 모바일에서는 `#keys`가 도크 밖으로 옮겨져서 `#toast:not([hidden])~#keys` 규칙이 적용되지 않는다. 토스트와 `#keys`가 만나지 않으니 문제는 없다. 20:43 트리에서는 두 뷰포트 모두 PASS였다 | 390×844 터치에서 `#where`를 탭하고 캔버스 포커스 후 E를 누른다(근처에 내 눈사람이 없을 때). 또는 말하기를 탭한다. 원인: `src/style.css` 560px 미디어 쿼리 `#btn-roll{bottom:calc(… + 48px + 3 * var(--space-1))}`가 굴리기 버튼을 도크 왼쪽 위 칸에 띄운다. 그런데 `#chat`과 `#toast`도 같은 흐름에 들어와 그 칸을 쓴다 |
| 2. AC-12 위 띠 | **FAIL** | window.claude 흉내(db, room, user)로 실제 `boot → initAuth → renderChips`가 돌게 했다. 390×844 접속자 2·3·9명 × 로그인함(로그인 버튼 hidden)/보기 전용(로그인 버튼 보임) × 광장 목록 닫힘/열림, 12가지 경우를 봤다. PASS: `#title`·`#people`·아이콘끼리 겹침 0, 화면 밖 넘침 0, "눈사람 N" 한 줄, 모바일 로그인 문구 "로그인"(aria-label "Google로 로그인"), 로그인하면 `#signin`이 실제로 숨는다(`qa/2nd/ac12.json`, `mob-people-*.png`). FAIL·문제: (a) 광장 목록을 펴면 매번 `#plazas`∩`#keys` 167×107이다(항목 1의 c). (b) **최종 트리에서는 모바일에 접속자 이름이 하나도 안 나온다.** `#chips{display:none}`이고, `#people`은 로그인 버튼이 있을 때만 보인다. 그래서 "이름 한 줄"은 확인할 대상이 없다. design-system `PeoplePanel`("넘치는 사람은 +N, 혼자 모드에서만 숨김")과 다르다. (c) **창 폭이 바뀌어도 다시 접지 않는다.** 1280에서 9명을 그린 뒤 600으로 줄이면 이름 4개가 한두 글자 폭으로 잘린다(`desk-people-resize-600.png`, `resize_people.json`). 다음 접속자 변화가 와야 "나, 진아, +7"로 다시 접힌다. 20:43 트리에서는 모바일 가로 844 → 세로 390 회전에서 같은 현상이 있었다. 1280 데스크톱 표시는 정상이다("Google로 로그인" 한 줄) | (b) 390에서 공유 모드로 접속한다. (c) 1280에서 접속자 5명 이상 → 창 폭을 600으로 줄인다. 원인: `src/net.ts` `renderChips`가 렌더할 때만 `fold`/`cut`을 계산하고 resize·matchMedia 리스너가 없다. (b)는 `src/style.css` 560px 미디어 쿼리 `#people .label,#chips{display:none}` |
| 3. AC-14 글꼴 | PASS | 기본, 채팅 열림, 카드 열림, 꾸미기에서 모든 button/input/textarea/select(21~25개)의 fontFamily가 `"Pretendard Variable", …`이다. `#chat-input`도 Pretendard, 굵기 500이다. `document.fonts.check`=true(`misc.json` → `hf.fonts_*`, `desk-chat-font.png`) | |
| 4. AC-17 터치 영역 | **FAIL** | 390×844 hasTouch, `pointer:coarse`=true에서 elementFromPoint로 그 요소만 잡히는 폭×높이를 쟀다. `#where` 104×44, `#signin` 54×44, 색 견본 4개 각 **44×44**(보이는 칸 44×32에 ::before로 세로 44, 원 16px 그대로), 도구 64×48, 장식 60×52, 카드 닫기 44×44, 사진·소리·사용법 44×44. 견본 가운데와 ±20px을 탭하면 모두 그 견본이 선택된다. 색상 박스는 188×36(x 101, y 648)이고 트레이(y 692)·도구와 겹치지 않는다. 1280 마우스(`pointer:coarse`=false)에서는 견본 32×32, 색상 박스 140폭 그대로다(`ac17.json`, `mob-touch-deco.png`, `desk-mouse-deco-swatch.png`). **FAIL: 광장 목록 버튼 200×29(누르는 높이 30)**. 20:43 트리에서는 200×44였는데, 최종 트리에서 `@media (pointer:coarse){#plazas button{min-height:var(--touch-min)}}`가 사라졌다. 참고: 390 트레이 끝의 목도리는 처음에 스크롤 밖이라 1×1로 잡힌다. 끝까지 밀면 온전히 보이고 탭으로 선택된다(항목 8) | 390×844 터치에서 `#where` 탭 → `#plazas button` 높이를 잰다. 원인 `src/style.css`(규칙 삭제) |
| 5. `[hidden]` 규칙 | PASS | 혼자 모드에서 `#signin` hidden=true, display:none, checkVisibility=false다. `#toast #chat #tray #colors #keys #signin`의 hidden을 풀면 block/flex로 보이고, 다시 걸면 none이 된다(`misc.json` → `hf.toggle`). 공유 모드 흉내에서도 로그인하면 실제 `initAuth`가 건 hidden으로 `#signin`이 숨는다(AC-12) | |
| 6. 카드 포커스 가두기 | PASS(내 카드) / 해당 없음(남의 카드, 최종 트리에 없음) | 내 카드(E): 열면 `#sc-name`에 포커스가 간다. Tab 7회는 name→msg→저장→닫기→name…, Shift+Tab 7회는 그 역순이고 모두 카드 안이다. 열린 동안 `#c #labels #topbar #dock #btn-roll .hovertip` 등이 inert다. Esc로 닫으면 포커스가 `#c`로 가고 `[inert]` 0개, `card-open` 클래스도 빠진다. 열린 동안 ←, Q+→, W를 눌러도 캐릭터 위치(실제 player 모듈 값), `#count`, localStorage가 그대로다. 대조군으로 같은 입력을 카드 없이 하면 `#count` 2→3, 위치가 바뀐다(`card.json` → `mine_*`, `other_click_keys`). 데스크톱 시나리오의 Tab 경로도 카드 안에 머문다(`results.json`). 남의 카드는 최종 트리에서 열리지 않아 볼 수 없었다. 20:43 트리에서는 닫기 버튼 하나에서만 Tab/Shift+Tab이 돌고, inert, Esc → `#c`, inert 0, 단축키 차단 모두 PASS였다 | |
| 7. 남의 눈사람 카드 | **FAIL**(최종 트리) | localStorage에 `by:"u-other-7f3a"` 눈사람을 심었다. 최종 트리에서는 3D 클릭(호버 팁으로 위치를 찾아 클릭), 이름표 클릭, 이름표 터치 모두 카드가 열리지 않는다. 이름표는 `.is-static`(pointer-events:none)이라 탭이 캔버스로 간다(`card.json` → `other_click/other_tag/mob_other`, `tag_tap.log`). 코드도 "only my own snowman has a card"로 되돌아갔다(`src/snowtags.ts` `openCard`, `clickSnowman`). 내 눈사람은 편집 폼(입력 2, 저장)이 그대로이고, E는 내 눈사람만 연다. 20:43 트리에서는 모두 PASS였다: 클릭과 이름표로 보기 전용 카드가 열리고, 입력칸·저장이 없다. `<b>`·`<img onerror>`·`<script>`는 글자로만 보인다(카드 안 img/b/script 0개, `window.__xss` 미설정). 이름은 20자, 메시지는 80자로 잘린다. 20:43 트리의 수치는 그때 실행 기록에만 있다. `desk-card-other-click.png`, `desk-card-other-tag.png`, `mob-card-other.png`는 최종 트리에서 다시 찍혀 카드가 없는 화면이다 | 남의 눈사람을 심고 클릭하거나 이름표를 누른다. 원인 `src/snowtags.ts`(보기 전용 분기 제거, 이름표 `is-static`). 의도한 되돌림인지 사용자 확인이 필요하다 |
| 8. 장식 트레이 | PASS | 390: 내용 428 > 보이는 폭 362. 처음에는 `more-end`(오른쪽 페이드)만 있다. 손가락으로 밀거나(CDP 터치) 끝까지 밀면 `more-start`만 남고, 목도리가 312~372로 스크롤 영역(14~376) 안에 온전히 보인다. 탭하면 선택된다. 320: 내용 428 > 292, 중간에서는 양쪽 페이드, 끝에서는 목도리가 242~302로 온전하다. 1280: 스크롤 없음, 마스크 없음, 트레이 424,632 432×64로 1차와 같다. 트레이·색상 박스·도구는 겹침 0이다(`misc.json`, `mob390-tray-{start,swiped,end}.png`, `mob320-tray-*.png`, `desk-tray-start.png`) | |

### 수용 기준 다시 판정 (디자인 시스템 기준)
| AC | 결과 | 근거 | 재현 절차(FAIL일 때) |
|---|---|---|---|
| AC-1~9 | 해당 없음 | 와이어프레임 단계(사용자 지시) | |
| AC-10 | 수동 확인 필요 | 상태별 스크린샷 `qa/2nd/shot-{desk,mob}-*.png`. 와이어프레임·시안과 맞는지는 눈으로 판단해야 한다 | |
| AC-11 | **FAIL** | 위 항목 1. 데스크톱은 기본, 광장 목록, 광장 목록+토스트, 토스트, 채팅, 트레이, 카드 모두 겹침 0이다. 모바일은 `#chat`∩`#btn-roll` 68×43, 긴 토스트∩`#btn-roll` 26×36, `#plazas`∩`#keys` 167×107이다(`results.json`, `ac11.json`) | 항목 1 |
| AC-12 | **FAIL** | 위 항목 2 | 항목 2 |
| AC-13 | PASS | 기본 상태 면적: 데스크톱 5.06%(≤10%), 390 14.34%(≤22%)(`results.json`) | |
| AC-14 | PASS | 항목 3 | |
| AC-15 | PASS | `Jua`, `Gowun`, 옛 변수 0건, `fonts.googleapis` 0건이다. `style.css`의 사용자 정의 속성은 design-system `GlassPanel`이 허용하는 부품 단위 덮어쓰기(`--dim-flat`, `--blur-flat`, `--glass-fill-top`)와, 토큰으로 계산한 트레이 페이드 보조 변수(`--fade`, `--fade-start`, `--fade-end`)뿐이고 새 값을 만들지 않는다 | |
| AC-16 | PASS(참고 1건) | `style.css`에서 부품과 `.hovertip` 규칙에 hex·rgb·rgba 색이 없다. 61행 트레이 `mask-image`의 `#000`은 마스크 알파 값이라 화면에 칠해지는 색이 아니다. 새 토큰 `--touch-min`, `--radius-guide`에는 쓰임새 주석이 있다. 다만 `--radius-guide`는 `src/ds/tokens.css`에만 있고 `design-system/tokens.css`에는 없다 | |
| AC-17 | **FAIL** | 항목 4(광장 목록 버튼 29px) | 항목 4 |
| AC-18 | PASS | 390: 꾸미기 → 트레이가 도구 위 8px, 말하기 → 채팅 입력이 보인다. E → 도크·굴리기 버튼이 숨고 아래 시트 411px(48.7%)가 화면 아래에 붙는다. 채팅 중 `#keys`가 남는 것은 design-system KeyGuide에 없는 요구라 판정에서 뺐다 | |
| AC-19 | PASS | 1280 카드 410,216 460×367(가운데 640,400)로 design-system `CardDialog`의 가운데 모달이다. 위 띠·도크와 겹침 0이다 | |
| AC-20 | PASS | G, E, Enter, Esc(채팅·카드·도구), 3, 4, Z~H 7종, P(다운로드 + "사진을 저장했어요."), M(aria-pressed), 저장 토스트, 스크림 탭 닫기, 터치 굴리기(누르는 동안 aria-pressed=true), Q 굴리기(#count 0→1), W 들고 옮기기 모두 PASS. 콘솔 에러 0. 1·2 키 삭제는 design-system Toolbar(꾸미기·지우기·말하기 3개)대로라 판정에서 뺐다 | |
| AC-21 | PASS | 혼자 모드에서 `#people`이 숨는다. 모드 라벨은 design-system `TitlePanel`대로 sr-only("혼자 보는 중 · 이 브라우저에 저장")다 | |
| AC-22 | PASS | 토스트와 카드가 보통·reduce 모드 모두 전환·애니메이션 없이 바로 나타난다(`results.json` → `motion`). 움직임이 없으니 reduce에서 꺼질 것도 없다. 이름표·말풍선 전환은 reduce에서 `transition:none`이다 | |
| AC-23 | PASS | `npm run build` 통과 | |

### 접근성
- PASS: 카드 `role="dialog"`, `aria-modal="true"`, `aria-labelledby="sc-title"`. 포커스 가두기와 inert는 항목 6
- PASS: `#where` aria-expanded 연동, `#toast` role=status, `#btn-sound` aria-pressed/aria-label, 채팅 열기·닫기 포커스(`#chat-input` ↔ `#c`)
- PASS(새 부품): 모바일 `#btn-help`. aria-label "사용법", aria-controls="keys"이고, aria-expanded가 `#keys` 표시와 맞는다(탭으로 접기/펴기, 걷기 시작하면 접힘, 꾸미기 중 누르면 둘러보기로 돌아가며 펼침). 데스크톱에서는 숨는다(`help_btn.json`)
- 참고: 포커스 링은 모든 버튼에 `solid 2px`로 표시된다. 자동 검사의 "FAIL"은 Tab이 문서 끝에서 브라우저(BODY)로 한 번 빠졌다가 `#c`로 돌아온 것이라 결함이 아니다. `#c`는 의도적으로 outline이 없다
- 남은 문제(1차와 같음, 다시 검사하지 않음): 광장 목록이 500ms마다 다시 그려져 키보드 포커스가 사라지는 문제, `role="radiogroup"` 안에 `aria-pressed` 버튼이 있는 역할 불일치

### 수동 확인 필요
- AC-10 시각 비교(와이어프레임·시안 대 스크린샷)
- 공유 모드 실시간 동기화, 실제 Google 로그인 흐름(이번에는 window.claude 흉내로 `renderChips`/`initAuth` 배치만 봤다)
- 실제 휴대폰 터치감, iOS 화면 키보드와 채팅·카드 입력칸
- 낮 장면 대비, 광장 목록이 사용법 판을 덮을 때 읽기 쉬운지
- 항목 7과 모바일 접속자 목록 숨김이 의도한 결정인지(사용자 확인)

### 회귀 의심
1. **모바일 굴리기 버튼이 도크 흐름과 겹친다**(새 변경). 채팅 입력칸 68×43, 긴 토스트 26×36. `src/style.css` 560px 미디어 쿼리의 `#btn-roll{bottom:…}`
2. **`renderChips`가 창 크기 변화에 다시 접지 않는다.** 600으로 줄이면 이름이 한두 글자 폭으로 잘린다. `src/net.ts`
3. **보기 전용 카드 제거, `#plazas button` 터치 높이 규칙 제거.** 20:43 트리에 있던 것이 21:08 무렵 사라졌다(`src/snowtags.ts`, `src/style.css`)
4. design-system과 다른 새 모바일 배치: `#keys`를 제목 아래로 옮기고 `#btn-help`로 접는다(KeyGuide README는 "아래 도크 위", "모바일은 같은 판에 네 줄"). 접속자 이름 목록을 숨긴다(PeoplePanel). 코드 주석이 말하는 "Mobile design (390×844)"은 design-system/에 없다
5. 320 폭에서 `#title` 박스와 `#btn-help` 박스가 12.5×42 겹친다. 아이콘 그림은 가려지지 않지만 누르는 영역이 제목 패널 끝과 맞닿는다(`mob320-tray-start.png`, `misc.json` → `tray320`)
6. 광장 목록이 사용법 판(`#keys`)을 z-index로 덮는다. 의도한 겹침이지만 AC-11 기준으로는 겹침이다

### 스크린샷과 스크립트 (모두 `qa/2nd/`)
- 스크립트: `common.py`, `run_smoke.py`, `scenarios.py`, `ac11_toast.py`, `ac12_people.py`, `ac17_touch.py`, `card_trap.py`, `tag_tap.py`, `misc.py`, `resize_people.py`, `help_btn.py`, `run_all.sh`(`tree.sha`에 실행 전후 diff 해시)
- 결과: `smoke.json`, `results.json`, `ac11.json`, `ac12.json`, `ac17.json`, `card.json`, `misc.json`, `resize_people.json`, `help_btn.json`, 각 `.log`

## 3차 QA (2026-12-04)
결과: PASS. 검사한 트리는 `git diff | shasum` = `07f0647…`. 검사하는 동안 테스트 도구 설정 파일(package.json, tsconfig.json, playwright 설정)이 바뀌었지만 `src/`와 `index.html`은 그대로였다. 모바일 배치(키 안내를 제목 아래에 두고 사용법 버튼으로 접기, 접속자 이름 목록 숨기기)는 사용자 결정으로 유지했고, 판정에서 뺐다.

| 항목 | 결과 | 근거 |
|---|---|---|
| build / 스모크 | PASS | 스모크 9개 항목 통과, 콘솔 error 0 |
| AC-11 모바일 | PASS | 390·320 터치: 토스트, 채팅, 광장 목록과 그 조합에서 굴리기 버튼 겹침 0. 버튼은 도크 위 4px에 있다. 광장 목록이 열리면 `#keys`가 숨는다. 데스크톱 회귀 없음 |
| AC-12 위 띠 | PASS | 1280에서 접속자를 그리고 600으로 줄이면 +N으로 다시 접히고, 늘리면 다시 펴진다. 390·320에서 겹침·넘침 0. 320에서 제목과 사용법 버튼 간격 11.5px |
| AC-17 터치 영역 | PASS | 광장 목록 버튼 44, `#where` 104×44, `#signin` 54×44, 견본 44×44, 도구 64×48, 장식 60×52, 닫기 44 |
| 남의 눈사람 카드 | PASS | 3D 클릭, 이름표 클릭, 이름표 탭으로 보기 전용 카드가 열린다. HTML 주입은 글자로만 보이고, 이름 20자·메시지 80자로 잘린다. 포커스 가두기, inert, Esc 동작 정상. E는 내 눈사람만 연다 |
| 회귀 | PASS | AC-14 글꼴, [hidden], 내 카드 포커스, 장식 트레이, AC-13·15·16·18~22 |

스크린샷과 스크립트는 `qa/3rd/`에 있다.
