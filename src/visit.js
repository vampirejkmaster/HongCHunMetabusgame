// 접속자 수 세기: 임의 아이디와 "무엇을 했는지" 한 낱말만 서버에 보낸다. 자주 하는 작업(visit.tally)은 아이디 없이 횟수만 모아 보낸다. 세는 규칙은 server/src/stats.js, 보는 곳은 서버의 /admin
// 주소 뒤에 ?nocount=1 을 붙여 열면 이 기기는 세지 않는다(제작자 기기). ?nocount=0 이면 다시 센다
const KEY = 'hc.nocount';
export const visitUrl = (server) => (server ? server.replace(/^ws/, 'http') + '/visit' : '');

export const uncounted = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };      // 저장 불가면 센다

// 작업을 할 때마다 보내지 않고 기기에서 모은다. '오늘 처음 한 작업'인지는 기기가 기억해서, 서버는 누구인지 몰라도 기기 수를 셀 수 있다
const ACTS_KEY = 'hc.acts', FLUSH_MS = 300000;
const kstDay = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);      // server/src/stats.js 와 같은 셈
export function createTally(send, store, today = kstDay) {
  let n = {};
  return {
    add(k) { n[k] = (n[k] ?? 0) + 1; },
    flush() {
      const keys = Object.keys(n); if (!keys.length) return;
      const day = today(), old = store.get(), did = old?.day === day && Array.isArray(old.did) ? old.did : [];
      if (!send({ acts: Object.fromEntries(keys.map((k) => [k, [n[k], did.includes(k) ? 0 : 1]])) })) return;      // 못 보냈으면 다음에 다시
      n = {}; store.put({ day, did: [...new Set([...did, ...keys])] });
    },
  };
}
function actStore() {
  let mem = null;      // 저장 불가면 켜 둔 동안만 기억한다
  return { get() { try { return JSON.parse(localStorage.getItem(ACTS_KEY)) ?? mem; } catch { return mem; } }, put(v) { mem = v; try { localStorage.setItem(ACTS_KEY, JSON.stringify(v)); } catch {} } };
}

export function createVisit(server, id) {
  const url = visitUrl(server), q = new URLSearchParams(location.search).get('nocount');
  try {
    if (q === '1') localStorage.setItem(KEY, '1'); else if (q === '0') localStorage.removeItem(KEY);
  } catch {}
  const off = uncounted();
  if (q === '1' || q === '0') alert(off ? '이 기기는 접속자 수에서 뺐어요.' : '이 기기를 다시 세요.');
  const sent = new Set(), post = (o) => { try { return navigator.sendBeacon(url, JSON.stringify(o)); } catch { return false; } };
  const tally = createTally(post, actStore()), on = !off && !!url;
  if (on) {
    setInterval(tally.flush, FLUSH_MS); addEventListener('pagehide', tally.flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) tally.flush(); });
  }
  // 못 보내도 게임에는 영향이 없다
  const visit = (ev) => { if (!on || sent.has(ev)) return; sent.add(ev); post({ id, ev }); };
  visit.tally = (k) => { if (on) tally.add(k); };      // k: server/src/stats.js 의 ACTS
  return visit;
}
