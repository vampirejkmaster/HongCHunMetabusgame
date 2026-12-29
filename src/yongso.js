// 🏞️ 홍천 9경 · 용소계곡의 땅과 볼거리: 양쪽 바위벽 사이로 여울과 소가 이어지는 골짜기. 자리와 진행 규칙은 yongso-rules.js, 공통 화면은 nine-zone.js
// 실제 지형이 아니라 용소계곡의 특징(여울, 소, 너래바위, 옛 절터의 석탑)만 본뜬 모형이다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { makeSign } from './signs.js';
import { YS, TRAIL, RIVER, BRIDGE, GORGE_Z, LOOK_AT, LOOK_EYE, lookUp, TOWER_AT, TOWER_EYE, towerShot, SIGN, RAPID, FALLS, REST, FEET, TOWER, STOPS, ITEMS, TREES, WATER_DROP, riverX, halfOf, baseOf, wallOf, edgeOf, pathY, groundY, nearCamera, createWalk, waterAt } from './yongso-rules.js';
import { nearestOn, pointAt } from './nine-walk.js';
import { dress } from './nine-dress.js';
import { cliffGrain } from './rock-rules.js';

const LEAF = { spring: ['#4f8452', '#a3cb78', '#6fa35c'], summer: ['#356644', '#5f9a4c', '#4a8450'], autumn: ['#4f7348', '#d3862f', '#c2532f'], winter: ['#4d6a58', '#948d79', '#7c8979'] };
const GRASS = { spring: '#86aa62', summer: '#6b9452', autumn: '#a3925a', winter: '#a2a48f' };
const ROCK = ['#8c8e88', '#7d807a', '#999588', '#86887f'];
const nearBridge = (x, z) => Math.min(1, Math.max(0, (BRIDGE.len / 2 + 0.3 - Math.hypot(x - BRIDGE.x, z - BRIDGE.z)) / 0.5));

// 골짜기 땅: 물길을 따라 굽는 그물. 면마다 색을 달리 칠해 바위벽·풀·자갈·물바닥을 나눈다
function gorge(season, rand) {
  const out = [0.8, 1.6, 3.6, 6, 8.5], wall = [-0.6, 0, 1.2, 2.5, 4.5, 5.8, 7, 11, 18, 30, 50], rows = [], color = new THREE.Color(), grass = GRASS[season] ?? GRASS.summer;
  for (let z = -112; z <= 112; z += 2) {
    const side = (k) => [...out, ...wall.map((t) => wallOf(z) + t)].map((e) => {
      const t = e - wallOf(z), rough = t > 0 ? Math.min(1.5, t) : 0, x = riverX(z) + k * (halfOf(z) + e + (rand() - 0.5) * rough);
      return [x, groundY(riverX(z) + k * (halfOf(z) + e), z) + (rand() - 0.5) * rough * 1.3, z + (rand() - 0.5) * rough * 0.9, e, t];
    });
    const bed = [-1, -0.5, 0, 0.5, 1].map((k) => { const x = riverX(z) + k * halfOf(z); return [x, groundY(x, z), z, k ? Math.abs(k) - 1 : -1, -99]; });
    rows.push([...side(-1).reverse(), ...bed, ...side(1)]);
  }
  const pos = [], col = [];
  const tri = (...p) => {
    const e = (p[0][3] + p[1][3] + p[2][3]) / 3, t = (p[0][4] + p[1][4] + p[2][4]) / 3, ys = p.map((o) => o[1]), steep = Math.max(...ys) - Math.min(...ys) > 1.5;
    color.set(e < 0.4 ? '#5f8580' : e < 1.7 ? '#b3ac99' : t > -0.4 && (steep || t < 2.2) ? ROCK[Math.floor(rand() * ROCK.length)] : grass).offsetHSL(0, 0, (rand() - 0.5) * 0.035);
    for (const o of p) { pos.push(o[0], o[1], o[2]); col.push(color.r, color.g, color.b); }
  };
  for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) {
    const a = rows[i - 1][j - 1], b = rows[i - 1][j], c = rows[i][j - 1], d = rows[i][j];
    if ((i + j) % 2) { tri(a, c, b); tri(b, c, d); } else { tri(a, c, d); tri(a, d, b); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  return geo;
}

// 협곡 절벽의 윗모서리: 물길 가운데에서 떨어진 거리 x, 길에서 잰 높이 y. 협곡 양 끝에서는 원래 바위벽으로 이어진다
const narrow = (z) => THREE.MathUtils.smoothstep(z, GORGE_Z - 13, GORGE_Z - 7) * (1 - THREE.MathUtils.smoothstep(z, GORGE_Z + 5, GORGE_Z + 11));
const lip = (z) => { const k = narrow(z); return { x: THREE.MathUtils.lerp(halfOf(z) + wallOf(z) + 2.2, 2.5 + 0.5 * Math.sin(z * 0.9), k), y: 9 + 11 * k + Math.sin(z * 1.3) }; };
function cliffs(rand) {
  const pos = [], col = [], color = new THREE.Color(), N = 12;
  for (const side of [-1, 1]) {
    const rows = [];
    for (let z = GORGE_Z - 13; z <= GORGE_Z + 11.01; z += 1.5) {
      const l = lip(z), foot = halfOf(z) + wallOf(z) + 0.3, row = [];
      for (let j = 0; j <= N; j++) {          // 아래는 곧게 서고 3 위부터 안쪽으로 기운다. 마지막 두 칸은 윗면
        const f = Math.min(1, j / (N - 2)), y = f * l.y, lean = THREE.MathUtils.smoothstep(y, 2.5, Math.max(6, l.y * 0.92)), out = Math.max(0, j - N + 2), rough = y > 1 ? 0.9 : 0;
        row.push([riverX(z) + side * (THREE.MathUtils.lerp(foot, l.x, lean) + out * 3.2 + (rand() - 0.5) * rough), baseOf(z) - 0.8 + y + out * 0.9 + (rand() - 0.5) * rough, z + (rand() - 0.5) * rough * 0.7, out]);
      }
      rows.push(row);
    }
    const tri = (...p) => { color.set(p.some((o) => o[3] > 0) ? '#7d9a58' : ROCK[Math.floor(rand() * ROCK.length)]).offsetHSL(0, 0, (rand() - 0.5) * 0.06); for (const o of p) { pos.push(o[0], o[1], o[2]); col.push(color.r, color.g, color.b); } };
    for (let i = 1; i < rows.length; i++) for (let j = 1; j <= N; j++) { const a = rows[i - 1][j - 1], b = rows[i - 1][j], c = rows[i][j - 1], d = rows[i][j]; if ((i + j) % 2) { tri(a, c, b); tri(b, c, d); } else { tri(a, c, d); tri(a, d, b); } }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  return geo;
}

// 절벽의 결: 물에서 먼 쪽으로만 파인다. 가는 폭포와 올려다보는 자리로 튀어나오지 않는다
const cliffPush = (x, y, z) => { const h = cliffGrain(x, y, z); return [Math.sign(x - riverX(z)) * 0.8 * Math.max(0, 0.35 - h), 0, 0, Math.min(1.2, 1 + 0.4 * h)]; };

export const YONGSO = {      // face: 앉아서 바라볼 쪽 · sit: 앉는 자세 · flow: 물소리의 물살
  id: 'yongso', name: '용소계곡', button: '🏞️ 홍천 9경 용소계곡', at: YS, stops: STOPS, items: ITEMS, createWalk, short: { tells: 3, time: '약 1분' }, waterAt, ground: groundY,
  yaw: Math.atan2(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]), pitch: 0.16, face: FEET, sit: 'edge', music: './assets/music/yongso.mp3', flow: 2,
  // 협곡에서 물가 높이부터 하늘까지 올려다보기
  shot(w) { if (w?.stood?.i === TOWER_AT) return { k: towerShot(w.stood.t), eye: TOWER_EYE, talk: true }; if (w?.stood?.i !== LOOK_AT) return null; const { k, pitch } = lookUp(w.stood.t); return { k, eye: { ...LOOK_EYE, yaw: Math.atan2(riverX(GORGE_Z - 9) - LOOK_EYE.x, GORGE_Z - 9 - LOOK_EYE.z), pitch, fov: 76 } }; },
  mood: { sky: '#cfe5ea', light: 1.75, hemi: 1.35, fogNear: 34, fogFar: 112, text: '☀️ 맑은 낮 · 물비늘' },
  lights: { fog: false, rays: true },      // 맑은 낮, 바위벽 사이로 드는 햇살 (gfx-rules.js 의 lightsNow)
  act: { label: '🦶 물에 발 담그기', toast: '🦶 물이 시원해요. 작은 물고기가 다가와요' },
  again: '다시 걸어 주셔서 반가워요. 계곡물은 오늘도 바위를 돌아 흐릅니다.',
  liftAt: (x, z) => pathY(x, z) + 0.16 * nearBridge(x, z),
  build({ g, season, rand, add, many, ribbon, flowTexture }) {
    const loop = [...TRAIL, TRAIL[0]], D = dress({ g, many, loop }), { amount } = D;
    const leaf = LEAF[season] ?? LEAF.summer, rock = D.rock('#8f918a'), dark = D.rock('#74786f'), mossRock = D.rock('#6d8b52'), moss = makeMat('#6d8b52'), wood = D.wood(makeMat('#8a6240')), pale = makeMat('#b7b3a6'), paleRock = D.rock('#b7b3a6');
    const onSide = (side, z, e) => riverX(z) + side * (halfOf(z) + e), level = (z) => baseOf(z) - WATER_DROP;
    const land = gorge(season, rand), soil = D.painted(); D.ground(land, soil, GRASS[season] ?? GRASS.summer, '#8f8058', (x, y, z) => { const e = edgeOf(x, z); return e > wallOf(z) - 0.5 ? 0 : Math.min(1, Math.max(0, (e - 1.7) / 1.5)); });
    add(land, soil, 0, 0, 0);
    // 산책로: 물을 건너는 자리와 너래바위에서는 끊는다
    const path = D.path(makeMat('#cdb78d')); let run = [];
    const lay = () => { if (run.length > 1) ribbon(run, 1.1, ([x, z]) => pathY(x, z) + 0.07, path); run = []; };
    for (const p of loop) { if (edgeOf(...p) > 1.5) run.push(p); else lay(); } lay();
    // 물: 소에서는 짙어지고, 여울과 폭포에는 흰 물결이 겹친다
    const flow = flowTexture(rand, '#6fb9b4'), line = RIVER.filter(([, z]) => Math.abs(z) < 108);
    if (!amount) {
    const water = ribbon(line, ([, z]) => halfOf(z) + 0.9, ([, z]) => level(z), new THREE.MeshStandardMaterial({ map: flow, vertexColors: true, roughness: 0.18, transparent: true, opacity: 0.9 }));
    const tint = new THREE.Color(), deep = new THREE.Color('#3f8f92');
    water.geometry.setAttribute('color', new THREE.Float32BufferAttribute(line.flatMap(([, z]) => { tint.set('#ffffff').lerp(deep, Math.min(1, Math.max(0, (halfOf(z) - 2.9) / 2.6))); return [...tint, ...tint]; }), 3));
    }
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${0.35 + rand() * 0.6})`; x.beginPath(); x.ellipse(rand() * 64, rand() * 128, 1.5 + rand() * 4, 4 + rand() * 11, 0, 0, 7); x.fill(); }
    const foamMap = new THREE.CanvasTexture(c); foamMap.wrapS = foamMap.wrapT = THREE.RepeatWrapping;
    if (!amount) [[-3, 14, 0.07], [-67, -61, 0.12]].forEach(([a, b, y]) => ribbon(line.filter(([, z]) => z >= a && z <= b), ([, z]) => halfOf(z) - 0.1, ([, z]) => level(z) + y, new THREE.MeshStandardMaterial({ map: foamMap, transparent: true, roughness: 0.5, depthWrite: false })));
    // 바위: 물가 자갈돌, 여울 속 바위, 폭포 둘레, 벽 아래 큰 바위
    const stones = [], big = [], open = (px, pz) => nearestOn(loop, px, pz).d > 1.9 && nearCamera(px, pz) > 2;
    const put = (list, px, pz, k, y, flat = 0.7) => list.push({ x: px, y, z: pz, s: [k * (0.8 + rand() * 0.5), k * flat, k], r: rand() * 6 });
    for (let i = 0; i < 190; i++) { const z = (rand() - 0.5) * 170, px = onSide(rand() < 0.5 ? -1 : 1, z, -0.9 + rand() * 2.4), k = 0.2 + rand() ** 2 * 0.9; if (nearestOn(loop, px, z).d > 1.2 + k && nearCamera(px, z) > 1 + k) put(stones, px, z, k, groundY(px, z) + k * 0.25); }
    for (let i = 0; i < 26; i++) { const z = RAPID.z - 4 + rand() * 15, k = 0.45 + rand() * 0.6, px = riverX(z) + (rand() - 0.5) * 2 * halfOf(z); if (Math.abs(px - LOOK_EYE.x) > 1 + k || z > LOOK_EYE.z + 1 || z < LOOK_EYE.z - 7) put(stones, px, z, k, level(z) + k * 0.1); }
    for (let i = 0; i < 16; i++) { const z = FALLS.z - 1 + rand() * 5, k = 0.7 + rand() * 1.1; put(big, onSide(i % 2 ? 1 : -1, z, -0.6 + rand() * 1.6), z, k, groundY(onSide(i % 2 ? 1 : -1, z, 0.6), z) + k * 0.2, 0.9); }
    for (let i = 0; i < 60; i++) { const z = (rand() - 0.5) * 150, side = rand() < 0.5 ? -1 : 1, px = onSide(side, z, wallOf(z) - 2 + rand() * 2.2), k = 0.6 + rand() * 1.3; if (open(px, z) && Math.hypot(px - TOWER.x, z - TOWER.z) > 5 && Math.hypot(px - SIGN.x, z - SIGN.z) > 4) put(big, px, z, k, groundY(px, z) + k * 0.2, 0.85); }
    many(D.stone(), rock, stones.filter((_, i) => i % 3)); many(D.stone(), dark, stones.filter((_, i) => i % 3 === 0));
    many(D.stone(4), rock, big.filter((_, i) => i % 2)); many(D.stone(4), mossRock, big.filter((_, i) => i % 2 === 0));
    // 협곡: 위로 갈수록 안쪽으로 기울어 하늘이 좁은 틈으로 보이는 절벽, 벽 아래 바위기둥, 틈에서 물로 떨어지는 가는 폭포
    add(D.carve(cliffs(rand), cliffPush, amount < 1 ? 3 : 5), D.painted({ side: THREE.DoubleSide, emissive: '#2e302b' }, true), 0, 0, 0);
    const pillars = [], perched = [], FALL = { x: riverX(GORGE_Z - 5) + lip(GORGE_Z - 5).x - 0.25, z: GORGE_Z - 5 }, bottom = level(FALL.z);
    for (const side of [-1, 1]) for (let z = GORGE_Z - 11; z <= GORGE_Z + 9; z += 2.3) {
      const h = 3 + rand() * 5, k = 0.8 + rand() * 0.5; pillars.push({ x: onSide(side, z, wallOf(z) + 0.5 + rand() * 0.5), y: baseOf(z) + h / 2 - 0.6, z, s: [k, h, k], r: rand() * 6 });
      if (rand() < 0.6) { const l = lip(z); perched.push({ x: riverX(z) + side * (l.x + 0.7), y: baseOf(z) + l.y - 0.3, z, k: 0.5 + rand() * 0.35 }); }
    }
    many(D.carve(new THREE.CylinderGeometry(0.72, 1, 1, 6), undefined, 1, 0.6), rock, pillars.filter((_, i) => i % 2)); many(D.carve(new THREE.CylinderGeometry(0.72, 1, 1, 5), undefined, 1, 0.6), dark, pillars.filter((_, i) => i % 2 === 0));
    const c2 = document.createElement('canvas'); c2.width = 64; c2.height = 256; const y2 = c2.getContext('2d'), soft = y2.createLinearGradient(0, 0, 64, 0); [[0, 0], [0.3, 0.75], [0.7, 0.75], [1, 0]].forEach(([p, a]) => soft.addColorStop(p, `rgba(226,242,246,${a})`)); y2.fillStyle = soft; y2.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 60; i++) { y2.fillStyle = `rgba(${rand() < 0.3 ? '150,196,208' : '255,255,255'},${0.3 + rand() * 0.5})`; y2.fillRect(10 + rand() * 42, rand() * 256 - 20, 1 + rand() * 3, 20 + rand() * 50); }
    const threadMap = new THREE.CanvasTexture(c2), drop = lip(FALL.z).y + baseOf(FALL.z) - bottom - 0.4; threadMap.wrapS = threadMap.wrapT = THREE.RepeatWrapping; threadMap.colorSpace = THREE.SRGBColorSpace; threadMap.repeat.set(1, 1.6);
    for (const r of [0, Math.PI / 2]) add(new THREE.PlaneGeometry(1.5, drop), new THREE.MeshBasicMaterial({ map: threadMap, transparent: true, depthWrite: false, side: THREE.DoubleSide }), FALL.x, bottom + drop / 2, FALL.z, false).rotation.y = r;
    if (!amount) add(new THREE.CircleGeometry(1.5, 16), new THREE.MeshStandardMaterial({ map: foamMap, transparent: true, depthWrite: false }), FALL.x, bottom + 0.09, FALL.z, false).rotation.x = -Math.PI / 2;
    // 너래바위: 물가까지 이어지는 넓고 평평한 바위
    [[2.5, 0, 2.7, 3.9, 0], [3.1, -4.6, 1.6, 1.9, 0.08], [3.4, 4.9, 1.5, 1.7, 0.05]].forEach(([dx, dz, a, b, up], i) => { const m = add(D.carve(new THREE.CylinderGeometry(1, 1.06, 0.7, 11), undefined, 1, 0.8), i ? rock : paleRock, REST.x + dx, baseOf(REST.z) - 0.42 - 0.33 + up, REST.z + dz); m.scale.set(a, 1, b); m.rotation.y = i * 0.4; });
    // 징검다리: 길이 물을 건너는 북쪽
    const steps = []; let gap = 0;
    loop.forEach((p, i) => { if (!i || p[1] > -40) return; gap += Math.hypot(p[0] - loop[i - 1][0], p[1] - loop[i - 1][1]); if (edgeOf(...p) < 1.3 && gap > 1.15) { gap = 0; steps.push({ x: p[0], y: pathY(...p) - 0.8, z: p[1], s: [0.62, 1.6, 0.56], r: rand() * 3 }); } });
    many(D.carve(new THREE.CylinderGeometry(1, 1.15, 1, 8), undefined, 1, 1.4), paleRock, steps);
    if (amount) {      // 돌을 돌아 흐르고 여울과 폭포에서 부서지는 물, 튀는 물방울
      const fall = [riverX(FALLS.z - 1), 0, FALLS.z - 1], end = [riverX(FALLS.z + 1.2), level(FALLS.z + 1.2), FALLS.z + 1.2]; fall[1] = level(fall[2]);
      D.water({ flow: { line, half: (_, z) => halfOf(z), wide: 6.6, rocks: D.wet([...stones, ...big, ...steps], edgeOf) }, level: (_, z) => level(z) + 0.02, shallow: '#6fb9b4', deep: '#3f8f92' });
      D.drops({ top: fall, foot: end, wide: [2.2, 2.4], bulge: 0.3, drops: 150, splash: 260, mist: 8 });
      D.drops({ top: [FALL.x, bottom + drop, FALL.z], foot: [FALL.x, bottom, FALL.z], wide: [0.25, 0.4], drops: 110, splash: 90, mist: 0 });
    }
    // 나무다리
    const br = new THREE.Group(); br.position.set(BRIDGE.x, 0, BRIDGE.z); br.rotation.y = BRIDGE.yaw; g.add(br);
    const plank = (w, h, d, px, py, pz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true; br.add(m); }, L = BRIDGE.len, n = Math.round(L / 0.68);
    for (let i = 0; i < n; i++) plank(2.6, 0.12, 0.6, 0, 0.1, (i + 0.5) * L / n - L / 2);
    for (const px of [-1.3, 1.3]) { plank(0.1, 0.1, L, px, 0.85, 0); for (const k of [-0.48, -0.16, 0.16, 0.48]) plank(0.14, 2.2, 0.14, px, -0.2, k * L); }
    // 옛 절터의 삼층석탑
    const top = groundY(TOWER.x, TOWER.z), box = (w, h, y) => { add(new THREE.BoxGeometry(w, h, w), pale, TOWER.x, top + y, TOWER.z).rotation.y = 0.35; };
    box(2.3, 0.3, 0.1); box(1.8, 0.7, 0.6); box(2, 0.16, 1.03);
    [[1.2, 0.8, 1.5], [1.02, 0.42, 2.32], [0.86, 0.38, 2.96]].forEach(([w, h, y]) => { box(w, h, y); box(w + 0.62, 0.13, y + h / 2 + 0.06); box(w + 0.3, 0.1, y + h / 2 + 0.17); });
    box(0.36, 0.3, 3.48); add(new THREE.OctahedronGeometry(0.2, 0), pale, TOWER.x, top + 3.82, TOWER.z);
    many(D.stone(), paleRock, Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.28, px = TOWER.x + Math.cos(a) * 2.5, z = TOWER.z + Math.sin(a) * 2.5; return { x: px, y: groundY(px, z) + 0.05, z, s: [0.45, 0.2, 0.35], r: a }; }).filter((o) => open(o.x, o.z)));
    // 나무: 바위 턱의 소나무와 꼭대기 숲
    const cone = new THREE.ConeGeometry(1, 1, 7), trees = [...TREES.map((t) => ({ ...t, y: groundY(t.x, t.z) - 0.25 })), ...perched.map((t) => ({ ...t, pine: true }))], pines = trees.filter((t) => t.pine), rounds = trees.filter((t) => !t.pine);
    if (amount) { D.plant(pines, 'pine', [leaf[0]], '#6b4f38', [0.68, 0.64]); D.plant(rounds, 'round', [leaf[1], leaf[2]], '#6b4f38', [0.66, 0.62]); } else {
    many(new THREE.CylinderGeometry(0.7, 1, 1, 6), makeMat('#6b4f38'), trees.map((t) => ({ x: t.x, y: t.y + 1.1 * t.k, z: t.z, s: [0.24 * t.k, 2.4 * t.k, 0.24 * t.k] })));
    many(cone, makeMat(leaf[0]), pines.flatMap((t) => [[1.6, 2.4, 2.6], [1.25, 2.1, 3.9], [0.8, 1.8, 5.1]].map(([r, h, y]) => ({ x: t.x, y: t.y + y * t.k, z: t.z, s: [r * t.k, h * t.k, r * t.k], r: t.x }))));
    [1, 2].forEach((k) => many(new THREE.IcosahedronGeometry(1, 1), makeMat(leaf[k]), rounds.filter((_, i) => i % 2 === k - 1).map((t) => ({ x: t.x, y: t.y + 3.4 * t.k, z: t.z, s: [1.8 * t.k, 1.8 * t.k, 1.8 * t.k], r: t.z }))));
    }
    // 길가 풀과 갈대
    const ferns = [], reeds = [];
    for (let i = 0; i < 260; i++) { const z = (rand() - 0.5) * 120, px = onSide(rand() < 0.5 ? -1 : 1, z, 1.8 + rand() * 7.5); if (open(px, z) && Math.hypot(px - REST.x, z - REST.z) > 5) ferns.push({ x: px, y: groundY(px, z) + 0.2, z, s: [0.3, 0.45 + rand() * 0.2, 0.3], r: rand() * 3 }); }
    for (let i = 0; i < 90; i++) { const far = i % 3 === 0, z = far ? 28 + rand() * 8 : ITEMS[1].z + (rand() - 0.5) * 9, px = onSide(-1, z, 0.4 + rand() * (far ? 0.8 : 1.5)), h = 1 + rand() * 0.8; if (nearestOn(loop, px, z).d > 1.4 && nearCamera(px, z) > 2.5) reeds.push({ x: px, y: groundY(px, z) + h / 2 - 0.05, z, s: [0.05, h, 0.05], r: 0 }); }
    many(new THREE.ConeGeometry(1, 1, 5), moss, ferns, false); many(new THREE.CylinderGeometry(0.4, 1, 1, 4), makeMat('#a8a860'), reeds, false);
    many(new THREE.SphereGeometry(1, 6, 5), makeMat('#cbb58e'), reeds.map((o) => ({ ...o, y: o.y + o.s[1] / 2, s: [0.09, 0.24, 0.09] })), false);
    // 입구 간판
    const face = Math.atan2(TRAIL[0][0] - SIGN.x, TRAIL[0][1] - SIGN.z), sign = makeSign('용소계곡 · 여울과 소의 골짜기', { w: 7, h: 1.3, bg: '#33707a' }); sign.position.set(SIGN.x, 2.8, SIGN.z); sign.rotation.y = face; g.add(sign);
    add(new THREE.CylinderGeometry(0.12, 0.14, 2.9, 6), wood, SIGN.x - Math.sin(face) * 0.16, 1.3, SIGN.z - Math.cos(face) * 0.16);
    // 발을 담그면 퍼지는 물결과 다가오는 작은 물고기
    const wy = level(REST.z), rings = [0, 1, 2].map(() => { const m = add(new THREE.RingGeometry(0.88, 1, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }), FEET.x, wy + 0.05, FEET.z, false); m.rotation.x = -Math.PI / 2; return m; });
    const body = new THREE.SphereGeometry(0.1, 8, 5).scale(0.75, 0.3, 2.3), tail = new THREE.ConeGeometry(0.1, 0.18, 4).rotateX(Math.PI / 2).scale(1, 0.2, 1), fishMat = makeMat('#39525a');
    const fish = Array.from({ length: 7 }, () => { const m = add(body, fishMat, 0, 0, 0, false), f = new THREE.Mesh(tail, fishMat); f.position.z = -0.26; m.add(f); return m; });
    const flowing = D.done();
    return (dt, time, walk) => {
      flowing(time); flow.offset.y -= dt * 0.22; foamMap.offset.y -= dt * 0.8; threadMap.offset.y += dt * 1.1;
      const on = walk.act !== null && walk.resting, t = walk.act ?? 0;
      rings.forEach((m, i) => { const k = (t / 2.6 + i / 3) % 1; m.visible = on; m.scale.setScalar(0.3 + k * 2.1); m.material.opacity = 0.6 * (1 - k); });
      fish.forEach((m, i) => {      // 멀리서 둥글게 돌며 발끝으로 다가온다
        const a = i * 0.9 + time * (0.35 + i * 0.03), r = 0.7 + i * 0.12 + 5 * Math.exp(-t * 0.6);
        m.visible = on && t > 1; m.position.set(FEET.x - 0.9 + Math.cos(a) * r * 0.75, wy + 0.03, FEET.z + Math.sin(a) * r); m.rotation.y = Math.atan2(-Math.sin(a) * 0.75, Math.cos(a));
      });
    };
  },
};
