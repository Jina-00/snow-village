# 개발 노트: 눈싸움 (눈덩이 던지기)

작업 위치: worktree `/Users/jina/snowman-snowball-fight`, 브랜치 `feature/snowball-fight`(master 기준, 마을은 루트 `index.html`).

## 변경 파일
- `src/snowballs.ts`(새 파일): 투사체 풀 24개(`ballGeo` + `M.snow`, 반지름 0.12, 그림자 없음)와 눈가루 `THREE.Points` 1개(112점, 고리 버퍼). 풀은 첫 던지기에서 만든다(순환 import 때문에 `ballGeo`가 아직 없을 수 있음). `throwSnowball(x, z, heading, owner)`와 `updateSnowballs(dt)`를 내보낸다. 궤적은 기획 초기값(앞 0.4m, 지면+1.0m, 수평 11, 수직 1.5, 중력 9.8, 최대 2초)이다. 0.15m 단위 하위 단계로 판정해 얇은 나무 기둥을 뚫고 지나가지 않게 했다. 판정 순서는 원격 아바타 → 내 아바타(남이 던진 것만, 0.15초 뒤부터) → `state.items` ball → 마을 기본 눈사람 → `obstacles` → 지면이다. 저장·아이템 함수는 import하지 않는다. `#c`의 `data-sb-thrown/flying/hits`는 값이 바뀔 때만 쓴다
  - 눈가루: 디자인 표대로 입자 수(14/9, 땅 8/5, 줄인 움직임 5), 수명, 속도, 중력 6, 감쇠 0.9/프레임(`pow(0.9, dt*60)`)을 따랐다. 색은 `--snow-cap` #fff 75%, `--frost` #b9c8f2 25%(16진 상수, 주석에 토큰 이름)다. 투명도는 4성분 정점 색(three의 vertexAlphas)으로, 입자 크기는 `onBeforeCompile`에서 `aSize` 속성 한 줄을 넣어 처리했다. 끝으로 갈수록 0.7배로 줄고, 쓰지 않는 점은 크기 0이다
  - 소리: 한 프레임에 여러 번 맞아도 `splat`은 한 번만 울린다(가장 큰 k). 남이 던진 것은 `max(0, 1 − d/20)`로 줄이고, 내가 맞으면 1.2다
- `src/player.ts`: `F`/`ㄹ` keydown(`typing()`, `e.repeat`, `isComposing`/229, textarea 검사). `throwNow()`는 보기 전용이면 `promptSignIn('로그인하면 눈덩이를 던질 수 있어요.')`, 굴리기·들기·드래그·카드 열림이면 무시, 쿨다운 600ms, `throwSnowball`, `sendPresence({ throw: [x, z, heading, seq, Date.now()] })`, 내 아바타 `lean`, `sfx.toss`, 버튼 쿨다운 표시. `flinchMe()`(남의 눈덩이에 맞았을 때)
- `src/net.ts`: `Remote`에 `lastThrow`, `lastThrowAt`. `syncRemote`에서 `pr.throw` 검증(배열 길이 5, `num` 범위, `sentAt:seq` 중복 제거, 처음 받은 값은 3초 안의 것만, 보고된 `r.pos`에서 3m 안, 같은 사람 0.4초 간격). 통과하면 그 사람 앞에서 `throwSnowball`과 `lean`. 속도·중력은 받지 않는다. 할당 없이 판정하려고 `remoteList` 배열(`remote` Map과 함께 관리)과 `remoteHit()`을 추가했다
- `src/avatar.ts`: `Avatar`에 `hitT`, `throwT`. `lean(a)`(0.3초, +0.16rad), `flinch(a)`(0.35초, −0.22rad, ease-out `(1−u)³`, 되튐 +0.03). `animateAvatar` 끝에서 `model.root`(없으면 `standIn.body`)의 `rotation.x`에만 더하고 ±0.3으로 자른다. 줄인 움직임에서는 기울이지 않는다
- `src/village.ts`: `villageBalls`(마을 기본 눈사람 눈덩이 3개의 중심·반지름) 내보내기
- `src/audio.ts`: `sfx.toss()`, `sfx.splat(k)`(디자인 초기값 그대로)
- `src/auth.ts`: `promptSignIn(msg?)`가 문구를 인자로 받는다. 기본값은 지금 문구 그대로라 다른 호출부는 바뀌지 않는다
- `src/util.ts`: `motion.reduced`(`prefers-reduced-motion`을 모듈 수준에서 한 번 만들고 `change`로 갱신. 프레임마다 묻지 않는다)
- `src/main.ts`: 프레임 루프에서 `updateRemote` 다음에 `updateSnowballs(dt)`, `initUI`에 `throwBall: throwNow`
- `src/ui/Dock.tsx`: `ThrowButton`(`#btn-throw.sv-glass.sv-roll`, `aria-label="눈덩이 던지기"`, `aria-keyshortcuts="F"`, `data-cooling`, `hidden={!coarse || deco}`). `onPointerDown`에서 바로 던지고(`preventDefault`, 캡처 없음), 키보드는 `onClick`의 `detail === 0`일 때만 던진다. 도크 높이 측정은 `useAboveDock(extra)` 훅으로 뽑아 `RollButton`과 같이 쓴다
- `src/ui/App.tsx`: `UIActions.throwBall`, `ThrowButton` 렌더
- `src/ui/KeyGuide.tsx`: `GUIDE.desk`의 W 다음에 `[['F'], '던지기']`. `GUIDE.touch`는 그대로 4줄
- `src/ui/Icon.tsx`: `throw` 아이콘(디자인 스펙 경로 그대로)
- `src/ui/signals.ts`, `src/ui.ts`: `throwCooling` signal, `setThrowCooling()`
- `src/style.css`: `#btn-throw` 위치(굴리기 위 `68px + --space-3`, 휴대폰 값 따로), `[hidden]`, 쿨다운 `--on-glass-muted`, hover `--chip-fill`(`(hover:hover)`만), 누름 `--chip-fill-on` + `scale(.94)`(`:active` 또는 pointerdown 뒤 120ms `data-down`), `body.card-open` 숨김에 추가, 줄인 움직임 규칙
- `tests/e2e/snowball.spec.ts`(새 파일): AC-1~AC-12

## 스펙과 달라진 점
- **AC-2 테스트 방법**: Playwright `keyboard.press('ㄹ')`는 "Unknown key"로 실패한다. 그래서 `#c`에 `new KeyboardEvent('keydown', { key: 'ㄹ', bubbles: true })`를 보내 window 리스너까지 올라가게 했다. 기획서의 `key: 'ㄹ'`와 같은 이벤트다
- **AC-3 테스트 방법**: 소프트웨어 WebGL에서는 한 프레임이 수백 ms~수 초 걸려 실제 키 입력 5번이 200ms 안에 처리된다는 보장이 없다. 그래서 keydown 5번을 한 태스크 안에서 연달아 보냈다. 0.7초 뒤 두 번째 던지기는 실제 키로 누른다
- **AC-1/AC-6 대기 시간**: 기획은 "3초 안에 `data-sb-flying=0`"이다. 하지만 헤드리스에서는 `dt`가 0.05로 잘리고 프레임이 느려서, 약 0.7초짜리 비행이 벽시계로 4~6초 걸리는 것을 확인했다. 그래서 E2E 대기는 20초(`LAND`)로 늘렸다(6초로도 부하가 심할 때 실패했다). 게임 시간 기준 비행은 2초 상한 안에서 끝난다. AC-1의 "날고 있는 수가 1 이상"은 MutationObserver로 바뀐 값을 모두 기록해 확인한다(폴링 사이에 내려앉는 경쟁을 막으려는 것)
- **AC-7(들기) 고정 데이터**: `ballAhead(ME)`의 기본 위치(z 3.5)는 들기 거리(`tools/carry.ts` REACH 1.3, 표면까지 1.9m) 밖이라 W가 실패한다. 그래서 `ballAhead(ME, { z: 4.8 })`로 들 수 있는 거리에 두었다
- **누름 상태 시간**: 스펙은 "pointerdown부터 80ms"였는데 120ms로 두었다. 느린 기기에서 한 프레임 안에 사라지지 않게 하려는 것이다
- **`--action-size` 토큰**: 선택 제안이라 넣지 않았다. `style.css`와 `Dock.tsx`의 `68px`는 기존 `48px`처럼 리터럴로 두고 주석을 달았다
- **데스크톱 F와 꾸미기 도구**: 디자인이 개발에 맡긴 부분이다. 꾸미기·지우기 도구 중에도 F로 던질 수 있게 두었다(저장과 무관하고, 키보드에는 숨길 버튼이 없다)
- **원격 던지기 소리**: 디자인 표대로 `toss`는 내가 던질 때만 내고, 원격 투사체는 `splat`만 거리에 따라 줄여 낸다
- `?off=snowballs` 스위치는 두지 않았다(디자인: 선택)

## QA가 확인할 것
혼자 모드: `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run dev`. 상태는 캔버스 `#c`의 `data-sb-thrown`, `data-sb-flying`, `data-sb-hits`로 본다.
- AC-1: 1280×800, 캔버스 클릭 후 `F`. `#c[data-sb-thrown="1"]`, 잠깐 `data-sb-flying="1"`, 이어서 `0`. 앞으로 작은 눈덩이가 돌며 날아가 땅에 눈가루가 낮게 튄다
- AC-2: 한글 자판에서 `ㄹ`(또는 콘솔에서 `#c`에 `key:'ㄹ'` keydown 보내기)
- AC-3: `F` 연타 → 0.6초에 한 번만 나간다
- AC-4/5: 시작 위치 2.5m 앞 눈덩이(내 것 / `by: 'someone-else'`)를 향해 `F` → `data-sb-hits="1"`, 눈사람에 흰·서리색 가루가 튄다. localStorage `snowman-village-v1`과 `#count`가 그대로이고 `#toast`가 뜨지 않는다
- AC-6: 빈 눈밭에서 `F` → hits 0
- AC-7: `Q`를 누른 채 `F` / 내 눈덩이 앞에서 `W`로 든 채 `F` → 나가지 않는다
- AC-8: `Enter` → 입력창에 `f` → 글자만 들어간다
- AC-9: 390×844 터치에서 왼쪽 아래 둥근 버튼 두 개 중 위쪽 `#btn-throw`를 탭한다. 탭 직후 아이콘이 0.6초 흐려진다(`data-cooling="true"`). `[data-tool="deco"]`를 켜면 숨는다. 데스크톱에서는 보이지 않는다
- AC-10: 390×844에서 `#btn-throw` (12, 612, 68×68), `#btn-roll` (12, 692), `#dock` 위쪽 764. 세 영역이 겹치지 않는다(실측)
- AC-11: 데스크톱 `#keys`에 `F 던지기`(W 다음, 드래그 앞). 모바일 `#keys .k` 4줄
- AC-12: 내 눈사람(`ballAhead(ME, { name: '눈덩이' })`) 이름표를 눌러 카드를 연 뒤 닫기 버튼에 포커스를 두고 `F` → 늘지 않는다. 모바일에서는 `#btn-throw`가 숨는다
- AC-14(수동): 로그인한 두 브라우저를 같은 광장에 두고 A가 B 쪽으로 `F`를 누른다. B 화면에서 A 앞에서 눈덩이가 날아오고, 맞으면 B 아바타가 뒤로 움찔하며 소리가 난다. A 화면에서도 B가 움찔한다
- AC-15(수동): 공유 모드 로그아웃 상태에서 `F` 또는 `#btn-throw` → 눈덩이는 나가지 않고 `#toast`에 "로그인하면 눈덩이를 던질 수 있어요."가 뜬다. 버튼은 보인다
- 줄인 움직임(`prefers-reduced-motion: reduce` 에뮬레이션): 버튼이 줄어들지 않고, 투사체가 돌지 않고, 몸 기울임이 없고, 눈가루가 5점이다

## AC-16 성능 확인
- 코드 검토: `updateSnowballs`(및 `step`, `collide`, `spawnSparks`, `updateSparks`), `remoteHit`, `tiltBody`에는 `new THREE.*`, 배열·객체 리터럴, 클로저가 없다. 아이템 판정은 모듈 수준 함수 `testItem`을 `state.items.forEach`에 넘기고 결과는 모듈 변수(`hitN`, `found`)로 받는다. 원격 판정은 `remoteList` 배열을 인덱스로 돈다. 입자 상태는 미리 잡은 `Float32Array`다. 투사체 회전은 `rotateOnWorldAxis`(three 내부 모듈 쿼터니언 재사용)이고 축 벡터는 슬롯마다 미리 만든다. 날고 있는 것도 입자도 없으면 바로 돌아간다
- 원격 `throw` 처리는 presence를 받을 때만(프레임마다가 아니라) 돈다. 키 문자열 하나를 만드는 것은 `say` 처리와 같다
- 실측(dev 서버, 데스크톱 1280×800, 소프트웨어 WebGL, 콘솔에서 `import('/src/scene.ts')`로 `scene.children.length` 확인):
  - 던지기 전 127 → 첫 던지기 뒤 152(투사체 24 + Points 1) → 30초 동안 계속 던진 뒤 152
  - `throwSnowball`을 한 번에 60번 불러 풀을 넘치게 해도 152 그대로였다. 가장 오래된 것을 재사용하고 `data-sb-flying`은 24를 넘지 않으며, 다 내려앉으면 0으로 돌아온다
  - 이 측정 환경은 기기 부하로 3fps 안팎이라 30초 동안 실제로 던진 횟수는 8번이었다. 풀 크기 고정은 위 60번 넘침 시험으로 따로 확인했다

## E2E 결과
- 5180 포트가 비어 있어 `npm run test:e2e` 전체(74개, workers 2)를 돌렸다. 결과는 39 통과, 30 건너뜀(프로젝트별 skip), 5 실패, 16.3분이다. 그때 기기 부하가 높아(load average 8~13, 헤드리스 WebGL 약 3fps) 테스트 하나에 30~60초씩 걸렸다
  - 실패한 것: 눈싸움 AC-1·AC-6(착지 대기 6초 초과, 이후 20초로 늘림), 기존 `ownership.spec.ts` 카드 열기 2개(데스크톱 1개, 모바일 1개), 기존 `panels.spec.ts` 터치로 걷기 1개(60초 시간 초과)
- 실패한 5개를 `--workers=1`로 다시 돌리니 모두 통과했다(7 passed, 4.5분). 기존 스펙 실패는 이번 변경과 상관없는 시간 초과로 본다. 실패한 기존 테스트도 다른 프로젝트에서는 같은 실행에서 통과했다
- 눈싸움 스펙: 데스크톱 AC-1~AC-9(마우스)·AC-11·AC-12, 모바일 AC-9~AC-12가 모두 통과했다. 콘솔 에러 없음(`errors` 픽스처)
- 부하가 낮은 기기에서 전체를 한 번 더 돌려 보기를 권한다

## 남은 위험
- **GLB 기울임**: `model.root.rotation.x`에 더하는 방식이다. 스킨 애니메이션은 뼈를 움직이고 루트는 건드리지 않아서 지금은 섞여도 문제가 없다. 다만 실제 기기에서 발끝이 땅에서 뜨는 등 어색하면 기울임을 빼야 한다(`tiltBody`). 헤드리스 화면에서만 봤다
- **판정이 화면마다 다르다**(기획 위험 그대로): 원격 아바타는 보간된 위치로 판정한다
- **presence 묶음**: 쿨다운 600ms는 묶음 간격 150ms에 기대고 있다. 쿨다운을 줄이면 던지기가 덮일 수 있다
- **첫 받은 throw의 신선도**: 처음 받은 값은 보낸 시각이 3초 안이어야 그린다. 두 기기의 시계가 3초 넘게 어긋나면 그 사람이 처음 던진 한 번은 안 보일 수 있다(두 번째부터는 보인다). `say`와 같은 방식이다
- **공유 모드(AC-14, AC-15)는 직접 확인하지 못했다**: 혼자 모드 E2E와 코드 검토만 했다. 사람 확인이 필요하다
- **E2E 속도**: 소프트웨어 WebGL에서 이 스펙은 무겁다. `test.slow()`를 걸었고 대기 시간을 넉넉히 잡았다
- **561–720px 창의 데스크톱 키 안내 폭**: 디자인이 지적한 대로 F 칩 때문에 약 70px 길어졌다. 이 폭대는 확인하지 않았다(QA 확인 항목)

## 수정 1회차
QA FAIL: 마우스 창 폭 561~639px에서 데스크톱 `#keys`(F 칩이 생겨 내용 604px)가 판 폭보다 길어 "드래그 내 눈덩이 옮기기"가 유리 판 밖으로 나가고, 561px에서는 화면 밖에서 잘렸다.

### 변경 파일
- `src/style.css`: `@media (min-width:561px) and (max-width:639px)`에서 `#keys:not(.touch)`에 `flex-wrap:wrap`, `height:auto`, `row-gap:var(--space-1)`, 위아래 `padding: var(--space-2)`, `border-radius:var(--radius-guide)`를 준다. 디자인 스펙 2절의 처리(모바일 키 안내와 같은 반경)다. 640px 이상, 터치 안내(`.touch`), 560px 이하 휴대폰 규칙은 건드리지 않는다. 새 값은 없고 토큰만 썼다

### 확인
- `npm run build` 통과
- 혼자 모드 dev 서버(5191, 확인 뒤 끔)에서 마우스 창으로 실측했다. 판 안에 들어감 = scrollWidth ≤ clientWidth, 칩의 오른쪽·아래가 판 안, 판이 화면 안이고 `#tools` 위
  - 561: 2줄, 높이 60, 판 12–549, 마지막 칩 오른쪽 475, 반경 18px → 들어감
  - 600: 2줄, 판 12–588 → 들어감(F 던지기까지 첫 줄, 드래그가 둘째 줄)
  - 639: 2줄, 판 12–627 → 들어감
  - 640: 1줄, 높이 38, 판 12–628, 마지막 칩 616, 반경 999px(알약 그대로) → 들어감
  - 720: 1줄, 판 49–671 → 들어감
  - 1280: 1줄, 판 329–951 → 들어감(지금 모습 그대로)

### QA가 확인할 것
- 마우스 창 561·600·639px: 데스크톱 키 안내가 두 줄로 접히고 둥근 모서리(18px) 판 안에 모두 들어간다. 640·720·1280px은 한 줄 알약 그대로다
- 390×844 터치: 키 안내 4줄 그대로(`layout.spec.ts`)
- E2E: `layout.spec.ts` 전체와 `snowball.spec.ts` AC-11(데스크톱 F 칩, 모바일 4줄)을 데스크톱·모바일에서 돌려 10개 모두 통과했다(10개 건너뜀은 프로젝트별 skip)

## 검토 수정 1
사용자 요청은 두 가지다. 하나는 "눈덩이를 던질 때 손을 올려서 눈덩이를 들었다가 던지게", 다른 하나는 "던졌을 때 눈가루 양을 더 늘리고 더 퍼지게"(맞을 때 튀는 눈가루)다.

### 던지기 동작
- **뼈 확인**: `villager.glb`는 Mixamo 뼈대다(`mixamorig:RightArm` / `RightForeArm` / `RightHand`, GLTFLoader가 `:`를 빼서 `mixamorigRightArm`). 그래서 대안 없이 뼈를 직접 돌렸다
- **방식**(`src/avatar.ts`): 매 프레임 믹서보다 먼저 지난 프레임에 돌린 위팔·아래팔을 처음 자세(`rest`, 모델을 붙일 때 저장)로 되돌린다. 클립이 돌면 믹서가 다시 쓴다. 믹서 갱신과 몸 기울임이 끝난 뒤, 위팔→아래팔과 아래팔→손 방향을 목표 방향으로 돌린다(`aimBone`, 월드 공간에서 `setFromUnitVectors`로 구한 회전을 가중치만큼 섞음). 아바타 공간 방향으로 정하므로 뼈의 로컬 축과 상관없다. 동작이 끝나면 다음 프레임에 원래대로 돌아간다. 대기 모형(stand-in)은 오른팔 `rotation.x`로 같은 동작을 한다
- **자세**: 들기는 위·바깥·뒤 `(0.55, 0.8, −0.3)`, 놓기는 앞 `(0.15, 0.2, 1)`이다. 이 모델은 머리가 큰 2등신이라 어깨가 약 0.67m, 팔이 약 0.3m다. 그래서 손은 최고 약 0.92m까지만 올라간다(머리 위로는 못 간다). 큰 모자에 가려지지 않게 바깥쪽으로 벌려 든다
- **시간**: 들기 0~0.12초, 휘두르기 0.12~0.24초에 손에서 놓고, 0.24~0.45초에 팔이 돌아온다. 쿨다운 0.6초 안에 끝난다. 몸 기울임은 들 때 뒤로 −0.06rad, 놓을 때 앞으로 +0.16rad
- **들고 있는 눈덩이**: 아바타마다 메시 하나(`SphereGeometry(1,16,12)` 공유 + `M.snow`, 반지름 0.12)를 첫 던지기 때 만들어 아바타 그룹의 자식으로 둔다. 원격 아바타가 사라질 때 같이 사라지고, `scene.children`은 늘지 않는다. 놓을 때까지 매 프레임 손 위치로 옮긴다(할당 없음)
- **출발점**: 투사체는 놓는 순간 손의 월드 위치(`a.hand`)에서 출발하고, 방향은 F를 누를 때의 heading이다. 손이 약 0.7m로 낮아져 수직 속도를 1.5에서 1.8로 올렸다(사거리 약 6m, `ballAhead`를 맞힌다). 땅에 묻히지 않게 출발 높이를 `지면 + 0.17` 이상으로 둔다
- **연결**: `startThrow(avatar, heading, owner)`(player·net 둘 다)가 동작을 시작하고, 놓는 순간 `avatar.ts`가 `setReleaseHandler`로 등록된 `snowballs.ts`의 `launch`를 부른다. 그래서 `avatar.ts`는 `snowballs.ts`를 import하지 않는다. 원격 아바타도 `throw` 신호를 받으면 같은 동작을 하고, 내 화면에서 그 사람의 손에서 눈덩이가 나간다(신호의 x·z는 검증에만 쓴다). 손에 든 채 다음 던지기가 오면 들고 있던 것을 바로 놓는다
- **줄인 움직임**: 팔을 휘두르지 않고 몸도 기울이지 않는다. 같은 시점(0.24초)에 지금 손 위치에서 눈덩이가 나간다
- **던지기 수 세는 시점**: `data-sb-thrown`은 **F를 누른 순간**(던지기가 받아들여진 순간) 센다. `data-sb-flying`은 손에서 놓는 순간 늘어난다. AC-3(연타 5번 직후 1)과 AC-7·AC-12(0 그대로)가 그대로 맞고, AC-1은 MutationObserver로 flying이 1 이상이 된 적이 있는지 본다
- `throwSnowball(x, z, heading, owner)`는 `countThrow()`와 `launch(x, y, z, heading, owner)`로 나뉘었다. `lean`은 `startThrow`에 합쳤다

### 눈가루 (`src/snowballs.ts`)
| 항목 | 이전 | 지금 |
|---|---|---|
| 맞은 대상 입자 수 (데스크톱/터치) | 14 / 9 | 30 / 18 |
| 땅 입자 수 | 8 / 5 | 16 / 10 |
| 줄인 움직임 | 5점, 0.3초 | 8점, 0.35초 |
| 초속 (대상 / 땅) | 1.4–3.0 / 0.8–1.8 | 2.2–4.5 / 1.4–3.2 |
| 원뿔 반각 | 약 70° (법선 0.7 섞음) | 약 85° (법선 0.25 섞음) |
| 감쇠 | 0.9/프레임 | 0.95/프레임 |
| 퍼지는 거리 | 약 0.5m | 약 1.0–1.5m |
| 수명 (대상 / 땅) | 0.45–0.6 / 0.35–0.45초 | 0.55–0.75 / 0.45–0.6초 |
| 입자 크기 | 0.06–0.10 | 0.07–0.12 (늘어난 퍼짐에서도 보이게) |
| 풀 | 112점 | 240점 (동시에 8번 × 30) |

- 감쇠를 바꾼 이유: 0.9/프레임이면 초속 4.5여도 약 0.5m에서 멈춘다(이동 거리 ≈ v / (−ln 0.9 × 60)). 1.0–1.5m를 맞추려고 0.95로 했다
- 색 비율(흰 75%, 서리색 25%), Points 1개, `Float32Array`, 프레임마다 할당 없음은 그대로다

### 확인
- `npm run build` 통과
- 스크린샷(시계를 멈추고 0.05초씩 진행해 찍음, 혼자 모드 dev 서버): `mockups/throw-anim-0-start.png`(들기 시작, 손에 눈덩이), `throw-anim-1-raise.png`(팔을 든 순간), `throw-anim-2-release.png`(손에서 막 떠난 순간), `splat-1-hit.png`(맞는 순간), `splat-2-spread.png`(퍼진 뒤)
- AC-16 다시 확인(dev 서버를 새로 띄워서 측정): 던지기 전 127 → 첫 던지기 뒤 152 → 30초 연달아 던지기 + `launch` 60번을 한 번에 불러도 152 그대로, flying은 0으로 돌아옴. 들고 있는 눈덩이는 아바타 그룹 안에 있어 장면 자식 수에 들어가지 않는다
  - 참고: 파일을 고친 뒤 HMR 상태의 dev 서버에서 콘솔로 `import('/src/snowballs.ts')`를 하면 앱과 다른 모듈 인스턴스가 실려 177로 보인다. 측정은 서버를 새로 띄워서 했다
- 줄인 움직임(`reducedMotion: 'reduce'` 에뮬레이션): F를 누르면 팔 동작 없이 눈덩이가 나가 `ballAhead`에 맞는다(hits 1)
- E2E `snowball.spec.ts`(데스크톱·모바일): 처음 실행에서 14개 통과, AC-4·AC-5 2개가 실패했다. 손에서 놓기까지 게임 시간 0.24초가 더 걸리는데, 소프트웨어 WebGL에서는 이것이 벽시계로 몇 초가 된다. 그래서 2초 안에 `data-sb-hits="1"`이 되지 않았다(실패 시점에 flying=1, 날아가는 중). `hits` 대기를 `LAND`(20초)로 늘리고 두 개를 다시 돌려 통과했다. 이제 스펙의 기다림 값은 모두 `LAND`다. 기획 AC-4의 "2초 안에"는 게임 시간 기준으로는 맞는다(놓기 0.24초 + 비행 약 0.2초)

## 검토 수정 2
사용자 요청: 맞을 때 튀는 눈가루를 빛나게 하고 더 잘 보이게. 고른 방식은 "겹칠수록 밝아지는 가산 혼합"이다. 팔 동작, 입자 수, 퍼짐, 풀 크기(240)는 그대로 두었다.

### 변경 (`src/snowballs.ts`)
- 재질: `PointsMaterial`에 `blending: THREE.AdditiveBlending`, `depthWrite: false`, `toneMapped: false`, `transparent`, `vertexColors`를 준다
- 텍스처: `flakeTex()`는 32px에 가장자리가 금방 끊겨 빛 번짐이 약했다. 그래서 `snowballs.ts` 안의 `glowTex()`(64px radial gradient: 중심 1 → 25% 0.85 → 55% 0.3 → 끝 0, sRGB)를 풀을 만들 때 한 번만 만든다. 프레임마다 만들지 않는다
- 크기: 0.07–0.12 → **0.18–0.32**(약 2.6배). 끝으로 갈수록 0.7배로 줄어드는 것은 그대로다
- 색: 흰색 75%, `--frost` #b9c8f2 25% 비율은 그대로다. 가산이라 겹치면 하얗게 타서, 입자 색에 `GLOW = 0.75`를 곱했다. 입자마다 원래 색을 `sTint`(Float32Array, 미리 잡음)에 두었다
- 흐려지기: 가산 혼합에서는 알파보다 색이 중요해서, 수명 앞 40%는 그대로 두고 그 뒤 정점 색의 RGB를 0으로 줄인다. 다 끝난 점은 RGB·알파·크기 모두 0이다
- 밤에 세게 하는 처리는 넣지 않았다(지시대로)

### 확인
- 캡처(혼자 모드 dev 서버, 시계를 멈추고 0.05초씩 진행, `?time=13` 낮 / `?time=22` 밤, 카메라 8m): `mockups/glow-{day|night}-{snowman|ground|house|tree}-{hit|spread}.png` 16장. `hit`는 맞은 직후, `spread`는 약 0.25초 뒤다
  - 낮: 밝은 눈밭과 흰 눈사람 위에서도 서리빛 테두리를 가진 하얀 빛 점으로 또렷하다. 이전처럼 "가늘게 흩날리는" 느낌이 아니다
  - 밤: 점이 밝게 보이지만 가로등·창문보다 작고 짧아(0.55–0.75초) 번쩍이는 느낌은 아니다
  - 집: `obstacles[0]`(첫 집) 문 앞 벽에 맞혔다. 처음 고른 큰 나무 캡처도 `tree`로 남겼다
- AC-16: dev 서버를 새로 띄워서 쟀다. 던지기 전 127 → 첫 던지기 뒤 152 → 30초 연달아 던지기 + `launch` 60번 뒤에도 152, flying은 0으로 돌아온다. `updateSparks`에는 할당이 없다(`sTint`는 미리 잡은 배열)
- `npm run build` 통과
- E2E `snowball.spec.ts`(데스크톱·모바일): 16개 모두 통과(4.9분), 콘솔 에러 없음
