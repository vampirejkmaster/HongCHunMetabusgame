// 🌌 홍천 9경 · 살둔계곡의 땅과 볼거리: 산에 둘러싸인 밤 골짜기, 두 물이 만나는 곳, 평상에 누워 보는 하늘. 자리와 진행 규칙은 saldun-rules.js, 공통 화면은 nine-zone.js
// 실제 지형이 아니라 살둔계곡의 특징(두 물줄기, 둘러선 산)만 본뜬 모형이다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { makeSign } from './signs.js';
import { SD, TRAIL, WEST, EAST, WATER_Y, EAST_HALF, MEET, BRIDGE, SIGN, REST, FACE, DECK, EYE, STOPS, ITEMS, TREES, SKY_FROM, SKY_TO, westHalf, edgeOf, hillOf, groundY, nearCamera, createWalk, waterAt, gazeOf, lyingAt } from './saldun-rules.js';
import { nearestOn, lengthOf, pointAt } from './nine-walk.js';
import { dress } from './nine-dress.js';
import { makeFlow, joinFlow } from './water-rules.js';

const LEAF = { spring: ['#3f6b4c', '#7fa566', '#5b8a52'], summer: ['#2f5a40', '#4f8246', '#3f7348'], autumn: ['#43634a', '#b0733a', '#9c4a34'], winter: ['#43604f', '#7d7868', '#6a766a'] };
const GRASS = { spring: '#6f9458', summer: '#5b8248', autumn: '#8a7d50', winter: '#8c8f7f' };
const HILL = ['#3f5f4c', '#456652', '#3a5747'];
const TILT = 1.27, FAR = 190, NEARER = 0.6;            // 누워서 볼 때 고개를 든 각도, 하늘 그림까지의 거리, 카메라가 그리는 끝(300) 안에 다 들어오게 줄이는 배율

// 골짜기 땅: 가운데는 촘촘하고 산 쪽은 성긴 그물
function valley(season, rand) {
  const at = (i) => { const v = i / 47; return 128 * (0.5 * v + 0.5 * v ** 3); }, N = 47, n = N * 2 + 1, pos = [], col = [], color = new THREE.Color(), grass = GRASS[season] ?? GRASS.summer, P = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = at(i - N), z = at(j - N), h = hillOf(x, z), k = h > 1 ? 1.6 : 0, px = x + (rand() - 0.5) * k, pz = z + (rand() - 0.5) * k;
    P.push([px, groundY(px, pz) + (rand() - 0.5) * k, pz, edgeOf(px, pz), h]);
  }
  const tri = (...p) => {
    const e = (p[0][3] + p[1][3] + p[2][3]) / 3, h = (p[0][4] + p[1][4] + p[2][4]) / 3;
    color.set(e < 0.2 ? '#3f5f66' : e < 1.7 ? '#8e8b80' : h > 1.5 ? HILL[Math.floor(rand() * 3)] : grass).offsetHSL(0, 0, (rand() - 0.5) * 0.03);
    for (const o of p) { pos.push(o[0], o[1], o[2]); col.push(color.r, color.g, color.b); }
  };
  for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) {
    const a = P[(j - 1) * n + i - 1], b = P[(j - 1) * n + i], c = P[j * n + i - 1], d = P[j * n + i];
    if ((i + j) % 2) { tri(a, c, b); tri(b, c, d); } else { tri(a, c, d); tri(a, d, b); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  return geo;
}

// 별 점들. list: { p: [x, y, z], size, born 켜지는 때(0~1) }. show 가 born 을 지나면 하나씩 켜진다
function starPoints(list) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((s) => s.p), 3));
  geo.setAttribute('info', new THREE.Float32BufferAttribute(list.flatMap((s, i) => [s.size, s.born, (i * 2.399) % 6.283]), 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, show: { value: 1 }, dim: { value: 1 }, px: { value: 1 } },
    vertexShader: `attribute vec3 info; uniform float time, show, dim, px; varying float a; varying vec3 tone;
void main(){ float on = smoothstep(info.y, info.y + .06, show); a = dim * on * (.8 + .2 * sin(time * (1. + fract(info.z * 7.)) + info.z)); tone = mix(vec3(.74, .85, 1.), vec3(1., .93, .8), fract(info.z * 3.7));
  gl_PointSize = info.x * px * (1. + 1.2 * on * (1. - smoothstep(info.y + .06, info.y + .2, show))); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying float a; varying vec3 tone; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(tone, a * (smoothstep(1., .1, r) * .55 + smoothstep(.5, .15, r)));
#include <colorspace_fragment>
}`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 2;
  pts.onBeforeRender = (r) => { mat.uniforms.px.value = r.getPixelRatio(); };
  return pts;
}
// 은하수: 가장자리가 흐린 빛의 띠와 가운데 어두운 틈, 그 안의 잔별
function milkyTexture(rand) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
  const mid = (u) => 128 + 16 * Math.sin(u * 5) + 8 * Math.sin(u * 13 + 1), gauss = () => (rand() + rand() + rand() + rand() - 2) / 2;
  const puff = (px, py, r, rgb, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };
  for (let i = 0; i < 420; i++) { const u = rand(), r = 18 + rand() * 34; puff(u * 1024, mid(u) + gauss() * 62, r, rand() < 0.25 ? '214,176,190' : '158,182,232', 0.05 + rand() * 0.05); }
  for (let i = 0; i < 90; i++) { const u = rand(); puff(u * 1024, mid(u) + gauss() * 14, 10 + rand() * 16, '255,236,214', 0.1); }
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 70; i++) { const u = rand(); puff(u * 1024, mid(u) + 10 + gauss() * 18, 8 + rand() * 16, '0,0,0', 0.22); }
  x.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 1500; i++) { const u = rand(); x.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.6})`; const s = rand() < 0.08 ? 2 : 1; x.fillRect(u * 1024, mid(u) + gauss() * 74, s, s); }
  x.globalCompositeOperation = 'destination-in'; const ends = x.createLinearGradient(0, 0, 1024, 0); [[0, 0], [0.25, 1], [0.75, 1], [1, 0]].forEach(([p, a]) => ends.addColorStop(p, `rgba(0,0,0,${a})`)); x.fillStyle = ends; x.fillRect(0, 0, 1024, 256);      // 눕고 일어날 때 띠의 끝이 잘려 보이지 않게
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 별자리 [가운데, 크기, 별 자리, 이을 순서, 켜지는 때(0~1)]. 모양은 실제 별자리를 본떴고 놓인 자리는 화면에 맞춰 지어냈다
const SIGNS = [
  { c: [-22, 48], k: 1, on: 0.12, stars: [[-24, 9], [-13, 12], [-5, 7], [4, 3], [6, -8], [22, -9], [23, 4]], path: [0, 1, 2, 3, 4, 5, 6, 3] },          // 북두칠성
  { c: [6, -2], k: 1, on: 0.36, stars: [[0, 26], [0, 8], [0, -10], [2, -30], [-19, 0], [19, 2], [-31, -9], [30, -8]], path: [0, 1, 2, 3], more: [6, 4, 1, 5, 7] },      // 백조자리
  { c: [24, -62], k: 1, on: 0.6, stars: [[-22, 8], [-11, -6], [0, 4], [11, -8], [21, 7]], path: [0, 1, 2, 3, 4] },                                           // 카시오페이아
];

export const SALDUN = {      // face: 앉아서 바라볼 쪽 · pose(act): 앉는 자세 · shot(walk): 특별한 화면 { k 옮겨 간 정도, eye 눈의 자리와 방향, sky: 하늘만 보는 장면 }
  id: 'saldun', name: '살둔계곡', button: '🌌 홍천 9경 살둔계곡', at: SD, stops: STOPS, items: ITEMS, createWalk, short: { tells: 4, time: '약 1분' }, waterAt, ground: groundY,
  yaw: Math.atan2(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]), pitch: 0.13, face: { x: REST.x + Math.sin(FACE) * 9, z: REST.z + Math.cos(FACE) * 9 }, music: './assets/music/saldun.mp3', flow: 1.4,
  pose: (act) => (lyingAt(act) ? 'lie' : 'chair'), shot: (w) => (w?.act == null ? null : { k: gazeOf(w.act), eye: { ...EYE, yaw: FACE, pitch: TILT, fov: 70 }, sky: true }),
  mood: { sky: '#1b2a49', light: 0.62, hemi: 0.72, sun: '#b9cdf5', fogNear: 50, fogFar: 210, text: '🌌 밤 · 별과 물소리' },
  lights: { fog: false, rays: false, motes: true },      // 별밤의 반딧불 (gfx-rules.js 의 lightsNow)
  act: { label: '🌌 평상에 눕기', toast: '🌌 평상에 누워 밤하늘을 올려다봐요' },
  again: '다시 걸어 주셔서 반가워요. 살둔의 별은 오늘도 제자리에서 기다렸습니다.',
  liftAt: (x, z) => 0.16 * Math.min(1, Math.max(0, (BRIDGE.len / 2 + 0.3 - Math.hypot(x - BRIDGE.x, z - BRIDGE.z)) / 0.5)),
  build({ g, season, rand, add, many, ribbon, flowTexture }) {
    const loop = [...TRAIL, TRAIL[0]], D = dress({ g, many, loop }), { amount } = D;
    const leaf = LEAF[season] ?? LEAF.summer, rock = D.rock('#7f858c'), darkRock = D.rock('#666d75'), dark = makeMat('#666d75'), wood = D.wood(makeMat('#8a6240')), pale = D.rock('#a9a99f'), glow = new THREE.MeshBasicMaterial({ color: '#ffd58a' });
    const open = (x, z) => nearestOn(loop, x, z).d > 1.9 && nearCamera(x, z) > 2 && Math.hypot(x - DECK.x, z - DECK.z) > 3;
    const land = valley(season, rand), soil = D.painted(); D.ground(land, soil, GRASS[season] ?? GRASS.summer, '#6f6a50', (x, y) => (y > 1.5 ? 0 : Math.min(1, Math.max(0, (y + 0.25) / 0.2)))); add(land, soil, 0, 0, 0);
    // 산책로: 물을 건너는 자리에서는 끊는다
    const path = D.path(makeMat('#b9a884')); let run = [];
    const lay = () => { if (run.length > 1) ribbon(run, 1.1, 0.06, path); run = []; };
    for (const p of loop) { if (edgeOf(...p) > 1.4) run.push(p); else lay(); } lay();
    // 두 물줄기: 서쪽 갈래가 큰 물로 이어지고 동쪽 갈래가 그 밑으로 스며든다
    const flow = flowTexture(rand, '#4f86a8'), water = () => new THREE.MeshStandardMaterial({ map: flow, roughness: 0.16, metalness: 0.1 });
    if (!amount) { ribbon(WEST, ([, z]) => westHalf(z) + 1, WATER_Y + 0.02, water()); ribbon(EAST, EAST_HALF + 1, WATER_Y, water()); }
    // 물가 자갈돌과 큰 바위
    const stones = [], big = [];
    for (let i = 0; i < 420; i++) {
      const line = rand() < 0.6 ? WEST : EAST, half = line === WEST ? null : EAST_HALF, p = pointAt(line, 40 + rand() * (lengthOf(line) - 60)), side = rand() < 0.5 ? -1 : 1, off = side * ((half ?? westHalf(p.z)) - 0.7 + rand() * 2.2);
      const x = p.x + Math.cos(p.yaw) * off, z = p.z - Math.sin(p.yaw) * off, large = i % 14 === 0, k = large ? 0.8 + rand() * 0.8 : 0.18 + rand() ** 2 * 0.7;
      if (Math.hypot(x, z) < 62 && edgeOf(x, z) > -0.9 && nearestOn(loop, x, z).d > 1.2 + k && nearCamera(x, z) > 1 + k) (large ? big : stones).push({ x, y: groundY(x, z) + k * 0.22, z, s: [k * (0.8 + rand() * 0.5), k * 0.7, k], r: rand() * 6 });
    }
    many(D.stone(), rock, stones); many(D.stone(4), darkRock, big);
    // 징검다리: 두 갈래를 건너는 북쪽
    const steps = []; let gap = 0;
    loop.forEach((p, i) => { if (!i || p[1] > -30) return; gap += Math.hypot(p[0] - loop[i - 1][0], p[1] - loop[i - 1][1]); if (edgeOf(...p) < 1.3 && gap > 0.95) { gap = 0; steps.push({ x: p[0], y: -0.76, z: p[1], s: [0.6, 1.6, 0.54], r: rand() * 3 }); } });
    many(D.carve(new THREE.CylinderGeometry(1, 1.15, 1, 8), undefined, 1, 1.4), pale, steps);
    if (amount) {      // 두 물이 만나 하나로 흐른다
      const rocks = D.wet([...stones, ...big, ...steps], edgeOf), west = { line: WEST, half: (_, z) => westHalf(z), rocks }, east = { line: EAST, half: EAST_HALF, rocks };
      D.water({ flow: { lines: [WEST, EAST], wide: 3.3, at: joinFlow(makeFlow(west), makeFlow(east)) }, y: WATER_Y + 0.02, speed: 0.9, shallow: '#5b93b3', deep: '#2f5f82' });
    }
    // 나무다리
    const br = new THREE.Group(); br.position.set(BRIDGE.x, 0, BRIDGE.z); br.rotation.y = BRIDGE.yaw; g.add(br);
    const part = (to, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); }, L = BRIDGE.len, n = Math.round(L / 0.68);
    for (let i = 0; i < n; i++) part(br, 2.6, 0.12, 0.6, 0, 0.1, (i + 0.5) * L / n - L / 2);
    for (const x of [-1.3, 1.3]) { part(br, 0.1, 0.1, L, x, 0.85, 0); for (const k of [-0.48, -0.16, 0.16, 0.48]) part(br, 0.14, 1.8, 0.14, x, 0, k * L); }
    // 평상: 길가에 놓인 넓은 나무 마루
    const deck = new THREE.Group(); deck.position.set(DECK.x, 0, DECK.z); deck.rotation.y = DECK.yaw; g.add(deck);
    for (let i = 0; i < 9; i++) part(deck, DECK.w / 9 - 0.03, 0.08, DECK.d, (i - 4) * DECK.w / 9, DECK.h - 0.04, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) part(deck, 0.16, DECK.h, 0.16, x * (DECK.w / 2 - 0.2), DECK.h / 2 - 0.04, z * (DECK.d / 2 - 0.2));
    for (const z of [-1.2, 1.2]) part(deck, DECK.w, 0.1, 0.1, 0, DECK.h - 0.13, z);
    // 길가의 낮은 등불: 불빛은 바닥에 번진 동그라미로만 그려 가볍게
    const lamps = [], len = lengthOf(loop);
    for (let s = 8; s < len - 4; s += 15.5) { const p = pointAt(loop, s), k = lamps.length % 2 ? 1.75 : -1.75, x = p.x + Math.cos(p.yaw) * k, z = p.z - Math.sin(p.yaw) * k; if (edgeOf(x, z) > 1.6 && Math.hypot(x - DECK.x, z - DECK.z) > 3) lamps.push({ x, z }); }
    lamps.push({ x: DECK.x + Math.cos(DECK.yaw) * 2.3, z: DECK.z - Math.sin(DECK.yaw) * 2.3 });
    many(new THREE.CylinderGeometry(1, 1.2, 1, 6), dark, lamps.map((o) => ({ x: o.x, y: 0.25, z: o.z, s: [0.09, 0.5, 0.09] })));
    many(new THREE.SphereGeometry(1, 8, 6), glow, lamps.map((o) => ({ x: o.x, y: 0.62, z: o.z, s: [0.15, 0.18, 0.15] })), false);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d'), gr = x2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,100,.75)'); gr.addColorStop(0.4, 'rgba(255,170,80,.28)'); gr.addColorStop(1, 'rgba(255,160,70,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
    many(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), lamps.map((o) => ({ x: o.x, y: 0.09, z: o.z, s: [2.9, 1, 2.9] })), false);
    // 나무
    const trees = TREES.map((t) => ({ ...t, y: groundY(t.x, t.z) - 0.25 })), pines = trees.filter((t) => t.pine), rounds = trees.filter((t) => !t.pine);
    if (amount) { D.plant(pines, 'pine', [leaf[0]], '#5a4636', [0.7, 0.64]); D.plant(rounds, 'round', [leaf[1], leaf[2]], '#5a4636', [0.66, 0.62]); } else {
    many(new THREE.CylinderGeometry(0.7, 1, 1, 6), makeMat('#5a4636'), trees.map((t) => ({ x: t.x, y: t.y + 1.1 * t.k, z: t.z, s: [0.24 * t.k, 2.4 * t.k, 0.24 * t.k] })));
    many(new THREE.ConeGeometry(1, 1, 7), makeMat(leaf[0]), pines.flatMap((t) => [[1.7, 2.4, 2.6], [1.3, 2.1, 3.9], [0.85, 1.8, 5.1]].map(([r, h, y]) => ({ x: t.x, y: t.y + y * t.k, z: t.z, s: [r * t.k, h * t.k, r * t.k], r: t.x }))));
    [1, 2].forEach((k) => many(new THREE.IcosahedronGeometry(1, 1), makeMat(leaf[k]), rounds.filter((_, i) => i % 2 === k - 1).map((t) => ({ x: t.x, y: t.y + 3.4 * t.k, z: t.z, s: [1.8 * t.k, 1.8 * t.k, 1.8 * t.k], r: t.z }))));
    }
    // 풀, 물가 갈대, 평상 지나 철쭉
    const ferns = [], reeds = [], bush = [];
    for (let i = 0; i < 320; i++) { const a = rand() * 6.283, r = 46 * Math.sqrt(rand()), x = Math.sin(a) * r, z = Math.cos(a) * r - 3; if (edgeOf(x, z) > 1.8 && open(x, z)) ferns.push({ x, y: 0.2, z, s: [0.3, 0.45 + rand() * 0.2, 0.3], r: rand() * 3 }); }
    for (let i = 0; i < 160; i++) { const p = pointAt(i % 2 ? WEST : EAST, 90 + rand() * 60), x = p.x + (rand() - 0.5) * 9, z = p.z + (rand() - 0.5) * 9, e = edgeOf(x, z), h = 0.8 + rand() * 0.7; if (e > 0.1 && e < 1.5 && nearestOn(loop, x, z).d > 1.4 && nearCamera(x, z) > 2.5) reeds.push({ x, y: groundY(x, z) + h / 2 - 0.05, z, s: [0.05, h, 0.05], r: 0 }); }
    for (let i = 0; i < 40; i++) { const x = ITEMS[2].x + 1.6 + rand() * 4, z = ITEMS[2].z + (rand() - 0.5) * 12, k = 0.35 + rand() * 0.35; if (open(x, z)) bush.push({ x, y: k * 0.7, z, s: [k, k * 0.85, k], r: rand() * 3 }); }
    many(new THREE.ConeGeometry(1, 1, 5), makeMat('#57784a'), ferns, false); many(new THREE.CylinderGeometry(0.4, 1, 1, 4), makeMat('#8c9060'), reeds, false);
    many(new THREE.IcosahedronGeometry(1, 0), makeMat(season === 'spring' ? '#d97fa6' : leaf[2]), bush, false);
    // 입구 간판
    const face = Math.atan2(TRAIL[0][0] - SIGN.x, TRAIL[0][1] - SIGN.z), sign = makeSign('살둔계곡 · 두 물이 만나는 쉼터', { w: 7, h: 1.3, bg: '#2c3f6b' }); sign.position.set(SIGN.x, 2.8, SIGN.z); sign.rotation.y = face; g.add(sign);
    add(new THREE.CylinderGeometry(0.12, 0.14, 2.9, 6), wood, SIGN.x - Math.sin(face) * 0.16, 1.3, SIGN.z - Math.cos(face) * 0.16);

    // 걷는 동안의 별과 달 (땅에 가까운 하늘까지 둥글게)
    const dome = starPoints(Array.from({ length: 900 }, () => { const a = rand() * 6.283, y = 0.08 + 0.92 * rand(), r = Math.sqrt(1 - y * y); return { p: [Math.sin(a) * r * 215, y * 215, Math.cos(a) * r * 215], size: 1.6 + 2.6 * rand() ** 3, born: -1 }; }));
    g.add(dome);
    // 누워서 보는 하늘: 시선 끝에 매단 큰 그림. 별이 하나씩 켜지고 은하수와 별자리가 함께 천천히 흘러간다
    const vault = new THREE.Group(), drift = new THREE.Group(), eye = new THREE.Vector3(EYE.x, EYE.y, EYE.z), look = new THREE.Vector3(Math.sin(FACE) * Math.cos(TILT), Math.sin(TILT), Math.cos(FACE) * Math.cos(TILT));
    vault.position.copy(eye).addScaledVector(look, FAR * NEARER); vault.scale.setScalar(NEARER); vault.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, vault.position, new THREE.Vector3(0, 1, 0))); vault.add(drift); vault.visible = false; g.add(vault);
    const field = Array.from({ length: 1100 }, () => ({ p: [(rand() - 0.5) * 620, (rand() - 0.5) * 420, 0], size: 1.5 + 3.4 * rand() ** 4, born: rand() * 0.55 }));
    const lines = SIGNS.map((o) => {
      const at = ([x, y]) => [o.c[0] + x * o.k, o.c[1] + y * o.k, 0.5]; o.stars.forEach((p, i) => field.push({ p: at(p), size: 7.5, born: o.on + i * 0.02 }));
      const seg = [o.path, o.more ?? []].flatMap((l) => l.slice(1).flatMap((b, i) => [...at(o.stars[l[i]]), ...at(o.stars[b])]));
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
      const m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#a9c6ff', transparent: true, opacity: 0, depthWrite: false, fog: false })); m.renderOrder = 2; m.frustumCulled = false; drift.add(m); return m;
    });
    const stars = starPoints(field); drift.add(stars);
    const milky = new THREE.Mesh(new THREE.PlaneGeometry(760, 165), new THREE.MeshBasicMaterial({ map: milkyTexture(rand), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); milky.rotation.z = 0.95; milky.position.z = -0.5; milky.renderOrder = 1; drift.add(milky);
    const flowing = D.done();
    return (dt, time, walk) => {
      flowing(time); flow.offset.y -= dt * 0.16;
      const t = walk.act, k = walk.resting ? gazeOf(t) : 0, p = t === null ? 0 : Math.min(1, Math.max(0, (t - 1) / (SKY_TO + 0.8)));
      dome.material.uniforms.time.value = stars.material.uniforms.time.value = time;
      dome.material.uniforms.dim.value = 1 - k; vault.visible = k > 0;
      if (!vault.visible) return;
      drift.position.set(-14 + 28 * p, 58 - 116 * p, 0); drift.rotation.z = 0.08 - 0.16 * p;
      stars.material.uniforms.show.value = p * 1.25; stars.material.uniforms.dim.value = k; milky.material.opacity = 0.95 * k * Math.min(1, p * 4);
      lines.forEach((m, i) => { m.material.opacity = 0.55 * k * Math.min(1, Math.max(0, (p * 1.25 - SIGNS[i].on - 0.12) * 5)); });
    };
  },
};
