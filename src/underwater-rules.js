// 🧊 꽁꽁낚시 물속 장면의 계산: 미끼 깊이, 입질 단계, 찌와 고기의 몸짓. 게임 화면의 찌(fishing.js)도 같은 단계를 쓴다. THREE·화면을 쓰지 않는다 (시험: node tools/test-underwater.mjs)
// 창 한가운데가 (0, 0), 보이는 넓이는 가로 2.1 × 세로 2.5. 고기의 자리는 입 끝이고 yaw 0 이면 오른쪽, π 면 왼쪽을 본다
import { DIG } from './fishing-rules.js';
export const WIDE = 2.1, TALL = 2.5, ICE_Y = 0.99, HOLE = 0.22, FLOOR_Y = -0.97, HOOK = 0.26, FLOAT_Y = 0.95;      // 얼음 밑면, 구멍 반폭, 바닥, 깊이 0 에서 바늘까지, 물에 뜬 찌
export const depthY = (d) => 0.87 - (d / 100) * 1.56;
export const lengthOf = (cm) => (cm ? 0.62 + cm / 100 : 0.95);
const near = (a, b, k) => a + (b - a) * Math.min(1, k), turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

// 입질까지 얼마나 왔나(0~1) → 단계: 잔잔 calm · 다가옴 near · 흥미 curious · 툭툭 peck
export const iceStage = (a) => (a < 0.25 ? 'calm' : a < 0.45 ? 'near' : a < 0.65 ? 'curious' : 'peck');
// 툭툭 치는 세기 0~1. 시간이 아니라 단계로 세 번을 정해, 입질이 빨라도 늘 보인다
export const peckAt = (a) => { const d = Math.min(...[0.71, 0.82, 0.93].map((c) => Math.abs(a - c))) / 0.045; return d < 1 ? (1 - d * d) ** 2 : 0; };
// 얼음구멍의 찌: { y: 물에서 오르내린 높이(m), tilt: 기울기, x: 끌려간 쪽(-1~1), power: 파장의 세기 0~1 }. v: fishing.view()
export function floatAt(v, t) {
  if (v.state === 'fight') return { y: -0.07 - 0.2 * (v.kick ?? 0) - (v.surge ? 0.06 : 0) + 0.02 * Math.sin(t * 11), tilt: -0.5 * v.dir, x: v.dir * (v.surge ? 1 : 0.55), power: v.surge ? 1 : 0.6 };
  if (v.state === 'bite') return { y: -0.27 + 0.02 * Math.sin(t * 26), tilt: 0, x: 0, power: 1 };      // 쑥 들어간다: 누르라는 신호
  const stage = iceStage(v.approach), peck = peckAt(v.approach), rest = 0.008 * Math.sin(t * 2.4);
  if (stage === 'calm') return { y: rest, tilt: 0, x: 0, power: 0.05 };
  if (stage === 'near') return { y: rest, tilt: 0.16 * Math.sin(t * 1.6), x: 0, power: 0.2 };
  if (stage === 'curious') return { y: 0.022 * Math.sin(t * 5), tilt: 0.2 * Math.sin(t * 2.5), x: 0, power: 0.35 };
  return { y: rest - 0.09 * peck, tilt: 0.12 * peck, x: 0, power: 0.3 + 0.35 * peck };
}

// 강의 루어 창: 물 위 0 ~ 바닥 1 을 창의 높이로. 바닥은 늘 창 아래에 있고, 눈금의 숫자가 그 자리 수심에 맞춰 바뀐다
// 루어를 그리는 배율. CAST_SIZE: 강 화면. LURE_SIZE: 물속 창. 작은 창에서도 색과 모양이 보이게 키우고, 물고기가 물면(held) 고기보다 커 보이지 않게 줄인다. LURE_LOW 는 키운 미노우의 훅이 모래에 묻히지 않는 높이
export const CAST_SIZE = { minnow: 1.4, jighead: 1.15 }, LURE_SIZE = { minnow: 1.2, jighead: 1, held: 0.62 };
// 강의 세로 화면: 물속 창의 높이(px, 너비는 1.55배)와, 창이 커진 만큼 사람과 강을 위로 올리는 정도. 낮거나 좁은 화면에서는 저절로 준다
export const winHeight = (w, h) => Math.round(Math.min(Math.max(110, Math.min(236, 0.626 * h - 208)), (w - 24) / 1.55));
export const LIFT = { pitch: 0.16, sec: 0.6, stack: 178 };      // stack: 화면 맨 아래에서 창을 뺀 버튼·줄 막대·안내 글 한 줄의 높이와 틈
// 사람 발이 안내 글 위에 오도록 올리는 px. dist, pitch: 카메라의 거리와 각도. 큰 화면은 이미 자리가 있어 덜 올린다
export const liftPx = (w, h, dist, pitch) => { const foot = h / 2 + h * 1.072 * 1.2 * Math.cos(pitch) / (dist + 1.2 * Math.sin(pitch)); return Math.max(0, Math.min(0.26 * h, foot - (h - LIFT.stack - winHeight(w, h)) + 8)); };
export const SURFACE = 0.92, LURE_LOW = FLOOR_Y + 0.24;
export const lureY = (k) => SURFACE - 0.04 + (LURE_LOW - SURFACE + 0.04) * Math.min(1, Math.max(0, k));
// 옆으로 끝없이 이어지는 바닥 두 장(하나는 거울에 비친 모양)의 자리. s: 지나온 길
export const TILE = 8;
export const tilesAt = (s) => [0, TILE].map((o) => ((((o - s + TILE) % (2 * TILE)) + 2 * TILE) % (2 * TILE)) - TILE);
export const newHunter = () => ({ x: 1.9, y: 0.2, yaw: Math.PI, pitch: 0, wag: 0, hook: { x: 0, y: 0 }, float: FLOAT_Y, fx: 0, tilt: 0 });
// 매 장면. v: fishing.view(), t: 흐른 시간. h.hook: 바늘 자리, h.float·h.fx·h.tilt: 찌, h.wag: 꼬리 치는 박자
export function stepHunter(h, v, dt, t) {
  const by = depthY(v.depth), hy = v.hookY ?? by - HOOK, hook = h.hook; let beat = 7, sway = 0;
  hook.x = 0; hook.y = hy;
  const f = floatAt(v, t); h.float = FLOAT_Y + 0.7 * f.y; h.fx = near(h.fx, 0.11 * f.x, dt * 9); h.tilt = near(h.tilt, f.tilt, dt * 9);
  if (v.state === 'fight' && v.rock) {
    // 돌틈으로 파고드는 고기: 왼쪽 바위틈을 보면 돌틈, 오른쪽 줄을 보면 낚시꾼 쪽. dig 는 fishing-rules.js 의 머리 방향
    const away = Math.min(1, v.dig / DIG.start), deep = Math.max(0, (v.dig - DIG.start) / (1 - DIG.start)), wild = v.surge ? 1 : 0.35, low = FLOOR_Y + 0.24;
    const x = 0.42 - 0.62 * away - 0.5 * deep + 0.04 * Math.sin(t * 5) * wild, up = hy + (SURFACE - 0.25 - hy) * Math.min(1, v.progress) * 0.8;
    h.x = near(h.x, x, dt * 7); h.y = near(h.y, Math.max(low, up + (low - up) * (0.55 * away + 0.45 * deep)) + 0.03 * Math.sin(t * 9) * wild, dt * 7);
    h.yaw = turn(h.yaw, 0.3 + (Math.PI - 0.5) * away, dt * 9); h.pitch = near(h.pitch, 0.4 - 0.75 * away, dt * 7);
    hook.x = h.x; hook.y = h.y; beat = away > 0 ? 24 : 11; sway = 0.12 * Math.sin(t * 21) * (0.35 + 0.65 * away);
  } else if (v.state === 'fight') {
    // 걸린 고기: 감을수록 구멍으로 끌려 올라오고, 차고 나갈 때는 머리를 돌려 아래로 달아난다
    const wild = v.surge ? 1 : 0.35, top = ICE_Y - 0.2, side = v.dir * (0.75 + 0.25 * Math.sin(t * (v.surge ? 5 : 2.2)));      // 쪽(dir)은 게임 화면의 찌와 같다
    const x = 0.42 * side * (0.4 + v.s) * wild, y = top + (hy - top) * (1 - Math.min(1, v.progress)) + 0.06 * Math.sin(t * 9) * wild;
    const kick = v.kick ?? 0;      // 막 걸렸을 때: 아래로 처박히며 옆으로 내뺀다. 바닥에서 걸렸으면 옆으로만
    h.x = near(h.x, x + v.dir * 0.2 * kick, dt * (9 + 12 * kick)); h.y = near(h.y, Math.max(Math.min(hy, FLOOR_Y + 0.2), y - 0.6 * kick), dt * (9 + 12 * kick));
    h.yaw = turn(h.yaw, side > 0 ? 0.35 : Math.PI - 0.35, dt * 6); h.pitch = near(h.pitch, v.surge || kick > 0.3 ? -0.5 : 0.55, dt * (5 + 12 * kick));
    hook.x = h.x; hook.y = h.y; h.float = Math.max(h.float, h.y + 0.02); beat = v.surge ? 24 : 11; sway = 0.12 * Math.sin(t * 21) * (v.tremble ? 1.6 : wild);      // 차고 나가기 직전에 몸을 부르르 떤다
  } else if (v.state === 'bite') {
    h.x = near(h.x, 0, dt * 12); h.y = near(h.y, hy, dt * 12); h.pitch = near(h.pitch, -0.25, dt * 8); beat = 26; sway = 0.18 * Math.sin(t * 30); hook.y = h.y + 0.03 * Math.sin(t * 30);
  } else if (v.kind === 'river') {
    // 이끌려 온 쏘가리: 접근 → 관찰 → 호기심. 아무도 없으면 창 밖으로 나간다
    const n = v.lured, gone = n < 0, poke = n === 2 ? Math.max(0, Math.sin(t * 4)) : 0, x = gone ? 2.8 : [0.85, 0.6, 0.3][n] - 0.17 * poke;
    h.x = near(h.x, x, dt * (n === 2 ? 7 : 1.6)); h.y = near(h.y, hy + (gone ? 0.3 : n === 1 ? 0.12 * Math.sin(t * 1.3) : 0), dt * 3);
    h.yaw = turn(h.yaw, gone ? 0 : Math.PI, dt * 5); h.pitch = near(h.pitch, 0, dt * 3); beat = 5 + 9 * poke;
  } else {
    const a = v.approach;
    if (a <= 0.25) { h.x -= 0.34 * dt; if (h.x < -2.9) h.x = 1.9; h.y = near(h.y, 0.15 + 0.25 * Math.sin(t * 0.7), dt * 0.8); h.yaw = turn(h.yaw, Math.PI, dt * 3); h.pitch = near(h.pitch, 0.12 * Math.cos(t * 0.7), dt * 2); }
    else {
      // 입질이 가까울수록 미끼 앞을 맴돌다가 톡톡 건드린다
      const side = h.x >= 0 ? 1 : -1, peck = peckAt(a), away = (0.5 - a * 0.34) * (1 - peck);
      h.x = near(h.x, side * Math.max(0.03, away), dt * (2 + 16 * peck)); h.y = near(h.y, hy - 0.04 * (1 - peck) + 0.03 * Math.sin(t * 2) * (1 - peck), dt * (2 + 8 * peck)); h.yaw = turn(h.yaw, side > 0 ? Math.PI : 0, dt * 4); h.pitch = near(h.pitch, Math.max(-0.5, Math.min(0.5, (hy - h.y) * 0.8)), dt * 3);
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
