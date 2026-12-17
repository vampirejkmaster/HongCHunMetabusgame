// ⚠️ 시험용 코드 — 정식 출시 전에 이 파일과 main.js의 [TESTMODE] 두 줄을 지우세요.
// 주소 끝에 ?testpoints=500 을 붙이면 포인트가 그 값(기본 500, 최대 10000)으로 채워져요.
// 파라미터가 없으면 아무 일도 하지 않아요.
export function testPoints(search = location.search) {
  const p = new URLSearchParams(search);
  if (!p.has('testpoints')) return null;
  const n = parseInt(p.get('testpoints'), 10);
  const v = Number.isFinite(n) ? n : 500;
  return Math.min(10000, Math.max(0, v));
}
