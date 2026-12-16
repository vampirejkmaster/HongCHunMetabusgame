// 두촌면 자은리 풍경.
// 땅의 "높낮이"만 실제 자료(국토지리정보원 공개 DEM, 90m 간격)를 쓴다.
// 나무·냇물·밭·건물 위치는 아직 임시 배치다.
import * as THREE from 'three';
import { TERRAIN } from './terrain-data.js';

export const WORLD_SIZE = 140;      // 땅 한 변 길이 (게임 1칸 = 실제 약 10m)
export const WALK_RADIUS = 42;      // 캐릭터가 걸을 수 있는 반지름
// 농지(울타리 친 밭) 범위. 이 안에 있어야 재배를 시작할 수 있다.
export const FARM = { minX: -17, maxX: -6, minZ: 6.5, maxZ: 14.5 };

// 구운 높이 표에서 값을 읽는다 (칸 사이는 부드럽게 이어 붙임)
function baseHeight(x, z) {
  const { x0, step, n, data } = TERRAIN;
  const fx = Math.min(n - 1.001, Math.max(0, (x - x0) / step));
  const fz = Math.min(n - 1.001, Math.max(0, (z - x0) / step));
  const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
  const h = (i, j) => data[j * n + i];
  const top = h(ix, iz) * (1 - tx) + h(ix + 1, iz) * tx;
  const bot = h(ix, iz + 1) * (1 - tx) + h(ix + 1, iz + 1) * tx;
  return top * (1 - tz) + bot * tz + Math.sin(x * 0.7) * Math.cos(z * 0.6) * 0.06; // 잔무늬
}

// 건물·밭 자리는 평평하게 다진다 (flat 안은 완전 평지, blend까지 서서히 원래 지형으로)
const PADS = [
  { x: 28, z: 8, flat: 17, blend: 28, h: 0 },     // 마을(농협·학교·터미널), 기준 고도
  { x: -12, z: 10.5, flat: 8, blend: 15, h: null }, // 농지
  { x: -14, z: -12, flat: 5, blend: 10, h: null },  // 농가
];
PADS.forEach((p) => { if (p.h === null) p.h = baseHeight(p.x, p.z); });
const smooth = (t) => t * t * (3 - 2 * t);

// 하천(임시 위치): 실제 골짜기 바닥을 따라 동쪽으로 흐르게 두었다
export function streamX(z) { return 55 + Math.sin(z * 0.06) * 4; }
const nearStream = (x, z) => Math.abs(x - streamX(z));

// 지형 높이
export function heightAt(x, z) {
  let h = baseHeight(x, z);
  for (const p of PADS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d >= p.blend) continue;
    const t = d <= p.flat ? 1 : 1 - smooth((d - p.flat) / (p.blend - p.flat));
    h += (p.h - h) * t;
  }
  const c = nearStream(x, z);
  if (c < 3.5) h -= 0.5 * (1 - smooth(c / 3.5));   // 하천 바닥을 살짝 판다
  return h;
}
// 하천을 판 자국을 뺀 높이 (물 높이 계산용)
function bankHeight(x, z) { return heightAt(x, z) + (nearStream(x, z) < 3.5 ? 0.5 * (1 - smooth(nearStream(x, z) / 3.5)) : 0); }

// 정해진 씨앗으로 매번 같은 배치를 만드는 난수
function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const mat = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95 });

export function buildWorld(scene) {
  const rand = seeded(42);
  const groundMeshes = [];

  // ---------- 땅 ----------
  const seg = 70;
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = [];
  const cGrass = new THREE.Color('#7f9a52');
  const cMeadow = new THREE.Color('#a9a56e');
  const cHill = new THREE.Color('#4e6b3c');
  const cPath = new THREE.Color('#bfae86');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    let c = cGrass.clone().lerp(cMeadow, 0.5 + 0.5 * Math.sin(x * 0.2 + z * 0.13));
    if (h > 2.5) c = c.lerp(cHill, Math.min(1, (h - 2.5) / 7));
    if (Math.abs(z + 2 - Math.sin(x * 0.07) * 3) < 2.2 && Math.abs(x) < 40) c = cPath.clone(); // 흙길
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  ground.receiveShadow = true;
  ground.name = 'ground';
  scene.add(ground);
  groundMeshes.push(ground);

  // ---------- 냇물 ----------
  const water = new THREE.Group();
  const wMat = new THREE.MeshStandardMaterial({ color: '#6fa6c0', flatShading: true, roughness: 0.3, transparent: true, opacity: 0.85 });
  for (let z = -68; z < 68; z += 4) {
    const x = streamX(z);
    const piece = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 6), wMat);
    piece.position.set(x, bankHeight(x, z) - 0.22, z + 2);
    piece.rotation.y = Math.cos(z * 0.08) * 0.35;
    piece.receiveShadow = true;
    water.add(piece);
  }
  scene.add(water);

  // ---------- 나무 ----------
  const trunkMat = mat('#6b4a2e');
  const leafMats = [mat('#2f5a35'), mat('#3c6b3c'), mat('#4a7a3f')];
  const roundLeafMats = [mat('#6f9a45'), mat('#6f9a45'), mat('#6f9a45')];   // 계절마다 색을 바꿀 수 있게 세 벌 (단풍은 색이 서로 다르게)
  function addPine(x, z, s) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 1.4 * s, 6), trunkMat);
    trunk.position.y = 0.7 * s;
    g.add(trunk);
    const lm = leafMats[Math.floor(rand() * leafMats.length)];
    for (let k = 0; k < 3; k++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry((1.4 - k * 0.32) * s, 1.6 * s, 7), lm);
      cone.position.y = (1.6 + k * 0.85) * s;
      g.add(cone);
    }
    g.traverse((m) => { m.castShadow = true; });
    g.position.set(x, heightAt(x, z) - 0.1, z);
    g.rotation.y = rand() * Math.PI;
    scene.add(g);
  }
  function addRoundTree(x, z, s) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.22 * s, 1.2 * s, 6), trunkMat);
    trunk.position.y = 0.6 * s;
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95 * s, 0), roundLeafMats[Math.floor(rand() * 3)]);
    top.position.y = 1.7 * s;
    g.add(trunk, top);
    g.traverse((m) => { m.castShadow = true; });
    g.position.set(x, heightAt(x, z) - 0.05, z);
    scene.add(g);
  }
  // 산자락에 소나무 숲: 경사지에만 심고, 마을·밭·하천 근처는 비움
  const clearZone = (x, z) =>
    nearStream(x, z) < 6 || Math.hypot(x - 28, z - 8) < 30 || Math.hypot(x + 12, z - 10.5) < 14 || Math.hypot(x + 14, z + 12) < 9 || Math.hypot(x, z - 4) < 6;
  for (let i = 0; i < 1100; i++) {
    const x = (rand() - 0.5) * (WORLD_SIZE - 4), z = (rand() - 0.5) * (WORLD_SIZE - 4);
    const h = heightAt(x, z);
    if (h < 3 || clearZone(x, z)) continue;
    addPine(x, z, 1.1 + rand() * 1.2);
  }
  // 들판에 드문드문 둥근 나무
  for (let i = 0; i < 60; i++) {
    const x = (rand() - 0.5) * 70, z = (rand() - 0.5) * 70;
    if (Math.hypot(x, z) < 8 || clearZone(x, z) || heightAt(x, z) > 3) continue;
    addRoundTree(x, z, 1 + rand() * 0.5);
  }

  // ---------- 바위 ----------
  const rockMat = mat('#9a9589');
  for (let i = 0; i < 25; i++) {
    const x = (rand() - 0.5) * 80, z = (rand() - 0.5) * 80;
    if (Math.hypot(x, z) < 8 || Math.hypot(x - 28, z - 8) < 18) continue;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + rand() * 0.6, 0), rockMat);
    rock.position.set(x, heightAt(x, z), z);
    rock.rotation.set(rand(), rand(), rand());
    rock.castShadow = rock.receiveShadow = true;
    scene.add(rock);
  }

  // ---------- 농지: 작물을 심는 칸 12개 (4열 x 3행) ----------
  const soilMat = mat('#7a5636');
  const plots = [];
  const plotMeshes = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const x = -15.25 + col * 2.5, z = 8.6 + row * 1.9;
      const y = heightAt(x, z);
      const soil = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 1.6), soilMat);
      soil.position.set(x, y + 0.1, z);
      soil.receiveShadow = true;
      // col: 왼쪽부터 0~3. 처음엔 왼쪽 두 줄(6칸)만 내 땅이고, 나머지는 잠겨 있다가 나중에 넓힌다 (farm.js 가 처리)
      const plot = { x, z, y: y + 0.25, crop: null, visual: null, label: null, stage: -1, col, row, locked: false, soil };
      soil.userData.plot = plot;
      scene.add(soil);
      plots.push(plot);
      plotMeshes.push(soil);
    }
  }
  // 농지 입구 팻말 (이름표는 화면 글자로 따로 띄움)
  const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2, 0.2), mat('#8a6440'));
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.12), mat('#c9a56b'));
  const sx = -6.2, sz = 15, sy = heightAt(sx, sz);
  signPost.position.set(sx, sy + 1, sz);
  signBoard.position.set(sx, sy + 1.9, sz);
  signPost.castShadow = signBoard.castShadow = true;
  scene.add(signPost, signBoard);

  // 밭 둘레 나무 울타리
  const fenceMat = mat('#a47c4f');
  function fenceLine(x1, z1, x2, z2) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.ceil(len / 1.5);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 0.15), fenceMat);
      post.position.set(x, heightAt(x, z) + 0.45, z);
      post.castShadow = true;
      scene.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.08), fenceMat);
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    rail.position.set(mx, heightAt(mx, mz) + 0.65, mz);
    rail.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    rail.castShadow = true;
    scene.add(rail);
  }
  fenceLine(-17, 6.5, -7, 6.5);
  fenceLine(-17, 14.5, -7, 14.5);
  fenceLine(-17, 6.5, -17, 14.5);

  // ---------- 작은 농가 ----------
  const house = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(5, 2.6, 4), mat('#efe6d2'));
  wall.position.y = 1.3;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.1, 1.8, 4), mat('#5a7f9e'));
  roof.position.y = 3.5;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.05, 1, 0.85);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1, 1.6, 0.1), mat('#7a5534'));
  door.position.set(0.8, 0.8, 2.01);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 0.1), mat('#a9cbe0'));
  win.position.set(-1.2, 1.6, 2.01);
  house.add(wall, roof, door, win);
  house.traverse((m) => { m.castShadow = m.receiveShadow = true; });
  house.position.set(-14, heightAt(-14, -12), -12);
  house.rotation.y = 0.3;
  scene.add(house);

  // 짚단
  const hayMat = mat('#d8b65e');
  [[-8, -9], [-6.5, -10], [-9, -11]].forEach(([x, z]) => {
    const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1, 10), hayMat);
    hay.rotation.z = Math.PI / 2;
    hay.position.set(x, heightAt(x, z) + 0.7, z);
    hay.castShadow = true;
    scene.add(hay);
  });

  return { groundMeshes, ground, plots, plotMeshes, soilMat, pineLeafMats: leafMats, roundLeafMats, farm: FARM, isWater: (x, z) => nearStream(x, z) < 1.8 };
}

// 주요 장소 (미니맵과 위치 이름표가 같이 쓴다)
export const LANDMARKS = [
  { name: '농가', emoji: '🏠', x: -14, z: -12 },
  { name: '농지', emoji: '🌾', x: -11.5, z: 10.5 },
];
