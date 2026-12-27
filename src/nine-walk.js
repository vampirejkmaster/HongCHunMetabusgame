// 🍃 홍천 9경 산책의 공통 규칙: 길 계산과 저절로 걷기. 구역마다 다른 값은 miyak-rules.js, yongso-rules.js, saldun-rules.js, garyeong-rules.js, sutasa-rules.js, sambong-rules.js, garisan-rules.js, geumhak-rules.js, palbong-rules.js. THREE·화면을 쓰지 않는다
export const NINE_REWARD = 20;           // 구역마다 처음 완주했을 때 한 번만
const WALK_SPEED = 1.8, STOP_R = 5, ITEM_R = 2.6, VEIL = 0.8;      // 저절로 걷는 빠르기, 이야기·자연 조각이 나오는 거리, 건너뛸 때 안개가 덮는 초(걷히는 데도 그만큼)

// 점들을 지나는 부드러운 곡선을 잘게 나눈 점 목록 (closed: 한 바퀴 이어짐)
export function smooth(pts, closed, div = 12) {
  const n = pts.length, g = (i) => (closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < div; k++) {
    const t = k / div, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
// 선 위에서 (x, z)에 가장 가까운 자리: { d: 거리, s: 처음부터 잰 길이, dx, dz: 그 자리에서 선이 가는 쪽(길이 1) }
const pieces = new WeakMap();      // 길마다 토막의 [시작 x, z, 방향 x, z, 길이, 앞까지의 거리]. 길은 만든 뒤에 바뀌지 않는다
function piecesOf(line) {
  let out = pieces.get(line); if (out?.length === (line.length - 1) * 6) return out;
  out = new Float64Array((line.length - 1) * 6); let s = 0;
  for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, len = Math.sqrt(dx * dx + dz * dz) || 1e-6; out.set([ax, az, dx, dz, len, s], (i - 1) * 6); s += len; }
  pieces.set(line, out); return out;
}
export function nearestOn(line, x, z) {      // 장면을 지을 때 수십만 번 부른다: 토막 길이는 한 번만 재고 제곱 거리로 견준다
  const p = piecesOf(line); let near = Infinity, at = 0, k = 0;
  for (let i = 0; i < p.length; i += 6) {
    const px = x - p[i], pz = z - p[i + 1], dx = p[i + 2], dz = p[i + 3], len = p[i + 4], t = Math.min(1, Math.max(0, (px * dx + pz * dz) / (len * len))), ex = px - dx * t, ez = pz - dz * t, d = ex * ex + ez * ez;
    if (d < near) { near = d; at = p[i + 5] + len * t; k = i; }
  }
  return { d: Math.sqrt(near), s: at, dx: p[k + 2] / p[k + 4], dz: p[k + 3] / p[k + 4] };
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

// 저장된 완주·조각 기록을 안전한 값으로 (조각은 구역마다 3개)
export function cleanRecord(d) {
  return { done: d?.done === true, items: [0, 1, 2].filter((i) => Array.isArray(d?.items) && d.items.includes(i)) };
}

// 바라보기 버튼이 나오는 때: 명소 앞에 섰거나(입구 간판은 빼고) 물가에 앉았을 때. 특별한 화면(shot)은 다 옮겨 간 뒤에만, 눈을 감은 동안(shut)은 빼고. 멈춘 동안에는 늘 나와서 다시 걸을 수 있다
export const canGaze = (w, shot, shut = 0) => w.held || !w.finished && !shut && (w.waiting || ((w.stood?.i > 0 || w.resting) && (!shot || shot.k > 0.999)));

// 저절로 걷는 한 바퀴. update(dt) → 이번에 일어난 일들 [{ type: 'story'|'item'|'cut'|'finish', … }]
// Z: { loop 길, stops(after 가 있으면 미션을 한 뒤 그만큼 지나야 나온다), items, pauses [{ s, sec }] 잠깐 서는 자리, restAt 앉는 자리, wait 기다리는 초(지나면 저절로 한다), sit 한 뒤 더 앉아 있는 초,
//      cuts [[떠나는 s, 닿는 s]] 안개로 덮고 건너뛰는 길(명소만 보기에만 있다), after(act, dt, x, z) 미션을 한 뒤 흘러가는 값, view(s, act, resting) 화면이 바라볼 방향 }
export function makeWalk(Z, items = []) {
  const len = lengthOf(Z.loop), read = new Set(), have = new Set(items);
  let s = 0, wait = 0, sit = Z.sit, stops = 0, stand = 0, act = null, finished = false, held = false, cut = 0, fog = 0;
  const launch = () => { held = false; if (act === null) act = 1; };
  return {
    read, have, launch,
    // 가만히 바라보기: 켜 두면 걷기와 장면이 그 자리에 멈춘다
    get held() { return held; }, hold(on) { held = on; },
    get at() { return pointAt(Z.loop, s); }, get act() { return act; }, get finished() { return finished; },
    get waiting() { return s >= Z.restAt && act === null; },               // 물가에 앉아 미션 버튼을 기다리는 중
    get resting() { return s >= Z.restAt && (act === null || sit > 0); },
    get standing() { return stand > 0; },                                   // 볼거리 앞에 잠깐 서 있는 중
    get stood() { return stand > 0 ? { i: stops - 1, t: Z.pauses[stops - 1].sec - stand } : null; },      // 몇 번째 자리에 몇 초째 서 있나
    get veil() { return fog ? Math.min(1, 1.25 * (1 - Math.abs(fog / VEIL - 1))) : 0; },      // 건너뛰는 동안 화면을 덮는 안개(0~1)
    get view() { return Z.view(s, act, this.resting); },
    update(dt) {
      const out = []; if (finished || held) return out;
      if (this.waiting) { if ((wait += dt) >= Z.wait) launch(); }
      else if (this.resting) sit -= dt;
      else if (stand > 0) stand -= dt;
      else {
        s = Math.min(len, s + WALK_SPEED * dt);
        if (s >= Z.pauses[stops]?.s) { s = Z.pauses[stops].s; stand = Z.pauses[stops++].sec; }
      }
      if (fog || s >= Z.cuts?.[cut]?.[0]) {
        const was = fog; fog += dt;
        if (was < VEIL && fog >= VEIL) {      // 다 덮였을 때 옮긴다. 흘러가던 것(배)도 이때 제자리로
          s = Z.cuts[cut++][1]; out.push({ type: 'cut' });
          while (Z.pauses[stops]?.s < s) stops++;      // 건너뛴 길에 있던 자리에는 서지 않는다
          const p = pointAt(Z.loop, s); if (act !== null) act = Z.after(act, 99, p.x, p.z);
          if (cut === Z.cuts.length) Z.items.forEach((_, i) => { if (!have.has(i)) { have.add(i); out.push({ type: 'item', i }); } });      // 건너뛴 길에 있던 조각도 담아 준다
        }
        if (fog >= VEIL * 2) fog = 0;
      }
      const { x, z } = pointAt(Z.loop, s), near = (o, r) => Math.hypot(x - o.x, z - o.z) < r;
      Z.stops.forEach((o, i) => { if (!read.has(i) && near(o, STOP_R) && (act ?? 0) >= (o.after ?? 0)) { read.add(i); out.push({ type: 'story', i }); } });
      Z.items.forEach((o, i) => { if (!have.has(i) && near(o, ITEM_R)) { have.add(i); out.push({ type: 'item', i }); } });
      if (act !== null) act = Z.after(act, dt, x, z);
      if (s >= len) { finished = true; out.push({ type: 'finish' }); }
      return out;
    },
  };
}
