// 두촌면 자은리 풍경.
// 땅의 "높낮이"만 실제 자료(국토지리정보원 공개 DEM, 90m 간격)를 쓴다.
// 나무·냇물·밭·건물 위치는 아직 임시 배치다.
import * as THREE from 'three';
import { makeMat, instanced, currentQuality } from './gfx.js';
import { TERRAIN } from './terrain-data.js';
import { LOTS, LOT_HALF, HOMELAND } from './lots.js';
import { onShop, SHOP_PADS } from './solids.js';
import { buildRoadsOverlay, inRiver, inRoad } from './roads.js';
import { RIVERS } from './roads-data.js';
import { riverNet, riverside } from './village-river-rules.js';
import { flowWater } from './water.js';
import { boulder, rockNormal } from './rock.js';
import { fractalTree } from './tree.js';
import { SEEDS } from './tree-rules.js';
import { textured, tileTexture, groundUv } from './texture.js';
import { GAIN, groundTile, plasterTile } from './texture-rules.js';

export const WORLD_SIZE = 140;      // 땅 한 변 길이 (게임 1칸 = 실제 약 10m)
// 캐릭터가 걸을 수 있는 동그라미. 집터와 가게가 모두 들어간다(가장 먼 모서리가 가운데에서 27)
export const WALK = { x: 4.25, z: 24.5, r: 30 };
export const canWalk = (x, z) => Math.hypot(x - WALK.x, z - WALK.z) <= WALK.r;
// 동그라미 밖이면 가장자리로 당긴 자리
export const keepIn = (x, z) => { const k = Math.min(1, WALK.r / Math.hypot(x - WALK.x, z - WALK.z)); return [WALK.x + (x - WALK.x) * k, WALK.z + (z - WALK.z) * k]; };
// 가게와 이장이 있는 마을 한가운데. 나무와 바위를 심지 않는다
export const inTown = (x, z) => x > -17 && x < 27 && z > -1.5 && z < 24;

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
  { x: 28, z: 8, flat: 17, blend: 28, h: 0 },     // 농협·터미널과 그 동쪽, 기준 고도
];
PADS.forEach((p) => { if (p.h === null) p.h = baseHeight(p.x, p.z); });
const smooth = (t) => t * t * (3 - 2 * t);

// 도로·하천은 실제 모양(src/roads-data.js)을 땅 위에 입힌다. 하천 안인지는 inRiver(x, z)로 안다.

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
  return h;
}

// 정해진 씨앗으로 매번 같은 배치를 만드는 난수
function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const mat = (color) => makeMat(color, { roughness: 0.95 });

export function buildWorld(scene) {
  const rand = seeded(42);
  const groundMeshes = [], rich = currentQuality() !== 'low';      // 품질 '낮음'은 간단한 그림. 건물처럼 게임을 켤 때 정해진다

  // ---------- 땅 ----------
  const seg = 70;
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = [];
  const cGrass = new THREE.Color('#7f9a52');
  const cMeadow = new THREE.Color('#a9a56e');
  const cHill = new THREE.Color('#4e6b3c');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    let c = cGrass.clone().lerp(cMeadow, 0.5 + 0.5 * Math.sin(x * 0.2 + z * 0.13));
    if (h > 2.5) c = c.lerp(cHill, Math.min(1, (h - 2.5) / 7));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: !rich, roughness: 1 }));
  if (rich) {
    groundUv(geo, 5); textured(ground.material, groundTile);
    // 눈이 쌓여 하얘진 땅에서는 풀 무늬를 덮는다
    ground.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `diffuseColor.rgb *= mix(texture2D(map, vMapUv).rgb, vec3(${(1 / GAIN).toFixed(3)}), .8 * smoothstep(.4, .75, vColor.b));`); };
  }
  ground.receiveShadow = true;
  ground.name = 'ground';
  scene.add(ground);
  groundMeshes.push(ground);

  // ---------- 실제 도로·하천 (얇은 판) ----------
  const roads = buildRoadsOverlay(scene, heightAt, undefined, SHOP_PADS); let water = null;
  if (rich) {
    // 길에 흙 알갱이 무늬를 곱하고, 냇물 위에 흐르는 물을 얹는다
    const grit = { value: tileTexture(plasterTile) };
    roads.material.onBeforeCompile = (sh) => { sh.uniforms.grit = grit; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D grit;').replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb *= texture2D(grit, vMapUv * 60.).rgb * texture2D(grit, vMapUv * 17.).rgb * ${(GAIN * GAIN * 1.08).toFixed(3)};`); };
    const net = riverNet(RIVERS, heightAt); net.index = net.index.filter((_, i, all) => { const k = all[i - i % 3]; return !onShop(net.pos[k * 2], net.pos[k * 2 + 1]); });      // 가게 앞마당 밑으로 지나가는 물은 그리지 않는다
    water = flowWater({ grid: net, y: 0, speed: 0.75, shallow: '#86bcc6', deep: '#4b8ea8', rand: seeded(77), fade: true }); roads.renderOrder = -2; water.mesh.renderOrder = -1;      // 눈·비·꽃잎보다 먼저 그려야 물에 가려지지 않는다
    scene.add(water.mesh);
    const side = riverside(net, seeded(91), (x, z) => !inRiver(x, z) && !inRoad(x, z) && !onShop(x, z));
    scene.add(instanced(boulder(1), makeMat('#a09c90', { normalMap: rockNormal(), vertexColors: true }), side.pebbles.map((o) => ({ x: o.x, y: heightAt(o.x, o.z) + o.k * 0.25, z: o.z, s: [o.k * 1.3, o.k * 0.75, o.k], r: o.r })), false));
    scene.add(instanced(new THREE.ConeGeometry(0.03, 1, 3), mat('#93a552'), side.tufts.flatMap((o) => [0, 1, 2, 3].map((n) => { const x = o.x + 0.1 * Math.sin(o.r + n * 1.6), z = o.z + 0.1 * Math.cos(o.r + n * 1.6), h = o.k * (1 - n * 0.12); return { x, y: heightAt(x, z) + h * 0.45, z, s: [1, h, 1], r: o.r + n }; })), false));
  }

  // ---------- 나무 ----------
  const trunkMat = mat('#6b4a2e');
  const leafMats = [mat('#2f5a35'), mat('#3c6b3c'), mat('#4a7a3f')];
  const roundLeafMats = [mat('#6f9a45'), mat('#6f9a45'), mat('#6f9a45')];   // 계절마다 색을 바꿀 수 있게 세 벌 (단풍은 색이 서로 다르게)
  const nature = [];                // 부딪히는 나무 밑동·바위 { x, z, r } (걸을 수 있는 곳 것만)
  const solid = (x, z, r) => { if (Math.hypot(x - WALK.x, z - WALK.z) < WALK.r + 2) nature.push({ x, z, r }); };
  // 나무와 바위는 자리만 모았다가 같은 모양끼리 한 번에 그린다. rand 를 부르는 차례가 바뀌면 모두의 나무 자리가 달라진다
  const pines = [], rounds = [], rocks = [];
  function addPine(x, z, s) {
    solid(x, z, 0.25 * s);
    pines.push({ kind: Math.floor(rand() * leafMats.length), x, y: heightAt(x, z) - 0.1, z, s, r: rand() * Math.PI });
  }
  function addRoundTree(x, z, s) {
    const kind = Math.floor(rand() * 3);
    solid(x, z, 0.22 * s);
    rounds.push({ kind, x, y: heightAt(x, z) - 0.05, z, s, r: 0 });
  }
  // 산자락에 소나무 숲: 경사지에만 심고, 마을·밭·하천 근처는 비움
  const inLot = (x, z) => LOTS.some((l) => Math.abs(x - l.x) < LOT_HALF.w + 2 && Math.abs(z - l.z) < LOT_HALF.d + 2);
  const keepOut = (x, z) => inTown(x, z) || inLot(x, z) || onShop(x, z, 2) || inRoad(x, z), clearZone = (x, z) => inRiver(x, z) || keepOut(x, z);
  for (let i = 0; i < 1100; i++) {
    const x = (rand() - 0.5) * (WORLD_SIZE - 4), z = (rand() - 0.5) * (WORLD_SIZE - 4);
    const h = heightAt(x, z);
    if (h < 3 || clearZone(x, z)) continue;
    addPine(x, z, 1.1 + rand() * 1.2);
  }
  // 들판에 드문드문 둥근 나무
  for (let i = 0; i < 60; i++) {
    const x = (rand() - 0.5) * 70, z = (rand() - 0.5) * 70;
    if (clearZone(x, z) || heightAt(x, z) > 3) continue;
    addRoundTree(x, z, 1 + rand() * 0.5);
  }

  // ---------- 바위 ----------
  const rockMat = mat('#9a9589');
  for (let i = 0; i < 25; i++) {
    const x = (rand() - 0.5) * 80, z = (rand() - 0.5) * 80;
    if (keepOut(x, z)) continue;
    const r = 0.3 + rand() * 0.6; solid(x, z, r);
    rocks.push({ x, y: heightAt(x, z), z, s: [r, r, r], r: rand() * 6 }); rand(); rand();
  }
  // 숲은 가로세로 네 토막으로 나눠, 화면이나 그림자 범위에 없는 토막은 그리지 않게 한다
  const put = (geo, m, list) => { const block = new Map(); for (const o of list) { const k = list.length < 60 ? 0 : Math.floor((o.x + 70) / 35.1) * 4 + Math.floor((o.z + 70) / 35.1); if (!block.has(k)) block.set(k, []); block.get(k).push(o); } for (const own of block.values()) scene.add(instanced(geo, m, own)); };
  const part = (list, y, w = 1) => list.map((o) => ({ ...o, y: o.y + y * o.s, s: [o.s * w, o.s, o.s * w] }));
  if (rich) {
    // 가지가 갈라지는 나무. 잎은 계절마다 바뀌는 색(leafMats)을 함께 쓴다
    const bark = makeMat('#6b503a', { normalMap: rockNormal(), vertexColors: true }), leafy = (m) => { const f = makeMat('#ffffff', { vertexColors: true, side: THREE.DoubleSide }); f.color = m.color; return f; };
    const plant = (type, list, mats, wide, high, sink) => { const fine = mats.map(leafy); SEEDS[type].slice(0, 2).forEach((seed, n) => { const m = fractalTree(type, seed, 2), own = list.filter((_, i) => i % 2 === n).map((o) => ({ ...o, y: o.y - sink * o.s, s: [o.s * wide, o.s * high, o.s * wide], r: o.r + o.x })); put(m.wood, bark, own); fine.forEach((f, k) => put(m.leaf, f, own.filter((o) => o.kind === k))); }); };
    plant('pine', pines, leafMats, 0.85, 0.62, 1.4); plant('round', rounds, roundLeafMats, 0.6, 0.55, 0.6);
    put(boulder(3), makeMat('#9a9589', { normalMap: rockNormal(), vertexColors: true }), rocks);
  } else {
    put(new THREE.CylinderGeometry(0.18, 0.25, 1.4, 6), trunkMat, part(pines, 0.7));
    leafMats.forEach((m, k) => { const own = pines.filter((o) => o.kind === k); put(new THREE.ConeGeometry(1, 1.6, 7), m, [0, 1, 2].flatMap((n) => part(own, 1.6 + n * 0.85, 1.4 - n * 0.32))); });
    put(new THREE.CylinderGeometry(0.15, 0.22, 1.2, 6), trunkMat, part(rounds, 0.6));
    roundLeafMats.forEach((m, k) => put(new THREE.IcosahedronGeometry(0.95, 0), m, part(rounds.filter((o) => o.kind === k), 1.7)));
    put(new THREE.DodecahedronGeometry(1, 0), rockMat, rocks);
  }

  // ---------- 집터: 집과 밭이 놓일 빈 터 (누가 어디에 사는지는 main.js·서버가 정한다) ----------
  const lotMat = mat('#b7a676'); if (rich) textured(lotMat, groundTile);
  for (const lot of LOTS) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(LOT_HALF.w * 2 - 0.4, 0.04, LOT_HALF.d * 2 - 0.4), lotMat);
    if (rich) groundUv(pad.geometry, 5);
    pad.position.set(lot.x, heightAt(lot.x, lot.z) + 0.01, lot.z);
    pad.receiveShadow = true;
    scene.add(pad);
    groundMeshes.push(pad);
  }

  return { update(t) { water?.update(t); }, groundMeshes, ground, nature, pineLeafMats: leafMats, roundLeafMats, isWater: (x, z) => inRiver(x, z) && !onShop(x, z) };
}
