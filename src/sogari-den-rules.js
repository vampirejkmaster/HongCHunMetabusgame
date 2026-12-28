// 🪨 쏘가리 자리의 계산: 소·상목·여울·하목, 계절과 시각에 따라 머무는 곳, 헤엄치는 길, 루어를 덮치는 시간. THREE·화면을 쓰지 않는다 (시험: node tools/test-sogari-den.mjs)
import { random } from './tree-rules.js';

const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// 물은 +x 로 흐른다. 여울(얕고 빠른 자갈밭)의 가운데 x 와 길이의 절반. 여울과 여울 사이가 소(깊고 느린 물)
const RIFFLES = [-50, 4, 58], LONG = { down: 6, mid: 8, up: 10 };
export const riffleAt = (id, x) => Math.max(...RIFFLES.map((c) => 1 - ramp(LONG[id] - 2, LONG[id] + 3, Math.abs(x - c))));
export const poolAt = (id, x) => ramp(LONG[id] + 5, LONG[id] + 13, Math.min(...RIFFLES.map((c) => Math.abs(x - c))));
// 상목: 여울이 시작되기 바로 위, 하목: 여울이 끝나 물살이 퍼지는 곳
export const ZONE = { pool: '소', head: '상목', riffle: '여울', tail: '하목' };

// 쏘가리 자리 { zone, x, z, a }. v: 강 가운데(0)에서 낚시하는 쪽 물가(1)까지
export function spotsOf(id, midOf, halfOf) {
  const L = LONG[id], put = (zone, x, v, i) => ({ zone, x, z: midOf(x) + v * halfOf(x), a: i * 1.7 });
  return [['pool', -23, 0.3], ['pool', 28, 0.3], ['head', 4 - L - 2.5, 0.35], ['head', 4 - L - 3.5, -0.1], ['riffle', 1, 0.4], ['riffle', 7, 0.15], ['tail', 4 + L + 2.5, 0.4], ['tail', 4 + L + 4, 0]].map(([zone, x, v], i) => put(zone, x, v, i));
}
export const LOOP = 2.15, PASS = 3.4;      // 돌틈을 도는 길의 반지름, 루어가 이만큼 가까이 지나가면 알아챈다
// 소의 돌틈: 큰 돌 하나와 둘레의 작은 돌 셋. 낚시하는 쪽(+z)은 틔워 헤엄치는 모습이 보인다
const denRocks = (spots) => spots.filter((d) => d.zone === 'pool').flatMap((d) => [{ x: d.x, z: d.z, k: 1.15, wet: true, r: d.a }, ...[0.1, -1.7, 3.3].map((b, i) => ({ x: d.x + 3.5 * Math.cos(b), z: d.z + 3.5 * Math.sin(b), k: 0.55 + 0.08 * i, wet: true, r: d.a + b }))]);
// 여울의 자갈: 물 위로 조금 나온 작은 돌
const riffleRocks = (id, midOf, halfOf) => { const rand = random(83 + LONG[id]); return RIFFLES.flatMap((c) => Array.from({ length: LONG[id] * 4 }, () => { const x = c + (rand() * 2 - 1) * LONG[id]; return { x, z: midOf(x) + (rand() * 2 - 1) * (halfOf(x) - 0.8), k: 0.16 + rand() * 0.26, wet: true, r: rand() * 6 }; })); };
// 물속 돌을 다시 놓는다: 쏘가리가 헤엄치는 자리는 비우고, 돌틈과 자갈을 더한다
export function rocksWith(id, rocks, spots, midOf, halfOf) {
  const clear = (o) => !o.wet || spots.every((d) => Math.hypot(o.x - d.x, o.z - d.z) > (d.zone === 'pool' ? 4.6 : 2.4) + o.k);
  return [...[...rocks, ...riffleRocks(id, midOf, halfOf)].filter(clear), ...denRocks(spots)];
}

// 계절과 시각에 따라 쏘가리가 있는 곳(앞쪽부터). 웹의 낚시 자료를 간추린 것이라 실제 강과는 다를 수 있다
// 봄: 여울 옆 깊은 곳 → 밤에 자갈 여울 / 여름: 낮에는 소의 돌틈, 어두우면 여울, 새벽에는 소와 여울의 경계 / 가을: 여울 머리(상목) / 겨울: 소에서 거의 움직이지 않는다
const WHERE = {
  spring: { dawn: ['tail', 'riffle'], day: ['pool', 'tail'], dusk: ['tail', 'riffle'], night: ['riffle', 'tail'] },
  summer: { dawn: ['head', 'riffle'], day: ['pool'], dusk: ['riffle', 'head'], night: ['riffle', 'tail'] },
  autumn: { dawn: ['head', 'tail'], day: ['pool', 'head'], dusk: ['head', 'tail'], night: ['riffle', 'head'] },
  winter: { dawn: ['pool'], day: ['pool'], dusk: ['pool'], night: ['pool'] },
};
export const phaseOf = (hour) => (hour >= 4 && hour < 7 ? 'dawn' : hour >= 7 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'dusk' : 'night');
export const zonesAt = (season, hour) => (WHERE[season] ?? WHERE.summer)[phaseOf(hour)];
export const zoneText = (season, hour) => zonesAt(season, hour).map((z) => (z === 'pool' ? '소의 돌틈' : ZONE[z])).join('·');
export const COUNT = { down: 3, mid: 4, up: 2 };      // 구간마다 보이는 쏘가리 수(많아야)
// 지금 쏘가리가 있는 자리 번호들. 두 곳에 번갈아 나눈다
export function placesNow(id, spots, season, hour) {
  const lists = zonesAt(season, hour).map((z) => spots.flatMap((s, i) => (s.zone === z ? [i] : [])));
  return [0, 1].flatMap((n) => lists.flatMap((l) => l[n] ?? [])).slice(0, COUNT[id]);
}
// 움직임의 빠르기와 알아채는 거리: 겨울에는 굼뜨고, 여름 한낮에는 쉰다
export const paceAt = (season, hour) => (season === 'winter' ? 0.3 : season === 'summer' && phaseOf(hour) === 'day' ? 0.6 : 1);
export const passOf = (season) => (season === 'winter' ? 2.6 : PASS);

// 헤엄치는 자리와 머리 방향. 소에서는 돌틈을 멈칫멈칫 돌고, 물살이 있는 곳에서는 상류(-x)를 보고 버틴다
export function swimAt(d, t) {
  if (d.zone !== 'pool') return { x: d.x + 0.5 * Math.sin(t * 0.6 + d.a), z: d.z + 1.1 * Math.sin(t * 0.37 + d.a * 2), dx: -1, dz: 0.35 * Math.cos(t * 0.37 + d.a * 2) };
  const w = t * 0.42 + d.a * 3, a = w + 0.75 * Math.sin(w * 2);
  return { x: d.x + LOOP * Math.cos(a), z: d.z + LOOP * Math.sin(a), dx: -Math.sin(a), dz: Math.cos(a) };
}
// 가장 가까운 자리 { i, dist }. 없는 자리(null)는 건너뛴다
export function nearest(list, x, z) {
  let best = null;
  list.forEach((d, i) => { const dist = d ? Math.hypot(d.x - x, d.z - z) : Infinity; if (d && (!best || dist < best.dist)) best = { i, dist }; });
  return best;
}
export const REACH_OUT = 12;                                                     // 이보다 먼 쏘가리는 덮치러 오지 않는다
export const strikeSec = (dist) => Math.min(1.1, Math.max(0.4, dist / 11));      // 덮치는 데 걸리는 시간
export const AWAY_SEC = 45;                                                      // 잡힌 자리는 이만큼 비어 있다
export const LEAP_SEC = 0.6;
export const leapAt = (t) => (t > 0 && t < LEAP_SEC ? Math.sin(Math.PI * t / LEAP_SEC) : 0);      // 물 위로 솟은 정도 0~1
export const followAt = (t) => (t > 0 && t < 2 ? 0.8 * Math.sin(Math.PI * t / 2) ** 2 : 0);       // 물지 않을 때: 따라오다 돌아간다
