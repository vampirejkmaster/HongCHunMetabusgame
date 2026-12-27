// 🍁 홍천 9경 · 가칠봉 삼봉약수의 땅과 볼거리: 가을 숲, 안개 너머 세 봉우리, 붉은 돌로 두른 약수. 자리와 진행 규칙은 sambong-rules.js, 공통 화면은 nine-zone.js
// 실제 지형이 아니라 삼봉약수의 특징(세 봉우리, 세 구멍, 철분으로 붉어진 돌)만 본뜬 모형이다. 이곳은 늘 가을이다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { makeSign } from './signs.js';
import { LEAF, ROCKS, facets, pick, mean, softDot } from './garyeong.js';
import { SB, TRAIL, STREAM, WATER_Y, HALF, VIEW, REST, SPRING, HOLES, PEAKS, SIGN, STOPS, ITEMS, TREES, SIP, GO, IN, FIZZ, LOOK_EYE, edgeOf, hillOf, groundY, liftAt, trailD, nearCamera, inGap, createWalk, waterAt, peakOf, viewShot, viewEye, lookOf, fizzOf, mirrorOf } from './sambong-rules.js';
import { lengthOf, pointAt } from './nine-walk.js';
import { dress } from './nine-dress.js';

const FLOOR = ['#988650', '#9b8850', '#a08549', '#93884f', '#a07f48'], WOODS = ['#b98650', '#b47a4a', '#bd9256', '#9c8a58', '#a98450', '#8f8457'], RUST = ['#a8583a', '#b4663f', '#94503a'];
function floor(rand) {
  const N = 50, at = (i) => { const v = i / N; return 132 * (0.55 * v + 0.45 * v ** 3); }, rows = [];
  for (let j = -N; j <= N; j++) rows.push(Array.from({ length: N * 2 + 1 }, (_, i) => {
    const x0 = at(i - N) - 4, z0 = at(j) - 4, k = hillOf(x0, z0) > 1 ? 1.4 : 0, x = x0 + (rand() - 0.5) * k, z = z0 + (rand() - 0.5) * k; return [x, groundY(x, z) + (rand() - 0.5) * k * 0.6, z, edgeOf(x, z)];
  }));
  return facets(rows, rand, (p) => { const e = mean(p, 3), ys = p.map((o) => o[1]); return e < 0.2 ? '#54716a' : e < 1.6 ? '#a49a84' : Math.max(...ys) - Math.min(...ys) > 4.5 ? pick(ROCKS, rand) : pick(FLOOR, rand); });
}
const slope = (t) => 0.32 * (1 + Math.cos(Math.PI * t)) + 0.36 * (1 - t);      // 둥그스름한 산의 옆모습. t 0 꼭대기 ~ 1 기슭
// 먼 봉우리: 등성이가 사방으로 뻗고 아래는 단풍 숲, 꼭대기는 바위
function peakGeo({ h, r }, rand, turn) {
  const rows = [];
  for (let j = 0; j <= 14; j++) rows.push(Array.from({ length: 49 }, (_, i) => {
    const a = (i % 48) / 48 * 6.2832, t = j / 14, ridge = 1 + 0.22 * Math.sin(a * 3 + turn) + 0.16 * Math.sin(a * 7 + turn * 2 + t * 2) * t, d = r * t * ridge, y = h * slope(t) + (j && j < 14 ? Math.sin((i % 48) * 12.9 + j * 7.3 + turn) * 1.8 : 0);
    return [Math.sin(a) * d, y, Math.cos(a) * d];
  }));
  return facets(rows, rand, (p) => { const y = mean(p, 1) / h; return y > 0.8 || (y > 0.55 && rand() < 0.4) ? pick(['#9a948a', '#8f8a82', '#a29a8c'], rand) : pick(WOODS, rand); });
}
// 약수에 비친 풍경: 위(먼 쪽)에서 거꾸로 매달린 세 봉우리와 가장자리의 단풍
function mirrorTexture(rand) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.scale(0.25, 0.25); const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#ffe3b4'); g.addColorStop(0.45, '#cfe2e6'); g.addColorStop(1, '#8fb9cb'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  // 작은 그림을 늘려 쓰므로 물에 비친 것처럼 저절로 흐릿해진다
  for (const [px, h, w, near, far] of [[372, 205, 150, '#c79a62', '#ad8760'], [262, 258, 165, '#c28a50', '#a57a54'], [150, 312, 175, '#b87545', '#96684c']]) for (const [side, color] of [[-1, near], [1, far]]) {
    x.fillStyle = color; x.beginPath(); x.moveTo(px - side * 5, 0); for (let k = 0; k <= 16; k++) { const t = 1 - k / 16; x.lineTo(px + side * w * t * (1 + 0.07 * Math.sin(k * 2.3 + px)), h * slope(t)); } x.lineTo(px - side * 5, h - 4); x.fill();
  }
  for (let i = 0; i < 70; i++) { const a = i * 7.5 + rand() * 5, h = 46 + rand() * 46; x.fillStyle = pick(['#6b5a34', '#a5672c', '#c08a35', '#4d5c3e', '#9c4a2c'], rand); x.beginPath(); x.moveTo(a - 11, 0); x.lineTo(a + 11, 0); x.lineTo(a, h); x.fill(); }
  for (let i = 0; i < 260; i++) { const a = rand() * 6.2832, r = 222 + rand() * 50; x.fillStyle = pick(['#c8552b', '#e08a2f', '#d9a63a', '#8f3f28'], rand); x.globalAlpha = 0.8; x.beginPath(); x.ellipse(256 + Math.sin(a) * r, 256 + Math.cos(a) * r, 6 + rand() * 10, 5 + rand() * 6, a, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const SAMBONG = {      // chime: bellAt 에 울리는 소리의 종류 (walk-sound.js) · ownSeason: 달력의 계절과 상관없이 늘 가을
  id: 'sambong', name: '가칠봉 삼봉약수', button: '🍁 홍천 9경 삼봉약수', at: SB, stops: STOPS, items: ITEMS, createWalk, short: { tells: 3, time: '약 1분' }, waterAt, liftAt, ground: groundY,
  yaw: Math.atan2(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]), pitch: 0.14, face: SPRING, music: './assets/music/sambong.mp3', flow: 1.4, bellAt: FIZZ, chime: 'fizz', ownSeason: true,
  shot(w) {
    if (w?.stood?.i === 1) return { k: viewShot(w.stood.t), eye: viewEye(w.stood.t), talk: true };
    return { k: lookOf(w?.act ?? null), eye: LOOK_EYE };
  },
  mood: { sky: '#e3e6df', light: 1.75, hemi: 1.15, sun: '#ffe0b0', fogNear: 30, fogFar: 150, text: '🍁 가을 아침 · 걷히는 안개' }, sunAt: [22, 24, 20],
  mist: { y: -1, thin: 0.3, power: 0.04 },      // 계곡 바닥에 남은 안개 (lights.js)
  lights: { fog: true, rays: true },      // 나무 사이로 드는 아침 햇살 (gfx-rules.js 의 lightsNow)
  act: { label: '💧 약수 한 모금', toast: '💧 톡 쏘는 약수예요. 샘 속을 가만히 들여다보세요' },
  again: '다시 찾아 주셔서 반가워요. 샘은 오늘도 쉬지 않고 솟고 있었습니다.',
  build({ g, rand, add, many, ribbon, flowTexture }) {
    const loop = [...TRAIL, TRAIL[0]], D = dress({ g, many, loop }), { amount } = D;
    const leaf = LEAF.autumn, rock = D.rock('#8b8a80'), moss = D.rock('#77804a'), wood = D.wood(makeMat('#8a6240')), painted = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), free = (x, z, m) => trailD(x, z) > m && nearCamera(x, z) > m * 0.7 && Math.hypot(x - SPRING.x, z - SPRING.z) > 2.6;
    const land = floor(rand), soil = painted(); D.ground(land, soil, '#988850', '#9a7446', (x, y) => (y > 2 ? 0 : Math.min(1, Math.max(0, (y + 0.4) / 0.3)))); add(land, soil, 0, 0, 0, false); ribbon([...loop, loop[1]], 1.05, 0.06, D.path(makeMat('#c0a273')));
    const flow = flowTexture(rand, '#74a9a6'); if (!amount) ribbon(STREAM, HALF + 0.8, WATER_Y, new THREE.MeshStandardMaterial({ map: flow, roughness: 0.18 }));
    // 세 봉우리: 안개에 묻혀 있다가 하나씩 드러난다
    const peaks = PEAKS.map((p, i) => { const mat = painted(); mat.transparent = true; mat.opacity = 0; mat.fog = false; return add(peakGeo(p, rand, i * 2.1 + 0.6), mat, p.x, -4, p.z, false); });
    // 안개: 빈터에 두껍게, 숲길에는 옅게
    const puff = softDot('246,247,242'), fogs = Array.from({ length: 22 }, (_, i) => {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, fog: false })), gap = i < 12, p = pointAt(loop, 12 + i * 9.5), side = i % 2 ? 7 : -7;
      m.userData = gap ? { x: VIEW.x + (i % 4 - 1.5) * 14, y: 5 + (i % 3) * 5, z: VIEW.z - 18 - Math.floor(i / 4) * 13, w: 34, o: 0.6 } : { x: p.x + Math.cos(p.yaw) * side, y: 1.4, z: p.z - Math.sin(p.yaw) * side, w: 13, o: 0.3 };
      m.scale.set(m.userData.w, m.userData.w * (gap ? 0.5 : 0.28), 1); m.renderOrder = 3; g.add(m); return m;
    });
    // 나무: 짙은 전나무, 황금빛 이깔나무, 단풍 든 활엽수
    const trees = TREES.map((t) => ({ ...t, y: groundY(t.x, t.z) - 0.3 })), of = (kind) => trees.filter((t) => t.kind === kind), cones = (list, layers) => list.flatMap((t) => layers.map(([r, h, y]) => ({ x: t.x, y: t.y + y * t.k, z: t.z, s: [r * t.k, h * t.k, r * t.k], r: t.x + y })));
    if (amount) { D.plant(of('fir'), 'pine', ['#3d6046'], '#6a4f3a', [0.95, 1.16]); D.plant(of('larch'), 'pine', ['#d9a23a'], '#6a4f3a', [0.74, 1.18]); D.plant(of('maple'), 'round', [leaf[1], leaf[2], '#c23f28'], '#6a4f3a'); } else {
    many(new THREE.CylinderGeometry(0.55, 1, 1, 6), makeMat('#6a4f3a'), trees.map((t) => ({ x: t.x, y: t.y + 3.4 * t.k, z: t.z, s: [0.27 * t.k, 6.8 * t.k, 0.27 * t.k], r: t.x })));
    many(new THREE.ConeGeometry(1, 1, 7), makeMat('#3d6046'), cones(of('fir'), [[2.2, 3.2, 4.8], [1.75, 3, 6.8], [1.25, 2.8, 8.7], [0.75, 2.4, 10.4]]));
    many(new THREE.ConeGeometry(1, 1, 7), makeMat('#d9a23a'), cones(of('larch'), [[1.7, 2.8, 5.6], [1.4, 2.7, 7.4], [1, 2.6, 9.2], [0.6, 2.4, 11]]));
    const maples = of('maple'); [leaf[1], leaf[2], '#c23f28'].forEach((c, k) => many(new THREE.IcosahedronGeometry(1, 1), makeMat(c), maples.filter((_, i) => i % 3 === k).flatMap((t) => [[0, 6.5, 0, 2.2], [1.3, 5.4, 0.5, 1.5], [-1, 5.7, -0.9, 1.6]].map(([dx, y, dz, r]) => ({ x: t.x + dx * t.k, y: t.y + y * t.k, z: t.z + dz * t.k, s: [r * t.k, r * 0.85 * t.k, r * t.k], r: t.z })))));
    }
    // 개울의 돌, 이끼 바위, 덤불, 길가에 쌓인 낙엽
    const stones = [], mossy = [], ferns = [], fallen = [[], [], []], L = lengthOf(STREAM);
    for (let i = 0; i < 330; i++) { const p = pointAt(STREAM, 20 + rand() * (L - 60)), off = (rand() < 0.5 ? -1 : 1) * (HALF - 0.6 + rand() * 1.9), x = p.x + Math.cos(p.yaw) * off, z = p.z - Math.sin(p.yaw) * off, k = 0.18 + rand() ** 2 * 0.8; if (free(x, z, 1.4 + k)) stones.push({ x, y: groundY(x, z) + k * 0.2, z, s: [k * (0.8 + rand() * 0.5), k * 0.7, k], r: rand() * 6 }); }
    for (let i = 0; i < 520; i++) { const a = rand() * 6.283, r = 56 * Math.sqrt(rand()), x = Math.sin(a) * r - 8, z = Math.cos(a) * r - 2, k = 0.35 + rand() * 0.8; if (edgeOf(x, z) < 2 || !free(x, z, 1.5 + k)) continue; const o = { x, z, r: rand() * 6 }; if (i % 5 === 0) mossy.push({ ...o, y: groundY(x, z) + k * 0.2, s: [k, k * 0.7, k * 1.1] }); else ferns.push({ ...o, y: groundY(x, z) + 0.2, s: [0.34, 0.5, 0.34] }); }
    for (let i = 0; i < 900; i++) { const p = pointAt(loop, rand() * lengthOf(loop)), off = (rand() < 0.5 ? -1 : 1) * (0.7 + rand() * 3.4), x = p.x + Math.cos(p.yaw) * off, z = p.z - Math.sin(p.yaw) * off; if (edgeOf(x, z) > 2.2) fallen[i % 3].push({ x, y: 0.09, z, s: [0.13 + rand() * 0.08, 0.02, 0.1], r: rand() * 6 }); }
    many(D.stone(), rock, stones); many(D.stone(3), moss, mossy); if (amount) D.water({ flow: { line: STREAM, half: HALF, rocks: D.wet(stones, edgeOf) }, y: WATER_Y + 0.02, shallow: '#74a9a6', deep: '#3f7f7c' }); many(new THREE.ConeGeometry(1, 1, 5), makeMat('#a58a45'), ferns, false);
    ['#d08a35', '#bd5530', '#dcae48'].forEach((c, i) => many(new THREE.CylinderGeometry(1, 1, 1, 5), makeMat(c), fallen[i], false));
    // 약수터: 붉게 물든 돌로 두른 샘, 바닥의 세 구멍
    const { x: sx, z: sz, r: sr, y: sy } = SPRING, red = [[], [], []], disc = (r, y, mat, x = sx, z = sz) => add(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), mat, x, y, z, false);
    for (let ring = 0; ring < 3; ring++) for (let i = 0, n = 15 + ring * 5; i < n; i++) { const a = (i + ring * 0.5) / n * 6.2832, d = sr + 0.12 + ring * 0.42, k = 0.3 + rand() * 0.1; red[i % 3].push({ x: sx + Math.sin(a) * d, y: 0.19 - ring * 0.07, z: sz + Math.cos(a) * d, s: [k, 0.17 + rand() * 0.05, k * 0.85], r: a }); }
    red.forEach((list, i) => many(D.stone(), D.rock(RUST[i]), list));
    disc(sr + 0.1, 0.1, makeMat('#8a5138')); for (const h of HOLES) { disc(0.2, 0.11, makeMat('#b0744c'), h.x, h.z); disc(0.12, 0.12, makeMat('#2b1c18'), h.x, h.z); }
    const pebbles = []; for (let i = 0; i < 46; i++) { const a = rand() * 6.283, r = 0.25 + rand() * 0.9, x = sx + Math.sin(a) * r, z = sz + Math.cos(a) * r, k = 0.04 + rand() * 0.06; if (HOLES.every((h) => Math.hypot(h.x - x, h.z - z) > 0.2)) pebbles.push({ x, y: 0.12, z, s: [k, k * 0.6, k], r: a }); } many(D.stone(), D.rock('#c98a5c'), pebbles, false);
    disc(sr + 0.05, sy, new THREE.MeshStandardMaterial({ color: '#9fcfcb', transparent: true, opacity: 0.3, roughness: 0.08, depthWrite: false })).renderOrder = 1;
    const mirror = disc(sr + 0.05, sy + 0.004, new THREE.MeshBasicMaterial({ map: mirrorTexture(rand), transparent: true, opacity: 0, depthWrite: false })); mirror.renderOrder = 2;
    // 거품과 물결
    const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: '#f6fffd', transparent: true, opacity: 0.5, depthWrite: false }), 90), seeds = Array.from({ length: 90 }, (_, i) => ({ h: HOLES[i % 3], late: (i % 3) * 0.7, p: rand(), a: rand() * 6.283, d: 0.03 + rand() * 0.16, k: 0.01 + rand() ** 2 * 0.024, f: 0.5 + rand() * 0.4, need: i / 90 }));
    bubbles.frustumCulled = false; bubbles.renderOrder = 3; g.add(bubbles);
    const rings = HOLES.flatMap((h) => [0, 0.5].map((p) => { const m = add(new THREE.RingGeometry(0.95, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }), h.x, sy + 0.008, h.z, false); m.userData.p = p + h.x; m.renderOrder = 3; return m; }));
    const float = [[-0.72, 0.62, '#d2502c'], [0.82, -0.42, '#e2a138'], [0.6, 0.78, '#c23f28']].map(([x, z, c]) => { const m = add(new THREE.CircleGeometry(0.1, 5).rotateX(-Math.PI / 2), makeMat(c), sx + x, sy + 0.012, sz + z, false); m.scale.z = 0.7; m.renderOrder = 4; return m; });
    // 표주박
    const gourd = new THREE.Group(), shell = add(new THREE.SphereGeometry(0.17, 12, 8, 0, 6.2832, Math.PI / 2, Math.PI / 2), makeMat('#d9b26a'), 0, 0, 0), grip = add(new THREE.CylinderGeometry(0.025, 0.035, 0.34, 6).rotateZ(Math.PI / 2), makeMat('#d9b26a'), -0.3, -0.02, 0); shell.material.side = THREE.DoubleSide; gourd.add(shell, grip); g.add(gourd);
    const ux = (sx - REST.x) / Math.hypot(sx - REST.x, sz - REST.z), uz = (sz - REST.z) / Math.hypot(sx - REST.x, sz - REST.z), hold = new THREE.Vector3(sx - ux * 1.5, 0.72, sz - uz * 1.5), dip = new THREE.Vector3(sx - ux * 0.8, sy + 0.04, sz - uz * 0.8), lips = new THREE.Vector3(REST.x + ux * 0.55, 1.05, REST.z + uz * 0.55), ease = (a, b, t) => THREE.MathUtils.smoothstep(t, a, b);
    gourd.rotation.y = Math.atan2(-uz, ux);
    // 흩날리는 낙엽: 걷는 사람 둘레에서만
    const drift = ['#d9a23a', '#cf5a2c'].map((c) => { const im = new THREE.InstancedMesh(new THREE.CircleGeometry(0.09, 5), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), 34); im.frustumCulled = false; g.add(im); return { im, list: Array.from({ length: 34 }, () => [rand() * 28, rand() * 28, rand(), 0.07 + rand() * 0.05]) }; }), wrap = (a, c) => c + ((((a - c) % 28) + 28) % 28) - 14;
    // 입구 간판
    const turn = Math.atan2(TRAIL[0][0] - SIGN.x, TRAIL[0][1] - SIGN.z), sign = makeSign('삼봉약수 · 세 봉우리의 샘', { w: 7, h: 1.3, bg: '#8a4a2c' }); sign.position.set(SIGN.x, 2.8, SIGN.z); sign.rotation.y = turn; g.add(sign);
    add(new THREE.CylinderGeometry(0.12, 0.14, 2.9, 6), wood, SIGN.x - Math.sin(turn) * 0.16, 1.3, SIGN.z - Math.cos(turn) * 0.16);
    let seen = 0; const flowing = D.done();
    return (dt, time, walk) => {
      flowing(time); flow.offset.y -= dt * 0.18;
      seen = walk.stood?.i === 1 ? walk.stood.t : walk.read.has(2) ? (seen ? 9 : 0) : 0;      // 숲이 열리는 자리에 선 뒤로 안개가 걷힌다
      peaks.forEach((m, i) => { const k = peakOf(i, seen); m.visible = k > 0; m.material.opacity = k; });
      const clear = ease(0, 3.6, seen); fogs.forEach((m, i) => { const d = m.userData; m.position.set(d.x + Math.sin(time * 0.12 + i) * 2.2, d.y, d.z); m.material.opacity = d.o * (1 - (i < 12 ? 1 : 0.7) * clear); m.visible = m.material.opacity > 0.01; });
      const t = walk.act, fizz = fizzOf(t), still = mirrorOf(t);
      mirror.material.opacity = 0.8 * still; mirror.visible = still > 0; mirror.rotation.y = 0.012 * Math.sin(time * 0.9);
      seeds.forEach((b, i) => { const p = (b.p + time * b.f) % 1, on = b.need < fizz && !(t > 2.9 && t < 3.2 + b.late) ? 1 : 0, w = b.d * (0.4 + p); bubbles.setMatrixAt(i, m4.compose(v.set(b.h.x + Math.sin(b.a + p * 3) * w, 0.13 + (sy - 0.12) * p, b.h.z + Math.cos(b.a + p * 3) * w), q.identity(), sc.setScalar(on * b.k * (0.5 + p)))); }); bubbles.instanceMatrix.needsUpdate = true;
      rings.forEach((m) => { const p = (time * 0.45 + m.userData.p) % 1; m.scale.setScalar(0.06 + p * 0.3); m.material.opacity = 0.5 * fizz * (1 - p); });
      float.forEach((m, i) => { m.rotation.y = i + time * 0.08; m.position.y = sy + 0.012 + 0.004 * Math.sin(time * 1.4 + i); });
      const a = t ?? 0, up = ease(SIP + 0.1, GO, a) * (1 - ease(IN, IN + 0.6, a)), down = ease(1, SIP, a) * (1 - ease(IN, IN + 0.6, a));
      gourd.position.lerpVectors(hold, dip, down).lerp(lips, up); gourd.rotation.z = 0.35 * up;
      for (const { im, list } of drift) { list.forEach(([x, z, p, s], i) => { const f = (p + time * s) % 1; im.setMatrixAt(i, m4.compose(v.set(wrap(x + Math.sin(time * 0.7 + i) * 0.7, walk.at.x), 7.5 * (1 - f), wrap(z + time * 0.25, walk.at.z)), q.setFromEuler(e3.set(time * 1.3 + i, i, time * 0.9)), sc.setScalar(1)));  }); im.instanceMatrix.needsUpdate = true; }
    };
  },
};
