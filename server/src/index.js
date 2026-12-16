// 홍천 마을 "무전기 중계소": 같은 지역 방에 들어온 사람끼리 위치·이름만 전달한다. 서버에는 아무것도 저장하지 않는다.
import { DurableObject } from 'cloudflare:workers';
import { cleanName, autoName } from './names.js';

const ROOM_IDS = new Set(['duchon', 'hongcheon']);                  // 방 이름 (지역 id)
const MAX_PLAYERS = 8;                                             // 방 하나에 최대 8명
const ORIGINS = new Set([                                          // 이 게임 주소에서 온 접속만 받는다 (무료 한도를 남이 쓰지 못하게)
  'https://vampirejkmaster.github.io',
  'http://localhost:8080', 'http://127.0.0.1:8080',
]);
const MIN_POS_GAP_MS = 80;                                         // 위치 메시지 최소 간격
const LIMIT = 3000;                                                // 좌표 허용 범위

async function publicId(secret) {                                  // 비밀 아이디는 저장·전달하지 않고, 해시 앞부분만 "겉 아이디"로 쓴다
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('hc:' + secret));
  return [...new Uint8Array(buf)].slice(0, 6).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    const m = u.pathname.match(/^\/room\/([a-z]+)$/);
    if (!m) return new Response('hongcheon rooms ok', { status: 200 });
    if (!ROOM_IDS.has(m[1])) return new Response('no such room', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
    if (!ORIGINS.has(req.headers.get('Origin') || '')) return new Response('origin not allowed', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // 연결 유지용 ping 은 서버를 깨우지 않고 바로 답한다 (사용량 절약)
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(req) {
    const u = new URL(req.url);
    const secret = u.searchParams.get('id') || '';
    if (!/^[a-z0-9]{8,24}$/.test(secret)) return new Response('bad id', { status: 400 });
    const pid = await publicId(secret);
    const name = cleanName(u.searchParams.get('name') || '') || autoName(secret);

    // 같은 사람이 다시 들어오면(새로고침 등) 이전 연결을 닫는다
    for (const w of this.ctx.getWebSockets()) {
      const a = w.deserializeAttachment();
      if (a && a.pid === pid) { try { w.close(4000, 'replaced'); } catch {} }
    }
    const others = this.ctx.getWebSockets().filter((w) => (w.deserializeAttachment() || {}).pid !== pid);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    if (others.length >= MAX_PLAYERS) {
      server.send(JSON.stringify({ t: 'full' }));
      server.close(4001, 'full');
      return new Response(null, { status: 101, webSocket: client });
    }
    server.serializeAttachment({ pid, name, x: 0, z: 0, ry: 0, has: false, last: 0, lastHi: 0 });
    const players = others.map((w) => w.deserializeAttachment()).filter((a) => a && a.has)
      .map((a) => ({ id: a.pid, name: a.name, x: a.x, z: a.z, ry: a.ry }));
    server.send(JSON.stringify({ t: 'hello', you: pid, name, players }));
    return new Response(null, { status: 101, webSocket: client });
  }

  broadcast(from, obj) {
    const s = JSON.stringify(obj);
    for (const w of this.ctx.getWebSockets()) {
      if (w === from) continue;
      try { w.send(s); } catch {}
    }
  }

  webSocketMessage(ws, message) {
    if (typeof message !== 'string' || message.length > 200) return;
    let d; try { d = JSON.parse(message); } catch { return; }
    const a = ws.deserializeAttachment(); if (!a) return;
    const now = Date.now();
    if (d.t === 'pos') {
      if (now - a.last < MIN_POS_GAP_MS) return;
      const { x, z, ry } = d;
      if (![x, z, ry].every(Number.isFinite) || Math.abs(x) > LIMIT || Math.abs(z) > LIMIT) return;
      const first = !a.has;
      Object.assign(a, { x, z, ry, has: true, last: now });
      ws.serializeAttachment(a);
      this.broadcast(ws, first ? { t: 'join', p: { id: a.pid, name: a.name, x, z, ry } } : { t: 'pos', id: a.pid, x, z, ry });
    } else if (d.t === 'hi') {
      if (now - a.lastHi < 1000) return;
      a.lastHi = now; ws.serializeAttachment(a);
      this.broadcast(ws, { t: 'hi', id: a.pid });
    } else if (d.t === 'name') {
      const n = cleanName(d.name);
      if (!n) { ws.send(JSON.stringify({ t: 'badname' })); return; }
      a.name = n; ws.serializeAttachment(a);
      ws.send(JSON.stringify({ t: 'named', name: n }));
      this.broadcast(ws, { t: 'name', id: a.pid, name: n });
    }
  }

  leave(ws) {
    const a = ws.deserializeAttachment();
    if (a && a.has) this.broadcast(ws, { t: 'leave', id: a.pid });
  }
  webSocketClose(ws, code, reason) { this.leave(ws); try { ws.close(code, 'bye'); } catch {} }
  webSocketError(ws) { this.leave(ws); }
}
