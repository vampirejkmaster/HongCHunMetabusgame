// 🪝 강의 물속 루어: 가라앉기, 저킹으로 튀기, 바닥에 닿기, 돌·자갈에 걸리기. THREE·화면을 쓰지 않는다 (시험: node tools/test-lure.mjs). 값은 모두 게임에 맞춘 임시 값
import { riffleAt } from './sogari-den-rules.js';

export const DIVE_SPOTS = ['mid'];                                                 // 루어가 가라앉는 구간. 다른 구간은 전처럼 물에 떠 있다
export const DIVE = { minnow: { sink: 0.25, lift: 0.35 }, jighead: { sink: 0.9, lift: 0.3 } };      // 가라앉는 빠르기와 감을 때 떠오르는 빠르기(m/초)
export const JERK = { up: 0.7, sec: 0.28, pull: 0.6, gap: 0.45 };                  // 한 번 튀는 높이(m)와 시간, 당겨 오는 거리(m), 다시 할 수 있을 때까지(초)
// 밑걸림. 돌·자갈 바닥에서만: grace 초 넘게 놓아두면 1초에 rest[낮, 밤], 바닥을 끌면 drag 의 확률.
// rest 는 돌바닥에 던져 입질까지 그냥 두면 열 번에 세 번(30%) 걸리게 맞춘 값이다. 입질이 늦은 밤과 천천히 가라앉는 미노우는 바닥에 놓이는 시간이 달라 따로 맞췄다. near: 농부 앞에서는 줄이 서서 안 걸린다(m). free: 빠져나올 확률, sec: 걸려 있는 시간
export const SNAG = { grace: 2, rest: { minnow: [0.067, 0.0225], jighead: [0.049, 0.0194] }, drag: 0.1, near: 4, free: 0.3, sec: 1.2 };

export const newDive = () => ({ d: 0, bed: 1, down: false, rest: 0, hop: 0, touches: 0, moved: 0 });
// 매 장면. bed: 그 자리의 수심(m). 막 바닥에 닿았으면 true
export function stepDive(v, dt, kind, bed, reeling) {
  const { sink, lift } = DIVE[kind], up = Math.min(dt, v.hop); v.hop -= up; v.bed = bed;
  v.d += up > 0 ? -JERK.up * up / JERK.sec : (reeling ? -lift : sink) * dt;
  v.d = Math.min(bed, Math.max(0, v.d));
  if (v.d < bed - 0.12) { v.down = false; v.rest = 0; }                            // 확실히 떠야 다시 닿은 것으로 친다. 울퉁불퉁한 바닥에서 되풀이해 울리지 않게
  if (!v.down && v.d >= bed - 0.005 && bed > 0.12) { v.down = true; v.rest = 0; v.touches++; return true; }
  if (v.down) v.rest += dt;
  return false;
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
