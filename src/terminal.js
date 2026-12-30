// 🚏 인트로 끝에 도착하는 홍천읍의 큰 버스터미널: 유리창이 긴 2층 건물, 타는 곳 지붕, 나란히 선 버스. 실제 건물이나 회사를 본뜬 것이 아니다
// 건물 앞면이 z = 0 이고 버스를 탄 사람은 +z 쪽에서 본다. 마을의 작은 터미널은 town-rules.js 에 따로 있다
import * as THREE from 'three';
import { loadModel } from './gfx.js';
import { flat, many, ridge, trees } from './scenery.js';

const WALL = '#ece7da', TEAL = '#2b7f86', DEEP = '#1f5d66', METAL = '#7d8890', BAYS = [-4.1, 0, 4.1, 8.2], LEAN = 0.42;      // LEAN: 버스가 비스듬히 선 각도
const one = new THREE.BoxGeometry(1, 1, 1);
const paint = () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
function picture(w, h, x, y, z, draw, o) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); draw(cv.getContext('2d'), 512, cv.height);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, ...o })); m.position.set(x, y, z); return m;
}
const fill = (c, q, ...r) => { c.fillStyle = q; c.fillRect(...r); };
const text = (c, s, x, y, size, q) => { c.fillStyle = q; c.font = `700 ${size}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };
// 유리창: 위층은 하늘이 비치고, 아래층은 불 켜진 대합실이 비친다
function glass(c, w, h, hall) {
  const s = c.createLinearGradient(0, 0, 0, h); (hall ? ['#5d7f86', '#c9b98f', '#8b7c62'] : ['#a9d5ea', '#6fa9c4', '#4f8aa6']).forEach((q, i) => s.addColorStop(i / 2, q)); fill(c, s, 0, 0, w, h);
  if (hall) {
    for (let x = 14; x < w; x += 46) fill(c, '#fff3cf', x, h * 0.16, 30, h * 0.05);                     // 천장 등
    for (let x = 8; x < w; x += 22) { fill(c, '#2f6f78', x, h * 0.62, 15, h * 0.16); fill(c, '#2f6f78', x, h * 0.8, 15, h * 0.06); }      // 대합실 의자
  }
  c.globalAlpha = 0.2; c.fillStyle = '#ffffff'; for (const x of [30, 58, 210, 330, 352]) { c.beginPath(); c.moveTo(x + h * 0.5, 0); c.lineTo(x + h * 0.5 + 18, 0); c.lineTo(x + 18, h); c.lineTo(x, h); c.fill(); } c.globalAlpha = 1;
}
function clock(c, w) {
  const r = w / 2; c.fillStyle = '#fffdf5'; c.beginPath(); c.arc(r, r, r * 0.96, 0, 7); c.fill(); c.lineWidth = r * 0.12; c.strokeStyle = DEEP; c.stroke(); c.lineCap = 'round';
  const hand = (a, l, k) => { c.lineWidth = k; c.beginPath(); c.moveTo(r, r); c.lineTo(r + Math.sin(a) * l, r - Math.cos(a) * l); c.stroke(); };
  c.strokeStyle = '#33424a'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.lineWidth = 14; c.beginPath(); c.moveTo(r + Math.sin(a) * r * 0.74, r - Math.cos(a) * r * 0.74); c.lineTo(r + Math.sin(a) * r * 0.82, r - Math.cos(a) * r * 0.82); c.stroke(); }
  hand(Math.PI * 10.17 / 6, r * 0.45, 30); hand(Math.PI / 3, r * 0.66, 20);
}

// L: 계절의 빛깔(나무)
export function buildTerminal(L) {
  const g = new THREE.Group(), W = 27, parts = [], add = (...a) => parts.push(a);      // [x, y, z, 가로, 높이, 세로, 돌림, 빛깔]
  // 마당과 한 단 높은 승강장
  g.add(flat(-24, 24, -9, 21, 0.05, '#8f9294')); add(0, 0.12, 2.3, W, 0.24, 5, 0, '#cbc6ba'); add(0, 0.13, 4.84, W, 0.26, 0.16, 0, '#e8bf45');
  // 건물: 뒤로 물러난 유리, 앞으로 나온 기둥·띠·지붕
  add(0, 3.5, -4.5, W, 7, 8, 0, WALL); add(0, 0.45, -0.3, W, 0.5, 0.5, 0, '#9a958a'); add(0, 3.72, -0.12, W + 0.3, 0.75, 0.85, 0, WALL); add(0, 7.15, -4, W + 1.6, 0.42, 10.4, 0, '#f6f2e8'); add(0, 6.8, -0.1, W + 0.5, 0.36, 0.8, 0, TEAL); add(3.4, 7.75, -5, 9, 0.9, 4, 0, '#d5d0c4');
  for (const [y, h, hall] of [[1.95, 2.8, true], [5.35, 2.6, false]]) for (const x of [-W / 4, W / 4]) g.add(picture(W / 2, h, x, y, -0.48, (c, w, q) => glass(c, w, q, hall)));
  for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 6) add(x, x ? 3.6 : 5.2, -0.12, 0.42, x ? 6.9 : 3.6, 0.75, 0, WALL);      // 출입문 앞은 비운다
  for (let x = -W / 2 + W / 24; x < W / 2; x += W / 24) add(x, 3.5, -0.42, 0.08, 6, 0.12, 0, METAL);
  add(0, 5.75, -0.42, W, 0.08, 0.12, 0, METAL); add(0, 2.75, -0.42, W, 0.08, 0.12, 0, METAL);
  // 유리 출입문
  add(0, 1.6, -0.2, 3.5, 2.75, 0.5, 0, DEEP); for (const x of [-1.2, -0.4, 0.4, 1.2]) { add(x, 1.5, 0.08, 0.7, 2.2, 0.06, 0, '#bfe0e6'); add(x + (x < 0 ? 0.24 : -0.24), 1.45, 0.14, 0.05, 0.7, 0.05, 0, '#f4f4f0'); }
  // 시계탑
  add(-6.2, 4.9, -0.4, 2.5, 9.8, 2.2, 0, '#f3eee2'); add(-6.2, 9.9, -0.4, 2.9, 0.3, 2.6, 0, TEAL); add(-6.2, 5.3, 0.74, 0.5, 3.2, 0.1, 0, '#7fb3c4');
  g.add(picture(1.8, 1.8, -6.2, 8.4, 0.74, clock, { transparent: true }));
  // 지붕 위 간판
  for (const x of [-2.7, 0, 2.7]) add(x, 7.6, -0.2, 0.14, 0.7, 0.14, 0, METAL); add(0, 8.35, -0.25, 7.3, 1.3, 0.34, 0, DEEP);
  g.add(picture(7.1, 1.12, 0, 8.35, -0.06, (c, w, h) => { fill(c, TEAL, 0, 0, w, h); text(c, '홍천터미널', w / 2, h * 0.54, h * 0.82, '#ffffff'); }));
  // 타는 곳 지붕과 기둥, 그 아래 그늘
  add(0, 3.62, 2.6, W - 0.6, 0.2, 5.2, 0, '#f2eee3'); add(0, 3.6, 5.2, W - 0.4, 0.42, 0.18, 0, TEAL);
  for (let x = -10.25; x < 11; x += 4.1) { add(x, 1.85, 4.4, 0.2, 3.4, 0.2, 0, METAL); add(x, 3.42, 2.9, 0.14, 0.18, 4.2, 0, METAL); }
  const shade = (x0, x1, z0, z1, y, a) => g.add(flat(x0, x1, z0, z1, y, '#20303a', { transparent: true, opacity: a, depthWrite: false })); shade(-W / 2, W / 2, -0.1, 4.7, 0.26, 0.32);
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.9), new THREE.MeshBasicMaterial({ color: '#20303a', transparent: true, opacity: 0.35, depthWrite: false })); dim.position.set(0, 2.95, 0.32); g.add(dim);
  // 번호, 행선지 안내판, 기다리는 의자
  BAYS.forEach((x, i) => { add(x, 4.25, 5.1, 1.1, 1.1, 0.14, 0, '#ffffff'); g.add(picture(0.96, 0.96, x, 4.25, 5.19, (c, w, h) => { fill(c, '#e8b53a', 0, 0, w, h); text(c, String(i + 1), w / 2, h * 0.54, h * 0.86, '#23343c'); })); });
  add(-0.6, 2.72, 5.15, 2.2, 1.24, 0.16, 0, '#2a3338'); g.add(picture(2.06, 1.1, -0.6, 2.72, 5.24, (c, w, h) => { fill(c, '#141c20', 0, 0, w, h); [['1', '서울'], ['2', '춘천'], ['3', '두촌']].forEach(([n, to], i) => { const y = h * (0.2 + i * 0.3); text(c, n, w * 0.16, y, h * 0.24, '#7fd6c8'); text(c, to, w * 0.56, y, h * 0.24, '#ffc857'); }); }));
  for (const x of [-10, -3.4, 7.4, 12]) for (const k of [-0.62, 0, 0.62]) { add(x + k, 0.7, 1.3, 0.54, 0.1, 0.5, 0, TEAL); add(x + k, 1.02, 1.05, 0.54, 0.56, 0.09, 0, TEAL); add(x + k, 0.45, 1.3, 0.08, 0.42, 0.4, 0, METAL); }
  g.add(many(one, paint(), parts));
  // 버스 칸 바닥선
  g.add(many(one, new THREE.MeshBasicMaterial({ color: '#f2efe4' }), [-6.15, -2.05, 2.05, 6.15, 10.25].map((x) => [x - Math.sin(LEAN) * 4.4, 0.07, 9.6, 0.16, 0.02, 9, LEAN * -1])));
  g.add(ridge({ x0: -75, x1: 75, z: -62, deep: 30, high: 29, color: L.ridge[0], seed: 3.18 }));      // 건물 너머로 보이는 산
  const o = { trunk: L.trunk, crowns: L.crowns }; g.add(...trees([[-16.5, -1, 0.75, 1], [-20.5, -5, 0.9, 3], [16.8, -1, 0.8, 2], [20.5, -4, 0.9, 5]], o));
  // 나란히 선 버스. 2번 칸은 비워 출입문이 보이게 한다. 모형을 못 받으면 빈 칸으로 둔다
  loadModel('assets/models/car_bus.glb').then((m) => {
    if (!m) return;
    for (const i of [0, 2, 3]) { const b = m.clone(true), x = BAYS[i]; b.rotation.y = Math.PI / 2 + LEAN * -1; b.position.set(x - Math.sin(LEAN) * 4.2, 0.05, 9.7); g.add(b); }
  });
  return g;
}
