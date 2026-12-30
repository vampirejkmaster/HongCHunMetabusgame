// 관리자 페이지: 비밀번호를 넣으면 접속자 기록을 보여 준다. 이 화면 자체에는 아무 기록도 들어 있지 않다
// 비밀번호는 Cloudflare 의 비밀 값 ADMIN_PASSWORD (12자 이상). 저장소에는 적지 않는다
export const GAME = 'https://vampirejkmaster.github.io/HongCHunMetabusgame/';
export const PASS_MIN = 12;
const MAX_FAILS = 10, LOCK_MS = 600000;

const digest = (s) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
// 0 맞음 · 401 틀림 · 429 너무 많이 틀림 · 503 비밀번호를 아직 안 정했거나 너무 짧음
// 틀린 횟수는 기록 저장소 한 곳(kv 의 f:<who>)에서 센다. 서버가 여러 대로 나뉘어도 제한이 풀리지 않는다. who 는 인터넷 주소를 알아볼 수 없게 바꾼 값
export async function checkPassword(kv, given, real, who, now) {
  if (typeof real !== 'string' || real.length < PASS_MIN) return 503;
  for (const [k, f] of [...kv.list({ prefix: 'f:' })]) if (now - f.at > LOCK_MS) kv.delete(k);
  const key = 'f:' + who, n = kv.get(key)?.n ?? 0;
  if (n >= MAX_FAILS) return 429;
  kv.put(key, { n: n + 1, at: now });      // 견주기 전에 먼저 센다. 한꺼번에 여러 번 보내도 제한을 넘지 못한다
  const [a, b] = (await Promise.all([digest(String(given ?? '')), digest(real)])).map((x) => new Uint8Array(x));
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];      // 걸린 시간으로 짐작하지 못하게 끝까지 견준다
  if (diff) return 401;
  kv.delete(key); return 0;
}

export function adminPage() {
  const nonce = crypto.randomUUID();
  return new Response(HTML.replaceAll('NONCE', nonce), { headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  } });
}

const HTML = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>홍천 한 달 살이 접속 기록</title>
<style nonce="NONCE">
*{box-sizing:border-box}body{margin:0;background:#f3efe2;color:#2f2a20;font:16px/1.5 system-ui,"Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums}
main{max-width:720px;margin:0 auto;padding:20px 16px 48px}h1{font-size:21px;margin:0 0 16px}h2{font-size:17px;margin:28px 0 8px}
.hidden{display:none!important}label{display:block;font-weight:700;margin-bottom:6px}input,button{font:inherit;min-height:46px;border-radius:12px;padding:8px 14px}
input{width:100%;border:2px solid #a98d62;background:#fff}button{border:0;background:#3f7f3a;color:#fff;font-weight:700;cursor:pointer}form button{width:100%;margin-top:10px}
:is(button,input,select,a):focus-visible{outline:3px solid #2f7d8a;outline-offset:2px}#msg:empty{margin:0}#msg{color:#a32e26;font-weight:700}
.big{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.big div{background:#fffaf0;border-radius:14px;padding:12px 8px;text-align:center}.big b{display:block;font-size:28px;line-height:1.2}.big span{font-size:14px;color:#5e5847}
.wide{overflow-x:auto;background:#fffaf0;border-radius:14px}table{width:100%;border-collapse:collapse;font-size:15px}th,td{padding:9px 8px;text-align:right;white-space:nowrap;border-bottom:1px solid #e6dfcc}th{font-size:13px;color:#5e5847}th:first-child,td:first-child{text-align:left}
select{font:inherit;min-height:46px;border-radius:12px;border:2px solid #a98d62;background:#fff;padding:8px 10px}td.zero{color:#6f6858}td button{min-height:36px;padding:4px 10px;background:#e8e1cc;color:#2f2a20}td button[aria-pressed=true]{background:#2f7d8a;color:#fff}small,.note{font-size:14px;color:#5e5847}.top{display:flex;justify-content:space-between;align-items:center;gap:8px}.top h1{margin:0}a{color:#1f5f6a}
</style></head><body><main>
<form id="login"><h1>홍천 한 달 살이 접속 기록</h1><label for="pw">관리자 비밀번호</label><input id="pw" type="password" autocomplete="current-password" required><button>열기</button></form>
<p id="msg" role="status"></p>
<section id="view" class="hidden"><div class="top"><h1>접속 기록</h1><button type="button" id="again">새로고침</button></div>
<p class="note" id="when"></p><div class="big"><div><b id="v"></b><span>오늘 접속</span></div><div><b id="n"></b><span>오늘 처음 온</span></div><div><b id="t"></b><span>총 접속자</span></div></div>
<h2>지금 접속 <span id="nowsum"></span></h2><div class="wide"><table><thead><tr><th>곳</th><th>사람</th></tr></thead><tbody id="now"></tbody></table></div><p class="note" id="nowmsg"></p>
<h2>자주 하는 작업</h2><label for="actday">날짜</label><select id="actday"></select><p class="note" id="actmsg"></p><div class="wide" id="actbox"><table><thead><tr><th>작업</th><th>횟수</th><th>기기 수</th></tr></thead><tbody id="acts"></tbody></table></div>
<h2>처음 온 사람은 어디까지 했나</h2><div class="wide"><table><thead><tr><th>단계</th><th>수</th><th>비율</th></tr></thead><tbody id="steps"></tbody></table></div>
<h2>날짜별 기록</h2><p class="note">날짜를 누르면 그날의 접속 로그가 아래에 나와요. 시작, 끝, 판매는 그날 처음 온 사람이 지금까지 한 것이에요.</p><div class="wide"><table><thead><tr><th>날짜</th><th>접속</th><th>처음</th><th>시작</th><th>끝</th><th>판매</th></tr></thead><tbody id="days"></tbody></table></div>
<h2 id="logh"></h2><div class="wide"><table><thead><tr><th>시각</th><th>기기</th><th>구분</th></tr></thead><tbody id="log"></tbody></table></div>
<h2>내 기기 빼기</h2><p>내가 쓰는 휴대폰과 PC에서 한 번씩 누르면 그 기기는 더 세지 않아요. <a href="${GAME}?nocount=1" target="_blank" rel="noopener">이 기기 빼기</a> · <a href="${GAME}?nocount=0" target="_blank" rel="noopener">다시 세기</a></p>
<p class="note">사람이 아니라 기기(브라우저) 수예요. 같은 기기는 하루에 한 번만 세고, 로그는 90일 동안 보관해요. 날짜는 한국 시간이에요. 작업은 날짜별 합계만 있고 누가 했는지는 저장하지 않아요.</p></section>
</main><script nonce="NONCE">
const $ = (id) => document.getElementById(id); let pw = '', day = '';
const row = (cells) => { const r = document.createElement('tr'); for (const c of cells) { const d = document.createElement('td'); d.append(c); r.append(d); } return r; };
const SAY = { 401: '비밀번호가 맞지 않아요.', 429: '여러 번 틀렸어요. 10분 뒤에 다시 해 주세요.', 503: '비밀번호가 아직 정해지지 않았거나 12자보다 짧아요. 클라우드플레어에서 ADMIN_PASSWORD 를 넣어 주세요.' };
const PLACES = [['v-duchon', '두촌면'], ['v-hwachon', '화촌면'], ['v-nam', '남면'], ['other', '다른 면'], ['hongcheon', '홍천읍·군청'], ['market', '장터'], ['fishing', '강 낚시터'], ['festival', '꽁꽁축제'], ['farm', '내 농장'], ['nine', '홍천 9경'], ['etc', '그 밖']];
const ACTS = { plant: '심기', water: '물 주기', compost: '퇴비 뿌리기', mulch: '멀칭 (고치기 포함)', harvest: '수확', weed: '잡초 뽑기', list: '시장에 내놓기', river: '강에서 물고기 잡기', ice: '꽁꽁축제에서 물고기 잡기', land: '밭 사기', nine: '9경 구경', rest: '쉬는 의자', hi: '인사 (표정)', chief: '이장과 이야기', bus: '버스 타기', invite: '친구 초대 (주소 복사)' };
function showNow(now) {
  $('nowsum').textContent = now.sum + '명';
  $('now').replaceChildren(...PLACES.filter(([k]) => now.at[k] || (k !== 'other' && k !== 'etc')).map(([k, s]) => { const n = now.at[k] ?? 0, r = row([s, String(n)]); if (!n) r.lastChild.className = 'zero'; return r; }));
  $('nowmsg').textContent = (now.miss ? '⚠️ ' + now.miss + '곳은 대답이 없어 빠졌어요. 새로고침해 주세요. ' : '') + '새로고침을 누른 때의 수예요. 갑자기 끊긴 사람은 3분까지 남아 보일 수 있어요. 첫 화면만 열어 둔 사람은 세지 않아요.';
}
function showActs(d) {
  const opts = [...new Set([d.today.day, d.logDay, ...d.days.map((x) => x.day)])].sort().reverse(), on = !!d.actStart && d.logDay >= d.actStart;
  $('actday').replaceChildren(...opts.map((x) => { const o = document.createElement('option'); o.value = x; o.textContent = x + (d.actStart && x >= d.actStart ? '' : ' (기록 시작 전)'); o.selected = x === d.logDay; return o; }));
  $('actbox').classList.toggle('hidden', !on);
  $('actmsg').textContent = on ? d.actStart + '부터 기록. 5분쯤 모아서 보내기 때문에 조금 늦게 나와요. 기기 수는 그 작업을 한 번이라도 한 휴대폰·PC의 수예요.' : '이날은 작업 기록을 시작하기 전이에요. 0번이라는 뜻이 아니에요.';
  $('acts').replaceChildren(...Object.entries(ACTS).map(([k, s]) => [s, ...(d.acts[k] ?? [0, 0])]).sort((a, b) => b[1] - a[1] || b[2] - a[2]).map(([s, n, dev]) => { const r = row([s, n.toLocaleString('ko-KR'), dev.toLocaleString('ko-KR')]); if (!n) for (const c of r.children) c.className = 'zero'; return r; }));
}
async function load() {
  $('msg').textContent = '불러오는 중…';
  let r; try { r = await fetch('/admin/data', { method: 'POST', body: JSON.stringify({ pw, day }) }); } catch { $('msg').textContent = '서버에 연결하지 못했어요. 인터넷을 확인해 주세요.'; return; }
  if (!r.ok) { $('msg').textContent = SAY[r.status] ?? '기록을 불러오지 못했어요. 잠시 뒤에 다시 해 주세요.'; return; }
  const d = await r.json(); $('msg').textContent = ''; $('login').classList.add('hidden'); $('view').classList.remove('hidden');
  $('when').textContent = d.today.day + ' · ' + new Date().toLocaleTimeString('ko-KR') + ' 기준' + (d.days.length ? ' · ' + d.days.at(-1).day + '부터 기록' : '');
  $('v').textContent = d.today.v; $('n').textContent = d.today.n; $('t').textContent = d.total;
  showNow(d.now); showActs(d);
  const sum = (k) => d.days.reduce((s, x) => s + x[k], 0), all = sum('n');
  $('steps').replaceChildren(...[['첫 화면을 열었어요', 'n'], ['튜토리얼을 시작했어요', 'quest'], ['튜토리얼을 끝냈어요', 'done'], ['첫 판매를 했어요', 'sale']].map(([s, k]) => row([s, String(sum(k)), all ? Math.round(sum(k) / all * 100) + '%' : '-'])));
  $('days').replaceChildren(...d.days.map((x) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.day; b.setAttribute('aria-pressed', x.day === d.logDay); b.onclick = () => { day = x.day; load(); }; return row([b, ...['v', 'n', 'quest', 'done', 'sale'].map((k) => String(x[k]))]); }));
  $('logh').textContent = d.logDay + ' 접속 로그';
  $('log').replaceChildren(...(d.log.length ? d.log.map((x) => row([new Date(x.t).toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul' }), x.dev, x.fresh ? '처음' : '다시'])) : [row(['아직 접속이 없어요', '', ''])]));
}
$('login').addEventListener('submit', (e) => { e.preventDefault(); pw = $('pw').value; load(); }); $('again').onclick = load; $('actday').onchange = () => { day = $('actday').value; load(); };
</script></body></html>`;
