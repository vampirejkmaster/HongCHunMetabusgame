// 홍천읍 군청 앞 장면. 두촌면 땅과 멀리(x=400) 떨어진 별도 마당에 지어 둔다.
// 건물 모양은 군청 사진을 참고해 낮은 폴리곤으로 새로 만들었다(사진 파일은 쓰지 않음). 지붕 위 흰 벽에만 홍천군 로고 그림(assets/images/hongcheon-gun-logo.png)을 붙였다.
import * as THREE from 'three';
import { makeMat, currentQuality } from './gfx.js';
import { townModel } from './house.js';
import { createHcTraffic } from './hc-traffic.js';

export const HC = { cx: 400, cz: 0 };
export const HC_BOUNDS = { minX: HC.cx - 24, maxX: HC.cx + 24, minZ: HC.cz - 0.5, maxZ: HC.cz + 19.2 };   // 남쪽은 도로 앞까지만: 차가 다니는 길에는 못 들어간다
export const HC_SPAWN = { x: HC.cx, z: HC.cz + 14 };   // 현관(z=6)에서 8칸 남쪽 — 처음에 건물 전체가 보이게
export const BOARD_POS = { x: HC.cx + 7, z: HC.cz + 9 };

const mat = (c) => makeMat(c);
const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
};

function buildOffice() {
  const g = new THREE.Group();
  const white = mat('#f2f0ea'), glass = mat('#7f9fb3'), dark = mat('#4a5560'), stone = mat('#b9b5aa');
  if (currentQuality() !== 'low') g.add(townModel('office'));      // 규칙으로 지은 건물(town-rules.js). 품질 '낮음'은 아래의 상자로 된 간단한 건물
  else {
    // 1~2층 유리벽 + 층 사이 흰 띠 (사진처럼 가로로 긴 건물)
    g.add(box(30, 2.8, 8, glass, 0, 1.4, 0));
    g.add(box(31, 0.5, 8.6, white, 0, 2.9, 0));
    g.add(box(30, 2.8, 8, glass, 0, 4.4, 0));
    g.add(box(31, 0.7, 8.8, white, 0, 6.15, 0));
    g.add(box(10, 1.6, 5, white, 0, 7.3, 0));      // 지붕 위 가운데 작은 층
    // 창틀 세로선
    for (let i = -14; i <= 14; i += 2) g.add(box(0.12, 5.6, 0.1, dark, i, 2.9, 4.03));
    // 가운데 현관: 튀어나온 지붕과 기둥, 계단
    g.add(box(6, 0.4, 3, white, 0, 3.4, 5.4));
    [-2.6, 2.6].forEach((x) => g.add(box(0.4, 3.2, 0.4, white, x, 1.6, 6.5)));
    g.add(box(3.4, 2.4, 0.1, dark, 0, 1.2, 4.06));
    for (let i = 0; i < 4; i++) g.add(box(7, 0.2, 1.1, stone, 0, 0.1 + i * 0.2, 7.4 - i * 0.7));
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#7fb3a8'));      // 지붕 위 둥근 장식
  dome.position.set(0, 8.1, 0);
  g.add(dome);
  // 지붕 위 안테나
  g.add(box(0.12, 4, 0.12, mat('#cfcfcf'), -9, 8.5, 0));
  return g;
}

// 정문: 양쪽 돌기둥 + 위쪽 파란 현수막판(글자 없음, 이름표는 화면에서 따로)
function buildGate(side) {
  const g = new THREE.Group();
  const stone = mat('#a7a79e'), blue = mat('#2d4d8f');
  g.add(box(1.2, 4, 1.2, stone, -3.4, 2, 0));
  g.add(box(1.2, 4, 1.2, stone, 3.4, 2, 0));
  g.add(box(8.2, 1.3, 0.5, blue, 0, 4.1, 0));
  g.add(box(8.4, 0.2, 0.7, stone, 0, 3.4, 0));
  g.position.x = side;
  return g;
}

const TREE_MAT = mat('#3f6a46');   // 모든 나무가 함께 쓰는 잎 재질 (계절 색 바꿈용)
function tree(x, z, s = 1) {
  const g = new THREE.Group();
  g.add(box(0.3 * s, 1.2 * s, 0.3 * s, mat('#6b4a2d'), 0, 0.6 * s, 0));
  const c = new THREE.Mesh(new THREE.ConeGeometry(1.2 * s, 3.2 * s, 7), TREE_MAT);
  c.position.y = 2.6 * s; g.add(c);
  g.position.set(x, 0, z);
  return g;
}

// 군청 지붕 위 캐릭터 한 쌍. 사진 속 마스코트를 흉내 내 새로 만든 낮은 폴리곤 모형이다
// (검은 몸·큰 눈·회색 부리, 한 마리는 분홍 꽃, 다른 한 마리는 초록 깃). 공식 그림과 배의 무늬(로고)는 넣지 않았다.
function buildBird(kind) {
  const g = new THREE.Group();
  const navy = mat('#1f2a3a'), white = mat('#f6f6f2'), black = mat('#0d0d10'), grey = mat('#8a8d93');
  const sph = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), m);
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o;
  };
  g.add(sph(0.7, navy, 0, 1.0, 0, 1, 1.15, 0.9));                  // 몸
  g.add(sph(0.42, white, 0, 0.95, 0.5, 1, 1.1, 0.5));               // 하얀 배
  g.add(sph(0.95, navy, 0, 2.35, 0, 1.15, 1, 1));                   // 큰 머리
  [-0.42, 0.42].forEach((x) => {
    g.add(sph(0.3, white, x, 2.4, 0.78, 1, 1.2, 0.5));              // 눈 흰자
    g.add(sph(0.18, black, x, 2.4, 0.95, 1, 1.25, 0.5));            // 눈동자
    g.add(sph(0.14, kind === 'flower' ? mat('#e99bb8') : white, x * 1.5, 1.95, 0.82, 1, 0.7, 0.4)); // 볼
  });
  g.add(sph(0.26, grey, 0, 2.05, 1.0, 1.3, 0.8, 0.9));              // 부리
  [-0.75, 0.75].forEach((x) => g.add(sph(0.3, white, x, 1.1, 0.1, 0.5, 1.3, 1)));   // 날개 끝
  [-0.3, 0.3].forEach((x) => g.add(box(0.28, 0.5, 0.3, navy, x, 0.25, 0.1)));       // 다리
  g.add(box(0.15, 0.1, 1.0, white, 0, 0.8, -0.9));                  // 꼬리
  if (kind === 'flower') {
    const pink = mat('#e99bb8');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.add(sph(0.32, pink, 0.55 + Math.cos(a) * 0.3, 3.15 + Math.sin(a) * 0.3, 0.1, 1, 1, 0.5));
    }
    g.add(sph(0.12, mat('#f0c63c'), 0.55, 3.15, 0.3));
  } else {
    const green = mat('#2f7a46');
    [-0.35, 0, 0.35].forEach((x, i) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9 - Math.abs(x) * 0.8, 5), green);
      c.position.set(x, 3.55 - Math.abs(x) * 0.4, 0); c.rotation.z = -x * 0.6; g.add(c);
    });
  }
  g.scale.setScalar(1.25);
  return g;
}

function buildBoard() {
  const g = new THREE.Group();
  const wood = mat('#8a6440');
  g.add(box(0.2, 2.6, 0.2, wood, -1.1, 1.3, 0));
  g.add(box(0.2, 2.6, 0.2, wood, 1.1, 1.3, 0));
  g.add(box(2.8, 1.9, 0.18, mat('#f7f3ea'), 0, 2.0, 0));
  g.add(box(3.0, 0.15, 0.3, wood, 0, 3.0, 0));
  // 붙어 있는 종이들
  [[-0.8, 2.4, '#ffe7a8'], [0.5, 2.5, '#cfe6ff'], [-0.4, 1.6, '#d9f0c8'], [0.8, 1.7, '#ffd0d0']].forEach(([x, y, c]) => g.add(box(0.7, 0.55, 0.05, mat(c), x, y, 0.12)));
  return g;
}

export function createHongcheon(scene) {
  const root = new THREE.Group();
  root.position.set(HC.cx, 0, HC.cz);
  const groundMat = mat('#9fb37a');
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  // 도로(앞), 마당(포장), 중앙 길
  const asphalt = box(120, 0.06, 7, mat('#6d6f72'), 0, 0.03, 23);
  root.add(asphalt);
  root.add(box(46, 0.06, 13, mat('#c9c4b5'), 0, 0.04, 6.5));
  root.add(box(5, 0.07, 13, mat('#d8b9a5'), 0, 0.05, 6.5));
  for (let x = -50; x <= 50; x += 6) root.add(box(2.4, 0.07, 0.25, mat('#f1f1f1'), x, 0.07, 23));
  // 군청과 정문, 담장
  const office = buildOffice(); office.position.set(0, 0, -6); root.add(office);
  [['flower', -5.8], ['crest', 5.8]].forEach(([k, x]) => {
    const b = buildBird(k); b.position.set(x, 0, 0.8); root.add(b);   // 현관 계단 양옆 땅 위
  });
  // 지붕 위 흰 벽(앞면)에 홍천군 로고. 비율은 그림 그대로(1019x374)
  new THREE.TextureLoader().load('./assets/images/hongcheon-gun-logo.png', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    const h = 1.3, logo = new THREE.Mesh(new THREE.PlaneGeometry(h * 1019 / 374, h), new THREE.MeshBasicMaterial({ map: tex }));
    logo.position.set(0, 7.3, -3.47); root.add(logo);   // 지붕 위 흰 벽 앞면(z=-6+2.5)보다 살짝 앞
  });
  const g1 = buildGate(-13), g2 = buildGate(13);
  [g1, g2].forEach((g) => { g.position.z = 13; root.add(g); });
  const wallM = mat('#b2afa4');
  root.add(box(9, 1.2, 0.5, wallM, -20, 0.6, 13), box(9, 1.2, 0.5, wallM, 20, 0.6, 13));
  // 뒷산: 군청 뒤로 솟은 숲
  const hillMat = mat('#4e7050');
  const hill = new THREE.Mesh(new THREE.ConeGeometry(55, 22, 9), hillMat);
  hill.position.set(0, 10, -45); hill.scale.set(1.6, 1, 0.8); root.add(hill);
  for (let i = 0; i < 40; i++) root.add(tree(-40 + (i * 37) % 80, -14 - ((i * 53) % 18), 0.9 + (i % 3) * 0.2));
  [[-8, 3], [8, 3], [-15, 7], [15, 7], [-24, 12], [24, 12]].forEach(([x, z]) => root.add(tree(x, z, 0.8)));
  // 게시판
  const board = buildBoard();
  board.position.set(BOARD_POS.x - HC.cx, 0, BOARD_POS.z - HC.cz);
  board.rotation.y = -0.25;
  root.add(board);
  board.traverse((m) => { if (m.isMesh) m.userData.spot = 'board'; });

  root.traverse((m) => { if (m.isMesh) { m.castShadow = m !== ground; m.receiveShadow = true; } });
  scene.add(root);

  // 글자 이름표 (공식 로고 없이 글자만)
  const labelsEl = document.getElementById('labels');
  const mk = (text, x, y, z) => {
    const el = document.createElement('div');
    el.className = 'tag sign';
    el.textContent = text;
    labelsEl.appendChild(el);
    return { el, pos: new THREE.Vector3(HC.cx + x, y, HC.cz + z) };
  };
  const tags = [mk('🏛️ 군청 (홍천읍)', 0, 11, -6), mk('📋 공지 게시판', BOARD_POS.x - HC.cx, 3.8, BOARD_POS.z - HC.cz)];
  const v = new THREE.Vector3();
  function updateLabels(camera, show) {
    for (const t of tags) {
      v.copy(t.pos).project(camera);
      const vis = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      t.el.style.display = vis ? '' : 'none';
      if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
  }
  const traffic = createHcTraffic(root);
  return { root, ground, groundMat, hillMat, treeMat: TREE_MAT, updateLabels, traffic };
}
