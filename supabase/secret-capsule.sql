-- =========================================================
-- 미니홈피 템플릿 — 방명록 비밀글 + 타임캡슐 편지
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   딱 한 번 (setup.sql · comments.sql 을 이미 돌린 다음)
--
-- 이걸 돌리기 전에는 홈페이지에 비밀글 체크 칸과 타임캡슐 쓰는 칸이 안 보여요.
-- 돌린 다음 새로고침하면 바로 나타나요.
-- =========================================================


-- ---------- 1. 방명록 비밀글 ----------
-- 비밀글은 주인만 읽을 수 있어요.
-- 손님에게는 "누가 언제 남겼는지"만 보이고, 내용은 아예 오지 않아요
-- (화면에서 숨기는 게 아니라 저장소가 내용을 안 보내 줘요. 그래서 몰래 볼 수 없어요)

alter table public.guestbook add column if not exists secret boolean not null default false;

-- 예전 "누구나 읽기" 규칙을 "공개 글은 누구나, 비밀글은 주인만"으로 바꿔요
drop policy if exists "누구나 읽기" on public.guestbook;
drop policy if exists "공개 글은 누구나, 비밀글은 주인만" on public.guestbook;
create policy "공개 글은 누구나, 비밀글은 주인만" on public.guestbook
  for select to anon, authenticated using (not secret or public.is_owner());

-- 손님이 글을 남길 때 "비밀글" 표시도 고를 수 있게
grant insert (secret) on public.guestbook to anon, authenticated;

-- 방명록 목록: 비밀글은 주인이 아니면 내용(message)을 비워서 보내요
create or replace function public.list_guestbook()
returns table (id uuid, writer text, message text, secret boolean, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.writer,
         case when g.secret and not public.is_owner() then null else g.message end,
         g.secret, g.created_at
  from public.guestbook g
  order by g.created_at desc
  limit 2000;
$$;

revoke all on function public.list_guestbook() from public;
grant execute on function public.list_guestbook() to anon, authenticated;


-- ---------- 2. 타임캡슐 편지 ----------
-- 누구나 "정해 둔 날에 열리는 편지"를 남길 수 있어요.
-- 열리는 날(한국 시간 0시)이 되기 전에는 주인도 내용을 못 봐요. 지우기는 주인만.
-- "열려도 주인만 보기"를 고르면, 열린 다음에도 주인만 읽을 수 있어요.

create table if not exists public.capsules (
  id uuid primary key default gen_random_uuid(),
  writer text not null check (char_length(btrim(writer)) between 1 and 20),
  message text not null check (char_length(btrim(message)) between 1 and 1000),
  open_on date not null,
  secret boolean not null default false,
  by_owner boolean not null default false,
  created_at timestamptz not null default now(),
  -- 열리는 날은 내일부터 10년 안으로만
  constraint capsules_open_later check (
    open_on > (created_at at time zone 'Asia/Seoul')::date
    and open_on <= (created_at at time zone 'Asia/Seoul')::date + 3660
  )
);

alter table public.capsules enable row level security;

drop policy if exists "누구나 쓰기 (주인 표시는 주인만)" on public.capsules;
drop policy if exists "주인만 번호 보기" on public.capsules;
drop policy if exists "주인만 삭제" on public.capsules;

create policy "누구나 쓰기 (주인 표시는 주인만)" on public.capsules
  for insert to anon, authenticated with check (by_owner = false or public.is_owner());
-- 지울 편지를 찾으려면 번호를 읽어야 해서, 주인에게 번호·날짜만 열어 둬요 (내용은 아니에요)
create policy "주인만 번호 보기" on public.capsules
  for select to authenticated using (public.is_owner());
create policy "주인만 삭제" on public.capsules
  for delete to authenticated using (public.is_owner());

revoke all on public.capsules from anon, authenticated;
grant insert (writer, message, open_on, secret, by_owner) on public.capsules to anon, authenticated;
grant select (id, open_on, created_at) on public.capsules to authenticated;
grant delete on public.capsules to authenticated;

-- 타임캡슐 목록: 아직 안 열린 편지는 내용을 비워서 보내요
create or replace function public.list_capsules()
returns table (
  id uuid, writer text, message text, open_on date,
  secret boolean, by_owner boolean, created_at timestamptz, opened boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.writer,
         case
           when c.open_on > (now() at time zone 'Asia/Seoul')::date then null
           when c.secret and not public.is_owner() then null
           else c.message
         end,
         c.open_on, c.secret, c.by_owner, c.created_at,
         c.open_on <= (now() at time zone 'Asia/Seoul')::date
  from public.capsules c
  order by c.created_at desc
  limit 2000;
$$;

revoke all on function public.list_capsules() from public;
grant execute on function public.list_capsules() to anon, authenticated;


-- ---------- 확인 ----------
-- 결과 칸에 숫자 두 개가 나오면 잘 된 거예요 (지금 방명록 글 수, 타임캡슐 0)

select
  (select count(*) from public.guestbook) as guestbook,
  (select count(*) from public.capsules) as capsules;
