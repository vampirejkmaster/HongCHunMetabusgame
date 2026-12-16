import * as THREE from 'three';
import { REGIONS } from './regions.js';
import { buildWorld, heightAt, WALK_RADIUS } from './world.js';
import { createCharacter } from './character.js';
import { createMinimap } from './minimap.js';
import { createPlaces } from './places.js';
import { createFarm, CROPS, totalSeconds } from './farm.js';
import { createTrade } from './trade.js';
import { createTradeUI } from './trade-ui.js';
import { createHongcheon, HC_BOUNDS, HC_SPAWN, BOARD_POS } from './hongcheon.js';
import { createNoticeUI } from './notices.js';
import { createWeather } from './weather.js';
import { playBusRide } from './busride.js';
import { createMultiplayer } from './multiplayer.js';
import { createSave, getUserId } from './save.js';
import { createSeasonscape } from './seasonscape.js';
import { createTickets, createTicketUI } from './tickets.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- 알림 ----------
const toastEl = document.getElementById('toast');
let toastTimer;
function toast(text, ms = 2200) {
  toastEl.innerHTML = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

// ---------- 3D 기본 세팅 ----------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const sky = new THREE.Color('#c9d6dc');
scene.background = sky;
scene.fog = new THREE.Fog(sky, 60, 150);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 300);

const hemi = new THREE.HemisphereLight('#eef3f5', '#6d6a48', 1.3);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4dd', 1.6);
sun.position.set(20, 30, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 80 });
scene.add(sun, sun.target);

const weather = createWeather({ scene, camera, hemi, sun, onText: (t) => { document.getElementById('weather-pill').textContent = t; } });
const world = buildWorld(scene);
const hc = createHongcheon(scene);
const seasonscape = createSeasonscape({ scene, camera, world, hc, weather });
// 지금 있는 곳: 'duchon'(두촌면) 또는 'hongcheon'(홍천읍 군청 앞). 땅 높이와 갈 수 있는 범위가 다르다.
let area = 'duchon';
const groundH = (x, z) => (area === 'hongcheon' ? 0 : heightAt(x, z));
const player = createCharacter();
scene.add(player.root);
player.root.position.set(27, heightAt(27, 17), 17);

// ---------- 재배 ----------
const harvestCountEl = document.getElementById('harvest-count');
const save = createSave(getUserId());                 // 내 농장 기록은 아이디별로 이 브라우저에 저장
const farm = createFarm(scene, world, () => { refreshFarmUI(); });
farm.restore(save.data.farm);
const trade = createTrade(farm, () => { refreshHud(); tradeUI.render(); }, (msg) => toast(msg, 2600));
if (Number.isFinite(save.data.points)) trade.wallet.points = Math.max(0, Math.floor(save.data.points));
trade.restore(save.data.listings);
const tradeUI = createTradeUI(trade, document.getElementById('trade-body'), toast);
const places = createPlaces(scene);
const minimap = createMinimap(document.getElementById('minimap'), document.getElementById('place-tag'));

// 클릭한 곳에 뜨는 목적지 표시
const marker = new THREE.Mesh(
  new THREE.RingGeometry(0.35, 0.55, 24),
  new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false }),
);
marker.rotation.x = -Math.PI / 2;
marker.visible = false;
scene.add(marker);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- 카메라: 캐릭터 둘레를 돌며 바라봄 ----------
// 지구본을 손으로 돌리듯, 화면을 드래그하면 캐릭터를 중심으로 카메라가 빙 돈다.
const CAMERA_VIEWS = [
  { dist: 13, pitch: 0.57, name: '가까이' },
  { dist: 22, pitch: 0.75, name: '멀리' },
  { dist: 7, pitch: 0.35, name: '아주 가까이' },
];
let viewIndex = 0;
let camYaw = Math.PI;                 // 좌우 각도
let camPitch = CAMERA_VIEWS[0].pitch; // 위아래 각도 (클수록 위에서 내려다봄)
let camDist = CAMERA_VIEWS[0].dist;   // 캐릭터와의 거리
const camLook = new THREE.Vector3();
const camGoal = new THREE.Vector3();
function placeCamera(instant) {
  const p = player.root.position;
  camGoal.set(p.x, p.y + 1.2, p.z);
  if (instant) camLook.copy(camGoal);
  else camLook.lerp(camGoal, 0.15);
  const cp = Math.cos(camPitch);
  const x = camLook.x - Math.sin(camYaw) * cp * camDist;
  const z = camLook.z - Math.cos(camYaw) * cp * camDist;
  const y = Math.max(camLook.y + Math.sin(camPitch) * camDist, groundH(x, z) + 1.2); // 땅속으로 안 들어가게
  camera.position.set(x, y, z);
  camera.lookAt(camLook);
}

// ---------- 입력 ----------
const keys = new Set();
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) { keys.add(KEYMAP[e.code]); cancelTarget(); e.preventDefault(); }
});
window.addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keys.delete(KEYMAP[e.code]); });
window.addEventListener('blur', () => keys.clear());

let target = null;
let pendingPlot = null;   // 걸어간 뒤에 할 일이 있는 밭 칸
function cancelTarget() { target = null; pendingPlot = null; marker.visible = false; }

// 한 손가락: 짧게 탭 = 걸어가기, 드래그 = 시점 돌리기. 두 손가락 벌리기 = 확대·축소. 마우스 휠도 확대·축소.
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const pointers = new Map();
let gesture = null;
const pinchDistance = () => {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y) || 1;
};
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) gesture = { sx: e.clientX, sy: e.clientY, moved: false, pinched: false };
  else if (gesture) { gesture.pinched = true; gesture.pinch = pinchDistance(); }
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p || !gesture || !playing) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (pointers.size === 1) {
    if (!gesture.moved && Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy) > 8) gesture.moved = true;
    if (gesture.moved) {
      camYaw -= dx * 0.006;
      camPitch = clamp(camPitch + dy * 0.005, 0.12, 1.4);
    }
  } else if (pointers.size === 2) {
    const d = pinchDistance();
    camDist = clamp(camDist * (gesture.pinch / d), 4, 26);
    gesture.pinch = d;
  }
});
function endPointer(e, canTap) {
  const wasTap = canTap && gesture && !gesture.moved && !gesture.pinched && pointers.size === 1;
  pointers.delete(e.pointerId);
  if (wasTap) handleTap(e.clientX, e.clientY);
  if (pointers.size === 0) gesture = null;
}
canvas.addEventListener('pointerup', (e) => endPointer(e, true));
canvas.addEventListener('pointercancel', (e) => endPointer(e, false));
canvas.addEventListener('wheel', (e) => {
  if (!playing) return;
  camDist = clamp(camDist * (1 + Math.sign(e.deltaY) * 0.1), 4, 40);
  e.preventDefault();
}, { passive: false });

function setTarget(x, z) {
  target = new THREE.Vector3(x, 0, z);
  marker.position.set(x, groundH(x, z) + 0.06, z);
  marker.visible = true;
}

function handleTap(cx, cy) {
  if (!playing) return;
  pointer.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);

  // 밭 칸을 눌렀으면: 그 앞까지 걸어가서 심기/수확/상태 보기
  const plotHit = raycaster.intersectObjects(farm.plotMeshes, false)[0];
  if (plotHit) {
    const plot = plotHit.object.userData.plot;
    cancelTarget();
    pendingPlot = plot;
    setTarget(plot.x, plot.z + 1.5);
    return;
  }

  if (area === 'hongcheon') {
    const bh = raycaster.intersectObjects(hc.root.children, true).find((h) => h.object.userData.spot === 'board');
    if (bh) { cancelTarget(); setTarget(BOARD_POS.x, BOARD_POS.z + 2); return; }
  }
  const hit = raycaster.intersectObjects(area === 'hongcheon' ? [hc.ground] : world.groundMeshes)[0];
  if (!hit) return;
  const p = hit.point;
  if (area === 'duchon' && Math.hypot(p.x, p.z) > WALK_RADIUS) { toast('🌲 그쪽은 산이 깊어 갈 수 없어요'); return; }
  cancelTarget();
  setTarget(p.x, p.z);
}

// ---------- 이동 ----------
const SPEED = 5;
const move = new THREE.Vector3();
let facing = 0;
function updatePlayer(dt) {
  const p = player.root.position;

  // 밭 칸 가까이 왔으면 하려던 일을 한다
  if (pendingPlot && Math.hypot(p.x - pendingPlot.x, p.z - pendingPlot.z) < 2.3) {
    const plot = pendingPlot;
    cancelTarget();
    doPlotAction(plot);
  }

  move.set(0, 0, 0);
  // 키보드: 화면 기준 위/아래/왼쪽/오른쪽 (시점을 돌려도 화면 기준)
  const fwd = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  if (keys.has('up')) move.add(fwd);
  if (keys.has('down')) move.sub(fwd);
  if (keys.has('right')) move.add(right);
  if (keys.has('left')) move.sub(right);

  if (move.lengthSq() === 0 && target) {
    move.set(target.x - p.x, 0, target.z - p.z);
    if (move.length() < 0.15) { cancelTarget(); move.set(0, 0, 0); }
  }

  let speed01 = 0;
  if (move.lengthSq() > 0) {
    move.normalize();
    const step = Math.min(SPEED * dt, target && !keys.size ? Math.hypot(target.x - p.x, target.z - p.z) : Infinity);
    let nx = p.x + move.x * step, nz = p.z + move.z * step;
    if (area === 'hongcheon') {
      nx = clamp(nx, HC_BOUNDS.minX, HC_BOUNDS.maxX); nz = clamp(nz, HC_BOUNDS.minZ, HC_BOUNDS.maxZ);
    } else {
      const r = Math.hypot(nx, nz);
      if (r > WALK_RADIUS) { nx *= WALK_RADIUS / r; nz *= WALK_RADIUS / r; }
    }
    p.x = nx; p.z = nz;
    facing = Math.atan2(move.x, move.z);
    speed01 = 1;
  }
  let diff = facing - player.root.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  player.root.rotation.y += diff * Math.min(1, dt * 12);
  p.y = groundH(p.x, p.z) - (area === 'duchon' && world.isWater(p.x, p.z) ? 0.15 : 0);
  player.update(dt, speed01);

  sun.position.set(p.x + 20, p.y + 30, p.z + 12);
  sun.target.position.copy(p);
}

// ---------- 재배 창 ----------
const farmPanel = document.getElementById('farm-panel');
const cropList = document.getElementById('crop-list');
const farmHint = document.getElementById('farm-hint');
let selectedCrop = null;

// 내 농장·포인트를 5초마다, 그리고 창을 닫거나 숨길 때 저장
function saveAll() { save.write({ farm: farm.snapshot(), points: trade.wallet.points, listings: trade.snapshot(), tickets: tickets.owned }); }
setInterval(saveAll, 5000);
addEventListener('pagehide', saveAll);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveAll(); });

function refreshHud() {
  harvestCountEl.textContent = Object.values(farm.harvested).reduce((a, b) => a + b, 0);
  document.getElementById('points').textContent = trade.wallet.points;
}
function refreshFarmUI() {
  refreshHud();
  cropList.innerHTML = '';
  for (const [id, c] of Object.entries(CROPS)) {
    const n = farm.inventory[id] || 0;
    const b = document.createElement('button');
    b.className = 'crop-card' + (selectedCrop === id ? ' on' : '');
    b.disabled = n <= 0;
    b.innerHTML = `<span class="emoji">${c.emoji}</span><span><b>${c.name}</b><small>보유 ${n}개 · 다 자라기까지 약 ${totalSeconds(id)}초(테스트)</small></span>`;
    b.addEventListener('click', () => chooseCrop(id));
    cropList.appendChild(b);
  }
}
let lastInFarm = null;
function refreshHint() {
  const p = player.root.position;
  const inside = farm.inFarm(p.x, p.z);
  if (inside === lastInFarm) return;
  lastInFarm = inside;
  farmHint.className = 'hint' + (inside ? ' ok' : '');
  farmHint.textContent = inside
    ? '✅ 농지에 있어요. 작물을 고르면 가까운 빈 밭에 심어요.'
    : '🚜 지금은 농지 밖이에요. 울타리 친 농지로 가야 심을 수 있어요.';
}

function chooseCrop(id) {
  selectedCrop = id;
  const p = player.root.position;
  if (!farm.inFarm(p.x, p.z)) {
    refreshFarmUI();
    toast('🚜 농지로 가야 재배를 시작할 수 있어요<br>농지의 빈 밭을 눌러도 걸어가서 심어요', 3200);
    return;
  }
  const plot = farm.nearestEmpty(p.x, p.z);
  if (!plot) { toast('🌾 빈 밭이 없어요. 수확하면 다시 심을 수 있어요'); return; }
  plantAt(plot);
}
function plantAt(plot) {
  if (farm.plant(plot, selectedCrop)) {
    toast(`🌱 ${CROPS[selectedCrop].name}을(를) 심었어요`, 1500);
    if (!farm.inventory[selectedCrop]) { selectedCrop = null; refreshFarmUI(); toast('씨앗을 모두 심었어요'); }
  }
}
function doPlotAction(plot) {
  if (plot.locked) { toast('🔒 아직 내 땅이 아니에요. 나중에 포인트로 땅을 넓힐 수 있어요', 2600); return; }
  const st = farm.status(plot);
  if (!st) {
    if (selectedCrop && farm.inventory[selectedCrop] > 0) plantAt(plot);
    else toast('빈 밭이에요. 🌱 재배에서 작물을 먼저 골라 주세요');
  } else if (st.stage >= 3) {
    const n = farm.harvest(plot);
    toast(`🌽 옥수수 ${n}개를 수확했어요!`);
  } else {
    toast(`⏳ 자라는 중이에요. 약 ${Math.ceil(st.remain)}초 남았어요`, 1500);
  }
}
const tradePanel = document.getElementById('trade-panel');
const ticketPanel = document.getElementById('ticket-panel');
const noticeUI = createNoticeUI(document.getElementById('board-view'), () => {});
const tickets = createTickets(trade, () => { refreshHud(); });
tickets.restore(save.data.tickets);
const ticketUI = createTicketUI(tickets, document.getElementById('ticket-body'), toast, (id) => boardTo(id), () => (area === 'hongcheon' ? 'hongcheon-eup' : 'duchon'));
// 아래 창은 한 번에 하나만 열린다 (재배 / 장터 / 공지 / 매표소)
const namePanel = document.getElementById('name-panel');
const SHEETS = { farm: farmPanel, trade: tradePanel, ticket: ticketPanel, name: namePanel };
let sheetName = null;
function setSheet(name) {
  sheetName = name;
  for (const [k, el] of Object.entries(SHEETS)) el.classList.toggle('hidden', k !== name);
  if (name === 'ticket') ticketUI.render();
  document.body.classList.toggle('sheet-open', !!name);
  if (name === 'farm') { lastInFarm = null; refreshFarmUI(); refreshHint(); }
  if (name === 'trade') tradeUI.render();
}
const toggleSheet = (name) => setSheet(sheetName === name ? null : name);
document.getElementById('farm-close').addEventListener('click', () => setSheet(null));
document.getElementById('trade-close').addEventListener('click', () => setSheet(null));
document.getElementById('ticket-close').addEventListener('click', () => setSheet(null));
document.getElementById('name-close').addEventListener('click', () => setSheet(null));

// ---------- 친구와 만나기 ----------
const mpPill = document.getElementById('mp-pill');
const mpState = document.getElementById('mp-state');
const nameInput = document.getElementById('name-input');
const esc = (t) => String(t).replace(/[<>&"]/g, '');
const MP_TEXT = { solo: '혼자 놀기', connecting: '연결 중…', online: '', full: '이 마을이 가득 찼어요(혼자 놀기)', other: '다른 창에서 접속했어요' };
function showMp({ status, count, name }) {
  const t = status === 'online' ? (count > 1 ? `${count}명 접속 중` : '나 혼자 있어요') : MP_TEXT[status] || '';
  mpPill.textContent = `👥 ${name} · ${t}`;
  mpState.innerHTML = status === 'online' ? `지금 이 마을에 <b>${count}명</b>이 있어요. 친구에게 이 게임 링크를 보내 같은 지역에 들어오면 만날 수 있어요.`
    : status === 'solo' ? '지금은 혼자 놀기예요. 친구와 만나는 서버에 연결되지 않았어요.' : esc(MP_TEXT[status] || '');
}
const mp = createMultiplayer({ scene, getGround: () => groundH, onStatus: showMp, onToast: toast });
showMp({ status: mp.enabled ? 'connecting' : 'solo', count: 1, name: mp.name });
mpPill.addEventListener('click', () => { nameInput.value = mp.name; toggleSheet('name'); });
document.getElementById('name-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (mp.rename(nameInput.value)) { toast(`이름이 <b>${esc(mp.name)}</b>(으)로 바뀌었어요`); setSheet(null); }
  else toast('그 이름은 쓸 수 없어요. 글자·숫자 8자 이내로, 다른 이름을 입력해 주세요');
});

// ---------- 지역 선택 화면 ----------
const regionScreen = document.getElementById('region-screen');
const hud = document.getElementById('hud');
const grid = document.getElementById('region-grid');
let playing = false;

REGIONS.forEach((r) => {
  const b = document.createElement('button');
  b.className = 'region-btn' + (r.open ? ' open' : '') + (r.wide ? ' wide' : '');
  b.textContent = r.name;
  b.addEventListener('click', () => {
    if (r.open) enterRegion(r);
    else toast(`🚧 <b>${r.name}</b>은(는) 추후 업로드 예정이에요`);
  });
  grid.appendChild(b);
});

function enterRegion(r) {
  area = r.id === 'hongcheon-eup' ? 'hongcheon' : 'duchon';
  const start = area === 'hongcheon' ? { x: HC_SPAWN.x, z: HC_SPAWN.z } : { x: 27, z: 17 };
  cancelTarget(); keys.clear(); setSheet(null);
  player.root.position.set(start.x, groundH(start.x, start.z), start.z);
  facing = Math.PI; player.root.rotation.y = facing;                 // 홍천읍은 군청(북쪽)을 바라보고 선다
  camYaw = Math.PI;
  if (area === 'hongcheon') { camDist = 38; camPitch = 0.5; viewIndex = 1; }   // 군청 건물이 한눈에 보이게 멀리서
  else { camDist = CAMERA_VIEWS[0].dist; camPitch = CAMERA_VIEWS[0].pitch; viewIndex = 0; }
  armed.clear();
  mp.setRoom(area);
  document.getElementById('place-name').textContent = area === 'hongcheon' ? '홍천읍 · 군청 앞' : r.name;
  document.getElementById('minimap-wrap').classList.toggle('hidden', area === 'hongcheon');
  regionScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  playing = true;
  placeCamera(true);
  refreshFarmUI();
  toast(area === 'hongcheon'
    ? '🏛️ 군청 앞이에요. <b>📋 공지 게시판</b> 앞으로 가 보세요'
    : `🏡 내 농장 <b>${farm.ownedCount}칸</b>이 있어요. 땅을 <b>탭</b>하면 걸어가고, 화면을 <b>드래그</b>하면 시점이 돌아가요`, 4200);
}
// 표를 쓰고 읍·면으로 이동. 갈 수 있는 곳이면 true
let riding = false;
function boardTo(id) {
  const r = REGIONS.find((x) => x.id === id);
  if (!r || !r.open || riding) return false;
  riding = true;
  const fromName = area === 'hongcheon' ? '홍천읍' : '두촌면';
  setSheet(null); cancelTarget(); keys.clear();
  // 3초 남짓 창밖 풍경을 보여 준 뒤 도착
  playBusRide(fromName, r.name, { season: weather.season, kind: weather.kind }).then(() => { riding = false; enterRegion(r); });
  return true;
}

// 걸어가서 도착하면 열리는 곳 (게시판, 터미널 매표소). 한 번 열리면 멀어졌다가 와야 다시 열려요.
const SPOTS = [
  { area: 'hongcheon', x: BOARD_POS.x, z: BOARD_POS.z + 2, r: 2.2, open: () => { setSheet(null); noticeUI.open(); } },
  { area: 'duchon', get x() { return places.entrances.terminal.x; }, get z() { return places.entrances.terminal.z; }, r: 2, open: () => { toast('🎫 터미널 매표소예요', 1400); setSheet('ticket'); } },
];
const armed = new Set();
function checkSpots() {
  const p = player.root.position;
  SPOTS.forEach((sp, i) => {
    if (sp.area !== area) return;
    const d = Math.hypot(p.x - sp.x, p.z - sp.z);
    if (d < sp.r && !armed.has(i)) { armed.add(i); sp.open(); }
    else if (d > sp.r + 2.5) armed.delete(i);
  });
}

// ---------- 아래 메뉴 ----------
document.querySelectorAll('.bottom-menu button').forEach((b) => {
  b.addEventListener('click', () => {
    switch (b.dataset.action) {
      case 'wave': player.wave(); mp.wave(); toast('👋 안녕하세요!'); break;
      case 'camera':
        viewIndex = (viewIndex + 1) % CAMERA_VIEWS.length;
        camDist = CAMERA_VIEWS[viewIndex].dist;
        camPitch = CAMERA_VIEWS[viewIndex].pitch;
        toast(`🔭 시점: ${CAMERA_VIEWS[viewIndex].name}`, 1200);
        break;
      case 'farm': toggleSheet('farm'); break;
      case 'trade': toggleSheet('trade'); break;
      case 'map':
        playing = false; cancelTarget(); keys.clear();
        setSheet(null);
        hud.classList.add('hidden');
        regionScreen.classList.remove('hidden');
        break;
    }
  });
});
document.getElementById('btn-help').addEventListener('click', () =>
  toast('이동: 땅 탭·클릭, 방향키·WASD<br>시점: 화면 드래그로 돌리기, 두 손가락·휠로 확대<br>미니맵: 내 위치와 방향, 탭하면 전체 보기<br>재배: 🌱 → 작물 선택 → 농지에서 심기, 다 자라면 밭을 눌러 수확', 5000));

// ---------- 처음 접속 인트로 ----------
// 처음 한 번만: 시작하기(소리 허용용 첫 터치) → 버스 창밖 풍경 → 홍천터미널 도착 → 제목과 지역 선택. ?intro=1 이면 다시 봄.
(function setupIntro() {
  let seen = false;
  try { seen = localStorage.getItem('hc.introSeen') === '1'; } catch { /* 저장 불가면 매번 보여 주지 않고 건너뜀 */ seen = true; }
  const force = new URLSearchParams(location.search).get('intro') === '1';
  if (seen && !force) return;
  const startEl = document.getElementById('intro-start');
  regionScreen.classList.add('hidden');
  startEl.classList.remove('hidden');
  document.getElementById('intro-go').addEventListener('click', () => {
    startEl.classList.add('hidden');
    try { localStorage.setItem('hc.introSeen', '1'); } catch {}
    riding = true;
    playBusRide('', '홍천터미널', { season: weather.season, kind: weather.kind, intro: true }).then(() => {
      riding = false;
      regionScreen.querySelector('.region-card').classList.add('from-intro');
      regionScreen.classList.remove('hidden');
    });
  }, { once: true });
})();

// ---------- 매 프레임 ----------
const clock = new THREE.Clock();
let idleSpin = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  farm.update();
  trade.update(dt);
  weather.update(dt);
  seasonscape.update(dt);
  mp.update(dt);
  if (playing) {
    updatePlayer(dt);
    mp.sendPos(player.root.position.x, player.root.position.z, player.root.rotation.y);
    checkSpots();
    placeCamera(false);
    marker.rotation.z += dt * 2;
    if (area === 'duchon') minimap.draw(player.root, camYaw, farm.plots);
    if (!farmPanel.classList.contains('hidden')) refreshHint();
  } else {
    idleSpin += dt * 0.08;
    camera.position.set(Math.sin(idleSpin) * 30, 18, Math.cos(idleSpin) * 30);
    camera.lookAt(0, 0, 0);
    player.update(dt, 0);
  }
  renderer.render(scene, camera);
  farm.updateLabels(camera, playing && area === 'duchon');
  places.updateLabels(camera, playing && area === 'duchon');
  hc.updateLabels(camera, playing && area === 'hongcheon');
  mp.updateLabels(camera, playing);
  requestAnimationFrame(frame);
}
placeCamera(true);
frame();

// 자동 테스트용 (브라우저 콘솔에서도 확인 가능)
window.__game = {
  player, farm, trade, camera, tickets, enterRegion, REGIONS, mp, seasonscape, save, saveAll,
  get area() { return area; },
  get playing() { return playing; },
  get cam() { return { yaw: camYaw, pitch: camPitch, dist: camDist }; },
  screenOf(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return [(v.x * 0.5 + 0.5) * window.innerWidth, (-v.y * 0.5 + 0.5) * window.innerHeight];
  },
};
