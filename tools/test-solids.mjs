// 건물·책상·좌판을 못 뚫고, 그래도 가야 할 곳은 모두 걸어서 갈 수 있는지: node tools/test-solids.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
const { solidsOf, blocked, step, route, PLAZA } = await import('../src/solids.js');
const { LOTS, HOME_SPOTS, FIELD } = await import('../src/lots.js');
const { DESKS, GC_SPAWN, GC_DOOR, GC_BOUNDS } = await import('../src/gunchung.js');
const { HC_SPAWN, HC_BOUNDS, BOARD_POS } = await import('../src/hongcheon.js');
const { HC_DOOR } = await import('../src/hc-traffic.js');
const { MF_SPAWN, MF_EXIT, MF_BOUNDS, FIELD_SLOTS } = await import('../src/myfarm.js');
const { BZ_SPAWN, BZ_BOUNDS } = await import('../src/bazaar.js');
const { GM_SPAWN, GM_BOUNDS } = await import('../src/gmarket.js');
const { WALK_RADIUS } = await import('../src/world.js');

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
const shops = [{ x: 27 - 3.6, z: 14 + 2.3 }, { x: 27 - 2.6, z: 23 - 1.1 }, { x: 27 - 5.6, z: 33.2 }, { x: 22 - 4.6, z: 3.2 - 0.3 }];
const inWorld = (x, z) => Math.hypot(x, z) <= WALK_RADIUS;
LOTS.forEach((l, i) => {
  for (const k of ['spawn', 'chair', 'boxes']) assert(inWorld(l.x + HOME_SPOTS[k].x, l.z + HOME_SPOTS[k].z), `집터 ${i} ${k} 이(가) 걸을 수 있는 곳 밖`);
  const s = solidsOf('duchon', { homes: homes(i), boxes: 12 }), start = { x: l.x + HOME_SPOTS.spawn.x, z: l.z + HOME_SPOTS.spawn.z };
  assert(!blocked(s, start.x, start.z), `집터 ${i} 시작 자리`);
  reach(`집터 ${i}`, s, start, shops, inWorld);
  reach(`집터 ${i} 의자`, s, start, [{ x: l.x + HOME_SPOTS.chair.x, z: l.z + HOME_SPOTS.chair.z }], inWorld, 1.5);
  const chair = { x: l.x + HOME_SPOTS.chair.x, z: l.z + HOME_SPOTS.chair.z + 0.05 };                 // 의자에서 일어나 나올 수 있다
  reach(`집터 ${i} 의자에서`, s, chair, [start], inWorld);
});
// 학교 문 앞에는 바위나 나무가 없다 (실제로 심은 자리로 본다)
const pen = new Proxy(() => pen, { get: () => pen, set: () => true }); globalThis.document = { createElement: () => ({ getContext: () => pen }) };
globalThis.location = { search: '?quality=low' };
const { nature } = (await import('../src/world.js')).buildWorld(new (await import(three)).Scene());
assert(!nature.some((n) => Math.abs(n.x + 5) < 5 && Math.abs(n.z - 11.3) < 1.7), '학교 건물 속에 나무나 바위가 없다');
assert(nature.length > 20);
for (const o of nature) { const c = Math.cos(0.15), s = Math.sin(0.15), dx = o.x + 5, dz = o.z - 11.3, side = dx * c - dz * s, front = dx * s + dz * c; assert(Math.abs(side) > 5 || front < 1.7 - o.r || front > 8, `학교 문 앞을 막음 (${o.x.toFixed(1)}, ${o.z.toFixed(1)})`); }
// 나무에 똑바로 걸어가도 비켜 지나간다
const tree = [{ x: 0, z: 0, r: 0.3 }];
assert(walk(tree, { x: 0, z: 5 }, { x: 0, z: -5 }, inWorld) < 0.3); assert(walk(tree, { x: 5, z: 0.1 }, { x: -5, z: 0.1 }, inWorld) < 0.3);
// 건물 안을 누르면 그 앞에서 멈춘다. 의자·탭에 걸리는 시간도 짧다
const end = route(bz, BZ_SPAWN, { x: 1991, z: 31 }).at(-1); assert(!blocked(bz, end.x, end.z));
const t0 = performance.now(); for (let n = 0; n < 20; n++) route(solidsOf('duchon', { homes: homes(0) }), { x: -26, z: 38 }, shops[0], inWorld);
const ms = (performance.now() - t0) / 20; assert(ms < 40, `길 찾기 ${ms}ms`);
console.log(`solids ok (길 찾기 ${ms.toFixed(1)}ms)`);
