// 🧊 꽁꽁낚시 물속 장면의 계산: 찌 깊이, 고기의 자리와 몸짓. THREE·화면을 쓰지 않는다 (시험: node tools/test-underwater.mjs)
// 창 한가운데가 (0, 0), 보이는 넓이는 가로 3 × 세로 2.5. 고기의 자리는 입 끝이고 yaw 0 이면 오른쪽, π 면 왼쪽을 본다
export const WIDE = 3, TALL = 2.5, ICE_Y = 0.99, HOLE = 0.22, FLOOR_Y = -0.97, HOOK = 0.26;      // 얼음 밑면, 구멍 반폭, 바닥, 찌에서 바늘까지
export const depthY = (d) => 0.87 - (d / 100) * 1.56;
export const lengthOf = (cm) => (cm ? 0.62 + cm / 100 : 0.95);
const near = (a, b, k) => a + (b - a) * Math.min(1, k), turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

export const newHunter = () => ({ x: 1.9, y: 0.2, yaw: Math.PI, pitch: 0, wag: 0, hook: { x: 0, y: 0 }, float: 0 });
// 매 장면. v: fishing.view(), t: 흐른 시간. h.hook: 바늘 자리, h.float: 찌 높이, h.wag: 꼬리 치는 박자
export function stepHunter(h, v, dt, t) {
  const by = depthY(v.depth), hy = by - HOOK, hook = h.hook; let beat = 7, sway = 0;
  hook.x = 0; hook.y = hy; h.float = by;
  if (v.state === 'fight') {
    // 걸린 고기: 감을수록 구멍으로 끌려 올라오고, 차고 나갈 때는 머리를 돌려 아래로 달아난다
    const wild = v.surge ? 1 : 0.35, top = ICE_Y - 0.2, side = Math.sin(t * (v.surge ? 5 : 2.2));
    const x = 0.62 * side * (0.4 + v.s) * wild, y = top + (hy - top) * (1 - Math.min(1, v.progress)) + 0.06 * Math.sin(t * 9) * wild;
    const kick = v.kick ?? 0;      // 막 걸렸을 때: 아래로 처박히며 옆으로 내뺀다. 바닥에서 걸렸으면 옆으로만
    h.x = near(h.x, x + (side > 0 ? 0.4 : -0.4) * kick, dt * (9 + 12 * kick)); h.y = near(h.y, Math.max(Math.min(hy, FLOOR_Y + 0.2), y - 0.6 * kick), dt * (9 + 12 * kick));
    h.yaw = turn(h.yaw, side > 0 ? 0.35 : Math.PI - 0.35, dt * 6); h.pitch = near(h.pitch, v.surge || kick > 0.3 ? -0.5 : 0.55, dt * (5 + 12 * kick));
    hook.x = h.x; hook.y = h.y; h.float = Math.max(Math.min(by, h.y + HOOK), h.y + 0.12); beat = v.surge ? 24 : 11; sway = 0.12 * Math.sin(t * 21) * (v.tremble ? 1.6 : wild);      // 차고 나가기 직전에 몸을 부르르 떤다
  } else if (v.state === 'bite') {
    h.x = near(h.x, 0, dt * 12); h.y = near(h.y, hy, dt * 12); h.pitch = near(h.pitch, -0.25, dt * 8); beat = 26; sway = 0.18 * Math.sin(t * 30); hook.y = h.y + 0.03 * Math.sin(t * 30);
  } else {
    const a = v.approach;
    if (a <= 0.25) { h.x -= 0.34 * dt; if (h.x < -2.9) h.x = 1.9; h.y = near(h.y, 0.15 + 0.25 * Math.sin(t * 0.7), dt * 0.8); h.yaw = turn(h.yaw, Math.PI, dt * 3); h.pitch = near(h.pitch, 0.12 * Math.cos(t * 0.7), dt * 2); }
    else {
      // 입질이 가까울수록 미끼 앞을 맴돌다가 톡톡 건드린다
      const side = h.x >= 0 ? 1 : -1, peck = a > 0.6 ? Math.max(0, Math.sin(t * 5)) ** 6 * Math.min(1, (a - 0.6) * 4) : 0, away = (0.5 - a * 0.34) * (1 - peck);
      h.x = near(h.x, side * Math.max(0.03, away), dt * (2 + 12 * peck)); h.y = near(h.y, hy - 0.04 * (1 - peck) + 0.03 * Math.sin(t * 2) * (1 - peck), dt * (2 + 8 * peck)); h.yaw = turn(h.yaw, side > 0 ? Math.PI : 0, dt * 4); h.pitch = near(h.pitch, Math.max(-0.5, Math.min(0.5, (hy - h.y) * 0.8)), dt * 3);
      beat = 6 + 12 * peck; hook.y += 0.035 * peck;
    }
  }
  h.wag += beat * dt; h.sway = sway; return h;
}

// 뒤에서 지나가는 송어 떼. i 번째의 자리
export const SCHOOL = 6;
export function schoolAt(i, t) {
  const z = -0.8 - ((i * 0.37) % 1) * 1.9, dir = i % 2 ? 1 : -1, half = 1.5 - z * 0.36 + 0.9, x = ((((i * 1.37 + t * (0.13 + 0.03 * (i % 3))) / (2 * half)) % 1) * 2 - 1) * half;
  return { x: x * dir, y: 0.45 - ((i * 0.53) % 1) * 0.95 + 0.05 * Math.sin(t * 0.8 + i * 2), z, yaw: dir > 0 ? 0 : Math.PI, size: 0.6 + 0.12 * (i % 3) };
}
