// 접속자 기록: 날짜별 수와 접속 로그. 관리자 페이지(admin.js)만 읽는다. 이름·인터넷 주소는 저장하지 않는다 (시험: node tools/test-stats.mjs)
// 자주 하는 작업과 지금 접속도 여기서 센다. 작업은 날짜별 합계만 있고 누가 했는지는 받지도 저장하지도 않는다
// 저장 칸  a:<날짜> 그날 작업마다 [횟수, 기기 수] · total: 모두 몇 대 · u:<기기> 첫날·마지막 날 · d:<날짜> 그날의 수 · l:<날짜>:<시각>:<기기> 그날 첫 접속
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

// ---- 자주 하는 작업: 기기가 모아 둔 { 작업: [횟수, 그 기기가 오늘 처음이면 1] } 를 그날 합계에 더한다. 화면 이름은 admin.js ----
export const ACTS = ['plant', 'water', 'compost', 'mulch', 'harvest', 'weed', 'list', 'river', 'ice', 'land', 'nine', 'rest', 'hi', 'chief', 'bus', 'invite'];
export const ACT_MAX = 500, ACT_DAY_MAX = 1000000;      // 한 번에 받는 횟수, 하루 합계의 상한 (거짓으로 부풀리지 못하게)
export function addActs(kv, acts, now) {
  const key = 'a:' + kstDay(now), row = kv.get(key) ?? {}; let any = false;
  for (const k of ACTS) {
    const [n, first] = Object.hasOwn(acts, k) && Array.isArray(acts[k]) ? acts[k] : [];
    if (!Number.isInteger(n) || n < 1) continue;
    const [sum, dev] = row[k] ?? [0, 0]; any = true;
    row[k] = [Math.min(ACT_DAY_MAX, sum + Math.min(n, ACT_MAX)), Math.min(DAY_MAX, dev + (first === 1 ? 1 : 0))];
  }
  if (any) kv.put(key, row);
}

// ---- 지금 접속: 방 연결 하나가 관리자 화면의 어느 곳인지 ----
const OPEN = ['v-duchon', 'v-hwachon', 'v-nam'];      // 새 입주를 받는 면. 나머지 여섯 면은 'other' 로 묶는다
const OFFICE_X = [2800, 3000];      // 군청 민원실(src/gunchung.js 의 GC)은 장터 방을 쓰지만 홍천읍으로 센다
export function placeOf(room, x, at) {
  if (room === 'solo') return at === 'farm' || at === 'nine' ? at : 'etc';
  if (room === 'market') return x >= OFFICE_X[0] && x < OFFICE_X[1] ? 'hongcheon' : 'market';
  if (room === 'duchon') return 'v-duchon';
  return room.startsWith('v-') && !OPEN.includes(room) ? 'other' : room;
}
// lists: 방마다 [겉 아이디, 곳, 들어온 때]의 목록. 대답이 없는 방은 null. 한 사람이 두 방에 걸쳐 있으면 나중에 들어온 곳만 센다
export function countPlaces(lists) {
  const last = new Map(), at = {};
  for (const l of lists) for (const [pid, place, t] of l ?? []) if (!(last.get(pid)?.t > t)) last.set(pid, { place, t });
  for (const { place } of last.values()) at[place] = (at[place] ?? 0) + 1;
  return { sum: last.size, at, miss: lists.filter((l) => !l).length };
}

// day: 로그를 볼 날짜. 없으면 오늘
export function report(kv, now, day) {
  const today = kstDay(now), at = /^\d{4}-\d\d-\d\d$/.test(day ?? '') ? day : today;
  return {
    today: { day: today, ...rowOf(kv, today) }, total: kv.get('total') ?? 0,
    days: [...kv.list({ prefix: 'd:', reverse: true, limit: 400 })].map(([k, v]) => ({ day: k.slice(2), ...v })),
    acts: kv.get('a:' + at) ?? {}, actStart: [...kv.list({ prefix: 'a:', limit: 1 })][0]?.[0].slice(2) ?? '',      // 작업 기록을 시작한 날
    logDay: at, log: [...kv.list({ prefix: `l:${at}:`, reverse: true, limit: 500 })].map(([k, v]) => ({ ...v, dev: k.split(':')[3].slice(0, 4) })),
  };
}
