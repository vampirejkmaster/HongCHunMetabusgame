// 두촌면 자은리 풍경.
// 땅의 "높낮이"만 실제 자료(국토지리정보원 공개 DEM, 90m 간격)를 쓴다.
// 나무·냇물·밭·건물 위치는 아직 임시 배치다.
import * as THREE from 'three';
import { TERRAIN } from './terrain-data.js';
import { LOTS, LOT_HALF, HOMELAND } from './lots.js';

export const WORLD_SIZE = 140;      // 땅 한 변 길이 (게임 1칸 = 실제 약 10m)
export const WALK_RADIUS = 42;      // 캐릭터가 걸을 수 있는 반지름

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
  // 집터 마을은 네모나게 평평히 다진다
  const out = Math.hypot(Math.max(HOMELAND.minX - x, 0, x - HOMELAND.maxX), Math.max(HOMELAND.minZ - z, 0, z - HOMELAND.maxZ));
  if (out < 9) h *= smooth(out / 9);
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
  const inLot = (x, z) => LOTS.some((l) => Math.abs(x - l.x) < LOT_HALF.w + 2 && Math.abs(z - l.z) < LOT_HALF.d + 2);
  const clearZone = (x, z) =>
    nearStream(x, z) < 6 || Math.hypot(x - 28, z - 8) < 30 || inLot(x, z) || Math.hypot(x, z - 4) < 6;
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
    if (Math.hypot(x, z) < 8 || Math.hypot(x - 28, z - 8) < 18 || inLot(x, z)) continue;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + rand() * 0.6, 0), rockMat);
    rock.position.set(x, heightAt(x, z), z);
    rock.rotation.set(rand(), rand(), rand());
    rock.castShadow = rock.receiveShadow = true;
    scene.add(rock);
  }

  // ---------- 집터: 집과 밭이 놓일 빈 터 (누가 어디에 사는지는 main.js·서버가 정한다) ----------
  const lotMat = mat('#b7a676');
  for (const lot of LOTS) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(LOT_HALF.w * 2 - 0.4, 0.04, LOT_HALF.d * 2 - 0.4), lotMat);
    pad.position.set(lot.x, heightAt(lot.x, lot.z) + 0.01, lot.z);
    pad.receiveShadow = true;
    scene.add(pad);
    groundMeshes.push(pad);
  }

  return { groundMeshes, ground, pineLeafMats: leafMats, roundLeafMats, isWater: (x, z) => nearStream(x, z) < 1.8 };
}
