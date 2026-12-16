// 군청 공지 게시판: 홍천군 홈페이지의 공지사항 목록을 읽기 전용으로 가져와 보여 준다.
// 외부 사이트 내용은 "글자 데이터"로만 쓴다(HTML을 그대로 화면에 꽂지 않고, 제목·날짜·주소만 뽑는다).
// 브라우저가 다른 사이트를 바로 읽는 건 보통 막혀(CORS) 있다. 막히면 중계 주소(relayUrl)를 쓰거나,
// 안내 문구와 "홈페이지에서 보기" 버튼으로 대신한다. 중계 만드는 법은 tools/notice-relay-worker.js 맨 위 설명 참고.
export const NOTICE_CONFIG = {
  site: 'https://www.hongcheon.go.kr',
  homeUrl: 'https://www.hongcheon.go.kr/www/index.do',
  listUrl: 'https://www.hongcheon.go.kr/www/selectBbsNttList.do?bbsNo=1&key=255',   // 소식·알림 > 공지사항
  relayUrl: '',        // 예: 'https://내-중계.workers.dev/?url=' (비워 두면 바로 시도)
  max: 10,
};

// 홍천군 홈페이지 주소만 허용한다 (다른 곳으로 가는 링크는 버림)
function safeLink(href) {
  try {
    const u = new URL(href, NOTICE_CONFIG.site + '/www/');
    return u.protocol === 'https:' && u.hostname === 'www.hongcheon.go.kr' ? u.href : null;
  } catch { return null; }
}

export function parseNotices(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const out = [], seen = new Set();
  for (const a of doc.querySelectorAll('a[href*="selectBbsNttView"]')) {
    const url = safeLink(a.getAttribute('href'));
    const title = (a.textContent || '').replace(/\s+/g, ' ').trim();
    if (!url || !title || seen.has(url)) continue;
    seen.add(url);
    const row = a.closest('tr, li');
    const m = row && /\d{4}[-.]\d{2}[-.]\d{2}/.exec(row.textContent);
    out.push({ title: title.slice(0, 120), url, date: m ? m[0] : '' });
    if (out.length >= NOTICE_CONFIG.max) break;
  }
  return out;
}

export async function fetchNotices() {
  const url = NOTICE_CONFIG.relayUrl ? NOTICE_CONFIG.relayUrl + encodeURIComponent(NOTICE_CONFIG.listUrl) : NOTICE_CONFIG.listUrl;
  const res = await fetch(url, { method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const list = parseNotices(await res.text());
  if (!list.length) throw new Error('목록을 찾지 못했어요');
  return list;
}

export function createNoticeUI(body) {
  let state = 'idle';   // idle | loading | ok | fail
  let list = [];
  function link(text, href, cls) {
    const a = document.createElement('a');
    a.textContent = text; a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.className = cls || '';
    return a;
  }
  function render() {
    body.replaceChildren();
    if (state === 'loading') { const p = document.createElement('p'); p.className = 'hint'; p.textContent = '⏳ 공지를 불러오는 중이에요…'; body.append(p); }
    if (state === 'ok') {
      const ul = document.createElement('div');
      list.forEach((n) => {
        const row = link('', n.url, 'nrow');
        const t = document.createElement('b'); t.textContent = n.title;
        const d = document.createElement('small'); d.textContent = n.date;
        row.append(t, d); ul.append(row);
      });
      body.append(ul);
    }
    if (state === 'fail') {
      const p = document.createElement('p'); p.className = 'hint';
      p.textContent = '📭 지금은 공지 목록을 바로 가져오지 못했어요. (웹 브라우저는 다른 사이트 글을 직접 읽는 것을 막는 경우가 많아요.) 아래 버튼으로 홈페이지에서 볼 수 있어요.';
      body.append(p);
    }
    const btns = document.createElement('div'); btns.className = 'btns';
    btns.append(link('📋 공지사항 전체 보기', NOTICE_CONFIG.listUrl, 'primary'), link('🏛️ 홍천군 홈페이지', NOTICE_CONFIG.homeUrl));
    body.append(btns);
    const src = document.createElement('p'); src.className = 'hint small';
    src.textContent = '출처: 홍천군 홈페이지(hongcheon.go.kr) 공지사항. 제목을 누르면 해당 글 페이지로 이동해요.';
    body.append(src);
  }
  async function load() {
    if (state === 'loading') return;
    state = 'loading'; render();
    try { list = await fetchNotices(); state = 'ok'; } catch { state = 'fail'; }
    render();
  }
  return { open() { render(); if (state !== 'ok') load(); }, reload: load };
}
