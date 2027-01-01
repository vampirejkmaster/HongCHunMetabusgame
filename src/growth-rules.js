// 농사 배움과 매력: 경험치, 퍼센트, 명칭. THREE·DOM 을 쓰지 않는다 (시험: node tools/test-growth.mjs)
// 저장은 농장과 따로 save.data.growth 에 둔다 { xp, day, got, charm }. day: 마지막으로 배운 한국 날짜 번호, got: 그날 배운 점수, charm: 매력(아래)
// 1% 올리는 데 드는 점수. 10%마다 하나이고 갈수록 어렵다. 합 1,800점
export const XP_STEPS = [6, 8, 10, 13, 16, 19, 22, 25, 28, 33];
export const xpAt = (pct) => XP_STEPS.reduce((sum, n, k) => sum + n * Math.max(0, Math.min(10, pct - k * 10)), 0);   // 그 %가 되는 점수
export const XP_FULL = xpAt(100);
export const XP_DAY = 150;                  // 하루(한국 날짜)에 배울 수 있는 점수
export const VETERAN_XP = xpAt(80);             // 이 기능 전부터 놀던 사람은 80%에서 시작한다
export const TITLES = ['', '걸음마', '호미가 어색한', '흙냄새 나는', '농부 티가 좀 나는', '밥값 하는', '이웃이 비결을 묻는', '밭에서 사는', '농부 같은', '홍천이 알아주는', '농부 그랜드마스터'];   // 10%마다 하나
export const newGrowth = (xp = 0, charm = 0) => ({ xp, day: 0, got: 0, charm: newCharm(charm) });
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

// ---- 매력: 농사와 같은 구간 표를 쓴다. 저장 { xp, day, once: 오늘 한 일, sell·give: 오늘 판매·기부로 받은 점수, sellLeft·giveLeft: 묶음이 안 된 나머지 개수(날이 바뀌어도 이어진다) } ----
export const VETERAN_CHARM = xpAt(20);      // 매력이 생기기 전부터 놀던 사람은 20%에서 시작한다
export const CHARM_ONCE = 9;                // 하루에 한 번씩 받는 일
export const ONCE = { greet: '평상 어르신께 인사', story: '어르신 이야기 끝까지 듣기', chief: '이장님과 이야기', owner: '치킨집 주인장과 이야기' };
// every 개마다 pts 점, 하루 day 점까지. 넘친 것은 버리고 every 가 안 되는 나머지만 이어 센다
export const PILE = { sell: { every: 40, pts: 18, day: 54 }, give: { every: 10, pts: 3, day: 9 } };
export const newCharm = (xp = 0) => ({ xp, day: 0, once: [], sell: 0, give: 0, sellLeft: 0, giveLeft: 0, gift: 0 });      // gift: 기부 답례를 마지막으로 받은 날
// 오늘 기부 답례를 이미 받았는지
export const gifted = (c, ms) => c.gift === kstDay(ms);
export const markGift = (c, ms) => { c.gift = kstDay(ms); };
const charmToday = (c, ms) => { const day = kstDay(ms); if (c.day !== day) Object.assign(c, { day, once: [], sell: 0, give: 0 }); return c; };
const addCharm = (c, n) => { const got = Math.min(n, XP_FULL - c.xp); c.xp += got; return got; };
// 선물로 받는 매력(30일 도장). 하루 한도와 상관없다
export const charmGift = (c, n) => addCharm(c, n);
// 하루에 한 번 하는 일(ONCE). 실제로 오른 점수를 돌려준다. 오늘 이미 했으면 0
export function charmOnce(c, what, ms) {
  if (charmToday(c, ms).once.includes(what)) return 0;
  c.once.push(what);
  return addCharm(c, CHARM_ONCE);
}
// 판매(sell)·기부(give) n개. 실제로 오른 점수를 돌려준다
export function charmPile(c, what, n, ms) {
  const { every, pts, day } = PILE[what], total = charmToday(c, ms)[`${what}Left`] + n, got = Math.min(Math.floor(total / every) * pts, day - c[what]);
  c[`${what}Left`] = total % every; c[what] += got;
  return addCharm(c, got);
}
// 오늘 한 일을 화면에 보여 줄 때: 날짜가 바뀌었으면 비어 있는 것으로
export const charmSeen = (c, ms) => (c.day === kstDay(ms) ? c : { ...c, once: [], sell: 0, give: 0 });

// 저장된 값을 읽는다. 없으면(이 기능 전의 저장) 놀던 사람은 농사 80%·매력 20%, 새로 온 사람·튜토리얼 중인 사람은 0. 농사만 있는 저장에는 매력만 더한다
export function readGrowth(s, veteran) {
  const c = s?.charm, first = veteran ? VETERAN_CHARM : 0;
  if (!s || !Number.isFinite(s.xp)) return newGrowth(veteran ? VETERAN_XP : 0, first);
  const int = (x, max) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);
  return { xp: int(s.xp, XP_FULL), day: int(s.day, 1e6), got: int(s.got, XP_DAY), charm: !c || !Number.isFinite(c.xp) ? newCharm(first)
    : { xp: int(c.xp, XP_FULL), day: int(c.day, 1e6), once: Object.keys(ONCE).filter((k) => Array.isArray(c.once) && c.once.includes(k)), sell: int(c.sell, PILE.sell.day), give: int(c.give, PILE.give.day), sellLeft: int(c.sellLeft, PILE.sell.every - 1), giveLeft: int(c.giveLeft, PILE.give.every - 1), gift: int(c.gift, 1e6) } };
}
// 농사 %나 매력 %가 모자랄 때의 말. 모자라지 않으면 ''
export const lackOf = (pct, need, charm = 0, charmNeed = 0) => [['농사', pct, need], ['매력', charm, charmNeed]].filter(([, now, n]) => now < n).map(([name, now, n]) => `${name} ${n}% 필요 (지금 ${now}%)`).join(' · ');
// 모자란 것을 채우는 방법. lack: lackOf 의 말
export const howTo = (lack) => [lack.includes('농사') && '작물을 거두면 농사를 배워요', lack.includes('매력') && '평상 어르신께 인사하고, 시장에 물건을 팔면 매력이 올라요'].filter(Boolean).join('. ');

// 밭 상태 아이콘이 이름표를 덮지 않으려면 올라갈 높이(px). 상자는 { x: 가운데, y: 아래, w, h }.
// lifted: 이미 올라가 있으면 조금 더 멀어져야 내려온다(경계에서 떨지 않게)
export function liftOver({ x, y, w, h }, boxes, lifted) {
  const pad = lifted ? 10 : 2; let at = y;
  for (const b of [...boxes].sort((a, c) => c.y - a.y)) if (Math.abs(b.x - x) < (b.w + w) / 2 + pad && at > b.y - b.h - pad && at - h < b.y + pad) at = b.y - b.h - 4;
  return y - at;
}
