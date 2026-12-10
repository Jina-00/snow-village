---
name: 눈사람 마을
description: 눈 덮인 밤 마을에 낯선 사람들이 함께 눈사람을 만들고 말을 남겨두는 3D 웹앱
colors:
  sky-deep: "#1d3a9e"
  sky: "#2f56c9"
  scene-ground: "#dce5fa"
  frost: "#b9c8f2"
  snow: "#f4f7ff"
  snow-cap: "#ffffff"
  ink: "#142a7a"
  ink-muted: "#4b5b9e"
  on-sky: "#f3f6ff"
  tag-glass: "#1d3a9ea3"
  name-glass: "#1d3a9e8f"
  chat-glass: "#ffffffe6"
  lamp: "#ffc46b"
  lamp-soft: "#fff1d6"
  lamp-ink: "#6b3d00"
  light-berry: "#e8546a"
  light-mint: "#5fc9a0"
  deco-red: "#c8323a"
  deco-blue: "#2f6fd0"
  deco-green: "#2f9a5b"
  deco-yellow: "#f2b630"
typography:
  card-title:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: "22px"
  ui:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
  key-guide:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
  kbd:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: "14px"
    letterSpacing: "0.02em"
  tool-label:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "10px"
    fontWeight: 500
    lineHeight: "12px"
  bubble-body:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: "21px"
  bubble-caption:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: "14px"
  chat-body:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "19px"
  nametag:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "16px"
  playername:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: "14px"
rounded:
  sm: "8px"
  bubble: "20px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
components:
  nametag:
    backgroundColor: "{colors.tag-glass}"
    textColor: "{colors.on-sky}"
    typography: "{typography.nametag}"
    rounded: "{rounded.pill}"
    padding: "6px 12px 5px"
  nametag-me-chip:
    backgroundColor: "{colors.snow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "1px 6px"
  player-name:
    backgroundColor: "{colors.name-glass}"
    textColor: "{colors.on-sky}"
    typography: "{typography.playername}"
    rounded: "{rounded.pill}"
    padding: "3px 9px 2px"
  player-name-me:
    backgroundColor: "{colors.lamp}"
    textColor: "{colors.lamp-ink}"
    typography: "{typography.playername}"
    rounded: "{rounded.pill}"
    padding: "3px 9px 2px"
  message-bubble:
    backgroundColor: "{colors.snow}"
    textColor: "{colors.ink}"
    typography: "{typography.bubble-body}"
    rounded: "{rounded.bubble}"
    padding: "12px 16px 14px"
  message-bubble-mine:
    backgroundColor: "{colors.lamp-soft}"
    textColor: "{colors.lamp-ink}"
    typography: "{typography.bubble-body}"
    rounded: "{rounded.bubble}"
    padding: "12px 16px 14px"
  chat-bubble:
    backgroundColor: "{colors.chat-glass}"
    textColor: "{colors.ink}"
    typography: "{typography.chat-body}"
    rounded: "15px"
    padding: "7px 12px 8px"
  chat-bubble-mine:
    backgroundColor: "{colors.lamp-soft}"
    textColor: "{colors.lamp-ink}"
    typography: "{typography.chat-body}"
    rounded: "15px"
    padding: "7px 12px 8px"
  chat-system:
    backgroundColor: "{colors.tag-glass}"
    textColor: "{colors.on-sky}"
    rounded: "{rounded.pill}"
    padding: "5px 12px"
---

# Design System: 눈사람 마을

## Overview

**Creative North Star: "눈 덮인 밤의 우체통"**

눈사람 마을은 코발트빛 밤하늘 아래 눈이 소복이 쌓인 마을이고, 그 안의 모든 UI는 누군가 남겨둔 말을 기다리는 우체통처럼 행동한다. 눈사람에 붙은 이름표는 눈으로 세운 팻말이고, 메시지가 있으면 그 팻말에 작은 창문 불빛이 켜진다. 다가가면 말풍선이 눈을 털며 떠오른다. 내가 남긴 것, 나 자신은 언제나 불 켜진 창(lamp)으로 표시되어, 차가운 파랑 속에서 따뜻한 금빛 하나로 "여기 내 것이 있다"를 말한다.

주인공은 3D 장면이다. UI는 장면 위에 얹힌 눈과 유리로 만들어지고, 장면이 보여주는 물성(쌓인 눈, 눈 결, 굴러가는 눈덩이, 창문 불빛)을 그대로 빌려 쓴다. 부품은 폭신하고 손에 잡히는 느낌이어야 한다. 모서리는 눈덩이처럼 둥글고, 아랫면에는 서리 그늘이 지고, 윗면에는 눈 모자가 얹힌다.

색은 거의 모두 하나의 코발트 색상 계열 안에서 명도로만 움직인다. 금빛 lamp만이 그 밖에 있는 유일한 의미 색이다. 트리 전구 색(berry, mint)과 장식 색은 장면 속 물건의 색일 뿐 UI 의미를 갖지 않는다.

**Key Characteristics:**
- 코발트 단색 계열 + 금빛 lamp 하나
- 눈 모자, 서리 그늘, 눈 결(그레인), 눈덩이 꼬리 같은 눈의 물성을 부품에 입힌다
- 다가가면 떠오르는 공간 기반 노출(가까워질 때만 이름표·메시지)
- 남겨둔 것(눈 쌓임, 질감)과 지나가는 것(맑은 유리, 질감 없음)을 형태로 구별
- 한국어 한 글꼴(Pretendard) 하나로 화면 UI와 장면 라벨을 모두 쓴다

## Colors

밤하늘의 코발트에서 쌓인 눈의 흰빛까지 한 색상 계열 위에 놓인 팔레트에, 창문 불빛 금색 하나가 따뜻한 예외로 들어간다.

### Primary
- **깊은 밤 코발트** (sky-deep): 가장 깊은 하늘. 이름표·사람 이름 유리(tag-glass, name-glass)의 바탕 색이고, 커버의 밤하늘 블록에 쓴다.
- **밤하늘 코발트** (sky): 밤하늘 본색. 장면 배경과 강조 블록. 이 위에는 글자를 올리지 않는다(흰 글자는 18px 이상만).

### Secondary
- **창문 불빛** (lamp): 불 켜진 창. '메시지 있음' 점, 내 이름 바탕, 내 메시지 테두리 빛. 면적은 언제나 작게 쓴다.
- **불 켜진 창 안쪽** (lamp-soft): 내가 쓴 메시지와 내가 한 말의 바탕. 위 글자는 lamp-ink.
- **창틀 갈색** (lamp-ink): lamp-soft와 lamp 위의 글자(대비 9:1).

### Tertiary
- **트리 전구 베리 / 민트** (light-berry, light-mint): 트리 전구 반짝임 전용. 의미가 없으므로 상태 표시에 쓰지 않는다.
- **장식 빨강·파랑·초록·노랑** (deco-red, deco-blue, deco-green, deco-yellow): 장식 트레이 색 견본과 3D 장식 재질의 색. 사용자가 고르는 콘텐츠 색이지 UI 색이 아니다.

### Neutral
- **쌓인 눈** (snow): 말풍선 바탕, '나' 칩 바탕, 선택된 도구의 바탕.
- **눈 모자** (snow-cap): 이름표·말풍선 위에 얹힌 눈, 하이라이트, 안쪽 1px 테두리.
- **눈 그림자** (frost): 말풍선 아랫면 서리 그늘, 꼬리 눈덩이의 그늘, 구분 점.
- **눈밭** (scene-ground): 미리보기 무대의 눈밭 배경. UI 부품 자체에는 쓰지 않는다.
- **밤 잉크** (ink): snow 위 본문(대비 12:1 이상).
- **흐린 밤 잉크** (ink-muted): snow 위 작성자·시간 같은 보조 글자(대비 6:1).
- **하늘 위 글자** (on-sky): 코발트 유리와 sky-deep 위의 글자.
- **유리 3종** (tag-glass 64%, name-glass 56%, chat-glass 90%): 이름표, 사람 이름, 채팅 말풍선의 반투명 바탕. 불투명도가 낮을수록 뒤로 물러난다.

### Named Rules
**The One Lamp Rule.** 금빛 lamp는 '내 것'과 '메시지 있음'에만 쓴다. 강조나 장식, 경고 용도로 쓰지 않는다. 차가운 화면 속 따뜻한 빛 하나라서 의미가 있다.

**The No Text on Sky Rule.** sky 위에 18px보다 작은 글자를 올리지 않는다. 작은 글자는 sky-deep 유리 위에 텍스트 그림자를 함께 써서 올린다.

## Typography

**글꼴:** Pretendard 하나(`--font-ui`, 가변 글꼴 `PretendardVariable.woff2`). 대체: Apple SD Gothic Neo, Noto Sans KR, system-ui. 기준은 `design-system/`(글래스 UI)의 타입 토큰이다.

**Character:** 또렷하고 담백한 고딕 하나로 패널, 도크, 키 안내, 이름표, 말풍선, 카드 입력까지 모두 쓴다. 장면이 주인공이라 글자는 튀지 않고, 위계는 크기와 굵기로만 나눈다.

### Hierarchy
- **Card title** (600, 17px, 22px): 카드·시트 제목.
- **Bubble body** (500, 15px, 21px): 말풍선 본문, 카드 입력 글자.
- **Chat body** (400, 14px, 19px): 채팅 말풍선.
- **UI** (400, 13px, 18px): 패널 안 문구, 접속자 칩, 광장 이름.
- **Nametag** (500, 13px, 16px): 눈사람 이름표.
- **Key guide** (400, 12px, 16px): 키 안내 줄, 입력 칸 이름, 안내 문구.
- **Kbd** (500, 11px, 14px, 0.02em): 키 칩 글자.
- **Playername / Bubble caption** (500 / 400, 11px, 14px): 캐릭터 이름, 말풍선 머리줄.
- **Tool label** (500, 10px, 12px): 도크·장식 트레이 아이콘 아래 이름. 앱 도크는 이보다 크게(12px) 쓴다.

### Named Rules
**The One Face Rule.** 모든 글자는 Pretendard 한 글꼴이다. 사람이 쓴 글(이름, 메시지)은 Medium(500), 시스템 문구는 Regular(400), 제목은 SemiBold(600) 이상. 폼 요소(input, textarea, button)도 UA 글꼴 대신 이 글꼴을 물려받는다. **예외 하나:** 온보딩(랜딩·로그인·닉네임) 화면의 타이틀과 버튼만 HS산토끼체(`--font-display`)를 쓴다. 마을 안에서는 쓰지 않는다.

**The Keep-All Rule.** 한국어 글은 `word-break: keep-all`로 어절 단위로 줄을 바꾸고, 긴 문자열만 `overflow-wrap: anywhere`로 끊는다.

## Layout

화면 전체가 3D 장면이고, UI는 네 귀퉁이와 아래 가운데에 떠 있다. 제목 패널은 왼쪽 위, 접속자 칩은 오른쪽 위, 토스트는 위쪽 가운데, 도크(채팅 입력 → 힌트 → 장식 트레이 → 도구 모음)는 아래 가운데에 세로로 쌓인다. 모든 가장자리 여백은 기기 안전 영역(`env(safe-area-inset-*)`)에 14px를 더한다.

장면 라벨(이름표, 사람 이름, 말풍선)은 3D 좌표를 화면에 투영한 핀에 매달려 머리 위에 뜬다. 이름표와 말풍선 사이는 space-2(8px), 꼬리 눈덩이 자리로 20px를 비운다.

반응형: 560px 이하에서는 제목 글자를 줄이고, '지금 마을에' 라벨을 숨기고, 도구 버튼 최소 폭을 58px에서 48px로 줄인다. 도구 모음과 장식 줄은 넘치면 가로로 스크롤한다.

간격은 4px 단위(space-1~6: 4, 8, 12, 16, 24)를 쓴다.

## Elevation & Depth

깊이는 그림자와 유리 블러를 섞어 만든다. 장면 위에 뜬 부품은 모두 코발트를 띤 부드러운 그림자를 갖고, 바탕 유리는 뒤 장면을 흐리게 비친다(이름표·사람 이름 blur 12px, 채팅 6px). 말풍선은 바깥 그림자 외에 아래쪽 3px 서리 그늘(안쪽 그림자)과 1px 눈 모자색 안쪽 테두리를 갖고, 이것이 눈덩이처럼 도톰한 부피를 만든다.

### Shadow Vocabulary
- **떠 있는 말풍선** (`0 10px 28px rgba(20,42,122,0.22)`): 눈사람 메시지 말풍선.
- **채팅** (`0 9px 24px rgba(20,42,122,0.28)`): 채팅 말풍선. 메시지 말풍선보다 아주 조금 낮게 뜬다.
- **이름표** (`0 4px 12px rgba(10,24,80,0.28)`): 이름표, 마을 소식 칩.
- **불빛** (`0 0 18px rgba(255,196,107,0.65)`): 메시지 점, 내 이름, 내 말풍선의 후광. 그림자가 아니라 빛이다.
- **눈빛** (`--ob-text-shadow`, `--ob-card-text-shadow`, `--shadow-ob-cta`): 온보딩 헤드라인·카드 글자·흰 알약 버튼에만 번지는 약한 흰 빛. 사용자가 고른 온보딩만의 표현이고, 마을 부품에는 쓰지 않는다.

### Named Rules
**The Cobalt Shadow Rule.** 그림자는 검정이 아니라 밤 코발트(rgba(20,42,122,…) 또는 rgba(10,24,80,…))로 드리운다. 눈밭 위의 그림자는 파랗다. 온보딩의 '눈빛'은 그림자가 아니라 빛이라 이 규칙의 예외다.

## Shapes

모든 형태는 눈덩이에서 온다. 각진 모서리는 없다. 작은 칩은 8px, 말풍선은 20px, 이름표와 점은 완전한 알약(999px)이다. 이름표와 메시지 말풍선 위에는 흘러내리는 눈 모자 실루엣(SVG 마스크)이 얹히고, 메시지 말풍선의 꼬리는 뾰족한 삼각형이 아니라 굴러 내려가는 눈덩이 두 개(11px, 6px)다. 채팅 말풍선 꼬리는 그보다 가벼운 눈덩이 하나(10px)다.

### Named Rules
**The Settled Snow Rule.** 오래 남는 것에만 눈이 쌓인다. 눈사람 이름표와 남긴 메시지에는 눈 모자와 눈 결이 있고, 잠깐 떴다 사라지는 채팅과 돌아다니는 사람 이름에는 없다.

## Components

### 눈사람 이름표 (Signature)
눈으로 세운 팻말.
- **Shape:** 알약(999px), 위에 눈 모자.
- **Color:** tag-glass 바탕(blur 12px), on-sky 글자, 코발트 텍스트 그림자로 받친다.
- **States:** 멀리 있으면 숨김(투명 + 4px 아래 + 0.9배), 가까워지면 0.3초 동안 페이드 인. 메시지가 있으면 lamp 점이 2.4초 주기로 은은하게 숨 쉰다. 내 눈사람에는 snow 바탕 '나' 칩이 붙는다.

### 남긴 메시지 말풍선 (Signature)
쌓인 눈 덩어리.
- **Shape:** 20px 둥근 모서리, 눈 모자 둔덕, 눈덩이 두 개 꼬리.
- **Color:** snow 바탕, ink 본문, ink-muted 머리줄, 눈 결 그레인 18%.
- **Mine:** lamp-soft 바탕, lamp-ink 글자, lamp 서리 그늘과 불빛 후광.
- **Reveal:** 다가가면 아래에서 떠오르며 블러가 걷히고, 살짝 지나쳤다 자리 잡는 스프링(0.62초)으로 선다. 발밑에서 눈송이(가루눈 + 육각 결정 + 서리색)가 흩날리고 눈보라 한 겹이 퍼진다.

### 채팅 말풍선
머리 위에 잠깐 뜨는 실시간 말.
- **Shape:** 15px 둥근 모서리, 눈덩이 하나 꼬리, 눈 모자·그레인 없음.
- **Color:** chat-glass 바탕(blur 6px), ink 글자. 내가 한 말은 lamp-soft + lamp 테두리.
- **Variants:** 짧은 한마디·이모지는 알약(20px 글자), 마을 소식(입장·퇴장)은 tag-glass 알약에 꼬리 없음, 입력 중은 점 세 개.
- **Motion:** 튀어 오르며 등장(0.26초), 5초 머문 뒤 위로 흐려지며 사라짐(0.45초).

### 사람 이름
돌아다니는 산 것이라 이름표보다 작고 묽다.
- **Style:** name-glass 알약, on-sky 11px 글자, 눈 모자 없음.
- **Me:** 따로 칩 없이 이름 자체가 lamp 바탕 + lamp-ink 글자 + 불빛.

### 화면 패널과 도크 (현행, ds로 수렴 대상)
지금 `src/style.css`는 ds 토큰 대신 자체 변수를 쓴다: 반투명 남색 유리 패널(rgba(32,62,120,.72), blur 10px, 14px 모서리, 흰 25% 테두리), Jua(제목)·Gowun Dodum(본문) 글꼴, 선택 상태는 흰 바탕(#f5f8fe) + 남색 글자(#2a4f92).
- **Tool buttons:** 58×56px(모바일 48px 폭), 10px 모서리, 아이콘 24px 위·라벨 12px 아래. 평소에는 흐린 글자, hover는 흰 7% 바탕, 선택(aria-pressed)은 흰 바탕 + 남색 글자, 포커스는 흰 2px 외곽선.
- **Chips / pills:** 접속자 칩, 광장 버튼, 로그인 버튼, 힌트는 알약 모양.
- **Inputs:** 흰 12% 바탕, 9px 모서리, 포커스 시 흰 2px 외곽선.
- **방향:** 이 체계는 ds 기준으로 옮겨간다. 글꼴은 Pretendard, 색은 tokens.css, 부품은 유리 판보다 폭신하고 손에 잡히는 눈덩이 쪽으로 간다(눈 모자, 서리 그늘, 코발트 그림자).

### 온보딩 (랜딩 → 로그인 → 닉네임)
`src/pages/Onboarding.tsx`, `src/pages/page.css`, 토큰은 `src/ds/tokens.css`의 `--ob-*`.
- **배경:** 배경 그림 위에 페리윙클 안개 막(`--ob-sky-tint`)을 덮어 마을의 흐린 푸른 밤과 맞추고, 눈 결 그레인(`--ob-grain-*`)을 얹는다. 랜딩은 위쪽을 깊은 코발트로 어둡게(`--ob-shade`).
- **랜딩:** 가운데에 마을 기본 눈사람(3D, 지연 로드). 헤드라인 '나랑 / 눈사람 · 만들래?'는 눈사람 모자 옆에 붙고 크기도 눈사람 높이를 따른다. 모바일은 세 줄 가운데 정렬로 눈사람 위에 쌓는다.
- **카드:** 글래스 카드(`.sv-glass.sv-card`)를 옅은 코발트 유리(`--ob-card-fill-*`, 블러 `--ob-blur-card` 12px, 너머 밝기 `--ob-dim-card` .68)로 써서 뒤 눈밭이 비친다. 보조 글자는 `--on-glass-soft` 이상이고, 18px 미만 글자는 코발트 그림자(`--ob-small-text-shadow`)로 받친다. 밝기를 우선한 사용자 선택이라, 그림자를 빼고 재는 대비는 3.5–4.2:1이다.
- **눈:** 뒤 눈송이·앞 눈송이·포인터를 따라 떨어지는 눈. 카드가 뜨면 앞 눈송이와 포인터 눈은 카드 뒤로 간다. reduced-motion이면 눈은 흩어진 채 멈추고 포인터 눈은 없다.

## Do's and Don'ts

### Do:
- **Do** 색·간격·반경·그림자를 `src/ds/tokens.css` 토큰으로 쓴다. 새 값이 필요하면 먼저 토큰으로 추가하고 주석에 쓰임새를 적는다.
- **Do** '내 것'은 lamp로 표시한다: 내 이름, 내 메시지, 내 채팅.
- **Do** 오래 남는 부품에는 눈 모자·서리 그늘·눈 결을, 지나가는 부품에는 맑은 유리를 쓴다.
- **Do** 유리 위 작은 글자에는 코발트 텍스트 그림자(`0 1px 2px rgba(10,24,80,.65), 0 0 4px rgba(10,24,80,.5)`)를 함께 쓴다.
- **Do** `prefers-reduced-motion`에서는 스프링·눈송이·숨쉬는 점을 끄고 투명도 전환만 남긴다.
- **Do** 새 화면 부품을 만들 때는 Pretendard와 ds 토큰으로 만든다.

### Don't:
- **Don't** lamp를 일반 강조, 경고, 장식에 쓰지 않는다.
- **Don't** 트리 전구 색(berry, mint)이나 장식 색에 상태 의미를 싣지 않는다.
- **Don't** sky 위에 18px 미만 글자를 올리지 않는다.
- **Don't** 검정 그림자나 각진 모서리를 쓰지 않는다.
- **Don't** `src/style.css`의 남색 유리 변수(`--panel`, `--ember` 등)나 Jua·Gowun Dodum을 새 부품에 퍼뜨리지 않는다.
- **Don't** 채팅이나 사람 이름에 눈 모자·그레인을 얹지 않는다.
