// node tools/test-todo-steps.mjs : 다음 할 일 따라 하기의 순서 (팔기, 송어 잡기)와 처음 배우는 낚시
import assert from 'node:assert/strict';
import { sellStep, SELL_TOTAL, troutStep, TROUT_TOTAL, landStep, LAND_TOTAL, riverStep, RIVER_TOTAL } from '../src/todo-steps.js';
import { createFight, stepFight } from '../src/fishing-rules.js';

const is = (s, id, kind, total) => { assert.equal(s?.id, id); assert.equal(s.kind, kind); assert.ok(s.n >= 1 && s.n <= total); if (['el', 'hold'].includes(kind)) assert.ok(s.sel); return s; };
{ // 팔기
  const c = { playing: true, riding: true, area: 'duchon', kind: 'crop', has: true, connected: false, tab: 'buy', pickKind: 'crop', qty: 1, price: 11, limit: 11 }, ack = new Set();
  const on = (id, kind) => is(sellStep(c, ack), id, kind, SELL_TOTAL);
  assert.equal(sellStep(c, ack), null, '버스 안에서는 숨는다');
  c.riding = false; assert.equal(sellStep(c, ack).kind, 'quit', '시장이 아니면 끝낸다');
  c.area = 'gmarket'; c.moving = true; on('office-walk', 'wait'); c.moving = false; on('office', 'spot'); c.at = 'price'; on('office', 'spot'); c.at = 'office'; assert.equal(on('office-open', 'el').sel, '#act-btn');
  c.sheet = 'trade'; on('connect', 'wait'); c.connected = true; on('sell-tab', 'el'); c.tab = 'sell';
  assert.ok(on('pick', 'el').tap); ack.add('pick'); assert.ok(on('qty', 'el').next); ack.add('qty');
  assert.match(on('price', 'el').text, /상인이 사 가요/); c.price = 20; assert.match(on('price', 'el').text, /낮춰요/); c.price = 11; ack.add('price');
  on('sell', 'el'); c.sending = true; on('sending', 'wait'); c.sending = false; on('sell', 'el');      // 거절되면 다시 누르게 한다
  c.listed = true; c.has = false; on('done', 'done'); c.listed = false; assert.equal(sellStep(c, ack).kind, 'quit');
  c.has = true; c.kind = 'fish'; on('pick', 'el');      // 물고기를 팔러 왔는데 작물이 골라져 있으면 다시 고른다
  c.full = true; on('full', 'wait');
}
{ // 송어
  const c = { playing: true, area: 'festival', need: 'icerod', fish: 'idle' };
  const on = (id, kind) => is(troutStep(c), id, kind, TROUT_TOTAL);
  on('shop', 'spot'); c.at = 'iceshop'; assert.equal(on('iceshop-open', 'el').sel, '#act-btn'); c.sheet = 'fishshop'; on('buy-icerod', 'el'); c.need = 'icebait'; on('buy-icebait', 'el');
  c.broke = true; assert.equal(troutStep(c).kind, 'quit'); c.broke = false;
  c.need = null; on('shop-close', 'el'); c.sheet = null; on('hole', 'spot'); c.moving = true; c.near = true; on('hole-walk', 'wait'); c.moving = false; on('sit', 'el');
  c.seated = true; on('cast', 'el'); c.charging = true; on('drop', 'hold'); c.charging = false;
  c.fish = 'wait'; on('wait', 'watch'); c.fish = 'bite'; on('bite', 'hold'); c.fish = 'fight'; assert.match(on('fight', 'hold').text, /꾹/); c.surge = true; assert.match(on('fight', 'hold').text, /떼요/);
  c.fish = 'idle'; c.show = true; assert.equal(troutStep(c), null); c.show = false; c.card = true; on('keep', 'el'); c.card = false; c.kept = true; on('done', 'done');
}
{ // 강 루어낚시: 낚시터 버튼부터 직접 누르고, 릴링과 저킹을 해 봐야 다음으로 간다
  const c = { playing: true, area: 'duchon', need: 'lurerod', fish: 'idle', tab: 'gear', step: 'root', cat: 'sogari', method: 'minnow' }, ack = new Set();
  const on = (id, kind) => is(riverStep(c, ack), id, kind, RIVER_TOTAL);
  on('menu', 'el'); c.sheet = 'fish'; assert.ok(on('tabs', 'el').next); ack.add('tabs'); on('tab-place', 'el'); c.tab = 'place'; on('river', 'el'); c.step = 'river'; on('down', 'el');
  c.riding = true; assert.equal(riverStep(c, ack), null); Object.assign(c, { riding: false, area: 'fishing', sheet: null, gift: '루어 낚싯대' }); assert.ok(on('gift', 'watch').next); ack.add('gift');
  c.broke = true; assert.equal(riverStep(c, ack).kind, 'quit'); c.broke = false;
  on('shop', 'spot'); c.at = 'rivershop'; on('rivershop-open', 'el'); c.sheet = 'fishshop'; c.cat = 'chum'; on('cat', 'el'); c.cat = 'sogari'; on('buy-rod', 'el'); c.need = 'lure'; on('buy-lure', 'el'); c.need = null; on('shop-close', 'el');
  c.sheet = null; on('gear', 'el'); c.sheet = 'fish'; assert.equal(riverStep(c, new Set(['gift'])).id, 'tabs', '강에서 시작해도 칸을 설명한다'); on('tab-gear', 'el'); c.tab = 'gear'; assert.ok(on('now', 'el').next); ack.add('now'); assert.match(on('swap', 'el').text, /미노우는 천천히/); ack.add('swap'); on('fish-close', 'el'); c.sheet = null;
  on('shore', 'spot'); c.near = true; on('cast', 'el'); c.charging = true; on('throw', 'hold'); c.charging = false;
  c.fish = 'wait'; on('sink', 'watch'); c.sunk = true; assert.equal(on('reel', 'hold').sel, '#fish-btn'); c.reeled = true; assert.equal(on('jerk', 'hold').sel, '#fish-jerk'); c.jerked = true; on('play', 'hold');
  c.stuck = true; on('stuck', 'watch'); c.stuck = false; c.fish = 'bite'; on('bite', 'hold'); c.fish = 'fight'; assert.match(on('fight', 'hold').text, /꾹/); c.surge = true; assert.match(on('fight', 'hold').text, /떼요/); c.dig = true; assert.match(on('fight', 'hold').text, /돌틈/);
  c.fish = 'idle'; c.again = true; assert.match(on('cast', 'el').text, /다시 던져/); c.need = 'lure'; on('rivershop-open', 'el'); c.need = null;      // 놓치면 던지기로, 루어를 다 잃으면 매점으로
  c.card = true; on('keep', 'el'); c.card = false; c.kept = true; on('done', 'done');
}
{ // 밭 사기
  const c = { playing: true, area: 'duchon', canBuy: true, tab: 'board', qty: 1, cost: 100, points: 150, more: 12 }, ack = new Set();
  const on = (id, kind) => is(landStep(c, ack), id, kind, LAND_TOTAL);
  c.moving = true; on('estate-walk', 'wait'); c.moving = false; on('estate', 'spot'); c.at = 'estate'; assert.equal(on('estate-open', 'el').sel, '#act-btn'); c.sheet = 'estate'; on('land-tab', 'el'); c.tab = 'buy';
  assert.ok(on('shape', 'el').next); ack.add('shape'); assert.ok(on('count', 'el').next); ack.add('count'); on('land-buy', 'el');
  c.qty = 2; c.cost = 300; assert.ok(!on('less', 'el').next, '모자라면 줄이게 한다'); c.qty = 1; c.cost = 100; c.lack = '농사 20% 필요 (지금 3%)'; assert.match(on('less', 'el').text, /농사 20%/, '농사 %가 모자라도 줄이게 한다'); c.lack = ''; on('land-buy', 'el');
  c.bought = true; c.canBuy = false; on('estate-close', 'el'); c.sheet = null; on('farm', 'el'); c.area = 'myfarm'; on('newplot', 'spot'); c.near = true; on('done', 'done');
  c.bought = false; assert.equal(landStep(c, ack).kind, 'quit'); c.riding = true; assert.equal(landStep(c, ack), null);
}
// 처음 배우는 한 판: 계속 감기만 해도, 계속 놓고만 있어도 끊기거나 빠지지 않는다. 보통 판은 그대로다
const run = (reeling, easy) => { const f = createFight(0.9, () => 0.5, easy); for (let i = 0; i < 60 * 60 && f.status === 'fight'; i++) stepFight(f, 1 / 60, reeling); return f.status; };
assert.equal(run(true, true), 'win'); assert.equal(run(false, true), 'fight'); assert.equal(run(true, false), 'snap'); assert.equal(run(false, false), 'away');
console.log('따라 하기 시험 통과');
