// 농사 배움: 경험치, 퍼센트, 명칭. THREE·DOM 을 쓰지 않는다 (시험: node tools/test-growth.mjs)
// 저장은 농장과 따로 save.data.growth 에 둔다 { xp, day, got }. day: 마지막으로 배운 한국 날짜 번호, got: 그날 배운 점수
// 1% 올리는 데 드는 점수. 10%마다 하나이고 갈수록 어렵다. 합 1,800점
export const XP_STEPS = [6, 8, 10, 13, 16, 19, 22, 25, 28, 33];
export const xpAt = (pct) => XP_STEPS.reduce((sum, n, k) => sum + n * Math.max(0, Math.min(10, pct - k * 10)), 0);   // 그 %가 되는 점수
export const XP_FULL = xpAt(100);
export const XP_DAY = 150;                  // 하루(한국 날짜)에 배울 수 있는 점수
export const VETERAN_XP = xpAt(80);             // 이 기능 전부터 놀던 사람은 80%에서 시작한다
export const TITLES = ['', '걸음마', '호미가 어색한', '흙냄새 나는', '농부 티가 좀 나는', '밥값 하는', '이웃이 비결을 묻는', '밭에서 사는', '농부 같은', '홍천이 알아주는', '농부 그랜드마스터'];   // 10%마다 하나
export const newGrowth = (xp = 0) => ({ xp, day: 0, got: 0 });
export const pctOf = (g) => { let pct = 0; while (pct < 100 && g.xp >= xpAt(pct + 1)) pct++; return pct; };
export const rankOf = (g) => Math.floor(pctOf(g) / 10);
export const titleOf = (g) => TITLES[rankOf(g)];
// 머리 위 명칭의 색: 10%대부터 회색, 40% 초록, 80% 파랑, 100% 금색
export const toneOf = (rank) => (rank >= 10 ? 'gold' : rank >= 8 ? 'blue' : rank >= 4 ? 'green' : 'gray');
export const kstDay = (ms) => Math.floor((ms + 9 * 3600000) / 86400000);
export const leftToday = (g, ms) => Math.max(0, Math.min(XP_FULL - g.xp, XP_DAY - (g.day === kstDay(ms) ? g.got : 0)));
// n점을 배운다. 하루치와 100%를 넘으면 버린다. { got: 실제로 배운 점수, rank: 새 명칭 번호(오르지 않았으면 0), full: 이번에 하루치를 다 채웠는지 }
export function learn(g, n, ms) {
  const before = rankOf(g), left = leftToday(g, ms), got = Math.min(n, left), day = kstDay(ms);
  if (g.day !== day) { g.day = day; g.got = 0; }
  g.xp += got; g.got += got;
  const rank = rankOf(g);
  return { got, rank: rank > before ? rank : 0, full: got > 0 && g.got >= XP_DAY && g.xp < XP_FULL };
}
// 저장된 값을 읽는다. 없으면(이 기능 전의 저장) 놀던 사람은 80%, 새로 온 사람·튜토리얼 중인 사람은 0
export function readGrowth(s, veteran) {
  if (!s || !Number.isFinite(s.xp)) return newGrowth(veteran ? VETERAN_XP : 0);
  const int = (x, max) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);
  return { xp: int(s.xp, XP_FULL), day: int(s.day, 1e6), got: int(s.got, XP_DAY) };
}
// 농사 %가 모자랄 때의 말. 모자라지 않으면 ''
export const lackOf = (pct, need) => (pct < need ? `농사 ${need}% 필요 (지금 ${pct}%)` : '');

// 이름표가 밭 안내 글을 덮지 않으려면 올라갈 높이(px). 상자는 { x: 가운데, y: 아래, w, h }.
// lifted: 이미 올라가 있으면 조금 더 멀어져야 내려온다(경계에서 떨지 않게)
export function liftOver({ x, y, w, h }, boxes, lifted) {
  const pad = lifted ? 10 : 2; let at = y;
  for (const b of [...boxes].sort((a, c) => c.y - a.y)) if (Math.abs(b.x - x) < (b.w + w) / 2 + pad && at > b.y - b.h - pad && at - h < b.y + pad) at = b.y - b.h - 4;
  return y - at;
}
