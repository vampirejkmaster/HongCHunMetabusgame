// 🍃 홍천 9경 · 미약골의 땅과 볼거리. 자리와 진행 규칙은 miyak-rules.js, 공통 화면은 nine-zone.js
// 실제 지형이 아니라 샘에서 시작하는 작은 물길의 분위기만 본뜬 모형이다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { makeSign } from './signs.js';
import { MK, TRAIL, STREAM, STREAM_HALF, SPRING, CANDLE, FALLS, SIGN, BRIDGE, STOPS, ITEMS, TREES, createWalk, waterAt, viewShot, VIEW_EYE, fallsShot, FALLS_EYE } from './miyak-rules.js';
import { nearestOn, pointAt } from './nine-walk.js';
import { dress } from './nine-dress.js';
import { streakTexture } from './garyeong.js';
import { pillarPush } from './rock-rules.js';

const LEAF = { spring: ['#6f9a58', '#a9cf7c', '#5f8f55'], summer: ['#3f7048', '#5f9448', '#4d8050'], autumn: ['#5b7a45', '#d08a34', '#c05a35'], winter: ['#55705c', '#98917c', '#7d8a78'] };

export const MIYAKGOL = {
  id: 'miyakgol', name: '미약골', button: '🍃 홍천 9경 미약골', at: MK, stops: STOPS, items: ITEMS, createWalk, waterAt,
  short: { tells: 4, time: '약 1분' },      // 명소만 보기. tells: 그때 나오는 이야기 수 · time: 수첩에 적는 걸리는 시간
  yaw: -Math.PI / 2, pitch: 0.26, face: SPRING, music: './assets/music/miyakgol.mp3',      // 다리를 건너 서쪽 길로 · 앉으면 샘을 본다
  // 촛대바위를 밑동에서 꼭대기까지 올려다보기. 명소만 보기에서는 암석폭포 앞으로도 다가간다
  shot(w) { if (w?.stood?.i === 2) return { k: fallsShot(w.stood.t), eye: FALLS_EYE, talk: true }; if (w?.stood?.i !== 1) return null; const { k, pitch } = viewShot(w.stood.t); return { k, eye: { ...VIEW_EYE, pitch }, talk: true }; },
  // 이른 아침 옅은 안개 (weather.setMood)
  mood: { sky: '#dbe6e3', light: 1.35, hemi: 1.35, fogNear: 28, fogFar: 105, text: '🌫️ 이른 아침 · 옅은 안개' },
  mist: { y: 0, thin: 0.38, power: 0.07 },      // 낮게 깔린 높이 안개 (lights.js)
  lights: { fog: true, rays: true },       // 안개 낀 숲에 아침 햇살이 비쳐 든다 (gfx-rules.js 의 lightsNow)
  act: { label: '🍃 나뭇잎 배 띄우기', toast: '🍃 나뭇잎 배를 띄웠어요. 물길을 따라 함께 내려가요' },
  again: '다시 걸어 주셔서 반가워요. 샘은 오늘도 흐르고 있어요.',
  // 다리 위에서는 널빤지 높이만큼 올라선다
  liftAt: (x, z) => 0.16 * Math.min(1, Math.max(0, (3.6 - Math.hypot(x - BRIDGE.x, z - BRIDGE.z)) / 0.5)),
  build({ g, season, rand, add, many, ribbon, flowTexture }) {
    const D = dress({ g, many, loop: [...TRAIL, TRAIL[0]] }), { amount } = D;
    const leaf = LEAF[season] ?? LEAF.summer, rock = D.rock('#8f938c'), mossRock = D.rock('#6f8a55'), moss = makeMat('#6f8a55'), wood = D.wood(makeMat('#8a6240'));
    const grass = { spring: '#8aa867', summer: '#6f9155', autumn: '#a08f58', winter: '#a3a48f' }[season] ?? '#6f9155', cells = amount ? 100 : 1, plain = new THREE.PlaneGeometry(300, 300, cells, cells).rotateX(-Math.PI / 2), soil = amount ? D.painted() : makeMat(grass);
    if (amount) { const c = new THREE.Color(grass); plain.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: plain.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3)); D.ground(plain, soil, grass, '#86744f', () => 1); }
    add(plain, soil, 0, 0, 0, false);
    ribbon([...TRAIL, TRAIL[0]], 1.25, 0.03, D.path(makeMat('#c9b186')));
    const flow = flowTexture(rand);
    ribbon(STREAM, STREAM_HALF + 0.45, 0.045, makeMat('#94917f'));
    if (!amount) ribbon(STREAM, STREAM_HALF, 0.07, new THREE.MeshStandardMaterial({ map: flow, roughness: 0.25 }));
    // 샘: 돌로 둘러싼 맑은 웅덩이
    if (!amount) add(new THREE.CircleGeometry(2.3, 24), new THREE.MeshStandardMaterial({ color: '#9fd8dc', roughness: 0.15 }), SPRING.x, 0.09, SPRING.z, false).rotation.x = -Math.PI / 2;
    // 촛대바위
    [[1.7, 1.9, 2.6, 0], [1.3, 1.6, 2.6, 2.4], [1.15, 1.25, 2.4, 4.8], [0.7, 1.1, 1.8, 7]].forEach(([a, b, h, y], i) => { add(D.carve(new THREE.CylinderGeometry(a, b, h, 7, amount ? 3 : 1), pillarPush(i * 9, 0.45), amount < 1 ? 3 : 4, 2), rock, CANDLE.x + (i % 2) * 0.2, y + h / 2, CANDLE.z).rotation.y = i * 0.7; });
    // 암석폭포: 물길 옆 바위에서 물이 떨어져 합쳐진다
    const sp = pointAt(STREAM, nearestOn(STREAM, FALLS.x, FALLS.z).s), dir = Math.atan2(sp.x - FALLS.x, sp.z - FALLS.z), fx = Math.sin(dir), fz = Math.cos(dir);
    [[2.3, 0, 0, 1.6], [1.7, -0.3, 0.9, 3.1], [1.5, 0.2, -1, 2.7]].forEach(([r, f, w, y]) => { const m = add(amount ? D.stone(4) : new THREE.DodecahedronGeometry(r, 0), rock, FALLS.x + fx * f + fz * w, y, FALLS.z + fz * f - fx * w); if (amount) m.scale.setScalar(r); m.scale.y *= 1.15; });
    const falls = new THREE.MeshStandardMaterial({ map: flow.clone(), roughness: 0.2, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    if (!amount) add(new THREE.PlaneGeometry(1.5, 4), falls, FALLS.x + fx * 2.35, 1.9, FALLS.z + fz * 2.35, false).rotation.set(-0.16, dir, 0, 'YXZ');
    // 바위 앞면을 타고 휘어 내리는 두 겹 물줄기. 다른 자리가 바뀌지 않게 따로 뽑은 수를 쓴다
    let n = 5; const own = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
    const streams = !amount ? [] : [[60, 0.75, 1.5, 0.2, 0.55], [34, 0, 1.3, 0.32, 0.95]].map(([lines, base, w, out, speed], i) => {
      const map = streakTexture(own, lines, base), geo = new THREE.PlaneGeometry(w, 4.1, 4, 14), p = geo.attributes.position;
      for (let k = 0; k < p.count; k++) { const y = p.getY(k) + 2.1, f = 1 - y / 4.15, up = Math.max(0, y - 1.6) / 2.65; p.setXYZ(k, p.getX(k) * (0.75 + 0.45 * f), y, 2.3 * Math.sqrt(1 - up * up) + out + 0.25 * f); }
      const m = add(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide }), FALLS.x, 0, FALLS.z, false); m.rotation.y = dir; m.renderOrder = 1 + i; return { map, speed };
    });
    // 다리
    const br = new THREE.Group(); br.position.set(BRIDGE.x, 0, BRIDGE.z); br.rotation.y = BRIDGE.yaw; g.add(br);
    const plank = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; br.add(m); };
    for (let i = -4; i <= 4; i++) plank(3, 0.12, 0.62, 0, 0.1, i * 0.68);
    for (const x of [-1.5, 1.5]) { plank(0.1, 0.1, 6.2, x, 0.85, 0); for (const z of [-3, 0, 3]) plank(0.14, 0.9, 0.14, x, 0.45, z); }
    // 숲
    const cone = new THREE.ConeGeometry(1, 1, 7), pines = TREES.filter((t) => t.pine), rounds = TREES.filter((t) => !t.pine);
    if (amount) { const list = (all) => all.map((t) => ({ ...t, y: -0.1 })); D.plant(list(pines), 'pine', [leaf[0]], '#6b4f38', [0.72, 0.64]); D.plant(list(rounds), 'round', [leaf[1], leaf[2]], '#6b4f38', [0.66, 0.63]); } else {
    many(new THREE.CylinderGeometry(0.7, 1, 1, 6), makeMat('#6b4f38'), TREES.map((t) => ({ x: t.x, y: 1.1 * t.k, z: t.z, s: [0.26 * t.k, 2.2 * t.k, 0.26 * t.k] })));
    many(cone, makeMat(leaf[0]), pines.flatMap((t) => [[1.75, 2.4, 2.6], [1.35, 2.1, 3.9], [0.9, 1.8, 5.1]].map(([r, h, y]) => ({ x: t.x, y: y * t.k, z: t.z, s: [r * t.k, h * t.k, r * t.k], r: t.x }))));
    [1, 2].forEach((c) => many(new THREE.IcosahedronGeometry(1, 1), makeMat(leaf[c]), rounds.filter((_, i) => i % 2 === c - 1).map((t) => ({ x: t.x, y: 3.5 * t.k, z: t.z, s: [1.8 * t.k, 1.9 * t.k, 1.8 * t.k], r: t.z }))));
    }
    // 둘러선 산
    many(cone.clone(), makeMat(leaf[2]), Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2, d = 100 + rand() * 16, h = 34 + rand() * 26; return { x: Math.cos(a) * d, y: h / 2 - 1, z: Math.sin(a) * d, s: [28, h, 28], r: a }; }), false);
    // 물가 돌과 이끼 낀 돌, 고사리
    const stones = [], ferns = [];
    for (let i = 0; i < 90; i++) { const p = pointAt(STREAM, rand() * 84), side = rand() < 0.5 ? -1 : 1, d = STREAM_HALF + rand() * 0.9, k = 0.25 + rand() * 0.5; stones.push({ x: p.x + Math.cos(p.yaw) * d * side, y: k * 0.3, z: p.z - Math.sin(p.yaw) * d * side, s: [k, k * 0.7, k], r: rand() * 3 }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (Math.abs(a - 0.6) > 0.5) stones.push({ x: SPRING.x + Math.cos(a) * 2.5, y: 0.2, z: SPRING.z + Math.sin(a) * 2.5, s: [0.6, 0.5, 0.6], r: a }); }
    const dry = stones.filter((o) => Math.hypot(o.x - BRIDGE.x, o.z - BRIDGE.z) > 4);
    many(D.stone(), rock, dry.filter((_, i) => i % 3)); many(D.stone(), mossRock, dry.filter((_, i) => i % 3 === 0));
    if (amount) {      // 샘에서 솟아 돌을 돌아 흐르는 물, 바위에서 떨어지는 물방울
      const inWater = dry.map((o) => ({ x: o.x, z: o.z, r: o.s[0] * 0.8 })).filter((o) => nearestOn(STREAM, o.x, o.z).d < STREAM_HALF + 0.3), side = new THREE.Group(); side.position.set(FALLS.x, 0, FALLS.z); side.rotation.y = dir; side.scale.setScalar(0.6); g.add(side);
      D.water({ flow: { line: STREAM, half: STREAM_HALF, pool: { ...SPRING, r: 2.3 }, rocks: inWater, shelf: 1.4 }, y: 0.075, speed: 0.9, shallow: '#86c3c6', deep: '#4f9ba2', fade: true });
      D.drops({ top: [0, 3.8 / 0.6, 2.05 / 0.6], foot: [0, 0.1 / 0.6, 2.7 / 0.6], wide: [0.9, 1.1], drops: 150, splash: 130, mist: 6 }, side);
    }
    for (let i = 0; i < 160; i++) { const t = TRAIL[Math.floor(rand() * TRAIL.length)], a = rand() * 6.28, d = 2 + rand() * 3, x = t[0] + Math.cos(a) * d, z = t[1] + Math.sin(a) * d; if (nearestOn(TRAIL, x, z).d > 1.7 && nearestOn(STREAM, x, z).d > 2.6) ferns.push({ x, y: 0.22, z, s: [0.32, 0.5, 0.32], r: a }); }
    many(new THREE.ConeGeometry(1, 1, 5), moss, ferns, false);
    // 입구 간판
    const sign = makeSign('미약골 · 홍천강의 시작', { w: 5.4, h: 1.1, bg: '#4a6b52' }); sign.position.set(SIGN.x, 2.3, SIGN.z); sign.rotation.y = Math.PI / 2 + 0.1; g.add(sign);
    add(new THREE.CylinderGeometry(0.12, 0.14, 2.2, 6), wood, SIGN.x - 0.15, 1, SIGN.z);
    const boat = new THREE.Group(); boat.visible = false; g.add(boat);
    const hull = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), makeMat('#8fbf3f', { side: THREE.DoubleSide })); hull.scale.set(0.55, 0.35, 1.25); hull.position.y = 0.26; hull.castShadow = true;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 5), wood); stem.position.set(0, 0.35, -0.95); stem.rotation.x = -0.9;
    boat.add(hull, stem);
    const flowing = D.done();
    return (dt, time, walk) => {
      flowing(time); flow.offset.y -= dt * 0.16; falls.map.offset.y += dt * 0.9; for (const o of streams) o.map.offset.y += dt * o.speed;
      boat.visible = walk.act !== null;
      if (boat.visible) {
        const b = pointAt(STREAM, walk.act); boat.position.set(b.x, 0.06 + 0.03 * Math.sin(time * 3), b.z);
        boat.rotation.set(0, b.yaw + 0.12 * Math.sin(time * 1.3), 0.06 * Math.sin(time * 2));
      }
    };
  },
};
