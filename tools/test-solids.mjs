// 건물·책상·좌판을 못 뚫고, 그래도 가야 할 곳은 모두 걸어서 갈 수 있는지: node tools/test-solids.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
const { ELDER_CENTER, GATE_R } = await import('../src/elders.js');
const { solidsOf, blocked, step, route, onShop, PLAZA, COOP_AT, TERMINAL_AT, ESTATE_AT, CHICKEN_AT } = await import('../src/solids.js');
const { LOTS, LOT_HALF, HOME_SPOTS, FIELD } = await import('../src/lots.js');
const { DESKS, GC_SPAWN, GC_DOOR, GC_BOUNDS } = await import('../src/gunchung.js');
const { HC_SPAWN, HC_BOUNDS, BOARD_POS } = await import('../src/hongcheon.js');
const { HC_DOOR } = await import('../src/hc-traffic.js');
const { MF_SPAWN, MF_EXIT, MF_BOUNDS, FIELD_SLOTS } = await import('../src/myfarm.js');
const { BZ_SPAWN, BZ_BOUNDS } = await import('../src/bazaar.js');
const { GM_SPAWN, GM_BOUNDS } = await import('../src/gmarket.js');
const { buildWorld, canWalk: inWorld, heightAt, keepIn, WALK } = await import('../src/world.js');

const inside = (b) => (x, z) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
// 게임과 같은 방식으로 한 걸음씩 걸어 본다. 끝까지 가면 남은 거리
function walk(solids, from, to, ok) {
  const p = { ...from };
  for (const t of route(solids, from, to, ok)) {
    for (let n = 0; n < 4000 && Math.hypot(t.x - p.x, t.z - p.z) > 0.15; n++) {
      const d = Math.hypot(t.x - p.x, t.z - p.z), s = Math.min(0.09, d);
      const [x, z] = step(solids, p.x, p.z, p.x + (t.x - p.x) / d * s, p.z + (t.z - p.z) / d * s);
      if (Math.hypot(x - p.x, z - p.z) < s * 0.05) break;
      p.x = x; p.z = z;
      assert(!blocked(solids, x, z) || blocked(solids, from.x, from.z), `벽 속 ${x},${z}`);
    }
  }
  return Math.hypot(to.x - p.x, to.z - p.z);
}
const reach = (name, solids, from, spots, ok, r = 0.3) => { for (const s of spots) { const d = walk(solids, from, s, ok); assert(d < r, `${name}: (${s.x.toFixed(1)}, ${s.z.toFixed(1)}) 까지 ${d.toFixed(2)} 남음`); } };

// 군청 앞: 버스에서 내려 마당 → 현관·게시판. 도로에는 못 들어간다
const hc = solidsOf('hongcheon'), hcOk = inside(HC_BOUNDS);
const door = { x: 400 + HC_DOOR.x, z: HC_DOOR.z };
assert(hcOk(door.x, door.z)); assert(HC_BOUNDS.maxZ < 19.5, '도로 앞까지만');
reach('군청 앞', hc, door, [HC_SPAWN], hcOk); reach('군청 앞', hc, HC_SPAWN, [{ x: 400, z: 6 }, { x: BOARD_POS.x, z: BOARD_POS.z + 2 }], hcOk);
// 군청 안: 모든 창구와 문
reach('군청 안', solidsOf('gunchung'), GC_SPAWN, [...DESKS.map((d) => d.front), GC_DOOR], inside(GC_BOUNDS));
for (const d of DESKS) assert(blocked(solidsOf('gunchung'), d.wx, d.wz), '책상은 막힌다');
// 5일장
const bz = solidsOf('bazaar');
reach('5일장', bz, BZ_SPAWN, [{ x: 1991, z: 33 }, { x: 2005, z: 31.7 }, ...[0, 1, 2, 3].map((i) => ({ x: 2000 - 6.4 + i * 4.3, z: -1.6 }))], inside(BZ_BOUNDS));
// 홍천 시장: 좌판이 다 차도
const gm = solidsOf('gmarket', { stalls: PLAZA.map(() => true) });
reach('홍천 시장', gm, GM_SPAWN, [{ x: 2392.6, z: 16.6 }, { x: 2407.6, z: 16.8 }, { x: 2400, z: -19 }], inside(GM_BOUNDS));
assert(!blocked(solidsOf('gmarket'), 2400 + PLAZA[0][0], PLAZA[0][1]), '빈 좌판 자리는 지나갈 수 있다');
// 내 농장: 밭 10칸을 다 가져도 밭마다 앞에 설 수 있다
const mf = solidsOf('myfarm', { fields: FIELD_SLOTS, compost: 5, mulch: 5 });
reach('내 농장', mf, MF_SPAWN, [...FIELD_SLOTS.map((v) => ({ x: v.x, z: v.z + FIELD.d / 2 + 0.3 })), MF_EXIT], inside(MF_BOUNDS));
// 두촌면: 집 10채가 다 차도 어느 집에서든 시설과 의자까지
const homes = (me) => LOTS.map((l, i) => ({ key: i === me ? 'me' : `n${i}`, ...l }));
// 가게 문 앞 자리(모형 안 좌표는 places.js·estate.js·chicken.js 의 entrance 와 같다): 농협, 터미널, 부동산, 치킨집
const shops = [[COOP_AT, 2.3, 3.6], [TERMINAL_AT, -1.1, 2.6], [ESTATE_AT, 0.2, 5.6], [CHICKEN_AT, -0.3, 4.6]].map(([o, x, z]) => ({ x: o.x + x * Math.cos(o.rot) + z * Math.sin(o.rot), z: o.z - x * Math.sin(o.rot) + z * Math.cos(o.rot) }));
// 심은 나무와 바위(실제 자리)
const pen = new Proxy(() => pen, { get: () => pen, set: () => true }); globalThis.document = { createElement: () => ({ getContext: () => pen }) };
globalThis.location = { search: '?quality=low' };
const { nature } = buildWorld(new (await import(three)).Scene()); assert(nature.length > 10);
const SPEED = 5; let slow = 0, long = 0;      // main.js 의 걷는 빠르기
LOTS.forEach((l, i) => {
  for (const k of ['spawn', 'chair', 'boxes']) assert(inWorld(l.x + HOME_SPOTS[k].x, l.z + HOME_SPOTS[k].z), `집터 ${i} ${k} 이(가) 걸을 수 있는 곳 밖`);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = l.x + sx * LOT_HALF.w, z = l.z + sz * LOT_HALF.d; assert(inWorld(x, z), `집터 ${i} 귀퉁이가 걸을 수 있는 곳 밖`); assert(Math.abs(heightAt(x, z)) < 0.05, `집터 ${i} 바닥이 기운다`); assert(!onShop(x, z), `집터 ${i} 가 가게와 겹친다`); }
  const s = solidsOf('duchon', { homes: homes(i), boxes: 12, nature }), start = { x: l.x + HOME_SPOTS.spawn.x, z: l.z + HOME_SPOTS.spawn.z };
  assert(!blocked(s, start.x, start.z), `집터 ${i} 시작 자리`);
  reach(`집터 ${i}`, s, start, shops, inWorld);
  for (const t of shops) {      // 어느 집에서든 가게까지 곧장 걸어 8.5초 안
    const sec = Math.hypot(t.x - start.x, t.z - start.z) / SPEED; assert(sec < 8.5, `집터 ${i} → 가게 ${sec.toFixed(1)}초`); slow = Math.max(slow, sec);
    let p = start, len = 0; for (const q of route(s, start, t, inWorld)) { len += Math.hypot(q.x - p.x, q.z - p.z); p = q; } long = Math.max(long, len / SPEED);
  }
  reach(`집터 ${i} 의자`, s, start, [{ x: l.x + HOME_SPOTS.chair.x, z: l.z + HOME_SPOTS.chair.z }], inWorld, 1.5);
  const chair = { x: l.x + HOME_SPOTS.chair.x, z: l.z + HOME_SPOTS.chair.z + 0.05 };                 // 의자에서 일어나 나올 수 있다
  reach(`집터 ${i} 의자에서`, s, chair, [start], inWorld);
});
// 가게와 앞마당, 집터에는 나무나 바위가 없고, 가게 바닥은 평평하다
assert(!nature.some((n) => onShop(n.x, n.z, n.r)), '가게에 나무나 바위가 있다');
assert(!nature.some((n) => LOTS.some((l) => Math.abs(n.x - l.x) < LOT_HALF.w + n.r && Math.abs(n.z - l.z) < LOT_HALF.d + n.r)), '집터에 나무나 바위가 있다');
for (let x = -40; x < 50; x++) for (let z = -20; z < 60; z++) if (onShop(x, z)) { assert(Math.abs(heightAt(x, z)) < 0.05, `가게 바닥 (${x}, ${z}) ${heightAt(x, z)}`); assert(inWorld(x, z), `가게가 걸을 수 있는 곳 밖 (${x}, ${z})`); }
// 끝까지 가면 가장자리에서 멈추고, 안에서는 그대로다
for (const [x, z] of [[90, 24], [4, -60], [-40, 80]]) { const p = keepIn(x, z); assert(Math.abs(Math.hypot(p[0] - WALK.x, p[1] - WALK.z) - WALK.r) < 1e-9); } assert.deepEqual(keepIn(1, 20), [1, 20]);
// 어르신께 인사하기 전에는 평상 둘레(GATE_R)로 돌아가도 모든 집에서 가게까지 갈 수 있다 (main.js 의 setTarget 과 같은 네모)
for (const [i, l] of LOTS.entries()) { const s = [...solidsOf('duchon', { homes: homes(i), nature }), { ...ELDER_CENTER, r: GATE_R, hw: GATE_R, hd: GATE_R, rot: 0 }]; reach(`인사 전 집터 ${i}`, s, { x: l.x + HOME_SPOTS.spawn.x, z: l.z + HOME_SPOTS.spawn.z }, shops, inWorld); }
// 나무에 똑바로 걸어가도 비켜 지나간다
const tree = [{ x: 0, z: 0, r: 0.3 }];
assert(walk(tree, { x: 0, z: 5 }, { x: 0, z: -5 }, inWorld) < 0.3); assert(walk(tree, { x: 5, z: 0.1 }, { x: -5, z: 0.1 }, inWorld) < 0.3);
// 건물 안을 누르면 그 앞에서 멈춘다. 의자·탭에 걸리는 시간도 짧다
const end = route(bz, BZ_SPAWN, { x: 1991, z: 31 }).at(-1); assert(!blocked(bz, end.x, end.z));
const t0 = performance.now(); for (let n = 0; n < 20; n++) route(solidsOf('duchon', { homes: homes(0) }), { x: -19, z: 36 }, shops[0], inWorld);
const ms = (performance.now() - t0) / 20; assert(ms < 40, `길 찾기 ${ms}ms`);
console.log(`solids ok (길 찾기 ${ms.toFixed(1)}ms, 가장 먼 가게 곧장 ${slow.toFixed(1)}초, 돌아서 ${long.toFixed(1)}초)`);
