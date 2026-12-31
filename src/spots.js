// 가까이 가면 행동 버튼이 뜨는 곳(가게·창구·게시판) 고르기. label 이 없는 곳(문, 안내 글만 있는 곳)은 main.js 의 checkSpots 가 저절로 연다. DOM·THREE 를 쓰지 않는다 (시험: node tools/test-spots.mjs)
// 지금 있는 맵에서 닿는 거리(r) 안의 가장 가까운 곳. 없으면 null
export function spotAt(spots, area, p) {
  let best = null, min = Infinity;
  for (const s of spots) {
    if (!s.label || s.area !== area || (s.active && !s.active())) continue;
    const d = Math.hypot(p.x - s.x, p.z - s.z);
    if (d < s.r && d < min) { min = d; best = s; }
  }
  return best;
}
