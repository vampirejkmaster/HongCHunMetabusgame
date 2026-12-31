// 농사 5단계 규칙, 시간·가격 상수, 보관함. THREE 를 쓰지 않는다 (시험: node tools/test-farm-rules.mjs).
import { ITEMS } from './items.js';
import { GAME_DAY_MS } from './game-time.js';
import { pctOf, learn, gifted, markGift } from './growth-rules.js';

// ---- 시간(초). 수확까지 걸리는 시간(GROW)은 아직 미정이라 임시 값 ----
export const TILL_SEC = 4, TILL_SEC_HAND = 10;   // 밭갈기: 도구 / 맨손
const DAY = GAME_DAY_MS / 1000;    // 게임 하루(실제 48분)를 초로
export const WEED_DAYS = 3;        // 밭을 갈거나 수확하거나 손댄 뒤 이만큼(게임 일) 심지 않으면 초기 상태(돌·풀밭, 퇴비·멀칭도 사라짐)로 돌아간다
export const WEED_SEC = WEED_DAYS * DAY;   // 게임 3일 = 실제 2시간 24분
export const COMPOST_KEEP_SEC = 5 * DAY;   // 뿌린 퇴비는 심기 전까지 게임 시간 5일 동안 남는다. 수확하면 퇴비·멀칭이 없어져 다시 한다
export const SPRK_SEC = 10 * DAY;  // 스프링쿨러는 설치하고 게임 시간 10일 뒤에 사라진다
export const SPRK_PRICE = 500;     // 스프링쿨러 한 개 값(P)
export const SPRK_MAX = 5;         // 밭 2개당 1개(밭 10개면 5개)까지
export const SPRK_NEED = 40, SPRK_CHARM = 20;       // 스프링쿨러를 살 수 있는 농사 %, 매력 %
export const sprinklerRoom = (owned) => Math.floor(owned / 2);   // 가진 밭으로 놓을 수 있는 스프링쿨러 수
export const SPRK_WATER = 5;       // 스프링쿨러가 대 주는 물의 양(5번 = 품질 '상', 땅 등급에 따라 최상)
export const WEED_CHANCE = 0.10;                           // 심을 때 잡초가 날 확률
export const WEED_TIME = 2;                                // 잡초뽑기 제한 시간(초)
export const WEED_PERFECT = 9, WEED_OK = 5;                // 연타 횟수(제한 시간 안): 9번 이상 완벽 · 5~8번 적당히 · 그 아래 실패
export const WEED_MISS = 0.35;                              // 누를 때마다 이 확률로 헛손질(미스). 미스는 횟수에 안 들어간다. 난이도는 WEED_MISS · WEED_PERFECT · WEED_OK · WEED_TIME 으로 맞춘다
export const WEED_OK_DOWN = 0.5;                           // 적당히 뽑았을 때 품질이 한 단계 내려갈 확률
export const WEED_GROW_LO = 0.25, WEED_GROW_HI = 0.75;   // 작물이 자라는 시간의 이만큼 지났을 때 잡초가 난다
export const COMPOST_SEC = 9;      // 흰색 → 초록 → 흑갈색 (임시)
export const MULCH_SEC = 10;
// 멀칭은 작물 하나를 거둘 때까지 유지된다. 다만 멀칭을 끝낸 직후부터 이 확률로 동물이 망가뜨려 둬서 "멀칭 고치기"(멀칭 비닐 1장)가 필요하다
export const MULCH_HIT_CHANCE = 0.10;
export const PESTS = { mole: { name: '두더지', emoji: '🕳️', does: '밭을 파헤쳤어요' }, rat: { name: '쥐', emoji: '🐀', does: '비닐을 갉아먹었어요' }, cat: { name: '고양이', emoji: '🐈', does: '비닐을 건드려 놨어요' } };
export const SPROUT_SEC = 10;      // 심은 뒤 자라기 시작할 때까지. 이 동안 물을 줄 수 있다
export const WATER_MAX = 10;       // 물은 10번까지 줄 수 있다. 10번을 다 주면 작물이 썩는다 (아래 gradeOf)

// 작물 카드. 새 작물은 여기에 한 줄 + items.js 카드 + farm.js 모양(buildCrop) + crop-model.js 3D 모형을 더한다. 모든 값은 임시.
// growSec: 자라는 시간(초), yield: 수확량, seasons: 씨앗을 팔고 심을 수 있는 계절, seedPrice: 종묘사 씨앗값, basePrice: 장터 기본 시세(P)
// 자라는 시간·수확량·씨앗값은 모든 작물이 같다. 시세는 market-rules.js · server/src/market.js 와 같아야 한다
const GROW_SEC = 600;
const SAME = { yield: 12, growSec: GROW_SEC, seedPrice: 30 };
export const CROPS = {
  corn: { name: '옥수수', boxName: '홍천옥수수', emoji: '🌽', basePrice: 10, seasons: ['summer'], ...SAME },
  potato: { name: '감자', boxName: '홍천감자', emoji: '🥔', basePrice: 10, seasons: ['spring', 'summer', 'autumn'], ...SAME },
  cabbage: { name: '배추', boxName: '홍천배추', emoji: '🥬', basePrice: 12, seasons: ['spring', 'autumn'], ...SAME },
  cucumber: { name: '오이', boxName: '홍천오이', emoji: '🥒', basePrice: 11, seasons: ['spring'], ...SAME },
  pumpkin: { name: '호박', boxName: '홍천호박', emoji: '🎃', basePrice: 12, seasons: ['summer'], ...SAME },
  carrot: { name: '당근', boxName: '홍천당근', emoji: '🥕', basePrice: 10, seasons: ['autumn'], ...SAME },
  garlic: { name: '마늘', boxName: '홍천마늘', emoji: '🧄', basePrice: 12, seasons: ['winter'], ...SAME },   // 멀칭 비닐을 뚫고 올라오는 겨울 작물
  // 새 작물은 늘 맨 뒤에 더한다: 이웃에게 밭 모습을 보낼 때 이 순서의 번호를 쓴다
  spinach: { name: '시금치', boxName: '홍천시금치', emoji: '🍃', basePrice: 11, seasons: ['winter'], ...SAME },
  greenonion: { name: '대파', boxName: '홍천대파', emoji: '🧅', basePrice: 12, seasons: ['winter'], ...SAME },
};

export const isInSeason = (id, season) => CROPS[id].seasons.includes(season);
// 이 계절에 씨앗을 사고 심을 수 있는 작물 아이디들. 맨 앞이 처음 주는 씨앗이 된다
export const cropsInSeason = (season) => Object.keys(CROPS).filter((id) => isInSeason(id, season));
// ---- 땅 등급 4단계: 일반 땅(0) → 조금 기름진 땅(1) → 매우 기름진 땅(2) → 황금빛 땅(3). 퇴비를 주고 거둘 때마다 작물 품질에 따라 점수가 쌓이고, 점수가 차면 한 단계 오른다. 실제 시간 7일 동안 수확이 없으면 한 단계 내려가요 (일반 땅 밑으론 안 내려가요) ----
export const LAND_MAX = 3;
export const LAND_POINTS = [1, 2, 3, 4];          // 수확 한 번의 점수: 품질 하 1 · 중 2 · 상 3 · 최상 4 (퇴비를 줘야 심을 수 있으니 수확은 모두 퇴비 수확이다. 썩어서 버린 수확은 점수 없음)
// 다음 단계로 오르는 조건: 일반→조금 품질 점수 8점 · 조금→매우 '상' 이상 8번 · 매우→황금빛 '최상' 8번. 농사 %로 낮아지기 전의 품질로 센다. 조건에 못 미친 수확은 0 (쌓인 것은 줄지 않는다)
export const LAND_NEED = [8, 8, 8];
export const landGain = (lv, grade) => (lv === 0 ? LAND_POINTS[grade] ?? 0 : grade >= lv + 1 ? 1 : 0);
export const LAND_UNIT = 2;                       // hv 를 세는 방법의 번호. 1(또는 없음) = 옛 점수제(15/30/45점). server/src/market.js 와 같은 값
export const landHv = (lv, hv) => Math.floor(hv * ([1, 1 / 2, 1 / 3][lv] ?? 0) + 1e-9);   // 옛 점수를 채운 비율 그대로 새 횟수로. server/src/market.js 와 같은 식
export const landGoal = (p) => (p.lv >= LAND_MAX ? '' : `${p.lv === 1 ? '상 이상 ' : p.lv === 2 ? '최상 ' : ''}${p.hv}/${LAND_NEED[p.lv]}${p.lv ? '번' : '점'}`);
export const LAND_DECAY_SEC = 7 * 86400;          // 이 시간 동안 수확이 없으면 한 단계 하락
export const LAND_BEST = [0.1, 0.2, 0.35, 0.5];  // 땅 등급별로 물 5~6번일 때 최상이 나올 확률 (땅 등급은 자라는 시간을 바꾸지 않는다)
export const growSecOf = (id) => CROPS[id].growSec;
export const yieldOf = (id) => CROPS[id].yield;

// ---- 품질 4등급. 상인이 쳐주는 값의 배율은 market-rules.js 의 GRADE_RATE ----
export const GRADES = ['하', '중', '상', '최상'];
// 물 준 횟수로 품질을 정한다 (random 은 0~1 값을 돌려주는 함수, 시험에서 바꿔 끼운다)
//  0~2번: 부족 → 하      3~4번: 적당 → 중      5~6번: 좋음 → 상 (땅 등급에 따라 10~50% 확률로 최상)
//  7~9번: 조금 많음 → 중 (30% 확률로 하)      10번: 너무 많음 → 썩어서 보관 불가 (-1)
export const ROT_WATER = 10, OVERWATER_BAD_CHANCE = 0.3;
export function gradeOf(water, random = Math.random, best = LAND_BEST[0]) {
  if (water >= ROT_WATER) return -1;
  if (water <= 2) return 0;
  if (water <= 4) return 1;
  if (water <= 6) return random() < best ? 3 : 2;
  return random() < OVERWATER_BAD_CHANCE ? 0 : 1;
}
// 농사 %: 상·최상은 이 %만큼 배워야 언제나 나온다. 그 전에는 (농사 % ÷ 80) 확률로만 나오고 아니면 중. 100%면 최상 확률이 10%p 오른다
export const SKILL_FULL = 80, MASTER_BEST = 0.1;

// ---- 종묘사 (값은 임시) ----
export const SHOP = [
  { id: 'compost', name: '퇴비', emoji: '💩', price: 10, cat: 'fert' },
  { id: 'mulch', name: '멀칭 비닐', emoji: '⬛', price: 10, cat: 'fert' },
  ...Object.entries(CROPS).map(([id, c]) => ({ id: `seed:${id}`, crop: id, name: `${c.name}씨앗`, emoji: c.emoji, price: c.seedPrice, cat: 'seed' })),
  { id: 'shovel', name: '삽', emoji: '🛠️', price: 5, tool: true, breakRate: 0.3, cat: 'tool' },
  { id: 'fork', name: '쇠스랑', emoji: '🔱', price: 10, tool: true, breakRate: 0.2, cat: 'tool' },
  { id: 'hoe', name: '괭이', emoji: '⛏️', price: 15, tool: true, breakRate: 0.1, cat: 'tool' },
  { id: 'sprinkler', name: '스프링쿨러', emoji: '🚿', price: SPRK_PRICE, sprinkler: true, cat: 'tool' },
];
// 기부 답례: 돈이 한 번 심을 값(씨앗·퇴비·비닐)보다 적은 사람이 하 작물을 기부하면 하루 한 번 심을 재료를 받는다. 하 작물만 남아 농사가 막히는 일을 막는다
export const GIFT_UNDER = SAME.seedPrice + SHOP.filter((s) => s.cat === 'fert').reduce((n, s) => n + s.price, 0);
export const giftReady = (g, points, ms) => points < GIFT_UNDER && !gifted(g.charm, ms);
// 받은 씨앗의 작물 아이디. 받을 수 없으면 null
export function takeGift(f, g, points, season, ms) {
  if (!giftReady(g, points, ms)) return null;
  const id = cropsInSeason(season)[0];
  markGift(g.charm, ms); f.seeds[id]++; f.items.compost++; f.items.mulch += 2;      // 비닐은 동물이 망가뜨려도(10%) 고쳐 심을 수 있게 2장
  return id;
}
// 종묘사 탭 (구매 창을 갈래별로 나눈다)
export const SHOP_CATS = [{ id: 'seed', name: '🌱 씨앗' }, { id: 'fert', name: '💩 비료' }, { id: 'tool', name: '⛏️ 도구' }];

export const PLOT_COUNT = 10;      // 가질 수 있는 밭의 최대 수. 밭마다 시간(t0)을 따로 잰다
export const START_PLOTS = 2;      // 새로 시작하는 사용자가 처음 가진 밭 수 (나머지는 부동산에서 산다)
export const MIN_PLOTS = 1;        // 저장된 농장의 최소 밭 수. 밭 1개로 시작했던 기존 사용자는 그대로 1개를 유지한다
// n번째 밭의 값(P)과 있어야 하는 농사 %·매력 %. 앞의 두 칸은 처음 받은 밭 (밭이 1개뿐인 옛 사용자의 2번째 밭은 조건 없이 100P)
const PLOT_PRICE = [100, 100, 100, 800, 1500, 2500, 4000, 6000, 8000, 10000], PLOT_NEED = [0, 0, 3, 20, 30, 40, 50, 60, 70, 80], PLOT_CHARM = [0, 0, 0, 0, 10, 20, 30, 40, 50, 60];
export const plotPrice = (nth) => PLOT_PRICE[nth - 1];
export const plotNeed = (nth) => PLOT_NEED[nth - 1] ?? 0;
export const plotCharm = (nth) => PLOT_CHARM[nth - 1] ?? 0;
export const needText = (farm, charm) => [farm && `농사 ${farm}%`, charm && `매력 ${charm}%`].filter(Boolean).join(' · ');
export const plotsCost = (owned, n) => Array.from({ length: n }, (_, k) => plotPrice(owned + k + 1)).reduce((a, b) => a + b, 0);
// seed: 돌·풀이 놓이는 자리를 정하는 수. t0: 이번 농사를 시작한 때
// lv: 땅 등급(0 일반 땅), hv: 이 등급에서 쌓은 점수·횟수 (밭을 사고팔 때 함께 따라간다)
export const newPlot = (lv = 0, hv = 0, lh = null) => ({ tilled: false, seed: Math.floor(Math.random() * 1e6), t0: null, compost: null, mulch: null, crop: null, lv, hv, lh });   // lh: 마지막으로 수확한 때(땅 등급 하락 계산용)

// 밭 위의 돌·풀 자리(밭 가운데 기준). 같은 seed 면 항상 같은 모습
export function litterOf(seed) {
  let a = seed >>> 0;
  const rand = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  return ['rocks', 'weeds'].flatMap((kind) => Array.from({ length: 4 + Math.floor(rand() * 5) },
    () => ({ kind, x: (rand() - 0.5) * 6, z: (rand() - 0.5) * 3 })));
}
export function newFarm() {
  return {
    items: { compost: 0, mulch: 0, shovel: 0, fork: 0, hoe: 0 },
    seeds: Object.fromEntries(Object.keys(CROPS).map((id) => [id, id === 'corn' ? 5 : 0])),
    wear: { hat: 'straw' },                       // 갈색 밀짚모자(기본 지급, 착용)
    // 보관함: 수확 박스 + 낱개(산 것·돌려받은 것). capacity 는 나중에 창고를 살 때 쓴다 (null = 제한 없음)
    storage: { boxes: [], loose: {}, stacks: {}, capacity: null },   // stacks: 창고에 쌓는 물건(물고기 등) { 아이디: [하,중,상,최상 개수] }
    owned: START_PLOTS,                          // 가진 밭 수 (앞에서부터 plots[0..owned-1])
    sprk: Array(PLOT_COUNT / 2).fill(null),      // 스프링쿨러 자리 5곳(밭 2개당 1곳): 설치한 때 또는 null
    plots: Array.from({ length: PLOT_COUNT }, () => newPlot()),
  };
}

const growOf = (c) => growSecOf(c.id);
// 뿌려 둔 퇴비가 아직 유효한지: 멀칭·작물이 올라간 뒤엔 그대로, 그 전엔 5일 안에서만
const compostOk = (p, now) => p.compost !== null && (!!p.crop || now - p.compost < COMPOST_KEEP_SEC);
// 동물이 망가뜨린 멀칭인지. 멀칭을 끝낸 직후(pestAt = 멀칭 시작 + MULCH_SEC)부터 망가져 있다
export const mulchBroken = (p, now) => !!p.pest && now >= p.pestAt;
const rollPest = (p, at, random) => { delete p.pest; delete p.pestAt; if (random() < MULCH_HIT_CHANCE) { p.pest = Object.keys(PESTS)[Math.floor(random() * 3) % 3]; p.pestAt = at; } };
export function phaseOf(p, now) {
  if (!p.tilled) return 'wild';
  if (!compostOk(p, now)) return 'cleared';
  if (now - p.compost < COMPOST_SEC) return 'composting';
  if (p.mulch === null || mulchBroken(p, now)) return 'composted';   // 멀칭이 없거나 동물이 망가뜨렸으면 (고치기) 멀칭을 다시 한다
  if (now - p.mulch < MULCH_SEC) return 'mulching';
  if (!p.crop) return 'mulched';
  const e = now - p.crop.t0;
  if (e < SPROUT_SEC) return 'planting';
  return e < SPROUT_SEC + growOf(p.crop) ? 'growing' : 'ripe';
}
// 지금 단계가 끝날 때까지 남은 초
export function remainOf(p, now) {
  const ph = phaseOf(p, now);
  if (ph === 'composting') return p.compost + COMPOST_SEC - now;
  if (ph === 'mulching') return p.mulch + MULCH_SEC - now;
  if (ph === 'planting' || ph === 'growing') return p.crop.t0 + SPROUT_SEC + growOf(p.crop) - now;
  return 0;
}
// 0 씨앗, 1 새싹, 2 자라는 중, 3 수확 가능, -1 없음
export function cropStage(p, now) {
  const ph = phaseOf(p, now);
  if (ph === 'planting') return 0;
  if (ph === 'ripe') return 3;
  if (ph === 'growing') return now - p.crop.t0 - SPROUT_SEC < growOf(p.crop) / 2 ? 1 : 2;
  return -1;
}

// 자라는 모습 다섯 가지: 0 씨앗, 1 새싹, 2 잎, 3 꽃·어린 열매, 4 수확. k 는 다 자란 키에 견준 비율(0~1)로, 모습이 바뀌는 때에도 키가 이어진다
const GROW_KEYS = [[0, 0.12], [0.2, 0.3], [0.55, 0.66], [1, 1]];      // [자란 시간의 비율, 키]. 가운데 두 때에 모습이 바뀐다
export function growthLook(p, now) {
  const ph = phaseOf(p, now);
  if (ph === 'planting') return { look: 0, k: 0 };
  if (ph !== 'growing') return { look: 4, k: 1 };
  const e = (now - p.crop.t0 - SPROUT_SEC) / growOf(p.crop), i = e < GROW_KEYS[1][0] ? 0 : e < GROW_KEYS[2][0] ? 1 : 2, [a, ka] = GROW_KEYS[i], [b, kb] = GROW_KEYS[i + 1];
  return { look: i + 1, k: ka + (kb - ka) * (e - a) / (b - a) };
}
// 이웃 밭은 네 단계(cropStage)만 알려 오므로 단계마다 한 모습으로 그린다
export const STAGE_LOOK = [{ look: 0, k: 0 }, { look: 1, k: 0.25 }, { look: 2, k: 0.6 }, { look: 4, k: 1 }];

// 가장 비싼 도구부터. 없으면 null
export const bestTool = (f) => ['hoe', 'fork', 'shovel'].find((id) => f.items[id] > 0) ?? null;
export const tillSeconds = (f) => (bestTool(f) ? TILL_SEC : TILL_SEC_HAND);

// 아래 동작들은 순서가 맞을 때만 참(true 또는 결과)을 돌려준다
export function till(f, i, now, random = Math.random) {
  const p = f.plots[i];
  if (!p || p.tilled) return null;
  p.tilled = true; p.t0 = now;
  const tool = bestTool(f);
  const broke = tool && random() < SHOP.find((s) => s.id === tool).breakRate ? tool : null;
  if (broke) f.items[broke]--;
  return { tool, broke };
}
// 게임 시간 3일 동안 심지 않고 손대지도 않은 밭을 처음으로 되돌린다(돌·풀이 다시 남). 퇴비·멀칭도 함께 사라진다. 되돌린 밭 수. 수명이 다한 스프링쿨러도 치운다
export function expire(f, now) {
  let n = 0;
  f.plots.forEach((p, i) => { if (p.t0 !== null && !p.crop && now - p.t0 >= WEED_SEC) { f.plots[i] = newPlot(p.lv, p.hv, p.lh); n++; } });
  f.sprk.forEach((t, k) => { if (t !== null && now - t >= SPRK_SEC) f.sprk[k] = null; });   // 스프링쿨러는 10일 뒤 사라진다
  return n;
}
export function spreadCompost(f, i, now) {
  const p = f.plots[i];
  if (phaseOf(p, now) !== 'cleared' || f.items.compost <= 0) return false;
  f.items.compost--; p.compost = now;
  p.t0 = now;                                   // 손댄 때부터 다시 센다
  return true;
}
export function layMulch(f, i, now, random = Math.random) {
  const p = f.plots[i];
  if (phaseOf(p, now) !== 'composted' || f.items.mulch <= 0) return false;
  f.items.mulch--; p.mulch = now; p.t0 = now;   // 망가진 멀칭을 고칠 때도 같다
  rollPest(p, now + MULCH_SEC, random);          // 멀칭이 끝나는 순간부터 10% 확률로 망가져 있다
  return true;
}
// season: 지금 계절(spring summer autumn winter). 그 계절 작물만 심을 수 있다
export function plant(f, i, id, now, season = 'summer', random = Math.random) {
  const p = f.plots[i];
  if (!CROPS[id] || !isInSeason(id, season) || phaseOf(p, now) !== 'mulched' || !(f.seeds[id] > 0)) return false;
  f.seeds[id]--; p.crop = { id, t0: now, water: 0 };
  // WEED_CHANCE 확률로만 잡초가 나고, 나면 자라는 시간의 25~75% 사이 무작위 시점에 난다
  if (random() < WEED_CHANCE) p.crop.wk = now + SPROUT_SEC + growOf(p.crop) * (WEED_GROW_LO + (WEED_GROW_HI - WEED_GROW_LO) * random());
  return true;
}
// 자라는 동안 잡초가 났고 아직 안 뽑았으면 true
export const weedy = (p, now) => !!p.crop && Number.isFinite(p.crop.wk) && now >= p.crop.wk && !p.crop.pulled;
export const weedResult = (taps) => taps >= WEED_PERFECT ? 'perfect' : taps >= WEED_OK ? 'ok' : 'fail';
// 잡초뽑기 결과. perfect=깨끗이(품질 그대로) · ok=적당히(절반 확률로 한 단계 하락, 뽑을 때 정해짐) · fail=실패(잡초 그대로, 다시 도전 가능)
// taps 를 안 주면 완벽 제거. 돌려주는 값: 'perfect' | 'ok' | 'fail' | false(뽑을 잡초 없음)
export function pullWeeds(f, i, now, taps = WEED_PERFECT, random = Math.random) {
  const p = f.plots[i];
  if (!p || !weedy(p, now)) return false;
  const r = weedResult(taps);
  if (r === 'fail') return r;
  p.crop.pulled = true;
  if (r === 'perfect') p.crop.clean = true;       // 깨끗이 뽑은 것도 수확할 때 배움이 된다
  if (r === 'ok' && random() < WEED_OK_DOWN) p.crop.wdn = true;
  return r;
}
// ---- 스프링쿨러: 밭 2개(i=2k, 2k+1) 사이에 하나. 켜져 있는 동안 자동으로 물을 준다 ----
export const sprinklerOn = (f, i, now) => { const t = f.sprk[Math.floor(i / 2)]; return t !== null && t !== undefined && now - t < SPRK_SEC; };
export const sprinklerCount = (f) => f.sprk.filter((t) => t !== null).length;
// 사면 가진 밭 두 칸 사이의 비어 있는 첫 자리에 바로 설치된다. 농사 40%·매력 20%부터, 가진 밭 2칸당 1개. 설치한 자리 번호를 돌려준다
export const sprinklerSpot = (f) => f.sprk.findIndex((t, k) => t === null && k < sprinklerRoom(f.owned));
export function buySprinkler(f, wallet, now, pct = 0, charm = 0) {
  const k = sprinklerSpot(f);
  if (k < 0 || pct < SPRK_NEED || charm < SPRK_CHARM || wallet.points < SPRK_PRICE) return -1;
  wallet.points -= SPRK_PRICE; f.sprk[k] = now;
  return k;
}
// 심은 뒤 수확하기 전까지 (싹이 틀 때와 자라는 동안) 줄 수 있다
export function water(f, i, now) {
  const p = f.plots[i];
  const ph = phaseOf(p, now);
  if ((ph !== 'planting' && ph !== 'growing') || p.crop.water >= WATER_MAX || sprinklerOn(f, i, now)) return false;   // 스프링쿨러가 있으면 물 주기 단계가 없다
  p.crop.water++;
  return true;
}
// 첫 퀘스트의 첫 작물만: sec 초 뒤에 익도록 앞당긴다. 이미 그보다 빠르면 false
export function hurry(f, i, now, sec) {
  const p = f.plots[i], left = p?.crop ? remainOf(p, now) : 0;
  if (left <= sec) return false;
  p.crop.t0 -= left - sec;
  return true;
}
// 첫 퀘스트의 첫 수확만: 물을 덜 준 채 게임을 껐다 켜도 '중'은 나오게 한다. '하'는 팔 수 없어서 첫 판매가 막힌다
export function firstCare(f, i) { const c = f.plots[i]?.crop; if (c) c.water = Math.max(c.water, 3); }
// 품질을 정하는 물의 양: 스프링쿨러가 켜져 있으면 직접 준 횟수와 상관없이 SPRK_WATER
const waterOf = (f, i, now) => (sprinklerOn(f, i, now) ? SPRK_WATER : f.plots[i].crop?.water ?? 0);
// 지금 거두면 썩은 것인지 (수확 단추와 이름표도 이것을 쓴다)
export const rotten = (f, i, now) => waterOf(f, i, now) >= ROT_WATER;
// 수확하면 박스 하나. 퇴비와 멀칭이 없어지고, 돌·풀 없이 퇴비부터 다시 한다. 배움(grow)도 이때 한꺼번에 얻는다
// 배움: 퇴비 1 + 멀칭 1 + 수확 1(썩으면 0) + 직접 물 5~6번이면 1 + 잡초를 깨끗이 뽑았으면 1
// 물을 10번 다 줬으면 썩어서 보관함에 넣지 못하고 { rotten: true, crop } 를 돌려준다
export function harvest(f, i, now, random = Math.random, grow = null) {
  const p = f.plots[i];
  if (phaseOf(p, now) !== 'ripe') return null;
  const { id, water: hand, clean } = p.crop, auto = sprinklerOn(f, i, now), amount = waterOf(f, i, now), pct = grow ? pctOf(grow) : 100;
  const roll = random(), base = gradeOf(amount, () => roll, LAND_BEST[p.lv]);          // 땅 등급을 셀 품질: 농사 %와 상관없다
  let grade = gradeOf(amount, () => roll, LAND_BEST[p.lv] + (grow && pct >= 100 ? MASTER_BEST : 0));
  if (grade >= 2 && random() >= Math.min(1, pct / SKILL_FULL)) grade = 1;
  const weeds = weedy(p, now) || p.crop.wdn === true, weedDown = grade > 0 && weeds;   // 잡초를 안 뽑았으면 한 단계 내려간다 (최상이어도)
  if (weedDown) grade--;
  const box = { crop: id, grade, qty: yieldOf(id), ...(weedDown ? { weedDown: true } : {}) };
  if (grade >= 0) f.storage.boxes.push(box);
  p.crop = p.compost = p.mulch = null; delete p.pest; delete p.pestAt;
  p.t0 = p.lh = now;                                  // 3일 안에 다시 심지 않으면 밭이 초기화된다. 땅 등급이 내려가는 7일도 다시 센다
  const xp = grow && learn(grow, 2 + (grade >= 0) + (!auto && (hand === 5 || hand === 6)) + (clean === true), now * 1000);
  if (grade < 0) return { rotten: true, crop: id, ...(xp ? { xp } : {}) };
  const landGrade = Math.max(0, base - (base > 0 && weeds)), out = xp ? { ...box, xp } : { ...box };      // 창고에는 xp·landUp 을 남기지 않는다
  if (p.lv < LAND_MAX) { p.hv += landGain(p.lv, landGrade); if (p.hv >= LAND_NEED[p.lv]) { p.lv++; p.hv = 0; out.landUp = p.lv; } }
  return out;
}

// 땅 등급이 내려가기까지 남은 초. 내려갈 것이 없으면 Infinity
export const landLeft = (p, now) => (p.lv > 0 && p.lh !== null ? p.lh + LAND_DECAY_SEC - now : Infinity);
// 지금부터 쉬지 않고 해도 거두기까지 걸리는 초 (밭 가는 시간과 걷는 시간은 빼고)
export function harvestIn(p, now) {
  const ph = phaseOf(p, now), left = remainOf(p, now);
  if (p.crop) return left;
  return SPROUT_SEC + GROW_SEC + (ph === 'mulched' ? 0 : ph === 'mulching' ? left : MULCH_SEC) + (ph === 'composting' ? left : ph === 'wild' || ph === 'cleared' ? COMPOST_SEC : 0);
}
// 7일 동안 수확이 없던 땅은 한 단계씩 내려간다. 내려간 밭 수
export function decay(f, now) {
  let n = 0;
  for (let i = 0; i < f.owned; i++) {
    const p = f.plots[i];
    while (landLeft(p, now) <= 0) { p.lv--; p.hv = 0; p.lh = p.lv > 0 ? p.lh + LAND_DECAY_SEC : null; n++; }
  }
  return n;
}

// ---- 부동산: 밭 사기·내놓기 ----
// 새 밭 n 개를 산다 (값은 wallet.points 에서). 성공하면 true
// out: 게시판에 내놓은 내 밭 수. 잠깐 내놓아 싸게 사거나 10개를 넘기지 못하게 값과 한도에 함께 센다
// pct·charm: 내 농사 %와 매력 %. 여러 칸을 한 번에 사면 마지막 칸의 조건까지 본다
export function buyPlots(f, n, wallet, out = 0, pct = 0, charm = 0) {
  if (!Number.isInteger(n) || n < 1 || f.owned + out + n > PLOT_COUNT || pct < plotNeed(f.owned + out + n) || charm < plotCharm(f.owned + out + n)) return false;
  const cost = plotsCost(f.owned + out, n);
  if (wallet.points < cost) return false;
  wallet.points -= cost;
  for (let k = 0; k < n; k++) f.plots[f.owned + k] = newPlot();
  f.owned += n;
  return true;
}
// 심어 둔 작물이 없는 밭만 내놓을 수 있다. 밭은 최소 1개는 남겨야 한다
export function canSellPlot(f, i, now) {
  if (!Number.isInteger(i) || i < 0 || i >= f.owned || f.owned <= 1) return false;
  const ph = phaseOf(f.plots[i], now);
  return ph !== 'planting' && ph !== 'growing' && ph !== 'ripe';
}
// 밭 하나를 내놓으려고 뺀다. 땅 등급 {lv, hv} 를 돌려준다 (실패하면 null)
export function takePlot(f, i, now) {
  if (!canSellPlot(f, i, now)) return null;
  const { lv, hv } = f.plots[i];
  f.plots.splice(i, 1); f.plots.push(newPlot()); f.owned--;
  return { lv, hv };
}
// 사거나 거둔 밭을 받는다 (가득 차 있으면 false)
export function givePlot(f, land, now = Date.now() / 1000) {
  if (f.owned >= PLOT_COUNT) return false;
  const lv = Math.max(0, Math.min(LAND_MAX, land?.lv | 0));
  f.plots[f.owned] = newPlot(lv, Math.max(0, Math.min(Math.max(0, (LAND_NEED[lv] ?? 1) - 1), land?.hv | 0)), lv > 0 ? now : null);   // 받은 날부터 7일을 센다
  f.owned++;
  return true;
}

// 첫 퀘스트를 하는 동안: 가진 씨앗이 모두 다른 계절 것이면 지금 계절 씨앗으로 바꿔 준다 (계절이 바뀌는 때에 시작해도 막히지 않게). 바꿨으면 true
export function swapSeeds(f, season) {
  const ids = Object.keys(CROPS), n = ids.reduce((sum, id) => sum + f.seeds[id], 0), now = cropsInSeason(season);
  if (!n || now.some((id) => f.seeds[id] > 0)) return false;
  for (const id of ids) f.seeds[id] = id === now[0] ? n : 0;
  return true;
}

// ---- 보관함 ----
export const stock = (f, crop) => (f.storage.loose[crop] || 0) + f.storage.boxes.reduce((s, b) => s + (b.crop === crop ? b.qty : 0), 0);
export function addStock(f, crop, n) { f.storage.loose[crop] = (f.storage.loose[crop] || 0) + n; }
// 낱개부터 쓰고, 모자라면 오래된 박스부터 비운다
// shortcut: 팔다 취소하면 등급 없이 낱개로 돌아온다. 가격에 등급을 반영할 때 판매 목록에 등급을 함께 담을 것
export function takeStock(f, crop, n) {
  if (!(n > 0) || stock(f, crop) < n) return false;
  const loose = Math.min(n, f.storage.loose[crop] || 0);
  if (loose) { f.storage.loose[crop] -= loose; n -= loose; if (!f.storage.loose[crop]) delete f.storage.loose[crop]; }
  for (const b of f.storage.boxes) {
    if (!n) break;
    if (b.crop !== crop) continue;
    const k = Math.min(n, b.qty); b.qty -= k; n -= k;
  }
  f.storage.boxes = f.storage.boxes.filter((b) => b.qty > 0);
  return true;
}

// ---- 창고(작물·물고기 공용). 작물은 박스·낱개, 그 밖의 물건은 stacks 에 품질별로 쌓는다 ----
export function addItem(f, id, grade, n) {
  if (!ITEMS[id] || !(n > 0)) return false;
  if (CROPS[id]) { f.storage.boxes.push({ crop: id, grade: Math.max(0, Math.min(3, grade | 0)), qty: n }); return true; }
  const a = (f.storage.stacks[id] ??= [0, 0, 0, 0]);
  a[Math.max(0, Math.min(3, grade | 0))] += n;
  return true;
}
// 창고에 있는 것을 [{id, grade(-1=등급 없음), qty}] 로. 물건 정의 순서, 품질 높은 것부터
export function warehouse(f) {
  const out = [];
  for (const id of Object.keys(ITEMS)) {
    const q = [0, 0, 0, 0];
    for (const b of f.storage.boxes) if (b.crop === id) q[b.grade] += b.qty;
    (f.storage.stacks[id] || []).forEach((n, g) => { q[g] += n; });
    for (let g = 3; g >= 0; g--) if (q[g] > 0) out.push({ id, grade: g, qty: q[g] });
    const loose = f.storage.loose[id] || 0;
    if (loose > 0) out.push({ id, grade: -1, qty: loose });
  }
  return out;
}

// 창고에서 (물건, 품질) 지정해 꺼낸다. grade -1 = 등급 없는 낱개. 모자라면 아무것도 건드리지 않고 false
export function takeItem(f, id, grade, n) {
  if (!ITEMS[id] || !Number.isInteger(n) || n < 1 || !Number.isInteger(grade) || grade < -1 || grade > 3) return false;
  const have = warehouse(f).find((e) => e.id === id && e.grade === grade);
  if (!have || have.qty < n) return false;
  if (grade === -1) { f.storage.loose[id] -= n; if (!f.storage.loose[id]) delete f.storage.loose[id]; return true; }
  let left = n;
  if (CROPS[id]) {
    for (const b of f.storage.boxes) { if (!left) break; if (b.crop !== id || b.grade !== grade) continue; const k = Math.min(left, b.qty); b.qty -= k; left -= k; }
    f.storage.boxes = f.storage.boxes.filter((b) => b.qty > 0);
  } else { f.storage.stacks[id][grade] -= left; }
  return true;
}
// 되돌려 받은 물건을 같은 품질로 창고에 넣는다 (grade -1 이면 낱개)
export function giveItem(f, id, grade, n) {
  if (!ITEMS[id] || !(n > 0)) return false;
  if (grade === -1) { if (!CROPS[id]) return false; addStock(f, id, n); return true; }
  return addItem(f, id, grade, n);
}

// ---- 저장 ----
export const snapshot = (f) => ({ v: 4, landUnit: LAND_UNIT, growSec: GROW_SEC, ...JSON.parse(JSON.stringify(f)) });
export function restore(snap, now) {
  const f = newFarm();
  if (!snap || typeof snap !== 'object') return f;
  const int = (x, max = 1e6) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);
  if (snap.v === 1) {                  // 옛 울타리 농장: 씨앗·수확물은 유지, 심어 둔 작물은 씨앗으로 돌려준다
    for (const id of Object.keys(CROPS)) {
      if (snap.inventory && id in snap.inventory) f.seeds[id] = int(snap.inventory[id]);
      f.seeds[id] += (Array.isArray(snap.plots) ? snap.plots : []).filter((e) => e?.id === id).length;
      const n = int(snap.harvested?.[id]);
      if (n) f.storage.loose[id] = n;
    }
    return f;
  }
  if (snap.v !== 2 && snap.v !== 3 && snap.v !== 4) return f;
  for (const k of Object.keys(f.items)) f.items[k] = int(snap.items?.[k]);
  for (const id of Object.keys(CROPS)) {
    if (snap.seeds && id in snap.seeds) f.seeds[id] = int(snap.seeds[id]);
    const n = int(snap.storage?.loose?.[id]);
    if (n) f.storage.loose[id] = n;
  }
  for (const b of Array.isArray(snap.storage?.boxes) ? snap.storage.boxes : []) {
    if (CROPS[b?.crop] && int(b.qty) > 0) f.storage.boxes.push({ crop: b.crop, grade: int(b.grade, 3), qty: int(b.qty) });
  }
  for (const id of Object.keys(ITEMS)) {
    const a = snap.storage?.stacks?.[id];
    if (!CROPS[id] && Array.isArray(a)) { const q = [0, 1, 2, 3].map((g) => int(a[g])); if (q.some(Boolean)) f.storage.stacks[id] = q; }
  }
  const time = (t) => (Number.isFinite(t) ? Math.min(t, now) : null);
  if (snap.v === 2) {                  // 6칸 밭: 심어 둔 작물은 씨앗으로 돌려주고 넓은 밭 하나로 새로 시작
    for (const p of Array.isArray(snap.plots) ? snap.plots : []) if (CROPS[p?.crop?.id]) f.seeds[p.crop.id]++;
    return f;
  }
  f.owned = Math.max(MIN_PLOTS, int(snap.owned ?? MIN_PLOTS, PLOT_COUNT));   // 저장이 있으면 그 수 그대로(기존 사용자는 1개 유지)
  f.sprk = f.sprk.map((_, k) => time(snap.sprk?.[k]));
  const slower = snap.growSec === GROW_SEC ? 0 : GROW_SEC - 300;      // 5분이던 때 심은 작물은 남은 시간이 그대로이게 심은 때를 앞당긴다
  f.plots = f.plots.map((blank, i) => {
    const s = snap.plots?.[i];
    if (!s) return blank;
    const c = s.crop;
    const crop = c && CROPS[c.id] && Number.isFinite(c.t0)
      ? { id: c.id, t0: Math.min(c.t0, now) - slower, water: int(c.water, WATER_MAX), ...(Number.isFinite(c.wk) ? { wk: c.wk } : {}), ...(c.pulled ? { pulled: true } : {}), ...(c.wdn ? { wdn: true } : {}), ...(c.clean ? { clean: true } : {}) } : null;
    const lv = int(s.lv, LAND_MAX), hv0 = int(snap.v === 3 ? s.hv * 1.5 : s.hv);
    const hv = Math.min(snap.landUnit === LAND_UNIT ? hv0 : landHv(lv, hv0), Math.max(0, (LAND_NEED[lv] ?? 1) - 1));
    return { tilled: s.tilled === true, seed: int(s.seed), t0: time(s.t0), compost: time(s.compost), mulch: time(s.mulch), crop, lv, hv, lh: s.lv > 0 ? time(s.lh) ?? now : time(s.lh), ...(PESTS[s.pest] && Number.isFinite(s.pestAt) ? { pest: s.pest, pestAt: s.pestAt } : {}) };
  });
  return f;
}

// ---- 이웃에게 보여 줄 밭 모습: 밭마다 글자 하나(밭 단계 + 작물 크기). 서버가 6글자만 받아서 남는 자리는 0 으로 채운다 ----
const PHASES = ['wild', 'cleared', 'composting', 'composted', 'mulching', 'mulched', 'planting', 'growing', 'ripe'];
// 글자 0~2번째 = 밭 단계(지금은 첫 밭만), 3번째 = 그 밭에 심은 작물 종류(CROPS 순서, 0=옥수수), 4~5번째 = 가장 많이 자란 작물(아래). 옛 접속자는 '0'이다
export function farmLook(f, now) {
  const ids = Object.keys(CROPS);
  const ph = f.plots.slice(0, 1).map((p) => String.fromCharCode(48 + PHASES.indexOf(phaseOf(p, now)) * 5 + cropStage(p, now) + 1)).join('').padEnd(3, '0');
  const cr = f.plots.slice(0, 1).map((p) => String.fromCharCode(48 + Math.max(0, ids.indexOf(p.crop?.id)))).join('').padEnd(3, '0');
  // 4번째 = 가장 많이 자란 작물 종류, 5번째 = 그 밭의 땅 등급(0~3)×11 + 자란 정도(10% 단위, 0~10). 옛 접속자는 '0'이라 '없음'으로 읽는다
  const b = bestGrowth(f, now);
  const bc = String.fromCharCode(48 + Math.max(0, ids.indexOf(b?.id)));
  const bp = String.fromCharCode(48 + (b ? Math.max(1, b.lv * 11 + Math.round(b.pct / 10)) : 0));
  return ph + cr.slice(0, 1) + bc + bp;
}
// 0~100: 심은 작물이 얼마나 자랐는지. 수확 철이면 100
export function growthPct(p, now) {
  if (!p.crop) return 0;
  const total = SPROUT_SEC + growOf(p.crop);
  return Math.max(0, Math.min(100, Math.floor(((now - p.crop.t0) / total) * 100)));
}
// 내 밭 가운데 가장 많이 자란 작물 { id, pct, lv } (땅 등급은 가장 높은 것을 우선). 심은 게 없으면 null
export function bestGrowth(f, now) {
  let best = null;
  f.plots.slice(0, f.owned ?? MIN_PLOTS).forEach((p) => {
    if (!p.crop) return;
    const pct = growthPct(p, now), lv = p.lv || 0;
    if (!best || pct > best.pct || (pct === best.pct && lv > best.lv)) best = { id: p.crop.id, pct, lv };
  });
  return best;
}
// 받은 글자에서 가장 많이 자란 작물을 읽는다. 없거나 옛 모양이면 null
export function parseBest(str) {
  const n = (String(str).charCodeAt(5) || 48) - 48, c = (String(str).charCodeAt(4) || 48) - 48;
  const ids = Object.keys(CROPS);
  if (!(n > 0 && n < 4 * 11) || !ids[c]) return null;
  const lv = Math.floor(n / 11), pct = (n % 11) * 10;
  return { id: ids[c], pct, lv };
}
// 받은 글자를 읽는다. 이상한 글자는 '아직 돌밭'으로 본다
export function parseLook(str, count = 1) {
  return Array.from({ length: count }, (_, i) => {
    const n = (String(str).charCodeAt(i) || 48) - 48;
    const ids = Object.keys(CROPS), c = (String(str).charCodeAt(3 + i) || 48) - 48;
    const crop = ids[c >= 0 && c < ids.length ? c : 0];
    if (!(n >= 0 && n < PHASES.length * 5)) return { phase: 'wild', stage: -1, crop };
    return { phase: PHASES[Math.floor(n / 5)], stage: (n % 5) - 1, crop };
  });
}
