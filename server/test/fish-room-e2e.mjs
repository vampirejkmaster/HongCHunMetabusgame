// 낚시터 방(fishing·festival)에서 서로 보이는지. 서버를 띄운 뒤: npx wrangler dev --config server/wrangler.toml --port 8787 → node server/test/fish-room-e2e.mjs
import WebSocket from 'ws';
const O = { headers: { Origin: 'http://localhost:8080' } };
const open = (room, id) => new Promise((res, rej) => { const w = new WebSocket(`ws://localhost:8787/room/${room}?id=${id}`, O); w.log = []; w.on('message', (m) => { const s = String(m); if (s !== 'pong') w.log.push(JSON.parse(s)); }); w.on('open', () => res(w)); w.on('error', rej); w.on('unexpected-response', (q, r) => rej(new Error('http ' + r.statusCode))); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = true; const check = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) ok = false; };
for (const [room, x] of [['fishing', 1200], ['festival', 1600]]) {
  const a = await open(room, 'aaaaaaaa' + room.length), b = await open(room, 'bbbbbbbb' + room.length), c = await open(room === 'fishing' ? 'festival' : 'fishing', 'cccccccc' + room.length);
  a.send(JSON.stringify({ t: 'pos', x, z: 5, ry: 0 })); b.send(JSON.stringify({ t: 'pos', x: x + 1, z: 5, ry: 0 })); c.send(JSON.stringify({ t: 'pos', x, z: 5, ry: 0 }));
  await sleep(400);
  check(b.log.some((m) => m.t === 'join' || (m.t === 'hello' && m.players.length)), room + ': B sees A');
  check(a.log.some((m) => m.t === 'join'), room + ': A sees B');
  check(!a.log.concat(b.log).some((m) => m.t === 'join' && m.p.x === x && m.p.id === c.log[0].you), room + ': other room hidden');
  [a, b, c].forEach((w) => w.close());
}
process.exit(ok ? 0 : 1);
