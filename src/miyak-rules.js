// 🍃 홍천 9경 · 미약골(시범): 산책로·물길·이야기·조각 자리와 진행 규칙. THREE·화면을 쓰지 않는다 (시험: node tools/test-miyakgol.mjs)
// 길과 물길 모양은 게임을 위해 지어낸 것이고 실제 탐방로가 아니다. 좌표는 MK 를 가운데로 한 값
export const MK = { x: 3400, z: 0 };
export const MK_REWARD = 20;             // 처음 완주했을 때 한 번만
export const WALK_SPEED = 1.8;           // 저절로 걷는 빠르기. 산책로 한 바퀴 약 2분 20초
const WAIT = 12, SIT = 5;                // 샘 앞에 앉아 배 띄우기를 기다리는 시간(지나면 저절로 띄운다), 띄운 뒤 더 앉아 있는 시간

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

export const SPRING = { x: 2, z: -31 };
export const SIGN = { x: -12, z: 40.5 };
export const CANDLE = { x: -30, z: -45, r: 1.8 }, FALLS = { x: 25.6, z: -5.5, r: 2.4 };
// 산책로와 물길이 만나는 자리 = 나무다리
export const BRIDGE = (() => { let b = { d: Infinity }; for (const p of STREAM) { const n = nearestOn(TRAIL, ...p); if (n.d < b.d) b = { d: n.d, x: p[0], z: p[1], yaw: pointAt(TRAIL, n.s).yaw }; } return b; })();
const LOOP_LEN = lengthOf(LOOP), REST_AT = nearestOn(LOOP, 2, -38).s;      // 한 바퀴 길이, 샘 앞에 앉는 자리
const BOAT_END = nearestOn(STREAM, BRIDGE.x, BRIDGE.z).s - 1;     // 배는 다리 앞에서 멈춘다

// 이야기 다섯. geo: 땅·물의 특성을 알려 주는 글 · look: 그 앞에서 화면이 바라볼 것
export const STOPS = [
  { x: 5, z: 38, text: '매일 건너다니던 큰 강도 시작은 작습니다. 여기는 400리 홍천강이 태어나는 미약골입니다.' },
  { x: -43, z: 3, text: '높은 산 사이로 골이 깊어 숲 그늘이 짙습니다. 서두르지 않으셔도 됩니다. 물도 아직 천천히 흐릅니다.' },
  { x: -24, z: -31, look: CANDLE, text: '우뚝 솟은 촛대바위입니다. 바위마다 모양이 아름다워 미암동, 미약골이라 불렀다고 전합니다.' },
  { x: 2, z: -38, look: SPRING, geo: true, text: '땅속에서 샘물이 솟습니다. 이 물이 400리를 흘러 북한강 청평댐까지 갑니다.' },
  { x: 38, z: -8, look: FALLS, text: '띄운 나뭇잎이 저만치 앞서갑니다. 오늘 걱정도 하나쯤 물에 맡겨 두고 걸어 보세요.' },
];
export const STOP_R = 5;
// 걷다가 잠깐 멈춰 서서 보는 자리(산책로 길이 s, 초): 다리 앞에서 간판, 촛대바위 앞
const SIGN_AT = 6, PAUSES = [{ s: SIGN_AT, sec: 2 }, { s: nearestOn(LOOP, -24, -31).s, sec: 3 }];
// 화면이 바라볼 방향: 간판·볼거리 앞에서는 그쪽, 배를 띄운 뒤에는 나란히 흘러가는 배 쪽, 그 밖에는 산책로가 뻗은 쪽
function viewYaw(s, boat, resting) {
  const { x, z, yaw } = pointAt(LOOP, s), to = (o) => Math.atan2(o.x - x, o.z - z);
  if (s <= SIGN_AT) return to(SIGN);
  if (resting) return to(SPRING) + 0.5;
  if (boat !== null) { const a = to(pointAt(STREAM, boat)); return a + 0.19 * Math.sign(Math.sin(yaw - a)); }      // 배가 사람 뒤에 숨지 않게 길 쪽으로 조금 비켜 본다
  const o = STOPS.find((p) => p.look && Math.hypot(x - p.x, z - p.z) < 8);
  return o ? to(o.look) : yaw;
}
// 물소리: 샘 앞에서 가장 크고(1), 물길 옆은 그 절반 아래, 14 밖은 0. x, z: 소리가 나는 쪽
export function waterAt(x, z) {
  const spring = Math.hypot(x - SPRING.x, z - SPRING.z), n = nearestOn(STREAM, x, z), k = (d, near, far) => Math.min(1, Math.max(0, (far - d) / (far - near)));
  const a = k(spring, 7, 16), b = 0.45 * k(n.d, 3, 14), p = a > b ? SPRING : pointAt(STREAM, n.s);
  return { v: Math.max(a, b), x: p.x, z: p.z };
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
// 저장된 완주·조각 기록을 안전한 값으로
export function cleanRecord(d) {
  return { done: d?.done === true, items: ITEMS.map((_, i) => i).filter((i) => Array.isArray(d?.items) && d.items.includes(i)) };
}

// 저절로 걷는 한 바퀴. update(dt) → 이번에 일어난 일들 [{ type: 'story'|'item'|'finish', … }]
export function createWalk(items = []) {
  const read = new Set(), have = new Set(items);
  let s = 0, wait = 0, sit = SIT, stops = 0, stand = 0, boat = null, finished = false;
  const launch = () => { if (boat === null) boat = 1; };
  return {
    read, have, launch,
    get at() { return pointAt(LOOP, s); }, get boat() { return boat; }, get finished() { return finished; },
    get waiting() { return s >= REST_AT && boat === null; },               // 샘 앞에 앉아 배 띄우기를 기다리는 중
    get resting() { return s >= REST_AT && (boat === null || sit > 0); },
    get standing() { return stand > 0; },                                   // 간판·촛대바위 앞에 잠깐 서 있는 중
    get view() { return viewYaw(s, boat, this.resting); },
    update(dt) {
      const out = []; if (finished) return out;
      if (this.waiting) { if ((wait += dt) >= WAIT) launch(); }
      else if (this.resting) sit -= dt;
      else if (stand > 0) stand -= dt;
      else {
        s = Math.min(LOOP_LEN, s + WALK_SPEED * dt);
        if (s >= PAUSES[stops]?.s) { s = PAUSES[stops].s; stand = PAUSES[stops++].sec; }
      }
      const { x, z } = pointAt(LOOP, s), near = (o, r) => Math.hypot(x - o.x, z - o.z) < r;
      STOPS.forEach((o, i) => { if (!read.has(i) && near(o, STOP_R)) { read.add(i); out.push({ type: 'story', i }); } });
      ITEMS.forEach((o, i) => { if (!have.has(i) && near(o, ITEM_R)) { have.add(i); out.push({ type: 'item', i }); } });
      if (boat !== null) boat = Math.max(boat, Math.min(boat + 7 * dt, nearestOn(STREAM, x, z).s + 7, BOAT_END));   // 배는 나보다 조금 앞서 흘러간다
      if (s >= LOOP_LEN) { finished = true; out.push({ type: 'finish' }); }
      return out;
    },
  };
}
