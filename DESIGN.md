---
name: 눈사람 마을
description: 눈 덮인 밤 마을에 낯선 사람들이 함께 눈사람을 만들고 말을 남겨두는 3D 웹앱. 글래스 UI.
colors:
  night-ground: "#1b2560"
  preview-stage: "#5866b4"
  sky-deep: "#1d3a9e"
  sky: "#2f56c9"
  snow: "#f4f7ff"
  snow-cap: "#ffffff"
  frost: "#b9c8f2"
  on-glass: "#f3f6ff"
  on-glass-soft: "#f3f6ffe6"
  on-glass-muted: "#f3f6ffb8"
  ink: "#142a7a"
  flat-fill: "#101e6033"
  tag-fill: "#101e6066"
  pname-fill: "#101e605c"
  chip-fill: "#ffffff1f"
  chip-fill-on: "#ffffff29"
  chip-fill-me: "#ffffff38"
  chip-ring-on: "#ffffff24"
  glass-fill-top: "#ffffff1c"
  glass-fill-mid: "#c8d7ff05"
  glass-fill-bottom: "#1d3a9e0f"
  glass-rim-hi: "#ffffff66"
  glass-rim-cool: "#a0d7ff29"
  glass-rim-warm: "#ffbee13d"
  lamp: "#ffc46b"
  chat-fill: "#ffffffd1"
  button-fill: "#fffffff0"
  button-ink: "#142a7a"
  field-fill: "#ffffff1a"
  field-ring: "#ffffff38"
  field-ring-focus: "#ffffffbf"
  card-fill-top: "#1d3a9e2e"
  card-fill-mid: "#1d3a9e00"
  card-fill-bottom: "#1d3a9e1f"
  card-rim-hi: "#ffffff8c"
  card-rim-lo: "#ffffff1a"
  scrim: "#0a123c38"
  deco-red: "#c9545a"
  deco-cobalt: "#3d5fc4"
  deco-pine: "#3b8463"
  deco-mustard: "#d4a94a"
  lamp-glass-top: "#ffdeaa57"
  lamp-glass-mid: "#ffc46b29"
  lamp-glass-bottom: "#ffb45a38"
  lamp-tail: "#ffce8266"
  brand-google: "#ffffff"
  brand-kakao: "#fee500"
  brand-kakao-ink: "#000000"
  brand-naver: "#03c75a"
typography:
  card-title:
    fontFamily: "HSSanTokki, Pretendard Variable, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 400
    lineHeight: "1.25"
  card-button:
    fontFamily: "HSSanTokki, Pretendard Variable, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
  bubble-body:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: "21px"
  chat:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "19px"
  ui:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
  nametag:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "16px"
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
  bubble-caption:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: "14px"
  playername:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: "14px"
  tool-label:
    fontFamily: "Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "10px"
    fontWeight: 500
    lineHeight: "12px"
  ob-display:
    fontFamily: "HSSanTokki, Pretendard Variable, sans-serif"
    fontSize: "clamp(2.5rem, 7vw, 6.25rem)"
    fontWeight: 400
    lineHeight: "1.08"
  ob-title:
    fontFamily: "HSSanTokki, Pretendard Variable, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 400
    lineHeight: "1.25"
  ob-display-phone:
    fontFamily: "HSSanTokki, Pretendard Variable, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 400
    lineHeight: "1.08"
  ob-tile:
    fontFamily: "HSSanTokki, Pretendard Variable, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
  ob-button:
    fontFamily: "HSSanTokki, Pretendard Variable, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
rounded:
  key: "6px"
  field: "14px"
  tile: "16px"
  guide: "18px"
  bubble: "18px"
  card: "36px"
  sheet: "30px"
  pill: "999px"
spacing:
  "0-5": "2px"
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  touch-min: "44px"
components:
  dock:
    backgroundColor: "{colors.glass-fill-top}"
    rounded: "{rounded.pill}"
    padding: "4px"
  tool:
    textColor: "{colors.on-glass-muted}"
    typography: "{typography.tool-label}"
    rounded: "{rounded.pill}"
    size: "64px × 48px"
  tool-on:
    backgroundColor: "{colors.chip-fill-on}"
    textColor: "{colors.on-glass}"
    rounded: "{rounded.pill}"
  title-panel:
    backgroundColor: "{colors.flat-fill}"
    textColor: "{colors.on-glass-soft}"
    typography: "{typography.ui}"
    rounded: "{rounded.pill}"
    padding: "6px 12px 6px 8px"
  key-guide:
    backgroundColor: "{colors.flat-fill}"
    typography: "{typography.key-guide}"
    rounded: "{rounded.pill}"
    height: "38px"
  nametag:
    backgroundColor: "{colors.tag-fill}"
    textColor: "{colors.on-glass}"
    typography: "{typography.nametag}"
    rounded: "{rounded.pill}"
    height: "26px"
  player-name:
    backgroundColor: "{colors.pname-fill}"
    textColor: "{colors.on-glass}"
    typography: "{typography.playername}"
    rounded: "{rounded.pill}"
    height: "20px"
  player-name-me:
    backgroundColor: "{colors.chip-fill-me}"
    textColor: "{colors.on-glass}"
    rounded: "{rounded.pill}"
  speech-bubble:
    backgroundColor: "{colors.glass-fill-top}"
    textColor: "{colors.on-glass}"
    typography: "{typography.bubble-body}"
    rounded: "{rounded.bubble}"
    padding: "9px 14px 11px"
  speech-bubble-mine:
    backgroundColor: "{colors.lamp-glass-top}"
    textColor: "{colors.on-glass}"
    rounded: "{rounded.bubble}"
  chat:
    backgroundColor: "{colors.chat-fill}"
    textColor: "{colors.ink}"
    typography: "{typography.chat}"
    rounded: "{rounded.field}"
    padding: "7px 12px 8px"
  card:
    backgroundColor: "{colors.card-fill-top}"
    textColor: "{colors.on-glass}"
    rounded: "{rounded.card}"
    padding: "26px 28px 28px"
  button:
    backgroundColor: "{colors.button-fill}"
    textColor: "{colors.button-ink}"
    typography: "{typography.card-button}"
    rounded: "{rounded.pill}"
    height: "46px"
    padding: "0 24px"
---

# Design System: 눈사람 마을

> 이 파일은 요약이야. **값의 원본은 `src/ds/tokens.css` 하나**, 부품 규칙은 `design-system/`(README와 `components/<부품>/README.md`), 기준 디자인은 Figma [눈사람 마을 · 디자인 시스템](https://www.figma.com/design/eJXTv51JVHODognC4M2R5J)이야. 셋이 어긋나면 tokens.css와 Figma를 맞추고 이 파일을 고쳐.

## Overview

**Creative North Star: "눈 덮인 밤의 우체통"**

눈사람 마을은 코발트빛 밤 눈밭이고, 그 위의 UI는 누군가 남겨둔 말을 기다리는 우체통처럼 행동해. 주인공은 3D 장면이라 UI는 장면 위에 얹힌 얇은 판이야. 면은 **유리 판**(`.sv-glass`)과 **반투명 판**(`.sv-flat`) 두 가지뿐이고, 뒤 장면이 늘 비쳐.

**Key Characteristics:**
- 코발트 한 계열 + 금빛 lamp 하나
- 면은 유리 판과 반투명 판 두 가지. 카드 유리는 눈사람 카드와 온보딩 카드가 하나를 같이 써
- 다가가면 떠오르는 공간 기반 노출(가까워질 때만 말풍선)
- 선택은 빛나지 않고 살짝 밝아질 뿐
- 글자는 Pretendard 하나, 카드(온보딩 카드·눈사람 카드)의 제목과 주 버튼만 HS산토끼체

## Colors

밤하늘 코발트(`sky-deep`, `sky`, `night-ground`)에서 눈의 흰빛(`snow`, `on-glass`)까지 한 계열이고, 창문 불빛 금색 `lamp` 하나가 따뜻한 예외야.

- **글자:** 판 위 기본은 `on-glass`, 보조는 `on-glass-soft`, 꺼진 도구·안내는 `on-glass-muted`. 밝은 면(채팅, 저장·온보딩 버튼) 위는 `ink`.
- **반투명 판:** `flat-fill`(제목·지금 마을에·키 안내·색상 박스), `tag-fill`(이름표), `pname-fill`(캐릭터 이름). 글자는 `label-text-shadow`로 받쳐서 밝은 눈밭 위에서도 4.5:1을 지켜.
- **칩:** `chip-fill` → 선택 `chip-fill-on` + `shadow-chip-on` → 나 `chip-fill-me`.
- **카드 유리:** `card-fill-top`→`card-fill-mid`→`card-fill-bottom`(158°), 뒤는 `scrim`.
- **장식 색:** `deco-red`·`deco-cobalt`·`deco-pine`·`deco-mustard`. 장면 속 물건 색일 뿐 UI 의미가 없어.
- **브랜드:** 로그인 타일 바탕 `brand-google`·`brand-kakao`·`brand-naver`(각 가이드 색).

### Named Rules
**The One Lamp Rule.** `lamp`는 '메시지 있음' 점과 '내가 쓴 메시지'(내 말풍선의 따뜻한 유리 `lamp-glass-*`, 꼬리 `lamp-tail`)에만 써. 강조·장식·경고에 쓰지 않아.

**The No Paint on Sky Rule.** `sky`는 장면 쪽 색이라 UI 면에 직접 칠하지 않아. 판은 늘 유리나 반투명 판이야.

## Typography

**글꼴:** Pretendard 하나(`--font-ui`, `src/ds/fonts/PretendardVariable.woff2`). 위계는 크기와 굵기로만: 사람이 쓴 글 Medium(500), 시스템 문구 Regular(400), 제목 SemiBold(600) 이상. 단계는 frontmatter `typography`와 `src/ds/tokens.css` 끝의 글자 클래스, Figma 텍스트 스타일 `Village/*`가 같아.

랜딩 헤드라인은 실제로 `clamp(var(--ob-display-min), min(7vw, 눈사람 높이 × var(--ob-display-ratio)), var(--ob-display-max))`야(`src/pages/page.css`).

데스크톱 도크(`#tools`)만 도구 버튼을 80×60, 라벨 12px로 크게 써(`src/style.css`). 좁은 화면은 기본값(64×48, 11px). 화면 UI 글자는 11px 아래로 내려가지 않아.

온보딩 단계: 헤드라인(`ob-display`, 휴대폰은 `ob-display-phone` 3.5rem), 카드 제목(`ob-title`), 버튼(`ob-button`), 소셜 타일 이름(`ob-tile` 1rem).

### Named Rules
**The One Face Rule.** 마을 안 글자는 Pretendard 하나. 폼 요소도 UA 글꼴 대신 이 글꼴을 물려받아. 예외는 온보딩(랜딩·로그인·닉네임)의 헤드라인·카드 제목·버튼·타일 이름과, 눈사람 카드의 제목('내 눈사람 카드')뿐이고, 흰 알약 버튼(`.sv-button`)도 어디서나 산토끼체야, HS산토끼체(`--font-display`, Figma `Onboarding/*`)를 써. 두 카드가 같은 유리를 쓰니 제목과 주 버튼의 목소리도 같아.

**The Keep-All Rule.** 한국어 글은 `word-break: keep-all`로 어절 단위로 줄을 바꾸고, 긴 문자열만 `overflow-wrap: anywhere`로 끊어.

## Layout

화면 가장자리 12px(`space-3`), 판과 판 사이 8px(`space-2`), 도크와 화면 아래 24px(`space-6`). 손가락으로 누르는 곳은 보이는 판이 작아도 히트 영역을 44px(`touch-min`)로 넓혀. 장면 라벨이 뜨지 않는 기본 상태에서는 화면 높이 30–70% 띠를 비워.

## Elevation & Depth

그림자는 검정이 아니라 밤 코발트(`rgba(10,20,72,…)`)로 드리워.

- `shadow-glass`: 유리 판(도크·트레이·말풍선·둥근 버튼). 반투명 판에는 쓰지 않아.
- `shadow-card`: 카드(눈사람 카드·온보딩 카드 공통).
- `shadow-chip-on`: 선택된 도구·장식의 1px 안쪽 선.
- `shadow-chat`, `shadow-lamp`, `shadow-button`: 채팅, 불빛 점, 흰 알약 버튼.
- 글자 그림자: 유리 판 `glass-text-shadow`, 반투명 판·이름표·캐릭터 이름 `label-text-shadow`, 카드 큰 글자 `card-text-shadow`, 카드 작은 글자 `small-text-shadow`. 장면 위 아이콘 버튼은 `icon-shadow`.
- 블러: `blur-flat` 2.4 < `blur-glass` 6 < `blur-tray`·`blur-tag` 8 < `blur-card` 12.

### Named Rules
**The One Card Glass Rule.** 카드는 유리 하나만 써: `card-fill-*`, `blur-card`(12px), `dim-card`(.68), `shadow-card`, 흰 테두리(`card-rim-*`). 블러가 약해 뒤 형태가 비치니까 카드 위 18px 미만 글자는 `small-text-shadow`로 받쳐.

**The Cobalt Shadow Rule.** 그림자·글자 그림자는 밤 코발트로. 흰 빛 그림자는 온보딩 헤드라인·카드 글자(`ob-text-shadow`, `ob-card-text-shadow`)와 흰 알약 버튼(`shadow-button`)에만.

## Motion

기본 이징은 `--snv-ease-out`(빠르게 시작해 부드럽게 멈춤). 장면 라벨이 다가갈 때 톡 올라오는 등장 한 번에만 살짝 넘치는 `--snv-ease-pop`을 써. 움직임 줄이기 설정에서는 둘 다 끄고 바로 보여줘.

## Shapes

기본은 알약(`radius-pill`): 도크, 트레이, 색상 박스, 이름표, 버튼, 칩. 각진 판은 말풍선(`radius-bubble` 18)과 카드(`radius-card` 36, 모바일 시트는 위쪽 `radius-sheet` 30)뿐. 입력 칸·채팅 `radius-field` 14, 키 칩 `radius-key` 6, 로그인 타일 `radius-tile` 16, 모바일 키 안내 `radius-guide` 18.

## Components

부품별 규칙은 `design-system/components/<부품>/README.md`, 생김새는 Figma Components 페이지가 기준이야.

- **위 띠:** TitlePanel, PeoplePanel(+ 아이콘 버튼)
- **아래 도크:** KeyGuide, Toolbar, DecoTray(+ 색상 박스), 채팅 입력
- **터치:** RoundButton(던지기·굴리기)
- **장면 라벨:** NameTag(+ 카드 쓰기 힌트), SpeechBubble, PlayerName(+ 채팅)
- **카드:** CardDialog
- **버튼:** Button(흰 알약 버튼 하나: 눈사람 카드 저장하기, 랜딩 시작, 닉네임 확인)
- **온보딩:** Onboarding(로그인 타일, 로그인·닉네임 카드)

## Do's and Don'ts

### Do:
- **Do** 색·간격·반경·그림자를 `src/ds/tokens.css` 토큰으로 써. 새 값이 필요하면 토큰을 먼저 만들고 Figma 변수도 같은 이름으로 추가해.
- **Do** 새 부품은 반투명 판으로 시작하고, 꼭 필요할 때만 유리로 올려.
- **Do** '내 것'은 `chip-fill-me`(나 칩·내 이름)와 `lamp`(내 메시지)로만 표시해.
- **Do** UI 문구는 다정한 반말로 짧게 써.

### Don't:
- **Don't** `lamp`를 일반 강조, 경고, 장식에 쓰지 않아.
- **Don't** 장식 색이나 브랜드 색에 상태 의미를 싣지 않아.
- **Don't** 카드마다 유리 값을 따로 덮어쓰지 않아. 카드 유리는 하나야.
- **Don't** 검정 그림자, 네온, 빛나는 버튼, 블루-퍼플 그라데이션, 이모지를 쓰지 않아.
- **Don't** 위 예외 밖(도크, 위 띠, 이름표, 말풍선, 입력 글자)에 HS산토끼체를 쓰지 않아.
