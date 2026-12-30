/* =========================================================
   config.js — 사이트 이름 · 주소 · 인터넷 저장소(Supabase) 연결

   ① 사이트 이름: 브라우저 탭 제목, 사이트 제목, 아래 저작권 줄, 공유 제목에 쓰여요.
   ② 사이트 주소: 공유 버튼과 "내 배너"가 이 주소를 알려 줘요.
      비워 두면 지금 열려 있는 주소를 그대로 써요.
   ③ Supabase 주소와 공개 키: 비워 두면 "연습 모드"로 열려요.
      연습 모드에서는 바꾼 내용이 이 창에만 잠깐 남고, 새로고침하면 사라져요.

   두 Supabase 값은 원래 홈페이지에 공개되는 값이라 여기 적어도 괜찮아요.
   (무엇을 읽고 쓸 수 있는지는 Supabase 쪽 보안 규칙이 막아 줘요)

   ⚠ sb_secret_ 로 시작하는 비밀 키는 절대 여기에 적지 마세요.
   ========================================================= */

const SITE_NAME = 'Double B';
const SITE_URL = 'https://b-side.today/';

const SUPABASE_URL = 'https://jbqyqkreultjvmdmivhk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_L1cPoyxUrRLBdcGqieJvOQ_GEe4RO73';

/* Cloudflare Turnstile "사이트 키" — 손님이 글을 쓸 때 사람인지 확인해요.
   사이트 키는 원래 공개되는 값이라 여기 적어도 괜찮아요.
   ⚠ 같이 받은 "비밀 키"는 절대 여기에 적지 마세요 (Supabase 금고에만 넣어요. supabase/captcha.sql 참고)
   비워 두면('') 확인 없이 예전처럼 저장해요. */
const TURNSTILE_SITEKEY = '0x4AAAAAAHJJnEpqWTI3CYwH';
