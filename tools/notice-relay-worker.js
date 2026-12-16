// 게임용 작은 "우체부"(Cloudflare Workers). 두 가지 일을 한다. 둘 다 읽기 전용이다.
//  1) /?url=…        홍천군 홈페이지의 공지 목록 페이지를 대신 받아 온다 (브라우저가 직접 못 읽기 때문). 홍천군 주소만 허용.
//  2) /festivals     한국관광공사 TourAPI(공공데이터포털)에서 강원 행사 목록을 받아 "홍천 행사만" 골라 JSON으로 돌려준다.
//                    인증키는 Cloudflare에 비밀값으로 넣어 두고 저장소·게임 코드에는 절대 적지 않는다(아래 설명).
//
// [키 넣는 법] Cloudflare → 이 Worker → Settings → Variables and Secrets → Add →
//   Type: Secret, 이름: TOUR_API_KEY, 값: 공공데이터포털에서 받은 일반 인증키(Decoding 또는 Encoding 어느 쪽이든 됨) → Deploy
const ALLOWED = new Set(['www.hongcheon.go.kr']);
const API = 'https://apis.data.go.kr/B551011/KorService2/searchFestival2';
const ymd = (d) => d.toISOString().slice(0, 10).replace(/-/g, '');

function cors(body, status = 200, type = 'application/json; charset=utf-8', age = 300) {
  return new Response(body, { status, headers: { 'Content-Type': type, 'Access-Control-Allow-Origin': '*', 'Cache-Control': `max-age=${age}` } });
}

// TourAPI 응답에서 홍천 행사만 추려 간단한 모양으로 바꾼다 (전달받은 글은 데이터로만 다룬다)
export function pickHongcheon(json, today) {
  let items = json?.response?.body?.items?.item ?? [];
  if (!Array.isArray(items)) items = [items];
  return items
    .filter((it) => String(it.addr1 || '').includes('홍천'))                     // 주소에 '홍천'이 들어간 행사만
    .filter((it) => !it.eventenddate || String(it.eventenddate) >= today)         // 이미 끝난 행사는 제외
    .sort((a, b) => String(a.eventstartdate).localeCompare(String(b.eventstartdate)))
    .slice(0, 6)
    .map((it) => ({
      id: String(it.contentid || ''),
      title: String(it.title || '').slice(0, 80),
      place: String(it.addr1 || '').slice(0, 80),
      start: String(it.eventstartdate || ''),
      end: String(it.eventenddate || ''),
      img: String(it.firstimage || it.firstimage2 || ''),
    }));
}

async function festivals(env, debug) {
  if (!env.TOUR_API_KEY) return cors(JSON.stringify({ error: 'no key' }), 501, undefined, 60);
  const now = new Date(Date.now() + 9 * 3600 * 1000);                  // 한국 시간 기준 오늘
  const today = ymd(now);
  const since = ymd(new Date(now.getTime() - 120 * 86400 * 1000));     // 시작한 지 오래된 긴 행사도 잡도록 120일 전부터
  const raw = String(env.TOUR_API_KEY).trim();                          // 붙여 넣을 때 딸려 온 공백·줄바꿈 제거
  const key = raw.includes('%') ? raw : encodeURIComponent(raw);
  const url = `${API}?serviceKey=${key}&MobileOS=ETC&MobileApp=HongcheonGame&_type=json&numOfRows=200&pageNo=1&arrange=A&eventStartDate=${since}&areaCode=32`;
  const r = await fetch(url, { headers: { 'User-Agent': 'hongcheon-game' } });
  if (!r.ok) { const t = (await r.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200); return cors(JSON.stringify({ error: 'upstream ' + r.status, detail: t, keyInfo: { length: raw.length, percentEncoded: raw.includes('%'), hadOuterSpace: raw !== String(env.TOUR_API_KEY), nonAscii: /[^\x21-\x7e]/.test(raw) } }), 502, undefined, 10); }
  let json;
  try { json = await r.json(); } catch { return cors(JSON.stringify({ error: 'bad response' }), 502, undefined, 60); }
  if (debug) {                                                          // /festivals?debug=1 : 받은 응답이 어떻게 생겼는지 요약 (공개 정보만, 키는 없음)
    let all = json?.response?.body?.items?.item ?? [];
    if (!Array.isArray(all)) all = [all];
    const hc = all.filter((it) => String(it.addr1 || '').includes('홍천'));
    return cors(JSON.stringify({
      resultCode: json?.response?.header?.resultCode, resultMsg: json?.response?.header?.resultMsg,
      totalCount: json?.response?.body?.totalCount, received: all.length, hongcheonInReceived: hc.length,
      fields: all[0] ? Object.keys(all[0]) : [],
      sample: all.slice(0, 5).map((it) => ({ title: it.title, addr1: it.addr1, start: it.eventstartdate, end: it.eventenddate })),
      hongcheon: hc.slice(0, 5).map((it) => ({ title: it.title, addr1: it.addr1, start: it.eventstartdate, end: it.eventenddate })),
      today, since,
    }), 200, undefined, 10);
  }
  return cors(JSON.stringify({ source: '한국관광공사 TourAPI', items: pickHongcheon(json, today) }), 200, undefined, 3600);
}

export default {
  async fetch(request, env) {
    const reqUrl = new URL(request.url);
    if (reqUrl.pathname === '/festivals') return festivals(env, reqUrl.searchParams.get('debug') === '1');
    const target = reqUrl.searchParams.get('url') || '';
    let u;
    try { u = new URL(target); } catch { return cors('bad url', 400, 'text/plain'); }
    if (u.protocol !== 'https:' || !ALLOWED.has(u.hostname)) return cors('not allowed', 403, 'text/plain');
    const r = await fetch(u.href, { method: 'GET', headers: { 'User-Agent': 'notice-reader' } });
    return cors(await r.text(), r.status, 'text/html; charset=utf-8');
  },
};
