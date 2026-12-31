// 밭 상태 아이콘의 낱말·그림·두 줄과, 그림이 비켜 가는 자리: node tools/test-plot-status.mjs
import assert from 'node:assert/strict';
import * as R from '../src/farm-rules.js';
import { plotStatus, dodge } from '../src/plot-status-rules.js';

const t = 1e6, f = R.newFarm(), at = (o) => { f.plots[0] = { ...f.plots[0], tilled: true, compost: null, mulch: null, crop: null, t0: null, pest: undefined, pestAt: undefined, lv: 0, hv: 3, ...o }; return plotStatus(f, 0, t); };
const grown = (ago, o) => ({ compost: t - 900, mulch: t - 900, crop: { id: 'corn', t0: t - ago, water: 6, off: false, ...o } }), short = (s) => [s.icon, s.say, s.tone, s.far];

assert.deepEqual(short(at({ tilled: false })), ['⛏️', '밭갈기 필요', '', '']);
assert.deepEqual(short(at({})), ['💩', '퇴비 필요', '', '']);
assert.deepEqual(short(at({ compost: t - 2, t0: t - 2 })), ['⏳', '7초', '', '']);
assert.deepEqual(short(at({ compost: t - 60 })), ['⬛', '비닐 필요', '', '']);
assert.deepEqual(short(at({ compost: t - 60, mulch: t - 3 })), ['⏳', '7초', '', '']);
assert.deepEqual(short(at({ compost: t - 60, mulch: t - 50 })), ['🌱', '심기 가능', '', '']);
let s = at({ compost: t - 60, mulch: t - 50, pest: 'cat', pestAt: t - 40 });
assert.deepEqual(short(s), ['🐾', '비닐 망가짐', 'bad', '🐾']); assert.ok(s.rows[0].includes('고양이'));
s = at({ compost: t - 60, mulch: t - 50, t0: t - R.WEED_SEC + 60 });
assert.deepEqual(short(s), ['⏰', '곧 초기화', 'bad', '⏰']); assert.ok(s.rows[0].includes('<b>1일</b>'));
assert.equal(at({ compost: t - 60, mulch: t - 50, t0: t - 10 }).far, '');
s = at(grown(100)); assert.deepEqual(short(s), ['🌽', '자라는 중', '', '']); assert.ok(s.rows[0].includes('6/10') && s.rows[0].includes('8분 30초')); assert.ok(s.rows[1].includes('조금 기름진 땅까지') && s.rows[1].includes('3/8점'));
assert.deepEqual(short(at(grown(100, { wk: t - 5, pulled: false }))), ['🌿', '잡초!', 'bad', '🌿']);
assert.deepEqual(short(at(grown(9999))), ['🌽', '수확!', 'go', '🌽']);
assert.deepEqual(short(at(grown(9999, { wk: t - 5, pulled: false }))), ['🌿', '잡초!', 'bad', '🌿'], '잡초를 먼저 뽑는다');
assert.deepEqual(short(at(grown(9999, { water: 10, wk: t - 5, pulled: false }))), ['🤢', '썩었어요', 'bad', '🤢']);
assert.ok(at({ ...grown(100), lv: R.LAND_MAX }).rows[1].includes('황금빛 땅'));

// 땅 등급이 내려가기 하루 전: 지금 바로 할 일(썩음·잡초·수확)과 10초짜리 기다림이 먼저, 비닐·초기화보다는 앞. 가려진 일도 카드에 나온다
const lh = (left) => ({ lv: 1, lh: t - R.LAND_DECAY_SEC + left }), ready = { compost: t - 60, mulch: t - 50 };
assert.equal(at({ ...ready, ...lh(86401) }).icon, '🌱'); assert.equal(at({ ...ready, ...lh(100), lv: 0 }).icon, '🌱');
s = at({ ...ready, ...lh(14.5 * 3600) }); assert.deepEqual(short(s), ['⚠️', '땅 등급', 'bad', '⚠️']); assert.deepEqual(s.rows, ['⚠️ <b>14시간</b> 안에 수확하지 않으면', '땅 등급이 한 단계 내려가요', '🌱 심기 가능']);
s = at({ ...ready, ...lh(5 * 3600), pest: 'cat', pestAt: t - 40, t0: t - R.WEED_SEC + 60 }); assert.equal(s.icon, '⚠️'); assert.ok(s.rows[2].includes('고양이') && s.rows[2].includes('<b>1일</b>'));
for (const [o, icon] of [[grown(9999), '🌽'], [grown(100, { wk: t - 5, pulled: false }), '🌿'], [grown(9999, { water: 10 }), '🤢'], [{ compost: t - 2 }, '⏳']]) { s = at({ ...o, ...lh(3600) }); assert.equal(s.icon, icon); assert.ok(s.rows[0].includes('1시간') && s.rows.length === 3); }
assert.ok(at({ ...grown(9999, { water: 10 }), ...lh(3600) }).rows[0].includes('치우지'));
// 경계: 24시간이 되는 순간부터 7일 직전까지 알리고, 7일이 되어 등급이 내려가면 사라진다(1단계는 0으로, 2단계는 다시 7일)
assert.equal(at({ ...ready, ...lh(86400) }).icon, '⚠️'); assert.equal(at({ ...ready, ...lh(1) }).icon, '⚠️'); assert.equal(R.decay(f, t), 0);
for (const lv of [1, 2]) { at({ ...ready, ...lh(0), lv }); assert.equal(R.decay(f, t), 1); assert.equal(f.plots[0].lv, lv - 1); assert.equal(plotStatus(f, 0, t).icon, '🌱'); }
// 그 전에 거둘 수 없으면 수확하라고 하지 않고, 떨어진 밭에도 띄우지 않는다
s = at({ ...ready, ...lh(609) }); assert.equal(s.far, ''); assert.deepEqual(s.rows.slice(0, 2), ['⚠️ <b>10분</b> 뒤 땅 등급이 한 단계 내려가요', '지금 심어도 그 전에 거둘 수 없어요']); assert.equal(at({ ...ready, ...lh(612) }).far, '⚠️');
s = at({ ...grown(100), ...lh(300) }); assert.ok(s.rows[1].includes('그 뒤에 다 자라요')); assert.equal(at({ ...grown(100), ...lh(600) }).far, '⚠️');
assert.equal(R.harvestIn({ ...f.plots[0], tilled: false, crop: null, compost: null, mulch: null }, t), 629);

// 비켜 가기: 안 겹치면 그대로, 겹치면 가장 가까운 바깥, 갈 곳이 없으면 숨긴다
const box = { left: 100, top: 100, right: 200, bottom: 140 }, off = (p, b) => p.x + 16 <= b.left || p.x - 16 >= b.right || p.y + 16 <= b.top || p.y - 16 >= b.bottom;
assert.deepEqual(dodge(50, 50, 16, [box]), { x: 50, y: 50 });
const p = dodge(150, 130, 16, [box]); assert.ok(off(p, box) && p.y > 140);
const two = [box, { left: 100, top: 141, right: 200, bottom: 180 }], q = dodge(110, 130, 16, two); assert.ok(two.every((b) => off(q, b)));
assert.equal(dodge(5, 5, 16, [{ left: -1e3, top: -1e3, right: 0, bottom: 1e3 }, { left: 10, top: -1e3, right: 1e3, bottom: 1e3 }]), null);
console.log('밭 상태 시험 통과');
