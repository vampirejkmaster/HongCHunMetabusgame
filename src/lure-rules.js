// 🪝 강의 물속 루어: 가라앉기, 저킹으로 튀기, 바닥에 닿기, 돌·자갈에 걸리기. THREE·화면을 쓰지 않는다 (시험: node tools/test-lure.mjs). 값은 모두 게임에 맞춘 임시 값
import { riffleAt } from './sogari-den-rules.js';

export const DIVE = { minnow: { sink: 0.33, lift: 0.35 }, jighead: { sink: 0.65, lift: 0.3 } };      // 가라앉는 빠르기와 감을 때 떠오르는 빠르기(m/초)
export const JERK = { up: 0.4, least: 0.03, top: 0.45, sec: 0.28, pull: 0.6, gap: 0.45 };
// 저킹 up: 바닥 가까이에서 한 번 튀는 높이(m), least: 위쪽에서 까딱이는 높이, top: 거듭해도 수심의 이 비율보다 위로는 거의 안 뜬다, sec: 튀는 시간, pull: 당겨 오는 거리(m), gap: 다시 할 수 있을 때까지(초)
// 밑걸림. 돌·자갈 바닥에서만: grace 초 넘게 놓아두면 1초에 rest[낮, 밤], 바닥을 끌면 drag 의 확률.
// rest 는 돌바닥에 던져 입질까지 그냥 두면 열 번에 세 번(30%) 걸리게 맞춘 값이다. 입질이 늦은 밤과 천천히 가라앉는 미노우는 바닥에 놓이는 시간이 달라 따로 맞췄다. near: 농부 앞에서는 줄이 서서 안 걸린다(m). free: 빠져나올 확률, sec: 걸려 있는 시간
export const SNAG = { grace: 2, rest: { minnow: [0.0612, 0.0214], jighead: [0.0516, 0.0198] }, drag: 0.1, near: 4, free: 0.3, sec: 1.2 };

export const SHALLOW = 0.05;      // 당긴 루어가 수심이 이보다 얕은 곳으로 끌려오면 낚시가 끝난다(m). 물속 창에서 고기가 수면에 떠 보이는 깊이
export const newDive = () => ({ d: 0, bed: 1, down: false, rest: 0, hop: 0, up: 0, touches: 0, moved: 0 });
// 저킹 한 번. 바닥에서 가장 크게 뜨고 위로 갈수록 적게 떠서, 거듭해도 수면까지 오르지 않는다
export const hopOf = (d, bed) => Math.max(JERK.least, Math.min(0.3 * bed, d - 0.35 * bed, JERK.least + (JERK.up - JERK.least) * Math.min(1, Math.max(0, (d / Math.max(bed, 0.01) - JERK.top) / 0.3))));
export function startHop(v) { v.up = hopOf(v.d, v.bed); v.hop = JERK.sec; v.down = false; v.rest = 0; }
// 매 장면. bed: 그 자리의 수심(m). 막 바닥에 닿았으면 true
export function stepDive(v, dt, kind, bed, reeling) {
  const { sink, lift } = DIVE[kind], up = Math.min(dt, v.hop); v.hop -= up; v.bed = bed;
  v.d += up > 0 ? -v.up * up / JERK.sec : (reeling ? -lift : sink) * dt;
  v.d = Math.min(bed, Math.max(0, v.d));
  if (v.d < bed - 0.12) { v.down = false; v.rest = 0; }                            // 확실히 떠야 다시 닿은 것으로 친다. 울퉁불퉁한 바닥에서 되풀이해 울리지 않게
  if (!v.down && up <= 0 && v.d >= bed - 0.005 && bed > 0.12) { v.down = true; v.rest = 0; v.touches++; return true; }
  if (v.down) v.rest += dt;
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
  if (!v.down || !stony || gap < SNAG.near) return 0;
  return 1 - Math.exp(-((reeling ? SNAG.drag : v.rest > SNAG.grace ? SNAG.rest[kind][night ? 1 : 0] : 0) * dt));
}
