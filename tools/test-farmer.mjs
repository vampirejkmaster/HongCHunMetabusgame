// 농부 모형 시험: 남녀 파일이 같은 뼈·동작·표정을 갖췄는지, 코드가 부르는 동작이 모두 파일에 있는지 본다
import { register } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
const { EMOTES } = await import('../src/farmer.js');

function gltf(file) {
  const b = readFileSync(new URL(`../assets/models/${file}`, import.meta.url));
  assert.equal(b.toString('latin1', 0, 4), 'glTF');
  assert.ok(b.length < 1.2e6, `${file} 1.2MB 이하`);
  return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
}
const man = gltf('farmer.glb'), woman = gltf('farmer_woman.glb');
const names = (g, k) => g[k].map((x) => x.name).sort();
const bones = (g) => g.skins[0].joints.map((i) => g.nodes[i].name).sort();
assert.deepEqual(bones(man), bones(woman), '뼈 이름이 같다');
assert.deepEqual(names(man, 'animations'), names(woman, 'animations'), '동작 이름이 같다');

const src = readFileSync(new URL('../src/farmer.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const used = new Set([...src.matchAll(/\bact\('(\w+)'/g)].map((m) => m[1]));
for (const w of ['Idle', 'Walk', 'Sit', 'SitFloor', 'SitEdge', 'Lie', 'IceFish', 'Till', 'Dig', 'BowHold', 'RodIdle', 'Reel', 'EatChicken', 'DrinkBeer']) used.add(w);
for (const e of EMOTES) used.add(e.clip);
for (const g of [man, woman]) {
  const clips = new Set(names(g, 'animations')), nodes = new Set(g.nodes.map((n) => n.name)), mats = new Set(g.materials.map((m) => m.name));
  for (const c of used) assert.ok(clips.has(c), `동작 ${c}`);
  for (const e of EMOTES) assert.ok(nodes.has('Face' + e.face), `표정 ${e.face}`);
  assert.ok(nodes.has('Waders') && nodes.has('grip.R') && mats.has('Shirt'), '방수 바지·손잡이·셔츠');
}
assert.equal(EMOTES.length, 4);
for (const e of EMOTES) assert.ok(existsSync(new URL(`../assets/images/emote-${e.id}.webp`, import.meta.url)), `단추 그림 ${e.id}`);
// 삽·쇠스랑·괭이: 모형 파일과 상점 그림이 모두 있다
const tools = gltf('tools.glb'), { SHOP } = await import('../src/farm-rules.js');
assert.deepEqual(names(tools, 'nodes'), SHOP.filter((it) => it.tool).map((it) => it.id).sort(), '상점의 도구마다 모형이 있다');
for (const n of tools.nodes) assert.ok(!n.translation && !n.rotation && !n.scale && existsSync(new URL(`../assets/images/tool-${n.name}.webp`, import.meta.url)), `도구 ${n.name}`);
console.log(`농부 시험 통과: 동작 ${man.animations.length}개, 뼈 ${bones(man).length}개`);
