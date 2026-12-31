// 🪝 강의 물속 루어: 가라앉기, 저킹으로 꺾기, 바닥에 닿기, 돌·자갈에 걸리기. THREE·화면을 쓰지 않는다 (시험: node tools/test-lure.mjs). 값은 모두 게임에 맞춘 임시 값
import { riffleAt } from './sogari-den-rules.js';

export const DIVE = { minnow: { sink: 0.33, lift: 0.35 }, jighead: { sink: 0.65, lift: 0.3 } };      // 가라앉는 빠르기와 감을 때 떠오르는 빠르기(m/초)
export const JERK = { sec: 0.5, pull: 0.6, gap: 0.55, side: { minnow: 1, jighead: 0.7 }, wide: 0.45, show: 3 };
// 저킹: 수심은 그대로 두고 왼쪽, 오른쪽으로 두 번 꺾이며 낚시꾼 쪽으로 온다. 떠오르는 것은 릴링이 한다
// sec: 두 번 꺾이는 시간, pull: 당겨 오는 거리(m), gap: 다시 할 수 있을 때까지(초). 아래는 보이는 것만: side: 꺾이는 정도(무거운 지그헤드는 덜), wide: 강 화면의 줄이 옆으로 가는 폭(m), show: 물속 창의 바닥이 저킹 때 더 흐르는 배수
// 밑걸림. 돌·자갈 바닥에서만: grace 초 넘게 놓아두면 1초에 rest[낮, 밤], 바닥을 끌면 drag 의 확률.
// rest 는 돌바닥에 던져 입질까지 그냥 두면 열 번에 세 번(30%) 걸리게 맞춘 값이다. 입질이 늦은 밤과 천천히 가라앉는 미노우는 바닥에 놓이는 시간이 달라 따로 맞췄다. near: 농부 앞에서는 줄이 서서 안 걸린다(m). free: 빠져나올 확률, sec: 걸려 있는 시간
export const SNAG = { grace: 2, rest: { minnow: [0.0612, 0.0214], jighead: [0.0516, 0.0198] }, drag: 0.1, near: 4, free: 0.3, sec: 1.2 };

export const SHALLOW = 0.05;      // 당긴 루어가 수심이 이보다 얕은 곳으로 끌려오면 낚시가 끝난다(m). 물속 창에서 고기가 수면에 떠 보이는 깊이
export const newDive = () => ({ d: 0, bed: 1, down: false, rest: 0, hop: 0, touches: 0, moved: 0 });
export function startHop(v) { v.hop = JERK.sec; v.rest = 0; }
// 저킹의 지금: 간 거리의 비율 0~1. 두 번 홱 나갔다가 느려진다
export const dartOf = (hop) => { const p = 2 * (1 - hop / JERK.sec), n = Math.min(1, Math.floor(p)); return (n + 1 - (1 - (p - n)) ** 2) / 2; };
// 꺾이는 쪽: 왼쪽 -1, 오른쪽 1, 저킹이 아니면 0
export const sideOf = (hop) => (hop <= 0 ? 0 : hop > JERK.sec / 2 ? -1 : 1);
// 매 장면. bed: 그 자리의 수심(m). 막 바닥에 닿았으면 true
export function stepDive(v, dt, kind, bed, reeling) {
  const { sink, lift } = DIVE[kind], dart = v.hop > 0; v.hop = Math.max(0, v.hop - dt); v.bed = bed;
  v.d += (reeling ? -lift : dart ? 0 : sink) * dt;
  v.d = Math.min(bed, Math.max(0, v.d));
  if (v.d < bed - 0.12) { v.down = false; v.rest = 0; }                            // 확실히 떠야 다시 닿은 것으로 친다. 울퉁불퉁한 바닥에서 되풀이해 울리지 않게
  if (!v.down && !dart && v.d >= bed - 0.005 && bed > 0.12) { v.down = true; v.rest = 0; v.touches++; return true; }
  if (v.down && !dart) v.rest += dt;
  return false;
}
// 물속 창에서 루어가 헤엄치는 모습(보이는 것만, 입질과 무관). rate: 떨림의 빠르기, yaw·roll: 좌우 떨림과 기우뚱(rad), flap: 꼬리의 펄럭임, trail: 훅이 뒤로 눕는 정도(rad)
export const SWIM = {
  minnow: { reel: { rate: 20, yaw: 0.2, roll: 0.5, flap: 0, trail: -0.6 }, fall: { rate: 6, yaw: 0.05, roll: 0.3, flap: 0, trail: 0.2 }, rest: { rate: 2, yaw: 0, roll: 0, flap: 0, trail: 0 } },
  jighead: { reel: { rate: 15, yaw: 0.06, roll: 0.05, flap: 1, trail: 0 }, fall: { rate: 7, yaw: 0.03, roll: 0, flap: 0.6, trail: 0 }, rest: { rate: 2, yaw: 0, roll: 0, flap: 0.12, trail: 0 } },
};
export const newSwim = () => ({ phase: 0, yaw: 0, roll: 0, flap: 0, trail: 0 });
// v: 물속 창에 보내는 정보. v.down 은 한 뼘 떠야 풀려서, 얕은 물에서도 뜨자마자 헤엄치게 실제 높이로 본다. 바닥에 닿은 채 끌면 몸은 덜 떨고, 물고기가 물고 있으면 쉰다
export function stepSwim(s, v, dt) {
  const low = v.d >= v.bed - 0.03, mode = v.state === 'fight' || v.stuck ? 'rest' : v.reeling || v.hop ? 'reel' : low ? 'rest' : 'fall', to = SWIM[v.lure][mode], e = Math.min(1, dt * 8), body = low ? 0.2 : 1;
  s.phase = (s.phase + to.rate * dt) % (Math.PI * 200);
  s.yaw += (to.yaw * body - s.yaw) * e; s.roll += (to.roll * body - s.roll) * e; s.flap += (to.flap - s.flap) * e; s.trail += (to.trail - s.trail) * e;
  return mode;
}
// 가라앉는 중인가. 이때 온 입질이 폴링 바이트
export const sinking = (v, reeling) => !reeling && !v.down && v.hop <= 0 && v.d < v.bed - 0.02;
// 그 자리 바닥이 돌이나 자갈인가. 아니면 모래. rocks: [{ x, z, k, wet }]
export const stonyAt = (id, x, z, rocks) => riffleAt(id, x) > 0.5 || rocks.some((o) => o.wet && Math.hypot(o.x - x, o.z - z) < o.k + 0.8);
// 이번 장면에 걸릴 확률. gap: 농부와 루어 사이(m), night: 밤인가
export function snagChance(v, dt, kind, reeling, stony, gap, night) {
  if (!v.down || v.hop > 0 || !stony || gap < SNAG.near) return 0;      // 저킹은 바닥을 끄는 것으로 세지 않는다
  return 1 - Math.exp(-((reeling ? SNAG.drag : v.rest > SNAG.grace ? SNAG.rest[kind][night ? 1 : 0] : 0) * dt));
}
