-- =========================================================
-- Double B — 손님 글 지키기: 주인 이름 흉내 막기 + 사람 확인(Cloudflare Turnstile 캡차)
--
-- 하는 일
--   ㄱ. 손님이 주인 이름이나 "주인 · 관리자 · admin" 같은 이름으로 글을 못 써요
--       (띄어쓰기 · 기호 · 대소문자를 빼고 비교해요. 글자가 하나라도 다르면 괜찮아요. 주인은 안 막아요)
--   ㄴ. 방명록 · 댓글 · 타임캡슐을 손님이 쓸 때, Cloudflare가 "사람 맞아요" 하고 준 표(token)가
--       있어야만 저장해요. 표는 저장소가 Cloudflare에 직접 물어봐서 확인해요.
--       프로그램이 저장소 주소로 바로 글을 밀어 넣던 길은 닫아요. (주인은 지금처럼 바로 써요)
--
-- 순서 (꼭 이 순서로! 먼저 돌리면 손님이 글을 못 써요)
--   1. Cloudflare에서 Turnstile 위젯을 만들고 "사이트 키"와 "비밀 키"를 받아요.
--      (Hostname 에 b-side.today 를 넣어요. www 도 같이 돼요)
--   2. 사이트 키를 홈피 config.js 의 TURNSTILE_SITEKEY 에 넣고 홈피에 올려요.
--      (이 SQL을 돌리기 전까지는 표 없이도 예전처럼 저장돼요)
--   3. SQL Editor 에서 아래 한 줄만 먼저 돌려서 비밀 키를 금고(Vault)에 넣어요.
--      ⚠ 비밀 키는 이 파일에 적지 마세요. 이 파일은 깃헙에 공개돼요.
--        select vault.create_secret('여기에_비밀_키', 'turnstile_secret', 'Cloudflare Turnstile 비밀 키');
--   4. security.sql 을 이미 돌렸으면, 이 파일을 통째로 붙여 넣고 Run. (여러 번 돌려도 괜찮아요)
--
-- ⚠ setup.sql · comments.sql · secret-capsule.sql 을 나중에 다시 돌리면 닫아 둔 길이 다시 열려요.
--   다시 돌렸다면 이 파일도 그 뒤에 한 번 더 돌려요.
--
-- 비밀 키를 바꿀 때
--   select vault.update_secret(
--     (select id from vault.secrets where name = 'turnstile_secret'), '새_비밀_키');
--
-- 급하게 끄고 싶을 때 (Cloudflare가 멈췄을 때 등) — 아래를 SQL Editor 에서 돌리면 예전처럼 돌아가요
--   grant insert (writer, message, secret) on public.guestbook to anon;
--   grant insert (target, writer, message, by_owner) on public.comments to anon;
--   grant insert (writer, message, open_on, secret, by_owner) on public.capsules to anon;
--   create policy "손님 바로 쓰기 (임시)" on public.guestbook for insert to anon with check (true);
--   create policy "손님 바로 쓰기 (임시)" on public.comments for insert to anon with check (by_owner = false);
--   create policy "손님 바로 쓰기 (임시)" on public.capsules for insert to anon with check (by_owner = false);
--   그리고 config.js 의 TURNSTILE_SITEKEY 를 '' 로 비워서 올려요.
-- =========================================================


-- ---------- 0. 비밀 키가 금고에 있는지 먼저 봐요 (없으면 여기서 멈추고 아무것도 안 바꿔요) ----------

do $$
begin
  if not exists (select 1 from vault.decrypted_secrets where name = 'turnstile_secret') then
    raise exception '먼저 비밀 키를 금고에 넣어 주세요: select vault.create_secret(''비밀_키'', ''turnstile_secret'');';
  end if;
end;
$$;


-- =================== ㄱ. 주인 이름 흉내 막기 ===================

-- 이름 비교용으로 다듬기: 소문자로 바꾸고, 글자(영어·숫자·한글)만 남겨요
create or replace function public.normalize_name(n text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(lower(coalesce(n, '')), '[^a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ]', '', 'g');
$$;

-- 손님이 쓰면 안 되는 이름인지
create or replace function public.is_reserved_name(n text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.normalize_name(n) <> ''
    and public.normalize_name(n) in (
      select public.normalize_name(x)
      from unnest(array[
        -- 홈피에 적힌 주인 이름 (꾸미기에서 바꾸면 저절로 따라가요)
        coalesce((select s.value #>> '{}' from public.site_data s where s.key = 'ownerName'), '주인'),
        '주인', '주인장', '홈피주인', '관리자', '운영자', 'owner', 'admin', 'administrator'
      ]) as x
    );
$$;

-- 저장되기 직전에 이름을 보는 문지기
create or replace function public.guard_guest_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- 주인이거나, SQL Editor 의 되살리기 함수(security.sql)가 옛 글을 되돌리는 중이면 통과
  if public.is_owner() or current_setting('minihome.restoring', true) = 'on' then
    return new;
  end if;
  if public.is_reserved_name(new.writer) then
    raise exception 'reserved name' using errcode = 'P0001', hint = 'reserved_name';
  end if;
  return new;
end;
$$;

revoke all on function public.is_reserved_name(text) from public, anon, authenticated;
revoke all on function public.guard_guest_name() from public, anon, authenticated;

drop trigger if exists guestbook_name_guard on public.guestbook;
create trigger guestbook_name_guard before insert on public.guestbook
  for each row execute function public.guard_guest_name();

drop trigger if exists comments_name_guard on public.comments;
create trigger comments_name_guard before insert on public.comments
  for each row execute function public.guard_guest_name();

drop trigger if exists capsules_name_guard on public.capsules;
create trigger capsules_name_guard before insert on public.capsules
  for each row execute function public.guard_guest_name();


-- =================== ㄴ. 사람 확인(캡차) ===================

-- ---------- 1. 저장소가 바깥(Cloudflare)에 물어볼 수 있게 ----------

create extension if not exists http with schema extensions;


-- ---------- 2. 손님 글 받는 창구 ----------
-- 표를 Cloudflare에 확인하고, 맞으면 저장해요. 도배 막기 · 주인 이름 막기 문지기는 그대로 거쳐요.

create or replace function public.guest_write(
  p_kind text,              -- 'guestbook' | 'comment' | 'capsule'
  p_token text,             -- Cloudflare가 준 표
  p_writer text,
  p_message text,
  p_target text default null,     -- 댓글: 어디에 다는지
  p_secret boolean default false, -- 방명록 비밀글 · 타임캡슐 "주인만 보기"
  p_open_on date default null     -- 타임캡슐: 열리는 날
)
returns json
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  -- 표를 받아 준 홈피 주소 (도메인을 바꾸면 여기도 바꿔요)
  allowed_hosts constant text[] := array['b-side.today', 'www.b-side.today'];
  ts_secret text;
  res extensions.http_response;
  verdict jsonb;
  result json;
begin
  if p_kind is null or p_kind not in ('guestbook', 'comment', 'capsule') then
    raise exception 'bad kind' using errcode = '22023';
  end if;
  if p_token is null or length(p_token) = 0 or length(p_token) > 2048 then
    raise exception 'captcha failed' using errcode = 'P0001', hint = 'captcha';
  end if;

  select s.decrypted_secret into ts_secret
  from vault.decrypted_secrets s where s.name = 'turnstile_secret' limit 1;
  if ts_secret is null then
    raise exception 'captcha not configured' using errcode = 'P0001', hint = 'captcha';
  end if;

  -- Cloudflare에 "이 표 진짜예요?" 물어보기 (2.5초 안에 답이 없으면 실패)
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '2500');
  res := extensions.http_post(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    json_build_object('secret', ts_secret, 'response', p_token)::text,
    'application/json'
  );
  begin
    verdict := res.content::jsonb;
  exception when others then
    verdict := '{}'::jsonb;
  end;

  -- 진짜 표인지 · 우리 홈피에서 받은 표인지 · 같은 칸(방명록/댓글/타임캡슐)에서 받은 표인지
  if res.status is distinct from 200
     or (verdict ->> 'success') is distinct from 'true'
     or not (coalesce(verdict ->> 'hostname', '') = any (allowed_hosts))
     or (verdict ->> 'action') is distinct from p_kind then
    raise exception 'captcha failed' using errcode = 'P0001', hint = 'captcha';
  end if;

  if p_kind = 'guestbook' then
    insert into public.guestbook (writer, message, secret)
    values (p_writer, p_message, coalesce(p_secret, false))
    returning json_build_object('id', id) into result;
  elsif p_kind = 'comment' then
    insert into public.comments (target, writer, message, by_owner)
    values (p_target, p_writer, p_message, false)
    returning json_build_object(
      'id', id, 'target', target, 'writer', writer, 'message', message,
      'by_owner', by_owner, 'created_at', created_at
    ) into result;
  else
    insert into public.capsules (writer, message, open_on, secret, by_owner)
    values (p_writer, p_message, p_open_on, coalesce(p_secret, false), false)
    returning json_build_object('id', id) into result;
  end if;

  return result;
end;
$$;

revoke all on function public.guest_write(text, text, text, text, text, boolean, date) from public;
grant execute on function public.guest_write(text, text, text, text, text, boolean, date) to anon, authenticated;


-- ---------- 3. 손님이 바로 밀어 넣던 길 닫기 (주인은 그대로 바로 써요) ----------

revoke insert on public.guestbook from anon;
drop policy if exists "누구나 쓰기" on public.guestbook;
drop policy if exists "손님 바로 쓰기 (임시)" on public.guestbook;
drop policy if exists "주인만 바로 쓰기" on public.guestbook;
create policy "주인만 바로 쓰기" on public.guestbook
  for insert to authenticated with check (public.is_owner());

revoke insert on public.comments from anon;
drop policy if exists "누구나 쓰기 (주인 표시는 주인만)" on public.comments;
drop policy if exists "누구나 쓰기 (주인장 표시는 주인장만)" on public.comments;
drop policy if exists "손님 바로 쓰기 (임시)" on public.comments;
drop policy if exists "주인만 바로 쓰기" on public.comments;
create policy "주인만 바로 쓰기" on public.comments
  for insert to authenticated with check (public.is_owner());

revoke insert on public.capsules from anon;
drop policy if exists "누구나 쓰기 (주인 표시는 주인만)" on public.capsules;
drop policy if exists "누구나 쓰기 (주인장 표시는 주인장만)" on public.capsules;
drop policy if exists "손님 바로 쓰기 (임시)" on public.capsules;
drop policy if exists "주인만 바로 쓰기" on public.capsules;
create policy "주인만 바로 쓰기" on public.capsules
  for insert to authenticated with check (public.is_owner());


-- ---------- 확인 ----------
-- "글쓰기 규칙" 3줄이 모두 ✓ 이고, "문지기" 3줄과 "창구" 1줄이 보이면 잘 된 거예요.

select '글쓰기 규칙: ' || p.tablename::text as "구분", p.policyname::text as "이름",
  case when p.policyname = '주인만 바로 쓰기' then '✓' else '⚠ 옛 규칙이 남아 있어요' end as "확인"
from pg_policies p
where p.schemaname = 'public' and p.tablename in ('guestbook', 'comments', 'capsules') and p.cmd in ('INSERT', 'ALL')
union all
select '문지기', t.tgname::text, '✓' from pg_trigger t
where not t.tgisinternal and t.tgname in ('guestbook_name_guard', 'comments_name_guard', 'capsules_name_guard')
union all
select '창구', f.proname::text, '✓' from pg_proc f
where f.pronamespace = 'public'::regnamespace and f.proname = 'guest_write'
order by 1, 2;
