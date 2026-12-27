// 🔔 홍천 9경 · 공작산 수타사의 땅과 볼거리: 너른 암반과 깊은 소, 출렁다리, 기와지붕의 절과 종각, 생태숲 연못. 자리와 진행 규칙은 sutasa-rules.js, 공통 화면은 nine-zone.js
// 실제 절을 옮긴 것이 아니라 산사의 느낌만 본뜬 모형이다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { makeSign } from './signs.js';
import { LEAF, GRASS, ROCKS, facets, pick, mean } from './garyeong.js';
import { ST, TRAIL, STREAM, POOL, POND, WATER_Y, HALF, YARD, HALL, SIDE, LODGE, BELL, SWING, STONE, SIGN, STOPS, ITEMS, TREES, STRIKE, RISE, SWING_EYE, edgeOf, hillOf, groundY, liftAt, sagOf, trailD, nearCamera, createWalk, waterAt, hushOf, riseOf, ringOf, riseEye, swingShot, photoOn } from './sutasa-rules.js';
import { nearestOn, lengthOf, pointAt } from './nine-walk.js';
import { dress } from './nine-dress.js';
import { textured } from './texture.js';
import { roofTile, plasterTile } from './texture-rules.js';

const TILE = ['#4a5259', '#525b62', '#434b52'], inYard = (x, z) => x > YARD.x0 && x < YARD.x1 && z > YARD.z0 && z < YARD.z1;
function floor(season, rand) {
  const N = 50, at = (i) => { const v = i / N; return 132 * (0.55 * v + 0.45 * v ** 3); }, rows = [], grass = GRASS[season] ?? GRASS.summer;
  for (let j = -N; j <= N; j++) rows.push(Array.from({ length: N * 2 + 1 }, (_, i) => {
    const x0 = at(i - N) - 16, z0 = at(j) - 14, k = hillOf(x0, z0) > 1 ? 1.4 : 0, x = x0 + (rand() - 0.5) * k, z = z0 + (rand() - 0.5) * k; return [x, groundY(x, z) + (rand() - 0.5) * k * 0.6, z, edgeOf(x, z)];
  }));
  return facets(rows, rand, (p) => { const e = mean(p, 3), ys = p.map((o) => o[1]); return e < 0.2 ? '#4c6f6a' : e < 2.6 ? '#b3ab98' : inYard(mean(p, 0), mean(p, 2)) ? '#c8b48c' : Math.max(...ys) - Math.min(...ys) > 4.5 ? pick(ROCKS, rand) : rand() < 0.12 ? '#8c8450' : grass; });
}
// 기와지붕: 가운데 용마루에서 처마로 오목하게 내려오고 네 귀가 살짝 들린다. t 0 용마루 ~ 1 처마
function roofGeo(h, rand) {
  const W = h.w / 2 + 1.3, D = h.d / 2 + 1.3, ridge = Math.max(0.3, W - D * 1.05), y = (t, c) => h.roof * (1 - t) ** 1.35 + 0.5 * t * t * Math.abs(c) ** 4, T = [0, 0.2, 0.4, 0.6, 0.8, 1], C = Array.from({ length: 13 }, (_, i) => i / 6 - 1), rows = [];
  for (const s of [-1, 1]) {
    rows.push(T.map((t) => C.map((c) => [c * (ridge + (W - ridge) * t), y(t, c), s * D * t])));
    rows.push(T.map((t) => C.map((c) => [s * (ridge + (W - ridge) * t), y(t, c), c * D * t])));
  }
  return { ridge, faces: rows.map((r, n) => {      // 기와 무늬 자리: 처마를 따라 한 장에 0.56, 비탈을 따라 0.42
    const geo = facets(r, rand, () => pick(TILE, rand)), p = geo.attributes.position, uv = []; for (let i = 0; i < p.count; i++) { const [a, b] = n % 2 ? [p.getZ(i), Math.abs(p.getX(i))] : [p.getX(i), Math.abs(p.getZ(i))]; uv.push(a / 0.56, -b * 1.2 / 0.42); }
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return geo;
  }) };
}
const bellGeo = () => new THREE.LatheGeometry([[0, 1.9], [0.42, 1.86], [0.62, 1.68], [0.7, 1.3], [0.76, 0.7], [0.78, 0.25], [0.8, 0], [0.7, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 20);

export const SUTASA = {      // hush(walk): 음악이 잦아드는 정도 0~1 · bellAt: 종이 울리는 때 · sunAt: 해의 자리(사람에서 떨어진 거리)
  id: 'sutasa', name: '공작산 수타사', button: '🔔 홍천 9경 수타사', at: ST, stops: STOPS, items: ITEMS, createWalk, short: { tells: 3, time: '약 1분 10초' }, waterAt, liftAt, ground: groundY,
  yaw: Math.atan2(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]), pitch: 0.16, face: BELL, sit: 'stand', music: './assets/music/sutasa.mp3', flow: 2, bellAt: STRIKE,
  hush: (w) => hushOf(w?.act ?? null),
  shot(w) {
    if (w?.stood?.i === 1) return { k: swingShot(w.stood.t), eye: SWING_EYE, talk: true };
    return { k: riseOf(w?.act ?? null), eye: riseEye(w?.act ?? RISE) };
  },
  photo: { src: './assets/nine/sutasa-photo.webp', name: '홍천 수타사', credit: 'ⓒ한국관광콘텐츠랩-황성훈', on: (w) => photoOn(w.act) },
  mood: { sky: '#f1d9b6', light: 1.9, hemi: 1.05, sun: '#ffd39a', fogNear: 38, fogFar: 170, text: '🌇 늦은 오후 · 금빛 햇살' }, sunAt: [29, 25, 13],
  lights: { fog: false, rays: true },      // 비스듬히 드는 햇살 (gfx-rules.js 의 lightsNow)
  act: { label: '🔔 종 울리기', toast: '🔔 종소리가 사라질 때까지 들어 보세요' },
  again: '다시 찾아 주셔서 반가워요. 종소리는 오늘도 숲 끝까지 다녀왔습니다.',
  build({ g, season, rand, add, many, ribbon, flowTexture }) {
    const loop = [...TRAIL, TRAIL[0]], D = dress({ g, many, loop }), { amount } = D, plaster = (mat) => (amount ? textured(mat, plasterTile) : mat);
    const leaf = LEAF[season] ?? LEAF.summer, rock = D.rock('#a9a496'), slab = D.rock('#b9b3a2'), dark = makeMat('#777a72'), moss = makeMat('#6a8a50'), wood = D.wood(makeMat('#8a6240')), red = makeMat('#8f4a36'), pale = makeMat('#b9b3a2'), green = makeMat('#4f7d6c'), clay = plaster(makeMat('#e6d8b8')), tile = makeMat('#454d54');
    const painted = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide }), box = () => new THREE.BoxGeometry(1, 1, 1);
    const free = (x, z, m) => trailD(x, z) > m && nearCamera(x, z) > m * 0.8 && !inYard(x, z) && Math.hypot(x - POND.x, z - POND.z) > POND.r + 0.6;
    const land = floor(season, rand), soil = painted(); D.ground(land, soil, GRASS[season] ?? GRASS.summer, '#8c8450', (x, y, z) => (inYard(x, z) || y > 2 ? 0 : Math.min(1, Math.max(0, (y + 0.12) / 0.1)))); add(land, soil, 0, 0, 0, false);
    // 산책로: 다리를 건너는 자리에서는 끊는다
    const path = D.path(makeMat('#cdb282')); let run = []; const lay = () => { if (run.length > 1) ribbon(run, 1.1, 0.06, path); run = []; };
    for (const p of [...loop, loop[1]]) { if (!liftAt(...p)) run.push(p); else lay(); } lay();
    // 계곡물과 소, 연못
    const flow = flowTexture(rand, '#6aa9a2'), still = (o, r, y, c) => add(new THREE.CircleGeometry(r, 36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.12 }), o.x, y, o.z, false);
    if (!amount) { ribbon(STREAM, HALF + 0.9, WATER_Y, new THREE.MeshStandardMaterial({ map: flow, roughness: 0.18 })); still(POOL, POOL.r + 0.9, WATER_Y + 0.02, '#2f7d78'); } still(POND, POND.r, 0.07, '#5d8f7c');
    // 너른 암반과 물가의 돌
    const slabs = [], stones = [], L = lengthOf(STREAM);
    for (let i = 0; i < 420; i++) {
      const p = pointAt(STREAM, 30 + rand() * (L - 60)), big = i % 4 === 0, off = (rand() < 0.5 ? -1 : 1) * (HALF + (big ? 0.6 + rand() * 2.6 : -0.6 + rand() * 3)), x = p.x + Math.cos(p.yaw) * off, z = p.z - Math.sin(p.yaw) * off, k = big ? 1.3 + rand() * 1.5 : 0.2 + rand() ** 2 * 0.6;
      if (trailD(x, z) < 1.6 + k || nearCamera(x, z) < 0.8 + k || edgeOf(x, z) < -0.9) continue;
      (big ? slabs : stones).push({ x, y: groundY(x, z) + (big ? 0.05 : k * 0.2), z, s: big ? [k * 1.3, 0.42, k] : [k * (0.8 + rand() * 0.5), k * 0.7, k], r: rand() * 6 });
    }
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = POOL.r + 0.5 + rand() * 1.6, x = POOL.x + Math.sin(a) * r, z = POOL.z + Math.cos(a) * r, k = 0.9 + rand() * 1.2; if (trailD(x, z) > 1.7 + k) slabs.push({ x, y: groundY(x, z) + 0.1, z, s: [k * 1.4, 0.5, k], r: a }); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; stones.push({ x: POND.x + Math.sin(a) * POND.r, y: 0.08, z: POND.z + Math.cos(a) * POND.r, s: [0.75, 0.3, 0.45], r: a }); }
    many(D.stone(3), slab, slabs); many(D.stone(), rock, stones);
    if (amount) D.water({ flow: { line: STREAM, half: HALF, pool: POOL, rocks: D.wet(stones, edgeOf) }, y: WATER_Y + 0.02, shallow: '#6aa9a2', deep: '#2f7d78' });      // 너른 암반은 물보다 커서 돌아 흐를 돌에서 뺀다
    // 출렁다리: 가운데가 처진 널다리. 건너는 동안 살짝 흔들린다
    const br = new THREE.Group(), half = SWING.len / 2; br.position.set(SWING.x, 0, SWING.z); br.rotation.y = SWING.yaw; g.add(br);
    const onBridge = (...a) => { many(...a); br.add(g.children.at(-1)); }, planks = [], ropes = [], posts = [], cable = (v) => sagOf(v) + 1.05 + 1.1 * (v / half) ** 2;
    for (let v = -half + 0.25; v < half; v += 0.5) { planks.push({ x: 0, y: sagOf(v) - 0.06, z: v, s: [2, 0.1, 0.42] }); for (const x of [-1, 1]) ropes.push({ x, y: (sagOf(v) + cable(v)) / 2, z: v, s: [0.035, cable(v) - sagOf(v), 0.035] }, { x, y: cable(v), z: v, s: [0.08, 0.1, 0.56] }); }
    for (const x of [-1.1, 1.1]) for (const z of [-half, half]) posts.push({ x, y: 1, z, s: [0.28, 2.9, 0.28] });
    onBridge(box(), wood, planks); onBridge(box(), makeMat('#5b5148'), ropes); onBridge(box(), red, posts);
    // 돌다리
    const at = (h, u, v) => ({ x: h.x + u * Math.cos(h.yaw) + v * Math.sin(h.yaw), z: h.z - u * Math.sin(h.yaw) + v * Math.cos(h.yaw), r: h.yaw }), blocks = [], piers = [];
    for (let i = 0; i < 5; i++) { const v = (i - 2) * STONE.len / 5; blocks.push({ ...at(STONE, 0, v), y: 0, s: [2.5, 0.32, STONE.len / 5 - 0.06] }); if (i) piers.push({ ...at(STONE, 0, v - STONE.len / 10), y: -1.3, s: [2.1, 2.4, 0.5] }); }
    // 절 건물: 돌 기단, 붉은 기둥, 흰 벽과 문, 초록 도리, 기와지붕
    const pillars = [], walls = [], doors = [], beams = [], ridges = [], lattice = [];
    for (const h of [HALL, SIDE, LODGE, BELL]) {
      const open = h === BELL, base = open ? 0.3 : 0.55, n = open ? 1 : Math.max(3, Math.round(h.w / 2.6)), top = base + h.h;
      blocks.push({ ...at(h, 0, 0), y: base / 2, s: [h.w + 1.4, base, h.d + 1.4] });
      for (let i = 0; i <= n; i++) for (const s of [-1, 1]) pillars.push({ ...at(h, (i / n - 0.5) * h.w, s * h.d / 2), y: base + h.h / 2, s: [0.2, h.h, 0.2] });
      if (!open) {
        walls.push({ ...at(h, 0, 0), y: base + h.h / 2, s: [h.w - 0.1, h.h, h.d - 0.1] });
        for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * h.w, w = h.w / n - 0.7; doors.push({ ...at(h, u, h.d / 2), y: base + h.h * 0.42, s: [w, h.h * 0.8, 0.12] }); for (const k of [-0.3, 0, 0.3]) lattice.push({ ...at(h, u + k * w, h.d / 2 + 0.05), y: base + h.h * 0.5, s: [0.06, h.h * 0.56, 0.08] }); }
      }
      for (const s of [-1, 1]) beams.push({ ...at(h, 0, s * h.d / 2), y: top - 0.05, s: [h.w + 0.7, 0.34, 0.3] }, { ...at(h, s * h.w / 2, 0), y: top - 0.05, s: [0.3, 0.34, h.d + 0.7] });
      const { ridge, faces } = roofGeo(h, rand), skin = painted(); if (amount) textured(skin, roofTile); for (const f of faces) add(f, skin, h.x, top + 0.12, h.z).rotation.y = h.yaw;
      ridges.push({ ...at(h, 0, 0), y: top + 0.12 + h.roof + 0.1, s: [ridge * 2 + 0.5, 0.36, 0.34] }); for (const s of [-1, 1]) ridges.push({ ...at(h, s * (ridge + 0.2), 0), y: top + h.roof + 0.42, s: [0.3, 0.6, 0.36] });
    }
    // 마당의 석탑
    [[1.9, 0.5, 0.25], [1.3, 0.8, 0.9], [1.9, 0.2, 1.4], [1.05, 0.55, 1.78], [1.6, 0.18, 2.14], [0.85, 0.45, 2.45], [1.3, 0.16, 2.76], [0.3, 0.7, 3.2]].forEach(([w, h, y]) => blocks.push({ x: -8.5, y, z: -35.6, s: [w, h, w] }));
    many(box(), pale, blocks); many(box(), dark, piers); many(new THREE.CylinderGeometry(1, 1.05, 1, 8), red, pillars); many(box(), clay, walls); many(box(), wood, doors); many(box(), makeMat('#e9dcc0'), lattice, false); many(box(), green, beams); many(box(), tile, ridges);
    // 담장: 길이 지나는 자리는 비운다
    const fence = [], caps = [], side = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), r = Math.atan2(-(z1 - z0), x1 - x0); for (let d = 0.5; d < l; d++) { const x = x0 + (x1 - x0) * d / l, z = z0 + (z1 - z0) * d / l; if (trailD(x, z) > 2.2 && nearCamera(x, z) > 1.1 && edgeOf(x, z) > 2) { fence.push({ x, y: 0.6, z, s: [1.02, 1.2, 0.42], r }); caps.push({ x, y: 1.28, z, s: [1.02, 0.18, 0.8], r }); } } };
    side(YARD.x0, YARD.z1, YARD.x1, YARD.z1); side(YARD.x0, YARD.z0, YARD.x1, YARD.z0); side(YARD.x0, YARD.z0, YARD.x0, YARD.z1); side(YARD.x1, YARD.z0, YARD.x1, YARD.z1);
    many(box(), plaster(makeMat('#cbb68e')), fence); many(box(), tile, caps);
    // 종과 당목
    const bronze = new THREE.MeshStandardMaterial({ color: '#8a9670', roughness: 0.5, metalness: 0.2, emissive: '#2c2f1e', side: THREE.DoubleSide }), hang = new THREE.Group(), body = add(bellGeo(), bronze, 0, -2.2, 0); hang.position.set(BELL.x, 3.25, BELL.z); g.add(hang); hang.add(body);
    for (const y of [0.35, 1.45]) { const band = add(new THREE.TorusGeometry(y < 1 ? 0.79 : 0.7, 0.035, 6, 24).rotateX(Math.PI / 2), bronze, 0, y - 2.2, 0); hang.add(band); }
    hang.add(add(new THREE.TorusGeometry(0.16, 0.05, 6, 12), bronze, 0, -0.2, 0)); add(box(), red, BELL.x, 3.2, BELL.z).scale.set(BELL.w, 0.26, 0.26);
    const log = add(new THREE.CylinderGeometry(0.13, 0.13, 1.8, 8).rotateZ(Math.PI / 2), wood, BELL.x - 2.1, 1.5, BELL.z), logX = BELL.x - 0.8 - 0.92;
    // 종소리: 마당에서 숲으로 번지는 둥근 빛
    const waves = [0, 3, 6, 10, 13, 16].map((late) => { const m = add(new THREE.RingGeometry(0.9, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe7a0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), BELL.x, 0.3, BELL.z, false); m.userData.late = late; return m; });
    // 나무: 붉은 줄기의 노송과 둥근 활엽수
    const trees = TREES.map((t) => ({ ...t, y: groundY(t.x, t.z) - 0.3 })), pines = trees.filter((t) => t.pine), rounds = trees.filter((t) => !t.pine), trunk = (list) => list.map((t) => ({ x: t.x, y: t.y + 3 * t.k, z: t.z, s: [0.27 * t.k, 6 * t.k, 0.27 * t.k], r: t.x }));
    if (amount) { D.plant(pines, 'cloud', [leaf[0]], '#a05d40'); D.plant(rounds, 'round', [leaf[1], leaf[2]], '#6b503a'); } else {
    many(new THREE.CylinderGeometry(0.6, 1, 1, 6), makeMat('#a05d40'), trunk(pines)); many(new THREE.CylinderGeometry(0.6, 1, 1, 6), makeMat('#6b503a'), trunk(rounds));
    many(new THREE.IcosahedronGeometry(1, 1), makeMat(leaf[0]), pines.flatMap((t) => [[0, 6.6, 0, 2], [1.5, 5.5, 0.4, 1.3], [-1.3, 5, -0.6, 1.25], [0.2, 7.5, 0.2, 1.2]].map(([dx, y, dz, r]) => { const c = Math.cos(t.x), s = Math.sin(t.x); return { x: t.x + (dx * c + dz * s) * t.k, y: t.y + y * t.k, z: t.z + (dz * c - dx * s) * t.k, s: [r * t.k, r * 0.42 * t.k, r * t.k], r: t.z }; })));
    [1, 2].forEach((k) => many(new THREE.IcosahedronGeometry(1, 1), makeMat(leaf[k]), rounds.filter((_, i) => i % 2 === k - 1).flatMap((t) => [[0, 6.3, 0, 2.2], [1.2, 5.3, 0.5, 1.5], [-0.9, 5.5, -0.9, 1.6]].map(([dx, y, dz, r]) => ({ x: t.x + dx * t.k, y: t.y + y * t.k, z: t.z + dz * t.k, s: [r * t.k, r * 0.85 * t.k, r * t.k], r: t.z })))));
    }
    // 연꽃과 연잎, 생태숲의 꽃길, 풀
    const pads = [], lotus = [], herbs = [], petals = [[], [], []], from = nearestOn(loop, 15, -13).s;
    for (let i = 0; i < 46; i++) { const a = rand() * 6.283, r = (POND.r - 0.8) * Math.sqrt(rand()), x = POND.x + Math.sin(a) * r, z = POND.z + Math.cos(a) * r; pads.push({ x, y: 0.12 + rand() * 0.12, z, s: [0.4 + rand() * 0.25, 0.03, 0.4 + rand() * 0.25] }); if (i % 3 === 0) lotus.push({ x, y: 0.5, z, s: [0.2, 0.24, 0.2], r: a }); }
    for (let i = 0; i < 330; i++) { const p = pointAt(loop, from + rand() * (lengthOf(loop) - from - 3)), off = (rand() < 0.5 ? -1 : 1) * (1.5 + rand() ** 1.5 * 3.6), x = p.x + Math.cos(p.yaw) * off, z = p.z - Math.sin(p.yaw) * off; if (!free(x, z, 1.4)) continue; if (i % 3) petals[i % 9 % 3].push({ x, y: 0.38 + rand() * 0.2, z, s: [0.14, 0.1, 0.14], r: rand() * 3 }); else herbs.push({ x, y: 0.12, z, s: [0.34, 0.18, 0.34], r: rand() * 3 }); }
    for (let i = 0; i < 420; i++) { const a = rand() * 6.283, r = 58 * Math.sqrt(rand()), x = Math.sin(a) * r - 18, z = Math.cos(a) * r - 6; if (edgeOf(x, z) > 3 && free(x, z, 1.6)) herbs.push({ x, y: groundY(x, z) + 0.1, z, s: [0.3, 0.22, 0.3], r: a }); }
    many(new THREE.CylinderGeometry(1, 1, 1, 10), makeMat('#5f9a54'), pads, false); many(new THREE.IcosahedronGeometry(1, 0), makeMat('#f3b6c4'), lotus, false); many(new THREE.IcosahedronGeometry(1, 0), makeMat('#86a552'), herbs, false);
    many(new THREE.CylinderGeometry(1, 1, 1, 3), moss, petals.flat().map((p) => ({ ...p, y: p.y - 0.22, s: [0.02, 0.45, 0.02] })), false);
    ['#fff6e6', '#f2b84c', '#c79be0'].forEach((c, i) => many(new THREE.OctahedronGeometry(1, 0), makeMat(c), petals[i], false));
    // 입구 간판
    const turn = Math.atan2(TRAIL[0][0] - SIGN.x, TRAIL[0][1] - SIGN.z), sign = makeSign('공작산 수타사 · 물과 종소리', { w: 7, h: 1.3, bg: '#6b4a34' }); sign.position.set(SIGN.x, 2.8, SIGN.z); sign.rotation.y = turn; g.add(sign);
    add(new THREE.CylinderGeometry(0.12, 0.14, 2.9, 6), wood, SIGN.x - Math.sin(turn) * 0.16, 1.3, SIGN.z - Math.cos(turn) * 0.16);
    const flowing = D.done();
    return (dt, time, walk) => {
      flowing(time); flow.offset.y -= dt * 0.16;
      const near = Math.max(0, 1 - Math.hypot(walk.at.x - SWING.x, walk.at.z - SWING.z) / half); br.rotation.z = 0.014 * near * Math.sin(time * 1.9);
      // 당목을 당겼다가 친다. 종은 아주 조금 흔들리고 빛이 번진다
      const t = walk.act ?? 0, pull = t < 1 ? 0 : t < STRIKE - 0.25 ? Math.min(1, (t - 1) / 0.6) : t < STRIKE ? 1 - ((t - STRIKE + 0.25) / 0.25) ** 2 * 1.55 : 0.4 * Math.exp(-(t - STRIKE)) * Math.sin((t - STRIKE) * 2.4) - 0.55 * Math.exp(-(t - STRIKE) * 3);
      log.position.x = logX - 0.38 - 0.7 * pull; hang.rotation.z = t > STRIKE ? 0.035 * Math.exp(-(t - STRIKE) * 0.35) * Math.sin((t - STRIKE) * 3) : 0;
      for (const m of waves) { const r = ringOf(walk.act === null ? null : t - m.userData.late); m.visible = r > 0; m.scale.setScalar(Math.max(0.01, r)); m.material.opacity = 0.75 * Math.max(0, 1 - r / 78); }
    };
  },
};
