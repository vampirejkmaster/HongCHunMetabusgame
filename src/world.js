// 두촌면 자리표시 풍경.
// 실제 지도 데이터가 아니라, 산으로 둘러싸인 시골 마을 느낌만 낸 임시 지형이다.
import * as THREE from 'three';

export const WORLD_SIZE = 140;      // 땅 한 변 길이
export const WALK_RADIUS = 42;      // 캐릭터가 걸을 수 있는 반지름
// 농지(울타리 친 밭) 범위. 이 안에 있어야 재배를 시작할 수 있다.
export const FARM = { minX: -17, maxX: -6, minZ: 6.5, maxZ: 14.5 };

// 지형 높이: 가운데는 평평한 들판, 바깥으로 갈수록 산이 솟는다.
export function heightAt(x, z) {
  const r = Math.hypot(x, z);
  const bumps =
    Math.sin(x * 0.11) * Math.cos(z * 0.09) * 0.6 +
    Math.sin(x * 0.05 + 1.3) * Math.sin(z * 0.07 + 0.4) * 0.8;
  const mountain = Math.max(0, r - 40);
  const ridge = mountain * mountain * 0.045 * (1 + 0.35 * Math.sin(Math.atan2(z, x) * 5));
  return bumps + ridge;
}

// 시내(냇물)가 지나가는 선. 들판을 비스듬히 가로지른다.
export function streamX(z) { return 18 + Math.sin(z * 0.08) * 5; }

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
    if (h > 2) c = c.lerp(cHill, Math.min(1, (h - 2) / 6));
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
  for (let z = -40; z < 40; z += 4) {
    const x = streamX(z);
    const piece = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 6), wMat);
    piece.position.set(x, heightAt(x, z) + 0.05, z + 2);
    piece.rotation.y = Math.cos(z * 0.08) * 0.35;
    piece.receiveShadow = true;
    water.add(piece);
  }
  scene.add(water);

  // 작은 나무다리 (흙길이 냇물을 건너는 곳)
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 3), mat('#9b7448'));
  const bz = -2 + Math.sin(streamX(-2) * 0.07) * 3;
  bridge.position.set(streamX(-2), heightAt(streamX(-2), bz) + 0.25, bz);
  bridge.castShadow = bridge.receiveShadow = true;
  scene.add(bridge);

  // ---------- 나무 ----------
  const trunkMat = mat('#6b4a2e');
  const leafMats = [mat('#2f5a35'), mat('#3c6b3c'), mat('#4a7a3f')];
  const roundLeaf = mat('#6f9a45');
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
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95 * s, 0), roundLeaf);
    top.position.y = 1.7 * s;
    g.add(trunk, top);
    g.traverse((m) => { m.castShadow = true; });
    g.position.set(x, heightAt(x, z) - 0.05, z);
    scene.add(g);
  }
  // 산자락에 소나무 숲
  for (let i = 0; i < 260; i++) {
    const a = rand() * Math.PI * 2;
    const r = 38 + rand() * 30;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) > WORLD_SIZE / 2 - 2 || Math.abs(z) > WORLD_SIZE / 2 - 2) continue;
    if (x > 18 && Math.abs(z) < 18 && r < 47) continue; // 자은리 마을 자리는 비워 둠
    addPine(x, z, 1.1 + rand() * 1.2);
  }
  // 들판에 드문드문 둥근 나무
  for (let i = 0; i < 14; i++) {
    const x = (rand() - 0.5) * 70, z = (rand() - 0.5) * 70;
    if (Math.hypot(x, z) < 10 || Math.abs(x - streamX(z)) < 4 || Math.abs(z + 2) < 4 || (x > 20 && Math.abs(z) < 18)) continue;
    addRoundTree(x, z, 1 + rand() * 0.5);
  }

  // ---------- 바위 ----------
  const rockMat = mat('#9a9589');
  for (let i = 0; i < 25; i++) {
    const x = (rand() - 0.5) * 80, z = (rand() - 0.5) * 80;
    if (Math.hypot(x, z) < 8 || (x > 20 && Math.abs(z) < 18)) continue;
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
      const plot = { x, z, y: y + 0.25, crop: null, visual: null, label: null, stage: -1 };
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

  return { groundMeshes, plots, plotMeshes, farm: FARM, isWater: (x, z) => Math.abs(x - streamX(z)) < 1.6 && !(Math.abs(z + 2 - Math.sin(x * 0.07) * 3) < 2) };
}

// 주요 장소 (미니맵과 위치 이름표가 같이 쓴다)
export const LANDMARKS = [
  { name: '농가', emoji: '🏠', x: -14, z: -12 },
  { name: '농지', emoji: '🌾', x: -11.5, z: 10.5 },
  { name: '다리', emoji: '🌉', x: streamX(-2), z: -2 + Math.sin(streamX(-2) * 0.07) * 3 },
];
