/* =========================================================
   store.js — 홈페이지의 "저장" 담당

   인터넷 저장소 Supabase에 저장해요. 그래서 어느 컴퓨터·휴대폰에서 열어도 같은 내용이 보여요.
     · 글, 목록 같은 내용 → site_data 표 (이름 / 내용)
     · 사진               → photos 창고
     · 방명록             → guestbook 표 (비밀글은 주인에게만 내용이 와요)
     · 타임캡슐 편지      → capsules 표 (열리는 날 전에는 아무에게도 내용이 안 와요)
     · 댓글               → comments 표 (방명록·사진·게시판 글에 달려요)
     · 방문자 수          → count_visit 함수
     · 주인 로그인        → Supabase 로그인 기능 (+ 휴대폰 인증 앱 2단계 인증)
     · 회원가입·로그인    → 같은 로그인 기능 + members 표 (방명록·댓글은 회원만, supabase/members.sql)

   누가 무엇을 할 수 있는지는 supabase/setup.sql · security.sql 의 보안 규칙이 정해요.

   config.js 에 Supabase 주소와 키를 아직 안 넣었으면 "연습 모드"예요.
   연습 모드에서는 모든 내용이 이 창의 메모리에만 잠깐 남고, 새로고침하면 처음으로 돌아가요.
   (주인 로그인도 아무 이메일·글자나 넣으면 돼요)
   ========================================================= */

/* ---------- 연습 모드 저장소 (Supabase 연결 전) ---------- */
function makePracticeStore(configError) {
  const cache = new Map();
  const photos = new Map();  // 사진 id → 이 창에서만 쓰는 임시 사진 주소
  let owner = false;
  let guestbook = [];        // 오래된 글부터
  let capsules = [];         // 새 편지부터
  let comments = [];
  const visits = { today: 0, total: 0 };

  const EXT = {
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif',
    'image/webp': 'webp', 'image/avif': 'avif', 'image/bmp': 'bmp',
  };
  const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const now = () => new Date().toISOString();
  const kstToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' });

  return {
    practice: true,
    configError,

    async init() {},
    async load(key, fallback) { return cache.has(key) ? cache.get(key) : fallback; },
    async save(key, value) { cache.set(key, value); return true; },

    async addPhoto(blob) {
      const id = `${newId()}.${EXT[blob.type] || 'jpg'}`;
      photos.set(id, URL.createObjectURL(blob));
      return id;
    },
    async putSiteImage(name, blob) { photos.set(name, URL.createObjectURL(blob)); },
    async photoURL(id) { return photos.get(id) || ''; },
    async photoDownloadURL(id) { return photos.get(id) || ''; },
    async removePhoto(id) { photos.delete(id); return true; },

    // 비밀글은 주인이 아니면 내용을 비워서 줘요 (진짜 저장소와 똑같이)
    async listGuestbook() {
      return guestbook.map((g) => ({ ...g, message: g.secret && !owner ? null : g.message }));
    },
    canSecret() { return true; },
    async addGuestbook(name, message, secret = false) {
      guestbook.push({ id: newId(), name, message, secret, createdAt: now() });
      return true;
    },
    async removeGuestbook(id) {
      if (!owner) return false;
      guestbook = guestbook.filter((g) => g.id !== id);
      return true;
    },

    // 열리는 날 전에는 내용을 비워서 줘요
    async listCapsules() {
      const today = kstToday();
      return capsules.map((c) => {
        const opened = c.openOn <= today;
        return { ...c, opened, message: !opened || (c.secret && !owner) ? null : c.message };
      });
    },
    async addCapsule({ name, message, openOn, secret = false, byOwner = false }) {
      if (byOwner && !owner) return false;
      capsules.unshift({ id: newId(), name, message, openOn, secret, byOwner, createdAt: now() });
      return true;
    },
    async removeCapsule(id) {
      if (!owner) return false;
      const before = capsules.length;
      capsules = capsules.filter((c) => c.id !== id);
      return capsules.length < before;
    },

    async listComments() { return comments.map((c) => ({ ...c })); },
    async addComment(target, name, message, byOwner = false) {
      if (byOwner && !owner) return null;
      const comment = { id: newId(), target, name, message, byOwner, createdAt: now() };
      comments.push(comment);
      return { ...comment };
    },
    async removeComment(id) {
      if (!owner) return false;
      comments = comments.filter((c) => c.id !== id);
      return true;
    },
    async removeCommentsFor(target) {
      if (!owner) return false;
      comments = comments.filter((c) => c.target !== target);
      return true;
    },

    async countVisit(isNew) {
      if (isNew || visits.total === 0) {
        visits.today += 1;
        visits.total += 1;
      }
      return { ...visits };
    },

    async isOwner() { return owner; },
    async signIn() { owner = true; return { ok: true }; },
    async signOut() { owner = false; },

    // 연습 모드에는 진짜 로그인이 없어서 2단계 인증도 쉬어요
    writeProblem() { return null; },
    async cancelSignIn() { owner = false; },
    async needsCode() { return false; },

    // 회원제와 캡차도 진짜 저장소에 연결해야 돌아가요 (연습 모드에서는 이름만 적고 써요)
    mailReturn: null,
    async checkMembers() { return false; },
    membersOn() { return false; },
  };
}

/* ---------- 진짜 저장소 (Supabase) ---------- */
const Store = (() => {
  // 메일 링크(가입 확인 · 비밀번호 다시 정하기)를 누르고 돌아온 경우: 주소가 ?joined=1#access_token=… (실패하면 #error=…)
  // Supabase 도구가 # 뒤를 곧 지우니까, 도구를 만들기 전에 미리 읽어 둬요
  const mailReturn = (() => {
    const query = new URLSearchParams(location.search);
    const kind = query.has('joined') ? 'joined' : query.has('reset') ? 'reset' : null;
    if (!kind) return null;
    const hash = new URLSearchParams(location.hash.slice(1));
    return { kind, error: hash.get('error_code') || hash.get('error') || query.get('error_code') || query.get('error') || null };
  })();

  let db = null;
  let configError = false;
  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    } catch {
      configError = true;  // 주소가 이상하거나, Supabase 도구를 못 불러왔어요
    }
  }
  if (!db) return makePracticeStore(configError);

  const BUCKET = 'photos';

  /* ---------- 글·목록 ---------- */

  let cache = new Map();

  // 처음 한 번, 저장된 내용을 전부 불러와요 (실패하면 오류를 던져요)
  async function init() {
    const { data, error } = await db.from('site_data').select('key, value');
    if (error) throw error;
    cache = new Map(data.map((row) => [row.key, row.value]));
  }

  async function load(key, fallback) {
    return cache.has(key) ? cache.get(key) : fallback;
  }

  // 저장에 성공하면 true, 실패하면 false를 돌려줘요
  async function save(key, value) {
    const { error } = await db
      .from('site_data')
      .upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) return false;
    cache.set(key, value);
    return true;
  }

  /* ---------- 사진 창고 ---------- */

  const EXT = {
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif',
    'image/webp': 'webp', 'image/avif': 'avif', 'image/bmp': 'bmp',
  };

  // 사진을 창고에 올리고, 나중에 찾을 수 있는 id(파일 이름)를 돌려줘요
  async function addPhoto(blob) {
    const type = blob.type || 'image/jpeg';
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.${EXT[type] || 'jpg'}`;
    const { error } = await db.storage
      .from(BUCKET)
      .upload(id, blob, { contentType: type, cacheControl: '31536000' });
    if (error) throw error;
    return id;
  }

  // 늘 같은 이름으로 덮어쓰는 사진 (사이트 아이콘 · 링크 미리보기용)
  // 바뀌면 금방 퍼지도록 5분만 기억하게 해요
  async function putSiteImage(name, blob) {
    const { error } = await db.storage
      .from(BUCKET)
      .upload(name, blob, { contentType: blob.type, cacheControl: '300', upsert: true });
    if (error) throw error;
  }

  // 사진 id → 누구나 볼 수 있는 사진 주소
  async function photoURL(id) {
    return db.storage.from(BUCKET).getPublicUrl(id).data.publicUrl;
  }

  // 누르면 열리지 않고 바로 "저장"되는 주소 (내 배너 이미지 저장 버튼용)
  async function photoDownloadURL(id, fileName) {
    return db.storage.from(BUCKET).getPublicUrl(id, { download: fileName || true }).data.publicUrl;
  }

  // 지우기에 실패해도 화면이 멈추지 않게, 성공 여부만 돌려줘요
  async function removePhoto(id) {
    const { error } = await db.storage.from(BUCKET).remove([id]);
    return !error;
  }

  /* ---------- 손님 글 보내기 (방명록 · 댓글 · 타임캡슐 공통) ----------
     "사람 확인 표"(Cloudflare Turnstile token)가 있으면 저장소 창구(guest_write)로 보내요.
     창구가 표를 Cloudflare에 확인한 다음 저장해요. (supabase/captcha.sql)
     표가 없거나(주인 · 캡차 꺼짐), 창구가 아직 없으면(captcha.sql 전) 예전처럼 바로 저장해요. */

  // 마지막 손님 글이 거절된 이유: 'captcha' | 'rate_limit' | 'reserved_name' | 'login' | 'banned' | null
  let lastProblem = null;
  const problemOf = (error) => (error && ['captcha', 'rate_limit', 'reserved_name', 'login', 'banned'].includes(error.hint) ? error.hint : null);
  const writeProblem = () => lastProblem;

  // { ok, data } 또는 { ok: false, missing: 창구가 아직 없는지 }
  async function guestWrite(kind, token, fields) {
    const { data, error } = await db.rpc('guest_write', { p_kind: kind, p_token: token, ...fields });
    lastProblem = problemOf(error);
    if (error) return { ok: false, missing: error.code === 'PGRST202' };
    return { ok: true, data };
  }

  /* ---------- 방명록 ---------- */
  // 비밀글 설정(supabase/secret-capsule.sql)을 돌렸으면 list_guestbook 함수로 불러와요.
  //   손님에게는 비밀글 내용이 비어서(null) 오고, 주인에게만 내용이 와요.
  // 아직 안 돌렸으면 예전처럼 표에서 바로 불러와요 (그때는 비밀글 칸이 안 보여요)

  let secretReady = false;

  const toEntry = (row) => ({
    id: row.id, name: row.writer, message: row.message, secret: row.secret === true, createdAt: row.created_at,
    memberId: row.member_id || null, banned: row.banned === true,  // 이 둘은 주인에게만 와요
  });

  // 오래된 글부터 차례로 돌려줘요
  async function listGuestbook() {
    const viaFn = await db.rpc('list_guestbook');
    if (!viaFn.error && Array.isArray(viaFn.data)) {
      secretReady = true;
      return viaFn.data.map(toEntry).reverse();  // 함수는 새 글부터 주니까 뒤집어요
    }
    secretReady = false;
    const { data, error } = await db
      .from('guestbook')
      .select('id, writer, message, created_at')
      .order('created_at', { ascending: false })
      .limit(1000);
    if (error) throw error;
    return data.map(toEntry).reverse();
  }

  // 비밀글을 쓸 수 있는지 (저장소에 비밀글 설정이 되어 있는지)
  function canSecret() {
    return secretReady;
  }

  async function addGuestbook(name, message, secret = false, token = null) {
    if (token) {
      const r = await guestWrite('guestbook', token, { p_writer: name, p_message: message, p_secret: secret });
      if (!r.missing) return r.ok;
    }
    const row = { writer: name, message };
    if (secret) row.secret = true;
    const { error } = await db.from('guestbook').insert(row);
    lastProblem = problemOf(error);
    return !error;
  }

  async function removeGuestbook(id) {
    const { error } = await db.from('guestbook').delete().eq('id', id);
    return !error;
  }

  /* ---------- 타임캡슐 편지 ---------- */
  // 열리는 날 전에는 내용이 비어서(null) 와요. (supabase/secret-capsule.sql 을 돌려야 쓸 수 있어요)

  const toCapsule = (row) => ({
    id: row.id, name: row.writer, message: row.message, openOn: row.open_on,
    secret: row.secret === true, byOwner: row.by_owner === true,
    createdAt: row.created_at, opened: row.opened === true,
  });

  // 아직 준비가 안 됐으면(함수가 없으면) 오류를 던져요
  async function listCapsules() {
    const { data, error } = await db.rpc('list_capsules');
    if (error) throw error;
    return data.map(toCapsule);
  }

  async function addCapsule({ name, message, openOn, secret = false, byOwner = false, token = null }) {
    if (token && !byOwner) {
      const r = await guestWrite('capsule', token, { p_writer: name, p_message: message, p_open_on: openOn, p_secret: secret });
      if (!r.missing) return r.ok;
    }
    const { error } = await db.from('capsules').insert({
      writer: name, message, open_on: openOn, secret, by_owner: byOwner,
    });
    lastProblem = problemOf(error);
    return !error;
  }

  // 정말 지워졌을 때만 true (주인이 아니면 0개가 지워져요)
  async function removeCapsule(id) {
    const { error, count } = await db.from('capsules').delete({ count: 'exact' }).eq('id', id);
    return !error && count > 0;
  }

  /* ---------- 댓글 (방명록 · 사진 · 게시판 글) ---------- */
  // target: 'guestbook:방명록id' / 'photo:사진id' / 'post:게시판글id'

  const toComment = (row) => ({
    id: row.id, target: row.target, name: row.writer, message: row.message,
    byOwner: row.by_owner, createdAt: row.created_at,
  });

  // 댓글 표가 아직 없으면(comments.sql을 안 돌렸으면) 오류를 던져요
  async function listComments() {
    const { data, error } = await db
      .from('comments')
      .select('id, target, writer, message, by_owner, created_at')
      .order('created_at', { ascending: true })
      .limit(5000);
    if (error) throw error;
    const list = data.map(toComment);
    // 주인에게만: 댓글마다 쓴 회원 번호와 차단 여부 (차단 단추용. 주인이 아니면 빈 목록이 와요)
    if (membersReady && await hasSession()) {
      const who = await db.rpc('comment_members');
      const byId = new Map((who.data || []).map((r) => [r.id, r]));
      for (const c of list) {
        const r = byId.get(c.id);
        if (r) { c.memberId = r.member_id; c.banned = r.banned === true; }
      }
    }
    return list;
  }

  // 성공하면 새 댓글, 실패하면 null
  async function addComment(target, name, message, byOwner = false, token = null) {
    if (token && !byOwner) {
      const r = await guestWrite('comment', token, { p_writer: name, p_message: message, p_target: target });
      if (!r.missing) return r.ok ? toComment(r.data) : null;
    }
    const { data, error } = await db
      .from('comments')
      .insert({ target, writer: name, message, by_owner: byOwner })
      .select('id, target, writer, message, by_owner, created_at')
      .single();
    lastProblem = problemOf(error);
    return error ? null : toComment(data);
  }

  async function removeComment(id) {
    const { error } = await db.from('comments').delete().eq('id', id);
    return !error;
  }

  // 방명록·사진·글을 지울 때 거기 달린 댓글도 같이 지워요
  async function removeCommentsFor(target) {
    const { error } = await db.from('comments').delete().eq('target', target);
    return !error;
  }

  /* ---------- 방문자 수 ---------- */

  // isNew = true 이면 오늘 숫자를 1 올려요. { today, total }을 돌려줘요
  async function countVisit(isNew) {
    const { data, error } = await db.rpc('count_visit', { is_new: isNew });
    if (error) throw error;
    return data;
  }

  /* ---------- 주인 로그인 ---------- */

  async function isOwner() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return false;
    const { data, error } = await db.rpc('is_owner');
    return !error && data === true;
  }

  // Supabase 로그인 쪽에 캡차(Attack Protection)를 켜 두면 사람 확인 표가 있어야 해요.
  // 그때는 { captcha: true } 를 돌려주고, 화면이 표를 받아서 다시 불러요
  const needsCaptcha = (error) => error?.code === 'captcha_failed' || /captcha/i.test(error?.message || '');
  const CAPTCHA_FAIL = { ok: false, captcha: true, message: '사람 확인이 안 됐어요. 다시 한 번 눌러 주세요.' };

  // { ok: true } · { ok: false, needCode: true } (인증 앱 숫자를 더 넣어야 해요) · { ok: false, message: '이유' }
  async function signIn(email, password, captchaToken = null) {
    const { error } = await db.auth.signInWithPassword({ email, password, options: captchaToken ? { captchaToken } : {} });
    if (needsCaptcha(error)) return CAPTCHA_FAIL;
    if (error) {
      const wrong = /invalid login credentials/i.test(error.message);
      return { ok: false, message: wrong ? '이메일이나 비밀번호가 맞지 않아요.' : '로그인하지 못했어요. 잠시 뒤에 다시 해 주세요.' };
    }
    if (await needsCode()) return { ok: false, needCode: true };
    return finishLogin();
  }

  // 마지막으로 "정말 주인인지" 저장소에 물어봐요. 아니면 반쯤 된 로그인을 이 브라우저에서 지워요
  async function finishLogin() {
    if (!(await isOwner())) {
      await db.auth.signOut({ scope: 'local' });
      return { ok: false, message: '주인으로 등록된 계정이 아니에요.' };
    }
    return { ok: true };
  }

  async function signOut() {
    await db.auth.signOut();
  }

  // 인증 앱 숫자를 넣다가 그만둘 때: 이 브라우저의 반쯤 된 로그인만 지워요 (다른 기기 로그인은 그대로)
  async function cancelSignIn() {
    await db.auth.signOut({ scope: 'local' });
  }

  /* ---------- 회원 (방명록 · 댓글 쓰기용) ----------
     supabase/members.sql 을 돌리면 회원제가 켜져요. 그 전에는 예전처럼 이름만 적고 써요.
     닉네임은 이메일 인증을 끝내고 처음 로그인했을 때 회원 명단에 올라가요. */

  let membersReady = false;

  async function hasSession() {
    const { data: { session } } = await db.auth.getSession();
    return Boolean(session);
  }

  // 회원제가 켜져 있는지 저장소에 물어봐요 (처음 열 때 한 번)
  async function checkMembers() {
    const { data, error } = await db.rpc('members_ready');
    membersReady = !error && data === true;
    return membersReady;
  }

  const membersOn = () => membersReady;

  // 지금 로그인한 회원 → { nickname, banned }
  //   로그인 안 했거나 주인 계정이면 null, 아직 닉네임을 못 정했으면 { needNick: 이유 }
  async function currentMember() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return null;
    const read = async () => {
      const { data, error } = await db.rpc('my_member');
      if (error) throw error;
      return data ? { nickname: data.nickname, banned: data.banned === true } : null;
    };
    const found = await read();
    if (found) return found;
    // 처음 로그인: 가입할 때 적은 닉네임으로 회원 명단에 올려요
    const status = await joinMember(session.user?.user_metadata?.nickname || '');
    if (status === 'ok') return read();
    return ['taken', 'reserved', 'invalid'].includes(status) ? { needNick: status } : null;
  }

  // 'ok' | 'taken' | 'reserved' | 'invalid' | 'login' | 'owner' | 'error'
  async function joinMember(nickname) {
    const { data, error } = await db.rpc('join_member', { nick: nickname });
    return error ? 'error' : data;
  }

  async function nickStatus(nickname) {
    const { data, error } = await db.rpc('nick_status', { nick: nickname });
    return error ? 'error' : data;
  }

  const mailLink = (kind) => `${location.origin}/?${kind}=1`;

  const authFailMessage = (error, fallback) => {
    const code = error?.code || '';
    const msg = error?.message || '';
    if (code === 'same_password') return '지금 쓰는 비밀번호와 다른 걸로 적어 주세요.';
    if (code === 'weak_password' || /password should/i.test(msg)) return '비밀번호를 더 길고 어렵게 적어 주세요.';
    if (code === 'email_address_invalid' || (/invalid/i.test(msg) && /email/i.test(msg))) return '이메일 주소를 다시 확인해 주세요.';
    if (code === 'signup_disabled' || /not allowed|disabled/i.test(msg)) return '지금은 가입을 받지 않고 있어요.';
    if (/rate limit|security purposes/i.test(msg) || /rate_limit/.test(code)) return '잠깐 사이에 너무 많이 시도했어요. 조금 뒤에 다시 해 주세요.';
    return `${fallback} 잠시 뒤에 다시 해 주세요.`;
  };

  // 회원가입: 확인 메일을 보내요. { ok: true } 또는 { ok: false, message }
  // 이미 가입된 이메일이어도 똑같이 ok 예요 (누가 가입했는지 남이 떠볼 수 없게)
  async function signUpMember(nickname, email, password, captchaToken = null) {
    const { data, error } = await db.auth.signUp({
      email, password,
      options: { data: { nickname }, emailRedirectTo: mailLink('joined'), ...(captchaToken ? { captchaToken } : {}) },
    });
    if (needsCaptcha(error)) return CAPTCHA_FAIL;
    if (error && !/already registered|already exists/i.test(error.message || '')) {
      return { ok: false, message: authFailMessage(error, '가입하지 못했어요.') };
    }
    return { ok: true, signedIn: Boolean(data?.session) };
  }

  // 회원 로그인. { ok: true } · { ok: false, notConfirmed?, ownerAccount?, message }
  async function signInMember(email, password, captchaToken = null) {
    const { error } = await db.auth.signInWithPassword({ email, password, options: captchaToken ? { captchaToken } : {} });
    if (needsCaptcha(error)) return CAPTCHA_FAIL;
    if (error) {
      if (error.code === 'invalid_credentials' || /invalid login credentials/i.test(error.message)) return { ok: false, message: '이메일이나 비밀번호가 맞지 않아요.' };
      if (error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message)) return { ok: false, notConfirmed: true, message: '가입 확인 메일의 링크를 먼저 눌러 주세요.' };
      return { ok: false, message: authFailMessage(error, '로그인하지 못했어요.') };
    }
    // 주인 계정은 2단계 인증까지 거치는 "주인 로그인"으로만 들어와요
    if (await needsCode() || await isOwner()) {
      await db.auth.signOut({ scope: 'local' });
      return { ok: false, message: '이 계정은 회원이 아니에요. 주인이라면 "주인 로그인"으로 들어와 주세요.' };
    }
    return { ok: true };
  }

  // 가입 확인 메일 다시 보내기
  async function resendConfirm(email, captchaToken = null) {
    const { error } = await db.auth.resend({
      type: 'signup', email, options: { emailRedirectTo: mailLink('joined'), ...(captchaToken ? { captchaToken } : {}) },
    });
    if (needsCaptcha(error)) return CAPTCHA_FAIL;
    return error ? { ok: false, message: authFailMessage(error, '메일을 보내지 못했어요.') } : { ok: true };
  }

  // 비밀번호를 잊었을 때: 다시 정하는 메일 보내기
  async function sendPasswordMail(email, captchaToken = null) {
    const { error } = await db.auth.resetPasswordForEmail(email, {
      redirectTo: mailLink('reset'), ...(captchaToken ? { captchaToken } : {}),
    });
    if (needsCaptcha(error)) return CAPTCHA_FAIL;
    return error ? { ok: false, message: authFailMessage(error, '메일을 보내지 못했어요.') } : { ok: true };
  }

  // 메일 링크로 들어온 다음 새 비밀번호 정하기
  async function setNewPassword(password) {
    const { error } = await db.auth.updateUser({ password });
    return error ? { ok: false, message: authFailMessage(error, '비밀번호를 바꾸지 못했어요.') } : { ok: true };
  }

  // 회원 로그아웃 (이 브라우저에서만)
  async function signOutMember() {
    await db.auth.signOut({ scope: 'local' });
  }

  // 탈퇴: 계정과 이메일을 지워요 (남긴 글은 남아요)
  async function leaveMember() {
    const { data, error } = await db.rpc('leave_member');
    if (error || data !== true) return false;
    await db.auth.signOut({ scope: 'local' });
    return true;
  }

  // 주인만: 회원 차단하기 / 풀기
  async function setMemberBanned(memberId, banned) {
    const { data, error } = await db.rpc('set_member_banned', { p_user: memberId, p_banned: banned });
    return !error && data === true;
  }

  /* ---------- 2단계 인증 (휴대폰 인증 앱의 숫자 6자리) ----------
     인증 앱을 등록해 두면, 비밀번호 다음에 인증 앱 숫자까지 넣어야 주인이 돼요.
     (저장소 쪽 규칙은 supabase/security.sql 이 정해요)
     Supabase 말로: 비밀번호만 = aal1, 인증 앱 숫자까지 = aal2 */

  // 지금 로그인이 비밀번호까지만 됐고, 인증 앱 숫자를 더 넣어야 하는지
  async function needsCode() {
    const { data, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    return !error && data?.currentLevel === 'aal1' && data?.nextLevel === 'aal2';
  }

  const codeError = (error) => (error?.code === 'mfa_verification_failed' || /invalid|expired/i.test(error?.message || '')
    ? '숫자가 맞지 않아요. 인증 앱에 지금 보이는 숫자를 넣어 주세요.'
    : '확인하지 못했어요. 잠시 뒤에 다시 해 주세요.');

  // 로그인 두 번째 단계: 인증 앱 숫자 확인
  // { ok: true } · { ok: false, retry: true, message } (숫자만 다시) · { ok: false, message } (처음부터 다시)
  async function verifyLoginCode(code) {
    const { data, error } = await db.auth.mfa.listFactors();
    const factor = data?.totp?.[0];
    if (error || !factor) return { ok: false, message: '로그인이 풀렸어요. 처음부터 다시 해 주세요.' };
    const result = await db.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    if (result.error) return { ok: false, retry: true, message: codeError(result.error) };
    return finishLogin();
  }

  // 인증 앱 등록 상태 { on: 등록됐는지, strong: 지금 로그인이 인증 앱 숫자까지 넣은 로그인인지 }
  async function mfaStatus() {
    const { data, error } = await db.auth.mfa.listFactors();
    if (error) throw error;
    const level = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    return { on: data.totp.length > 0, strong: level.data?.currentLevel === 'aal2' };
  }

  // 등록 시작: 휴대폰으로 찍을 QR 그림과, QR 대신 직접 칠 비밀 키를 돌려줘요
  // (숫자를 확인하기 전까지는 아무 효력이 없어요)
  async function startMfaSetup() {
    // 예전에 하다 만 등록이 남아 있으면 먼저 지워요
    const list = await db.auth.mfa.listFactors();
    for (const f of list.data?.all || []) {
      if (f.factor_type === 'totp' && f.status !== 'verified') await db.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await db.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: `인증 앱 ${new Date().toISOString().slice(0, 16)}`,
      issuer: SITE_NAME,
    });
    if (error) throw error;
    return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
  }

  // 등록 끝내기: 인증 앱 숫자가 맞으면 등록되고, 지금 로그인도 aal2가 돼요. { ok, message }
  async function finishMfaSetup(factorId, code) {
    const { error } = await db.auth.mfa.challengeAndVerify({ factorId, code });
    return error ? { ok: false, message: codeError(error) } : { ok: true };
  }

  // 등록하다가 그만두기 (확인 전 등록만 지워요)
  async function cancelMfaSetup(factorId) {
    await db.auth.mfa.unenroll({ factorId });
  }

  // 인증 앱 끄기 (휴대폰 바꿀 때). 인증 앱 숫자까지 넣고 들어온 로그인에서만 돼요
  async function turnOffMfa() {
    const { data, error } = await db.auth.mfa.listFactors();
    if (error) return false;
    for (const f of data.totp) {
      const res = await db.auth.mfa.unenroll({ factorId: f.id });
      if (res.error) return false;
    }
    return true;
  }

  return {
    practice: false, configError: false,
    init, load, save,
    addPhoto, putSiteImage, photoURL, photoDownloadURL, removePhoto,
    listGuestbook, canSecret, addGuestbook, removeGuestbook,
    listCapsules, addCapsule, removeCapsule,
    listComments, addComment, removeComment, removeCommentsFor,
    countVisit,
    writeProblem,
    isOwner, signIn, signOut, cancelSignIn,
    mailReturn, hasSession, checkMembers, membersOn, currentMember, joinMember, nickStatus,
    signUpMember, signInMember, resendConfirm, sendPasswordMail, setNewPassword,
    signOutMember, leaveMember, setMemberBanned,
    needsCode, verifyLoginCode, mfaStatus, startMfaSetup, finishMfaSetup, cancelMfaSetup, turnOffMfa,
  };
})();
