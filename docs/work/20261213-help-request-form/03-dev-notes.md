# 개발 노트: 의견 보내기 카드

기준: 01-plan.md(개정 5), 02-design.md(개정 3). 커밋하지 않았다. **DB에는 접속하지도 적용하지도 않았다.** 병합·배포 전에 아래 "DB 적용"을 사람이 실행해야 한다.

## 변경 파일
- `supabase/schema.sql`: feedback 블록(테이블, RLS, 트리거, 인덱스)과 끝의 적용 안내 4번
- `src/backend/feedback-client.ts` (새 파일): 다듬기, `.select()` 없는 insert, 오류 매핑
- `src/feedback.ts` (새 파일): 가능 여부 판정, 열기/닫기, 초안, 보내기, 캡처 단계 키 처리
- `src/ui/FeedbackDialog.tsx` (새 파일): 보내기 화면과 로그인 안내 화면
- `src/ui/signals.ts`: `feedbackAvail` `feedbackOpen` `feedbackKind` `feedbackSending` `feedbackError`
- `src/ui/TopBar.tsx`: `#btn-feedback`을 `#hud-icons` 맨 앞에, `#btn-help`를 `#hud-left`로 옮김(판이 보이면 숨김, 누르면 `#c`에 초점)
- `src/ui/KeyGuide.tsx`: 폰 걷기 안내 판을 탭하면 접힘
- `src/ui.ts`: `openFeedback` 연결(`onOpenFeedback`으로 등록해 순환 import를 피함)
- `src/main.ts`: boot 뒤에 `initFeedback()`
- `src/card.ts`: 의견 카드가 열린 동안 눈사람 카드가 열리지 않게 가드 한 줄
- `src/debug.ts`: `?fb=ok|fail|rate` (개발 서버 전용)
- `src/ds/glass.css`, `src/style.css`, `src/ui/Icon.tsx`: 부품 상태, 배치, `letter` 아이콘
- `design-system/`: `components/FeedbackDialog/README.md`(새 문서), `components/KeyGuide/README.md`, `README.md`(화면 구성), `icons/letter.svg`
- `tests/e2e/feedback.spec.ts`(새 파일), `fixtures.ts`(`openApp`에 쿼리 인자), `layout.spec.ts`·`panels.spec.ts`(폰의 ? 위치 변경 반영)

## 스펙과 달라진 점
- 연락처 칸 Enter와 칩 방향키는 요소의 `onKeyDown`이 아니라 window 캡처 처리기 안에서 처리한다. 캡처 단계에서 전파를 멈추면 이벤트가 요소까지 오지 않는다. 동작은 스펙과 같다.
- `autocorrect="off"`는 마크업 속성 대신 `setAttribute`로 넣는다. Preact가 불리언 프로퍼티에 문자열을 넣으면 `on`이 된다.
- `device`는 `coarse` 또는 `narrow`면 `phone`, 아니면 `desktop`이다(기획은 두 signal의 조합 방식을 정하지 않았다).
- 카드를 닫으면 알림 줄을 비운다(다시 열었을 때 지난 오류가 남지 않게).
- 혼자 모드·artifact에서는 `#feedback-root` 자체를 만들지 않는다.

## 알아 둘 것 (고치지 않음)
- 320 폭 로그인 상태의 진입점 가림(QA F-1)은 아래 "수정 1회차"와 "수정 2회차"에서 고쳤다.
- SQL의 `btrim`은 공백 문자만 자른다. 앱은 `trim()`을 먼저 하지만, API로 직접 넣으면 줄바꿈만 있는 글이 통과한다. 승인된 SQL을 그대로 넣었다.
- 횟수 제한 트리거는 동시 요청에 잠금이 없어, 한꺼번에 보낸 요청 여러 개가 함께 통과할 수 있다. 막으려면 함수에서 `new.uid`를 정한 뒤 `perform pg_advisory_xact_lock(hashtext(new.uid::text));` 한 줄을 넣으면 된다(승인 범위 밖이라 넣지 않음).
- 카드에 보관·이용 안내가 없으므로, 개인정보 처리방침에 수집 항목(의견 내용, 연락처(선택), 광장, 기기 종류, 보낸 시각), 목적, 보관 기간, 삭제 요청 방법을 적어야 한다.
- 분석 이벤트는 넣지 않았다(시트 수정 없음).

## QA가 확인할 것
개발 서버 혼자 모드에서 `/village/?fb=ok`(`fail`, `rate`)로 연다.
- AC-1: 1280에서 `#hud-icons`의 첫 자식 `#btn-feedback`. 툴팁·aria-label "의견 보내기", `aria-haspopup="dialog"`
- AC-2: 390 터치. 도착 직후 `#btn-help` 숨김, `#keys`가 제목 아래. `#keys` 탭 또는 드래그 걷기 뒤 `#btn-help` 표시. ? 탭하면 판이 열리고 초점 `#c`. 지우기 안내는 탭해도 그대로, 꾸미기 중에는 ? 표시
- AC-3, 4: `#btn-feedback` 클릭. 칩·라벨·0/1000, `.sv-fine` 없음, 칩과 공백 아닌 글이 있어야 `.fb-send`의 `aria-disabled="false"`
- AC-5: `#fb-contact`에 120자 붙여 넣기(100자), Enter(안 보내짐)
- AC-6: Tab/Shift+Tab, 칩에서 방향키, Esc, ✕, 막 클릭(열고 0.5초 뒤) 후 `document.activeElement.id === 'c'`
- AC-7: 두 칸에서 `qwe34mpgf`와 방향키. 캐릭터·도구·소리·광장 목록이 그대로
- AC-8: 한글 입력기로 마지막 글자를 조합 중인 채 "보내기" 클릭. Network 탭의 `body`에 마지막 글자 확인(`?fb`는 요청을 보내지 않으므로 실제 DB 필요)
- AC-9~11: `?fb=ok`에서 연락처 유무별 토스트, 다시 열면 비어 있음. 닫았다 열면 초안 유지. 1100자 붙여 넣으면 1000/1000
- AC-12, 13: `?fb=fail`, `?fb=rate`의 `#fb-error` 문구. 하루 10건 문구는 실제 DB에서만 확인
- AC-14: 공유 모드 로그아웃 상태에서 `#btn-feedback` → "로그인" 버튼만, 누르면 `/login/`
- AC-15: `?fb` 없는 혼자 모드와 `npm run build:artifact` 결과에 `#btn-feedback` 없음
- AC-16: `#snowcard`나 `#guide-root`가 열려 있으면 진입점은 `inert`
- AC-17, 18: DB 적용 뒤 실제 프로젝트에서 확인
- AC-19: 토스트·콘솔·websocket 프레임에 연락처 없음

개발 중에 가짜 Supabase 주소와 가로챈 응답으로 확인한 것(실제 DB 아님): insert가 `POST /rest/v1/feedback`이고 `select` 매개변수와 `return=representation`이 없음, 본문은 `kind/body/contact/device/plaza`뿐이며 앞뒤·연속 공백 정리와 빈 연락처 `null`, 조합 중인 마지막 글자 포함, 로그아웃 상태 로그인 안내와 `/login/` 이동, `too_soon`·`daily_limit`·401·42501·500·네트워크 끊김의 문구와 글 유지, 콘솔·websocket에 연락처 없음.

## DB 적용 (01-plan "저장 설계"에서 그대로 옮김)

### 실제 DB 적용 절차 (누가, 무엇을)
1. **개발자(에이전트)**: `supabase/schema.sql`에 위 블록을 추가하고, 파일 끝 "after running this file" 안내에 "4. 기존 프로젝트에는 feedback 블록만 SQL editor에서 실행" 한 줄을 더한다. 에이전트는 DB 접속 정보가 없고 `.env.local`도 읽지 않으므로 실행하지 않는다.
2. **Supabase 프로젝트 관리자(사용자)**: 기능을 master에 병합하고 배포하기 **전에** Supabase 대시보드 → SQL Editor에서 `-- ---------- feedback ----------` 블록만 붙여 넣어 실행한다.
3. **같은 사람, 확인**: SQL editor에서 다음을 실행한다.
   - `select relrowsecurity from pg_class where relname = 'feedback';` → `true`
   - `select policyname, cmd from pg_policies where tablename = 'feedback';` → insert 정책 하나
   - 로그인한 브라우저의 마을에서 연락처를 넣어 한 건 보낸 뒤 `select * from feedback order by id desc limit 1;`로 `contact`까지 확인한다. 같은 브라우저 콘솔의 select는 권한 오류(`42501`)가 나는 것이 정상이다(AC-18).
4. **배포**: 프런트를 배포한다. 순서가 뒤바뀌어 테이블이 없는 상태로 배포되더라도 전송만 실패하고(AC-12 문구) 마을은 그대로 돈다.
5. **되돌리기**: 기능을 빼야 하면 `drop table public.feedback cascade; drop function public.feedback_guard();`. 프런트를 먼저 되돌린 뒤 실행한다.

### 운영자가 읽고 정리하는 방법
- Supabase 대시보드 → Table Editor → `feedback`. 대시보드는 관리자 권한이라 RLS와 관계없이 보인다.
- 이름과 함께 볼 때는 SQL editor에서 실행한다(뷰로 저장하지 않는다).
  ```sql
  -- 최근 글
  select f.id, f.created_at, f.kind, p.name, f.plaza, f.device, f.body, f.contact, f.replied_at
  from public.feedback f left join public.profiles p on p.id = f.uid
  order by f.created_at desc limit 100;

  -- 답장을 기다리는 글
  select id, created_at, kind, body, contact
  from public.feedback
  where contact is not null and replied_at is null
  order by created_at;
  ```
- **답장 후 연락처 지우기**: 운영자가 앱 밖(메일·카카오톡 등)에서 답장한 뒤 바로 실행한다.
  ```sql
  update public.feedback set contact = null, replied_at = now() where id = <id>;
  ```
- **1년 보관 후 삭제**: 분기마다 사람이 실행한다(자동화는 범위 밖).
  ```sql
  delete from public.feedback where created_at < now() - interval '1 year';
  ```
- **삭제 요청**: 사용자가 "내 의견 지워줘"라고 의견 카드나 답장으로 요청하면, 그 사람의 uid로 지운다.
  ```sql
  delete from public.feedback where uid = '<uid>';
  ```
  회원 탈퇴는 cascade로 자동 삭제된다.
- 새 글 알림은 범위 밖이다. 필요해지면 Database Webhook으로 슬랙이나 메일을 붙인다. 그때도 알림에 연락처는 넣지 않는다.

## build 결과
`npm run build` 통과, `npm run build:artifact` 통과.
```
dist/assets/Icon-DpSJzwkd.js                      19.59 kB │ gzip:   8.63 kB
dist/assets/village-jGEP_5xU.js                  121.02 kB │ gzip:  48.59 kB
dist/assets/snowman-parts-BS9uFAne.js            631.45 kB │ gzip: 164.91 kB
✓ built in 841ms
```

`npm run test:e2e`: 81 passed, 31 skipped (28.6분). 첫 실행에서는 14개가 실패했다. 13개는 의견 카드 테스트가 소프트웨어 WebGL(한 프레임 약 0.5초, 카드를 열지 않아도 같음)에서 60초를 넘기거나 0.3초짜리 "보내는 중" 상태를 놓친 것이라 `test.slow()`와 페이지 안 확인으로 고쳤다. 1개(`ownership.spec.ts` 폰, 눈덩이 클릭)는 단독 실행과 두 번째 전체 실행에서 통과했다(부하에 따른 불안정으로 보임).

## 수정 1회차 (QA F-1, 2026-12-14)

사용자 결정: 폭 360px 이하에서만 제목 패널의 "눈사람 N"을 숨기고 아이콘은 모두 남긴다.

### 변경 파일
- `src/style.css`: 기존 `@media (max-width:360px)`에 `.sv-title .meta{display:none}`. `#count`는 DOM에 남는다
- `tests/e2e/feedback.spec.ts`: 폰 320·360, 광장 5곳에서 겹침 없음·가운데 탭으로 카드 열림. 혼자 모드에는 로그아웃 버튼이 없어 네 번째 아이콘을 복제해 넣는다
- `02-design.md`(개정 4), `design-system/components/TitlePanel/README.md`
- `01-plan.md` AC-18과 적용 절차 3, 이 노트의 확인 절차: 콘솔의 select는 "0행"이 아니라 권한 오류(`42501`)가 정상(SQL은 그대로)

### 실측 (가짜 Supabase 주소와 가로챈 응답, 광장을 실제로 옮겨 가며)
`gap` = `#btn-feedback` 왼쪽 끝 − `#title` 오른쪽 끝(px). 음수면 겹침.

| 폭 · 상태 | 눈꽃·별빛·토끼 gap | 삼나무·고드름 gap | 가운데 탭으로 카드 |
|---|---|---|---|
| 320 로그인 | 15.5 | 5.1 | 5곳 모두 열림 |
| 320 비로그인 | 61.5 | 51.1 | 5곳 모두 열림 |
| 360 로그인 | 55.5 | 45.1 | 5곳 모두 열림 |
| 360 비로그인 | 101.5 | 91.1 | 5곳 모두 열림 |

### 남은 겹침 (범위 밖, 고치지 않음)
361px부터는 핀 아이콘과 "눈사람 0"이 다시 보여, 로그인 상태에서 겹친다. 비로그인은 겹치지 않는다.

| 폭 · 로그인 | 광장 | gap | 가운데 탭 |
|---|---|---|---|
| 361 | 눈꽃 | -17.6 | 열림 |
| 361 | 삼나무 | -27.9 | **안 열림** |
| 375 | 눈꽃 | -3.6 | 열림 |
| 375 | 삼나무 | -13.9 | 열림 |

계산상(실측 아님) 삼나무·고드름 광장은 366px까지 가운데가 막히고 388px까지 겹친다. 눈사람 수가 두세 자리가 되면 범위가 더 넓어질 수 있다. 360px 기준을 올리면 풀리지만 사용자 결정이 필요하다.

### QA가 확인할 것
- F-1: 320·360 터치, 로그인. `#title .meta` 숨김, `#count` 존재, `#btn-feedback` 가운데 탭 → `#feedback` 표시
- 390: `#title .meta`가 그대로 보임

### build 결과
`npm run build` 통과. `npx playwright test feedback layout panels`: 42 passed, 16 skipped (19.9분). 전체 E2E는 이번 회차에 다시 돌리지 않았다.

## 수정 2회차 (2026-12-14)

사용자 결정: "눈사람 N" 숨김을 폭 389px 이하로 넓힌다. 390px 이상은 그대로 보인다. 1회차의 "남은 겹침" 표는 이 회차로 해소됐다.

### 변경 파일
- `src/style.css`: `.sv-title .meta{display:none}`을 새 `@media (max-width:389px)`로 옮김. 360 블록의 다른 규칙(간격, 핀 아이콘)은 그대로. `#count`는 DOM에 남는다
- `tests/e2e/feedback.spec.ts`: 폭 320·360·361·375·389를 폭마다 테스트 하나로
- `02-design.md`(개정 4), `design-system/components/TitlePanel/README.md`

### 실측 (로그인, 가짜 Supabase 주소와 가로챈 응답, 광장을 실제로 옮겨 가며)
`gap` = `#btn-feedback` 왼쪽 끝 − `#title` 오른쪽 끝(px). 음수면 겹침.

| 폭 | `.meta` | 눈꽃·별빛·토끼 gap | 삼나무·고드름 gap | 가운데 탭으로 카드 |
|---|---|---|---|---|
| 361 | 숨김 | 32.5 | 22.1 | 5곳 모두 열림 |
| 375 | 숨김 | 46.5 | 36.1 | 5곳 모두 열림 |
| 389 | 숨김 | 60.5 | 50.1 | 5곳 모두 열림 |
| 390 | 보임 | 11.4 | 1.1 | 5곳 모두 열림 |

320·360의 값은 1회차 표와 같다(360 블록을 바꾸지 않았다).

### 390 로그인, 눈사람 수가 두세 자리일 때 (수치만, 고치지 않음)
`#count` 글자를 바꿔 배치만 쟀다.

| 광장 | 12 | 128 |
|---|---|---|
| 눈꽃·별빛·토끼 | 6.4 | -1.3 |
| 삼나무·고드름 | -4.0 | -11.7 |

모든 경우에 버튼 가운데 탭으로 카드가 열렸다. 390보다 조금 넓은 폭(약 402px 아래)도 긴 광장 이름과 세 자리 수에서는 겹칠 것으로 계산된다(실측 아님).

### QA가 확인할 것
- 320·360·361·375·389 터치, 로그인: `#title .meta` 숨김, `#count` 존재, `#btn-feedback` 가운데 탭 → `#feedback`
- 390: `#title .meta`가 보임

### build와 E2E 결과
- `npm run build` 통과
- `npx playwright test feedback layout panels`: 첫 실행 42 passed, 4 failed, 20 skipped (35.0분). 실패 4개는 모두 폰 프로젝트의 시간 초과(`feedback.spec.ts` Tab 테스트 1개, `panels.spec.ts` 사용법 판 3개)였다. 그때 같은 기계에서 다른 작업 트리의 E2E와 부하 테스트가 함께 돌아 load average가 35–40이었다
- 실패한 4개만 `--last-failed --workers=1`로 다시 실행: 4 passed (4.3분). 코드와 테스트는 그 사이에 바꾸지 않았다. 한 번의 실행으로 전부 통과한 결과는 이 회차에 없다
- 전체 `npm run test:e2e`는 다시 돌리지 않았다
