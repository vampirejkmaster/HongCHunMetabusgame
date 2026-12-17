// 🍢 장터 먹거리: 포인트로 사 먹고, 잠깐 쓰이는 가벼운 혜택을 받아요. THREE·DOM 을 쓰지 않는다. 값은 모두 임시.
// speedSec: 그동안 걸음이 SPEED_BONUS 만큼 빨라짐, waterSaves: 다음 물 주기 몇 번을 두 번으로 쳐 줌(물 주는 횟수 규칙은 그대로, 한 번 덜 눌러도 되는 정도)
export const SPEED_BONUS = 1.25;
export const SNACKS = [
  { id: 'eomuk', name: '어묵', emoji: '🍢', price: 3, desc: '뜨끈한 국물 한 잔', speedSec: 90, waterSaves: 0, buff: '발걸음이 가벼워져요 (이동 25% 빠르게, 90초)' },
  { id: 'hotteok', name: '호떡', emoji: '🥞', price: 4, desc: '달콤한 씨앗 호떡', speedSec: 150, waterSaves: 0, buff: '힘이 불끈! (이동 25% 빠르게, 2분 30초)' },
  { id: 'corn', name: '찐옥수수', emoji: '🌽', price: 4, desc: '쫀득한 찰옥수수', speedSec: 0, waterSaves: 1, buff: '다음 물 주기 한 번이 두 번 주는 효과' },
  { id: 'memil', name: '메밀전병', emoji: '🥟', price: 5, desc: '김치 소를 넣은 강원도 전병', speedSec: 60, waterSaves: 1, buff: '이동 25% 빠르게 1분 + 다음 물 주기 한 번이 두 번' },
];
export const byId = (id) => SNACKS.find((s) => s.id === id);

// 혜택 상태(저장하지 않음: 새로고침하면 사라져요)와 먹은 횟수(저장함)
export function createSnacks({ wallet, now = () => Date.now() }) {
  const buffs = { speedUntil: 0, waterSaves: 0 };
  const eaten = Object.fromEntries(SNACKS.map((s) => [s.id, 0]));
  function restore(s) { if (s && typeof s === 'object') for (const k of Object.keys(eaten)) eaten[k] = Math.max(0, Math.floor(Number(s[k]) || 0)); }
  function buy(id) {
    const s = byId(id);
    if (!s) return { ok: false, msg: '그런 음식은 없어요' };
    if (wallet.points < s.price) return { ok: false, msg: `포인트가 모자라요 (${s.price}P 필요)` };
    wallet.points -= s.price; eaten[id]++;
    if (s.speedSec) buffs.speedUntil = Math.max(buffs.speedUntil, now()) + s.speedSec * 1000;   // 겹쳐 먹으면 시간이 이어짐
    if (s.waterSaves) buffs.waterSaves = Math.min(3, buffs.waterSaves + s.waterSaves);
    return { ok: true, snack: s, msg: `${s.emoji} ${s.name} 냠냠! (-${s.price}P) ${s.buff}` };
  }
  const speedMul = () => (now() < buffs.speedUntil ? SPEED_BONUS : 1);
  const useWaterSave = () => { if (buffs.waterSaves > 0) { buffs.waterSaves--; return true; } return false; };
  return { buy, eaten, restore, buffs, speedMul, useWaterSave };
}
