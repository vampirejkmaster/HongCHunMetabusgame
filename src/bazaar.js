// 🧺 5일장 장터: 마을 지도와 떨어진 별도 맵(x=2000). 천장 없이 트였고, 입구 앞 공터에 거래소가 있어요. 상인·손님·천막은 늘 북적이고, 사고팔기·먹거리는 장이 열린 동안만 돼요.
// 좌판 5곳에는 지금 장터에 올라온 물건(내 것 포함)이 실제로 놓여 보이고, 먹거리 노점 4곳에서는 포인트로 간식을 사 먹어요.
// 이 파일은 그림과 자리만 맡고, 장 시간·물건 목록·값은 market.js / snacks.js 가 정해요. 모든 건물은 코드로 그린 모형이에요.
import * as THREE from 'three';
import { makeMat, disposeModel } from './gfx.js';
import { ITEMS } from './items.js';
import { SNACKS } from './snacks.js';
import { buildPriceBoard } from './price-board.js';
import { createVisitors } from './market-visitors.js';
import { townModel } from './house.js';
import { createDress, awningMesh, heaps } from './market-dress.js';

export const BAZAAR = { x: 2000, z: 0, w: 24, d: 13 };         // 마당 가운데와 크기 (서버가 |x| > 3000 은 버려요)
export const BZ_BOUNDS = { minX: BAZAAR.x - 21, maxX: BAZAAR.x + 21, minZ: -10, maxZ: 36.5 };
export const BZ_SPAWN = { x: BAZAAR.x, z: 32 };                // 입구(남쪽), 입구 앞 공터
const GATE_Z = 35;
const SHOUTS = ['골라골라! 싸다 싸!', '뻥이요~ 💥', '홍천 찰옥수수 왔어요!', '덤 하나 더 드릴게!', '뜨끈한 어묵 잡숴 봐요', '오늘 장 마지막 떨이!', '아이고 반가워요!', '한 봉지에 삼천 원!'];
const SHIRTS = ['#4f8fd9', '#9a6bd9', '#d9a84a', '#4fb59a', '#d96b8f', '#7a8a96', '#6bb34f', '#c8554a'];
export const SELLER_STALLS = 10;                      // 좌판 대여 한 회차 최대 인원(STALL_MAX)과 같아야 해요. 5칸씩 두 줄
const ROW_Z = 3.9, STEP = 4.3;
const CROP_COLOR = { corn: '#f2c94c', potato: '#b88a5a', cabbage: '#8fc46a', cucumber: '#4f9a3a', pumpkin: '#e8872b', carrot: '#ee7d2a', garlic: '#efe8d8', spinach: '#3f8a3a', greenonion: '#a9cf7a' };
const AWN = { w: 3.75, back: [2.74, -0.95], front: [2.27, 1.28] };      // 늘어진 천막의 뒤·앞 [높이, 깊이]
const AWNING = ['#d9534f', '#3f7fbf', '#e0a83a', '#4f9a6a', '#9a6bd9'];

const mat = makeMat;
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const WOOD = mat('#9a7448'), WOOD_D = mat('#6e5232'), CLOTH = mat('#f4efe2'), POT = mat('#8d9299');

// 천막 좌판 하나 (바라보는 쪽이 +z)
function buildStall(color, backCloth = true) {
  const g = new THREE.Group(); g.userData.awning = color;
  g.add(box(3.4, 0.8, 1.3, WOOD, 0, 0.4, 0.2));
  g.add(box(3.5, 0.06, 1.4, CLOTH, 0, 0.83, 0.2));
  for (const sx of [-1.8, 1.8]) { g.add(box(0.1, 2.7, 0.1, WOOD_D, sx, 1.35, -0.75)); g.add(box(0.1, 2.2, 0.1, WOOD_D, sx, 1.1, 1.05)); }
  const strip = [mat(color), mat('#f7f3ea')];
  for (let i = 0; i < 7; i++) {
    const s = box(0.52, 0.07, 2.2, strip[i % 2], -1.56 + i * 0.52, 2.5, 0.15);
    s.rotation.x = 0.22; s.userData.plain = true; g.add(s);
  }
  if (backCloth) g.add(box(3.7, 1.5, 0.06, mat(color, { roughness: 1 }), 0, 1.65, -0.78));   // 물건 좌판은 뒤가 트여 있어 어느 쪽에서 봐도 물건이 보여요
  return g;
}

// 먹거리 노점 위에 놓이는 것 (모양만 흉내)
function snackProps(id) {
  const g = new THREE.Group();
  if (id === 'eomuk') {                                  // 어묵 국물 솥 + 꼬치
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 0.45, 10), POT); pot.position.set(0, 1.08, 0.2);
    const soup = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 10), mat('#d9a35c')); soup.position.set(0, 1.3, 0.2);
    g.add(pot, soup);
    for (let i = 0; i < 7; i++) { const s = box(0.04, 0.55, 0.04, mat('#e9dcb6'), Math.cos(i) * 0.3, 1.5, 0.2 + Math.sin(i) * 0.3); s.rotation.z = Math.cos(i) * 0.15; g.add(s, box(0.12, 0.16, 0.05, mat('#f0e7d2'), s.position.x, 1.55, s.position.z)); }
  } else if (id === 'hotteok') {                         // 철판 위 호떡
    g.add(box(1.4, 0.1, 0.9, mat('#3d3d3d'), 0, 0.92, 0.2));
    for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 10), mat(i % 2 ? '#b9772f' : '#c98b3f')); d.position.set(-0.5 + i * 0.25, 1.0, 0.2 + (i % 2) * 0.2 - 0.1); g.add(d); }
  } else if (id === 'corn') {                            // 찜통 + 찐옥수수
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.55, 0.7, 10), mat('#7f8a93')); pot.position.set(-0.6, 1.2, 0.2);
    g.add(pot);
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 6), mat('#f2c94c')); c.rotation.z = Math.PI / 2; c.position.set(0.5 + (i % 2) * 0.1, 0.95 + Math.floor(i / 2) * 0.16, 0.1 + (i % 2) * 0.12); g.add(c); }
  } else {                                               // 메밀전병: 접시 위 말린 전병
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 10), mat('#efe9dc')); plate.position.set(0, 0.92, 0.2); g.add(plate);
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 7), mat(i % 2 ? '#7b6a55' : '#8d7a60')); r.rotation.z = Math.PI / 2; r.rotation.y = i * 0.5; r.position.set(Math.cos(i * 1.1) * 0.25, 1.02, 0.2 + Math.sin(i * 1.1) * 0.2); g.add(r); }
  }
  return g;
}

// 사무소(거래소): 닫혀 있어도 늘 서 있는 작은 오두막
function buildOffice() {
  const g = new THREE.Group();
  g.add(box(3.2, 2.2, 2.2, mat('#d8c9a3'), 0, 1.1, 0));
  const roof = box(3.8, 0.2, 2.8, mat('#7a4f3a'), 0, 2.3, 0); roof.rotation.x = 0.05; g.add(roof);
  g.add(box(1.2, 1.5, 0.08, mat('#6e5232'), -0.6, 0.75, 1.12));
  g.add(box(0.9, 0.8, 0.08, mat('#a9cbe0'), 0.85, 1.2, 1.12));
  g.add(box(0.12, 2.6, 0.12, WOOD_D, 2.1, 1.3, 1.2), box(1.5, 0.9, 0.06, mat('#3b5b46'), 2.1, 2.2, 1.2));   // 칠판 간판
  for (const m of g.children) m.userData.plain = true;      // 품질 '보통'·'높음'에서는 규칙으로 지은 건물(town-rules.js)이 대신 선다
  return g;
}

function addGround(root) {
  const flat = (w, d, color, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color)); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = m.userData.plain = true; root.add(m); return m; };
  const outer = flat(160, 140, '#a9b57a', 0);
  flat(36, 26, '#cdb88f', 0.02).position.z = 2;
  flat(44, 26, '#d6c9a6', 0.02).position.z = 24;               // 입구 앞 공터
  return outer;
}

export function createBazaar(scene, createCharacter) {
  const root = new THREE.Group();
  root.position.set(BAZAAR.x, 0, BAZAAR.z);
  const ground = addGround(root);
  const labelsEl = document.getElementById('labels');
  const tags = [];
  function tag(text, pos, cls = 'tag sign') {
    const el = document.createElement('div'); el.className = cls; el.textContent = text; el.style.display = 'none'; labelsEl.appendChild(el);
    const t = { el, pos, always: false, text }; tags.push(t); return t;
  }
  const place = (obj, lx, lz, ry) => { obj.position.set(lx, 0, lz); obj.rotation.y = ry; return obj; };
  const world = (lx, lz) => ({ x: BAZAAR.x + lx, z: BAZAAR.z + lz });

  // 사무소: 서쪽 끝, 남쪽을 바라봄
  const OFFICE = { x: -9, z: 31 };                               // 입구 앞 공터 왼쪽
  const office = place(buildOffice(), OFFICE.x, OFFICE.z, 0); root.add(office);
  const officeFront = world(OFFICE.x, OFFICE.z + 2);
  tag('🧺 5일장 거래소', new THREE.Vector3(OFFICE.x, 3.4, OFFICE.z));

  // 시세 게시판과 안내원: 입구 앞 공터 오른쪽
  const board = buildPriceBoard(createCharacter, 'fair', 5, 29.5); root.add(board.group);
  tag('📋 시세 안내', board.tagPos).always = true;

  // 북쪽 줄: 먹거리 4곳 (사무소와 겹치지 않게 동쪽으로), 남쪽 줄: 물건 파는 좌판 5곳
  const vendors = [];
  function addVendor(lx, lz, ry) {
    const ch = createCharacter({ shirt: SHIRTS[vendors.length % SHIRTS.length], hat: vendors.length % 2 === 0, hair: '#4a4038' });
    place(ch.root, lx, lz, ry); root.add(ch.root); vendors.push(ch);
  }
  const food = SNACKS.map((s, i) => {
    const lx = -BAZAAR.w / 2 + 5.6 + i * STEP, lz = -ROW_Z + 0.4;
    const st = buildStall(AWNING[i % AWNING.length]); place(st, lx, lz, 0);
    st.add(snackProps(s.id)); root.add(st);
    addVendor(lx, lz - 0.55, 0);
    tag(`${s.emoji} ${s.name} ${s.price}P`, new THREE.Vector3(lx, 3.2, lz)).stall = true;
    return { snack: s, ...world(lx, lz + 1.9) };
  });
  // 좌판 대여 자리 10곳: 앞줄 1~5번, 뒷줄 6~10번. 군청에서 신청한 사람의 자리에만 상인(손님 본인의 이름표)이 서요
  const sellers = Array.from({ length: SELLER_STALLS }, (_, i) => {
    const row2 = i >= 5, k = i % 5;
    const lx = -BAZAAR.w / 2 + 6.6 + k * STEP, lz = row2 ? ROW_Z + 4.4 : ROW_Z - 0.4;
    const st = buildStall(AWNING[(i + 2) % AWNING.length], false); place(st, lx, lz, row2 ? 0 : Math.PI);
    const goods = new THREE.Group(); st.add(goods);
    root.add(st);
    addVendor(lx, row2 ? lz - 0.8 : lz + 0.8, row2 ? 0 : Math.PI);
    const t = tag('', new THREE.Vector3(lx, 3.2, lz)); t.stall = true;
    return { st, goods, tag: t, sig: '', vendor: vendors[vendors.length - 1] };
  });

  sellers.forEach((s) => { s.vendor.root.visible = false; });   // 신청자가 생기기 전엔 빈 좌판

  // 장터 구색: 뒷줄 천막(채소 바구니)
  const produce = [];
  for (let i = 0; i < 5; i++) {
    const st = buildStall(AWNING[(i + 1) % AWNING.length]); place(st, -10 + i * 5.4, -8, 0);
    const colors = Object.values(CROP_COLOR);
    for (let j = 0; j < 4; j++) { const b = box(0.6, 0.35, 0.6, mat(colors[(i + j) % colors.length]), -1.2 + j * 0.8, 1.03, 0.2); b.userData.plain = true; st.add(b); produce.push({ id: Object.keys(CROP_COLOR)[(i + j) % colors.length], n: 14, x: -10 + i * 5.4 - 1.2 + j * 0.8, y: 1.13, z: -7.8 }); }
    root.add(st);
  }
  // 오가는 손님
  const shoppers = [-1, 0.2, 1.2, -0.4, 9.8, 10.6, -6, 0.7, 19, 24, 28].map((lz, i) => {
    const ch = createCharacter({ shirt: SHIRTS[(i + 3) % SHIRTS.length], hat: i % 3 === 0, hair: i % 3 ? '#2f2a26' : null, scale: i === 5 ? 0.75 : 1 });
    ch.root.position.set(-12 + ((i * 7) % 24), 0, lz); root.add(ch.root);
    return { ch, dir: i % 2 ? 1 : -1, speed: 0.9 + (i % 4) * 0.35 };
  });
  const visitors = createVisitors(root, createCharacter, tag, [[-14, 25.5, 14, 25.5], [14, 0.4, -10, 0.4], [-14, 14, 14, 14], [14, 21, -14, 21]]);   // 가족과 아이들
  // 상인들이 외치는 소리 (말풍선)
  const shouts = [0, 1, 2, 3].map((i, k) => {
    const p = vendors[i].root.position;
    const t = tag('', new THREE.Vector3(p.x, 2.7, p.z), 'tag speech');
    return { t, ch: vendors[i], next: 0.5 + k * 1.3, until: 0 };
  });

  // 입구 안내판
  const gate = tag('🧺 홍천 5일장', new THREE.Vector3(0, 4.2, GATE_Z), 'tag sign'); gate.always = true;
  for (const sx of [-1, 1]) root.add(box(0.14, 3, 0.14, WOOD_D, sx * 2.2, 1.5, GATE_Z));
  root.add(box(4.7, 0.5, 0.08, mat('#e8a23a'), 0, 3.1, GATE_Z));

  scene.add(root);
  root.traverse((m) => { if (m.isMesh && m !== ground) m.castShadow = true; });
  // 품질 '보통'·'높음'의 모습: 늘어진 천막, 나무 상자에 쌓인 채소
  const plain = [], stalls = []; root.traverse((m) => { if (m.userData.plain) plain.push(m); if (m.userData.awning) stalls.push(m); });
  const dress = createDress(root, 'bazaar', plain, (g) => {
    for (const st of stalls) { const a = awningMesh(AWN, st.userData.awning); a.position.copy(st.position); a.rotation.copy(st.rotation); g.add(a); }
    for (const o of produce) g.add(box(0.62, 0.22, 0.6, WOOD_D, o.x, 0.97, o.z));
    g.add(heaps(produce, CROP_COLOR), place(townModel('bzoffice', false), OFFICE.x, OFFICE.z, 0));
  });
  let open = false, clock = 0;

  function setOpen(v, closedText = '') {
    open = v;
    gate.text = v ? '🧺 홍천 5일장 · 장이 섰어요!' : `🧺 홍천 5일장 · ${closedText || '장이 닫혔어요'}`;
  }
  function update(dt, near) {
    clock += dt;
    visitors(dt, { x: near.x - BAZAAR.x, z: near.z - BAZAAR.z });
    for (const ch of vendors) ch.update(dt, 0);
    board.update(dt);
    for (const s of shoppers) {
      const p = s.ch.root.position;
      p.x += s.dir * s.speed * dt;
      if (Math.abs(p.x) > 19) { s.dir = -Math.sign(p.x); p.x = Math.sign(p.x) * 19; }
      s.ch.root.rotation.y = s.dir * Math.PI / 2;
      s.ch.update(dt, 0.8);
    }
    for (const s of shouts) {
      if ((s.next -= dt) <= 0) { s.next = 5 + Math.random() * 6; s.until = clock + 2.6; s.t.text = SHOUTS[Math.floor(Math.random() * SHOUTS.length)]; s.ch.wave(); }
      else if (s.until < clock) s.t.text = '';
    }
  }

  // 좌판은 군청에서 신청한 사람의 번호 자리에 놓인다. listings: [{seller, mine, id, grade, qty, price}] (5일장 것만), rent: [{slot, seller, mine}]
  function setStalls(listings, rent = []) {
    sellers.forEach((s, i) => {
      const r = rent.find((x) => x.slot === i + 1), who = r ? r.seller : '', mine = !!r?.mine;
      const ls = r ? listings.filter((l) => (r.mine ? l.mine : !l.mine && l.seller === r.seller)) : [];
      const sig = JSON.stringify([who, mine, ls.map((l) => [l.id, l.grade, l.qty, l.price])]);
      if (sig === s.sig) return; s.sig = sig;
      disposeModel(s.goods); s.goods.clear();      // 1초마다 물건을 견줘 바뀌면 새로 놓으므로, 옛 물건의 메모리를 돌려준다
      ls.slice(0, 5).forEach((l, j) => {
        const x = -1.4 + j * 0.7;
        s.goods.add(box(0.6, 0.28, 0.5, WOOD_D, x, 1.0, 0.2));
        if (dress.on) s.goods.add(heaps([{ id: l.id, n: Math.min(l.qty, 30) / 2, x, y: 1.17, z: 0.2 }], CROP_COLOR));
        else s.goods.add(box(0.54, 0.06 + Math.min(l.qty, 30) * 0.012, 0.44, mat(CROP_COLOR[l.id] || '#c9b27c'), x, 1.14 + Math.min(l.qty, 30) * 0.006, 0.2));
      });
      dress.paint(s.goods);
      s.tag.text = !who ? `🪧 ${i + 1}번 빈 좌판`
        : `${mine ? '⭐ 내 좌판' : `🧺 ${who}`} ${i + 1}번${ls.length ? ' · ' + ls.map((l) => `${ITEMS[l.id]?.emoji ?? '📦'}${l.qty}`).join(' ') : ''}`;
      s.vendor.root.visible = !!who;
    });
  }

  const v = new THREE.Vector3();
  function updateLabels(camera, show, near) {
    for (const t of tags) {
      const p = v.set(BAZAAR.x + t.pos.x, t.pos.y, BAZAAR.z + t.pos.z);
      const dist = Math.hypot(p.x - near.x, p.z - near.z);
      const wanted = show && dist < (t.always ? 38 : t.stall ? 14 : 16);   // 좌판 이름표는 닫힌 날에도 가까이 가면 보여요 (내 좌판 확인용)
      const text = t.text;
      if (t.el.textContent !== text) t.el.textContent = text;
      p.project(camera);
      const vis = wanted && text && p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1;
      t.el.style.display = vis ? '' : 'none';
      if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(p.x * 0.5 + 0.5) * window.innerWidth}px, ${(-p.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
  }
  return {
    enter() { const was = dress.on; dress.enter(); if (was !== dress.on) for (const s of sellers) s.sig = ''; },      // 품질이 바뀌었으면 좌판 물건도 다시 놓는다
    setOpen, setStalls, updateLabels, update, ground,
    get open() { return open; },
    office: officeFront,
    board: { group: board.group, ...world(board.front.x, board.front.z) },
    food,                                  // [{snack, x, z}]
  };
}
