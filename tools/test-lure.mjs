// node tools/test-lure.mjs : 중류의 가라앉는 루어 — 바닥 닿기, 저킹, 밑걸림, 그리고 입질 시각이 그대로인지
import assert from 'node:assert/strict';
import { DIVE, JERK, SNAG, DIVE_SPOTS, stayPace, newDive, stepDive, stonyAt, snagChance } from '../src/lure-rules.js';
import { layout, bedDepth, REACH, midOf, halfOf } from '../src/fish-river-rules.js';
import { LURED, luredStage, luredAt } from '../src/sogari-den-rules.js';
import { createGear, GEAR } from '../src/fish-gear.js';
import { lureY, tilesAt, TILE, SURFACE, FLOOR_Y, newHunter, stepHunter } from '../src/underwater-rules.js';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, dt = 1 / 30;
assert.deepEqual(DIVE_SPOTS, ['mid']);
// 지그헤드가 미노우보다 빨리 가라앉고, 한 번 내려가면 한 번만 닿는다
const drop = (kind, bed) => { const v = newDive(); let t = 0; while (!stepDive(v, dt, kind, bed, false)) { t += dt; assert.ok(t < 60); } return t; };
assert.ok(drop('jighead', 3) < 4 && drop('minnow', 3) > 10);
for (const kind of Object.keys(DIVE)) {
  const v = newDive(); let n = 0; for (let i = 0; i < 900; i++) if (stepDive(v, dt, kind, 1.5 + 0.05 * Math.sin(i), false)) n++;
  assert.equal(n, 1, '울퉁불퉁한 바닥에서도 한 번'); assert.ok(v.rest > 5);
  v.hop = JERK.sec; for (let i = 0; i < 9; i++) stepDive(v, dt, kind, 1.5, false); assert.ok(!v.down && v.rest === 0 && v.d < 1.5 - 0.5, '저킹하면 뜬다');
  let again = 0; for (let i = 0; i < 300; i++) if (stepDive(v, dt, kind, 1.5, false)) again++; assert.equal(again, 1, '다시 내려가면 또 닿는다');
  for (let i = 0; i < 60; i++) stepDive(v, dt, kind, 1.5, true); assert.ok(!v.down, '감으면 뜬다'); for (let i = 0; i < 900; i++) { stepDive(v, dt, kind, 1.5, true); assert.ok(v.d >= 0); }
}
// 걸리는 곳: 여울의 자갈과 소의 돌. 모래·농부 앞·막 닿은 때에는 안 걸린다
const { rocks } = layout('mid'), den = rocks.find((o) => o.wet && o.k > 1);
assert.ok(stonyAt('mid', 4, 0, rocks) && stonyAt('mid', den.x + 1, den.z, rocks)); let sand = 0; for (let x = -60; x < 60; x += 2) if (!stonyAt('mid', x, midOf(REACH.mid, x), rocks)) sand++; assert.ok(sand > 15, '모래 바닥도 있다');
const lying = { ...newDive(), down: true, rest: 9 };
assert.ok(snagChance(lying, dt, false, true, 9) > 0 && snagChance({ ...lying, rest: 0 }, dt, true, true, 9) > 0);
for (const c of [snagChance(lying, dt, false, false, 9), snagChance(lying, dt, false, true, SNAG.near - 0.1), snagChance({ ...lying, rest: SNAG.grace - 0.1 }, dt, false, true, 9), snagChance({ ...lying, down: false }, dt, true, true, 9)]) assert.equal(c, 0);
{ const over = (n) => 1 - (1 - snagChance(lying, 1 / n, false, true, 9)) ** n; assert.ok(Math.abs(over(60) - over(20)) < 1e-9, '화면 속도와 상관없다'); }
// 얼마나 잃나: 그냥 두면 던질 때마다 3~8%, 저킹하거나 계속 감으면 0.5% 아래
function lost(kind, style, night) {
  const r = seeded(11), R = REACH.mid; let snag = 0; const N = 800;
  for (let i = 0; i < N; i++) {
    const px = -55 + r() * 110, pz = midOf(R, px) + halfOf(R, px) + 1, a = (r() - 0.5) * 0.8, bite = 8 + r() * 12, v = newDive(); let gap = 6 + r() * 14, t = 0, c = 0, last = 0;
    while (c < bite && gap > 1.8) {
      t += dt; const reel = style === 'reel'; if (style === 'jerk' && t - last > 1.5) { last = t; v.hop = JERK.sec; gap -= JERK.pull; } if (reel) gap -= 2.6 * dt; c += dt * (reel ? 0.6 + 0.9 * night : stayPace(night));
      const x = px + Math.sin(a) * gap, z = pz - Math.cos(a) * gap; stepDive(v, dt, kind, bedDepth('mid', x, z), reel);
      if (r() < snagChance(v, dt, reel, stonyAt('mid', x, z, rocks), gap, night)) { snag++; break; }
    }
  }
  return snag / N * (1 - SNAG.free);
}
for (const night of [0, 1]) for (const kind of Object.keys(DIVE)) { const still = lost(kind, 'still', night); console.log(`${night ? '밤' : '낮'} ${kind} 가만히 두면 ${(still * 100).toFixed(1)}% 잃음`); assert.ok(still > 0.03 && still < 0.08, `${kind} ${still}`); assert.ok(lost(kind, 'jerk', night) < 0.005); assert.ok(lost(kind, 'reel', night) < 0.005); }
assert.equal(SNAG.free, 0.3);
{ const g = createGear({ points: 100 }); g.buy('minnow'); g.loseLure('minnow'); assert.equal(g.owned.minnow, 0); g.loseLure('minnow'); assert.equal(g.owned.minnow, 0); assert.equal(g.ready('river').ok, false); assert.ok(GEAR.minnow.price > 0); }
// 물속 창: 루어는 물과 바닥 사이, 바닥 두 장은 창을 늘 덮는다. 고기는 루어를 문다
assert.ok(lureY(0) < SURFACE && lureY(1) > FLOOR_Y && lureY(0.5) < lureY(0.2));
for (let s = 0; s < 40; s += 0.13) { const [a, b] = tilesAt(s); assert.ok(Math.abs(Math.abs(a - b) - TILE) < 1e-9); for (const x of [-2.4, 0, 2.4]) assert.ok([a, b].some((c) => Math.abs(x - c) <= TILE / 2 + 1e-9), `빈 곳 ${s} ${x}`); }
{ const h = newHunter(); for (let i = 0; i < 30; i++) stepHunter(h, { state: 'bite', depth: 100, approach: 1, hookY: lureY(0.4), dir: 1 }, dt, i * dt); assert.ok(Math.abs(h.y - lureY(0.4)) < 0.05); }

for (const all of [1.6, 3, 8, 20]) { let n = 0; const seen = [0]; for (let t = 0; t < all; t += dt) { const k = luredStage(n, t, all - t); assert.ok(k >= n && k <= n + 1); if (k !== n) seen.push(k); n = k; } assert.deepEqual(seen, [0, 1, 2], `${all}초`); }
for (let t = 0; t < 9; t += 0.1) for (const n of [0, 1, 2]) { const p = luredAt(n, 1, t), d = Math.hypot(p.x, p.z); assert.ok(d > 0.3 && d <= LURED.gap[n] + 1e-9, '덮치기 전에는 닿지 않는다'); }
{ const h = newHunter(), at = (n, s) => { for (let i = 0; i < s * 30; i++) stepHunter(h, { kind: 'river', state: 'wait', depth: 100, approach: 0, hookY: 0, dir: 1, lured: n }, dt, i * dt); return h.x; }; const a = at(0, 4), b = at(1, 4), c = at(2, 4); assert.ok(a > b && b > c && c > 0.1); assert.ok(at(-1, 5) > 2.3, '돌아가면 창 밖으로'); }

// 실제 낚시 진행: 저킹을 해도 안 해도, 같은 난수면 입질 시각과 어종이 같다. 걸리면 하나만 잃고 글이 그대로 나온다
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(new URL('../vendor/three.module.js', import.meta.url).href)}, shortCircuit: true } : n(s, c);`));
const el = () => { const cls = new Set(); const kids = {}; return { style: {}, dataset: {}, classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) }, addEventListener() {}, querySelector: (k) => (kids[k] ??= el()), querySelectorAll: () => [], set className(v) { cls.clear(); v.split(' ').forEach((c) => c && cls.add(c)); } }; };
const els = {}; globalThis.document = { getElementById: (id) => (els[id] ??= el()) };
const THREE = await import('../vendor/three.module.js'), { createFishing } = await import('../src/fishing.js'), real = Math.random;
// 가짜 쏘가리 한 마리. log: 겪은 단계의 차례
const mock = (log, { fish = false, flee = 99 } = {}) => { let n = 0, on = false; return { pass: () => -1, hunter: () => (fish ? { i: 0, sec: 0.5 } : null), caution: () => 1, end() {}, follow() {}, strike() { on = false; log.push('hit'); }, lure() { if (!fish || on) return -1; on = true; return 0; }, stage(i, k) { if (++n > flee * 30) { on = false; log.push('fled'); return false; } if (log.at(-1) !== k) log.push(k); return true; }, leave() { on = false; log.push('leave'); } }; };
function play({ id = 'mid', seed = 5, stony = false, jerkEvery = 0, jerkOnce = 0, easy = false, sec = 30, method = 'jighead', lair = mock([]) }) {
  const said = [], gear = createGear({ points: 500 }); gear.buy('jighead'); gear.buy('jighead'); gear.buy('minnow'); gear.method = method; Math.random = seeded(seed);
  const f = createFishing({ scene: new THREE.Scene(), gear, toast: (m) => said.push(m), getPlayer: () => ({ x: 0, y: 0, z: 30 }), rodTip: (o) => o.set(0, 2, 29), getBed: () => 1, isStony: () => stony, getEasy: () => easy, lair });
  f.setPlace({ id, kind: 'river' }); f.castTo(0, 0); const calls = Math.random; let bite = null, stuck = 0;
  Math.random = stony ? calls : () => 0.999;
  for (let t = 0, n = 0; t < sec; t += dt, n++) { f.update(dt); if (jerkEvery && f.state === 'wait' && n % jerkEvery === 0) f.jerk(); if (n && n === jerkOnce) f.jerk(); if (f.view().stuck) stuck++; if (f.state === 'bite') { bite = +t.toFixed(2); break; } if (f.state === 'idle') break; }
  const out = { bite, stuck, said, owned: gear.owned, id: f.view().fishId, state: f.state, on: f.view().on }; Math.random = real; return out;
}
for (let seed = 1; seed < 9; seed++) { const a = play({ seed }), b = play({ seed, jerkEvery: 45 }), c = play({ seed, id: 'up' }); assert.ok(a.bite > 4); assert.equal(b.bite, a.bite, '저킹은 입질 시각을 바꾸지 않는다'); assert.equal(b.id, a.id); assert.equal(c.bite, a.bite, '상류와 같은 시각'); assert.equal(c.on, false, '상류에는 창이 없다'); }
// 저킹에 이끌리는 쏘가리: 접근 0 → 관찰 1 → 호기심 2 → 히트를 건너뛰지 않고, 입질 시각과 어종은 그대로
{
  let hits = 0, visits = 0;
  for (let seed = 1; seed < 80; seed++) {
    const log = [], quiet = play({ seed, lair: mock([], { fish: true }) }), a = play({ seed, jerkEvery: 45, lair: mock(log, { fish: true }) }), path = log.join();
    assert.equal(a.bite, quiet.bite, '이끌려도 같은 시각'); assert.equal(a.id, quiet.id);
    if (a.id === 'sogari') { hits++; assert.equal(path, '0,1,2,hit'); } else { visits++; assert.ok(path === '0,1,2,leave', path); }
  }
  assert.ok(hits > 3 && visits > 20, `쏘가리 ${hits} 구경 ${visits}`);
  const once = [], shy = []; for (let seed = 1; seed < 80 && !(once.length && shy.length); seed++) { const l = []; if (play({ seed, jerkOnce: 60, lair: mock(l, { fish: true }) }).bite > 9 && l.includes('leave')) once.push(...l); const g = []; play({ seed, jerkEvery: 45, lair: mock(g, { fish: true, flee: 1 }) }); if (g.includes('fled')) shy.push(...g); }
  assert.ok(once.length && shy.includes('fled') && shy[shy.indexOf('fled') + 1] !== 2, '달아나면 처음부터');
}
let free = 0, gone = 0;
for (let seed = 1; seed < 400; seed++) { const r = play({ seed: seed * 7919, stony: true }); if (!r.stuck) { assert.equal(r.owned.jighead, 2); continue; } if (r.said.includes('루어가 돌에 걸려서 나오지못했어요')) { gone++; assert.equal(r.owned.jighead, 1); assert.equal(r.state, 'idle'); } else { free++; assert.equal(r.owned.jighead, 2); } }
assert.ok(free > 5 && gone > 15 && free / (free + gone) > 0.15 && free / (free + gone) < 0.45, `빠져나옴 ${free} 잃음 ${gone}`);
for (let seed = 1; seed < 60; seed++) assert.equal(play({ seed: seed * 7919, stony: true, easy: true }).stuck, 0, '처음 배울 때는 안 걸린다');
console.log(`물속 루어 시험 통과 (빠져나옴 ${free}, 잃음 ${gone})`);
