/* =========================================================
   script.js — 홈페이지의 "화면과 움직임" 담당 (기본 템플릿)
   · 데이터를 저장하고 꺼내는 일은 store.js가 맡아요 (인터넷 저장소 Supabase).
   · 사이트 이름과 주소는 config.js 에서 바꿔요 (SITE_NAME, SITE_URL).
   · 왼쪽 칸 맨 아래 "✎ 주인 로그인"을 누르면 로그인 창이 뜨고,
     로그인하면 글쓰기 버튼이, "✎ 꾸미기"를 누르면 꾸미기 모드가 켜져요.
   · 색·글꼴·그림 같은 꾸밈은 하나도 없어요. 디자인은 style.css 에 입혀요.
   ========================================================= */


/* ---------- 0. 처음 내용 ----------
   아직 아무것도 저장하지 않았을 때 보여 줄 기본 내용이에요. */

const DEFAULTS = {
  ownerName: '테스트',
  side: '테스트 중입니다.',
  welcome: '테스트 중입니다.',
  now: [
    { id: 'now-1', label: '듣는 노래', value: '테스트' },
    { id: 'now-2', label: '보는 것', value: '테스트' },
    { id: 'now-3', label: '먹고 싶은 것', value: '테스트' },
  ],
  profileRows: [
    { id: 'pr-1', label: '별명', value: '테스트' },
    { id: 'pr-2', label: '생일', value: '테스트' },
    { id: 'pr-3', label: '좋아하는 것', value: '테스트' },
    { id: 'pr-4', label: '싫어하는 것', value: '테스트' },
    { id: 'pr-5', label: '요즘 목표', value: '테스트' },
  ],
  profileIntro: '테스트 중입니다.',
  profilePhoto: null,
  siteIcon: null,  // 사이트 아이콘·링크 미리보기를 어느 프로필 사진으로 만들었는지
  // 캐릭터 페이지: 캐릭터 두 명, 서사 타임라인, 소중한 물건, 대화
  nsChars: [
    { id: 'ch-1', photo: null, name: '', title: '', info: '', quote: '', desc: '', keywords: [], lines: [] },
    { id: 'ch-2', photo: null, name: '', title: '', info: '', quote: '', desc: '', keywords: [], lines: [] },
  ],
  nsTimeline: [],  // { id, label, title, body }
  nsItems: [],     // { id, photo, name, owner(0·1·null), desc }
  nsTalk: [],      // { id, who(0·1·'note'), text }
  diary: [
    {
      id: 'diary-1',
      date: '2026-12-14',
      meta: '테스트',
      title: '테스트',
      body: '테스트 중입니다.',
      createdAt: '2026-12-14T09:00:00.000Z',
    },
  ],
  photos: [],      // 사진 { id, thumb, caption, catId, createdAt }
  photoCats: { cats: [], main: null },  // 사진첩 카테고리 [{ id, name }], main: 맨 앞에 띄울 메인 카테고리 id
  board: {
    cats: [{ id: 'cat-1', name: '자유' }],
    posts: [
      {
        id: 'post-1',
        catId: 'cat-1',
        title: '테스트',
        body: '테스트 중입니다.',
        createdAt: '2026-12-14T09:00:00.000Z',
      },
    ],
  },
  intro: { image: null, text: '눌러서 들어가기' },  // 처음 들어올 때 뜨는 인트로 화면
  hero: { image: null },                   // 홈 맨 위 메인 그림 (없으면 기본 배너)
  myBanner: null,                          // 친구들이 가져가는 내 배너 (사진 id)
  myBannerText: '테스트 중입니다.',  // 내 배너 밑 소개 문구
  banners: [],                             // 홈 아래 링크 배너 [{ id, image(사진 id), link, name }]
  bgm: { tracks: [] },                     // 유튜브 플레이리스트 [{ id, videoId, title, artist }]
  dday: { left: '', right: '', date: '' }, // 하트 왼쪽·오른쪽 이름, date: 'YYYY-MM-DD' (사귄 날)
  calendar: [],                            // 달력 일정 [{ id, date, end, time, title, memo, color, yearly }]
  clicker: { image: null, sound: 'slime' },
};
// (방명록은 따로 된 표에 저장돼서 여기 없어요)

const state = {};          // 지금 화면에 보이는 모든 내용
let editing = false;       // 편집 모드인지
let owner = false;         // 주인으로 로그인했는지 (로그인만 하면 글쓰기·수정·삭제 버튼이 보여요)
let diaryEditId = null;    // 다이어리: null = 닫힘, 'new' = 새 글, 그 밖 = 고치는 글 id
let diaryForm = null;      // 쓰던 일기 칸 (화면을 다시 그려도 쓰던 내용이 지워지지 않게 그대로 둬요)
let postForm = null;       // 쓰던 게시판 글 칸 (위와 같아요)
let boardFilter = 'all';   // 게시판: 지금 고른 카테고리
let boardView = { mode: 'list' };  // 게시판: list(목록) / read(글 보기) / write(글쓰기)
let catManagerOpen = false;
let photoFilter = 'all';   // 사진첩: 지금 고른 카테고리 (all · none · 카테고리 id)
let photoCatManagerOpen = false;


/* ---------- 1. 작은 도우미 함수들 ---------- */

const $ = (id) => document.getElementById(id);

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// "2026.12.14"
function formatDay(value) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.replaceAll('-', '.');
  const d = new Date(value);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}

// "2026.12.14 15:30"
function formatDateTime(value) {
  const d = new Date(value);
  return `${formatDay(value)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// "12.14"
function formatShort(value) {
  return formatDay(value).slice(5);
}

/* ---------- HTML 넣는 통로 (Trusted Types) ----------
   화면에 HTML을 넣거나 스크립트 주소를 정하는 곳은 모두 이 통로(minihome)를 지나가요.
   화면 보호 규칙(CSP)의 require-trusted-types-for 때문에, 이 통로를 거치지 않은 글자는
   브라우저가 HTML로 넣어 주지 않아요. 그래서 혹시 어디선가 나쁜 글자가 새어 들어와도
   화면 코드로 바뀌지 못해요. (이 기능이 없는 브라우저에서는 그냥 예전처럼 돌아가요)
   · html: 거르개(RichText)를 거쳤거나, 우리가 직접 만든 HTML만 넣어요
   · scriptURL: 아래 목록에 있는 주소만 스크립트로 불러올 수 있어요 (지금은 사람 확인(캡차)
     하나뿐이에요) */
const TT = (() => {
  const SCRIPTS = ['https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'];
  const tt = window.trustedTypes;
  if (!tt || !tt.createPolicy) return { html: (s) => String(s), scriptURL: (u) => String(u) };
  const policy = tt.createPolicy('minihome', {
    createHTML: (s) => s,
    createScriptURL: (u) => {
      if (SCRIPTS.includes(u)) return u;
      throw new TypeError(`허락하지 않은 스크립트 주소예요: ${u}`);
    },
  });
  return { html: (s) => policy.createHTML(String(s)), scriptURL: (u) => policy.createScriptURL(String(u)) };
})();

// 글자는 항상 textContent로 넣어요 (누가 이상한 코드를 써도 실행되지 않게)
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, className, onClick) {
  const b = el('button', className, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

// 지우기처럼 되돌릴 수 없는 버튼은 한 번 더 눌러야 실행돼요 (실수 방지)
// 첫 번째로 누르면 글자가 "정말 삭제?"로 바뀌고, 3초 안에 다시 누르면 실행돼요.
function armButton(b, confirmLabel, onConfirm) {
  const label = b.textContent;
  let timer = null;
  b.addEventListener('click', () => {
    if (b.classList.contains('is-armed')) {
      clearTimeout(timer);
      b.classList.remove('is-armed');
      b.textContent = label;
      onConfirm();
      return;
    }
    b.classList.add('is-armed');
    b.textContent = confirmLabel;
    timer = setTimeout(() => {
      b.classList.remove('is-armed');
      b.textContent = label;
    }, 3000);
  });
  return b;
}

function confirmButton(label, className, confirmLabel, onConfirm) {
  const b = el('button', className, label);
  b.type = 'button';
  return armButton(b, confirmLabel, onConfirm);
}

function textInput(value, placeholder, onInput) {
  const input = el('input', 'edit-input');
  input.type = 'text';
  input.value = value;
  input.placeholder = placeholder;
  input.addEventListener('input', () => onInput(input.value));
  return input;
}

function textArea(value, placeholder, onInput, rows = 4) {
  const area = el('textarea', 'edit-area');
  area.value = value;
  area.placeholder = placeholder;
  area.rows = rows;
  area.addEventListener('input', () => onInput(area.value));
  return area;
}

function field(labelText, control) {
  const label = el('label', 'field');
  label.append(el('span', 'field-label', labelText), control);
  return label;
}

function moveItem(list, index, direction) {
  const target = index + direction;
  if (target < 0 || target >= list.length) return false;
  [list[index], list[target]] = [list[target], list[index]];
  return true;
}

/* 목록 나누기 (쪽 번호)
   글이 많아지면 한 쪽에 몇 개씩만 보여 주고, 아래에 « ‹ 1 2 3 › » 단추를 달아요.
   목록마다 지금 보는 쪽을 기억해 둬요 (글을 열었다가 목록으로 돌아와도 그 쪽 그대로). */
const PER_PAGE = { guestbook: 10, diary: 7, photos: 16, board: 15, capLocked: 12, capOpened: 6 };
const pageNo = {};  // 목록 이름 → 지금 보는 쪽 (1부터)

// 지금 쪽에 보일 범위 { page, pages, start, end }
function pageRange(key, total, per) {
  const pages = Math.max(1, Math.ceil(total / per));
  const page = Math.min(Math.max(1, pageNo[key] || 1), pages);
  pageNo[key] = page;
  return { page, pages, start: (page - 1) * per, end: page * per };
}

// 쪽 넘기는 단추 줄 (한 쪽뿐이면 null). 누르면 onGo()로 다시 그리고 목록 맨 위(anchor)로 올라가요
function pager(key, { page, pages }, onGo, anchor) {
  if (pages <= 1) return null;
  const nav = el('nav', 'pager');
  nav.setAttribute('aria-label', '쪽 넘기기');
  const go = (n) => {
    pageNo[key] = n;
    onGo();
    anchor?.scrollIntoView({ block: 'start' });
  };
  const add = (label, n, off, name) => {
    const b = button(label, 'mini-btn pager-btn', () => go(n));
    b.disabled = off;
    if (name) b.setAttribute('aria-label', name);
    nav.append(b);
    return b;
  };
  add('«', 1, page === 1, '맨 앞 쪽');
  add('‹', page - 1, page === 1, '앞 쪽');
  const first = Math.max(1, Math.min(page - 2, pages - 4));
  const last = Math.min(pages, first + 4);
  for (let n = first; n <= last; n += 1) {
    const b = add(String(n), n, false, `${n}쪽`);
    if (n === page) {
      b.setAttribute('aria-current', 'page');
      b.disabled = true;
    }
  }
  add('›', page + 1, page === pages, '다음 쪽');
  add('»', pages, page === pages, '맨 뒤 쪽');
  return nav;
}


/* ---------- 다이어리·게시판 본문 (HTML 쓰기) ----------
   본문에 HTML이 있으면 꾸밈으로 보여 줘요.
   안전 필터: 허락한 태그·꾸밈만 새로 만들어 옮겨 담고,
   스크립트·클릭하면 실행되는 코드·화면을 덮는 꾸밈 같은 위험한 건 버려요.
   (방명록은 여기를 쓰지 않아서 계속 글자만 보여요) */
const RichText = (() => {
  // 그대로 살려 주는 태그
  const KEEP = new Set([
    'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'ins', 'mark', 'small', 'big', 'sub', 'sup',
    'br', 'wbr', 'p', 'div', 'span', 'font', 'center', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'blockquote', 'pre', 'code', 'kbd', 'q', 'cite', 'abbr', 'hr', 'ul', 'ol', 'li', 'dl', 'dt', 'dd',
    'a', 'img', 'figure', 'figcaption', 'details', 'summary', 'marquee', 'ruby', 'rt', 'rp',
    'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'iframe',
  ]);
  // 안에 든 것까지 통째로 버리는 태그 (나머지 모르는 태그는 껍데기만 벗기고 글자는 남겨요)
  const DROP = new Set([
    'script', 'style', 'noscript', 'template', 'object', 'embed', 'applet', 'frame', 'frameset',
    'form', 'input', 'button', 'select', 'textarea', 'svg', 'math', 'link', 'meta', 'base', 'title', 'head',
  ]);
  // 줄 단위로 놓이는 태그 (이 앞뒤의 엔터는 줄바꿈으로 치지 않아요)
  const BLOCK = new Set([
    'p', 'div', 'center', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'hr', 'ul', 'ol', 'li',
    'dl', 'dt', 'dd', 'figure', 'figcaption', 'details', 'summary', 'marquee', 'iframe',
    'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  ]);
  // 안에 글자가 오면 안 되는 태그 (줄맞춤용 빈칸·엔터는 버려요)
  const NO_TEXT = new Set(['ul', 'ol', 'dl', 'table', 'thead', 'tbody', 'tfoot', 'tr']);

  // 태그별로 남겨 주는 속성
  const ATTRS = {
    '*': ['title', 'style', 'align', 'dir', 'lang'],
    a: ['href'],
    img: ['src', 'alt', 'width', 'height'],
    font: ['color', 'size', 'face'],
    table: ['width', 'border', 'cellpadding', 'cellspacing', 'bgcolor'],
    tr: ['bgcolor', 'valign'],
    td: ['colspan', 'rowspan', 'width', 'bgcolor', 'valign'],
    th: ['colspan', 'rowspan', 'width', 'bgcolor', 'valign'],
    ol: ['start', 'type', 'reversed'],
    li: ['value'],
    details: ['open'],
    marquee: ['direction', 'behavior', 'scrollamount', 'scrolldelay', 'loop', 'width', 'height', 'bgcolor'],
    iframe: ['src', 'width', 'height', 'title'],
  };
  const VALUE_OK = {
    width: /^\d+(\.\d+)?%?$/,
    height: /^\d+(\.\d+)?%?$/,
    border: /^\d+$/, cellpadding: /^\d+$/, cellspacing: /^\d+$/,
    colspan: /^\d+$/, rowspan: /^\d+$/, start: /^-?\d+$/, value: /^-?\d+$/,
    scrollamount: /^\d+$/, scrolldelay: /^\d+$/, loop: /^-?\d+$/,
    size: /^[+-]?[1-7]$/,
    color: /^[#\w\s(),.%-]+$/, bgcolor: /^[#\w\s(),.%-]+$/,
    face: /^[^<>(){};:]+$/,
    align: /^(left|right|center|justify|top|middle|bottom)$/i,
    valign: /^(top|middle|bottom|baseline)$/i,
    direction: /^(left|right|up|down)$/i,
    behavior: /^(scroll|slide|alternate)$/i,
    type: /^[1aAiI]$/,
    dir: /^(ltr|rtl|auto)$/i,
  };

  // style="..." 안에서 허락하는 꾸밈 (position처럼 화면을 덮을 수 있는 건 빠져 있어요)
  const CSS_PREFIX = [
    'color', 'background', 'font', 'text-', 'line-height', 'letter-spacing', 'word-spacing', 'white-space',
    'margin', 'padding', 'border', 'outline', 'width', 'height', 'min-', 'max-', 'display', 'vertical-align',
    'float', 'clear', 'opacity', 'box-shadow', 'list-style', 'overflow', 'image-rendering', 'object-fit',
    'aspect-ratio', 'gap', 'row-gap', 'column-gap', 'justify-content', 'align-items', 'flex', 'writing-mode',
    'box-sizing', 'filter', 'word-break', 'overflow-wrap',
  ];
  // 바깥 사진·파일을 몰래 불러오거나 코드를 끼워 넣을 수 있는 값은 버려요
  const CSS_BAD = /url\s*\(|image-set|image\s*\(|expression|javascript:|@import|\\|<|>/i;

  // 영상은 유튜브·스포티파이 '퍼가기' 주소만 받아요
  const EMBEDS = [
    { re: /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\/[\w-]+([?#][^\s"'<>]*)?$/i, cls: 'rich-video' },
    { re: /^https:\/\/open\.spotify\.com\/embed\/[\w/-]+([?#][^\s"'<>]*)?$/i, cls: 'rich-music' },
  ];

  const looksLikeHTML = (text) => /<[a-z!/][^>]*>|&(#\d+|#x[\da-f]+|[a-z]+\d*);/i.test(text);

  const tagOf = (node) => (node && node.nodeType === 1 ? node.localName : '');
  const isBlock = (node) => BLOCK.has(tagOf(node)) || DROP.has(tagOf(node));

  // 주석(<!-- -->)은 건너뛰고 옆 노드를 찾아요
  function sibling(node, dir) {
    let n = node[dir];
    while (n && n.nodeType === 8) n = n[dir];
    return n;
  }

  function copyStyle(from, to) {
    const st = from.style;
    if (!st) return;
    for (let i = 0; i < st.length; i += 1) {
      const prop = st[i];
      const value = st.getPropertyValue(prop);
      if (!CSS_PREFIX.some((p) => prop.startsWith(p))) continue;
      if (CSS_BAD.test(value)) continue;
      to.style.setProperty(prop, value, st.getPropertyPriority(prop));
    }
  }

  function safeLink(href) {
    const url = href.trim();
    if (url.startsWith('#')) return { url, outside: false };
    if (/^(https?:|mailto:)/i.test(url)) return { url, outside: true };
    return null;
  }

  function copyElement(src) {
    const tag = src.localName;
    let dst;

    if (tag === 'iframe') {
      const url = (src.getAttribute('src') || '').trim();
      const embed = EMBEDS.find((e) => e.re.test(url));
      if (!embed) return null;
      dst = document.createElement('iframe');
      dst.src = url;
      dst.className = embed.cls;
      dst.title = src.getAttribute('title') || '퍼온 영상';
      dst.loading = 'lazy';
      dst.referrerPolicy = 'strict-origin-when-cross-origin';
      dst.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture');
      dst.setAttribute('allowfullscreen', '');
      dst.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox');
      if (embed.cls === 'rich-music') {
        const h = src.getAttribute('height');
        dst.height = h && /^\d+$/.test(h) ? h : '152';
      }
      return dst;
    }

    dst = document.createElement(tag);
    const allowed = [...ATTRS['*'], ...(ATTRS[tag] || [])];

    for (const name of allowed) {
      if (!src.hasAttribute(name)) continue;
      const value = src.getAttribute(name);

      if (name === 'style') { copyStyle(src, dst); continue; }

      if (name === 'href') {
        const link = safeLink(value);
        if (!link) continue;
        dst.setAttribute('href', link.url);
        if (link.outside) {
          dst.target = '_blank';
          dst.rel = 'noopener noreferrer nofollow';
        }
        continue;
      }

      if (name === 'src') {
        if (!/^https?:\/\//i.test(value.trim())) continue;
        dst.setAttribute('src', value.trim());
        dst.loading = 'lazy';
        dst.decoding = 'async';
        dst.referrerPolicy = 'no-referrer';
        continue;
      }

      if (VALUE_OK[name] && !VALUE_OK[name].test(value.trim())) continue;
      dst.setAttribute(name, value);
    }

    if (tag === 'img' && !dst.hasAttribute('src')) return null;
    return dst;
  }

  // 글자 속 엔터를 줄바꿈(<br>)으로 바꿔요. 태그로 줄이 이미 나뉘는 자리의 엔터는 빼요.
  function copyText(src, parentTag, out) {
    let text = src.data;
    if (NO_TEXT.has(parentTag)) {
      if (text.trim()) out.append(text.trim());
      return;
    }
    const prev = sibling(src, 'previousSibling');
    const next = sibling(src, 'nextSibling');
    const atStart = prev ? (isBlock(prev) || tagOf(prev) === 'br') : true;
    const atEnd = next ? isBlock(next) : true;
    if (enterIsSpace) {
      // 붙여 넣은 웹페이지·HTML 블록 코드: 엔터는 그냥 빈칸이에요 (줄 사이 빈칸만 있는 조각은 버려요)
      text = text.replace(/[ \t]*\r?\n[ \t]*/g, ' ');
      if (!text.trim() && (atStart || atEnd)) return;
      out.append(text);
      return;
    }
    if (atStart) text = text.replace(/^[ \t]*\r?\n/, '');
    if (atEnd) text = text.replace(/\r?\n[ \t]*$/, '');

    text.split(/\r?\n/).forEach((line, i) => {
      if (i > 0) out.append(document.createElement('br'));
      if (line) out.append(line);
    });
  }

  function copyChildren(from, to, inPre) {
    for (const node of from.childNodes) {
      if (node.nodeType === 3) {
        if (inPre) to.append(node.data);
        else copyText(node, tagOf(from), to);
        continue;
      }
      if (node.nodeType !== 1) continue;

      const tag = node.localName;
      if (DROP.has(tag)) continue;
      if (!KEEP.has(tag)) {
        copyChildren(node, to, inPre);  // 모르는 태그는 껍데기만 벗겨요
        continue;
      }
      const copy = copyElement(node);
      if (!copy) continue;
      if (tag !== 'iframe') copyChildren(node, copy, inPre || tag === 'pre');
      to.append(copy);
    }
  }

  // 본문 글을 화면에 붙일 상자로 만들어요
  //   mode 'auto'  예전 글: HTML이 없으면 글자 그대로, 엔터는 줄바꿈
  //        'html'  늘 HTML로 읽어요 (보이는 대로 꾸민 글), 엔터는 줄바꿈
  //        'paste' 늘 HTML로 읽고, 엔터는 빈칸 (붙여 넣은 웹페이지·HTML 블록 코드)
  let enterIsSpace = false;
  function render(text, className = 'post-text', mode = 'auto') {
    const box = el('div', className);
    const body = String(text ?? '');
    if (mode === 'auto' && !looksLikeHTML(body)) {
      box.textContent = body;  // HTML이 없으면 예전처럼 글자 그대로
      return box;
    }
    box.classList.add('rich');
    const doc = new DOMParser().parseFromString(TT.html(body), 'text/html');  // 화면 밖에서만 읽어서, 이 단계에선 아무것도 실행되지 않아요
    enterIsSpace = mode === 'paste';
    try {
      copyChildren(doc.body, box, false);
    } finally {
      enterIsSpace = false;
    }
    return box;
  }

  return { render, looksLikeHTML };
})();

/* ---------- 게시판 HTML 블록 ----------
   쓴 HTML 코드를 고친 그대로 보여 줘요 (<style>, 배경 그림, 글꼴, 스크립트까지).
   대신 홈피와 분리된 칸(iframe) 안에서 보여 줘서,
   블록 안의 꾸밈이 홈피 모양을 망가뜨리거나 주인 로그인 정보에 손대지 못해요.
   칸 높이는 안의 내용에 맞춰 저절로 늘었다 줄었다 해요. */
const HtmlBlock = (() => {
  const frames = new Set();
  const codes = new WeakMap();  // 칸 → 그 칸에 그릴 코드

  // 칸이 보내는 말
  //   htmlBlockReady  "준비됐어요" → 그릴 코드를 보내 줘요
  //   htmlBlockHeight "내 높이는 몇 px이에요" → 칸 높이를 맞춰요
  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    const height = data.htmlBlockHeight;
    const ready = data.htmlBlockReady === true;
    if (!ready && (typeof height !== 'number' || !Number.isFinite(height))) return;
    for (const frame of frames) {
      if (!frame.isConnected) { frames.delete(frame); continue; }
      if (frame.contentWindow !== event.source) continue;
      if (ready) frame.contentWindow.postMessage({ htmlBlockCode: codes.get(frame) || '' }, '*');
      else frame.style.height = `${Math.min(Math.max(Math.ceil(height), 20), 40000)}px`;
    }
  });

  // 블록 앞뒤에 붙는 기본 틀: 링크는 새 탭, 사진 퍼오기가 잘 되게 (꾸밈은 없어요)
  const HEAD = '<!DOCTYPE html><html><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<meta name="referrer" content="no-referrer">'
    + '<base target="_blank">'
    // 갈무리 글꼴: 홈피와 같은 파일 (vendor/galmuri)
    + `<link rel="stylesheet" href="${new URL('vendor/galmuri/galmuri.css', location.href).href}">`
    + '<style>html,body{margin:0;background:transparent}'
    + 'body{display:flow-root;font-family:Galmuri11,sans-serif;font-size:12px;line-height:1.8;color:#4a2b4f;word-break:break-word}'
    + 'img{max-width:100%}</style></head><body>';
  const TAIL = '<script>(function(){var last=0;function send(){var b=document.body;if(!b)return;'
    + 'var h=Math.max(b.scrollHeight,b.getBoundingClientRect().bottom+(parseFloat(getComputedStyle(b).marginBottom)||0));'
    + 'h=Math.ceil(h);if(h!==last){last=h;parent.postMessage({htmlBlockHeight:h},"*");}}'
    + 'if(window.ResizeObserver)new ResizeObserver(send).observe(document.body);'
    + 'addEventListener("load",send);setTimeout(send,300);send();})();<\/script></body></html>';

  // 칸은 따로 있는 문서(html-block.html)를 열고, 준비됐다고 하면 코드를 보내 줘서 그리게 해요.
  // (srcdoc으로 바로 넣으면 홈피의 화면 보호 규칙(CSP)을 물려받아서 블록 안의 스크립트·꾸밈이 막혀요)
  function render(code) {
    const frame = document.createElement('iframe');
    frame.className = 'html-block';
    frame.title = 'HTML 블록';
    // 스크립트는 돌지만 홈피와는 다른 곳으로 취급돼요 (allow-same-origin 없음)
    frame.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
    frame.referrerPolicy = 'no-referrer';
    codes.set(frame, HEAD + String(code ?? '') + TAIL);
    frame.src = 'html-block.html';
    frames.add(frame);
    return frame;
  }

  return { render };
})();

// 글(게시판·다이어리) 본문 형식
//   rich  보이는 대로 꾸민 글. 꾸민 HTML을 저장하고, 보여 줄 땐 안전 거르개를 거쳐요
//   html  HTML 블록. 코드를 고친 그대로, 홈피와 분리된 칸 안에서 보여 줘요
//   text  글자 그대로 (잠깐 쓰던 형식이에요. 고치면 rich로 바뀌어요)
//   없음  예전 글. 예전 방식 그대로 보여 줘요
function renderPostBody(post) {
  const body = String(post.body ?? '');
  if (post.format === 'html') {
    const box = el('div', 'post-html');
    box.append(HtmlBlock.render(body));
    return box;
  }
  if (post.format === 'rich') {
    const box = RichText.render(body, 'post-text', 'html');
    box.classList.add('keep-spaces');
    return box;
  }
  if (post.format === 'text') return el('div', 'post-text', body);
  return RichText.render(body);
}

const escHTML = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// 링크·사진 주소: https:// 를 안 붙였으면 붙여 줘요
function fixURL(text) {
  const url = String(text || '').trim();
  if (!url) return '';
  if (/^(https?:|mailto:|#)/i.test(url)) return url;
  if (url.startsWith('//')) return `https:${url}`;
  return `https://${url}`;
}

// 유튜브 주소(또는 퍼가기 코드)에서 영상 번호를 꺼내 퍼가기 주소로 만들어요
function youtubeEmbed(input) {
  const text = String(input || '').trim();
  const src = (text.match(/src=["']([^"']+)["']/i) || [])[1] || text;
  const m = src.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{6,})/i);
  return m ? `https://www.youtube.com/embed/${m[1]}` : '';
}

/* ---------- 글쓰기 단추 이름 ----------
   글쓰기 칸 단추줄에 보이는 글자예요. 디자인을 입힐 때 그림(아이콘)으로 바꿔도 돼요. */
const TOOL_LABELS = {
  quote: '인용', code: '코드', hr: '가로줄', ul: '•목록', ol: '1.목록',
  left: '왼쪽', center: '가운데', right: '오른쪽', undo: '되돌리기', redo: '다시',
  table: '표', image: '사진', video: '영상', link: '링크', size: '크기',
  fold: '접기', marquee: '흐르기', br: '줄바꿈', eye: '미리보기',
};

function toolLabel(name) {
  return textIcon(TOOL_LABELS[name] || name);
}

function textIcon(text, className = '') {
  const span = el('span', `tool-text ${className}`.trim(), text);
  span.setAttribute('aria-hidden', 'true');
  return span;
}

const TEXT_COLORS = [
  ['보라', '#7b5ae0'], ['진한 보라', '#5a3dbf'], ['하늘', '#2a9fd8'], ['파랑', '#2a5fbf'],
  ['분홍', '#e0559b'], ['빨강', '#e04848'], ['주황', '#f08a24'], ['초록', '#3aa55a'],
  ['회색', '#8a97a5'], ['검정 (기본 글자색)', '#000000'],
];

// 글자 크기: 브라우저의 font size 1~6 자리를 빌려 쓰고, 바로 px 크기로 바꿔 둬요
const TEXT_SIZES = [['아주 작게', 11], ['작게', 13], ['보통', 16], ['크게', 20], ['아주 크게', 26], ['왕 크게', 36]];
const SIZE_WORDS = ['x-small', 'small', 'medium', 'large', 'x-large', 'xx-large', 'xxx-large'];

/* ---------- 글쓰기 칸 (게시판·다이어리) ----------
   위에 기능별로 묶은 단추줄이 있어요. 단추에 마우스를 올리면 이름이 나와요.
   평소엔 보이는 대로 꾸미는 칸이고, [HTML]을 누르면 코드를 직접 쓰는 HTML 블록이 돼요.
   HTML 블록일 때는 같은 단추가 코드를 끼워 넣고, [미리보기]로 손님에게 보일 모습을 봐요. */
function bodyEditor(existing, placeholder = '내용을 적어요') {
  let format = existing?.format === 'html' ? 'html' : 'rich';
  let previewing = false;
  let lastRange = null;  // 보이는 대로 칸에서 마지막으로 고른 자리 (팝업에 글자를 치면 잃어버리니까 기억해 둬요)
  let pendingSize = 16;
  let lastColor = TEXT_COLORS[0][1];

  const wrap = el('div', 'body-editor');
  const shell = el('div', 'editor-shell');
  const bar = el('div', 'editor-toolbar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', '글 꾸미기');
  const pop = el('div', 'tool-pop');
  pop.hidden = true;

  const rich = el('div', 'post-text rich keep-spaces wysiwyg');
  rich.contentEditable = 'true';
  rich.spellcheck = false;
  rich.setAttribute('role', 'textbox');
  rich.setAttribute('aria-multiline', 'true');
  rich.setAttribute('aria-label', '내용');
  rich.dataset.placeholder = placeholder;

  const area = textArea('', '<b>HTML 코드를 적거나 붙여 넣어요</b>', () => {}, 14);
  area.classList.add('code-area');
  area.spellcheck = false;
  area.setAttribute('aria-label', 'HTML 코드');

  const preview = el('div', 'html-preview');
  preview.hidden = true;
  const hint = el('p', 'rich-hint');
  const status = el('p', 'editor-status');
  status.setAttribute('role', 'status');

  /* --- 보이는 대로 칸 --- */

  // 저장된 글 → 보이는 대로 칸에 넣을 HTML
  function editorHTMLFrom(post) {
    if (!post || post.format === 'html') return '';
    const body = String(post.body ?? '');
    if (post.format === 'text') return escHTML(body);
    return RichText.render(body, '', post.format === 'rich' ? 'html' : 'auto').innerHTML;
  }

  // 칸 안에서 고치기 쉽게: 접은 글은 펼치고, 흐르는 글씨는 멈춘 상자로 보여 줘요
  function prepareRich() {
    rich.querySelectorAll('details').forEach((d) => { d.open = true; });
    rich.querySelectorAll('marquee').forEach((m) => {
      const box = el('div', 'ed-marquee');
      for (const a of [...m.attributes]) {
        box.setAttribute(a.name === 'style' ? 'style' : `data-m-${a.name}`, a.value);
      }
      box.append(...m.childNodes);
      m.replaceWith(box);
    });
    fixSizes();
    markEmpty();
  }

  // 글자 크기 자리표(font size 1~7)를 진짜 px 크기로 바꿔요
  function fixSizes() {
    rich.querySelectorAll('font[size]').forEach((f) => {
      const n = Number(f.getAttribute('size'));
      const px = (TEXT_SIZES[n - 1] || [])[1] || pendingSize;
      const span = el('span');
      span.style.fontSize = `${px}px`;
      if (f.getAttribute('color')) span.style.color = f.getAttribute('color');
      span.append(...f.childNodes);
      f.replaceWith(span);
    });
    rich.querySelectorAll('[style*="font-size"]').forEach((n) => {
      const i = SIZE_WORDS.indexOf(n.style.fontSize);
      if (i >= 0) n.style.fontSize = `${(TEXT_SIZES[i] || [])[1] || pendingSize}px`;
    });
  }

  function markEmpty() {
    const empty = !rich.textContent.trim() && !rich.querySelector('img, iframe, hr, table, li');
    rich.classList.toggle('is-empty', empty);
    return empty;
  }

  function richValue() {
    fixSizes();
    if (markEmpty()) return '';
    const copy = rich.cloneNode(true);
    copy.querySelectorAll('details').forEach((d) => d.removeAttribute('open'));
    copy.querySelectorAll('div.ed-marquee').forEach((box) => {
      const m = document.createElement('marquee');
      for (const a of [...box.attributes]) {
        if (a.name === 'style') m.setAttribute('style', a.value);
        else if (a.name.startsWith('data-m-')) m.setAttribute(a.name.slice(7), a.value);
      }
      m.append(...box.childNodes);
      box.replaceWith(m);
    });
    return copy.innerHTML;
  }

  function selectionInRich() {
    const sel = getSelection();
    if (!sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    return rich.contains(range.commonAncestorContainer) ? range : null;
  }

  // 단추를 누르면: 칸으로 돌아가서 기억해 둔 자리를 다시 고르고, 명령을 실행해요
  function exec(command, value = null, css = false) {
    // 팝업 칸에 글자를 치다 왔으면, 칸으로 돌아올 때 커서가 맨 앞으로 가 버려요. 그래서 기억해 둔 자리로 돌려놔요
    const stayed = document.activeElement === rich && selectionInRich();
    rich.focus();
    if (lastRange && !stayed) {
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(lastRange);
    }
    document.execCommand('styleWithCSS', false, css);
    document.execCommand(command, false, command === 'insertHTML' ? TT.html(value) : value);
    fixSizes();
    markEmpty();
    updateStates();
  }

  // 표·영상·접은 글·흐르는 글씨처럼 한 줄을 통째로 차지하는 것은 지금 줄 아래에 끼워 넣어요
  // (브라우저 기본 기능으로 넣으면 줄 중간에서 모양이 깨져서 직접 넣어요)
  const BLOCK_TAG = /^(div|p|h[1-6]|blockquote|pre|ul|ol|table|details|hr|iframe|figure|center|marquee)$/i;
  const isBlockNode = (node) => node.nodeType === 1 && BLOCK_TAG.test(node.localName);

  function insertBlock(html, keepSelection = false) {
    const stayed = document.activeElement === rich && selectionInRich();
    rich.focus();
    const range = stayed || lastRange;
    const tpl = document.createElement('template');
    tpl.innerHTML = TT.html(html);
    const nodes = [...tpl.content.childNodes];
    if (range && !range.collapsed && !keepSelection) range.deleteContents();

    let top = range && rich.contains(range.endContainer) ? range.endContainer : null;
    while (top && top !== rich && top.parentNode !== rich) top = top.parentNode;
    if (!top || top === rich) {
      rich.append(...nodes);
    } else if (isBlockNode(top)) {
      const emptyLine = top.localName === 'div' && !top.textContent.trim() && !top.querySelector('img, iframe, table, hr');
      if (emptyLine) top.replaceWith(...nodes);
      else top.after(...nodes);
    } else {
      // 글자가 칸에 바로 놓인 줄: 줄 끝(다음 줄바꿈)까지 가서 그 뒤에 넣어요
      while (top.nextSibling && !isBlockNode(top.nextSibling) && top.nextSibling.nodeName !== 'BR') top = top.nextSibling;
      if (top.nextSibling && top.nextSibling.nodeName === 'BR') top = top.nextSibling;
      top.after(...nodes);
    }

    // 아래에 빈 줄을 하나 두고 커서를 거기로 옮겨요
    const next = el('div');
    next.append(el('br'));
    nodes[nodes.length - 1].after(next);
    const caret = document.createRange();
    caret.setStart(next, 0);
    caret.collapse(true);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(caret);
    lastRange = caret.cloneRange();
    markEmpty();
    updateStates();
  }

  function selectedHTML() {
    const range = selectionInRich() || lastRange;
    if (!range || range.collapsed) return '';
    const box = el('div');
    box.append(range.cloneContents());
    return box.innerHTML;
  }

  const isOn = (command) => {
    try { return document.queryCommandState(command); } catch { return false; }
  };
  const blockIs = (tag) => {
    try { return String(document.queryCommandValue('formatBlock')).toLowerCase() === tag; } catch { return false; }
  };
  const insideTag = (tag) => {
    const range = selectionInRich();
    let node = range && range.startContainer;
    while (node && node !== rich) {
      if (node.nodeType === 1 && node.localName === tag) return true;
      node = node.parentNode;
    }
    return false;
  };
  const toggleBlock = (tag) => exec('formatBlock', blockIs(tag) || insideTag(tag) ? 'div' : tag);

  /* --- HTML 코드 칸 --- */

  // 고른 글자가 있으면 그 글자를 감싸고, 없으면 보기 글자를 넣어서 골라 둬요 (Ctrl+Z로 되돌릴 수 있어요)
  function insertCode(before, after = '', sample = '') {
    area.focus();
    const { selectionStart: s, selectionEnd: e, value } = area;
    const inner = value.slice(s, e) || sample;
    const text = before + inner + after;
    if (!document.execCommand('insertText', false, text)) {
      area.setRangeText(text, s, e, 'end');
      area.dispatchEvent(new Event('input'));
    }
    area.setSelectionRange(s + before.length, s + before.length + inner.length);
  }

  // 보이는 대로 → 코드로 바꿀 때 줄을 나눠서 읽기 쉽게
  const prettyHTML = (html) => html.replace(
    /(<\/(?:div|p|h[1-6]|blockquote|pre|ul|ol|li|table|tr|details|summary|marquee)>|<br\s*\/?>|<hr\s*\/?>)(?!\n)/gi,
    '$1\n',
  );

  /* --- 사진 올리기 (사진 단추 · 붙여 넣기 · 끌어다 놓기) --- */

  async function uploadImage(file) {
    status.textContent = '사진을 올리는 중이에요…';
    try {
      const id = await uploadSmall(file, 1200, true);
      const src = await Store.photoURL(id);
      status.textContent = '';
      return src;
    } catch (err) {
      status.textContent = err.message || UPLOAD_HELP;
      return '';
    }
  }

  function insertImage(src) {
    if (!src) return;
    if (format === 'html') insertCode(`<img src="${escHTML(src)}">`);
    else exec('insertHTML', `<img src="${escHTML(src)}" alt="">`);
  }

  rich.addEventListener('paste', async (event) => {
    const data = event.clipboardData;
    if (!data) return;
    const html = data.getData('text/html');
    const file = [...data.files].find((f) => f.type.startsWith('image/'));
    event.preventDefault();
    if (file && !html) {
      const range = selectionInRich()?.cloneRange();
      insertImageAt(range, await uploadImage(file));
      return;
    }
    // 웹페이지에서 복사한 글은 홈피에서 보일 모습 그대로 걸러서 넣어요
    const clean = html
      ? RichText.render(html, '', 'paste').innerHTML
      : escHTML(data.getData('text/plain')).replace(/\r?\n/g, '<br>');
    if (clean) exec('insertHTML', clean);
  });

  rich.addEventListener('drop', async (event) => {
    const file = [...(event.dataTransfer?.files || [])].find((f) => f.type.startsWith('image/'));
    if (!file) return;
    event.preventDefault();  // 사진 파일을 놓으면 그 자리에 올려서 넣어요 (페이지가 사진으로 넘어가지 않게)
    const at = document.caretRangeFromPoint?.(event.clientX, event.clientY);
    insertImageAt(at && rich.contains(at.startContainer) ? at : null, await uploadImage(file));
  });

  // 사진을 올리는 동안 커서가 움직였어도, 붙여 넣은(놓은) 자리에 넣어요
  function insertImageAt(range, src) {
    if (!src) return;
    rich.focus();
    if (range) {
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      lastRange = range;
    }
    insertImage(src);
  }

  rich.addEventListener('input', () => { fixSizes(); markEmpty(); });

  /* --- 팝업 (링크·사진·영상·글자색·글자 크기) --- */

  // 팝업 안에서 엔터를 쳐도 글 전체가 올라가지 않게 해요
  function popInput(placeholder, onEnter) {
    const input = el('input', 'edit-input');
    input.type = 'text';
    input.placeholder = placeholder;
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') { event.preventDefault(); onEnter(); }
    });
    return input;
  }

  function openPop(name, build) {
    if (!pop.hidden && pop.dataset.name === name) { closePop(); return; }
    // 칸에서 고른 자리를 팝업 열기 전에 기억해 둬요
    const range = selectionInRich();
    if (range) lastRange = range.cloneRange();
    pop.dataset.name = name;
    pop.replaceChildren(...build());
    pop.hidden = false;
    buttons.forEach((b, t) => b.classList.toggle('is-open', t.id === name));
    const first = pop.querySelector('input:not([type=file])');
    if (first) first.focus();
  }

  function closePop() {
    pop.hidden = true;
    pop.dataset.name = '';
    pop.replaceChildren();
    buttons.forEach((b) => b.classList.remove('is-open'));
  }

  pop.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closePop();
    (format === 'html' ? area : rich).focus();
  });

  const popTitle = (text) => el('p', 'tool-pop-title', text);
  const popRow = (...nodes) => {
    const row = el('div', 'tool-pop-row');
    row.append(...nodes);
    return row;
  };

  function linkPop() {
    const hasText = format === 'html' ? area.selectionStart !== area.selectionEnd : !!selectedHTML();
    const url = popInput('https://', () => ok());
    const label = popInput('보일 글자 (안 쓰면 주소가 그대로 보여요)', () => ok());
    const ok = () => {
      const href = fixURL(url.value);
      if (!href) { url.focus(); return; }
      const text = label.value.trim() || href;
      closePop();
      if (format === 'html') insertCode(`<a href="${escHTML(href)}">`, '</a>', text);
      else if (hasText) exec('createLink', href);
      else exec('insertHTML', `<a href="${escHTML(href)}">${escHTML(text)}</a>`);
    };
    const nodes = [popTitle(hasText ? '고른 글자에 링크를 걸어요' : '링크 넣기'), popRow(url, button('넣기', 'mini-btn', ok))];
    if (!hasText) nodes.splice(2, 0, popRow(label));
    return nodes;
  }

  function imagePop() {
    const url = popInput('https://… 사진 주소', () => ok());
    const ok = () => {
      const src = fixURL(url.value);
      if (!src) { url.focus(); return; }
      closePop();
      insertImage(src);
    };
    const file = el('input');
    file.type = 'file';
    file.accept = 'image/*';
    file.hidden = true;
    const pick = button('내 컴퓨터에서 사진 고르기', 'mini-btn', () => file.click());
    file.addEventListener('change', async () => {
      const chosen = file.files[0];
      if (!chosen) return;
      pick.disabled = true;
      const src = await uploadImage(chosen);
      closePop();
      insertImage(src);
    });
    return [
      popTitle('사진 넣기'),
      popRow(pick, file),
      popRow(url, button('넣기', 'mini-btn', ok)),
      el('p', 'tool-pop-hint', '인터넷 사진은 사진 위에서 오른쪽 클릭 → [이미지 주소 복사]로 주소를 얻을 수 있어요. 사진을 칸에 바로 붙여 넣거나 끌어다 놓아도 돼요.'),
    ];
  }

  function videoPop() {
    const url = popInput('유튜브 영상 주소 (https://youtu.be/…)', () => ok());
    const note = el('p', 'tool-pop-hint', '영상 주소창의 주소나 [공유]에 나오는 주소를 그대로 붙여 넣어요.');
    const ok = () => {
      const src = youtubeEmbed(url.value);
      if (!src) { note.textContent = '유튜브 영상 주소가 아닌 것 같아요. 다시 확인해 주세요.'; url.focus(); return; }
      closePop();
      if (format === 'html') {
        insertCode(`<iframe width="560" height="315" src="${src}" title="유튜브 영상" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`);
      } else {
        insertBlock(`<iframe class="rich-video" src="${src}" title="유튜브 영상" allowfullscreen></iframe>`);
      }
    };
    return [popTitle('유튜브 영상 넣기'), popRow(url, button('넣기', 'mini-btn', ok)), note];
  }

  function colorPop() {
    const grid = el('div', 'swatches');
    TEXT_COLORS.forEach(([name, hex]) => {
      const swatch = button('', 'swatch', () => {
        lastColor = hex;
        colorBar.style.background = hex;
        closePop();
        if (format === 'html') insertCode(`<span style="color:${hex}">`, '</span>', '글자');
        else exec('foreColor', hex, true);
      });
      swatch.style.background = hex;
      swatch.title = name;
      swatch.setAttribute('aria-label', name);
      grid.append(swatch);
    });
    return [popTitle('글자색 (글자를 고르고 눌러요)'), grid];
  }

  function sizePop() {
    const list = el('div', 'size-list');
    TEXT_SIZES.forEach(([name, px], i) => {
      const b = button('', 'mini-btn size-btn', () => {
        closePop();
        if (format === 'html') {
          insertCode(`<span style="font-size:${px}px">`, '</span>', '글자');
          return;
        }
        pendingSize = px;
        exec('fontSize', String(i + 1));
      });
      const sample = el('span', 'size-sample', '가');
      sample.style.fontSize = `${px}px`;
      b.append(sample, el('span', '', name));
      list.append(b);
    });
    return [popTitle('글자 크기 (글자를 고르고 눌러요)'), list];
  }

  /* --- 단추 목록 --- */

  const colorIcon = () => {
    const box = el('span', 'tool-color');
    box.setAttribute('aria-hidden', 'true');
    box.append(textIcon('A', 'is-bold'), colorBar);
    return box;
  };
  const colorBar = el('span', 'tool-color-bar');
  colorBar.style.background = lastColor;

  const wrapCode = (before, after, sample = '글자') => () => insertCode(before, after, sample);

  const TOOLS = [
    // 첫째 줄: 글자 · 제목 · 문단 · 목록 · 정렬 · 되돌리기
    [
      [
        { id: 'bold', tip: '굵게', icon: () => textIcon('B', 'is-bold'), rich: () => exec('bold'), on: () => isOn('bold'), code: wrapCode('<b>', '</b>') },
        { id: 'italic', tip: '기울임', icon: () => textIcon('I', 'is-italic'), rich: () => exec('italic'), on: () => isOn('italic'), code: wrapCode('<i>', '</i>') },
        { id: 'underline', tip: '밑줄', icon: () => textIcon('U', 'is-underline'), rich: () => exec('underline'), on: () => isOn('underline'), code: wrapCode('<u>', '</u>') },
        { id: 'strike', tip: '취소선', icon: () => textIcon('S', 'is-strike'), rich: () => exec('strikeThrough'), on: () => isOn('strikeThrough'), code: wrapCode('<s>', '</s>') },
      ],
      [
        { id: 'h1', tip: '큰 제목', icon: () => textIcon('H1'), rich: () => toggleBlock('h1'), on: () => blockIs('h1'), code: wrapCode('<h1>', '</h1>', '제목') },
        { id: 'h2', tip: '중간 제목', icon: () => textIcon('H2'), rich: () => toggleBlock('h2'), on: () => blockIs('h2'), code: wrapCode('<h2>', '</h2>', '제목') },
        { id: 'h3', tip: '작은 제목', icon: () => textIcon('H3'), rich: () => toggleBlock('h3'), on: () => blockIs('h3'), code: wrapCode('<h3>', '</h3>', '제목') },
      ],
      [
        { id: 'quote', tip: '인용 상자', icon: () => toolLabel('quote'), rich: () => toggleBlock('blockquote'), on: () => insideTag('blockquote'), code: wrapCode('<blockquote>', '</blockquote>') },
        { id: 'code', tip: '코드 상자 (쓴 그대로)', icon: () => toolLabel('code'), rich: () => toggleBlock('pre'), on: () => blockIs('pre'), code: wrapCode('<pre>', '</pre>') },
        { id: 'hr', tip: '가로줄', icon: () => toolLabel('hr'), rich: () => exec('insertHorizontalRule'), code: wrapCode('<hr>\n', '', '') },
      ],
      [
        { id: 'ul', tip: '점 목록', icon: () => toolLabel('ul'), rich: () => exec('insertUnorderedList'), on: () => isOn('insertUnorderedList'), code: wrapCode('<ul>\n  <li>', '</li>\n  <li>항목</li>\n</ul>\n', '항목') },
        { id: 'ol', tip: '번호 목록', icon: () => toolLabel('ol'), rich: () => exec('insertOrderedList'), on: () => isOn('insertOrderedList'), code: wrapCode('<ol>\n  <li>', '</li>\n  <li>항목</li>\n</ol>\n', '항목') },
      ],
      [
        { id: 'left', tip: '왼쪽 맞춤', icon: () => toolLabel('left'), rich: () => exec('justifyLeft', null, true), on: () => isOn('justifyLeft'), code: wrapCode('<div style="text-align:left">', '</div>') },
        { id: 'center', tip: '가운데 맞춤', icon: () => toolLabel('center'), rich: () => exec('justifyCenter', null, true), on: () => isOn('justifyCenter'), code: wrapCode('<div style="text-align:center">', '</div>') },
        { id: 'right', tip: '오른쪽 맞춤', icon: () => toolLabel('right'), rich: () => exec('justifyRight', null, true), on: () => isOn('justifyRight'), code: wrapCode('<div style="text-align:right">', '</div>') },
      ],
      [
        { id: 'undo', tip: '되돌리기 (Ctrl+Z)', icon: () => toolLabel('undo'), any: () => { (format === 'html' ? area : rich).focus(); document.execCommand('undo'); markEmpty(); } },
        { id: 'redo', tip: '다시 하기 (Ctrl+Y)', icon: () => toolLabel('redo'), any: () => { (format === 'html' ? area : rich).focus(); document.execCommand('redo'); markEmpty(); } },
      ],
    ],
    // 둘째 줄: 표 · 넣기 · 글자색/크기 · 접기/흐르기 · HTML
    [
      [
        {
          id: 'table', tip: '표 넣기', icon: () => toolLabel('table'),
          rich: () => insertBlock(`<table><tbody><tr>${'<th>제목</th>'.repeat(3)}</tr>${`<tr>${'<td><br></td>'.repeat(3)}</tr>`.repeat(2)}</tbody></table>`, true),
          code: wrapCode('<table>\n  <tr><th>제목</th><th>제목</th><th>제목</th></tr>\n  <tr><td>', '</td><td>내용</td><td>내용</td></tr>\n</table>\n', '내용'),
        },
      ],
      [
        { id: 'image', tip: '사진 넣기', icon: () => toolLabel('image'), pop: imagePop },
        { id: 'video', tip: '유튜브 영상 넣기', icon: () => toolLabel('video'), pop: videoPop },
        { id: 'link', tip: '링크 걸기', icon: () => toolLabel('link'), pop: linkPop },
      ],
      [
        { id: 'color', tip: '글자색', icon: colorIcon, pop: colorPop },
        { id: 'size', tip: '글자 크기', icon: () => toolLabel('size'), pop: sizePop },
      ],
      [
        {
          id: 'fold', tip: '접은 글 (눌러서 펼치기)', icon: () => toolLabel('fold'),
          rich: () => insertBlock(`<details open><summary>더 보기</summary><div>${selectedHTML() || '여기에 숨길 내용을 적어요'}</div></details>`),
          code: wrapCode('<details>\n<summary>더 보기</summary>\n', '\n</details>\n', '숨길 내용'),
        },
        {
          id: 'marquee', tip: '흐르는 글씨', icon: () => toolLabel('marquee'),
          rich: () => insertBlock(`<div class="ed-marquee">${selectedHTML() || '흐르는 글자'}</div>`),
          code: wrapCode('<marquee>', '</marquee>', '흐르는 글자'),
        },
      ],
      [
        { id: 'br', tip: '줄바꿈 넣기 (<br>)', icon: () => toolLabel('br'), htmlOnly: true, code: wrapCode('<br>\n', '', '') },
        { id: 'html', tip: 'HTML 블록 (코드로 직접 쓰기)', icon: () => textIcon('HTML', 'is-bold'), any: () => setFormat(format === 'html' ? 'rich' : 'html'), on: () => format === 'html' },
        { id: 'preview', tip: '미리보기 (손님에게 보일 모습)', icon: () => toolLabel('eye'), htmlOnly: true, any: () => setPreview(!previewing), on: () => previewing },
      ],
    ],
  ];

  const buttons = new Map();  // 단추 정보 → 단추

  function runTool(t) {
    if (t.pop) { openPop(t.id, t.pop); return; }
    closePop();
    if (t.any) t.any();
    else if (format === 'html') t.code?.();
    else t.rich?.();
  }

  TOOLS.forEach((rowTools) => {
    const row = el('div', 'tool-row');
    rowTools.forEach((groupTools) => {
      const group = el('div', 'tool-group');
      groupTools.forEach((t) => {
        const b = el('button', 'tool-btn');
        b.type = 'button';
        b.dataset.tip = t.tip;
        b.title = t.tip;  // 마우스를 올리면 이름이 떠요
        b.setAttribute('aria-label', t.tip);
        if (t.on) b.setAttribute('aria-pressed', 'false');
        b.append(t.icon());
        b.addEventListener('mousedown', (event) => event.preventDefault());  // 칸에서 고른 글자가 풀리지 않게
        b.addEventListener('click', () => runTool(t));
        buttons.set(t, b);
        group.append(b);
      });
      row.append(group);
    });
    bar.append(row);
  });

  // 지금 고른 글자가 굵은지, 제목인지… 단추에 눌린 표시를 해 줘요
  function updateStates() {
    buttons.forEach((b, t) => {
      if (!t.on) return;
      const html = format === 'html';
      const pressed = (t.id === 'html' || t.id === 'preview') ? t.on() : (!html && !!selectionInRich() && t.on());
      b.setAttribute('aria-pressed', String(!!pressed));
    });
  }

  let attached = false;
  function onSelectionChange() {
    if (!wrap.isConnected) {
      if (attached) document.removeEventListener('selectionchange', onSelectionChange);
      return;
    }
    attached = true;
    const range = selectionInRich();
    if (range) lastRange = range.cloneRange();
    if (format === 'rich') updateStates();
  }
  document.addEventListener('selectionchange', onSelectionChange);

  /* --- 형식 바꾸기 · 미리보기 --- */

  function setPreview(on) {
    previewing = on && format === 'html';
    area.hidden = format !== 'html' || previewing;
    preview.hidden = !previewing;
    buttons.forEach((b, t) => { b.disabled = previewing && t.id !== 'preview' && t.id !== 'html'; });
    if (previewing) {
      preview.replaceChildren(
        el('span', 'rich-preview-label', '미리보기 · 손님에게 이렇게 보여요'),
        area.value.trim() ? HtmlBlock.render(area.value) : el('p', 'empty', '(아직 비어 있어요)'),
      );
    } else {
      preview.replaceChildren();
    }
    updateStates();
  }

  function setFormat(next, first = false) {
    if (!first && next === format) return;
    if (!first && next === 'html') {
      area.value = prettyHTML(richValue());
    }
    if (!first && next === 'rich') {
      const code = area.value;
      const lost = /<style|<script|<link|<svg|url\s*\(|\sclass\s*=/i.test(code);
      if (lost && !window.confirm('보이는 대로 꾸미기로 바꾸면 <style>, 배경 그림, 스크립트 같은 코드는 빠져요.\n그래도 바꿀까요?')) return;
      rich.innerHTML = TT.html(RichText.render(code, '', 'paste').innerHTML);
      prepareRich();
    }
    format = next;
    const html = format === 'html';
    closePop();
    if (previewing) setPreview(false);
    rich.hidden = html;
    area.hidden = !html;
    wrap.classList.toggle('is-html', html);
    buttons.forEach((b, t) => { if (t.htmlOnly) b.hidden = !html; });
    hint.textContent = html
      ? 'HTML 블록: 코드가 고친 그대로 들어가요. <style>, 배경 그림, 글꼴도 다 돼요. '
        + '줄을 바꾸려면 <br>을 넣어요. [미리보기]를 누르면 손님에게 보일 모습을 볼 수 있어요. '
        + '[HTML]을 다시 누르면 보이는 대로 꾸미기로 돌아가요.'
      : '보이는 그대로 꾸며져요. 단추에 마우스를 올리면 이름이 나와요. '
        + '글자를 고르고 단추를 누르면 그 글자만 꾸며져요. [HTML]을 누르면 코드로 직접 쓸 수 있어요.';
    updateStates();
    if (!first) (html ? area : rich).focus();
  }

  if (format === 'html') area.value = String(existing?.body ?? '');
  else {
    rich.innerHTML = TT.html(editorHTMLFrom(existing));
    prepareRich();
  }
  setFormat(format, true);

  shell.append(bar, pop, rich, area, preview);
  wrap.append(el('span', 'field-label', '내용'), shell, status, hint);
  return {
    element: wrap,
    value: () => (format === 'html' ? area.value : richValue()),
    format: () => format,
    focus: () => (format === 'html' ? area : rich).focus(),
  };
}


/* ---------- 2. 저장하기 ---------- */

const saveTimers = {};
let savesInFlight = 0;  // 지금 인터넷으로 보내는 중인 저장 개수

// 주인에게 보여 주는 짧은 알림: 꾸미기 중이면 위쪽 띠에, 아니면 화면 아래 작은 쪽지로
let toastTimer = null;

function ownerMessage(text, { stay = false } = {}) {
  if (editing) {
    $('save-status').textContent = text;
    return;
  }
  const toast = $('toast');
  clearTimeout(toastTimer);
  toast.textContent = text;
  toast.hidden = !text;
  if (text && !stay) toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
}

function showSaveStatus(ok) {
  if (!owner) return;
  ownerMessage(
    ok === null ? '저장 중…'
      : ok ? '저장했어요 ✓'
        : '저장하지 못했어요 ✕ 인터넷 연결을 확인하고 다시 해 주세요.',
    { stay: ok !== true },
  );
}

async function saveNow(key) {
  clearTimeout(saveTimers[key]);
  delete saveTimers[key];
  savesInFlight += 1;
  showSaveStatus(null);
  const ok = await Store.save(key, state[key]);
  savesInFlight -= 1;
  showSaveStatus(ok);
  return ok;
}

// 글자를 칠 때마다 저장하지 않고, 손을 멈추면 잠시 뒤에 저장해요
function saveLater(key) {
  clearTimeout(saveTimers[key]);
  showSaveStatus(null);
  saveTimers[key] = setTimeout(() => saveNow(key), 500);
}

function flushSaves() {
  return Promise.all(Object.keys(saveTimers).map((key) => saveNow(key)));
}

window.addEventListener('pagehide', flushSaves);

// 아직 저장이 안 끝났는데 창을 닫으려 하면 한 번 붙잡아요
window.addEventListener('beforeunload', (event) => {
  if (Object.keys(saveTimers).length === 0 && savesInFlight === 0) return;
  flushSaves();
  event.preventDefault();
  event.returnValue = '';
});


/* ---------- 3. 메뉴 탭 ---------- */

const tabs = document.querySelectorAll('.tab');
const pages = document.querySelectorAll('.page');
const contentPanel = document.querySelector('.content-panel');

// 주소(…/#이름)에 쓰는 이름
const ADDRESS = {
  home: 'home', profile: 'profile', characters: 'characters', diary: 'diary',
  photos: 'album', board: 'board', guestbook: 'guestbook', calendar: 'calendar',
  capsule: 'timecapsule',
};

// 메뉴 탭이 따로 없는 페이지는 어느 탭에 불을 켤지 (타임캡슐은 방명록 탭 안에 있어요)
const TAB_OF = { capsule: 'guestbook' };

const PAGE_OF = Object.fromEntries(Object.entries(ADDRESS).map(([page, name]) => [name, page]));

// 사이트 이름 (config.js 의 SITE_NAME): 브라우저 탭 제목 · 사이트 제목 · 아래 저작권 줄
document.title = SITE_NAME;
document.querySelectorAll('[data-site-name]').forEach((node) => { node.textContent = SITE_NAME; });

/* 글·사진·일기마다 고유 주소가 있어요 (공유하거나 새 탭으로 열 수 있게)
     …/#board/글번호   게시판 글 하나
     …/#album/사진번호  사진 하나 (사진 페이지)
     …/#diary/일기번호  일기 하나 (펼쳐서 보여 줘요) */
let currentPage = 'home';
let photoView = null;   // 사진첩: 지금 크게 보는 사진 id (null = 목록)
let diaryFocus = null;  // 다이어리: 주소로 연 일기 id

// 사진 주소에는 파일 확장자(.jpg 같은 것)를 빼요
const photoKey = (id) => String(id).replace(/\.[a-z0-9]+$/i, '');
const findPhoto = (key) => state.photos.find((p) => p.id === key || photoKey(p.id) === key);

// 지금 보이는 화면의 주소 (예: board/abc123, album/xyz)
function routeOf(page) {
  const base = ADDRESS[page] || page;
  if (page === 'board' && boardView.mode === 'read') return `${base}/${boardView.id}`;
  if (page === 'photos' && photoView && !editing) return `${base}/${photoKey(photoView)}`;
  if (page === 'diary' && diaryFocus) return `${base}/${diaryFocus}`;
  return base;
}

// 주소창을 지금 화면에 맞춰요. 방문 기록은 늘리지 않아요
function syncAddress() {
  const route = routeOf(currentPage);
  if (location.hash !== `#${route}`) {
    try {
      history.replaceState(history.state, '', `#${route}`);
    } catch {
      // 주소를 못 바꿔도 페이지는 잘 바뀌어요
    }
  }
  showAddress();
}

// 상단바의 꾸밈 주소창에 지금 주소를 보여 줘요
function showAddress() {
  const box = $('address-text');
  if (!box) return;
  let text = location.href;
  try {
    text = decodeURI(text);
  } catch {
    // 한글 주소를 못 풀면 그대로 보여 줘요
  }
  box.textContent = text;
}

function showPage(name) {
  const from = currentPage;
  currentPage = name;
  tabs.forEach((tab) => {
    tab.setAttribute('aria-current', tab.dataset.page === (TAB_OF[name] || name) ? 'true' : 'false');
  });
  pages.forEach((page) => {
    page.classList.toggle('is-active', page.id === `page-${name}`);
  });
  contentPanel.scrollTop = 0;
  syncAddress();
  noteSeen();
  if (name !== from) enterPage(name);  // 새 페이지 창이 또각또각 열려요 (17-3)
}

// 주소(#board/abc)를 읽어서 어느 페이지의 무엇을 볼지 정해요. 페이지 이름을 돌려줘요 (모르는 주소면 null)
function readRoute() {
  let name = '';
  let key = '';
  try {
    [name = '', key = ''] = decodeURIComponent(location.hash.slice(1)).split('/');
  } catch {
    return null;
  }
  const page = PAGE_OF[name] || name;
  if (!page || !document.getElementById(`page-${page}`)) return null;
  if (page === 'board') {
    if (key) boardView = { mode: 'read', id: key };
    else if (boardView.mode === 'read') boardView = { mode: 'list' };
  }
  if (page === 'photos') photoView = key ? (findPhoto(key)?.id ?? null) : null;
  if (page === 'diary') diaryFocus = key && state.diary.some((d) => d.id === key) ? key : null;
  return page;
}

// 주소로 연 일기를 화면에 보이게
function scrollToDiaryFocus() {
  if (!diaryFocus) return;
  const entry = document.querySelector(`.diary-entry[data-id="${CSS.escape(diaryFocus)}"]`);
  entry?.scrollIntoView({ block: 'nearest' });
}

// 글 제목·사진을 누르거나, 뒤로 가기를 누르거나, 주소를 직접 바꾸면 여기로 와요
window.addEventListener('hashchange', (event) => {
  const page = readRoute();
  if (!page) return;
  if (introOpen) closeIntro();
  // 목록에서 글·사진을 열었으면 표시해 둬요 → "← 목록"이 뒤로 가기처럼 돌아가요
  const from = new URL(event.oldURL).hash.slice(1);
  if (location.hash.includes('/') && from === (ADDRESS[page] || page)) {
    try { history.replaceState({ fromList: true }, ''); } catch { /* 괜찮아요 */ }
  }
  if (page === 'board') renderBoard();
  if (page === 'photos') renderGallery();
  if (page === 'diary') renderDiary();
  showPage(page);
  scrollToDiaryFocus();
});

// "← 목록": 목록에서 열었으면 뒤로 가기, 공유 주소로 바로 왔으면 목록을 새로 보여 줘요
function backToList(reset) {
  if (history.state && history.state.fromList) {
    history.back();
    return;
  }
  reset();
}

// 다른 페이지로 가는 진짜 링크 (새 탭으로 열기·주소 복사도 돼요)
function routeLink(route, className, text) {
  const a = el('a', className, text);
  a.href = `#${route}`;
  return a;
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    // 탭을 누르면 글·사진 하나 보기에서 목록으로 돌아가요
    const page = tab.dataset.page;
    if (page === 'board' && boardView.mode === 'read') {
      boardView = { mode: 'list' };
      renderBoard();
    }
    if (page === 'photos' && photoView) {
      photoView = null;
      renderGallery();
    }
    if (page === 'diary' && diaryFocus) {
      diaryFocus = null;
      renderDiary();
    }
    showPage(page);
  });
});


/* ---------- 4. 주인 로그인 · 꾸미기 모드 ----------
   로그인만 하면: 새 일기·글쓰기·사진 올리기 버튼, 글마다 수정·삭제 버튼이 보여요 (네이버 블로그처럼).
   "✎ 꾸미기"를 누르면: 이름·소개글·프로필 항목·BGM·디데이 같은 홈페이지 꾸밈을 고칠 수 있어요.
   로그인 안 한 손님에게는 이런 버튼이 하나도 안 보여요. */

let loadFailed = false;  // 처음에 저장소에서 못 불러왔으면 쓰기를 막아요 (빈 내용으로 덮어쓰지 않게)

// 글을 쓰고 고칠 수 있는지 (주인으로 로그인했고, 내용도 잘 불러왔을 때)
function canWrite() {
  return owner && !loadFailed;
}

function updateOwnerUI() {
  document.body.classList.toggle('owner', owner);
  $('edit-toggle').textContent = !owner ? '✎ 주인 로그인' : editing ? '✎ 꾸미기 끝내기' : '✎ 꾸미기';
  $('owner-links').hidden = !owner;
}

function setOwner(on) {
  const changed = owner !== on;
  owner = on;
  updateOwnerUI();
  renderAll();
  // 로그인·로그아웃하면 비밀글처럼 주인만 보는 내용이 달라지니 다시 불러와요
  if (changed) reloadPrivateLists();
  if (changed) refreshMember();  // 방명록 쓰는 칸 (주인 / 회원 / 손님)도 다시 맞춰요
  updateTabBadges();
  noteSeen();
}

function setEditing(on) {
  if (!on) flushSaves();
  editing = on;
  document.body.classList.toggle('editing', on);
  $('edit-bar').hidden = !on;
  $('save-status').textContent = '';
  if (on) ownerMessage('');
  updateOwnerUI();
  renderAll();
}

// 다른 사이트가 우리 홈피를 자기 페이지 안(iframe)에 넣어 놓고, 투명하게 덮어서 주인이
// 모르는 사이에 삭제 버튼 같은 걸 누르게 하는 수법(클릭재킹)이 있어요.
// 그래서 다른 페이지 안에 들어 있을 때는 주인 모드를 아예 켜지 않아요.
const FRAMED = (() => {
  try { return window.top !== window.self; } catch { return true; }
})();

$('edit-toggle').addEventListener('click', async () => {
  if (FRAMED) {
    let host = location.host;
    try { if (SITE_URL) host = new URL(SITE_URL).host; } catch { /* 주소가 이상하면 지금 주소 */ }
    showNotice(`다른 사이트 안에서는 주인 로그인을 할 수 없어요. 주소창에 ${host} 를 직접 열어 주세요.`);
    return;
  }
  if (loadFailed) {
    showNotice('인터넷 저장소에 연결되지 않아서 지금은 고칠 수 없어요. 새로고침해 주세요.');
    return;
  }
  if (!owner) {
    if (await Store.isOwner()) setOwner(true);  // 이미 로그인돼 있던 경우
    else openLogin();
    return;
  }
  setEditing(!editing);
});

$('edit-done').addEventListener('click', () => setEditing(false));

// 로그아웃: 쓰던 글이 있으면 한 번은 멈추고 알려 줘요. 한 번 더 누르면 그냥 나가요.
let logoutArmed = false;

async function logout() {
  const hasDraft = diaryEditId !== null || boardView.mode === 'write';
  if (hasDraft && !logoutArmed) {
    logoutArmed = true;
    ownerMessage('쓰던 글이 아직 올라가지 않았어요. 한 번 더 누르면 올리지 않고 로그아웃해요.', { stay: true });
    setTimeout(() => { logoutArmed = false; }, 4000);
    return;
  }
  logoutArmed = false;

  await flushSaves();
  // 이미 보내는 중인 저장이 끝날 때까지 잠깐 기다려요 (최대 5초)
  for (let i = 0; i < 50 && savesInFlight > 0; i += 1) await new Promise((r) => setTimeout(r, 100));

  diaryEditId = null;
  if (boardView.mode === 'write') boardView = { mode: 'list' };
  catManagerOpen = false;
  editing = false;
  document.body.classList.remove('editing');
  $('edit-bar').hidden = true;
  await Store.signOut();
  setOwner(false);
  ownerMessage('');
}

$('logout').addEventListener('click', logout);
$('foot-logout').addEventListener('click', logout);

// 주인 로그인 창
//   1단계 이메일·비밀번호 → (인증 앱을 등록해 뒀으면) 2단계 인증 앱 숫자 6자리
const loginDialog = $('login');
let loginStep = 'password';  // 'password' | 'code'
let loginDone = false;       // 로그인까지 다 끝났는지 (창을 닫을 때 반쯤 된 로그인을 지울지 정해요)

function showLoginStep(step) {
  loginStep = step;
  const pw = step === 'password';
  $('login-pw-step').hidden = !pw;
  $('login-email').disabled = !pw;
  $('login-password').disabled = !pw;
  $('login-code-step').hidden = pw;
  $('login-code').disabled = pw;
  $('login-code').required = !pw;
  $('login-code').value = '';
  $('login-submit').textContent = pw ? '로그인' : '확인';
  (pw ? $('login-email') : $('login-code')).focus();
}

async function openLogin() {
  loginDone = false;
  $('login-msg').textContent = '';
  loginDialog.showModal();
  // 비밀번호까지는 해 둔 로그인이 남아 있으면 바로 숫자 칸으로 가요
  if (await Store.needsCode()) {
    showLoginStep('code');
    $('login-msg').textContent = '휴대폰 인증 앱에 보이는 숫자 6자리를 넣어 주세요.';
  } else {
    showLoginStep('password');
  }
}

$('login-cancel').addEventListener('click', () => loginDialog.close());

// 숫자를 넣다가 창을 닫으면, 비밀번호까지만 된 로그인은 이 브라우저에서 지워요
loginDialog.addEventListener('close', () => {
  if (!loginDone && loginStep === 'code') Store.cancelSignIn().then(refreshMember);
  $('login-form').reset();
});

function loginSucceeded() {
  loginDone = true;
  loginDialog.close();
  setOwner(true);
  ownerMessage('주인으로 로그인했어요 ♥ 이제 글쓰기 버튼이 보여요');
}

$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = $('login-submit');
  if (submit.disabled) return;
  submit.disabled = true;
  $('login-msg').textContent = '확인하는 중…';

  if (loginStep === 'code') {
    const result = await Store.verifyLoginCode($('login-code').value.trim());
    submit.disabled = false;
    if (result.ok) { loginSucceeded(); return; }
    if (result.retry) {
      $('login-msg').textContent = result.message;
      $('login-code').select();
      return;
    }
    showLoginStep('password');
    $('login-msg').textContent = result.message;
    return;
  }

  const result = await withCaptcha(
    (token) => Store.signIn(form.elements.email.value.trim(), form.elements.password.value, token),
    $('login-captcha'), $('login-msg'),
  );
  submit.disabled = false;
  if (result.needCode) {
    form.elements.password.value = '';
    showLoginStep('code');
    $('login-msg').textContent = '비밀번호가 맞아요. 이제 휴대폰 인증 앱에 보이는 숫자 6자리를 넣어 주세요.';
    return;
  }
  if (!result.ok) {
    $('login-msg').textContent = result.message;
    refreshMember();  // 회원으로 로그인돼 있었다면 로그인이 풀렸을 수 있어요
    return;
  }
  loginSucceeded();
});


/* ---------- 2단계 인증 등록 창 (꾸미기 띠의 "2단계 인증") ----------
   휴대폰 인증 앱(Google Authenticator 같은 것)으로 QR을 찍어 등록해 두면,
   다음 로그인부터는 비밀번호 다음에 인증 앱 숫자 6자리까지 넣어야 주인이 돼요.
   한 번 로그인한 브라우저는 로그아웃하기 전까지 다시 묻지 않아요. */
const mfaDialog = $('mfa');
let mfaPending = null;  // 등록하다 만 인증 앱 id (창을 닫으면 지워요)

function mfaNote(text) {
  return el('p', 'mfa-note', text);
}

function mfaActions(...buttons) {
  const row = el('div', 'form-actions');
  row.append(...buttons);
  return row;
}

const closeMfaButton = () => button('닫기', 'mini-btn', () => mfaDialog.close());

async function renderMfa() {
  const body = $('mfa-body');
  if (Store.practice) {
    body.replaceChildren(mfaNote('연습 모드에서는 켤 수 없어요. Supabase에 연결하면 쓸 수 있어요.'), mfaActions(closeMfaButton()));
    return;
  }
  body.replaceChildren(mfaNote('확인하는 중…'));
  let status;
  try {
    status = await Store.mfaStatus();
  } catch {
    body.replaceChildren(mfaNote('불러오지 못했어요. 잠시 뒤에 다시 해 주세요.'), mfaActions(closeMfaButton()));
    return;
  }

  if (status.on) {
    const msg = el('p', 'login-msg');
    const off = confirmButton('인증 앱 끄기', 'mini-btn danger', '정말 끄기?', async () => {
      if (await Store.turnOffMfa()) {
        ownerMessage('2단계 인증을 껐어요. 다음 로그인부터는 비밀번호만 넣어요.');
        renderMfa();
      } else {
        msg.textContent = '끄지 못했어요. 로그아웃한 뒤 인증 앱 숫자까지 넣고 다시 로그인해서 해 주세요.';
      }
    });
    body.replaceChildren(
      el('p', 'mfa-state is-on', '✓ 켜져 있어요'),
      mfaNote('로그인할 때 비밀번호 다음에 휴대폰 인증 앱의 숫자 6자리를 넣어요. 한 번 로그인한 브라우저는 로그아웃하기 전까지 다시 묻지 않아요.'),
      mfaNote('휴대폰을 바꿀 때는 여기서 끈 다음, 새 휴대폰으로 다시 켜요.'),
      msg,
      mfaActions(off, closeMfaButton()),
    );
    return;
  }

  const start = button('인증 앱 등록하기', 'btn', async () => {
    start.disabled = true;
    try {
      renderMfaSetup(await Store.startMfaSetup());
    } catch {
      start.disabled = false;
      msg.textContent = '등록을 시작하지 못했어요. 잠시 뒤에 다시 해 주세요.';
    }
  });
  const msg = el('p', 'login-msg');
  body.replaceChildren(
    el('p', 'mfa-state', '꺼져 있어요'),
    mfaNote('켜 두면 비밀번호가 새어 나가도, 휴대폰이 없는 사람은 주인으로 들어올 수 없어요.'),
    mfaNote('먼저 휴대폰에 인증 앱(Google Authenticator, Microsoft Authenticator 같은 것)을 깔아 두세요.'),
    msg,
    mfaActions(closeMfaButton(), start),
  );
}

function renderMfaSetup({ factorId, qr, secret }) {
  mfaPending = factorId;
  const body = $('mfa-body');

  // Supabase가 만든 QR 그림 (data: 주소라 바깥에 아무것도 보내지 않아요)
  // 그림 글자 속 #, % 같은 게 주소를 끊지 않게 한 번 더 감싸요
  const qrImg = el('img', 'mfa-qr');
  const SVG_HEAD = 'data:image/svg+xml;utf-8,';
  qrImg.src = String(qr).startsWith(SVG_HEAD)
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(String(qr).slice(SVG_HEAD.length))}`
    : String(qr);
  qrImg.alt = '인증 앱으로 찍을 QR 코드';

  const key = el('code', 'mfa-secret', secret.replace(/(.{4})/g, '$1 ').trim());
  const copy = button('복사', 'mini-btn', async () => {
    try {
      await navigator.clipboard.writeText(secret);
      copy.textContent = '복사했어요';
    } catch {
      copy.textContent = '복사 못 했어요';
    }
  });
  const keyRow = el('div', 'mfa-key');
  keyRow.append(key, copy);

  const form = el('form', 'mfa-form');
  const code = el('input', 'edit-input code-input');
  code.type = 'text';
  code.inputMode = 'numeric';
  code.autocomplete = 'one-time-code';
  code.pattern = '[0-9]{6}';
  code.maxLength = 6;
  code.required = true;
  code.placeholder = '000000';
  code.setAttribute('aria-label', '인증 앱 숫자 6자리');
  const msg = el('p', 'login-msg');
  msg.setAttribute('aria-live', 'polite');
  const done = el('button', 'btn', '등록 끝내기');
  done.type = 'submit';
  form.append(code, msg, mfaActions(button('그만두기', 'mini-btn', () => mfaDialog.close()), done));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (done.disabled) return;
    done.disabled = true;
    msg.textContent = '확인하는 중…';
    const result = await Store.finishMfaSetup(factorId, code.value.trim());
    done.disabled = false;
    if (!result.ok) {
      msg.textContent = result.message;
      code.select();
      return;
    }
    mfaPending = null;
    ownerMessage('2단계 인증을 켰어요 ♥ 다음 로그인부터는 인증 앱 숫자도 넣어요');
    renderMfa();
  });

  body.replaceChildren(
    mfaNote('1. 휴대폰 인증 앱에서 [+] → QR 코드 스캔으로 아래 그림을 찍어요.'),
    qrImg,
    mfaNote('QR을 못 찍으면 [설정 키 입력]에 이 키를 넣어요. 이 키는 비밀번호처럼 남에게 보여 주지 마세요.'),
    keyRow,
    mfaNote(`2. 인증 앱에 생긴 ${SITE_NAME} 숫자 6자리를 넣어요.`),
    form,
  );
  code.focus();
}

mfaDialog.addEventListener('close', () => {
  // 숫자를 확인하기 전에 닫으면, 하다 만 등록은 지워요
  if (mfaPending) Store.cancelMfaSetup(mfaPending);
  mfaPending = null;
  $('mfa-body').replaceChildren();
});

$('mfa-open').addEventListener('click', () => {
  mfaDialog.showModal();
  renderMfa();
});

// 화면 맨 위 알림 띠 (연결 문제 같은 것)
function showNotice(message) {
  $('notice').textContent = message;
  $('notice').hidden = !message;
}


/* ---------- 5. 자유롭게 쓰는 글 상자 (왼쪽 소개, 환영 인사, 자기소개 한마디) ---------- */

function renderFreeText(boxId, key, placeholder) {
  const box = $(boxId);
  box.replaceChildren();
  if (editing) {
    const rows = Math.max(3, state[key].split('\n').length + 1);
    box.append(textArea(state[key], placeholder, (value) => {
      state[key] = value;
      saveLater(key);
    }, rows));
  } else {
    box.textContent = state[key];
  }
}

// 한 줄짜리 글 (이름, 이름 아래 한 줄, 오늘의 기분)
function renderInlineText(boxId, key, placeholder, maxLength = 30) {
  const box = $(boxId);
  box.replaceChildren();
  if (editing) {
    const input = textInput(state[key], placeholder, (value) => {
      state[key] = value;
      saveLater(key);
    });
    input.classList.add('inline-input');
    input.maxLength = maxLength;
    box.append(input);
  } else {
    box.textContent = state[key];
  }
}

// 제목 아래 바로가기 (+ 방명록 남기기, + 사진첩 구경)
document.querySelectorAll('[data-go]').forEach((link) => {
  link.addEventListener('click', () => {
    showPage(link.dataset.go);
    if (link.dataset.go === 'guestbook' && !$('gb-form').hidden) (member ? $('gb-message') : $('gb-writer')).focus();
  });
});


/* ---------- 6. 항목 목록 (프로필 항목, 요즘 나는) ----------
   편집 모드에서 항목 이름과 내용을 고치고, 순서를 바꾸고, 지우고, 추가할 수 있어요. */

function renderRows(boxId, key, style) {
  const box = $(boxId);
  const rows = state[key];
  box.replaceChildren();

  if (!editing) {
    if (rows.length === 0) {
      box.append(el('p', 'empty', '아직 적은 내용이 없어요'));
      return;
    }
    if (style === 'table') {
      const table = el('table', 'qa');
      rows.forEach((row) => {
        const tr = el('tr');
        tr.append(el('th', '', row.label), el('td', '', row.value || '-'));
        table.append(tr);
      });
      box.append(table);
    } else {
      const ul = el('ul', 'now');
      rows.forEach((row) => {
        const li = el('li');
        li.append(el('span', 'label', row.label), document.createTextNode(row.value || '-'));
        ul.append(li);
      });
      box.append(ul);
    }
    return;
  }

  const rerender = () => renderRows(boxId, key, style);
  const list = el('div', 'row-editor');

  rows.forEach((row, index) => {
    const line = el('div', 'row-edit');

    const label = textInput(row.label, '항목 이름', (value) => {
      row.label = value;
      saveLater(key);
    });
    label.classList.add('row-label');

    const value = textInput(row.value, '내용', (text) => {
      row.value = text;
      saveLater(key);
    });
    value.classList.add('row-value');

    const up = button('▲', 'mini-btn', () => {
      if (moveItem(rows, index, -1)) { saveNow(key); rerender(); }
    });
    up.disabled = index === 0;
    up.setAttribute('aria-label', '위로 올리기');

    const down = button('▼', 'mini-btn', () => {
      if (moveItem(rows, index, 1)) { saveNow(key); rerender(); }
    });
    down.disabled = index === rows.length - 1;
    down.setAttribute('aria-label', '아래로 내리기');

    const del = confirmButton('삭제', 'mini-btn danger', '정말 삭제?', () => {
      rows.splice(rows.indexOf(row), 1);
      saveNow(key);
      rerender();
    });

    line.append(label, value, up, down, del);
    list.append(line);
  });

  const add = button('+ 항목 추가', 'mini-btn add', () => {
    rows.push({ id: uid(), label: '', value: '' });
    saveNow(key);
    rerender();
    box.querySelector('.row-edit:last-child .row-label')?.focus();
  });

  box.append(list, add);
}


/* ---------- 7. 사진 줄이기 ----------
   사진첩: 원본은 그대로 저장하고, 목록에 띄울 작은 미리보기를 따로 만들어요.
           (목록은 미리보기로 빠르게, 누르면 원본으로 크게)
   프로필 사진·앨범 표지: 작게 보이는 자리라 알맞은 크기로 줄여서 저장해요. */

const MAX_PHOTO_MB = 50;  // 사진 한 장 최대 크기

// 어느 브라우저에서나 보이는 사진 형식. 이 밖의 형식(HEIC 등)은 크기는 그대로 두고 JPG로 바꿔서 올려요.
const WEB_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif', 'image/bmp'];

// keepAlpha: 투명한 배경을 살려요 (클리커 그림처럼 배경 없는 PNG용)
async function shrinkImage(file, maxSize = 1600, quality = 0.85, keepAlpha = false) {
  if (!file.type.startsWith('image/')) throw new Error('사진 파일이 아니에요');

  // 움직이는 GIF는 줄이면 멈춰 버려서 그대로 올려요
  if (file.type === 'image/gif') {
    if (file.size > 10 * 1024 * 1024) throw new Error('GIF가 너무 커요');
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const ctx = canvas.getContext('2d');
  if (!keepAlpha) {
    ctx.fillStyle = '#fff';  // 투명한 부분은 흰색으로
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();

  // 투명을 살릴 땐 WebP (안 되는 브라우저는 저절로 PNG가 돼요)
  const type = keepAlpha ? 'image/webp' : 'image/jpeg';
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  if (!blob) throw new Error('사진을 바꾸지 못했어요');
  return blob;
}

const PHOTO_HELP = '사진을 열지 못했어요. 아이폰의 HEIC 사진이라면 JPG로 바꿔서 올려 주세요.';
const UPLOAD_HELP = '사진을 올리지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';

// 프로필 사진·앨범 표지처럼 "줄여서 한 장" 올리는 경우
async function uploadSmall(file, maxSize, keepAlpha = false) {
  let blob;
  try {
    blob = await shrinkImage(file, maxSize, keepAlpha ? 0.9 : 0.85, keepAlpha);
  } catch {
    throw new Error(PHOTO_HELP);
  }
  try {
    return await Store.addPhoto(blob);
  } catch {
    throw new Error(UPLOAD_HELP);
  }
}


/* ---------- 8. 프로필 사진 ---------- */

async function renderProfilePhoto() {
  const box = $('profile-photo');
  const id = state.profilePhoto;
  const url = id ? await Store.photoURL(id) : '';

  box.replaceChildren();
  if (url) {
    const img = el('img');
    img.src = url;
    img.alt = '프로필 사진';
    box.append(img);
  } else {
    box.textContent = editing ? '사진을 올려 주세요' : '';
  }
  $('profile-photo-remove').hidden = !id;
  showSiteIcon();
  syncSiteIcon();
}

/* ---------- 8-1. 사이트 아이콘 · 링크 미리보기 사진 ----------
   프로필 사진을 정사각형으로 잘라서, 늘 같은 이름의 파일 2개로 저장소에 덮어써요.
     site-icon.png    (192×192)  브라우저 탭 아이콘 · 휴대폰 홈 화면 아이콘
     site-preview.jpg (600×600)  카톡 등에 주소를 붙였을 때 뜨는 미리보기 사진
   index.html 머리말이 이 두 주소를 가리켜요. (카톡은 홈피 코드를 실행하지 않아서 주소가 늘 같아야 해요)
   주인이 로그인해 있을 때 프로필 사진이 바뀌었으면 알아서 새로 만들어요. */
const SITE_ICON = 'site-icon.png';
const SITE_PREVIEW = 'site-preview.jpg';

// 사진 가운데를 정사각형으로 잘라 size×size 이미지 파일로
function squareImage(img, size, type, quality) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#fff';  // 투명한 부분은 하얗게
    ctx.fillRect(0, 0, size, size);
  }
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('이미지를 만들지 못했어요'))), type, quality);
  });
}

let siteIconBusy = false;

async function syncSiteIcon() {
  const id = state.profilePhoto || null;
  if (!canWrite() || siteIconBusy || state.siteIcon === id) return;
  siteIconBusy = true;
  try {
    if (id) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = await Store.photoURL(id);
      await img.decode();
      await Store.putSiteImage(SITE_ICON, await squareImage(img, 192, 'image/png'));
      await Store.putSiteImage(SITE_PREVIEW, await squareImage(img, 600, 'image/jpeg', 0.88));
    } else {
      await Store.removePhoto(SITE_ICON);
      await Store.removePhoto(SITE_PREVIEW);
    }
    state.siteIcon = id;
    await Store.save('siteIcon', id);  // 조용히 저장 (저장 알림 없이)
    showSiteIcon();
  } catch (error) {
    console.warn('사이트 아이콘을 만들지 못했어요:', error);
  } finally {
    siteIconBusy = false;
  }
}

// 탭 아이콘을 지금 프로필 사진에 맞게 (예전 아이콘이 브라우저에 남아 있어도 새것으로 바꿔요)
async function showSiteIcon() {
  let href = '';
  if (state.siteIcon) href = `${await Store.photoURL(SITE_ICON)}?v=${encodeURIComponent(state.siteIcon)}`;
  else if (state.profilePhoto) href = await Store.photoURL(state.profilePhoto);  // 아직 아이콘을 못 만들었으면 프로필 사진 그대로
  if (href && $('site-icon').getAttribute('href') !== href) $('site-icon').href = href;
}

$('profile-photo-btn').addEventListener('click', () => $('profile-photo-input').click());

$('profile-photo-input').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    $('save-status').textContent = '사진 올리는 중…';
    const id = await uploadSmall(file, 800);
    const old = state.profilePhoto;
    state.profilePhoto = id;
    if (await saveNow('profilePhoto') && old) Store.removePhoto(old);
    renderProfilePhoto();
  } catch (error) {
    $('save-status').textContent = error.message;
  }
});

armButton($('profile-photo-remove'), '정말 지울까요?', async () => {
  if (!state.profilePhoto) return;
  const old = state.profilePhoto;
  state.profilePhoto = null;
  if (await saveNow('profilePhoto')) Store.removePhoto(old);
  renderProfilePhoto();
});


/* ---------- 9. 사진첩 ----------
   · 카테고리: 게시판처럼 사진도 카테고리로 나눠 볼 수 있어요 (주인은 "⚙ 카테고리 관리"에서 만들고 고쳐요).
   · 메인 카테고리(★): 하나를 메인으로 정하면, 그 카테고리 사진이 늘 맨 앞에 와요
     ("전체" 목록 · 홈의 사진 4장 · 사진 넘겨 보기 모두). 나머지 사진은 원래 순서 그대로 뒤에 와요. */

let galleryRender = 0;  // 사진첩을 여러 번 연달아 그릴 때, 마지막 것만 화면에 남겨요

// 저장된 사진첩 카테고리를 바르게 맞춰요 (망가진 데이터 · 지워진 메인 대비)
function normalizePhotoCats() {
  const pc = state.photoCats;
  if (!Array.isArray(pc.cats)) pc.cats = [];
  pc.cats = pc.cats.filter((c) => c && typeof c.id === 'string');
  pc.cats.forEach((c) => { if (typeof c.name !== 'string') c.name = ''; });
  if (!pc.cats.some((c) => c.id === pc.main)) pc.main = null;
}

const photoCatExists = (id) => state.photoCats.cats.some((c) => c.id === id);
const photoCatName = (id) => state.photoCats.cats.find((c) => c.id === id)?.name || '분류 없음';
const isMainPhoto = (photo) => Boolean(state.photoCats.main) && photo.catId === state.photoCats.main;

// 보여 줄 순서: 메인 카테고리 사진 먼저, 그다음 나머지 (각각은 원래 순서 그대로)
function orderedPhotos() {
  const main = state.photos.filter(isMainPhoto);
  return main.length ? [...main, ...state.photos.filter((p) => !isMainPhoto(p))] : [...state.photos];
}

// 지금 고른 카테고리의 사진 (순서는 위와 같아요)
function filteredPhotos() {
  const photos = orderedPhotos();
  if (photoFilter === 'all') return photos;
  if (photoFilter === 'none') return photos.filter((p) => !photoCatExists(p.catId));
  return photos.filter((p) => p.catId === photoFilter);
}

// 카테고리 버튼 줄 (사진첩)
function renderPhotoCats() {
  const bar = $('photo-cats');
  const manager = $('photo-cat-manager');
  const { cats, main } = state.photoCats;
  const photos = state.photos;
  bar.replaceChildren();
  manager.replaceChildren();

  // 손님에게는 카테고리가 있을 때만 보여요
  if (cats.length === 0 && !canWrite()) {
    bar.hidden = true;
    return;
  }
  bar.hidden = false;

  const chip = (id, name, count) => {
    const b = button(`${name} (${count})`, id === main ? 'cat-chip is-main' : 'cat-chip', () => {
      photoFilter = id;
      delete $('photo-status').dataset.result;
      renderGallery();
    });
    b.setAttribute('aria-pressed', String(photoFilter === id));
    b.dataset.cat = id;
    if (id === main) b.title = '메인 카테고리 (사진이 맨 앞에 와요)';
    return b;
  };

  bar.append(chip('all', '전체', photos.length));
  // 메인 카테고리 버튼은 "전체" 바로 다음에
  const ordered = main ? [...cats.filter((c) => c.id === main), ...cats.filter((c) => c.id !== main)] : cats;
  ordered.forEach((cat) => {
    const label = `${cat.id === main ? '★ ' : ''}${cat.name || '(이름 없음)'}`;
    bar.append(chip(cat.id, label, photos.filter((p) => p.catId === cat.id).length));
  });

  const uncategorized = photos.filter((p) => !photoCatExists(p.catId)).length;
  if (uncategorized && cats.length) bar.append(chip('none', '분류 없음', uncategorized));

  if (canWrite()) {
    bar.append(button(photoCatManagerOpen ? '카테고리 관리 닫기' : '⚙ 카테고리 관리', 'mini-btn', () => {
      photoCatManagerOpen = !photoCatManagerOpen;
      renderPhotoCats();
    }));
    if (photoCatManagerOpen) manager.append(makePhotoCatManager());
  }
}

// 사진첩 카테고리 추가 · 이름 바꾸기 · 순서 · 메인 정하기 · 삭제
function makePhotoCatManager() {
  const box = el('div', 'cat-manager');
  const pc = state.photoCats;
  const cats = pc.cats;
  box.append(el('p', 'field-label', '★ 메인으로 정한 카테고리의 사진은 사진첩과 홈에서 늘 맨 앞에 와요. 메인은 하나만 고를 수 있어요.'));

  cats.forEach((cat, index) => {
    const line = el('div', 'row-edit photo-cat-row');

    const name = textInput(cat.name, '카테고리 이름', (value) => {
      cat.name = value;
      saveLater('photoCats');
      renderPhotoCatChipsOnly();
    });
    name.classList.add('row-value');
    name.maxLength = 20;

    const isMain = pc.main === cat.id;
    const star = button(isMain ? '★ 메인' : '☆ 메인으로', isMain ? 'mini-btn is-main' : 'mini-btn', async () => {
      pc.main = isMain ? null : cat.id;
      await saveNow('photoCats');
      renderGallery();
    });
    star.setAttribute('aria-pressed', String(isMain));
    star.title = isMain ? '메인에서 빼기' : '이 카테고리 사진을 맨 앞에 띄우기';

    const up = button('▲', 'mini-btn', () => {
      if (moveItem(cats, index, -1)) { saveNow('photoCats'); renderPhotoCats(); }
    });
    up.disabled = index === 0;
    up.setAttribute('aria-label', '위로 올리기');

    const down = button('▼', 'mini-btn', () => {
      if (moveItem(cats, index, 1)) { saveNow('photoCats'); renderPhotoCats(); }
    });
    down.disabled = index === cats.length - 1;
    down.setAttribute('aria-label', '아래로 내리기');

    const count = state.photos.filter((p) => p.catId === cat.id).length;
    const confirmLabel = count ? `정말 삭제? (사진 ${count}장은 "분류 없음"으로)` : '정말 삭제?';
    const del = confirmButton('삭제', 'mini-btn danger', confirmLabel, async () => {
      cats.splice(cats.indexOf(cat), 1);
      if (pc.main === cat.id) pc.main = null;
      if (photoFilter === cat.id) photoFilter = 'all';
      // 사진 쪽도 "분류 없음"으로 바꿔요 (사진 목록을 먼저 저장해야, 중간에 실패해도 사진이 사라지지 않아요)
      const had = state.photos.filter((p) => p.catId === cat.id);
      had.forEach((p) => { p.catId = null; });
      if (had.length) await saveNow('photos');
      await saveNow('photoCats');
      renderGallery();
    });

    line.append(name, star, up, down, del);
    box.append(line);
  });

  box.append(button('+ 카테고리 추가', 'mini-btn add', async () => {
    cats.push({ id: uid(), name: '새 카테고리' });
    await saveNow('photoCats');
    renderPhotoCats();
    const inputs = $('photo-cat-manager').querySelectorAll('.row-value');
    inputs[inputs.length - 1]?.select();
  }));

  return box;
}

// 이름을 치는 중에는 관리 상자는 그대로 두고 버튼 줄의 이름만 바꿔요 (치던 칸이 사라지지 않게)
function renderPhotoCatChipsOnly() {
  const bar = $('photo-cats');
  const { cats, main } = state.photoCats;
  bar.querySelectorAll('.cat-chip').forEach((chip) => {
    const cat = cats.find((c) => c.id === chip.dataset.cat);
    if (!cat) return;
    const count = state.photos.filter((p) => p.catId === cat.id).length;
    chip.textContent = `${cat.id === main ? '★ ' : ''}${cat.name || '(이름 없음)'} (${count})`;
  });
}

// 사진 카드 · 사진 보기에서 카테고리를 고르는 칸 (주인만)
function photoCatSelect(photo, onChange) {
  const select = el('select', 'edit-input photo-cat-select');
  select.setAttribute('aria-label', '사진 카테고리');
  [{ id: '', name: '분류 없음' }, ...state.photoCats.cats].forEach((c) => {
    const label = `${c.id && c.id === state.photoCats.main ? '★ ' : ''}${c.name || '(이름 없음)'}`;
    const option = el('option', '', label);
    option.value = c.id;
    select.append(option);
  });
  select.value = photoCatExists(photo.catId) ? photo.catId : '';
  select.addEventListener('change', async () => {
    photo.catId = select.value || null;
    await saveNow('photos');
    onChange?.();
  });
  return select;
}

async function renderGallery() {
  const box = $('gallery');
  const viewBox = $('photo-view');
  const token = ++galleryRender;
  if (photoFilter !== 'all' && photoFilter !== 'none' && !photoCatExists(photoFilter)) photoFilter = 'all';
  const photos = filteredPhotos();
  renderPhotoCats();

  // 사진 하나 보기 (…/#album/사진번호) — 꾸미기 모드에서는 목록을 보여 줘요
  if (photoView && !findPhoto(photoView)) photoView = null;
  const viewing = Boolean(photoView) && !editing;
  if (viewing) {
    const view = await makePhotoView(findPhoto(photoView));
    if (token !== galleryRender) return;
    $('page-photos').classList.add('is-viewing');
    viewBox.replaceChildren(view);
    box.replaceChildren();
    if (currentPage === 'photos') syncAddress();
    renderRecentPhotos();
    return;
  }

  // 손님 화면은 한 쪽에 16장씩 (꾸미기 모드는 순서를 바꿔야 해서 전부 보여요). 쪽 번호는 카테고리마다 따로 기억해요
  const pageKey = `photos:${photoFilter}`;
  const range = pageRange(pageKey, photos.length, editing ? Math.max(1, photos.length) : PER_PAGE.photos);
  const shown = editing ? photos : photos.slice(range.start, range.end);

  const cards = await Promise.all(shown.map(async (photo, index) => {
    const { full, small } = await photoURLs(photo);
    const caption = photo.caption || formatDay(photo.createdAt);

    const img = el('img', 'photo-media');
    img.src = small;
    img.alt = caption;
    img.loading = 'lazy';

    if (!editing) {
      // 누르면 사진 하나 보기 페이지로 (진짜 링크라 새 탭으로도 열려요)
      const card = routeLink(`${ADDRESS.photos}/${photoKey(photo.id)}`, 'photo-card');
      const cap = el('span', 'photo-cap');
      cap.append(el('span', '', caption));  // 글자만 따로 감싸야 줄 맞추기(snapLines)가 돼요
      const n = commentCount(`photo:${photo.id}`);
      if (n) cap.append(el('span', newCommentsOn(`photo:${photo.id}`) ? 'comment-cnt is-new' : 'comment-cnt', ` [${n}]`));
      if (isFresh(photo.createdAt)) cap.append(freshBadge());
      card.append(img, cap);
      if (isMainPhoto(photo) && photoFilter === 'all') card.classList.add('is-main');
      return card;
    }

    const card = el('div', 'photo-card is-editing');
    card.dataset.id = photo.id;                       // 끌어서 옮길 때 어느 사진인지
    card.dataset.main = isMainPhoto(photo) ? '1' : '0';  // 메인 사진은 메인 사진끼리만 자리를 바꿔요
    img.draggable = false;  // 브라우저 기본 그림 끌기 대신 순서 바꾸기로 끌어요
    const grip = el('span', 'photo-drag');
    grip.title = '끌어서 순서 바꾸기';
    grip.setAttribute('aria-hidden', 'true');
    grip.textContent = '≡';
    const captionInput = textInput(photo.caption, '사진 제목', (value) => {
      photo.caption = value;
      saveLater('photos');
    });

    // 화면에서 바로 옆 사진과 자리를 바꿔요 (메인 사진과 나머지 사진 사이는 못 넘어가요)
    const swapWith = (other) => {
      const list = state.photos;
      const a = list.indexOf(photo);
      const b = list.indexOf(other);
      if (a < 0 || b < 0) return;
      [list[a], list[b]] = [list[b], list[a]];
      saveNow('photos');
      renderGallery();
    };
    const before = photos[index - 1];
    const after = photos[index + 1];
    const tools = el('div', 'item-tools');
    const left = button('◀', 'mini-btn', () => swapWith(before));
    left.disabled = !before || isMainPhoto(before) !== isMainPhoto(photo);
    left.setAttribute('aria-label', '앞으로');

    const right = button('▶', 'mini-btn', () => swapWith(after));
    right.disabled = !after || isMainPhoto(after) !== isMainPhoto(photo);
    right.setAttribute('aria-label', '뒤로');

    const del = confirmButton('삭제', 'mini-btn danger', '정말 삭제?', async () => {
      state.photos = state.photos.filter((p) => p.id !== photo.id);
      if (await saveNow('photos')) {
        Store.removePhoto(photo.id);
        if (photo.thumb) Store.removePhoto(photo.thumb);
        forgetComments(`photo:${photo.id}`);
      }
      renderGallery();
      renderNews();
    });

    tools.append(left, right, del);
    card.append(grip, img, captionInput, photoCatSelect(photo, renderGallery), tools);
    if (isMainPhoto(photo) && photoFilter === 'all') card.classList.add('is-main');
    return card;
  }));

  if (token !== galleryRender) return;
  $('page-photos').classList.remove('is-viewing');
  viewBox.replaceChildren();
  box.replaceChildren(...cards);
  const nav = editing ? null : pager(pageKey, range, renderGallery, $('page-photos'));
  if (nav) box.append(nav);
  if (photos.length === 0) {
    const emptyText = state.photos.length ? '이 카테고리에는 아직 사진이 없어요.'
      : canWrite() ? '"+ 사진 올리기"를 눌러 첫 사진을 올려 보세요.' : '아직 사진이 없어요.';
    box.append(el('p', 'empty', emptyText));
  }
  renderPhotoUploadNote();
  if (currentPage === 'photos') syncAddress();
  renderRecentPhotos();
}

/* 꾸미기 모드 사진첩: 사진을 끌어다 다른 사진 자리에 놓으면 순서가 바뀌어요
   · 마우스는 사진을 그대로 끌고, 휴대폰은 사진 위 손잡이(≡)를 끌어요 (사진을 문지르면 화면이 넘어가야 하니까)
   · 끄는 동안 사진이 손가락·마우스를 따라오고, 놓일 자리는 테두리로 보여요
   · 목록 위·아래 끝에 가까이 가면 저절로 넘어가요
   · 사진 위가 아닌 곳에서 놓거나 Esc를 누르면 순서가 그대로예요
   · ◀ ▶ 처럼 ★ 메인 카테고리 사진과 나머지 사진 사이는 못 넘어가요 (그쪽 사진 위에선 놓일 자리 표시가 안 떠요)
   · 카테고리로 골라 보고 있어도 돼요: 보이는 순서 그대로 옮기고, 안 보이는 사진들의 자리는 그대로예요 */
const photoDrag = { on: false };

// 사진첩이 들어 있는 스크롤 칸 (없으면 화면 전체)
function scrollParent(node) {
  for (let p = node.parentElement; p; p = p.parentElement) {
    const y = getComputedStyle(p).overflowY;
    if ((y === 'auto' || y === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement;
}

function photoDragTarget(x, y) {
  const under = document.elementFromPoint(x, y)?.closest('#gallery .photo-card.is-editing');
  if (under && under !== photoDrag.card && under.dataset.main === photoDrag.card.dataset.main) return under;
  return null;
}

// 끄는 사진 위치와 놓일 자리를 새로 그려요
function photoDragUpdate() {
  const d = photoDrag;
  // 끄는 사진이 마우스·손가락을 따라와요 (스크롤된 만큼도 더해요)
  // 옆으로는 사진첩 칸 밖으로 안 나가요 (휴대폰 화면이 옆으로 넓어지며 흔들리지 않게)
  const dx = Math.min(Math.max(d.x - d.startX, d.minDx), d.maxDx);
  const dy = d.y - d.startY + (d.scroller.scrollTop - d.startScroll);
  d.card.style.translate = `${dx}px ${dy}px`;
  const target = photoDragTarget(d.x, d.y);
  if (target !== d.target) {
    d.target?.classList.remove('is-drop-target');
    target?.classList.add('is-drop-target');
    d.target = target;
  }
}

// 끄는 동안 계속: 위·아래 끝에 가까우면 저절로 넘겨요
function photoDragFrame() {
  if (!photoDrag.on || !photoDrag.active) return;
  const d = photoDrag;
  const box = d.scroller === document.scrollingElement
    ? { top: 0, bottom: document.documentElement.clientHeight }
    : d.scroller.getBoundingClientRect();
  const edge = 56;
  const before = d.scroller.scrollTop;
  if (d.y < box.top + edge) d.scroller.scrollTop -= Math.ceil((box.top + edge - d.y) / 4);
  else if (d.y > box.bottom - edge) d.scroller.scrollTop += Math.ceil((d.y - (box.bottom - edge)) / 4);
  if (d.scroller.scrollTop !== before) photoDragUpdate();
  requestAnimationFrame(photoDragFrame);
}

function endPhotoDrag(drop) {
  const d = photoDrag;
  if (!d.on) return;
  d.on = false;
  document.body.classList.remove('photo-dragging');
  d.card.classList.remove('is-dragging');
  d.card.style.translate = '';
  d.target?.classList.remove('is-drop-target');
  if (!drop || !d.active || !d.target) return;
  // 끈 사진이 놓은 사진 자리로 가요: 앞에서 뒤로 끌었으면 그 사진 바로 뒤, 뒤에서 앞으로 끌었으면 바로 앞
  // (화면에 보이는 순서와 저장된 순서는 같은 차례라서, 저장된 목록에서 이렇게 옮기면 화면에서도 똑같이 옮겨져요)
  const list = state.photos;
  const moved = list.find((p) => p.id === d.card.dataset.id);
  const target = list.find((p) => p.id === d.target.dataset.id);
  if (!moved || !target || moved === target) return;
  const forward = list.indexOf(moved) < list.indexOf(target);
  list.splice(list.indexOf(moved), 1);
  list.splice(list.indexOf(target) + (forward ? 1 : 0), 0, moved);
  saveNow('photos');
  renderGallery();
}

$('gallery').addEventListener('pointerdown', (event) => {
  if (!editing || event.button !== 0 || photoDrag.on) return;
  const handle = event.target.closest('.photo-drag, .photo-card.is-editing .photo-media');
  const card = handle?.closest('.photo-card.is-editing');
  if (!card) return;
  event.preventDefault();
  const scroller = scrollParent($('gallery'));
  const cardBox = card.getBoundingClientRect();
  const galleryBox = $('gallery').getBoundingClientRect();
  Object.assign(photoDrag, {
    on: true, active: false, card, target: null, id: event.pointerId,
    minDx: Math.min(0, galleryBox.left - cardBox.left), maxDx: Math.max(0, galleryBox.right - cardBox.right),
    startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY,
    scroller, startScroll: scroller.scrollTop,
  });
});

// 끄는 동안은 사진첩 밖으로 나가도 따라가요
window.addEventListener('pointermove', (event) => {
  const d = photoDrag;
  if (!d.on || event.pointerId !== d.id) return;
  d.x = event.clientX;
  d.y = event.clientY;
  if (!d.active) {
    if (Math.hypot(d.x - d.startX, d.y - d.startY) < 6) return;  // 살짝 누른 건 끌기가 아니에요
    d.active = true;
    d.card.classList.add('is-dragging');
    document.body.classList.add('photo-dragging');
    requestAnimationFrame(photoDragFrame);
  }
  photoDragUpdate();
});

window.addEventListener('pointerup', (event) => {
  if (photoDrag.on && event.pointerId === photoDrag.id) endPhotoDrag(true);
});
window.addEventListener('pointercancel', (event) => {
  if (photoDrag.on && event.pointerId === photoDrag.id) endPhotoDrag(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') endPhotoDrag(false);  // Esc: 끌던 걸 그만둬요
});

// 사진 하나 보기 페이지: 제목·날짜, 큰 사진(누르면 원본), ← 목록 · ◀ 이전 · 다음 ▶ · 공유, 댓글
async function makePhotoView(photo) {
  // ◀ 이전 · 다음 ▶ 은 지금 고른 카테고리 안에서 넘겨요 (메인 사진이 먼저). 그 카테고리 사진이 아니면 전체에서 넘겨요
  let list = filteredPhotos();
  if (!list.includes(photo)) list = orderedPhotos();
  const index = list.indexOf(photo);
  const { full, small } = await photoURLs(photo);
  const caption = photo.caption || formatDay(photo.createdAt);

  const article = el('article', 'post-view photo-view');
  const head = el('div', 'post-head');
  if (photoCatExists(photo.catId)) head.append(el('span', 'tag', photoCatName(photo.catId)));
  head.append(el('h3', 'post-view-title', caption), el('span', 'post-date', formatDateTime(photo.createdAt)));

  // 작은 미리보기를 먼저 보여 주고, 원본이 다 불러와지면 바꿔요
  const pic = button('', 'photo-view-pic', () => openLightbox(full, caption, small));
  pic.setAttribute('aria-label', `${caption} 원본 크기로 보기`);
  const img = el('img', 'photo-view-img');
  img.src = small;
  img.alt = caption;
  if (small !== full) {
    const original = new Image();
    original.onload = () => { img.src = full; };
    original.src = full;
  }
  pic.append(img);

  const go = (i) => {
    photoView = list[i].id;
    renderGallery();
    contentPanel.scrollTop = 0;
  };
  const prev = button('◀ 이전', 'mini-btn', () => go(index - 1));
  prev.disabled = index <= 0;
  const next = button('다음 ▶', 'mini-btn', () => go(index + 1));
  next.disabled = index >= list.length - 1;

  const actions = el('div', 'form-actions');
  actions.append(
    button('← 목록', 'mini-btn', () => backToList(() => {
      photoView = null;
      renderGallery();
    })),
    prev,
    next,
    shareButton(() => ({ title: photo.caption || '사진', route: `${ADDRESS.photos}/${photoKey(photo.id)}` })),
  );

  // 주인은 여기서도 사진 카테고리를 바꿀 수 있어요
  if (canWrite() && state.photoCats.cats.length) {
    const catRow = el('label', 'photo-cat-row-view');
    catRow.append(el('span', 'field-label', '카테고리'), photoCatSelect(photo, renderGallery));
    actions.append(catRow);
  }

  article.append(head, pic, actions, commentSection(`photo:${photo.id}`, { title: '댓글' }));
  return article;
}

// 원본 주소와 미리보기 주소 (미리보기가 없는 옛 사진은 원본을 같이 써요)
async function photoURLs(photo) {
  const full = await Store.photoURL(photo.id);
  const small = photo.thumb ? await Store.photoURL(photo.thumb) : full;
  return { full, small };
}

// 올리기 버튼 옆 안내: 지금 고른 카테고리로 들어간다고 알려 줘요
function renderPhotoUploadNote() {
  const note = $('photo-status');
  if (note.dataset.busy === '1' || note.dataset.result === '1') return;
  note.textContent = photoCatExists(photoFilter)
    ? `여러 장을 한 번에 골라도 돼요. 지금 올리면 "${photoCatName(photoFilter)}" 카테고리로 들어가요.`
    : '여러 장을 한 번에 골라도 돼요.';
}

// 홈: 사진첩 맨 앞의 사진 4장 (메인 카테고리 사진이 먼저)
async function renderRecentPhotos() {
  const box = $('recent-photos');
  const recent = orderedPhotos().slice(0, 4);
  if (recent.length === 0) {
    box.replaceChildren(el('p', 'empty', '아직 사진이 없어요.'));
    return;
  }
  const thumbs = await Promise.all(recent.map(async (photo) => {
    const { small } = await photoURLs(photo);
    const caption = photo.caption || formatDay(photo.createdAt);
    const thumb = routeLink(`${ADDRESS.photos}/${photoKey(photo.id)}`, 'thumb');
    thumb.setAttribute('aria-label', caption);
    const img = el('img');
    img.src = small;
    img.alt = caption;
    thumb.append(img);
    return thumb;
  }));
  box.replaceChildren(...thumbs);
}

$('photo-add').addEventListener('click', () => $('photo-input').click());

$('photo-input').addEventListener('change', async (event) => {
  const files = [...event.target.files];
  event.target.value = '';
  if (files.length === 0) return;

  const status = $('photo-status');
  status.dataset.busy = '1';
  // 카테고리를 고른 채로 올리면 그 카테고리로 들어가요
  const catId = photoCatExists(photoFilter) ? photoFilter : null;
  let tooBig = 0;
  let unreadable = 0;
  let failed = 0;

  for (const [i, file] of files.entries()) {
    status.textContent = `사진 올리는 중… (${i + 1}/${files.length})`;
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      tooBig += 1;
      continue;
    }

    // 1) 미리보기 만들기 — 이때 브라우저가 열 수 있는 사진인지도 확인돼요
    //    (움직이는 GIF는 미리보기도 원본 그대로 써요)
    let original;
    let small;
    try {
      original = WEB_TYPES.includes(file.type) ? file : await shrinkImage(file, Infinity, 0.92);
      small = original.type === 'image/gif' ? original : await shrinkImage(original, 600);
    } catch {
      unreadable += 1;
      continue;
    }

    // 2) 인터넷 저장소에 원본과 미리보기 올리기
    try {
      const id = await Store.addPhoto(original);  // 원본 크기 그대로
      const thumb = small === original ? null : await Store.addPhoto(small);
      state.photos.unshift({ id, thumb, caption: '', catId, createdAt: new Date().toISOString() });
      if (!(await saveNow('photos'))) throw new Error('목록 저장 실패');
    } catch {
      failed += 1;
    }
  }

  const done = files.length - tooBig - unreadable - failed;
  const notes = [`${done}장 올렸어요.`];
  if (tooBig) notes.push(`${tooBig}장은 ${MAX_PHOTO_MB}MB보다 커서 못 올렸어요.`);
  if (unreadable) notes.push(`${unreadable}장은 ${PHOTO_HELP}`);
  if (failed) notes.push(`${failed}장은 ${UPLOAD_HELP}`);
  if (catId && done) notes[0] = `${done}장을 "${photoCatName(catId)}" 카테고리에 올렸어요.`;
  status.textContent = notes.join(' ');
  delete status.dataset.busy;
  status.dataset.result = '1';  // 결과는 다른 카테고리를 누를 때까지 그대로 보여 줘요
  renderGallery();
  renderNews();
});


/* ---------- 9-1. 링크 배너 (홈 맨 아래) ----------
   옛날 개인 홈피의 배너 교환처럼, 친구 홈피 배너를 걸어 두는 곳이에요.
   · 손님: 배너를 누르면 그 홈피가 새 창으로 열려요. 배너가 하나도 없으면 칸 자체가 안 보여요.
   · 꾸미기 모드: 배너 등록 · 이름/주소 고치기 · 순서 바꾸기 · 삭제
   움직이는 GIF 배너도 그대로 움직이도록 원본 그대로 올려요. */

const MAX_BANNER_MB = 10;
// 내 홈페이지 주소 (config.js 의 SITE_URL). 비워 두면 지금 열려 있는 주소를 써요
const SITE_HOME = SITE_URL || `${location.origin}${location.pathname}`;

// 배너 그림 올리기: 브라우저가 바로 보여 줄 수 있는 그림은 원본 그대로 (GIF도 계속 움직여요)
async function uploadBannerImage(file) {
  if (file.size > MAX_BANNER_MB * 1024 * 1024) throw new Error(`배너 이미지가 너무 커요 (${MAX_BANNER_MB}MB까지).`);
  let blob;
  try {
    blob = WEB_TYPES.includes(file.type) ? file : await shrinkImage(file, 600, 0.92, true);
  } catch {
    throw new Error(PHOTO_HELP);
  }
  try {
    return await Store.addPhoto(blob);
  } catch {
    throw new Error(UPLOAD_HELP);
  }
}

// 글자를 클립보드에 복사 (안 되는 브라우저는 옛날 방식으로)
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = el('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    Object.assign(area.style, { position: 'fixed', top: '0', left: '0', opacity: '0' });
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    area.remove();
    return ok;
  }
}

// 누르면 복사하고, 잠깐 "복사했어요 ✓"로 바뀌는 버튼
function copyButton(label, getText) {
  let timer = null;
  const b = button(label, 'mini-btn', async () => {
    const ok = await copyText(await getText());
    b.textContent = ok ? '복사했어요 ✓' : '복사하지 못했어요 ✕';
    clearTimeout(timer);
    timer = setTimeout(() => { b.textContent = label; }, 1600);
  });
  return b;
}

// 공유 버튼: 휴대폰은 공유 창(카톡·메시지 등)을 열고, 컴퓨터는 주소를 복사해요
//   getInfo() → { title, route }  (route 예: 'board/abc123')
function shareButton(getInfo) {
  const label = '공유';
  let timer = null;
  const b = button(label, 'mini-btn share-btn', async () => {
    const { title, route } = getInfo();
    const url = `${SITE_HOME}#${route}`;
    const phone = typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches;
    if (phone) {
      try {
        await navigator.share({ title: `${title} · ${SITE_NAME}`, url });
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;  // 공유 창을 그냥 닫은 경우
      }
    }
    const ok = await copyText(url);
    b.textContent = ok ? '링크 복사했어요 ✓' : '복사하지 못했어요 ✕';
    clearTimeout(timer);
    timer = setTimeout(() => { b.textContent = label; }, 1800);
  });
  b.title = '주소를 공유해요 (휴대폰은 공유 창, 컴퓨터는 링크 복사)';
  return b;
}

/* 내 배너: 친구들이 가져가서 자기 홈피에 거는 배너
   · 손님: 배너 그림 + 홈피 주소, [주소 복사] [배너 코드 복사] [이미지 저장]
   · 꾸미기 모드: 올리기 · 바꾸기 · 지우기 */
async function renderMyBanner() {
  const sec = $('my-banner-sec');
  const box = $('my-banner');
  const id = state.myBanner;
  sec.hidden = !editing && !id;

  const preview = el('div', 'banner-preview my-banner-img');
  const info = el('div', 'my-banner-info');
  box.replaceChildren(preview, info);

  if (id) {
    const url = await Store.photoURL(id);
    if (state.myBanner !== id) return;  // 그 사이에 바뀌었으면 그만
    const img = el('img', 'banner-img');
    img.src = url;
    img.alt = `${SITE_NAME} 배너`;
    preview.append(img);

    // 옛날 홈피 방식 그대로: <a href="홈피 주소"><img src="배너 주소"></a>
    const code = () => {
      const size = img.naturalWidth ? ` width="${img.naturalWidth}" height="${img.naturalHeight}"` : '';
      return `<a href="${SITE_HOME}" target="_blank"><img src="${url}" alt="${escHTML(SITE_NAME)}"${size}></a>`;
    };
    const ext = (id.split('.').pop() || 'png').toLowerCase();
    const save = el('a', 'mini-btn', '이미지 저장');
    save.href = await Store.photoDownloadURL(id, `banner.${ext}`);
    save.setAttribute('download', '');

    const tools = el('div', 'my-banner-tools');
    tools.append(copyButton('주소 복사', () => SITE_HOME), copyButton('배너 코드 복사', code), save);
    info.append(el('p', 'my-banner-url', SITE_HOME), tools);
    const intro = state.myBannerText.trim();
    if (!editing && intro) info.append(el('p', 'banner-tip my-banner-text', intro));
  } else {
    preview.classList.add('is-empty');
    preview.textContent = '내 배너';
    info.append(el('p', 'banner-tip', '아직 내 배너가 없어요. 친구들이 가져갈 배너를 올려 보세요.'));
  }

  if (!editing) return;

  // 꾸미기 모드: 올리기 · 바꾸기 · 지우기
  const fileInput = el('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.hidden = true;
  const status = el('p', 'banner-status');
  status.setAttribute('aria-live', 'polite');

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    status.textContent = '배너 올리는 중…';
    let image;
    try {
      image = await uploadBannerImage(file);
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    const old = state.myBanner;
    state.myBanner = image;
    if (await saveNow('myBanner')) {
      if (old) Store.removePhoto(old);
    } else {
      state.myBanner = old;
      Store.removePhoto(image);
      status.textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';
      return;
    }
    renderMyBanner();
  });

  // 배너 밑 소개 문구 (비워 두면 손님 화면에 안 나와요)
  const introInput = textInput(state.myBannerText, '배너 소개 문구 (예: 가져가서 링크해 주세요 ♥)', (value) => {
    state.myBannerText = value;
    saveLater('myBannerText');
  });
  introInput.maxLength = 60;
  introInput.setAttribute('aria-label', '배너 소개 문구');
  info.append(introInput);

  const edit = el('div', 'item-tools my-banner-edit');
  edit.append(button(id ? '배너 바꾸기' : '내 배너 올리기', 'mini-btn', () => fileInput.click()));
  if (id) {
    edit.append(confirmButton('지우기', 'mini-btn danger', '정말 지울까요?', async () => {
      const old = state.myBanner;
      state.myBanner = null;
      if (await saveNow('myBanner')) Store.removePhoto(old);
      else state.myBanner = old;
      renderMyBanner();
    }));
  }
  info.append(edit, status, fileInput);
  if (!id) info.append(el('p', 'banner-tip', '보통 200×40 이나 88×31 크기예요. 움직이는 GIF도 그대로 움직여요.'));
}

// 주소를 안전하게: http(s)만 허용하고, https:// 를 안 붙였으면 붙여 줘요
function safeLink(raw) {
  const text = String(raw || '').trim();
  if (!text) return '';
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

async function renderBanners() {
  const sec = $('banner-sec');
  const box = $('banner-list');
  const banners = state.banners;
  sec.hidden = !editing && banners.length === 0;

  const items = await Promise.all(banners.map(async (banner, index) => {
    const img = el('img', 'banner-img');
    img.src = await Store.photoURL(banner.image);
    img.alt = banner.name || '배너';

    if (!editing) {
      const href = safeLink(banner.link);
      const item = href ? el('a', 'banner') : el('span', 'banner');
      if (href) {
        item.href = href;
        item.target = '_blank';
        item.rel = 'noopener noreferrer';
      }
      if (banner.name) item.title = banner.name;
      item.append(img);
      return item;
    }

    const card = el('div', 'banner-edit');
    const nameInput = textInput(banner.name || '', '사이트 이름 (선택)', (value) => {
      banner.name = value;
      saveLater('banners');
    });
    const linkInput = textInput(banner.link || '', '홈피 주소 (예: https://…)', (value) => {
      banner.link = value;
      saveLater('banners');
    });
    linkInput.inputMode = 'url';

    const tools = el('div', 'item-tools');
    const left = button('◀', 'mini-btn', () => {
      if (moveItem(banners, index, -1)) { saveNow('banners'); renderBanners(); }
    });
    left.disabled = index === 0;
    left.setAttribute('aria-label', '앞으로');
    const right = button('▶', 'mini-btn', () => {
      if (moveItem(banners, index, 1)) { saveNow('banners'); renderBanners(); }
    });
    right.disabled = index === banners.length - 1;
    right.setAttribute('aria-label', '뒤로');
    const del = confirmButton('삭제', 'mini-btn danger', '정말 삭제?', async () => {
      state.banners = state.banners.filter((b) => b.id !== banner.id);
      if (await saveNow('banners')) Store.removePhoto(banner.image);
      renderBanners();
    });
    tools.append(left, right, del);

    const fields = el('div', 'banner-fields');
    fields.append(nameInput, linkInput, tools);
    card.append(el('div', 'banner-preview'), fields);
    card.firstChild.append(img);
    return card;
  }));

  box.replaceChildren(...items);
  if (editing) {
    if (banners.length === 0) box.append(el('p', 'empty', '아직 배너가 없어요. 아래에서 첫 배너를 등록해 보세요.'));
    box.append(makeBannerForm());
  }
}

// 꾸미기 모드: 새 배너 등록 칸
function makeBannerForm() {
  const form = el('form', 'banner-add');
  let picked = null;

  const fileInput = el('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.hidden = true;

  const preview = el('div', 'banner-preview is-empty', '이미지');
  const pick = button('이미지 고르기', 'mini-btn', () => fileInput.click());
  const linkInput = textInput('', '홈피 주소 (예: https://…)', () => {});
  linkInput.inputMode = 'url';
  const nameInput = textInput('', '사이트 이름 (선택)', () => {});
  const submit = el('button', 'btn', '+ 배너 등록');
  submit.type = 'submit';
  const status = el('p', 'banner-status');
  status.setAttribute('aria-live', 'polite');

  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    picked = file;
    const img = el('img', 'banner-img');
    img.src = URL.createObjectURL(file);
    img.alt = '고른 배너';
    preview.classList.remove('is-empty');
    preview.replaceChildren(img);
    status.textContent = '';
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!picked) { status.textContent = '먼저 배너 이미지를 골라 주세요.'; return; }
    if (linkInput.value.trim() && !safeLink(linkInput.value)) {
      status.textContent = '주소가 이상해요. https:// 로 시작하는 홈피 주소를 넣어 주세요.';
      linkInput.focus();
      return;
    }
    submit.disabled = true;
    status.textContent = '배너 올리는 중…';
    let image;
    try {
      image = await uploadBannerImage(picked);
    } catch (error) {
      submit.disabled = false;
      status.textContent = error.message;
      return;
    }

    state.banners.push({ id: uid(), image, link: linkInput.value.trim(), name: nameInput.value.trim() });
    const ok = await saveNow('banners');
    submit.disabled = false;
    if (!ok) {
      state.banners.pop();
      Store.removePhoto(image);
      status.textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';
      return;
    }
    renderBanners();
  });

  const row = el('div', 'banner-add-row');
  row.append(preview, pick);
  const fields = el('div', 'banner-fields');
  fields.append(linkInput, nameInput, submit);
  form.append(el('p', 'banner-add-title', '새 배너 걸기'), row, fields, status, fileInput,
    el('p', 'banner-tip', '옛날 홈피 배너는 보통 200×40 이나 88×31 크기예요. 움직이는 GIF도 그대로 움직여요.'));
  return form;
}

/* ---------- 9-2. 인트로 화면 ----------
   주소 뒤에 # 없이 들어오면 주인이 정한 이미지가 먼저 떠요.
   아무 데나 누르면(또는 Enter) 홈으로 들어가면서 BGM도 시작돼요. #guestbook 처럼 주소를 붙여서 오면 인트로 없이 바로 그 페이지로.
   이미지가 없으면 인트로 없이 바로 홈이에요. */

const intro = $('intro');
let introOpen = !intro.hidden;  // index.html 이 주소를 보고 미리 펼쳐 둔 경우

async function openIntro() {
  const { image, text } = state.intro;
  if (!image) {
    closeIntro();
    return;
  }
  const img = el('img', 'intro-img');
  img.src = await Store.photoURL(image);
  img.alt = '';
  img.draggable = false;
  $('intro-pic').replaceChildren(img);
  $('intro-text').textContent = text.trim();
  $('intro-text').hidden = !text.trim();
  introOpen = true;
  intro.hidden = false;
  intro.classList.remove('is-leaving');
  intro.classList.add('is-ready');
  intro.focus({ preventScroll: true });
  if (!moStill()) openWindow(intro.querySelector('.intro-inner'));
}

// 인트로를 닫으면 welcome.exe 창이 제목 막대로 접히고, 그 뒤에서 홈의 창들이 톡톡 열려요
function closeIntro() {
  introOpen = false;
  const done = () => {
    intro.hidden = true;
    intro.classList.remove('is-ready', 'is-leaving');
  };
  if (moStill() || !intro.classList.contains('is-ready')) {
    done();
    startOpening();
    return;
  }
  intro.classList.add('is-leaving');
  const wait = foldWindow(intro.querySelector('.intro-inner'));
  setTimeout(() => { if (!introOpen) done(); }, wait);
  startOpening(wait);
}

function enterHome() {
  if (!introOpen) return;
  closeIntro();
  showPage('home');  // 주소가 …/#home 이 돼요
  // 옛날 홈피처럼 들어가는 순간 BGM 시작! (손님이 직접 누른 순간이라 브라우저가 소리를 허락해 줘요)
  // (내용이 다 오기도 전에 누르면 아직 곡 목록이 없어요)
  if (state.bgm?.tracks?.length && !bgmPlaying) $('bgm-play').click();
}

intro.addEventListener('click', enterHome);
intro.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    enterHome();
  }
});

// 꾸미기 모드: 홈 맨 아래 "그림 설정" 칸에서 메인 그림 · 인트로 그림 · 문구 정하기
const SETTING_IMAGES = [
  { box: 'hero', label: '메인 그림', empty: '기본 배너', size: 1600 },     // 홈 맨 위에 크게 떠요
  { box: 'intro', label: '인트로 그림', empty: '인트로 없음', size: 1600 },  // 인트로 화면 가운데에 떠요
];
let introSettingTurn = 0;  // 그리는 도중에 다시 그리기 시작하면 앞의 것은 그만둬요

// 그림을 바꾸거나 지운 뒤: 설정 칸과 메인 그림을 다시 그려요
function afterSettingImage(box) {
  renderIntroSetting();
  if (box === 'hero') renderHero();
}

// 홈 맨 위 메인 그림: 주인이 올린 그림이 있으면 그 그림, 없으면 기본 배너(style.css)가 보여요
let heroTurn = 0;
async function renderHero() {
  const turn = ++heroTurn;
  const id = state.hero.image;
  const url = id ? await Store.photoURL(id) : '';
  if (turn !== heroTurn) return;  // 그 사이에 다시 그리기 시작했으면 그만
  const box = $('hero-pic');
  if (url) {
    const img = el('img', 'hero-img');
    img.src = url;
    img.alt = `${SITE_NAME} 메인 그림`;
    box.replaceChildren(img);
  } else {
    box.replaceChildren();
  }
  $('home-hero').classList.toggle('has-image', !!url);
}

// 그림 한 줄: 작은 미리보기 + 올리기 · 바꾸기 · 지우기
async function settingImageRow({ box, label, empty, size }) {
  const id = state[box].image;
  const row = el('div', 'my-banner');
  const preview = el('div', 'banner-preview my-banner-img intro-preview');
  const info = el('div', 'my-banner-info');
  row.append(preview, info);

  if (id) {
    const img = el('img', 'banner-img');
    img.src = await Store.photoURL(id);
    img.alt = label;
    preview.append(img);
  } else {
    preview.classList.add('is-empty');
    preview.textContent = empty;
  }

  const fileInput = el('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.hidden = true;
  const status = el('p', 'banner-status');
  status.setAttribute('aria-live', 'polite');

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    status.textContent = `${label} 올리는 중…`;
    let image;
    try {
      image = await uploadSmall(file, size, true);  // 큰 사진은 줄여요 (작은 무늬·GIF는 그대로)
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    const old = state[box].image;
    state[box].image = image;
    if (await saveNow(box)) {
      if (old) Store.removePhoto(old);
      afterSettingImage(box);
    } else {
      state[box].image = old;
      Store.removePhoto(image);
      status.textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';
    }
  });

  const tools = el('div', 'item-tools my-banner-edit');
  tools.append(button(id ? `${label} 바꾸기` : `${label} 올리기`, 'mini-btn', () => fileInput.click()));
  // 지우기는 늘 옆에 있어요 (그림이 없을 때는 흐리게 꺼져 있어요)
  const remove = confirmButton('지우기', 'mini-btn danger', '정말 지울까요?', async () => {
    const old = state[box].image;
    if (!old) return;
    state[box].image = null;
    if (await saveNow(box)) Store.removePhoto(old);
    else state[box].image = old;
    afterSettingImage(box);
  });
  remove.disabled = !id;
  if (!id) remove.title = `지울 ${label}이 없어요`;
  tools.append(remove);
  info.append(el('p', 'intro-row-title', label), tools);

  info.append(status, fileInput);
  return row;
}

async function renderIntroSetting() {
  const sec = $('intro-setting');
  const box = $('intro-edit');
  const turn = ++introSettingTurn;
  sec.hidden = !editing;
  if (!editing) {
    box.replaceChildren();
    return;
  }

  const rows = await Promise.all(SETTING_IMAGES.map(settingImageRow));
  if (turn !== introSettingTurn || !editing) return;  // 그 사이에 바뀌었으면 그만

  const has = !!state.intro.image;
  const textField = textInput(state.intro.text, '인트로 문구 (예: 눌러서 들어가기)', (value) => {
    state.intro.text = value;
    saveLater('intro');
  });
  textField.maxLength = 40;
  textField.setAttribute('aria-label', '인트로 문구');

  const foot = el('div', 'my-banner-info');
  const tools = el('div', 'item-tools my-banner-edit');
  if (has) tools.append(button('인트로 미리보기', 'mini-btn', () => openIntro()));
  foot.append(
    el('p', 'intro-row-title', '문구'),
    textField,
    tools,
    el('p', 'banner-tip', has
      ? `주소 뒤에 #이 없이(${SITE_HOME}) 들어오면 인트로 화면이 먼저 떠요. 누르면 홈으로 들어가요.`
      : '인트로 그림을 올리면, 처음 들어올 때 그 그림이 먼저 뜨고 누르면 홈으로 들어가요. 움직이는 GIF도 돼요.'),
  );
  box.replaceChildren(...rows, foot);
}

// 사진 크게 보기
const lightbox = $('lightbox');

// 작은 미리보기를 먼저 보여 주고, 원본이 다 불러와지면 바꿔요
function openLightbox(url, caption, preview, photoId) {
  const img = el('img', 'photo-media');
  img.src = preview || url;
  img.alt = caption;
  if (preview && preview !== url) {
    const original = new Image();
    original.onload = () => { if (img.isConnected) img.src = url; };
    original.src = url;
  }
  $('lightbox-body').replaceChildren(img, el('p', 'lightbox-cap', caption));
  // 사진 밑에 댓글 (댓글 숫자가 바뀌면 사진첩 카드의 [숫자]도 고쳐요)
  if (photoId) {
    $('lightbox-body').append(commentSection(`photo:${photoId}`, { title: '댓글', onChange: () => renderGallery() }));
  }
  lightbox.showModal();
}

$('lightbox-close').addEventListener('click', () => lightbox.close());

// 사진 바깥(어두운 부분)을 눌러도 닫혀요
lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox) lightbox.close();
});


/* ---------- 10. 다이어리 ---------- */

function renderDiary() {
  if (diaryFocus && !state.diary.some((d) => d.id === diaryFocus)) diaryFocus = null;  // 지워진 일기
  const editorBox = $('diary-editor');
  editorBox.replaceChildren();
  if (canWrite() && diaryEditId) {
    // 같은 글을 쓰는 중이면 쓰던 칸을 그대로 다시 붙여요 (꾸미기를 켜고 꺼도 내용이 안 날아가요)
    if (!diaryForm || diaryForm.dataset.for !== String(diaryEditId)) diaryForm = makeDiaryForm();
    editorBox.append(diaryForm);
  } else {
    diaryForm = null;
  }

  const entries = [...state.diary].sort((a, b) =>
    b.date.localeCompare(a.date) || String(b.createdAt).localeCompare(String(a.createdAt)));

  // 주소로 연 일기가 있으면 그 일기가 있는 쪽으로
  if (diaryFocus) {
    const at = entries.findIndex((d) => d.id === diaryFocus);
    if (at >= 0) pageNo.diary = Math.floor(at / PER_PAGE.diary) + 1;
  }
  const range = pageRange('diary', entries.length, PER_PAGE.diary);

  const list = $('diary-list');
  list.replaceChildren(...entries.slice(range.start, range.end).map((entry, index) => {
    const details = el('details', 'diary-entry');
    details.dataset.id = entry.id;
    // 주소(…/#diary/일기번호)로 왔으면 그 일기를, 아니면 맨 위 일기를 펼쳐요
    details.open = diaryFocus ? entry.id === diaryFocus : index === 0;

    const summary = el('summary');
    summary.append(
      el('span', 'diary-date', formatDay(entry.date)),
      el('span', 'diary-title', entry.title || '(제목 없음)'),
    );
    if (isFresh(entry.createdAt)) summary.append(freshBadge());

    const body = el('div', 'diary-body');
    if (entry.meta) body.append(el('p', 'diary-meta', entry.meta));
    body.append(renderPostBody(entry));

    // 공유는 누구나, 수정·삭제는 주인만
    const tools = el('div', 'item-tools');
    tools.append(shareButton(() => ({ title: entry.title || '일기', route: `${ADDRESS.diary}/${entry.id}` })));
    body.append(tools);

    if (canWrite()) {
      tools.append(
        button('수정', 'mini-btn', () => {
          diaryEditId = entry.id;
          renderDiary();
          $('diary-editor').scrollIntoView({ block: 'nearest' });
        }),
        confirmButton('삭제', 'mini-btn danger', '정말 삭제?', () => {
          state.diary = state.diary.filter((d) => d.id !== entry.id);
          saveNow('diary');
          renderDiary();
          renderNews();
        }),
      );
    }

    details.append(summary, body);
    return details;
  }));

  if (entries.length === 0) list.append(el('p', 'empty', '아직 일기가 없어요.'));
  const nav = pager('diary', range, () => { diaryFocus = null; renderDiary(); }, list);
  if (nav) list.append(nav);
  if (currentPage === 'diary') syncAddress();
}

function makeDiaryForm() {
  const existing = state.diary.find((d) => d.id === diaryEditId);
  const form = el('form', 'post-form');
  form.dataset.for = String(diaryEditId);

  const date = el('input', 'edit-input');
  date.type = 'date';
  date.value = existing?.date || todayISO();
  date.required = true;

  const meta = textInput(existing?.meta || '', '예: 날씨 맑음 · 기분 설렘', () => {});
  const title = textInput(existing?.title || '', '제목', () => {});
  title.required = true;
  title.maxLength = 100;
  const editor = bodyEditor(existing, '오늘 있었던 일을 적어요');

  const actions = el('div', 'form-actions');
  const submit = el('button', 'btn', existing ? '수정하기' : '올리기');
  submit.type = 'submit';
  actions.append(
    button('취소', 'mini-btn', () => { diaryEditId = null; renderDiary(); }),
    submit,
  );

  form.append(field('날짜', date), field('날씨·기분 (안 써도 돼요)', meta), field('제목', title), editor.element, actions);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = { date: date.value, meta: meta.value.trim(), title: title.value.trim(), body: editor.value(), format: editor.format() };
    if (existing) {
      Object.assign(existing, data, { updatedAt: new Date().toISOString() });
    } else {
      state.diary.push({ id: uid(), createdAt: new Date().toISOString(), ...data });
    }
    saveNow('diary');
    diaryEditId = null;
    renderDiary();
    renderNews();
  });

  setTimeout(() => title.focus(), 0);
  return form;
}

$('diary-new').addEventListener('click', () => {
  diaryEditId = 'new';
  renderDiary();
});


/* ---------- 10-1. 캐릭터 (…/#characters) ----------
   캐릭터 두 명의 카드, 서사 타임라인, 소중한 물건, 둘이 나누는 대화.
   꾸미기 모드에서는 전부 고치고 · 더하고 · 지울 수 있어요.
   (저장 이름은 nsChars · nsTimeline · nsItems · nsTalk 예요) */

// 저장된 내용이 이상한 모양이어도 화면이 깨지지 않게 다듬어요
function normalizeNostalgia() {
  const str = (v) => (typeof v === 'string' ? v : '');
  const pic = (v) => (typeof v === 'string' && v ? v : null);
  const objects = (list) => (Array.isArray(list) ? list.filter((x) => x && typeof x === 'object') : []);

  const chars = Array.isArray(state.nsChars) ? state.nsChars : [];
  state.nsChars = [0, 1].map((i) => {
    const c = chars[i] && typeof chars[i] === 'object' ? chars[i] : {};
    return {
      id: str(c.id) || `ch-${i + 1}`, photo: pic(c.photo),
      name: str(c.name), title: str(c.title), info: str(c.info), quote: str(c.quote), desc: str(c.desc),
      keywords: Array.isArray(c.keywords) ? c.keywords.filter((k) => typeof k === 'string' && k.trim()) : [],
      // 한마디: 카드의 캐릭터 사진(사진이 없으면 [말 걸기])을 누를 때마다 이 중 하나가 무작위로 나와요
      lines: Array.isArray(c.lines) ? c.lines.filter((l) => typeof l === 'string' && l.trim()).map((l) => l.trim()) : [],
    };
  });
  state.nsTimeline = objects(state.nsTimeline).map((t) => ({
    id: str(t.id) || uid(), label: str(t.label), title: str(t.title), body: str(t.body),
  }));
  state.nsItems = objects(state.nsItems).map((t) => ({
    id: str(t.id) || uid(), photo: pic(t.photo), name: str(t.name),
    owner: t.owner === 0 || t.owner === 1 ? t.owner : null, desc: str(t.desc),
  }));
  state.nsTalk = objects(state.nsTalk).map((t) => ({
    id: str(t.id) || uid(), who: t.who === 1 || t.who === 'note' ? t.who : 0, text: str(t.text),
  }));
}

// 이름을 아직 안 적었으면 "캐릭터 1"
const nsName = (i) => state.nsChars[i].name.trim() || `캐릭터 ${i + 1}`;
const nsHasChar = (c) => Boolean(c.photo || c.name.trim() || c.title.trim() || c.info.trim()
  || c.quote.trim() || c.desc.trim() || c.keywords.length || c.lines.length);

// 저장소 사진을 넣은 <img> (주소는 바로 나와요)
function nsImage(id, alt, className) {
  const img = el('img', className);
  img.alt = alt;
  img.loading = 'lazy';
  Store.photoURL(id).then((url) => { img.src = url; });
  return img;
}

// 누르면 크게 보는 사진
function nsZoomPic(id, caption, className) {
  const pic = button('', className, async () => openLightbox(await Store.photoURL(id), caption));
  pic.setAttribute('aria-label', `${caption} 크게 보기`);
  pic.append(nsImage(id, caption));
  return pic;
}

function renderNostalgia() {
  renderNsChars();
  renderNsTimeline();
  renderNsItems();
  renderNsTalk();
  const anything = state.nsChars.some(nsHasChar) || state.nsTimeline.length || state.nsItems.length || state.nsTalk.length;
  $('ns-empty').hidden = editing || Boolean(anything);
}

/* 꾸미기 모드 도우미 */

// 사진 올리기 · 바꾸기 · 지우기 버튼 (올리면 저장하고, 예전 사진은 창고에서 지워요)
function nsPhotoTools(target, key, maxSize) {
  const tools = el('div', 'ns-photo-tools');
  const fileInput = el('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.hidden = true;
  const status = el('span', 'ns-status');
  status.setAttribute('aria-live', 'polite');

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    status.textContent = '사진 올리는 중…';
    let id;
    try {
      id = await uploadSmall(file, maxSize, true);  // 배경이 투명한 그림도 그대로 (GIF는 움직이는 채로)
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    const old = target.photo;
    target.photo = id;
    if (await saveNow(key)) {
      if (old) Store.removePhoto(old);
      renderNostalgia();
    } else {
      target.photo = old;
      Store.removePhoto(id);
      status.textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';
    }
  });

  tools.append(button(target.photo ? '사진 바꾸기' : '사진 올리기', 'mini-btn', () => fileInput.click()));
  if (target.photo) {
    tools.append(confirmButton('사진 지우기', 'mini-btn danger', '정말 지울까요?', async () => {
      const old = target.photo;
      target.photo = null;
      if (await saveNow(key)) Store.removePhoto(old);
      else target.photo = old;
      renderNostalgia();
    }));
  }
  tools.append(fileInput, status);
  return tools;
}

// 사진 미리보기 칸 (꾸미기 모드)
function nsPhotoPreview(id, className) {
  const box = el('div', `ns-photo ${className || ''}`);
  if (id) box.append(nsImage(id, ''));
  else box.append(el('span', 'ns-photo-empty', '사진 없음'));
  return box;
}

// ▲ ▼ 삭제 (목록 안 순서 바꾸기·지우기)
function nsItemTools(list, item, key) {
  const tools = el('div', 'ns-tools');
  const index = list.indexOf(item);
  const move = (direction) => () => {
    if (moveItem(list, list.indexOf(item), direction)) {
      saveNow(key);
      renderNostalgia();
    }
  };
  const up = button('▲', 'mini-btn', move(-1));
  up.disabled = index === 0;
  up.setAttribute('aria-label', '위로');
  const down = button('▼', 'mini-btn', move(1));
  down.disabled = index === list.length - 1;
  down.setAttribute('aria-label', '아래로');
  const del = confirmButton('삭제', 'mini-btn danger', '정말 삭제?', async () => {
    list.splice(list.indexOf(item), 1);
    if (await saveNow(key) && item.photo) Store.removePhoto(item.photo);
    renderNostalgia();
  });
  tools.append(up, down, del);
  return tools;
}

// 한 줄 칸 · 여러 줄 칸 (적으면 잠시 뒤 저장)
function nsInput(target, prop, key, label, placeholder, maxLength) {
  const input = textInput(target[prop], placeholder, (value) => {
    target[prop] = value;
    saveLater(key);
  });
  if (maxLength) input.maxLength = maxLength;
  return field(label, input);
}

function nsArea(target, prop, key, label, placeholder, rows) {
  const area = textArea(target[prop], placeholder, (value) => {
    target[prop] = value;
    saveLater(key);
  }, Math.max(rows, target[prop].split('\n').length + 1));
  return field(label, area);
}

// "+ 추가" 버튼: 새 칸을 만들고 첫 칸에 바로 글을 쓸 수 있게
function nsAddButton(label, boxId, onAdd) {
  return button(label, 'mini-btn add', () => {
    onAdd();
    renderNostalgia();
    $(boxId).querySelector('.ns-edit:last-of-type input, .ns-edit:last-of-type textarea')?.focus();
  });
}

/* 1) 캐릭터 카드 두 장 */

function renderNsChars() {
  const box = $('ns-chars');
  if (editing) {
    box.replaceChildren(...state.nsChars.map(nsCharEditor));
    return;
  }
  box.replaceChildren(...state.nsChars.map((c, i) => (nsHasChar(c) ? nsCharCard(c, i) : null)).filter(Boolean));
}

function nsCharCard(c, i) {
  const card = el('article', `ns-char ns-c${i}`);
  // 사진: 한마디가 있으면 누를 때마다 사진 위에 말풍선이 떠요 (사진이 커지지는 않아요)
  if (c.photo) card.append(c.lines.length ? nsQuipPic(c, i) : nsPhotoPreview(c.photo));
  if (c.name.trim()) card.append(el('h3', 'ns-name', c.name));
  if (c.title.trim()) card.append(el('p', 'ns-title', c.title));
  if (c.info.trim()) card.append(el('p', 'ns-info', c.info));
  if (c.quote.trim()) card.append(el('p', 'ns-quote', c.quote.trim()));
  if (c.desc.trim()) card.append(el('p', 'ns-desc', c.desc.trim()));
  if (c.keywords.length) {
    const list = el('ul', 'ns-keywords');
    c.keywords.forEach((k) => list.append(el('li', '', k.trim())));
    card.append(list);
  }
  // 사진이 없을 때만 [말 걸기] 단추로 말풍선을 띄워요
  if (c.lines.length && !c.photo) card.append(nsLineTalk(c));
  return card;
}

// 말풍선은 10초 뒤에 0.4초 동안 스르르 흐려지며 사라져요 (다시 누르면 그때부터 10초)
const NS_QUIP_SHOW_MS = 10000;
const NS_QUIP_FADE_MS = 400;

// 한마디 말풍선 + 누를 때마다 한마디를 무작위로 골라 띄우는 함수 (방금 나온 말은 바로 다시 안 나와요)
function nsQuipBubble(c) {
  const bubble = el('p', 'ns-line-bubble');
  bubble.hidden = true;
  bubble.setAttribute('aria-live', 'polite');
  let last = -1;
  let hideTimer = 0;
  let fadeTimer = 0;
  const say = () => {
    // 다시 누르면 10초를 처음부터 다시 세요 (흐려지는 도중이어도 바로 또렷하게 다시 떠요)
    clearTimeout(hideTimer);
    clearTimeout(fadeTimer);
    bubble.classList.remove('is-leaving');
    const count = c.lines.length;
    let n = Math.floor(Math.random() * (count - (last >= 0 && count > 1 ? 1 : 0)));
    if (last >= 0 && count > 1 && n >= last) n += 1;
    last = n;
    bubble.textContent = c.lines[n];
    bubble.hidden = false;
    bubble.classList.remove('is-pop');
    void bubble.offsetWidth;  // 다시 누를 때도 톡 튀어나오게
    bubble.classList.add('is-pop');
    hideTimer = setTimeout(() => {
      bubble.classList.add('is-leaving');  // 흐려지면서
      fadeTimer = setTimeout(() => {
        bubble.hidden = true;               // 사라져요
        bubble.classList.remove('is-leaving', 'is-pop');
      }, NS_QUIP_FADE_MS);
    }, NS_QUIP_SHOW_MS);
  };
  return { bubble, say };
}

// 캐릭터 사진을 누르면 한마디가 떠요 (사진 아래 안내 글 = 눌러 보라는 뜻)
function nsQuipPic(c, i) {
  const wrap = el('div', 'ns-quip-pic');
  const { bubble, say } = nsQuipBubble(c);
  const pic = button('', 'ns-photo is-talk', say);
  pic.setAttribute('aria-label', `${nsName(i)}에게 말 걸기`);
  pic.title = '눌러서 말 걸기';
  pic.append(nsImage(c.photo, nsName(i)));
  wrap.append(pic, el('p', 'ns-quip-hint', '(사진을 누르면 한마디)'), bubble);
  return wrap;
}

// 사진이 없는 캐릭터: [말 걸기]를 누르면 단추 아래에 말풍선이 떠요
function nsLineTalk(c) {
  const box = el('div', 'ns-quip');  // 대화 줄(.ns-line)과 이름이 겹치지 않게
  const { bubble, say } = nsQuipBubble(c);
  const talk = button('말 걸기', 'mini-btn ns-line-btn', say);
  box.append(talk, bubble);
  return box;
}

function nsCharEditor(c, i) {
  const key = 'nsChars';
  const box = el('div', `ns-edit ns-c${i}`);
  const head = el('div', 'ns-edit-head');
  head.append(el('span', 'ns-edit-title', `캐릭터 ${i + 1}`));

  const top = el('div', 'ns-edit-photo');
  top.append(nsPhotoPreview(c.photo, 'is-small'), nsPhotoTools(c, key, 800));

  const keywords = textInput(c.keywords.join(', '), '예: 다정함, 고집쟁이', (value) => {
    c.keywords = value.split(',').map((k) => k.trim()).filter(Boolean);
    saveLater(key);
  });

  box.append(
    head,
    top,
    nsInput(c, 'name', key, '이름', '예: 하나', 30),
    nsInput(c, 'title', key, '한 줄 소개', '예: 한 줄로 소개해요', 40),
    nsInput(c, 'info', key, '기본 정보', '예: 성별 / 키 / 종족', 40),
    nsArea(c, 'quote', key, '대사', '캐릭터를 잘 보여 주는 대사 한마디', 2),
    nsArea(c, 'desc', key, '설정', '간단한 설정을 적어요', 4),
    field('키워드 (쉼표 , 로 나눠 적어요)', keywords),
    field('한마디 (한 줄에 하나씩 · 손님이 캐릭터 사진을 누르면 사진 위 말풍선에 무작위로 하나씩 나와요)', textArea(
      c.lines.join('\n'), '예: 안녕!\n예: 오늘 날씨 좋다.', (value) => {
        c.lines = value.split('\n').map((l) => l.trim()).filter(Boolean);
        saveLater(key);
      }, 4)),
  );
  return box;
}

/* 2) 서사 타임라인 */

function renderNsTimeline() {
  const box = $('ns-timeline');
  const list = state.nsTimeline;
  $('ns-timeline-sec').hidden = !editing && list.length === 0;

  if (editing) {
    const key = 'nsTimeline';
    const editors = list.map((t, index) => {
      const card = el('div', 'ns-edit');
      const head = el('div', 'ns-edit-head');
      head.append(el('span', 'ns-edit-title', `#${index + 1}`), nsItemTools(list, t, key));
      card.append(
        head,
        nsInput(t, 'label', key, '띠 문구 (작은 이름표)', '예: 1막, 첫 만남', 60),
        nsInput(t, 'title', key, '제목', '예: 처음 만난 날', 60),
        nsArea(t, 'body', key, '내용', '이 시기에 있었던 일을 적어요', 5),
      );
      return card;
    });
    const wrap = el('div', 'ns-edit-list');
    wrap.append(...editors);
    box.replaceChildren(wrap, nsAddButton('+ 타임라인 추가', 'ns-timeline', () => {
      list.push({ id: uid(), label: '', title: '', body: '' });
      saveNow(key);
    }));
    return;
  }

  const ol = el('ol', 'box ns-timeline');
  list.forEach((t) => {
    if (!t.label.trim() && !t.title.trim() && !t.body.trim()) return;
    const li = el('li', 'ns-tl');
    if (t.label.trim()) li.append(el('span', 'ns-tl-label', t.label));
    if (t.title.trim()) li.append(el('h4', 'ns-tl-title', t.title));
    if (t.body.trim()) li.append(el('p', 'ns-tl-body', t.body.trim()));
    ol.append(li);
  });
  box.replaceChildren(ol);
}

/* 3) 소중한 물건 */

function renderNsItems() {
  const box = $('ns-items');
  const list = state.nsItems;
  $('ns-items-sec').hidden = !editing && list.length === 0;

  if (editing) {
    const key = 'nsItems';
    const editors = list.map((item, index) => {
      const card = el('div', 'ns-edit');
      const head = el('div', 'ns-edit-head');
      head.append(el('span', 'ns-edit-title', `물건 ${index + 1}`), nsItemTools(list, item, key));

      const top = el('div', 'ns-edit-photo');
      top.append(nsPhotoPreview(item.photo, 'is-small is-item'), nsPhotoTools(item, key, 1200));

      const owner = el('select', 'edit-input');
      [['', '정하지 않음'], ['0', nsName(0)], ['1', nsName(1)]].forEach(([value, text]) => {
        const option = el('option', '', text);
        option.value = value;
        owner.append(option);
      });
      owner.value = item.owner === null ? '' : String(item.owner);
      owner.addEventListener('change', () => {
        item.owner = owner.value === '' ? null : Number(owner.value);
        saveNow(key);
      });

      card.append(
        head,
        top,
        nsInput(item, 'name', key, '이름', '예: 오래된 목걸이', 40),
        field('누구의 물건?', owner),
        nsArea(item, 'desc', key, '설명', '어떤 물건인지, 왜 소중한지', 3),
      );
      return card;
    });
    const wrap = el('div', 'ns-edit-list');
    wrap.append(...editors);
    box.replaceChildren(wrap, nsAddButton('+ 물건 추가', 'ns-items', () => {
      list.push({ id: uid(), photo: null, name: '', owner: null, desc: '' });
      saveNow(key);
    }));
    return;
  }

  const grid = el('div', 'ns-items');
  list.forEach((item) => {
    const card = el('article', `ns-item${item.owner === null ? '' : ` ns-c${item.owner}`}`);
    const name = item.name.trim() || '소중한 물건';
    if (item.photo) card.append(nsZoomPic(item.photo, name, 'ns-item-pic'));
    const head = el('div', 'ns-item-head');
    if (item.owner !== null) head.append(el('span', 'ns-owner', nsName(item.owner)));
    head.append(el('h4', 'ns-item-name', name));
    card.append(head);
    if (item.desc.trim()) card.append(el('p', 'ns-item-desc', item.desc.trim()));
    grid.append(card);
  });
  box.replaceChildren(grid);
}

/* 4) 대화 (프로필 사진 + 말풍선) */

function renderNsTalk() {
  const box = $('ns-talk');
  const list = state.nsTalk;
  $('ns-talk-sec').hidden = !editing && list.length === 0;

  if (editing) {
    const key = 'nsTalk';
    const editors = list.map((line) => {
      const card = el('div', `ns-edit ns-talk-edit${line.who === 'note' ? '' : ` ns-c${line.who}`}`);
      const who = el('select', 'edit-input ns-who');
      who.setAttribute('aria-label', '누가 말해요?');
      [['0', nsName(0)], ['1', nsName(1)], ['note', '지문 (가운데 작은 글)']].forEach(([value, text]) => {
        const option = el('option', '', text);
        option.value = value;
        who.append(option);
      });
      who.value = String(line.who);
      who.addEventListener('change', () => {
        line.who = who.value === 'note' ? 'note' : Number(who.value);
        saveNow(key);
        renderNostalgia();
      });

      const head = el('div', 'ns-edit-head');
      head.append(who, nsItemTools(list, line, key));
      const text = textArea(line.text, line.who === 'note' ? '예: 잠시 정적이 흘렀다.' : '대사', (value) => {
        line.text = value;
        saveLater(key);
      }, Math.max(2, line.text.split('\n').length + 1));
      text.setAttribute('aria-label', '대사');
      card.append(head, text);
      return card;
    });
    const wrap = el('div', 'ns-edit-list');
    wrap.append(...editors);
    box.replaceChildren(wrap, nsAddButton('+ 대사 추가', 'ns-talk', () => {
      // 마지막에 말한 사람과 번갈아 가며
      const last = [...list].reverse().find((l) => l.who !== 'note');
      list.push({ id: uid(), who: last && last.who === 0 ? 1 : 0, text: '' });
      saveNow(key);
    }));
    return;
  }

  const talk = el('div', 'box ns-talk');
  list.forEach((line) => {
    const text = line.text.trim();
    if (!text) return;
    if (line.who === 'note') {
      talk.append(el('p', 'ns-note', text));
      return;
    }
    const i = line.who;
    const row = el('div', `ns-line ns-c${i}${i === 1 ? ' is-right' : ''}`);
    const avatar = el('div', 'ns-avatar');
    const c = state.nsChars[i];
    if (c.photo) avatar.append(nsImage(c.photo, ''));
    else avatar.append(el('span', 'ns-avatar-letter', nsName(i).slice(0, 1)));
    const body = el('div', 'ns-line-body');
    body.append(el('span', 'ns-speaker', nsName(i)), el('p', 'ns-say', text));
    row.append(avatar, body);
    talk.append(row);
  });
  box.replaceChildren(talk);
}


/* ---------- 11. 게시판 (카테고리별 글) ---------- */

/* --- 게시판 비밀글 (비밀번호로 잠그기) ---
   · 비밀글은 본문을 비밀번호로 암호화해서 저장해요 (비밀번호 → PBKDF2로 열쇠를 만들고, AES-GCM으로 잠가요).
     저장소에는 알아볼 수 없는 글자만 남아서, 비밀번호를 모르면 손님도 · 저장소를 직접 들여다봐도 못 읽어요.
   · 비밀번호는 어디에도 저장하지 않아요. 그래서 잊어버리면 주인도 본문을 되살릴 수 없어요.
   · 제목 · 카테고리 · 날짜는 목록에 그대로 보여요.
   · 비밀글에는 댓글을 달지 않아요 (댓글은 누구나 읽을 수 있어서 비밀이 새어 나가요). */
const PostLock = (() => {
  const ITERATIONS = 250000;
  const MIN_LENGTH = 4;
  const enc = new TextEncoder();
  const toB64 = (buf) => {
    const bytes = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  async function keyFrom(password, salt, iterations) {
    const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, base,
      { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
    );
  }

  // { body, format } → 잠긴 상자 { v, iter, salt, iv, data }
  async function lock(content, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await keyFrom(password, salt, ITERATIONS);
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(content)));
    return { v: 1, iter: ITERATIONS, salt: toB64(salt), iv: toB64(iv), data: toB64(data) };
  }

  // 잠긴 상자 → { body, format } (비밀번호가 틀리면 null)
  async function unlock(box, password) {
    try {
      const key = await keyFrom(password, fromB64(box.salt), Number(box.iter) || ITERATIONS);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.data));
      const content = JSON.parse(new TextDecoder().decode(plain));
      return { body: String(content.body ?? ''), format: content.format };
    } catch {
      return null;
    }
  }

  // 암호화 기능이 있는 브라우저인지 (https 주소에서만 돼요)
  const supported = () => Boolean(window.crypto?.subtle);

  return { lock, unlock, supported, MIN_LENGTH };
})();

// 이번에 비밀번호로 연 비밀글 (글 id → { body, format, password }). 새로고침하면 다시 잠겨요
const openedPosts = new Map();

// 비밀글인지 (잠긴 상자가 있는지)
const isLockedPost = (post) => Boolean(post?.lock && typeof post.lock.data === 'string');

// 비밀글 표시 (게시판 목록에서 제목 앞에)
function postLockIcon() {
  return el('span', 'post-lock', '[비밀글]');
}

// 비밀글 보기: 비밀번호를 넣는 칸
function makeUnlockBox(post) {
  const form = el('form', 'post-unlock');
  const msg = el('p', 'post-unlock-msg');
  msg.textContent = '비밀번호를 아는 사람만 볼 수 있는 비밀글이에요.';
  const status = el('p', 'post-unlock-status');
  status.setAttribute('role', 'status');
  if (!PostLock.supported()) {
    status.textContent = '이 브라우저에서는 비밀글을 열 수 없어요.';
    form.append(msg, status);
    return form;
  }
  const pw = el('input', 'edit-input');
  pw.type = 'password';
  pw.placeholder = '비밀번호';
  pw.autocomplete = 'off';
  pw.required = true;
  pw.setAttribute('aria-label', '비밀글 비밀번호');
  const open = el('button', 'btn', '열기');
  open.type = 'submit';
  const row = el('div', 'post-unlock-row');
  row.append(pw, open);
  form.append(msg, row, status);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!pw.value || open.disabled) return;
    open.disabled = true;
    status.textContent = '여는 중…';
    const content = await PostLock.unlock(post.lock, pw.value);
    open.disabled = false;
    if (!content) {
      status.textContent = '비밀번호가 맞지 않아요.';
      pw.select();
      return;
    }
    openedPosts.set(post.id, { ...content, password: pw.value });
    renderBoard();
  });
  return form;
}

function catExists(id) {
  return state.board.cats.some((c) => c.id === id);
}

function catName(id) {
  return state.board.cats.find((c) => c.id === id)?.name || '분류 없음';
}

function renderBoard() {
  if (boardFilter !== 'all' && boardFilter !== 'none' && !catExists(boardFilter)) boardFilter = 'all';
  renderCatChips();

  const manager = $('board-cat-manager');
  manager.replaceChildren();
  if (canWrite() && catManagerOpen) manager.append(makeCatManager());

  const view = $('board-view');
  // 잠긴 비밀글은 비밀번호로 먼저 열어야 고칠 수 있어요
  const editing = boardView.mode === 'write' && boardView.id ? state.board.posts.find((p) => p.id === boardView.id) : null;
  if (editing && isLockedPost(editing) && !openedPosts.has(editing.id)) boardView = { mode: 'read', id: editing.id };
  if (boardView.mode === 'write' && canWrite()) {
    // 같은 글을 쓰는 중이면 쓰던 칸을 그대로 다시 붙여요
    const key = String(boardView.id ?? 'new');
    if (!postForm || postForm.dataset.for !== key) {
      postForm = makePostForm(boardView.id);
      postForm.dataset.for = key;
    }
    view.replaceChildren(postForm);
    if (currentPage === 'board') syncAddress();
    return;
  }
  postForm = null;
  if (boardView.mode === 'read') view.replaceChildren(makePostView(boardView.id));
  else view.replaceChildren(makePostList());
  if (currentPage === 'board') syncAddress();  // 글을 열면 …/#board/글번호, 목록이면 …/#board
}

// 카테고리 버튼 줄
function renderCatChips() {
  const bar = $('board-cats');
  const posts = state.board.posts;
  bar.replaceChildren();

  const chip = (id, name, count) => {
    const b = button(`${name} (${count})`, 'cat-chip', () => {
      boardFilter = id;
      boardView = { mode: 'list' };
      renderBoard();
    });
    b.setAttribute('aria-pressed', String(boardFilter === id));
    return b;
  };

  bar.append(chip('all', '전체', posts.length));
  state.board.cats.forEach((cat) => {
    bar.append(chip(cat.id, cat.name || '(이름 없음)', posts.filter((p) => p.catId === cat.id).length));
  });

  const uncategorized = posts.filter((p) => !catExists(p.catId)).length;
  if (uncategorized) bar.append(chip('none', '분류 없음', uncategorized));

  if (canWrite()) {
    bar.append(button(catManagerOpen ? '카테고리 관리 닫기' : '⚙ 카테고리 관리', 'mini-btn', () => {
      catManagerOpen = !catManagerOpen;
      renderBoard();
    }));
  }
}

// 카테고리 추가·이름 바꾸기·순서·삭제
function makeCatManager() {
  const box = el('div', 'cat-manager');
  const cats = state.board.cats;
  box.append(el('p', 'field-label', '카테고리 이름을 고치거나, 순서를 바꾸거나, 지울 수 있어요.'));

  cats.forEach((cat, index) => {
    const line = el('div', 'row-edit');

    const name = textInput(cat.name, '카테고리 이름', (value) => {
      cat.name = value;
      saveLater('board');
      renderCatChips();
    });
    name.classList.add('row-value');
    name.maxLength = 20;

    const up = button('▲', 'mini-btn', () => {
      if (moveItem(cats, index, -1)) { saveNow('board'); renderBoard(); }
    });
    up.disabled = index === 0;
    up.setAttribute('aria-label', '위로 올리기');

    const down = button('▼', 'mini-btn', () => {
      if (moveItem(cats, index, 1)) { saveNow('board'); renderBoard(); }
    });
    down.disabled = index === cats.length - 1;
    down.setAttribute('aria-label', '아래로 내리기');

    const count = state.board.posts.filter((p) => p.catId === cat.id).length;
    const confirmLabel = count ? `정말 삭제? (글 ${count}개는 "분류 없음"으로)` : '정말 삭제?';
    const del = confirmButton('삭제', 'mini-btn danger', confirmLabel, () => {
      cats.splice(cats.indexOf(cat), 1);
      state.board.posts.forEach((p) => { if (p.catId === cat.id) p.catId = null; });
      saveNow('board');
      renderBoard();
    });

    line.append(name, up, down, del);
    box.append(line);
  });

  box.append(button('+ 카테고리 추가', 'mini-btn add', () => {
    cats.push({ id: uid(), name: '새 카테고리' });
    saveNow('board');
    renderBoard();
    const inputs = $('board-cat-manager').querySelectorAll('.row-value');
    inputs[inputs.length - 1]?.select();
  }));

  return box;
}

function filteredPosts() {
  const posts = [...state.board.posts].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  if (boardFilter === 'all') return posts;
  if (boardFilter === 'none') return posts.filter((p) => !catExists(p.catId));
  return posts.filter((p) => p.catId === boardFilter);
}

// 글 목록
function makePostList() {
  const wrap = el('div');

  if (canWrite()) {
    const top = el('div', 'board-top');
    top.append(button('+ 글쓰기', 'btn', () => {
      boardView = { mode: 'write', id: null };
      renderBoard();
    }));
    wrap.append(top);
  }

  const posts = filteredPosts();
  if (posts.length === 0) {
    wrap.append(el('p', 'empty', '아직 글이 없어요.'));
    return wrap;
  }

  const pageKey = `board:${boardFilter}`;  // 카테고리마다 따로 기억해요
  const range = pageRange(pageKey, posts.length, PER_PAGE.board);
  const list = el('ul', 'post-list');
  posts.slice(range.start, range.end).forEach((post, i) => {
    const index = range.start + i;
    const li = el('li');
    li.append(el('span', 'post-no', String(posts.length - index)), el('span', 'tag', catName(post.catId)));
    if (isLockedPost(post)) li.append(postLockIcon());
    li.append(routeLink(`board/${post.id}`, 'post-title', post.title || '(제목 없음)'));
    const n = commentCount(`post:${post.id}`);
    if (n) li.append(el('span', newCommentsOn(`post:${post.id}`) ? 'comment-cnt is-new' : 'comment-cnt', `[${n}]`));
    if (isFresh(post.createdAt)) li.append(freshBadge());
    li.append(el('span', 'post-date', formatShort(post.createdAt)));
    list.append(li);
  });
  wrap.append(list);
  const nav = pager(pageKey, range, renderBoard, $('page-board'));
  if (nav) wrap.append(nav);
  return wrap;
}

// 글 하나 보기
function makePostView(id) {
  const post = state.board.posts.find((p) => p.id === id);
  if (!post) {
    boardView = { mode: 'list' };
    return makePostList();
  }

  const locked = isLockedPost(post);
  const opened = locked ? openedPosts.get(post.id) : null;

  const article = el('article', locked ? 'post-view is-secret' : 'post-view');
  const head = el('div', 'post-head');
  head.append(el('span', 'tag', catName(post.catId)), el('h3', 'post-view-title', post.title || '(제목 없음)'));
  if (locked) head.append(lockBadge());
  head.append(el('span', 'post-date', formatDateTime(post.createdAt)));

  const actions = el('div', 'form-actions');
  actions.append(
    button('← 목록', 'mini-btn', () => backToList(() => {
      boardView = { mode: 'list' };
      renderBoard();
    })),
    shareButton(() => ({ title: post.title || '게시판 글', route: `board/${post.id}` })),
  );

  // 연 비밀글은 다시 잠글 수 있어요 (이 화면에서만 닫혀요)
  if (opened) {
    actions.append(button('다시 잠그기', 'mini-btn', () => {
      openedPosts.delete(post.id);
      renderBoard();
    }));
  }

  if (canWrite()) {
    // 잠긴 비밀글은 비밀번호로 연 다음에 고칠 수 있어요. 지우기는 비밀번호를 잊었을 때도 돼요
    if (!locked || opened) {
      actions.append(button('수정', 'mini-btn', () => {
        boardView = { mode: 'write', id: post.id };
        renderBoard();
      }));
    }
    actions.append(confirmButton('삭제', 'mini-btn danger', '정말 삭제?', () => {
      state.board.posts = state.board.posts.filter((p) => p.id !== post.id);
      openedPosts.delete(post.id);
      saveNow('board').then((ok) => { if (ok) forgetComments(`post:${post.id}`); });
      boardView = { mode: 'list' };
      renderBoard();
      renderNews();
    }));
  }

  if (locked && !opened) {
    article.append(head, makeUnlockBox(post), actions);
    return article;
  }
  const shown = opened ? { ...post, body: opened.body, format: opened.format } : post;
  article.append(head, renderPostBody(shown), actions);
  // 비밀글에는 댓글을 달지 않아요 (댓글은 누구나 읽을 수 있어서)
  if (!locked) article.append(commentSection(`post:${post.id}`, { title: '댓글' }));
  return article;
}

// 글쓰기·글 고치기
function makePostForm(id) {
  const existing = id ? state.board.posts.find((p) => p.id === id) : null;
  const form = el('form', 'post-form');

  const cat = el('select', 'edit-input');
  [{ id: '', name: '분류 없음' }, ...state.board.cats].forEach((c) => {
    const option = el('option', '', c.name || '(이름 없음)');
    option.value = c.id;
    cat.append(option);
  });
  if (existing) cat.value = catExists(existing.catId) ? existing.catId : '';
  else if (catExists(boardFilter)) cat.value = boardFilter;
  else cat.value = state.board.cats[0]?.id ?? '';

  const title = textInput(existing?.title || '', '제목', () => {});
  title.required = true;
  title.maxLength = 100;
  // 비밀글을 고칠 때는 비밀번호로 연 본문을 칸에 넣어요
  const opened = existing && isLockedPost(existing) ? openedPosts.get(existing.id) : null;
  const editor = bodyEditor(opened ? { ...existing, body: opened.body, format: opened.format } : existing);

  // 비밀글 칸: 체크하면 비밀번호 칸이 나와요
  const secretBox = el('div', 'post-secret');
  const secretLabel = el('label', 'gb-secret');
  const secret = el('input');
  secret.type = 'checkbox';
  secret.checked = Boolean(opened);
  secretLabel.append(secret, el('span', '', '비밀글로 쓰기 (비밀번호를 아는 사람만 볼 수 있어요)'));
  const pw = el('input', 'edit-input');
  pw.type = 'password';
  pw.placeholder = `비밀번호 (${PostLock.MIN_LENGTH}자 이상)`;
  pw.autocomplete = 'new-password';
  pw.value = opened?.password || '';
  pw.setAttribute('aria-label', '비밀글 비밀번호');
  const pwRow = el('div', 'post-secret-pw');
  pwRow.append(pw, el('p', 'post-secret-note',
    '본문을 이 비밀번호로 잠가서 저장해요. 비밀번호는 어디에도 남지 않아서, 잊어버리면 주인도 열 수 없어요. 제목은 목록에 그대로 보여요.'));
  pwRow.hidden = !secret.checked;
  secret.addEventListener('change', () => {
    pwRow.hidden = !secret.checked;
    if (secret.checked) pw.focus();
  });
  secretBox.append(secretLabel, pwRow);
  secretBox.hidden = !PostLock.supported();
  const status = el('p', 'post-secret-status');
  status.setAttribute('role', 'status');

  const actions = el('div', 'form-actions');
  const submit = el('button', 'btn', existing ? '수정하기' : '올리기');
  submit.type = 'submit';
  actions.append(
    button('취소', 'mini-btn', () => {
      boardView = existing ? { mode: 'read', id: existing.id } : { mode: 'list' };
      renderBoard();
    }),
    submit,
  );

  form.append(field('카테고리', cat), field('제목', title), editor.element, secretBox, status, actions);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const content = { body: editor.value(), format: editor.format() };
    const data = { catId: cat.value || null, title: title.value.trim() };
    const wantLock = secret.checked && PostLock.supported();
    if (wantLock && pw.value.length < PostLock.MIN_LENGTH) {
      status.textContent = `비밀번호를 ${PostLock.MIN_LENGTH}자 이상 적어 주세요.`;
      pw.focus();
      return;
    }
    if (wantLock) {
      // 본문은 잠긴 상자에만 넣고, 바깥 본문 칸은 비워요
      submit.disabled = true;
      status.textContent = '비밀번호로 잠그는 중…';
      data.lock = await PostLock.lock(content, pw.value);
      data.body = '';
      data.format = 'rich';
      submit.disabled = false;
    } else {
      Object.assign(data, content);
    }
    let postId;
    if (existing) {
      if (!wantLock) delete existing.lock;
      Object.assign(existing, data, { updatedAt: new Date().toISOString() });
      postId = existing.id;
    } else {
      postId = uid();
      state.board.posts.push({ id: postId, createdAt: new Date().toISOString(), ...data });
    }
    // 방금 쓴 사람은 비밀번호를 다시 안 넣어도 바로 볼 수 있게 열어 둬요
    if (wantLock) openedPosts.set(postId, { ...content, password: pw.value });
    else openedPosts.delete(postId);
    saveNow('board');
    boardView = { mode: 'read', id: postId };
    renderBoard();
    renderNews();
  });

  setTimeout(() => title.focus(), 0);
  return form;
}


/* ---------- 12. 홈: 최근 소식 (다이어리·게시판·사진첩에서 자동으로 모아요) ---------- */

function renderNews() {
  const items = [
    ...state.diary.map((d) => ({
      type: '다이어리', title: d.title, at: d.createdAt || d.date, route: `${ADDRESS.diary}/${d.id}`,
    })),
    ...state.board.posts.map((p) => ({
      type: '게시판', title: p.title, at: p.createdAt, route: `${ADDRESS.board}/${p.id}`,
    })),
    ...state.photos.map((ph) => ({
      type: '사진첩', title: ph.caption || '새 사진', at: ph.createdAt, route: `${ADDRESS.photos}/${photoKey(ph.id)}`,
    })),
  ]
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, 5);

  const list = $('news-list');
  list.replaceChildren();
  if (items.length === 0) {
    list.append(el('li', 'empty', '아직 소식이 없어요.'));
    return;
  }
  items.forEach((item) => {
    const li = el('li');
    li.append(
      el('span', 'tag', item.type),
      routeLink(item.route, 'news-link', item.title || '(제목 없음)'),
    );
    if (isFresh(item.at)) li.append(freshBadge());
    li.append(el('span', 'date', formatShort(item.at)));
    list.append(li);
  });
}


/* ---------- 12-1. 새 글 표시 ----------
   · 누구에게나: 3일 안에 올라온 글 · 사진 · 일기 · 방명록에 "N" 표시
   · 주인에게만: 마지막으로 본 뒤에 새로 생긴 방명록 · 댓글 · 타임캡슐에 "NEW" 표시,
     메뉴 탭(방명록 · 사진첩 · 게시판)에는 새로 온 개수가 숫자로 떠요.
     그 탭을 열면 "다 봤어요"로 기억해요 (이 브라우저에만 기억해요). */

const FRESH_MS = 3 * 24 * 60 * 60 * 1000;
const SEEN_KEY = 'minihome:ownerSeen';
const SEEN_AREA = { guestbook: 'guestbook', capsule: 'guestbook', photos: 'photos', board: 'board' };
let ownerSeen = null;  // 마지막으로 본 때 { guestbook, photos, board } (탭 숫자는 이걸로)
let seenBefore = {};   // 이번에 들어왔을 때의 기준 (NEW 표시는 이걸로, 그래서 탭을 열어도 이번엔 계속 보여요)

// 3일 안에 올라왔는지
function isFresh(at) {
  const t = Date.parse(at);
  return Number.isFinite(t) && Date.now() - t < FRESH_MS && Date.now() - t > -60000;
}

// N 표시
function freshBadge() {
  const badge = el('span', 'new-badge', 'N');
  badge.title = '3일 안에 올라온 새 글';
  return badge;
}

// 주인용 NEW 표시
function unseenChip() {
  const chip = el('span', 'unseen-chip', 'NEW');
  chip.title = '마지막으로 본 뒤에 새로 왔어요';
  return chip;
}

function loadOwnerSeen() {
  try {
    ownerSeen = JSON.parse(localGet(SEEN_KEY) || 'null');
  } catch {
    ownerSeen = null;
  }
  if (!ownerSeen || typeof ownerSeen !== 'object') {
    // 처음엔 3일 전부터 본 걸로 쳐요 (그동안 온 건 NEW로 보여요)
    const start = new Date(Date.now() - FRESH_MS).toISOString();
    ownerSeen = { guestbook: start, photos: start, board: start };
  }
  ['guestbook', 'photos', 'board'].forEach((area) => {
    if (!Number.isFinite(Date.parse(ownerSeen[area]))) ownerSeen[area] = new Date().toISOString();
  });
  seenBefore = { ...ownerSeen };
}
loadOwnerSeen();

// 주인이 아직 못 본 것인지 (area: guestbook · photos · board)
function isUnseen(area, at) {
  return owner && Date.parse(at) > Date.parse(seenBefore[area]);
}

// 댓글 이름표(guestbook:… / photo:… / post:…) → 어느 탭 것인지
function commentArea(target) {
  if (target.startsWith('guestbook:')) return 'guestbook';
  if (target.startsWith('photo:')) return 'photos';
  return 'board';
}

// 손님이 남긴 것만 세요 (주인이 쓴 건 빼고)
function unseenCount(area, since) {
  const after = (at) => Date.parse(at) > Date.parse(since);
  let n = 0;
  if (commentsReady) {
    comments.forEach((list, target) => {
      if (commentArea(target) === area) n += list.filter((c) => !c.byOwner && after(c.createdAt)).length;
    });
  }
  if (area === 'guestbook') {
    n += (state.guestbook || []).filter((e) => after(e.createdAt)).length;
    n += capsules.filter((c) => !c.byOwner && after(c.createdAt)).length;
  }
  return n;
}

// 이 페이지를 열었으니 "다 봤어요" (탭 숫자가 사라져요)
function noteSeen() {
  const area = SEEN_AREA[currentPage];
  if (!owner || !area) return;
  ownerSeen[area] = new Date().toISOString();
  localSet(SEEN_KEY, JSON.stringify(ownerSeen));
  updateTabBadges();
}

// 메뉴 탭의 새 글 숫자 (주인에게만)
function updateTabBadges() {
  tabs.forEach((tab) => {
    tab.querySelector('.tab-new')?.remove();
    tab.removeAttribute('title');
    const area = SEEN_AREA[tab.dataset.page];
    if (!owner || !area || !ownerSeen) return;
    const n = unseenCount(area, ownerSeen[area]);
    if (!n) return;
    const dot = el('span', 'tab-new', n > 99 ? '99+' : String(n));
    dot.setAttribute('aria-hidden', 'true');
    tab.append(dot);
    tab.title = `새로 온 글·댓글 ${n}개`;
  });
}


/* ---------- 13. 방명록 ----------
   누구나 읽고, 쓰기는 회원만 (supabase/members.sql 을 돌리기 전에는 누구나 쓸 수 있어요).
   지우기·차단은 주인만 할 수 있어요. */

let member = null;  // 로그인한 회원 { nickname, banned } / 아니면 null

/* ---------- 13-1. 댓글 (방명록 · 사진 · 게시판 글) ----------
   누구나 읽고, 달기는 회원만 (이름은 닉네임으로 저절로 붙어요). 지우기·차단은 주인만.
   회원제를 켜기 전에는 손님 누구나 이름을 적고 달 수 있어요.
   주인으로 로그인해서 달면 이름 칸 없이 "주인" 표시가 붙어요.
   (Supabase에 comments 표를 만들기 전에는 댓글 칸이 아예 안 보여요) */

const COMMENT_NAME_KEY = 'minihome:commentName';
const comments = new Map();  // 'post:글id' 같은 이름표 → [댓글, …]
let commentsReady = false;

async function reloadComments() {
  try {
    const list = await Store.listComments();
    comments.clear();
    list.forEach((c) => {
      if (!comments.has(c.target)) comments.set(c.target, []);
      comments.get(c.target).push(c);
    });
    commentsReady = true;
  } catch {
    commentsReady = false;
  }
  renderCommentPlaces();
  updateTabBadges();
}

// 댓글이 들어가는 곳(방명록 · 게시판 · 사진첩)을 다시 그려요
function renderCommentPlaces() {
  renderGuestbook();
  renderBoard();
  renderGallery();
}


function newCommentsOn(target) {
  return owner && (comments.get(target) || []).some((c) => !c.byOwner && isUnseen(commentArea(target), c.createdAt));
}

function commentCount(target) {
  return commentsReady ? comments.get(target)?.length || 0 : 0;
}

// 방명록·사진·글을 지울 때 거기 달린 댓글도 같이 지워요
function forgetComments(target) {
  if (!commentCount(target)) return;
  comments.delete(target);
  Store.removeCommentsFor(target);
}

/* ---------- 손님 글 지키기: 사람 확인(캡차) · 주인 이름 흉내 막기 ----------
   손님이 방명록·댓글·타임캡슐을 보낼 때, Cloudflare Turnstile이 "사람 맞아요" 표를 줘요.
   보통은 아무것도 안 보이고 지나가고, 수상할 때만 체크 칸이 잠깐 떠요.
   Cloudflare 코드는 손님이 처음 글을 보낼 때만 불러와요 (주인 화면에는 안 들어와요).
   config.js 의 TURNSTILE_SITEKEY 가 비어 있으면 확인 없이 예전처럼 보내요. */
const Captcha = (() => {
  const SITEKEY = (typeof TURNSTILE_SITEKEY === 'string' ? TURNSTILE_SITEKEY : '').trim();
  const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  let loading = null;

  function load() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = TT.scriptURL(SCRIPT);
        s.async = true;
        s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('no turnstile')));
        s.onerror = () => reject(new Error('load failed'));
        document.head.append(s);
      }).catch((e) => { loading = null; throw e; });
    }
    return loading;
  }

  // action: 'guestbook' | 'comment' | 'capsule' (저장소가 같은 칸의 표인지 확인해요)
  // slot: 확인 칸이 떠야 할 때 들어갈 자리. 설정이 없으면 null, 실패하면 오류를 던져요
  async function token(action, slot) {
    if (!SITEKEY) return null;
    const ts = await load();
    return new Promise((resolve, reject) => {
      const box = el('div', 'captcha-box');
      slot.append(box);
      let id = null;
      let timer = null;
      let done = false;
      const finish = (fn, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { if (id !== null) ts.remove(id); } catch { /* 이미 사라졌어요 */ }
        box.remove();
        fn(value);
      };
      timer = setTimeout(() => finish(reject, new Error('timeout')), 120000);
      try {
        id = ts.render(box, {
          sitekey: SITEKEY,
          action,
          appearance: 'interaction-only',
          size: box.clientWidth < 300 ? 'compact' : 'normal',  // 좁은 휴대폰에서는 작은 칸으로 (보통 칸은 폭이 300px)
          theme: 'light',
          language: 'ko',
          callback: (t) => finish(resolve, t),
          'error-callback': () => { finish(reject, new Error('captcha error')); return true; },
          'expired-callback': () => finish(reject, new Error('expired')),
          'timeout-callback': () => finish(reject, new Error('timeout')),
        });
      } catch (e) {
        finish(reject, e);
      }
    });
  }

  return { token, enabled: () => Boolean(SITEKEY) };
})();

// 손님 글 보내기 직전: 사람 확인 표 받기. 주인이거나 캡차가 꺼져 있으면 null
// 실패하면 status에 안내를 적고 false를 돌려줘요
async function guestToken(action, slot, status) {
  if (canWrite() || !Captcha.enabled()) return null;
  status.textContent = '사람인지 확인하는 중… (체크 칸이 뜨면 눌러 주세요)';
  try {
    return await Captcha.token(action, slot);
  } catch {
    status.textContent = '사람 확인을 하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
    return false;
  }
}

// 로그인·가입처럼 Supabase 로그인 쪽에 보낼 때: 그쪽에 캡차가 켜져 있으면 표를 받아서 한 번 더 보내요
// (꺼져 있으면 Cloudflare 코드를 아예 안 불러와요)
async function withCaptcha(send, slot, status) {
  const first = await send(null);
  if (!first.captcha || !Captcha.enabled()) return first;
  const before = status.textContent;
  status.textContent = '사람인지 확인하는 중… (체크 칸이 뜨면 눌러 주세요)';
  let token;
  try {
    token = await Captcha.token('auth', slot);
  } catch {
    return { ok: false, message: '사람 확인을 하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.' };
  }
  status.textContent = before;
  return send(token);
}

// 손님 글이 거절됐을 때 보여 줄 말
function guestFailMessage(what) {
  switch (Store.writeProblem()) {
    case 'login': return '로그인이 풀렸어요. 다시 로그인해 주세요.';
    case 'banned': return '차단된 계정이라 글을 남길 수 없어요.';
    case 'reserved_name': return '주인 이름이나 "주인 · 관리자" 같은 이름은 쓸 수 없어요. 다른 이름을 적어 주세요.';
    case 'rate_limit': return '지금 글이 너무 많이 들어와서 잠깐 쉬는 중이에요. 조금 뒤에 다시 해 주세요.';
    case 'captcha': return '사람 확인이 안 됐어요. 다시 한 번 눌러 주세요.';
    default: return `${what} 잠시 뒤에 다시 해 주세요.`;
  }
}

// 손님이 쓰면 안 되는 이름인지 (저장소 supabase/captcha.sql 과 같은 규칙. 최종 판단은 저장소가 해요)
const RESERVED_NAMES = ['주인', '주인장', '홈피주인', '관리자', '운영자', 'owner', 'admin', 'administrator'];
const normalizeName = (name) => String(name || '').toLowerCase().replace(/[^a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ]/g, '');
function isReservedName(name) {
  const n = normalizeName(name);
  if (!n) return false;
  return [state.ownerName || DEFAULTS.ownerName, ...RESERVED_NAMES].some((x) => normalizeName(x) === n);
}
const RESERVED_NAME_MSG = '주인 이름이나 "주인 · 관리자" 같은 이름은 쓸 수 없어요. 다른 이름을 적어 주세요.';

// 주인만: 회원 차단 / 차단 풀기 단추 (방명록 글·댓글 옆). 차단되면 방명록·댓글을 더 못 남겨요
function banButton(memberId, name, banned) {
  return confirmButton(banned ? '차단 풀기' : '차단', 'gb-del', banned ? '정말 풀기?' : '정말 차단?', async () => {
    if (!(await Store.setMemberBanned(memberId, !banned))) {
      ownerMessage('차단 설정을 바꾸지 못했어요 ✕', { stay: true });
      return;
    }
    // 그 회원이 쓴 방명록·댓글 모두에 표시를 맞춰요
    state.guestbook.forEach((e) => { if (e.memberId === memberId) e.banned = !banned; });
    comments.forEach((items) => items.forEach((c) => { if (c.memberId === memberId) c.banned = !banned; }));
    renderCommentPlaces();
    ownerMessage(banned ? `${name} 님 차단을 풀었어요` : `${name} 님을 차단했어요. 이제 방명록·댓글을 남길 수 없어요`);
  });
}

// 댓글 목록 + 쓰는 칸
//   folded: true 이면 "댓글 달기"를 눌러야 쓰는 칸이 열려요 (방명록처럼 글이 많은 곳)
//   title:  위에 붙일 제목 (예: COMMENT)
//   onChange: 댓글이 달리거나 지워진 뒤에 할 일 (숫자 고치기 같은 것)
function commentSection(target, { folded = false, title = '', onChange = () => {} } = {}) {
  const wrap = el('div', 'comments');
  if (!commentsReady) return wrap;

  const heading = title ? el('p', 'comment-title') : null;
  const list = el('ul', 'comment-list');
  const form = el('form', 'comment-form');
  const mine = canWrite();
  const gated = Store.membersOn() && !mine && !member;       // 회원제인데 로그인 안 한 손님
  const banned = !mine && Boolean(member?.banned);

  const nameInput = el('input', 'comment-input comment-name-input');
  nameInput.type = 'text';
  nameInput.placeholder = '이름';
  nameInput.maxLength = 20;
  nameInput.value = localGet(COMMENT_NAME_KEY) || '';
  nameInput.setAttribute('aria-label', '댓글 쓴 사람 이름');
  nameInput.hidden = mine || Boolean(member);  // 주인은 "주인" 표시, 회원은 닉네임이 붙어요

  const msgInput = el('input', 'comment-input comment-msg-input');
  msgInput.type = 'text';
  msgInput.placeholder = mine ? '주인 댓글 달기' : banned ? '차단된 계정이라 댓글을 달 수 없어요' : member ? `${member.nickname} 님으로 댓글 달기` : '댓글을 남겨 주세요';
  msgInput.disabled = banned;
  msgInput.maxLength = 300;
  msgInput.setAttribute('aria-label', '댓글 내용');

  const submit = el('button', 'mini-btn', '달기');
  submit.type = 'submit';
  const status = el('p', 'comment-status');
  status.setAttribute('aria-live', 'polite');
  const captchaSlot = el('div', 'captcha-slot');  // 사람 확인 칸이 필요할 때만 여기 떠요
  submit.disabled = banned;
  if (gated) {
    // 로그인 안 한 손님: 쓰는 칸 대신 로그인 / 회원가입
    form.classList.add('is-gate');
    form.append(
      el('span', '', '댓글은 회원만 달 수 있어요.'),
      button('로그인', 'link-btn', () => openMember('login')),
      button('회원가입', 'link-btn', () => openMember('signup')),
    );
  } else {
    form.append(nameInput, msgInput, submit, captchaSlot, status);
  }

  const toggle = folded ? button('', 'comment-toggle', () => {
    form.hidden = !form.hidden;
    if (!form.hidden && !gated) (nameInput.hidden || nameInput.value ? msgInput : nameInput).focus();
    drawCount();
  }) : null;
  if (folded) form.hidden = true;

  function drawCount() {
    const n = commentCount(target);
    if (heading) heading.textContent = n ? `${title} (${n})` : title;
    if (toggle) toggle.textContent = form.hidden ? '↳ 댓글 달기' : '닫기';
  }

  function drawList() {
    const items = comments.get(target) || [];
    list.replaceChildren(...items.map((c) => {
      const li = el('li', c.byOwner ? 'comment is-owner' : 'comment');
      const head = el('div', 'comment-head');
      head.append(el('strong', 'comment-name', c.name));
      if (canWrite() && c.banned) head.append(el('span', 'gb-banned', '차단됨'));
      if (c.byOwner) head.append(el('span', 'owner-mark', '(주인)'));  // 주인이 단 댓글 표시
      if (!c.byOwner && isUnseen(commentArea(target), c.createdAt)) head.append(unseenChip());
      head.append(el('span', 'comment-date', formatDateTime(c.createdAt)));
      if (canWrite()) {
        head.append(confirmButton('삭제', 'gb-del', '정말 삭제?', async () => {
          if (await Store.removeComment(c.id)) {
            comments.set(target, (comments.get(target) || []).filter((x) => x.id !== c.id));
            drawList();
            onChange();
          } else {
            ownerMessage('댓글을 지우지 못했어요 ✕', { stay: true });
          }
        }));
        if (c.memberId) head.append(banButton(c.memberId, c.name, Boolean(c.banned)));
      }
      li.append(head, el('p', 'comment-text', c.message));
      return li;
    }));
    list.hidden = items.length === 0;
    drawCount();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (gated) return;
    const byOwner = canWrite();
    const name = byOwner ? (state.ownerName || '주인').trim().slice(0, 20) || '주인' : member ? member.nickname : nameInput.value.trim();
    const message = msgInput.value.trim();
    if (!name) { nameInput.focus(); return; }
    if (!message) { msgInput.focus(); return; }
    if (!byOwner && !member && isReservedName(name)) {
      status.textContent = RESERVED_NAME_MSG;
      nameInput.focus();
      return;
    }
    if (submit.disabled) return;

    submit.disabled = true;
    const token = await guestToken('comment', captchaSlot, status);
    if (token === false) { submit.disabled = false; return; }
    status.textContent = '다는 중…';
    const added = await Store.addComment(target, name, message, byOwner, token);
    submit.disabled = false;
    if (!added) {
      status.textContent = guestFailMessage('댓글을 달지 못했어요.');
      memberTrouble();
      return;
    }
    status.textContent = '';
    if (!byOwner && !member) localSet(COMMENT_NAME_KEY, name);
    if (!comments.has(target)) comments.set(target, []);
    comments.get(target).push(added);
    msgInput.value = '';
    drawList();
    onChange();
  });

  drawList();
  if (heading) wrap.append(heading);
  wrap.append(list);
  if (toggle) wrap.append(toggle);
  wrap.append(form);
  return wrap;
}

async function reloadGuestbook() {
  try {
    state.guestbook = await Store.listGuestbook();
  } catch {
    $('gb-status').textContent = '방명록을 불러오지 못했어요. 새로고침해 주세요.';
  }
  // 비밀글 체크 칸은 저장소에 비밀글 설정이 되어 있을 때만 보여요
  $('gb-secret-wrap').hidden = !Store.canSecret();
  renderGuestbook();
  updateTabBadges();
}

// 비밀글 표시
function lockBadge(text = '비밀글') {
  return el('span', 'lock-badge', `[${text}]`);
}

// 주인으로 로그인·로그아웃했을 때 다시 불러올 목록들 (비밀글 내용이 주인에게만 오니까)
function reloadPrivateLists() {
  reloadGuestbook();
  reloadCapsules();
  if (Store.membersOn()) reloadComments();  // 댓글 옆 "차단" 단추에 쓸 회원 번호도 주인에게만 와요
}

function renderGuestbook() {
  const entries = [...state.guestbook].reverse();  // 새 글이 위로
  const range = pageRange('guestbook', entries.length, PER_PAGE.guestbook);
  $('gb-list').replaceChildren(...entries.slice(range.start, range.end).map((entry) => {
    const article = el('article', entry.secret ? 'gb-entry is-secret' : 'gb-entry');
    const head = el('div', 'gb-head');
    const info = el('span', '', entry.createdAt ? formatDateTime(entry.createdAt) : entry.date || '');

    if (canWrite()) {
      info.append(confirmButton('삭제', 'gb-del', '정말 삭제?', async () => {
        if (await Store.removeGuestbook(entry.id)) {
          state.guestbook = state.guestbook.filter((e) => e.id !== entry.id);
          forgetComments(`guestbook:${entry.id}`);
          renderGuestbook();
        } else {
          ownerMessage('방명록 글을 지우지 못했어요 ✕', { stay: true });
        }
      }));
      if (entry.memberId) info.append(banButton(entry.memberId, entry.name, entry.banned));
    }

    const who = el('span', 'gb-who');
    who.append(el('strong', '', entry.name));
    if (canWrite() && entry.banned) who.append(el('span', 'gb-banned', '차단됨'));
    if (entry.secret) who.append(lockBadge());
    if (isUnseen('guestbook', entry.createdAt)) who.append(unseenChip());
    else if (isFresh(entry.createdAt)) who.append(freshBadge());
    head.append(who, info);

    // 비밀글: 주인에게는 내용이 보이고, 손님에게는 내용이 아예 안 와요 (message가 비어 있어요)
    // 비밀글에는 댓글을 달지 않아요 (댓글은 누구나 읽을 수 있어서 비밀이 새어 나가요)
    if (entry.secret && entry.message == null) {
      article.append(head, el('p', 'gb-body gb-locked', '주인만 볼 수 있는 비밀글이에요.'));
    } else if (entry.secret) {
      article.append(head, el('p', 'gb-body', entry.message));
    } else {
      article.append(head, el('p', 'gb-body', entry.message), commentSection(`guestbook:${entry.id}`, { folded: true }));
    }
    return article;
  }));
  if (entries.length === 0) $('gb-list').append(el('p', 'empty', '아직 방명록이 없어요. 첫 한 줄을 남겨 주세요 ^_^'));
  const nav = pager('guestbook', range, renderGuestbook, $('gb-list'));
  if (nav) $('gb-list').append(nav);
}

/* ---------- 회원 (방명록 · 댓글 쓰기용) ----------
   supabase/members.sql 을 돌리면 켜져요. 이메일로 가입하고, 확인 메일의 링크를 눌러야 회원이 돼요.
   회원 이름은 가입할 때 정한 닉네임으로 저절로 붙어요 (남의 이름으로 못 써요).
   최종 판단은 저장소가 해요. 여기서는 지금 상태에 맞는 칸을 보여 주기만 해요. */

const NICK_MSG = {
  taken: '이미 누가 쓰고 있는 닉네임이에요. 다른 걸로 정해 주세요.',
  reserved: '주인 이름이나 "주인 · 관리자" 같은 이름은 쓸 수 없어요.',
  invalid: '닉네임은 한글 · 영어 · 숫자로 1~20자까지 적어 주세요.',
  login: '로그인이 풀렸어요. 다시 로그인해 주세요.',
  owner: '주인 계정은 회원으로 가입하지 않아도 돼요.',
  error: '확인하지 못했어요. 잠시 뒤에 다시 해 주세요.',
};

// 지금 누가 로그인돼 있는지 다시 보고, 쓰는 칸을 맞춰요
async function refreshMember() {
  let needNick = null;
  member = null;
  if (Store.membersOn() && !loadFailed && !owner) {
    try {
      const found = await Store.currentMember();
      if (found?.needNick) needNick = found.needNick;
      else member = found;
    } catch { /* 못 물어봤으면 로그인 안 한 걸로 봐요 */ }
  }
  renderGbForm();
  renderCommentPlaces();
  // 닉네임을 그새 누가 가져갔으면 새로 정해요
  if (needNick && !memberDialog.open) {
    openMember('nick');
    if (needNick !== 'invalid') $('member-msg').textContent = NICK_MSG[needNick];
  }
}

// 글이 거절됐을 때: 로그인이 풀렸거나 차단된 거면 화면도 거기에 맞춰요
function memberTrouble() {
  const why = Store.writeProblem();
  if (Store.membersOn() && (why === 'login' || why === 'banned')) refreshMember();
}

function renderGbForm() {
  const gated = Store.membersOn() && !canWrite() && !member;
  const banned = !canWrite() && Boolean(member?.banned);
  $('gb-gate').hidden = !gated;
  $('gb-form').hidden = gated;
  $('gb-writer').hidden = Boolean(member);
  $('gb-writer').required = !member;
  $('gb-message').disabled = banned;
  $('gb-form').querySelector('[type="submit"]').disabled = banned;

  const me = $('gb-me');
  me.replaceChildren();
  if (!member) return;
  const who = el('span');
  who.append(el('strong', '', member.nickname), ' 님으로 남겨요');
  me.append(
    who,
    button('로그아웃', 'link-btn', async () => {
      await Store.signOutMember();
      $('gb-status').textContent = '';
      refreshMember();
    }),
    // 차단된 회원은 스스로 탈퇴할 수 없어요 (다시 가입해서 차단을 푸는 걸 막아요)
    ...(banned ? [] : [confirmButton('탈퇴', 'gb-del', '정말 탈퇴? (남긴 글은 남아요)', async () => {
      const done = await Store.leaveMember();
      $('gb-status').textContent = done ? '탈퇴했어요. 이메일과 계정을 지웠어요.' : '탈퇴하지 못했어요. 잠시 뒤에 다시 해 주세요.';
      refreshMember();
    })]),
  );
  if (banned) me.append(el('span', 'gb-banned', '차단된 계정이라 방명록·댓글을 남길 수 없어요'));
}

// 회원 창: 모드마다 보이는 칸과 글자
const memberDialog = $('member');
let memberMode = 'login';
const MEMBER_MODES = {
  login: { title: '로그인', submit: '로그인', fields: ['email', 'password'], next: 'signup', nextText: '처음이에요 → 회원가입', forgot: true, note: '' },
  signup: {
    title: '회원가입', submit: '가입하기', fields: ['nick', 'email', 'password', 'password2'], next: 'login', nextText: '이미 가입했어요 → 로그인',
    note: '이메일은 가입 확인 · 로그인 · 비밀번호 찾기에만 쓰고, 다른 사람에게 보이지 않아요. 탈퇴하면 바로 지워져요. 만 14세부터 가입할 수 있어요.',
  },
  forgot: { title: '비밀번호 찾기', submit: '메일 보내기', fields: ['email'], next: 'login', nextText: '← 로그인', note: '가입한 이메일로 비밀번호를 다시 정하는 링크를 보내요.' },
  newpw: { title: '새 비밀번호', submit: '바꾸기', fields: ['password', 'password2'], note: '앞으로 쓸 비밀번호를 정해 주세요.' },
  nick: { title: '닉네임 정하기', submit: '정하기', fields: ['nick'], note: '글을 남길 때 쓸 닉네임을 정하면 가입이 끝나요.' },
};

function setMemberMode(mode) {
  memberMode = mode;
  const m = MEMBER_MODES[mode];
  $('member-title').textContent = m.title;
  $('member-submit').textContent = m.submit;
  $('member-note').textContent = m.note;
  $('member-note').hidden = !m.note;
  $('member-switch').textContent = m.nextText || '';
  $('member-switch').hidden = !m.next;
  $('member-forgot').hidden = !m.forgot;
  $('member-msg').textContent = '';
  $('member-form').querySelectorAll('[data-field]').forEach((label) => {
    const on = m.fields.includes(label.dataset.field);
    const input = label.querySelector('input');
    label.hidden = !on;
    input.disabled = !on;
    input.required = on;
  });
  const fresh = m.fields.includes('password2');  // 새로 정하는 비밀번호
  $('member-password').autocomplete = fresh ? 'new-password' : 'current-password';
  $('member-password').placeholder = fresh ? '8자 이상' : '';
}

function openMember(mode) {
  if (loadFailed) {
    $('gb-status').textContent = '인터넷 저장소에 연결되지 않았어요. 새로고침해 주세요.';
    return;
  }
  setMemberMode(mode);
  if (!memberDialog.open) memberDialog.showModal();
  $('member-form').querySelector('[data-field]:not([hidden]) input')?.focus();
}

$('gb-login').addEventListener('click', () => openMember('login'));
$('gb-signup').addEventListener('click', () => openMember('signup'));
$('member-switch').addEventListener('click', () => openMember(MEMBER_MODES[memberMode].next));
$('member-forgot').addEventListener('click', () => openMember('forgot'));
$('member-cancel').addEventListener('click', () => memberDialog.close());
memberDialog.addEventListener('close', () => $('member-form').reset());

const memberCaptcha = (send) => withCaptcha(send, $('member-captcha'), $('member-msg'));

// 아직 메일 확인을 안 했으면: 확인 메일 다시 보내기
function resendButton(email) {
  const again = button('확인 메일 다시 보내기', 'link-btn', async () => {
    again.disabled = true;
    const sent = await memberCaptcha((token) => Store.resendConfirm(email, token));
    $('member-msg').textContent = sent.ok ? '확인 메일을 다시 보냈어요. (안 보이면 스팸함도 봐 주세요)' : sent.message;
  });
  return again;
}

$('member-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = $('member-submit');
  if (submit.disabled) return;
  const msg = $('member-msg');
  const mode = memberMode;
  const { fields } = MEMBER_MODES[mode];
  const nickname = $('member-nick').value.trim();
  const email = $('member-email').value.trim();
  const password = $('member-password').value;

  if (fields.includes('password2')) {
    if (password.length < 8) { msg.textContent = '비밀번호는 8자 이상으로 적어 주세요.'; return; }
    if (password !== $('member-password2').value) { msg.textContent = '비밀번호 두 칸이 서로 달라요.'; return; }
  }

  submit.disabled = true;
  msg.textContent = '확인하는 중…';
  try {
    if (mode === 'signup') {
      const nick = await Store.nickStatus(nickname);
      if (nick !== 'ok') { msg.textContent = NICK_MSG[nick] || NICK_MSG.error; return; }
      const result = await memberCaptcha((token) => Store.signUpMember(nickname, email, password, token));
      if (!result.ok) { msg.textContent = result.message; return; }
      if (!result.signedIn) {
        $('member-form').reset();
        setMemberMode('login');
        msg.textContent = `${email} 로 확인 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나요. 안 보이면 스팸함도 봐 주세요. (이미 가입한 이메일이면 메일이 안 가요. 바로 로그인해 주세요)`;
        return;
      }
    } else if (mode === 'login') {
      const result = await memberCaptcha((token) => Store.signInMember(email, password, token));
      if (!result.ok) {
        msg.textContent = result.message;
        if (result.notConfirmed) msg.append(' ', resendButton(email));
        return;
      }
    } else if (mode === 'forgot') {
      const result = await memberCaptcha((token) => Store.sendPasswordMail(email, token));
      msg.textContent = result.ok ? '가입한 이메일이 맞으면 메일이 가요. 메일의 링크를 눌러 새 비밀번호를 정해 주세요. (안 보이면 스팸함도 봐 주세요)' : result.message;
      return;
    } else if (mode === 'newpw') {
      const result = await Store.setNewPassword(password);
      if (!result.ok) { msg.textContent = result.message; return; }
    } else if (mode === 'nick') {
      const status = await Store.joinMember(nickname);
      if (status !== 'ok') { msg.textContent = NICK_MSG[status] || NICK_MSG.error; return; }
    }
  } finally {
    submit.disabled = false;
  }

  memberDialog.close();
  await refreshMember();
  if (member) $('gb-status').textContent = mode === 'newpw' ? '비밀번호를 바꿨어요 ^_^' : `${member.nickname} 님, 반가워요 ^_^`;
});

// 메일 링크(가입 확인 · 비밀번호 찾기)를 누르고 돌아왔으면 방명록으로 데려가서 이어서 해요
async function finishMailReturn() {
  const { kind, error } = Store.mailReturn;
  await refreshMember();  // 링크로 로그인되기까지 기다려요
  history.replaceState(null, '', `${location.pathname}#guestbook`);  // 주소를 깔끔하게
  if (introOpen) closeIntro();
  showPage('guestbook');
  if (error) {
    openMember(kind === 'reset' ? 'forgot' : 'login');
    $('member-msg').textContent = kind === 'reset'
      ? '링크가 만료됐거나 이미 쓴 링크예요. 메일을 다시 받아 주세요.'
      : '링크가 만료됐거나 이미 쓴 링크예요. 로그인해 보고, 안 되면 확인 메일을 다시 받아 주세요.';
    return;
  }
  if (kind === 'reset' && await Store.hasSession()) { openMember('newpw'); return; }
  if (member) $('gb-status').textContent = `가입이 끝났어요! ${member.nickname} 님, 반가워요 ^_^`;
  else if (!memberDialog.open) $('gb-status').textContent = '가입 확인이 끝났어요. 로그인해 주세요 ^_^';
}

$('gb-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const name = member ? member.nickname : form.elements.writer.value.trim();
  const message = form.elements.message.value.trim();
  const secret = Store.canSecret() && form.elements.secret.checked;
  if (!name || !message) return;
  if (!canWrite() && !member && isReservedName(name)) {
    $('gb-status').textContent = RESERVED_NAME_MSG;
    form.elements.writer.focus();
    return;
  }

  const submit = form.querySelector('[type="submit"]');
  if (submit.disabled) return;
  submit.disabled = true;
  const token = await guestToken('guestbook', $('gb-captcha'), $('gb-status'));
  if (token === false) { submit.disabled = false; return; }
  $('gb-status').textContent = '남기는 중…';
  const ok = await Store.addGuestbook(name, message, secret, token);
  submit.disabled = false;

  if (!ok) {
    $('gb-status').textContent = guestFailMessage('방명록을 남기지 못했어요.');
    memberTrouble();
    return;
  }
  $('gb-status').textContent = secret ? '비밀글로 남겼어요. 주인만 볼 수 있어요 ^_^' : '남겼어요. 고마워요 ^_^';
  form.reset();
  pageNo.guestbook = 1;  // 방금 남긴 글이 보이게 첫 쪽으로
  reloadGuestbook();
});


/* ---------- 13-2. 타임캡슐 편지 (…/#timecapsule) ----------
   누구나 "정해 둔 날에 열리는 편지"를 남겨요. 열리는 날(한국 시간 0시) 전에는 주인도 내용을 못 봐요.
   · 잠긴 편지: 보낸 사람 + 열리는 날까지 D-몇
   · 열린 편지: 내용 ("열려도 주인만 보기"를 고른 편지는 주인에게만)
   · 지우기는 주인만
   (Supabase에서 secret-capsule.sql 을 돌리기 전에는 "준비 중"이라고만 보여요) */

let capsules = [];
let capsuleReady = null;  // null: 불러오는 중 · true: 쓸 수 있어요 · false: 아직 준비 안 됨
let capsuleForm = null;   // 쓰던 편지 칸 (다시 그려도 쓰던 내용이 남게 그대로 둬요)

// 한국 날짜 'YYYY-MM-DD' (offsetDays 만큼 뒤). 열리는 날은 한국 시간 기준이라 이걸로 맞춰요
function kstISO(offsetDays = 0) {
  return new Date(Date.now() + offsetDays * DAY_MS).toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' });
}

// 한국 날짜로 오늘부터 iso 날까지 며칠 남았는지
function daysUntil(iso) {
  return Math.round((dayNumber(iso) - dayNumber(kstISO())) / DAY_MS);
}

// 같은 날짜로 n년 뒤 (2월 29일은 2월 28일로)
function yearsLater(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const last = new Date(Date.UTC(y + n, m, 0)).getUTCDate();
  return `${y + n}-${pad(m)}-${pad(Math.min(d, last))}`;
}

async function reloadCapsules() {
  try {
    capsules = await Store.listCapsules();
    capsuleReady = true;
  } catch {
    capsules = [];
    capsuleReady = false;
  }
  renderCapsules();
  updateTabBadges();
}

// 보낸 사람 이름 (주인이 쓴 편지에는 (주인) 표시)
function capsuleFrom(c) {
  const from = el('p', 'capsule-from');
  from.append(el('span', '', `From. ${c.name}`));
  if (c.byOwner) from.append(el('span', 'owner-mark', ' (주인)'));
  return from;
}

function capsuleDelete(c) {
  return confirmButton('삭제', 'gb-del', '정말 삭제?', async () => {
    if (await Store.removeCapsule(c.id)) {
      capsules = capsules.filter((x) => x.id !== c.id);
      renderCapsules();
    } else {
      ownerMessage('편지를 지우지 못했어요 ✕', { stay: true });
    }
  });
}

// 아직 잠긴 편지
function capsuleEnvelope(c) {
  const card = el('article', 'capsule-env');
  const days = daysUntil(c.openOn);
  card.append(
    capsuleFrom(c),
    el('p', 'capsule-open', `${formatDay(c.openOn)}에 열려요`),
    el('p', 'capsule-dday', days > 0 ? `D-${days}` : '곧 열려요'),
  );
  if (c.secret) card.append(lockBadge('주인만'));
  if (!c.byOwner && isUnseen('guestbook', c.createdAt)) card.append(unseenChip());
  if (canWrite()) card.append(capsuleDelete(c));
  return card;
}

// 열린 편지
function capsuleLetter(c) {
  const card = el('article', c.secret ? 'capsule-letter is-secret' : 'capsule-letter');
  const head = el('div', 'capsule-letter-head');
  const who = capsuleFrom(c);
  if (c.secret) who.append(lockBadge('주인만'));
  if (daysUntil(c.openOn) > -3) who.append(freshBadge());  // 3일 안에 새로 열린 편지
  const info = el('span', 'capsule-letter-date', `${formatDay(c.createdAt)}에 묻고 ${formatDay(c.openOn)}에 열렸어요`);
  if (canWrite()) info.append(capsuleDelete(c));
  head.append(who, info);
  const body = c.message == null
    ? el('p', 'capsule-letter-body gb-locked', '주인만 볼 수 있는 편지예요.')
    : el('p', 'capsule-letter-body', c.message);
  card.append(head, body);
  return card;
}

function makeCapsuleForm() {
  const form = el('form', 'gb-form capsule-form');

  const nameInput = el('input');
  nameInput.type = 'text';
  nameInput.placeholder = '이름';
  nameInput.maxLength = 20;
  nameInput.value = localGet(COMMENT_NAME_KEY) || '';
  nameInput.setAttribute('aria-label', '보내는 사람 이름');

  const message = el('textarea');
  message.placeholder = '미래에 읽을 편지를 적어요 (1000자까지)';
  message.maxLength = 1000;
  message.rows = 5;
  message.setAttribute('aria-label', '편지 내용');

  // 열리는 날: 내일부터 10년 뒤까지
  const date = el('input', 'capsule-date');
  date.type = 'date';
  date.min = kstISO(1);
  date.max = kstISO(3650);
  date.setAttribute('aria-label', '편지가 열리는 날');

  const quick = el('div', 'capsule-quick');
  const pick = (label, iso) => {
    const b = button(label, 'mini-btn clicker-chip', () => { date.value = iso; });
    b.title = formatDay(iso);
    return b;
  };
  quick.append(pick('100일 뒤', kstISO(100)), pick('1년 뒤', yearsLater(kstISO(), 1)), pick('3년 뒤', yearsLater(kstISO(), 3)));
  // 디데이가 있으면 다음 기념일도 (예: ♥ 1000일)
  if (ISO_DAY.test(state.dday.date)) {
    const start = dayNumber(state.dday.date);
    const from = dayNumber(kstISO(1));
    const next = ddayAnniversaries(start, from, from + 3650 * DAY_MS)[0];
    if (next) {
      const iso = new Date(next.at).toISOString().slice(0, 10);
      quick.append(pick(`♥ ${next.label}`, iso));
    }
  }

  const dateRow = el('div', 'capsule-date-row');
  dateRow.append(el('span', 'field-label', '열리는 날'), date, quick);

  const secretLabel = el('label', 'gb-secret');
  const secret = el('input');
  secret.type = 'checkbox';
  secretLabel.append(secret, el('span', '', '열려도 주인만 볼 수 있게'));

  const submit = el('button', 'btn', '타임캡슐에 묻기');
  submit.type = 'submit';
  const actions = el('div', 'gb-actions');
  actions.append(secretLabel, submit);

  const status = el('p', 'gb-status');
  status.setAttribute('aria-live', 'polite');

  const captchaSlot = el('div', 'captcha-slot');  // 사람 확인 칸이 필요할 때만 여기 떠요

  form.append(nameInput, message, dateRow, actions, captchaSlot, status);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const byOwner = canWrite();
    const name = byOwner ? (state.ownerName || '주인').trim().slice(0, 20) || '주인' : nameInput.value.trim();
    const text = message.value.trim();
    const openOn = date.value;
    if (!name) { nameInput.focus(); return; }
    if (!text) { message.focus(); return; }
    if (!ISO_DAY.test(openOn) || openOn < date.min || openOn > date.max) {
      status.textContent = '열리는 날을 골라 주세요. (내일부터 10년 뒤까지 돼요)';
      date.focus();
      return;
    }

    if (!byOwner && isReservedName(name)) {
      status.textContent = RESERVED_NAME_MSG;
      nameInput.focus();
      return;
    }
    if (submit.disabled) return;

    submit.disabled = true;
    const token = await guestToken('capsule', captchaSlot, status);
    if (token === false) { submit.disabled = false; return; }
    status.textContent = '묻는 중…';
    const ok = await Store.addCapsule({ name, message: text, openOn, secret: secret.checked, byOwner, token });
    submit.disabled = false;
    if (!ok) {
      status.textContent = guestFailMessage('편지를 묻지 못했어요.');
      return;
    }
    if (!byOwner) localSet(COMMENT_NAME_KEY, name);
    status.textContent = `타임캡슐에 묻었어요! ${formatDay(openOn)}에 열려요 ^_^`;
    message.value = '';
    date.value = '';
    secret.checked = false;
    reloadCapsules();
  });

  form.nameInput = nameInput;
  return form;
}

function renderCapsules() {
  const formBox = $('capsule-form');
  const list = $('capsule-list');

  if (capsuleReady !== true) {
    formBox.replaceChildren();
    list.replaceChildren(el('p', 'empty', capsuleReady === null
      ? '타임캡슐을 불러오는 중이에요…'
      : canWrite()
        ? '타임캡슐은 아직 준비 중이에요. Supabase SQL Editor에서 supabase/secret-capsule.sql 을 한 번 돌리면 열려요.'
        : '타임캡슐은 아직 준비 중이에요.'));
    return;
  }

  if (!capsuleForm) capsuleForm = makeCapsuleForm();
  capsuleForm.nameInput.hidden = canWrite();  // 주인은 이름 대신 (주인) 표시가 붙어요
  if (!capsuleForm.isConnected) formBox.replaceChildren(capsuleForm);

  const locked = capsules.filter((c) => !c.opened).sort((a, b) => a.openOn.localeCompare(b.openOn));
  const opened = capsules.filter((c) => c.opened)
    .sort((a, b) => b.openOn.localeCompare(a.openOn) || String(b.createdAt).localeCompare(String(a.createdAt)));

  const parts = [];
  if (locked.length) {
    const range = pageRange('capLocked', locked.length, PER_PAGE.capLocked);
    const head = el('h3', 'capsule-head', `잠긴 편지 ${locked.length}통`);
    const grid = el('div', 'capsule-envs');
    grid.append(...locked.slice(range.start, range.end).map(capsuleEnvelope));
    parts.push(head, grid, pager('capLocked', range, renderCapsules, head));
  }
  if (opened.length) {
    const range = pageRange('capOpened', opened.length, PER_PAGE.capOpened);
    const head = el('h3', 'capsule-head', `열린 편지 ${opened.length}통`);
    const letters = el('div', 'capsule-letters');
    letters.append(...opened.slice(range.start, range.end).map(capsuleLetter));
    parts.push(head, letters, pager('capOpened', range, renderCapsules, head));
  }
  if (!parts.length) parts.push(el('p', 'empty', '아직 묻힌 편지가 없어요. 첫 타임캡슐을 묻어 주세요 ^_^'));
  list.replaceChildren(...parts.filter(Boolean));
}


/* ---------- 14. 방문자 수 (TODAY / TOTAL) ----------
   한 브라우저에서 하루에 한 번만 세요. 숫자는 인터넷 저장소에 쌓여요. */

async function countVisit() {
  const today = todayISO();
  const isNew = localStorage.getItem('minihome:lastVisit') !== today;
  try {
    const visits = await Store.countVisit(isNew);
    if (isNew) localStorage.setItem('minihome:lastVisit', today);
    $('today-count').textContent = visits.today;
    $('total-count').textContent = visits.total;
    if (moState === 'done') rollCounter();
  } catch {
    // 숫자를 못 불러와도 홈페이지는 그대로 보여요
  }
}


/* ---------- 15. 미니 BGM (유튜브 플레이리스트) ----------
   편집 모드에서 유튜브 링크를 붙여 넣으면 플레이리스트에 곡이 들어가요.
   곡 제목·가수는 유튜브에서 자동으로 가져오고, 편집 모드에서 고칠 수 있어요.
   유튜브 규칙상 플레이어를 숨기면 안 돼서, 위쪽 작은 화면에 영상이 같이 보여요.
   플레이리스트는 끝까지 가면 처음부터 다시 돌아요. */

let bgmNoteTimer = null;
let ytPlayer = null;       // 유튜브 플레이어
let ytReady = false;
let ytFirstVideo = null;   // 플레이어를 만들 때 넣은 영상
let bgmCurrent = null;     // 지금 곡 (플레이리스트 안의 id)
let bgmPlaying = false;
let bgmWantPlay = false;   // 준비되는 대로 틀어 달라고 눌렀는지
let bgmShuffle = false;
let bgmRepeatOne = false;
let bgmMuted = false;
let bgmErrors = 0;         // 연달아 못 튼 곡 수 (전부 막혀 있으면 멈추려고)
let bgmRetried = null;     // 한 번 더 시도해 본 곡

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '00:00';
  const s = Math.floor(seconds);
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

function showBgmNote(message, ms = 3500) {
  clearTimeout(bgmNoteTimer);
  $('bgm-note').textContent = message;
  bgmNoteTimer = setTimeout(() => { $('bgm-note').textContent = ''; }, ms);
}

// 여러 모양의 유튜브 주소에서 영상 번호(11자리)만 뽑아요
function youtubeId(text) {
  const raw = String(text || '').trim();
  if (/^[\w-]{11}$/.test(raw)) return raw;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1];
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.searchParams.get('v');
    const m = !id && url.pathname.match(/^\/(shorts|embed|live|v)\/([\w-]{11})/);
    if (m) id = m[2];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

// 유튜브에서 곡 제목과 채널 이름을 가져와요
async function youtubeInfo(id) {
  try {
    const page = `https://www.youtube.com/watch?v=${id}`;
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(page)}`);
    if (!res.ok) return { status: res.status };
    const data = await res.json();
    return {
      status: 200,
      title: String(data.title || '').slice(0, 100),
      artist: String(data.author_name || '').replace(/\s*-\s*Topic$/i, '').slice(0, 60),
    };
  } catch {
    return { status: 0 };  // 인터넷 문제: 제목 없이라도 넣어요
  }
}

/* --- 유튜브 플레이어 (유튜브 스크립트 없이) ---
   유튜브가 주는 스크립트를 홈피 화면에 불러오지 않고,
   유튜브 퍼가기 칸(iframe)과 메시지로만 이야기해요.
   그래서 유튜브 코드는 유튜브 칸 안에서만 돌고, 주인 로그인 정보가 있는 홈피 화면에는 못 들어와요.
   YT.Player 중에서 이 홈피가 쓰는 것만 똑같은 모양으로 만들었어요. */
const YTLite = (() => {
  const ORIGIN = 'https://www.youtube.com';
  const PlayerState = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };
  let nextId = 1;

  class Player {
    // holderId 자리의 상자를 유튜브 칸으로 바꿔 끼워요 (YT.Player 와 같아요)
    constructor(holderId, { videoId, playerVars = {}, events = {} }) {
      this.id = nextId;
      nextId += 1;
      this.events = events;
      this.ready = false;
      this.heard = false;
      this.info = { currentTime: 0, duration: 0, playerState: PlayerState.UNSTARTED };
      const vars = {};
      for (const [k, v] of Object.entries(playerVars)) vars[k] = String(v);
      const params = new URLSearchParams({ ...vars, enablejsapi: '1', origin: location.origin, widgetid: String(this.id) });
      const frame = document.createElement('iframe');
      frame.src = `${ORIGIN}/embed/${encodeURIComponent(videoId)}?${params}`;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.title = 'YouTube video player';
      document.getElementById(holderId).replaceWith(frame);
      frame.id = holderId;
      this.frame = frame;
      this.onMessage = (event) => this.receive(event);
      window.addEventListener('message', this.onMessage);
      frame.addEventListener('load', () => this.handshake());
    }

    post(message) {
      this.frame.contentWindow?.postMessage(JSON.stringify({ ...message, id: this.id, channel: 'widget' }), ORIGIN);
    }

    // "듣고 있어요" 하고 알려 줘야 유튜브 칸이 소식을 보내 줘요 (답이 올 때까지 몇 번 더)
    handshake() {
      this.heard = false;
      let tries = 0;
      const ping = () => {
        if (this.heard || tries >= 40 || !this.frame.isConnected) return;
        tries += 1;
        this.post({ event: 'listening' });
        for (const name of ['onReady', 'onStateChange', 'onError']) {
          this.post({ event: 'command', func: 'addEventListener', args: [name] });
        }
        setTimeout(ping, 250);
      };
      ping();
    }

    receive(event) {
      if (event.origin !== ORIGIN || event.source !== this.frame.contentWindow) return;
      let data;
      try {
        data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (!data || typeof data !== 'object') return;
      if (data.event === 'readyToListen') {
        this.post({ event: 'listening' });
        return;
      }
      this.heard = true;
      const info = data.info;
      if ((data.event === 'initialDelivery' || data.event === 'infoDelivery') && info && typeof info === 'object') {
        for (const key of ['currentTime', 'duration', 'playerState', 'muted', 'volume']) {
          if (key in info) this.info[key] = info[key];
        }
      } else if (data.event === 'onReady') {
        if (this.ready) return;
        this.ready = true;
        this.events.onReady?.({ target: this });
      } else if (data.event === 'onStateChange' && typeof info === 'number') {
        this.info.playerState = info;
        this.events.onStateChange?.({ data: info, target: this });
      } else if (data.event === 'onError') {
        this.events.onError?.({ data: info, target: this });
      }
    }

    command(func, args = []) {
      this.post({ event: 'command', func, args });
    }

    playVideo() { this.command('playVideo'); }
    pauseVideo() { this.command('pauseVideo'); }
    mute() { this.command('mute'); }
    unMute() { this.command('unMute'); }
    setVolume(v) { this.command('setVolume', [v]); }
    seekTo(seconds, allowSeekAhead = true) {
      this.info.currentTime = seconds;
      this.command('seekTo', [seconds, allowSeekAhead]);
    }
    loadVideoById(videoId) {
      this.info.currentTime = 0;
      this.info.duration = 0;
      this.command('loadVideoById', [{ videoId: String(videoId) }]);
    }
    cueVideoById(videoId) {
      this.info.currentTime = 0;
      this.info.duration = 0;
      this.command('cueVideoById', [{ videoId: String(videoId) }]);
    }
    getCurrentTime() { return Number(this.info.currentTime) || 0; }
    getDuration() { return Number(this.info.duration) || 0; }
    getPlayerState() { return this.info.playerState; }
    getIframe() { return this.frame; }
    destroy() {
      window.removeEventListener('message', this.onMessage);
      this.frame.remove();
    }
  }

  return { Player, PlayerState };
})();

// 예전에는 유튜브 스크립트를 불러왔는데, 이제는 필요 없어요 (YTLite 가 대신해요)
function loadYouTubeApi() {
  return Promise.resolve();
}

function currentTrack() {
  const tracks = state.bgm.tracks;
  return tracks.find((t) => t.id === bgmCurrent) || tracks[0] || null;
}

async function setupPlayer() {
  const track = currentTrack();
  if (!track || ytPlayer) return;
  bgmCurrent = track.id;
  try {
    await loadYouTubeApi();
  } catch {
    showBgmNote('유튜브에 연결하지 못했어요. 잠시 뒤에 새로고침해 주세요.');
    return;
  }
  if (ytPlayer || !$('bgm-player')) return;

  ytFirstVideo = track.videoId;
  ytPlayer = new YTLite.Player('bgm-player', {
    videoId: track.videoId,
    playerVars: { playsinline: 1, rel: 0, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, origin: location.origin },
    events: {
      onReady: () => {
        ytReady = true;
        const frame = ytPlayer.getIframe();
        frame.title = '배경음악 유튜브 플레이어';
        frame.tabIndex = -1;  // 숨겨 둔 플레이어라 키보드로는 건너뛰어요
        ytPlayer.setVolume(70);
        if (bgmMuted) ytPlayer.mute();
        const now = currentTrack();
        if (!now) return;
        if (bgmWantPlay) ytPlayer.loadVideoById(now.videoId);
        else if (now.videoId !== ytFirstVideo) ytPlayer.cueVideoById(now.videoId);
      },
      onStateChange: onBgmState,
      onError: onBgmError,
    },
  });
  renderBgmNow();
}

function destroyPlayer() {
  ytPlayer?.destroy();
  ytPlayer = null;
  ytReady = false;
  bgmPlaying = false;
  bgmWantPlay = false;
  if (!$('bgm-player')) {
    const holder = el('div');
    holder.id = 'bgm-player';
    $('bgm-hidden-player').append(holder);
  }
  revealPlayer(false);
  updatePlayButton();
  updateBgmProgress();
}

// 휴대폰에서 재생이 막혔을 때만 숨겨 둔 플레이어를 잠깐 보여 줘요 (직접 누르면 재생돼요)
function revealPlayer(on) {
  $('bgm-hidden-player').classList.toggle('is-revealed', on);
  $('bgm-hidden-player').setAttribute('aria-hidden', String(!on));
  ytPlayer?.getIframe?.()?.setAttribute('tabindex', on ? '0' : '-1');
}

function onBgmState(event) {
  const S = YTLite.PlayerState;
  if (event.data === S.PLAYING) {
    bgmPlaying = true;
    bgmWantPlay = false;
    bgmErrors = 0;
    bgmRetried = null;
    revealPlayer(false);
    $('bgm-note').textContent = '';
  } else if (event.data === S.PAUSED || event.data === S.CUED) {
    bgmPlaying = false;
  } else if (event.data === S.ENDED) {
    bgmPlaying = false;
    nextTrack(true);
  }
  updatePlayButton();
  markBgmCurrent();
}

function onBgmError(event) {
  bgmPlaying = false;
  updatePlayButton();

  // 가끔 처음 한 번만 실패하는 경우가 있어서, 같은 곡을 한 번 더 시도해 봐요
  const track = currentTrack();
  if (track && bgmRetried !== track.videoId) {
    bgmRetried = track.videoId;
    setTimeout(() => ytPlayer?.loadVideoById(track.videoId), 800);
    return;
  }

  bgmErrors += 1;
  const why = [101, 150].includes(event.data) ? '유튜브에서 퍼가기를 막아 둔 곡이라' : '재생할 수 없는 곡이라';
  if (bgmErrors >= state.bgm.tracks.length) {
    bgmErrors = 0;
    showBgmNote(`${why} 멈췄어요`, 6000);
    return;
  }
  showBgmNote(`${why} 다음 곡으로 넘어갈게요`, 5000);
  nextTrack(false);
}

function playTrack(id, autoplay = true) {
  const track = state.bgm.tracks.find((t) => t.id === id);
  if (!track) return;
  bgmCurrent = id;
  renderBgmNow();
  markBgmCurrent();
  if (!ytPlayer || !ytReady) {
    bgmWantPlay = autoplay;
    setupPlayer();
    return;
  }
  if (autoplay) ytPlayer.loadVideoById(track.videoId);
  else ytPlayer.cueVideoById(track.videoId);
}

// auto: 곡이 끝나서 저절로 넘어가는 경우 (한 곡 반복이면 같은 곡을 다시)
function nextTrack(auto = false) {
  const tracks = state.bgm.tracks;
  if (!tracks.length) return;
  if (auto && bgmRepeatOne && ytReady) {
    ytPlayer.seekTo(0, true);
    ytPlayer.playVideo();
    return;
  }
  const i = Math.max(0, tracks.findIndex((t) => t.id === bgmCurrent));
  let n = (i + 1) % tracks.length;
  if (bgmShuffle && tracks.length > 1) {
    do { n = Math.floor(Math.random() * tracks.length); } while (n === i);
  }
  playTrack(tracks[n].id, true);
}

function prevTrack() {
  const tracks = state.bgm.tracks;
  if (!tracks.length) return;
  if (ytReady && ytPlayer.getCurrentTime() > 3) {
    ytPlayer.seekTo(0, true);  // 3초 넘게 들었으면 이 곡 처음으로
    return;
  }
  const i = Math.max(0, tracks.findIndex((t) => t.id === bgmCurrent));
  playTrack(tracks[(i - 1 + tracks.length) % tracks.length].id, true);
}

function updatePlayButton() {
  const b = $('bgm-play');
  b.textContent = bgmPlaying ? '❚❚' : '▶';
  b.setAttribute('aria-label', bgmPlaying ? '멈춤' : '재생');
  b.closest('.bgm-window').classList.toggle('is-playing', bgmPlaying);  // 음악 막대가 춤춰요
}

// 재생 막대와 시간
function updateBgmProgress() {
  const cur = ytReady ? ytPlayer.getCurrentTime() || 0 : 0;
  const dur = ytReady ? ytPlayer.getDuration() || 0 : 0;
  const ratio = dur ? Math.min(1, cur / dur) : 0;
  $('bgm-bar').style.width = `${ratio * 100}%`;
  $('bgm-progress').setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
  $('bgm-cur').textContent = formatTime(cur);
  $('bgm-dur').textContent = formatTime(dur);
}

setInterval(() => { if (ytReady) updateBgmProgress(); }, 500);

// 지금 곡 제목·가수
function renderBgmNow() {
  const track = currentTrack();
  $('bgm-song').textContent = track ? (track.title || '제목 없는 곡') : '배경음악 없음';
  $('bgm-artist').textContent = track ? (track.artist || '-') : '-';

  // 작은 표지: 유튜브 영상의 미리보기 그림을 가운데만 잘라서 써요
  const cover = $('bgm-cover');
  const videoId = track?.videoId || '';
  if (cover.dataset.video === videoId) return;
  cover.dataset.video = videoId;
  if (!videoId) {
    cover.replaceChildren(el('span', 'bgm-cover-empty', '♪'));
    return;
  }
  const img = el('img');
  img.src = `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
  img.alt = '';
  img.referrerPolicy = 'no-referrer';
  img.onerror = () => cover.replaceChildren(el('span', 'bgm-cover-empty', '♪'));
  cover.replaceChildren(img);
}

// 플레이리스트에서 지금 곡 표시 (편집 중인 칸을 다시 그리지 않으려고 표시만 바꿔요)
function markBgmCurrent() {
  const id = currentTrack()?.id;
  document.querySelectorAll('#bgm-list > li[data-id]').forEach((li) => {
    li.classList.toggle('is-current', li.dataset.id === id);
    li.classList.toggle('is-playing', li.dataset.id === id && bgmPlaying);
  });
}

function removeTrack(id) {
  const tracks = state.bgm.tracks;
  const i = tracks.findIndex((t) => t.id === id);
  if (i < 0) return;
  const wasCurrent = currentTrack()?.id === id;
  tracks.splice(i, 1);
  saveNow('bgm');
  if (!tracks.length) {
    bgmCurrent = null;
    destroyPlayer();
  } else if (wasCurrent) {
    playTrack(tracks[Math.min(i, tracks.length - 1)].id, bgmPlaying);
  }
  renderBgm();
}

function renderBgmList() {
  const list = $('bgm-list');
  const tracks = state.bgm.tracks;
  $('bgm-count').textContent = tracks.length ? `(${tracks.length})` : '';

  list.replaceChildren(...tracks.map((track, index) => {
    const li = el('li', 'bgm-track');
    li.dataset.id = track.id;
    const num = el('span', 'bgm-num', pad(index + 1));

    if (editing) {
      const title = textInput(track.title, '곡 제목', (value) => {
        track.title = value;
        saveLater('bgm');
        renderBgmNow();
      });
      title.maxLength = 100;
      const artist = textInput(track.artist, '가수', (value) => {
        track.artist = value;
        saveLater('bgm');
        renderBgmNow();
      });
      artist.maxLength = 60;

      const up = button('▲', 'mini-btn', () => {
        if (moveItem(tracks, index, -1)) { saveNow('bgm'); renderBgmList(); }
      });
      const down = button('▼', 'mini-btn', () => {
        if (moveItem(tracks, index, 1)) { saveNow('bgm'); renderBgmList(); }
      });
      up.disabled = index === 0;
      down.disabled = index === tracks.length - 1;
      up.setAttribute('aria-label', '위로');
      down.setAttribute('aria-label', '아래로');
      const play = button('▶', 'mini-btn', () => playTrack(track.id, true));
      play.setAttribute('aria-label', '이 곡 틀기');

      const tools = el('div', 'bgm-track-tools');
      tools.append(play, up, down, confirmButton('삭제', 'mini-btn danger', '정말?', () => removeTrack(track.id)));
      li.append(num, title, artist, tools);
    } else {
      const pick = button('', 'bgm-track-btn', () => playTrack(track.id, true));
      pick.title = track.artist ? `${track.title} - ${track.artist}` : track.title;
      pick.append(num, el('span', 'bgm-track-title', track.title || '제목 없는 곡'));
      li.append(pick);
    }
    return li;
  }));

  if (!tracks.length) {
    list.append(el('li', 'bgm-empty', editing ? '아래 칸에 유튜브 링크를 붙여 넣어 첫 곡을 추가해요' : '아직 곡이 없어요'));
  }
  markBgmCurrent();
}

function renderBgm() {
  renderBgmNow();
  renderBgmList();
}

$('bgm-play').addEventListener('click', () => {
  if (!state.bgm.tracks.length) {
    showBgmNote(editing ? '아래 칸에 유튜브 링크를 붙여 넣어 곡을 추가해요' : '아직 곡이 없어요');
    return;
  }
  if (!ytReady) {
    bgmWantPlay = true;
    setupPlayer();
    showBgmNote('불러오는 중…', 2000);
    return;
  }
  if (bgmPlaying) {
    ytPlayer.pauseVideo();
    return;
  }
  ytPlayer.playVideo();
  // 휴대폰(특히 아이폰)에서 막히는 경우가 있어서, 그때만 플레이어를 꺼내 직접 누르게 해요
  setTimeout(() => {
    if (!bgmPlaying && ytReady && ytPlayer.getPlayerState() !== YTLite.PlayerState.BUFFERING) {
      revealPlayer(true);
      showBgmNote('재생이 막혔어요. 위에 나타난 작은 화면을 한 번 눌러 주세요', 8000);
    }
  }, 2500);
});

$('bgm-next').addEventListener('click', () => nextTrack(false));
$('bgm-prev').addEventListener('click', prevTrack);

$('bgm-shuffle').addEventListener('click', (event) => {
  bgmShuffle = !bgmShuffle;
  event.currentTarget.setAttribute('aria-pressed', String(bgmShuffle));
  showBgmNote(bgmShuffle ? '섞어 듣기 켰어요' : '순서대로 들어요', 1800);
});

$('bgm-repeat').addEventListener('click', (event) => {
  bgmRepeatOne = !bgmRepeatOne;
  event.currentTarget.setAttribute('aria-pressed', String(bgmRepeatOne));
  showBgmNote(bgmRepeatOne ? '한 곡만 반복해요' : '플레이리스트 전체를 반복해요', 1800);
});

$('bgm-mute').addEventListener('click', (event) => {
  bgmMuted = !bgmMuted;
  if (ytReady) {
    if (bgmMuted) ytPlayer.mute();
    else ytPlayer.unMute();
  }
  event.currentTarget.setAttribute('aria-pressed', String(bgmMuted));
  event.currentTarget.textContent = bgmMuted ? '✕' : '♪';
  event.currentTarget.setAttribute('aria-label', bgmMuted ? '소리 켜기' : '소리 끄기');
});

// 재생 막대를 눌러서 원하는 곳으로
$('bgm-progress').addEventListener('click', (event) => {
  if (!ytReady) return;
  const rect = event.currentTarget.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  ytPlayer.seekTo(ratio * (ytPlayer.getDuration() || 0), true);
  updateBgmProgress();
});

$('bgm-progress').addEventListener('keydown', (event) => {
  if (!ytReady || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const step = event.key === 'ArrowLeft' ? -5 : 5;
  ytPlayer.seekTo(Math.max(0, ytPlayer.getCurrentTime() + step), true);
  updateBgmProgress();
});

// 유튜브 링크로 곡 추가 (편집 모드)
$('bgm-add').addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = $('bgm-link');
  const submit = event.currentTarget.querySelector('button');
  const videoId = youtubeId(input.value);
  if (!videoId) {
    showBgmNote('유튜브 영상 링크가 맞는지 확인해 주세요', 4000);
    return;
  }
  submit.disabled = true;
  showBgmNote('곡 정보를 가져오는 중…', 8000);
  const info = await youtubeInfo(videoId);
  submit.disabled = false;

  if (info.status === 401 || info.status === 403) {
    showBgmNote('이 영상은 유튜브에서 퍼가기를 막아 뒀거나 비공개라서 여기서 틀 수 없어요. 같은 곡의 다른 영상을 찾아 보세요.', 7000);
    return;
  }
  if (info.status === 400 || info.status === 404) {
    showBgmNote('영상을 찾지 못했어요. 지워졌거나 비공개인 영상일 수 있어요.', 6000);
    return;
  }

  const track = { id: uid(), videoId, title: info.title || '제목 없는 곡', artist: info.artist || '' };
  state.bgm.tracks.push(track);
  input.value = '';
  const ok = await saveNow('bgm');
  showBgmNote(ok ? `"${track.title}" 추가했어요` : '저장하지 못했어요. 인터넷 연결을 확인해 주세요.', 4000);
  if (state.bgm.tracks.length === 1) bgmCurrent = track.id;
  renderBgm();
  if (!ytPlayer) setupPlayer();
});


/* ---------- 16. 디데이 ----------
   커플 날짜 세는 방식이에요: 사귄 날이 1일, 100일은 사귄 날 + 99일.
   50일 단위 기념일과 주년을 모두 계산해서 보여 줘요 (달력에도 같이 표시돼요). */

const DAY_MS = 24 * 60 * 60 * 1000;
let ddayShownDay = null;

function dayNumber(iso) {  // 'YYYY-MM-DD' → 날짜만 있는 숫자
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function todayNumber() {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

function formatDayNumber(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}`;
}

// from ~ to 사이의 기념일: 50일 단위(50일, 100일, 150일…)와 주년(1주년, 2주년…)
// 디데이 창과 달력이 같이 써요
function ddayAnniversaries(start, from, to) {
  const list = [];
  const firstN = Math.max(50, Math.ceil(((from - start) / DAY_MS + 1) / 50) * 50);
  for (let n = firstN; ; n += 50) {
    const at = start + (n - 1) * DAY_MS;  // 사귄 날이 1일이니까 N일은 사귄 날 + (N-1)일
    if (at > to) break;
    list.push({ label: `${n.toLocaleString()}일`, at, kind: 'days' });
  }
  const s = new Date(start);
  for (let k = 1; k < 200; k += 1) {
    const at = Date.UTC(s.getUTCFullYear() + k, s.getUTCMonth(), s.getUTCDate());
    if (at > to) break;
    if (at >= from) list.push({ label: `${k}주년`, at, kind: 'year' });
  }
  return list.sort((a, b) => a.at - b.at || (a.kind === 'year' ? -1 : 1));
}

// 디데이 창에 넣을 기념일 전체: 지난 것부터 적어도 10주년까지 (오늘보다 2년 앞까지는 늘 있어요)
function ddayMilestones(start, today) {
  const tenYears = Date.UTC(new Date(start).getUTCFullYear() + 10, new Date(start).getUTCMonth(), new Date(start).getUTCDate());
  return ddayAnniversaries(start, start, Math.max(tenYears, today + 730 * DAY_MS));
}

// 하트 글자 (디데이 이름 사이에 들어가요)
function ddayHeart(className = 'dday-heart') {
  const heart = el('span', className, ' ♥ ');
  heart.setAttribute('aria-hidden', 'true');
  return heart;
}

// 보기 화면: [왼쪽 이름] 하트 [오른쪽 이름]
function ddayNames(left, right) {
  const row = el('p', 'dday-names');
  row.append(el('span', 'dday-name is-left', left), ddayHeart(), el('span', 'dday-name is-right', right));
  return row;
}

function fillDdayView(view) {
  const { left, right, date } = state.dday;
  // 편집 중에는 위쪽 입력 칸이 이름 자리를 대신해요
  view.replaceChildren();
  if (!editing) view.append(ddayNames(left, right));

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    view.append(el('p', 'dday-empty', editing ? '위에서 사귄 날을 골라 주세요' : 'coming soon ♥'));
    return;
  }

  const start = dayNumber(date);
  const today = todayNumber();
  const days = Math.floor((today - start) / DAY_MS) + 1;  // 오늘이 며칠째

  if (days < 1) {
    view.append(el('p', 'dday-num', `D-${1 - days}`), el('p', 'dday-since', `${formatDayNumber(start)} 시작`));
    return;
  }

  const num = el('p', 'dday-num');
  num.append(el('span', 'dday-n', days.toLocaleString()), el('span', 'dday-unit', '일째'));
  view.append(num, el('p', 'dday-since', `since ${formatDayNumber(start)}`));

  // 기념일 전체 목록: 창 안에서 위아래로 넘겨 볼 수 있고, 다음에 올 기념일이 맨 위에 보여요
  const list = el('ul', 'dday-list');
  list.tabIndex = 0;
  list.setAttribute('aria-label', '기념일 목록 (50일·주년)');
  let next = null;
  ddayMilestones(start, today).forEach((m) => {
    const left = Math.round((m.at - today) / DAY_MS);
    const li = el('li', left === 0 ? 'is-today' : left < 0 ? 'is-past' : '');
    if (m.kind === 'year') li.classList.add('is-year');
    if (!next && left >= 0) {
      next = li;
      li.classList.add('is-next');
    }
    li.append(
      el('span', 'dday-m-label', m.label),
      el('span', 'dday-m-date', formatDayNumber(m.at)),
      el('span', 'dday-m-left', left === 0 ? '오늘 ♥' : left < 0 ? '✓' : `D-${left}`),
    );
    list.append(li);
  });
  view.append(list);
  // 화면에 붙은 다음에 다음 기념일로 목록을 넘겨 둬요
  requestAnimationFrame(() => {
    if (next && list.isConnected) list.scrollTop = next.offsetTop - list.offsetTop - list.clientTop;
  });
}

function renderDday() {
  const box = $('dday');
  box.replaceChildren();
  ddayShownDay = todayNumber();
  const view = el('div', 'dday-view');

  if (editing) {
    // 하트 양옆에 이름을 바로 써넣어요
    const nameInput = (side, label) => {
      const input = textInput(state.dday[side], '이름', (value) => {
        state.dday[side] = value;
        saveLater('dday');
      });
      input.classList.add('dday-name-input', side === 'left' ? 'is-left' : 'is-right');
      input.maxLength = 12;
      input.setAttribute('aria-label', label);
      return input;
    };
    const names = el('div', 'dday-names is-editing');
    names.append(nameInput('left', '하트 왼쪽 이름'), ddayHeart(), nameInput('right', '하트 오른쪽 이름'));

    const date = el('input', 'edit-input');
    date.type = 'date';
    date.value = state.dday.date || '';
    date.addEventListener('change', () => {
      state.dday.date = date.value;
      saveNow('dday');
      fillDdayView(view);
      renderCalendar();  // 달력의 ♥ 기념일도 새 날짜로
    });
    const fields = el('div', 'dday-fields');
    fields.append(names, field('사귄 날 (이날이 1일)', date));
    box.append(fields);
  }

  fillDdayView(view);
  box.append(view);
}

// 자정이 지나면 날짜를 새로 세요 (달력의 '오늘' 표시도)
setInterval(() => {
  if (ddayShownDay !== null && todayNumber() !== ddayShownDay && !editing) {
    renderDday();
    renderCalendar();
  }
}, 60 * 1000);


/* ---------- 16-1. 달력 (…/#calendar) ----------
   주인이 넣은 일정과 디데이 기념일(♥)을 한 달씩 보여 줘요.
   날짜를 누르면 아래에 그날 일정이 나오고, 주인은 거기서 일정을 넣고 고치고 지울 수 있어요. */

const CAL_COLORS = [['purple', '보라'], ['sky', '하늘'], ['pink', '분홍'], ['green', '초록'], ['orange', '주황']];
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

let calYear = null;
let calMonth = null;     // 0~11
let calSelected = null;  // 고른 날 'YYYY-MM-DD'
let calEditId = null;    // null · 'new' · 고치는 일정 id

const isoOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const isoOfDayNumber = (ms) => {
  const d = new Date(ms);
  return isoOf(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

// 저장된 일정을 한 번 다듬어요 (이상한 값이 섞여 있어도 달력이 깨지지 않게)
function normalizeCalendar() {
  state.calendar = state.calendar
    .filter((e) => e && typeof e === 'object' && ISO_DAY.test(e.date))
    .map((e) => ({
      id: typeof e.id === 'string' && e.id ? e.id : uid(),
      date: e.date,
      end: ISO_DAY.test(e.end || '') && e.end > e.date ? e.end : '',
      time: /^\d{2}:\d{2}$/.test(e.time || '') ? e.time : '',
      title: typeof e.title === 'string' ? e.title : '',
      memo: typeof e.memo === 'string' ? e.memo : '',
      color: CAL_COLORS.some(([c]) => c === e.color) ? e.color : 'purple',
      yearly: e.yearly === true,
    }));
}

// 그날 일정 (여러 날 일정 · 매년 반복 포함), 시간 순
function eventsOn(iso) {
  return state.calendar.filter((e) => {
    if (iso < e.date) return false;
    if (!e.yearly) return iso <= (e.end || e.date);
    const md = iso.slice(5);
    const from = e.date.slice(5);
    const to = (e.end || e.date).slice(5);
    return from <= to ? md >= from && md <= to : md >= from || md <= to;
  }).sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title));
}

// 디데이 기념일: 날짜 → ['300일', '1주년'…]
function anniversariesIn(fromIso, toIso) {
  const map = new Map();
  const date = state.dday.date;
  if (!ISO_DAY.test(date || '')) return map;
  const start = dayNumber(date);
  const add = (iso, label) => {
    if (!map.has(iso)) map.set(iso, []);
    map.get(iso).push(label);
  };
  const from = dayNumber(fromIso);
  const to = dayNumber(toIso);
  if (start >= from && start <= to) add(date, '1일 (시작한 날)');
  ddayAnniversaries(start, from, to).forEach((m) => add(isoOfDayNumber(m.at), m.label));
  return map;
}

function calGoTo(iso) {
  const [y, m] = iso.split('-').map(Number);
  calYear = y;
  calMonth = m - 1;
}

function calMove(step) {
  const d = new Date(calYear, calMonth + step, 1);
  calYear = d.getFullYear();
  calMonth = d.getMonth();
  renderCalendar();
}

function renderCalendar() {
  const today = todayISO();
  if (calYear === null) calGoTo(today);
  if (!calSelected) calSelected = today;
  if (calEditId && calEditId !== 'new' && !state.calendar.some((e) => e.id === calEditId)) calEditId = null;
  $('cal-month').textContent = `${calYear}년 ${calMonth + 1}월`;

  // 1일이 있는 주의 일요일부터, 마지막 날이 있는 주의 토요일까지
  const offset = new Date(calYear, calMonth, 1).getDay();
  const daysIn = new Date(calYear, calMonth + 1, 0).getDate();
  const total = Math.ceil((offset + daysIn) / 7) * 7;
  const cells = Array.from({ length: total }, (_, i) => new Date(calYear, calMonth, 1 - offset + i));
  const isos = cells.map((d) => isoOf(d.getFullYear(), d.getMonth(), d.getDate()));
  const annis = anniversariesIn(isos[0], isos[isos.length - 1]);

  const head = WEEKDAYS.map((w, i) => el('span', `cal-wd${i === 0 ? ' is-sun' : i === 6 ? ' is-sat' : ''}`, w));
  const days = cells.map((d, i) => {
    const iso = isos[i];
    const items = [
      ...(annis.get(iso) || []).map((label) => ({ text: `♥ ${label}`, cls: 'is-anni' })),
      ...eventsOn(iso).map((e) => ({ text: e.title || '(제목 없음)', cls: `c-${e.color}` })),
    ];
    const cell = button('', 'cal-cell', () => {
      calSelected = iso;
      calEditId = null;
      if (d.getMonth() !== calMonth) calGoTo(iso);  // 옆 달 날짜를 누르면 그 달로 넘어가요
      renderCalendar();
    });
    if (d.getMonth() !== calMonth) cell.classList.add('is-other');
    if (d.getDay() === 0) cell.classList.add('is-sun');
    if (d.getDay() === 6) cell.classList.add('is-sat');
    if (iso === today) cell.classList.add('is-today');
    if (iso === calSelected) cell.classList.add('is-selected');
    cell.setAttribute('aria-pressed', String(iso === calSelected));
    cell.setAttribute('aria-label', `${d.getMonth() + 1}월 ${d.getDate()}일${iso === today ? ' 오늘' : ''}${items.length ? `, ${items.map((it) => it.text).join(', ')}` : ''}`);

    const chips = el('span', 'cal-chips');
    items.slice(0, 3).forEach((it) => chips.append(el('span', `cal-chip ${it.cls}`, it.text)));
    if (items.length > 3) chips.append(el('span', 'cal-more', `+${items.length - 3}`));
    cell.append(el('span', 'cal-num', String(d.getDate())), chips);
    return cell;
  });

  $('cal-grid').replaceChildren(...head, ...days);
  renderCalDay();
}

// 고른 날의 일정 (아래 칸)
function renderCalDay() {
  const box = $('cal-day');
  const iso = calSelected;
  const [y, m, d] = iso.split('-').map(Number);

  const head = el('div', 'cal-day-head');
  head.append(el('h3', 'cal-day-title', `${y}년 ${m}월 ${d}일 ${WEEKDAYS[new Date(y, m - 1, d).getDay()]}요일`));
  if (iso === todayISO()) head.append(el('span', 'cal-day-badge', '오늘'));
  if (canWrite() && calEditId !== 'new') {
    head.append(button('+ 일정 넣기', 'mini-btn cal-add', () => { calEditId = 'new'; renderCalDay(); }));
  }

  const list = el('ul', 'cal-events');
  const { left, right } = state.dday;
  (anniversariesIn(iso, iso).get(iso) || []).forEach((label) => {
    const li = el('li', 'cal-event is-anni');
    const top = el('div', 'cal-event-top');
    top.append(el('strong', 'cal-event-title', `♥ ${label}`));
    if (left || right) top.append(el('span', 'cal-event-sub', `${left} ♥ ${right}`.trim()));
    li.append(top);
    list.append(li);
  });

  eventsOn(iso).forEach((e) => {
    if (e.id === calEditId) {
      const li = el('li', 'cal-event-editing');
      li.append(calEventForm(e));
      list.append(li);
      return;
    }
    const li = el('li', `cal-event c-${e.color}`);
    const top = el('div', 'cal-event-top');
    if (e.time) top.append(el('span', 'cal-event-time', e.time));
    top.append(el('strong', 'cal-event-title', e.title || '(제목 없음)'));
    const sub = [];
    if (e.end) sub.push(`${formatShort(e.date)} ~ ${formatShort(e.end)}`);
    if (e.yearly) sub.push('매년');
    if (sub.length) top.append(el('span', 'cal-event-sub', sub.join(' · ')));
    li.append(top);
    if (e.memo) li.append(el('p', 'cal-event-memo free-text', e.memo));
    if (canWrite()) {
      const tools = el('div', 'item-tools');
      tools.append(
        button('수정', 'mini-btn', () => { calEditId = e.id; renderCalDay(); }),
        confirmButton('삭제', 'mini-btn danger', '정말 삭제?', () => {
          state.calendar = state.calendar.filter((x) => x.id !== e.id);
          saveNow('calendar');
          renderCalendar();
        }),
      );
      li.append(tools);
    }
    list.append(li);
  });

  const parts = [head];
  if (list.children.length) parts.push(list);
  else if (calEditId !== 'new') parts.push(el('p', 'empty', '일정이 없어요.'));
  if (canWrite() && calEditId === 'new') parts.push(calEventForm(null));
  box.replaceChildren(...parts);
}

// 일정 넣기 · 고치기 칸
function calEventForm(existing) {
  const form = el('form', 'cal-form');

  const title = textInput(existing?.title || '', '예: 생일, 여행 가는 날', () => {});
  title.required = true;
  title.maxLength = 60;

  const dateInput = (value) => {
    const input = el('input', 'edit-input');
    input.type = 'date';
    input.value = value;
    return input;
  };
  const date = dateInput(existing?.date || calSelected);
  date.required = true;
  const end = dateInput(existing?.end || '');
  end.min = date.value;
  date.addEventListener('change', () => { end.min = date.value; });
  const time = el('input', 'edit-input');
  time.type = 'time';
  time.value = existing?.time || '';

  let color = existing?.color || 'purple';
  const colors = el('div', 'cal-colors');
  colors.setAttribute('role', 'group');
  colors.setAttribute('aria-label', '색');
  const swatches = CAL_COLORS.map(([c, name]) => {
    const b = button('', `cal-color c-${c}`, () => {
      color = c;
      swatches.forEach((s) => s.setAttribute('aria-pressed', String(s === b)));
    });
    b.setAttribute('aria-label', name);
    b.title = name;
    b.setAttribute('aria-pressed', String(c === color));
    return b;
  });
  colors.append(...swatches);
  const colorField = el('div', 'field');
  colorField.append(el('span', 'field-label', '색'), colors);

  const memo = textArea(existing?.memo || '', '메모 (안 써도 돼요)', () => {}, 2);
  memo.maxLength = 300;

  const yearlyLabel = el('label', 'cal-check');
  const yearly = el('input');
  yearly.type = 'checkbox';
  yearly.checked = !!existing?.yearly;
  yearlyLabel.append(yearly, el('span', '', '매년 반복 (생일·기념일)'));

  const row = el('div', 'cal-form-row');
  row.append(field('날짜', date), field('끝나는 날 (여러 날이면)', end), field('시간 (안 써도 돼요)', time));

  const actions = el('div', 'form-actions');
  const submit = el('button', 'btn', existing ? '고치기' : '넣기');
  submit.type = 'submit';
  actions.append(button('취소', 'mini-btn', () => { calEditId = null; renderCalDay(); }), submit);

  form.append(field('일정', title), row, colorField, field('메모', memo), yearlyLabel, actions);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!title.value.trim() || !ISO_DAY.test(date.value)) return;
    const data = {
      title: title.value.trim(),
      date: date.value,
      end: ISO_DAY.test(end.value) && end.value > date.value ? end.value : '',
      time: time.value,
      memo: memo.value.trim(),
      color,
      yearly: yearly.checked,
    };
    if (existing) Object.assign(existing, data);
    else state.calendar.push({ id: uid(), ...data });
    saveNow('calendar');
    calEditId = null;
    calSelected = data.date;
    calGoTo(data.date);
    renderCalendar();
  });

  setTimeout(() => title.focus(), 0);
  return form;
}

$('cal-prev').addEventListener('click', () => calMove(-1));
$('cal-next').addEventListener('click', () => calMove(1));
$('cal-today').addEventListener('click', () => {
  calSelected = todayISO();
  calEditId = null;
  calGoTo(calSelected);
  renderCalendar();
});


/* ---------- 17. 클릭 미 ----------
   그림을 누르면 고른 효과음이 나고, 누른 횟수를 세요 (이 브라우저에만 기억해요).
   효과음은 녹음 파일이 아니라, 누를 때마다 브라우저가 직접 만들어 내는 소리예요 (Web Audio).
   그래서 누를 때마다 조금씩 다르게 들려요. */

const CLICKER_SOUNDS = [
  { id: 'slime', name: '슬라임' },
  { id: 'butter', name: '버터슬라임' },
  { id: 'wax', name: '왁뿌볼' },
];

// 누를 때 그림이 움직이는 모양 (아래쪽을 바닥 삼아 찌그러져요 · 원본 홈페이지와 같은 방식)
const CLICKER_MOTION = {
  // 슬라임: 말랑하게 푹 눌렸다가 출렁출렁
  slime: {
    duration: 760,
    frames: [
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.2, 0.78)', offset: 0.18 },
      { transform: 'scale(0.86, 1.16)', offset: 0.38 },
      { transform: 'scale(1.1, 0.92)', offset: 0.56 },
      { transform: 'scale(0.95, 1.05)', offset: 0.74 },
      { transform: 'scale(1.02, 0.99)', offset: 0.88 },
      { transform: 'scale(1, 1)' },
    ],
  },
  // 버터슬라임: 꾸욱 천천히 눌렸다가 돌아와요
  butter: {
    duration: 820,
    easing: 'ease-in-out',
    frames: [
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.13, 0.86)', offset: 0.35 },
      { transform: 'scale(1.06, 0.94)', offset: 0.6 },
      { transform: 'scale(1, 1)' },
    ],
  },
  // 왁뿌볼: 빠각! 빠각! 두 번 꾹꾹 눌리며 살짝 흔들려요
  wax: {
    duration: 480,
    frames: [
      { transform: 'scale(1, 1) rotate(0deg)' },
      { transform: 'scale(1.07, 0.9) rotate(-2deg)', offset: 0.1 },
      { transform: 'scale(1.02, 0.97) rotate(1deg)', offset: 0.24 },
      { transform: 'scale(1.06, 0.91) rotate(2deg)', offset: 0.36 },
      { transform: 'scale(1.01, 0.98) rotate(-1deg)', offset: 0.52 },
      { transform: 'scale(1.02, 0.97) rotate(0.5deg)', offset: 0.7 },
      { transform: 'scale(1, 1) rotate(0deg)' },
    ],
  },
};

// 효과음 만들기
const Asmr = (() => {
  let ctx = null;
  let out = null;
  let noise = null;

  function setup() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    const limiter = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    out.gain.value = 0.9;
    out.connect(limiter);
    limiter.connect(ctx.destination);
    // 1초짜리 "쉬이" 소리(백색 소음)를 만들어 두고 잘라 써요
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }

  const rand = (a, b) => a + Math.random() * (b - a);

  // 필터를 거친 짧은 소음: 공기 빠지는 소리, 바삭 부서지는 소리
  function hiss(t, { dur, peak, attack = 0.005, type = 'lowpass', from, to = from, q = 0.7 }) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(t, rand(0, 0.5));
    src.stop(t + dur + 0.02);
  }

  // 뽁 하고 터지는 방울 소리
  function pop(t, { freq, rise = 2.2, dur = 0.05, peak = 0.3 }) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * rise, t + dur * 0.7);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  const SOUNDS = {
    // 슬라임: 찌걱거리는 물기 + 뽁뽁 터지는 작은 방울들
    slime(t) {
      hiss(t, { dur: 0.26, peak: 0.22, attack: 0.02, type: 'bandpass', from: 550, to: 1700, q: 1.6 });
      const n = 4 + Math.floor(Math.random() * 5);
      for (let i = 0; i < n; i += 1) {
        pop(t + rand(0, 0.24), { freq: rand(260, 760), rise: rand(1.8, 3), dur: rand(0.03, 0.06), peak: rand(0.12, 0.3) });
      }
    },
    // 버터슬라임: 부드럽고 묵직하게 푸욱
    butter(t) {
      hiss(t, { dur: 0.4, peak: 0.5, attack: 0.05, from: 950, to: 200 });
      const n = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i += 1) {
        pop(t + rand(0.05, 0.3), { freq: rand(130, 250), rise: rand(1.4, 1.9), dur: rand(0.06, 0.09), peak: rand(0.1, 0.18) });
      }
    },
    // 왁뿌볼: 얇은 왁스 껍질이 빠각빠각 깨지는 소리
    // 한 번 누르면 "빠각"이 2~3번 이어져요. 빠 = 껍질이 탁 깨지는 또렷한 소리, 각 = 금 가며 잘게 부서지는 조각
    wax(t) {
      const cracks = 2 + Math.floor(Math.random() * 2);
      let at = t;
      for (let c = 0; c < cracks; c += 1) {
        const level = 1 - c * 0.18;  // 뒤로 갈수록 조금씩 작게
        // 빠: 짧고 또렷하게 (너무 높은 소리는 빼서 귀가 아프지 않게)
        hiss(at, { dur: 0.018, peak: 1.1 * level, attack: 0.0006, type: 'bandpass', from: rand(1800, 2600), to: rand(1200, 1600), q: 1.2 });
        // 껍질 두께감 (살짝 묵직한 몸통)
        hiss(at, { dur: 0.035, peak: 0.45 * level, attack: 0.001, type: 'bandpass', from: rand(700, 1000), q: 1 });
        // 각: 바로 뒤따라 잘게 갈라지는 조각들
        const n = 8 + Math.floor(Math.random() * 6);
        for (let i = 0; i < n; i += 1) {
          hiss(at + 0.006 + Math.pow(Math.random(), 1.6) * 0.06, {
            dur: rand(0.004, 0.012), peak: rand(0.15, 0.5) * level, attack: 0.0006,
            type: 'bandpass', from: rand(1500, 4500), q: rand(1, 2.5),
          });
        }
        at += rand(0.09, 0.14);
      }
      // 마지막에 부스러기가 사르르
      for (let i = 0; i < 8; i += 1) {
        hiss(at + rand(0, 0.08), {
          dur: rand(0.005, 0.012), peak: rand(0.02, 0.06), attack: 0.001,
          type: 'bandpass', from: rand(2000, 4000), q: 1.2,
        });
      }
    },
  };

  function play(id) {
    try {
      setup();
      (SOUNDS[id] || SOUNDS.slime)(ctx.currentTime + 0.005);
    } catch {
      // 소리를 못 내는 브라우저여도 숫자는 그대로 세요
    }
  }

  return { play };
})();

const CLICK_COUNT_KEY = 'minihome:clicks';
const CLICK_SOUND_KEY = 'minihome:clickerSound';

function localGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function localSet(key, value) {
  try { localStorage.setItem(key, String(value)); } catch { /* 저장 못 해도 괜찮아요 */ }
}

let clickCount = Number(localGet(CLICK_COUNT_KEY)) || 0;

function clickerSound() {
  const id = localGet(CLICK_SOUND_KEY) || state.clicker.sound;
  return CLICKER_SOUNDS.find((s) => s.id === id) || CLICKER_SOUNDS[0];
}

function updateClickCount() {
  $('clicker-count').textContent = clickCount ? `꾹꾹 ${clickCount.toLocaleString()}` : '';
}

function pressClicker(sound = clickerSound(), counted = true) {
  Asmr.play(sound.id);

  // 고른 효과음에 맞춰 그림이 찌그러졌다 돌아와요 (움직임 줄이기 설정이면 생략)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const toy = $('clicker-toy');
    const motion = CLICKER_MOTION[sound.id] || CLICKER_MOTION.slime;
    toy.getAnimations().forEach((a) => a.cancel());  // 연타하면 처음부터 다시
    toy.animate(motion.frames, { duration: motion.duration, easing: motion.easing || 'ease-out' });
  }

  if (counted) {
    clickCount += 1;
    localSet(CLICK_COUNT_KEY, clickCount);
    updateClickCount();
  }
}

function renderClickerSounds() {
  const current = clickerSound().id;
  $('clicker-sounds').replaceChildren(...CLICKER_SOUNDS.map((sound) => {
    const b = button(sound.name, 'mini-btn clicker-chip', () => {
      localSet(CLICK_SOUND_KEY, sound.id);
      if (editing) {
        state.clicker.sound = sound.id;  // 편집 중에 고르면 손님에게 처음 들리는 소리로 저장
        saveNow('clicker');
      }
      renderClickerSounds();
      pressClicker(sound, false);  // 고르면 한 번 들려줘요
    });
    b.setAttribute('aria-pressed', String(sound.id === current));
    return b;
  }));
}

async function renderClicker() {
  const toy = $('clicker-toy');
  const id = state.clicker.image;
  const url = id ? await Store.photoURL(id) : '';
  toy.querySelector('img')?.remove();
  $('clicker-empty').hidden = Boolean(id);  // 아직 이미지가 없으면 꾸미기 모드에서 "이미지를 등록해 주세요"
  if (url) {
    const img = el('img', 'clicker-img');
    img.src = url;
    img.alt = '';
    img.draggable = false;
    toy.append(img);
  }
  renderClickerSounds();
  updateClickCount();
}

// 마우스·손가락은 누르는 순간 바로 반응하고, 키보드(엔터·스페이스)는 click으로 받아요
$('clicker-stage').addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  pressClicker();
});

$('clicker-stage').addEventListener('click', (event) => {
  if (event.detail === 0) pressClicker();
});

$('clicker-photo-btn').addEventListener('click', () => $('clicker-photo-input').click());

$('clicker-photo-input').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    $('save-status').textContent = '사진 올리는 중…';
    const id = await uploadSmall(file, 600, true);  // 투명한 배경을 살려서 올려요
    const old = state.clicker.image;
    state.clicker.image = id;
    if (await saveNow('clicker') && old) Store.removePhoto(old);
    renderClicker();
  } catch (error) {
    $('save-status').textContent = error.message;
  }
});


/* ---------- 17-1. 맨 아래 작업 표시줄 시계 (꾸밈) ---------- */

function tickClock() {
  const box = $('task-clock');
  if (!box) return;
  box.textContent = new Date().toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
}
tickClock();
setInterval(tickClock, 15000);


/* ---------- 17-2. 위아래로 흐르는 글 (꾸밈) ----------
   ticker-top.txt(맨 위 띠) · ticker-bottom.txt(맨 아래 띠)에
   한 줄에 하나씩 적은 글이 줄 사이에 ♡ ★ 를 번갈아 넣어 이어서 흘러가요.
   # 로 시작하는 줄은 안내라서 화면에 안 나와요.
   파일이 없거나 비어 있으면 index.html 에 적힌 글이 그대로 흘러요. */

const TICKERS = [
  { selector: '.topbar .ticker-track', file: 'ticker-top.txt', speed: 24 },      // speed: 1초에 움직이는 거리(px). 키우면 빨라져요
  { selector: '.foot-ticker .ticker-track', file: 'ticker-bottom.txt', speed: 15 },
];

function tickerText(raw) {
  const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith('#'));
  return lines.map((line, i) => `${line} ${i % 2 ? '★' : '♡'} `).join('');
}

// 글 길이가 달라져도 같은 빠르기로 흐르게: 한 바퀴 시간 = 글 너비 ÷ 빠르기
function fitTickerSpeed() {
  TICKERS.forEach(({ selector, speed }) => {
    const track = document.querySelector(selector);
    const width = track?.querySelector('span')?.offsetWidth;
    if (!width) return;
    track.style.animationDuration = `${Math.max(8, width / speed)}s`;
    // 도트 글씨가 번지지 않게, 반 픽셀 없이 1px 씩 딱딱 움직여요
    track.style.setProperty('--ticker-shift', `-${width}px`);
    track.style.animationTimingFunction = `steps(${width})`;
  });
}

async function loadTickers() {
  await Promise.all(TICKERS.map(async ({ selector, file }) => {
    const track = document.querySelector(selector);
    if (!track) return;
    try {
      const res = await fetch(file, { cache: 'no-cache' });
      if (!res.ok) return;
      const text = tickerText(await res.text());
      if (text) track.querySelectorAll('span').forEach((span) => { span.textContent = text; });
    } catch { /* 파일이 없으면 index.html 의 글 그대로 */ }
  }));
  await document.fonts.ready;
  fitTickerSpeed();
}
loadTickers();

// 휴대폰 ↔ 넓은 화면으로 바뀌면 숨어 있던 띠가 보일 수 있어서 다시 맞춰요
let tickerResizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(tickerResizeTimer);
  tickerResizeTimer = setTimeout(fitTickerSpeed, 200);
});


/* ---------- 18. 시작하기 ---------- */

function renderAll() {
  renderInlineText('owner-name', 'ownerName', '이름', 20);
  renderFreeText('side-text', 'side', '나를 자유롭게 소개해요');
  renderProfilePhoto();
  renderFreeText('welcome-text', 'welcome', '손님에게 하고 싶은 인사');
  renderNews();
  renderRows('now-rows', 'now', 'list');
  renderRows('profile-rows', 'profileRows', 'table');
  renderFreeText('profile-intro', 'profileIntro', '나를 소개하는 글');
  renderNostalgia();
  renderDiary();
  renderGallery();
  renderMyBanner();
  renderHero();
  renderIntroSetting();
  renderBanners();
  renderBoard();
  renderGuestbook();
  renderCapsules();
  renderCalendar();
  renderBgm();
  renderDday();
  renderClicker();
}

// 저장된 내용의 모양이 기본 내용과 같은지 확인해요 (망가진 데이터 대비)
function sameShape(value, fallback) {
  if (fallback === null) return value === null || typeof value === 'string';
  if (Array.isArray(fallback)) return Array.isArray(value);
  return value !== null && typeof value === typeof fallback && !Array.isArray(value);
}

async function init() {
  showAddress();
  setTimeout(() => { if (!introOpen) showWindows(); }, 4000);  // 저장소가 아주 느리면 4초까지만 숨겨 둬요
  // 인터넷 저장소에서 내용을 불러와요
  try {
    await Store.init();
  } catch {
    loadFailed = true;
    showNotice('인터넷 저장소에 연결하지 못해서 기본 내용을 보여 주고 있어요. 잠시 뒤에 새로고침해 주세요.');
  }
  // 아직 Supabase 를 연결하지 않았으면 연습 모드예요 (store.js)
  if (Store.practice) {
    showNotice(Store.configError
      ? '연습 모드예요: Supabase에 연결할 준비를 하지 못했어요. config.js 의 주소를 확인하고 새로고침해 주세요. (지금은 바꾼 내용이 새로고침하면 사라져요)'
      : '연습 모드예요: config.js 에 Supabase 주소와 키를 아직 안 넣어서, 바꾼 내용은 새로고침하면 사라져요. 주인 로그인은 아무 이메일·글자나 넣으면 돼요.');
  }

  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const loaded = await Store.load(key, undefined);
    state[key] = loaded !== undefined && sameShape(loaded, fallback) ? loaded : structuredClone(fallback);
  }
  if (!Array.isArray(state.board.cats) || !Array.isArray(state.board.posts)) {
    state.board = structuredClone(DEFAULTS.board);
  }
  normalizePhotoCats();
  // BGM 플레이리스트 모양이 이상하면 새로 시작해요
  if (!Array.isArray(state.bgm.tracks)) state.bgm = { tracks: [] };
  state.bgm.tracks = state.bgm.tracks.filter((t) => t && typeof t.id === 'string' && /^[\w-]{11}$/.test(t.videoId));
  if (typeof state.dday.left !== 'string') state.dday.left = '';
  if (typeof state.dday.right !== 'string') state.dday.right = '';
  if (typeof state.dday.date !== 'string') state.dday.date = '';
  if (!CLICKER_SOUNDS.some((s) => s.id === state.clicker.sound)) state.clicker.sound = 'slime';
  if (typeof state.clicker.image !== 'string') state.clicker.image = null;
  if (typeof state.intro.image !== 'string') state.intro.image = null;
  if (typeof state.intro.text !== 'string') state.intro.text = DEFAULTS.intro.text;
  if (typeof state.hero.image !== 'string') state.hero.image = null;
  normalizeNostalgia();
  normalizeCalendar();
  state.guestbook = [];

  // 주소 뒤에 # 없이 들어왔으면 인트로부터 (이미지가 없으면 바로 홈)
  if (introOpen) openIntro();

  // 주소 끝에 #board 나 #board/글번호 처럼 붙어 있으면 그 페이지(그 글·사진·일기)부터 열어요
  const startPage = readRoute();
  if (startPage) showPage(startPage);

  // 전에 로그인해 둔 주인이면 처음부터 글쓰기 버튼을 보여 줘요
  // (손님은 로그인 기록이 없어서 인터넷에 묻지 않고 바로 넘어가요)
  if (!loadFailed && !FRAMED) {
    try {
      owner = await Store.isOwner();
    } catch {
      owner = false;
    }
  }
  if (!loadFailed) await Store.checkMembers().catch(() => false);  // 방명록·댓글이 회원제인지
  updateOwnerUI();

  renderAll();
  noteSeen();
  scrollToDiaryFocus();
  moReady = true;
  startOpening();  // 창들이 하나씩 톡톡 열려요 (인트로가 떠 있으면 닫을 때)
  countVisit();
  reloadGuestbook();
  reloadCapsules();
  reloadComments();
  if (Store.mailReturn && Store.membersOn()) finishMailReturn();  // 메일 링크로 돌아왔으면 방명록으로
  else refreshMember();
  setupPlayer();  // 곡이 있으면 유튜브 화면을 미리 준비해 둬요 (누르면 바로 나오게)
}

/* ---------- 17-3. 움직임 (도트 느낌) ----------
   · 시작: 제목 글자가 통통 튀어나오고, 창들이 하나씩 톡톡 열리고, 방문자 숫자가 돌아가요 (들어올 때 한 번만)
   · 메뉴를 옮기면: 새 창이 제목 막대부터 또각또각 내려와요
   · 어디든 누르면: 누른 자리에서 도트 하트가 톡 터져요 (클릭 미는 더 크게)
   · 꾸미기 모드이거나, 컴퓨터·휴대폰 설정에서 "동작 줄이기"를 켠 사람에게는 움직이지 않아요
   도트 글씨가 번지지 않게 늘 1px 단위로, 한 장면씩 딱딱 끊어서 움직여요.
   메뉴 아이콘 · 꿀벌 · 음악 막대 · 로그인 창처럼 늘 같은 움직임은 style.css 31번에 있어요. */

const MO_STEP = 45;  // 한 장면이 머무는 시간 (1000분의 1초). 키우면 느려져요
const moReduce = matchMedia('(prefers-reduced-motion: reduce)');
const moStill = () => moReduce.matches || editing;

let moState = 'wait';  // wait 준비 → done 창들이 열렸음
let moReady = false;   // 저장된 내용이 화면에 다 그려졌는지

// 장면들을 하나씩 딱딱 끊어서 보여 줘요. 마지막 장면은 원래 모습이라, 끝나면 아무 흔적도 안 남아요
function playSteps(node, frames, { step = MO_STEP, delay = 0, part } = {}) {
  return node.animate(
    frames.map((frame) => ({ ...frame, easing: 'step-end' })),
    { duration: step * (frames.length - 1), delay, fill: 'backwards', pseudoElement: part },
  );
}

// 창을 show 픽셀만큼만 보이게 잘라요 (-14px 은 그림자까지 다 보이게 넉넉히)
const moClip = (side, show) => `inset(-14px ${side} ${show ? `calc(100% - ${show}px)` : '-14px'})`;
const MO_BAR = 28;  // 창 제목 막대 높이

// 창에서 지금 화면에 보이는 만큼의 높이 (글이 아주 긴 창도 같은 빠르기로 열리게)
function moTall(node) {
  const box = node.getBoundingClientRect();
  return Math.round(Math.max(90, Math.min(box.height, innerHeight - Math.max(0, box.top))));
}

// 창 열기. quick 이면 제목 막대는 그대로 두고 안쪽만 내려와요 (메뉴를 옮길 때)
function openWindow(node, { delay = 0, quick = false } = {}) {
  const tall = moTall(node);
  const drop = [
    { clipPath: moClip('-14px', MO_BAR), translate: '0 0' },
    { clipPath: moClip('-14px', Math.round(tall * 0.35)), translate: '0 0' },
    { clipPath: moClip('-14px', Math.round(tall * 0.7)), translate: '0 0' },
  ];
  const end = { clipPath: moClip('-14px'), translate: '0 0' };
  return playSteps(node, quick ? [...drop, end, end] : [
    { clipPath: 'inset(0 50% 100%)', translate: '0 0' },  // 차례가 올 때까지는 안 보여요
    { clipPath: moClip('46%', MO_BAR), translate: '0 0' },
    { clipPath: moClip('24%', MO_BAR), translate: '0 0' },
    ...drop,
    { ...end, translate: '0 -4px' },
    { ...end, translate: '0 2px' },
    end,
  ], { delay });
}

// 창 접기: 제목 막대까지 말려 올라갔다가 가운데로 사라져요. 걸리는 시간을 돌려줘요
function foldWindow(node) {
  const tall = moTall(node);
  const frames = [
    { clipPath: moClip('-14px', Math.round(tall * 0.6)) },
    { clipPath: moClip('-14px', Math.round(tall * 0.25)) },
    { clipPath: moClip('-14px', MO_BAR) },
    { clipPath: moClip('30%', MO_BAR) },
    { clipPath: 'inset(0 50% 100%)' },
  ];
  playSteps(node, frames).effect.updateTiming({ fill: 'both' });
  const time = MO_STEP * (frames.length - 1);
  setTimeout(() => node.getAnimations().forEach((a) => a.cancel()), time + 80);
  return time;
}

// 사진 같은 작은 조각들이 하나씩 폴짝 나타나요
function popItems(nodes, delay = 0) {
  [...nodes].slice(0, 12).forEach((node, i) => playSteps(node, [
    { opacity: 0, translate: '0 0' },
    { opacity: 1, translate: '0 -8px' },
    { opacity: 1, translate: '0 -5px' },
    { opacity: 1, translate: '0 2px' },
    { opacity: 1, translate: '0 0' },
  ], { delay: delay + i * 55 }));
}
const moCards = (page) => page.querySelectorAll('.recent-photos .thumb, .gallery .photo-card');

// 메뉴를 옮겼을 때: 새 페이지 창이 열려요 (홈은 메인 그림 창도 같이)
function enterPage(name) {
  if (moState !== 'done' || moStill()) return;
  const page = $(`page-${name}`);
  [name === 'home' ? $('home-hero') : null, page].filter(Boolean).forEach((node, i) => {
    node.getAnimations().forEach((a) => a.cancel());  // 빨리 연달아 누르면 처음부터 다시
    openWindow(node, { delay: i * 90, quick: true });
  });
  popItems(moCards(page), 130);
}

// 제목 글자가 하나씩 통통 튀어나오고, 마지막에 리본이 톡 얹혀요
function hopTitle(delay) {
  const logo = document.querySelector('.site-title .site-logo');
  const text = logo.textContent;
  const letters = [...text].map((char) => el('span', 'site-logo', char));
  logo.dataset.moving = '1';
  logo.classList.remove('site-logo');  // 분홍 물감은 글자마다 따로 칠해요
  logo.replaceChildren(...letters);
  const hops = letters.map((letter, i) => {
    letter.style.position = 'relative';
    return playSteps(letter, [
      { opacity: 0, top: '0px' },
      { opacity: 1, top: '8px' },
      { opacity: 1, top: '-10px' },
      { opacity: 1, top: '-14px' },
      { opacity: 1, top: '-8px' },
      { opacity: 1, top: '2px' },
      { opacity: 1, top: '-3px' },
      { opacity: 1, top: '0px' },
    ], { delay: delay + i * 50 }).finished;
  });
  playSteps(logo.parentElement, [
    { opacity: 0, translate: '0 0', rotate: '14deg' },
    { opacity: 1, translate: '6px -22px', rotate: '40deg' },
    { opacity: 1, translate: '3px -12px', rotate: '30deg' },
    { opacity: 1, translate: '0 2px', rotate: '4deg' },
    { opacity: 1, translate: '0 -3px', rotate: '20deg' },
    { opacity: 1, translate: '0 0', rotate: '14deg' },
  ], { delay: delay + letters.length * 50 + 200, step: 60, part: '::after' });
  Promise.all(hops).catch(() => {}).then(() => {
    logo.classList.add('site-logo');
    logo.textContent = text;
    delete logo.dataset.moving;
  });
}

// 방문자 숫자가 도르르 돌다가 왼쪽부터 하나씩 멈춰요
function rollNumber(node, delay = 0) {
  const last = node.textContent;
  if (moStill() || node.dataset.moving || !/\d/.test(last)) return;
  node.dataset.moving = '1';
  const total = 8 + last.length * 3;
  let turn = 0;
  const tick = () => {
    turn += 1;
    if (turn >= total || moStill()) {
      node.textContent = last;
      delete node.dataset.moving;
      return;
    }
    const fixed = Math.floor((turn - 8) / 3);  // 여기까지는 멈춘 숫자
    node.textContent = [...last].map((c, i) => (i < fixed || !/\d/.test(c) ? c : Math.floor(Math.random() * 10))).join('');
    setTimeout(tick, MO_STEP);
  };
  setTimeout(tick, delay);
}

function rollCounter(delay = 0) {
  rollNumber($('today-count'), delay);
  rollNumber($('total-count'), delay + 90);
}

// 노란 메모지(디데이): 비스듬히 날아와 착 붙어요
function stickNote(node, delay) {
  playSteps(node, [
    { opacity: 0, translate: '0 0', rotate: '-1.5deg' },
    { opacity: 1, translate: '10px -14px', rotate: '7deg' },
    { opacity: 1, translate: '4px -6px', rotate: '3deg' },
    { opacity: 1, translate: '0 2px', rotate: '-4deg' },
    { opacity: 1, translate: '0 0', rotate: '-1.5deg' },
  ], { delay, step: 60 });
}

// 숨겨 둔 창들을 보여 줘요 (loading... 창은 사라져요)
function showWindows() {
  moState = 'done';
  document.body.classList.remove('mo-wait');
}

// 시작 움직임. hold: 인트로 창이 접히기를 기다리는 시간
async function startOpening(hold = 0) {
  if (moState !== 'wait' || introOpen) return;
  if (moStill()) {
    showWindows();
    return;
  }
  if (!moReady) {
    // 내용이 아직 안 왔어요: 오면 init 이 다시 불러 줘요. 4초가 지나면 그냥 보여 줘요
    setTimeout(() => { if (moState === 'wait' && !introOpen) showWindows(); }, 4000);
    return;
  }
  moState = 'open';
  // 제목 글꼴이 늦게 와서 모양이 중간에 바뀌지 않게 (0.7초까지만 기다려요)
  await Promise.race([
    document.fonts.load('700 48px Galmuri11', SITE_NAME).catch(() => {}),
    new Promise((resolve) => { setTimeout(resolve, 700); }),
  ]);
  showWindows();
  if (moStill()) return;

  hopTitle(hold);
  // 화면에 보이는 창만 차례로 열어요 (아래쪽 창은 처음부터 열려 있어요)
  const page = $(`page-${currentPage}`);
  const message = document.querySelector('.msg-window');
  const windows = [
    document.querySelector('.site-head .tabs'),
    document.querySelector('.side'),
    $('home-hero'),
    page,
    ...document.querySelectorAll('.side-stack > .widget:not(.msg-window)'),
    document.querySelector('.side-banners'),
    message,  // 새 메시지는 알림창처럼 맨 나중에
  ].filter((node) => {
    const box = node.getBoundingClientRect();
    return box.height && box.top < innerHeight && box.bottom > 0;
  });
  let at = hold + 120;
  windows.forEach((node) => {
    if (node.matches('.dday-window')) stickNote(node, at);
    else openWindow(node, { delay: at });
    if (node === page) setTimeout(() => popItems(moCards(page), 180), at);
    if (node === message) {
      // 띵동! 하고 좌우로 살짝 떨려요
      const shake = ['0 0', '-4px 0', '4px 0', '-3px 0', '3px 0', '0 0'].map((translate) => ({ translate }));
      setTimeout(() => { if (!moStill()) playSteps(node, shake); }, at + MO_STEP * 8);
    }
    at += 85;
  });
  popItems([document.querySelector('.fake-search')], hold + 420);
  rollCounter(hold + 200);
  setTimeout(snapAll, at + 700);  // 움직이는 중에 잰 글자 자리가 있으면 다시 맞춰요
}

/* 누른 자리에서 도트 하트가 톡 터져요. 글 쓰는 칸 안에서는 쉬어요 */
const BURST_BITS = [
  ['is-heart', 14, 12],
  ['is-pink', 18, 18],
  ['is-heart', 21, 18],
  ['is-yellow', 18, 18],
  ['is-star', 18, 16],
];
const BURST_SKIP = 'form, input, textarea, select, [contenteditable], .wysiwyg';

function heartBurst(event) {
  if (moStill() || !(event.target instanceof Element) || event.target.closest(BURST_SKIP)) return;
  if (event.clientX >= document.documentElement.clientWidth) return;  // 스크롤 막대를 누른 것
  const toy = event.target.closest('.clicker-stage');
  const reach = toy ? 104 : 64;       // 얼마나 멀리 날아가는지 (px)
  const count = toy ? 15 : 10;        // 조각 개수
  const big = toy ? 64 : 48;          // 가운데 큰 하트
  const box = el('span', 'mo-burst');
  box.setAttribute('aria-hidden', 'true');
  box.style.left = `${Math.round(event.clientX)}px`;
  box.style.top = `${Math.round(event.clientY)}px`;

  const bit = (kind, w, h) => {
    const node = el('i', kind);
    node.style.cssText = `width:${w}px;height:${h}px;left:${-Math.floor(w / 2)}px;top:${-Math.floor(h / 2)}px`;
    box.append(node);
    return node;
  };
  // 가운데 하트: 작게 → 크게 → 터져서 사라져요
  const heart = bit('is-big', big, big);
  const size = (px) => ({ opacity: 1, width: `${px}px`, height: `${px}px`, left: `${-px / 2}px`, top: `${-px / 2}px` });
  playSteps(heart, [size(16), size(32), size(big), size(big), { ...size(big), opacity: 0 }, { ...size(big), opacity: 0 }]);
  heart.style.opacity = 0;

  // 조각들: 사방으로 튀었다가 살짝 떨어지면서 깜빡 사라져요
  const turn = Math.random() * Math.PI * 2;
  for (let i = 0; i < count; i += 1) {
    const [kind, w, h] = BURST_BITS[i % BURST_BITS.length];
    const angle = turn + (i / count) * Math.PI * 2;
    const far = reach * (i % 2 ? 1 : 0.72);
    const at = (part, fall = 0) => `${Math.round(Math.cos(angle) * far * part)}px ${Math.round(Math.sin(angle) * far * part + fall)}px`;
    const node = bit(kind, w, h);
    node.style.opacity = 0;
    playSteps(node, [
      { opacity: 0, translate: at(0) },
      { opacity: 1, translate: at(0.35) },
      { opacity: 1, translate: at(0.65) },
      { opacity: 1, translate: at(0.85) },
      { opacity: 1, translate: at(0.96) },
      { opacity: 1, translate: at(1) },
      { opacity: 1, translate: at(1, 3) },
      { opacity: 0, translate: at(1, 6) },
      { opacity: 1, translate: at(1, 10) },
      { opacity: 0, translate: at(1, 14) },
    ], { delay: MO_STEP });
  }
  // 창(dialog)이 떠 있으면 그 안에 넣어야 창 위에 보여요
  (event.target.closest('dialog[open]') || document.body).append(box);
  setTimeout(() => box.remove(), MO_STEP * 12);
}

// 마우스는 누르는 순간, 손가락은 뗄 때 (화면을 밀어 넘길 때는 안 나와요)
document.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button === 0) heartBurst(event);
}, { capture: true, passive: true });
document.addEventListener('pointerup', (event) => {
  if (event.pointerType !== 'mouse') heartBurst(event);
}, { capture: true, passive: true });


/* ---------- 글자 줄 맞추기 (longlivethechampion 홈피와 같은 방식) ----------
   도트 글꼴은 화면 점에 딱 맞아야 또렷해요. 그런데 두 가지 때문에 반 칸(0.5px) 자리에 놓이면 번져 보여요.
     1) 가운데 정렬: 줄이 통째로 반 칸 어긋나요
     2) 이모지: 폭이 16.48px 처럼 딱 떨어지지 않아서, 그 뒤 글자가 모두 어긋나요
   그런 자리를 찾아 바로 왼쪽 칸으로 살짝 옮겨요 (글 내용은 그대로예요). */
// 손대지 않는 곳: 글 쓰는 칸 · 흘러가는 글씨 · 코드 · 비스듬히 기울인 칸
const SNAP_SKIP = '[data-moving], [contenteditable], .wysiwyg, textarea, select, svg, pre, marquee, .ticker-track, .dday-window, .recent-photos .thumb, script, style';
// 한글·영문·숫자가 아닌 글자 (이모지·특수기호). 다른 글꼴로 그려져서 폭이 딱 떨어지지 않을 수 있어요
const SNAP_ODD = /[^\x00-\x7Fㄱ-ㆎ가-힣]/;
// 이모지 하나가 여러 글자로 되어 있어도 중간에서 자르지 않게, 눈에 보이는 글자 단위로 나눠요
const snapSplit = window.Intl?.Segmenter
  ? ((splitter) => (text) => Array.from(splitter.segment(text), (s) => s.segment))(new Intl.Segmenter('ko', { granularity: 'grapheme' }))
  : (text) => Array.from(text);

const onlyText = (box) => [...box.childNodes].every((node) => node.nodeType === 3 || node.classList?.contains('px-line'));

function snapLines(box) {
  const text = box.textContent;
  // 전에 옮겨 둔 조각은 풀고 처음부터 다시 재요
  if (box.childNodes.length !== 1 || box.firstChild.nodeType !== 3) box.textContent = text;
  const node = box.firstChild;
  if (!node) return;

  const dpr = window.devicePixelRatio || 1;
  // 늘 왼쪽으로만 옮겨요 (오른쪽으로 옮기면 칸을 살짝 넘쳐서 가로 스크롤바가 생겨요)
  const shiftOf = (left) => {
    const shift = Math.floor(left * dpr + 0.03) / dpr - left;
    return Math.abs(shift) < 0.02 ? 0 : shift;
  };
  const range = document.createRange();
  range.selectNodeContents(box);
  const rects = [...range.getClientRects()].filter((r) => r.width);
  if (!rects.length) return;  // 안 보이는 칸
  const odd = SNAP_ODD.test(text);
  if (!odd && !rects.some((r) => shiftOf(r.left))) return;  // 이미 딱 맞는 칸

  const parts = [];
  if (!odd && rects.length === 1) {
    parts.push({ start: 0, shift: shiftOf(rects[0].left) });
  } else {
    // 줄이 바뀌는 곳과 이모지 바로 뒤에서 자리를 다시 재요
    let at = 0;
    let afterOdd = false;
    for (const letter of snapSplit(text)) {
      range.setStart(node, at);
      range.setEnd(node, at + letter.length);
      const r = [...range.getClientRects()].find((rect) => rect.width);
      const part = parts.at(-1);
      if (!part) {
        parts.push({ start: at, top: r?.top, shift: r ? shiftOf(r.left) : 0 });
      } else if (r) {
        const newLine = part.top === undefined || Math.abs(r.top - part.top) > r.height / 2;
        const shift = shiftOf(r.left);
        if (newLine || (afterOdd && Math.abs(shift - part.shift) > 0.02)) parts.push({ start: at, top: r.top, shift });
      }
      if (r) afterOdd = SNAP_ODD.test(letter);
      at += letter.length;
    }
  }
  if (!parts.some((part) => part.shift)) return;
  // flex·grid 칸은 조각마다 따로 놓여서 모양이 흐트러져요. 통째로 옮길 수 있을 때만 옮겨요
  if (parts.length > 1 && /flex|grid/.test(getComputedStyle(box).display)) return;

  box.replaceChildren(...parts.map((part, i) => {
    const piece = text.slice(part.start, parts[i + 1]?.start);
    if (!part.shift) return document.createTextNode(piece);
    const span = el('span', 'px-line', piece);
    span.style.left = `${part.shift}px`;
    return span;
  }));
}

// root 안에서 글자만 든 칸을 모두 찾아 맞춰요 (꾸미기 모드에서는 쉬어요)
function snapInside(root) {
  if (editing || !root.isConnected) return;
  const boxes = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.data.trim()) continue;
    const parent = node.parentElement;
    const box = parent.classList.contains('px-line') ? parent.parentElement : parent;
    if (!boxes.has(box) && onlyText(box) && !box.closest(SNAP_SKIP) && box.getClientRects().length) boxes.add(box);
  }
  boxes.forEach(snapLines);
}

// 글이 바뀌면 그 자리만, 칸이 나타나거나 폭이 바뀌면 그 칸 전체를 다시 맞춰요
const snapMutations = new MutationObserver((records) => {
  const roots = new Set();
  records.forEach((r) => roots.add(r.type === 'characterData' ? r.target.parentElement : r.target));
  roots.forEach((root) => {
    if (!root || root === document.body || [...roots].some((other) => other !== root && other?.contains(root))) return;
    snapInside(root);
  });
  snapMutations.takeRecords();  // 방금 우리가 옮긴 것은 다시 세지 않아요
});

function snapAll() {
  snapInside(document.body);
  snapMutations.takeRecords();
}

if (window.ResizeObserver) {
  const snapSizes = new ResizeObserver((entries) => {
    entries.forEach((entry) => snapInside(entry.target));
    snapMutations.takeRecords();
  });
  document.querySelectorAll('.page, .side, .side-banners, .side-stack, .intro, dialog').forEach((box) => snapSizes.observe(box));
}
snapMutations.observe(document.body, { childList: true, characterData: true, subtree: true });

let snapTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(snapTimer);
  snapTimer = setTimeout(snapAll, 200);
});
document.fonts?.addEventListener('loadingdone', snapAll);

init();
