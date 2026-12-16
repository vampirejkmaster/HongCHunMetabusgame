// 군청 공지 게시판: 홍천군 홈페이지의 공지사항 목록을 읽기 전용으로 가져와 보여 준다.
// 외부 사이트 내용은 "글자 데이터"로만 쓴다(HTML을 그대로 화면에 꽂지 않고, 제목·날짜·주소만 뽑는다).
// 브라우저가 다른 사이트를 바로 읽는 건 보통 막혀(CORS) 있다. 막히면 중계 주소(relayUrl)를 쓰거나,
// 안내 문구와 "홈페이지에서 보기" 버튼으로 대신한다. 중계 만드는 법은 tools/notice-relay-worker.js 맨 위 설명 참고.
export const NOTICE_CONFIG = {
  site: 'https://www.hongcheon.go.kr',
  homeUrl: 'https://www.hongcheon.go.kr/www/index.do',
  listUrl: 'https://www.hongcheon.go.kr/www/selectBbsNttList.do?bbsNo=1&key=255',   // 소식·알림 > 공지사항
  relayUrl: 'https://plain-night-25f3.vampirejk1112.workers.dev/?url=',   // 내가 만든 중계 (가장 먼저 씀)
  fallbackRelay: 'https://api.allorigins.win/raw?url=',   // 바로 읽기가 막혔을 때 쓰는 무료 공개 중계. 보내는 건 공개된 공지 목록 주소뿐이고, 받은 글에서는 제목·날짜·홍천군 주소만 뽑아 써요
  timeoutMs: 6000,
  max: 10,
};

// 홍천군 홈페이지 주소만 허용한다 (다른 곳으로 가는 링크는 버림)
function safeLink(href) {
  try {
    const u = new URL(href, NOTICE_CONFIG.site + '/www/');
    return u.protocol === 'https:' && u.hostname === 'www.hongcheon.go.kr' ? u.href : null;
  } catch { return null; }
}

// 그림도 홍천군 홈페이지 주소(https)만 허용한다
function safeImg(src) {
  const u = src && safeLink(src);
  return u && /\.(jpe?g|png|gif|webp)(\?|$)/i.test(u) ? u : null;
}

export function parseNotices(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const out = [], seen = new Set();
  for (const a of doc.querySelectorAll('a[href*="selectBbsNttView"], a[href*="nttNo="]')) {
    const url = safeLink(a.getAttribute('href'));
    const title = (a.textContent || '').replace(/\s+/g, ' ').trim();
    if (!url || !title || seen.has(url)) continue;
    seen.add(url);
    const row = a.closest('tr, li');
    const m = row && /\d{4}[-.]\d{2}[-.]\d{2}/.exec(row.textContent);
    const im = row && row.querySelector('img');
    out.push({ title: title.slice(0, 120), url, date: m ? m[0] : '', img: im ? safeImg(im.getAttribute('src')) : null });
    if (out.length >= NOTICE_CONFIG.max) break;
  }
  return out;
}

// 홈페이지 첫 화면의 메인 팝업 그림(/DATA/popupZone/...)에서 축제·행사 포스터만 뽑는다.
// 그림 설명(alt)의 첫 줄이 제목, 다음 줄들이 날짜·장소다. 설명이나 파일 경로에 축제·행사 글자가 없는 팝업(사기 주의 안내 등)은 거른다.
// 홍천군 홈페이지 주소의 그림만 허용. 최대 4개.
const FEST = /축제|페스티벌|행사|박람회/;
export function parseFestivals(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const out = [], seen = new Set();
  for (const im of doc.querySelectorAll('img')) {
    const src = safeImg(im.getAttribute('src'));
    if (!src || seen.has(src)) continue;
    const lines = (im.getAttribute('alt') || '').split(/\r?\n/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (!lines.length || !FEST.test(lines.join(' '))) continue;
    const a = im.closest('a[href]');
    seen.add(src);
    out.push({
      title: lines[0].slice(0, 60),
      sub: lines.slice(1, 2).join(' · ').slice(0, 70),     // 예: 2027.1.8.금 ~ 1.24.일 · 홍천강변일원
      url: (a && safeLink(a.getAttribute('href'))) || NOTICE_CONFIG.homeUrl,
      img: src,
    });
    if (out.length >= 4) break;
  }
  return out;
}

// 같은 행사가 여러 장 뜨는 걸 한 장으로 합친다. 제목에서 공백·"제15회" 같은 회차를 빼고 비교하고, 날짜·장소(sub)가 있는 쪽을 남긴다.
export function dedupeFestivals(list) {
  const key = (t) => String(t || '').replace(/제\s*\d+\s*회/g, '').replace(/\s+/g, '').toLowerCase();
  const map = new Map();
  for (const it of list) {
    const k = key(it.title);
    const old = map.get(k);
    if (!old) map.set(k, it);
    else if ((it.sub || '').length > (old.sub || '').length) map.set(k, it);
  }
  return [...map.values()];
}

// 한국관광공사 TourAPI 행사(내 중계의 /festivals가 홍천 것만 골라 줌). 그림·링크는 관광공사 주소(https)만 허용.
function tourImg(src) {
  try {
    const u = new URL(String(src).replace(/^http:/, 'https:'));
    return u.protocol === 'https:' && /(^|\.)visitkorea\.or\.kr$/.test(u.hostname) ? u.href : null;
  } catch { return null; }
}
const dotted = (d) => (/^\d{8}$/.test(d) ? `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6, 8)}` : '');
export async function fetchTourFestivals() {
  if (!NOTICE_CONFIG.relayUrl) return [];
  const base = new URL(NOTICE_CONFIG.relayUrl).origin;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), NOTICE_CONFIG.timeoutMs);
  try {
    const res = await fetch(base + '/festivals', { credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl.signal });
    if (!res.ok) return [];
    const data = await res.json();
    return (Array.isArray(data.items) ? data.items : []).slice(0, 4).map((it) => {
      const period = [dotted(it.start), dotted(it.end)].filter(Boolean).join(' ~ ');
      const id = /^\d{1,12}$/.test(String(it.id)) ? it.id : '';
      return {
        title: String(it.title || '').slice(0, 60),
        sub: [period, String(it.place || '').replace(/^강원특별자치도\s*/, '')].filter(Boolean).join(' · ').slice(0, 80),
        url: id ? `https://korean.visitkorea.or.kr/kfes/detail/fstvlDetail.do?cmsCntntsId=${id}` : NOTICE_CONFIG.homeUrl,
        img: tourImg(it.img),
      };
    }).filter((x) => x.title);
  } catch { return []; } finally { clearTimeout(timer); }
}

async function getHtml(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), NOTICE_CONFIG.timeoutMs);   // 너무 오래 걸리면 포기
  try {
    const res = await fetch(url, { method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.text();
  } finally { clearTimeout(timer); }
}

// 순서: 내 중계(있으면) → 바로 읽기 → 공개 중계. 앞에서 목록을 얻으면 멈춘다.
// onFestivals(목록): 축제 그림 쪽지는 공지가 뜬 뒤 따로 가져와 위에 붙인다(공지를 기다리게 하지 않음).
export async function fetchNotices(onFestivals) {
  const enc = encodeURIComponent(NOTICE_CONFIG.listUrl);
  const tries = [];
  if (NOTICE_CONFIG.relayUrl) tries.push(['내 중계', NOTICE_CONFIG.relayUrl, true]);
  tries.push(['바로 읽기', '', false]);
  if (NOTICE_CONFIG.fallbackRelay) tries.push(['공개 중계', NOTICE_CONFIG.fallbackRelay, true]);
  const why = [];
  for (const [name, relay, wrap] of tries) {
    const via = (target) => (wrap ? relay + encodeURIComponent(target) : target);
    try {
      const list = parseNotices(await getHtml(via(NOTICE_CONFIG.listUrl)));
      if (!list.length) { why.push(`${name}: 목록 없음`); continue; }
      if (onFestivals) {
        // 행사: 관광공사 자료를 먼저, 없으면 홍천군 홈페이지 메인 팝업의 축제 포스터로
        fetchTourFestivals().then(async (f) => (f.length ? { list: f, from: 'tour' } : { list: parseFestivals(await getHtml(via(NOTICE_CONFIG.homeUrl))), from: 'home' })).then((r) => onFestivals(dedupeFestivals(r.list), r.from)).catch(() => {});
      }
      return list;
    } catch (e) { why.push(`${name}: ${e.name === 'AbortError' ? '시간 초과' : e.message === 'Failed to fetch' ? '막힘(CORS 등)' : e.message}`); }
  }
  const err = new Error('공지를 가져오지 못했어요'); err.why = why.join(' · ');
  throw err;
}

// 게시판 화면: 코르크 판 위에 공지를 포스트잇으로 붙여 보여 준다. 글자는 모두 textContent로만 넣는다(HTML로 해석하지 않음).
const NOTE_COLORS = ['#fff3a3', '#ffd1dc', '#c9e8ff', '#d4f0c0', '#ffe0b3'];
export function createNoticeUI(root, onClose) {
  const head = root.querySelector('.board-head b');
  const wall = root.querySelector('.board-wall');
  root.querySelector('.board-close').addEventListener('click', () => api.close());
  let state = 'idle', list = [], fest = [], festFrom = '', reason = '';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  function note(i, tilt) {
    const n = el('a', 'postit'); n.style.background = NOTE_COLORS[i % NOTE_COLORS.length]; n.style.setProperty('--tilt', `${tilt}deg`);
    n.target = '_blank'; n.rel = 'noopener noreferrer';
    n.append(el('i', 'pin'));
    return n;
  }
  function render() {
    wall.replaceChildren();
    if (state === 'loading') { const n = note(0, -1.5); n.removeAttribute('href'); n.append(el('b', '', '⏳ 공지를 붙이는 중…'), el('small', '', '홍천군 홈페이지에서 가져와요')); wall.append(n); }
    if (state === 'ok' && fest.length) {
      wall.append(el('div', 'board-label', '🎪 지역 축제·행사'));
      fest.forEach((it, i) => {
        const n = note(i + 1, [1.8, -1.6, 1.2, -2][i % 4]); n.href = it.url; n.classList.add('big');
        if (it.img) {
          const im = document.createElement('img');
          im.className = 'postit-img'; im.alt = ''; im.referrerPolicy = 'no-referrer'; im.src = it.img;
          im.addEventListener('error', () => im.remove());       // 그림이 안 불러와지면 글자 쪽지로
          n.append(im);
        }
        n.append(el('b', '', it.title));
        if (it.sub) n.append(el('small', '', it.sub));
        wall.append(n);
      });
      wall.append(el('div', 'board-label', '📋 공지사항'));
    }
    if (state === 'ok') list.forEach((it, i) => {
      const n = note(i, [-2.2, 1.6, -1, 2.4, -1.8, 1][i % 6]); n.href = it.url;
      if (it.img) {
        const im = document.createElement('img');
        im.className = 'postit-img'; im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.src = it.img;
        im.addEventListener('error', () => im.remove());     // 그림이 안 불러와지면 글자 쪽지로
        n.append(im);
      }
      n.append(el('b', '', it.title), el('small', '', it.date || '공지'));
      wall.append(n);
    });
    if (state === 'fail') {
      const n = note(2, -1.6); n.removeAttribute('href');
      n.append(el('b', '', '📭 공지를 가져오지 못했어요'), el('small', '', '인터넷이 막혔거나 홈페이지가 응답하지 않았어요. 아래 쪽지로 홈페이지에서 볼 수 있어요.' + (reason ? ` [${reason}]` : '')));
      wall.append(n);
      const r = el('a', 'postit retry', '🔄 다시 시도'); r.style.background = NOTE_COLORS[0]; r.style.setProperty('--tilt', '1.4deg'); r.append(el('i', 'pin'));
      r.addEventListener('click', (e) => { e.preventDefault(); load(); });
      wall.append(r);
    }
    // 항상 붙어 있는 안내 쪽지 (진짜 홈페이지 링크)
    const l1 = note(3, 1.2); l1.href = NOTICE_CONFIG.listUrl; l1.append(el('b', '', '📋 공지사항 전체 보기'), el('small', '', '홍천군 홈페이지에서 열기'));
    const l2 = note(4, -1.2); l2.href = NOTICE_CONFIG.homeUrl; l2.append(el('b', '', '🏛️ 홍천군 홈페이지'), el('small', '', '새 탭으로 열려요'));
    wall.append(l1, l2);
    const festSrc = !fest.length ? '' : festFrom === 'tour' ? ' · 행사 정보는 한국관광공사(TourAPI)' : ' · 행사 포스터는 홍천군 홈페이지';
    root.querySelector('.board-src').textContent = `출처: 홍천군 홈페이지 공지사항${festSrc} · 쪽지를 누르면 해당 글로 이동해요`;
  }
  async function load() {
    if (state === 'loading') return;
    state = 'loading'; render();
    try {
      list = await fetchNotices((f, from) => { if (state === 'ok' && f.length) { fest = f; festFrom = from || ''; render(); } });
      state = 'ok';
    } catch (e) { state = 'fail'; reason = e.why || ''; }
    render();
  }
  const api = {
    open() {
      root.classList.remove('hidden');
      requestAnimationFrame(() => root.classList.add('show'));   // 서서히 나타남
      head.textContent = '📋 군청 공지 게시판';
      if (state !== 'ok') load(); else render();
    },
    close() { root.classList.remove('show'); setTimeout(() => root.classList.add('hidden'), 220); onClose(); },
    get isOpen() { return !root.classList.contains('hidden'); },
  };
  return api;
}
