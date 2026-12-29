// 루어의 색. 첫 번째가 처음 색이다. 모형 파일은 색마다 하나: assets/models/lure_<루어>_<색>.glb (THREE 없음: 상점·저장에서도 쓴다)
export const LURE_COLORS = {
  minnow: [{ id: 'tiger', name: '파이어타이거' }, { id: 'silver', name: '은빛 푸른등' }, { id: 'gold', name: '금빛 붉은배' }],
  jighead: [{ id: 'brown', name: '갈색 깨' }, { id: 'lime', name: '연두 깨' }, { id: 'pearl', name: '흰 펄' }],
};
// 모르는 색이면(옛 저장 등) 처음 색
export const lureColor = (id, color) => (LURE_COLORS[id].find((c) => c.id === color) ?? LURE_COLORS[id][0]).id;
export const colorName = (id, color) => LURE_COLORS[id].find((c) => c.id === color).name;
export const lurePic = (id, color) => `assets/images/lure-${id}-${color}.webp`;
export const lureFile = (id, color) => `assets/models/lure_${id}_${lureColor(id, color)}.glb`;
