# 의견 보내기 카드 (개발자에게 보내는 앱 안 입력 카드)

> 개정 5 (2026-12-13)
> - 개정 2: 사용자 피드백 "구글 폼 대신 앱안 입력카드. 문제도 받는데 개선사항등 개발자에게 하고싶은 말도 받고 싶음."에 따라 외부 폼 링크 안을 버리고, 앱 안 카드와 Supabase 저장을 본안으로 했다.
> - 개정 3: 사용자 결정을 반영했다. (1) 로그인한 사람만 보낸다. (2) 답장할 수 있게 연락처 칸을 선택 입력으로 추가하고 저장한다.
> - 개정 4: 디자인 승인 게이트(2)의 사용자 피드백을 반영했다. (1) 칩 위에 보이는 라벨을 두지 않는다. (2) 폰에서 사용법(?) 버튼을 광장 제목 패널 아래로 옮기고, 원래 ? 자리에 의견 보내기 아이콘을 둔다. 사용법 판 안의 의견 줄은 없앤다. (3) 카드 아래 안내 문구를 지운다.
> - 개정 5: 사용자 피드백 "물음표 아이콘은 설명이 나오면 안나오게해줘"를 반영했다. 폰에서 사용법 판이 보이는 동안 ?를 숨기고, 판은 지금처럼 제목 바로 아래에 붙는다. ?는 판이 접혔을 때만 제목 아래에 나타난다. ?가 하던 수동 닫기는 판을 탭해서 접는 것으로 대신한다. 자세한 내용은 `02-design.md`(개정 3)에 있다.

## 배경과 목표
지금은 마을에서 문제가 생겨도, 바라는 점이 있어도 개발자에게 전할 길이 없다. 사용자는 그냥 떠나고, 우리는 무슨 일이 있었는지 모른다.

목표
- 마을 안에서 버튼 하나로 카드를 열고, 종류(불편한 점 / 바라는 점 / 하고 싶은 말)를 고른 뒤 글을 써서 보낸다.
- 답장을 받고 싶은 사람은 연락처를 **선택으로** 적는다. 적지 않아도 보낼 수 있다.
- 보낸 글과 연락처는 Supabase 테이블에 쌓이고 개발자(운영자)만 읽는다. 보낸 사람도, 다른 사람도 앱에서 읽을 수 없다.
- 장난 글이나 연타로 테이블이 넘치지 않게 서버에서 막는다.
- 연락처는 답장에만 쓴다. 답장을 마치면 지우고, 글은 1년 동안만 보관한다.

이름: 버튼과 카드 이름은 세 종류를 아우르는 **"의견 보내기"**다. 종류 칩 문구는 "불편한 점"(문제 신고), "바라는 점"(개선 제안), "하고 싶은 말"(개발자에게 하고 싶은 말)이다.

## 사용자 스토리
- 마을 사람으로서, 눈사람이 저장되지 않을 때 마을을 떠나지 않고 무슨 일이 있었는지 적어 보내고 싶다.
- 마을 사람으로서, "이런 장식이 있으면 좋겠어" 같은 바람이나 고맙다는 말을 개발자에게 전하고 싶다.
- 답장을 기다리는 사람으로서, 내가 고른 연락처(이메일이나 카카오톡 ID)를 남겨 해결됐는지 듣고 싶다. 답장이 필요 없으면 비워 두고 싶다.
- 폰으로 노는 사람으로서, 위 띠에서 바로 의견 보내기를 찾고 싶다.
- 보는 것만 하는 방문자로서, 버튼을 누르면 로그인해야 보낼 수 있다는 걸 바로 알고 싶다.
- 운영자로서, 들어온 글을 종류별·최신순으로 보고, 어느 광장·기기에서 쓴 글인지, 답장할 연락처가 있는지 알고 싶다.

## 범위 / 범위 밖
범위
- 마을(`/village/`) 진입점. 데스크톱과 폰 모두 위 띠 아이콘 줄(`#hud-icons`) 맨 앞의 아이콘 버튼 하나다. 폰에서는 그 자리에 있던 사용법(?) 버튼을 제목 패널 아래로 옮기고, 사용법 판이 보이는 동안에는 숨긴다.
- 의견 카드(새 Preact 컴포넌트). `CardDialog`와 같은 카드 유리를 쓰고, 데스크톱은 가운데 모달, 폰은 아래 시트로 띄운다. 종류 칩 3개, 글 칸, 연락처 칸(선택), 보내기 버튼이 들어간다.
- Supabase 테이블 `public.feedback`(연락처 열 포함), RLS, 보내는 횟수 제한·다듬기 트리거, `supabase/schema.sql` 블록, 실제 DB 적용 절차, 운영자 조회·답장 후 정리·삭제 쿼리.
- 개발 서버 전용 디버그 스위치 `?fb=`(혼자 모드 E2E용, 아래 참고).
- 새 아이콘 하나(`letter`).

범위 밖
- 로그인 카드(`/login/`)와 랜딩의 버튼. 로그인한 사람만 보내므로, 로그인 화면에 두면 누를 수 없는 버튼이 된다.
- 로그인 전 사람의 익명 전송(결정됨 1).
- 앱 안에서 답장을 보내거나 받는 기능. 운영자가 적힌 연락처로 앱 밖에서 직접 답한다.
- 보낸 글 목록 보기, 보낸 글 고치기.
- 연락처를 로그인 계정 이메일로 자동 채우기(결정됨 2의 원칙: 사용자가 직접 적은 것만 쓴다).
- 운영자용 관리 화면. 운영자는 Supabase 대시보드에서 읽는다.
- 첨부(스크린샷), 자동으로 붙이는 콘솔 로그.
- 분석 이벤트(`track()`)(위험 참고).
- 단축키. 남은 글자 키가 거의 없고 자주 쓰는 기능도 아니다.
- 서비스 개인정보 처리방침 문서 고치기(위험 참고, 따로 처리).

## 수용 기준
데스크톱 1280×800, 폰 390×844 터치 기준. "로그인 상태"는 공유 모드에서 로그인한 상태다. 혼자 모드 E2E에서는 `?fb=ok`, `?fb=fail`, `?fb=rate`로 로그인 상태와 서버 응답을 흉내 낸다(작업 분해 3).

진입점
- **AC-1** 데스크톱 로그인 상태에서 위 띠 아이콘 줄(`#hud-icons`)의 첫 자식으로 `#btn-feedback`이 보인다. 툴팁과 aria-label은 "의견 보내기"이고, `aria-haspopup="dialog"`가 있다.
- **AC-2** 폰 로그인 상태에서 `#btn-feedback`이 위 띠 첫 줄(`#hud-icons`) 맨 앞, 예전 `#btn-help` 자리에 보이고, 첫 줄 아이콘 수는 지금과 같다(로그인 4, 보기 전용 3). `#btn-help`는 `#hud-left` 안 제목 패널(`#title`)과 사용법 판(`#keys`) 사이에 있다. 사용법 판이 보이는 동안(도착 직후, 지우기 안내)에는 `#btn-help`가 숨어 있고, 판은 지금처럼 제목 바로 아래(간격 ≤ 16)에 붙는다. 걷기 시작하거나 걷기 안내 판을 탭해 판이 접히면, 그리고 꾸미기 중이면 `#btn-help`가 제목 아래에 보인다. `#btn-help`를 누르면 판이 다시 펼쳐지고 `#btn-help`는 숨으며 초점은 `#c`로 간다. `#keys .k`는 그대로 4개이고, 판 안에 의견 보내기 줄은 없다. 판과 `#btn-help`의 아래 끝은 화면 높이 30% 선 위에 있다.

카드
- **AC-3** 진입점을 누르면 의견 카드(`#feedback`, `role="dialog"`, `aria-modal="true"`)가 열린다. 데스크톱은 화면 가운데, 폰은 아래 시트다. 카드 안에는 위에서부터 다음이 보인다.
  - 제목 "의견 보내기"와 닫기 버튼
  - 종류 칩 3개("불편한 점" "바라는 점" "하고 싶은 말", `role="radiogroup"` `aria-label="의견 종류"`, 위에 보이는 라벨 없음, 처음에는 아무것도 고르지 않음)
  - 글 칸(`#fb-body`, 라벨 "내용", 0/1000 글자 수)
  - 연락처 칸(`#fb-contact`, 라벨 "답장 받을 연락처 (선택)", placeholder "이메일이나 카카오톡 ID", 한 줄)
  - "보내기" 버튼
  - 카드 아래쪽에 안내 문구(`.sv-fine`)는 없다.
- **AC-4** 종류를 고르지 않았거나 글이 공백뿐이면 "보내기"가 비활성이다(`aria-disabled="true"`, 초점은 받음). 연락처는 비어 있어도 "보내기"가 활성이다. 종류 칩을 누르면 그 칩만 선택 상태(`aria-checked="true"`)가 되고, 글 칸 placeholder가 종류에 맞게 바뀐다(고르기 전: "하고 싶은 이야기를 적어줘" / 불편한 점: "무엇을 하다가 어떤 일이 있었는지 적어줘" / 바라는 점: "있으면 좋겠는 걸 알려줘" / 하고 싶은 말: "개발자에게 하고 싶은 말을 적어줘").
- **AC-5** 연락처 칸은 계정 이메일 등으로 미리 채워져 있지 않다. 100자를 넘게 붙여 넣으면 100자에서 잘린다. 연락처 칸에서 Enter를 눌러도 카드가 보내지지 않는다(한글 조합 중 Enter 포함).
- **AC-6** 카드가 열리면 초점은 첫 종류 칩에 있다. Tab과 Shift+Tab은 카드 안에서만 돈다(칩 → 글 칸 → 연락처 칸 → 보내기 → 닫기). 칩 사이는 ←/→로도 옮긴다(라디오 그룹 관례). Esc나 닫기 버튼, 바깥 막(scrim)을 누르면 카드가 닫히고 초점은 캔버스(`#c`)로 돌아간다.
- **AC-7** 카드가 열린 동안 글 칸과 연락처 칸에 "qwe 3 4 m p g e" 같은 글자와 방향키를 쳐도 글자만 입력된다. 캐릭터가 걷거나 눈을 굴리지 않고, 도구·소리·사진·광장 목록·눈사람 카드·채팅이 열리지 않는다. 카드를 닫은 직후 방향키를 누르지 않았는데 캐릭터가 계속 걷지 않는다.
- **AC-8** 한글 입력기로 글 칸에 "눈사람이 저장이 안 돼"를 치고, 조합 중인 마지막 글자를 확정하지 않은 채 "보내기"를 눌러도 마지막 글자까지 보내진다. 글 칸에서 Enter는 줄바꿈만 하고 보내지 않는다.
- **AC-9** 종류와 글(연락처는 있든 없든)을 넣고 "보내기"를 누르면 버튼이 "보내는 중…"으로 바뀌고 비활성이 된다. 성공하면 카드가 닫히고 토스트가 보인다. 연락처를 적었으면 "보냈어! 적어 준 연락처로 답장할게.", 비웠으면 "보냈어! 고마워."다. 다시 열면 글 칸과 연락처 칸이 비어 있고 칩은 아무것도 선택되지 않은 상태다.
- **AC-10** 보내지 않고 닫았다가 다시 열면(같은 페이지 안), 고른 종류와 쓰던 글, 연락처가 그대로 남아 있다. 새로고침하거나 마을을 떠나면 사라진다(저장소에 남기지 않는다).
- **AC-11** 1000자를 넘게 붙여 넣으면 1000자에서 잘리고 글자 수가 1000/1000이다.

실패와 제한
- **AC-12** 서버가 실패하면(`?fb=fail`, 또는 실제로 네트워크를 끈 상태) 카드는 열린 채로 쓴 글과 연락처가 남아 있다. 버튼 위에 "지금은 보낼 수 없어. 잠시 뒤에 다시 해줘."(`role="alert"`)가 보이고, "보내기"를 다시 누를 수 있다.
- **AC-13** 1분 안에 두 번째로 보내면(`?fb=rate`, 또는 실제 DB에서 연달아 보냄) "조금 쉬었다가 다시 보내줘."가 보이고 글이 남는다. 하루 10건을 넘으면 "오늘은 더 보낼 수 없어. 내일 다시 보내줘."가 보인다.

모드
- **AC-14** 공유 모드 보기 전용(로그인 전)에서도 진입점은 보인다. 누르면 같은 카드 틀에 "로그인하면 개발자에게 의견을 보낼 수 있어." 문구와 "로그인" 버튼(`.sv-button`)만 보인다. 글 칸과 연락처 칸은 없다. "로그인"을 누르면 `/login/`으로 간다(기존 `signIn`).
- **AC-15** 혼자 모드(`?fb` 없이)와 artifact 빌드(`npm run build:artifact` 결과)에서는 `#btn-feedback`이 그려지지 않고 콘솔 에러도 없다. 폰의 `#btn-help`와 사용법 판은 이때도 AC-2의 규칙대로 움직인다.
- **AC-16** 눈사람 카드(`#snowcard`)나 첫 방문 안내(`#guide-root`)가 열려 있는 동안에는 진입점에 초점이나 클릭이 가지 않는다. 의견 카드가 열린 동안에는 그 둘도 열리지 않는다.

데이터와 보안 (QA는 Supabase 대시보드나 브라우저 콘솔에서 확인한다)
- **AC-17** 로그인 상태에서 보내면 `public.feedback`에 한 행이 생긴다. `uid`는 보낸 사람, `kind`는 `bug`/`idea`/`note` 중 하나, `body`는 앞뒤 공백을 자른 글, `plaza`와 `device`가 채워진다. 연락처를 적었으면 `contact`에 앞뒤 공백을 자르고 연속 공백·줄바꿈을 한 칸으로 줄인 값이 들어가고, 비웠거나 공백뿐이면 `null`이다.
- **AC-18** 로그인한 브라우저 콘솔에서 anon 키 클라이언트로 `select * from feedback`을 하면 권한 오류(`42501`, permission denied)가 난다(자기 글과 연락처도 안 보인다. `select`를 revoke했으므로 오류가 정상이다). `uid`에 다른 사람 id를 넣어 insert해도 행의 `uid`는 자기 id로 저장된다. 로그아웃 상태에서 insert하면 거부된다. 101자 연락처를 API로 직접 넣으면 거부된다.
- **AC-19** 연락처는 토스트, 장면 라벨, 콘솔 로그, presence·broadcast 어디에도 나오지 않는다.
- **AC-20** `npm run build`와 `npm run test:e2e`가 통과한다. 데스크톱 1280, 폰 390, 폰 320 폭에서 위 띠 요소끼리 겹침이 지금보다 늘지 않는다(폰에서 제목 아래에는 사용법 판과 `#btn-help` 중 하나만 보인다). 폰 390×844에서 가상 키보드 없이 카드 시트 전체(보내기 버튼 포함)가 화면 안에 들어온다.

## 모드별 동작
| 상태 | 진입점 | 카드 | 근거 |
|---|---|---|---|
| 공유 + 로그인 | 보임 | 쓰고 보낼 수 있음 | 본 기능 |
| 공유 + 보기 전용 (로그인 전) | 보임 | 로그인 안내와 "로그인" 버튼만 | 로그인한 사람만 보낸다(결정됨 1). 버튼을 숨기면 기능이 있는 줄도 모르므로, 보여 주고 로그인으로 이끈다 |
| 혼자 모드 (localStorage) | 숨김 | — | 보낼 서버가 없다. 혼자 모드는 개발·오프라인용이라 사용자에게 노출되지 않는다 |
| Supabase 장애·네트워크 끊김 | 보임 | 실패 문구, 글·연락처 유지, 다시 보내기 가능 (AC-12) | 글을 잃지 않는 게 가장 중요하다. 로컬 큐에 쌓았다가 나중에 보내는 기능은 만들지 않는다(중복 전송, 연락처를 기기에 남기는 부담) |
| artifact 런타임 (`window.claude`) | 숨김 | — | 이 런타임에는 Supabase 클라이언트가 없다. 런타임 `db`에 쓰면 다른 사람에게 읽힐 수 있다(연락처라면 더 위험하다) |
| 모바일 터치 | 위 띠 첫 줄 맨 앞(예전 ? 자리). ?는 판이 접혔을 때만 제목 아래에 | 아래 시트, 보내기 버튼 전체 폭 | 사용자 결정(개정 4·5). 첫 줄 아이콘 수가 늘지 않아 제목과 겹치지 않는다 |

판정 방법: 보낼 수 있는 환경은 `!window.claude?.use && !!supabase`(`src/backend/auth-client.ts`의 `supabase`)이다. 그 안에서 로그인 여부는 `state.uid`, 보기 전용 여부는 `isViewer()`(`src/persist.ts`)로 가른다.

소유권: 이 기능은 `village/<uid>` 문서와 `canEdit`에 손대지 않는다. 의견 행도 "자기 것만 쓴다"는 같은 원칙을 따른다. insert는 자기 uid로만 할 수 있고, 읽기는 누구도 못 한다.

## 저장 설계

### 테이블과 RLS (`supabase/schema.sql`에 블록 추가)
```sql
-- ---------- feedback ----------
-- 의견 보내기 카드. 로그인한 사람이 자기 이름으로 넣기만 하고, 앱에서는 아무도(본인도) 읽지 못한다.
-- contact는 선택 입력이고 답장에만 쓴다. 답장을 마치면 null로 지운다. 행은 1년 보관.
-- 운영자는 대시보드(Table Editor / SQL editor)에서 읽는다.
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  uid uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('bug', 'idea', 'note')),
  body text not null check (char_length(body) between 1 and 1000),
  contact text check (contact is null or char_length(contact) between 1 and 100),
  plaza text check (char_length(plaza) <= 32),
  device text check (device in ('desktop', 'phone')),
  replied_at timestamptz,             -- 운영자가 답장한 때 (앱은 쓰지 않음)
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;
revoke all on public.feedback from anon;
revoke select, update, delete on public.feedback from authenticated;

drop policy if exists "people can send feedback as themselves" on public.feedback;
create policy "people can send feedback as themselves"
  on public.feedback for insert to authenticated
  with check (uid = auth.uid());
-- select / update / delete 정책은 일부러 두지 않는다

-- 서버가 uid·시각을 정하고 글을 다듬으며, 연타와 도배를 막는다 (1분에 1건, 24시간에 10건)
create or replace function public.feedback_guard()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  new.uid := auth.uid();
  new.created_at := now();
  new.replied_at := null;
  new.body := btrim(new.body);
  new.contact := nullif(btrim(regexp_replace(coalesce(new.contact, ''), '\s+', ' ', 'g')), '');
  if new.uid is null then raise exception 'feedback_signin' using errcode = 'P0001'; end if;
  if exists (select 1 from public.feedback where uid = new.uid and created_at > now() - interval '1 minute') then
    raise exception 'feedback_too_soon' using errcode = 'P0001';
  end if;
  if (select count(*) from public.feedback where uid = new.uid and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'feedback_daily_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists feedback_guard on public.feedback;
create trigger feedback_guard
  before insert on public.feedback
  for each row execute procedure public.feedback_guard();

create index if not exists feedback_uid_created on public.feedback (uid, created_at desc);
-- realtime publication에는 넣지 않는다
```
핵심
- 트리거 함수는 `security definer`여야 한다. select 정책이 없어서 호출자 권한으로는 자기 글 수도 셀 수 없기 때문이다.
- 다듬기(`btrim`, 연락처 공백 줄이기, 빈 연락처 → `null`)는 트리거에서 하고, 길이 check 제약은 그 뒤에 검사된다(before 트리거가 check보다 먼저 돈다). 그래서 공백만 있는 글은 `body` check에서, 101자 연락처는 `contact` check에서 거부된다.
- 클라이언트가 `uid`, `created_at`, `replied_at`을 보내도 트리거가 덮어쓴다.
- 연락처 형식(이메일인지 등)은 검사하지 않는다. 이메일, 카카오톡 ID, 전화번호 등 사용자가 고른 방법을 그대로 받는다.
- 블록은 다시 실행해도 되게 `if not exists` / `drop ... if exists`로 썼다. 파일 위쪽 블록들의 `create policy`는 다시 실행하면 오류가 나므로, 운영 DB에는 이 블록만 실행한다.
- 회원 탈퇴(auth.users 삭제) 시 그 사람의 의견과 연락처도 함께 지워진다(`on delete cascade`).
- public 스키마에 뷰를 만들지 않는다. 뷰는 기본적으로 만든 사람 권한으로 돌아서 RLS를 우회하고 API로 노출된다.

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

### 클라이언트 전송
- `src/backend/feedback-client.ts` (새 파일): `sendFeedback({ kind, body, contact, plaza, device }): Promise<'ok' | 'too_soon' | 'daily_limit' | 'signin' | 'fail'>`. `auth-client.ts`의 `supabase`로 `from('feedback').insert(row)`를 호출한다. **`.select()`를 붙이지 않는다**(붙이면 select 정책이 없어 실패한다). `uid`, `created_at`, `replied_at`은 보내지 않는다.
  - 보내기 전 다듬기(서버 트리거와 같은 규칙을 한 번 더 적용):
    - `kind`는 세 값 중 하나인지 검사한다.
    - `body`는 `trim()` 후 1000자로 자른다.
    - `contact`는 `replace(/\s+/g, ' ').trim().slice(0, 100)`을 하고, 빈 문자열이면 보내지 않는다(`null`).
    - `plaza`는 `PLAZAS`에 있는 id일 때만 보낸다.
    - `device`는 `coarse`·`narrow` signal로 `phone`/`desktop`을 정한다.
  - 오류 매핑: 메시지에 `feedback_too_soon`이 있으면 `too_soon`, `feedback_daily_limit`이면 `daily_limit`, `feedback_signin`이나 401/42501이면 `signin`, 그 밖은 `fail`.
  - 연락처를 `console`에 찍지 않는다. 오류를 기록할 때도 행 내용은 빼고 코드만 남긴다(AC-19).
- `src/backend/supabase.ts`의 `Db` 추상화(`collection().doc().set`)는 `village` 모양(`items`, `t`)에 맞춰져 있으므로 쓰지 않는다.

## 영향 모듈
- `supabase/schema.sql`: feedback 블록과 적용 안내 한 줄.
- `src/backend/feedback-client.ts` (새 파일): 위 "클라이언트 전송".
- `src/feedback.ts` (새 파일, `src/card.ts`·`src/guide.ts`와 같은 모양): `initFeedback()`(`#feedback-root`를 만들어 렌더링하고, 캡처 단계 keydown/keyup 처리기를 등록), `openFeedback()`, `closeFeedback()`, `submitFeedback()`, `feedbackAvailable()`.
  - 열 때 `hoverSnowman(null)`, `clearKeys()`, `endRoll()`, `trapFocus(root, true)`를 부르고 `body.card-open`을 붙인다. 닫을 때는 반대로 하고 `#c`에 초점을 준다.
  - **초안**: 모듈 변수 `draft = { kind, body, contact }`에 둔다. 닫을 때 저장하고 열 때 되살린다. 성공하면 비운다. localStorage·sessionStorage에는 쓰지 않는다(연락처를 기기에 남기지 않기 위해, AC-10).
  - 탭 직후 막이 눌리는 문제는 `card.ts`의 `onScrimClick` 500ms 규칙을 따른다.
- `src/ui/FeedbackDialog.tsx` (새 파일): 카드 마크업. `CardDialog.tsx`의 구조(`.sv-scrim`, `.sv-glass.sv-card`, `.card-head`, `.sv-label`, `.sv-field`, `.sv-count`, `.sv-button`, `.sv-close`)를 그대로 쓴다. 안내 문구(`.sv-fine`)는 쓰지 않는다. 자세한 마크업은 `02-design.md` 화면/부품 4에 있다.
  - 종류 칩은 `.sv-chip` + `role="radio"`, 묶음은 `role="radiogroup"` `aria-label="의견 종류"`(보이는 라벨 없음).
  - 글 칸은 `<textarea id="fb-body" maxLength={1000}>`.
  - 연락처 칸은 `<input id="fb-contact" class="sv-field" type="text" maxLength={100} autocomplete="email" spellcheck={false}>`. 라벨에 "(선택)"을 붙인다. 이 칸의 Enter는 `preventDefault()`로 폼 제출을 막는다(AC-5).
- `src/ui/signals.ts`: `feedbackOpen = signal(false)`, `feedbackAvail = signal<'send' | 'signin' | null>(null)`(boot 뒤에 정해짐).
- `src/ui/TopBar.tsx`:
  - `#hud-icons`의 첫 자식으로 `<button id="btn-feedback" class="sv-iconbtn" ...>`를 넣는다(데스크톱·폰 공통). `feedbackAvail`이 null이면 그리지 않는다. 게임 모듈을 직접 부르지 않고 `ui.ts`에 둔 `openFeedback` 연결 함수를 거친다(CLAUDE.md 규칙).
  - `#btn-help`를 `#hud-icons`에서 빼서 `#hud-left` 안 `TitlePanel`과 `KeyGuide at="top"` 사이로 옮긴다. `hidden={!keysHidden()}`로 판이 보이는 동안 숨긴다. id·`aria-controls`·`aria-expanded`·클릭 동작은 그대로이고, 클릭 처리 끝에 `#c`로 초점을 옮긴다(숨는 버튼에서 초점이 떨어지지 않게).
- `src/ui/KeyGuide.tsx`: 폰(`at === 'top'`)의 걷기 안내 판(`tool === 'none'`)일 때만 `#keys`에 `foldable` 클래스와 `onClick={() => setGuide(false)}`를 단다(판을 탭해서 접기, ?의 수동 닫기를 대신함). 지우기 안내에는 달지 않는다. 판 안에 의견 줄은 넣지 않는다.
- `src/ui.ts`: 진입점이 부를 `openFeedback` 연결. 성공 토스트는 기존 `toast()`를 쓰고, 연락처 값 자체는 넣지 않는다.
- `src/main.ts`: boot가 끝난 뒤(`initGuide`를 부르는 곳과 같은 시점) `initFeedback()` 호출. 판을 접는 기존 경로 `onWalkStart(closeGuide)`는 그대로다.
- `src/ds/glass.css`: `.sv-chip[role="radio"]` 상태, `.sv-button[aria-disabled="true"]`, `.sv-alert`, `.sv-label .opt`(02-design 토큰 매핑).
- `src/style.css`: `#fb-layer`·`.fb-card` 배치(`#snowcard` 규칙과 같은 방식, 폰은 아래 시트). `#hud-left>#btn-help{pointer-events:auto;margin-top:calc(-1 * var(--space-2))}`, 폰에서 `#keys.foldable{pointer-events:auto}`, 광장 목록이 열리면 `#btn-help`를 `visibility:hidden`으로 둔다. `#hud-left` 간격과 데스크톱의 `#btn-help{display:none}`은 그대로다.
- `src/ui/Icon.tsx`, `design-system/icons/letter.svg`: 새 아이콘 `letter`(02-design 화면/부품 2).
- `src/debug.ts`: `?fb=ok|fail|rate`. `import.meta.env.DEV`일 때만 읽는다. 혼자 모드에서도 진입점을 `send` 상태로 보이게 하고, `sendFeedback` 대신 지정한 결과를 0.3초 뒤 돌려준다. 운영 빌드에서는 무시한다.
- `design-system/components/FeedbackDialog/README.md`(새 문서), `design-system/components/KeyGuide/README.md`(폰에서 판과 ?가 번갈아 보임), `design-system/README.md`(화면 구성): 02-design "디자인 시스템 문서 초안"을 옮긴다.
- `tests/e2e/feedback.spec.ts` (새 파일).
- `tests/e2e/layout.spec.ts`(폰):
  - "key guide sits under the title panel": 도착 직후 판이 펼쳐져 ?가 숨으므로 판이 지금처럼 제목 바로 아래에 붙는다. 고치지 않아도 통과해야 한다. `#btn-help`가 숨어 있는지 검사를 하나 더한다.
  - "help, photo and sound share the top row": 도착 직후 `#btn-help`가 숨어 있으므로 `toBeVisible()`이 실패한다. `#hud-icons`가 제목과 같은 줄에 있는지만 보고, `#btn-help`는 걷기로 판을 접은 뒤 보이고 부모가 `#hud-left`이며 제목 바로 아래(간격 ≤ 8)에 있는지로 바꾼다.
- `tests/e2e/panels.spec.ts`:
  - "the help button opens and closes it": 판이 열린 뒤에는 ?가 숨으므로 두 번째 `#btn-help` 탭이 실패한다. 두 번째 탭을 `#keys` 탭으로 바꾸고, 판이 접힌 뒤 `#btn-help`가 다시 보이는지 확인한다. 판이 열린 동안 `#btn-help`가 숨어 있는지도 확인한다.
  - "is open on arrival…"의 `aria-expanded` 검사는 숨은 요소의 속성을 읽는 것이라 그대로 통과한다. "from a tool…"은 꾸미기 중 ?가 보이므로 그대로 통과한다. "the erase hint…"도 그대로다.
- 바꾸지 않는 것: `src/persist.ts`, `src/net.ts`(판정에 쓰는 것은 `state`와 `window.claude`뿐), `src/backend/supabase.ts`, `src/pages/*`(로그인 카드 버튼 없음), `src/chat.ts`(진입점이 `<button>`이고 카드 입력은 `input`·`textarea`라 Enter 처리기가 이미 건너뛴다).

키보드 충돌 메모: `src/player.ts` 34행의 방향키 처리기는 `INPUT`만 건너뛰고 `TEXTAREA`는 건너뛰지 않는다. 그래서 의견 카드는 `card.ts` 53–59행처럼 **window 캡처 단계에서 keydown·keyup을 `stopImmediatePropagation()`**으로 막아야 한다. Esc는 닫기, Tab은 `cycleTab`, ←/→는 초점이 칩에 있을 때만 칩을 옮기고 글 칸·연락처 칸에서는 커서를 옮긴다. 전파만 막고 기본 동작은 막지 않으므로 글자 입력과 한글 조합은 그대로 된다. 단, 연락처 칸의 Enter만은 폼 제출을 막으려고 `preventDefault()`한다.

한글 IME 메모: 글 칸은 `<textarea>`이고 Enter로 보내지 않으므로 조합 중 Enter 문제가 없다. 연락처 칸은 `<input>`이라 Enter가 폼을 제출할 수 있으므로 막는다(조합 중이든 아니든). 값은 제출 시점에 `ref`로 읽는다(버튼을 누르면 조합이 먼저 확정된다, AC-8). 글자 수는 `onInput`으로 센다. 기존 카드처럼 `maxLength`를 쓴다.

## 작업 분해
1. **스키마.** `supabase/schema.sql`에 feedback 블록(연락처·`replied_at` 포함)과 안내 한 줄을 넣는다. 확인: 블록을 빈 Postgres나 Supabase 로컬에서 두 번 실행해도 오류가 없다(가능할 때만, 안 되면 리뷰로 대신). 트리거가 `contact`를 다듬고 빈 값을 `null`로 만드는지 SQL 리뷰로 확인한다.
2. **전송 함수.** `src/backend/feedback-client.ts`. 확인: `npm run build` 통과. `.select()`가 없다. 연락처를 찍는 `console` 호출이 없다.
3. **디버그 스위치.** `src/debug.ts`에 `?fb=`. 확인: 개발 서버 혼자 모드 `/village/?fb=ok`에서 진입점이 보이고, `?fb` 없이는 안 보인다. `npm run build` 결과물에서는 스위치가 동작하지 않는다.
4. **상태와 판정.** `signals.ts`에 signal 두 개, boot 뒤에 `feedbackAvail`을 정한다. 확인: 공유 로그인 `send`, 보기 전용 `signin`, 혼자·artifact `null`.
5. **카드 모듈.** `src/feedback.ts`와 `src/ui/FeedbackDialog.tsx`. 열기, 닫기, 포커스 가두기, 캡처 키 처리, 연락처 칸 Enter 막기, 초안(종류·글·연락처), 보내기 상태, 연락처 유무별 성공 토스트, 오류 문구, 보기 전용 안내. 확인: AC-3~AC-14를 `?fb=`로 손으로 해 본다.
6. **진입점과 폰 위 띠.** `TopBar.tsx`(`#btn-feedback`을 첫 자리에, `#btn-help`를 `#hud-left`로 옮기고 판이 보이면 숨김, 누르면 `#c`에 초점), `KeyGuide.tsx`(판 탭 접기), `style.css`. 확인: AC-1, AC-2, AC-15, AC-20의 겹침과 시트 높이. 고친 `layout.spec.ts`와 `panels.spec.ts`가 통과한다.
7. **아이콘과 디자인 문서.** 디자이너 산출물을 `Icon.tsx`, `design-system/icons/`, README에 반영한다. 확인: 새 하드코딩 값이 없고 토큰만 쓴다.
8. **E2E.** `tests/e2e/feedback.spec.ts`:
   - 데스크톱·폰 진입점(`#hud-icons` 첫 자식, 폰 첫 줄 아이콘 수)
   - 폰 ?와 사용법 판: 판이 보이면 `#btn-help` 숨김, 판이 접히면 `#btn-help`가 보이고 부모가 `#hud-left`, 판을 탭하면 접힘, ?를 누르면 판이 열리고 초점이 `#c`
   - 카드에 `.sv-fine`이 없고, 칩 묶음에 보이는 라벨 없이 `aria-label="의견 종류"`가 있음
   - 칩 선택과 버튼 활성(연락처가 비어도 활성)
   - 키 충돌: 글 칸·연락처 칸에 `q`·방향키를 쳐도 캐릭터 위치가 그대로
   - 연락처 칸 Enter로 보내지지 않음, 100자 자름
   - Esc와 초점 복귀
   - 초안 유지(닫았다 열기)
   - `?fb=ok` 연락처 유무별 토스트와 칸 비우기, `?fb=fail` 글·연락처 유지, `?fb=rate` 문구
   - 혼자 모드 기본 숨김

   확인: `npm run test:e2e` 통과.
9. **DB 적용 안내.** 개발 노트(`03-dev-notes.md`)에 "적용 절차" 1~5와 "운영자가 읽고 정리하는 방법"의 쿼리를 그대로 옮겨, 사용자가 병합 전에 실행하고 운영 중에 쓸 수 있게 한다.
10. **마무리.** `npm run build`, `npm run test:e2e`.

## 위험과 확인 필요

### 결정됨
1. **로그인한 사람만 보낸다.** (사용자 결정, 추천안 확정) 익명 전송은 사람별 횟수 제한이 안 돼 장난 글을 막기 어렵다. 그래서 "로그인이 안 돼" 같은 신고는 이 카드로 받지 않고, 로그인 카드 버튼도 두지 않는다. 필요해지면 2단계로 Edge Function과 캡차를 붙인 익명 전송을 따로 기획한다.
2. **답장할 수 있게 연락처 칸을 선택 입력으로 둔다.** (사용자 결정) 형식은 자유(이메일·카카오톡 ID 등), 최대 100자이고 `feedback.contact`에 저장한다. 계정 이메일로 자동 채우지 않고, 사용자가 직접 적은 것만 쓴다. 쓰는 곳은 답장 하나뿐이다. 답장을 마치면 `contact`를 `null`로 지우고(`replied_at` 기록), 행 전체는 1년 뒤 지운다. 탈퇴하면 함께 지워지고, 요청이 있으면 uid로 지운다.
3. **디자인 피드백.** (개정 4·5, 사용자 결정) 칩 위에 보이는 라벨을 두지 않는다. 폰 진입점은 위 띠 첫 줄의 예전 ? 자리다. ?는 제목 아래로 옮기되 사용법 판이 보이는 동안에는 숨긴다. 카드 아래 안내 문구는 두지 않는다.

### 남은 확인 필요
없음. 아래 위험 중 "개인정보 처리방침"과 "카드에 보관·이용 안내가 없음"은 이 기능 밖에서 처리할 일이라 검토 때 알린다.

### 위험
- **DB 적용 누락**: 사람이 SQL을 실행하지 않으면 모든 전송이 실패 문구로 끝난다. 개발 노트와 검토 단계에서 "DB 적용했는지"를 꼭 확인받는다.
- **연락처 정리를 잊음**: 답장 후 `contact`를 지우는 일과 분기별 1년 삭제는 사람이 한다. 잊으면 처리방침에 적은 보관 기간과 실제가 어긋난다. 개발 노트에 쿼리를 두고, 자동화(pg_cron)는 필요할 때 따로 한다.
- **카드에 보관·이용 안내가 없음 (개정 4)**: 안내 문구를 지웠으므로 "개발자만 읽음, 개인정보는 쓰지 말 것, 연락처는 답장에만 쓰고 지움, 1년 보관"을 카드에서 알리지 않는다. 연락처는 선택 입력이지만 개인정보이므로 아래 처리방침에 반드시 적어야 하고, 검토 때 사용자에게 다시 알린다. 처리방침 링크를 카드에 거는 것은 이번 범위가 아니다.
- **개인정보 처리방침**: 연락처는 선택이지만 개인정보다. 서비스 개인정보 처리방침에 수집 항목(의견 내용, 연락처(선택), 광장, 기기 종류, 보낸 시각), 목적(문제 해결과 답장), 보관 기간(연락처는 답장 후 즉시 삭제, 나머지는 1년), 삭제 요청 방법을 적어야 한다. 처리방침 문서가 이 저장소에 없으므로 이 작업 밖에서 처리하고, 검토 때 사용자에게 알린다.
- **키 새어 나감**: 캡처 처리기를 빠뜨리면 글 칸에 쓰는 동안 방향키로 캐릭터가 걷는다(`player.ts`가 textarea를 건너뛰지 않음). AC-7이 이 회귀를 잡는다.
- **연락처 칸 Enter 제출**: `<input>`이 폼 안에 있으면 Enter로 바로 제출된다. 한글 조합을 확정하는 Enter로 의도치 않게 보내질 수 있어서 막는다(AC-5).
- **폰 시트 높이와 키보드**: 390×844에서 키보드 없이 다 보여야 하고(AC-20), 키보드가 올라오면 "보내기"가 가려질 수 있다. 기존 눈사람 카드와 같은 방식으로 처리하고, 연락처 칸의 Enter(완료)로 키보드를 내린다(02-design). 안내 문구를 지워서 시트가 약 70px 짧아졌다.
- **위 띠 폭과 폰 ?**: 데스크톱은 아이콘이 하나 늘어난다(로그인 시 4개). 1280에서는 여유가 있다. 폰은 ? 자리를 의견 아이콘이 대신하므로 첫 줄 아이콘 수가 늘지 않는다. ?와 사용법 판은 제목 아래 한 자리를 번갈아 쓰므로 판 위치는 지금과 같다. 기존 E2E 중 `layout.spec.ts` 1개와 `panels.spec.ts` 1개를 고쳐야 한다(영향 모듈).
- **수동으로 판 접기**: ?가 판이 보이는 동안 숨으므로, 지금까지 ?로 하던 수동 닫기를 판 탭으로 대신한다. 판 위(왼쪽 위 약 170×107)에서 시작한 드래그로는 걸을 수 없게 된다. 판 탭은 포인터 지름길이고, 키보드에서는 방향키로 걷는 순간 접힌다.
- **카드 제목 글꼴**: 디자인 시스템에서 HS산토끼체 예외는 "눈사람 카드의 제목"뿐이다. 의견 카드 제목은 Pretendard SemiBold로 둔다(02-design 결정).
- **분석 이벤트**: 이 작업 트리의 `src/`에는 `track()` 호출이 없고 Amplitude 문서 폴더도 없다. 이번 범위에는 이벤트를 넣지 않으므로 [이벤트 텍사노미](https://docs.google.com/spreadsheets/d/1YoFB5ZJxQceLbKUBW0hhHx1BcED3I7Qx2YuX1oGHXG4/edit) 시트도 고치지 않는다. 나중에 "의견 카드 열기/보내기" 이벤트를 넣으려면 시트(해당 탭, `구현 상태`, `변경 기록`)를 먼저 고쳐야 한다. 그때도 이벤트 속성에 글 내용과 연락처, 연락처를 적었는지 여부는 넣지 않는다(종류만).
