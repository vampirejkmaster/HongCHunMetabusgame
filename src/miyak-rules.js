// 🍃 홍천 9경 · 미약골(시범): 산책로·물길·이야기·조각 자리와 진행 규칙. THREE·화면을 쓰지 않는다 (시험: node tools/test-miyakgol.mjs)
// 길과 물길 모양은 게임을 위해 지어낸 것이고 실제 탐방로가 아니다. 좌표는 MK 를 가운데로 한 값
export const MK = { x: 3400, z: 0 };
export const MK_REWARD = 20;             // 처음 완주했을 때 한 번만
const HALF = 50;
export const MK_BOUNDS = { minX: MK.x - HALF, maxX: MK.x + HALF, minZ: MK.z - HALF, maxZ: MK.z + HALF };

// 점들을 지나는 부드러운 곡선을 잘게 나눈 점 목록 (closed: 한 바퀴 이어짐)
function smooth(pts, closed, div = 12) {
  const n = pts.length, g = (i) => (closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < div; k++) {
    const t = k / div, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
export const TRAIL = smooth([[5, 38], [-14, 35], [-32, 25], [-43, 3], [-36, -21], [-19, -34], [2, -38], [24, -30], [38, -8], [34, 14], [21, 30]], true);
const LOOP = [...TRAIL, TRAIL[0]];
export const STREAM = smooth([[2, -31], [19, -24], [30.5, -7], [27, 11], [15, 24], [3, 30], [-5, 38], [-8, 62]], false);
export const STREAM_HALF = 1.6;          // 물길 반폭

// 선 위에서 (x, z)에 가장 가까운 자리: { d: 거리, s: 처음부터 잰 길이 }
export function nearestOn(line, x, z) {
  let best = { d: Infinity, s: 0 }, s = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, len = Math.hypot(dx, dz) || 1e-6;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (len * len))), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best.d) best = { d, s: s + len * t };
    s += len;
  }
  return best;
}
// 처음부터 s 만큼 간 자리 { x, z, yaw }
export function pointAt(line, s) {
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, len = Math.hypot(dx, dz);
    if (s <= len || i === line.length - 1) { const t = Math.min(1, s / len); return { x: ax + dx * t, z: az + dz * t, yaw: Math.atan2(dx, dz) }; }
    s -= len;
  }
}
export const lengthOf = (line) => line.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);

export const SPRING = { x: 2, z: -31 }, SPRING_R = 8.5;            // 이 안에서 나뭇잎 배를 띄운다
export const SIGN = { x: -12, z: 40.5 };
export const CANDLE = { x: -30, z: -45, r: 1.8 }, FALLS = { x: 25.6, z: -5.5, r: 2.4 };
// 산책로와 물길이 만나는 자리 = 나무다리
export const BRIDGE = (() => { let b = { d: Infinity }; for (const p of STREAM) { const n = nearestOn(TRAIL, ...p); if (n.d < b.d) b = { d: n.d, x: p[0], z: p[1], yaw: pointAt(TRAIL, n.s).yaw }; } return b; })();
const BOAT_END = nearestOn(STREAM, BRIDGE.x, BRIDGE.z).s - 1;     // 배는 다리 앞에서 멈춘다

// 이야기 다섯. geo: 땅·물의 특성을 알려 주는 글 · look: 그 앞에서 화면이 바라볼 것
export const STOPS = [
  { x: 5, z: 38, text: '매일 건너다니던 큰 강도 시작은 작습니다. 여기는 400리 홍천강이 태어나는 미약골입니다.' },
  { x: -43, z: 3, text: '높은 산 사이로 골이 깊어 숲 그늘이 짙습니다. 서두르지 않으셔도 됩니다. 물도 아직 천천히 흐릅니다.' },
  { x: -24, z: -31, look: CANDLE, text: '우뚝 솟은 촛대바위입니다. 바위마다 모양이 아름다워 미암동, 미약골이라 불렀다고 전합니다.' },
  { x: 2, z: -38, look: SPRING, geo: true, text: '땅속에서 샘물이 솟습니다. 이 물이 400리를 흘러 북한강 청평댐까지 갑니다.' },
  { x: 38, z: -8, look: FALLS, boat: true, text: '띄운 나뭇잎이 저만치 앞서갑니다. 오늘 걱정도 하나쯤 물에 맡겨 두고 걸어 보세요.' },   // 배를 띄운 뒤에만 나온다
];
export const STOP_R = 5;
// 걷는 동안 화면이 바라볼 방향: 볼거리 앞에서는 그쪽, 그 밖에는 산책로가 뻗은 쪽(mx, mz: 걷는 방향). 산책로를 벗어나거나 서 있으면 null
export function viewYaw(x, z, mx, mz) {
  const s = STOPS.find((o) => o.look && Math.hypot(x - o.x, z - o.z) < 8);
  if (s) return Math.atan2(s.look.x - x, s.look.z - z);
  const n = nearestOn(LOOP, x, z); if (n.d > 6 || (!mx && !mz)) return null;
  const { yaw } = pointAt(LOOP, n.s);
  return Math.sin(yaw) * mx + Math.cos(yaw) * mz >= 0 ? yaw : yaw + Math.PI;
}
export const ITEMS = [
  { name: '이끼', emoji: '🌿', x: -39.5, z: -13 },
  { name: '촛대바위 조각', emoji: '🕯️', x: -29, z: -30.5 },
  { name: '샘물 한 방울', emoji: '💧', x: 9.5, z: -34.5 },
];
const ITEM_R = 2.6;

// 숲: 산책로·물길·쉬는 자리는 비워 두고 심는다. 늘 같은 자리
export const TREES = (() => {
  let s = 7; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out = [];
  for (let n = 0; n < 4000 && out.length < 190; n++) {
    const x = (rand() - 0.5) * 128, z = (rand() - 0.5) * 128, k = 0.9 + rand() * 0.9, pine = rand() < 0.55;
    if (nearestOn(LOOP, x, z).d < 5.5 || Math.hypot(x - TRAIL[0][0], z - TRAIL[0][1]) < 7 || nearestOn(STREAM, x, z).d < 4) continue;
    if ([[SPRING, 14], [CANDLE, 6], [FALLS, 6], [SIGN, 5]].some(([o, r]) => Math.hypot(x - o.x, z - o.z) < r) || out.some((t) => Math.hypot(x - t.x, z - t.z) < 4)) continue;
    out.push({ x, z, k, pine });
  }
  return out;
})();
// 지나갈 수 없는 것: 큰 바위는 돌아가고(hw), 나무는 부딪히면 비켜 간다 (solids.js 가 쓴다)
export const MK_SOLIDS = [
  ...[CANDLE, FALLS].map((o) => ({ x: MK.x + o.x, z: MK.z + o.z, r: o.r, hw: o.r, hd: o.r, rot: 0 })),
  ...TREES.map((t) => ({ x: MK.x + t.x, z: MK.z + t.z, r: 0.3 * t.k })),
];

// 저장된 완주·조각 기록을 안전한 값으로
export function cleanRecord(d) {
  return { done: d?.done === true, items: ITEMS.map((_, i) => i).filter((i) => Array.isArray(d?.items) && d.items.includes(i)) };
}

// 한 번의 산책. update(dt, x, z) → 이번에 일어난 일들 [{ type: 'story'|'item'|'hint'|'finish', … }]
export function createWalk(items = []) {
  const read = new Set(), have = new Set(items);
  let boat = null, finished = false, hinted = '';
  return {
    read, have,
    get boat() { return boat; }, get finished() { return finished; },
    canLaunch: (x, z) => boat === null && Math.hypot(x - SPRING.x, z - SPRING.z) < SPRING_R,
    launch() { if (boat === null) boat = 1; },
    update(dt, x, z) {
      const out = [], near = (o, r) => Math.hypot(x - o.x, z - o.z) < r;
      STOPS.forEach((o, i) => { if (!read.has(i) && near(o, STOP_R) && !(o.boat && boat === null)) { read.add(i); out.push({ type: 'story', i }); } });
      ITEMS.forEach((o, i) => { if (!have.has(i) && near(o, ITEM_R)) { have.add(i); out.push({ type: 'item', i }); } });
      if (boat !== null) {                                        // 배는 나보다 조금 앞서 가고, 내가 멈추거나 물가를 떠나면 기다린다
        const n = nearestOn(STREAM, x, z);
        if (n.d < 14) boat = Math.max(boat, Math.min(boat + 7 * dt, n.s + 7, BOAT_END));
      }
      // 모자란 것이 있으면 그 자리에 갈 때마다 한 번 알려 준다
      let hint = '';
      if (boat === null && near(STOPS[4], STOP_R)) hint = 'boat';
      else if (near(STOPS[0], STOP_R) && !finished && read.size > 1) {
        if (read.size === STOPS.length) { finished = true; out.push({ type: 'finish' }); }
        else hint = boat === null ? 'boat' : 'story';
      }
      if (hint && hint !== hinted) out.push({ type: 'hint', hint });
      hinted = hint;
      return out;
    },
  };
}
