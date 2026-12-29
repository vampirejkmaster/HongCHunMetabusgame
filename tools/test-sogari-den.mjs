// node tools/test-sogari-den.mjs : 소·상목·여울·하목의 물, 계절과 시각에 따른 쏘가리 자리, 덮치는 시간
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { REACH, edgeOf, midOf, halfOf, layout, riverGrid } from '../src/fish-river-rules.js';
import { swimAt, nearest, strikeSec, leapAt, followAt, LEAP_SEC, riffleAt, poolAt, placesNow, zonesAt, phaseOf, zoneText, COUNT, HEAR, hears, BEAM, litBy, refugeOf, FLEE, fleeAt } from '../src/sogari-den-rules.js';

for (const id of Object.keys(REACH)) {
  const R = REACH[id], { spots, rocks } = layout(id), wet = rocks.filter((o) => o.wet);
  for (const d of spots) {
    if (d.zone === 'riffle') assert.ok(riffleAt(id, d.x) > 0.9, `${id} 여울`);
    if (d.zone === 'pool') assert.ok(poolAt(id, d.x) > 0.9 && riffleAt(id, d.x) === 0, `${id} 소`);
    if (d.zone === 'head' || d.zone === 'tail') assert.ok(riffleAt(id, d.x) < 0.5 && poolAt(id, d.x) < 0.5, `${id} ${d.zone} 는 여울과 소 사이`);
    for (let t = 0; t < 60; t += 0.1) { const p = swimAt(d, t); assert.ok(edgeOf(R, p.x, p.z) < -1.2, `${id} 물속`); assert.ok(wet.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > o.k * 0.95), `${id} ${d.zone} 돌을 뚫지 않는다`); }
  }
  // 물: 여울은 소보다 빠르고 희고 얕다
  const { pos, flow } = riverGrid(id, rocks), mean = (x0, k) => { let s = 0, n = 0; for (let i = 0; i < pos.length / 2; i++) if (Math.abs(pos[i * 2] - x0) < 3) { s += k < 0 ? Math.hypot(flow[i * 4], flow[i * 4 + 1]) : flow[i * 4 + k]; n++; } return s / n; };
  assert.ok(mean(4, -1) > mean(-23, -1) * 2 && mean(4, 2) > mean(-23, 2) && mean(4, 3) < mean(-23, 3), `${id} 여울과 소의 물`);
  for (const season of ['spring', 'summer', 'autumn', 'winter']) for (let h = 0; h < 24; h++) {
    const at = placesNow(id, spots, season, h); assert.ok(at.length > 0 && at.length <= COUNT[id] && new Set(at).size === at.length);
    assert.ok(at.every((i) => zonesAt(season, h).includes(spots[i].zone)), `${id} ${season} ${h}시`);
  }
}
assert.deepEqual([3, 4, 7, 17, 20].map(phaseOf), ['night', 'dawn', 'day', 'dusk', 'night']);
assert.deepEqual(zonesAt('summer', 12), ['pool']); assert.ok(zonesAt('summer', 22).includes('riffle')); assert.deepEqual(zonesAt('winter', 22), ['pool']); assert.equal(zonesAt('autumn', 18)[0], 'head'); assert.equal(zoneText('summer', 12), '소의 돌틈');
assert.equal(nearest([null, { x: 5, z: 0 }, { x: 1, z: 0 }], 0, 0).i, 2); assert.equal(nearest([null], 0, 0), null);
assert.ok(strikeSec(0) >= 0.4 && strikeSec(100) <= 1.1); assert.equal(leapAt(-1), 0); assert.equal(leapAt(LEAP_SEC), 0); assert.ok(followAt(1) > 0.7 && followAt(1) < 1 && followAt(2) === 0, '따라오지만 닿지 않는다');
// 놀라 달아나기: 어느 자리에서든 다른 여울로, 강을 벗어나지 않고, 한 장면에 훌쩍 건너뛰지 않는다
for (const id of Object.keys(REACH)) {
  const R = REACH[id], { spots } = layout(id), mid = (x) => midOf(R, x), half = (x) => halfOf(R, x);
  assert.ok(spots.slice(8).every((d) => riffleAt(id, d.x) > 0.9 && Math.abs(d.x) < 78));
  for (const season of ['spring', 'summer', 'autumn', 'winter']) for (let h = 0; h < 24; h++) assert.deepEqual(placesNow(id, spots, season, h), placesNow(id, spots.slice(0, 8), season, h), '평소 자리는 그대로');
  for (const d of spots) for (const side of [-1, 1]) {
    const who = { x: d.x + side * 5, z: d.z + 2 }, from = swimAt(d, 3), i = refugeOf(spots, [d], from, who), to = spots[i]; assert.ok(i >= 0 && to.zone === 'riffle' && Math.hypot(to.x - who.x, to.z - who.z) >= 12, `${id} ${d.zone} 달아날 여울`);
    const sec = Math.hypot(to.x - from.x, to.z - from.z) / FLEE.speed; let last = from;
    for (let t = 0; t <= sec; t += 1 / 30) { const p = fleeAt(from, to, t / sec, mid, half); assert.ok(edgeOf(R, p.x, p.z) < -1, `${id} 달아나는 길이 물속`); assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 1.2, '순간이동하지 않는다'); last = p; }
    assert.ok(Math.hypot(last.x - to.x, last.z - to.z) < 0.5);
  }
}
assert.ok(hears(HEAR.water - 0.1, true, true) && !hears(HEAR.water - 0.1, true, false) && !hears(HEAR.water - 0.1, false, true) && hears(HEAR.land - 0.1, false, true), '걸을 때만, 물속이 더 멀리 들린다');
{ const lamp = { x: 0, z: 0, yaw: Math.PI }; assert.ok(litBy(lamp, 0, -10) && !litBy(lamp, 0, 10) && !litBy(lamp, 10, -5) && !litBy(lamp, 0, -BEAM.reach - 1) && !litBy(null, 0, -10)); }
// 달아난 쏘가리는 때가 바뀔 때까지 머물고, 자리가 하루 종일 같은 겨울에도 때가 바뀌면 돌아온다
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(new URL('../vendor/three.module.js', import.meta.url).href)}, shortCircuit: true } : n(s, c);`));
const { createSogariDens } = await import('../src/sogari-den.js');
for (const season of ['winter', 'summer']) {
  const { spots } = layout('mid'), now = { season, hour: 12 }, den = createSogariDens({}, { getRiver: () => ({ reach: 'mid', spots }), getNow: () => now, origin: { cx: 0, cz: 0 } });
  den.pass(0, 0); const f = den.fish[0]; Object.assign(f, { fled: true, spot: spots[9], x: spots[9].x, z: spots[9].z });
  now.hour = 16; den.pass(0, 0); assert.equal(f.spot, spots[9], `${season} 같은 때에는 머문다`);
  now.hour = 18; den.pass(0, 0); assert.equal(f.spot, spots[placesNow('mid', spots, season, 18)[0]], `${season} 때가 바뀌면 돌아온다`); assert.equal(f.mode, 'flee');
}
console.log('쏘가리 자리 시험 통과');
