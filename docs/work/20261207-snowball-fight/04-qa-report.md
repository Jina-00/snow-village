결과: PASS
# QA 리포트: 눈싸움 (눈덩이 던지기)

## 검토 수정 2 재확인
바뀐 것은 `src/snowballs.ts` 하나다. 눈가루 재질을 `AdditiveBlending`, `depthWrite:false`, `toneMapped:false`로 바꾸고, 64px 빛 무늬 `glowTex()`를 쓰고, 크기를 0.18–0.32로 키우고, 정점 색 밝기로 흐려지게 했다. 입자 수·퍼짐·풀 240·팔 동작은 그대로다.

방법: 0회차와 같은 가짜 시계·CDP 캡처를 썼다. 쿼리는 `?time=13`(낮) / `?time=22`(밤), `off=grain`만 끄고 내리는 눈·별·빛 번짐은 켠 상태다. 카메라는 8m로 당겼다. 맞는 순간, 0.25초, 0.5초, 1.0초에 찍고, 1초 뒤 살아 있는 점과 남은 색이 있는지 GPU 버퍼 값으로 셌다. 스크립트 `qa/qa_review2.py`, `qa/qa_review2_house.py`, `qa/qa_review2_shader.py`, 로그 `qa/review2.log`, `qa/review2-run1.log`, `qa/review2-house.log`.

| 확인 | 결과 | 근거 |
|---|---|---|
| 재질 설정 | PASS | 8개 경우 모두 blending 2(Additive), depthWrite false, toneMapped false, 빛 무늬 64px |
| 낮·밤 × 눈사람·땅·집(데스크톱), 낮·밤 × 눈사람(모바일): 눈가루가 생긴다 | PASS | 입자 수: 눈사람·집 30, 땅 16, 모바일 눈사람 18. 퍼진 거리: 대상 1.6–1.9m, 땅 0.7m. 눈사람·집은 hits 1, 땅은 0. `qa/review2-{desk,phone}-{day,night}-{snowman,ground,house}-{0-hit,1-spread,2-late,3-after}.png` |
| 수명 끝에 검은 점·사각형 테두리가 남지 않는다 | PASS | 모든 경우 1초 뒤 살아 있는 점 0, 크기 0인데 색이 남은 점 0. `*-3-after.png` 화면에도 남은 점이나 테두리가 없다. 빛 무늬 가장자리 알파가 0이고 가산 혼합이라 사각형이 보이지 않는다 |
| 밤에 과하게 번쩍이지 않는다 | PASS(눈으로 봄) | 밤 눈사람(`qa/review2-desk-night-snowman-full.png`, `qa/review2-phone-night-snowman-full.png`)과 밤 집(`qa/review2-desk-night-house-*.png`)에서 흰 빛 점이 창문·전구보다 작고 짧다. 화면 전체가 밝아지는 일은 없다 |
| 투명한 것과 겹칠 때 | PASS(눈으로 봄) | 내리는 눈(투명 Points)과 섞여도 이상하게 그려지지 않는다. 이름표 "눈덩이"·"나"는 DOM 층이라 WebGL 가산 혼합과 섞이지 않고, 겹쳐도 그대로다(`*-1-spread.png`). 말풍선은 캡처 시점(말한 뒤 3.5초)에 이미 사라져 겹친 장면은 못 찍었다. 말풍선도 같은 DOM 층이라 같은 결과로 본다(추정) |
| AC-16 | PASS | 코드 검토: `updateSparks`는 미리 잡은 `Float32Array`(`sTint` 포함)만 쓰고 할당이 없다. `glowTex()`는 풀을 만들 때 한 번만 부른다. 실측(`qa/r2-perf.log`): 126 → 151 → 30초 동안 47번 던진 뒤 151 → `launch` 60번 151, flying 24 → 0 |
| AC 다시 확인 | PASS | `qa/r2-desktop.log` 26개 PASS(AC-1~9·11), `qa/r2-flight.log`(AC-1 게임 시간 0.78초, AC-4 0.40초), `qa/r2-mobile3.log`(쿨다운·누름·연타) PASS, 콘솔 에러 0 |
| `npm run build` | PASS | `qa/build-review2.log` 종료 코드 0 |
| AC-13 e2e 전체 | PASS | `npm run test:e2e` 전체: 44 통과, 30 건너뜀(프로젝트별 skip), 0 실패, 11.9분(`qa/e2e-full-review2.log`). 눈싸움 스펙 16개 포함, `errors` 픽스처 콘솔 에러 없음. 이번에는 `ownership.spec.ts:26` [mobile]도 통과했다 |

눈으로 본 인상:
- 낮: 밝은 눈밭과 흰 눈사람 위에서도 하얀 빛 점이 또렷하다. 검토 수정 1의 "가늘고 옅은 점"보다 훨씬 잘 보인다(`qa/review2-desk-day-snowman-1-spread.png`, `qa/review2-desk-day-ground-1-spread.png`)
- 밤: `?time=22`도 화면이 아주 어둡지는 않다(`data-time=night`). 빛 점이 배경보다 확실히 밝지만 눈부시지 않다
- 집: 맞는 자리가 벽이 아니라 문 앞 계단 앞 허공이다. 집 판정이 원기둥(반지름 = 집 폭 + 0.5m)이라서 생기는 일로, 이번 변경 이전부터 그랬다. 결함으로 보지는 않지만, "벽에 퍽" 하는 느낌을 원하면 판정 반지름을 손봐야 한다
- 집 문 앞 조명과 겹치면 빛 점이 덜 두드러진다

판정: FAIL 없음.

관찰(FAIL 아님):
- 첫 캡처 실행(`qa/review2-run1.log`, 8개 페이지)에서 콘솔 에러가 1건 나왔다: `THREE.WebGLProgram: Shader Error 0 - VALIDATE_STATUS false, Material Type: PointsMaterial`, Program Info Log 비어 있음. 어느 페이지인지는 남기지 못했다. 같은 스크립트를 페이지별 기록을 켜고 다시 돌렸을 때(8개 페이지) 0건, 낮·밤·데스크톱·모바일에서 던지기 전후를 따로 본 6개 페이지(`qa/review2-shader.json`) 0건, 집 재실행 4개 페이지 0건, 회귀 스크립트 0건이었다. 정보 로그가 빈 VALIDATE_STATUS 실패는 SwiftShader에서 셰이더를 비동기로 컴파일하는 중 가짜 시계로 화면을 멈췄을 때 나는 것으로 보인다(추정). 재현되지 않아 FAIL로 두지 않았다. 다만 이 재질은 `onBeforeCompile`로 셰이더를 고치므로, 실제 GPU(특히 모바일 Safari)에서 콘솔을 한 번 봐 주기를 권한다

## 검토 수정 1 재확인
바뀐 것: 오른팔을 들어 눈덩이를 쥐었다가 휘둘러 놓는 동작(0.12/0.24/0.45초), 손에서 출발, 수직 속도 1.8, 눈가루 30/18·16/10·8개, 초속 2.2–4.5, 풀 240점. 바뀐 파일 `src/avatar.ts`, `src/snowballs.ts`, `src/player.ts`, `src/net.ts`, `tests/e2e/snowball.spec.ts`.

방법: Playwright 가짜 시계(`page.clock`)를 던지기 직전에 멈추고 16ms씩 진행하며 정해진 게임 시간에 화면과 장면 좌표(오른손 뼈 `mixamorigRightHand`, 손에 든 눈덩이, 날아가는 투사체, 눈가루 점)를 읽었다. 카메라를 콘솔에서 당겨(`cam.dist` 5~7) 2배 해상도로 크게 잡았다(코드는 건드리지 않음). 스크립트 `qa/qa_review1.py`, 수치 `qa/review1-throw.json`, `qa/review1-splat.json`, 로그 `qa/review1.log`.

### 던지기 동작
| 확인 | 결과 | 근거 |
|---|---|---|
| 팔이 올라간다 | PASS | 오른손 높이 쉬는 자세 0.394m → 0.11초 0.902~0.915m(데스크톱·모바일, 뒤·옆 시점 모두). `qa/review1-desk-back-strip.png`, `qa/review1-desk-side-strip.png`, `qa/review1-phone-back-*.png` |
| 손에 눈덩이가 보인다 | PASS | 팔 든 순간 손 눈덩이 `visible`, 위치가 손 뼈와 같음. 화면에서도 옆 시점에서는 어깨 옆에 흰 눈덩이가 또렷하다(`review1-desk-side-2-raised.png`). 기본 카메라인 뒤 시점에서는 팔을 가장 높이 든 순간 눈덩이가 장갑에 거의 가려지고, 휘두르는 0.2초 무렵에야 손 위 흰 눈덩이가 보인다(`review1-phone-back-strip.png`, `review1-desk-back-3-swing.png`). 결함은 아니지만 "들었다가 던진다"가 뒤에서 잘 읽히는지는 사람이 봐야 한다 |
| 눈덩이가 손에서 출발한다 | PASS | 놓은 뒤 처음 잰 프레임에서 투사체가 손에서 0.33~0.38m(16ms 단위 샘플이라 이미 1~2프레임 날아간 거리, 초속 11m). 옆 시점 회차는 0.57m였는데 샘플 시점이 약 0.05초 늦었다. 가로 위치(x)는 손과 1cm 안, 높이는 수직 속도 1.8과 맞다. 데스크톱 연속 프레임에서 손 바로 앞에 눈덩이가 보인다(`review1-desk-side-4-release.png`, `review1-desk-back-5-after.png`) |
| 팔이 원래 자세로 돌아온다 | PASS | 0.6초·1.0초에 손 위치가 쉬는 자세와 1mm 안으로 같음(모든 회차) |
| 걸으면서 던져도 자세가 깨지지 않는다 | PASS | 왼쪽 방향키를 누른 채 던짐: 손 0.445 → 0.909m로 올라갔고 손에 눈덩이가 보이며 손에서 0.33m에서 날아감. 걷는 다리·몸이 프레임 내내 정상(`review1-desk-walk-strip.png`). 이 시점에서는 던지는 오른팔이 몸 너머라 팔 자체는 잘 보이지 않는다 |
| 줄인 움직임 | PASS | 팔이 움직이지 않음(손 위치 그대로), 손 눈덩이가 보이다가 0.24초에 손에서 나감(`review1-desk-reduced-*.png`) |
| 모바일 390×844 | PASS | `#btn-throw` pointerdown으로 같은 동작, 수치 데스크톱과 같음(`review1-phone-*.png`) |

### 눈가루
| 확인 | 결과 | 근거 |
|---|---|---|
| 입자 수 | PASS | 눈사람(ballAhead)에 맞은 순간 살아 있는 점 30개(데스크톱). 이전 14개 |
| 퍼지는 거리 | PASS | 맞은 점에서 가장 먼 입자 0.24초 0.80m, 0.32초 0.99m, 0.48초 1.34m, 0.64초 1.65m(최대 1.71m). 중앙값은 최대 1.10m. 수명 약 0.72초. 이전 약 0.5m보다 확실히 넓다 |
| 화면 | 수동 확인 필요 | `qa/review1-splat-strip.png`(맞는 순간 / 0.25초 / 0.5초). 0.25초에 가루가 눈덩이 둘레 1m 안팎으로 흩어지는 것이 보인다. 다만 점 하나하나가 작고 옅어서, 카메라를 당긴 화면에서도 "많다"기보다 "가늘게 흩날린다"에 가깝다. 기본 카메라 거리(17)에서는 더 작게 보일 것이다. 양감이 사용자 기대("더 많이")에 맞는지는 사람이 보고 판단해야 한다. 개발자 `mockups/splat-2-spread.png`처럼 표면 근처에 모여 보이는 것은 카메라 방향 탓으로, 장면 좌표로는 1m 넘게 퍼진다 |

### AC 다시 확인 (새 서버, 혼자 모드)
| AC | 결과 | 근거 |
|---|---|---|
| AC-1 | PASS | F → thrown 1(0.2초), flying 1→0 기록. 게임 시간 0.79초에 착지(놓기 0.24초 포함, `qa/r1-flight.log`) |
| AC-2, AC-3, AC-5~AC-9, AC-11 | PASS | `qa/r1-desktop.log` 전부 PASS, 콘솔 에러 0 |
| AC-4 | PASS | hits 1, 게임 시간 0.41초(놓기 0.24 + 비행), 저장값·`#count` 그대로 |
| AC-10, AC-11(모바일), 접근성 | PASS | `qa/r1-mobile.log`의 배치·속성·키 안내 PASS. 같은 로그의 FAIL 4건과 `qa/r1-mobile2.log`의 FAIL 3건은 0회차와 같은 측정 방법 문제다(탭 두 번 사이가 5.4초, transition 도중 읽기). 페이지 안에서 한 번에 확인한 `qa/r1-mobile3.log`는 모두 PASS(pointerdown 두 번 → 1번, 쿨다운 색, 누름 scale .94) |
| AC-12 | PASS | `qa/r1-card.log` 데스크톱·모바일 PASS |
| AC-16 | PASS | 코드 검토: `tiltBody`·`swingArm`·`aimBone`·`showHeld`는 모듈 수준 벡터·쿼터니언을 재사용하고, 손 눈덩이 메시는 아바타마다 첫 던지기에 한 번 만든다. `launch`·`updateSnowballs`에 프레임마다 할당 없음. 실측(`qa/r1-perf.log`): 126 → 첫 투사체가 날아간 뒤 151 → 30초 동안 47번 던진 뒤 151 → `launch` 60번 한꺼번에 151, flying 24 상한 → 0. 손 눈덩이는 아바타 그룹 자식이라 장면 자식 수에 안 들어감 |
| AC-13 | PASS(부하 실패 5, 다시 돌려 통과) | `npm run test:e2e` 전체: 39 통과, 30 건너뜀, 5 실패, 17.7분. 그때 load average가 16~21이었다(`qa/e2e-full-review1.log`). 눈싸움 스펙 16개는 모두 통과했고 콘솔 에러도 없었다. 실패 5개는 모두 기존 스펙이다: [desktop] `layout.spec.ts:86`, `ownership.spec.ts:37`, `ownership.spec.ts:55`, `panels.spec.ts:54`, [mobile] `ownership.spec.ts:26`. 데스크톱 4개는 `--workers=1`로 4/4 통과(`qa/e2e-rerun-review1-desktop.log`). 모바일 `ownership.spec.ts:26`은 `--workers=1`로도 한 번 실패했다(`qa/e2e-rerun-review1-mobile.log`, `qa/review1-e2e-ownership26-failed.png`). 바로 `--repeat-each=3`으로 다시 돌리니 3/3 통과(`qa/e2e-rerun-review1-mobile2.log`). 실패 화면은 카드가 열리지 않고 아바타가 눈덩이 바로 앞까지 걸어가 있다. 탭이 눈덩이가 아니라 눈밭에 떨어져 걷기로 처리된 것으로 보인다. 이 테스트는 던지기를 쓰지 않고, 0회차·수정 1회차에서도 부하 중에만 실패했다. 그래서 이번 변경 탓이 아니라 불안정한 기존 테스트로 판단한다 |
| `npm run build` | PASS | `qa/build-review1.log` 종료 코드 0 |

판정: FAIL 없음.
- 수동 확인 필요: 눈가루가 "더 많고 더 퍼진다"는 느낌이 드는지. 수치로는 30개가 1.0~1.7m까지 퍼지지만 점이 작고 옅다
- 수동 확인 필요: 기본 뒤 시점에서 팔을 든 순간 손 눈덩이가 장갑에 가려지는 정도
- 0회차 AC-14·15(공유 모드)는 여전히 수동 확인 필요다. 원격 아바타의 팔 동작도 같은 절차로 본다(A가 던지면 B 화면에서 A의 오른팔이 올라가고 손에서 눈덩이가 나가는지)
- 권장: 모바일 `ownership.spec.ts:26`이 부하 중에 반복해서 실패한다. 테스트를 안정적으로 고치는 것을 따로 검토하기를 권한다

## 수정 1회차 재확인
바뀐 파일 `src/style.css` 하나(`@media (min-width:561px) and (max-width:639px)`에서 `#keys:not(.touch)`에 `flex-wrap:wrap`, `height:auto`, `row-gap:var(--space-1)`, 위아래 `--space-2`, `--radius-guide`). 새 하드코딩 값은 없음.

| 항목 | 결과 | 근거 |
|---|---|---|
| 561px 데스크톱 키 안내 | PASS | 2줄, 판 12–549(화면 561 안), 칩 오른쪽 끝 475, 아래 688 ≤ 판 696, `#tools` 위쪽 704보다 위, scrollWidth 537 = clientWidth, 반경 18px. `qa/fix1-w-561-keys.png` |
| 600px | PASS | 2줄, 판 12–588, 칩 끝 475. `qa/fix1-w-600-keys.png` |
| 639px | PASS | 2줄, 판 12–627, 칩 끝 475. `qa/fix1-w-639-keys.png` |
| 640px | PASS | 1줄 알약(반경 999px), 판 12–628, 칩 끝 616. `qa/fix1-w-640-keys.png` |
| 720px | PASS | 1줄, 판 49–671, 칩 끝 653. `qa/fix1-w-720-keys.png` |
| 1280px | PASS | 1줄, 판 329–951, 이전과 같은 모습. `qa/fix1-w-1280-keys.png` |
| 390×844 터치 키 안내 | PASS | 4줄 그대로, F 없음. `qa/fix1-m-390.png` |
| 콘솔 에러 | PASS | 0건(`qa/widths-fix1.log`, `qa/widths-fix1.json`) |
| `npm run build` | PASS | 종료 코드 0(`qa/build-fix1.log`) |
| `npm run test:e2e` 전체 | PASS(부하 실패 1) | 43 통과, 30 건너뜀, 1 실패, 11.9분(`qa/e2e-full-fix1.log`). 눈싸움 16개, layout 8개 모두 통과, 콘솔 에러 없음. 실패는 지난번과 같은 기존 `ownership.spec.ts:26` [mobile] "a click on the ball opens my card"(카드가 10초 안에 안 열림). `--workers=1 --repeat-each=3`으로 3/3 통과(`qa/e2e-rerun-ownership-fix1.log`)해 부하 때문으로 판단 |

판정: 앞선 FAIL(561–639px 키 안내 넘침)이 해결되었다. 다른 FAIL 없음.
- 주의: `ownership.spec.ts:26` [mobile]이 병렬 전체 실행에서 세 번 연속(앞선 QA, 0회차, 1회차) 실패했다. 혼자 돌리면 매번 통과한다. 이 테스트는 이름표 위치를 한 번 재고 그 아래 30px를 탭하는데, 프레임이 느려 카메라가 아직 움직이는 동안 잰 위치가 어긋나는 것으로 보인다(추정). 기능 결함으로 보지 않지만, 부하가 낮은 기기에서 한 번 더 돌려 보기를 권한다

## 0회차 결과
검사 위치: worktree `/Users/jina/snowman-snowball-fight` (feature/snowball-fight), 2026-12-07. 혼자 모드 개발 서버. 결과는 이번 실행 것만 쓴다.

## build
- `npm run build` (tsc --noEmit && vite build) 종료 코드 0. 로그: `qa/build.log`

## 스모크
- snowman-qa `smoke.py`를 QA 서버(5195, 혼자 모드)에 붙여 실행(`qa/run_smoke.py`, 스킬 스크립트는 5173 고정이라 포트만 바꿔 감쌈). 9개 검사 모두 PASS, 종료 코드 0
- 캔버스 1280×800, WebGL 컨텍스트 있음, #title·#tools·#dock·#count·#mode 있음, `#mode` 혼자 모드
- 콘솔 error/pageerror 0건(방향키로 걸은 뒤 포함)
- 결과 `qa/smoke.json`, 스크린샷 `qa/smoke-initial.png`, `qa/smoke-walked.png`(키 안내에 `F 던지기`가 W 다음에 보임)

## 수용 기준
| AC | 결과 | 근거(스크린샷/로그) | 재현 절차(FAIL일 때) |
|---|---|---|---|
| AC-1 | PASS | `qa/desktop.log`: F 뒤 0.15초에 `data-sb-thrown=1`, MutationObserver로 flying `1`→`0` 기록. `qa/flight.log`: 게임 시간 0.569초(14프레임)에 착지. 벽시계는 7.9초(헤드리스 SwiftShader, 프레임당 dt 0.05 상한). 스크린샷 `qa/d-ac1-after-F.png`, `qa/d-ac1-landed.png` | 기획의 "3초 안"은 게임 시간 기준으로 충족. 헤드리스 벽시계로는 6~8초라 판정에 쓰지 않음(스킬 규칙: 성능 수치 미사용) |
| AC-2 | PASS | `ㄹ` keydown → thrown 1. `isComposing`·keyCode 229인 `ㄹ`은 무시(`qa/desktop.log`) | |
| AC-3 | PASS | 한 태스크 안 keydown 5번 → 1, 0.7초 뒤 F → 2. 실제 F 5번(6ms) → +1만. `e.repeat`·Ctrl+F·Meta+F 무시 | |
| AC-4 | PASS | hits=1(게임 시간 0.145초, `qa/flight.log`). 3초 뒤 localStorage `e2eball` {x:2,y:0.6,z:3.5,r:0.6}·`#count` 1 그대로. `qa/d-ac4-hit-my-ball.png` | |
| AC-5 | PASS | `by:'someone-else'`에서 hits=1, 저장값·`#count` 그대로, `#toast` hidden 속성 변화 0회. `qa/d-ac5-after.png` | |
| AC-6 | PASS | thrown=1, 착지 뒤 flying=0, hits=0 | |
| AC-7 | PASS | Q 누른 채 F → 0. 들기 상태(W, 고정 데이터 z 4.8) F → 0, 내려놓은 뒤 F → 1. `qa/d-ac7-holding.png`. 참고: 기획 고정 데이터 z 3.5에서는 W가 "앞에 들 수 있는 내 눈덩이가 없어요" 토스트로 실패(들기 거리 밖, 개발 노트에 적힌 차이) | |
| AC-8 | PASS | Enter → `#chat-input`에 `fF`, thrown 0. `qa/d-ac8-chat.png` | |
| AC-9 (데스크톱) | PASS | 1280×800 마우스에서 `#btn-throw` hidden=true | |
| AC-11 (데스크톱) | PASS | `#keys .k` 5줄: 걷기 / Q 굴리기 / W 들기·놓기 / F 던지기 / 드래그. F는 `.sv-kbd`. 1280에서 넘침 없음(622px). `qa/d-1280-keys.png`, 시안 `mockups/04b`와 순서·모양 일치 | |
| AC-12 (데스크톱) | PASS | 카드 열고 닫기 버튼 포커스 상태 F → 0, 카드 textarea에 `f` 입력은 글자만, Esc로 닫은 뒤 F → 1(`qa/card.json`, `qa/d-ac12-card.png`). 이름표는 프레임마다 조금씩 움직여 `locator.click()`이 "not stable"로 30초 시간 초과됨 → 현재 중심 좌표를 눌러 열었음 | |
| AC-12 (모바일) | PASS | 카드 열림 동안 `body.card-open`, `#btn-throw` visibility hidden(`qa/m-ac12-card.png`) | |
| AC-9 (모바일) | PASS | 390×844 터치: `#btn-throw` 보임, `aria-label="눈덩이 던지기"`, 탭 → thrown 1, 꾸미기 켜면 숨고 끄면 다시 보임, 지우기 도구에서는 보임(`qa/mobile.log`, `qa/m-default.png`, `qa/m-deco.png`) | |
| AC-10 | PASS | 던지기 (12,612,68×68), 굴리기 (12,692), 도크 위쪽 764: 서로 겹치지 않음, 둘 사이 12px, 화면 30–70% 띠(253–591) 밖. 가로 844×390, 태블릿 768×1024에서도 던지기·굴리기·도크·제목이 겹치지 않음(`qa/m-landscape.png`, `qa/m-tablet.png`). 시안 `mockups/01-mobile-default.png`와 배치·아이콘 일치 | |
| AC-11 (모바일) | PASS | 모바일 `#keys .k` 4줄 그대로, "던지기" 없음 | |
| AC-13 | PASS | `npm run test:e2e` 전체(74개, workers 2, 5180 포트 비어 있었음): 43 통과, 30 건너뜀(프로젝트별 skip), 1 실패, 12.0분(`qa/e2e-full.log`). 눈싸움 스펙 16개(데스크톱 12, 모바일 4)와 `layout.spec.ts` 모두 통과, `errors` 픽스처 콘솔 에러 없음. 실패 1개는 기존 `ownership.spec.ts:26` [mobile] "a click on the ball opens my card"(카드가 10초 안에 안 열림). `--workers=1 --repeat-each=3`으로 다시 돌리니 3/3 통과(`qa/e2e-rerun-ownership.log`)라 기능 실패가 아니라 부하(헤드리스 WebGL 두 개 동시) 때문으로 판단. `npm run build` 통과 | |
| AC-14 | 수동 확인 필요 | 혼자 모드로는 볼 수 없음. 코드 검토만: `net.ts` `syncRemote`의 `throw` 검증(배열 길이 5, `num` 범위, `sentAt:seq` 중복 제거, 처음 받은 값은 3초 안, `r.pos`에서 3m 안, 0.4초 간격), 속도·중력은 내 쪽 상수 사용 | 아래 "수동 확인 필요" 절차 |
| AC-15 | 수동 확인 필요 | 코드 검토만: `throwNow()`가 `isViewer()`이면 `promptSignIn('로그인하면 눈덩이를 던질 수 있어요.')` 후 돌아감. 문구 한 줄 렌더는 위 추가 확인에서 PASS | 아래 절차 |
| AC-16 | PASS | 코드 검토: `updateSnowballs`·`step`·`collide`·`testItem`·`spawnSparks`·`updateSparks`, `net.ts` `remoteHit`, `avatar.ts` `tiltBody`에 프레임마다 도는 `new THREE.*`, 배열·객체 리터럴, 클로저 없음(아이템 판정은 모듈 함수 `testItem`을 `forEach`에 넘김, 원격은 `remoteList` 인덱스 순회, 입자는 미리 잡은 `Float32Array`, 투사체 Vector3는 슬롯마다 미리 만듦). 원격 `throw` 처리는 presence를 받을 때만 돌고 키 문자열 하나를 만든다(`say`와 같음). 실측(`qa/perf.log`): `scene.children.length` 126 → 첫 던지기 151(투사체 24 + Points 1) → 30초 동안 F 45번 던진 뒤 151, 최대 151 → `throwSnowball` 60번 한꺼번에 151, flying 24 상한 → 착지 뒤 0. 개발 노트 수치(127→152)와 1 차이는 시작 장면 구성 차이로 보이며 증가량 25는 같다 | |

## 추가 확인
| 항목 | 결과 | 근거 | 재현 절차(FAIL일 때) |
|---|---|---|---|
| 561–720px 창의 데스크톱 키 안내 넘침 | **FAIL** | 561px: `#keys` 상자 537px인데 내용 604px, 마지막 줄 오른쪽 끝 616px(창 561px 밖). 600px: 상자 576px, 끝 616px. 640·680·700·720·760px은 들어감(`qa/widths.log`, `qa/w-561-keys.png`, `qa/w-600-keys.png`, `qa/w-640-keys.png`). `#keys`는 `flex-wrap:nowrap; overflow:visible`이라 "드래그 내 눈덩이 옮기기"가 유리 판 밖으로 나가 잘린다. F 칩이 없던 때 길이(약 534px)라면 561px에서도 들어가므로 이번 변경으로 생긴 문제다. 디자인 스펙 2절이 "넘치면 `#keys`에 `flex-wrap:wrap`, `height:auto`, `--radius-guide`"로 처리하라고 정해 두었으나 반영되지 않았다 | 마우스(거친 포인터 아님) 브라우저 창을 폭 561~639px, 높이 800으로 열고 `/?off=grain,snow,stars,halos,glow&pr=1`에서 아래 키 안내를 본다. 오른쪽 끝 "내 눈덩이 옮기기"가 판 밖으로 나가거나 화면 밖에서 잘린다 |
| 보기 전용 안내 문구가 모바일에서 한 줄 | PASS | 390×844에서 `toast('로그인하면 눈덩이를 던질 수 있어요.')`로 띄우면 줄 1개, 높이 36px, 폭 217px. 토스트가 뜨면 굴리기·던지기 버튼이 위로 올라가 겹치지 않음(`qa/m-viewonly-toast.png`). `player.ts`가 이 문구를 `promptSignIn`에 넘기는 것을 코드로 확인. 혼자 모드에는 `auth`가 없어 `promptSignIn` 경로 자체는 띄우지 못하므로 같은 `toast()`로 렌더만 확인했다 | |
| `npm run build` | PASS | 종료 코드 0(`qa/build.log`) | |

## 접근성
자동 확인(`qa/mobile.log`, `qa/mobile2.log`, `qa/mobile3.log`):
- PASS `<button type="button">`, `aria-label="눈덩이 던지기"`, `aria-keyshortcuts="F"`, `aria-pressed` 없음, `disabled` 쓰지 않음, 아이콘 svg `aria-hidden="true"`
- PASS 터치 대상 68×68(≥44), `touch-action:none`, tap highlight 투명, `.sv-glass.sv-roll`, z-index 2
- PASS 포커스 시 `:focus-visible` 2px 실선 테두리, 2px 띄움(`qa/m-focus-visible.png`)
- PASS 외장 키보드: 버튼에 포커스 두고 Enter → 한 번만 던지고 말하기 입력창은 열리지 않음. Space → 한 번만 던짐
- PASS 쿨다운: `data-cooling` true→false, 쿨다운 중 아이콘 색 `--on-glass-muted`(rgba(243,246,255,.72)). 한 태스크 안 pointerdown 두 번 → 1번만 던짐
- PASS 누름 상태(`data-down`) `scale(.94)`, 줄인 움직임(`prefers-reduced-motion: reduce`)에서는 transform none, transition 0s
- 참고: `qa/mobile.log`의 FAIL 4건(터치 연타 +1, Enter/Space 횟수, 누름 scale)은 측정 방법 문제였다. 헤드리스 프레임이 매우 느려 Playwright 탭 두 번 사이가 3.2초나 벌어졌고(쿨다운 0.6초보다 김), 앞 단계 숫자가 다음 검사로 이어졌으며, transition 도중 값을 읽었다. 페이지 안에서 한 번에 확인한 `qa/mobile3.log`와 숫자를 새로 센 `qa/mobile2.log`에서 모두 PASS
- 수동: 스크린리더가 실제로 "눈덩이 던지기 버튼"으로 읽는지, `#toast[role=status]` 안내를 읽는지

## 수동 확인 필요
- **AC-14 공유 모드 동기화**: 테스트용 Supabase 프로젝트(운영 DB 말고)로 `npm run dev`를 띄우고, 서로 다른 Google 계정으로 로그인한 브라우저 A·B를 같은 광장에 둔다. A가 방향키로 B를 바라보고 2~5m 거리에서 `F`를 누른다. 확인: (1) B 화면에서 A 아바타 앞에서 눈덩이가 날아오고 A가 앞으로 살짝 기울어진다 (2) 맞으면 B 화면에서 B 아바타가 뒤로 움찔하고 퍽 소리가 난다 (3) A 화면에서도 B 아바타가 움찔한다 (4) B가 막 들어온 직후 A의 예전 던지기가 다시 그려지지 않는다 (5) 4초마다 presence가 다시 와도 같은 던지기가 두 번 그려지지 않는다 (6) A가 연타해도 0.6초에 한 번만 날아온다
- **AC-15 보기 전용**: 공유 모드에서 로그아웃 상태로 데스크톱 `F`, 휴대폰 `#btn-throw` 탭. 눈덩이가 나가지 않고 `#toast`에 "로그인하면 눈덩이를 던질 수 있어요."가 한 줄로 뜨는지, 버튼은 보이는지, 다른 사람이 던진 눈덩이와 움찔은 보이는지
- **3D 연출 품질**: 투사체가 앞으로 구르며 날아가는 모습, 눈가루 색(흰색 75%·서리색 25%)과 크기, 아바타 기울임(GLB 발끝이 뜨지 않는지), 소리 `toss`/`splat` 크기. 헤드리스 화면에서는 작은 눈덩이·가루가 판단할 만큼 보이지 않았다
- **실제 휴대폰 터치**: 한 손가락으로 드래그해 걸으면서 다른 엄지로 `#btn-throw`를 탭할 때 던져지는지(두 번째 손가락의 pointerdown), 굴리기 버튼과 잘못 눌리지 않는지
- 스크린리더 읽기(위 접근성)

## 회귀 의심
- **데스크톱 키 안내 넘침(561–639px)**: F 칩이 더해져 키 안내가 약 70px 길어지면서 561~639px 마우스 창에서 판 밖으로 넘친다(위 추가 확인 FAIL). 디자인 스펙 2절의 대응(`flex-wrap:wrap`, `height:auto`, `--radius-guide`)이 필요하다. 640px 이상과 1280px은 문제없다
- `ownership.spec.ts:26` [mobile]은 이번 실행과 앞선 QA 실행(`qa/e2e-full-previous.log`)에서 둘 다 병렬 실행 중에만 실패했다. 혼자 돌리면 통과한다. 이번 변경과의 관련은 확인되지 않았지만, 같은 테스트가 반복해서 실패하므로 부하가 낮은 기기에서 전체를 한 번 더 돌려 보기를 권한다
- 데스크톱에서는 꾸미기·지우기 도구 중에도 F로 던질 수 있다(개발 노트에 적힌 개발 결정, 디자인이 개발에 맡긴 부분). 결함은 아님
