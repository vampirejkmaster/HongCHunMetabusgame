// 🎣 낚시 장비·미끼·기록과 꽁꽁축제 먹거리. THREE·DOM 을 쓰지 않는다. 값은 모두 임시.
import { BAITS, SPOTS } from './fish-data.js';
import { LURE_COLORS, lureColor, colorName } from './lure-colors.js';

// cat: 매점 칸(river: 쏘가리/견지, ice: 꽁꽁축제 낚시용품). pack: 미끼는 묶음으로 팔아요
export const ROD_PRICE = 50;      // 루어 낚싯대 값. 사용자가 정했다
export const GEAR = {
  lurerod: { name: '루어 낚싯대', emoji: '🎣', price: ROD_PRICE, cat: 'sogari', once: true, desc: '홍천강에서 루어를 던지는 낚싯대. 한 번 사면 계속 써요 (루어 필요)' },
  minnow: { name: '미노우 루어', emoji: '🪝', price: 30, cat: 'sogari', method: 'minnow', desc: '천천히 가라앉는 물고기 모양 루어. 쏘가리·끄리를 노려요 (줄이 끊기거나 돌에 걸리면 잃어버릴 수 있어요)' },
  jighead: { name: '지그헤드+그럽웜', emoji: '🪱', price: 25, cat: 'sogari', method: 'jighead', desc: '빨리 가라앉아 바닥을 훑는 채비. 꺽지·쏘가리에 좋아요 (줄이 끊기거나 돌에 걸리면 잃어버릴 수 있어요)' },
  kyunji: { name: '견지대', emoji: '🎣', price: 40, cat: 'kyunji', method: 'kyunji', desc: '손으로 줄을 감는 전통 견지낚싯대. 한 번 사면 계속 써요 (미끼 필요)' },
  worm: { name: '지렁이 10마리', emoji: '🪱', price: 8, cat: 'kyunji', pack: 10, bait: 'worm', desc: '큰 고기도 잘 물어요' },
  maggot: { name: '구더기 10마리', emoji: '🐛', price: 10, cat: 'kyunji', pack: 10, bait: 'maggot', desc: '입질이 빨라요' },
  chum: { name: '떡밥 10개', emoji: '🍚', price: 5, cat: 'chum', pack: 10, desc: '찌 근처에 뿌리면 물고기가 모여 남은 기다림이 절반으로 줄어요 (강낚시)' },
  waders: { name: '웨이더', emoji: '🥾', price: 120, cat: 'wear', once: true, desc: '가슴까지 오는 방수 장화. 강을 걸어서 건널 수 있고, 물속에서 던지면 더 큰 어종을 노려요 (밤엔 헤드랜턴도 필요)' },
  headlamp: { name: '헤드랜턴', emoji: '🔦', price: 40, cat: 'wear', once: true, desc: '밤에 물속에 들어가려면 꼭 필요해요. 캐릭터를 누르면 켜고 꺼요' },
  icerod: { name: '얼음낚싯대', emoji: '🎣', price: 20, cat: 'ice', method: 'ice', desc: '얼음구멍용 짧은 낚싯대. 한 번 사면 계속 써요 (미끼 필요)' },
  icebait: { name: '송어 미끼 10개', emoji: '🪱', price: 8, cat: 'ice', pack: 10, bait: 'icebait', desc: '송어가 좋아하는 미끼' },
};
// 견지낚시를 나중에 열 때까지 화면에서 숨긴다. true 로 바꾸면 다시 열린다(산 견지대·미끼는 숨긴 동안에도 저장에 남는다)
export const KYUNJI_OPEN = false;
export const SHOP_CATS = {
  river: [['sogari', '🎣 쏘가리낚시'], ...(KYUNJI_OPEN ? [['kyunji', '🎣 견지낚시']] : []), ['chum', '🍚 떡밥'], ['wear', '🥾 웨이더·헤드랜턴']],
  ice: [['ice', '🧊 낚시용품']],
};
// 꽁꽁축제 먹거리: 하나가 시장의 가게 하나다(fest-market.js). 실제 축제 매점을 확인한 목록이 아니라 겨울 축제 먹거리 일반을 본뜬 임시 메뉴예요
export const FOODS = [
  { id: 'troutgrill', name: '송어구이', emoji: '🐟', price: 12, desc: '숯불에 노릇노릇' },
  { id: 'troutsashimi', name: '송어회', emoji: '🍣', price: 15, desc: '쫄깃한 송어회' },
  { id: 'eomuk', name: '어묵', emoji: '🍢', price: 3, desc: '뜨끈한 국물과 함께' },
  { id: 'hotteok', name: '호떡', emoji: '🥞', price: 4, desc: '달콤한 씨앗 호떡' },
  { id: 'bungeoppang', name: '붕어빵', emoji: '🐟', price: 3, desc: '바삭한 팥 붕어빵' },
  { id: 'ramyeon', name: '컵라면', emoji: '🍜', price: 4, desc: '얼음 위에서 먹는 라면' },
  { id: 'yuja', name: '유자차', emoji: '🍵', price: 3, desc: '몸이 사르르 녹아요' },
];
const RECORD_MAX = 200;

const eul = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 !== 0 ? '을' : '를'; };
const eun = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 !== 0 ? '은' : '는'; };
export function createGear(wallet, kyunji = KYUNJI_OPEN) {
  const owned = Object.fromEntries(Object.keys(GEAR).map((k) => [k, 0]));
  const colors = {}, color = {};              // 루어를 색마다 센 것(합계는 늘 owned 와 같다)과 고른 색
  for (const id in LURE_COLORS) { colors[id] = Object.fromEntries(LURE_COLORS[id].map((c) => [c.id, 0])); color[id] = lureColor(id); }
  const eaten = Object.fromEntries(FOODS.map((f) => [f.id, 0]));
  const records = {};                         // { 어종: { cm, at } }
  let method = 'minnow', bait = 'worm', wadersOn = false, gifted = false, rodGift = false;      // rodGift: 낚싯대를 그냥 주었는데 아직 알리지 않았다
  const int = (x, max = 9999) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);

  // 고른 색이 0개면 목록에서 그다음 가진 색으로 바꾼다. 다 없으면 그대로 둔다
  function settle(id) {
    const list = LURE_COLORS[id], at = list.findIndex((c) => c.id === color[id]);
    color[id] = [...list.slice(at), ...list.slice(0, at)].find((c) => colors[id][c.id] > 0)?.id ?? color[id];
  }
  function pickColor(id, c) { if (!(colors[id]?.[c] > 0)) return false; color[id] = c; method = id; return true; }
  function buy(id, want) {
    const g = GEAR[id];
    if (!g) return { ok: false, msg: '그런 물건은 없어요' };
    if (wallet.points < g.price) return { ok: false, msg: `포인트가 모자라요 (${g.price}P 필요)` };
    if ((g.method === 'kyunji' || g.method === 'ice' || g.once) && owned[id] > 0) return { ok: false, msg: `${g.name}${eun(g.name)} 이미 있어요` };
    wallet.points -= g.price; owned[id] += g.pack || 1;
    if (colors[id]) {
      const c = lureColor(id, want); colors[id][c]++; settle(id);
      return { ok: true, msg: `${g.emoji} ${colorName(id, c)} ${g.name}${eul(g.name)} 샀어요 (-${g.price}P)${color[id] === c ? '' : ' · 🎒 장비에서 색을 바꿔 써요'}` };
    }
    if (id === 'waders') { wadersOn = true; return { ok: true, msg: `${g.emoji} ${g.name}${eul(g.name)} 샀고 바로 입었어요 (-${g.price}P) · 🥾 버튼으로 입고 벗어요` }; }
    return { ok: true, msg: `${g.emoji} ${g.name}${eul(g.name)} 샀어요 (-${g.price}P)` };
  }
  function eat(id) {
    const f = FOODS.find((x) => x.id === id);
    if (!f) return { ok: false, msg: '그런 음식은 없어요' };
    if (wallet.points < f.price) return { ok: false, msg: `포인트가 모자라요 (${f.price}P 필요)` };
    wallet.points -= f.price; eaten[id]++;
    return { ok: true, msg: `${f.emoji} ${f.name} 나왔어요! (-${f.price}P)` };
  }
  // 지금 쓸 수 있는 낚시 방법(장비가 있어야 하고 미끼가 필요한 것은 미끼도 있어야 한다)
  const hasBait = (m) => (m === 'kyunji' ? owned.worm + owned.maggot > 0 : m === 'ice' ? owned.icebait > 0 : true);
  const hasRod = (m) => owned[m === 'ice' ? 'icerod' : m] > 0;
  const methodsFor = (place) => (place === 'ice' ? ['ice'] : kyunji ? ['minnow', 'jighead', 'kyunji'] : ['minnow', 'jighead']);
  const available = (place) => methodsFor(place).filter((m) => hasRod(m));
  // 견지낚시를 숨긴 동안 견지대만 있고 루어가 없는 사람
  const onlyKyunji = () => !kyunji && owned.kyunji > 0 && !available('river').length;
  // 그런 사람에게 지그헤드 1개를 한 번만 준다. 주었으면 true
  function giftLure() {
    if (!willGift()) return false;
    gifted = true; owned.jighead++; colors.jighead[lureColor('jighead')]++; settle('jighead'); method = 'jighead';
    return true;
  }
  const willGift = () => !gifted && onlyKyunji();
  // 그냥 준 낚싯대를 알릴 때 한 번만 true
  const tellRod = () => { const was = rodGift; rodGift = false; return was; };
  // 이번에 던질 수 있는지. 방법을 지정하지 않으면 고른 방법(없으면 가진 것 중 하나)
  function ready(place) {
    const list = available(place), m = list.includes(method) ? method : list[0];
    if (place !== 'ice' && m !== 'kyunji' && !(owned.lurerod > 0)) return { ok: false, msg: '낚싯대가 없어요. 낚시터 매점에서 루어 낚싯대를 사 주세요' };
    if (!list.length) return { ok: false, msg: place === 'ice' ? '얼음낚싯대가 없어요. 매점에서 사 주세요' : onlyKyunji() ? '견지낚시는 준비 중이에요. 매점에서 루어를 사 주세요' : '루어가 없어요. 낚시터 매점에서 사 주세요' };
    if (!hasBait(m)) return { ok: false, msg: '미끼가 떨어졌어요. 매점에서 사 주세요' };
    return { ok: true, method: m };
  }
  // 던질 때 미끼를 하나 쓴다. 쓴 미끼 이름(없으면 null)
  function useBait(m) {
    if (m === 'ice') { owned.icebait--; return 'icebait'; }
    if (m !== 'kyunji') return null;
    const pick = owned[bait] > 0 ? bait : bait === 'worm' ? 'maggot' : 'worm';
    owned[pick]--; return pick;
  }
  // 줄이 끊겼을 때: 루어는 가끔 잃어버린다. 잃어버렸으면 true
  function onSnap(m, c, rand = Math.random) {
    if (colors[m] && rand() < 0.15) { loseLure(m, c); return true; }
    return false;
  }
  // 하나 잃는다. c: 던질 때의 색(던진 뒤에 다른 색을 골랐을 수 있다)
  function loseLure(m, c) { if (!(colors[m][c] > 0)) return; colors[m][c]--; owned[m]--; settle(m); }
  // 기록: 그 어종에서 가장 큰 것이면 새 기록
  function record(id, cm, at = Date.now()) {
    const old = records[id]?.cm ?? 0;
    return { isNew: cm > old, old, save() { if (cm > (records[id]?.cm ?? 0)) records[id] = { cm, at }; } };
  }
  const snapshot = () => ({ owned: { ...owned }, colors: JSON.parse(JSON.stringify(colors)), color: { ...color }, eaten: { ...eaten }, records: JSON.parse(JSON.stringify(records)), method, bait, wadersOn, gifted, rodGift });
  // 웨이더 입기/벗기 (있어야 입을 수 있어요)
  function toggleWaders() {
    if (!(owned.waders > 0)) return { ok: false, on: false, msg: '웨이더가 없어요. 낚시터 매점에서 사 주세요' };
    wadersOn = !wadersOn;
    return { ok: true, on: wadersOn, msg: wadersOn ? '🥾 웨이더를 입었어요. 강을 걸어서 건널 수 있어요. 던질 때는 캐스팅 버튼을 눌러요' : '🥾 웨이더를 벗었어요' };
  }
  function restore(s) {
    if (!s || typeof s !== 'object') return;
    for (const k of Object.keys(owned)) owned[k] = int(s.owned?.[k]);
    for (const id in colors) {                // 색이 적히지 않은 것(옛 저장)은 첫 색으로 넣어 개수가 줄지 않게 한다
      let left = owned[id];
      for (const c in colors[id]) { colors[id][c] = Math.min(left, int(s.colors?.[id]?.[c])); left -= colors[id][c]; }
      colors[id][lureColor(id)] += left; color[id] = lureColor(id, s.color?.[id]); settle(id);
    }
    for (const k of Object.keys(eaten)) eaten[k] = int(s.eaten?.[k]);
    for (const [id, r] of Object.entries(s.records && typeof s.records === 'object' ? s.records : {}).slice(0, RECORD_MAX)) {
      if (/^[a-z]{2,16}$/.test(id) && Number.isFinite(r?.cm) && r.cm > 0 && r.cm < 300) records[id] = { cm: Math.round(r.cm * 10) / 10, at: Number.isFinite(r.at) ? r.at : 0 };
    }
    if (methodsFor('river').includes(s.method)) method = s.method;
    if (BAITS[s.bait]) bait = s.bait;
    wadersOn = s.wadersOn === true && owned.waders > 0; gifted = s.gifted === true;
    // 낚싯대를 팔기 전의 저장(낚싯대 칸이 없다)에 루어·견지대나 강 물고기 기록이 있으면 낚싯대를 그냥 준다. 다음 저장부터는 칸이 있어 한 번뿐이다
    if (!(s.owned && 'lurerod' in s.owned) && (owned.minnow + owned.jighead + owned.kyunji > 0 || Object.keys(records).some((id) => ['down', 'mid', 'up'].some((p) => id in SPOTS[p].w)))) { owned.lurerod = 1; rodGift = true; } else rodGift = s.rodGift === true;
  }
  return {
    owned, colors, color, pickColor, eaten, records, buy, eat, ready, giftLure, willGift, tellRod, methodsFor, available, useBait, onSnap, loseLure, record, snapshot, restore, hasBait,
    toggleWaders, get wadersOn() { return wadersOn && owned.waders > 0; },
    get method() { return method; }, set method(m) { method = m; },
    get bait() { return bait; }, set bait(b) { bait = b; },
  };
}
