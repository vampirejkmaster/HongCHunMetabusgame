// 두촌면 철정리 장면(새 지역). 두촌면 땅·홍천읍과 멀리(x=800) 떨어진 별도 마당에 지어 둔다.
// 사용자가 지번으로 알려 준 가게 4곳(철정상회·에덴슈퍼·철정정류장·뚜레한우)만 세운다.
// 땅은 평지로 두었다(철정리 높낮이는 아직 없음). 도로·하천은 가진 자료 범위 안에서만 그린다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { SHOP_BUILDINGS } from './chulleong-data.js';
import { CL_ROADS, CL_RIVERS } from './chulleong-roads-data.js';
import { CL_LANES, CL_STREAMS } from './chulleong-lanes-data.js';
import { buildRoadsOverlay } from './roads.js';

export const CL = { cx: 800, cz: 0 };
export const CL_BOUNDS = { minX: CL.cx - 66, maxX: CL.cx + 66, minZ: CL.cz - 66, maxZ: CL.cz + 66 };
export const CL_SPAWN = { x: CL.cx - 6, z: CL.cz - 44 };   // 가게 4곳이 모인 곳 바로 남쪽

const mat = (c) => makeMat(c);
const COLORS = { 뚜레한우: '#e8c46a', 에덴슈퍼: '#e8735a' };   // 뚜레한우 외관은 노란 벽, 에덴슈퍼는 임시 색
const HEIGHT = { 뚜레한우: 2.4, 에덴슈퍼: 1.8 };   // 1칸=10m라 실제 높이의 약 3배로 키웠다

export function createChulleong(scene) {
  const root = new THREE.Group();
  root.position.set(CL.cx, 0, CL.cz);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), mat('#9fb37a'));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  // 실제 도로·하천(가진 자료 범위 안): 철정리 장면 안쪽 좌표로 평지 위에 입힌다
  const overlay = buildRoadsOverlay(scene, () => 0, { roads: CL_ROADS, rivers: CL_RIVERS, lanes: CL_LANES, streams: CL_STREAMS });
  scene.remove(overlay); root.add(overlay);

  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
  const labelsEl = document.getElementById('labels');
  const tags = [];
  const addTag = (text, x, y, z) => {
    const el = document.createElement('div');
    el.className = 'tag sign';
    el.textContent = text;
    labelsEl.appendChild(el);
    tags.push({ el, pos: new THREE.Vector3(CL.cx + x, y, CL.cz + z) });
  };

  // ---- 건물 데이터가 있는 곳(뚜레한우·에덴슈퍼): 실제 건물 모양을 세운다 ----
  const centers = {};
  SHOP_BUILDINGS.forEach((b) => {
    const pts = [];
    for (let k = 0; k < b.p.length; k += 2) pts.push(new THREE.Vector2(b.p[k] / 10, -b.p[k + 1] / 10));
    const h = HEIGHT[b.name] || 1.7;
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);                     // 모양의 y를 땅의 -z로, 높이를 위(y)로
    const m = new THREE.Mesh(geo, mat(COLORS[b.name] || '#e0b07a'));
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    let cx = 0, cz = 0;
    for (let k = 0; k < b.p.length; k += 2) { cx += b.p[k] / 10; cz += b.p[k + 1] / 10; }
    cx /= b.p.length / 2; cz /= b.p.length / 2;
    centers[b.name] = { x: cx, z: cz, h };
    addTag(`🏪 ${b.name}`, cx, h + 1.6, cz);
  });

  // ---- 뚜레한우: 노란 벽 건물 위의 붉은 간판판(글자·로고 없음) + 마당의 한우 조형 + 물레방아 ----
  const dh = centers['뚜레한우'];
  if (dh) {
    root.add(box(2.6, 0.45, 0.12, mat('#c0392b'), dh.x, dh.h + 0.3, dh.z));
    const yard = new THREE.Group();
    yard.position.set(dh.x + 0.4, 0, dh.z + 2.6);
    yard.add(box(3.6, 0.04, 1.8, mat('#8fb067'), 0, 0.02, 0));                // 마당 잔디
    // 한우: 몸통·머리·다리·뿔 (저폴리)
    const cow = new THREE.Group();
    const hide = mat('#c99a55'), dark = mat('#8a5f2e');
    cow.add(box(0.9, 0.5, 0.42, hide, 0, 0.62, 0));
    cow.add(box(0.36, 0.34, 0.32, hide, 0.58, 0.78, 0));
    cow.add(box(0.14, 0.12, 0.2, dark, 0.8, 0.72, 0));
    [[-0.32, -0.15], [-0.32, 0.15], [0.3, -0.15], [0.3, 0.15]].forEach(([x, z]) => cow.add(box(0.1, 0.4, 0.1, dark, x, 0.2, z)));
    [-0.1, 0.1].forEach((z) => cow.add(box(0.05, 0.12, 0.05, mat('#efe6cf'), 0.56, 1.0, z)));
    cow.add(box(0.05, 0.3, 0.05, dark, -0.5, 0.7, 0));                        // 꼬리
    cow.position.set(-1.0, 0, 0.1);
    cow.rotation.y = -0.4;
    yard.add(cow);
    // 물레방아: 나무 바퀴 + 살
    const wheel = new THREE.Group();
    const wood = mat('#8a5a34');
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 14), wood);
    wheel.add(rim);
    for (let i = 0; i < 4; i++) { const sp = box(0.84, 0.05, 0.05, wood, 0, 0, 0); sp.rotation.z = (i * Math.PI) / 4; wheel.add(sp); }
    wheel.position.set(1.3, 0.5, 0);
    yard.add(wheel);
    yard.add(box(0.5, 0.3, 0.4, mat('#9a9589'), 1.3, 0.15, 0.2));             // 받침 돌
    root.add(yard);
    addTag('🐄 한우 조형', dh.x - 0.6, 2.2, dh.z + 2.7);
  }

  // ---- 철정상회: 건물 자료에 지번이 없어 이웃 필지(1135-1) 옆에 새로 세운 단층 가게 ----
  {
    const g = new THREE.Group();
    g.add(box(1.2, 1.7, 0.9, mat('#d9a441'), 0, 0.85, 0));
    g.add(box(1.4, 0.12, 1.1, mat('#7a4a3a'), 0, 1.76, 0));
    g.add(box(0.5, 0.9, 0.05, mat('#8a6440'), 0.2, 0.45, 0.46));
    g.position.set(-16.5, 0, -52);
    root.add(g);
    addTag('🏪 철정상회', -16.5, 3.0, -52);
  }

  // ---- 철정정류장: 거리뷰 사진을 참고한 초록 유리 승강장 + 뒤의 큰 나무와 돌담 (에덴슈퍼와 뚜레한우 사이 하천 옆 삼거리) ----
  {
    const g = new THREE.Group();
    const green = mat('#2f6b45');
    const glass = new THREE.MeshStandardMaterial({ color: '#a9cbe0', transparent: true, opacity: 0.45, flatShading: true, roughness: 0.3 });
    g.add(box(1.5, 0.06, 0.9, mat('#9d9a90'), 0, 0.03, 0));                   // 바닥
    g.add(box(1.5, 0.14, 0.95, green, 0, 1.45, 0));                           // 지붕
    [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]].forEach(([x, z]) => g.add(box(0.07, 1.4, 0.07, green, x, 0.75, z)));
    g.add(box(1.4, 1.2, 0.04, glass, 0, 0.75, -0.42));                        // 유리 뒷벽
    g.add(box(0.04, 1.2, 0.8, glass, -0.72, 0.75, 0));                        // 유리 옆벽
    g.add(box(0.04, 1.2, 0.8, glass, 0.72, 0.75, 0));
    g.add(box(0.7, 0.45, 0.03, mat('#f3efe2'), 0, 0.85, -0.38));              // 안내판(글자 없음)
    g.add(box(1.0, 0.12, 0.3, mat('#8a6440'), 0, 0.35, -0.2));                // 의자
    g.position.set(16.5, 0, -48.5);
    root.add(g);
    // 뒤쪽: 돌담과 큰 나무
    const stone = mat('#9a9589');
    for (let i = 0; i < 6; i++) root.add(box(0.6, 0.35 + (i % 2) * 0.12, 0.35, stone, 14.9 + i * 0.62, 0.2, -50.1));
    const trunk = mat('#6b4a2e'), leaf = [mat('#2f5a35'), mat('#3c6b3c'), mat('#4a7a3f')];
    const tree = new THREE.Group();
    tree.add(box(0.28, 1.8, 0.28, trunk, 0, 0.9, 0));
    [[0, 2.6, 0, 1.25], [-0.7, 2.2, 0.2, 0.9], [0.7, 2.3, -0.1, 0.95], [0.1, 3.3, 0, 0.8]].forEach(([x, y, z, r], i) => {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), leaf[i % 3]);
      b.position.set(x, y, z); b.castShadow = true; tree.add(b);
    });
    tree.position.set(17.6, 0, -50.8);
    root.add(tree);
    addTag('🚌 철정정류장', 16.5, 2.3, -48.5);
  }

  // ---- 3층 펜션: 철정상회 맞은편(마주 보는 쪽). 철정리 길 자료가 없어 간격 약 10칸(100m 안쪽)을 두고 마주 보게 둔 대략 위치다 ----
  const PEN = { x: -6, z: -52 };
  {
    const g = new THREE.Group();
    const wall = mat('#f1e6d0'), trim = mat('#8a6440'), glassM = mat('#a9cbe0');
    const W = 2.2, D = 1.5, FH = 1.0;                                       // 폭·깊이·한 층 높이(1칸=10m, 눈에 띄게 키움)
    for (let f = 0; f < 3; f++) {
      g.add(box(W, FH, D, wall, 0, FH / 2 + f * FH, 0));
      g.add(box(W + 0.1, 0.06, D + 0.1, trim, 0, (f + 1) * FH, 0));         // 층 사이 띠
      for (let i = 0; i < 3; i++) g.add(box(0.36, 0.42, 0.04, glassM, -0.7 + i * 0.7, f * FH + 0.6, D / 2 + 0.02));   // 창
      if (f > 0) g.add(box(W, 0.08, 0.28, trim, 0, f * FH + 0.04, D / 2 + 0.14));                                      // 발코니
    }
    g.add(box(0.42, 0.7, 0.05, trim, 0, 0.35, D / 2 + 0.03));               // 현관문
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.8, 4), mat('#b5533c'));
    roof.rotation.y = Math.PI / 4; roof.scale.set(1.05, 1, 0.78); roof.position.y = 3 * FH + 0.4; roof.castShadow = true;
    g.add(roof);
    g.position.set(PEN.x, 0, PEN.z);
    g.rotation.y = Math.PI / 2 * -1;                                         // 정문이 서쪽(철정상회 쪽)을 보게
    root.add(g);
    addTag('🏨 3층 펜션', PEN.x, 3 * FH + 1.6, PEN.z);
  }

  // ---- 소린이: 펜션 앞에서 손님(아빠)을 기다리는 어린 아이 캐릭터(새로 만든 저폴리 모형) ----
  const sorini = new THREE.Group();
  {
    const skin = mat('#f3cfae'), hair = mat('#4a3426'), dress = mat('#f08aa0'), shoe = mat('#e8d8b5');
    sorini.add(box(0.34, 0.1, 0.34, mat('#9a9589'), 0, 0.02, 0));
    [-0.07, 0.07].forEach((x) => sorini.add(box(0.1, 0.34, 0.1, skin, x, 0.22, 0)));          // 다리
    [-0.07, 0.07].forEach((x) => sorini.add(box(0.12, 0.06, 0.16, shoe, x, 0.08, 0.02)));
    sorini.add(box(0.3, 0.38, 0.22, dress, 0, 0.58, 0));                                       // 원피스
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), skin); head.position.set(0, 0.97, 0); head.castShadow = true; sorini.add(head);
    const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.235, 1), hair); cap.position.set(0, 1.02, -0.03); cap.scale.set(1, 0.8, 1); sorini.add(cap);
    [-0.2, 0.2].forEach((x) => { const bun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), hair); bun.position.set(x, 1.1, -0.02); sorini.add(bun); });   // 양갈래 머리
    [-0.06, 0.06].forEach((x) => sorini.add(box(0.04, 0.05, 0.02, mat('#2b2b2b'), x, 0.97, 0.21)));   // 눈
    sorini.add(box(0.06, 0.02, 0.02, mat('#e06a6a'), 0, 0.9, 0.21));                            // 입
    const armL = box(0.08, 0.3, 0.08, skin, -0.2, 0.62, 0), armR = box(0.08, 0.3, 0.08, skin, 0.2, 0.62, 0);
    armL.name = 'armL'; armR.name = 'armR';
    sorini.add(armL, armR);
    sorini.position.set(PEN.x - 1.7, 0, PEN.z + 0.3);       // 펜션 정문 앞(서쪽)
    sorini.rotation.y = -Math.PI / 2;                       // 서쪽(길 쪽)을 보고 서 있다
    root.add(sorini);
  }
  const sPos = new THREE.Vector3(CL.cx + PEN.x - 1.7, 1.6, CL.cz + PEN.z + 0.3);
  const speech = document.createElement('div');
  speech.className = 'tag speech';
  speech.style.display = 'none';
  labelsEl.appendChild(speech);
  const LINES = [
    '아빠 어서와~!', '오늘은 일찍 왔네~', '밥 먹었어?', '보고 싶었어, 아빠!', '아빠 오늘도 수고했어~',
    '손 씻고 같이 밥 먹자!', '아빠 안아줘~', '오늘 하루 어땠어?', '아빠 오니까 너무 좋아!', '춥지? 따뜻한 데 들어와~',
  ];
  let lastLine = -1, nextAt = 0, wasNear = false;
  const armL = sorini.getObjectByName('armL'), armR = sorini.getObjectByName('armR');

  scene.add(root);

  const v = new THREE.Vector3();
  function updateLabels(camera, show, playerPos) {
    for (const t of tags) {
      v.copy(t.pos).project(camera);
      const vis = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      t.el.style.display = vis ? '' : 'none';
      if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
    // 소린이: 가까이 가면 반갑게 맞이하는 말을 돌아가며 랜덤으로 한다
    const now = performance.now();
    const near = !!(show && playerPos && Math.hypot(playerPos.x - sPos.x, playerPos.z - sPos.z) < 5);
    if (near && (!wasNear || now > nextAt)) {
      let i; do { i = Math.floor(Math.random() * LINES.length); } while (i === lastLine && LINES.length > 1);
      lastLine = i; speech.textContent = LINES[i]; nextAt = now + 4000;
    }
    wasNear = near;
    const t = now / 1000;
    sorini.position.y = near ? Math.abs(Math.sin(t * 6)) * 0.08 : 0;       // 반가워서 콩콩 뛴다
    armL.rotation.z = near ? Math.sin(t * 9) * 0.9 : 0; armR.rotation.z = near ? -Math.sin(t * 9) * 0.9 : 0;
    if (near && playerPos) sorini.rotation.y = Math.atan2(playerPos.x - sPos.x, playerPos.z - sPos.z);   // 아빠 쪽을 바라본다
    v.copy(sPos).project(camera);
    const vis = near && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    speech.style.display = vis ? '' : 'none';
    if (vis) speech.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
  }
  return { root, ground, updateLabels };
}
