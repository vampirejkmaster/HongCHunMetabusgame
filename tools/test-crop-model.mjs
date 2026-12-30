// 작물이 자라는 다섯 모습과 3D 모형 파일. node tools/test-crop-model.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
registerHooks({ resolve: (name, ctx, next) => (name === 'three' ? { url: three, shortCircuit: true } : next(name, ctx)) });
globalThis.location = { search: '?quality=mid' };
const R = await import('../src/farm-rules.js'), THREE = await import(three), { CROP_FILES, createCropView } = await import('../src/crop-model.js'), { SPRINKLER_FILE, createSprinklers } = await import('../src/sprinkler.js');

// 자라는 모습: 키는 줄지도 갑자기 뛰지도 않고, 다섯 모습이 차례로 나오며, 수확 모습은 익은 뒤에만 나온다
const p = { ...R.newPlot(), tilled: true, compost: 0, mulch: 0, crop: { id: 'corn', t0: 1000, water: 0 } }, total = R.SPROUT_SEC + R.growSecOf('corn'), seen = [];
let before = null;
for (let s = 0; s <= total + 5; s += 0.5) {
  const g = R.growthLook(p, 1000 + s), ripe = R.phaseOf(p, 1000 + s) === 'ripe';
  assert.equal(g.look === 4, ripe, `${s}초`); assert.equal(g.look === 0, s < R.SPROUT_SEC);
  if (before) { assert(g.look >= before.look && g.look <= before.look + 1); assert(g.k >= before.k - 1e-9, '키가 줄지 않는다'); if (before.look) assert(g.k - before.k < 0.01, `${s}초에 키가 갑자기 뛴다`); }
  if (g.look !== before?.look) seen.push(g.look); before = g;
}
assert.deepEqual(seen, [0, 1, 2, 3, 4]); assert.equal(before.k, 1);
assert.equal(R.STAGE_LOOK.length, 4); assert.equal(R.STAGE_LOOK[3].look, 4, '이웃 밭도 익으면 수확 모습');

const read = (file) => { const b = fs.readFileSync(new URL('../' + file, import.meta.url)), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); return { size: b.length, g, tris: (name) => { const n = g.nodes.find((o) => o.name === name); assert(n?.mesh !== undefined, `${file}: ${name} 이(가) 없다`); return g.accessors[g.meshes[n.mesh].primitives[0].indices].count / 3; } }; };
const { FIELD } = await import('../src/lots.js'), { RIDGES } = await import('../src/mulch-rules.js'), GAP = 2.1;      // GAP: farm.js SPOTS 의 옆 간격
// 가장 크게 자랐을 때(모습마다 그 끝의 키, 포기마다 1.08배, 0.4라디안까지 돌고 0.08m 까지 비켜 선다)에도 밭 안에 있고 옆 포기와 겹치지 않는다
function fits(id, g) {
  const box = (i) => { const n = g.nodes.find((o) => o.name === `${id}_${i}`), a = g.accessors[g.meshes[n.mesh].primitives[0].attributes.POSITION]; return { x: Math.max(a.max[0], -a.min[0]), z: Math.max(a.max[2], -a.min[2]), h: a.max[1] }; }, full = box(4).h;
  [[1, 0.3], [2, 0.66], [3, 1], [4, 1]].forEach(([i, k]) => {
    const b = box(i), s = k * full / b.h * 1.08, x = s * (b.x + b.z * Math.sin(0.4)) + 0.08, z = s * (b.z + b.x * Math.sin(0.4));
    assert(GAP + x < FIELD.w / 2 && Math.max(...RIDGES) + z < FIELD.d / 2 + 0.15, `${id}_${i} 이(가) 밭을 벗어난다: 옆 ${(GAP + x).toFixed(2)}, 앞뒤 ${(Math.max(...RIDGES) + z).toFixed(2)}`); assert(x * 2 < GAP, `${id}_${i} 옆 포기와 겹친다`);
  });
}
assert.deepEqual(Object.keys(CROP_FILES), Object.keys(R.CROPS), '모든 작물에 모형이 있다');
// 시금치·대파 모형은 그래픽부서가 만드는 중. 없는 동안은 farm.js 의 간단한 모양이 보인다. 파일이 생기면 저절로 함께 시험한다
const LATE = ['spinach', 'greenonion'];
for (const [id, file] of Object.entries(CROP_FILES)) {
  if (LATE.includes(id) && !fs.existsSync(new URL('../' + file, import.meta.url))) { console.log(`${id}: 모형 아직 없음`); continue; }
  const { size, g, tris } = read(file); assert(size <= 150000, `${file} ${size}`); assert.equal(g.materials.length, 1); fits(id, g);
  for (let i = 0; i < 5; i++) { const n = tris(`${id}_${i}`); assert(n > 0 && n <= 600, `${id}_${i} 세모 ${n}`); const o = g.nodes.find((q) => q.name === `${id}_${i}`); assert(!o.translation && !o.rotation && !o.scale, '여러 포기를 한 번에 그릴 때 마디의 자리는 쓰이지 않는다'); }
  for (const i of [2, 3, 4]) { const top = (n) => g.accessors[g.meshes[g.nodes.find((o) => o.name === n).mesh].primitives[0].attributes.POSITION].max[1], full = `${id}_${i}`, low = `${full}_low`; assert(tris(low) <= 190 && tris(low) < tris(full) * 0.5, `${low} 세모 ${tris(low)} / ${tris(full)}`); assert(Math.abs(top(low) / top(full) - 1) < 0.15, `${low} 의 키가 다르다: 그림자가 어긋난다`); }
  if (id !== 'corn') assert(tris(`${id}_4`) + tris(`${id}_4_low`) < 592 + 140 && tris(`${id}_4_low`) < 140, `${id}: 모습과 그림자를 합쳐 옥수수보다 가볍다`); assert(tris(`${id}_pick`) <= 260);
}
const s = read(SPRINKLER_FILE); assert(s.size <= 60000 && s.tris('base') + s.tris('head') <= 800);

// 모형을 못 받는 동안에는 옛 모양이 보이고, 비우면 옛 모양의 메모리를 돌려준다
let made = 0, gone = 0; const view = createCropView([[0, 0]], 0, () => { made++; const g = new THREE.BufferGeometry(); g.addEventListener('dispose', () => gone++); return new THREE.Mesh(g); });
view.show('potato', 1); view.show('potato', 1); assert.equal(made, 1); view.show('potato', 2); assert.deepEqual([made, gone], [2, 1]); view.show(null, -1); assert.equal(gone, 2); assert.equal(view.group.children.length, 0);

// 물방울: 꺼지면 안 보이고, 켜진 자리 둘레에만, 땅 아래로 내려가지 않게 떨어진다
globalThis.matchMedia = () => ({ matches: false });
const sp = createSprinklers(new THREE.Group(), [{ x: 0, z: 0 }, { x: 0, z: 50 }]), geo = sp.group.children.find((o) => o.isPoints).geometry, pos = geo.attributes.position;
sp.update([false, false], 1); assert.equal(sp.group.visible, false);
for (let t = 0; t < 8; t += 0.37) { sp.update([true, false], t); assert(sp.group.visible); assert(geo.drawRange.count > 0 && geo.drawRange.count < pos.count); for (let i = 0; i < geo.drawRange.count; i++) { assert(pos.getY(i) > -0.01 && pos.getY(i) < 3); assert(Math.hypot(pos.getX(i), pos.getZ(i)) < 5.2); } }
console.log('작물 모형 시험 통과');
