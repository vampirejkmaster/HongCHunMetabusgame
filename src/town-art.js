// 🎨 농협·터미널의 간판과 유리 속 그림. 그림을 모두 한 장에 그려 건물마다 두 덩어리(간판, 유리 속)로만 붙인다. 상표가 아닌 우리 그림이다. 모양은 town-rules.js
import * as THREE from 'three';
import { litAtNight } from './house.js';

const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif', W = 1024, H = 512;
const fill = (c, q, ...r) => { c.fillStyle = q; c.fillRect(...r); };
const text = (c, s, x, y, size, q) => { c.font = `700 ${size}px ${FONT}`; const k = Math.min(1, x * 1.8 / c.measureText(s).width);      // 긴 이름은 판에 맞게 줄인다
  c.font = `700 ${size * k}px ${FONT}`; c.fillStyle = q; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };
// 유리에 비친 빗금
const shine = (c, w, h) => { c.globalAlpha = 0.13; c.fillStyle = '#fff'; for (const x of [0.08, 0.2, 0.62, 0.68]) { c.beginPath(); c.moveTo(w * x + h * 0.45, 0); c.lineTo(w * (x + 0.05) + h * 0.45, 0); c.lineTo(w * (x + 0.05), h); c.lineTo(w * x, h); c.fill(); } c.globalAlpha = 1; };
const room = (c, w, h, top, low, floor) => { const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, top); s.addColorStop(1, low); fill(c, s, 0, 0, w, h); fill(c, floor, 0, h * 0.86, w, h * 0.14); };
// 종묘사 안: 씨앗 봉투 진열대, 비료 포대, 계산대
function shop(c, w, h) {
  room(c, w, h, '#c9b487', '#8a7350', '#6d5a40'); for (let x = w * 0.06; x < w; x += w * 0.24) fill(c, '#fff4d2', x, h * 0.04, w * 0.14, h * 0.035);
  const seeds = ['#e0a63a', '#c9543f', '#6fa552', '#e8dfc4', '#d77f3a', '#5f8f8a'];
  for (let r = 0; r < 3; r++) { const y = h * (0.2 + r * 0.2); fill(c, '#7a5a38', w * 0.03, y + h * 0.13, w * 0.55, h * 0.025); for (let i = 0; i < 15; i++) { const x = w * (0.04 + i * 0.036); fill(c, '#fbf6e6', x, y, w * 0.028, h * 0.13); fill(c, seeds[(i * 2 + r) % 6], x + 1, y + h * 0.04, w * 0.028 - 2, h * 0.06); } }
  fill(c, '#5c452d', w * 0.03, h * 0.79, w * 0.55, h * 0.09);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 2; i++) { fill(c, r % 2 ? '#d9cfae' : '#cbbf98', w * (0.64 + i * 0.085), h * (0.76 - r * 0.1), w * 0.08, h * 0.09); fill(c, '#4f8a55', w * (0.655 + i * 0.085), h * (0.785 - r * 0.1), w * 0.05, h * 0.035); }
  fill(c, '#8a6440', w * 0.83, h * 0.56, w * 0.17, h * 0.3); fill(c, '#a97c50', w * 0.82, h * 0.53, w * 0.18, h * 0.04); fill(c, '#3d4a4a', w * 0.88, h * 0.43, w * 0.07, h * 0.1); shine(c, w, h);
}
function shopDoor(c, w, h) {
  room(c, w, h, '#c2ad82', '#6d5a40', '#6d5a40'); fill(c, '#8a6440', w * 0.1, h * 0.55, w * 0.8, h * 0.25);
  ['#c9543f', '#6fa552', '#e0a63a', '#5f8f8a'].forEach((q, i) => fill(c, q, w * (0.12 + i * 0.2), h * 0.3, w * 0.15, h * 0.16)); fill(c, '#ffffffcc', w * 0.08, h * 0.5, w * 0.84, h * 0.045);
}
// 대합실 안: 긴 의자, 창구, 벽시계
function hall(c, w, h) {
  room(c, w, h, '#cdbd96', '#8c7c5c', '#66594a'); for (const x of [0.12, 0.6]) fill(c, '#fff4d2', w * x, h * 0.05, w * 0.3, h * 0.04);
  c.fillStyle = '#fffdf2'; c.beginPath(); c.arc(w * 0.5, h * 0.25, h * 0.09, 0, 7); c.fill(); fill(c, '#33424a', w * 0.5 - 1, h * 0.18, 3, h * 0.07); fill(c, '#33424a', w * 0.5, h * 0.245, h * 0.05, 3);
  for (let i = 0; i < 4; i++) { fill(c, '#2b7f86', w * (0.05 + i * 0.12), h * 0.5, w * 0.1, h * 0.17); fill(c, '#246a70', w * (0.05 + i * 0.12), h * 0.69, w * 0.1, h * 0.06); }
  fill(c, '#7a5a38', w * 0.6, h * 0.36, w * 0.36, h * 0.5); fill(c, '#e9efe9', w * 0.64, h * 0.42, w * 0.28, h * 0.2); fill(c, '#a97c50', w * 0.58, h * 0.62, w * 0.4, h * 0.04); shine(c, w, h);
}
const hallDoor = (c, w, h) => { hall(c, w, h); fill(c, '#ffffffcc', 0, h * 0.5, w, h * 0.04); };
function coopSign(c, w, h, name) {
  fill(c, '#2c6e49', 0, 0, w, h); fill(c, '#f3e7bd', 0, h * 0.93, w, h * 0.07); text(c, name, w * 0.56, h * 0.49, h * 0.62, '#fffdf2');
  const x = w * 0.17, y = h * 0.5, r = h * 0.27; c.strokeStyle = c.fillStyle = '#d9f0b8'; c.lineWidth = r * 0.16; c.beginPath(); c.moveTo(x, y + r * 0.8); c.lineTo(x, y - r * 0.1); c.stroke();      // 새싹
  for (const q of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + q * r * 0.25, y - r * 0.95, x + q * r * 1.05, y - r * 0.75); c.quadraticCurveTo(x + q * r * 0.95, y + r * 0.1, x, y); c.fill(); }
}
const termSign = (c, w, h, name) => { fill(c, '#1f5d66', 0, 0, w, h); fill(c, '#e8bf45', 0, h * 0.92, w, h * 0.08); text(c, name, w / 2, h * 0.49, h * 0.6, '#fff'); };
const seedSign = (c, w, h) => { fill(c, '#fff8e2', 0, 0, w, h); text(c, '종묘사', w / 2, h * 0.54, h * 0.62, '#2c6e49'); };
const bay = (n) => (c, w, h) => { fill(c, '#e8b53a', 0, 0, w, h); text(c, n, w / 2, h * 0.54, h * 0.8, '#23343c'); };
// 게임에서 하는 일만 적는다: 군청 가는 버스를 무료로 탄다
function busSign(c, w, h) {
  fill(c, '#f7f3e6', 0, 0, w, h); fill(c, '#1f5d66', 0, 0, w, h * 0.2); text(c, '버스 타는 곳', w / 2, h * 0.11, h * 0.12, '#fff');
  fill(c, '#2b7f86', w * 0.2, h * 0.3, w * 0.6, h * 0.22); fill(c, '#d8ecee', w * 0.25, h * 0.34, w * 0.5, h * 0.08); for (const x of [0.33, 0.67]) { c.fillStyle = '#33424a'; c.beginPath(); c.arc(w * x, h * 0.53, h * 0.04, 0, 7); c.fill(); }
  text(c, '홍천군청행', w / 2, h * 0.7, h * 0.14, '#1f5d66'); text(c, '무료', w / 2, h * 0.87, h * 0.13, '#b5532f');
}
function clock(c, w) {
  const r = w / 2; fill(c, '#f3eee2', 0, 0, w, w); c.fillStyle = '#fffdf5'; c.beginPath(); c.arc(r, r, r * 0.9, 0, 7); c.fill(); c.lineWidth = r * 0.12; c.strokeStyle = '#1f5d66'; c.stroke(); c.lineCap = 'round'; c.strokeStyle = '#33424a';
  for (const [a, l, k] of [[5.3, 0.45, 0.13], [1.05, 0.68, 0.09]]) { c.lineWidth = r * k; c.beginPath(); c.moveTo(r, r); c.lineTo(r + Math.sin(a) * r * l, r - Math.cos(a) * r * l); c.stroke(); }
}

// 한 장 안의 자리 [x, y, 가로, 세로]와 그리는 법
const ART = {
  coop: [2, 2, 546, 82, coopSign], terminal: [552, 2, 400, 62, termSign],
  shop: [2, 88, 488, 160, shop], shopDoor: [494, 88, 128, 198, shopDoor], hall: [626, 88, 186, 154, hall], hallDoor: [816, 88, 144, 194, hallDoor],
  busSign: [2, 290, 138, 168, busSign], clock: [144, 290, 72, 72, clock], one: [220, 290, 52, 52, bay('1')], two: [276, 290, 52, 52, bay('2')], seed: [332, 290, 100, 48, seedSign],
};
// 건물마다 붙일 그림 [그림, 가로, 세로, x, y, z, 뒤를 보는지]. x·y·z 는 건물 가운데에서
const SIGNS = {
  coop: [['coop', 4.96, 0.74, 0, 3.2, 3.125], ['seed', 0.62, 0.3, 3.24, 1.55, 2.1]],
  terminal: [['terminal', 3.46, 0.54, 0.35, 3.28, 1.625], ['clock', 0.62, 0.62, -1.75, 3.62, 1.83], ['one', 0.44, 0.44, 3.4, 2.34, 1.42], ['two', 0.44, 0.44, 6.1, 2.34, 1.42], ['busSign', 0.86, 1.05, 5.7, 1.62, -0.34], ['busSign', 0.86, 1.05, 5.7, 1.62, -0.36, true]],
};
const ROOMS = {
  coop: [['shop', 4.44, 1.46, -0.6, 1.25, 2.036], ['shopDoor', 1.16, 1.8, 2.3, 1.08, 2.036]],
  terminal: [['hall', 1.69, 1.4, -0.85, 1.22, 1.536], ['hallDoor', 1.3, 1.76, 1.03, 1.04, 1.536]],
};
function sheet(list, mat) {
  const pos = [], uv = [], normal = [], index = [];
  list.forEach(([id, w, h, x, y, z, back], n) => {
    const s = back ? -1 : 1, [ax, ay, aw, ah] = ART[id];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + a * s * w / 2, y + b * h / 2, z); normal.push(0, 0, s); uv.push((ax + (a > 0 ? aw - 0.5 : 0.5)) / W, 1 - (ay + (b > 0 ? 0.5 : ah - 0.5)) / H); }
    index.push(...[0, 1, 2, 0, 2, 3].map((i) => n * 4 + i));
  });
  const geo = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['uv', uv, 2], ['normal', normal, 3]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); geo.setIndex(index);
  return new THREE.Mesh(geo, mat);
}
// 그림 한 장과 그것을 붙인 모형. models[id] 는 건물 모형 안에 넣는다. setNames: 간판의 이름만 다시 쓴다
export function createTownArt() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const draw = (id, name) => { const [x, y, w, h, f] = ART[id]; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); f(c, w, h, name); c.restore(); };
  for (const id of Object.keys(ART)) draw(id, '');
  // 간판은 그늘에서도 읽히게 빛을 받지 않고, 유리 속은 밤에 불이 켜진다
  const sign = new THREE.MeshBasicMaterial({ map, color: '#cfcfca' }), inside = litAtNight(new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissiveMap: map, emissive: '#e8d0a0' })), last = {};
  const models = Object.fromEntries(Object.keys(SIGNS).map((id) => [id, new THREE.Group().add(sheet(SIGNS[id], sign), sheet(ROOMS[id], inside))]));
  return { models, setNames(names) { for (const [id, name] of Object.entries(names)) if (last[id] !== name) { draw(id, last[id] = name); map.needsUpdate = true; } } };
}
