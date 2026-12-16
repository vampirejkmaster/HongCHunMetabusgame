// (선택) 공지 가져오기 중계: 웹 브라우저가 군청 사이트를 직접 못 읽을 때 쓰는 아주 작은 "우체부".
// Cloudflare Workers 에 이 파일을 올리고, 나온 주소를 src/notices.js 의 NOTICE_CONFIG.relayUrl 에
// 'https://내이름.workers.dev/?url=' 형태로 적으면 된다. 읽기 전용이며 홍천군 홈페이지 주소만 가져온다.
// 가져올 수 있는 사이트 (이 두 곳만): 홍천군 홈페이지, 홍천축제 사이트(홍천축제.kr)
const ALLOWED = new Set(['www.hongcheon.go.kr', 'xn--9y5b95fmvab9w.kr']);

export default {
  async fetch(request) {
    const target = new URL(request.url).searchParams.get('url') || '';
    let u;
    try { u = new URL(target); } catch { return new Response('bad url', { status: 400 }); }
    if (u.protocol !== 'https:' || !ALLOWED.has(u.hostname)) return new Response('not allowed', { status: 403 });
    const r = await fetch(u.href, { method: 'GET', headers: { 'User-Agent': 'notice-reader' } });
    return new Response(await r.text(), {
      status: r.status,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'max-age=300' },
    });
  },
};
