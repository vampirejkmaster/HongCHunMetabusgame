// 두촌치킨: 두촌면 마을에 있는 동네 치킨집을 닮게 코드로 그린 모형과, 포인트로 치킨을 사 먹는 메뉴.
// 사진을 그대로 옮긴 것이 아니라 "파란 간판 · 노란 글씨 · 단층 상가 · 앞의 자전거와 꽃" 분위기만 따왔어요.
// 전화번호 같은 연락처는 일부러 넣지 않았고, 가격은 임시 값이에요. 실제 가게와 관계없는 비공식 모형입니다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { heightAt } from './world.js';

// 실제 위치 37.8689535, 128.0201353 → 게임 (22, 3.2) (농협 기준 환산, 터미널 서쪽·도로 옆)
export const CHICKEN_SHOP = { id: 'chicken', name: '두촌치킨', emoji: '🍗', x: 22, z: 3.2, rot: -Math.PI / 2 };
export const MENU = [
  { id: 'fried', name: '치킨', emoji: '🍗', price: 15, desc: '바삭한 후라이드' },
  { id: 'yangnyeom', name: '양념치킨', emoji: '🍖', price: 17, desc: '달콤매콤 양념' },
];

const mat = makeMat;
const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
};
const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';

// 파란 간판 그림판: 노란 "치킨" 글자 + 직접 그린 치킨 그림(사진 아님)
function signTexture(big) {
  const W = big ? 1024 : 512, H = big ? 256 : 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#1f3f9e'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2a4fb8'; g.fillRect(0, 0, W, H * 0.12);
  // 치킨 그림: 접시 위 닭다리 두 개
  const px = big ? 150 : 90, py = H / 2, s = big ? 1 : 0.7;
  g.fillStyle = '#f3efe2'; g.beginPath(); g.ellipse(px, py + 20 * s, 110 * s, 62 * s, 0, 0, 7); g.fill();
  g.fillStyle = '#5da23a'; g.beginPath(); g.ellipse(px - 55 * s, py + 25 * s, 34 * s, 20 * s, 0.3, 0, 7); g.fill();
  [[-30, -5, 0.5], [32, 0, -0.5]].forEach(([dx, dy, r]) => {
    g.save(); g.translate(px + dx * s, py + dy * s); g.rotate(r);
    g.fillStyle = '#e0a02c'; g.beginPath(); g.ellipse(0, 0, 46 * s, 30 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#c47d1b'; g.beginPath(); g.ellipse(6 * s, 6 * s, 30 * s, 16 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#f6f1e0'; g.fillRect(-4 * s, 22 * s, 8 * s, 34 * s);
    g.beginPath(); g.arc(0, 58 * s, 8 * s, 0, 7); g.fill();
    g.restore();
  });
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${big ? 120 : 84}px ${FONT}`;
  const tx = big ? 560 : 340;
  g.fillText('두촌', tx - (big ? 120 : 80), H / 2 + 6);
  g.fillStyle = '#ffd92e';
  g.fillText('치킨', tx + (big ? 150 : 90), H / 2 + 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function buildBike() {
  const g = new THREE.Group();
  const tire = mat('#2a2a2a'), frame = mat('#4a3a35');
  [-0.55, 0.55].forEach((x) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 6, 16), tire);
    w.position.set(x, 0.42, 0); g.add(w);
  });
  const bar = box(1.1, 0.06, 0.06, frame, 0, 0.62, 0); bar.rotation.z = 0.12; g.add(bar);
  g.add(box(0.06, 0.55, 0.06, frame, -0.15, 0.65, 0));
  g.add(box(0.06, 0.5, 0.06, frame, 0.55, 0.7, 0));
  g.add(box(0.34, 0.07, 0.1, frame, 0.55, 0.98, 0));   // 손잡이
  g.add(box(0.3, 0.07, 0.14, mat('#1f1f1f'), -0.2, 0.93, 0)); // 안장
  return g;
}

function buildFlowers() {
  const g = new THREE.Group();
  g.add(box(0.9, 0.25, 0.5, mat('#9a5b3a'), 0, 0.125, 0));
  g.add(box(0.84, 0.1, 0.44, mat('#4f8a34'), 0, 0.3, 0));
  const pet = mat('#f08a1c'), pet2 = mat('#f5b21f');
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 0), i % 3 ? pet : pet2);
    s.position.set(-0.32 + (i % 5) * 0.16, 0.42 + (i % 2) * 0.1, -0.12 + Math.floor(i / 5) * 0.24);
    g.add(s);
  }
  return g;
}

export function buildChickenShop() {
  const g = new THREE.Group();
  const wall = mat('#f1ede2'), roofM = mat('#e4dcc6'), rust = mat('#b98b5e'), blue = mat('#1f3f9e'), glass = mat('#9cc3d8');
  const W = 11, D = 4.6;
  g.add(box(W, 3, D, wall, 0, 1.5, 0));
  g.add(box(W + 0.3, 0.2, D + 0.9, mat('#6f6a60'), 0, 3.1, 0.35));            // 앞으로 나온 처마
  g.add(box(W, 1.5, 0.3, roofM, 0, 3.95, -D / 2 + 0.2));                       // 뒤쪽 낡은 철판 벽
  g.add(box(W, 0.1, D, roofM, 0, 3.25, 0));
  g.add(box(W * 0.2, 0.5, 0.05, rust, -3.6, 4.1, -D / 2 + 0.38));             // 녹슨 얼룩
  g.add(box(W * 0.12, 0.7, 0.05, rust, 2.4, 3.9, -D / 2 + 0.38));
  // 큰 간판
  const bigSign = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.9), new THREE.MeshBasicMaterial({ map: signTexture(true) }));
  bigSign.position.set(-1.6, 3.7, D / 2 + 0.55);
  g.add(box(7.7, 2, 0.12, blue, -1.6, 3.7, D / 2 + 0.48), bigSign);
  // 가게 앞면: 유리창(파란 시트 붙임), 문 둘, 오른쪽 파란 패널
  const f = D / 2 + 0.05;
  g.add(box(3.4, 1.9, 0.1, glass, -3.5, 1.6, f));
  const winSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.2), new THREE.MeshBasicMaterial({ map: signTexture(false) }));
  winSign.position.set(-3.5, 1.15, f + 0.07); g.add(winSign);
  g.add(box(1.2, 2.2, 0.1, mat('#5b4f45'), -1, 1.1, f));
  g.add(box(1.1, 2.2, 0.1, mat('#b9dfd8'), 0.3, 1.1, f));                      // 유리문
  g.add(box(0.12, 2.3, 0.14, mat('#a8a08c'), -0.3, 1.15, f + 0.03));
  g.add(box(3.4, 2.3, 0.1, blue, 3.7, 1.35, f));
  const panelSign = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.0), new THREE.MeshBasicMaterial({ map: signTexture(false) }));
  panelSign.position.set(3.7, 1.5, f + 0.07); g.add(panelSign);
  // 작은 조명 두 개
  [-4.6, 0.8].forEach((x) => { g.add(box(0.1, 0.9, 0.1, mat('#bbb'), x, 4.6, -1.8)); g.add(box(0.5, 0.12, 0.3, mat('#d8d8d8'), x, 5.1, -1.7)); });
  // 앞마당
  g.add(box(W + 1, 0.05, 4.2, mat('#aaa79d'), 0, 0.03, D / 2 + 2));
  // 자전거 + 꽃 + 빨간 플라스틱 의자
  const bike = buildBike(); bike.position.set(3.4, 0, D / 2 + 1.5); bike.rotation.y = 0.25; g.add(bike);
  const fl = buildFlowers(); fl.position.set(5.0, 0, D / 2 + 1.1); g.add(fl);
  const red = mat('#d8352f');
  g.add(box(0.7, 0.08, 0.7, red, -5, 0.5, D / 2 + 1.3), box(0.7, 0.7, 0.08, red, -5, 0.9, D / 2 + 0.95));
  [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]].forEach(([x, z]) => g.add(box(0.07, 0.5, 0.07, red, -5 + x, 0.25, D / 2 + 1.3 + z)));
  return g;
}

export function createChicken(scene) {
  const p = CHICKEN_SHOP;
  const g = buildChickenShop();
  g.position.set(p.x, heightAt(p.x, p.z) - 0.05, p.z);
  g.rotation.y = p.rot;
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  scene.add(g);
  g.updateMatrixWorld(true);
  const e = g.localToWorld(new THREE.Vector3(-0.3, 0, 4.6));     // 가게 문 앞
  const el = document.createElement('div');
  el.className = 'tag sign';
  el.textContent = `${p.emoji} ${p.name}`;
  document.getElementById('labels').appendChild(el);
  const pos = new THREE.Vector3(p.x, heightAt(p.x, p.z) + 7, p.z);
  const v = new THREE.Vector3();
  function updateLabels(camera, show) {
    v.copy(pos).project(camera);
    const visible = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && camera.position.distanceTo(pos) < 60;
    el.style.display = visible ? '' : 'none';
    if (visible) el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
  }
  return { updateLabels, entrance: { x: e.x, z: e.z } };
}

// 메뉴 창: 포인트로 사서 바로 먹는 방식(보관함 없음). 먹은 횟수만 기록해요.
export function createChickenUI(trade, body, toast, onChange, onEat) {
  const eaten = { fried: 0, yangnyeom: 0 };
  function restore(s) { if (s && typeof s === 'object') for (const k of Object.keys(eaten)) eaten[k] = Math.max(0, Math.floor(Number(s[k]) || 0)); }
  function buy(it) {
    if (trade.wallet.points < it.price) return `포인트가 모자라요 (${it.price}P 필요)`;
    trade.wallet.points -= it.price;
    eaten[it.id]++;
    onChange();
    onEat?.(it);
    return `${it.emoji} ${it.name} 냠냠! 맛있게 먹었어요 (-${it.price}P)`;
  }
  function render() {
    body.replaceChildren(...MENU.map((it) => {
      const row = document.createElement('div'); row.className = 'trow';
      const info = document.createElement('div'); info.style.flex = '1';
      const n = document.createElement('b'); n.textContent = `${it.emoji} ${it.name}`;
      const s = document.createElement('small'); s.textContent = `${it.price}P · ${it.desc} · 지금까지 ${eaten[it.id]}번 먹었어요`;
      info.append(n, s);
      const btns = document.createElement('div'); btns.className = 'btns';
      const b = document.createElement('button'); b.type = 'button'; b.textContent = '먹기';
      b.onclick = () => { toast(buy(it), 2200); render(); };
      btns.append(b);
      row.append(info, btns);
      return row;
    }));
  }
  return { render, restore, eaten };
}
