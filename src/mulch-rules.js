// 멀칭 비닐의 모양. 이랑 높이와, 동물이 망가뜨린 비닐의 구멍·말린 자락·조각 (화면 없이 계산만 한다)
export const RIDGES = [-1.28, -0.43, 0.43, 1.28];    // 이랑(비닐 두둑)의 z 자리
export const RIDGE_H = 0.3;                          // 비닐 두둑의 높이 (반원이라 폭의 반과 같다)
const NX = 72, NA = 12;

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
// 구멍 [x, 둘레 각도, x 반지름, 각도 반지름]. 두더지: 크게 터짐 / 쥐: 작게 갉은 자국 여럿 / 고양이: 나란한 발톱 자국 세 줄
const HOLES = {
  mole: (r, half) => [-1, 1].map((s) => [s * half * (0.3 + r() * 0.4), 1.2 + r() * 0.8, 0.42 + r() * 0.2, 0.85]),
  rat: (r, half) => Array.from({ length: 11 }, (_, i) => [half * ((i + 0.2 + r() * 0.6) / 5.5 - 1), 0.5 + r() * 2.1, 0.1 + r() * 0.1, 0.28 + r() * 0.2]),
  cat: (r, half) => [-1, 1].flatMap((s) => { const x = s * half * (0.3 + r() * 0.4); return [0.95, 1.55, 2.15].map((a, i) => [x + i * 0.12, a, 0.5 + r() * 0.2, 0.17]); }),
};
// 망가진 비닐 한 밭: { pos, index, holes }. holes 는 이랑마다의 구멍 자리다 (두더지 흙더미를 여기에 놓는다)
export function tornMulch(kind, len) {
  const r = rng({ mole: 11, rat: 23, cat: 37 }[kind]), half = len / 2, pos = [], index = [], holes = [];
  for (const z of RIDGES) {
    const hs = HOLES[kind](r, half), base = pos.length / 3; holes.push(...hs.map(([x, a]) => ({ x, z, a })));
    const far = (x, a) => Math.min(...hs.map(([hx, ha, rx, ra]) => Math.hypot((x - hx) / rx, (a - ha) / ra)));      // 1보다 작으면 구멍 안
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NA; j++) {
      let x = -half + len * i / NX, a = Math.PI * j / NA; const d = far(x, a), lift = Math.min(1, Math.max(0, (1.5 - d) / 0.5)) * (0.03 + r() * 0.06), R = RIDGE_H + lift;      // 찢어진 가장자리는 들뜬다
      if (d < 1) {      // 구멍 안에 든 점은 구멍 둘레로 밀어내 가장자리가 계단처럼 보이지 않게 한다
        const [hx, ha, rx, ra] = hs.find(([hx, ha, rx, ra]) => Math.hypot((x - hx) / rx, (a - ha) / ra) === d), k = (0.88 + r() * 0.2) / Math.max(d, 0.01);
        x = Math.min(half, Math.max(-half, hx + (x - hx) * k)); a = Math.min(Math.PI, Math.max(0, ha + (a - ha) * k));
      }
      pos.push(x, Math.max(0.005, Math.sin(a) * R), z + Math.cos(a) * R);
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) {
      if (far(-half + len * (i + 0.5) / NX, Math.PI * (j + 0.5) / NA) < 1) continue;
      const a = base + i * (NA + 1) + j, b = a + NA + 1; index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  for (let i = 0; i < 14; i++) {      // 고랑에 떨어진 비닐 조각
    const x = (r() - 0.5) * len, z = [-0.855, 0, 0.855][i % 3] + (r() - 0.5) * 0.12, t = r() * 6.28, s = 0.07 + r() * 0.09, n = pos.length / 3;
    for (let k = 0; k < 4; k++) pos.push(x + Math.cos(t + k * 1.57) * s * (k % 2 ? 0.6 : 1), 0.015 + r() * 0.06, z + Math.sin(t + k * 1.57) * s * (k % 2 ? 0.6 : 1));
    index.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  return { pos, index, holes };
}
