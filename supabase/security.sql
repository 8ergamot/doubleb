-- =========================================================
-- Double B — 보안 보강 (주인 2단계 인증 · 손님 글 도배 막기 · 지운 글 되살리기)
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   setup.sql · comments.sql · secret-capsule.sql 을 이미 돌린 다음, 한 번
--         (여러 번 돌려도 괜찮아요. 이미 있는 글·사진은 바뀌지 않아요)
--
-- 하는 일
--   ㄱ. 주인 2단계 인증: 인증 앱을 등록한 뒤에는 비밀번호 + 인증 앱 숫자 6자리까지 넣어야 주인
--       · 등록하기 전에는 지금과 똑같아서, 먼저 돌려 둬도 잠기지 않아요
--       · 등록은 홈페이지에서: 주인 로그인 → ✎ 꾸미기 → 위쪽 띠의 "2단계 인증"
--   ㄴ. 도배 막기: 손님 글이 짧은 시간에 너무 많이 들어오면 잠깐 받지 않아요 (주인은 안 막아요)
--       · 방명록 10분 10개·하루 100개 / 댓글 20·300 / 타임캡슐 5·50 (손님 전체를 합친 수예요)
--       · 방문자 수는 하루 3000까지만 올라가요
--   ㄷ. 되살리기: 홈피 내용이 바뀌기 전 모습과, 지운 방명록·댓글·타임캡슐을 30일 보관해요
--       · 올린 지 1시간 지난 사진 파일은 홈피에서 못 지워요. 홈피에서 "삭제"하면 화면에서만 빠져요
--         (파일까지 지우려면 Supabase 대시보드 → Storage → photos)
--       · 변경 기록과 휴지통은 SQL Editor 에서만 보여요. 주인 로그인을 훔친 사람도 못 지워요
--
-- ---------- 휴대폰을 잃어버렸을 때 (인증 앱을 못 쓸 때) ----------
--   SQL Editor 에서 아래 한 줄을 돌리면 다시 비밀번호만으로 로그인할 수 있어요.
--     delete from auth.mfa_factors where user_id in (select user_id from public.owners);
--   (그래서 Supabase 대시보드 계정의 비밀번호와 2단계 인증도 튼튼하게 해 두는 게 좋아요)
--
-- ---------- 되살리는 방법 (SQL Editor 에서) ----------
--   최근 변경 기록 보기:
--     select id, key, op, changed_at from public.site_data_history order by id desc limit 50;
--   홈피 내용 하나를 그 버전으로 되돌리기 (id 는 위에서 본 번호):
--     select public.restore_site_data(123);
--   휴지통 보기:
--     select id, table_name, deleted_at, row_data ->> 'writer' as writer, row_data ->> 'message' as message
--     from public.trash order by id desc limit 50;
--   휴지통에서 되살리기:
--     select public.restore_from_trash(45);
-- =========================================================


-- ---------- 0. 앞의 SQL을 다 돌렸는지 먼저 봐요 (없으면 여기서 멈춰요) ----------

do $$
begin
  if to_regclass('public.guestbook') is null or to_regclass('public.comments') is null
     or to_regclass('public.capsules') is null then
    raise exception '먼저 setup.sql · comments.sql · secret-capsule.sql 을 돌려 주세요';
  end if;
end;
$$;


-- =================== ㄱ. 주인 2단계 인증 ===================

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.owners where user_id = auth.uid())
    and (
      -- 인증 앱 숫자까지 넣고 들어온 로그인이거나
      coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
      -- 아직 인증 앱을 등록하지 않은 주인이면 OK
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = auth.uid() and f.status = 'verified'
      )
    );
$$;


-- =================== ㄴ. 손님 글 도배 막기 ===================

-- ---------- 1. 손님 글 세는 문지기 ----------
-- 글이 저장되기 직전에 "최근 10분 / 오늘 들어온 글 수"를 세서, 정한 수를 넘으면 거절해요.
-- 숫자 두 개는 표마다 다르게 정해요 (아래 3번).

create or replace function public.limit_guest_writes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  per_10min integer := tg_argv[0]::integer;
  per_day integer := tg_argv[1]::integer;
  -- 오늘(한국 시간) 0시
  day_start timestamptz := ((now() at time zone 'Asia/Seoul')::date)::timestamp at time zone 'Asia/Seoul';
  n integer;
begin
  -- 주인이거나, SQL Editor 의 되살리기 함수(ㄷ 부분)가 옛 글을 되돌리는 중이면 통과
  if public.is_owner() or current_setting('minihome.restoring', true) = 'on' then
    return new;
  end if;

  -- 동시에 여러 글이 들어와도 한 줄로 세워서 정확히 세요
  perform pg_advisory_xact_lock(hashtext('limit_guest_writes:' || tg_table_name));

  execute format(
    'select count(*) from %I.%I where created_at > now() - interval ''10 minutes''',
    tg_table_schema, tg_table_name
  ) into n;
  if n >= per_10min then
    raise exception 'too many guest writes (10 minutes)' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  execute format(
    'select count(*) from %I.%I where created_at >= $1',
    tg_table_schema, tg_table_name
  ) into n using day_start;
  if n >= per_day then
    raise exception 'too many guest writes (today)' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  return new;
end;
$$;

-- 문지기는 저장할 때 저절로만 불려요. 바깥에서 직접 부를 수는 없게 해요.
revoke all on function public.limit_guest_writes() from public, anon, authenticated;


-- ---------- 2. 빨리 세려고 날짜 순서 목록(색인) 만들기 ----------

create index if not exists guestbook_created_idx on public.guestbook (created_at);
create index if not exists comments_created_idx on public.comments (created_at);
create index if not exists capsules_created_idx on public.capsules (created_at);


-- ---------- 3. 표마다 문지기 세우기 ('10분 동안', '하루 동안') ----------

drop trigger if exists guestbook_limit on public.guestbook;
create trigger guestbook_limit before insert on public.guestbook
  for each row execute function public.limit_guest_writes('10', '100');

drop trigger if exists comments_limit on public.comments;
create trigger comments_limit before insert on public.comments
  for each row execute function public.limit_guest_writes('20', '300');

drop trigger if exists capsules_limit on public.capsules;
create trigger capsules_limit before insert on public.capsules
  for each row execute function public.limit_guest_writes('5', '50');


-- ---------- 4. 방문자 수: 하루 3000명까지만 올라가게 ----------
-- 원래 count_visit 과 똑같고, "오늘 숫자가 3000보다 작을 때만 1 올리기"만 더했어요.

create or replace function public.count_visit(is_new boolean)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_per_day constant integer := 3000;
  today_kst date := (now() at time zone 'Asia/Seoul')::date;
  today_count integer;
  total_count bigint;
begin
  if is_new then
    insert into public.visits (day, count) values (today_kst, 1)
    on conflict (day) do update set count = public.visits.count + 1
      where public.visits.count < max_per_day;
  end if;
  select coalesce((select v.count from public.visits v where v.day = today_kst), 0) into today_count;
  select coalesce(sum(v.count), 0) into total_count from public.visits v;
  return json_build_object('today', today_count, 'total', total_count);
end;
$$;


-- =================== ㄷ. 되살리기 (변경 기록 · 휴지통 · 사진 지키기) ===================

-- ---------- 1. 변경 기록 · 휴지통 표 (바깥에서는 못 봐요) ----------

create table if not exists public.site_data_history (
  id bigserial primary key,
  key text not null,
  value jsonb,
  op text not null,                 -- 'update' | 'delete'
  changed_at timestamptz not null default now(),
  changed_by uuid
);
create index if not exists site_data_history_key_idx on public.site_data_history (key, id desc);

create table if not exists public.trash (
  id bigserial primary key,
  table_name text not null,
  row_data jsonb not null,
  deleted_at timestamptz not null default now(),
  deleted_by uuid
);

alter table public.site_data_history enable row level security;
alter table public.trash enable row level security;
revoke all on public.site_data_history, public.trash from anon, authenticated;
revoke all on sequence public.site_data_history_id_seq, public.trash_id_seq from anon, authenticated;


-- ---------- 2. 바뀌기 전 내용 · 지운 글 담아 두기 ----------

create or replace function public.keep_site_data_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and old.value is not distinct from new.value then
    return null;
  end if;
  insert into public.site_data_history (key, value, op, changed_by)
  values (old.key, old.value, lower(tg_op), auth.uid());

  -- 가끔씩 정리: 30일 넘은 기록은 지우되, 항목마다 최근 10개는 남기고, 한 항목에 300개 넘게는 안 쌓아요
  if random() < 0.05 then
    delete from public.site_data_history h
    using (
      select id, row_number() over (partition by key order by id desc) as n, changed_at
      from public.site_data_history
    ) r
    where h.id = r.id
      and ((r.changed_at < now() - interval '30 days' and r.n > 10) or r.n > 300);
  end if;
  return null;
end;
$$;

create or replace function public.keep_in_trash()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.trash (table_name, row_data, deleted_by)
  values (tg_table_name, to_jsonb(old), auth.uid());
  if random() < 0.05 then
    delete from public.trash where deleted_at < now() - interval '30 days';
  end if;
  return null;
end;
$$;

revoke all on function public.keep_site_data_history() from public, anon, authenticated;
revoke all on function public.keep_in_trash() from public, anon, authenticated;

drop trigger if exists site_data_history on public.site_data;
create trigger site_data_history after update or delete on public.site_data
  for each row execute function public.keep_site_data_history();

drop trigger if exists guestbook_trash on public.guestbook;
create trigger guestbook_trash after delete on public.guestbook
  for each row execute function public.keep_in_trash();

drop trigger if exists comments_trash on public.comments;
create trigger comments_trash after delete on public.comments
  for each row execute function public.keep_in_trash();

drop trigger if exists capsules_trash on public.capsules;
create trigger capsules_trash after delete on public.capsules
  for each row execute function public.keep_in_trash();


-- ---------- 3. 되살리기 (SQL Editor 에서만) ----------
-- 되살리는 동안만 "되살리는 중" 표시를 켜서, 도배 막기 · 주인 이름 막기 문지기를 지나가게 해요.
-- 이 표시는 이 함수 안에서만 켜지고, 바깥(홈피·API)에서는 켤 방법이 없어요.

create or replace function public.restore_site_data(history_id bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  h public.site_data_history;
begin
  select * into h from public.site_data_history where id = history_id;
  if not found or h.value is null then
    raise exception '변경 기록 % 번이 없어요', history_id;
  end if;
  insert into public.site_data (key, value, updated_at) values (h.key, h.value, now())
  on conflict (key) do update set value = excluded.value, updated_at = excluded.updated_at;
  return format('%s 을(를) %s 때 내용으로 되돌렸어요', h.key, h.changed_at);
end;
$$;

create or replace function public.restore_from_trash(trash_id bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.trash;
begin
  select * into t from public.trash where id = trash_id;
  if not found then
    raise exception '휴지통 % 번이 없어요', trash_id;
  end if;
  perform set_config('minihome.restoring', 'on', true);
  if t.table_name = 'guestbook' then
    insert into public.guestbook select * from jsonb_populate_record(null::public.guestbook, t.row_data);
  elsif t.table_name = 'comments' then
    insert into public.comments select * from jsonb_populate_record(null::public.comments, t.row_data);
  elsif t.table_name = 'capsules' then
    insert into public.capsules select * from jsonb_populate_record(null::public.capsules, t.row_data);
  else
    raise exception '되살릴 수 없는 종류예요: %', t.table_name;
  end if;
  perform set_config('minihome.restoring', 'off', true);
  delete from public.trash where id = trash_id;
  return format('%s 에서 지운 글을 되살렸어요', t.table_name);
end;
$$;

revoke all on function public.restore_site_data(bigint) from public, anon, authenticated;
revoke all on function public.restore_from_trash(bigint) from public, anon, authenticated;


-- ---------- 4. 사진 파일 지키기 ----------
-- 올린 지 1시간 넘은 사진은 홈피에서 지우거나 덮어쓸 수 없어요.
-- (사이트 아이콘 · 링크 미리보기 그림 두 개만 늘 바꿀 수 있어요)

drop policy if exists "주인만 사진 바꾸기" on storage.objects;
drop policy if exists "주인장만 사진 바꾸기" on storage.objects;
create policy "주인만 사진 바꾸기" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and public.is_owner() and name in ('site-icon.png', 'site-preview.jpg'));

drop policy if exists "주인만 사진 지우기" on storage.objects;
drop policy if exists "주인장만 사진 지우기" on storage.objects;
create policy "주인만 사진 지우기" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'photos' and public.is_owner()
    and (created_at > now() - interval '1 hour' or name in ('site-icon.png', 'site-preview.jpg'))
  );


-- ---------- 확인 ----------
-- "문지기" 7줄과 "사진 규칙" 2줄이 나오고, ⚠ 표시가 없으면 잘 된 거예요.
-- "인증 앱" 줄은 0개 = 아직 등록 전 · 1개 = 등록 끝

select '문지기' as "구분", t.tgname::text as "이름", '✓' as "확인"
from pg_trigger t
where not t.tgisinternal and t.tgname in (
  'guestbook_limit', 'comments_limit', 'capsules_limit',
  'site_data_history', 'guestbook_trash', 'comments_trash', 'capsules_trash')
union all
select '사진 규칙', p.policyname::text,
  case when p.qual like '%site-icon.png%' then '✓' else '⚠ 옛 규칙이 남아 있어요' end
from pg_policies p
where p.schemaname = 'storage' and p.tablename = 'objects' and p.cmd in ('UPDATE', 'DELETE', 'ALL')
union all
select '인증 앱', count(*)::text || '개', '✓'
from auth.mfa_factors f
where f.status = 'verified' and f.user_id in (select o.user_id from public.owners o)
order by 1, 2;
