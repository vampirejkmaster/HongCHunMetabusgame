// 🌅 홍천 9경 · 금학산의 땅과 볼거리: 해 질 녘 솔숲 능선, 태극무늬로 굽이치는 홍천강, 노일마을의 저녁 불빛. 자리와 진행 규칙은 geumhak-rules.js, 공통 화면은 nine-zone.js
// 실제 지형이 아니라 금학산의 특징만 본뜬 모형이다. 이곳은 늘 해 질 녘이다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { makeSign } from './signs.js';
import { ROCKS, facets, pick, mean, softDot } from './garyeong.js';
import { dress } from './nine-dress.js';
import { farRange, farLand, crownGeo, leafy } from './far.js';
import { tileTexture, repaint } from './texture.js';
import { noise } from './rock-rules.js';
import { GAIN, riverTile, shoreTile, roofTile } from './texture-rules.js';
import { NOIL, noilTile, woodHill } from './noil-rules.js';
import { GH, TRAIL, REST, STONE, ROCK, SIGN, STOPS, ITEMS, TREES, BOUGHS, SHOTS, RIVER, RIVER_Y, FLOOR_Y, DRAW, TILT, SUN_AZ, LAMPS, LAMPED, GLOW, GLOWED, groundY, liftAt, trailD, nearCamera, clearOf, toLand, toDisc, wideAt, bankOf, lobeOf, createWalk, waterAt, lookOf, lookEye, drawOf, tiltOf, duskOf } from './geumhak-rules.js';

const FLOOR = ['#8d8450', '#97894f', '#a08a55', '#857d4a', '#a3925c'], CLIFF = ['#8a7d6c', '#7d7263', '#96866f'], SLOPE = ['#5f7048', '#6b7a4c', '#566641'];
function ground(rand) {
  const N = 52, at = (i) => { const v = i / N; return 122 * (0.55 * v + 0.45 * v ** 3); }, rows = [];
  for (let j = -N; j <= N; j++) rows.push(Array.from({ length: N * 2 + 1 }, (_, i) => {
    const x0 = at(i - N) - 6, z0 = at(j) - 10, k = Math.min(1, Math.max(0, (trailD(x0, z0) - 3) / 6)), x = x0 + (rand() - 0.5) * k, z = z0 + (rand() - 0.5) * k; return [x, groundY(x, z) + (rand() - 0.5) * k * 0.5, z];
  }));
  return facets(rows, rand, (p) => { const y = mean(p, 1), z = mean(p, 2); return z < -34 && y > -26 && rand() < 0.5 ? pick(CLIFF, rand) : y < -2 ? pick(SLOPE, rand) : y > 8 && rand() < 0.25 ? pick(ROCKS, rand) : pick(FLOOR, rand); });
}
// 강가 평지: 태극의 한쪽은 노을빛 논밭과 마을, 건너편은 짙은 숲. 둘레는 산자락
function valley(rand) {
  const rows = []; for (let j = 0; j <= 84; j++) rows.push(Array.from({ length: 105 }, (_, i) => { const x = (i - 52) * 4 + (rand() - 0.5) * 1.6, z = -34 - j * 2.4 + (rand() - 0.5) * 1.2; return [x, FLOOR_Y, z]; }));
  const FIELDS = ['#d9b45c', '#cfa552', '#e2c06a', '#b9a955', '#c79a4c'], WOOD = ['#4c6a4c', '#456148', '#547050'], EDGE = ['#6d7a4d', '#76804f', '#647249'];
  return facets(rows, rand, (p) => { const [u, v] = toDisc(mean(p, 0), mean(p, 2)), lobe = lobeOf(u, v); return bankOf(u, v) < 0.2 ? pick(['#dcc394', '#d3b888'], rand) : lobe === 'village' ? pick(FIELDS, rand) : lobe ? pick(WOOD, rand) : pick(EDGE, rand); });
}
// 품질 보통·높음의 강가: 숲이 앉은 언덕과 마을 땅
function woodland() {
  const rows = [];
  for (let j = 0; j <= 76; j++) rows.push(Array.from({ length: 121 }, (_, i) => { const x = (i - 60) * 3.5, z = -34 - j * 2.6, [u, v] = toDisc(x, z), bank = bankOf(u, v), hill = woodHill(x, z, bank); return [x, FLOOR_Y + hill * 0.92, z, lobeOf(u, v) === 'village' ? '#b9a566' : bank < 0.2 ? '#7d7a4e' : '#33482f']; }));
  return farLand(rows);
}
// 노일마을의 농가: 회벽에 나무 기둥, 창호문과 마루, 추녀가 살짝 들린 기와지붕. 앞이 +z, 단위 m
let noil = null;      // 논밭 무늬. 집 자리가 늘 같아 한 번만 만든다
function cottage() {
  const pos = [], col = [], c = new THREE.Color(), quad = (a, b, d, e, hex, k = 1) => { c.set(hex).multiplyScalar(k); for (const p of [a, b, d, a, d, e]) { pos.push(...p); col.push(c.r, c.g, c.b); } };
  const box = (x0, x1, y0, y1, z0, z1, hex) => { quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex); quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex, 0.72); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex, 0.86); quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex, 1.05); };
  box(-1.42, 1.42, 0, 0.2, -1, 1.12, '#a89c88'); box(-1.25, 1.25, 0.2, 1.32, -0.85, 0.75, '#efdfc4');
  for (const x of [-1.25, -0.42, 0.42, 1.15]) box(x, x + 0.1, 0.2, 1.32, 0.75, 0.79, '#6b4a34');
  box(-0.3, 0.42, 0.24, 1.1, 0.75, 0.78, '#8a6244'); box(-1.02, -0.55, 0.5, 1.05, 0.75, 0.78, '#fff0cf'); box(0.62, 1.05, 0.5, 1.05, 0.75, 0.78, '#fff0cf'); box(-0.42, 1.25, 0.2, 0.32, 0.79, 1.06, '#9a7450');
  const roof = new THREE.BufferGeometry(), rp = [], rc = [], uv = [], E = [[-1.72, 1.36, 1.22], [1.72, 1.36, 1.22], [1.72, 1.36, -1.22], [-1.72, 1.36, -1.22]], M = [[0, 1.24, 1.26], [1.76, 1.24, 0], [0, 1.24, -1.26], [-1.76, 1.24, 0]], T = [[-0.95, 2.2, 0], [0.95, 2.2, 0]];
  const face = (list, k, u, dir) => { for (let i = 1; i < list.length - 1; i++) for (const p of [list[0], list[i], list[i + 1]]) { rp.push(...p); rc.push(k, k, k); uv.push(p[u] / 0.62, (p[1] - 1.24) / 0.3 * dir); } };
  face([M[0], E[1], T[1], T[0], E[0]], 1.08, 0, 1); face([M[1], E[2], T[1], E[1]], 0.72, 2, 1); face([M[2], E[3], T[0], T[1], E[2]], 0.8, 0, 1); face([M[3], E[0], T[0], E[3]], 0.94, 2, 1);
  for (const [a, b] of [[E[0], E[1]], [E[1], E[2]], [E[3], E[0]]]) { const m = M[a === E[0] ? 0 : a === E[1] ? 1 : 3], low = (p) => [p[0] * 0.97, p[1] - 0.13, p[2] * 0.97]; quad(low(a), low(m), m, a, '#5a4030'); quad(low(m), low(b), b, m, '#5a4030'); }      // 처마 끝
  box(-1, 1, 2.16, 2.26, -0.05, 0.05, '#5d5650');
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  roof.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); roof.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); roof.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return { body, roof };
}
// 멀리 겹겹이 선 산줄기 한 겹
export function rangeGeo({ d, y, amp, colors, low = FLOOR_Y - 2 }, rand, turn) {
  const crest = [], foot = [], N = 110;
  for (let i = 0; i <= N; i++) { const az = i / N * 6.2832, n = Math.sin(az * 5 + turn) + 0.6 * Math.sin(az * 12 + turn * 2) + 0.3 * Math.sin(az * 25 + turn * 3); crest.push([Math.sin(az) * d, y + amp * n, -10 - Math.cos(az) * d]); foot.push([Math.sin(az) * (d - 12), low, -10 - Math.cos(az) * (d - 12)]); }
  return facets([crest, foot], rand, () => pick(colors, rand));
}
const RANGES = [
  { d: 188, y: -21, amp: 4, colors: ['#5c6a5c', '#617060'] },
  { d: 212, y: -12, amp: 4.5, colors: ['#7a7480', '#7f7985'] },
  { d: 236, y: -3, amp: 5, colors: ['#a2868c', '#a78b90'] },
  { d: 256, y: 6, amp: 5, colors: ['#cb9d8f', '#d0a294'] },
];
// 노을 하늘: 위는 푸른 보라, 아래로 갈수록 살구빛과 금빛
const DUSK_SKY = [[-1, '#f3b27c'], [0, '#ffcf8c'], [0.07, '#ffc083'], [0.18, '#f29f82'], [0.36, '#c58a9c'], [0.62, '#8583b0'], [1, '#6474a6']];
export function skyGeo(BANDS = DUSK_SKY, twin = false) {      // twin: 지평선 아래도 위와 같은 빛깔(물에 비친 하늘)
  const geo = new THREE.SphereGeometry(278, 32, 24), p = geo.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const h = twin ? Math.abs(p.getY(i) / 278) : p.getY(i) / 278, k = Math.max(1, BANDS.findIndex(([v]) => v >= h - 1e-6)), [a, ca] = BANDS[k - 1], [b, cb] = BANDS[k]; c.set(ca).lerp(new THREE.Color(cb), Math.min(1, Math.max(0, (h - a) / (b - a)))); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo;
}

// 가로로 눕힌 화면에서는 태극이 아래 이야기 글에 가리지 않게 조금 더 내려다본다 (k: 그 정도)
const wide = (eye, k) => (innerWidth > innerHeight ? { ...eye, pitch: eye.pitch - 0.14 * k, fov: eye.fov + (56 - eye.fov) * k } : eye);
let pen = 0;      // 손가락으로 그린 만큼 0~1. 그리지 않아도 물길은 저절로 이어진다
export const GEUMHAK = {      // onDrag(walk, d): 화면을 끈 길이(화면 짧은 변 = 1)
  id: 'geumhak', name: '금학산', button: '🌅 홍천 9경 금학산', at: GH, stops: STOPS, items: ITEMS, createWalk, short: { tells: 4, time: '약 1분 20초' }, waterAt, liftAt, ground: groundY,
  yaw: Math.atan2(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]), pitch: 0.17, face: { x: REST.x, z: REST.z - 12 }, pose: () => 'stand', music: './assets/music/geumhak.mp3', flow: 1.2, ownSeason: true,
  shot(w) {
    const s = w?.stood; if (s && SHOTS[s.i]) { const o = SHOTS[s.i](s.t); return s.i > 1 ? { ...o, eye: wide(o.eye, 1) } : o; }
    return w?.act == null ? null : { k: lookOf(w.act), eye: wide(lookEye(w.act), 1 - tiltOf(w.act)), talk: true };
  },
  onDrag(w, d) { if (w?.act > DRAW - 2 && w.act < TILT) pen = Math.min(1, Math.max(pen, drawOf(w.act)) + d / 2.4); },
  mood: { sky: '#f2c096', light: 1.75, hemi: 0.95, sun: '#ffbf7a', fogNear: 60, fogFar: 230, text: '🌅 해 질 녘 · 금빛 강' }, sunAt: [-27, 17, 6],
  lights: { fog: false, rays: false },      // 낮은 해가 비치는 맑은 저녁 (gfx-rules.js 의 lightsNow)
  act: { label: '✨ 강줄기 따라 그리기', toast: '✨ 손가락으로 강줄기를 따라 천천히 그어 보세요' },
  again: '다시 올라와 주셔서 반가워요. 강은 오늘도 돌고 돌아, 같은 무늬를 그리고 있었습니다.',
  build({ g, rand, add, many, ribbon, flowTexture }) {
    pen = 0;
    const loop = [...TRAIL, TRAIL[0]], D = dress({ g, many, loop }), { amount } = D, rock = D.rock('#9b8f80'), wood = D.wood(makeMat('#8a6240')), dodeca = (n) => D.stone(n), painted = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
    // 멀리 있는 것은 해와 상관없이 정해진 빛깔로 칠하고, 날이 저물면 함께 어두워진다
    const lift = (n) => ({ polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 * n }), far = [], flat = (o = {}) => { const m = new THREE.MeshBasicMaterial({ fog: false, ...o }); far.push([m, m.color.clone()]); return m; }, night = new THREE.Color('#aaa2cc'), white = new THREE.Color('#ffffff'), tint = new THREE.Color();
    const land = ground(rand), soil = painted(); D.ground(land, soil, '#958850', '#a88a58', (x, y, z) => (z < -33 || y > 8 ? 0 : Math.min(1, Math.max(0, (y + 1) / 1.5)))); 
    if (amount) {      // 정상은 세모 얼룩 대신 풀과 마른 흙, 드러난 바위가 부드럽게 섞인다
      const turf = new THREE.Color('#8f8648'), dirt = new THREE.Color('#a5875c'), bare = new THREE.Color('#948a7c'), q = new THREE.Color();
      repaint(land, (c, x, y, z) => { const k = y < -4 ? 0 : Math.max(Math.min(1, Math.max(0, (y - 6.4) / 1.6)), Math.min(1, Math.max(0, (-25 - z) / 3))); if (k) c.lerp(q.copy(turf).lerp(dirt, THREE.MathUtils.smoothstep(noise(x * 0.3 + 9, 3, z * 0.3), 0.35, 0.7)).lerp(bare, 0.8 * THREE.MathUtils.smoothstep(noise(x * 0.45, 8, z * 0.45), 0.58, 0.72)), 0.9 * k); });
    }
    add(land, soil, 0, 0, 0, false); if (amount) for (let i = 2 * 85 * 105 + 4 * 84 * 104; i > 0; i--) rand();      // valley 가 쓰는 만큼 넘겨, 뒤에 놓는 돌과 갈대의 자리를 품질과 상관없이 같게 둔다
    add(amount ? woodland() : valley(rand), flat(amount ? leafy() : { vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, false);
    const sky = add(skyGeo(), flat({ vertexColors: true, side: THREE.BackSide, depthWrite: false }), 0, 0, 0, false); sky.renderOrder = -2;
    RANGES.forEach((o, i) => {
      const turn = i * 1.7 + 0.6, old = rangeGeo(o, rand, turn); if (!amount) return add(old, flat({ vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, false);
      old.dispose(); add(farRange({ d: o.d, low: FLOOR_Y - 2, crest: (az) => o.y + o.amp * (Math.sin(az * 5 + turn) + 0.6 * Math.sin(az * 12 + turn * 2) + 0.3 * Math.sin(az * 25 + turn * 3)), seed: i * 7, color: o.colors[0], mist: RANGES[Math.min(3, i + 1)].colors[0], shade: 1.1 - 0.25 * i, wide: 17 + i * 3, tile: 8 }), flat(i < 1 ? leafy({ side: THREE.DoubleSide }) : { vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, false);
    });
    const path = ribbon([...loop, loop[1]], 1.05, 0, D.path(makeMat('#c9a271'))), pp = path.geometry.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, groundY(pp.getX(i), pp.getZ(i)) + 0.09); path.geometry.computeVertexNormals();
    // 지는 해와 햇무리, 구름
    const sprite = (rgb, w, h, o, order = -1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(rgb), transparent: true, depthWrite: false, fog: false, opacity: o })); m.scale.set(w, h, 1); m.renderOrder = order; g.add(m); return m; }, put = (m, az, d, y) => m.position.set(Math.sin(az) * d, y, -10 - Math.cos(az) * d);
    const halo = sprite('255,214,140', 190, 120, 0.8), disc = add(new THREE.CircleGeometry(8, 40), new THREE.MeshBasicMaterial({ color: '#fff0c4', fog: false, transparent: true, depthWrite: false }), 0, 0, 0, false); disc.renderOrder = -1;
    const clouds = Array.from({ length: 11 }, (_, i) => { const m = sprite(i % 3 ? '255,206,170' : '214,150,160', 60 + rand() * 60, 5 + rand() * 6, 0.8); m.userData = { az: (i - 5) * 0.3 + rand() * 0.2, y: 34 + rand() * 60 }; return m; });
    // 강: 옅은 저녁빛 물 위에, 그린 만큼 금빛이 이어진다
    const plainWater = flowTexture(rand, '#a9b2cc'), water = amount ? tileTexture(riverTile) : plainWater, wash = (c) => new THREE.Color(c).multiplyScalar(GAIN); ribbon(RIVER, ([x, z]) => wideAt(x, z), RIVER_Y, flat({ map: water, ...(amount && { color: wash('#a9b2cc') }), ...lift(1) }));
    if (amount) ribbon(RIVER, ([x, z]) => wideAt(x, z) * 1.9, RIVER_Y - 0.2, flat({ map: tileTexture(shoreTile), color: wash('#dcc394'), transparent: true, depthWrite: false, ...lift(0.7) })).renderOrder = -1;
    const edge = document.createElement('canvas'); edge.width = 64; edge.height = 1; { const x = edge.getContext('2d'), l = x.createLinearGradient(0, 0, 64, 0); l.addColorStop(0, 'rgba(255,205,90,0)'); l.addColorStop(0.5, 'rgba(255,214,110,.85)'); l.addColorStop(1, 'rgba(255,205,90,0)'); x.fillStyle = l; x.fillRect(0, 0, 64, 1); }
    const shine = flowTexture(rand, '#ffcf55'), gold = ribbon(RIVER, ([x, z]) => wideAt(x, z), RIVER_Y + 0.2, new THREE.MeshBasicMaterial({ map: shine, fog: false, ...lift(2) })), glow = ribbon(RIVER, ([x, z]) => wideAt(x, z) * 2.6, RIVER_Y + 0.4, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(edge), transparent: true, depthWrite: false, fog: false, ...lift(3) })), tip = sprite('255,244,200', 13, 13, 1, 5);
    // 건너 숲과 산자락의 나무, 강가 마을과 논둑
    const woods = [[], [], []], houses = [], roofs = [], windows = [];
    for (let n = 0; n < 5200; n++) {
      const x = (rand() - 0.5) * 300, z = -50 - rand() * 150, [u, v] = toDisc(x, z), lobe = lobeOf(u, v), bank = bankOf(u, v), far = Math.hypot(u, v);
      if (bank < 0.17 || lobe === 'village' && rand() < 0.985 || !lobe && rand() < 0.35 || groundY(x, z) > FLOOR_Y - 1) continue;
      const k = (1.5 + rand() * 1.3) * (lobe ? 1 : Math.min(2, 0.6 + 0.5 * far)), hill = lobe === 'wood' ? 5 * Math.min(1, (bank - 0.17) / 0.25) : Math.min(16, Math.max(0, bank - 0.2) * 9);
      woods[n % 3].push({ bank, x, y: FLOOR_Y + hill + k * 0.4, z, s: [k, k * 1.1 + hill * 0.55, k], r: n });
    }
    if (amount) {      // 가까운 나무는 촘촘하게, 먼 나무는 성기게. 언덕에 앉힌 둥근 잎 덩이
      const crowns = woods.map((list) => list.map((t) => ({ x: t.x, y: FLOOR_Y + woodHill(t.x, t.z, t.bank) + t.s[0] * 0.3, z: t.z, s: [t.s[0] * 1.12, t.s[0] * 1.05, t.s[0] * 1.12] })));
      ['#5d8050', '#72904f', '#4c6f50'].forEach((c, i) => [0, 1].forEach((far) => many(crownGeo(i * 5 + far * 2 + 1, far || amount < 1 ? 1 : 2), flat(leafy({ color: c })), crowns[i].filter((t) => (t.z < -84) === !!far), false)));
    } else ['#4f6d4a', '#5c7848', '#46604a'].forEach((c, i) => many(new THREE.IcosahedronGeometry(1, 0), flat({ color: c }), woods[i], false));
    for (let n = 0; n < 400 && houses.length < 26; n++) {
      const u = (rand() - 0.62) * 1.0, v = -0.5 + (rand() - 0.5) * 0.66, [x, z] = toLand(u, v); if (lobeOf(u, v) !== 'village' || bankOf(u, v) < 0.24 || houses.some((h) => Math.hypot(h.x - x, h.z - z) < 4.2)) continue;
      const r = rand() * 0.6 - 0.3; houses.push({ x, y: FLOOR_Y + 0.8, z, s: [2.6, 1.6, 2], r }); roofs.push({ x, y: FLOOR_Y + 2.1, z, s: [2.1, 1.1, 1.7], r: r + Math.PI / 4 }); windows.push([x, FLOOR_Y + 3, z + 3.2]);
    }
    const TILES = [['#b5563f', 0], ['#5f7396', 1], ['#8a5a44', 2]];
    if (amount) {
      const { body, roof } = cottage(), own = houses.map((h) => ({ ...h, y: FLOOR_Y + 0.1, s: [1.06, 1.12, 1.06] })); noil ??= () => noilTile(houses);
      many(body, flat({ vertexColors: true, side: THREE.DoubleSide }), own, false); TILES.forEach(([c, k]) => many(roof, flat({ map: tileTexture(roofTile), vertexColors: true, color: wash(c).lerp(new THREE.Color('#8d8078'), 0.3), side: THREE.DoubleSide }), own.filter((_, i) => i % 3 === k), false));
      const plots = new THREE.PlaneGeometry(NOIL.w, NOIL.d).rotateX(Math.PI / 2); add(plots, flat({ map: tileTexture(noil), color: wash('#ffffff'), transparent: true, depthWrite: false, side: THREE.DoubleSide, ...lift(0.4) }), NOIL.x, FLOOR_Y + 0.08, NOIL.z, false).renderOrder = -1;
    } else { many(new THREE.BoxGeometry(1, 1, 1), flat({ color: '#f0dcc0' }), houses, false); TILES.forEach(([c, k]) => many(new THREE.ConeGeometry(1, 1, 4), flat({ color: c }), roofs.filter((_, i) => i % 3 === k), false)); }
    // 저녁 불빛: 앞에서부터 차례로 켜진다. 마을 창문과, 태극을 따라 이어지는 강둑의 등
    const lampSet = (list, size) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: softDot('255,206,110'), size, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 6; geo.setDrawRange(0, 0); g.add(m); return { list, geo, m }; };
    const homes = lampSet(windows, 6.5), cores = lampSet(windows, 3), banks = lampSet(RIVER.filter(([x, z], i) => { const [u, v] = toDisc(x, z); return i % 2 === 0 && Math.hypot(u, v) < 1.06; }).flatMap(([x, z], i, all) => { const [a, b] = all[Math.min(i + 1, all.length - 1)], [c, d] = all[Math.max(0, i - 1)], l = Math.hypot(a - c, b - d) || 1, w = wideAt(x, z) * 1.35; return [-1, 1].map((q) => [x - (b - d) / l * w * q, RIVER_Y + 1, z + (a - c) / l * w * q]); }), 4.5);
    // 소나무: 붉은 줄기에 납작한 솔잎 구름
    const trees = TREES.map((t) => ({ ...t, y: t.y ?? groundY(t.x, t.z) - 0.3 }));
    if (amount) D.plant(trees, 'cloud', ['#4f7a4a', '#5d8449'], '#a5694a', [0.83, 1.12]); else {
    many(new THREE.CylinderGeometry(0.55, 1, 1, 6), makeMat('#a5694a'), trees.map((t) => ({ x: t.x, y: t.y + 3.4 * t.k, z: t.z, s: [0.25 * t.k, 6.8 * t.k, 0.25 * t.k], r: t.x })));
    ['#4f7a4a', '#5d8449'].forEach((c, k) => many(new THREE.IcosahedronGeometry(1, 1), makeMat(c), trees.filter((_, i) => i % 2 === k).flatMap((t) => [[0, 7.6, 0, 1.9], [1.3, 6.4, 0.5, 1.4], [-1.2, 5.7, -0.7, 1.35], [0.2, 5.1, 1.2, 1]].map(([dx, y, dz, r]) => ({ x: t.x + dx * t.k, y: t.y + y * t.k, z: t.z + dz * t.k, s: [r * t.k, r * 0.5 * t.k, r * t.k], r: t.z + y })))));
    }
    many(new THREE.IcosahedronGeometry(1, 1), makeMat('#4a7346'), BOUGHS.flatMap((o) => [[0, 0, 1], [0.5, 0.18, 0.7], [-0.55, -0.12, 0.65]].map(([dx, dy, k]) => ({ x: o.x + dx * o.r, y: o.y + dy * o.r, z: o.z, s: [o.r * k, o.r * k * 0.42, o.r * k], r: o.r * 9 + dx }))), false);
    // 길가: 마른 솔잎, 억새, 바위
    const straw = [[], []], reeds = [], plumes = [], stones = [], L = loop.length;
    for (let i = 0; i < 1500; i++) {
      const [px, pz] = loop[Math.floor(rand() * L)], a = rand() * 6.283, d = 0.9 + rand() * 6, x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d, y = groundY(x, z), t = trailD(x, z); if (t < 1.4) continue;
      if (i % 3) straw[i % 2].push({ x, y: y + 0.12, z, s: [0.3, 0.02, 0.05], r: a * 3 });
      else if (t > 1.7 && nearCamera(x, z) > 2.3 && Math.hypot(x - SIGN.x, z - SIGN.z) > 3 && Math.hypot(x - STONE.x, z - STONE.z) > 1.8) for (let j = 0; j < 4; j++) { const h = 0.7 + rand() * 0.6, rx = x + (rand() - 0.5) * 0.5, rz = z + (rand() - 0.5) * 0.5; reeds.push({ x: rx, y: y + h / 2, z: rz, s: [0.025, h, 0.025], r: a }); plumes.push({ x: rx, y: y + h + 0.12, z: rz, s: [0.07, 0.26, 0.07], r: a }); }
    }
    for (let i = 0; i < 260; i++) { const a = rand() * 6.283, r = 52 * Math.sqrt(rand()), x = Math.sin(a) * r - 6, z = Math.cos(a) * r - 6, k = 0.3 + rand() * 0.8; if (trailD(x, z) > 1.7 + k && nearCamera(x, z) > 1.2 + k && clearOf(x, z, groundY(x, z) + k)) stones.push({ x, y: groundY(x, z) + k * 0.2, z, s: [k * 1.2, k * 0.7, k], r: a }); }
    ['#a8743f', '#b98a4d'].forEach((c, i) => many(new THREE.BoxGeometry(1, 1, 1), makeMat(c), straw[i], false)); many(new THREE.CylinderGeometry(1, 1, 1, 4), makeMat('#b99a5c'), reeds, false); many(new THREE.IcosahedronGeometry(1, 0), makeMat('#f3e0bd'), plumes, false);
    // 전망 바위: 능선 끝으로 내민 너른 바위
    for (const [dx, dy, dz, a, b, c] of [[0, -0.55, -4, 2.8, 1, 2.2], [-2.6, -0.5, -3.4, 1.7, 1.1, 1.6], [2.8, -0.4, -3.6, 1.8, 1.3, 1.6], [3.9, 0.1, -4.4, 1.2, 1.5, 1.1]]) stones.push({ x: ROCK.x + dx, y: groundY(ROCK.x + dx, ROCK.z + dz) + dy + 0.3, z: ROCK.z + dz, s: [a, b, c], r: dx });
    many(dodeca(3), rock, stones); D.done();
    // 정상 표석과 입구 간판
    const ty = groundY(STONE.x, STONE.z); add(dodeca(), rock, STONE.x, ty + 0.15, STONE.z).scale.set(1.3, 0.45, 0.8);
    add(new THREE.BoxGeometry(1.75, 1.1, 0.36), makeMat('#d8cdb8'), STONE.x, ty + 0.95, STONE.z); const plate = makeSign('금학산 652m', { w: 1.6, h: 0.55, bg: '#5a4e44', edge: '#d8cdb8' }); plate.position.set(STONE.x, ty + 1, STONE.z + 0.24); g.add(plate);
    const turn = Math.atan2(TRAIL[0][0] - SIGN.x, TRAIL[0][1] - SIGN.z), hy = groundY(SIGN.x, SIGN.z), sign = makeSign('금학산 · 강이 그린 태극', { w: 7, h: 1.3, bg: '#a8582f' }); sign.position.set(SIGN.x, hy + 2.8, SIGN.z); sign.rotation.y = turn; g.add(sign);
    add(new THREE.CylinderGeometry(0.12, 0.14, 2.9, 6), wood, SIGN.x - Math.sin(turn) * 0.16, hy + 1.3, SIGN.z - Math.cos(turn) * 0.16);
    // 노을 속을 천천히 나는 새들
    const wing = (q) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.45, 0, 0, 0.45, 2.4 * q, 0, 0.35], 3)); return geo; }, feather = new THREE.MeshBasicMaterial({ color: '#5b4a5e', side: THREE.DoubleSide, fog: false });
    const birds = Array.from({ length: 6 }, (_, i) => { const b = new THREE.Group(), pair = [-1, 1].map((q) => { const m = new THREE.Mesh(wing(q), feather); b.add(m); return m; }); b.userData = { pair, i }; g.add(b); return b; });
    return (dt, time, walk) => {
      const dusk = duskOf(walk), act = walk.act, s = walk.stood, p = walk.at, n = RIVER.length - 1, drawn = act === null ? 0 : Math.max(pen, drawOf(act)); pen = act === null ? 0 : pen;
      water.offset.y -= dt * 0.03; shine.offset.y -= dt * 0.09;
      tint.copy(white).lerp(night, dusk); for (const [m, c] of far) m.color.copy(c).multiply(tint);
      sky.position.set(p.x, 0, p.z);
      for (const m of [halo, disc]) put(m, SUN_AZ, m === disc ? 264 : 262, 24 - 26 * dusk); halo.material.opacity = 0.85 - 0.25 * dusk; disc.lookAt(GH.x + p.x, 20, GH.z + p.z);
      clouds.forEach((m) => { put(m, m.userData.az + time * 0.0015, 258, m.userData.y); m.material.opacity = 0.8 - 0.4 * dusk; });
      // 금빛 물길: 다 이어지면 한 번 환하게 빛나고, 저물면 옅어진다
      const seg = Math.round(n * drawn), [tx, tz] = RIVER[seg]; for (const m of [gold, glow]) { m.visible = drawn > 0; m.geometry.setDrawRange(0, seg * 6); }
      glow.material.opacity = (0.5 + 0.12 * Math.sin(time * 1.6) + (drawn === 1 ? 0.3 : 0)) * (1 - 0.45 * dusk); gold.material.color.setScalar(1 - 0.45 * dusk);
      tip.visible = drawn > 0 && drawn < 1; tip.position.set(tx, RIVER_Y + 2, tz);
      // 불빛
      const past = walk.finished || dusk === 1 && !s, on = s?.i === 3 ? s.t : past && walk.read.has(5) ? 99 : 0, part = (a, b) => Math.min(1, Math.max(0, (on - a) / (b - a)));
      homes.geo.setDrawRange(0, Math.round(homes.list.length * part(LAMPS, LAMPED))); cores.geo.setDrawRange(0, homes.geo.drawRange.count); banks.geo.setDrawRange(0, Math.round(banks.list.length * part(GLOW, GLOWED)));
      homes.m.material.opacity = 0.75 + 0.08 * Math.sin(time * 2.1); banks.m.material.opacity = 0.8 + 0.15 * Math.sin(time * 1.3);
      birds.forEach((b) => { const { pair, i } = b.userData, az = SUN_AZ - 0.55 + ((time * 0.017 + i * 0.035) % 1.1), d = 62 + i * 3, flap = 0.32 * Math.sin(time * 3.2 + i * 1.1); b.position.set(Math.sin(az) * d, 17 + (i % 3) * 2.2 + Math.sin(time * 0.5 + i), -30 - Math.cos(az) * d); b.rotation.y = -az; pair[0].rotation.z = -flap; pair[1].rotation.z = flap; });
    };
  },
};
