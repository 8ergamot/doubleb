-- =========================================================
-- 미니홈피 템플릿 — 댓글 기능 추가 (방명록 · 사진 · 게시판 글)
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   딱 한 번 (setup.sql 을 이미 돌린 다음)
--
-- 규칙은 방명록과 같아요
--   · 누구나 읽고, 누구나 댓글을 달 수 있어요
--   · 지우기는 주인만
--   · "주인 댓글" 표시는 주인으로 로그인했을 때만 붙일 수 있어요 (손님이 흉내 못 내요)
-- =========================================================


create table public.comments (
  id uuid primary key default gen_random_uuid(),
  -- 어디에 단 댓글인지: guestbook:방명록id / photo:사진id / post:게시판글id
  target text not null check (target ~ '^(guestbook|photo|post):[A-Za-z0-9._-]{1,80}$'),
  writer text not null check (char_length(btrim(writer)) between 1 and 20),
  message text not null check (char_length(btrim(message)) between 1 and 300),
  by_owner boolean not null default false,
  created_at timestamptz not null default now()
);

create index comments_target_idx on public.comments (target, created_at);

alter table public.comments enable row level security;

create policy "누구나 읽기" on public.comments
  for select to anon, authenticated using (true);
create policy "누구나 쓰기 (주인 표시는 주인만)" on public.comments
  for insert to anon, authenticated with check (by_owner = false or public.is_owner());
create policy "주인만 삭제" on public.comments
  for delete to authenticated using (public.is_owner());


-- ---------- 권한 정리 ----------
-- 번호·날짜는 손님이 못 정하고, 고치기(update)는 아무도 못 해요.

revoke all on public.comments from anon, authenticated;
grant select on public.comments to anon, authenticated;
grant insert (target, writer, message, by_owner) on public.comments to anon, authenticated;
grant delete on public.comments to authenticated;


-- ---------- 확인 ----------
-- 결과 칸에 comments = 0 이 나오면 잘 만들어진 거예요.

select count(*) as comments from public.comments;
