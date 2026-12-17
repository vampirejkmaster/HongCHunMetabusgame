// 🎣 낚시 규칙: 매점 물건, 어종, 크기, 입질·릴링, 기록. THREE·DOM 을 쓰지 않는다. 값은 모두 임시.
export const GOLDEN_CHANCE = 0.005, GOLDEN_POINTS = 1000;

export const METHODS = {
  minnow: { name: '루어(미노우)', rod: 'lureRod', bait: 'minnow', use: 'lose' },      // lose: 놓치거나 줄이 끊기면 잃음
  jighead: { name: '지그헤드(그럽웜)', rod: 'lureRod', bait: 'jighead', use: 'lose' },
  worm: { name: '견지(지렁이)', rod: 'gyeonjiRod', bait: 'worm', use: 'bite' },        // bite: 입질 한 번에 하나
  maggot: { name: '견지(구더기)', rod: 'gyeonjiRod', bait: 'maggot', use: 'bite' },
  spoon: { name: '얼음낚시(스푼)', rod: 'iceRod', bait: 'spoon', use: 'lose' },
};

// once: 한 번만 사는 물건, n: 한 번에 받는 개수, buffSec: 그동안 입질이 빨라짐
export const SHOPS = {
  river: [
    { id: 'lureRod', name: '쏘가리 루어대', emoji: '🎣', price: 30, once: true },
    { id: 'minnow', name: '루어(미노우)', emoji: '🐟', price: 6, n: 1 },
    { id: 'jighead', name: '지그헤드(그럽웜)', emoji: '📌', price: 4, n: 1 },
    { id: 'gyeonjiRod', name: '견지대', emoji: '🥢', price: 20, once: true },
    { id: 'worm', name: '지렁이', emoji: '🪱', price: 5, n: 10 },
    { id: 'maggot', name: '구더기', emoji: '🐛', price: 5, n: 10 },
    { id: 'paste', name: '떡밥', emoji: '🥣', price: 4, n: 10, desc: '찌 근처에 뿌리면 물고기가 모여 입질이 빨라져요' },
  ],
  ice: [
    { id: 'iceRod', name: '얼음낚시 견지대', emoji: '🎣', price: 20, once: true },
    { id: 'spoon', name: '송어 스푼(인조미끼)', emoji: '🥄', price: 5, n: 1 },
    { id: 'chair', name: '얼음낚시 의자', emoji: '🪑', price: 15, once: true, desc: '입질 기다림이 20% 줄어요' },
    { id: 'hotpack', name: '핫팩', emoji: '🔥', price: 3, buffSec: 120 },
    { id: 'eomuk', name: '어묵', emoji: '🍢', price: 3, buffSec: 90 },
    { id: 'udon', name: '우동', emoji: '🍜', price: 5, buffSec: 120 },
    { id: 'smelt', name: '빙어튀김', emoji: '🍤', price: 6, buffSec: 150 },
    { id: 'grill', name: '송어구이', emoji: '🍽️', price: 8, buffSec: 210 },
    { id: 'sashimi', name: '송어회', emoji: '🍣', price: 8, buffSec: 210 },
  ],
};

export const FISH = {
  mandarin: { name: '쏘가리', desc: '얼룩무늬가 멋진 홍천강의 터줏대감이에요.', min: 18, max: 60 },
  perch: { name: '꺽지', desc: '바위틈에서 톡 튀어나왔어요.', min: 10, max: 28 },
  skygazer: { name: '끄리', desc: '큰 입으로 루어를 덥석 물었어요.', min: 15, max: 40 },
  catfish: { name: '메기', desc: '긴 수염을 씰룩거려요.', min: 25, max: 80 },
  chub: { name: '피라미', desc: '은빛 비늘이 반짝반짝해요.', min: 7, max: 17 },
  darkchub: { name: '갈겨니', desc: '눈이 유난히 또랑또랑해요.', min: 8, max: 20 },
  barbel: { name: '누치', desc: '강바닥을 훑다가 걸렸어요.', min: 20, max: 55 },
  goby: { name: '모래무지', desc: '모래 속에 숨기 선수예요.', min: 10, max: 25 },
  trout: { name: '송어', desc: '얼음 밑에서 힘차게 올라왔어요.', min: 25, max: 60 },
  goldtrout: { name: '황금 인삼 송어', desc: '황금빛이 번쩍! 소문으로만 듣던 그 송어예요.', min: 50, max: 80 },
};
export const ZONES = {
  upper: { name: '홍천강 상류', lure: ['perch', 'perch', 'mandarin', 'skygazer'], gyeonji: ['chub', 'darkchub', 'darkchub', 'goby'] },
  middle: { name: '홍천강 중류', lure: ['mandarin', 'perch', 'skygazer', 'catfish'], gyeonji: ['chub', 'chub', 'barbel', 'goby'] },
  lower: { name: '홍천강 하류', lure: ['mandarin', 'skygazer', 'catfish', 'catfish'], gyeonji: ['chub', 'barbel', 'barbel', 'goby'] },
  ice: { name: '홍천강 꽁꽁낚시터' },
};

// 개발 중에는 계절·실제 일정과 상관없이 늘 열어 둔다. 정식 출시 때 false 로 바꾸면 겨울에만 열려요(시험: ?festival=1)
export const FESTIVAL_ALWAYS_OPEN = true;
export const isFestival = (season, search = '', always = FESTIVAL_ALWAYS_OPEN) => always || season === 'winter' || new URLSearchParams(search).get('festival') === '1';

export function rollCatch(zone, method, rand = Math.random) {
  let id;
  if (zone === 'ice') id = rand() < GOLDEN_CHANCE ? 'goldtrout' : 'trout';
  else {
    const list = ZONES[zone][METHODS[method].rod === 'gyeonjiRod' ? 'gyeonji' : 'lure'];
    id = list[Math.floor(rand() * list.length)];
  }
  const f = FISH[id], r = rand();
  return { id, cm: Math.round((f.min + (f.max - f.min) * r * r) * 10) / 10 };   // 큰 것일수록 드물게
}
// 당기는 힘 0~1: 몸길이가 길수록 세다
export const strengthOf = (cm) => Math.min(1, Math.max(0, (cm - 7) / 63));
export const gradeOfSize = (id, cm) => Math.min(3, Math.floor(((cm - FISH[id].min) / (FISH[id].max - FISH[id].min)) * 4));

// 한 번의 캐스팅: wait → (입질) bite → (챔질) reel → caught | lost | missed
export function createCast(fish, { waitSec }) {
  const s = strengthOf(fish.cm);
  const c = { fish, strength: s, phase: 'wait', t: waitSec, dist: 1, tension: 0.2, surge: 0 };
  // 떡밥: 기다리는 동안 한 번만, 남은 기다림이 절반이 된다
  c.chum = () => { if (c.phase !== 'wait' || c.chummed) return false; c.chummed = true; c.t *= 0.5; return true; };
  c.hook = () => { if (c.phase !== 'bite') return false; c.phase = 'reel'; c.t = 0; return true; };
  c.update = (dt, holding) => {
    if (c.phase === 'wait') { if ((c.t -= dt) <= 0) { c.phase = 'bite'; c.t = 2.5; } }
    else if (c.phase === 'bite') { if ((c.t -= dt) <= 0) c.phase = 'missed'; }
    else if (c.phase === 'reel') {
      c.t += dt;
      c.surge = Math.max(0, Math.sin(c.t * 2.2)) * s;               // 가끔 힘껏 버틴다
      if (holding) { c.tension += (0.22 + 0.35 * s + 0.4 * c.surge) * dt; c.dist -= (0.3 - 0.15 * s) * dt; }
      else { c.tension = Math.max(0, c.tension - 0.8 * dt); c.dist += 0.03 * s * dt; }
      if (c.tension >= 1) c.phase = 'lost';
      else if (c.dist <= 0) c.phase = 'caught';
      else if (c.dist > 1.4) c.phase = 'lost';
    }
    return c.phase;
  };
  return c;
}

export function createAngler({ wallet, now = () => Date.now() }) {
  const owned = {};                  // 가진 장비·미끼 개수
  const records = {};                // 어종 → 가장 큰 크기(cm)
  let buffUntil = 0;
  const items = [...SHOPS.river, ...SHOPS.ice];
  const count = (id) => owned[id] || 0;
  function buy(id) {
    const it = items.find((x) => x.id === id);
    if (!it) return { ok: false, msg: '그런 물건은 없어요' };
    if (it.once && count(id)) return { ok: false, msg: '이미 가지고 있어요' };
    if (wallet.points < it.price) return { ok: false, msg: `포인트가 모자라요 (${it.price}P 필요)` };
    wallet.points -= it.price;
    if (it.buffSec) buffUntil = Math.max(buffUntil, now()) + it.buffSec * 1000;
    else owned[id] = count(id) + (it.n || 1);
    return { ok: true, msg: `${it.emoji} ${it.name} 구매 (-${it.price}P)${it.buffSec ? ' · 따뜻해져서 입질이 빨라져요' : ''}` };
  }
  // 지금 이곳에서 쓸 수 있는 낚시 방법(낚싯대와 미끼를 둘 다 가진 것)
  const usable = (zone) => Object.keys(METHODS).filter((m) => (m === 'spoon') === (zone === 'ice') && count(METHODS[m].rod) && count(METHODS[m].bait));
  const spend = (method) => { const b = METHODS[method].bait; if (count(b)) owned[b]--; };
  const waitSec = (zone, rand = Math.random) => (3 + rand() * 7) * (now() < buffUntil ? 0.7 : 1) * (zone === 'ice' && count('chair') ? 0.8 : 1);
  const useChum = (c) => { if (!count('paste') || !c.chum()) return false; owned.paste--; return true; };
  // 도감에 적는다(놓아줘도 기록은 남는다). best: 이 어종 최고, isNew: 처음 잡음, biggest: 모든 어종 통틀어 가장 큼
  function land(fish) {
    const isNew = !records[fish.id], best = !(records[fish.id] >= fish.cm), biggest = Object.values(records).every((cm) => fish.cm > cm);
    if (best) records[fish.id] = fish.cm;
    if (fish.id === 'goldtrout') wallet.points += GOLDEN_POINTS;
    return { best, isNew, biggest };
  }
  function restore(s) {
    const n = (v) => (Number.isFinite(v) && v > 0 ? Math.min(9999, v) : 0);
    for (const it of items) if (!it.buffSec && n(s?.owned?.[it.id])) owned[it.id] = Math.floor(n(s.owned[it.id]));
    for (const id of Object.keys(FISH)) if (n(s?.records?.[id])) records[id] = n(s.records[id]);
  }
  return { owned, records, count, buy, usable, spend, useChum, waitSec, land, restore, snapshot: () => ({ owned: { ...owned }, records: { ...records } }) };
}
