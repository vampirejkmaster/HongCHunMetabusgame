// 🧺 수확 장면의 시간과 셈 (THREE 없음). 그리는 것은 harvest-view.js
export const LIFT_AT = 2, END = 4.2, HOLD = 1.6, LONGEST = 8;      // 초: 거두기 → 들어 올리기 → 닫기. 이어서 거두면 HOLD 만큼 더 보여 주되 LONGEST 까지
export const PICKS = [0.5, 1.05, 1.6];                              // 세 포기가 차례로 뽑히는 때

// 거둔 상자를 장면에 더한다. 장면이 떠 있는 동안 같은 작물을 또 거두면 새로 띄우지 않고 합친다. 썩은 작물은 보여 주지 않는다
export function addHarvest(s, box) {
  if (!box || box.rotten) return s;
  if (!s || s.crop !== box.crop) return { crop: box.crop, t: 0, end: END, byGrade: { [box.grade]: box.qty } };
  return { ...s, end: Math.max(s.end, Math.min(LONGEST, s.t + HOLD)), byGrade: { ...s.byGrade, [box.grade]: (s.byGrade[box.grade] ?? 0) + box.qty } };
}
// 시간이 흐른다. 끝나면 null
export const stepHarvest = (s, dt) => (s && s.t + dt < s.end ? { ...s, t: s.t + dt } : null);
export const totalOf = (s) => Object.values(s.byGrade).reduce((a, b) => a + b, 0);
// 품질 글: 하나면 '품질 상', 섞였으면 좋은 것부터 '최상 10 · 상 15'
export function gradeText(s, names) {
  const g = Object.keys(s.byGrade).map(Number).sort((a, b) => b - a);
  return g.length === 1 ? `품질 ${names[g[0]]}` : g.map((k) => `${names[k]} ${s.byGrade[k]}`).join(' · ');
}
// 포기가 뽑힌 정도 0(서 있음)~1(사라짐)
export const pulled = (t, i) => Math.min(1, Math.max(0, (t - PICKS[i]) / 0.35));
