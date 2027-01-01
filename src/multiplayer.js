// 친구와 만나기: 같은 지역 방에 들어온 사람의 캐릭터를 내 화면에 보여준다.
// 서버(server/)가 없거나 막혀 있어도 게임은 혼자 놀기로 그대로 동작한다.
// 보내는 것: 임의 아이디(브라우저에만 저장), 이름, 캐릭터(남녀), 농사 명칭 번호, 위치·방향뿐. 이메일·전화번호는 받지 않는다.
import * as THREE from 'three';
import { createFarmer } from './farmer.js';
import { cleanName, autoName, NAME_MAX } from './names.js';
import { getUserId } from './save.js';
import { whoOf } from './residence.js';
import { uncounted } from './visit.js';
import { TITLES, toneOf } from './growth-rules.js';

export const MP_CONFIG = {
  server: 'wss://hongcheon-rooms.vampirejk1112.workers.dev',   // server/wrangler.toml 의 name + 계정 주소. 비워 두면 혼자 놀기만.
};
// PR 미리보기 주소(*.hongcheon-preview.pages.dev)에서는 진짜 서버 대신 미리보기 전용 서버에 붙는다 (시험 데이터가 실제 데이터에 섞이지 않게)
export const PREVIEW_SERVER = 'wss://hongcheon-rooms-preview.vampirejk1112.workers.dev';
export const isPreviewHost = (h) => /^([a-z0-9-]+\.)?hongcheon-preview\.pages\.dev$/.test(h);
const SEND_MS = 120;            // 위치 보내는 간격
const PING_MS = 25000;
const MAX_TRIES = 6;
const SHIRTS = ['#d9774a', '#4f8fd9', '#9a6bd9', '#d9a84a', '#4fb59a', '#d96b8f', '#7a8a96', '#6bb34f'];

function store(key, val) {
  try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch {}
  return null;
}
const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// lot(): 내가 쓰던 집터 번호, onLot: 서버가 정해 준 번호, onHome/onHomeGone: 이웃 집 보이기·치우기
export function createMultiplayer({ scene, getGround, onStatus, onToast, lot, who, rank, onLot, onHome, onHomeGone, onFarm, onMarket, onOpen }) {
  // 내 신분증: 처음 접속할 때 한 번 만들어 브라우저에 저장한다
  const id = getUserId();
  let name = cleanName(store('hc.name') || '') || autoName(id);

  // 테스트용: ?mp=ws://localhost:8787 (내 컴퓨터 주소만 허용)
  let server = isPreviewHost(location.hostname) ? PREVIEW_SERVER : MP_CONFIG.server;
  const q = new URLSearchParams(location.search).get('mp');
  if (q && /^ws:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(q)) server = q;

  const labels = document.getElementById('labels');
  const remotes = new Map();
  let myCh = null;                 // 서버가 정해 준 채널 번호
  let ws = null, room = null, tries = 0, timer = 0, pingT = 0, stopped = false, lastSend = 0, lastKey = '', status = 'solo';
  let pos = { x: 0, z: 0, ry: 0, s: 0 }, lastFarm = '', lastFarmAt = 0;

  const setStatus = (s) => { status = s; onStatus && onStatus({ status, count: remotes.size + 1, name, channel: status === 'online' ? myCh : null }); };

  function recolor(ch, pid) {
    ch.setShirt(SHIRTS[hash(pid) % SHIRTS.length]);
  }
  function addRemote(p) {
    if (!p || typeof p.id !== 'string' || remotes.has(p.id)) return;
    const ch = createFarmer(whoOf(p.who)); recolor(ch, p.id);
    const tag = document.createElement('div'); tag.className = 'tag player-tag'; tag.style.display = 'none';
    const nameEl = document.createElement('b'), titleEl = document.createElement('small'); nameEl.textContent = cleanName(p.name) || '이웃';
    const title = (Number.isInteger(p.rank) && TITLES[p.rank]) || '';      // 서버는 번호만 준다. 옛 화면·옛 서버면 번호가 없어 이름만 보인다
    if (title) { titleEl.textContent = title; titleEl.dataset.tone = toneOf(p.rank); tag.append(titleEl); }
    tag.append(nameEl);
    labels.appendChild(tag);
    scene.add(ch.root);
    const foreign = myCh !== null && Number.isInteger(p.ch) && p.ch !== myCh;   // 5일장에서 만난 다른 채널 사람: 집·밭은 보이지 않는다
    const r = { ch, tag, nameEl, lot: p.lot, foreign, tx: +p.x || 0, tz: +p.z || 0, ty: +p.ry || 0 };
    ch.root.position.set(r.tx, getGround()(r.tx, r.tz), r.tz); ch.root.rotation.y = r.ty;
    ch.sit(!!p.s);
    remotes.set(p.id, r);
    if (!foreign) {
      onHome?.(p.id, p.lot, nameEl.textContent);
      if (typeof p.farm === 'string' && p.farm) onFarm?.(p.id, p.lot, p.farm);
    }
    setStatus('online');
  }
  function dropRemote(pid) {
    const r = remotes.get(pid); if (!r) return;
    if (!r.foreign) onHomeGone?.(pid);
    scene.remove(r.ch.root); r.tag.remove();
    r.ch.dispose();
    remotes.delete(pid);
    setStatus('online');
  }
  function clearRemotes() { for (const pid of [...remotes.keys()]) dropRemote(pid); }

  function onMessage(ev) {
    if (typeof ev.data !== 'string' || ev.data === 'pong') return;
    let d; try { d = JSON.parse(ev.data); } catch { return; }
    if (typeof d.t === 'string' && d.t.startsWith('mk-')) { onMarket?.(d); return; }
    if (d.t === 'hello') {
      if (typeof d.name === 'string' && d.name !== name) { name = d.name; store('hc.name', name); }
      if (Number.isInteger(d.ch)) { myCh = d.ch; store(`hc.ch.${room}`, String(d.ch)); }
      onLot?.(d.lot);
      (Array.isArray(d.players) ? d.players : []).slice(0, 9).forEach(addRemote);      // 채널 정원 10명에서 나를 뺀 수
      setStatus('online');
    } else if (d.t === 'join') addRemote(d.p);
    else if (d.t === 'pos') {
      const r = remotes.get(d.id);
      if (r && Number.isFinite(d.x) && Number.isFinite(d.z)) { r.tx = d.x; r.tz = d.z; r.ty = Number.isFinite(d.ry) ? d.ry : r.ty; r.ch.sit(!!d.s); }
    } else if (d.t === 'farm') {
      const r = remotes.get(d.id);
      if (r && !r.foreign && typeof d.s === 'string') onFarm?.(d.id, r.lot, d.s);
    } else if (d.t === 'leave') dropRemote(d.id);
    else if (d.t === 'hi') { const r = remotes.get(d.id); if (r) r.ch.emote(Number.isInteger(d.e) ? d.e : 0); }
    else if (d.t === 'name') { const r = remotes.get(d.id); if (r) { r.nameEl.textContent = cleanName(d.name) || '이웃'; if (!r.foreign) onHome?.(d.id, r.lot, r.nameEl.textContent); } }
    else if (d.t === 'named') { name = d.name; store('hc.name', name); setStatus(status); onToast && onToast(`이름이 <b>${name.replace(/[<>&]/g, '')}</b>(으)로 바뀌었어요`); }
    else if (d.t === 'slow') { name = d.name; store('hc.name', name); setStatus(status); onToast && onToast('이름은 잠시 뒤에 다시 바꿔 주세요'); }
    else if (d.t === 'badname') onToast && onToast('그 이름은 쓸 수 없어요. 다른 이름을 입력해 주세요');
    else if (d.t === 'full') { stopped = true; setStatus('full'); }
  }

  function connect() {
    if (!room || !server || stopped) return;
    clearTimeout(timer); clearInterval(pingT);
    if (ws) { ws.onclose = null; try { ws.close(); } catch {} }
    let sock;
    try { sock = new WebSocket(`${server}/room/${room}?id=${id}&name=${encodeURIComponent(name)}&who=${who ? who() : ''}&rank=${rank ? rank() : 0}&lot=${lot ? lot() : ''}&ch=${Number(store(`hc.ch.${room}`)) || ''}${room === 'market' ? '&nolot=1' : ''}${uncounted() ? '&nc=1' : ''}`); } catch { setStatus('solo'); return; }
    ws = sock;
    setStatus('connecting');
    sock.onopen = () => { tries = 0; lastKey = ''; lastFarm = ''; setStatus('online'); sendPos(true); onOpen?.(room); pingT = setInterval(() => { try { sock.send('ping'); } catch {} }, PING_MS); };
    sock.onmessage = onMessage;
    sock.onerror = () => {};
    sock.onclose = (ev) => {
      clearInterval(pingT); clearRemotes();
      if (stopped || ev.code === 4000) { setStatus(ev.code === 4000 ? 'other' : status); return; }   // 4000: 다른 창에서 다시 접속함
      if (++tries > MAX_TRIES) { setStatus('solo'); return; }
      setStatus('connecting');
      timer = setTimeout(connect, Math.min(30000, 1000 * 2 ** tries));
    };
  }

  // 장부 전용 연결: 마을 같은 다른 방에 있으면서 부동산 게시판처럼 장터 장부만 잠깐 쓸 때. 위치는 보내지 않고, 장터 방 안(room==='market')에서는 쓰지 않는다
  let lws = null, lping = 0;
  function ledger(on) {
    const stop = () => { clearInterval(lping); if (lws) { lws.onclose = null; try { lws.close(); } catch {} lws = null; } };
    if (!on || room === 'market' || !server) { stop(); return; }
    if (lws && lws.readyState <= 1) return;
    stop();
    let s; try { s = new WebSocket(`${server}/room/market?id=${id}&name=${encodeURIComponent(name)}&led=1`); } catch { return; }
    lws = s;
    s.onopen = () => { onOpen?.('market'); lping = setInterval(() => { try { s.send('ping'); } catch {} }, PING_MS); };
    s.onmessage = (ev) => { try { const d = JSON.parse(ev.data); if (typeof d.t === 'string' && d.t.startsWith('mk-')) onMarket?.(d); } catch {} };
    s.onclose = () => { clearInterval(lping); if (lws === s) lws = null; };
  }

  // 혼자 있는 곳(내 농장·9경)에서 여는 연결: 관리자 화면의 '지금 접속'에 세기만 하고 아무것도 주고받지 않는다. at 이 비면 닫는다
  let sws = null, sping = 0, stimer = 0;
  function solo(at) {
    clearInterval(sping); clearTimeout(stimer);
    if (sws) { sws.onclose = null; try { sws.close(); } catch {} sws = null; }
    if (!at || !server || uncounted()) return;
    let s, opened = false; try { s = new WebSocket(`${server}/room/solo?id=${id}&at=${at}`); } catch { return; }
    sws = s;
    s.onopen = () => { opened = true; sping = setInterval(() => { try { s.send('ping'); } catch {} }, PING_MS * 2); };
    s.onclose = (ev) => { clearInterval(sping); if (ev.code !== 4000) stimer = setTimeout(() => solo(at), opened ? 10000 : 300000); };      // 4000: 다른 창에서 다시 접속함
  }

  function sendPos(force) {
    if (!ws || ws.readyState !== 1) return;
    const now = performance.now();
    if (!force && now - lastSend < SEND_MS) return;
    const key = `${pos.x.toFixed(1)},${pos.z.toFixed(1)},${pos.ry.toFixed(1)},${pos.s}`;
    if (!force && key === lastKey) return;
    lastSend = now; lastKey = key;
    ws.send(JSON.stringify({ t: 'pos', x: +pos.x.toFixed(2), z: +pos.z.toFixed(2), ry: +pos.ry.toFixed(2), s: pos.s }));
  }

  const v = new THREE.Vector3();
  return {
    get id() { return id; },
    get server() { return server; },
    get name() { return name; },
    get enabled() { return !!server; },
    // 이만큼 가까이에 다른 사람이 있는가
    someNear(x, z, r) { return [...remotes.values()].some((o) => Math.hypot(o.tx - x, o.tz - z) < r); },
    // 그 자리에 다른 사람이 앉아 있는가
    seatTaken(x, z) { return [...remotes.values()].some((r) => r.ch.sitting && Math.hypot(r.tx - x, r.tz - z) < 0.6); },
    get channel() { return ws && ws.readyState === 1 ? myCh : null; },
    // 지역(방)에 들어간다. 같은 방이면 그대로 둔다.
    // at: 방이 없는 곳이면 어디인지('farm' 내 농장, 'nine' 9경)
    setRoom(r, at = 'etc') {
      ledger(false); solo(r ? '' : at);
      if (!server) { setStatus('solo'); return; }
      if (!r) { room = null; myCh = null; stopped = true; clearTimeout(timer); clearInterval(pingT); if (ws) { ws.onclose = null; try { ws.close(); } catch {} ws = null; } clearRemotes(); setStatus('solo'); return; }   // 방 없는 지역은 혼자 둘러본다
      if (r === room && ws && ws.readyState <= 1) return;
      room = r; myCh = null; stopped = false; tries = 0; clearRemotes(); connect();
    },
    // 내 캐릭터가 바뀌면 같은 방에 다시 들어가 이웃에게 새 모습을 알린다
    rejoin() { if (room && ws && !stopped) { clearRemotes(); connect(); } },
    sendPos(x, z, ry, sitting) { pos = { x, z, ry, s: sitting ? 1 : 0 }; sendPos(false); },
    // 내 밭 모습(글자 6개)이 바뀌었을 때만 보낸다
    sendFarm(str) {
      const now = performance.now();
      if (!ws || ws.readyState !== 1 || (str === lastFarm && now - lastFarmAt < 15000)) return;   // 바뀌지 않아도 가끔 다시 보낸다(서버가 놓쳤을 때 대비)
      lastFarm = str; lastFarmAt = now; ws.send(JSON.stringify({ t: 'farm', s: str }));
    },
    // 5일장 같은 서버 요청 보내기. 연결돼 있으면 true
    send(obj) { const w = room === 'market' ? ws : lws; if (!w || w.readyState !== 1) return false; try { w.send(JSON.stringify(obj)); return true; } catch { return false; } },
    ledger,
    // 장터 장부를 쓸 수 있는 연결이 열려 있으면 'market' (장터 방이거나 장부 전용 연결)
    get marketOn() { const w = room === 'market' ? ws : lws; return w && w.readyState === 1 ? 'market' : null; },
    get room() { return ws && ws.readyState === 1 ? room : null; },
    wave(e = 0) { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'hi', e })); },   // e: 표정 번호(farmer.js 의 EMOTES)
    // 이름 바꾸기: 규칙에 안 맞으면 false
    rename(raw) {
      const n = cleanName(raw);
      if (!n) return false;
      name = n; store('hc.name', n); setStatus(status);
      if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'name', name: n }));
      return true;
    },
    update(dt) {
      const gh = getGround();
      for (const r of remotes.values()) {
        const p = r.ch.root.position;
        const dx = r.tx - p.x, dz = r.tz - p.z, d = Math.hypot(dx, dz);
        const k = 1 - Math.exp(-dt * 9);
        if (d > 25) { p.x = r.tx; p.z = r.tz; } else { p.x += dx * k; p.z += dz * k; }
        p.y = gh(p.x, p.z);
        r.ch.root.rotation.y += angDiff(r.ty, r.ch.root.rotation.y) * Math.min(1, dt * 10);
        r.ch.update(dt, Math.min(1, d / 0.8));
      }
    },
    updateLabels(camera, show) {
      for (const r of remotes.values()) {
        v.set(r.ch.root.position.x, r.ch.root.position.y + 2.4, r.ch.root.position.z).project(camera);
        const vis = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
        r.tag.style.display = vis ? '' : 'none';
        if (vis) r.tag.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
      }
    },
    NAME_MAX,
  };
}
