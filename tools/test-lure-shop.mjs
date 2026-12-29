// 루어를 색마다 사고, 세고, 고르고, 잃고, 저장하기: node tools/test-lure-shop.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createGear } from '../src/fish-gear.js';
import { LURE_COLORS, lurePic } from '../src/lure-colors.js';
const IDS = Object.keys(LURE_COLORS), sum = (g, id) => Object.values(g.colors[id]).reduce((a, b) => a + b, 0);
const same = (g) => IDS.forEach((id) => { assert.equal(sum(g, id), g.owned[id], `${id} 합계`); if (g.owned[id]) assert.ok(g.colors[id][g.color[id]] > 0, `${id} 고른 색은 가진 색`); });
const load = (s) => { const g = createGear({ points: 0 }); g.restore(JSON.parse(JSON.stringify(s))); same(g); return g; };
for (const id of IDS) for (const c of LURE_COLORS[id]) assert.ok(existsSync(lurePic(id, c.id)), lurePic(id, c.id));

{ // 사기: 값은 같고 색마다 센다. 처음 산 색이 바로 쓰는 색이 되고, 그 뒤에는 고른 색이 그대로다
  const w = { points: 200 }, g = createGear(w);
  assert.ok(g.buy('minnow', 'gold').ok); assert.equal(w.points, 170); assert.equal(g.color.minnow, 'gold'); same(g);
  const r = g.buy('minnow', 'silver'); assert.ok(r.msg.includes('은빛 푸른등 미노우 루어를')); assert.equal(w.points, 140); assert.equal(g.color.minnow, 'gold'); same(g);
  g.buy('jighead', 'pearl'); assert.equal(w.points, 115); assert.deepEqual(g.colors.jighead, { brown: 0, lime: 0, pearl: 1 });
  g.buy('minnow', '없는색'); assert.equal(g.colors.minnow.tiger, 1, '모르는 색은 첫 색');
  w.points = 0; assert.equal(g.buy('minnow', 'gold').ok, false); assert.equal(g.owned.minnow, 3); same(g);
  assert.equal(g.pickColor('minnow', 'silver'), true); assert.equal(g.color.minnow, 'silver'); assert.equal(g.method, 'minnow');
  assert.equal(g.pickColor('jighead', 'lime'), false, '없는 색은 못 고른다'); assert.equal(g.color.jighead, 'pearl'); assert.equal(g.method, 'minnow');
  assert.deepEqual(load(g.snapshot()).snapshot(), g.snapshot());
}
{ // 잃기: 던진 색에서 빠진다. 0개가 되면 목록의 다음 가진 색으로 바뀐다
  const g = createGear({ points: 999 }); for (const c of ['tiger', 'silver', 'silver', 'gold']) g.buy('minnow', c);
  g.pickColor('minnow', 'silver'); g.loseLure('minnow', 'silver'); assert.equal(g.color.minnow, 'silver'); same(g);
  assert.equal(g.onSnap('minnow', 'silver', () => 0.5), false); assert.equal(g.onSnap('minnow', 'silver', () => 0.1), true); assert.equal(g.color.minnow, 'gold'); same(g);
  g.pickColor('minnow', 'tiger'); g.loseLure('minnow', 'gold'); assert.equal(g.color.minnow, 'tiger', '던진 뒤 고른 색은 그대로'); assert.equal(g.colors.minnow.tiger, 1); same(g);
  g.loseLure('minnow', 'tiger'); g.loseLure('minnow', 'tiger'); assert.equal(g.owned.minnow, 0); same(g); assert.equal(g.ready('river').ok, false);
}
{ // 저장: 색이 없는 옛 저장은 개수 그대로 첫 색이 된다. 어긋난 저장도 합계는 owned 를 따른다
  const old = load({ owned: { minnow: 3, jighead: 2, worm: 7 }, method: 'jighead' });
  assert.deepEqual(old.colors, { minnow: { tiger: 3, silver: 0, gold: 0 }, jighead: { brown: 2, lime: 0, pearl: 0 } }); assert.deepEqual([old.owned.minnow, old.owned.jighead, old.owned.worm], [3, 2, 7]);
  assert.deepEqual(load({ owned: { minnow: 5 }, colors: { minnow: { silver: 2 } }, color: { minnow: 'silver' } }).colors.minnow, { tiger: 3, silver: 2, gold: 0 });
  const odd = load({ owned: { minnow: 2 }, colors: { minnow: { silver: 9, gold: -4, zz: 5 }, jighead: 'x' }, color: { minnow: 'gold', jighead: 7 } }); assert.deepEqual(odd.colors.minnow, { tiger: 0, silver: 2, gold: 0 }); assert.equal(odd.color.minnow, 'silver');
  load({ owned: { minnow: 1 }, colors: null, color: null });
}
console.log('루어 색 사기 시험 통과');
