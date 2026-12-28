// 두촌치킨: 두촌면 마을에 있는 동네 치킨집을 닮게 코드로 그린 모형과, 포인트로 치킨을 사 먹는 메뉴.
// 사진을 그대로 옮긴 것이 아니라 "파란 간판 · 노란 글씨 · 단층 상가 · 앞의 자전거와 꽃" 분위기만 따왔어요.
// 전화번호 같은 연락처는 일부러 넣지 않았고, 가격은 임시 값이에요. 실제 가게와 관계없는 비공식 모형입니다.
import * as THREE from 'three';
import { makeMat, currentQuality } from './gfx.js';
import { townModel } from './house.js';
import { heightAt } from './world.js';
import { BITES, EAT_SEC, eatPose } from './character.js';
import { CHICKEN_AT, CHICKEN_SEAT, CHICKEN_TABLES } from './solids.js';

// 실제 위치 37.8689535, 128.0201353 → 게임 (22, 3.2) (농협 기준 환산, 터미널 서쪽·도로 옆)
export const CHICKEN_SHOP = { id: 'chicken', name: '두촌치킨', emoji: '🍗', ...CHICKEN_AT };
export const MENU = [
  { id: 'fried', name: '치킨', emoji: '🍗', price: 15, desc: '바삭한 후라이드' },
  { id: 'yangnyeom', name: '양념치킨', emoji: '🍖', price: 17, desc: '달콤매콤 양념' },
  { id: 'beer', name: '홍천 생맥주', emoji: '🍺', price: 5, desc: '거품 가득 시원한 한 잔' },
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
  const W = 11, D = 4.6, rich = currentQuality() !== 'low';      // 품질 '낮음'은 상자로 된 간단한 가게
  if (rich) g.add(townModel('chicken'));
  else g.add(box(W, 3, D, wall, 0, 1.5, 0),
    box(W + 0.3, 0.2, D + 0.9, mat('#6f6a60'), 0, 3.1, 0.35),            // 앞으로 나온 처마
    box(W, 1.5, 0.3, roofM, 0, 3.95, -D / 2 + 0.2),                       // 뒤쪽 낡은 철판 벽
    box(W, 0.1, D, roofM, 0, 3.25, 0),
    box(W * 0.2, 0.5, 0.05, rust, -3.6, 4.1, -D / 2 + 0.38),             // 녹슨 얼룩
    box(W * 0.12, 0.7, 0.05, rust, 2.4, 3.9, -D / 2 + 0.38));
  // 큰 간판. 새 가게에서는 처마가 간판을 가로지르지 않게 처마 앞에 단다
  const signZ = D / 2 + (rich ? 0.86 : 0.48);
  const bigSign = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.9), new THREE.MeshBasicMaterial({ map: signTexture(true) }));
  bigSign.position.set(-1.6, 3.7, signZ + 0.07);
  g.add(box(7.7, 2, 0.12, blue, -1.6, 3.7, signZ), bigSign);
  // 가게 앞면: 유리창(파란 시트 붙임), 문 둘, 오른쪽 파란 패널
  const f = D / 2 + 0.05;
  if (!rich) g.add(box(3.4, 1.9, 0.1, glass, -3.5, 1.6, f));
  const winSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.2), new THREE.MeshBasicMaterial({ map: signTexture(false) }));
  winSign.position.set(-3.5, 1.15, f + 0.07); g.add(winSign);
  if (!rich) g.add(box(1.2, 2.2, 0.1, mat('#5b4f45'), -1, 1.1, f), box(1.1, 2.2, 0.1, mat('#b9dfd8'), 0.3, 1.1, f), box(0.12, 2.3, 0.14, mat('#a8a08c'), -0.3, 1.15, f + 0.03), box(3.4, 2.3, 0.1, blue, 3.7, 1.35, f));      // 쇠문, 유리문, 문 사이 기둥, 파란 패널
  const panelSign = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.0), new THREE.MeshBasicMaterial({ map: signTexture(false) }));
  panelSign.position.set(3.7, 1.5, f + 0.07); g.add(panelSign);
  // 작은 조명 두 개
  [-4.6, 0.8].forEach((x) => { g.add(box(0.1, 0.9, 0.1, mat('#bbb'), x, 4.6, -1.8)); g.add(box(0.5, 0.12, 0.3, mat('#d8d8d8'), x, 5.1, -1.7)); });
  // 앞마당
  g.add(box(W + 1, 0.05, 4.2, mat('#aaa79d'), 0, 0.03, D / 2 + 2), box(W + 1, 0.05, 5.6, mat('#b3ad9f'), 0, 0.03, D / 2 + 6.9));
  // 자전거 + 꽃 + 빨간 플라스틱 의자
  const bike = buildBike(); bike.position.set(3.4, 0, D / 2 + 1.5); bike.rotation.y = 0.25; g.add(bike);
  const fl = buildFlowers(); fl.position.set(5.0, 0, D / 2 + 1.1); g.add(fl);
  const red = mat('#d8352f');
  g.add(box(0.7, 0.08, 0.7, red, -5, 0.5, D / 2 + 1.3), box(0.7, 0.7, 0.08, red, -5, 0.9, D / 2 + 0.95));
  [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]].forEach(([x, z]) => g.add(box(0.07, 0.5, 0.07, red, -5 + x, 0.25, D / 2 + 1.3 + z)));
  return g;
}

// ---- 앞마당 테이블과 먹거리 ----
const cyl = (r1, r2, h, m, x = 0, y = 0, z = 0, n = 12) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); c.position.set(x, y, z); return c; };
export function buildTable() {
  const g = new THREE.Group(), red = mat('#d8352f'), top = mat('#f4efe2'), leg = mat('#8d8a82');
  g.add(box(1.1, 0.06, 1.1, top, 0, 0.72, 0), cyl(0.05, 0.05, 0.7, leg, 0, 0.36, 0), cyl(0.3, 0.32, 0.05, leg, 0, 0.05, 0));
  g.add(box(0.66, 0.07, 0.6, red, 0, 0.47, CHICKEN_SEAT), box(0.66, 0.6, 0.07, red, 0, 0.8, CHICKEN_SEAT - 0.3));        // 앉는 의자
  for (const x of [-0.27, 0.27]) for (const z of [-0.25, 0.25]) g.add(box(0.06, 0.46, 0.06, red, x, 0.23, CHICKEN_SEAT + z));
  g.add(cyl(0.25, 0.25, 0.07, red, 0, 0.47, 1), cyl(0.05, 0.16, 0.44, red, 0, 0.23, 1));                                 // 맞은편 둥근 의자
  return g;
}
const SKIN = { fried: '#d9942f', yangnyeom: '#b8361c' };
// 닭다리: 원점이 쥐는 뼈 끝, 위쪽이 살
function buildLeg(id) {
  const g = new THREE.Group(), bone = mat('#f6f1e0'), meat = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat(SKIN[id]));
  meat.scale.set(0.9, 1.35, 0.9); meat.position.y = 0.2; meat.name = 'meat';
  g.add(cyl(0.022, 0.022, 0.2, bone, 0, 0.02, 0, 6), meat);
  return g;
}
export function buildPlate(id, piece = buildLeg, radish = true) {
  const g = new THREE.Group(); g.add(cyl(0.34, 0.26, 0.05, mat('#ffffff'), 0, 0.025, 0, 16));
  g.userData.legs = Array.from({ length: BITES }, (_, i) => { const l = piece(id), a = i * Math.PI / 2 + 0.4; l.position.set(Math.cos(a) * 0.12, 0.11, Math.sin(a) * 0.12); l.rotation.set(0, -a, Math.PI / 2 + 0.25); l.scale.setScalar(1.1); g.add(l); return l; });
  if (radish) g.add(box(0.12, 0.08, 0.12, mat('#f3f0d8'), 0.02, 0.09, 0));                                                          // 치킨무
  return g;
}
// 생맥주잔: 원점이 손잡이를 쥔 자리, 잔은 그 왼쪽
export function buildMug(liquid = '#f59a00', top = '#fffdf4') {
  const g = new THREE.Group(), glass = makeMat('#e8f4f8', { transparent: true, opacity: 0.2, roughness: 0.2, depthWrite: false });
  const beer = cyl(0.105, 0.1, 0.27, mat(liquid), 0, 0.135, 0), foam = cyl(0.115, 0.11, 0.07, mat(top), 0, 0.3, 0);
  const cup = new THREE.Group(); cup.position.set(-0.17, -0.15, 0); cup.add(beer, foam, cyl(0.13, 0.12, 0.34, glass, 0, 0.17, 0));
  for (const [w, h, x, y] of [[0.08, 0.035, 0.15, 0.24], [0.08, 0.035, 0.15, 0.08], [0.035, 0.19, 0.18, 0.16]]) cup.add(box(w, h, 0.05, glass, x, y, 0));
  g.add(cup);
  // left: 남은 맥주 1~0
  g.userData.fill = (left) => { beer.scale.y = Math.max(0.03, left); beer.position.y = 0.135 * beer.scale.y; foam.position.y = 0.27 * beer.scale.y + 0.03; foam.scale.y = left > 0.05 ? 1 : 0.3; };
  return g;
}
const drop = (o) => { o?.removeFromParent(); o?.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); };

// 테이블에 앉아 먹기(두촌치킨과 꽁꽁축제 시장이 함께 쓴다). sets: 화면에 놓인 테이블들, player: createCharacter 가 돌려준 것, facing: 앉아서 보는 쪽
// 마실 것(drinks)은 'beer', 나머지는 'chicken' 동작으로 먹는다. plate 의 조각과 piece 에는 'meat' 라는 이름의 살이 있어야 한다
export function createDining(sets, player, { facing, plate: makePlate = buildPlate, piece = buildLeg, mug: makeMug = buildMug, drinks = ['beer'], cheers = '으아!~ 정말 시원하다!!' } = {}) {
  const v = new THREE.Vector3();
  const tables = sets.map((t) => { t.updateWorldMatrix(true, false); const c = t.getWorldPosition(new THREE.Vector3()), s = t.localToWorld(new THREE.Vector3(0, 0, CHICKEN_SEAT)); return { x: c.x, z: c.z, seat: { x: s.x, z: s.z } }; });
  let at = -1, kind = null, plate = null, mug = null, hand = null, cheer = 0, full = 1;     // 앉은 테이블, 먹고 있는 것, 테이블 위의 접시·잔, 손에 든 것, '시원하다' 말풍선이 남은 초
  const bubble = document.createElement('div'); bubble.className = 'speech'; bubble.style.display = 'none';
  document.getElementById('labels').appendChild(bubble);
  const put = (o, x, z) => { o.traverse((m) => { if (m.isMesh) m.castShadow = true; }); o.position.set(x, 0.75, z); sets[at].add(o); };
  // 주문한 것을 내놓고 먹기 시작한다
  function serve(id) {
    if (at < 0) return;
    cheer = 0; kind = id;
    if (drinks.includes(id)) { drop(mug); mug = hand = makeMug(id); player.eat('beer', hand); }
    else { drop(plate); plate = makePlate(id); put(plate, 0, -0.12); hand = piece(id); full = hand.getObjectByName('meat').scale.y; player.eat('chicken', hand); }
  }
  function leave() { player.eat(null); for (const o of [plate, mug, hand]) drop(o); plate = mug = hand = kind = null; cheer = 0; at = -1; bubble.style.display = 'none'; }
  function update(dt, camera) {
    if (at < 0) return;
    cheer = Math.max(0, cheer - dt);
    const t = player.eating;
    if (drinks.includes(kind)) {
      if (t >= 0) mug.userData.fill(1 - Math.min(1, Math.max(0, (t - 1) / 1.7)));
      if (t >= 3) cheer = 3;                                                            // 잔을 내리면서 한마디
      if (t < 0) { mug.quaternion.identity(); put(mug, 0.5, 0.05); mug.position.y = 0.9; hand = kind = null; }   // 빈 잔은 테이블에
    } else if (kind) {
      const n = t < 0 ? BITES : Math.floor(t / (EAT_SEC.chicken / BITES));                 // 한 입마다 접시에서 하나씩 줄어든다
      plate.userData.legs.forEach((l, i) => { if (i <= n) l.getObjectByName('meat').visible = false; });
      if (t < 0) { drop(hand); hand = kind = null; } else hand.getObjectByName('meat').scale.y = eatPose('chicken', t).lift > 0.95 ? full * 0.78 : full;
    }
    const text = cheer > 0 ? cheers : kind && !drinks.includes(kind) ? '냠냠! 맛있다!' : '';
    v.copy(player.root.position); v.y += 2.2; v.project(camera);
    const show = !!text && v.z < 1;
    bubble.style.display = show ? '' : 'none';
    if (show) { if (bubble.textContent !== text) bubble.textContent = text; bubble.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`; }
  }
  return {
    serve, leave, update, tables, facing,
    // 옆에 있는 테이블 번호, 없으면 -1
    near(q) { let b = -1, d = 2; tables.forEach((t, i) => { const k = Math.hypot(q.x - t.x, q.z - t.z); if (k < d) { d = k; b = i; } }); return b; },
    sit(i) { at = i; },
    get seated() { return at >= 0; },
    get busy() { return !!kind; },
  };
}

export function createChicken(scene, player) {
  const p = CHICKEN_SHOP;
  const g = buildChickenShop();
  g.position.set(p.x, heightAt(p.x, p.z) - 0.05, p.z);
  g.rotation.y = p.rot;
  const sets = CHICKEN_TABLES.map(([x, z]) => { const t = buildTable(); t.position.set(x, 0.05, z); g.add(t); return t; });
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
  // 앉기·먹기에 가게 이름표와 문 앞 자리를 더한다 (seated·busy 가 그때그때 값이라 펼치지 않는다)
  return Object.assign(createDining(sets, player, { facing: p.rot }), { updateLabels, entrance: { x: e.x, z: e.z } });
}

// 주문하기: 포인트를 내고 먹은 횟수를 센다. 고르지 않았거나 모자라면 그대로 두고 까닭을 돌려준다
export function order(wallet, eaten, id) {
  const it = MENU.find((m) => m.id === id);
  if (!it) return { ok: false, msg: '먼저 메뉴를 골라 주세요' };
  if (!(wallet.points >= it.price)) return { ok: false, msg: `포인트가 모자라요 (${it.price}P 필요)` };
  wallet.points -= it.price; eaten[id]++;
  return { ok: true, msg: `${it.emoji} ${it.name} 나왔어요! (-${it.price}P)` };
}

// 메뉴 창: 하나를 고르고 주문하기를 누르면 테이블에 나온다(보관함 없음). 먹은 횟수만 기록해요.
export function createChickenUI(trade, body, toast, onOrder) {
  const eaten = Object.fromEntries(MENU.map((m) => [m.id, 0]));
  const home = { menu: MENU, eaten, order: (id) => order(trade.wallet, eaten, id) };
  let shop = home, pick = null;      // shop: 지금 앉은 가게 { title, menu, eaten, order }
  function restore(s) { if (s && typeof s === 'object') for (const k of Object.keys(eaten)) eaten[k] = Math.max(0, Math.floor(Number(s[k]) || 0)); }
  function draw() {
    const it = shop.menu.find((m) => m.id === pick);
    body.innerHTML = shop.menu.map((m) => `<label class="trow menu-row"><input type="radio" name="chicken-menu" value="${m.id}"${m.id === pick ? ' checked' : ''}><div><b>${m.emoji} ${m.name}</b><small>${m.price}P · ${m.desc} · 지금까지 ${shop.eaten[m.id]}번</small></div></label>`).join('')
      + `<button type="button" class="primary"${it ? '' : ' disabled'}>${it ? `주문하기 (${it.price}P)` : '메뉴를 골라 주세요'}</button>`;
  }
  body.addEventListener('change', (e) => { pick = e.target.value; draw(); body.querySelector('input:checked')?.focus(); });
  body.addEventListener('click', (e) => {
    if (!e.target.closest('.primary')) return;
    const id = pick, r = shop.order(id);
    toast(r.msg, 2000);
    if (r.ok) onOrder(id);
  });
  return { render(at) { shop = at ?? home; pick = shop.menu.length === 1 ? shop.menu[0].id : null; draw(); }, restore, eaten };
}
