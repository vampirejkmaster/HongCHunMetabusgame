// 로컬 서버(cd server && npx wrangler dev --port 8787 --var MARKET_ALWAYS_OPEN:1) 를 띄운 뒤: node server/test/rooms-e2e.mjs
// 면마다 마을 방이 따로, 장터 방은 모두 함께, 장부 전용 연결은 자리를 안 차지하는지 본다
import WebSocket from 'ws';
const O = { headers: { Origin: 'http://localhost:8080' } };
const open = (room, id, q = '') => new Promise((res, rej) => { const w = new WebSocket(`ws://localhost:8787/room/${room}?id=${id}&name=${id}${q}`, O); w.log = []; w.on('message', (m) => { try { w.log.push(JSON.parse(m)); } catch {} }); w.on('open', () => setTimeout(() => res(w), 150)); w.on('error', rej); w.on('unexpected-response', (_, r) => rej(new Error('HTTP ' + r.statusCode))); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = true; const check = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) ok = false; };
const mv = (w, x, z) => w.send(JSON.stringify({ t: 'pos', x, z, ry: 0 }));

const a = await open('v-nam', 'aaaaaaaa01'), b = await open('v-seo', 'bbbbbbbb02'), c = await open('v-nam', 'cccccccc03');
check(Number.isInteger(a.log[0].lot) && Number.isInteger(b.log[0].lot), 'village rooms hand out lots');
mv(a, 1, 1); mv(b, 2, 2); await sleep(200); mv(c, 3, 3); await sleep(250);
check(c.log.some((m) => m.t === 'join' && m.p.x === 1), 'same 면 sees each other');
check(![a, c].some((w) => w.log.some((m) => (m.t === 'join' && m.p.x === 2) || (m.t === 'pos' && m.x === 2))), 'other 면 room is separate');
const lots = [a, c].map((w) => w.log[0].lot); check(lots[0] !== lots[1], 'lots differ inside one 면');

const m1 = await open('market', 'dddddddd04', '&nolot=1'), m2 = await open('market', 'eeeeeeee05', '&nolot=1');
check(m1.log[0].lot === null && m2.log[0].lot === null, 'market room hands out no lot');
mv(m1, 2000, 5); await sleep(200); mv(m2, 2001, 5); await sleep(250);
check(m2.log[0].players.length + m2.log.filter((m) => m.t === 'join').length >= 1, 'market users see each other');
m1.send(JSON.stringify({ t: 'mk-get', ack: [] })); await sleep(300);
check(m1.log.some((m) => m.t === 'mk-list'), 'market ledger answers in market room');
a.send(JSON.stringify({ t: 'mk-get', ack: [] })); await sleep(300);
check(!a.log.some((m) => m.t === 'mk-list'), 'village room has no ledger');

const l = await open('market', 'aaaaaaaa01', '&led=1'); l.send('ping');
l.send(JSON.stringify({ t: 'mk-get', ack: [] })); await sleep(300);
check(l.log.some((m) => m.t === 'mk-list'), 'ledger-only connection reads the market ledger');
check(!m1.log.some((m) => m.t === 'join' && m.p.id !== m2.log[0].you), 'ledger-only connection never appears as a player');
check(a.readyState === WebSocket.OPEN, 'ledger connection did not kick the village connection (same id, other room)');
try { await open('v-nowhere', 'ffffffff06'); check(false, 'unknown room refused'); } catch (e) { check(/404/.test(e.message), 'unknown room refused: ' + e.message); }
const old = await open('duchon', 'gggggggg07'); check(Number.isInteger(old.log[0].lot), 'old duchon room still hands out lots');
for (const w of [a, b, c, m1, m2, l, old]) w.close();
process.exit(ok ? 0 : 1);
