// 🌸 홍천 9경 · 가리산의 땅과 볼거리: 진달래 핀 봄 산, 세 바위 봉우리와 큰바위얼굴, 석간수, 정상에서 보는 산줄기와 소양호, 용소폭포. 자리와 진행 규칙은 garisan-rules.js, 공통 화면은 nine-zone.js
// 실제 지형이 아니라 가리산의 특징만 본뜬 모형이다. 이곳은 늘 봄이다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { makeSign } from './signs.js';
import { LEAF, ROCKS, facets, pick, mean, softDot, streakTexture } from './garyeong.js';
import { GA, TRAIL, VIEW, WELL, REST, FOOT, CRAGS, FALLS, POOL, HALF, STREAM, LAKE_Y, RANGES, FOREST, crestOf, SIGN, SPRING, STONE, STOPS, ITEMS, TREES, SHOTS, edgeOf, groundY, liftAt, waterY, trailD, nearCamera, openTo, clearOf, createWalk, waterAt, lookOf, lookEye, photoOn } from './garisan-rules.js';
import { lengthOf, pointAt } from './nine-walk.js';
import { dress } from './nine-dress.js';
import { pillarPush, noise } from './rock-rules.js';
import { farRange, crownGeo, leafy } from './far.js';
import { repaint } from './texture.js';

const FLOOR = ['#86a35c', '#8fa862', '#93a05c', '#7f9a55', '#9c9a5e'], WOODS = ['#6f9a58', '#7fa85f', '#5f8a52', '#8aa868', '#719452'], PINK = ['#e58fb8', '#d9709f', '#f0abc9'];
function ground(rand) {
  const N = 56, at = (i) => { const v = i / N; return 134 * (0.55 * v + 0.45 * v ** 3); }, rows = [];
  for (let j = -N; j <= N; j++) rows.push(Array.from({ length: N * 2 + 1 }, (_, i) => {
    const x0 = at(i - N) - 4, z0 = at(j) - 4, k = Math.min(1, Math.max(0, (trailD(x0, z0) - 3) / 6)), x = x0 + (rand() - 0.5) * k, z = z0 + (rand() - 0.5) * k; return [x, groundY(x, z) + (rand() - 0.5) * k * 0.5, z, edgeOf(x, z)];
  }));
  return facets(rows, rand, (p) => { const e = mean(p, 3), y = mean(p, 1); return e < 0.2 ? '#5b7f78' : e < 1.3 ? '#a49f8c' : y < -3 ? (rand() < 0.07 ? '#c792a8' : pick(WOODS, rand)) : y > 10.4 && rand() < 0.45 ? pick(ROCKS, rand) : pick(FLOOR, rand); });
}
// 바위 봉우리: 세로로 갈라진 바위기둥. 꼭대기는 좁고 이끼가 조금
export function cragGeo({ r, top }, base, rand, turn) {
  const rows = [], H = top - base;
  for (let j = 0; j <= 13; j++) rows.push(Array.from({ length: 27 }, (_, i) => {
    const a = (i % 26) / 26 * 6.2832, t = Math.min(1, j / 12), rib = 1 + 0.1 * Math.sin(a * 4 + turn) + 0.07 * Math.sin(a * 9 + turn * 3), shelf = j % 4 === 0 ? 0.09 : 0, d = j === 13 ? 0.01 : r * (1.18 - 0.42 * t ** 1.6) * rib * (1 + shelf) + Math.sin((i % 26) * 7.7 + j * 5.1 + turn) * 0.16;
    return [Math.sin(a) * d, base + H * t + (j > 10 ? Math.sin((i % 26) * 2.1 + turn) * 0.5 : 0) + (j === 13 ? 0.9 : 0), Math.cos(a) * d, j];
  }));
  return facets(rows, rand, (p) => (mean(p, 3) > 12 && rand() < 0.6 ? '#7d9457' : rand() < 0.05 ? '#7d9457' : pick(['#b5ae9f', '#aaa395', '#bdb6a8', '#a09a8d'], rand)));
}
// 진달래 한 무더기(크기 1): 다섯 꽃잎의 꽃이 바깥을 보고 모여 있다. 가까운 것은 속에 둥근 덤불이 있고 꽃이 많다. 꽃잎 안쪽은 짙고 끝은 밝다
function azalea(close) {
  const pos = [], nor = [], col = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(), p = new THREE.Vector3(), put = (q, k) => { up.copy(n).setY(n.y + 0.9).normalize(); pos.push(q.x, q.y, q.z); nor.push(up.x, up.y, up.z); col.push(k, k * 0.96, k * 0.9); };
  if (close) { const ball = new THREE.IcosahedronGeometry(0.74, 0).attributes.position; for (let i = 0; i < ball.count; i++) { n.copy(p.fromBufferAttribute(ball, i)).normalize(); put(p, 0.95); } }
  for (let i = 0, N = close ? 9 : 4; i < N; i++) {
    const y = 0.96 - i * 1.25 / N, s = Math.sqrt(1 - y * y), t = i * 2.4, big = close ? 1 : 1.65; n.set(Math.cos(t) * s, y, Math.sin(t) * s); a.set(-n.z, 0, n.x).normalize(); b.crossVectors(n, a);
    const at = (r, w, out) => n.clone().multiplyScalar(out).addScaledVector(a, Math.cos(w) * r * big).addScaledVector(b, Math.sin(w) * r * big), heart = at(0, 0, close ? 0.72 : 0.5);
    for (let j = 0; j < 5; j++) { const w = j * 1.2566 + i, l = at(0.4, w - 0.54, 0.95), r = at(0.4, w + 0.54, 0.95), tip = at(0.56, w, 1); for (const [q, k] of close ? [[heart, 0.95], [l, 1.35], [tip, 1.5], [heart, 0.95], [tip, 1.5], [r, 1.35]] : [[heart, 0.95], [l, 1.45], [r, 1.45]]) put(q, k); }
  }
  const g = new THREE.BufferGeometry(); for (const [name, list] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3)); return g;
}
// 멀리 겹겹이 선 산줄기 한 겹. az: 북쪽 0, 동쪽 +. 품질 낮음의 모습
function rangeGeo({ colors, ...o }, rand) {
  const crest = [], mid = [], foot = [], N = 128;
  for (let i = 0; i <= N; i++) {
    const az = i / N * 6.2832 - Math.PI, h = crestOf(o, az), { R } = o, w = 1 + 0.05 * Math.sin(az * 17 + o.turn);
    const at = (d, v) => [Math.sin(az) * d * w, v, -26 - Math.cos(az) * d * w]; crest.push(at(R, h)); mid.push(at(R - 12 - 4 * Math.sin(az * 31), h * 0.5 + (LAKE_Y - 8) * 0.5)); foot.push(at(R - 28, LAKE_Y - 8));
  }
  return facets([crest, mid, foot], rand, () => pick(colors, rand));
}
export const GARISAN = {      // ownSeason: 달력의 계절과 상관없이 늘 봄
  id: 'garisan', name: '가리산', button: '🌸 홍천 9경 가리산', at: GA, stops: STOPS, items: ITEMS, createWalk, short: { tells: 4, time: '약 1분 20초' }, waterAt, liftAt, ground: groundY,
  yaw: Math.atan2(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]), pitch: 0.17, face: { x: REST.x + 4, z: REST.z - 12 }, pose: () => 'stand', music: './assets/music/garisan.mp3', flow: 1.8, ownSeason: true,
  shot(w) {
    const s = w?.stood; if (s && SHOTS[s.i]) return SHOTS[s.i](s.t);
    return w?.act == null ? null : { k: lookOf(w.act), eye: lookEye(w.act), talk: true };
  },
  mood: { sky: '#bfe0f0', light: 1.8, hemi: 1.35, sun: '#fff1d6', fogNear: 60, fogFar: 260, text: '🌸 맑은 봄날 · 높은 하늘' }, sunAt: [-19, 28, 13],
  lights: { fog: false, rays: false },      // 탁 트인 맑은 낮 (gfx-rules.js 의 lightsNow)
  act: { label: '🌬️ 크게 숨 쉬기', toast: '🌬️ 천천히 들이쉬고, 길게 내쉬어 보세요' },
  photo: { src: './assets/nine/garisan-photo.webp', name: '홍천 가리산', credit: '박정병 · 공유마당 · CC BY 4.0', on: photoOn },
  again: '다시 올라와 주셔서 반가워요. 산은 오늘도 같은 자리에서 멀리 보고 있었습니다.',
  build({ g, rand, add, many, ribbon, flowTexture }) {
    const loop = [...TRAIL, TRAIL[0]], D = dress({ g, many, loop }), { amount } = D;
    const rock = D.rock('#9a958a'), dark = makeMat('#5f5c57'), wood = D.wood(makeMat('#8a6240')), painted = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), dodeca = () => D.stone(), round = () => D.carve(new THREE.IcosahedronGeometry(1, 1), undefined, 1, 1.4);      // 이 둘로 만든 모양은 D.rock 재질을 쓴다
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), clear = (x, z, m) => trailD(x, z) > m && nearCamera(x, z) > m * 0.7 && edgeOf(x, z) > 0.8;
    const into = (grp, geo, mat, x, y, z, s = [1, 1, 1], r = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(...s); m.rotation.y = r; m.castShadow = m.receiveShadow = true; grp.add(m); return m; };
    const land = ground(rand), soil = painted(); D.ground(land, soil, '#87a05b', '#a0935c', (x, y) => (y > 10.4 ? 0 : Math.min(1, Math.max(0, (y - 0.9) / 0.4))));
    if (amount) {      // 정상은 세모 얼룩 대신 풀과 흙, 드러난 바위가 부드럽게 섞인다
      const turf = new THREE.Color('#87a05b'), dirt = new THREE.Color('#a0935c'), bare = new THREE.Color('#a5a08f'), c0 = new THREE.Color(), mix = THREE.MathUtils.smoothstep;
      repaint(land, (c, x, y, z) => { const k = mix(y, 9.4, 10.6); if (k) c.lerp(c0.copy(turf).lerp(dirt, mix(noise(x * 0.3 + 9, 3, z * 0.3 + 60), 0.4, 0.72)).lerp(bare, 0.75 * mix(noise(x * 0.4 + 9, 8, z * 0.4 + 60), 0.56, 0.72)), 0.92 * k); else if (y < -3) c.lerp(c0.set('#4f7a46').lerp(dirt.clone().set('#6f9a58'), noise(x * 0.12 + 40, 5, z * 0.12 + 40)), mix(-y, 3, 6)); });
      ['#7fae5c', '#94c069', '#6b9c5a', '#dd9ab8'].forEach((c, i) => many(crownGeo(i * 3 + 1, 1), new THREE.MeshBasicMaterial(leafy({ color: c })), FOREST.filter((_, n) => (n % 10 === 9 ? 3 : n % 3) === i).map((t) => ({ x: t.x, y: t.y + t.k * 0.25, z: t.z, s: [t.k, t.k * 0.95, t.k] })), false));      // 산벚꽃이 드문드문 섞인 숲
    }
    add(land, soil, 0, 0, 0, false);
    // 길: 비탈에 묻히지 않게 양쪽 가장자리를 땅 높이에 맞춘다
    const path = ribbon([...loop, loop[1]], 1.05, 0, D.path(makeMat('#c3a578'))), pp = path.geometry.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, groundY(pp.getX(i), pp.getZ(i)) + 0.09); path.geometry.computeVertexNormals();
    // 먼 풍경: 호수, 겹겹의 산줄기, 구름과 구름 그림자
    const lakeMap = flowTexture(rand, '#6fabc8'); lakeMap.repeat.set(9, 7); add(new THREE.CircleGeometry(168, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: lakeMap, fog: false }), -66, LAKE_Y, -150, false);
    RANGES.forEach((o, i) => {
      const plain = { vertexColors: true, fog: false, side: THREE.DoubleSide }, old = rangeGeo(o, rand); if (!amount) return add(old, new THREE.MeshBasicMaterial(plain), 0, 0, 0, false);
      old.dispose(); add(farRange({ d: o.R, low: LAKE_Y - 8, cz: -26, crest: (az) => crestOf(o, az), seed: i * 7, color: o.colors[0], mist: RANGES[Math.min(5, i + 1)].colors[0], shade: 1.1 - 0.17 * i, wide: 15 + i * 3, tile: 9 }), new THREE.MeshBasicMaterial(i < 1 ? leafy(plain) : plain), 0, 0, 0, false);
    });
    const sprite = (rgb, w, h, o) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(rgb), transparent: true, depthWrite: false, fog: false, opacity: o })); m.scale.set(w, h, 1); g.add(m); return m; };
    const drifting = (m, az, d, y, sp) => { m.userData = { az, d, y, sp }; return m; };
    const clouds = Array.from({ length: 16 }, (_, i) => drifting(sprite('255,255,255', 44 + rand() * 50, 16 + rand() * 12, 1), i * 0.41 + rand() * 0.2, 236, 44 + rand() * 46, 0.004)), shades = Array.from({ length: 9 }, (_, i) => drifting(sprite('38,62,78', 60 + rand() * 30, 13, 0.34), i * 0.7, 100, -25 - rand() * 7, 0.011));
    // 세 바위 봉우리와 2봉의 큰바위얼굴
    CRAGS.forEach((c, i) => add(D.carve(cragGeo(c, groundY(c.x, c.z) - 2.5, rand, i * 2.3 + 0.7), pillarPush(i * 17), amount < 1 ? 2 : 4), D.painted({}, true), c.x, 0, c.z));
    const two = CRAGS[1], one = CRAGS[0], head = new THREE.Group(), vx = VIEW.x - two.x, vz = VIEW.z - two.z, vl = Math.hypot(vx, vz), ol = Math.hypot(one.x - two.x, one.z - two.z);
    head.position.set(two.x, two.top - 4.6, two.z); head.rotation.y = Math.atan2(vx / vl + 0.4 * (one.x - two.x) / ol, vz / vl + 0.4 * (one.z - two.z) / ol); g.add(head);
    const skin = D.rock('#b0aa9c'), warm = D.rock('#a59f92'), brow = makeMat('#a59f92'), Z = two.r * 0.86;
    into(head, round(), skin, 0, 0, Z - 0.5, [2.45, 3.7, 1.3]);                                       // 얼굴 바탕
    into(head, dodeca(), warm, 0, 2.15, Z + 0.05, [2.15, 1.15, 1.05]);                                                            // 이마
    for (const s of [-1, 1]) {
      into(head, new THREE.IcosahedronGeometry(1, 1), dark, s * 0.95, 0.72, Z + 0.55, [0.62, 0.3, 0.3]);                           // 눈
      into(head, new THREE.BoxGeometry(1.35, 0.34, 0.7), brow, s * 0.98, 1.24, Z + 0.72).rotation.z = s * -0.14;                   // 눈썹 바위
      into(head, dodeca(), skin, s * 1.35, -0.5, Z + 0.25, [0.8, 0.75, 0.6]);                                                      // 볼
    }
    into(head, new THREE.ConeGeometry(0.62, 2.1, 4), brow, 0, 0.12, Z + 0.95, [1, 1, 1.05], Math.PI / 4);                          // 코
    into(head, new THREE.IcosahedronGeometry(1, 1), dark, 0, -1.5, Z + 0.66, [0.92, 0.13, 0.22]);                                  // 입
    into(head, dodeca(), warm, 0, -1.86, Z + 0.5, [0.85, 0.27, 0.4]); into(head, dodeca(), skin, 0, -2.75, Z + 0.2, [1.25, 0.8, 0.85]);   // 아랫입술과 턱
    // 석간수: 갈라진 바위 틈에서 가는 물이 작은 돌확으로 떨어진다
    const wet = D.rock('#b3ab9c', { emissive: '#2c2a24' }), sy = groundY(SPRING.x, SPRING.z), well = new THREE.Group(); well.position.set(SPRING.x, sy, SPRING.z); well.rotation.y = Math.atan2(WELL.x - SPRING.x, WELL.z - SPRING.z); g.add(well);
    for (const [x, y, z, a, b, c, r] of [[-1.35, 0.9, -0.8, 1.35, 1.9, 1.2, 0.3], [1.35, 1.1, -0.9, 1.35, 2.2, 1.2, 1.1], [0, 2.35, -1.2, 1.5, 1, 1.1, 2], [-2.7, 0.4, -0.6, 1.1, 1.2, 1, 0.7], [2.8, 0.4, -0.7, 1.2, 1.1, 1, 0.2]]) into(well, dodeca(), wet, x, y, z, [a, b, c], r);
    into(well, new THREE.BoxGeometry(0.9, 2.2, 0.5), dark, 0, 1.1, -1.05);
    for (const [x, y, z, k] of [[-0.55, 1.75, -0.32, 0.3], [0.6, 2, -0.35, 0.26], [-0.9, 0.35, 0.35, 0.34], [0.95, 0.3, 0.3, 0.36], [-0.2, 2.75, -0.35, 0.34]]) into(well, new THREE.IcosahedronGeometry(1, 0), makeMat('#7f9f4f'), x, y, z, [k * 1.4, k * 0.6, k]);
    const drip = streakTexture(rand, 40, 0.8); drip.repeat.set(1, 1.2);
    const thin = into(well, new THREE.PlaneGeometry(0.2, 1.1, 1, 6), new THREE.MeshBasicMaterial({ map: drip, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0, 0.98, 0); thin.castShadow = false; { const p = thin.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.5 - p.getY(i) / 1.1; p.setZ(i, -0.62 + 0.62 * Math.sqrt(Math.max(0, f))); } }
    into(well, dodeca(), D.rock('#7e7a72'), 0, 1.5, -0.72, [0.3, 0.1, 0.3]);
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.2832; into(well, dodeca(), rock, Math.sin(a) * 0.72, 0.24, 0.12 + Math.cos(a) * 0.56, [0.23, 0.22, 0.2], a); }
    const bowl = into(well, new THREE.CircleGeometry(0.68, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8fc9cf', roughness: 0.08 }), 0, 0.3, 0.12, [1, 1, 0.8]); bowl.castShadow = false;
    const ringOf = (grp, x, y, z) => { const m = into(grp, new THREE.RingGeometry(0.9, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }), x, y, z); m.castShadow = false; return m; }, ripples = [0, 1, 2].map(() => ringOf(well, 0, 0.32, 0.05));
    // 정상 표석
    const ty = groundY(STONE.x, STONE.z); add(dodeca(), rock, STONE.x, ty + 0.15, STONE.z).scale.set(1.3, 0.45, 0.8);
    add(new THREE.BoxGeometry(1.75, 1.1, 0.36), makeMat('#d8d4c8'), STONE.x, ty + 0.95, STONE.z); const plate = makeSign('가리산 1,051m', { w: 1.6, h: 0.55, bg: '#5a564e', edge: '#d8d4c8' }); plate.position.set(STONE.x, ty + 1, STONE.z + 0.24); g.add(plate);
    // 용소폭포: 바위벽, 두 겹 물줄기, 소와 물거품
    const py = waterY(POOL.x, POOL.z), fall = new THREE.Group(), slow = streakTexture(rand, 60, 0.75), quick = streakTexture(rand, 34, 0); fall.position.set(FALLS.x, py, FALLS.z); fall.rotation.y = Math.atan2(FOOT.x - FALLS.x, FOOT.z - FALLS.z); g.add(fall);
    const fallDark = D.rock('#86827a'); for (let i = 0; i < 40; i++) { const side = i % 2 ? 1 : -1, y = -0.6 + (i % 10) * 0.82, out = 1.7 + rand() * 0.5 + Math.floor(i / 20) * 2.1, k = 1.15 + rand() * 0.5; if (y > FALLS.h - Math.floor(i / 20) * 1.4 + 0.6) continue; into(fall, dodeca(), i % 3 ? rock : fallDark, side * out, y, -0.5 - y * 0.12 + rand() * 0.4, [k * 1.2, k * 0.75, k], rand() * 6); }
    into(fall, new THREE.BoxGeometry(3.6, FALLS.h + 1, 1.6), makeMat('#6e6b64'), 0, FALLS.h / 2 - 0.6, -1.7);
    const sheet = (map, w, z, x = 0, h = FALLS.h) => { const geo = new THREE.PlaneGeometry(w, h, 3, 10), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.5 - p.getY(i) / h; p.setX(i, p.getX(i) * (0.72 + 0.4 * f)); p.setZ(i, 0.75 * Math.sqrt(f)); } const m = into(fall, geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide }), x, h / 2, z); m.castShadow = false; m.renderOrder = 1; return m; };
    sheet(slow, 1.7, -0.85); sheet(quick, 1.5, -0.7).renderOrder = 2; for (const [x, y, z, k] of [[-1.7, 0.5, -1.5, 1.2], [1.8, 0.3, -1.6, 1.3], [0.2, 0.3, -3, 1.5]]) into(fall, dodeca(), rock, x, FALLS.h + y, z, [k * 1.2, k * 0.8, k], x);
    if (!amount) add(new THREE.CircleGeometry(POOL.r + 0.9, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4f9c9a', roughness: 0.12 }), POOL.x, py + 0.02, POOL.z, false);
    const foam = (amount ? [] : [0, 1, 2, 3]).map(() => ringOf(fall, 0, 0.07, 0.4)), flow = flowTexture(rand, '#74b3b0'); if (!amount) ribbon(STREAM, HALF + 0.6, ([x, z]) => waterY(x, z), new THREE.MeshStandardMaterial({ map: flow, roughness: 0.18 }));
    const mist = (amount ? [] : [0, 1, 2, 3, 4]).map((i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('244,250,250'), transparent: true, depthWrite: false })); m.userData.t = i / 5; m.renderOrder = 4; fall.add(m); return m; });
    const petals = Array.from({ length: 11 }, () => { const m = add(new THREE.CircleGeometry(0.11, 5).rotateX(-Math.PI / 2), makeMat(pick(PINK, rand)), 0, 0, 0, false); m.userData = { a: rand() * 6.28, r: 0.8 + rand() * 1.8 }; return m; });
    // 나무: 연둣빛 새잎의 참나무와 소나무
    const trees = TREES.map((t) => ({ ...t, y: groundY(t.x, t.z) - 0.3 })), pines = trees.filter((t) => t.pine), oaks = trees.filter((t) => !t.pine);
    if (amount) { D.plant(pines, 'pine', [LEAF.spring[0]], '#75604a', [0.85, 0.92]); D.plant(oaks, 'round', ['#a9cf74', '#8fc06a', '#bcd884'], '#75604a', [0.95, 0.96]); } else {
    many(new THREE.CylinderGeometry(0.6, 1, 1, 6), makeMat('#75604a'), trees.map((t) => ({ x: t.x, y: t.y + 2.7 * t.k, z: t.z, s: [0.27 * t.k, 5.4 * t.k, 0.27 * t.k], r: t.x })));
    many(new THREE.ConeGeometry(1, 1, 7), makeMat(LEAF.spring[0]), pines.flatMap((t) => [[2, 2.9, 4.6], [1.55, 2.7, 6.3], [1, 2.4, 7.9]].map(([r, h, y]) => ({ x: t.x, y: t.y + y * t.k, z: t.z, s: [r * t.k, h * t.k, r * t.k], r: t.x + y }))));
    ['#a9cf74', '#8fc06a', '#bcd884'].forEach((c, k) => many(new THREE.IcosahedronGeometry(1, 1), makeMat(c), oaks.filter((_, i) => i % 3 === k).flatMap((t) => [[0, 6.3, 0, 2], [1.2, 5.3, 0.5, 1.35], [-1, 5.6, -0.8, 1.45]].map(([dx, y, dz, r]) => ({ x: t.x + dx * t.k, y: t.y + y * t.k, z: t.z + dz * t.k, s: [r * t.k, r * 0.82 * t.k, r * t.k], r: t.z })))));
    }
    // 진달래: 길가에 무더기로, 바위 봉우리 밑과 정상 둘레에도
    const bloom = [[], [], []], stems = [], stones = [], dry = [[], []], L = lengthOf(loop), bush = (x, z, k) => { const y = groundY(x, z), n = 3 + Math.floor(rand() * 3); for (let i = 0; i < n + 4; i++) { const a = i * 2.4 + rand(), d = (0.12 + rand() * 0.5) * k, r = (0.15 + rand() * 0.15) * k, h = (0.32 + rand() * 0.5) * k, bx = x + Math.sin(a) * d, bz = z + Math.cos(a) * d; if (i % 2) stems.push({ x: (x + bx) / 2, y: y + h / 2, z: (z + bz) / 2, s: [0.03, h, 0.03], r: a }); bloom[Math.floor(rand() * 3)].push({ x: bx, y: y + h, z: bz, s: [r, r * 0.8, r], r: a }); } };
    for (let i = 0; i < 640; i++) { const p = pointAt(loop, (i / 640 * 1.05 % 1) * L), off = (rand() < 0.5 ? -1 : 1) * (1.9 + rand() ** 1.4 * 6), x = p.x + Math.cos(p.yaw) * off, z = p.z - Math.sin(p.yaw) * off, k = 0.75 + rand() * 0.55; if (clear(x, z, 1.75) && nearCamera(x, z) > 2 && openTo(x, z) > 2.6 && Math.hypot(x - SPRING.x, z - SPRING.z) > 3.4 && Math.hypot(x - STONE.x, z - STONE.z) > 1.8 && Math.hypot(x - SIGN.x, z - SIGN.z) > 3.6 && Math.hypot(x - FALLS.x, z - FALLS.z) > 4) bush(x, z, k); }
    for (let i = 0; i < 90; i++) { const c = CRAGS[i % 3], a = rand() * 6.283, d = c.r + 1.4 + rand() * 4; bush(c.x + Math.sin(a) * d, c.z + Math.cos(a) * d, 0.8 + rand() * 0.6); }
    for (let i = 0; i < 260; i++) { const a = rand() * 6.283, r = 60 * Math.sqrt(rand()), x = Math.sin(a) * r - 4, z = Math.cos(a) * r - 4, k = 0.3 + rand() * 0.8; if (clear(x, z, 1.6 + k) && Math.hypot(x - SPRING.x, z - SPRING.z) > 4) { if (i % 3) stones.push({ x, y: groundY(x, z) + k * 0.2, z, s: [k * 1.2, k * 0.7, k], r: a }); else if (clearOf(x, z, groundY(x, z) + 2)) bush(x, z, 0.8 + rand() * 0.5); } }
    for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, r = POOL.r + 0.1 + rand() * 0.9, x = POOL.x + Math.sin(a) * r, z = POOL.z + Math.cos(a) * r, k = 0.25 + rand() * 0.4; if (trailD(x, z) > 1.5 + k) stones.push({ x, y: groundY(x, z) + 0.15, z, s: [k * 1.2, k * 0.8, k], r: a }); }
    for (let i = 0; i < 700; i++) { const p = pointAt(loop, rand() * L), off = (rand() < 0.5 ? -1 : 1) * (0.8 + rand() * 3), x = p.x + Math.cos(p.yaw) * off, z = p.z - Math.sin(p.yaw) * off; dry[i % 2].push({ x, y: groundY(x, z) + 0.12, z, s: [0.13 + rand() * 0.07, 0.02, 0.09], r: rand() * 6 }); }      // 지난가을의 참나무 잎
    const eyes = [1, 2, 3].map((i) => SHOTS[i](3).eye); if (amount) PINK.forEach((c, i) => {
      const near = amount < 1 ? 2.3 : 2.8, mat = makeMat(c, { vertexColors: true, flatShading: false, side: THREE.DoubleSide }), own = bloom[i].map((b) => ({ ...b, close: eyes.some((e) => Math.hypot(b.x - e.x, b.z - e.z) < 5) || trailD(b.x, b.z) < near }));
      mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };      // 꽃잎 뒷면도 앞면처럼 밝게
      for (const close of [true, false]) many(azalea(close), mat, own.filter((b) => b.close === close), false);
    }); else PINK.forEach((c, i) => many(new THREE.IcosahedronGeometry(1, 0), makeMat(c), bloom[i], false)); many(new THREE.CylinderGeometry(0.6, 1, 1, 5), makeMat('#7a5a48'), stems, false); many(dodeca(), rock, stones);
    if (amount) {      // 소에서 퍼져 개울로 흘러 나가는 물, 폭포에서 떨어지고 튀는 물방울 (fall 안의 좌표)
      D.water({ flow: { line: STREAM, half: HALF, pool: POOL, fall: { x: fall.position.x + Math.sin(fall.rotation.y) * 0.3, z: fall.position.z + Math.cos(fall.rotation.y) * 0.3 }, rocks: D.wet(stones, edgeOf) }, level: (x, z) => waterY(x, z) + 0.02, shallow: '#74b3b0', deep: '#3f8785' });
      const near = new THREE.Group(); near.scale.setScalar(0.6); fall.add(near); D.drops({ top: [0, FALLS.h / 0.6, -0.75 / 0.6], foot: [0, 0.03, 0.1], wide: [0.9, 1.3], bulge: 0.4, drops: 260, splash: 200, mist: 3 }, near);
    }
    ['#a67c4a', '#8f6a42'].forEach((c, i) => many(new THREE.CylinderGeometry(1, 1, 1, 5), makeMat(c), dry[i], false));
    // 흩날리는 꽃잎: 걷는 사람 둘레에서만
    const drift = [PINK[0], PINK[2]].map((c) => { const im = new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 5), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), 30); im.frustumCulled = false; g.add(im); return { im, list: Array.from({ length: 30 }, () => [rand() * 26, rand() * 26, rand(), 0.05 + rand() * 0.04]) }; }), wrap = (a, c) => c + ((((a - c) % 26) + 26) % 26) - 13;
    // 입구 간판
    const turn = Math.atan2(TRAIL[0][0] - SIGN.x, TRAIL[0][1] - SIGN.z), hy = groundY(SIGN.x, SIGN.z), sign = makeSign('가리산 · 진달래 핀 큰 숨', { w: 7, h: 1.3, bg: '#b8557f' }); sign.position.set(SIGN.x, hy + 2.8, SIGN.z); sign.rotation.y = turn; g.add(sign);
    add(new THREE.CylinderGeometry(0.12, 0.14, 2.9, 6), wood, SIGN.x - Math.sin(turn) * 0.16, hy + 1.3, SIGN.z - Math.cos(turn) * 0.16);
    const flowing = D.done();
    return (dt, time, walk) => {
      flowing(time); flow.offset.y -= dt * 0.2; slow.offset.y += dt * 0.7; quick.offset.y += dt * 1.05; drip.offset.y += dt * 1.3; lakeMap.offset.x += dt * 0.004;
      for (const m of [...clouds, ...shades]) { const { az, d, y, sp } = m.userData, a = az + time * sp; m.position.set(Math.sin(a) * d, y, -26 - Math.cos(a) * d); }
      ripples.forEach((m, i) => { const k = (time * 0.6 + i / 3) % 1; m.scale.set(0.08 + k * 0.5, 1, 0.06 + k * 0.4); m.material.opacity = 0.6 * (1 - k); });
      foam.forEach((m, i) => { const k = (time * 0.35 + i / 4) % 1; m.scale.setScalar(0.7 + k * 2.3); m.material.opacity = 0.55 * (1 - k); });
      mist.forEach((m) => { const k = (m.userData.t + time * 0.09) % 1; m.position.set(Math.sin(m.userData.t * 9) * 0.9, 0.4 + k * 2.4, 0.6 + k); m.scale.setScalar(1.4 + k * 2.6); m.material.opacity = 0.38 * Math.sin(Math.PI * k); });
      petals.forEach((m, i) => { const d = m.userData, a = d.a + time * 0.07; m.position.set(POOL.x + Math.sin(a) * d.r, py + 0.06 + 0.012 * Math.sin(time * 1.6 + i), POOL.z + Math.cos(a) * d.r); m.rotation.y = a * 2; });
      for (const { im, list } of drift) { list.forEach(([x, z, p, s], i) => { const f = (p + time * s) % 1; im.setMatrixAt(i, m4.compose(v.set(wrap(x + Math.sin(time * 0.6 + i) * 0.8, walk.at.x), liftAt(walk.at.x, walk.at.z) + 6 * (1 - f), wrap(z + time * 0.3, walk.at.z)), q.setFromEuler(e3.set(time * 1.2 + i, i, time * 0.8)), sc.setScalar(1))); }); im.instanceMatrix.needsUpdate = true; }
    };
  },
};
