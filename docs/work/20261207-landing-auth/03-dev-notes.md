# 랜딩 페이지와 로그인·회원가입 — 개발 노트

## 요청
로그인/회원가입 화면과 랜딩 페이지 만들기 (2026-12-07)

## 결정 (사용자)
- 인증: Google + 이메일·비밀번호. 가입할 때 이름을 받는다
- 구조: 페이지 분리. `/` 랜딩, `/login/` 로그인·회원가입, `/village/` 마을
- 노출: 로그인 안 한 사람만 랜딩을 본다. 로그인한 사람은 `/`·`/login/`에서 `/village/`로 넘어간다
- 혼자 모드(키 없음): 랜딩은 "마을 들어가기"만, `/login/`은 "로그인이 필요 없어요" 안내

## 바꾼 것
- `vite.config.ts`: 진입점 셋. artifact 모드는 마을 하나만 묶고 `public/`을 빼서 결과가 `dist/village/index.html`로 바뀌었다
- `index.html` → `village/index.html`로 옮김. 새 `index.html`(랜딩), `login/index.html`
- `src/backend/auth-client.ts`(새): Supabase 클라이언트와 Google·이메일 로그인, 가입, 로그아웃, 오류 문구 한국어 변환. 랜딩·로그인 페이지가 Three.js 없이 쓴다
- `src/backend/supabase.ts`: 클라이언트를 `auth-client.ts`에서 가져온다. 로그아웃(`SIGNED_OUT`)하면 랜딩으로, 그 밖에 uid가 바뀌면 지금처럼 새로 고친다
- `src/landing/main.tsx`, `src/login/main.tsx`, `src/pages/{Scene.tsx,page.css}`(새)
- 마을: `#signin` 칩은 `/login/`으로 이동(문구 "로그인"), 로그인한 사람에게 로그아웃 아이콘(`#btn-signout`) 추가
- `src/ds/tokens.css`: 랜딩용 토큰 `--space-8` `--space-12` `--display-size` `--lead-size` `--lead-line` `--scrim-landing`
- 배경: 지금 마을을 화면 UI 없이 밤(`?time=21`)에 찍은 정지 그림 `public/landing/scene-{desktop,mobile}.jpg`
- `supabase/schema.sql`: 설정 안내만 고쳤다(이메일 공급자, Redirect URL에 `/village/`). `handle_new_user`는 이미 `name` 메타데이터를 읽는다
- E2E: `openApp()` 경로 `/village/`, 새 `tests/e2e/landing.spec.ts`

## 확인한 것
- `npm run build`, `npm run build:artifact` 통과
- E2E 데스크톱·모바일: 32개 통과. 모바일 2개(`panels` 사용법, `ownership` 카드 열기)가 전체 실행 중 시간 초과로 실패했고, 따로 돌리면 통과(`ownership`은 단독 3회 모두 통과, `master`에서도 단독 통과). 소프트웨어 WebGL 부하로 흔들리는 것으로 판단
- 가짜 Supabase 주소로 띄운 공유 모드에서 폼: 빈 제출, 짧은 비밀번호, 서버 오류 문구, 화살표로 탭 이동, `?mode=signup`, 마을 `#signin` → `/login/`

## 손으로 확인할 것 (실제 Supabase 필요)
1. Supabase 콘솔에서 Email 공급자를 켜고 Redirect URL에 `/village/` 경로를 넣는다
2. 이메일 가입 → (메일 인증) → 마을에서 이름표에 가입 때 쓴 이름
3. 이메일·Google 로그인 → `/village/` 도착
4. 로그인한 채 `/` 접속 → `/village/`로 이동
5. 로그아웃 아이콘 → `/` 랜딩
6. 로그아웃 상태로 `/village/` → 읽기 전용, 위 띠에 "로그인"
