# 디자인 스펙: 의견 보내기 카드

> 개정 4 (2026-12-14, QA F-1 뒤 사용자 결정)
> - 폭 389px 이하(처음에는 360px, 사용자 결정으로 넓힘)에서는 제목 패널의 "눈사람 N"(`.meta`)을 숨긴다. 아이콘은 모두 남긴다. `#count`는 DOM에 둔다. 로그인 상태(아이콘 4개)에서 제목 패널이 `#btn-feedback`을 덮던 문제를 푼다.
>
> 개정 3 (2026-12-13, 승인 게이트 2 사용자 피드백 두 번째)
> - 폰에서 사용법 판(`#keys`)이 펼쳐져 있는 동안에는 ? 버튼(`#btn-help`)을 숨긴다. 판은 제목 바로 아래(기존 간격 12px)에 붙는다. ?는 판이 접혔을 때만 제목 아래에 나타난다. ?가 하던 수동 닫기는 판을 탭해서 접는 동작으로 대신한다(새 버튼 없음).
>
> 개정 2 (2026-12-13, 승인 게이트 2 사용자 피드백 첫 번째)
> 1. 칩 위의 보이는 라벨 "어떤 이야기야?"를 뺐다. 라디오 그룹 이름은 `aria-label="의견 종류"`로 남긴다.
> 2. 폰에서 ? 버튼을 제목 패널 아래로 옮기고, 원래 ? 자리(위 띠 첫 줄 맨 앞)에 편지 아이콘 `#btn-feedback`을 둔다. 사용법 판 안의 "개발자에게 의견 보내기" 칩은 없앴다. 진입점은 데스크톱과 폰 모두 `#btn-feedback` 하나다.
> 3. 카드 아래 안내 문구(`.sv-fine`)를 지웠다. 연락처 칸은 그대로 둔다.

기준 문서: `design-system/README.md`, `components/CardDialog/README.md`, `components/KeyGuide/README.md`, `components/TitlePanel/README.md`, `components/Button/README.md`, `src/ds/tokens.css`, `src/ds/glass.css`. 01-plan과 어긋나는 곳은 design-system을 따랐고, 본문에 "(기획과 다름)"으로 표시했다. 01-plan도 이번 개정에 맞춰 함께 고쳤다(개정 5).

## 디자인 방향
의견 카드는 새 화면이 아니라 눈사람 카드(`CardDialog`)의 동생이다. 같은 코발트 카드 유리와 막을 쓰고, 데스크톱은 가운데 모달, 폰은 아래 시트로 띄운다. 새로 생기는 것은 종류를 고르는 라디오 칩과 카드 안 알림 줄 두 가지다. 둘 다 이미 있는 토큰을 조합해 만든다. 진입점은 어느 화면에서나 위 띠 아이콘 줄 맨 앞의 편지 아이콘 하나다. 폰에서는 그 자리를 내준 사용법(?) 버튼이 제목 아래로 내려가고, 사용법 판과 같은 자리를 번갈아 쓴다. 판이 보이면 ?는 숨고, 판이 접히면 ?가 나타난다.

## 화면/부품

### 1. 진입점 `#btn-feedback` (데스크톱·폰 공통)
- 위치: `#hud-icons`의 **맨 앞**. 폰에서는 원래 `#btn-help`가 있던 자리다. 데스크톱도 같은 DOM 자리를 쓴다. 기획은 데스크톱에서 "소리와 로그아웃 사이"였지만(기획과 다름), 화면마다 순서를 다르게 하려면 CSS `order`를 써야 하고 그러면 보이는 순서와 Tab 순서가 어긋난다. 그래서 한 자리로 맞췄다. 데스크톱 순서는 의견 · 사진 · 소리 · (로그아웃)이다
- 부품: `.sv-iconbtn`(데스크톱 48×48, 폰 44×44, 판 없음, `--icon-shadow`). 새 클래스는 없다
```html
<button id="btn-feedback" class="sv-iconbtn" type="button"
        aria-label="의견 보내기" title="의견 보내기" aria-haspopup="dialog">
  <Icon name="letter" />          <!-- 20px, aria-hidden -->
</button>
```
- `feedbackAvail.value === null`(혼자 모드·artifact)이면 그리지 않는다(AC-15)
- 단축키가 없으므로 `title`과 `aria-label`에 괄호 키를 붙이지 않는다

### 2. 새 아이콘 `letter`
24px 격자, 선 1.8, 둥근 끝. `talk`(말풍선, 말하기 도구)와 헷갈리지 않도록 편지 봉투 모양이다. 몸통 비율은 `talk`의 사각형(3.5–20.5)과 맞췄다.
- `src/ui/Icon.tsx`의 `PATHS`:
```
'letter': '<path d="M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 16V8A1.5 1.5 0 0 1 5 6.5z"/><path d="m4.5 8 7.5 5.5L19.5 8"/>',
```
- `design-system/icons/letter.svg`(흰 잉크):
```xml
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 16V8A1.5 1.5 0 0 1 5 6.5z"/><path d="m4.5 8 7.5 5.5L19.5 8"/></svg>
```

### 3. 폰 위 띠: ? 버튼과 사용법 판이 제목 아래 한 자리를 번갈아 쓴다
**DOM**: `#btn-help`를 `#hud-icons`에서 빼서 `#hud-left` 안 `TitlePanel`과 `KeyGuide at="top"` 사이로 옮긴다. id, class, `aria-controls="keys"`, `aria-label`·`title`("사용법"), 클릭 동작은 그대로다.
```html
<div id="hud-left">
  <header id="title" class="sv-flat sv-title">…</header>
  <button id="btn-help" class="sv-iconbtn" type="button" hidden={!keysHidden()}
          aria-expanded={!keysHidden()} aria-controls="keys" aria-label="사용법" title="사용법">…</button>
  <div id="keys" class="sv-flat sv-keys touch">…</div>   <!-- KeyGuide at="top" -->
</div>
<div id="hud-right">
  <div id="hud-icons">
    <button id="btn-feedback">…</button>   <!-- 있을 때만 -->
    <button id="btn-photo">…</button>
    <button id="btn-sound">…</button>
    <button id="btn-signout">…</button>    <!-- 로그인했을 때만 -->
  </div>
  <aside id="people">…</aside>
</div>
```

**보이는 규칙**: `#btn-help`는 `#keys`가 숨어 있을 때만 보인다. `hidden={!keysHidden()}` 하나로 정한다.

| 상태 | `#keys` | `#btn-help` |
|---|---|---|
| 도착 직후(걷기, 판 펼침) | 보임, 제목 아래 y 66 | 숨김 |
| 걷기 시작해서 판이 접힘 | 숨김 | 보임, 제목 아래 |
| 판을 탭해서 접음(아래 "수동으로 접기") | 숨김 | 보임 |
| 지우기 도구(`eraseTouch` 안내) | 보임(지우기 안내) | 숨김. 지우기는 안내 문구대로 지우기 버튼을 다시 눌러 끝낸다 |
| 꾸미기 도구 | 숨김(장식 트레이가 줄을 씀) | 보임. 누르면 지금처럼 걷기로 돌아가며 판이 열리고 ?는 다시 숨는다 |
| 광장 목록 열림 | `visibility:hidden`(지금 규칙) | 보이던 중이면 `visibility:hidden`(목록 아래에 깔린 버튼이 눌리지 않게) |
| 데스크톱(>560px) | 도크 위 | `display:none`(지금 규칙) |

- 이 규칙은 "설명이 보이는 동안에는 그 설명을 여는 버튼이 필요 없다"를 그대로 옮긴 것이다. 지우기 안내도 같은 자리의 설명이므로 같은 규칙을 따른다
- `aria-expanded={!keysHidden()}`는 남긴다. 보이는 동안에는 늘 `false`지만, 지금 E2E(`panels.spec.ts`)가 속성값을 읽고 있고 `aria-controls`와 짝을 이룬다

**배치 (폰, ≤560px)**
```
펼침                                        접힘
y 12 ┌────────────────────────┐ [✉][📷][🔊]   y 12 ┌────────────────────────┐ [✉][📷][🔊]
     │ 📍 눈꽃 광장 ▾  눈사람 12 │                   │ 📍 눈꽃 광장 ▾  눈사람 12 │
y 54 └────────────────────────┘               y 54 └────────────────────────┘
y 66 ┌──────────────────┐                     y 58  (?)   ← #btn-help 44×44, x 12–56
     │ 드래그 걷기          │                     y102
     │ 굴리기 드래그 …      │  ← #keys
     │ 눈덩이 드래그 …      │
     │ 두 손가락 시점 돌리기 │
y173 └──────────────────┘
y253 ─ ─ 화면 30% 선 (여기부터 70%까지 비움) ─ ─
```
- `#hud-left`의 간격은 지금 값 `--space-3`(12px) 그대로다. 판은 지금과 똑같이 y 66에 붙는다
- ?는 버튼 상자(44px)가 아이콘(20px)보다 커서, 간격 12를 그대로 두면 패널 아래 끝과 아이콘 사이가 24px로 벌어져 보인다. 그래서 ?에만 `margin-top:calc(-1 * var(--space-2))`를 줘 버튼을 y 58–102에 둔다. 보이는 간격은 패널 아래 끝에서 아이콘 위 끝까지 16px이다
- ? 아이콘의 가운데 x는 34다. 제목 패널 핀 아이콘의 가운데(x ≈ 36)와 거의 한 세로줄이다
- 판의 아래 끝(173)과 ?의 아래 끝(102) 모두 30–70% 띠(253–591) 위에 있다
- 첫 방문 안내(`#village-guide`, z-index 6)와 의견 카드·눈사람 카드(z-index 5)는 위 띠를 덮는 모달이라 겹쳐도 문제없다. 토스트는 아래 도크 안에 있어서 위 띠와 만나지 않는다
- 가로로 눕힌 폰(844×390)은 폭이 560을 넘으므로 데스크톱 배치다. 이번 변경과 상관없다

**판을 접는 경로**
지금 코드에서 판(`guideOpen`)을 접는 경로는 둘뿐이다. (1) 걷기 시작(`main.ts`의 `onWalkStart(closeGuide)`, 터치 드래그와 방향키 모두), (2) ? 버튼 토글. 꾸미기 도구는 판을 가리기만 하고 `guideOpen`은 그대로 둔다. ?가 판이 펼쳐진 동안 숨으므로 (2)가 사라진다. 그 대신 다음을 둔다.
- **수동으로 접기: 판을 탭한다.** 새 버튼은 없다. 걷기 안내 판(`tool === 'none'`)일 때만 `#keys`에 `onClick={() => setGuide(false)}`를 달고, 폰에서 꺼 둔 `pointer-events`를 그때만 켠다(`#keys.foldable`). 지우기 안내 판은 탭해도 접히지 않는다(지우기 중이라는 상태 표시이므로)
- 판을 탭한 손가락은 캔버스에 닿지 않으므로 걷기나 집기가 일어나지 않는다. 대신 판 위(y 66–173, 폭 약 170px)에서 시작한 드래그로는 걸을 수 없다. 화면 왼쪽 위 구석이라 걷기에 쓰는 자리가 아니다
- 키보드·화면 읽기 프로그램 사용자에게 탭 접기는 보조 수단이다. 키보드는 방향키로 걷는 순간 접힌다. 판은 30–70% 띠 밖에 있어 펼쳐져 있어도 장면을 가리지 않으므로, 접기를 꼭 해야 하는 동작으로 보지 않는다

**초점**
- 키보드로 ?를 눌러 판을 열면 ?가 `hidden`이 되면서 초점이 `body`로 떨어진다. 그래서 ? 클릭 처리 끝에서 초점을 캔버스 `#c`로 옮긴다(`(document.querySelector('#c') as HTMLElement).focus()`). 카드를 닫을 때와 같은 규칙이다. 초점이 캔버스에 있으니 다음 방향키로 바로 걷고, 걸으면 판이 접힌다
- 판이 접혀 ?가 다시 나타날 때는 초점을 옮기지 않는다(걷는 중인 사람의 초점을 빼앗지 않는다)

**위 띠 첫 줄 아이콘 수 (폰)**

| 상태 | 지금 | 바뀐 뒤 |
|---|---|---|
| 공유 + 로그인 | ? 사진 소리 로그아웃 (4) | 의견 사진 소리 로그아웃 (4) |
| 공유 + 보기 전용 | ? 사진 소리 (3) | 의견 사진 소리 (3) |
| 혼자 모드·artifact | ? 사진 소리 (3) | 사진 소리 (2). ?는 혼자 모드에서도 제목 아래 |

첫 줄 아이콘 수는 늘지 않는다. 320 폭에서도 제목 패널이 쓸 수 있는 폭은 지금과 같거나(로그인·보기 전용) 더 넓어진다(혼자 모드).

**폭 389px 이하 (개정 4)**: 로그인 상태의 아이콘 4개는 x = 폭 − 194부터다. 390보다 좁으면 "눈사람 N"까지 든 제목 패널(삼나무 광장에서 x 195까지)이 첫 아이콘을 덮는다. 그래서 `max-width:389px`에서 `.sv-title .meta`를 숨긴다. 390px 이상은 그대로 보인다. 핀 아이콘과 간격을 줄이는 `max-width:360px` 규칙은 그대로다. 숨긴 뒤 제목 패널 오른쪽 끝은 광장 이름에 따라 360 이하에서 111–121, 361–389에서 135–145다.

**Tab 순서 (폰)**: 광장 칩 `#where` → (?가 보일 때만) 사용법 `#btn-help` → 의견 `#btn-feedback` → 사진 → 소리 → 로그아웃 → (로그인). ?는 `hidden`인 동안 Tab 순서에서 빠진다.

### 4. 의견 카드 `#feedback`
**층**: `#feedback-root`(body 직속, `feedback.ts`가 만든다) > `#fb-layer`(막과 카드를 담는 고정 층, `hidden`으로 열고 닫는다) > `.sv-scrim` + `#feedback`(대화상자).
AC-3이 `#feedback`에 `role="dialog"`를 요구하므로 id는 대화상자 자체에 단다. 눈사람 카드는 바깥 층이 `#snowcard`라서 id를 다는 자리만 다르고, 구조는 같다.

**보내기 화면** (`feedbackAvail === 'send'`)
```html
<div id="fb-layer" hidden={!feedbackOpen.value}>
  <div class="sv-scrim" onClick={onScrimClick}></div>
  <div id="feedback" class="sv-glass sv-card fb-card" role="dialog" aria-modal="true" aria-labelledby="fb-title">
    <form class="fb-form" noValidate aria-busy={sending} onSubmit={e => { e.preventDefault(); submitFeedback(); }}>
      <div class="card-head">
        <h2 id="fb-title">의견 보내기</h2>
        <button class="sv-close" type="button" title="닫기 (Esc)" aria-label="닫기 (Esc)" onClick={closeFeedback}><Icon name="close" /></button>
      </div>

      <div class="fb-kinds" role="radiogroup" aria-label="의견 종류">
        <button type="button" class="sv-chip" role="radio" data-kind="bug"  aria-checked="false" tabIndex={0}>불편한 점</button>
        <button type="button" class="sv-chip" role="radio" data-kind="idea" aria-checked="false" tabIndex={-1}>바라는 점</button>
        <button type="button" class="sv-chip" role="radio" data-kind="note" aria-checked="false" tabIndex={-1}>하고 싶은 말</button>
      </div>

      <div>
        <label class="sv-label" for="fb-body">내용</label>
        <textarea id="fb-body" name="body" class="sv-field" maxLength={1000} autocomplete="off"
                  placeholder={PLACEHOLDER[kind]} aria-describedby="fb-count" onInput={...} />
        <span id="fb-count" class="sv-count">0/1000</span>
      </div>

      <div>
        <label class="sv-label" for="fb-contact">답장 받을 연락처 <span class="opt">(선택)</span></label>
        <input id="fb-contact" name="contact" class="sv-field" type="text" maxLength={100}
               autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck={false} enterkeyhint="done"
               placeholder="이메일이나 카카오톡 ID" onKeyDown={enterGuard} />
      </div>

      <p id="fb-error" class="sv-alert" role="alert">{errorText /* 없으면 빈 문자열 → :empty로 숨김 */}</p>

      <div class="card-foot">
        <button class="sv-button fb-send" type="submit" aria-disabled={!ready || sending}>
          {sending ? '보내는 중…' : '보내기'}
        </button>
      </div>
    </form>
  </div>
</div>
```
- 칩 묶음에는 보이는 라벨이 없다(사용자 결정). 칩 세 개가 제목 바로 아래 첫 줄에 오고, 칩 글자 자체가 종류를 말해 준다. 화면 읽기 프로그램에는 `aria-label="의견 종류"`로 묶음 이름을 알린다
- 종류별 placeholder(`PLACEHOLDER`): 고르기 전 "하고 싶은 이야기를 적어줘" / 불편한 점 "무엇을 하다가 어떤 일이 있었는지 적어줘" / 바라는 점 "있으면 좋겠는 걸 알려줘" / 하고 싶은 말 "개발자에게 하고 싶은 말을 적어줘"(AC-4). 고르기 전 문구는 기획에 없어서 이 스펙에서 정했다
- 글 칸 라벨 "내용"은 기획에 없던 보이는 라벨이다. 입력 칸에는 이름이 있어야 하고, 눈사람 카드도 칸마다 `.sv-label`을 단다. 지우라고 한 것은 칩 라벨뿐이라 이 라벨은 남겼다. 이것도 빼길 원하면 `aria-label="내용"`으로 바꾸고 위 간격 21px을 줄인다
- "(선택)"은 `.opt`로 한 단계 흐리게(`--on-glass-muted`) 쓴다
- **안내 문구(`.sv-fine`)는 두지 않는다**(사용자 결정). 이제 연락처를 어디에 쓰고 얼마나 보관하는지를 카드에서 알리지 않으므로, 서비스 개인정보 처리방침에는 꼭 적어야 한다(01-plan 위험 항목)
- 알림 줄 `#fb-error`는 언제나 그려 두고 글자만 바꾼다. 빈 문자열이면 `:empty`로 숨는다. 글자가 생기는 순간 `role="alert"`가 읽어 준다. 자리는 "보내기" 바로 위다(AC-12)

**보내기 버튼: `disabled` 대신 `aria-disabled` (기획과 다름)**
기획은 "비활성"이라고만 적었다. 네이티브 `disabled`를 쓰면 문제가 두 가지 생긴다. (1) 초점이 있던 버튼이 보내는 순간 `disabled`가 되면 브라우저가 초점을 `body`로 떨어뜨린다. 그러면 실패한 뒤 Enter로 다시 보낼 수 없고, 화면 읽기 프로그램도 자리를 잃는다. (2) `cycleTab`이 `:disabled`를 건너뛰어서, 처음 열었을 때는 AC-6의 순서(…연락처 → 보내기 → 닫기)가 맞지 않는다. 그래서 `aria-disabled="true"`로 두고, 클릭과 submit은 `submitFeedback()` 첫 줄에서 `ready && !sending`이 아니면 무시한다. 보이는 모습은 `:disabled`와 같다(불투명도 .45). Playwright `toBeDisabled()`도 `aria-disabled`를 비활성으로 본다.

**로그인 안내 화면** (`feedbackAvail === 'signin'`, AC-14)
같은 `#fb-layer`와 `#feedback`을 쓰고 안쪽만 바꾼다. 글 칸과 연락처 칸은 그리지 않는다.
```html
<div class="fb-signin">
  <div class="card-head">
    <h2 id="fb-title">의견 보내기</h2>
    <button class="sv-close" type="button" title="닫기 (Esc)" aria-label="닫기 (Esc)"><Icon name="close" /></button>
  </div>
  <p id="fb-signin-text">로그인하면 개발자에게 의견을 보낼 수 있어.</p>
  <div class="card-foot">
    <button class="sv-button" type="button" onClick={signIn}>로그인</button>
  </div>
</div>
```
- 대화상자에 `aria-describedby="fb-signin-text"`를 더한다
- 열리면 초점은 "로그인" 버튼에 둔다(칩이 없으므로)

**카드 제목 글꼴**: Pretendard SemiBold(600) 17/22, 곧 `tokens.css`의 `.card-title` 값이다. `glass.css`의 `.sv-card h2`가 HS산토끼체를 주므로 `.fb-card .card-head h2`에서 Pretendard로 되돌린다. 디자인 시스템의 산토끼체 예외는 "눈사람 카드의 제목"뿐이고, 의견 카드는 "마을 화면 UI"에 속한다. 흰 알약 버튼 "보내기"·"로그인"은 `.sv-button`이라 원래대로 산토끼체다.

**크기와 배치**

| | 데스크톱(>560px) | 폰(≤560px) |
|---|---|---|
| 카드 | 가운데, 폭 `min(460px, 100vw − 32px)`, 모서리 `--radius-card` | 아래에 붙음, 폭 100%, 위 모서리 `--radius-sheet`, 아래 모서리 0, 아래 여백 `safe-area + 22px` |
| 안쪽 여백·간격 | `.sv-card` 그대로(26/28/28, 요소 사이 `--space-4`) | 같음 |
| 칩 | 높이 36, 좌우 `--space-4`, 14px, 사이 `--space-2`, 줄바꿈 허용 | 같음. 390에서는 한 줄(약 292px), 320에서는 두 줄 |
| 글 칸 높이 | 112px | 96px |
| 연락처 칸 | 한 줄, `.sv-field` 기본(약 43px) | 같음 |
| 알림 → 버튼 | 세로로 쌓고 버튼은 오른쪽 정렬. 버튼 최소 폭 160px(문구가 "보내는 중…"으로 바뀌어도 폭이 튀지 않게) | 버튼 전체 폭 |
| 최대 높이 | `100dvh − 2 × --space-6`. 넘치면 카드 안에서 세로로 스크롤 | `100dvh` |
| 겹침 순서 | `z-index:5`(눈사람 카드와 같다. 둘은 동시에 열리지 않는다) | 같음 |
| 예상 높이 | 보내기 약 452px(알림이 있으면 약 502px), 로그인 안내 약 190px | 보내기 약 430px(알림이 있으면 약 480px), 로그인 안내 약 200px |

## 상태

| 상태 | 보이는 것 |
|---|---|
| 기본(처음 열림) | 칩 셋 다 꺼짐, 글 칸은 비어 있고 placeholder "하고 싶은 이야기를 적어줘", 0/1000, 연락처 비어 있음, 알림 숨김, "보내기" 불투명도 .45(`aria-disabled`). 초점은 첫 칩 "불편한 점" |
| 칩 꺼짐 | 바탕 `--chip-fill`, 글자 `--on-glass-soft`, 굵기 400 |
| 칩 hover(`hover:hover`) | 바탕 `--chip-fill-on`, 글자 `--on-glass` |
| 칩 선택(`aria-checked="true"`) | 바탕 `--chip-fill-on`, 안쪽 1.5px 테두리 `--field-ring-focus`, 글자 `--on-glass`, 굵기 600. 하나만 켜진다 |
| 칩 focus-visible | 전역 `:focus-visible`(2px `--on-glass`, 2px 띄움). 칩이 알약이라 테두리도 알약 모양이다. 선택 테두리(안쪽 1.5px)와 별개로 바깥에 하나 더 그려진다 |
| 칩 누름 | 따로 없다. 누르면 바로 선택 상태가 된다(기존 `.sv-tool`에도 누름 상태가 없다) |
| 글 칸·연락처 칸 초점 | `.sv-field:focus` 흰 1.5px 테두리(`--field-ring-focus`). 바깥 윤곽선은 없다 |
| 비활성(종류 없음 또는 글이 공백뿐) | "보내기" 불투명도 .45, hover해도 바탕 그대로, 커서 기본. 초점은 받는다. 연락처가 비어 있는 것은 비활성의 이유가 아니다(AC-4) |
| 보낼 수 있음 | "보내기" 불투명도 1. hover하면 바탕 `--snow-cap` |
| 보내는 중 | 버튼 글자 "보내는 중…", `aria-disabled="true"`, 폼 `aria-busy="true"`. 칩·글 칸·연락처 칸은 `readOnly`(칩은 `aria-disabled="true"`, 눌러도 무시)로 두되 흐리게 하지 않는다. 회전 표시나 진행 막대는 없다("튀지 않아") |
| 성공 | 카드 닫힘, 초점 `#c`, 초안 비움. 토스트(`#toast`, `role="status"`)는 연락처를 적었으면 "보냈어! 적어 준 연락처로 답장할게.", 비웠으면 "보냈어! 고마워." 토스트에 연락처 값은 넣지 않는다 |
| 오류: 실패 | 카드 그대로, 쓴 글·연락처 유지, 알림 줄 "지금은 보낼 수 없어. 잠시 뒤에 다시 해줘.", "보내기" 다시 활성. 초점은 "보내기"에 남는다 |
| 오류: 너무 빨리 | 알림 줄 "조금 쉬었다가 다시 보내줘." |
| 오류: 하루 10건 넘음 | 알림 줄 "오늘은 더 보낼 수 없어. 내일 다시 보내줘." |
| 오류: 로그인 풀림(`signin`, 기획에 문구가 없어 제안) | 알림 줄 "로그인이 풀렸어. 다시 로그인하고 보내줘." 글은 남긴다 |
| 알림 지우기 | 칩을 바꾸거나, 글·연락처를 고치거나, "보내기"를 다시 누르면 알림 줄을 비운다 |
| 보내는 중에 닫음 | 닫을 수 있다. 성공하면 같은 토스트가 뜨고, 실패하면 초안을 남긴 채 알림 문구를 토스트로 띄운다 |
| 빈 상태 | 해당 없음(목록이 없다). 고르기 전 placeholder가 빈 상태 안내를 맡는다 |
| 보기 전용(로그인 전) | 진입점은 보인다. 카드는 "로그인 안내 화면"만 보여 준다 |
| 혼자 모드·artifact | 진입점을 그리지 않는다. 폰의 ?는 위 3번 규칙 그대로 |
| 1000자 | 1000에서 멈추고 "1000/1000"이 된다. 색은 바꾸지 않는다(경고색 토큰이 없고, 멈추는 것 자체가 신호다) |
| 진입점 상태 | `.sv-iconbtn` 그대로. hover 없음, focus-visible은 전역 2px 테두리(알약 모양). 카드가 열려 있는 동안에는 `inert` |
| 폰 ?·사용법 판 | 위 3번 "보이는 규칙" 표 |

## 토큰 매핑

| 속성 | 값 |
|---|---|
| 막 | `.sv-scrim` → `--scrim` |
| 카드 면 | `.sv-glass.sv-card` → `--card-fill-top/mid/bottom`, `--blur-card`, `--dim-card`, `--shadow-card`, `--card-rim-hi/lo`, `--radius-card` |
| 폰 시트 모서리 | `--radius-sheet` |
| 카드 글자 그림자 | 큰 글자 `--card-text-shadow`(`.sv-card` 기본), 18px 미만 `--small-text-shadow`(라벨·글자 수·입력·칩·알림·로그인 안내) |
| 제목 | `--font-ui` 600 17/22(`.card-title`), 색 `--on-glass` |
| 칩 꺼짐 / 선택 | `--chip-fill` + `--on-glass-soft` / `--chip-fill-on` + `inset 0 0 0 1.5px var(--field-ring-focus)` + `--on-glass` |
| 칩 모양·사이 | `--radius-pill`, 사이 `--space-2`, 좌우 `--space-4` |
| 칩 누르는 영역(터치) | `--touch-min`(기존 `glass.css` `::before` 규칙) |
| 입력 칸 | `.sv-field` → `--field-fill`, `--field-ring`, `--field-ring-focus`, `--radius-field`, placeholder `--on-glass-muted` |
| 라벨 / "(선택)" | `.sv-label` / `--on-glass-muted` |
| 글자 수 | `.sv-count` |
| 알림 줄 | 바탕 `--field-fill`, 모서리 `--radius-field`, 여백 `--space-2` `--space-3`, 글자 `--on-glass` 500 13/18 |
| 버튼 | `.sv-button` → `--button-fill`, `--button-ink`, `--shadow-button`, `--button-h`, `--font-display`, hover `--snow-cap` |
| 닫기 | `.sv-close`(44×44) |
| 진입점·사용법 버튼 | `.sv-iconbtn` → `--on-glass`, `--icon-shadow` |
| 폰 제목 아래 간격 | `#hud-left` `--space-3`(지금 값), ?만 `margin-top: −--space-2` |
| 요소 사이 | `--space-4`(카드) |
| 포커스 테두리 | 전역 `:focus-visible` → `--on-glass` |

새 토큰은 필요 없다. 선택 칩 테두리는 "선택된 입력 칸" 토큰(`--field-ring-focus`)을, 알림 줄 바탕은 입력 칸 바탕(`--field-fill`)을 다시 쓴다.

**선택 칩에 `--shadow-chip-on`을 쓰지 않는 이유 (기획과 다름)**: 기획과 design-system 원칙은 선택을 `chip-fill-on` + `shadow-chip-on`으로 적는다. 그런데 도구나 광장 목록과 달리 이 칩은 꺼진 상태에서도 바탕(`--chip-fill` .12)이 있다. 켜진 바탕(.16)과 차이가 .04뿐이고 테두리(.14)도 거의 보이지 않아서, 카드 유리 위에서는 어느 칩을 골랐는지 알기 어렵다. 그래서 바탕은 원칙대로 `chip-fill-on`으로 올리고, 테두리만 입력 칸이 "선택됨"을 나타낼 때 쓰는 `--field-ring-focus` 1.5px로 바꿨다. 굵기 600도 더해 색에만 기대지 않게 했다. 바깥으로 번지는 빛은 없으므로 "튀지 않아" 원칙은 지킨다.

**코드 위치 (CLAUDE.md "부품 CSS는 `src/ds/`에만")**
- `src/ds/glass.css`(부품): `.sv-chip[role="radio"]` 상태, `.sv-button[aria-disabled="true"]`, `.sv-alert`, `.sv-label .opt`. 기존 `.sv-button:hover:not(:disabled)`는 `:not(:disabled,[aria-disabled="true"])`로 넓힌다
- `src/style.css`(배치): `#fb-layer`, `.fb-card`, 폰 `#btn-help` 자리, `#keys.foldable`
- 아래 "시안 이미지 계획"의 주입 CSS가 이 둘을 합친 것이다. 개발할 때 `[glass.css]`/`[style.css]` 표시대로 나눈다

## 3D 연출
해당 없음. 장면에 새 물체나 연출을 더하지 않는다. 카드 등장 애니메이션도 눈사람 카드처럼 두지 않는다(바로 나타난다). ?와 판이 번갈아 나타날 때도 전환 효과는 없다.

## 상호작용과 단축키

| 입력 | 어디서 | 동작 |
|---|---|---|
| 클릭/탭 | `#btn-feedback` | 카드 열기. 초점은 보내기 화면이면 첫 칩(이미 고른 칩이 있으면 그 칩), 로그인 안내 화면이면 "로그인" |
| 탭 | 폰 `#btn-help`(판이 접혔을 때만 보임) | 지금과 같다. 판을 열고, 도구를 쓰는 중이면 걷기로 돌아가면서 연다. 열리면 ?는 숨고 초점은 `#c`로 간다 |
| 탭 | 폰 걷기 안내 판 `#keys.foldable` | 판을 접는다(`setGuide(false)`). ?가 다시 나타난다 |
| 걷기 시작(드래그·방향키) | 폰 | 판을 접는다(지금 동작 그대로) |
| Tab / Shift+Tab | 카드 | 칩(묶음 하나로 한 번) → 글 칸 → 연락처 칸 → 보내기 → 닫기 → 칩… `cycleTab`으로 카드 안에서만 돈다. 닫기가 DOM 맨 앞이라 Shift+Tab은 칩 → 닫기 → 보내기 순으로 거꾸로 돈다 |
| ← → ↑ ↓ | 칩에 초점 | 다음/이전 칩으로 초점을 옮기고 그 칩을 고른다(라디오 그룹 관례, 끝에서 처음으로 돈다). 로빙 tabindex: 고른 칩(없으면 첫 칩)만 `tabIndex=0` |
| ← → ↑ ↓ | 글 칸·연락처 칸 | 커서만 움직인다. 캡처 처리기가 전파만 막으므로 캐릭터가 걷지 않는다(AC-7) |
| Space / Enter | 칩 | 그 칩 고르기(`<button>` 기본 클릭) |
| Enter | 글 칸 | 줄바꿈. 보내지 않는다(AC-8) |
| Enter | 연락처 칸 | `preventDefault()`. 조합 중이든 아니든 보내지 않는다(AC-5). 거친 포인터에서 조합 중이 아니면 `blur()`로 가상 키보드를 내려 "보내기"가 보이게 한다(`enterkeyhint="done"`과 짝) |
| Enter / Space | 보내기 | 보내기(`ready && !sending`일 때만) |
| Esc | 카드 | 닫기. 단 `e.isComposing`이면 무시한다(한글 조합을 취소하는 Esc로 카드가 닫히지 않게) |
| 막 클릭/탭 | 카드 바깥 | 닫기. 열린 뒤 500ms 안의 클릭은 무시한다(`card.ts` `onScrimClick` 규칙) |
| 그 밖의 모든 키(Q W E F G M P 3 4 Enter 등) | 카드 열림 | window 캡처 단계 keydown·keyup에서 `stopImmediatePropagation()`. 기본 동작은 막지 않으므로 글자와 한글 조합은 그대로 들어간다 |

- 새 단축키는 없다. 이미 쓰는 키(방향키, Shift, Q, W, E, F, G, M, P, Enter, Esc, 3, 4)와 충돌하지 않는다
- 한글 IME: 값은 "보내기"를 누른 순간 `ref`로 읽는다. 버튼을 누르면 조합이 먼저 확정되므로 마지막 글자까지 들어간다(AC-8). 글자 수는 `onInput`으로 세므로 조합 중에도 따라간다
- 붙여넣기를 막지 않는다. 넘치는 글은 `maxLength`가 자른다(AC-5, AC-11)
- 닫으면 `#c`에 초점을 준다. 초안(종류·글·연락처)은 모듈 변수에만 남는다(AC-10)

## 접근성 체크리스트 (web-design-guidelines)

| 항목 | 충족 방법 |
|---|---|
| 아이콘만 있는 버튼 `aria-label` | `#btn-feedback` "의견 보내기", `#btn-help` "사용법"(그대로), 닫기 "닫기 (Esc)" |
| 장식 아이콘 `aria-hidden` | `Icon`이 이미 붙인다 |
| 행동은 `<button>` | 진입점, 칩, 닫기, 보내기, 로그인 모두 `<button type=…>`. "로그인"은 페이지를 옮기지만 기존 `signIn()`(OAuth 흐름)을 따르므로 버튼으로 둔다. 예외: 사용법 판의 탭 접기는 `<div>`의 `onClick`이다. 걷기(방향키·드래그)로 같은 일을 할 수 있는 포인터 지름길이라 버튼으로 만들지 않는다. 판을 버튼으로 바꾸면 안내 네 줄이 버튼 이름 하나로 읽혀 안내 내용이 묻힌다 |
| 폼 칸에 라벨 | `#fb-body`←"내용", `#fb-contact`←"답장 받을 연락처 (선택)"(`for`로 이어 두어 라벨을 눌러도 칸에 초점이 간다). 칩 묶음은 보이는 라벨 없이 `aria-label="의견 종류"` |
| 라디오: 라벨과 누르는 곳이 하나 | 칩 버튼이 글자를 품고 있어 빈 틈이 없다 |
| 대화상자 | `role="dialog"`, `aria-modal="true"`, `aria-labelledby="fb-title"`, 로그인 안내는 `aria-describedby`. 진입점에 `aria-haspopup="dialog"` |
| 보이는 초점, `:focus-visible` | 전역 2px `--on-glass` 테두리. 입력 칸은 자기 1.5px 테두리를 쓴다(기존 `.sv-field:focus-visible{outline:none}` 대체 규칙) |
| 초점이 사라지는 요소 | ?가 눌린 뒤 숨으므로 초점을 `#c`로 옮긴다. 카드를 닫을 때도 `#c` |
| 덮는 층이 초점을 가리지 않음 | 카드가 열려 있는 동안 `trapFocus`로 뒤를 `inert`로 둔다. 폰 시트는 `max-height:100dvh`에 카드 안 스크롤이라 초점이 간 칸이 화면 밖에 갇히지 않는다. 폰 위 띠에서는 광장 목록이 열리면 ?가 `visibility:hidden`으로 비켜선다 |
| 초점 순서가 화면 순서와 맞음 | 폰: 광장 → (?) → 의견 → 사진 → 소리 → 로그아웃 |
| 비동기 알림 | 실패·제한 문구는 `role="alert"`(바로 읽음), 성공 토스트는 `#toast role="status"`(polite) |
| 오류는 칸 옆에, 다음 행동과 함께 | 알림 줄이 보내기 바로 위에 있다. 문구마다 "다시 해줘/쉬었다가/내일" 같은 다음 행동이 들어 있다 |
| 제출 버튼 | `aria-disabled`라 초점을 잃지 않는다. 보내는 중에는 "보내는 중…"(줄임표 `…`) |
| 입력 칸 `autocomplete`·`name`·`type` | 글 칸 `name="body" autocomplete="off"`. 연락처는 `name="contact" type="text"`(카카오톡 ID도 받으므로 `email` 타입은 쓰지 않는다), `autocomplete="email"`(기획), `spellcheck={false}`, `autocapitalize="off"` |
| placeholder는 `…`로 끝냄 | 이 앱의 placeholder 관례("예: 눈돌이")를 따라 줄임표 없는 반말 문장으로 둔다(의도한 예외) |
| 붙여넣기 허용 | `onPaste`를 막지 않는다 |
| 숫자 정렬 | `.sv-count`에 `tabular-nums` |
| 긴 글 | 글 칸은 높이를 고정하고 안에서 스크롤, 알림은 `word-break:keep-all` |
| 터치 대상 | 칩은 `::before`로 44px 이상, 닫기 44, 보내기 46(`--button-h`), 진입점 48(폰 44), ? 44, 사용법 판 약 170×107 |
| `overscroll-behavior: contain` | `.fb-card`에 둔다(카드 안 스크롤이 장면으로 새지 않게) |
| `touch-action` | body가 `none`이다. 카드에는 `touch-action:pan-y`를 줘서 긴 글 칸과 카드를 손가락으로 스크롤할 수 있게 한다 |
| `autoFocus` | 열 때 첫 칩에 초점(AC-6). 입력 칸이 아니라서 폰에서 가상 키보드가 뜨지 않는다 |
| `prefers-reduced-motion` | 카드와 ?·판 전환에 움직임이 없다. 새 전환도 없다(`transition: all` 없음) |
| 안전 영역 | 폰 시트 아래 여백에 `env(safe-area-inset-bottom)` |
| hover 상태 | 칩(꺼짐), 보내기(`--snow-cap`). 아이콘 버튼과 닫기는 기존 부품에 hover가 없어 그대로 둔다 |
| 상호작용 상태가 기본보다 또렷함 | 칩: 꺼짐 < hover < 선택(테두리+굵기). 버튼: 비활성 .45 < 기본 < hover |
| 미저장 경고 | `beforeunload`는 두지 않는다. 같은 페이지 안에서는 초안이 남고(AC-10), 새로고침하면 사라지는 것은 기획이 정한 동작이다(연락처를 기기에 남기지 않기) |

## 수용 기준 대응

| AC | 이 스펙의 해당 부분 |
|---|---|
| AC-1 데스크톱 진입점 | 화면/부품 1 `#btn-feedback`(`#hud-icons` 맨 앞, `aria-label`·`title`·`aria-haspopup`), 아이콘 2 |
| AC-2 폰 진입점 | 화면/부품 3: 첫 줄 맨 앞 `#btn-feedback`, ?와 판이 제목 아래를 번갈아 씀(보이는 규칙 표), 판 탭 접기, 초점, 첫 줄 아이콘 수 표 |
| AC-3 카드 구성 | 화면/부품 4 마크업 순서: 제목·닫기 → 칩 3개(`radiogroup`, 보이는 라벨 없음) → `#fb-body` 0/1000 → `#fb-contact` → (알림) → 보내기 |
| AC-4 비활성·칩·placeholder | 상태: 비활성, 칩 선택. 부품 4 `PLACEHOLDER` |
| AC-5 연락처 칸 | 부품 4(`maxLength=100`, 미리 채우지 않음), 상호작용: 연락처 Enter |
| AC-6 초점 순서·Esc | 상호작용 표: Tab 순서, 방향키 로빙, Esc(조합 중 제외), 막 클릭, `#c` 복귀 |
| AC-7 키 새어 나감 | 상호작용: 캡처 단계 `stopImmediatePropagation()` |
| AC-8 한글 조합 | 상호작용: 한글 IME, 글 칸 Enter 줄바꿈 |
| AC-9 보내는 중·성공 | 상태: 보내는 중, 성공(토스트 두 문구, 초안 비움) |
| AC-10 초안 유지 | 상호작용 마지막 줄, 상태: 보내는 중에 닫음 |
| AC-11 1000자 | 상태: 1000자 |
| AC-12 실패 | 상태: 오류: 실패. 알림 줄 위치(보내기 위), `role="alert"` |
| AC-13 제한 | 상태: 너무 빨리 / 하루 10건 |
| AC-14 보기 전용 | 부품 4 로그인 안내 화면 |
| AC-15 혼자·artifact | 부품 1: `feedbackAvail === null`이면 그리지 않음. 부품 3: ?·판 규칙은 그대로 |
| AC-16 다른 카드와 겹침 | 겹침 순서 `z-index:5`, `trapFocus`의 `inert`. 서로 열리지 않게 막는 가드는 개발 몫 |
| AC-17·18 데이터 | 디자인 범위 밖(기획의 저장 설계) |
| AC-19 연락처 노출 | 상태: 성공 토스트에 연락처 값 없음. 화면 어디에도 연락처를 다시 보여 주지 않는다 |
| AC-20 배치 | 부품 3 배치도, 크기와 배치 표, 시안 이미지 계획의 확인 좌표 |

## 디자인 시스템 문서 초안 (개발이 옮겨 적는다)

`design-system/components/FeedbackDialog/README.md`
```md
# FeedbackDialog

개발자에게 의견을 보내는 카드야. 데스크톱은 가운데 모달(460px), 모바일(≤560px)은 아래 시트야.

- 면은 눈사람 카드와 같은 `.sv-glass.sv-card`, 뒤는 `.sv-scrim`(`scrim`). 시트의 위쪽 모서리는 `radius-sheet`.
- 제목 '의견 보내기'는 Pretendard SemiBold(`.card-title`). 산토끼체는 버튼(`Button`)에만.
- 제목 바로 아래에 종류 칩 3개(불편한 점·바라는 점·하고 싶은 말), `.sv-chip[role=radio]`. 위에 라벨은 달지 않아. 꺼짐은 `chip-fill`에 `on-glass-soft`, 선택은 `chip-fill-on`에 `field-ring-focus` 1.5px 안쪽 테두리와 굵기 600. 빛나지 않아.
- 그 아래로 내용 칸, 연락처 칸(라벨 뒤 '(선택)'을 `on-glass-muted`로), 알림 줄(`.sv-alert`, 실패·제한 때만), 보내기(`Button`) 순서야. 안내 문구(`.sv-fine`)는 두지 않아.
- 보내기는 `aria-disabled`로 꺼 두고, 보내는 동안에는 '보내는 중…'.
- 로그인 전에는 같은 카드에 안내 한 줄과 '로그인' 버튼만.
- 진입점: 위 띠 아이콘 줄 맨 앞의 `letter` 아이콘 버튼. 데스크톱과 모바일이 같아.
```
`design-system/components/KeyGuide/README.md`에 한 줄 더한다:
```md
- 모바일에서는 이 판과 사용법(?) 버튼이 제목 패널 아래 한 자리를 번갈아 써. 판이 보이면 ?는 숨고, 걷기 시작하거나 판을 탭하면 판이 접히면서 ?가 나타나. 위 띠 첫 줄의 원래 ? 자리는 의견 보내기(`FeedbackDialog`) 아이콘이 써.
```
`design-system/README.md`의 "화면 구성"을 고친다:
- 1번 위 띠: "오른쪽 아이콘 버튼(의견·사진·소리)과 접속자(`PeoplePanel`). 사용법(?)은 모바일에서만, 키 안내가 접혔을 때 제목 패널 아래에."
- 3번 터치 화면: "키 안내는 제목 아래 네 줄 판으로 올라가고, 접히면 그 자리에 ? 버튼이 남아…"
- 5번 카드: "의견 보내기(`FeedbackDialog`)"를 더한다.

## 시안 이미지 계획

모든 장면은 혼자 모드 개발 서버(`VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run dev`, `/village/`)에서 마을이 다 그려진 뒤(밤 장면, 기본 걷기 상태)에 아래 CSS와 마크업을 주입해 캡처한다. 저장 위치는 `docs/work/20261213-help-request-form/mockups/`. 주입한 노드는 Preact가 다시 그릴 때 지워질 수 있으니 캡처 직전에 넣는다. 이전 시안의 `m1-keys-entry.png`(사용법 판 안의 칩)는 버린다.

### 공통 주입 CSS (`<style id="fb-mock-css">`를 `head` 끝에)
```css
/* [glass.css] 라디오 칩 — 카드 안 종류 고르기 */
.sv-chip[role="radio"]{color:var(--on-glass-soft)}
@media (hover:hover){.sv-chip[role="radio"]:not([aria-checked="true"]):hover,.sv-chip[role="radio"].is-hover{background:var(--chip-fill-on);color:var(--on-glass)}}
.sv-chip[role="radio"][aria-checked="true"]{background:var(--chip-fill-on);box-shadow:inset 0 0 0 1.5px var(--field-ring-focus);color:var(--on-glass);font-weight:600}
/* [glass.css] 흰 알약: aria-disabled도 :disabled와 같게 */
.sv-button[aria-disabled="true"]{opacity:.45;cursor:default}
.sv-button[aria-disabled="true"]:hover{background:var(--button-fill)}
.sv-button.is-hover:not([aria-disabled="true"]){background:var(--snow-cap)}
/* [glass.css] 카드 안 알림 줄 */
.sv-alert{margin:0;padding:var(--space-2) var(--space-3);border-radius:var(--radius-field);background:var(--field-fill);font-size:13px;line-height:18px;font-weight:500;color:var(--on-glass);word-break:keep-all}
.sv-alert:empty{display:none}
.sv-card .sv-alert{text-shadow:var(--small-text-shadow)}
.sv-label .opt{color:var(--on-glass-muted)}

/* [style.css] 의견 카드 배치 */
#fb-layer{position:fixed;inset:0;z-index:5;display:flex;align-items:center;justify-content:center}
#fb-layer[hidden]{display:none}
#fb-layer .sv-scrim{position:absolute;inset:0}
.fb-card{width:min(460px,calc(100vw - 32px));max-height:calc(100dvh - 2 * var(--space-6));overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}
.fb-card .fb-form,.fb-card .fb-signin{display:flex;flex-direction:column;gap:var(--space-4)}
.fb-card .card-head{display:flex;justify-content:space-between;align-items:flex-start}
.fb-card .card-head h2{margin:6px 0 0;font-family:var(--font-ui);font-size:17px;line-height:22px;font-weight:600;letter-spacing:0} /* tokens.css .card-title */
.fb-card .fb-kinds{display:flex;flex-wrap:wrap;gap:var(--space-2)}
.fb-card .fb-kinds .sv-chip{height:36px;padding:0 var(--space-4);font-size:14px;text-shadow:var(--small-text-shadow)}
.fb-card .sv-field{user-select:text;-webkit-user-select:text;font-family:inherit}
.fb-card textarea.sv-field{height:112px}
.fb-card .sv-count{font-variant-numeric:tabular-nums}
.fb-card .card-foot{display:flex;justify-content:flex-end}
.fb-card .fb-send{min-width:160px}
.fb-card .fb-signin p{margin:0;font-size:15px;line-height:21px;color:var(--on-glass-soft);text-shadow:var(--small-text-shadow);word-break:keep-all}
/* [style.css] 폰 위 띠: ?와 사용법 판이 제목 아래 한 자리를 번갈아 쓴다 (#hud-left 간격은 지금 값 그대로) */
#hud-left>#btn-help{pointer-events:auto;margin-top:calc(-1 * var(--space-2))}
@media (max-width:560px){
  #hud-left:has(#plazas:not([hidden])) #btn-help{visibility:hidden}
  #keys.foldable{pointer-events:auto;cursor:pointer}
  #fb-layer{align-items:flex-end}
  .fb-card{width:100%;max-height:100dvh;border-radius:var(--radius-sheet) var(--radius-sheet) 0 0;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 22px)}
  .fb-card textarea.sv-field{height:96px}
  .fb-card .card-foot .sv-button{width:100%}
}
/* 시안 전용: 초점 링을 강제로 보이기 */
.is-focus-ring{outline:2px solid var(--on-glass);outline-offset:2px;border-radius:var(--radius-pill)}
```

### 공통 조각 (HTML)
편지 아이콘 SVG(20px):
```html
<svg class="sv-ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 16V8A1.5 1.5 0 0 1 5 6.5z"/><path d="m4.5 8 7.5 5.5L19.5 8"/></svg>
```
닫기 아이콘 SVG: `<svg class="sv-ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`

**진입점 주입 `INJECT_ENTRY()`** (데스크톱·폰 공통 스크립트)
```js
const icons = document.querySelector('#hud-icons');
icons.insertAdjacentHTML('afterbegin', '<button id="btn-feedback" class="sv-iconbtn" type="button" aria-label="의견 보내기" title="의견 보내기" aria-haspopup="dialog">{편지 SVG}</button>');
// 폰: ?를 제목과 사용법 판 사이로 옮기고, 판이 보이면 숨긴다 (데스크톱에서는 원래 display:none)
const help = document.querySelector('#btn-help'), left = document.querySelector('#hud-left'), keys = document.querySelector('#keys');
left.insertBefore(help, document.querySelector('#title').nextSibling);
help.hidden = !!keys && !keys.hidden;          // 판이 보이면 ? 숨김
if (keys && !keys.hidden && keys.classList.contains('touch')) keys.classList.add('foldable');
```
판을 접은 장면은 한 번 걸어 판을 접은 뒤(`touchWalk`) `INJECT_ENTRY()`를 다시 부르면 `help.hidden = false`가 된다.

**카드 템플릿 `FB_SEND`**: 아래 HTML에서 `{…}` 자리만 장면별 값으로 바꾼다.
```html
<div class="sv-glass sv-card fb-card" {ID: 장면이면 id="feedback", 보드 칸이면 생략} role="dialog" aria-modal="true" aria-labelledby="fb-title">
  <form class="fb-form" aria-busy="{BUSY}">
    <div class="card-head">
      <h2 id="fb-title">의견 보내기</h2>
      <button class="sv-close" type="button" aria-label="닫기 (Esc)">{닫기 SVG}</button>
    </div>
    <div class="fb-kinds" role="radiogroup" aria-label="의견 종류">
      <button type="button" class="sv-chip {C1}" role="radio" aria-checked="{K1}">불편한 점</button>
      <button type="button" class="sv-chip {C2}" role="radio" aria-checked="{K2}">바라는 점</button>
      <button type="button" class="sv-chip {C3}" role="radio" aria-checked="{K3}">하고 싶은 말</button>
    </div>
    <div>
      <label class="sv-label">내용</label>
      <textarea class="sv-field" placeholder="{PH}">{BODY}</textarea>
      <span class="sv-count">{N}/1000</span>
    </div>
    <div>
      <label class="sv-label">답장 받을 연락처 <span class="opt">(선택)</span></label>
      <input class="sv-field {CFOCUS}" type="text" placeholder="이메일이나 카카오톡 ID" value="{CONTACT}">
    </div>
    <p class="sv-alert" role="alert">{ERR}</p>
    <div class="card-foot"><button class="sv-button fb-send" type="submit" aria-disabled="{DIS}">{LABEL}</button></div>
  </form>
</div>
```
**로그인 안내 템플릿 `FB_SIGNIN`**
```html
<div class="sv-glass sv-card fb-card" {ID} role="dialog" aria-modal="true" aria-labelledby="fb-title">
  <div class="fb-signin">
    <div class="card-head"><h2 id="fb-title">의견 보내기</h2><button class="sv-close" type="button" aria-label="닫기 (Esc)">{닫기 SVG}</button></div>
    <p>로그인하면 개발자에게 의견을 보낼 수 있어.</p>
    <div class="card-foot"><button class="sv-button" type="button">로그인</button></div>
  </div>
</div>
```
**카드를 장면에 얹는 방법**: `INJECT_ENTRY()` 뒤에 `document.body.classList.add('card-open')`(도크·굴리기 숨김)를 하고, body 끝에 `<div id="fb-layer"><div class="sv-scrim"></div>{카드}</div>`를 넣는다.

**상태별 값**

| 상태 | C1/C2/C3, K1/K2/K3 | PH | BODY / N | CONTACT | ERR | LABEL / DIS / BUSY |
|---|---|---|---|---|---|---|
| 기본 | 모두 빈 클래스·`false`, C1에 `is-focus-ring` | 하고 싶은 이야기를 적어줘 | 빈 / 0 | 빈 | 빈 | 보내기 / true / false |
| 선택(채움) | K1 `true` | 무엇을 하다가 어떤 일이 있었는지 적어줘 | `눈사람을 다 만들고 새로고침했더니 머리가 사라졌어. 폰 사파리에서 그랬어.` / 41 | `snow@example.com`, CFOCUS=`is-focus` | 빈 | 보내기 / false / false |
| 비활성(종류 안 고름) | 모두 `false` | 하고 싶은 이야기를 적어줘 | `장식에 목도리 색을 더 고를 수 있으면 좋겠어.` / 25 | 빈 | 빈 | 보내기 / true / false |
| 보내는 중 | K2 `true` | 있으면 좋겠는 걸 알려줘 | `장식에 목도리 색을 더 고를 수 있으면 좋겠어.` / 25 | 빈 | 빈 | 보내는 중… / true / true |
| 오류 | K1 `true` | 선택(채움)과 같음 | 선택(채움)과 같음 / 41 | `snow@example.com` | 지금은 보낼 수 없어. 잠시 뒤에 다시 해줘. | 보내기 / false / false |
| 로그인 전 안내 | `FB_SIGNIN` 사용 | | | | | |

### 장면 목록

| # | 파일 이름 | 뷰포트 | 앱 상태와 주입 | 볼 것 |
|---|---|---|---|---|
| 1 | `d1-entry.png` | 1280×800 | 기본 걷기, `INJECT_ENTRY()`. 오른쪽 위 400×120을 2배로 자른 확대본 `d1-entry-zoom.png`도 함께 만든다. 확대본 오른쪽에는 같은 버튼에 `is-focus-ring`을 준 모습을 나란히 둔다 | 편지 아이콘이 사진·소리 앞에서 같은 무게와 선 굵기로 보이는지 |
| 2 | `d2-card-default.png` | 1280×800 | 카드 "기본" 상태, `id="feedback"` | 제목 바로 아래 칩 줄(라벨 없음), 첫 칩 초점 링, 보내기 .45 |
| 3 | `d3-card-filled.png` | 1280×800 | 카드 "선택(채움)" | 선택 칩 테두리, 연락처 칸 초점 테두리, 연락처 칸 바로 아래 버튼 |
| 4 | `d4-card-error.png` | 1280×800 | 카드 "오류" | 알림 줄이 버튼 바로 위, 카드가 50px 늘어남 |
| 5 | `d5-card-signin.png` | 1280×800 | `FB_SIGNIN`, `id="feedback"` | 짧은 카드, 흰 알약 하나 |
| 6 | `m1-topbar-open.png` | 390×844 터치 | 도착 직후(판 펼침), `INJECT_ENTRY()`. 비교하려고 주입 전 같은 화면을 `m1-topbar-before.png`로 함께 찍는다 | 첫 줄 맨 앞 편지, ? 없음, 판이 지금처럼 제목 바로 아래(y 66) |
| 7 | `m1b-topbar-folded.png` | 390×844 터치 | 한 번 걸어(`touchWalk`) 판을 접은 뒤 `INJECT_ENTRY()` | 제목 아래 ? 하나만(y 58–102) |
| 8 | `m1c-topbar-erase.png` | 390×844 터치 | 지우기 도구를 누른 뒤 `INJECT_ENTRY()` | 지우기 안내 판이 제목 바로 아래, ? 없음 |
| 9 | `m1d-topbar-deco.png` | 390×844 터치 | 꾸미기 도구를 누른 뒤 `INJECT_ENTRY()` | 판 없음, 제목 아래 ? 보임 |
| 10 | `m2-sheet-default.png` | 390×844 터치 | `INJECT_ENTRY()` 뒤 카드 "기본" | 아래 시트, 칩 한 줄, 보내기 전체 폭 |
| 11 | `m3-sheet-filled.png` | 390×844 터치 | 카드 "선택(채움)", 단 CFOCUS 없이(가상 키보드 없는 상태) | 시트 전체가 화면 안(AC-20) |
| 12 | `m4-sheet-error.png` | 390×844 터치 | 카드 "오류" | 알림 줄 포함 높이 |
| 13 | `m5-sheet-signin.png` | 390×844 터치 | `FB_SIGNIN` | |
| 14 | `m6-320.png` | 320×700 터치 | 두 장을 찍는다. (a) 판을 접은 뒤 `INJECT_ENTRY()`만 한 위 띠, (b) 카드 "선택(채움)" | (a) 제목과 첫 줄 아이콘이 겹치지 않음, ? 위치, (b) 칩 두 줄, 시트가 화면 안 |
| 15 | `board-states.png` | 1280×800 | 아래 "상태 비교 보드" | 여섯 상태 나란히 |
| 16 | `board-parts.png` | 1280×800 | 아래 "부품 상태 보드" | 칩·버튼·진입점 상태 |

이전 계획의 `m1c-topbar-plazas.png`(광장 목록이 ?를 덮는 장면)는 뺐다. 판이 펼쳐진 기본 상태에서는 ?가 없고, 목록 규칙은 지금과 같아서 새로 볼 것이 없다.

### 상태 비교 보드 (`board-states.png`)
장면 위에 막 하나와 3열×2행 격자를 얹는다. 칸마다 위에 이름표를 두고, 아래에 카드(템플릿, `id` 없이)를 0.6배로 줄여 넣는다.
```html
<div id="fb-board" style="position:fixed;inset:0;z-index:7;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);gap:var(--space-4);padding:var(--space-6);box-sizing:border-box;background:var(--scrim)">
  <!-- 칸 하나 (×6) -->
  <section style="display:flex;flex-direction:column;align-items:center;gap:var(--space-2);min-height:0">
    <span class="sv-flat" style="border-radius:var(--radius-pill);padding:var(--space-1) var(--space-3);font-size:13px">1 기본</span>
    <div style="zoom:.6">{FB_SEND 기본}</div>
  </section>
</div>
```
칸 순서와 이름표: `1 기본` · `2 선택` · `3 비활성(종류 안 고름)` / `4 보내는 중…` · `5 오류` · `6 로그인 전 안내`. 가장 긴 오류 칸이 502px × .6 ≈ 301px이다. 칸 높이는 (800 − 48 − 16)/2 = 368px이므로 이름표(26px)와 8px 간격을 더해도 들어간다.

### 부품 상태 보드 (`board-parts.png`)
같은 `#fb-board` 틀에 `grid-template-columns:repeat(4,1fr); grid-template-rows:repeat(3,auto); align-content:center`로 세 줄을 만든다. 칸마다 위에 이름표를 두고, 아래에 부품 하나를 `zoom:2`로 키워 넣는다. 부품이 카드 유리 위에 있어야 실제와 같은 대비가 나오므로 칸마다 `<div class="sv-glass sv-card fb-card" style="width:auto;padding:var(--space-4);border-radius:var(--radius-field)">`로 감싼다.
- 1줄 칩("바라는 점" 하나씩, `.fb-kinds`로 감쌈): `꺼짐`(`aria-checked="false"`) · `hover`(`is-hover`) · `선택`(`aria-checked="true"`) · `선택 + 초점`(`aria-checked="true"` + `is-focus-ring`)
- 2줄 보내기 버튼: `보낼 수 있음` · `hover`(`is-hover`) · `비활성`(`aria-disabled="true"`) · `보내는 중…`(`aria-disabled="true"`, 글자 "보내는 중…"). 네 버튼 폭이 같은지(160px) 본다
- 3줄 진입점과 알림: `#btn-feedback` 기본(`id` 없이 `.sv-iconbtn`) · 같은 버튼에 `is-focus-ring` · 폰 ? 버튼(`.sv-iconbtn` + `help` 아이콘, 이름표 "폰: 판이 접혔을 때 제목 아래 ?") · 알림 줄 `.sv-alert` "조금 쉬었다가 다시 보내줘."

### 확인할 좌표 값 (캡처 뒤 `getBoundingClientRect`로 잰다, ±4px 허용)

데스크톱 1280×800
- `#btn-feedback`: 48×48, y 12–60, `#hud-icons`의 첫 자식. 오른쪽 끝 + 2 = `#btn-photo` 왼쪽 끝
- `#btn-help`: 보이지 않는다(`display:none`)
- `#feedback`: 폭 460, x 410–870, 위아래 가운데. 높이 약 452(기본·선택·비활성·보내는 중)이면 y ≈ 174–626, 오류는 약 502, 로그인 안내는 약 190
- 닫기: 44×44, 오른쪽 끝 x ≈ 852(카드 안쪽 오른쪽 842 + 10), 위 끝 = 카드 위 + 18
- 칩: 높이 36, 한 줄, 첫 칩 x = 438(카드 왼쪽 + 28), 사이 8. 칩 위 끝 = 제목 줄 아래 + 16(그 사이에 라벨 없음)
- `#fb-body` 높이 112, 폭 404. `#fb-contact` 높이 약 43, 폭 404
- 보내기: 높이 46, 폭 ≥ 160, 오른쪽 끝 x = 842. "보내는 중…"이 되어도 폭이 그대로. 알림이 없을 때 연락처 칸 아래 끝과 보내기 위 끝 사이 16
- 오류 장면: 알림 줄 아래 끝과 보내기 위 끝 사이 16

폰 390×844
- `#title`: y 12–54
- 판 펼침(장면 6·8): `#btn-help` 숨김. `#keys` x = 12, 위 끝 = 66(제목 아래 + 12, 지금과 같음), 아래 끝 ≈ 173(≤ 253). 걷기 안내일 때 `#keys .k` 4개
- 판 접힘(장면 7·9): `#keys` 숨김. `#btn-help` 44×44, x 12–56, y ≈ 58–102, 부모가 `#hud-left`
- `#hud-icons`: 위 끝이 `#title`과 ±2, 오른쪽 끝 = 378. 첫 자식 `#btn-feedback` 44×44. 아이콘 수가 주입 전보다 많지 않다(로그인 4, 보기 전용 3, 혼자 모드 2 + 주입한 편지 1)
- `#feedback`: x 0–390, 아래 끝 = 844. 높이 약 430(기본·선택)이면 위 끝 ≈ 414, 오류 약 480이면 위 끝 ≈ 364, 로그인 안내는 약 200
- 칩 셋이 한 줄(맨 오른쪽 칩의 오른쪽 끝 ≤ 362)
- 보내기: x 28–362(폭 334), 아래 끝 = 822(844 − 22), 높이 46
- 글 칸 높이 96

폰 320×700
- (a) `#title` 오른쪽 끝 < `#hud-icons` 왼쪽 끝(겹치지 않음, 로그인 상태의 아이콘 4개 포함). `.meta`는 숨고 `#count`는 DOM에 있다. `#btn-help` y ≈ 58–102
- (b) 칩 두 줄(셋째 칩이 둘째 줄). `#feedback` 위 끝 ≥ 0, 보내기 아래 끝 = 678

높이는 글자 줄 수를 추정해 계산한 값이라 실제와 20px 안팎 다를 수 있다. 시트가 화면 안에 들어오는지(폰 위 끝 ≥ 0), 보내기 위치, 칩 줄 수, 판과 ?가 동시에 보이지 않는다는 것은 꼭 맞아야 한다.
