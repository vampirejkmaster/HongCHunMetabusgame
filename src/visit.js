// 접속자 수 세기: 임의 아이디와 "무엇을 했는지" 한 낱말만 서버에 보낸다. 세는 규칙은 server/src/stats.js, 보는 곳은 서버의 /admin
// 주소 뒤에 ?nocount=1 을 붙여 열면 이 기기는 세지 않는다(제작자 기기). ?nocount=0 이면 다시 센다
const KEY = 'hc.nocount';
export const visitUrl = (server) => (server ? server.replace(/^ws/, 'http') + '/visit' : '');

export function createVisit(server, id) {
  const url = visitUrl(server), q = new URLSearchParams(location.search).get('nocount'); let off = false;
  try {
    if (q === '1') localStorage.setItem(KEY, '1'); else if (q === '0') localStorage.removeItem(KEY);
    off = localStorage.getItem(KEY) === '1';
  } catch { /* 저장 불가면 센다 */ }
  if (q === '1' || q === '0') alert(off ? '이 기기는 접속자 수에서 뺐어요.' : '이 기기를 다시 세요.');
  const sent = new Set();
  // 못 보내도 게임에는 영향이 없다
  return (ev) => { if (off || !url || sent.has(ev)) return; sent.add(ev); try { navigator.sendBeacon(url, JSON.stringify({ id, ev })); } catch {} };
}
