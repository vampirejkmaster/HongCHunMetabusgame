// 📋 밭 상태: 밭 하나를 한 낱말과 그림으로, 자세한 것은 두 줄로. THREE·DOM 을 쓰지 않는다 (시험: node tools/test-plot-status.mjs)
import * as R from './farm-rules.js';
import { LAND_GRADES } from './estate-rules.js';

const clock = (sec) => { const s = Math.ceil(sec); return s < 60 ? `${s}초` : `${Math.floor(s / 60)}분 ${s % 60}초`; };
const TODO = { wild: ['⛏️', '밭갈기 필요'], cleared: ['💩', '퇴비 필요'], composted: ['⬛', '비닐 필요'], mulched: ['🌱', '심기 가능'] };
const WARN_SEC = 86400;      // 땅 등급이 내려가기 이만큼 전부터 알린다
const hours = (sec) => (sec >= 3600 ? `${Math.floor(sec / 3600)}시간` : `${Math.max(1, Math.floor(sec / 60))}분`);
// 아무것도 심지 않은 밭이 돌밭으로 돌아가기까지 남은 게임 날. 해당 없으면 0
const daysLeft = (p, t) => (p.t0 === null || p.crop ? 0 : Math.max(1, Math.ceil((p.t0 + R.WEED_SEC - t) / (R.WEED_SEC / R.WEED_DAYS))));

// icon·say: 가까운 밭의 아이콘      tone: bad 급함, go 수확, '' 보통      far: 떨어진 밭에 띄울 그림(급하지 않으면 '')      rows: 눌렀을 때의 두 줄(땅 등급이 내려가기 하루 전부터는 등급 진행 대신 경고 두 줄이 먼저, 모두 세 줄)
export function plotStatus(f, i, t) {
  const p = f.plots[i], ph = R.phaseOf(p, t), c = p.crop && R.CROPS[p.crop.id], days = daysLeft(p, t), broken = p.mulch !== null && R.mulchBroken(p, t), wait = ph === 'composting' || ph === 'mulching';
  const spoiled = ph === 'ripe' && R.rotten(f, i, t), land = R.landLeft(p, t), warn = land <= WARN_SEC, late = R.harvestIn(p, t) >= land;      // late: 지금 해도 등급이 내려가기 전에 거둘 수 없다
  const [icon, say, tone, far] = spoiled ? ['🤢', '썩었어요', 'bad', '🤢'] : R.weedy(p, t) ? ['🌿', '잡초!', 'bad', '🌿'] : ph === 'ripe' ? [c.emoji, '수확!', 'go', c.emoji]
    : wait ? ['⏳', `${Math.ceil(R.remainOf(p, t))}초`, '', ''] : warn ? ['⚠️', '땅 등급', 'bad', late ? '' : '⚠️'] : broken ? ['🐾', '비닐 망가짐', 'bad', '🐾'] : days === 1 ? ['⏰', '곧 초기화', 'bad', '⏰'] : c ? [c.emoji, '자라는 중', '', ''] : [...TODO[ph], '', ''];
  const water = R.sprinklerOn(f, i, t) ? '🚿 물 <b>자동</b>' : c && `💧 물 <b>${p.crop.water}/${R.WATER_MAX}</b>`;
  const doing = broken ? `${R.PESTS[p.pest].emoji} ${R.PESTS[p.pest].name}가 비닐을 망쳤어요` : wait ? `⏳ ${ph === 'composting' ? '퇴비' : '비닐'} <b>${Math.ceil(R.remainOf(p, t))}초</b>` : TODO[ph]?.join(' ');
  const first = c ? `${c.emoji} ${water} · ${ph === 'ripe' ? (spoiled ? '치워 주세요' : '<b>다 자랐어요</b>') : `⏱️ 수확까지 <b>${clock(R.remainOf(p, t))}</b>`}` : `${doing}${days ? ` · ⏰ 초기화까지 <b>${days}일</b>` : ''}`;
  if (warn) return { icon, say, tone, far, rows: [...(late ? [`⚠️ <b>${hours(land)}</b> 뒤 땅 등급이 한 단계 내려가요`, c ? '이 작물은 그 뒤에 다 자라요' : '지금 심어도 그 전에 거둘 수 없어요']
    : [`⚠️ <b>${hours(land)}</b> 안에 ${spoiled ? '치우지' : '수확하지'} 않으면`, '땅 등급이 한 단계 내려가요']), first] };
  return { icon, say, tone, far, rows: [first, p.lv >= R.LAND_MAX ? `🌟 <b>${LAND_GRADES[p.lv]}</b> (최고)` : `🟫 ${LAND_GRADES[p.lv + 1]}까지 <b>${R.landGoal(p)}</b>`] };
}

// 동그라미(가운데 x·y, 반지름 r)가 상자들을 비켜 갈 자리. 상자는 { left, top, right, bottom }. 갈 곳이 없으면 null
export function dodge(x, y, r, boxes) {
  const over = (b) => x + r > b.left && x - r < b.right && y + r > b.top && y - r < b.bottom;
  for (let n = 0; n < 4; n++) {
    const b = boxes.find(over);
    if (!b) return { x, y };
    const to = [[b.left - r - 2, y], [b.right + r + 2, y], [x, b.top - r - 2], [x, b.bottom + r + 2]];
    [x, y] = to.reduce((a, c) => (Math.hypot(c[0] - x, c[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? c : a));
  }
  return null;
}
