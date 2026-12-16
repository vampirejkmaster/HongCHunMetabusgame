import * as THREE from 'three';
import { REGIONS } from './regions.js';
import { buildWorld, heightAt, WALK_RADIUS } from './world.js';
import { createCharacter } from './character.js';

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

scene.add(new THREE.HemisphereLight('#eef3f5', '#6d6a48', 1.3));
const sun = new THREE.DirectionalLight('#fff4dd', 1.6);
sun.position.set(20, 30, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 80 });
scene.add(sun, sun.target);

const world = buildWorld(scene);
const player = createCharacter();
scene.add(player.root);
player.root.position.set(0, heightAt(0, 4), 4);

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

// ---------- 카메라: 캐릭터 뒤 위쪽에서 따라다님 ----------
const CAMERA_VIEWS = [
  { dist: 11, height: 7, name: '가까이' },
  { dist: 18, height: 13, name: '멀리' },
  { dist: 6, height: 3.2, name: '아주 가까이' },
];
let viewIndex = 0;
const camYaw = Math.PI;               // 카메라가 바라보는 방향 (고정: 북쪽을 바라봄)
const camPos = new THREE.Vector3();
const camLook = new THREE.Vector3();
function placeCamera(instant) {
  const v = CAMERA_VIEWS[viewIndex];
  const p = player.root.position;
  const want = new THREE.Vector3(p.x - Math.sin(camYaw) * v.dist, p.y + v.height, p.z - Math.cos(camYaw) * v.dist);
  const look = new THREE.Vector3(p.x, p.y + 1.2, p.z);
  if (instant) { camPos.copy(want); camLook.copy(look); }
  else { camPos.lerp(want, 0.08); camLook.lerp(look, 0.15); }
  camera.position.copy(camPos);
  camera.lookAt(camLook);
}

// ---------- 입력 ----------
const keys = new Set();
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) { keys.add(KEYMAP[e.code]); target = null; marker.visible = false; e.preventDefault(); }
});
window.addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keys.delete(KEYMAP[e.code]); });
window.addEventListener('blur', () => keys.clear());

// 탭/클릭한 땅으로 걸어가기
let target = null;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!playing || !downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null;
  if (moved > 10) return;
  pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(world.groundMeshes)[0];
  if (!hit) return;
  const p = hit.point;
  if (Math.hypot(p.x, p.z) > WALK_RADIUS) { toast('🌲 그쪽은 산이 깊어 갈 수 없어요'); return; }
  target = new THREE.Vector3(p.x, 0, p.z);
  marker.position.set(p.x, heightAt(p.x, p.z) + 0.06, p.z);
  marker.visible = true;
});

// ---------- 이동 ----------
const SPEED = 5;
const move = new THREE.Vector3();
let facing = 0;
function updatePlayer(dt) {
  move.set(0, 0, 0);
  // 키보드: 화면 기준 위/아래/왼쪽/오른쪽
  const fwd = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  if (keys.has('up')) move.add(fwd);
  if (keys.has('down')) move.sub(fwd);
  if (keys.has('right')) move.add(right);
  if (keys.has('left')) move.sub(right);

  const p = player.root.position;
  if (move.lengthSq() === 0 && target) {
    move.set(target.x - p.x, 0, target.z - p.z);
    if (move.length() < 0.15) { target = null; marker.visible = false; move.set(0, 0, 0); }
  }

  let speed01 = 0;
  if (move.lengthSq() > 0) {
    move.normalize();
    const step = Math.min(SPEED * dt, target && !keys.size ? Math.hypot(target.x - p.x, target.z - p.z) : Infinity);
    let nx = p.x + move.x * step, nz = p.z + move.z * step;
    // 걸을 수 있는 원 밖으로 나가지 않게
    const r = Math.hypot(nx, nz);
    if (r > WALK_RADIUS) { nx *= WALK_RADIUS / r; nz *= WALK_RADIUS / r; }
    p.x = nx; p.z = nz;
    facing = Math.atan2(move.x, move.z);
    speed01 = 1;
  }
  // 부드럽게 몸 돌리기
  let diff = facing - player.root.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  player.root.rotation.y += diff * Math.min(1, dt * 12);
  // 냇물에서는 살짝 잠김
  p.y = heightAt(p.x, p.z) - (world.isWater(p.x, p.z) ? 0.15 : 0);
  player.update(dt, speed01);

  // 그림자가 캐릭터를 따라다니게
  sun.position.set(p.x + 20, p.y + 30, p.z + 12);
  sun.target.position.copy(p);
}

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
  document.getElementById('place-name').textContent = r.name;
  regionScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  playing = true;
  placeCamera(true);
  toast('땅을 <b>탭·클릭</b>하거나 <b>방향키·WASD</b>로 걸어 보세요', 3500);
}

// ---------- 아래 메뉴 ----------
document.querySelectorAll('.bottom-menu button').forEach((b) => {
  b.addEventListener('click', () => {
    switch (b.dataset.action) {
      case 'wave': player.wave(); toast('👋 안녕하세요!'); break;
      case 'camera':
        viewIndex = (viewIndex + 1) % CAMERA_VIEWS.length;
        toast(`🔭 시점: ${CAMERA_VIEWS[viewIndex].name}`, 1200);
        break;
      case 'farm': toast('🌱 재배는 다음 단계에서 열려요'); break;
      case 'trade': toast('🧺 거래는 다음 단계에서 열려요'); break;
      case 'map':
        playing = false; target = null; marker.visible = false; keys.clear();
        hud.classList.add('hidden');
        regionScreen.classList.remove('hidden');
        break;
    }
  });
});
document.getElementById('btn-help').addEventListener('click', () =>
  toast('이동: 땅 탭·클릭, 또는 방향키·WASD<br>밭과 거래는 다음 단계에서 만들어요', 3500));

// ---------- 매 프레임 ----------
const clock = new THREE.Clock();
let idleSpin = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (playing) {
    updatePlayer(dt);
    placeCamera(false);
    marker.rotation.z += dt * 2;
  } else {
    // 지역 선택 중에는 배경으로 마을을 천천히 둘러봄
    idleSpin += dt * 0.08;
    camera.position.set(Math.sin(idleSpin) * 30, 18, Math.cos(idleSpin) * 30);
    camera.lookAt(0, 0, 0);
    player.update(dt, 0);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
placeCamera(true);
frame();

// 자동 테스트용 (브라우저 콘솔에서도 확인 가능)
window.__game = { player, get playing() { return playing; } };
