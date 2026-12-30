// 홍천 마을 "무전기 중계소": 같은 지역 방에 들어온 사람끼리 위치·이름만 전달한다. 저장하는 것은 집터 번호(겉 아이디 → 자리, 마지막 접속 시각), 장터 장부, 접속자 기록(stats.js)이다.
import { DurableObject } from 'cloudflare:workers';
import { cleanName, autoName } from './names.js';
import { assignLot } from './lots.js';
import * as MK from './market.js';
import { pickChannel, inBazaar } from './channels.js';
import * as ST from './stats.js';
import { adminPage, checkPassword } from './admin.js';

const VILLAGES = ['duchon', 'hwachon', 'naechon', 'seoseok', 'yeonggwimi', 'nam', 'seo', 'bukbang', 'nae'];   // 면 id (src/regions.js)
// 방 이름: 면마다 마을 방 v-<면>, 모두 모이는 장터 market, 홍천읍·낚시터. 옛 이름 duchon 은 장터와 같은 저장소를 쓴다(장부를 옮기지 않으려고)
// solo: 내 농장·9경처럼 혼자 있는 곳. 아무것도 주고받지 않고 관리자 화면의 '지금 접속'에 세기만 한다
const ROOM_IDS = new Set(['duchon', 'market', 'hongcheon', 'fishing', 'festival', 'solo', ...VILLAGES.map((v) => 'v-' + v)]);
const STORE_OF = (room) => (room === 'market' ? 'duchon' : room);
const ORIGINS = new Set([                                          // 이 게임 주소에서 온 접속만 받는다 (무료 한도를 남이 쓰지 못하게)
  'https://vampirejkmaster.github.io',
  'http://localhost:8080', 'http://127.0.0.1:8080',
]);
const PREVIEW_RE = /^https:\/\/([a-z0-9-]+\.)?hongcheon-preview\.pages\.dev$/;   // PR 미리보기 주소(우리 Pages 프로젝트 이름으로 고정)
const MIN_POS_GAP_MS = 80;                                         // 위치 메시지 최소 간격
const LIMIT = 3000;                                                // 좌표 허용 범위
const MAX_PER_IP = 4;                                              // 한 인터넷 주소가 한 방에서 쓸 수 있는 자리
const IDLE_MS = 10000;                                             // 접속하고 이 시간 동안 위치를 안 보내면 자리를 비운다
const FARM_GAP_MS = 500;                                           // 밭 모습 메시지 최소 간격
const FARM_RE = /^[0-~]{6}$/;                                      // 밭 6칸 = 글자 6개
const NAME_GAP_MS = 2000;                                          // 이름 바꾸기 최소 간격
const ALIVE_MS = 150000;                                           // 이 시간 동안 ping 도 위치도 없으면 '지금 접속'에 세지 않는다 (화면을 끈 휴대폰, 끊긴 연결)
const MK_GAP_MS = 250;                                             // 장터 요청 최소 간격

async function publicId(secret, salt = 'hc:') {                                  // 비밀 아이디는 저장·전달하지 않고, 해시 앞부분만 "겉 아이디"로 쓴다
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + secret));
  return [...new Uint8Array(buf)].slice(0, 6).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const shortBody = async (req, max) => { const n = Number(req.headers.get('Content-Length')); return n > 0 && n <= max ? req.text() : ''; };      // 길이를 안 밝히거나 긴 것은 읽지 않는다
// 접속자 기록: 게임이 보내는 한 낱말({ id, ev }) 또는 모아 둔 작업 횟수({ acts }, 아이디 없음). 진짜 게임 주소에서 온 것만 센다 (시험용: --var STATS_ORIGIN:http://localhost:8080)
const counted = (req, env) => { const o = req.headers.get('Origin') || ''; return o === 'https://vampirejkmaster.github.io' || (!!o && o === env.STATS_ORIGIN); };
async function visit(req, env) {
  if (!counted(req, env)) return new Response('origin not allowed', { status: 403 });
  const text = await shortBody(req, 600);
  let d; try { d = JSON.parse(text); } catch { d = null; }
  if (d?.acts && typeof d.acts === 'object') { await statsRoom(env).acts(d.acts); return new Response(null, { status: 204 }); }
  if (!/^[a-z0-9]{8,24}$/.test(typeof d?.id === 'string' ? d.id : '') || typeof d.ev !== 'string') return new Response('bad visit', { status: 400 });
  await statsRoom(env).visit(await publicId(d.id, 'stats:'), d.ev);      // 게임 속 이웃에게 보이는 겉 아이디와 이어지지 않게 다른 번호를 쓴다
  return new Response(null, { status: 204 });
}
async function adminData(req, env) {
  const text = await shortBody(req, 1000);
  let d; try { d = JSON.parse(text); } catch { d = null; }
  const ip = req.headers.get('CF-Connecting-IP') || '', net = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;      // IPv6 는 한 집이 주소를 수없이 바꿀 수 있어 앞부분으로 묶는다
  const r = await statsRoom(env).admin(d?.pw, await publicId(net, 'ip:'), typeof d?.day === 'string' ? d.day : '');
  if (r.bad) return new Response(null, { status: r.bad });
  // 비밀번호가 맞을 때만 방마다 묻는다. 대답이 없는 방은 null 로 두어 화면에 알린다
  const stores = [...new Set([...ROOM_IDS].map(STORE_OF))];
  r.now = ST.countPlaces(await Promise.all(stores.map((s) => env.ROOMS.get(env.ROOMS.idFromName(s)).who().catch(() => null))));
  return Response.json(r, { headers: { 'Cache-Control': 'no-store' } });
}
const statsRoom = (env) => env.ROOMS.get(env.ROOMS.idFromName('stats'));      // 방 이름 목록에 없어 게임에서는 들어갈 수 없는 저장소

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/visit' && req.method === 'POST') return visit(req, env);
    if (u.pathname === '/admin' && req.method === 'GET') return adminPage();
    if (u.pathname === '/admin/data' && req.method === 'POST') return adminData(req, env);
    const m = u.pathname.match(/^\/room\/([a-z-]+)$/);
    if (!m) return new Response('hongcheon rooms ok', { status: 200 });
    if (!ROOM_IDS.has(m[1])) return new Response('no such room', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
    const origin = req.headers.get('Origin') || '';
    if (!ORIGINS.has(origin) && !PREVIEW_RE.test(origin)) return new Response('origin not allowed', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(STORE_OF(m[1]))).fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // 연결 유지용 ping 은 서버를 깨우지 않고 바로 답한다 (사용량 절약)
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  visit(dev, ev) { ST.record(this.ctx.storage.kv, dev, ev, Date.now()); }
  acts(acts) { ST.addActs(this.ctx.storage.kv, acts, Date.now()); }
  // 지금 이 방에 있는 사람 [겉 아이디, 곳, 들어온 때]. 관리자 화면을 열 때만 부르고, 겉 아이디는 겹친 사람을 빼는 데만 쓴다
  who() {
    const now = Date.now(), out = [];
    for (const w of this.ctx.getWebSockets()) {
      const a = w.deserializeAttachment();
      if (!a || a.gone || a.skip || w.readyState !== 1 || !(a.has || a.room === 'solo')) continue;
      if (now - Math.max(a.at, a.last, this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() ?? 0) > ALIVE_MS) continue;
      out.push([a.pid, ST.placeOf(a.room, a.x, a.solo), a.at]);
    }
    return out;
  }
  async admin(pw, who, day) {
    const kv = this.ctx.storage.kv, now = Date.now(), bad = await checkPassword(kv, pw, this.env.ADMIN_PASSWORD, who, now);
    return bad ? { bad } : ST.report(kv, now, day);
  }

  async fetch(req) {
    const u = new URL(req.url);
    const secret = u.searchParams.get('id') || '';
    if (!/^[a-z0-9]{8,24}$/.test(secret)) return new Response('bad id', { status: 400 });
    const pid = await publicId(secret);
    const name = cleanName(u.searchParams.get('name') || '') || autoName(secret);

    const who = u.searchParams.get('who') === 'woman' ? 'woman' : 'man';
    const rank = /^([0-9]|10)$/.test(u.searchParams.get('rank') || '') ? Number(u.searchParams.get('rank')) : 0;      // 농사 명칭 번호(0~10)만 받는다. 글자는 화면이 번호를 보고 쓴다

    const ip = req.headers.get('CF-Connecting-IP') || '';          // 연결 중에만 들고 있고 저장하지 않는다
    const now = Date.now();
    const others = [];
    for (const w of this.ctx.getWebSockets()) {
      const x = w.deserializeAttachment();
      if (!x || x.gone) continue;
      const replaced = x.pid === pid;                              // 같은 사람이 다시 들어옴(새로고침 등)
      if (!replaced && (x.has || x.led || now - x.at < IDLE_MS)) { others.push(x); continue; }
      // 내보낼 때 바로 'leave'를 알리고 표시해 둔다 (늦게 오는 종료 신호가 새 연결을 지우지 않게)
      this.leave(w);
      w.serializeAttachment({ ...x, gone: true, has: false });
      try { w.close(replaced ? 4000 : 4001, replaced ? 'replaced' : 'idle'); } catch {}
    }

    // 채널: 정원(10명)이 차지 않은 가장 앞 채널로. 지난번 채널에 자리가 있으면 그대로 돌려보낸다
    const counts = new Map();
    for (const x of others) if (!x.led) counts.set(x.ch, (counts.get(x.ch) || 0) + 1);
    const room = u.pathname.slice(6), led = room === 'solo' || u.searchParams.get('led') === '1';                 // 장부 전용 연결(부동산 게시판 등): 자리·채널을 차지하지 않고 위치도 안 보낸다
    const ch = led ? -1 : pickChannel(counts, u.searchParams.has('ch') ? Number(u.searchParams.get('ch')) : NaN);
    const full = !led && (ch === null || (ip && others.filter((x) => x.ip === ip && !x.led).length >= (Number(this.env.MAX_PER_IP) || MAX_PER_IP)));   // 시험용: --var MAX_PER_IP:50
    // 집터는 마을 방(v-<면>, 옛 duchon)에서만, 채널마다 따로 나눠 준다(채널당 10채). 동기 저장소(kv)라 정원 확인과 접속 수락 사이에 다른 접속이 끼어들지 않는다
    let lot = null;
    const village = room === 'duchon' || room.startsWith('v-');
    if (!full && !led && village && u.searchParams.get('nolot') !== '1') {
      const kv = this.ctx.storage.kv, pre = `lot:${ch}:`;
      const records = new Map([...kv.list({ prefix: pre })].map(([k, v]) => [k.slice(pre.length), v]));
      const prefer = u.searchParams.has('lot') ? Number(u.searchParams.get('lot')) : NaN;
      const r = assignLot(records, pid, prefer, now, new Set(others.filter((x) => x.ch === ch).map((x) => x.pid)));
      for (const id of r.evict) kv.delete(pre + id);
      lot = r.slot;
      if (lot !== null) kv.put(pre + pid, { slot: lot, seen: now });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    if (full) {
      server.serializeAttachment({ gone: true });
      server.send(JSON.stringify({ t: 'full' }));
      server.close(4001, 'full');
      return new Response(null, { status: 101, webSocket: client });
    }
    server.serializeAttachment({ skip: u.searchParams.get('nc') === '1' || !counted(req, this.env), solo: (u.searchParams.get('at') || '').slice(0, 8), room, led, pid, name, who, rank, lot, ch, x: 0, z: 0, ry: 0, has: false, last: 0, lastHi: 0, lastName: 0, ip, at: now });
    const players = others.filter((a) => a.has && a.ch === ch)
      .map((a) => ({ id: a.pid, name: a.name, who: a.who, rank: a.rank || 0, lot: a.lot, ch: a.ch, x: a.x, z: a.z, ry: a.ry, s: a.s || 0, farm: a.farm || '' }));
    server.send(JSON.stringify({ t: 'hello', you: pid, name, lot, ch, players }));
    return new Response(null, { status: 101, webSocket: client });
  }

  // from 이 보이는 사람에게만 보낸다: 같은 채널이거나, 둘 다 5일장 마당에 있을 때. from 이 null 이면 모두에게(장터 갱신 등)
  broadcast(from, obj) {
    const s = JSON.stringify(obj), fa = from ? from.deserializeAttachment() : null;
    for (const w of this.ctx.getWebSockets()) {
      if (w === from) continue;
      if (fa) { const b = w.deserializeAttachment(); if (!b || b.gone || !(b.ch === fa.ch || (inBazaar(fa.x) && inBazaar(b.x)))) continue; }
      try { w.send(s); } catch {}
    }
  }

  webSocketMessage(ws, message) {
    if (typeof message !== 'string' || message.length > MK.MSG_MAX) return;
    let d; try { d = JSON.parse(message); } catch { return; }
    const a = ws.deserializeAttachment(); if (!a || a.gone || a.room === 'solo') return;
    const now = Date.now();
    if (typeof d.t === 'string' && d.t.startsWith('mk-')) { this.market(ws, a, d, now); return; }
    if (d.t === 'pos') {
      if (now - a.last < MIN_POS_GAP_MS) return;
      const { x, z, ry } = d;
      if (![x, z, ry].every(Number.isFinite) || Math.abs(x) > LIMIT || Math.abs(z) > LIMIT) return;
      const first = !a.has, s = d.s ? 1 : 0;                       // s: 앉아 있는지
      const wasB = a.has && inBazaar(a.x), nowB = inBazaar(x);
      // 5일장 마당에 들어오고 나갈 때: 다른 채널 사람들을 서로 보이게/안 보이게 한다
      const foreign = !wasB && !nowB ? [] : this.ctx.getWebSockets().filter((w) => w !== ws).map((w) => [w, w.deserializeAttachment()]).filter(([, o]) => o && !o.gone && o.has && o.ch !== a.ch && inBazaar(o.x));
      const info = (o) => ({ id: o.pid, name: o.name, who: o.who, rank: o.rank || 0, lot: o.lot, ch: o.ch, x: o.x, z: o.z, ry: o.ry, s: o.s || 0, farm: o.farm || '' });
      Object.assign(a, { x, z, ry, s, has: true, last: now });
      ws.serializeAttachment(a);
      if (!wasB && nowB) for (const [w, o] of foreign) { ws.send(JSON.stringify({ t: 'join', p: info(o) })); if (!first) try { w.send(JSON.stringify({ t: 'join', p: info(a) })); } catch {} }
      if (wasB && !nowB) for (const [w, o] of foreign) { ws.send(JSON.stringify({ t: 'leave', id: o.pid })); try { w.send(JSON.stringify({ t: 'leave', id: a.pid })); } catch {} }
      this.broadcast(ws, first ? { t: 'join', p: info(a) } : { t: 'pos', id: a.pid, x, z, ry, s });
    } else if (d.t === 'farm') {
      // 내 밭 6칸의 모습: 칸마다 글자 하나(밭 단계 + 작물 크기). 다른 값은 버린다
      if (typeof d.s !== 'string' || !FARM_RE.test(d.s) || now - (a.lastFarm || 0) < FARM_GAP_MS) return;
      a.farm = d.s; a.lastFarm = now; ws.serializeAttachment(a);
      if (a.has) this.broadcast(ws, { t: 'farm', id: a.pid, s: d.s });
    } else if (d.t === 'hi') {
      if (now - a.lastHi < 1000) return;
      a.lastHi = now; ws.serializeAttachment(a);
      this.broadcast(ws, { t: 'hi', id: a.pid, e: [1, 2, 3].includes(d.e) ? d.e : 0 });   // e: 표정 번호 0~3
    } else if (d.t === 'name') {
      const n = cleanName(d.name);
      if (!n) { ws.send(JSON.stringify({ t: 'badname' })); return; }
      if (n !== a.name && now - a.lastName < NAME_GAP_MS) { ws.send(JSON.stringify({ t: 'slow', name: a.name })); return; }
      if (n === a.name) { ws.send(JSON.stringify({ t: 'named', name: n })); return; }
      a.lastName = now; a.name = n; ws.serializeAttachment(a);
      ws.send(JSON.stringify({ t: 'named', name: n }));
      this.broadcast(ws, { t: 'name', id: a.pid, name: n });
    }
  }

  // ---- 5일장 (장터 방 market, 옛 duchon 방에서만) ----
  sendTo(pid, obj) {
    const s = JSON.stringify(obj);
    for (const w of this.ctx.getWebSockets()) { const x = w.deserializeAttachment(); if (x && !x.gone && x.pid === pid) { try { w.send(s); } catch {} } }
  }
  market(ws, a, d, now) {
    if (a.room !== 'duchon' && a.room !== 'market') return;
    if (this.env.MARKET_ALWAYS_OPEN) MK.alwaysOpen();
    if (now - (a.lastMk || 0) < MK_GAP_MS) { if (typeof d.rid === 'string') ws.send(JSON.stringify({ t: 'mk-res', rid: d.rid, ok: false, retry: true, msg: '잠시 뒤에 다시 눌러 주세요' })); return; }
    a.lastMk = now; ws.serializeAttachment(a);
    const kv = this.ctx.storage.kv;
    this.sweep(now);
    if (d.t === 'mk-get') {
      if (Array.isArray(d.ack)) MK.ackMail(kv, a.pid, d.ack.slice(0, 8));
      const c = MK.marketClock(now);
      ws.send(JSON.stringify({ t: 'mk-list', sold: MK.soldToday(kv, a.pid, now), open: c.open, ms: c.ms, now, items: MK.listings(kv).map((l) => ({ lid: l.lid, seller: l.pid === a.pid ? '나' : l.seller, mine: l.pid === a.pid, venue: l.venue === 'general' ? 'general' : 'fair', id: l.crop, grade: l.grade, qty: l.qty, price: l.price })), mail: MK.mailOf(kv, a.pid).slice(0, 20), round: MK.fairRound(now), rent: MK.rentals(kv, MK.fairRound(now)).map((r) => ({ slot: r.slot, seller: r.pid === a.pid ? '나' : r.seller, mine: r.pid === a.pid, at: r.at })), complaints: MK.complaintsOf(kv, a.pid).slice(0, MK.MAX_COMPLAINTS).map((c) => ({ id: c.id, text: c.text, at: c.at, status: c.status })), lands: MK.lands(kv).map((l) => ({ lid: l.lid, seller: l.pid === a.pid ? '나' : l.seller, mine: l.pid === a.pid, price: l.price, lv: l.lv, hv: l.hv })) }));
      return;
    }
    const r = MK.handle(kv, a.pid, a.name, d, now);
    if (!r) return;
    ws.send(JSON.stringify({ t: 'mk-res', ...r.res }));
    for (const m of r.mails) this.sendTo(m.to, { t: 'mk-mail', mail: [m.mail] });
    if (r.res.ok) { this.broadcast(null, { t: 'mk-changed' }); this.arm(now); }
    if (Math.random() < 0.02) MK.purge(kv, now);
  }
  sweep(now) {
    const { out } = MK.merchantSweep(this.ctx.storage.kv, now);
    for (const m of out) this.sendTo(m.to, { t: 'mk-mail', mail: [m.mail] });
    if (out.length) this.broadcast(null, { t: 'mk-changed' });
  }
  arm(now) {   // 가상 상인이 다음에 사 갈 때 깨어나도록 알람을 맞춘다
    const next = MK.nextDue(this.ctx.storage.kv, now);
    if (next !== null) this.ctx.storage.setAlarm(next + 50);
  }
  alarm() { if (this.env.MARKET_ALWAYS_OPEN) MK.alwaysOpen(); const now = Date.now(); this.sweep(now); this.arm(now); }

  leave(ws) {
    const a = ws.deserializeAttachment();
    if (a && a.has) this.broadcast(ws, { t: 'leave', id: a.pid });
  }
  webSocketClose(ws, code, reason) { this.leave(ws); try { ws.close(code, 'bye'); } catch {} }
  webSocketError(ws) { this.leave(ws); }
}
