// 첫 퀘스트 순서 시험: node tools/test-tutorial.mjs — 실제 농사 규칙으로 처음부터 수확까지 한 번 따라간다
import assert from 'node:assert/strict';
import * as R from '../src/farm-rules.js';
import { newGrowth } from '../src/growth-rules.js';
import { nextStep, needOf, QUEST_TOTAL, QUEST_WATER } from '../src/tutorial-steps.js';

const f = R.newFarm(); let now = 1000;
const c = { playing: true, area: 'hongcheon', arriving: true, region: null, sheet: null, phase: 'pick', picked: null, who: null, tab: 'seed', near: false };
const calm = () => 0.99;
const step = () => {
  const p = f.plots[0]; c.plot = R.phaseOf(p, now); c.water = p.crop?.water ?? 0; c.weedy = R.weedy(p, now); c.need = needOf(c.plot, f.items, f.seeds, true, 'summer');
  return nextStep(c);
};
const is = (id, kind) => { const s = step(); assert.equal(s?.id, id); if (kind) assert.equal(s.kind, kind); assert.ok(s.n >= 1 && s.n <= QUEST_TOTAL); return s; };

is('arrive', 'wait'); c.arriving = false;
is('gate', 'spot'); c.moving = true; is('gate-walk', 'wait'); c.moving = false;
c.area = 'gunchung'; is('desk', 'spot'); c.at = 'move'; c.moving = true; is('desk-walk', 'wait'); c.moving = false; assert.equal(is('desk-open', 'el').sel, '#act-btn'); c.at = null;
c.sheet = 'gunchung'; is('who', 'el');
c.who = 'woman'; is('pick', 'el');
c.closed = true; assert.match(is('pick', 'el').text, /구름 낀 면/); c.closed = false;      // 닫힌 면을 누르면 색이 있는 면을 누르라고 알려 준다
c.picked = 'nam'; is('apply', 'el');
c.region = 'nam'; c.phase = 'wait'; is('issue', 'wait'); c.phase = 'count'; is('issue', 'wait');
c.phase = 'card'; is('card', 'el');
c.riding = true; assert.equal(step(), null); c.riding = false;
c.area = 'duchon'; c.sheet = null; is('coop', 'spot'); c.at = 'terminal'; is('coop', 'spot'); c.at = 'coop'; assert.equal(is('coop-open', 'el').sel, '#act-btn'); c.hello = { at: 2, lines: ['', '', '농협으로'], who: '이장' }; is('coop-open', 'el'); c.at = null; is('coop', 'spot'); c.hello = null;
c.sheet = 'coop'; is('tab', 'el'); c.tab = 'fert';
is('buy-compost', 'el'); f.items.compost++; is('buy-mulch', 'el'); f.items.mulch++;
is('tab', 'el'); c.tab = 'tool'; is('look-tool', 'el'); c.look = 'hoe'; is('buy-tool', 'el'); f.items.hoe++; c.look = null;
is('look-sprinkler', 'el'); c.look = 'sprinkler'; c.sprinklerSeen = true; is('sprinkler-read', 'el'); c.look = null;
is('coop-close', 'el'); c.sheet = null; is('farm', 'el');
c.area = 'myfarm'; is('plot', 'spot'); c.near = true;
is('till', 'el'); c.busy = true; is('tilling', 'wait'); c.busy = false; R.till(f, 0, now);
is('compost', 'el'); R.spreadCompost(f, 0, now); is('composting', 'wait'); now += R.COMPOST_SEC;
is('mulch', 'el'); R.layMulch(f, 0, now, calm); is('mulching', 'wait'); now += R.MULCH_SEC;
is('plant', 'el'); assert.ok(R.plant(f, 0, 'corn', now, 'summer', calm));
for (let i = 0; i < QUEST_WATER; i++) { is('water', 'el'); assert.ok(R.water(f, 0, now)); }
is('growing', 'wait');
assert.ok(R.hurry(f, 0, now, 10)); assert.ok(Math.abs(R.remainOf(f.plots[0], now) - 10) < 1e-6);
assert.equal(R.hurry(f, 0, now, 10), false);          // 이미 빠르면 그대로
now += 10.1; is('harvest', 'el');
const box = R.harvest(f, 0, now, calm, newGrowth()); assert.equal(box.grade, 1, '첫 수확은 중'); assert.equal(box.xp.got, 4);
c.harvested = true; is('done', 'done');

// 새로고침 등으로 끊겨도 이어지고, 갇히지 않는다
const base = { playing: true, area: 'duchon', region: 'nam', need: { id: 'mulch', tab: 'fert', name: '멀칭 비닐' }, sheet: null, tab: 'seed' };
assert.equal(nextStep({ ...base, broke: true }).kind, 'quit');
assert.equal(nextStep({ ...base, area: 'myfarm' }).go, 'leave');
assert.equal(nextStep({ ...base, area: 'hongcheon' }).go, 'home');
assert.equal(nextStep({ ...base, area: 'gunchung', sheet: 'gunchung', phase: 'pick' }).id, 'gohome');
assert.equal(nextStep({ ...base, playing: false }), null);
assert.equal(needOf('mulched', { compost: 0, mulch: 0 }, { corn: 0 }, true, 'summer').id, 'seed:corn');
assert.equal(needOf('growing', { compost: 0, mulch: 0 }, { corn: 0 }, true, 'summer'), null);
const full = { compost: 1, mulch: 1, hoe: 0, fork: 0, shovel: 0 };
assert.equal(needOf('wild', full, { corn: 5 }, true, 'summer').id, 'tool'); assert.equal(needOf('wild', full, { corn: 5 }, false, 'summer'), null);      // 농기구는 살 수 있을 때만 권하고 막지 않는다
assert.equal(needOf('cleared', full, { corn: 5 }, true, 'summer'), null); assert.equal(needOf('wild', { ...full, shovel: 1 }, { corn: 5 }, true, 'summer'), null);
console.log('tutorial ok');
