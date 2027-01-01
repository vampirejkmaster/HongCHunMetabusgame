// 30일 도장(한 달 살이 달력)의 30칸과 셈. DOM·THREE 를 쓰지 않는다 (시험: node tools/test-stamp.mjs, 화면: stamp-ui.js)
// 순서는 마음대로, 하루(한국 날짜)에 3칸까지 찍힌다. 넘친 것은 기억해 두었다가 다음 날 찍는다. 날을 건너뛰어도 사라지지 않는다
import { kstDay } from './growth-rules.js';
import { CROPS } from './farm-rules.js';
import { SPECIES } from './fish-data.js';

export const DAY_MAX = 3;
// 칸 수마다 한 번씩 받는 선물. 매력은 점수(%가 아니다)
export const PRIZES = [{ at: 10, points: 30, charm: 30 }, { at: 20, points: 60, charm: 60 }, { at: 30, points: 0, charm: 0 }];
export const CELLS = [
  { id: 'till', emoji: '🚜', name: '밭 갈고 퇴비', how: '내 농장에서 밭을 갈고 퇴비를 뿌려요' },
  { id: 'plant', emoji: '🌱', name: '씨앗 심기', how: '비닐을 덮은 밭에 이번 계절 씨앗을 심어요' },
  { id: 'reap', emoji: '🧺', name: '작물 거두기', how: '다 자란 작물을 거둬요. 썩은 것은 세지 않아요' },
  { id: 'weed', emoji: '🌿', name: '잡초 뽑기', how: '자라는 밭에 잡초가 나면 밭 앞에서 잡초뽑기를 눌러요' },
  { id: 'good', emoji: '⭐', name: '상 품질 거두기', how: '물을 5~6번 주고 잡초를 뽑아요. 농사 %가 오를수록 잘 나와요' },
  { id: 'crops', emoji: '🌽', name: '작물 세 가지', how: '서로 다른 작물 세 가지를 거둬요' },
  { id: 'hundred', emoji: '💯', name: '모두 100개', how: '거둔 작물을 모두 더해 100개가 되면 돼요' },
  { id: 'trout', emoji: '🧊', name: '얼음 송어', how: '꽁꽁낚시터 얼음 구멍에서 송어를 잡아요' },
  { id: 'river', emoji: '🐟', name: '강 물고기', how: '홍천강에서 물고기를 한 마리 잡아요' },
  { id: 'kkeokji', emoji: '🐠', name: '꺽지 잡기', how: '홍천강에서 꺽지를 잡아요. 중류와 상류에 많아요' },
  { id: 'sogari', emoji: '🎣', name: '쏘가리 잡기', how: '홍천강에서 쏘가리를 잡아요. 드물게 나와요' },
  { id: 'big', emoji: '📏', name: '30cm 넘기', how: '30cm보다 큰 물고기를 잡아요. 어느 낚시터든 좋아요' },
  { id: 'spots', emoji: '🌊', name: '하·중·상류', how: '홍천강 하류, 중류, 상류를 모두 한 번씩 가요' },
  { id: 'kinds', emoji: '🐡', name: '다섯 종류', how: '서로 다른 물고기 다섯 종류를 잡아요. 하류나 중류가 좋아요' },
  { id: 'list', emoji: '🏷️', name: '작물 내놓기', how: '시장에 거둔 작물을 내놓아요' },
  { id: 'paid', emoji: '💰', name: '판 돈 받기', how: '내놓은 것이 팔린 뒤 시장에 가면 돈을 받아요' },
  { id: 'listfish', emoji: '🐋', name: '물고기 내놓기', how: '시장에 잡은 물고기를 내놓아요' },
  { id: 'market', emoji: '🎪', name: '장터 구경', how: '5일장이나 홍천 시장에 가요. 아래 장터를 눌러요' },
  { id: 'give', emoji: '🎁', name: '하 품질 기부', how: '창고에서 하 품질 작물을 기부해요. 물을 2번 안으로 주면 하 품질이 나와요' },
  { id: 'story', emoji: '👵', name: '어르신 이야기', how: '평상 어르신 곁을 지나다 붙잡히면 이야기를 끝까지 들어요' },
  { id: 'chief', emoji: '🧢', name: '이장님과 이야기', how: '마을 이장님 곁에서 이장님과 이야기를 눌러요' },
  { id: 'owner', emoji: '🐔', name: '주인장 이야기', how: '홍천치킨 앞 주인장 곁에서 주인장과 이야기를 눌러요' },
  { id: 'chicken', emoji: '🍗', name: '치킨 먹기', how: '홍천치킨 테이블에 앉아 한 가지를 주문해요' },
  { id: 'hi', emoji: '👋', name: '이웃에게 인사', how: '이웃 가까이에서 아래 인사를 눌러요. 혼자면 평상 어르신 곁에서 해요' },
  { id: 'water', emoji: '💧', name: '9경 물가', how: '미약골, 용소계곡, 살둔계곡, 가령폭포, 삼봉약수 가운데 한 곳을 걸어요' },
  { id: 'hill', emoji: '⛰️', name: '9경 산', how: '가리산, 금학산, 팔봉산 가운데 한 곳을 걸어요' },
  { id: 'temple', emoji: '🛕', name: '수타사', how: '홍천 9경 수타사를 걸어요. 명소만 보기도 돼요' },
  { id: 'rest', emoji: '🪑', name: '의자에서 쉬기', how: '우리 집 앞 의자 곁에서 앉아서 쉬기를 눌러요' },
  { id: 'notice', emoji: '📋', name: '군청 게시판', how: '군청 앞 게시판에서 공지 보기를 눌러요' },
  { id: 'snack', emoji: '🍡', name: '축제 간식', how: '꽁꽁축제 맛거리 시장 테이블에 앉아 간식을 먹어요' },
];
// 이장이 없는 면에서는 어르신께 '안녕하세요' 하고 인사드리는 것으로 대신한다(👋 인사 칸과 다른 버튼이라 한 번에 둘 다 찍히지 않는다)
export const NO_CHIEF = { emoji: '🙇', name: '어르신께 인사', how: '평상 어르신께 다가가 안녕하세요 어르신을 눌러요' };
const IDS = CELLS.map((c) => c.id), RIVER = ['down', 'mid', 'up'];
const NINE_CELL = { sutasa: 'temple', garisan: 'hill', geumhak: 'hill', palbong: 'hill' };
export const nineCell = (zone) => NINE_CELL[zone] ?? 'water';

// done: { 칸: 찍힌 날 } · wait: 했지만 아직 안 찍힌 칸 · day·n: 오늘과 오늘 찍은 수 · top: 지금까지 가장 많았던 칸 수(선물을 두 번 주지 않으려고)
// crops·fish·spots·picked: 여러 번 해야 하는 칸의 지금까지
export const newStamp = () => ({ done: {}, wait: [], day: 0, n: 0, top: 0, crops: [], fish: [], spots: [], picked: 0, told: false });
export const countOf = (s) => Object.keys(s.done).length;
export const leftToday = (s, ms) => DAY_MAX - (s.day === kstDay(ms) ? s.n : 0);

// 저장된 값을 읽는다. 없거나 망가진 것은 빼고, 아는 것만 남긴다
export function readStamp(v) {
  const s = newStamp();
  if (!v || typeof v !== 'object') return s;
  const int = (x, max) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);
  const some = (x, ok) => ok.filter((k) => Array.isArray(x) && x.includes(k));
  s.day = int(v.day, 1e6); s.n = int(v.n, DAY_MAX);
  for (const id of IDS) if (Number.isFinite(v.done?.[id])) s.done[id] = int(v.done[id], 1e6);
  s.wait = [...new Set(Array.isArray(v.wait) ? v.wait : [])].filter((id) => IDS.includes(id) && !(id in s.done));
  s.top = Math.max(int(v.top, IDS.length), countOf(s));
  s.crops = some(v.crops, Object.keys(CROPS)); s.fish = some(v.fish, Object.keys(SPECIES)); s.spots = some(v.spots, RIVER);
  s.picked = int(v.picked, 1e6); s.told = v.told === true;
  return s;
}
// 기다리는 칸을 오늘 찍을 수 있는 만큼 찍는다. { cells: 이번에 찍힌 칸, prizes: 이번에 받을 선물 }
export function flush(s, ms) {
  const day = kstDay(ms), cells = [], prizes = [];
  if (!s.wait.length) return { cells, prizes };
  if (s.day !== day) { s.day = day; s.n = 0; }      // 기기 날짜를 뒤로 돌려도 멈추지 않게 '다른 날'이면 새 날로 본다
  while (s.n < DAY_MAX && s.wait.length) {
    const id = s.wait.shift(), n = (s.done[id] = day, countOf(s));
    s.n++; cells.push(id);
    if (n > s.top) { s.top = n; const p = PRIZES.find((x) => x.at === n); if (p) prizes.push(p); }
  }
  return { cells, prizes };
}
// 칸 하나를 해냈다. 이미 찍혔거나 기다리는 칸이면 false
export function mark(s, id) {
  if (!IDS.includes(id) || id in s.done || s.wait.includes(id)) return false;
  s.wait.push(id); return true;
}
const put = (list, x) => { if (!list.includes(x)) list.push(x); return list.length; };
// 거둔 상자 { crop, grade, qty } · 잡은 물고기 { id, cm, place } · 도착한 강
export function reaped(s, { crop, grade, qty }) {
  mark(s, 'reap'); if (grade >= 2) mark(s, 'good');
  if (put(s.crops, crop) >= 3) mark(s, 'crops');
  if ((s.picked += qty) >= 100) mark(s, 'hundred');
}
export function caught(s, { id, cm, place }) {
  mark(s, place === 'ice' ? 'trout' : 'river'); if (id === 'kkeokji' || id === 'sogari') mark(s, id); if (cm > 30) mark(s, 'big');
  if (put(s.fish, id) >= 5) mark(s, 'kinds');
}
export function arrived(s, spot) { if (RIVER.includes(spot) && put(s.spots, spot) >= RIVER.length) mark(s, 'spots'); }
// 여러 번 해야 하는 칸의 지금까지. 아니면 ''
export const progress = (s, id) => ({ crops: `${s.crops.length}/3`, hundred: `${Math.min(100, s.picked)}/100`, spots: `${s.spots.length}/3`, kinds: `${s.fish.length}/5` })[id] ?? '';
// 증명서에 적을 날짜. 기기 날짜를 돌려 순서가 뒤바뀌어도 이른 날이 처음이다
export const dateText = (day) => { const d = new Date(day * 86400000); return `${d.getUTCFullYear()}.${d.getUTCMonth() + 1}.${d.getUTCDate()}`; };
export const span = (s) => { const d = Object.values(s.done); return [Math.min(...d), Math.max(...d)].map(dateText); };
