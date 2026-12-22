// 공터 좌판 배정(순수 함수, three 없음)
// 판매자별로 묶어 공터 좌판 n곳에 배정 (나 먼저, 나머지는 이름순). 넘치는 판매자 수는 rest
export function poolStalls(listings, n) {
  const by = new Map();
  for (const l of listings) { const k = l.mine ? '나' : l.seller; if (!by.has(k)) by.set(k, []); by.get(k).push(l); }
  const keys = [...by.keys()].sort((a, b) => (a === '나' ? -1 : b === '나' ? 1 : a.localeCompare(b, 'ko')));
  return { slots: keys.slice(0, n).map((who) => ({ who, mine: who === '나', ls: by.get(who) })), rest: Math.max(0, keys.length - n) };
}
