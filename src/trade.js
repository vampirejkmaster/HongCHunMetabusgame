// 포인트 지갑. 예전의 "가상 이웃과 거래 테스트"는 진짜 장터(5일장, src/market.js)로 바뀌었다.
// 옛 저장 데이터에 가상 장터에 내놓은 물건이 남아 있으면 restore() 가 수확물로 돌려준다.
import { CROPS } from './farm.js';

export const START_POINTS = 1000;   // 신규 유저 시작 포인트 (진짜 돈이 아님)

export function createTrade(farm) {
  const wallet = { points: START_POINTS };
  function restore(legacy) {
    for (const e of Array.isArray(legacy) ? legacy : []) {
      if (e && Object.hasOwn(CROPS, e.crop) && Number.isInteger(e.qty) && e.qty > 0) farm.addStock(e.crop, e.qty);
    }
  }
  return { wallet, restore };
}
