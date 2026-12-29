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
  return [['pool', -23, 0.3], ['pool', 28, 0.3], ['head', 4 - L - 2.5, 0.35], ['head', 4 - L - 3.5, -0.1], ['riffle', 1, 0.4], ['riffle', 7, 0.15], ['tail', 4 + L + 2.5, 0.4], ['tail', 4 + L + 4, 0],
    ['riffle', -52, 0.3], ['riffle', -47, -0.1], ['riffle', 55, 0.3], ['riffle', 60, -0.1]]      // 놀라서 달아나는 위아래 여울. 맨 뒤에 두어 평소 자리(placesNow)는 바뀌지 않는다
    .map(([zone, x, v], i) => put(zone, x, v, i));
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
// ---- 놀라서 달아나기: 걷는 사람의 인기척, 밤에 이어서 비추는 헤드랜턴 ----
export const LAMP = { color: '#ff5a3c', power: 175 };                             // 헤드랜턴 빛. 처음의 흰빛(700)에서 두 단계(반의 반) 낮췄다
export const FLEE = { gap: 12, speed: 7 };                                       // 있던 곳과 사람에게서 이만큼(m) 떨어진 자리로, 초속 이만큼으로 달아난다
export const HEAR = { water: 7, land: 5 };                                       // 걷는 소리가 들리는 거리(m). 가만히 있으면 안 들린다
export const hears = (dist, wet, moving) => moving && dist < (wet ? HEAR.water : HEAR.land);
export const BEAM = { reach: 16, half: 0.5, sec: 2 };                            // 랜턴이 밝게 닿는 거리와 반각(라디안), 이만큼 이어서 비추면 달아난다
// lamp: { x, z, yaw }(바라보는 쪽은 sin, cos). 꺼져 있으면 null
export function litBy(lamp, x, z) {
  if (!lamp) return false;
  const dx = x - lamp.x, dz = z - lamp.z, d = Math.hypot(dx, dz);
  return d < BEAM.reach && dx * Math.sin(lamp.yaw) + dz * Math.cos(lamp.yaw) > d * Math.cos(BEAM.half);
}
export const WARY = { sec: 5, mult: 0.95, near: 12 };                            // 인기척에 놀란 쏘가리: 5초 동안 그 둘레에서는 입질 시계가 5% 느리다
// 달아날 여울 자리 번호. 가깝지 않은 다른 여울 가운데 가장 가까운 곳, 되도록 사람을 지나치지 않는 쪽. 없으면 -1
export function refugeOf(spots, taken, from, who) {
  let best = -1, low = Infinity;
  spots.forEach((d, i) => {
    if (d.zone !== 'riffle' || taken.includes(d) || Math.hypot(d.x - from.x, d.z - from.z) < FLEE.gap || Math.hypot(d.x - who.x, d.z - who.z) < FLEE.gap) return;
    const past = (who.x - from.x) * (d.x - who.x) > 0, cost = Math.abs(d.x - from.x) + (past ? 200 : 0); if (cost < low) { low = cost; best = i; }
  });
  return best;
}
// 달아나는 길 u 0~1: 확 튀어 나갔다가 느려진다. 강굽이를 따라가 땅 위로 지나가지 않는다
export function fleeAt(from, to, u, midOf, halfOf) {
  const e = 1 - (1 - u) ** 1.6, side = (p) => (p.z - midOf(p.x)) / halfOf(p.x), x = from.x + (to.x - from.x) * e;
  return { x, z: midOf(x) + (side(from) + (side(to) - side(from)) * e) * halfOf(x) };
}
// 저킹에 이끌린 쏘가리(중류): 접근 0 → 관찰 1 → 호기심 2 → (덮치기). reach: 알아채는 거리(m), bored: 저킹이 없으면 이만큼 뒤 흥미를 잃는다(초), visit: 물지 않을 쏘가리가 머무는 시간, least: 입질까지 이보다 짧으면 바로 덮친다, clear: 다른 고기가 물 때 쏘가리는 이만큼 앞서 돌아간다, notice: 가라앉는 루어를 이번에 물 고기가 알아채는 때(입질 전 초)
export const LURED = { reach: 9, bored: 6, visit: 6.5, least: 1.5, clear: 2.5, notice: 4, gap: [2.4, 1.9, 0.9], speed: 3.5 };
// 단계는 입질까지 남은 시간에 맞춰 나눌 뿐, 입질 시각은 바꾸지 않는다. now: 지금 단계, gone: 이끌린 뒤 흐른 초, left: 덮치거나 돌아가기까지 남은 초. 한 번에 한 단계씩만 오른다
export function luredStage(now, gone, left) {
  const all = gone + left, want = left <= Math.min(3, 0.35 * all) ? 2 : gone >= Math.min(1.8, 0.3 * all) ? 1 : 0;
  return Math.min(now + 1, Math.max(now, want));
}
// 루어 둘레에서 있을 자리. a: 다가온 쪽, t: 흐른 초. 호기심 때는 앞으로 톡톡 다가선다
export function luredAt(stage, a, t) {
  const r = LURED.gap[stage] - (stage === 2 ? 0.45 * Math.max(0, Math.sin(t * 4)) : 0), b = a + (stage === 1 ? 0.7 * Math.sin(t * 0.9) : 0);
  return { x: Math.cos(b) * r, z: Math.sin(b) * r };
}
export const LEAP_SEC = 0.6;
export const leapAt = (t) => (t > 0 && t < LEAP_SEC ? Math.sin(Math.PI * t / LEAP_SEC) : 0);      // 물 위로 솟은 정도 0~1
export const followAt = (t) => (t > 0 && t < 2 ? 0.8 * Math.sin(Math.PI * t / 2) ** 2 : 0);       // 물지 않을 때: 따라오다 돌아간다
