// 🧱 지나갈 수 없는 것들(건물·책상·좌판·나무…)과 그 둘레를 돌아가는 길. THREE·DOM 을 쓰지 않는다 (시험: node tools/test-solids.mjs)
// 네모 { x, z, hw, hd, rot } 와 동그라미(+ r)는 돌아가는 길까지 찾는다. 너무 많은 숲의 나무·바위 { x, z, r } 는 길 찾기에서 빼고, 부딪히면 옆으로 비켜 지나간다.
// 좌표는 각 장면 파일(places.js, bazaar.js …)의 모형 자리와 같아야 한다. 모형을 옮기면 여기도 옮긴다.
import { HOME_SPOTS, FIELD } from './lots.js';

export const BODY = 0.35;                 // 캐릭터 몸 반지름
const EPS = 1e-3, GAP = 0.06;             // 벽에서 살짝 띄우는 거리 · 모퉁이를 돌 때 띄우는 거리

// 모형 안 좌표(lx, lz)를 땅 좌표로. rot 은 THREE 의 rotation.y 와 같은 방향
const at = (o, lx, lz) => { const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0); return { x: o.x + lx * c + lz * s, z: o.z - lx * s + lz * c }; };
const local = (b, x, z) => { const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c]; };
// o 를 기준으로 [가운데x, 가운데z, 가로, 세로, 더 돌린 각도] 목록 → 네모들
const rects = (o, list) => list.map(([lx, lz, w, d, r = 0]) => ({ ...at(o, lx, lz), hw: w / 2, hd: d / 2, rot: (o.rot || 0) + r }));
const dots = (o, list) => list.map(([lx, lz, r]) => ({ ...at(o, lx, lz), r, hw: r, hd: r, rot: 0 }));
const each = (n, f) => Array.from({ length: n }, (_, i) => f(i));

const HC = { x: 400, z: 0 }, GC = { x: 2900, z: 0 }, BZ = { x: 2000, z: 0 }, GM = { x: 2400, z: 0 }, MF = { x: 2600, z: 0 }, FE = { x: 1600, z: 0 };
const W = -Math.PI / 2;                   // 서쪽(집터 쪽)을 본다. 0 은 남쪽(+z)
// 면 마을 가게들의 자리. 모형(places.js·chicken.js·estate.js)과 막히는 자리, 나무를 비우는 자리(world.js), 작은 지도가 모두 이 값을 쓴다
export const COOP_AT = { x: 21.6, z: 14, rot: W }, TERMINAL_AT = { x: 21.6, z: 23, rot: W }, ESTATE_AT = { x: 7.5, z: 3.5, rot: 0 };
// 초등학교는 지금 없다. 다시 넣으려면 여기에 빈자리를 { x, z, rot } 로 적는다(가로 11, 앞뒤 12). 모형·이름표·작은 지도·막히는 자리가 모두 따라온다. 옛 자리(-5, 11.3)는 치킨집 앞마당이 되었다
export const SCHOOL_AT = null;
export const PLAZA = [-10.5, -3.5, 3.5, 10.5].flatMap((x) => [18.5, 24, 29.5].map((z) => [x, z]));   // 홍천 시장 공터 좌판 자리 (gmarket.js 와 함께 쓴다)

// 홍천치킨 앞마당 테이블 4개(가게 안 좌표). 앉는 의자는 가게 쪽(-z)에 있고 길 쪽을 본다 (chicken.js 와 함께 쓴다)
export const CHICKEN_AT = { x: -3, z: 3, rot: 0 }, CHICKEN_SEAT = -1;
// 주인장이 서는 자리(가게 안 좌표 [옆, 앞]): 문 앞, 테이블 사이 통로 가운데. 앞에 서도 테이블에 앉는 자리(2칸)와 겹치지 않아 말 걸기 버튼이 나온다
export const OWNER_SPOT = [0, 5];
export const CHICKEN_TABLES = [[-3.4, 6.6], [3.2, 6.6], [-3.4, 10], [3.2, 10]];
const chickenYard = CHICKEN_TABLES.flatMap(([x, z]) => [[x, z, 1.1, 1.1], [x, z + CHICKEN_SEAT, 0.7, 0.7], [x, z + 1, 0.5, 0.5]]);   // 테이블, 의자, 맞은편 둥근 의자

// 가게마다 건물과 앞마당을 합친 네모. onShop: 그 안이거나 pad 칸 안으로 가까운지
export const SHOP_PADS = [...rects(CHICKEN_AT, [[0, 4.85, 12, 14.3]]), ...rects(ESTATE_AT, [[0, 1.9, 7, 7.4]]), ...rects(COOP_AT, [[0, 1.6, 7, 7.2]]), ...rects(TERMINAL_AT, [[1.5, 1.75, 10.6, 7]]), ...(SCHOOL_AT ? rects(SCHOOL_AT, [[0, 4, 12, 12]]) : [])];
export const onShop = (x, z, pad = 0) => SHOP_PADS.some((s) => depth(s, x, z, pad) > 0);

// 꽁꽁축제 시장(축제장 안 좌표): 가게 7곳과 가게마다 앞에 놓은 테이블. 가게와 의자는 모두 남쪽(+z)을 본다 (fest-market.js 와 함께 쓴다)
export const FEST_SPLIT = 6.4;            // 얼음판 64m 의 왼쪽 60% 는 낚시, 오른쪽 40% 는 시장
export const FEST_GEAR = [-3.2, -13], FEST_SIGN = [9, -13], FEST_POSTER = [-3.2, -15.5];      // 낚시용품 매점 · 시장 간판 · 매점 뒤 축제 간판
export const FEST_STALLS = [[16.8, -13], [24.2, -13], [10.2, -3.5], [17.2, -3.5], [24.2, -3.5], [10.2, 6], [17.2, 6]];
export const FEST_TABLES = FEST_STALLS.flatMap(([x, z], stall) => [-1.6, 1.6].map((dx) => ({ x: x + dx, z: z + 3.6, stall })));

const STATIC = {
  hongcheon: [
    ...rects(HC, [[0, -6, 30, 8], [-20, 13, 9, 0.5], [20, 13, 9, 0.5], [7, 9, 2.8, 0.4, -0.25], ...[-16.4, -9.6, 9.6, 16.4].map((x) => [x, 13, 1.2, 1.2])]),   // 군청, 담장, 게시판, 정문 기둥
    ...dots(HC, [[-2.6, 0.5, 0.25], [2.6, 0.5, 0.25], [-5.8, 0.8, 0.9], [5.8, 0.8, 0.9], ...[[-8, 3], [8, 3], [-15, 7], [15, 7], [-24, 12], [24, 12]].map(([x, z]) => [x, z, 0.25])]),
  ],
  gunchung: [
    ...rects(GC, [-7, 0, 7].flatMap((x) => [4.6, 9.6].map((z) => [x, z - 0.5, 3.4, 2.4]))),   // 책상 + 안쪽 의자
    ...dots(GC, [[-2, 16.6, 0.25], [2, 16.6, 0.25]]),
  ],
  bazaar: [
    ...rects(BZ, [[-9, 31, 3.2, 2.2], [-6.9, 32.2, 1.5, 0.2], [5, 29.5, 3.7, 0.3],
      ...each(4, (i) => [-6.4 + i * 4.3, -3.5, 3.7, 1.9]),                                        // 먹거리 노점
      ...each(5, (i) => [-5.4 + i * 4.3, 3.5, 3.7, 1.9]), ...each(5, (i) => [-5.4 + i * 4.3, 8.3, 3.7, 1.9]),   // 좌판 두 줄
      ...each(5, (i) => [-10 + i * 5.4, -8, 3.7, 1.9])]),
    ...dots(BZ, [[2.5, 30.4, 0.3], [-2.2, 35, 0.15], [2.2, 35, 0.15]]),
  ],
  gmarket: [
    ...rects(GM, [[-7.4, -4, 2.3, 35], [7.4, -4, 2.3, 35], [-7.4, 15, 2.4, 1.8], [7.6, 14.6, 3.7, 0.3]]),       // 양쪽 가게 줄, 거래소, 시세판
    ...dots(GM, [[5.1, 15.5, 0.3], [-5.75, 15.8, 0.3], [-5.6, 14, 0.2], [5.6, 14, 0.2]]),       // 시세 안내원, 거래소 장인, 입구 간판 기둥
  ],
  myfarm: [
    ...rects(MF, [[8.5, -21, 5, 3.6], [-8.95, -21.45, 2, 2]]),                                    // 헛간, 장독대
    ...dots(MF, [[-10.2, 5, 2.4], [10.6, 1, 0.3], [-11.2, 12.5, 0.3], [11.2, 12.5, 0.3]]),       // 연못, 허수아비, 나무
  ],
  festival: [
    ...rects(FE, [[...FEST_GEAR, 4.1, 1.8], ...FEST_STALLS.map((s) => [...s, 4.1, 1.8]), ...FEST_TABLES.map((t) => [t.x, t.z, 1.1, 2.6])]),      // 테이블과 두 의자는 한 네모로(길 찾기를 가볍게)
    ...dots(FE, [[-6.15, 0, 0.2], [6.15, 0, 0.2]].map(([x, z, r]) => [FEST_POSTER[0] + x, FEST_POSTER[1] + z, r])),
    ...dots(FE, [-4, 4].map((x) => [FEST_SIGN[0] + x, FEST_SIGN[1], 0.2])),
  ],
  duchon: [
    ...(SCHOOL_AT ? [...rects(SCHOOL_AT, [[0, 0, 10, 3.4], [-4.6, 6, 0.1, 2.1], [4.6, 6, 0.1, 2.1]]), ...dots(SCHOOL_AT, [[5.6, 2.6, 0.1]])] : []),   // 학교, 골대, 깃대
    ...rects(COOP_AT, [[0, 0, 7, 4], [-2.7, 2.8, 1.2, 1.2], [-0.45, 2.2, 3.1, 0.44]]),      // 농협, 포대, 화분
    ...rects(TERMINAL_AT, [[-2, 0, 4, 3], [-3.75, 1.6, 0.86, 0.46], [3.03, 3.72, 6.15, 2.1], [2.7, -0.05, 2.8, 0.55]]),   // 터미널, 시계탑, 서 있는 버스, 의자
    ...dots(COOP_AT, [[0.6, 4.4, 0.25]]), ...dots(TERMINAL_AT, [[-0.55, 3.9, 0.25]]),      // 농협 직원, 버스 기사
    ...rects(ESTATE_AT, [[0, 0, 6, 3.6], [2.9, 3.2, 1.3, 0.2], [-2.3, 3.3, 1.6, 0.5]]),   // 부동산, 푯말, 화단
    ...rects(CHICKEN_AT, [[0, 0, 11, 4.6], [3.4, 3.8, 2, 0.6, 0.25], [5, 3.4, 0.9, 0.5], [-5, 3.5, 0.7, 0.8], ...chickenYard]), ...dots(CHICKEN_AT, [[...OWNER_SPOT, 0.25]]),   // 치킨집, 자전거, 꽃, 의자, 앞마당 테이블, 주인장
    ...rects({ x: -12.5, z: 17 }, [[0, 0, 4.8, 3.4]]),                                             // 어르신 평상
  ],
};

// live: 지금 그 자리에 있는 것만 막는다 { chief, homes, boxes, fields, compost, mulch, stalls, shop, nature, river }
export function solidsOf(area, live = {}) {
  const list = [...(STATIC[area] ?? [])];
  if (area === 'duchon') {
    for (const h of live.homes ?? []) {
      const { house, chair, fan, boxes } = HOME_SPOTS;
      list.push(...rects(h, [[house.x, house.z, 3.2, 2.6], [chair.x, chair.z, 0.8, 0.7]]), ...dots(h, [[fan.x, fan.z, 0.25], [house.x + 1.5, house.z + 1.9, 0.1]]));
      if (h.key === 'me' && live.boxes) { const n = Math.min(live.boxes, 6); list.push(...rects(h, [[boxes.x, boxes.z - 1.6 + (n - 1) * 0.325, 0.6, n * 0.65]])); }
    }
    if (live.chief) list.push(...dots(live.chief, [[0, 0, 0.35]]));
    list.push(...(live.nature ?? []));                                                             // 나무·바위 (world.js 가 심은 자리)
  }
  if (area === 'myfarm') {
    const pad = 0.1 - BODY;                                                                        // 밭은 가장자리에 바짝 붙어 일하므로 몸 두께를 빼고 막는다
    list.push(...(live.fields ?? []).map((v) => ({ x: v.x, z: v.z, hw: FIELD.w / 2 + pad, hd: FIELD.d / 2 + pad, rot: 0 })));
    if (live.compost) list.push(...rects(MF, [[6.62, -17.4, 1.6, 0.8]]));
    if (live.mulch) list.push(...rects(MF, [[10.3, -17.35, 1.5, 1]]));
  }
  if (area === 'gmarket') PLAZA.forEach(([x, z], i) => { if (live.stalls?.[i]) list.push(...rects(GM, [[x, z - 0.3, 3.4, 1.9]])); });
  if (area === 'fishing' && live.shop) list.push(...rects({ x: live.shop.x, z: live.shop.z - 3.4 }, [[0, 0, 4, 3], [0, 2.1, 1.8, 0.6]]), ...(live.river ?? []));      // 매점, 나무 밑동과 큰 돌(fish-river-rules.js)
  return list;
}

// 몸이 이 안에 들어가면 안 되는 만큼. 안이면 얼마나 깊은지, 밖이면 0
function depth(s, x, z, pad = BODY) {
  if (s.r !== undefined) return Math.max(0, s.r + pad - Math.hypot(x - s.x, z - s.z));
  const [lx, lz] = local(s, x, z);
  return Math.max(0, Math.min(s.hw + pad - Math.abs(lx), s.hd + pad - Math.abs(lz)));
}
export const blocked = (solids, x, z) => solids.some((s) => depth(s, x, z) > 0);

// 가장 가까운 가장자리 바로 바깥
function pushOut(s, x, z, gap = EPS) {
  if (s.r !== undefined) {
    const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz) || 1e-6, k = (s.r + BODY + gap) / d;
    return [s.x + (dx || 1e-6) * k, s.z + dz * k];
  }
  let [lx, lz] = local(s, x, z);
  const w = s.hw + BODY + gap, d = s.hd + BODY + gap;
  if (w - Math.abs(lx) < d - Math.abs(lz)) lx = (lx < 0 ? -1 : 1) * w; else lz = (lz < 0 ? -1 : 1) * d;
  const p = at(s, lx, lz);
  return [p.x, p.z];
}

// (x0,z0)에서 (x,z)로 한 걸음: 막히면 벽을 따라 미끄러진 자리를 돌려준다. 이미 안에 들어가 있던 것(의자에서 일어날 때 등)은 막지 않아 갇히지 않는다
export function step(solids, x0, z0, x, z) {
  const near = solids.filter((s) => depth(s, x, z, BODY + 0.6) > 0 && !depth(s, x0, z0));
  let p = [x, z];
  for (let n = 0; n < 4; n++) {
    const hit = near.find((s) => depth(s, ...p) > 0);
    if (!hit) return p;
    if (hit.r !== undefined && n === 0) {   // 나무에 똑바로 부딪히면 제자리걸음 대신 옆으로 비켜 돈다
      const vx = x - x0, vz = z - z0, side = (hit.x - x0) * vz - (hit.z - z0) * vx >= 0 ? 1 : -1;
      p = [x - vz * side * 0.7, z + vx * side * 0.7];
    }
    if (depth(hit, ...p) > 0) p = pushOut(hit, ...p);
  }
  return near.some((s) => depth(s, ...p) > 0) ? [x0, z0] : p;
}

// 선분이 네모(몸 두께 포함)를 뚫고 지나는지
function crosses(s, ax, az, bx, bz) {
  const [x0, z0] = local(s, ax, az), [x1, z1] = local(s, bx, bz);
  let lo = 0, hi = 1;
  for (const [a, b, h] of [[x0, x1, s.hw + BODY], [z0, z1, s.hd + BODY]]) {
    const d = b - a;
    if (Math.abs(d) < 1e-9) { if (Math.abs(a) >= h) return false; continue; }
    const t0 = (-h - a) / d, t1 = (h - a) / d;
    lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
  }
  return hi - lo > 1e-6;
}

// from 에서 to 까지 네모들을 돌아가는 꺾인 길. 마지막 점이 도착점이다(건물 안을 눌렀으면 그 앞). ok(x,z): 걸어도 되는 땅인지
export function route(solids, from, to, ok = () => true) {
  const all = solids.filter((s) => s.hw !== undefined).map((s) => ({ ...s, r: undefined })), boxes = all.filter((s) => !depth(s, from.x, from.z));
  let goal = [to.x, to.z];
  for (let n = 0; n < 4; n++) { const hit = all.find((s) => depth(s, ...goal) > 0); if (!hit) break; goal = pushOut(hit, ...goal, GAP); }
  const free = (a, b) => !boxes.some((s) => crosses(s, a[0], a[1], b[0], b[1]));
  const start = [from.x, from.z], done = [{ x: goal[0], z: goal[1] }];
  if (free(start, goal)) return done;
  const nodes = [start, goal];
  for (const s of boxes) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = at(s, sx * (s.hw + BODY + GAP), sz * (s.hd + BODY + GAP));
    if (ok(p.x, p.z) && !boxes.some((o) => depth(o, p.x, p.z) > 0)) nodes.push([p.x, p.z]);
  }
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const cost = nodes.map(() => Infinity), prev = [], closed = new Set(); cost[0] = 0;
  for (;;) {
    let i = -1, best = Infinity;
    nodes.forEach((p, k) => { const f = cost[k] + len(p, goal); if (!closed.has(k) && f < best) { best = f; i = k; } });
    if (i < 0) return done;                                  // 길이 없으면 곧장 가다가 벽에서 멈춘다
    if (i === 1) break;
    closed.add(i);
    nodes.forEach((p, k) => { const c = cost[i] + len(nodes[i], p); if (!closed.has(k) && c < cost[k] && free(nodes[i], p)) { cost[k] = c; prev[k] = i; } });
  }
  const path = [];
  for (let k = 1; k !== 0; k = prev[k]) path.unshift({ x: nodes[k][0], z: nodes[k][1] });
  return path;
}
