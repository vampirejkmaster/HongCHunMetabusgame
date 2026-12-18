// 로컬 서버: cd server && npx wrangler dev --port 8787 --var MARKET_ALWAYS_OPEN:1 --var MAX_PER_IP:50   그리고  npm i ws && node server/test/channel-e2e.mjs
// 채널: 10명씩 나뉘고 11번째는 2채널, 채널마다 집터 따로, 5일장 마당에서는 다른 채널 사람이 보인다
import WebSocket from 'ws';
const O = { headers: { Origin: 'http://localhost:8080' } };
const open = (id, extra = '') => new Promise((res, rej) => { const w = new WebSocket(`ws://localhost:8787/room/duchon?id=${id}${extra}`, O); w.log = []; w.on('message', (m) => { const s = String(m); if (s !== 'pong') w.log.push(JSON.parse(s)); }); w.on('open', () => setTimeout(() => res(w), 100)); w.on('error', rej); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pos = async (w, x, z) => { w.send(JSON.stringify({ t: 'pos', x, z, ry: 0 })); await sleep(180); };
let ok = true; const check = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) ok = false; };
const u = Math.random().toString(36).slice(2, 7);
const ch1 = []; for (let i = 0; i < 10; i++) { ch1.push(await open(`chan${u}a${i}`)); await sleep(30); }
check(ch1.every((w) => w.log[0].ch === 1), 'first 10 players are all in channel 1');
const lots = new Set(ch1.map((w) => w.log[0].lot));
check(lots.size === 10 && [...lots].every((n) => n >= 0 && n < 10), 'channel 1 has 10 different lots (0..9)');
const eleventh = await open(`chan${u}b0`); await sleep(100);
check(eleventh.log[0].ch === 2, '11th player goes to channel 2');
check(eleventh.log[0].lot >= 0 && eleventh.log[0].lot < 10, 'channel 2 has its own lots');
await pos(ch1[0], 5, 5);
check(!eleventh.log.some((m) => m.t === 'join' || m.t === 'pos'), 'channel 2 does not see channel 1 villagers');
await pos(eleventh, 6, 6);
check(!ch1[1].log.some((m) => m.t === 'join' && m.p.ch === 2), 'channel 1 does not see channel 2 villagers');
// 5일장 마당: 다른 채널끼리 만난다
await pos(ch1[0], 2000, 10); await pos(eleventh, 2001, 10);
check(ch1[0].log.some((m) => m.t === 'join' && m.p.ch === 2), 'bazaar: channel 1 sees channel 2 visitor');
check(eleventh.log.some((m) => m.t === 'join' && m.p.ch === 1 && m.p.x === 2000), 'bazaar: channel 2 sees channel 1 visitor');
await pos(ch1[0], 2002, 11);
check(eleventh.log.some((m) => m.t === 'pos' && m.x === 2002), 'bazaar: moves are relayed across channels');
check(ch1[2].log.some((m) => m.t === 'pos' && m.x === 2002), 'channel mates still get updates');
await pos(ch1[0], 5, 5);
check(eleventh.log.some((m) => m.t === 'leave' && m.id === ch1[0].log[0].you), 'leaving the bazaar removes the foreigner');
// 내 농장(x=2600)은 5일장이 아니다
await pos(ch1[0], 2000, 10);
await pos(ch1[0], 2600, 0);
check(eleventh.log.at(-1).t === 'leave' || eleventh.log.some((m) => m.t === 'leave' && m.id === ch1[0].log[0].you), 'my farm map is not shared');
// 지난번 채널로 돌아온다
const back = await open(`chan${u}b0`, '&ch=2'); await sleep(200);
check(back.log[0].ch === 2, 'returning player keeps channel 2');
// 한 명이 나가면 그 자리는 다시 1채널
ch1[9].close(); await sleep(300);
const again = await open(`chan${u}c0`, '&ch=1'); await sleep(200);
check(again.log[0].ch === 1, 'freed seat in channel 1 is reused');
console.log(ok ? 'ALL OK' : 'SOME FAILED'); process.exit(ok ? 0 : 1);
