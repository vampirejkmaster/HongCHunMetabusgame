// 관리자 화면의 "지금 접속"과 "자주 하는 작업". 시험용 비밀번호로 로컬 서버를 띄운 뒤 같은 값을 주고 돌린다(진짜 비밀번호는 쓰지 않는다):
//   cd server && npx wrangler dev --port 8787 --var ADMIN_PASSWORD:$PW --var STATS_ORIGIN:http://localhost:8080 --var MAX_PER_IP:50
//   ADMIN_PW=$PW node server/test/activity-e2e.mjs
import assert from 'node:assert/strict';
const HOST = process.env.HOST ?? 'localhost:8787', headers = { Origin: 'http://localhost:8080' }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const open = (room, id, q = '', h = headers) => new Promise((res, rej) => { const w = new WebSocket(`ws://${HOST}/room/${room}?id=${id}${q}`, { headers: h }); w.log = []; w.onmessage = (e) => w.log.push(e.data); w.onopen = () => res(w); w.onerror = () => rej(new Error('연결 실패 ' + room)); });
const pos = (w, x = 0) => w.send(JSON.stringify({ t: 'pos', x, z: 0, ry: 0 }));
const admin = async (pw = process.env.ADMIN_PW) => { const r = await fetch(`http://${HOST}/admin/data`, { method: 'POST', body: JSON.stringify({ pw }) }); return r.ok ? r.json() : r.status; };
const post = (o, h = headers) => fetch(`http://${HOST}/visit`, { method: 'POST', headers: h, body: JSON.stringify(o) }).then((r) => r.status);
const now = async (at, msg) => { await sleep(300); const n = (await admin()).now; assert.deepEqual([n.at, n.miss], [at, 0], msg); assert.equal(n.sum, Object.values(at).reduce((a, b) => a + b, 0), msg); };

await now({}, '시작할 때 아무도 없다 (다른 창이 붙어 있으면 닫고 다시)');
let a = await open('v-nam', 'useraaaa1'); pos(a); await now({ 'v-nam': 1 }, '남면에 한 명');
const led = await open('market', 'useraaaa1', '&led=1'); await now({ 'v-nam': 1 }, '장부 전용 연결은 세지 않는다');
let f = await open('solo', 'useraaaa1', '&at=farm'); await now({ farm: 1 }, '옛 연결이 남아 있어도 한 사람은 한 번, 나중에 들어온 곳'); a.close(); await now({ farm: 1 }, '농장만');
const f2 = await open('solo', 'useraaaa1', '&at=nine'); await now({ nine: 1 }, '9경으로 옮김');
a = await open('v-nam', 'useraaaa1'); pos(a); f2.close(); await now({ 'v-nam': 1 }, '농장에서 마을로');
const b = await open('market', 'userbbbb2'); pos(b, 2900); const c = await open('market', 'usercccc3'); pos(c, 1900); const d = await open('v-seo', 'userdddd4'); pos(d); const e = await open('fishing', 'usereeee5'); pos(e);
await now({ 'v-nam': 1, hongcheon: 1, market: 1, other: 1, fishing: 1 }, '민원실은 홍천읍, 닫힌 면은 다른 면');
const mine = await open('v-nam', 'userffff6', '&nc=1'); pos(mine); const pre = await open('v-nam', 'usergggg7', '', { Origin: 'http://127.0.0.1:8080' }); pos(pre); await now({ 'v-nam': 1, hongcheon: 1, market: 1, other: 1, fishing: 1 }, '제작자 기기와 진짜 게임 주소가 아닌 것은 뺀다');
const s1 = await open('solo', 'userhhhh8', '&at=farm'); s1.send(JSON.stringify({ t: 'pos', x: 1, z: 1, ry: 0 })); s1.send(JSON.stringify({ t: 'mk-get' })); s1.send('ping'); await sleep(300); assert.deepEqual(s1.log.map((m) => (m === 'pong' ? m : JSON.parse(m).t)), ['hello', 'pong'], '혼자 있는 곳의 연결은 ping 에만 답한다');
for (const w of [a, b, c, d, e, led, mine, pre, s1]) w.close(); await now({}, '모두 나감');

assert.equal(await admin('틀린-비밀번호-0000'), 401); const was = await admin();
assert.equal(await post({ id: 'useraaaa1', ev: 'open' }), 204); assert.equal(await post({ acts: { water: [5, 1], plant: [1, 1], '<b>': [1, 1] } }), 204); assert.equal(await post({ acts: { water: [2, 0] } }), 204);
assert.equal(await post({ acts: { water: [2, 0] } }, { Origin: 'https://example.com' }), 403); assert.equal(await post({ acts: { water: [2, 0] } }, {}), 403); assert.equal(await post({ acts: { water: [2, 0] }, pad: 'x'.repeat(700) }), 400); assert.equal(await post({ acts: 3 }), 400);
const is = await admin(), diff = (k, i) => (is.acts[k]?.[i] ?? 0) - (was.acts[k]?.[i] ?? 0);
assert.deepEqual([diff('water', 0), diff('water', 1), diff('plant', 0), '<b>' in is.acts, is.actStart <= is.today.day && is.actStart !== ''], [7, 1, 1, false, true]);
console.log('지금 접속·자주 하는 작업 서버 시험 통과'); process.exit(0);
