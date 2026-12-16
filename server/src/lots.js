// 집터 번호 나눠 주기. 저장하는 것은 겉 아이디(해시) → { slot, seen } 뿐이다.
export const LOT_COUNT = 20;                       // src/lots.js 의 집터 수와 같아야 한다
export const EXPIRE_MS = 30 * 24 * 60 * 60 * 1000; // 30일 동안 안 온 사람의 자리는 회수

// records: Map<pid, {slot, seen}>, online: 지금 접속 중인 pid. 돌려주는 값: { slot, evict: [지울 pid] }
export function assignLot(records, pid, prefer, now, online, random = Math.random) {
  const evict = [];
  const taken = new Map();                         // slot → pid
  for (const [id, r] of records) {
    if (id === pid) continue;
    if (!online.has(id) && now - r.seen > EXPIRE_MS) evict.push(id); else taken.set(r.slot, id);
  }
  const free = (n) => Number.isInteger(n) && n >= 0 && n < LOT_COUNT && !taken.has(n);
  const own = records.get(pid)?.slot;
  if (free(own)) return { slot: own, evict };
  if (free(prefer)) return { slot: prefer, evict };
  const open = [...Array(LOT_COUNT).keys()].filter(free);
  if (open.length) return { slot: open[Math.floor(random() * open.length)], evict };
  // 꽉 찼는데 30일 지난 자리가 없으면, 접속 중이 아닌 사람 중 가장 오래 안 온 사람의 자리를 넘긴다
  const oldest = [...taken.values()].filter((id) => !online.has(id)).sort((a, b) => records.get(a).seen - records.get(b).seen)[0];
  if (oldest === undefined) return { slot: null, evict };
  evict.push(oldest);
  return { slot: records.get(oldest).slot, evict };
}
