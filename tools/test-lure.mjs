// node tools/test-lure.mjs : 강의 가라앉는 루어 — 바닥 닿기, 저킹, 밑걸림, 그리고 입질 시각이 그대로인지
import assert from 'node:assert/strict';
import { DIVE, JERK, SNAG, newDive, startHop, dartOf, sideOf, stepDive, sinking, stonyAt, snagChance } from '../src/lure-rules.js';
import { layout, bedDepth, REACH, midOf, halfOf } from '../src/fish-river-rules.js';
import { LURED, luredStage, luredAt } from '../src/sogari-den-rules.js';
import { createGear, GEAR } from '../src/fish-gear.js';
import { lureY, tilesAt, TILE, SURFACE, FLOOR_Y, newHunter, stepHunter } from '../src/underwater-rules.js';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, dt = 1 / 30;
// 지그헤드가 미노우보다 빨리 가라앉고, 한 번 내려가면 한 번만 닿는다
const drop = (kind, bed) => { const v = newDive(); let t = 0; while (!stepDive(v, dt, kind, bed, false)) { t += dt; assert.ok(t < 60); } return t; };
assert.ok(drop('jighead', 3) < 5.5 && drop('minnow', 3) > 8);
for (const kind of Object.keys(DIVE)) {
  const v = newDive(); let n = 0; for (let i = 0; i < 900; i++) if (stepDive(v, dt, kind, 1.5 + 0.05 * Math.sin(i), false)) n++;
  assert.equal(n, 1, '울퉁불퉁한 바닥에서도 한 번'); assert.ok(v.rest > 5);
  v.d = v.bed; startHop(v); for (let i = 0; i < 9; i++) { assert.equal(stepDive(v, dt, kind, 1.5, false), false); assert.ok(v.rest === 0 && v.d >= 1.5 - 1e-9, '저킹해도 뜨지 않고, 놓여 있던 시간은 0부터'); }
  for (let i = 0; i < 300; i++) assert.equal(stepDive(v, dt, kind, 1.5, false), false, '제자리에서 거듭 닿지 않는다'); startHop(v); stepDive(v, dt, kind, 1.2, false); assert.ok(v.d <= 1.2, '바닥이 얕아지면 따라 올라온다');
  for (let i = 0; i < 60; i++) stepDive(v, dt, kind, 1.5, true); assert.ok(!v.down, '감으면 뜬다'); for (let i = 0; i < 900; i++) { stepDive(v, dt, kind, 1.5, true); assert.ok(v.d >= 0); }
}
// 물속에서 저킹하는 동안 수심을 지키고, 그동안 감으면 떠오른다. 두 번에 나눠 끝까지 가고 왼쪽 다음 오른쪽으로 꺾인다
for (const kind of Object.keys(DIVE)) { const v = { ...newDive(), d: 1, bed: 3 }; startHop(v); while (v.hop > 0) { stepDive(v, dt, kind, 3, false); assert.equal(v.d, 1); } assert.ok(!sinking({ ...v, hop: 0.1 }, false) && sinking(v, false)); stepDive(v, dt, kind, 3, false); assert.ok(v.d > 1); startHop(v); const was = v.d; stepDive(v, dt, kind, 3, true); assert.ok(v.d < was); }
{ let last = 0; const sides = []; for (let h = JERK.sec; h >= 0; h -= 0.01) { const d = dartOf(h); assert.ok(d >= last - 1e-9); last = d; if (sides.at(-1) !== sideOf(h)) sides.push(sideOf(h)); } assert.equal(dartOf(JERK.sec), 0); assert.equal(dartOf(0), 1); assert.equal(dartOf(JERK.sec / 2), 0.5); assert.deepEqual(sides.slice(0, 2), [-1, 1]); assert.equal(sideOf(0), 0); assert.ok(JERK.gap > JERK.sec); }
// 걸리는 곳: 여울의 자갈과 소의 돌. 모래·농부 앞·막 닿은 때에는 안 걸린다
const { rocks } = layout('mid'), den = rocks.find((o) => o.wet && o.k > 1);
assert.ok(stonyAt('mid', 4, 0, rocks) && stonyAt('mid', den.x + 1, den.z, rocks)); let sand = 0; for (let x = -60; x < 60; x += 2) if (!stonyAt('mid', x, midOf(REACH.mid, x), rocks)) sand++; assert.ok(sand > 15, '모래 바닥도 있다');
const lying = { ...newDive(), down: true, rest: 9 };
const risk = (v, reel, stony, gap, sec = dt) => snagChance(v, sec, 'minnow', reel, stony, gap, 0);
assert.ok(risk(lying, false, true, 9) > 0 && risk({ ...lying, rest: 0 }, true, true, 9) > 0);
for (const c of [risk(lying, false, false, 9), risk(lying, false, true, SNAG.near - 0.1), risk({ ...lying, rest: SNAG.grace - 0.1 }, false, true, 9), risk({ ...lying, down: false }, true, true, 9), risk({ ...lying, hop: 0.1 }, true, true, 9)]) assert.equal(c, 0);
{ const over = (n) => 1 - (1 - risk(lying, false, true, 9, 1 / n)) ** n; assert.ok(Math.abs(over(60) - over(20)) < 1e-9, '화면 속도와 상관없다'); }
// 돌바닥에 던져 입질까지: 그냥 두면 30% 걸리고, 저킹하거나 계속 감으면 거의 안 걸린다. 하나도 안 걸렸을 확률을 곱해 간다
function snagged(kind, style, night, id) {
  const r = seeded(11), R = REACH[id], rocks = beds[id]; let sum = 0, n = 0;
  while (n < 700) {
    const px = -55 + r() * 110, pz = midOf(R, px) + halfOf(R, px) + 1, a = (r() - 0.5) * 0.8, bite = 8 + r() * 12, v = newDive(), at = (g) => [px + Math.sin(a) * g, pz - Math.cos(a) * g]; let gap = 6 + r() * 14, t = 0, c = 0, last = 0, safe = 1;
    if (bedDepth(id, ...at(gap)) < 0.02 || !stonyAt(id, ...at(gap), rocks)) continue; n++;
    while (c < bite && gap > 1.8) {
      const h = 1 / 15, reel = style === 'reel' || (style === 'mix' && t % 4 > 3); t += h; if (style === 'jerk' && t - last > 1.5) { last = t; startHop(v); gap -= JERK.pull; } if (reel) gap -= 2.6 * h; c += h * (reel ? 0.6 + 0.9 * night : 1.35 - 0.7 * night);
      const [x, z] = at(gap); stepDive(v, h, kind, bedDepth(id, x, z), reel); safe *= 1 - snagChance(v, h, kind, reel, v.down && stonyAt(id, x, z, rocks), gap, night);
    }
    sum += 1 - safe;
  }
  return sum / n;
}
const beds = Object.fromEntries(Object.keys(REACH).map((id) => [id, layout(id).rocks]));
for (const id of Object.keys(REACH)) for (const night of [0, 1]) for (const kind of Object.keys(DIVE)) {
  const [still, mix, jerk, reel] = ['still', 'mix', 'jerk', 'reel'].map((k) => snagged(kind, k, night, id)), pct = (x) => `${(x * 100).toFixed(1)}%`;
  console.log(`${REACH[id].name} 돌바닥 ${night ? '밤' : '낮'} ${kind}: 그냥 두기 ${pct(still)}, 3초 두고 1초 감기 ${pct(mix)}, 1.5초마다 저킹 ${pct(jerk)}, 계속 감기 ${pct(reel)}`);
  assert.ok(still > 0.26 && still < 0.34, '그냥 두면 30%쯤'); assert.ok(jerk < 0.03 && reel < 0.03 && jerk < still / 8, '피할 수 있다');
}
assert.equal(SNAG.free, 0.3);
{ const g = createGear({ points: 100 }); g.buy('minnow'); g.loseLure('minnow', 'tiger'); assert.equal(g.owned.minnow, 0); g.loseLure('minnow', 'tiger'); assert.equal(g.owned.minnow, 0); assert.equal(g.ready('river').ok, false); assert.ok(GEAR.minnow.price > 0); }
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
const els = {}; globalThis.document = { getElementById: (id) => (els[id] ??= el()) }; Object.assign(globalThis, { innerWidth: 360, innerHeight: 598, matchMedia: () => ({ matches: true }) });
const THREE = await import('../vendor/three.module.js'), { createFishing } = await import('../src/fishing.js'), real = Math.random;
// 가짜 쏘가리 한 마리. log: 겪은 단계의 차례
const mock = (log, { fish = false, flee = 99 } = {}) => { let n = 0, on = false; return { pass: () => -1, hunter: () => (fish ? { i: 0, sec: 0.5 } : null), caution: () => 1, end() {}, follow() {}, strike() { on = false; log.push('hit'); }, lure() { if (!fish || on) return -1; on = true; return 0; }, stage(i, k) { if (++n > flee * 30) { on = false; log.push('fled'); return false; } if (log.at(-1) !== k) log.push(k); return true; }, leave() { on = false; log.push('leave'); } }; };
function play({ id = 'mid', seed = 5, stony = false, jerkEvery = 0, jerkOnce = 0, bed = 1, easy = false, teach = 0, sec = 30, hold = 0, method = 'jighead', swap = null, lair = mock([]) }) {
  let clock = 0; const said = [], gear = createGear({ points: 500 }, true); gear.owned.lurerod = 1; gear.buy('jighead'); gear.buy('jighead'); gear.buy('minnow'); if (method === 'kyunji') { gear.buy('kyunji'); gear.buy('worm'); } gear.method = method; Math.random = seeded(seed);
  const f = createFishing({ scene: new THREE.Scene(), gear, toast: (m) => said.push(m), getPlayer: () => ({ x: 0, y: 0, z: 30 }), rodTip: (o) => o.set(0, 2, 29), getBed: typeof bed === 'function' ? bed : () => bed, isStony: () => stony, getEasy: () => easy, getHold: () => clock < teach, lair });
  f.setPlace({ id, kind: 'river' }); f.castTo(0, 0); if (swap) { gear.buy('jighead', swap); assert.ok(gear.pickColor('jighead', swap)); } const calls = Math.random; let bite = null, stuck = 0; const looks = [];
  Math.random = stony ? calls : () => 0.999;
  for (let t = 0, n = 0; t < sec; t += dt, n++) { clock = t; f.update(dt); if (jerkEvery && f.state === 'wait' && n % jerkEvery === 0) f.jerk(); if (n && n === jerkOnce) f.jerk(); if (n && n === hold) f.press(true); const v = f.view(); if (v.stuck) stuck++; if (v.shade && looks.at(-1) !== v.lured) looks.push(v.lured); assert.ok(v.kind !== 'river' || v.state !== 'wait' || v.fishId === null, '물기 전에는 비밀'); if (f.state === 'bite') { bite = +t.toFixed(2); break; } if (f.state === 'idle') break; }
  const out = { bite, looks, fell: f.view().fell, stuck, said, owned: gear.owned, colors: gear.colors, id: f.view().fishId, state: f.state, on: f.view().on }; Math.random = real; return out;
}
for (let seed = 1; seed < 9; seed++) { const a = play({ seed }), b = play({ seed, jerkEvery: 45 }), c = play({ seed, id: 'up' }); assert.ok(a.bite > 4); assert.equal(b.bite, a.bite, '저킹은 입질 시각을 바꾸지 않는다'); assert.equal(b.id, a.id); assert.equal(c.bite, a.bite, '상류와 같은 시각'); assert.equal(c.on, true, '상류에도 창이 있다'); }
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
// 폴링 바이트: 가라앉는 중에 온 입질만, 모든 어종에서. 깊이가 달라도 입질 시각과 어종은 같다
{
  const kinds = new Set(); 
  for (let seed = 1; seed < 60; seed++) {
    const deep = play({ seed, method: 'minnow', bed: 9 }), flat = play({ seed, method: 'minnow', bed: 0.4 });
    assert.equal(deep.bite, flat.bite); assert.equal(deep.id, flat.id); assert.equal(deep.fell, true); assert.equal(flat.fell, false, '바닥에 놓인 루어는 보통 입질');
    assert.equal(deep.looks.join(), '0,1,2', '접근 → 관찰 → 호기심 → 입질'); assert.equal(flat.looks.length, 0); kinds.add(deep.id);
  }
  assert.ok(kinds.size >= 4, [...kinds].join());
  const v = { ...newDive(), bed: 2, d: 1 }; assert.ok(sinking(v, false) && !sinking(v, true) && !sinking({ ...v, hop: 0.1 }, false) && !sinking({ ...v, down: true }, false));
}
// 물 밖이나 다름없는 얕은 곳: 당겨서 더 얕은 쪽으로 끌려왔을 때만 끝난다. 농부는 z 30, 루어는 z 0 에서 끌려온다
{
  const none = (r) => r.state === 'idle' && r.said.some((m) => m.includes('입질이 없었어요')), slope = (x, z) => Math.max(0, 1 - z / 3), log = [];
  for (let seed = 1; seed < 20; seed++) for (const method of ['minnow', 'jighead']) {
    const base = play({ seed, method }).bite;
    assert.ok(none(play({ seed, method, jerkEvery: 30, bed: slope })), '물가까지 끌려오면 끝'); assert.ok(none(play({ seed, method, hold: 60, bed: slope })), '감아도 끝');
    assert.equal(play({ seed, method, jerkEvery: 30, bed: (x, z) => Math.min(1, 0.01 + z / 9) }).bite, base, '건너편 물가에서 깊은 쪽으로 당기면 이어진다');
    assert.equal(play({ seed, method, bed: 0.02 }).bite, base, '당기지 않으면 이어진다');
    assert.equal(play({ seed, method, jerkEvery: 30, bed: (x, z) => 0.2 - z / 1000 }).bite, base, '0.05m보다 깊으면 이어진다');
  }
  let hits = 0; for (let seed = 1; seed < 80; seed++) { log.length = 0; const r = play({ seed, jerkEvery: 14, bed: (x, z) => (log.includes('hit') ? 0.04 - z / 1000 : 1), lair: mock(log, { fish: true }) }); if (log.includes('hit')) { hits++; assert.equal(r.state, 'bite', '쏘가리가 덮치는 중에는 끊지 않는다'); } } assert.ok(hits > 3);
  assert.equal(play({ sec: 4, method: 'kyunji', hold: 30, bed: slope }).state, 'wait', '견지는 그대로');
}
// 세로 화면은 던졌다는 알림 없이 안내 글만, 눕힌 화면은 예전 그대로
assert.ok(!play({ sec: 1 }).said.join().includes('던졌어요')); globalThis.innerWidth = 800; assert.ok(play({ sec: 1 }).said.join().includes('던졌어요')); globalThis.innerWidth = 360;
let free = 0, gone = 0;
for (let seed = 1; seed < 400; seed++) { const r = play({ seed: seed * 7919, stony: true }); if (!r.stuck) { assert.equal(r.owned.jighead, 2); continue; } if (r.said.includes('루어가 돌에 걸려서 나오지못했어요')) { gone++; assert.equal(r.owned.jighead, 1); assert.equal(r.state, 'idle'); } else { free++; assert.equal(r.owned.jighead, 2); } }
assert.ok(free > 5 && gone > 15 && free / (free + gone) > 0.15 && free / (free + gone) < 0.45, `빠져나옴 ${free} 잃음 ${gone}`);
// 던진 뒤에 다른 색을 골라도, 잃는 것은 물속에 있던 색이다
{ let lost = 0; for (let seed = 1; seed < 60; seed++) { const r = play({ seed: seed * 7919, stony: true, swap: 'lime' }); if (!r.said.includes('루어가 돌에 걸려서 나오지못했어요')) continue; lost++; assert.deepEqual(r.colors.jighead, { brown: 1, lime: 1, pearl: 0 }); } assert.ok(lost > 3); }
for (let seed = 1; seed < 60; seed++) assert.equal(play({ seed: seed * 7919, stony: true, easy: true }).stuck, 0, '처음 배울 때는 안 걸린다');
// 릴링과 저킹을 배우는 동안에는 물지도 걸리지도 않고, 배우고 나면 정해진 시간만큼 기다려 문다
for (let seed = 1; seed < 40; seed++) { assert.equal(play({ seed: seed * 7919, stony: true, teach: 99 }).stuck, 0); assert.equal(play({ seed, teach: 99, jerkEvery: 45, sec: 40 }).bite, null); const a = play({ seed }).bite, b = play({ seed, teach: 10, sec: 45 }).bite; assert.ok(b > a + 7 && b < a + 11, `${a} ${b}`); }
console.log(`물속 루어 시험 통과 (빠져나옴 ${free}, 잃음 ${gone})`);
