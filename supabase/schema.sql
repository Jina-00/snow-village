-- 눈사람 마을: Supabase schema
-- Run this once in the Supabase SQL editor (or `supabase db push`) for a new project.

-- ---------- profiles ----------
-- One row per signed-in person, so others can see a display name on name tags / chips.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are readable by anyone"
  on public.profiles for select
  using (true);

create policy "people can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- make the profile row the moment someone signs in. The name stays empty: profiles are readable by
-- everyone, and what Google sends is a real name. The nickname step (saveNickname) fills it in.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, null)
  on conflict (id) do nothing;
  return new;
end;
$$;

-- On a project that already has people: run these two statements once in the SQL editor
-- (the function above with `create or replace`, then this) to clear real names nobody chose to show.
--   update public.profiles p set name = null, updated_at = now()
--   from auth.users u
--   where u.id = p.id and coalesce(u.raw_user_meta_data ->> 'nick_set', '') <> 'true';

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- analytics opt-out ----------
-- Set to true by the operator when someone asks by mail to stop usage analytics. Nobody else can
-- read the flag or change it: the app only asks about its own account through my_analytics_off().
-- Existing projects: run this block once in the SQL editor.
alter table public.profiles add column if not exists analytics_off boolean not null default false;

revoke select, insert, update on public.profiles from anon, authenticated;
grant select (id, name, updated_at) on public.profiles to anon, authenticated;
grant update (name, updated_at) on public.profiles to authenticated;

create or replace function public.my_analytics_off()
returns boolean
language sql stable
security definer set search_path = public
as $$
  select coalesce((select analytics_off from public.profiles where id = auth.uid()), false);
$$;

-- ---------- village ----------
-- One document per villager: village.id = their uid, items = all the pieces they made.
-- Everyone can read the whole village; each person can only write their own row — this is what
-- keeps one villager from editing or deleting someone else's snowman.
create table if not exists public.village (
  id uuid primary key references auth.users (id) on delete cascade,
  items jsonb not null default '{}'::jsonb,
  t bigint not null default 0,
  updated_at timestamptz not null default now(),
  constraint village_items_size check (pg_column_size(items) < 524288) -- ~512KB per villager
);

alter table public.village enable row level security;

create policy "village is readable by anyone"
  on public.village for select
  using (true);

create policy "people can write only their own village row"
  on public.village for insert
  with check (auth.uid() = id);

create policy "people can update only their own village row"
  on public.village for update
  using (auth.uid() = id);

create policy "people can delete only their own village row"
  on public.village for delete
  using (auth.uid() = id);

create or replace function public.touch_village_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists village_touch_updated_at on public.village;
create trigger village_touch_updated_at
  before update on public.village
  for each row execute procedure public.touch_village_updated_at();

-- let Supabase Realtime stream inserts/updates/deletes on this table
alter publication supabase_realtime add table public.village;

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

-- ---------- after running this file ----------
-- 1. Authentication → Sign In / Providers → enable Google, with your OAuth client id/secret,
--    Kakao is a custom OIDC provider, not the built-in one (New Provider → custom):
--      identifier custom:kakao, issuer https://kauth.kakao.com, scopes "openid account_email",
--      client id/secret = REST API key / client secret from developers.kakao.com.
--    In the Kakao console: turn on OpenID Connect, set the consent item account_email only
--    (needs a Biz App; individuals can convert), and add
--    https://<project ref>.supabase.co/auth/v1/callback to the Redirect URIs.
--    Naver has no built-in provider: its button on /login/ says "준비 중" (TODO in src/backend/auth-client.ts).
--    Email (email + password) is no longer offered on /login/ since the onboarding redesign;
--    the nickname step after the first sign-in writes profiles.name and marks user metadata nick_set.
-- 2. Authentication → URL Configuration → Site URL is your Vercel domain; add
--    http://localhost:5173/login/ and https://<your domain>/login/ to Redirect URLs
--    (social sign-in lands on /login/, which asks first-time people for a nickname, then opens the village).
-- 3. Project Settings → API → copy the Project URL and anon public key into .env.local as
--    VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example).
-- 4. On a project that already has the tables above, run only the "feedback" block in the SQL editor
--    (the policies further up fail if run twice).
