// 🌳 프랙탈 나무의 계산: 가지 하나가 같은 규칙으로 더 작은 가지로 갈라지기를 되풀이한다. THREE·화면을 쓰지 않는다 (시험: node tools/test-tree.mjs)
// 돌려주는 값은 크기 1인 나무 한 그루: { branches: [{ a, b, ra, rb, level }], leaves: [{ p, d, s }] }. 밑동은 (0, 0, 0), 위쪽은 +y
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
export const random = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };
// 쓰는 나무의 씨앗 번호: 한쪽으로 쏠리지 않고 둘레가 고른 것만 골랐다
export const SEEDS = { pine: [11, 48], round: [35, 64, 265, 285] };
// d 에서 tilt 만큼 기울고 d 둘레로 turn 만큼 돌아간 방향
export function lean(d, tilt, turn) {
  const u = unit(cross(d, Math.abs(d[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0])), v = cross(d, u);
  return unit(add(add(d.map((q) => q * Math.cos(tilt)), u, Math.sin(tilt) * Math.cos(turn)), v, Math.sin(tilt) * Math.sin(turn)));
}
// 활엽수: 줄기 → 가지 셋 → 다시 셋 … levels 번 갈라지고, 끝마다 잎 뭉치가 달린다
export function broadleaf(seed, levels) {
  const rand = random(seed), branches = [], leaves = [];
  const grow = (a, d, len, r, level) => {
    const b = add(a, d, len); branches.push({ a, b, ra: r, rb: r * 0.68, level });
    if (level >= levels) { leaves.push({ p: b, d, s: (levels > 2 ? 0.72 : 1.05) * (0.85 + rand() * 0.35) }); return; }
    const turn = rand() * 6.283;
    for (let i = 0; i < 3; i++) grow(b, unit(add(lean(d, 0.5 + rand() * 0.28, turn + i * 2.094 + (rand() - 0.5) * 0.7), [0, 0.16, 0])), len * (level ? 0.72 : 0.37) * (0.88 + rand() * 0.24), r * 0.6, level + 1);
  };
  grow([0, 0, 0], unit([(rand() - 0.5) * 0.12, 1, (rand() - 0.5) * 0.12]), 3.9, 0.3, 0); return { branches, leaves };
}
// 침엽수: 곧은 줄기에 가지가 층층이 돌려나고, 가지마다 같은 모양의 잔가지가 양옆으로 난다. levels 가 크면 층과 잔가지가 촘촘하다
export function conifer(seed, levels) {
  const rand = random(seed), H = 10, branches = [{ a: [0, 0, 0], b: [0, H, 0], ra: 0.3, rb: 0.03, level: 0 }], leaves = [], whorls = levels > 2 ? 9 : 7, arms = levels > 2 ? 7 : 6;
  for (let w = 0; w < whorls; w++) {
    const k = w / (whorls - 1), y = 3.9 + (H - 4.3) * k, reach = 2.35 * (1 - k) ** 0.8 + 0.28, from = rand() * 6.283;
    for (let i = 0; i < arms; i++) {
      const a = from + (i + (rand() - 0.5) * 0.35) * 6.283 / arms, drop = 0.32 - 0.62 * k, d = unit([Math.sin(a), -drop, Math.cos(a)]), len = reach * (0.85 + rand() * 0.25) * 0.95, at = [0, y + rand() * 0.25, 0], tip = add(at, d, len);
      if (levels > 2) branches.push({ a: at, b: add(at, d, len * 0.75), ra: 0.055 * (1 - 0.6 * k), rb: 0.015, level: 1 });
      leaves.push({ p: at, d, s: len, tip });
    }
  }
  leaves.push({ p: [0, H - 0.6, 0], d: [0, 1, 0], s: 0.9, tip: [0, H + 0.3, 0] }); return { branches, leaves };
}
