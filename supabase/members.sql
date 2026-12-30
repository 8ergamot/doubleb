-- =========================================================
-- Double B — 방명록 · 댓글은 회원가입(이메일 인증)한 사람만
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   다른 SQL(setup · comments · secret-capsule · security · captcha)을
--         다 돌린 다음, 맨 마지막에. (여러 번 돌려도 괜찮아요)
--
-- ⚠ 돌리기 전에 꼭! 이 두 가지가 먼저 되어 있어야 손님이 가입할 수 있어요
--   1. 메일 보내는 곳(SMTP) 연결 — Supabase 기본 메일은 손님에게 안 가요
--   2. Authentication 설정에서 새 가입(Allow new users to sign up) 켜기 + 이메일 확인(Confirm email) 켜기
--   이 SQL을 돌리는 순간부터 홈피에 "로그인 / 회원가입"이 나타나고, 가입 안 한 손님은 방명록·댓글을 못 써요.
--
-- 하는 일
--   1. 회원 명단 — 닉네임과 차단 여부 (이메일은 여기 안 적어요. Supabase 로그인 쪽에만 있어요)
--   2. 방명록·댓글은 이메일 인증까지 끝낸 회원(과 주인)만. 이름은 닉네임으로 저절로 붙어요
--   3. 한 회원이 10분에 방명록 5개 · 댓글 10개까지만 (원래 있던 전체 도배 막기도 그대로예요)
--   4. 주인은 회원을 차단하거나 풀 수 있어요
--   5. 회원은 스스로 탈퇴할 수 있어요 (이메일까지 지워져요. 남긴 글은 남아요)
--   타임캡슐은 지금처럼 가입 없이 쓸 수 있어요. 사람 확인(캡차)도 그대로 거쳐요.
--
-- 보안: 회원도 "로그인한 사람"이지만, 홈피 내용·사진·삭제는 is_owner(주인 명단)로 막혀 있어서 손댈 수 없어요.
--
-- 예전처럼(가입 없이 쓰기) 되돌리고 싶을 때
--   drop trigger if exists guestbook_a_member on public.guestbook;
--   drop trigger if exists comments_a_member on public.comments;
--   drop function if exists public.members_ready();
--   그리고 Authentication 설정에서 새 가입을 꺼요.
-- =========================================================


-- ---------- 0. 앞의 SQL을 다 돌렸는지 먼저 봐요 (없으면 멈추고 아무것도 안 바꿔요) ----------

do $$
begin
  if to_regprocedure('public.normalize_name(text)') is null
     or to_regprocedure('public.guest_write(text,text,text,text,text,boolean,date)') is null
     or to_regclass('public.trash') is null then
    raise exception '먼저 security.sql · captcha.sql 을 돌려 주세요';
  end if;
end;
$$;


-- ---------- 1. 회원 명단 ----------
-- 바깥에서 직접 못 읽고 못 써요. 아래 함수들로만 다뤄요.

create table if not exists public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null,
  -- 띄어쓰기·기호·대소문자를 뺀 닉네임. "하늘이"와 "하 늘 이"를 같은 이름으로 봐요
  nick_key text not null unique,
  banned boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.members enable row level security;
revoke all on public.members from anon, authenticated;

-- "이 닉네임 써도 돼요?" → 'ok' / 'taken'(이미 있음) / 'reserved'(쓸 수 없음) / 'invalid'(길이·글자)
-- 한글·영어·숫자와 띄어쓰기 _ - . 만 돼요 (비슷하게 생긴 특수 글자로 남을 흉내 내지 못하게)
create or replace function public.nick_status(nick text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when nick is null
      or char_length(btrim(nick)) not between 1 and 20
      or btrim(nick) !~ '^[A-Za-z0-9가-힣ㄱ-ㅎㅏ-ㅣ _.-]+$'
      or public.normalize_name(nick) = '' then 'invalid'
    when public.is_reserved_name(nick) then 'reserved'
    when exists (select 1 from public.members m where m.nick_key = public.normalize_name(nick)) then 'taken'
    else 'ok'
  end;
$$;

-- 닉네임 정하고 회원 되기: 이메일 인증을 끝내고 처음 로그인했을 때 홈피가 불러요
-- → 'ok' / 'taken' / 'reserved' / 'invalid' / 'login'(로그인·이메일 인증 필요) / 'owner'(주인 계정)
create or replace function public.join_member(nick text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  verdict text;
begin
  if me is null or not exists (
    select 1 from auth.users u where u.id = me and u.email_confirmed_at is not null
  ) then
    return 'login';
  end if;
  if exists (select 1 from public.owners o where o.user_id = me) then
    return 'owner';
  end if;
  if exists (select 1 from public.members m where m.user_id = me) then
    return 'ok';  -- 이미 회원이에요 (닉네임은 안 바뀌어요)
  end if;
  verdict := public.nick_status(nick);
  if verdict <> 'ok' then
    return verdict;
  end if;
  begin
    insert into public.members (user_id, nickname, nick_key)
    values (me, btrim(nick), public.normalize_name(nick));
  exception when unique_violation then
    return 'taken';  -- 같은 순간에 누가 먼저 가져갔어요
  end;
  return 'ok';
end;
$$;

-- 지금 로그인한 사람의 회원 정보 → { nickname, banned } (회원이 아니면 null)
create or replace function public.my_member()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object('nickname', m.nickname, 'banned', m.banned)
  from public.members m
  where m.user_id = auth.uid();
$$;

-- 탈퇴: 로그인 계정(이메일 포함)과 회원 명단에서 지워요. 주인 계정은 못 지워요
-- 차단된 회원도 스스로는 못 해요 (탈퇴하고 다시 가입해서 차단을 푸는 걸 막아요)
create or replace function public.leave_member()
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null or exists (select 1 from public.owners o where o.user_id = me) then
    return false;
  end if;
  if exists (select 1 from public.members m where m.user_id = me and m.banned) then
    return false;
  end if;
  delete from auth.users where id = me;
  return found;
end;
$$;


-- ---------- 2. 방명록 · 댓글은 회원만 ----------

-- 누가 쓴 글인지 적어 둘 칸 (손님에게는 안 보여요)
alter table public.guestbook add column if not exists user_id uuid;
alter table public.comments add column if not exists user_id uuid;
create index if not exists guestbook_user_idx on public.guestbook (user_id, created_at);
create index if not exists comments_user_idx on public.comments (user_id, created_at);

-- 읽기는 지금처럼 누구나. 다만 누가 썼는지(user_id)는 빼고 보여 줘요
revoke select on public.guestbook from anon, authenticated;
grant select (id, writer, message, secret, created_at) on public.guestbook to anon, authenticated;
revoke select on public.comments from anon, authenticated;
grant select (id, target, writer, message, by_owner, created_at) on public.comments to anon, authenticated;

-- 저장되기 직전에 회원인지 보는 문지기. 이름은 닉네임으로 바꿔 적어요 (남의 이름으로 못 써요)
-- 숫자는 "한 회원이 10분 동안 쓸 수 있는 수"
create or replace function public.require_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  per_10min integer := tg_argv[0]::integer;
  nick text;
  is_banned boolean;
  n integer;
begin
  -- 되살리기 함수(security.sql)가 옛 글을 되돌리는 중이면 그대로 통과
  if current_setting('minihome.restoring', true) = 'on' then
    return new;
  end if;
  if public.is_owner() then
    new.user_id := null;
    return new;
  end if;

  select m.nickname, m.banned into nick, is_banned from public.members m where m.user_id = me;
  if nick is null then
    raise exception 'members only' using errcode = 'P0001', hint = 'login';
  end if;
  if is_banned then
    raise exception 'banned member' using errcode = 'P0001', hint = 'banned';
  end if;

  perform pg_advisory_xact_lock(hashtext('require_member:' || me::text));
  execute format(
    'select count(*) from %I.%I where user_id = $1 and created_at > now() - interval ''10 minutes''',
    tg_table_schema, tg_table_name
  ) into n using me;
  if n >= per_10min then
    raise exception 'too many writes by one member' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  new.writer := nick;
  new.user_id := me;
  return new;
end;
$$;

-- 문지기는 이름 순서대로 불려요. a_ 를 붙여서 도배 막기·이름 막기보다 먼저 보게 해요
drop trigger if exists guestbook_a_member on public.guestbook;
create trigger guestbook_a_member before insert on public.guestbook
  for each row execute function public.require_member('5');

drop trigger if exists comments_a_member on public.comments;
create trigger comments_a_member before insert on public.comments
  for each row execute function public.require_member('10');


-- ---------- 3. 목록: 주인에게만 회원 번호와 차단 여부를 같이 보내요 (차단 단추용) ----------

drop function if exists public.list_guestbook();
create function public.list_guestbook()
returns table (id uuid, writer text, message text, secret boolean, created_at timestamptz,
               member_id uuid, banned boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.writer,
         case when g.secret and not public.is_owner() then null else g.message end,
         g.secret, g.created_at,
         case when public.is_owner() then m.user_id else null end,
         case when public.is_owner() then m.banned else null end
  from public.guestbook g
  left join public.members m on m.user_id = g.user_id
  order by g.created_at desc
  limit 2000;
$$;

create or replace function public.comment_members()
returns table (id uuid, member_id uuid, banned boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, m.user_id, m.banned
  from public.comments c
  join public.members m on m.user_id = c.user_id
  where public.is_owner();
$$;


-- ---------- 4. 차단 (주인만) ----------

create or replace function public.set_member_banned(p_user uuid, p_banned boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_owner() then
    return false;
  end if;
  update public.members set banned = coalesce(p_banned, false) where user_id = p_user;
  return found;
end;
$$;


-- ---------- 5. "회원제가 켜져 있어요" 표시 ----------
-- 홈피가 이 함수가 있는지 보고 로그인 / 회원가입을 보여 줘요

create or replace function public.members_ready()
returns boolean
language sql
immutable
set search_path = ''
as $$ select true; $$;


-- ---------- 6. 함수 권한 정리 (필요한 사람에게만) ----------

revoke all on function public.nick_status(text) from public, anon, authenticated;
revoke all on function public.join_member(text) from public, anon, authenticated;
revoke all on function public.my_member() from public, anon, authenticated;
revoke all on function public.leave_member() from public, anon, authenticated;
revoke all on function public.require_member() from public, anon, authenticated;
revoke all on function public.list_guestbook() from public, anon, authenticated;
revoke all on function public.comment_members() from public, anon, authenticated;
revoke all on function public.set_member_banned(uuid, boolean) from public, anon, authenticated;
revoke all on function public.members_ready() from public, anon, authenticated;

grant execute on function public.nick_status(text) to anon, authenticated;
grant execute on function public.join_member(text) to authenticated;
grant execute on function public.my_member() to authenticated;
grant execute on function public.leave_member() to authenticated;
grant execute on function public.list_guestbook() to anon, authenticated;
grant execute on function public.comment_members() to authenticated;
grant execute on function public.set_member_banned(uuid, boolean) to authenticated;
grant execute on function public.members_ready() to anon, authenticated;


-- ---------- 확인 ----------
-- 결과 칸에 회원 문지기 2개(guestbook, comments)가 보이면 잘 된 거예요.

select t.tgrelid::regclass::text as "표", t.tgname::text as "회원 문지기"
from pg_trigger t
where not t.tgisinternal and t.tgname in ('guestbook_a_member', 'comments_a_member')
order by 1;
