// 농사 5단계 규칙, 시간·가격 상수, 보관함. THREE 를 쓰지 않는다 (시험: node tools/test-farm-rules.mjs).

// ---- 시간(초). 수확까지 걸리는 시간(GROW)은 아직 미정이라 임시 값 ----
export const CLEAR_SEC = 2, CLEAR_SEC_TOOL = 0.5;
export const COMPOST_SEC = 9;      // 흰색 → 초록 → 흑갈색 (임시)
export const MULCH_SEC = 10;
export const SPROUT_SEC = 10;      // 심은 뒤 자라기 시작할 때까지. 이 동안 물을 줄 수 있다
export const GROW_SEC = 15;        // 임시
export const ROCKS = 3, WEEDS = 3; // 밭 한 칸마다
export const WATER_MAX = 2;

export const CROPS = {
  corn: { name: '옥수수', boxName: '홍천옥수수', emoji: '🌽', yield: 2, basePrice: 10 }, // basePrice = 장터 기본 시세(P)
};

// ---- 품질 4등급. 가격 반영은 아직 안 함(자리표시) ----
export const GRADES = ['하', '중', '상', '최상'];
export const GRADE_PRICE_MULT = [1, 1, 1, 1];   // 미정
export const WEATHER_SCORE = { clear: 1, rain: 1, cloud: 0, fog: 0, snow: -1 };
export const gradeOf = (water, weather) => Math.max(0, Math.min(3, water + (WEATHER_SCORE[weather] ?? 0)));

// ---- 종묘사 (값은 임시) ----
export const SHOP = [
  { id: 'compost', name: '퇴비', emoji: '💩', price: 5 },
  { id: 'mulch', name: '멀칭 비닐', emoji: '⬛', price: 5 },
  { id: 'seed', name: '옥수수씨앗', emoji: '🌽', price: 5 },
  { id: 'shovel', name: '삽', emoji: '🛠️', price: 30, tool: true },
  { id: 'fork', name: '쇠스랑', emoji: '🔱', price: 30, tool: true },
  { id: 'hoe', name: '괭이', emoji: '⛏️', price: 30, tool: true },
];

export const PLOT_COUNT = 6;
export const newPlot = () => ({ rocks: ROCKS, weeds: WEEDS, compost: null, mulch: null, crop: null });
export function newFarm() {
  return {
    items: { compost: 0, mulch: 0, shovel: 0, fork: 0, hoe: 0 },
    seeds: { corn: 5 },
    wear: { hat: 'straw' },                       // 갈색 밀짚모자(기본 지급, 착용)
    // 보관함: 수확 박스 + 낱개(산 것·돌려받은 것). capacity 는 나중에 창고를 살 때 쓴다 (null = 제한 없음)
    storage: { boxes: [], loose: {}, capacity: null },
    plots: Array.from({ length: PLOT_COUNT }, newPlot),
  };
}

export function phaseOf(p, now) {
  if (p.rocks > 0 || p.weeds > 0) return 'wild';
  if (p.compost === null) return 'cleared';
  if (now - p.compost < COMPOST_SEC) return 'composting';
  if (p.mulch === null) return 'composted';
  if (now - p.mulch < MULCH_SEC) return 'mulching';
  if (!p.crop) return 'mulched';
  const e = now - p.crop.t0;
  if (e < SPROUT_SEC) return 'planting';
  return e < SPROUT_SEC + GROW_SEC ? 'growing' : 'ripe';
}
// 지금 단계가 끝날 때까지 남은 초
export function remainOf(p, now) {
  const ph = phaseOf(p, now);
  if (ph === 'composting') return p.compost + COMPOST_SEC - now;
  if (ph === 'mulching') return p.mulch + MULCH_SEC - now;
  if (ph === 'planting' || ph === 'growing') return p.crop.t0 + SPROUT_SEC + GROW_SEC - now;
  return 0;
}
// 0 씨앗, 1 새싹, 2 자라는 중, 3 수확 가능, -1 없음
export function cropStage(p, now) {
  const ph = phaseOf(p, now);
  if (ph === 'planting') return 0;
  if (ph === 'ripe') return 3;
  if (ph === 'growing') return now - p.crop.t0 - SPROUT_SEC < GROW_SEC / 2 ? 1 : 2;
  return -1;
}

export const hasTool = (f) => f.items.shovel + f.items.fork + f.items.hoe > 0;
export const clearSeconds = (f) => (hasTool(f) ? CLEAR_SEC_TOOL : CLEAR_SEC);

// 아래 동작들은 순서가 맞을 때만 true 를 돌려준다
export function clearOne(f, i, kind) {
  const p = f.plots[i];
  if ((kind !== 'rocks' && kind !== 'weeds') || !p || p[kind] <= 0) return false;
  p[kind]--;
  return true;
}
export function spreadCompost(f, i, now) {
  const p = f.plots[i];
  if (phaseOf(p, now) !== 'cleared' || f.items.compost <= 0) return false;
  f.items.compost--; p.compost = now;
  return true;
}
export function layMulch(f, i, now) {
  const p = f.plots[i];
  if (phaseOf(p, now) !== 'composted' || f.items.mulch <= 0) return false;
  f.items.mulch--; p.mulch = now;
  return true;
}
export function plant(f, i, id, now, weather = 'cloud') {
  const p = f.plots[i];
  if (!CROPS[id] || phaseOf(p, now) !== 'mulched' || !(f.seeds[id] > 0)) return false;
  f.seeds[id]--; p.crop = { id, t0: now, water: 0, weather };
  return true;
}
export function water(f, i, now) {
  const p = f.plots[i];
  if (phaseOf(p, now) !== 'planting' || p.crop.water >= WATER_MAX) return false;
  p.crop.water++;
  return true;
}
// 수확하면 박스 하나. 돌·잡초는 다시 나지 않고 퇴비부터 다시 한다
export function harvest(f, i, now) {
  const p = f.plots[i];
  if (phaseOf(p, now) !== 'ripe') return null;
  const box = { crop: p.crop.id, grade: gradeOf(p.crop.water, p.crop.weather), qty: CROPS[p.crop.id].yield };
  f.storage.boxes.push(box);
  p.compost = p.mulch = p.crop = null;
  return box;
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

// ---- 저장 ----
export const snapshot = (f) => ({ v: 2, ...JSON.parse(JSON.stringify(f)) });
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
  if (snap.v !== 2) return f;
  for (const k of Object.keys(f.items)) f.items[k] = int(snap.items?.[k]);
  for (const id of Object.keys(CROPS)) {
    if (snap.seeds && id in snap.seeds) f.seeds[id] = int(snap.seeds[id]);
    const n = int(snap.storage?.loose?.[id]);
    if (n) f.storage.loose[id] = n;
  }
  for (const b of Array.isArray(snap.storage?.boxes) ? snap.storage.boxes : []) {
    if (CROPS[b?.crop] && int(b.qty) > 0) f.storage.boxes.push({ crop: b.crop, grade: int(b.grade, 3), qty: int(b.qty) });
  }
  const time = (t) => (Number.isFinite(t) ? Math.min(t, now) : null);
  f.plots = f.plots.map((blank, i) => {
    const s = snap.plots?.[i];
    if (!s) return blank;
    const c = s.crop;
    const crop = c && CROPS[c.id] && Number.isFinite(c.t0)
      ? { id: c.id, t0: Math.min(c.t0, now), water: int(c.water, WATER_MAX), weather: String(c.weather) } : null;
    return { rocks: int(s.rocks, ROCKS), weeds: int(s.weeds, WEEDS), compost: time(s.compost), mulch: time(s.mulch), crop };
  });
  return f;
}

// ---- 이웃에게 보여 줄 밭 모습: 칸마다 글자 하나(밭 단계 + 작물 크기), 6칸이면 글자 6개 ----
const PHASES = ['wild', 'cleared', 'composting', 'composted', 'mulching', 'mulched', 'planting', 'growing', 'ripe'];
export function farmLook(f, now) {
  return f.plots.map((p) => String.fromCharCode(48 + PHASES.indexOf(phaseOf(p, now)) * 5 + cropStage(p, now) + 1)).join('');
}
// 받은 글자를 읽는다. 이상한 글자는 '아직 돌밭'으로 본다
export function parseLook(str) {
  return Array.from({ length: PLOT_COUNT }, (_, i) => {
    const n = (String(str).charCodeAt(i) || 48) - 48;
    if (!(n >= 0 && n < PHASES.length * 5)) return { phase: 'wild', stage: -1 };
    return { phase: PHASES[Math.floor(n / 5)], stage: (n % 5) - 1 };
  });
}
