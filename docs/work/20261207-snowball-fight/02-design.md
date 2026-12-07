# 디자인 스펙: 눈싸움 (눈덩이 던지기)

## 디자인 방향
던지기는 마을에 새 화면을 더하지 않고, 이미 있는 두 부품을 늘려 쓴다. 모바일은 `#btn-roll`과 같은 유리 원(`.sv-glass.sv-roll`)을 하나 더 두고, 데스크톱은 키 안내 줄에 칩 하나만 더한다. 주인공은 3D 장면이다. 맞았을 때 눈가루는 말풍선 등장 연출(`bundle.css` 눈송이 흩날림)과 같은 흰 가루눈과 서리색으로 짧게 "퍽" 하고 끝나며, 빛나거나 화면을 흔드는 효과는 넣지 않는다.

기준 문서: `design-system/README.md`, `components/Toolbar/README.md`, `components/KeyGuide/README.md`. 01-plan과 어긋나는 곳은 design-system을 따랐고, 그런 곳은 본문에 "(기획과 다름)"으로 표시했다.

## 화면/부품

### 1. 모바일 던지기 버튼 `#btn-throw`
**면과 모양**: `#btn-roll`과 같은 `.sv-glass.sv-roll`(지름 68px 유리 원)을 쓴다. 디자인 시스템에서 둥근 행동 버튼은 이 부품 하나뿐이라 새 면이나 새 크기를 만들지 않는다. 도크(`#tools`)에는 넣지 않는다. Toolbar README가 도크를 꾸미기·지우기·말하기 3개로 정해 두었고, 사용자도 "데스크톱 도크 버튼 없음"으로 결정했다.

**위치: 굴리기 버튼 바로 위, 같은 왼쪽 세로줄**
```
        (화면 30–70% 띠: 비움)
  ┌────┐
  │ 던 │  #btn-throw   68×68  ← 엄지가 위로 살짝 뻗는 자리
  └────┘
   12px (--space-3)
  ┌────┐
  │ 굴 │  #btn-roll    68×68  ← 지금 자리 그대로
  └────┘      ┌─────────────────┐
   4px        │  #dock (#tools)  │
──────────────┴─────────────────┴── 화면 아래 + --space-6
```
- 이유: `RollButton` 주석대로 이 앱은 "왼손 엄지로 행동, 다른 손 드래그로 걷기"로 짜여 있다. 던지기도 같은 왼손 엄지가 맡아야 걸으면서(오른손 드래그) 던질 수 있다. 오른쪽 아래에 두면 걷던 손가락을 떼야 한다
- 굴리기와 던지기는 동시에 쓰지 않는다(굴리는 중 던지기는 무시, AC-7). 같은 엄지로 번갈아 누르는 배치가 맞다
- 오조작 방지: 두 원 사이를 `--space-3`(12px) 띄우고, 아이콘 모양을 확실히 다르게 하고(굴리기는 아래쪽 원+바닥선, 던지기는 위쪽 오른편 원+날아가는 선), 누르는 방식도 다르다(굴리기는 누르고 있기, 던지기는 한 번 탭)
- 가로: `left: calc(env(safe-area-inset-left,0px) + var(--space-3))`로 `#btn-roll`과 같다
- 세로:
  - 기본(태블릿 등 `>560px` 거친 포인터): `bottom: calc(env(safe-area-inset-bottom,0px) + var(--space-6) + 68px + var(--space-3))`
  - 휴대폰(`max-width:560px`): `bottom: calc(env(safe-area-inset-bottom,0px) + var(--space-6) + 48px + 3 * var(--space-1) + 68px + var(--space-3))`
  - 채팅이나 토스트 때문에 도크가 커지면 `RollButton`이 `bottom`을 다시 계산한다. 던지기 버튼도 같은 값에 `+ 68px + var(--space-3)`를 더해 따라 올라간다. 측정 코드는 둘이 같이 쓴다(예: `useAboveDock()` 훅 하나로 뽑아 `RollButton`과 `ThrowButton`에 넘김). 측정은 지금처럼 ResizeObserver 콜백에서만 하고 렌더 중에는 하지 않는다
- 390×844 확인값: 도크 위쪽 y≈764, 굴리기 692–760, 던지기 612–680. 화면 30–70% 띠(253–591)를 비우고 `#dock`·`#btn-roll`과 겹치지 않는다(AC-10). 가로 844×390에서는 던지기 218–286, 제목 패널 아래쪽 y≈72와 겹치지 않는다
- 겹침 순서: `position:fixed; z-index:2`(`#btn-roll`과 같다)

**마크업** (`src/ui/Dock.tsx`, `RollButton` 옆에 `ThrowButton`)
```html
<button id="btn-throw" class="sv-glass sv-roll" type="button"
        aria-label="눈덩이 던지기" aria-keyshortcuts="F"
        data-cooling="false"
        hidden={!coarse.value || tool.value === 'deco'}>
  <Icon name="throw" size={24} />   <!-- svg aria-hidden="true" -->
</button>
```
- 토글이 아니고 한 번 하는 행동이라 `aria-pressed`는 두지 않는다
- 쿨다운에도 `disabled`를 쓰지 않는다. 버튼이 0.6초마다 포커스를 잃었다 되찾게 되기 때문이다. 쿨다운 중 탭은 `throwNow`가 조용히 무시한다
- `body.card-open`일 때 숨김: `style.css`의 `body.card-open #dock,body.card-open #btn-roll{visibility:hidden}`에 `#btn-throw`를 더한다

**아이콘 `throw`** (`src/ui/Icon.tsx`의 `PATHS`에 추가. 24px 격자, 선 1.8, 둥근 끝, `currentColor`)
```
'throw': '<circle cx="16.5" cy="7.5" r="3.5"/><path d="M4 20c1.8-4.2 4.6-7.2 8.2-8.8"/><path d="M4.5 14.2c1.4-1.9 3-3.3 4.8-4.2"/><path d="M10 20.2c1.5-1.8 3.2-3.1 5-3.9"/>'
```
오른쪽 위에 눈덩이가 있고, 왼쪽 아래에서 그쪽으로 휘어 오르는 속도선 세 줄이 붙는다. `roll` 아이콘(아래쪽 원+바닥선)과 무게중심이 반대라 작게 봐도 구별된다. 렌더 크기는 `#btn-roll`과 같은 24px이다. 개발자가 화면에서 보고 선 끝을 0.5 단위로 다듬어도 된다. 다듬을 때 원과 선 사이 틈(약 1.5)은 남긴다.

### 2. 데스크톱 키 안내 `#keys`
- `src/ui/KeyGuide.tsx`의 `GUIDE.desk`에 W 다음, 드래그 앞으로 `[['F'], '던지기']`를 넣는다
  - 순서: `← ↑ ↓ →` 걷기 · `Q` 누른 채 걸으면 굴리기 · `W` 들기·놓기 · **`F` 던지기** · `드래그` 내 눈덩이 옮기기
  - 키보드 행동(Q·W·F)을 한데 모으고, 포인터 행동(드래그)을 마지막에 둔다
- 부품은 그대로 쓴다: `.k` 안에 `.sv-kbd`(F) + "던지기". 새 클래스는 없다
- `GUIDE.touch`(4줄), `eraseTouch`, `eraseDesk`는 바꾸지 않는다(AC-11, KeyGuide README의 "터치 안내 네 줄")
- 칩 글자는 대문자 `F` 하나다. 한글 자판 `ㄹ`은 안내에 적지 않는다. Q·W도 `ㅂ`·`ㅈ`를 적지 않는 지금 방식과 같다
- 폭: 키 안내 줄이 약 70px 길어져 전체 약 690px가 된다. 1280px에서는 넉넉하다. 561–720px 창에서는 `nowrap`이라 도크 폭(`100vw − 24px`)을 넘을 수 있으니 QA가 확인한다. 이 폭대는 지금도 빠듯하다. 넘치면 `#keys`에 `flex-wrap:wrap`과 `height:auto`를 주고 반경은 `--radius-guide`로 한다(모바일 키 안내와 같은 처리)

### 3. 보기 전용 안내 문구 (선택)
지금 `promptSignIn()`의 문구는 "로그인하면 눈사람을 만들 수 있어요. 위의 로그인 버튼을 눌러 주세요."이다. 던지기에서 띄우면 어색하므로, 인자로 문구를 받게 해서 아래처럼 쓰기를 권한다.
> 로그인하면 눈덩이를 던질 수 있어요. 위의 로그인 버튼을 눌러 주세요.

`#toast`(`.sv-flat`, `role="status"`)는 그대로 쓴다.

## 상태

| 상태 | `#btn-throw` | 데스크톱 F |
|---|---|---|
| 기본 | 유리 원, 아이콘 `--on-glass` | 키 안내에 `F 던지기` |
| hover (`@media (hover:hover)`, 마우스 달린 태블릿) | 아이콘 `--on-glass` 그대로, 바탕을 `--glass-fill-top: var(--chip-fill)`로 한 단계 밝힌다 | 없다(안내는 누를 수 없는 설명이다) |
| focus-visible | 전역 `:focus-visible` 규칙(2px `--on-glass` 테두리, 2px 띄움)을 쓴다. `border-radius:50%`라 원을 따라 그려진다 | 없다 |
| 누름(`:active`, 또는 pointerdown부터 80ms) | `--glass-fill-top: var(--chip-fill-on)`(`#btn-roll[aria-pressed="true"]`와 같은 방식), `transform: scale(.94)`, 전환 `transform 90ms var(--snv-ease-out)` | 없다 |
| 쿨다운(0.6초, `data-cooling="true"`) | 아이콘 `--on-glass-muted`. 전환은 `color 150ms`뿐이다. 진행 링이나 숫자는 없다("튀지 않는다") | 화면 변화 없이 조용히 무시한다 |
| 숨김: 꾸미기 도구 | `hidden`(`tool.value === 'deco'`). 지우기 도구에서는 보인다(`#btn-roll`과 같다) | F 무시는 개발이 정한다(기획: 가드 목록) |
| 숨김: 카드 열림 | `body.card-open` → `visibility:hidden` | F 무시(AC-12) |
| 숨김: 데스크톱(마우스) | `!coarse.value` → `hidden`(AC-9) | — |
| 손이 바쁠 때(굴리기·들기·드래그) | 보이지만 탭은 무시한다. 굴리는 중에는 왼손 엄지가 `#btn-roll`을 잡고 있어 따로 표시할 필요가 없다 | 무시(AC-7) |
| 보기 전용 | **보인다.** 탭하면 위 3번 안내 토스트가 뜬다 | 같은 토스트(AC-15) |
| 빈 상태 / 오류 | 해당 없음. 오디오가 아직 열리지 않았으면 소리 없이 연출만 나온다 | — |

**보기 전용을 숨기지 않는 이유**: 기획의 모드표가 "버튼을 누르면 `promptSignIn()`"으로 정했고, `#btn-roll`도 보기 전용에서 보인 채 로그인 안내를 띄운다. 던지기만 숨기면 같은 줄의 두 버튼이 다르게 움직이고, 구경꾼이 "던질 수 있다"는 걸 알 길도 없어진다. 호출 쪽 작업 지시에 보기 전용이 숨김 목록에 있었다면 이 결정을 사용자에게 확인한다.

## 토큰 매핑

| 속성 | 값 |
|---|---|
| 버튼 면 | `.sv-glass`(`--glass-fill-*`, `--glass-rim-*`, `--shadow-glass`, `--blur-glass`, `--dim-glass`) |
| 버튼 모양·크기 | `.sv-roll`(68×68, `border-radius:50%`) |
| 아이콘 색: 기본 / 쿨다운 | `--on-glass` / `--on-glass-muted` |
| 누름 바탕 | `--glass-fill-top: var(--chip-fill-on)` |
| hover 바탕 | `--glass-fill-top: var(--chip-fill)` |
| 포커스 테두리 | `--on-glass`(전역 규칙) |
| 화면 가장자리 | `--space-3`, 아래 `--space-6`, `env(safe-area-inset-*)` |
| 굴리기와 던지기 사이 | `--space-3` |
| 도크와 굴리기 사이 | `--space-1`(지금 값) |
| 누름 곡선 | `--snv-ease-out`(`src/ds/bundle.css`) |
| 키 칩 / 키 안내 | `.sv-kbd`(`--chip-fill`, `--radius-key`) / `.sv-flat.sv-keys` |
| 토스트 | `#toast.sv-flat`(`--flat-fill`) |
| 3D 눈가루 색 | `--snow-cap`(#ffffff), `--frost`(#b9c8f2). 3D 쪽에서는 같은 16진 값을 상수로 쓰고 주석에 토큰 이름을 적는다 |
| 투사체 재질 | `M.snow`(`materials.ts`, 0xf6f9ff. 화면 `--snow` #f4f7ff와 같은 계열) |

**새 토큰 제안(선택, 이 작업의 필수 조건은 아님)**
- `--action-size: 68px` — `.sv-roll` 지름. 지금은 `glass.css`에만 있지만 이번에 두 버튼의 위치 계산(`+ 68px`)에서도 쓰게 되어 같은 숫자가 세 곳에 흩어진다. 받아들이면 `src/ds/tokens.css`의 "이 저장소에서 덧붙인 값"에 넣고 `.sv-roll`의 width·height와 `style.css`의 계산을 이 토큰으로 바꾼다. 받아들이지 않으면 `style.css`의 기존 `48px`(도크 높이)처럼 리터럴로 두고 주석을 단다

그 밖에 새 색·간격·반경·그림자는 없다.

## 3D 연출

### 투사체
- 메시: `ballGeo` + `M.snow`를 공유하고 `scale.setScalar(0.12)`로 쓴다. 굴리는 눈덩이와 같은 결이라 "마을 눈을 뭉친 것"으로 보인다. 새 재질이나 텍스처는 없다
- `castShadow = false`. 반지름 0.12인 물체의 그림자는 거의 보이지 않는데 그림자 패스 비용은 든다
- 회전: 진행 방향에 수직인 축으로 초당 약 8rad 돈다. 눈결이 돌아서 날아가는 느낌을 준다. 축 벡터는 모듈 수준에서 재사용한다
- 궤적: 기획 초기값(앞 0.4m, 높이 1.0m, 수평 11m/s, 수직 1.5m/s, 중력 9.8) 그대로 둔다. 꼬리 궤적이나 빛 줄기는 없다
- 사라짐: 맞는 순간 곧바로 `visible=false`. 줄어들거나 흐려지는 단계는 없다. 눈가루가 그 자리를 넘겨받는다
- 원격 투사체도 같은 모양이다. 누가 던졌는지 색으로 구분하지 않는다. 점수가 없으니 구분할 이유가 없고, 아바타가 던지는 몸짓을 하는 것으로 충분하다

### 맞았을 때 눈가루 (splat)
- 방식: `THREE.Points` 하나에 풀을 담는다(draw call 1). `PointsMaterial`에 `snowfall.ts`의 `flakeTex()`를 쓰고 `transparent`, `depthWrite:false`, `vertexColors:true`, `sizeAttenuation:true`
- 색: 입자의 약 75%는 `--snow-cap` #ffffff, 약 25%는 `--frost` #b9c8f2. 말풍선 눈송이(`.snv-flake`, `.snv-flake--ice`)와 같은 비율이다. 서리색은 밝은 눈밭 위에서도 가루가 보이게 해 준다
- 입자 크기: 0.06–0.10(월드 단위, 무작위). 내리는 눈(0.16)보다 작아 섞여도 구별된다

| 맞은 대상 | 입자 수(데스크톱 / 터치) | 수명 | 퍼짐 |
|---|---|---|---|
| 눈덩이·눈사람·집·나무·아바타 | 14 / 9 | 0.45–0.6초(입자마다 무작위) | 맞은 면의 법선(또는 날아온 반대 방향) 쪽 반구, 원뿔 반각 약 70°. 초속 1.4–3.0m, 중력 6m/s², 감쇠 0.9/프레임 |
| 땅 | 8 / 5 | 0.35–0.45초 | 위쪽 반구, 초속 0.8–1.8m. 낮게 튄다 |

- 퍼지는 거리: 반경 약 0.5–0.8m. 눈사람 머리(반지름 0.4 안팎)를 살짝 덮는 정도다
- 투명도: 수명 앞 40%는 1, 그 뒤 0으로 줄어든다(`bundle.css` 눈송이의 12%→55%→100% 곡선과 같은 감각). 크기도 끝으로 갈수록 0.7배까지 줄인다. 개별 투명도는 셰이더를 손대야 하니, 정점 색에 밝기를 곱해 흐려지게 하거나 크기를 0으로 줄여도 된다. 개발자가 고른다
- 풀 크기: 동시에 8번 맞는 것까지 × 14 = 112점. 넘치면 가장 오래된 것부터 재사용한다. 쓰지 않는 점은 크기 0 또는 `drawRange` 밖에 둔다
- 덧붙이는 "퍽" 원(`.snv-puff` 같은 것)은 3D에서 그리지 않는다. 입자로 충분하다
- 남는 자국(데칼)은 없다(범위 밖)

### 아바타 움직임
`model.root`(없으면 `standIn.body`)의 `rotation.x`에 더한다. 바깥 `group.rotation.y`는 건드리지 않는다.

| 연출 | 시간 | 모양 |
|---|---|---|
| 던지기(`lean`) | 0.30초 | 0→0.10초에 앞으로 +0.16rad(약 9°), 0.10→0.30초에 ease-out으로 0 |
| 움찔(`flinch`) | 0.35초 | 0→0.06초에 뒤로 −0.22rad(약 12°), 0.06→0.35초에 ease-out(`1−(1−t)³`)으로 0. 아주 작은 되튐(+0.03rad)이 있어도 좋다 |

- 둘이 겹치면 더한 뒤 ±0.3rad로 자른다
- 걷기 흔들림 같은 기존 애니메이션과는 더하는 방식으로 섞는다. GLB 스킨과 어긋나 보이면 기획 위험 항목대로 기울임을 빼고 눈가루와 소리만 남긴다
- 내 아바타가 맞았을 때 화면 흔들림, 가장자리 눈 묻음, 느려짐은 없다(기본안)

### 소리 (`audio.ts`, 기존 `burst`·`tone` 재사용)
기존 `thump`(눈덩이 내려놓기)보다 가볍고 짧아야 한다. 장난이지 충돌이 아니다.

| 효과 | 성격 | 초기값 |
|---|---|---|
| `sfx.toss()` 휙 | 공기가 스치는 짧은 바람 소리, 아주 작게 | `burst(t, 0.12, 2400, 0.08)` + `tone(t, 320, 620, 0.09, 0.04, 'sine')` |
| `sfx.splat(k)` 퍽 | 부드러운 눈이 뭉개지는 소리. 낮은 둔탁함에 사각거림이 붙는다 | `burst(t, 0.16, 1100, 0.26·k)` + `tone(t, 190, 70, 0.13, 0.2·k)` |

- `k`(0..1): 땅에 맞으면 0.5, 다른 대상은 1. 내 아바타가 맞으면 1.2까지 올린다. 원격 투사체는 내 위치와의 거리 d로 `max(0, 1 − d/20)`를 곱해 멀리서 난 눈싸움은 작게 들린다
- `M` 음소거(master)를 그대로 따른다
- 같은 프레임에 여러 번 맞아도 `splat`은 한 번만 울린다

### 성능 예산
- 투사체 풀 24개(기획), 눈가루 112점에 Points 1개. 더해지는 draw call은 날고 있는 투사체 수 + 1
- 풀은 첫 던지기 때 만든다(순환 import 때문에 `ballGeo` 준비 전 문제)
- `updateSnowballs`에서 할당하지 않는다. 입자 위치·속도·나이는 `Float32Array`로 미리 잡는다
- 터치 기기는 입자 수를 줄인다(위 표). `isTouch`를 재사용한다
- `?off=` 스위치는 새로 두지 않는다. 필요하면 개발자가 `snowballs`를 더한다

## 상호작용과 단축키

| 입력 | 동작 |
|---|---|
| `F` / `ㄹ` (keydown, `e.repeat` 아닐 때) | 바라보는 방향으로 던진다 |
| `#btn-throw` 탭 | 같다 |
| 쿨다운 0.6초 안에 다시 누름 | 무시. 버튼은 아이콘만 흐려진다 |

- **충돌 검사**: 지금 쓰는 키는 방향키, Shift, Q/ㅂ, W/ㅈ, E, G, M, P, Enter, Esc, 3, 4, Z X C V B N H이다. F/ㄹ는 비어 있다. `Ctrl/⌘+F`(찾기)는 `meta/ctrl/alt` 가드로 브라우저에 넘긴다
- **한국어 IME**: `e.key`가 `f`·`F`·`ㄹ` 중 하나면 받는다. `e.isComposing || e.keyCode === 229`일 때는 무시한다(`chat.ts`의 Enter 처리와 같은 방식). 말하기 입력창은 `chat.ts`가 keydown 전파를 막으므로 F가 입력창 글자로만 들어간다(AC-8). 카드 입력 칸(`#snowcard` textarea)은 `typing()` 가드와 카드 열림 가드가 둘 다 막는다
- **터치 이벤트**: 걷는 손가락이 이미 화면에 있는 상태에서 두 번째 손가락으로 탭하면 `click`이 늦거나 오지 않는 브라우저가 있다. 그래서 `onPointerDown`에서 바로 던지고 `e.preventDefault()`로 포커스 이동과 이어지는 가짜 click을 막는다. 포인터는 캡처하지 않는다(단발 탭). 키보드(외장 키보드의 Space/Enter)는 `onClick`에서 `e.detail === 0`일 때만 던져 두 번 나가지 않게 한다
- `touch-action:none`(`#btn-roll`과 같다), `-webkit-tap-highlight-color:transparent`(누름 상태가 대신 보여 준다), `user-select`은 body 규칙을 이어받는다
- 버튼을 누른 뒤 `canvas.focus()`는 하지 않는다. `#btn-roll`도 하지 않고, 터치에서는 포커스가 의미 없다
- Enter: 포커스가 버튼에 있으면 `chat.ts`가 말하기를 열지 않는다(`closest('button')`). 버튼만 눌린다

## 접근성 체크리스트 (web-design-guidelines)

| 항목 | 충족 방법 |
|---|---|
| 아이콘만 있는 버튼에 `aria-label` | `aria-label="눈덩이 던지기"`(AC-9). 단축키는 `aria-keyshortcuts="F"`로 알린다 |
| 장식 아이콘 `aria-hidden` | `Icon` 컴포넌트가 이미 `aria-hidden="true"`를 붙인다 |
| 행동에는 `<button>` | `<button type="button">` |
| 키보드 대안 | 데스크톱 F, 외장 키보드는 포커스 후 Space/Enter. 제스처만으로 되는 동작이 아니다 |
| 보이는 포커스, `:focus-visible` | 전역 `:focus-visible` 2px 테두리. `outline:none`을 쓰지 않는다 |
| 겹치는 층이 포커스를 가리지 않음 | 버튼은 도크·제목과 겹치지 않는 자리에 있다(위 확인값) |
| 비동기 알림 `aria-live` | 보기 전용 안내는 `#toast[role=status]`(암묵적 polite). 던지기·맞힘 결과는 장식 연출이라 읽어 주지 않는다. 0.6초마다 읽히면 소음이 된다 |
| 터치 대상 크기 | 68×68 > `--touch-min` 44. 굴리기와 12px 띄운다 |
| `touch-action` | `none`(이동 제스처와 확대를 막는다. 앱 전체가 `touch-action:none`이라 `manipulation`보다 일관된다) |
| tap highlight | `transparent`로 정하고 누름 상태로 대신 보여 준다 |
| hover 상태 | `(hover:hover)`에서만 바탕을 한 단계 밝힌다 |
| 상호작용 상태가 기본보다 또렷함 | hover `--chip-fill` < 누름 `--chip-fill-on` + 축소 |
| transform·opacity만 애니메이션 | 누름은 `transform`만, 쿨다운은 `color` 150ms 하나다(작은 아이콘 하나라 합성 비용 무시). `transition: all`은 쓰지 않는다 |
| `prefers-reduced-motion` | 아래 표 |
| 안전 영역 | `env(safe-area-inset-left/bottom)`을 위치 계산에 넣는다 |
| 레이아웃은 JS 측정보다 CSS | 기본 위치는 CSS `calc`로 정한다. JS는 도크가 커질 때 `RollButton`이 이미 하는 측정을 함께 쓰는 것뿐이다 |
| 문구 | "눈덩이 던지기", "던지기"는 능동형이고 짧다. 토스트는 다음 행동을 알려 준다("위의 로그인 버튼을 눌러 주세요") |
| 번역 방지 | 해당 없음(키 칩 `F`는 한 글자) |

**줄인 움직임 (`prefers-reduced-motion: reduce`)**
| 요소 | 기본 | 줄인 움직임 |
|---|---|---|
| 버튼 누름 | scale .94 | 축소 없이 바탕만 `--chip-fill-on` |
| 투사체 비행 | 포물선 | **그대로.** 사용자가 직접 일으킨 짧은(1초 안팎) 결과이고, 없으면 행동이 사라진다 |
| 투사체 회전 | 8rad/s | 돌지 않는다 |
| 눈가루 | 14/9점, 0.45–0.6초 | 5점, 0.3초, 퍼짐 속도 절반 |
| 던지기·움찔 기울임 | ±0.16 / −0.22rad | 하지 않는다. 눈가루와 소리만 남는다 |
| 소리 | 그대로 | 그대로(움직임이 아니다) |

3D 쪽은 `matchMedia('(prefers-reduced-motion: reduce)')`를 모듈 수준에서 한 번 만들고 `change`를 구독해 플래그만 바꾼다. 프레임마다 묻지 않는다. CSS 쪽은 `style.css` 끝 `@media (prefers-reduced-motion:reduce)`에 `#btn-throw{transition:none}` / `#btn-throw:active{transform:none}`을 더한다.

## 수용 기준 대응

| AC | 이 스펙의 해당 부분 |
|---|---|
| AC-1 데스크톱 던지기 | 상호작용과 단축키(F keydown), 3D 투사체 궤적 |
| AC-2 한글 자판 | 상호작용: `e.key`가 `ㄹ`일 때도 받고, 조합 중이면 무시 |
| AC-3 쿨다운 | 상태: 쿨다운 0.6초 동안 조용히 무시, `data-cooling` 표시 |
| AC-4 내 눈사람 맞히기 | 3D 눈가루(연출만, 저장 없음), 소리 `splat` |
| AC-5 남의 눈사람 맞히기 | AC-4와 같은 연출. 상태표에 토스트가 없다(보기 전용 토스트만 있음) |
| AC-6 빈 눈밭 | 눈가루 "땅" 행(입자 8/5, hits 세지 않음) |
| AC-7 손이 바쁠 때 | 상태: 손이 바쁠 때는 무시 |
| AC-8 입력 중 | 상호작용: `chat.ts` 전파 차단, IME 조합 무시 |
| AC-9 모바일 버튼 | 화면/부품 1: `#btn-throw`, `aria-label="눈덩이 던지기"`, `hidden={!coarse \|\| deco}` |
| AC-10 모바일 배치 | 화면/부품 1 위치: 굴리기 위 12px, 도크 위. 390×844 확인값 |
| AC-11 키 안내 | 화면/부품 2: `GUIDE.desk`에 `F 던지기`, `GUIDE.touch` 4줄 그대로 |
| AC-12 카드 열림 | 상태: `body.card-open` → `visibility:hidden`, F 무시 |
| AC-13 회귀 | 기존 id·클래스·`#keys` 구조를 유지한다. 새 부품 클래스가 없다 |
| AC-14 공유 모드 | 3D: 원격 투사체도 같은 모양, 움찔 `flinch`, 거리 감쇠 소리 |
| AC-15 보기 전용 | 상태: 보기 전용(버튼은 보이고 탭이나 F는 안내 토스트). 화면/부품 3 문구 |
| AC-16 성능 | 3D 성능 예산: 풀, Points 1개, `Float32Array`, 할당 없음, 터치 입자 감축 |

## 사용자 결정 (2026-12-07, 승인 게이트 2)
- 디자인 승인(시안 이미지: `mockups/`)
- 보기 전용: `#btn-throw`를 보이게 두고, 누르면 로그인 안내를 띄운다
- 안내 문구는 한 줄로 줄인다: "로그인하면 눈덩이를 던질 수 있어요." (`promptSignIn`이 문구를 인자로 받게 한다)
