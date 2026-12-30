// 🐟 물고기 도감·잡히는 규칙. THREE·DOM 을 쓰지 않는다 (시험: node tools/test-fishing.mjs). 모든 크기·확률·값은 임시.
// 어종 id 는 영문 소문자 2~16자(장터 서버가 그렇게만 받는다). 크기는 cm.
export const SPECIES = {
  sogari: { name: '쏘가리', min: 25, max: 55, power: 0.9, price: 40, color: '#c9a64a', spot: '#5a4a24' },
  kkeokji: { name: '꺽지', min: 12, max: 28, power: 0.45, price: 18, color: '#8c8a5a', spot: '#3d3d28' },
  pirami: { name: '피라미', min: 8, max: 16, power: 0.12, price: 4, color: '#b9c7cf', spot: '#e0745a' },
  galgyeoni: { name: '갈겨니', min: 9, max: 20, power: 0.2, price: 6, color: '#a3b2a0', spot: '#d9c07a' },
  kkuri: { name: '끄리', min: 25, max: 50, power: 0.6, price: 20, color: '#aebdc4', spot: '#6f7f88' },
  megi: { name: '메기', min: 30, max: 70, power: 0.75, price: 28, color: '#5d5a4e', spot: '#2e2d26' },
  moraemuji: { name: '모래무지', min: 12, max: 25, power: 0.3, price: 10, color: '#c7b78a', spot: '#7a6a40' },
  ayu: { name: '은어', min: 15, max: 30, power: 0.35, price: 24, color: '#b7c9a0', spot: '#e2c04e' },
  shiri: { name: '쉬리', min: 6, max: 12, power: 0.1, price: 8, color: '#9fb7c9', spot: '#c97a5a' },
  trout: { name: '무지개송어', min: 25, max: 50, power: 0.5, price: 16, color: '#b9b8c4', spot: '#d9647a' },
  ginseng: { name: '인삼송어', min: 40, max: 70, power: 0.75, price: 60, color: '#d9a07a', spot: '#a85a3a' },
  goldginseng: { name: '황금인삼송어', min: 70, max: 95, power: 1, price: 0, color: '#f2c94c', spot: '#e0a21a' },
};
export const GOLD_REWARD = 1000;         // 황금 인삼 송어를 잡으면 받는 포인트
export const GOLD_CHANCE = 0.003;        // 꽁꽁낚시터에서 한 번 낚을 때 황금 인삼 송어일 확률(아주 낮게)

// 낚시터: 홍천강 구간 3곳과 꽁꽁축제. 값은 어종별 잡힐 가중치
export const SPOTS = {
  down: { name: '홍천강 하류', emoji: '🌊', blurb: '넓고 느린 물. 메기·끄리·쏘가리가 커요', w: { megi: 3, kkuri: 3, sogari: 0.8, moraemuji: 3, kkeokji: 1, pirami: 2, ayu: 1 } },
  mid: { name: '홍천강 중류', emoji: '🏞️', blurb: '여울과 소가 번갈아 있어 여러 고기가 잡혀요', w: { sogari: 1, kkeokji: 3, kkuri: 2, galgyeoni: 3, pirami: 3, ayu: 2, megi: 1, moraemuji: 1 } },
  up: { name: '홍천강 상류', emoji: '⛰️', blurb: '좁고 빠른 맑은 물. 작은 고기가 많아요', w: { kkeokji: 3, shiri: 3, galgyeoni: 3, pirami: 3, sogari: 0.4, ayu: 2 } },
  ice: { name: '꽁꽁낚시터', emoji: '🧊', blurb: '홍천강 얼음 위 축제장. 송어가 잡혀요', w: { trout: 8, ginseng: 1 } },
};
// 낚시 방법: 어종 가중치 배수 (없으면 1). 쏘가리 낚시(미노우·지그헤드)와 견지낚시
export const METHODS = {
  minnow: { name: '루어낚시(미노우)', short: '미노우', mult: { sogari: 2, kkuri: 2.2, kkeokji: 1.5, megi: 1, pirami: 0.1, galgyeoni: 0.1, shiri: 0, moraemuji: 0.1, ayu: 0 }, biteSec: [8, 20] },
  jighead: { name: '지그헤드(그럽웜)', short: '지그헤드', mult: { sogari: 1.7, kkeokji: 3, megi: 1.5, kkuri: 0.5, pirami: 0.1, galgyeoni: 0.1, shiri: 0, moraemuji: 0.3, ayu: 0 }, biteSec: [8, 20] },
  kyunji: { name: '견지낚시', short: '견지', mult: { pirami: 3, galgyeoni: 3, shiri: 2, ayu: 2.5, moraemuji: 2, kkeokji: 1, sogari: 0.15, kkuri: 0.2, megi: 0.1 }, biteSec: [6, 15] },
  ice: { name: '얼음낚시', short: '얼음낚시', mult: {}, biteSec: [3, 8] },
};
// 견지낚시 미끼: 지렁이는 큰 고기에, 구더기는 입질이 빨라요
export const BAITS = { worm: { name: '지렁이', big: 1.4, bite: 1 }, maggot: { name: '구더기', big: 0.8, bite: 0.7 } };

// 무엇이 얼마나 큰 놈이 잡히는지. rand 는 0~1 값을 돌려주는 함수(시험에서 바꿔 끼움)
export function rollCatch(spotId, method, bait, rand = Math.random, opts = {}) {
  const spot = SPOTS[spotId], m = METHODS[method];
  if (!spot || !m) return null;
  if (spotId === 'ice' && (opts.gold || rand() < GOLD_CHANCE)) return { id: 'goldginseng', cm: Math.round((SPECIES.goldginseng.min + rand() * (SPECIES.goldginseng.max - SPECIES.goldginseng.min)) * 10) / 10 };
  const entries = Object.entries(spot.w).map(([id, w]) => [id, w * (m.mult[id] ?? 1) * (bait && SPECIES[id].power > 0.5 ? BAITS[bait].big : 1) * (opts.wade && SPECIES[id].power > 0.5 ? 2 : 1)]).filter(([, w]) => w > 0);
  let t = rand() * entries.reduce((s, [, w]) => s + w, 0), id = entries[0][0];
  for (const [k, w] of entries) { if ((t -= w) < 0) { id = k; break; } }
  const sp = SPECIES[id];
  let f = Math.pow(rand(), 1.6);                         // 작은 놈이 훨씬 흔하고 큰 놈은 드물다
  if (opts.wade) f = Math.max(f, Math.pow(rand(), 1.6)); // 물속에 들어가 깊은 곳까지 던지면 더 큰 놈을 노려요
  return { id, cm: Math.round((sp.min + f * (sp.max - sp.min)) * 10) / 10 };
}
// 크기에 따른 품질: 하(0) 중(1) 상(2) 최상(3) — 창고·장터에서 쓰는 등급과 같다
export function gradeOfSize(id, cm) {
  const sp = SPECIES[id], f = (cm - sp.min) / (sp.max - sp.min);
  return f < 0.3 ? 0 : f < 0.6 ? 1 : f < 0.88 ? 2 : 3;
}
// 얼마나 세게 끌어당기는지 0~1: 어종 힘 × 크기
// 같은 어종이라도 크기에 비례해 세게 당겨요(가장 작은 놈은 어종 힘의 0.3배, 가장 큰 놈은 1배). 꽁꽁낚시는 30% 약하게(축제는 편하게 즐기도록)
export const ICE_EASE = 0.7;
export const GOLD_STRONGER = 1.1;
// 육식 어종은 줄다리기에서 더 세다. power 에 넣지 않는 까닭: power 는 잡힐 확률(떡밥·물속 낚시)에도 쓰인다
export const FIERCE = { sogari: 1, kkeokji: 1.35, kkuri: 1.2, megi: 1.1 };
export const ROCKY = ['sogari', 'kkeokji'];      // 걸리면 돌틈으로 파고드는 어종
export const sizeOf = (id, cm) => { const sp = SPECIES[id]; return Math.min(1, Math.max(0, (cm - sp.min) / (sp.max - sp.min))); };      // 그 어종 안에서의 크기 0~1
export function strengthOf(id, cm, opts = {}) {
  const s = Math.min(1, SPECIES[id].power * (0.3 + 0.7 * sizeOf(id, cm)) * (opts.easy ? 1 : FIERCE[id] ?? 1) * (id === 'goldginseng' ? GOLD_STRONGER : 1));   // 황금 인삼 송어는 다른 어종보다 10% 더 세게
  return opts.ice ? s * ICE_EASE : s;
}
export const fishIds = () => Object.keys(SPECIES).filter((id) => id !== 'goldginseng');

// 경계심(0~1): 높을수록 입질 후 짧은 시간 안에 눌러야 하고, 눌러도 바늘에 안 걸릴 때가 많다. 쏘가리는 쉽게 잡히지 않는 어종이에요
export const WARY = { sogari: 0.75, kkuri: 0.5, kkeokji: 0.35, megi: 0.3, ginseng: 0.5, goldginseng: 0.8, ayu: 0.3, shiri: 0.3, moraemuji: 0.25 };
export const waryOf = (id) => WARY[id] ?? 0.1;
export const hookChance = (id) => 1 - 0.6 * waryOf(id);                         // 쏘가리 55%
export const biteWindowOf = (id, base = 1.6) => base * (1 - 0.5 * waryOf(id));   // 쏘가리 약 1초
