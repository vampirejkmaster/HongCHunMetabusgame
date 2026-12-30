// 군청 앞 탈것 모형 파일과 움직임: node tools/test-vehicle-model.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
const { VEHICLE_FILES } = await import('../src/hc-traffic.js');
const LONG = { car: 3.6, bus: 7.4, truck: 7.2, tiller: 5 }, AXLES = { car: 2, bus: 2, truck: 3, tiller: 2 };
for (const [kind, file] of Object.entries(VEHICLE_FILES)) {
  const b = readFileSync(file), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), node = (n) => g.nodes.find((o) => o.name === n);
  const box = (n) => { const p = g.accessors[g.meshes[n.mesh].primitives[0].attributes.POSITION], t = n.translation ?? [0, 0, 0]; return { min: p.min.map((v, i) => v + t[i]), max: p.max.map((v, i) => v + t[i]) }; };
  assert.ok(b.length < 400000, `${kind} 파일 ${b.length}B`);
  const tris = g.nodes.reduce((a, n) => a + g.meshes[n.mesh].primitives.reduce((k, p) => k + g.accessors[p.indices].count / 3, 0), 0); assert.ok(tris <= 6000, `${kind} 세모 ${tris}`);
  assert.ok(node('body'), `${kind}: 차체`);
  const axles = g.nodes.filter((n) => n.name.startsWith('axle')); assert.equal(axles.length, AXLES[kind]);
  for (const a of axles) { const lo = box(a).min[1]; assert.ok(Math.abs(lo) < 0.05, `${kind} ${a.name}: 바퀴가 땅에 닿는다(${lo})`); }      // 축의 높이가 반지름이라야 미끄러지지 않는다
  const all = g.nodes.map(box), long = Math.max(...all.map((x) => x.max[0])) - Math.min(...all.map((x) => x.min[0]));
  assert.ok(Math.abs(long - LONG[kind]) < 0.55, `${kind} 길이 ${long}: 앞차와의 간격 계산(SPECS)과 비슷해야 한다`);
  if (kind === 'bus') { const d = box(node('door')); assert.ok(d.min[0] < 0 && d.max[0] > 0 && d.min[2] > 1, '가운데 문은 내리는 자리(x 0), 오른쪽(+z)에 있다'); }
  console.log(`  ${kind}: 세모 ${tris}, ${b.length}B, ${long.toFixed(2)}m`);
}
console.log('vehicle model ok');
