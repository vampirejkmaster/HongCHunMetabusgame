// 로컬 서버: cd server && npx wrangler dev --port 8787   그리고  npm i ws && node server/test/land-e2e.mjs
// 부동산 게시판: 내놓기 → 다른 사람이 보고 사기 → 판 사람에게 우편 (장이 닫혀 있어도 돼요)
import WebSocket from 'ws';
const O = { headers: { Origin: 'http://localhost:8080' } };
const open = (id, room = 'duchon') => new Promise((res, rej) => { const w = new WebSocket(`ws://localhost:8787/room/${room}?id=${id}`, O); w.log = []; w.on('message', (m) => { const s = String(m); if (s !== 'pong') w.log.push(JSON.parse(s)); }); w.on('open', () => res(w)); w.on('error', rej); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const send = async (w, o) => { w.send(JSON.stringify(o)); await sleep(350); };
let ok = true; const check = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) ok = false; };
const u = Math.random().toString(36).slice(2, 8);
const a = await open('ldseller0' + u), b = await open('ldbuyer00' + u);
await sleep(200);
// u: 2 = 게임이 보내는 새 횟수제(LAND_UNIT). 없으면 서버가 옛 점수로 보고 hv 를 바꾼다
await send(a, { t: 'mk-land-list', rid: 'ld' + u + '1', price: 40, lv: 1, hv: 3, u: 2 });
check(a.log.some((m) => m.t === 'mk-res' && m.ok), 'seller listed a plot');
check(b.log.some((m) => m.t === 'mk-changed'), 'buyer told the board changed');
await send(b, { t: 'mk-get' });
const l = b.log.findLast((m) => m.t === 'mk-list').lands.find((x) => !x.mine && x.price === 40);
check(!!l && l.lv === 1, 'buyer sees the plot with its grade');
await send(a, { t: 'mk-land-list', rid: 'ld' + u + '1', price: 40, lv: 1, hv: 3, u: 2 });
await send(b, { t: 'mk-get' });
check(b.log.findLast((m) => m.t === 'mk-list').lands.filter((x) => x.price === 40).length === 1, 'same rid not listed twice');
await send(b, { t: 'mk-land-buy', rid: 'ld' + u + '2', lid: l.lid });
const res = b.log.findLast((m) => m.t === 'mk-res');
check(res.ok && res.land.lv === 1 && res.land.hv === 3 && res.cost === 40, 'buyer got the plot with its grade for 40P');
check(a.log.some((m) => m.t === 'mk-mail' && m.mail[0].pts === 40), 'seller got mail live');
await send(b, { t: 'mk-land-buy', rid: 'ld' + u + '3', lid: l.lid });
check(!b.log.findLast((m) => m.t === 'mk-res').ok, 'sold plot cannot be bought twice');
await send(a, { t: 'mk-land-list', rid: 'ld' + u + '4', price: 10000, lv: 0, hv: 0, u: 2 });
check(!a.log.findLast((m) => m.t === 'mk-res').ok, 'a plot over 9,999P is refused');
await send(a, { t: 'mk-land-list', rid: 'ld' + u + '5', price: 9999, lv: 0, hv: 0, u: 2 });
check(a.log.findLast((m) => m.t === 'mk-res').ok, 'a plot for 9,999P is accepted');
process.exit(ok ? 0 : 1);
