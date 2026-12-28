// 접속자 기록: 날짜별 수와 접속 로그. 관리자 페이지(admin.js)만 읽는다. 이름·인터넷 주소는 저장하지 않는다 (시험: node tools/test-stats.mjs)
// 저장 칸  total: 모두 몇 대 · u:<기기> 첫날·마지막 날 · d:<날짜> 그날의 수 · l:<날짜>:<시각>:<기기> 그날 첫 접속
export const STEPS = ['quest', 'done', 'sale'];      // 튜토리얼 시작, 끝, 첫 판매. 처음 온 날의 줄에 더해서, 그날 온 사람이 어디까지 갔는지 본다
const DAY = 86400000, KEEP_DAYS = 90;
export const DAY_MAX = 5000;      // shortcut: 거짓 접속이 저장 공간을 채우지 못하게 하루 5000대까지만 센다. 진짜 접속이 이만큼 늘면 올린다
export const kstDay = (now) => new Date(now + 9 * 3600000).toISOString().slice(0, 10);

const rowOf = (kv, day) => kv.get('d:' + day) ?? { v: 0, n: 0, quest: 0, done: 0, sale: 0 };

// ev: open(처음 켠 기기) · back(이미 놀던 기록이 있는 기기) · STEPS
export function record(kv, dev, ev, now) {
  const day = kstDay(now), key = 'u:' + dev, u = kv.get(key);
  if (STEPS.includes(ev)) {
    if (!u || u.old || u.did.includes(ev)) return;
    u.did.push(ev); kv.put(key, u);
    const row = rowOf(kv, u.first); row[ev]++; kv.put('d:' + u.first, row);
    return;
  }
  if ((ev !== 'open' && ev !== 'back') || u?.last === day) return;
  const row = rowOf(kv, day); if (row.v >= DAY_MAX) return;
  if (!row.v) for (const [k] of [...kv.list({ prefix: 'l:', end: 'l:' + kstDay(now - KEEP_DAYS * DAY) })]) kv.delete(k);      // 오래된 로그는 하루에 한 번 치운다
  const fresh = !u && ev === 'open';
  row.v++; if (fresh) row.n++;
  kv.put('d:' + day, row);
  if (!u) kv.put('total', (kv.get('total') ?? 0) + 1);
  kv.put(key, u ? { ...u, last: day } : { first: day, last: day, old: ev === 'back', did: [] });
  kv.put(`l:${day}:${now}:${dev}`, { t: now, fresh });
}

// day: 로그를 볼 날짜. 없으면 오늘
export function report(kv, now, day) {
  const today = kstDay(now), at = /^\d{4}-\d\d-\d\d$/.test(day ?? '') ? day : today;
  return {
    today: { day: today, ...rowOf(kv, today) }, total: kv.get('total') ?? 0,
    days: [...kv.list({ prefix: 'd:', reverse: true, limit: 400 })].map(([k, v]) => ({ day: k.slice(2), ...v })),
    logDay: at, log: [...kv.list({ prefix: `l:${at}:`, reverse: true, limit: 500 })].map(([k, v]) => ({ ...v, dev: k.split(':')[3].slice(0, 4) })),
  };
}
