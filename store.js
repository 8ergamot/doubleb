/* =========================================================
   store.js — 홈페이지의 "저장" 담당

   인터넷 저장소 Supabase에 저장해요. 그래서 어느 컴퓨터·휴대폰에서 열어도 같은 내용이 보여요.
     · 글, 목록 같은 내용 → site_data 표 (이름 / 내용)
     · 사진               → photos 창고
     · 방명록             → guestbook 표 (비밀글은 주인에게만 내용이 와요)
     · 타임캡슐 편지      → capsules 표 (열리는 날 전에는 아무에게도 내용이 안 와요)
     · 댓글               → comments 표 (방명록·사진·게시판 글에 달려요)
     · 방문자 수          → count_visit 함수
     · 주인 로그인        → Supabase 로그인 기능

   누가 무엇을 할 수 있는지는 supabase/setup.sql 의 보안 규칙이 정해요.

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
  };
}

/* ---------- 진짜 저장소 (Supabase) ---------- */
const Store = (() => {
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

  /* ---------- 방명록 ---------- */
  // 비밀글 설정(supabase/secret-capsule.sql)을 돌렸으면 list_guestbook 함수로 불러와요.
  //   손님에게는 비밀글 내용이 비어서(null) 오고, 주인에게만 내용이 와요.
  // 아직 안 돌렸으면 예전처럼 표에서 바로 불러와요 (그때는 비밀글 칸이 안 보여요)

  let secretReady = false;

  const toEntry = (row) => ({
    id: row.id, name: row.writer, message: row.message, secret: row.secret === true, createdAt: row.created_at,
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

  async function addGuestbook(name, message, secret = false) {
    const row = { writer: name, message };
    if (secret) row.secret = true;
    const { error } = await db.from('guestbook').insert(row);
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

  async function addCapsule({ name, message, openOn, secret = false, byOwner = false }) {
    const { error } = await db.from('capsules').insert({
      writer: name, message, open_on: openOn, secret, by_owner: byOwner,
    });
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
    return data.map(toComment);
  }

  // 성공하면 새 댓글, 실패하면 null
  async function addComment(target, name, message, byOwner = false) {
    const { data, error } = await db
      .from('comments')
      .insert({ target, writer: name, message, by_owner: byOwner })
      .select('id, target, writer, message, by_owner, created_at')
      .single();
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

  // { ok: true } 또는 { ok: false, message: '이유' }
  async function signIn(email, password) {
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error) {
      const wrong = /invalid login credentials/i.test(error.message);
      return { ok: false, message: wrong ? '이메일이나 비밀번호가 맞지 않아요.' : '로그인하지 못했어요. 잠시 뒤에 다시 해 주세요.' };
    }
    if (!(await isOwner())) {
      await db.auth.signOut();
      return { ok: false, message: '주인으로 등록된 계정이 아니에요.' };
    }
    return { ok: true };
  }

  async function signOut() {
    await db.auth.signOut();
  }

  return {
    practice: false, configError: false,
    init, load, save,
    addPhoto, putSiteImage, photoURL, photoDownloadURL, removePhoto,
    listGuestbook, canSecret, addGuestbook, removeGuestbook,
    listCapsules, addCapsule, removeCapsule,
    listComments, addComment, removeComment, removeCommentsFor,
    countVisit,
    isOwner, signIn, signOut,
  };
})();
