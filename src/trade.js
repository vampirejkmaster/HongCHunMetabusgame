// 장터 규칙: 포인트 지갑, 사기·팔기·취소.
// 아직 서버가 없어서 "다른 사용자"는 가상 인물이다. 나중에 서버를 붙이면 이 파일의 listings 부분만 서버 통신으로 바꾸면 된다.
import { CROPS } from './farm.js';

const NPC_NAMES = ['하늘이네 텃밭', '두촌 이장님', '산골 농부', '자은리 할머니', '옥수수 청년'];
export const START_POINTS = 100;   // 테스트용 시작 포인트 (진짜 돈이 아님)
export const PRICE_MIN = 1, PRICE_MAX = 99;
const SELL_LIMIT = 1.15;           // 시세의 1.15배까지는 가상 구매자가 사 줌

export function createTrade(farm, onChange, notify) {
  const wallet = { points: START_POINTS };
  const listings = [];             // { id, seller, mine, crop, qty, price, readyAt }
  const ref = {};                  // 작물별 현재 시세
  for (const id of Object.keys(CROPS)) ref[id] = CROPS[id].basePrice;
  let nextId = 1;
  const now = () => performance.now() / 1000;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const irnd = (a, b) => Math.round(rnd(a, b));

  function addNpcListing() {
    const crop = Object.keys(CROPS)[0];
    listings.push({
      id: nextId++, seller: NPC_NAMES[irnd(0, NPC_NAMES.length - 1)], mine: false, crop,
      qty: irnd(2, 6), price: Math.max(PRICE_MIN, Math.round(ref[crop] * rnd(0.85, 1.25))), readyAt: null,
    });
  }
  for (let i = 0; i < 3; i++) addNpcListing();

  const sellable = (l) => l.price <= Math.round(ref[l.crop] * SELL_LIMIT);

  function stock(crop) { return farm.harvested[crop] || 0; }

  function buy(id, qty) {
    const l = listings.find((x) => x.id === id && !x.mine);
    if (!l) return { ok: false, msg: '이미 팔린 물건이에요' };
    const n = qty === 'all' ? l.qty : Math.min(qty, l.qty);
    const cost = n * l.price;
    if (cost > wallet.points) return { ok: false, msg: `포인트가 부족해요 (${cost}P 필요)` };
    wallet.points -= cost;
    farm.harvested[l.crop] = stock(l.crop) + n;
    l.qty -= n;
    if (l.qty <= 0) listings.splice(listings.indexOf(l), 1);
    onChange();
    return { ok: true, msg: `${CROPS[l.crop].emoji} ${CROPS[l.crop].name} ${n}개를 샀어요 -${cost}P` };
  }

  function sell(crop, qty, price) {
    if (qty < 1 || qty > stock(crop)) return { ok: false, msg: '수확물이 부족해요' };
    if (price < PRICE_MIN || price > PRICE_MAX) return { ok: false, msg: `가격은 ${PRICE_MIN}~${PRICE_MAX}P예요` };
    farm.harvested[crop] -= qty;
    const l = { id: nextId++, seller: '나', mine: true, crop, qty, price, readyAt: null };
    if (sellable(l)) l.readyAt = now() + rnd(4, 10);
    listings.push(l);
    onChange();
    return { ok: true, msg: sellable(l) ? '장터에 내놓았어요. 구매자를 기다려요' : '내놓았어요. 시세보다 비싸서 안 팔릴 수 있어요' };
  }

  function cancel(id) {
    const l = listings.find((x) => x.id === id && x.mine);
    if (!l) return { ok: false, msg: '이미 팔렸어요' };
    farm.harvested[l.crop] = stock(l.crop) + l.qty;
    listings.splice(listings.indexOf(l), 1);
    onChange();
    return { ok: true, msg: '판매를 취소하고 수확물을 돌려받았어요' };
  }

  // 내가 내놓은 물건 저장·불러오기 (수확물은 내놓는 순간 창고에서 빠지므로 저장하지 않으면 사라진다)
  const snapshot = () => listings.filter((l) => l.mine).map(({ crop, qty, price }) => ({ crop, qty, price }));
  function restore(snap) {
    for (const e of Array.isArray(snap) ? snap : []) {
      if (!e || !Object.hasOwn(CROPS, e.crop) || !Number.isInteger(e.qty) || e.qty < 1) continue;
      if (!Number.isInteger(e.price) || e.price < PRICE_MIN || e.price > PRICE_MAX) continue;
      listings.push({ id: nextId++, seller: '나', mine: true, crop: e.crop, qty: e.qty, price: e.price, readyAt: null });
    }
  }

  let tick = 0;
  function update(dt) {
    const t = now();
    for (const l of [...listings]) {
      if (!l.mine) continue;
      if (l.readyAt === null && sellable(l)) l.readyAt = t + rnd(4, 10);   // 시세가 맞춰지면 구매자가 나타남
      if (l.readyAt !== null && l.readyAt <= t) {
        const total = l.qty * l.price;
        wallet.points += total;
        listings.splice(listings.indexOf(l), 1);
        notify(`🧺 ${CROPS[l.crop].name} ${l.qty}개가 팔렸어요 +${total}P`);
        onChange();
      }
    }
    tick += dt;
    if (tick >= 30) {          // 30초마다 시세가 조금 흔들리고, 새 물건이 올라옴
      tick = 0;
      for (const id of Object.keys(ref)) ref[id] = Math.min(14, Math.max(7, ref[id] + irnd(-1, 1)));
      if (listings.filter((x) => !x.mine).length < 6) addNpcListing();
      onChange();
    }
  }

  return { wallet, listings, ref, stock, buy, sell, cancel, update, sellable, snapshot, restore };
}
