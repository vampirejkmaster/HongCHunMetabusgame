// 💦 홍천 9경 · 가령폭포의 땅과 볼거리: 빽빽한 숲, 말굽 모양 절벽과 높은 폭포, 물안개와 무지개. 자리와 진행 규칙은 garyeong-rules.js, 공통 화면은 nine-zone.js
// 실제 지형이 아니라 가령폭포의 특징(숲에 가린 높은 외줄기 폭포)만 본뜬 모형이다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { makeSign } from './signs.js';
import { waterAmount, flowWater, fallDrops } from './water.js';
import { carved, boulder, rockNormal } from './rock.js';
import { fractalTree } from './tree.js';
import { SEEDS } from './tree-rules.js';
import { textured, groundUv, repaint } from './texture.js';
import { groundTile, pathTile, woodTile } from './texture-rules.js';
import { GR, TRAIL, STREAM, POOL, FALLS, WATER_Y, HALF, CLIFF, BRIDGE, SIGN, REST, ROCK, VIEW, STOPS, ITEMS, TREES, LOOK_EYE, VIEW_EYE, edgeOf, hillOf, groundY, cliffTop, cliffPush, cliffStain, soilAt, notch, nearCamera, createWalk, waterAt, shutOf, lookUp, viewShot } from './garyeong-rules.js';
import { nearestOn, lengthOf, pointAt } from './nine-walk.js';

export const LEAF = { spring: ['#3f7348', '#8fc06a', '#5f9a50'], summer: ['#2f6340', '#5a9a48', '#3f8044'], autumn: ['#4a7048', '#d08a35', '#bd5530'], winter: ['#486555', '#8f8875', '#74826f'] };
export const GRASS = { spring: '#77a058', summer: '#5f8c4a', autumn: '#988650', winter: '#979a84' };
export const ROCKS = ['#83867f', '#74776f', '#8f8b80', '#7b7e77'], MOSS = '#64824c', WET = ['#5d6664', '#545d5d'];
const face = (y) => CLIFF.r + 0.13 * y;                                   // 절벽 면: 위로 갈수록 조금 물러난다
const mesh = (pos, col) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); return geo; };
// 점들의 줄을 세모 그물로. paint(점 셋) → 색
export function facets(rows, rand, paint) {
  const pos = [], col = [], color = new THREE.Color();
  const tri = (...p) => { color.set(paint(p)).offsetHSL(0, 0, (rand() - 0.5) * 0.045); for (const o of p) { pos.push(o[0], o[1], o[2]); col.push(color.r, color.g, color.b); } };
  for (let j = 1; j < rows.length; j++) for (let i = 1; i < rows[j].length; i++) {
    const a = rows[j - 1][i - 1], b = rows[j - 1][i], c = rows[j][i - 1], d = rows[j][i];
    if ((i + j) % 2) { tri(a, c, b); tri(b, c, d); } else { tri(a, c, d); tri(a, d, b); }
  }
  return mesh(pos, col);
}
export const pick = (list, rand) => list[Math.floor(rand() * list.length)], mean = (p, k) => (p[0][k] + p[1][k] + p[2][k]) / 3;
// 숲 바닥과 둘레의 산: 가운데는 촘촘하고 먼 쪽은 성긴 그물
function forestFloor(season, rand) {
  const N = 50, at = (i) => { const v = i / N; return 128 * (0.55 * v + 0.45 * v ** 3); }, rows = [], grass = GRASS[season] ?? GRASS.summer;
  for (let j = -N; j <= N; j++) rows.push(Array.from({ length: N * 2 + 1 }, (_, i) => {
    const x0 = at(i - N) - 14, z0 = at(j) - 4, k = hillOf(x0, z0) > 1 ? 1.4 : 0, x = x0 + (rand() - 0.5) * k, z = z0 + (rand() - 0.5) * k; return [x, groundY(x, z) + (rand() - 0.5) * k * 0.6, z, edgeOf(x, z)];
  }));
  return facets(rows, rand, (p) => { const e = mean(p, 3), ys = p.map((o) => o[1]); return e < 0.2 ? '#4f736d' : e < 1.5 ? '#a19c89' : Math.max(...ys) - Math.min(...ys) > 4 ? pick(ROCKS, rand) : rand() < 0.16 ? '#7f7a4e' : grass; });
}
// 말굽 절벽: 층층이 튀어나온 바위 면. 길이 지나는 틈에서는 낮아진다
function cliffWall(rand) {
  const rows = [];
  for (let a = -1.9; a <= 1.901; a += 0.075) {
    const top = cliffTop(a) * notch(CLIFF.x + Math.sin(a) * (CLIFF.r + 3), CLIFF.z - Math.cos(a) * (CLIFF.r + 3)) + 0.5 * Math.sin(a * 9), row = [];
    for (let j = 0; j <= 13; j++) {
      const y = -1.6 + (top + 1.6) * Math.min(1, j / 12), jag = (y > 0.5 ? 1 : 0.3) * (rand() - 0.5), ledge = j % 3 === 0 ? -0.7 : 0.25, r = face(Math.max(0, y)) + ledge * Math.min(1, y / 5) + jag * 1.5 + (j === 13 ? 5 : 0), b = a + (rand() - 0.5) * 0.04;
      row.push([CLIFF.x + Math.sin(b) * r, y + jag * 0.8, CLIFF.z - Math.cos(b) * r, Math.abs(a), j]);
    }
    rows.push(row);
  }
  return facets(rows, rand, (p) => (mean(p, 4) > 12 ? MOSS : mean(p, 3) < 0.17 ? pick(WET, rand) : mean(p, 4) % 3 < 0.7 && rand() < 0.55 || rand() < 0.07 ? MOSS : pick(ROCKS, rand)));
}
// 떨어지는 물줄기 무늬 (위아래로 이어진다)
export function streakTexture(rand, n, base) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'), side = (px) => Math.sin(Math.PI * px / 128) ** 0.6;
  for (let px = 0; px < 128; px += 2) { x.fillStyle = `rgba(214,234,240,${base * side(px + 1)})`; x.fillRect(px, 0, 2, 256); }
  for (let i = 0; i < n; i++) { const px = 6 + rand() * 114, y = rand() * 256, h = 40 + rand() * 110, w = 1 + rand() * 4; x.fillStyle = `rgba(${rand() < 0.25 ? '150,190,204' : '255,255,255'},${(0.25 + rand() * 0.5) * side(px)})`; for (const k of [0, -256]) x.fillRect(px, y + k, w, h); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 폭포 띠: 절벽 면을 따라 꼭대기에서 소까지. w(v) 는 높이 v(0 아래~1 위)의 반폭, out 은 면에서 떠 있는 거리
function fallSheet(x0, top, w, out) {
  const geo = new THREE.PlaneGeometry(1, 1, 4, 16), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5, y = WATER_Y + (top - WATER_Y) * v, r = face(y) - out - 1.1 * (1 - v) ** 2 - 0.25 * (1 - u * u);
    p.setXYZ(i, x0 + u * w(v), y, CLIFF.z - r);
  }
  geo.computeVertexNormals(); return geo;
}
export const softDot = (rgb) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${rgb},.8)`); g.addColorStop(0.45, `rgba(${rgb},.3)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

export const GARYEONG = {      // shut(walk): 눈을 감은 정도 0~1 (화면이 어두워지고 음악이 잦아든다) · shot 의 talk: 이야기 글을 숨기지 않는 장면
  id: 'garyeong', name: '가령폭포', button: '💦 홍천 9경 가령폭포', at: GR, stops: STOPS, items: ITEMS, createWalk, short: { tells: 2, time: '약 1분' }, waterAt, ground: groundY,
  yaw: Math.atan2(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]), pitch: 0.13, face: FALLS, sit: 'chair', music: './assets/music/garyeong.mp3', flow: 3,
  shut: (w) => shutOf(w?.act ?? null),
  shot(w) {
    if (w?.stood?.i === 1) return { k: viewShot(w.stood.t), eye: VIEW_EYE, talk: true };
    const { k, pitch } = lookUp(w?.act ?? null); return { k, eye: { ...LOOK_EYE, yaw: Math.atan2(FALLS.x - LOOK_EYE.x, FALLS.z - LOOK_EYE.z), pitch, fov: 76 } };
  },
  mood: { sky: '#cfe4da', light: 1.6, hemi: 1.25, fogNear: 24, fogFar: 92, text: '🌤️ 한낮 · 숲과 물안개' },
  mist: { y: -0.5, thin: 0.5, power: 0.022 },      // 개울과 소 위에 고인 물안개 (lights.js)
  lights: { fog: true, rays: true },      // 나뭇잎 사이로 드는 빛줄기 (gfx-rules.js 의 lightsNow)
  act: { label: '👂 눈 감고 듣기', toast: '👂 눈을 감고 물소리에 귀를 기울여요' },
  again: '다시 걸어 주셔서 반가워요. 폭포는 오늘도 숲 뒤에서 기다렸습니다.',
  liftAt: (x, z) => 0.16 * Math.min(1, Math.max(0, (BRIDGE.len / 2 + 0.3 - Math.hypot(x - BRIDGE.x, z - BRIDGE.z)) / 0.5)),
  build({ g, season, rand, add, many, ribbon, flowTexture }) {
    const amount = waterAmount(), grain = amount ? { normalMap: rockNormal(), vertexColors: true } : {}, stone = (n = 1) => (amount ? boulder(n) : dodeca());      // 그래픽 품질이 '낮음'이면 amount 0: 물과 바위를 간단하게
    const leaf = LEAF[season] ?? LEAF.summer, rock = makeMat('#878a83', grain), dark = makeMat('#6b706a', grain), mossRock = makeMat('#6a8a50', grain), moss = makeMat('#6a8a50'), wood = makeMat('#8a6240'), pale = makeMat('#aeab9e', grain), painted = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
    const loop = [...TRAIL, TRAIL[0]], dodeca = () => new THREE.DodecahedronGeometry(1, 0), open = (x, z) => nearestOn(loop, x, z).d > 1.8 && nearCamera(x, z) > 2 && Math.hypot(x - ROCK.x, z - ROCK.z) > 2.4;
    const land = forestFloor(season, rand), soil = painted(), path = makeMat('#bfa67c');
    if (amount) {      // 코드로 그린 무늬 (texture.js): 풀결과 낙엽이 섞인 바닥, 잔돌 섞인 흙길, 나뭇결
      const grass = new THREE.Color(GRASS[season] ?? GRASS.summer), dirt = new THREE.Color('#86744f'), mix = new THREE.Color();
      repaint(land, (c, x, y, z) => { const e = edgeOf(x, z); if (e > 0.4 && y < 30) c.lerp(mix.copy(grass).lerp(dirt, soilAt(x, z)), 0.72 * Math.min(1, (e - 0.4) / 2)); });
      groundUv(land, 5); textured(soil, groundTile); textured(path, pathTile); textured(wood, woodTile); path.transparent = true; path.depthWrite = false;
    }
    add(land, soil, 0, 0, 0);
    const wall = painted(); wall.side = THREE.DoubleSide; wall.emissive.set('#23261f'); if (amount) wall.normalMap = grain.normalMap; const wetTint = new THREE.Color('#4c5a5c'), mossTint = new THREE.Color('#55713f');
    add(amount ? repaint(carved(cliffWall(rand), amount < 1 ? 3 : 5, cliffPush, 3.2), (c, x, y, z) => { const s = cliffStain(x, y, z); c.lerp(mossTint, 0.6 * s.moss).lerp(wetTint, 0.7 * s.wet); }) : cliffWall(rand), wall, 0, 0, 0);
    // 산책로: 물을 건너는 자리에서는 끊는다
    let run = [];
    const lay = () => { if (run.length > 1) ribbon(run, 1.05, 0.06, path); run = []; };
    for (const p of loop) { if (edgeOf(...p) > 1.3) run.push(p); else lay(); } lay();
    // 개울과 소. 그래픽 품질이 '낮음'이면 간단한 물, 아니면 아래(바위 다음)에서 흐르는 물과 물방울을 그린다 (water.js)
    const flow = flowTexture(rand, '#6fb3ac'); if (!amount) ribbon(STREAM, HALF + 0.9, WATER_Y, new THREE.MeshStandardMaterial({ map: flow, roughness: 0.18 }));
    if (!amount) add(new THREE.CircleGeometry(POOL.r + 1.2, 36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4b9690', roughness: 0.12 }), POOL.x, WATER_Y + 0.02, POOL.z, false);
    // 폭포: 넓은 물줄기, 그 앞을 빠르게 떨어지는 굵은 물살, 곁으로 흘러내리는 가는 물
    const slow = streakTexture(rand, 60, 0.75), quick = streakTexture(rand, 34, 0), top = CLIFF.h - 0.6, sheet = (map, x, w, out, y = top) => { const m = add(fallSheet(x, y, w, out), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, false); m.renderOrder = 1 + out; return m; };
    slow.repeat.set(1, 2); quick.repeat.set(1, 1.3);
    sheet(slow, 0, (v) => 2.7 - 1.2 * v, 0.9); sheet(quick, 0.1, (v) => 2.5 - 1.2 * v, 1.25); sheet(quick, 3.4, (v) => 0.75 - 0.4 * v, 0.9, top - 9); sheet(quick, -3.7, (v) => 0.6 - 0.35 * v, 0.9, top - 15);
    // 꼭대기에서 물이 넘어오는 자리와 떨어지는 자리의 물거품
    add(new THREE.BoxGeometry(3, 0.25, 7), new THREE.MeshStandardMaterial({ color: '#cfe6ea', roughness: 0.3 }), 0, top + 0.05, CLIFF.z - face(top) - 2.3, false);
    for (const s of [-1, 1]) add(stone(3), rock, s * 2.5, top + 0.4, CLIFF.z - face(top) - 0.3).scale.set(1.4, 1.3, 1.8);
    const foam = Array.from({ length: amount ? 0 : 5 }, () => { const m = add(new THREE.RingGeometry(0.75, 1, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }), FALLS.x, WATER_Y + 0.06, FALLS.z + 1.2, false); return m; });
    // 물안개: 폭포 밑에서 피어올라 흩어진다
    const mistMap = softDot('240,250,250'), mist = Array.from({ length: amount ? 0 : 12 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistMap, transparent: true, depthWrite: false })); m.userData = { t: i / 12, x: (rand() - 0.5) * 7, r: 0.8 + rand() * 0.6 }; m.renderOrder = 4; g.add(m); return m; });
    // 무지개: 소 위에 걸린 옅은 반원
    const bow = new THREE.RingGeometry(5.6, 6.9, 48, 7, 0.12, Math.PI - 0.24), bp = bow.attributes.position, tint = new THREE.Color(), bc = [];
    for (let i = 0; i < bp.count; i++) { const k = (Math.hypot(bp.getX(i), bp.getY(i)) - 5.6) / 1.3, a = Math.atan2(bp.getY(i), bp.getX(i)); tint.setHSL(0.76 * (1 - k), 0.85, 0.6); bc.push(tint.r, tint.g, tint.b, Math.sin(Math.PI * k) * Math.min(1, Math.sin(a) * 1.8)); }
    bow.setAttribute('color', new THREE.Float32BufferAttribute(bc, 4));
    const rainbow = add(bow, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), -1.2, 0.2, -33.5, false); rainbow.renderOrder = 5;
    // 바위: 개울가 자갈돌, 폭포 밑과 소 둘레의 큰 바위, 숲 속의 이끼 바위
    const stones = [], big = [], mossy = [], put = (list, x, z, k, flat = 0.7) => list.push({ x, y: groundY(x, z) + k * 0.2, z, s: [k * (0.8 + rand() * 0.5), k * flat, k], r: rand() * 6 });
    for (let i = 0; i < 300; i++) { const p = pointAt(STREAM, 8 + rand() * (lengthOf(STREAM) - 70)), off = (rand() < 0.5 ? -1 : 1) * (HALF - 0.7 + rand() * 2), x = p.x + Math.cos(p.yaw) * off, z = p.z - Math.sin(p.yaw) * off, k = 0.18 + rand() ** 2 * 0.75; if (edgeOf(x, z) > -0.9 && nearestOn(loop, x, z).d > 1.2 + k && nearCamera(x, z) > 1 + k) put(stones, x, z, k); }
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, r = POOL.r - 0.3 + rand() * 1.6, x = POOL.x + Math.sin(a) * r, z = POOL.z + Math.cos(a) * r, k = 0.35 + rand() * (z < POOL.z ? 1.1 : 0.4); if (edgeOf(x, z) > -0.8 && nearestOn(loop, x, z).d > 1.2 + k && Math.hypot(x - LOOK_EYE.x, z - LOOK_EYE.z) > 2 + k) put(z < POOL.z ? big : stones, x, z, k, 0.8); }
    for (const [x, k] of [[-2.8, 1.2], [2.9, 1.4], [-1.2, 0.7], [1.5, 0.8]]) big.push({ x, y: WATER_Y + k * 0.2, z: FALLS.z + 0.6 + k * 0.3, s: [k, k * 0.8, k], r: x });
    for (let i = 0; i < 150; i++) { const a = rand() * 6.283, r = 50 * Math.sqrt(rand()), x = Math.sin(a) * r - 18, z = Math.cos(a) * r + 4, k = 0.4 + rand() * 0.9; if (edgeOf(x, z) > 2 && open(x, z) && nearCamera(x, z) > 1.5 + k && nearestOn(loop, x, z).d > 1.4 + k) put(mossy, x, z, k); }
    many(stone(), rock, stones); many(stone(amount < 1 ? 3 : 4), dark, big); many(stone(), mossRock, mossy);
    // 앉는 바위와 징검다리
    const plain = () => [0, 0, 0, 1], soaked = (x, y) => [0, 0, 0, 0.5 + 0.5 * Math.min(1, Math.max(0, (y - 0.1) / 0.25))];      // 징검돌은 물에 닿는 아래쪽이 젖어 진하다
    const seat = add(amount ? carved(new THREE.CylinderGeometry(1, 1.12, 0.62, 9), 1, plain, 1.4) : new THREE.CylinderGeometry(1, 1.12, 0.62, 9), pale, ROCK.x, ROCK.h - 0.31, ROCK.z); seat.scale.set(1.5, 1, 0.95); seat.rotation.y = 0.1;
    const steps = []; let gap = 0;
    loop.forEach((p, i) => { if (!i || p[1] > -15) return; gap += Math.hypot(p[0] - loop[i - 1][0], p[1] - loop[i - 1][1]); if (edgeOf(...p) < 1.2 && gap > 0.95) { gap = 0; steps.push({ x: p[0], y: -0.76, z: p[1], s: [0.6, 1.6, 0.54], r: rand() * 3 }); } });
    many(amount ? carved(new THREE.CylinderGeometry(1, 1.15, 1, 8), 4, soaked, 1.4) : new THREE.CylinderGeometry(1, 1.15, 1, 8), pale, steps);
    // 바위와 징검돌을 돌아 흐르는 물, 폭포에서 떨어지고 튀는 물방울
    const live = [];
    if (amount) {
      const rocks = [...stones, ...big, ...steps].filter((o) => edgeOf(o.x, o.z) < 0.4).map((o) => ({ x: o.x, z: o.z, r: Math.max(o.s[0], o.s[2]) * 0.9 })), tip = [0, top, CLIFF.z - face(top) + 0.95], foot = [0, WATER_Y, CLIFF.z - face(WATER_Y) + 0.95];
      live.push(flowWater({ flow: { line: STREAM, half: HALF, pool: POOL, fall: { x: 0, z: foot[2] + 1.1 }, rocks }, y: WATER_Y + 0.02, rand }));
      live.push(fallDrops({ top: tip, foot, wide: [2.6, 1.4], bulge: 1.1, drops: 420, splash: 340, mist: 14, amount, rand }));
      for (const o of live) g.add(o.mesh);
    }
    // 나무다리
    const br = new THREE.Group(); br.position.set(BRIDGE.x, 0, BRIDGE.z); br.rotation.y = BRIDGE.yaw; g.add(br);
    const plank = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; br.add(m); }, L = BRIDGE.len, n = Math.round(L / 0.68);
    for (let i = 0; i < n; i++) plank(2.6, 0.12, 0.6, 0, 0.1, (i + 0.5) * L / n - L / 2);
    for (const x of [-1.3, 1.3]) { plank(0.1, 0.1, L, x, 0.85, 0); for (const k of [-0.48, -0.16, 0.16, 0.48]) plank(0.14, 1.8, 0.14, x, 0, k * L); }
    // 나무: 줄기가 길고 잎은 머리 위에 있어 숲 지붕 아래를 걷는다
    const trees = TREES.map((t) => ({ ...t, y: groundY(t.x, t.z) - 0.3 })), pines = trees.filter((t) => t.pine), rounds = trees.filter((t) => !t.pine);
    if (amount) {      // 가지가 되풀이해 갈라지는 프랙탈 나무 (tree.js). 길에서 가까운 나무는 촘촘하게, 먼 나무는 성기게
      const bark = makeMat('#6b503a', grain), green = leaf.map((c) => makeMat(c, { vertexColors: true, side: THREE.DoubleSide })), near = (t) => nearestOn(loop, t.x, t.z).d < (amount < 1 ? 9 : 14);
      const plant = (list, kind, tone) => [3, 2].forEach((levels) => { const some = list.filter((t) => near(t) === (levels > 2)); SEEDS[kind].forEach((seed, i, all) => { const own = some.filter((_, n) => n % all.length === i).map((t) => ({ x: t.x, y: t.y, z: t.z, s: [t.k, t.k, t.k], r: t.x * 3 })), m = fractalTree(kind, seed, levels); if (own.length) { many(m.wood, bark, own); many(m.leaf, green[tone(i)], own); } }); });
      plant(pines, 'pine', () => 0); plant(rounds, 'round', (i) => 1 + i % 2);
    } else {
      many(new THREE.CylinderGeometry(0.62, 1, 1, 6), makeMat('#654b36'), trees.map((t) => ({ x: t.x, y: t.y + 3 * t.k, z: t.z, s: [0.3 * t.k, 6 * t.k, 0.3 * t.k], r: t.x })));
      many(new THREE.ConeGeometry(1, 1, 7), makeMat(leaf[0]), pines.flatMap((t) => [[2.3, 3.2, 5], [1.8, 2.9, 6.9], [1.15, 2.6, 8.7]].map(([r, h, y]) => ({ x: t.x, y: t.y + y * t.k, z: t.z, s: [r * t.k, h * t.k, r * t.k], r: t.x + y }))));
      [1, 2].forEach((k) => many(new THREE.IcosahedronGeometry(1, 1), makeMat(leaf[k]), rounds.filter((_, i) => i % 2 === k - 1).flatMap((t) => [[0, 6.6, 0, 2.3], [1.2, 5.6, 0.5, 1.5], [-0.9, 5.8, -0.9, 1.6]].map(([dx, y, dz, r]) => ({ x: t.x + dx * t.k, y: t.y + y * t.k, z: t.z + dz * t.k, s: [r * t.k, r * 0.85 * t.k, r * t.k], r: t.z })))));
    }
    // 절벽 턱의 작은 소나무
    const perch = []; for (let i = 0; i < 26; i++) { const a = (rand() - 0.5) * 2.9, y = 6 + rand() * 26; if (Math.abs(a) > 0.32 && y < cliffTop(a) - 1) perch.push({ x: CLIFF.x + Math.sin(a) * (face(y) - 0.3), y, z: CLIFF.z - Math.cos(a) * (face(y) - 0.3), k: 0.5 + rand() * 0.4 }); }
    many(new THREE.ConeGeometry(1, 1, 6), makeMat(leaf[0]), perch.flatMap((t) => [[1.2, 1.7, 0.9], [0.8, 1.5, 1.9]].map(([r, h, y]) => ({ x: t.x, y: t.y + y * t.k, z: t.z, s: [r * t.k, h * t.k, r * t.k], r: t.x }))));
    // 고사리, 셋째 이야기 둘레의 산나물과 야생화
    const ferns = [], herbs = [], petals = [[], [], []];
    for (let i = 0; i < 520; i++) { const a = rand() * 6.283, r = 52 * Math.sqrt(rand()), x = Math.sin(a) * r - 18, z = Math.cos(a) * r + 2; if (edgeOf(x, z) > 1.6 && open(x, z)) ferns.push({ x, y: groundY(x, z) + 0.2, z, s: [0.32, 0.5 + rand() * 0.25, 0.32], r: rand() * 3 }); }
    const o = STOPS[2], s0 = nearestOn(loop, o.x, o.z).s;
    for (let i = 0; i < 230; i++) { const p = pointAt(loop, s0 - 7 + rand() * 27), off = (rand() < 0.5 ? -1 : 1) * (1.5 + rand() ** 1.5 * 4), x = p.x + Math.cos(p.yaw) * off, z = p.z - Math.sin(p.yaw) * off, y = groundY(x, z); if (nearestOn(loop, x, z).d < 1.4) continue; if (i % 3) petals[i % 9 % 3].push({ x, y: y + 0.38 + rand() * 0.2, z, s: [0.13, 0.09, 0.13], r: rand() * 3 }); else herbs.push({ x, y: y + 0.12, z, s: [0.34, 0.16, 0.34], r: rand() * 3 }); }
    many(new THREE.ConeGeometry(1, 1, 5), moss, ferns, false); many(new THREE.IcosahedronGeometry(1, 0), makeMat('#7fae4e'), herbs, false);
    many(new THREE.CylinderGeometry(1, 1, 1, 3), moss, petals.flat().map((p) => ({ ...p, y: p.y - 0.22, s: [0.02, 0.45, 0.02] })), false);
    ['#fff6e6', '#f2c94c', '#b79be0'].forEach((c, i) => many(new THREE.OctahedronGeometry(1, 0), makeMat(c), petals[i], false));
    // 입구 간판
    const turn = Math.atan2(TRAIL[0][0] - SIGN.x, TRAIL[0][1] - SIGN.z), sign = makeSign('가령폭포 · 숲이 감춘 물소리', { w: 7, h: 1.3, bg: '#2f6b50' }); sign.position.set(SIGN.x, 2.8, SIGN.z); sign.rotation.y = turn; g.add(sign);
    add(new THREE.CylinderGeometry(0.12, 0.14, 2.9, 6), wood, SIGN.x - Math.sin(turn) * 0.16, 1.3, SIGN.z - Math.cos(turn) * 0.16);
    return (dt, time, walk) => {
      flow.offset.y -= dt * 0.24; slow.offset.y += dt * 0.75; quick.offset.y += dt * 1.15;
      for (const o of live) o.update(time);
      foam.forEach((m, i) => { const k = (time * 0.32 + i / 5) % 1; m.scale.setScalar(1.6 + k * 4.6); m.material.opacity = 0.55 * (1 - k); });
      mist.forEach((m) => { const d = m.userData, k = (d.t + time * 0.07) % 1; m.position.set(FALLS.x + d.x * (0.6 + k * 0.9), WATER_Y + 0.8 + k * 5.5, FALLS.z + 1.6 + k * 3.2); m.scale.setScalar(d.r * (3 + k * 5)); m.material.opacity = 0.5 * Math.sin(Math.PI * k); });
      // 무지개는 폭포를 바라보는 동안에만 옅게 떠오른다
      const seen = walk.act !== null && walk.resting ? 0.34 : Math.hypot(walk.at.x - VIEW.x, walk.at.z - VIEW.z) < 14 ? 0.2 : 0; rainbow.material.opacity += (seen - rainbow.material.opacity) * Math.min(1, dt * 0.8);
    };
  },
};
