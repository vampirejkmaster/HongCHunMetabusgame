// 내 밭의 모양과 화면 글자. 규칙·시간·저장 형식은 farm-rules.js 에 있다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import * as R from './farm-rules.js';
import { newGrowth, pctOf } from './growth-rules.js';
import { FIELD, fieldDist } from './lots.js';
import { FIELD_SLOTS } from './myfarm.js';
import { LAND_GRADES } from './estate-rules.js';
import { RIDGES, RIDGE_H, tornMulch } from './mulch-rules.js';
import { createCropView } from './crop-model.js';
import { createSprinklers } from './sprinkler.js';

export { CROPS } from './farm-rules.js';

const mat = (c) => makeMat(c);
const M = {
  seed: mat('#e8d9a0'), leaf: mat('#5f9a3c'), leaf2: mat('#7cb34a'),
  stalk: mat('#6f9f3f'), husk: mat('#8fbf55'), cob: mat('#f2c335'),
  tuber: mat('#b98b5a'), leafY: mat('#c9b04a'), leafDark: mat('#3f7d33'), head: mat('#bcd98a'), headIn: mat('#e6f0b8'), cabSeed: mat('#4a3a2c'),
  cuke: mat('#4e9a3a'), vine: mat('#78a845'), gourd: mat('#e08a2a'), gourdG: mat('#7fa84a'), carrotO: mat('#ee8a2c'), feather: mat('#59a63f'), garlicW: mat('#f1ece0'), garlicG: mat('#6fae52'), garlicY: mat('#c9bb62'),
  rock: mat('#9a9589'), weed: mat('#4f8a34'),
  mulch: new THREE.MeshStandardMaterial({ color: '#343c4c', roughness: 0.28, metalness: 0.25 }),   // 반들거리는 검은 비닐
};
const SOIL = new THREE.Color('#c4a374');      // 처음 땅: 연한 갈색 (멀칭 뒤 고랑 색이기도 하다)
const TILLED = new THREE.Color('#a9825a');
const COMPOST = ['#f4f1e8', '#5c9a3c', '#2b1d14'].map((c) => new THREE.Color(c));   // 흰색 → 초록 → 흑갈색
const RIDGE_TOP = RIDGE_H - 0.01;
const SPOTS = RIDGES.flatMap((z) => [-2.1, 0, 2.1].map((x) => [x, z]));   // 옥수수 12포기

const soilGeo = new THREE.BoxGeometry(FIELD.w, 0.3, FIELD.d);
const ridgeGeo = new THREE.CylinderGeometry(RIDGE_H, RIDGE_H, FIELD.w - 0.3, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);   // 눕힌 반원통
const rockGeo = new THREE.DodecahedronGeometry(0.2, 0);
const weedGeo = new THREE.ConeGeometry(0.16, 0.46, 5);

// 동물이 망가뜨린 멀칭: 찢어진 비닐과 그 밑으로 드러난 흙 두둑. 두더지는 파 올린 흙더미도 남긴다. 모양은 동물마다 한 번만 만들어 모든 밭이 나눠 쓴다
const torn = {}, tornMat = M.mulch.clone(), moundMat = mat('#8a6242'), pitMat = mat('#2b1d14'), moundGeo = new THREE.SphereGeometry(0.34, 9, 6), pitGeo = new THREE.CircleGeometry(0.13, 9).rotateX(-Math.PI / 2);
tornMat.side = THREE.DoubleSide;
function buildTorn(kind) {
  const g = new THREE.Group(), put = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const t = torn[kind] ??= (() => { const d = tornMulch(kind, FIELD.w - 0.3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3)); geo.setIndex(d.index); geo.computeVertexNormals(); return { geo, holes: d.holes }; })();
  put(t.geo, tornMat, 0, 0, 0);
  for (const z of RIDGES) put(ridgeGeo, moundMat, 0, 0, z).scale.set(0.99, 0.86, 0.86);
  if (kind === 'mole') t.holes.forEach(({ x, z }, i) => { if (i % 2 === (i >> 1) % 2) { put(moundGeo, moundMat, x, 0.2, z).scale.y = 0.75; put(pitGeo, pitMat, x, 0.462, z); } });
  return g;
}

// 넓은 밭 하나의 흙·이랑·돌·풀. 내 밭과 이웃 밭이 함께 쓴다. group 의 원점은 밭 윗면 가운데
export function buildField(plot = 0) {
  const group = new THREE.Group();
  const soil = new THREE.Mesh(soilGeo, mat(SOIL));
  soil.position.y = -0.15; soil.receiveShadow = true; soil.userData.plot = plot;
  const mulch = new THREE.Group();
  for (const z of RIDGES) {
    const r = new THREE.Mesh(ridgeGeo, M.mulch);
    r.position.set(0, 0, z); r.castShadow = r.receiveShadow = true; r.userData.plot = plot;
    mulch.add(r);
  }
  const litter = new THREE.Group();
  mulch.visible = false;
  // 작물이 자라는 동안 이랑 사이에 나는 잡초(눌러서 뽑는다). 눌러 보기 쉽게 조금 크게 그린다
  const grass = new THREE.Group(); grass.visible = false;
  for (const [x, z] of [[-2.9, -0.85], [-1.0, -0.85], [1.2, -0.85], [2.8, -0.85], [-2.3, 0], [0.1, 0.02], [2.4, 0], [-2.8, 0.85], [-0.8, 0.85], [1.4, 0.85], [2.9, 0.85], [-1.6, -1.75], [1.9, 1.75]]) {
    const w = new THREE.Mesh(weedGeo, M.weed); w.scale.setScalar(1.7); w.position.set(x, 0.3, z); w.castShadow = true;
    w.userData = { plot, kind: 'pullweed' }; grass.add(w);
  }
  group.add(soil, mulch, litter, grass);
  let seed = null, ruin = null, ruinKind = null;
  return {
    group, meshes: [soil, ...mulch.children, ...grass.children],
    litter, grass,
    // pest: 멀칭을 망가뜨린 동물(없으면 null). wild: 돌·풀이 보인다. 반환값: 돌·풀을 새로 놓았으면 true
    look(wild, covered, litterSeed, pest = null) {
      if (pest !== ruinKind) { if (ruin) group.remove(ruin); ruin = pest && buildTorn(pest); if (ruin) group.add(ruin); ruinKind = pest; }
      litter.visible = wild; mulch.visible = covered;
      if (!wild || seed === litterSeed) return false;
      seed = litterSeed;
      litter.clear();
      for (const it of R.litterOf(seed)) {
        const m = new THREE.Mesh(it.kind === 'rocks' ? rockGeo : weedGeo, it.kind === 'rocks' ? M.rock : M.weed);
        m.position.set(it.x, it.kind === 'rocks' ? 0.11 : 0.23, it.z); m.castShadow = true;
        m.userData = { plot, kind: it.kind };
        litter.add(m);
      }
      return true;
    },
    // k: null=간 적 없음, 'tilled', 또는 퇴비를 뿌린 뒤 지난 비율 0~1
    // wet: 스프링쿨러가 물을 주는 동안 젖어서 어둡다
    paint(k, covered, wet = false) {
      const c = soil.material.color;
      if (covered || k === null) c.copy(SOIL);
      else if (k === 'tilled') c.copy(TILLED);
      else { const v = Math.min(1, k) * 2, a = v < 1 ? 0 : 1; c.lerpColors(COMPOST[a], COMPOST[a + 1], v - a); }
      if (wet) c.multiplyScalar(0.72);
    },
  };
}

// 단계 0 씨앗, 1 새싹, 2 자라는 중, 3 수확 가능. 작물마다 모양이 다르다 (옥수수=키 큰 줄기, 감자=낮은 덤불+흙 위 알, 배추=겹겹 잎+둥근 속)
const flat = (w, d, m, x, y, z, ry, rz) => { const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), m); l.position.set(x, y, z); l.rotation.set(0, ry, rz); return l; };

function cornPlant(stage, i) {
  const s = new THREE.Group();
  if (stage === 0) {
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), M.seed);
    seed.scale.y = 0.6; seed.position.y = 0.05;
    s.add(seed);
  } else if (stage === 1) {
    const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 5), M.leaf2);
    sprout.position.y = 0.2;
    s.add(sprout);
  } else {
    const h = stage === 2 ? 0.9 : 1.55;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, h, 6), M.stalk);
    stalk.position.y = h / 2;
    s.add(stalk);
    [0.4, 0.65, 0.9].forEach((k, n) => {
      if (k * h / 0.9 > h - 0.1) return;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.14), n % 2 ? M.leaf : M.leaf2);
      const dir = n % 2 ? -1 : 1;
      leaf.position.set(0.25 * dir, h * k / 0.9 * (stage === 3 ? 0.85 : 1), 0);
      leaf.rotation.z = 0.55 * dir;
      leaf.rotation.y = i * 0.7;
      s.add(leaf);
    });
    if (stage === 3) {
      const husk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.42, 7), M.husk);
      husk.position.set(0.14, 0.95, 0);
      husk.rotation.z = -0.35;
      const cob = new THREE.Mesh(new THREE.SphereGeometry(0.095, 7, 6), M.cob);
      cob.position.set(0.05, 1.2, 0);
      s.add(husk, cob);
    }
  }
  return s;
}

// 감자: 낮고 퍼진 잎 덤불. 수확 때는 잎이 누렇게 되고 흙 위로 갈색 알이 보인다
function potatoPlant(stage, i) {
  const s = new THREE.Group();
  if (stage === 0) {
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), M.tuber);
    t.scale.set(1.2, 0.6, 0.9); t.position.y = 0.04;
    s.add(t);
  } else if (stage === 1) {
    for (let k = 0; k < 2; k++) s.add(flat(0.2, 0.12, M.leaf2, 0.07 * (k ? 1 : -1), 0.15, 0, k * 1.6, 0.9 * (k ? -1 : 1)));
  } else {
    const n = stage === 2 ? 5 : 7;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + i, r = 0.12 + (k % 2) * 0.08;
      s.add(flat(0.3, 0.2, stage === 3 ? (k % 2 ? M.leafY : M.leaf) : (k % 2 ? M.leaf : M.leafDark), Math.cos(a) * r, 0.22 + (k % 3) * 0.06, Math.sin(a) * r, -a, 0.35));
    }
    if (stage === 3) for (let k = 0; k < 3; k++) {
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), M.tuber);
      t.scale.set(1.2, 0.7, 0.9); t.position.set(0.18 * Math.cos(k * 2.1 + i), 0.05, 0.18 * Math.sin(k * 2.1 + i));
      s.add(t);
    }
  }
  return s;
}

// 배추: 땅에 붙은 겹겹 잎 → 가운데가 말려 올라와 둥근 속이 찬다
function cabbagePlant(stage, i) {
  const s = new THREE.Group();
  if (stage === 0) {
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), M.cabSeed);
    seed.position.y = 0.03;
    s.add(seed);
  } else if (stage === 1) {
    for (let k = 0; k < 2; k++) s.add(flat(0.18, 0.12, M.leaf2, 0.07 * (k ? 1 : -1), 0.08, 0, 0.3 + k * 1.5, 0.5 * (k ? -1 : 1)));
  } else {
    const n = stage === 2 ? 6 : 8, size = stage === 2 ? 0.38 : 0.5;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + i;
      s.add(flat(size, 0.3, k % 2 ? M.leaf : M.leaf2, Math.cos(a) * 0.2, 0.1 + (k % 2) * 0.05, Math.sin(a) * 0.2, -a, 0.5));
    }
    if (stage === 3) {
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), M.head);
      head.scale.y = 1.2; head.position.y = 0.3;
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 5), M.headIn);
      core.position.y = 0.45;
      s.add(head, core);
    }
  }
  return s;
}
// 오이: 지지대 없이 낮게 뻗는 덩굴 잎 + 수확 때 초록 오이가 달린다
function cucumberPlant(stage, i) {
  const s = new THREE.Group();
  if (stage === 0) { const sd = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 4), M.seed); sd.scale.y = 0.5; sd.position.y = 0.03; s.add(sd); }
  else if (stage === 1) { for (let k = 0; k < 2; k++) s.add(flat(0.17, 0.14, M.leaf2, 0.06 * (k ? 1 : -1), 0.12, 0, k * 1.6, 0.6 * (k ? -1 : 1))); }
  else {
    const n = stage === 2 ? 4 : 6;
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + i; s.add(flat(0.3, 0.26, k % 2 ? M.leaf : M.vine, Math.cos(a) * 0.17, 0.3 + (k % 3) * 0.12, Math.sin(a) * 0.17, -a, 0.3)); }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, stage === 2 ? 0.45 : 0.75, 5), M.stalk); stem.position.y = stage === 2 ? 0.22 : 0.37; s.add(stem);
    if (stage === 3) for (let k = 0; k < 2; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.4, 7), M.cuke); c.position.set(0.15 * (k ? 1 : -1), 0.3, 0.08); c.rotation.z = 0.12 * (k ? 1 : -1); s.add(c); }
  }
  return s;
}
// 호박: 큰 잎이 땅에 넓게 퍼지고 수확 때 주황 호박이 앉는다
function pumpkinPlant(stage, i) {
  const s = new THREE.Group();
  if (stage === 0) { const sd = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 4), M.seed); sd.scale.y = 0.5; sd.position.y = 0.03; s.add(sd); }
  else if (stage === 1) { for (let k = 0; k < 2; k++) s.add(flat(0.2, 0.16, M.leaf2, 0.07 * (k ? 1 : -1), 0.1, 0, k * 1.4, 0.5 * (k ? -1 : 1))); }
  else {
    const n = stage === 2 ? 4 : 6;
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + i; s.add(flat(stage === 2 ? 0.36 : 0.5, 0.36, k % 2 ? M.leafDark : M.leaf, Math.cos(a) * 0.22, 0.12 + (k % 2) * 0.06, Math.sin(a) * 0.22, -a, 0.25)); }
    if (stage === 3) { const g = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), M.gourd); g.scale.y = 0.75; g.position.set(0.08, 0.17, 0.12); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.1, 5), M.stalk); t.position.set(0.08, 0.34, 0.12); s.add(g, t); }
  }
  return s;
}
// 당근: 깃털 같은 잎, 수확 때 흙 위로 주황 머리가 보인다
function carrotPlant(stage, i) {
  const s = new THREE.Group();
  if (stage === 0) { const sd = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 4), M.cabSeed); sd.position.y = 0.03; s.add(sd); }
  else if (stage === 1) { for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.22, 4), M.leaf2); b.position.set((k - 1) * 0.06, 0.12, 0); b.rotation.z = (k - 1) * 0.35; s.add(b); } }
  else {
    const n = stage === 2 ? 5 : 7, h = stage === 2 ? 0.34 : 0.5;
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + i; const b = new THREE.Mesh(new THREE.ConeGeometry(0.035, h, 4), k % 2 ? M.feather : M.leaf2); b.position.set(Math.cos(a) * 0.08, h / 2 + 0.05, Math.sin(a) * 0.08); b.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); s.add(b); }
    if (stage === 3) { const top = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 5), M.carrotO); top.scale.y = 0.55; top.position.y = 0.02; s.add(top); }
  }
  return s;
}
// 마늘: 멀칭 비닐 구멍을 뚫고 올라온 좁고 곧은 잎. 수확 때는 잎 끝이 누렇고 하얀 마늘통이 비닐 위로 살짝 보인다
function garlicPlant(stage, i) {
  const s = new THREE.Group();
  if (stage === 0) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), M.garlicW); c.scale.y = 0.7; c.position.y = 0.03; s.add(c); }   // 비닐 구멍에 심은 쪽
  else {
    const n = stage === 1 ? 2 : stage === 2 ? 4 : 5, h = stage === 1 ? 0.28 : stage === 2 ? 0.6 : 0.85;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + i;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.014), stage === 3 && k % 2 ? M.garlicY : M.garlicG);
      b.position.set(Math.cos(a) * 0.05, h / 2 + 0.02, Math.sin(a) * 0.05); b.rotation.set(Math.sin(a) * 0.22, a, -Math.cos(a) * 0.22);
      s.add(b);
    }
    if (stage === 3) { const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 6), M.garlicW); bulb.scale.y = 0.75; bulb.position.y = 0.03; s.add(bulb); }
  }
  return s;
}
// 시금치: 땅에 붙어 둥글게 퍼지는 짙은 잎
function spinachPlant(stage, i) {
  const s = new THREE.Group(), n = [0, 3, 6, 9][stage], size = [0, 0.16, 0.28, 0.38][stage];
  if (!stage) { const sd = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), M.cabSeed); sd.position.y = 0.03; s.add(sd); }
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + i; s.add(flat(size, size * 0.55, k % 2 ? M.leafDark : M.leaf, Math.cos(a) * size * 0.45, 0.08 + (k % 3) * 0.05, Math.sin(a) * size * 0.45, -a, 0.35)); }
  return s;
}
// 대파: 곧게 선 둥근 잎과 하얀 밑동
function greenonionPlant(stage, i) {
  const s = new THREE.Group(), n = [0, 2, 3, 4][stage], h = [0, 0.3, 0.65, 1][stage];
  if (!stage) { const sd = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 4), M.cabSeed); sd.position.y = 0.03; s.add(sd); }
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + i, b = new THREE.Mesh(new THREE.ConeGeometry(0.045, h, 6), k % 2 ? M.garlicG : M.leafDark); b.position.set(Math.cos(a) * 0.07, h / 2 + 0.05, Math.sin(a) * 0.07); b.rotation.set(Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16); s.add(b); }
  if (stage === 3) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.22, 7), M.garlicW); w.position.y = 0.1; s.add(w); }
  return s;
}
const PLANTS = { corn: cornPlant, potato: potatoPlant, cabbage: cabbagePlant, cucumber: cucumberPlant, pumpkin: pumpkinPlant, carrot: carrotPlant, garlic: garlicPlant, spinach: spinachPlant, greenonion: greenonionPlant };

export function buildCrop(stage, id = 'corn') {
  const g = new THREE.Group();
  const make = PLANTS[id] ?? cornPlant;
  SPOTS.forEach(([x, z], i) => {
    const s = make(stage, i);
    s.position.set(x, RIDGE_TOP, z);
    g.add(s);
  });
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

// 밭 한 칸의 작물: 3D 모형이 있으면 모형, 없으면 위의 모양
export const cropView = () => createCropView(SPOTS, RIDGE_TOP, buildCrop);

export function createFarm(scene, onChange, onWeeds) {
  let state = R.newFarm(), growth = newGrowth();      // growth: 농사 배움(growth-rules.js). 저장은 농장과 따로 한다
  const labelsEl = document.getElementById('labels');
  const now = () => Date.now() / 1000;   // 실제 시간 기준: 창을 닫아도 계속 진행된다

  const meshes = [];                     // 눌러 볼 수 있는 것: 흙, 이랑, 돌, 풀
  const views = state.plots.map((_, i) => {
    const field = buildField(i);
    scene.add(field.group);
    meshes.push(...field.meshes);
    const label = document.createElement('div');
    label.className = 'tag plot-tag';
    label.style.display = 'none';
    labelsEl.appendChild(label);
    const crop = cropView(); scene.add(crop.group);
    return { i, x: 0, y: 0, z: 0, field, label, crop, stage: -1, shift: 0 };
  });

  // 밭은 내 개인 농장(myfarm.js)의 정해진 자리에 놓인다
  views.forEach((v, i) => {
    v.x = FIELD_SLOTS[i].x; v.z = FIELD_SLOTS[i].z; v.y = 0.25;
    v.field.group.position.set(v.x, v.y, v.z); v.crop.group.position.set(v.x, v.y, v.z);
  });

  // 🚿 스프링쿨러: 밭 두 칸(2k, 2k+1) 사이 길에 하나씩. 켜져 있는 동안만 보인다
  const pairs = Array.from({ length: R.PLOT_COUNT / 2 }, (_, k) => ({ x: (FIELD_SLOTS[2 * k].x + FIELD_SLOTS[2 * k + 1].x) / 2, z: FIELD_SLOTS[2 * k].z })), sprinklers = createSprinklers(scene, pairs);

  const leftText = (sec) => { const s = Math.ceil(sec); return s < 60 ? `${s}초` : `${Math.floor(s / 60)}분 ${s % 60}초`; };
  const LABEL = {
    wild: () => '🌿 돌·풀밭 · 밭갈기 필요',
    cleared: () => '💩 퇴비 필요',
    composting: (p, t) => `⏳ 퇴비 ${Math.ceil(R.remainOf(p, t))}초`,
    composted: (p, t) => (R.mulchBroken(p, t) ? `${R.PESTS[p.pest].emoji} ${R.PESTS[p.pest].name}가 멀칭을 망쳤어요 · 고치기` : '⬛ 멀칭 필요'),
    mulching: (p, t) => `⏳ 멀칭 ${Math.ceil(R.remainOf(p, t))}초`,
    mulched: () => '🌱 심기 가능',
    planting: (p, t, sp) => `${R.CROPS[p.crop.id].emoji} ${sp ? '🚿 자동' : `💧${p.crop.water}/${R.WATER_MAX}`} · ${leftText(R.remainOf(p, t))}`,
    growing: (p, t, sp) => `${R.CROPS[p.crop.id].emoji} ${sp ? '🚿 자동' : `💧${p.crop.water}/${R.WATER_MAX}`} · ${leftText(R.remainOf(p, t))}`,
    ripe: (p, t, sp, rot) => (rot ? '🤢 썩었어요 · 치우기' : `${R.CROPS[p.crop.id].emoji} 수확!`),
  };

  // 🌟 황금빛 땅이 된 밭을 5초 동안 금빛으로 반짝이게 한다
  const CELEBRATE_SEC = 5, glows = [], still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function celebrate(i) {
    const v = views[i], g = new THREE.Group(), n = 70;
    const pos = new Float32Array(n * 3).map((_, k) => (k % 3 === 1 ? Math.random() * 1.6 : (Math.random() - 0.5) * (k % 3 ? FIELD.d : FIELD.w)));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffd84a', size: 0.22, transparent: true, depthWrite: false }));
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(FIELD.w, FIELD.d), new THREE.MeshBasicMaterial({ color: '#ffcf33', transparent: true, depthWrite: false }));
    sheet.rotation.x = -Math.PI / 2; sheet.position.y = RIDGE_TOP + 0.05;
    g.add(sheet, stars); g.position.set(v.x, v.y, v.z); scene.add(g);
    glows.push({ g, stars, sheet, at: performance.now() });
  }
  function updateGlows() {
    for (let k = glows.length - 1; k >= 0; k--) {
      const { g, stars, sheet, at } = glows[k], e = (performance.now() - at) / 1000, left = 1 - e / CELEBRATE_SEC;
      if (left <= 0) { scene.remove(g); for (const m of [stars, sheet]) { m.geometry.dispose(); m.material.dispose(); } glows.splice(k, 1); continue; }
      stars.position.y = still ? 0.3 : e * 0.5;
      stars.material.opacity = left; sheet.material.opacity = left * (still ? 0.5 : 0.5 + 0.15 * Math.sin(e * 5));
    }
  }

  function update() {
    const t = now();
    updateGlows();
    sprinklers.update(pairs.map((_, k) => R.sprinklerOn(state, 2 * k, t)), t);
    for (const v of views) {
      const own = v.i < state.owned;
      v.field.group.visible = own;
      const p = state.plots[v.i];
      const ph = R.phaseOf(p, t);
      if (!own) { v.stage = -1; v.crop.show(null, -1); continue; }
      const broken = p.mulch !== null && R.mulchBroken(p, t), covered = p.mulch !== null && !broken;
      if (v.field.look(ph === 'wild', covered, p.seed, broken ? p.pest : null)) {   // 돌·풀을 새로 놓았으면 누를 수 있는 목록도 바꾼다
        for (let k = meshes.length - 1; k >= 0; k--) if (meshes[k].userData.kind && meshes[k].userData.kind !== 'pullweed' && meshes[k].userData.plot === v.i) meshes.splice(k, 1);
        meshes.push(...v.field.litter.children);
      }
      v.field.paint(p.compost !== null ? (t - p.compost) / R.COMPOST_SEC : p.tilled ? 'tilled' : null, covered, R.sprinklerOn(state, v.i, t));
      v.stage = R.cropStage(p, t); v.crop.show(p.crop?.id, v.stage, v.stage < 0 ? undefined : R.growthLook(p, t));
      const wd = R.weedy(p, t);
      v.field.grass.visible = wd;
      if (wd && !v.wasWeedy) onWeeds?.(v.i);
      v.wasWeedy = wd;
      // 심지 않고 손대지 않으면 게임 시간 3일 뒤 밭이 초기화된다 (게임 하루 = 실제 48분)
      const left = p.t0 === null || p.crop ? '' : ` · ⏰${Math.max(1, Math.ceil((p.t0 + R.WEED_SEC - t) / (R.WEED_SEC / R.WEED_DAYS)))}일 남음`;
      const land = p.lv >= R.LAND_MAX ? ` · 🌟 ${LAND_GRADES[p.lv]}` : ` · 🟫 ${LAND_GRADES[p.lv + 1]}까지 ${R.landGoal(p)}`;
      const text = LABEL[ph](p, t, R.sprinklerOn(state, v.i, t), R.rotten(state, v.i, t)) + (wd ? ' · 🌿 잡초!' : '') + left + land;
      if (v.label.textContent !== text) v.label.textContent = text;
      v.label.classList.toggle('ripe', ph === 'ripe');
    }
  }

  const v3 = new THREE.Vector3();
  // 가까이 있는 칸의 글자만 띄운다. 앞에 선 밭의 글은 화면 밖으로 잘리지 않게 안쪽으로 민다. 보이는 글의 상자들을 돌려준다(이름표가 비켜 가게)
  let labelsAt = 0;
  function updateLabels(camera, show, near) {
    const t = performance.now(), ease = Math.exp(-(t - labelsAt) / 80), boxes = []; labelsAt = t;
    const here = views.slice(0, state.owned).reduce((a, b) => (fieldDist(b, near) < fieldDist(a, near) ? b : a));
    for (const v of views) {
      v3.set(v.x, v.y + (v.stage >= 3 ? 2.1 : 0.9), v.z).project(camera);
      const vis = show && v.i < state.owned && Math.hypot(v.x - near.x, v.z - near.z) < 7 && v3.z < 1 && Math.abs(v3.x) < 1.2 && Math.abs(v3.y) < 1.2;
      v.label.style.display = vis ? '' : 'none';
      if (!vis) continue;
      const x = (v3.x * 0.5 + 0.5) * window.innerWidth, y = (-v3.y * 0.5 + 0.5) * window.innerHeight, w = v.label.offsetWidth, on = v === here && fieldDist(v, near) < 0.9, edge = w / 2 + 4;
      const want = on ? Math.max(edge, Math.min(window.innerWidth - edge, x)) - x : 0;
      v.shift = want + (v.shift - want) * ease;
      v.label.classList.toggle('here', on);
      v.label.style.transform = `translate(-50%, -100%) translate(${x + v.shift}px, ${y}px)`;
      boxes.push({ x: x + v.shift, y, w, h: v.label.offsetHeight });
    }
    return boxes;
  }

  // 동작은 규칙에 맡기고, 성공하면 저장·화면 갱신을 알린다
  let luck = Math.random;                          // 첫 퀘스트 동안에는 잡초·동물·도구 부서짐이 없게 바꿔 둔다
  const act = (fn) => (...args) => { const r = fn(...args); if (r) onChange(); return r; };

  return {
    bestTool: () => R.bestTool(state),
    expire: () => { const n = R.expire(state, now()); if (n) onChange(); return n; },
    get state() { return state; },
    plots: views, meshes, update, updateLabels, celebrate,
    get owned() { return state.owned; },
    phase: (i) => R.phaseOf(state.plots[i], now()),
    tillSeconds: () => R.tillSeconds(state),
    till: act((i) => R.till(state, i, now(), luck)),
    spreadCompost: act((i) => R.spreadCompost(state, i, now())),
    layMulch: act((i) => R.layMulch(state, i, now(), luck)),
    plant: act((i, id, season) => R.plant(state, i, id, now(), season, luck)),
    water: act((i) => R.water(state, i, now())),
    pullWeeds: act((i, taps) => R.pullWeeds(state, i, now(), taps)),
    weedy: (i) => R.weedy(state.plots[i], now()),
    sprinklerOn: (i) => R.sprinklerOn(state, i, now()),
    rotten: (i) => R.rotten(state, i, now()),
    buySprinkler: (wallet) => { const k = R.buySprinkler(state, wallet, now(), pctOf(growth), pctOf(growth.charm)); if (k >= 0) onChange(); return k; },
    harvest: act((i) => R.harvest(state, i, now(), luck, growth)),
    swapSeeds: act((season) => R.swapSeeds(state, season)),
    get growth() { return growth; },
    set growth(g) { growth = g; },
    get pct() { return pctOf(growth); },
    get charmPct() { return pctOf(growth.charm); },
    giftReady: (points) => R.giftReady(growth, points, Date.now()),
    takeGift: act((points, season) => R.takeGift(state, growth, points, season, Date.now())),
    firstCare: (i) => R.firstCare(state, i),
    decay: () => { const n = R.decay(state, now()); if (n) onChange(); return n; },   // 썩었으면 { rotten: true }
    buyPlots: act((n, wallet, out) => R.buyPlots(state, n, wallet, out, pctOf(growth), pctOf(growth.charm))),
    canSellPlot: (i) => R.canSellPlot(state, i, now()),
    takePlot: act((i) => R.takePlot(state, i, now())),
    givePlot: act((land) => R.givePlot(state, land, now())),
    setCalm: (v) => { luck = v ? () => 0.99 : Math.random; },
    hurry: act((i, sec) => R.hurry(state, i, now(), sec)),
    stock: (crop) => R.stock(state, crop),
    addStock: (crop, n) => R.addStock(state, crop, n),
    takeStock: (crop, n) => R.takeStock(state, crop, n),
    addItem: act((id, grade, n) => R.addItem(state, id, grade, n)),
    takeItem: act((id, grade, n) => R.takeItem(state, id, grade, n)),
    giveItem: act((id, grade, n) => R.giveItem(state, id, grade, n)),
    warehouse: () => R.warehouse(state),
    snapshot: () => R.snapshot(state),
    restore(snap) { state = R.restore(snap, now()); },
  };
}
