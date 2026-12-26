// 장소를 떠날 때 모형·안개 그림·별·선·여러 개 모형의 메모리를 모두 돌려주는지. node tools/test-dispose.mjs
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
registerHooks({ resolve: (name, ctx, next) => (name === 'three' ? { url: three, shortCircuit: true } : next(name, ctx)) });
globalThis.location = { search: '' }; globalThis.localStorage = { getItem: () => null, setItem() {} };
const THREE = await import(three), { disposeModel } = await import('../src/gfx.js');

const gone = new Set(), watch = (name, o) => { o.addEventListener('dispose', () => gone.add(name)); return o; };
const geo = (n) => watch(n + ' 모양', new THREE.BufferGeometry()), g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
inner.add(new THREE.Mesh(geo('모형'), watch('모형 재질', new THREE.MeshStandardMaterial({ map: watch('모형 그림', new THREE.Texture()) }))));
inner.add(new THREE.Points(geo('별'), watch('별 재질', new THREE.PointsMaterial())), new THREE.LineSegments(geo('선'), watch('선 재질', new THREE.LineBasicMaterial())));
g.add(watch('여러 개', new THREE.InstancedMesh(geo('여러 개'), watch('여러 개 재질', new THREE.MeshBasicMaterial()), 2)));
const fog = new THREE.Sprite(watch('안개 재질', new THREE.SpriteMaterial({ map: watch('안개 그림', new THREE.Texture()) }))); watch('안개 모양', fog.geometry); g.add(fog);
disposeModel(g);
for (const n of ['모형 모양', '모형 재질', '모형 그림', '별 모양', '별 재질', '선 모양', '선 재질', '여러 개', '여러 개 모양', '여러 개 재질', '안개 재질', '안개 그림']) assert(gone.has(n), `${n} 이(가) 남는다`);
assert(!gone.has('안개 모양'), 'Sprite 의 모양은 모두가 같이 쓰므로 치우지 않는다');
console.log('메모리 돌려주기 시험 통과');
// 무늬 그림은 몇 번을 불러도 하나다 (장소에 갈 때마다 새로 만들면 그림자 단계에 하나씩 쌓인다)
const { tileTexture } = await import('../src/texture.js'), { woodTile } = await import('../src/texture-rules.js'), { rockNormal } = await import('../src/rock.js');
assert.equal(tileTexture(woodTile), tileTexture(woodTile)); assert.equal(rockNormal(), rockNormal()); console.log('무늬 한 번만 만들기 시험 통과');
