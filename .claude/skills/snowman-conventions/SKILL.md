---
name: snowman-conventions
description: 눈사람 마을 코드베이스의 공통 지식. 모듈 구조, 런타임(db/room/user) 추상화, 소유권 규칙, 혼자/공유 모드, 디자인 토큰, 단축키 목록을 담고 있다. 이 저장소에서 기획, 디자인, 구현, 리뷰를 할 때 쓴다.
user-invocable: false
---

# 눈사람 마을 공통 지식

전체 구조와 명령어는 저장소 루트 `CLAUDE.md`에 있다. 여기에는 판단할 때 놓치기 쉬운 것만 적는다.

## 런타임과 모드
- `net.ts`의 `boot()`는 `window.claude`(artifact 런타임)가 있으면 그것을, 없으면 `backend/supabase.ts`의 `supabaseRuntime()`을 쓴다. 둘 다 없으면 **혼자 모드**다(`local.ts`, localStorage 키 `snowman-village-v1`)
- 공유 모드에서 로그인하지 않으면 `state.uid`가 null이고 **보기 전용**이다. 새 기능은 이 세 상태(혼자 / 공유+로그인 / 공유+보기 전용)를 모두 생각해야 한다
- 실시간 위치, 굴리기, 말하기는 broadcast로, 접속자 목록은 presence로 보낸다(`sendPresence`). 원격 값은 `colorOf`, `slice(0, 64)`, `typeof` 검사처럼 반드시 검증한다

## 소유권
- 저장은 사람마다 문서 하나(`village/<uid>` = `{ items: { pieceId: ItemData } }`)이고, RLS가 자기 행만 쓰게 막는다(`supabase/schema.sql`)
- 클라이언트에서는 `persist.ts`의 `canEdit(d)`로 확인한다. 남의 조각을 바꾸는 UI를 만들지 않는다
- 접속 전에 만든 조각은 `local-` 임시 id를 갖고 있다가 로그인하면 내 것으로 넘어간다

## 데이터 모델
`state.ts`의 `ItemData`: `kind`(ball|stone|stick|carrot|button|hat|bucket|scarf), 위치 x/y/z, ball이면 `r`, 장식이면 `on`(붙은 눈덩이 id)과 법선, 맨 아래 눈덩이에는 `name`/`msg`. 필드를 추가하면 저장 크기 제약(`23514` → quota_exceeded)과 예전 데이터 호환을 같이 생각한다.

## 이미 쓰고 있는 입력
- 키보드: 방향키 이동, Shift 달리기, Q(누른 채) 굴리기, W 들기/내려놓기, E 이름표, G 광장 목록, M 소리, P 사진, Enter 말하기, Esc 닫기. 한글 자판 대응(ㅂ, ㄷ 등)을 같이 처리한다
- 포인터: 왼쪽 탭/드래그, 오른쪽·가운데·Shift 드래그는 회전, 두 손가락은 핀치

## UI와 디자인
- 화면 UI 마크업은 Preact 컴포넌트(`src/ui/`)에 있고 `index.html`의 `#app`에 마운트된다: `#topbar`(#title, #plazas, #keys, #people), `#dock`(#chat, #toast, #keys, #colors, #tray, #tools), `#btn-roll`, 카드는 `#card-root` 안의 `#snowcard`. 면은 `.sv-glass`(유리)와 `.sv-flat`(반투명) 두 가지
- 상태는 `src/ui/signals.ts`의 signal로 흐른다. 게임 모듈은 `ui.ts`의 `setTool`·`toast`·`updateCount` 등을 부른다. 장면 라벨(`#labels`)과 채팅 입력은 직접 조작으로 둔다
- 토큰은 `src/ds/tokens.css`에 있고, 주석에 쓰임새와 대비 규칙이 적혀 있다. 글꼴은 Pretendard 하나다(예외: 온보딩 타이틀·버튼과 눈사람 카드의 제목, 흰 알약 버튼 `.sv-button`은 HS산토끼체 `--font-display`). 값은 이 파일 하나에만 있고, 부품 규칙 문서는 `design-system/`, 기준 디자인은 Figma 「눈사람 마을 · 디자인 시스템」
- 문구는 한국어로 짧고 다정하게 쓴다(예: "다른 사람이 만든 눈사람은 꾸밀 수 없어요.")

## 성능
- 매 프레임 도는 `update*` 함수에서는 객체를 새로 만들지 않는다. 모듈 수준 벡터를 재사용한다
- 측정용 스위치는 `?off=grain,glow,bulbs,halos,stars,snow,shadows,trees,prints`와 `?pr=`이다(`debug.ts`)
