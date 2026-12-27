// 🪨 쏘가리 은신처의 계산: 돌틈 자리, 돌 사이를 도는 길, 루어를 덮치는 시간. THREE·화면을 쓰지 않는다 (시험: node tools/test-sogari-den.mjs)
// 자리: [x, 강 가운데(0)에서 물가(±1)까지]. 낚시터에 들어서면 보이는 곳에 둔다. 쏘가리가 드문 상류는 적다
const SPOT = {
  down: [[-24, 0.3], [-9, 0.45], [5, 0.2], [20, 0.4]],
  mid: [[-27, 0.35], [-15, 0.1], [-4, 0.45], [9, 0.05], [21, 0.4]],
  up: [[-19, 0.2], [-5, 0.35], [11, 0.1]],
};
export const LOOP = 1.95, DEN_PASS = 3.2;      // 큰 돌을 도는 길의 반지름, 루어가 이만큼 가까이 지나가면 알아챈다
// 은신처마다 큰 돌 하나와 그 둘레의 작은 돌 셋. 쏘가리는 그 사이(돌틈)로 돈다
export const densOf = (id, midOf, halfOf) => SPOT[id].map(([x, v], i) => ({ x, z: midOf(x) + v * halfOf(x), a: i * 1.7 }));
export const denRocks = (dens) => dens.flatMap((d) => [{ x: d.x, z: d.z, k: 1.15, wet: true, r: d.a }, ...[0, 2.2, 4.1].map((b, i) => ({ x: d.x + 3.05 * Math.cos(d.a + b), z: d.z + 3.05 * Math.sin(d.a + b), k: 0.62 + 0.1 * i, wet: true, r: d.a + b }))]);
// 돌틈을 도는 자리와 머리 방향. 멈칫멈칫 돈다
export function loopAt(d, t) {
  const w = t * 0.42 + d.a * 3, a = w + 0.75 * Math.sin(w * 2);
  return { x: d.x + LOOP * Math.cos(a), z: d.z + LOOP * Math.sin(a), dx: -Math.sin(a), dz: Math.cos(a) };
}
// 가장 가까운 은신처 { i, dist }. skip(i) 는 비어 있는 곳
export function nearestDen(dens, x, z, skip = () => false) {
  let best = null;
  dens.forEach((d, i) => { const dist = Math.hypot(d.x - x, d.z - z); if (!skip(i) && (!best || dist < best.dist)) best = { i, dist }; });
  return best;
}
export const strikeSec = (dist) => Math.min(1.1, Math.max(0.4, dist / 14));      // 덮치는 데 걸리는 시간. 멀리서 오면 조금 더
export const AWAY_SEC = 45;                                                      // 잡힌 쏘가리의 돌틈은 이만큼 비어 있다
export const LEAP_SEC = 0.6;
export const leapAt = (t) => (t > 0 && t < LEAP_SEC ? Math.sin(Math.PI * t / LEAP_SEC) : 0);      // 물 위로 솟은 정도 0~1
export const followAt = (t) => (t > 0 && t < 2 ? 0.8 * Math.sin(Math.PI * t / 2) ** 2 : 0);       // 물지 않을 때: 따라오다 돌아간다
