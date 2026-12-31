// 창고에 넣을 수 있는 물건의 "카드"(정의). 새 물건은 여기에 한 줄 더하면 창고 화면에 나와요. THREE 를 쓰지 않는다.
// kind: crop(작물) | fish(물고기). live: false 면 아직 얻을 방법이 없고 구조만 준비된 물건
// 작물의 실제 수확·가격 값은 farm-rules.js 의 CROPS 가 가지고 있고, 여기서는 창고에 보이는 모습만 정해요.
export const KINDS = { crop: { name: '작물', emoji: '🌾' }, fish: { name: '물고기', emoji: '🐟' } };
export const ITEMS = {
  corn: { kind: 'crop', name: '옥수수', emoji: '🌽', live: true },
  potato: { kind: 'crop', name: '감자', emoji: '🥔', live: true },
  cabbage: { kind: 'crop', name: '배추', emoji: '🥬', live: true },
  cucumber: { kind: 'crop', name: '오이', emoji: '🥒', live: true },
  pumpkin: { kind: 'crop', name: '호박', emoji: '🎃', live: true },
  carrot: { kind: 'crop', name: '당근', emoji: '🥕', live: true },
  garlic: { kind: 'crop', name: '마늘', emoji: '🧄', live: true },
  spinach: { kind: 'crop', name: '시금치', emoji: '🍃', live: true },
  greenonion: { kind: 'crop', name: '대파', emoji: '🧅', live: true },
  // 고구마: 물을 많이 주면 안 되는 품종이라 나중에 이 특성을 넣을 예정. 지금은 카드 뼈대만 (심을 수 없음)
  sweetpotato: { kind: 'crop', name: '고구마', emoji: '🍠', live: false },
  // 물고기: 홍천강 낚시(src/fish-data.js 의 SPECIES 와 아이디가 같아야 해요)
  sogari: { kind: 'fish', name: '쏘가리', emoji: '🐟', live: true },
  kkeokji: { kind: 'fish', name: '꺽지', emoji: '🐟', live: true },
  pirami: { kind: 'fish', name: '피라미', emoji: '🐟', live: true },
  galgyeoni: { kind: 'fish', name: '갈겨니', emoji: '🐟', live: true },
  kkuri: { kind: 'fish', name: '끄리', emoji: '🐟', live: true },
  megi: { kind: 'fish', name: '메기', emoji: '🐟', live: true },
  moraemuji: { kind: 'fish', name: '모래무지', emoji: '🐟', live: true },
  ayu: { kind: 'fish', name: '은어', emoji: '🐠', live: true },
  shiri: { kind: 'fish', name: '쉬리', emoji: '🐟', live: true },
  trout: { kind: 'fish', name: '무지개송어', emoji: '🐟', live: true },
  ginseng: { kind: 'fish', name: '인삼송어', emoji: '🐠', live: true },
  sweetfish: { kind: 'fish', name: '은어(옛)', emoji: '🐟', live: false },
};
export const GRADES = ['하', '중', '상', '최상'];
export const itemIds = (kind) => Object.keys(ITEMS).filter((id) => !kind || ITEMS[id].kind === kind);
