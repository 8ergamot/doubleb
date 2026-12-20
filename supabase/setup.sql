-- =========================================================
-- 미니홈피 템플릿 — Supabase 처음 설정
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   주인 계정(Authentication → Users → Add user)을 먼저 만든 다음, 딱 한 번
--
-- 하는 일
--   1. 주인 명단 — 편집은 여기 적힌 사람만 할 수 있어요
--   2. 홈페이지 내용 표 — 누구나 읽고, 주인만 고쳐요
--   3. 방명록 표 — 누구나 읽고 쓰고, 지우기는 주인만
--   4. 방문자 수 — 날짜별로 세요 (한국 시간 기준)
--   5. 사진 창고 — 누구나 보고, 올리기·지우기는 주인만
--   6. 주인 등록
-- =========================================================


-- ---------- 1. 주인 명단 ----------
-- 이 표는 바깥에서 아예 못 읽고 못 써요. (아래 is_owner 함수만 몰래 들여다봐요)

create table public.owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.owners enable row level security;

-- "지금 로그인한 사람이 주인인가요?" → true / false
create function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.owners where user_id = auth.uid());
$$;


-- ---------- 2. 홈페이지 내용 ----------
-- 프로필, 다이어리, 사진첩 목록, 게시판 같은 내용을 key(이름) / value(내용)로 저장해요.

create table public.site_data (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_data enable row level security;

create policy "누구나 읽기" on public.site_data
  for select to anon, authenticated using (true);
create policy "주인만 추가" on public.site_data
  for insert to authenticated with check (public.is_owner());
create policy "주인만 수정" on public.site_data
  for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "주인만 삭제" on public.site_data
  for delete to authenticated using (public.is_owner());


-- ---------- 3. 방명록 ----------

create table public.guestbook (
  id uuid primary key default gen_random_uuid(),
  writer text not null check (char_length(btrim(writer)) between 1 and 20),
  message text not null check (char_length(btrim(message)) between 1 and 300),
  created_at timestamptz not null default now()
);
alter table public.guestbook enable row level security;

create policy "누구나 읽기" on public.guestbook
  for select to anon, authenticated using (true);
create policy "누구나 쓰기" on public.guestbook
  for insert to anon, authenticated with check (true);
create policy "주인만 삭제" on public.guestbook
  for delete to authenticated using (public.is_owner());


-- ---------- 4. 방문자 수 ----------
-- 표는 바깥에서 직접 못 건드리고, count_visit 함수로만 숫자를 올리고 읽어요.

create table public.visits (
  day date primary key,
  count integer not null default 0
);
alter table public.visits enable row level security;

-- is_new = true 이면 오늘 숫자를 1 올리고, 오늘·전체 숫자를 돌려줘요
create function public.count_visit(is_new boolean)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  today_kst date := (now() at time zone 'Asia/Seoul')::date;
  today_count integer;
  total_count bigint;
begin
  if is_new then
    insert into public.visits (day, count) values (today_kst, 1)
    on conflict (day) do update set count = public.visits.count + 1;
  end if;
  select coalesce((select v.count from public.visits v where v.day = today_kst), 0) into today_count;
  select coalesce(sum(v.count), 0) into total_count from public.visits v;
  return json_build_object('today', today_count, 'total', total_count);
end;
$$;


-- ---------- 권한 정리 ----------
-- 위 규칙(RLS)과 함께, 애초에 할 수 있는 일 자체를 필요한 만큼만 열어 둬요.

revoke all on public.owners, public.site_data, public.guestbook, public.visits from anon, authenticated;

grant select on public.site_data to anon, authenticated;
grant insert, update, delete on public.site_data to authenticated;

grant select on public.guestbook to anon, authenticated;
grant insert (writer, message) on public.guestbook to anon, authenticated;  -- 날짜·번호는 손님이 못 정해요
grant delete on public.guestbook to authenticated;

grant execute on function public.is_owner() to anon, authenticated;
grant execute on function public.count_visit(boolean) to anon, authenticated;


-- ---------- 5. 사진 창고 ----------
-- 공개 창고라 사진 주소만 있으면 누구나 볼 수 있어요. 한 장 최대 50MB.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'photos', 'photos', true, 52428800,
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif', 'image/bmp']
)
on conflict (id) do nothing;

create policy "주인만 사진 목록 보기" on storage.objects
  for select to authenticated using (bucket_id = 'photos' and public.is_owner());
create policy "주인만 사진 올리기" on storage.objects
  for insert to authenticated with check (bucket_id = 'photos' and public.is_owner());
create policy "주인만 사진 바꾸기" on storage.objects
  for update to authenticated using (bucket_id = 'photos' and public.is_owner());
create policy "주인만 사진 지우기" on storage.objects
  for delete to authenticated using (bucket_id = 'photos' and public.is_owner());


-- ---------- 6. 주인 등록 ----------
-- Authentication → Users 에서 만든 첫 번째 계정을 주인으로 등록해요.

insert into public.owners (user_id)
select id from auth.users order by created_at limit 1
on conflict do nothing;


-- ---------- 확인 ----------
-- 결과 칸에 owners = 1 이 나오면 주인 등록까지 잘 된 거예요.

select
  (select count(*) from public.owners) as owners,
  (select count(*) from public.site_data) as saved_items;
