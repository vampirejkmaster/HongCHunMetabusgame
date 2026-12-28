// 🌄 홍천 9경 · 팔봉산의 땅과 볼거리: 푸른 새벽의 여덟 바위 봉우리, 해산굴, 산허리를 감싸는 홍천강, 모래밭의 해돋이. 자리와 진행 규칙은 palbong-rules.js, 공통 화면은 nine-zone.js
// 실제 지형이 아니라 팔봉산의 특징만 본뜬 모형이다. 이곳은 늘 초여름 새벽이고, 봉우리를 다 깨우면 아침이 된다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { makeSign } from './signs.js';
import { facets, pick, mean, softDot } from './garyeong.js';
import { cragGeo } from './garisan.js';
import { rangeGeo, skyGeo } from './geumhak.js';
import { dress } from './nine-dress.js';
import { farRange } from './far.js';
import { noise, cliffGrain, pillarPush } from './rock-rules.js';
import { repaint, textured } from './texture.js';
import { sandTile } from './texture-rules.js';
import { PB, TRAIL, REST, SIGN, STOPS, ITEMS, TREES, SHOTS, PEAKS, NOTES, RIVER, TUNNEL, cutShore, WATER_Y, DECK, IN, OUT, SUN_AZ, REST_EYE, edgeOf, halfOf, groundY, liftAt, trailD, nearCamera, clearOf, createWalk, waterAt, lookOf, dayOf, lampsBy, peakAt, squeeze, photoOn } from './palbong-rules.js';

const FLOOR = ['#6f9a55', '#7aa55c', '#66904f', '#82a862', '#8aa35c'], SAND = ['#dccba0', '#d3c094', '#e4d4ac'];
// 세모마다 세 점의 높이를 보고 남길 것만 추린다
function sift(geo, keep) {
  const at = geo.attributes, pos = [], col = []; for (let i = 0; i < at.position.count; i += 3) if (keep([0, 1, 2].map((k) => at.position.getY(i + k)))) { pos.push(...at.position.array.subarray(i * 3, i * 3 + 9)); col.push(...at.color.array.subarray(i * 3, i * 3 + 9)); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.computeVertexNormals(); return out;
}
// 물이 있는 자리는 비워 둔다: 그 아래에 뒤집어 둔 봉우리와 하늘이 보여 물에 비친 것처럼 된다
function ground(rand, fine) {
  const far = [];      // 꼭짓점마다 물가까지의 거리
  const N = 56, at = (i) => { const v = i / N; return 150 * (0.5 * v + 0.5 * v ** 3); }, rows = [];
  for (let j = -N; j <= N; j++) rows.push(Array.from({ length: N * 2 + 1 }, (_, i) => {
    const x0 = at(i - N), z0 = at(j) - 6, k = Math.min(1, Math.max(0, (Math.min(trailD(x0, z0), edgeOf(x0, z0) + 1) - 3) / 6)), x = x0 + (rand() - 0.5) * k, z = z0 + (rand() - 0.5) * k; return [x, groundY(x, z) + (rand() - 0.5) * k * 0.4, z, edgeOf(x, z)];
  }));
  const geo = facets(rows, rand, (p) => { for (const o of p) far.push(o[3]); const e = mean(p, 3), z = mean(p, 2), x = Math.abs(mean(p, 0)); return e < 0.7 ? '#a99f80' : z > 0 && x < 30 && e < 7.5 || e < 1.6 ? pick(SAND, rand) : pick(FLOOR, rand); });
  if (!fine) return sift(geo, (y) => Math.max(...y) > WATER_Y + 0.02);
  const all = cutShore(geo.attributes.position.array, geo.attributes.color.array, far), wide = (x, z) => (z > 0 && Math.abs(x) < 30 ? 6.5 : 2.4); geo.dispose();
  return [false, true].map((sandy) => {      // 풀밭과 모래밭은 무늬가 달라 따로 둔다
  const cut = { pos: [], col: [], far: [] }, out = new THREE.BufferGeometry(); for (let t = 0; t < all.far.length; t += 3) if ((all.far[t] < wide(all.pos[t * 3], all.pos[t * 3 + 2])) === sandy) { cut.pos.push(...all.pos.slice(t * 3, t * 3 + 9)); cut.col.push(...all.col.slice(t * 3, t * 3 + 9)); cut.far.push(...all.far.slice(t, t + 3)); }
  out.setAttribute('position', new THREE.Float32BufferAttribute(cut.pos, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(cut.col, 3)); out.computeVertexNormals();
  const [grass, dirt, light, dark, wet] = ['#76a058', '#97935a', '#ecdcb4', '#d8c498', '#a3967a'].map((c) => new THREE.Color(c)), q = new THREE.Color(), mix = THREE.MathUtils.smoothstep; let i = 0;
  return repaint(out, (c, x, y, z) => {      // 풀밭 → 모래 → 젖은 모래가 부드럽게 이어진다
    const e = cut.far[i++], n = noise(x * 0.35 + 40, 4, z * 0.35 + 40), w = wide(x, z);
    c.lerp(q.copy(grass).lerp(dirt, mix(0.7 * noise(x * 0.16 + 40, 2, z * 0.16 + 40) + 0.3 * noise(x * 0.7 + 90, 6, z * 0.7 + 90), 0.5, 0.75)), 0.8);
    c.lerp(q.copy(light).lerp(dark, mix(n, 0.3, 0.7)), 1 - mix(e + (n - 0.5) * 2.4, w - 0.7, w + 0.9)); c.lerp(wet, 0.75 * (1 - mix(e + (n - 0.5) * 0.5, 0.25, 0.95)));
  });
  });
}
// 해산굴 겉의 바위 결: 굴 어귀의 테두리는 그대로 두고 바깥으로 울퉁불퉁하게
function tunnelPush(x, y, z) {
  const dx = x - TUNNEL.x, dy = y - liftAt(TUNNEL.x, z) + 0.6, r = Math.hypot(dx, dy) || 1, edge = Math.min(1, Math.max(0, Math.min(TUNNEL.from - z, z - TUNNEL.to) / 0.6)), h = cliffGrain(x, y, z), k = edge * (0.95 * h + 1.3 * (noise(x * 0.4 + 60, y * 0.4 + 9, z * 0.4 + 60) - 0.35)) / r;
  return [dx * k, dy * k, 0, Math.min(1.2, 1 + 0.4 * h)];
}
// 해산굴: 둥근 굴을 품은 바위 덩어리. inside: 어두운 굴 벽만
function tunnelGeo(rand, inside) {
  const { x, from, to, half, high } = TUNNEL, n = 16, arch = (z, w, h, rough, seed) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n, k = 1 + rough * Math.sin(i * 2.3 + seed) + rough * 0.7 * Math.sin(i * 5.1 + seed * 2); return [x - Math.cos(a) * w * k, liftAt(x, z) - 0.6 + Math.sin(a) * h * k, z]; });
  const inner = Array.from({ length: 8 }, (_, j) => arch(from + (to - from) * j / 7, half * squeeze(from + (to - from) * j / 7), (high + 0.6) * squeeze(from + (to - from) * j / 7), 0.05, j * 1.7)); if (inside) return facets(inner, rand, (p) => { const d = Math.min(from - mean(p, 2), mean(p, 2) - to) / 4.4; return new THREE.Color('#8b8375').lerp(new THREE.Color('#1d1b20'), Math.min(1, 0.55 + d)).getStyle(); });
  const outer = [arch(from - 0.6, half + 2.6, high + 2.2, 0.09, 1), arch(from - 3.4, half + 4.2, high + 4, 0.1, 2.2), arch(to + 3.2, half + 4, high + 3.6, 0.1, 3.4), arch(to + 0.6, half + 2.4, high + 2, 0.09, 4.4)];
  return facets([inner[0], ...outer, inner[7]], rand, () => pick(['#b5ae9f', '#a69f91', '#bdb6a8', '#98917f'], rand));
}
const DAWN_SKY = [[0, '#c9b3bd'], [0.18, '#b3abc9'], [0.32, '#8a9cc8'], [0.55, '#526ea8'], [1, '#2c4075']], DAY_SKY = [[0, '#ffe2a6'], [0.22, '#ffdba0'], [0.38, '#ffcfa6'], [0.55, '#e6d3d2'], [0.75, '#afcfe6'], [1, '#74abdb']];
const RANGES = [{ d: 176, y: 15, amp: 4, low: -2, colors: ['#66877a', '#6b8c7f'] }, { d: 206, y: 24, amp: 5, low: -2, colors: ['#86a3a4', '#8ba8a9'] }, { d: 236, y: 33, amp: 5, low: -2, colors: ['#aabfc6', '#afc4cb'] }];

// 새벽에서 아침까지 스무 단계로 하늘빛과 햇빛이 바뀐다
const STEPS = 20, mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(), MOODS = Array.from({ length: STEPS + 1 }, (_, i) => { const k = i / STEPS; return { sky: mix('#8295ba', '#f8dcb8', k), light: 0.62 + 1.25 * k, hemi: 0.78 + 0.42 * k, sun: mix('#a9bdf0', '#ffd49a', k), fogNear: 45 + 25 * k, fogFar: 200 + 60 * k, text: k < 0.5 ? '🌫️ 푸른 새벽 · 물안개' : '🌄 초여름 아침 · 해돋이' }; });
let step = 0, lit = new Set(), rang = [];      // 하늘빛 단계, 불이 켜진 봉우리, 아직 울리지 않은 음
const wake = (i) => { if (lit.has(i)) return false; lit.add(i); rang.push(NOTES[i]); return true; };
// 여덟 봉우리가 좌우로 다 들어오게 화면 너비에 맞춘다. 가로로 눕힌 화면에서는 아래 이야기 글을 피해 조금 내려다본다
function fit(eye) {
  const aspect = innerWidth / innerHeight; if (!eye.row) return eye; if (aspect > 1 && eye.wide) return { ...eye, ...eye.wide }; const d = Math.hypot(eye.x, eye.z + 60), fov = 2 * Math.atan(33 / d / aspect) * 180 / Math.PI;
  return { ...eye, fov: Math.min(84, Math.max(48, fov)), pitch: eye.pitch - (aspect > 1 ? 0.07 : 0) };
}

export const PALBONG = {      // onTap(walk, at, x, y): 봉우리를 누르면 true · notes(): 이번에 울릴 음
  id: 'palbong', name: '팔봉산', button: '🌄 홍천 9경 팔봉산', at: PB, stops: STOPS, items: ITEMS, createWalk, short: { tells: 3, time: '약 1분 20초' }, waterAt, liftAt, ground: groundY,
  yaw: Math.atan2(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]), pitch: 0.17, face: { x: REST.x, z: REST.z - 12 }, music: './assets/music/palbong.mp3', flow: 1.1, ownSeason: true,
  shot(w) {
    const s = w?.stood; if (s && SHOTS[s.i]) { const o = SHOTS[s.i](s.t); return { ...o, eye: fit(o.eye) }; }
    return w?.act == null ? null : { k: lookOf(w.act), eye: fit(REST_EYE), talk: true };
  },
  onTap(w, at, x, y) {
    if (!(w?.act > IN - 1 && w.act < OUT)) return false;
    const i = peakAt((n) => at(PEAKS[n].x, PEAKS[n].top - 7, PEAKS[n].z), x, y, Math.max(44, Math.min(innerWidth, innerHeight) * 0.13)); return i >= 0 && (wake(i), true);
  },
  notes() { const out = rang; rang = []; return out; },
  get mood() { return MOODS[step]; }, sunAt: [24, 15, 12],
  lights: { fog: false, rays: false },      // 물안개는 여기서 직접 그린다 (gfx-rules.js 의 lightsNow)
  act: { label: '🔔 여덟 봉우리 깨우기', toast: '🔔 봉우리를 하나씩 눌러 불을 켜 보세요' },
  photo: { src: './assets/nine/palbong-photo.webp', name: '홍천 팔봉산', credit: '박정병 · 공유마당 · CC BY 4.0', on: (w) => photoOn(w.act) },
  again: '다시 와 주셔서 반가워요. 여덟 봉우리는 오늘도 강가에서 아침을 기다리고 있었습니다.',
  build({ g, rand, add, many, ribbon, flowTexture }) {
    step = 0; lit = new Set(); rang = [];
    const loop = [...TRAIL, TRAIL[0]], D = dress({ g, many, loop }), { amount } = D, rock = D.rock('#a19a8c'), wood = D.wood(makeMat('#8a6240')), painted = D.painted, box = () => new THREE.BoxGeometry(1, 1, 1);
    const far = [], flat = (o) => { const m = new THREE.MeshBasicMaterial({ fog: false, vertexColors: true, side: THREE.DoubleSide, ...o }); far.push(m); return m; }, blue = new THREE.Color('#7186bd'), white = new THREE.Color('#ffffff');
    const domes = [DAWN_SKY, DAY_SKY].map((b, i) => { const m = add(skyGeo(b, true), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false, transparent: i > 0, opacity: 1 - i }), 0, 0, 0, false); m.renderOrder = -4 + i; return m; });
    // ---- 물에 비칠 것들: 땅, 봉우리, 나무, 먼 산. 다 만든 뒤 위아래를 뒤집어 하나 더 둔다
    const mark = g.children.length;
    const lands = [ground(rand, amount > 0)].flat().map((geo, i) => { const m = painted(), o = add(D.ground(geo, m, '#76a058', '#97935a', () => 0), m, 0, 0, 0, false); if (i) { m.color.set('#ffffff'); textured(m, sandTile); } return o; });
    RANGES.forEach((o, i) => {
      const turn = i * 2.1 + 0.9, old = rangeGeo(o, rand, turn); if (!amount) return add(old, flat({}), 0, 0, 0, false);
      old.dispose(); add(farRange({ d: o.d, low: o.low, crest: (az) => o.y + o.amp * (Math.sin(az * 5 + turn) + 0.6 * Math.sin(az * 12 + turn * 2) + 0.3 * Math.sin(az * 25 + turn * 3)), seed: i * 7, color: o.colors[0], mist: RANGES[Math.min(2, i + 1)].colors[0], shade: 1.1 - 0.25 * i, wide: 17 + i * 3 }), flat({}), 0, 0, 0, false);
    });
    const crags = PEAKS.map((c, i) => { const m = painted({ emissive: '#ffa653', emissiveIntensity: 0 }, true); add(D.carve(cragGeo(c, groundY(c.x, c.z) - 2, rand, i * 2.3 + 0.4), pillarPush(i * 13)), m, c.x, 0, c.z); return m; });
    const trees = TREES.map((t) => ({ ...t, y: groundY(t.x, t.z) - 0.3 })), pines = trees.filter((t) => t.pine), oaks = trees.filter((t) => !t.pine);
    for (let n = 0, i = 0; n < 2000 && i < 120; n++) { const c = PEAKS[n % 8], a = rand() * 6.283, d = c.r + 0.9 + rand() * 5, x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (PEAKS.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 0.8)) continue; i++; (n % 3 ? oaks : pines).push({ x, z, y: groundY(x, z) - 0.3, k: 0.45 + rand() * 0.3 }); }      // 봉우리 밑의 작은 숲
    for (const [i, c] of PEAKS.entries()) for (let n = 0; n < 3; n++) { const a = i * 1.9 + n * 2.1, d = c.r * 0.62; pines.push({ x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d, y: c.top - 2.6 - n * 1.7, k: 0.34 + n * 0.05 }); }      // 바위에 붙어 자란 소나무
    if (amount) { D.plant(pines, 'pine', ['#3f7350'], '#7a604a', [0.8, 0.77], 4); D.plant(oaks, 'round', ['#5f9a50', '#6faa58', '#548c4b'], '#7a604a', [0.92, 0.84], 4); } else {      // 물에도 한 번 더 그리므로 모두 성긴 나무
    many(new THREE.CylinderGeometry(0.6, 1, 1, 6), makeMat('#7a604a'), [...oaks, ...pines].map((t) => ({ x: t.x, y: t.y + 2.2 * t.k, z: t.z, s: [0.24 * t.k, 4.6 * t.k, 0.24 * t.k], r: t.x })));
    many(new THREE.ConeGeometry(1, 1, 7), makeMat('#3f7350'), pines.flatMap((t) => [[1.9, 2.7, 3.7], [1.45, 2.4, 5.2], [0.9, 2.1, 6.6]].map(([r, h, y]) => ({ x: t.x, y: t.y + y * t.k, z: t.z, s: [r * t.k, h * t.k, r * t.k], r: t.x + y }))));
    ['#5f9a50', '#6faa58', '#548c4b'].forEach((c, k) => many(new THREE.IcosahedronGeometry(1, 1), makeMat(c), oaks.filter((_, i) => i % 3 === k).flatMap((t) => [[0, 5.5, 0, 1.9], [1.1, 4.6, 0.5, 1.3], [-1, 4.8, -0.7, 1.4]].map(([dx, y, dz, r]) => ({ x: t.x + dx * t.k, y: t.y + y * t.k, z: t.z + dz * t.k, s: [r * t.k, r * 0.85 * t.k, r * t.k], r: t.z })))));
    }
    const cave = D.carve(tunnelGeo(rand, false), tunnelPush, amount < 1 ? 4 : 5), moss = new THREE.Color('#5d7a47'); if (amount) repaint(cave, (c, x, y, z) => c.lerp(moss, 0.8 * THREE.MathUtils.smoothstep(y - liftAt(TUNNEL.x, z) + 5 * (noise(x * 0.8 + 60, y * 0.8, z * 0.8 + 60) - 0.5), 5.4, 7.2)));
    add(cave, painted({ side: THREE.DoubleSide }, true), 0, 0, 0);
    const world = g.children.slice(mark), below = new THREE.Group(); below.scale.y = -1; below.position.y = WATER_Y * 2; for (const m of world) { const c = m.clone(); c.castShadow = c.receiveShadow = false; if (lands.includes(m)) { c.material = flat({}); c.geometry = amount ? repaint(m.geometry.clone(), (q) => q.multiplyScalar(0.5).lerp(new THREE.Color('#6d6a55'), 0.3)) : sift(m.geometry, (y) => Math.min(...y) > WATER_Y + 0.02); const p = c.geometry.attributes.position; if (amount) for (let i = 0; i < p.count; i++) if (p.getY(i) < WATER_Y + 0.036) p.setY(i, WATER_Y - 0.034); } below.add(c); } g.add(below);
    const inner = D.carve(tunnelGeo(rand, true), (x, y, z) => [0, 0, 0, 1], 4), lip = new THREE.Color('#77716a'), dark = new THREE.Color('#1d1b20');
    if (amount) repaint(inner, (c, x, y, z) => c.copy(lip).lerp(dark, Math.min(1, 0.4 + Math.min(TUNNEL.from - z, z - TUNNEL.to) / 3.6)).multiplyScalar(1 + 0.5 * cliffGrain(x, y, z)));
    add(inner, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }), 0, 0, 0, false);
    // 강물: 비친 모습 위에 얹은 옅은 물빛
    const water = flowTexture(rand, '#6f9fb4'), film = ribbon(RIVER, ([x]) => halfOf(x) + 0.9, WATER_Y + 0.03, new THREE.MeshBasicMaterial({ map: water, transparent: true, opacity: 0.34, depthWrite: false })); film.renderOrder = 1; const deep = new THREE.Color('#7d92c0'), warm = new THREE.Color('#ffffff');
    // 길과 나무다리
    const path = ribbon([...loop, loop[1]], 1.05, 0, D.path(makeMat('#c9b083'))), pp = path.geometry.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, liftAt(pp.getX(i), pp.getZ(i)) + 0.07); path.geometry.computeVertexNormals();
    const planks = [], posts = [], rails = []; let gone = 0;
    for (let i = 1; i < loop.length; i++) { const [ax, az] = loop[i - 1], [bx, bz] = loop[i], l = Math.hypot(bx - ax, bz - az), r = Math.atan2(bx - ax, bz - az); for (let d = 0; d < l; d += 0.1) { gone += 0.1; if (gone < 0.5) continue; const x = ax + (bx - ax) * d / l, z = az + (bz - az) * d / l; if (edgeOf(x, z) > 2.2) continue; gone = 0; planks.push({ x, y: DECK + 0.03, z, s: [2.5, 0.14, 0.44], r }); for (const q of [-1.2, 1.2]) { const px = x + Math.cos(r) * q, pz = z - Math.sin(r) * q; rails.push({ x: px, y: DECK + 0.95, z: pz, s: [0.09, 0.09, 0.56], r }); if (planks.length % 4 === 0) posts.push({ x: px, y: DECK - 0.1, z: pz, s: [0.13, 2.2, 0.13], r }); } } }
    many(box(), D.wood(makeMat('#a87d52')), planks); many(box(), wood, [...rails, ...posts]);
    // 길가의 들꽃과 강가 풀, 조약돌
    const white5 = [], hearts = [], blades = [], stones = [], shells = [];
    for (let i = 0; i < 2600; i++) {
      const [px, pz] = loop[Math.floor(rand() * loop.length)], a = rand() * 6.283, d = 1.2 + rand() * 9, x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d, y = groundY(x, z), t = trailD(x, z), e = edgeOf(x, z); if (t < 1.5 || e < 0.5 || Math.hypot(x - TUNNEL.x, z + 12.6) < 8 || Math.hypot(x - SIGN.x, z - SIGN.z) < 2.5) continue;
      if (i % 5 === 0) { const k = 0.07 + rand() * 0.16; stones.push({ x, y: y + k * 0.3, z, s: [k * 1.4, k * 0.7, k], r: a }); continue; }
      if (z > 0 && e < 7) { if (e < 1.8 && nearCamera(x, z) > 1.5) for (let j = 0; j < 4; j++) blades.push({ x: x + rand() * 0.4, y: y + 0.35, z: z + rand() * 0.4, s: [0.035, 0.5 + rand() * 0.5, 0.035], r: a }); continue; }
      if (nearCamera(x, z) < 2.4) continue; const h = 0.3 + rand() * 0.35; blades.push({ x, y: y + h / 2, z, s: [0.03, h, 0.03], r: a }); if (i % 2) { white5.push({ x, y: y + h, z, s: [0.085, 0.03, 0.085], r: a }); hearts.push({ x, y: y + h + 0.015, z, s: [0.032, 0.03, 0.032], r: a }); }
    }
    for (let i = 0; i < 90; i++) { const a = rand() * 6.283, r = 60 * Math.sqrt(rand()), x = Math.sin(a) * r, z = Math.cos(a) * r - 6, k = 0.3 + rand() * 0.7; if (trailD(x, z) > 1.8 + k && nearCamera(x, z) > 1.4 + k && Math.abs(edgeOf(x, z)) < 1.6 && clearOf(x, z, 2)) shells.push({ x, y: Math.max(0, groundY(x, z)) + k * 0.15, z, s: [k * 1.3, k * 0.7, k], r: a }); }
    many(new THREE.CylinderGeometry(1, 1, 1, 6), makeMat('#fbf7ea'), white5, false); many(new THREE.CylinderGeometry(1, 1, 1, 5), makeMat('#f0c040'), hearts, false); many(new THREE.CylinderGeometry(0.4, 1, 1, 4), makeMat('#6d9a4c'), blades, false); many(D.stone(), rock, [...stones, ...shells]); D.done();
    // 해, 봉우리의 불, 물안개. 불과 해는 물에도 비친다
    const sprite = (rgb, w, h, o, order = 3, add2 = false) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(rgb), transparent: true, depthWrite: false, fog: false, opacity: o, blending: add2 ? THREE.AdditiveBlending : THREE.NormalBlending })); m.scale.set(w, h, 1); m.renderOrder = order; g.add(m); return m; };
    const suns = [1, -1].map((q) => ({ q, halo: sprite('255,236,170', 190, 160, 0, -2), disc: Object.assign(add(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: '#fffbe2', transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }), 0, 0, 0, false), { renderOrder: -1 }) }));
    const fires = PEAKS.flatMap((c, i) => [1, -1].map((q) => { const m = sprite('255,196,100', 11, 11, 0, q > 0 ? 3 : 0, true), core = sprite('255,240,200', 3.6, 3.6, 0, q > 0 ? 4 : 0, true); for (const o of [m, core]) o.position.set(c.x, WATER_Y + q * (c.top + 1.4), c.z + 2); return { i, q, m, core, born: 0 }; }));
    const mist = Array.from({ length: 26 }, (_, i) => { const p = RIVER[Math.floor((0.16 + 0.68 * i / 26) * (RIVER.length - 1))], m = sprite('176,194,228', 20 + rand() * 16, 3 + rand() * 2.6, 0.3, 5); m.userData = { x: p[0] + (rand() - 0.5) * 8, z: p[1] + (rand() - 0.5) * 6 - 4, y: 1.2 + rand() * 1.6, a: rand() * 6 }; return m; });
    // 입구 간판
    const turn = Math.atan2(TRAIL[0][0] - SIGN.x, TRAIL[0][1] - SIGN.z), hy = groundY(SIGN.x, SIGN.z), sign = makeSign('팔봉산 · 여덟 봉우리의 아침', { w: 7, h: 1.3, bg: '#3f6a8a' }); sign.position.set(SIGN.x, hy + 2.8, SIGN.z); sign.rotation.y = turn; g.add(sign);
    add(new THREE.CylinderGeometry(0.12, 0.14, 2.9, 6), wood, SIGN.x - Math.sin(turn) * 0.16, hy + 1.3, SIGN.z - Math.cos(turn) * 0.16);
    return (dt, time, walk) => {
      const day = dayOf(walk.act), p = walk.at; step = Math.round(day * STEPS);
      for (let i = 0; i < 8 && lit.size < lampsBy(walk.act); i++) wake(i);      // 누르지 않으면 서쪽부터 저절로 켜진다
      water.offset.y -= dt * 0.05; for (const m of domes) m.position.set(p.x, 0, p.z); domes[1].material.opacity = day;
      for (const m of far) m.color.copy(blue).lerp(white, day); film.material.color.copy(deep).lerp(warm, day);
      const h = -14 + 122 * day; for (const { q, halo, disc } of suns) { for (const m of [halo, disc]) m.position.set(Math.sin(SUN_AZ) * 226, q * h, -Math.cos(SUN_AZ) * 226); halo.material.opacity = 0.9 * Math.min(1, day * 2); disc.material.opacity = Math.min(1, day * 3); disc.lookAt(PB.x + p.x, 0, PB.z + p.z); }
      for (const f of fires) { f.born = lit.has(f.i) ? Math.min(3, f.born + dt) : 0; const on = Math.min(1, f.born / 0.35), flash = 1 + 1.1 * Math.max(0, 1 - f.born / 1.1), soft = f.q > 0 ? 1 : 0.6; f.m.material.opacity = on * soft * (0.75 + 0.08 * Math.sin(time * 2 + f.i)) * (1 - 0.65 * day); f.core.material.opacity = on * soft * (1 - 0.5 * day); f.m.scale.setScalar(11 * flash); if (f.q > 0) crags[f.i].emissiveIntensity = on * (0.2 + 0.25 * (flash - 1)) * (1 - 0.6 * day); }
      mist.forEach((m) => { const u = m.userData; m.position.set(u.x + Math.sin(time * 0.07 + u.a) * 4, u.y + 0.8 * day, u.z); m.material.opacity = (0.3 + 0.08 * Math.sin(time * 0.4 + u.a)) * (1 - 0.7 * day); });
    };
  },
};
