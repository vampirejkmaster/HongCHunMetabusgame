// 🌊 물 흐름 지도(플로우맵)의 계산: 자리마다 물이 가는 쪽과 빠르기, 흰 물거품, 깊이. THREE·화면을 쓰지 않는다 (시험: node tools/test-water.mjs)
import { nearestOn } from './nine-walk.js';

const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// line: 물길 가운데 선, half: 물길 반폭(숫자 또는 자리 (x, z) 마다 다른 값을 주는 함수), shelf: 물가에서 가장 깊은 곳까지의 거리, pool: { x, z, r } 소, fall: { x, z } 폭포가 떨어지는 자리, rocks: [{ x, z, r }] 물에 잠긴 바위
// → at(x, z) = { vx, vz, foam 0~1, deep 0~1 }. 빠르기 1 이 물길 한가운데의 물살
export function makeFlow({ line, half, pool = null, fall = null, rocks = [], shelf = pool ? 3.5 : 1.6 }) {
  const halfAt = typeof half === 'function' ? half : () => half;
  return (x, z) => {
    const { d, dx: lx, dz: lz } = nearestOn(line, x, z), half = halfAt(x, z), k = Math.max(0.12, 1 - 0.85 * (d / half) ** 2);
    let vx = lx * k, vz = lz * k, edge = d - half, foam = 0;
    if (pool) {
      const e = Math.hypot(x - pool.x, z - pool.z) - pool.r, inside = 1 - ramp(-2, 1.5, e);
      vx *= 1 - 0.7 * inside; vz *= 1 - 0.7 * inside; edge = Math.min(edge, e);       // 깊은 소에서는 느리다
      if (fall) {                                                                      // 떨어진 물은 사방으로 밀려난다
        const fx = x - fall.x, fz = z - fall.z, r = Math.hypot(fx, fz) || 1e-6, push = inside * 1.1 / (1 + 0.3 * r);
        vx += fx / r * push; vz += fz / r * push; foam = 1 - ramp(0.8, 5.5, r);
      }
    }
    foam = Math.max(foam, 0.3 * ramp(-0.5, 0.1, edge));
    if (edge < 2) for (const o of rocks) {      // 물 밖의 점은 그리지 않으므로 바위를 보지 않는다
                                                              // 바위에 부딪히면 옆으로 돌아간다 (원기둥을 도는 물)
      const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > o.r * o.r * 16) continue; const r = Math.hypot(dx, dz) || 1e-6;
      const v = Math.hypot(vx, vz) || 1e-6, along = (dx * vx + dz * vz) / v, side = Math.abs(dx * vz - dz * vx) / v, q = (o.r / Math.max(r, o.r)) ** 2, n = (vx * dx + vz * dz) / r;
      const wake = ramp(-1.6, -0.9, along / o.r) * (1 - ramp(0.8, 3.8, along / o.r)) * (1 - ramp(0.7, 1.4, side / o.r));
      foam = Math.max(foam, 0.75 * wake * Math.min(1, v * 1.4));
      vx -= q * (2 * n * dx / r - vx); vz -= q * (2 * n * dz / r - vz);
    }
    const over = Math.max(1, Math.hypot(vx, vz) / 1.7);
    return { vx: vx / over, vz: vz / over, foam, deep: ramp(0.1, shelf, -edge), edge };
  };
}

// 두 물줄기가 만나는 곳: 더 깊이 들어온 쪽을 따르고 흐름은 섞는다. 물가의 거품이 물 한가운데에 남지 않는다
export function joinFlow(a, b) {
  return (x, z) => { const p = a(x, z), q = b(x, z), main = p.edge < q.edge ? p : q, u = Math.max(0, -p.edge), v = Math.max(0, -q.edge), n = u + v; return n ? { ...main, vx: (p.vx * u + q.vx * v) / n, vz: (p.vz * u + q.vz * v) / n } : main; };
}

// 물이 있는 자리만 덮는 바둑판 그물: { pos: [x, z, …], flow: [vx, vz, foam, deep, …], index }. pad: 물가 밖으로 넘치는 폭(땅에 가려진다)
// half 가 함수면 wide 에 가장 넓은 반폭을 적는다. 물줄기가 여럿이면 lines 와 at(joinFlow 의 값)을 준다
export function flowGrid(opt, { step = 0.45, pad = 0.9 } = {}) {
  const at = opt.at ?? makeFlow(opt), lines = opt.lines ?? [opt.line], cells = new Set(), pos = [], flow = [], index = [], ids = new Map(), R = (opt.wide ?? opt.half) + pad + step;
  const cover = (cx, cz, r) => { for (let i = Math.floor((cx - r) / step); i * step < cx + r; i++) for (let j = Math.floor((cz - r) / step); j * step < cz + r; j++) cells.add(i + ',' + j); };
  for (const line of lines) for (const [x, z] of line) cover(x, z, R);
  for (const line of lines) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / R); for (let k = 1; k < n; k++) cover(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, R); }
  if (opt.pool) cover(opt.pool.x, opt.pool.z, opt.pool.r + pad + step);
  const corner = (i, j) => {
    const key = i + ',' + j; let o = ids.get(key);
    if (!o) { const f = at(i * step, j * step); ids.set(key, o = { id: -1, f, x: i * step, z: j * step }); }
    return o;
  };
  const use = (o) => { if (o.id < 0) { o.id = pos.length / 2; pos.push(o.x, o.z); flow.push(o.f.vx, o.f.vz, o.f.foam, o.f.deep); } return o.id; };
  for (const key of cells) {
    const [i, j] = key.split(',').map(Number), c = [corner(i, j), corner(i, j + 1), corner(i + 1, j), corner(i + 1, j + 1)];
    if (Math.min(...c.map((o) => o.f.edge)) > pad) continue;
    const [a, b, e, f] = c.map(use); index.push(a, b, e, e, b, f);
  }
  return { pos, flow, index };
}
