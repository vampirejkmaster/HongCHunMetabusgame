// 로컬 서버(npx wrangler dev --port 8787) 를 띄운 뒤: npm i ws && node server/test/farm-sit-e2e.mjs
// 이웃에게 밭 모습(farm)과 앉은 자세(s)가 전달되는지 본다.
import WebSocket from 'ws';
const URL = 'ws://localhost:8787/room/duchon';
const O = { headers: { Origin: 'http://localhost:8080' } };
const open = (id) => new Promise((res, rej) => { const w = new WebSocket(`${URL}?id=${id}`, O); w.log = []; w.on('message', (m) => { const s = String(m); if (s !== 'pong') w.log.push(JSON.parse(s)); }); w.on('open', () => res(w)); w.on('error', rej); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = true; const check = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) ok = false; };
const a = await open('farmtesta1'), b = await open('farmtestb2');
await sleep(200);
a.send(JSON.stringify({ t: 'farm', s: '0Y5aa0' })); await sleep(150);
b.send(JSON.stringify({ t: 'pos', x: 1, z: 1, ry: 0, s: 0 })); await sleep(150);
a.send(JSON.stringify({ t: 'pos', x: 2, z: 2, ry: 0, s: 1 })); await sleep(200);
const join = b.log.find((m) => m.t === 'join');
check(join && join.p.farm === '0Y5aa0' && join.p.s === 1, 'join carries stored farm look and sitting');
a.send(JSON.stringify({ t: 'farm', s: 'abcdef' })); await sleep(700);
check(b.log.some((m) => m.t === 'farm' && m.s === 'abcdef'), 'farm change relayed');
a.send(JSON.stringify({ t: 'farm', s: 'bad' })); await sleep(700);
check(!b.log.some((m) => m.t === 'farm' && m.s === 'bad'), 'wrong length refused');
a.send(JSON.stringify({ t: 'farm', s: '<b>xéz' })); await sleep(700);
check(!b.log.some((m) => m.t === 'farm' && m.s.includes('<')), 'odd characters refused');
a.send(JSON.stringify({ t: 'pos', x: 3, z: 3, ry: 0, s: 0 })); await sleep(200);
check(b.log.some((m) => m.t === 'pos' && m.x === 3 && m.s === 0), 'standing up relayed');
const late = await open('farmtestc3'); await sleep(200);
const pl = late.log[0].players.find((p) => p.farm === 'abcdef');
check(!!pl, 'late joiner gets farm look in hello');
process.exit(ok ? 0 : 1);
