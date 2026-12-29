// 🧊 꽁꽁낚시 물속 장면: 얼음구멍 아래를 옆에서 본 작은 3D 장면. 잡는 장면과 같은 3D 물고기, 9경과 같은 바위 결을 쓴다. 몸짓 계산은 underwater-rules.js
// 게임 화면을 그리기 바로 전에 같은 렌더러로 화면 구석에 그려 창(#fish-water)으로 옮긴다. 그 자리는 곧 게임 화면이 덮는다
import * as THREE from 'three';
import { loadFish, fishModel } from './fish-show.js';
import { boulder, rockNormal } from './rock.js';
import { noise } from './rock-rules.js';
import { textured, groundUv } from './texture.js';
import { groundTile } from './texture-rules.js';
import { WIDE, TALL, ICE_Y, HOLE, FLOOR_Y, depthY, lengthOf, newHunter, stepHunter, SCHOOL, schoolAt } from './underwater-rules.js';

const W = 300, H = 250, FRAME = 1 / 32, FOV = 30, DIST = TALL / 2 / Math.tan(FOV * Math.PI / 360), BUBBLES = 36;
const luck = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };      // 늘 같은 자리에 흩뿌린다
const time = { value: 0 }, light = { value: 1 };

// 물 밑에 어른거리는 빛그물을 위쪽을 보는 면에 얹는다. bend: 꼭짓점을 움직이는 셰이더 조각
function wet(mat, { net = 0.5, bend = '', uniforms = {} } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: time, uLight: light, uNet: { value: net } }, uniforms);
    sh.vertexShader = `uniform float uTime; varying vec3 vWet;\n${Object.keys(uniforms).map((k) => `uniform float ${k};`).join('')}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${bend}\nvec4 wetAt = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwetAt = instanceMatrix * wetAt;\n#endif\nvWet = (modelMatrix * wetAt).xyz;`);
    sh.fragmentShader = 'uniform float uTime, uLight, uNet; varying vec3 vWet;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
vec2 wp = vWet.xz * 5. + vWet.y, wq = wp; float wc = 0.;
for (int i = 0; i < 3; i++) { float wt = uTime * (.7 - .15 * float(i)); wq = wp + vec2(cos(wt - wq.x) + sin(wt + wq.y), sin(wt - wq.y) + cos(wt + wq.x)); wc += 1. / length(vec2(sin(wq.x + wt), cos(wq.y + wt)) * 6. + .35); }
totalEmissiveRadiance += vec3(.75, 1., .92) * min(1., pow(wc * .95, 2.2)) * uNet * uLight * smoothstep(.05, .8, normal.y);`);
  };
  mat.customProgramCacheKey = () => 'wet' + bend;
  return mat;
}
// 꼬리로 갈수록 크게 휜다. 뼈 대신 셰이더로 흔든다
const SWIM = (phase) => `float back = max(0., -position.x); transformed.z += .15 * back * sqrt(back + .02) * sin(${phase} + position.x * 4.5);`;
const shine = (fragment, extra = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: time, uLight: light, ...extra }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uTime, uLight; varying vec2 q;\n${fragment}` });

function build() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, WIDE / TALL, 0.5, 14), add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };
  camera.position.z = DIST; scene.fog = new THREE.Fog('#2f8199', DIST + 0.3, DIST + 4.3);
  const sky = add(new THREE.HemisphereLight('#d8f6ff', '#2c5a52', 1.7)), sun = add(new THREE.DirectionalLight('#fff6df', 2.1), 0.6, 4, 2.2);
  // 물: 위는 밝은 옥빛, 아래로 갈수록 깊은 청록
  add(new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { uLight: light }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uLight; varying vec2 q; void main(){ vec3 c = mix(vec3(.03, .13, .17), vec3(.05, .24, .32), smoothstep(.18, .5, q.y)); c = mix(c, vec3(.22, .56, .62), smoothstep(.42, .82, q.y)); c += vec3(.12, .2, .18) * smoothstep(.34, 0., abs(q.x - .5)) * q.y; gl_FragColor = vec4(c * uLight, 1.);\n#include <colorspace_fragment>\n}' })), 0, 0, -5).renderOrder = -1;
  // 바닥: 자갈 섞인 모래펄과 바위
  const floor = new THREE.PlaneGeometry(8, 8, 40, 32).rotateX(-Math.PI / 2), fp = floor.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setY(i, 0.26 * (noise(fp.getX(i) * 0.9 + 5, fp.getZ(i) * 0.9 + 5, 2) - 0.5) + 0.05 * noise(fp.getX(i) * 5, fp.getZ(i) * 5, 7));
  floor.computeVertexNormals(); add(new THREE.Mesh(groundUv(floor, 1.1), wet(textured(new THREE.MeshStandardMaterial({ color: '#8f8a6c', roughness: 1 }), groundTile), { net: 0.42 })), 0, FLOOR_Y, -2);
  const stone = () => wet(new THREE.MeshStandardMaterial({ color: '#7d8a83', vertexColors: true, roughness: 0.95, normalMap: rockNormal() }), { net: 0.45 }), big = boulder(3), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const rocks = new THREE.InstancedMesh(big, stone(), 7), pebbles = new THREE.InstancedMesh(boulder(1), stone(), 46), color = new THREE.Color();
  [[-1.32, 0.02, -0.5, 0.36], [-0.95, -0.03, -0.95, 0.24], [1.25, 0.02, -0.75, 0.42], [1.7, 0.1, -1.7, 0.6], [-2.1, 0.12, -2.1, 0.72], [0.45, 0, -2.5, 0.42], [0.86, -0.04, -0.3, 0.13]].forEach(([x, y, z, r], i) => { rocks.setMatrixAt(i, m.compose(new THREE.Vector3(x, FLOOR_Y + y, z), q.setFromEuler(e.set(i, i * 2.1, 0)), new THREE.Vector3(r, r * 0.68, r * 0.85))); });
  for (let i = 0; i < 46; i++) { const u = luck(i, 1), v = luck(i, 2), r = 0.02 + 0.055 * luck(i, 3) ** 2; pebbles.setMatrixAt(i, m.compose(new THREE.Vector3((u - 0.5) * 4.4, FLOOR_Y + 0.02, 0.5 - v * 3), q.setFromEuler(e.set(i, i, i)), new THREE.Vector3(r * 1.3, r * 0.7, r))); pebbles.setColorAt(i, color.set(['#c9c2a6', '#a9a08a', '#8d9690', '#b7a98c'][i % 4])); }
  add(rocks); add(pebbles); rocks.frustumCulled = pebbles.frustumCulled = false;
  // 물풀: 밑동은 박혀 있고 끝이 일렁인다
  const blade = new THREE.PlaneGeometry(0.07, 1, 1, 6).translate(0, 0.5, 0), bp = blade.attributes.position; for (let i = 0; i < bp.count; i++) bp.setX(i, bp.getX(i) * (1 - 0.85 * bp.getY(i) ** 2));
  const weeds = new THREE.InstancedMesh(blade, wet(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide }), { net: 0.2, bend: 'float wy = position.y * position.y, wo = instanceMatrix[3].x * 3. + instanceMatrix[3].z; transformed.x += wy * (.22 * sin(uTime * 1.1 + wo) + .12 * sin(wo * 7.)); transformed.z += wy * .16 * cos(uTime * .9 + wo * 2.);' }), 34);
  for (let i = 0; i < 34; i++) { const [cx, cz] = [[-1.12, -0.3], [1.42, -0.35], [-0.55, -1.9], [1.0, -1.6], [-1.9, -1.3]][i % 5], a = i * 2.4, r = 0.03 + 0.14 * ((i * 0.37) % 1), k = 0.34 + 0.34 * ((i * 0.618) % 1); weeds.setMatrixAt(i, m.compose(new THREE.Vector3(cx + Math.cos(a) * r, FLOOR_Y - 0.03, cz + Math.sin(a) * r), q.setFromEuler(e.set(0, a, 0)), new THREE.Vector3(1, k, 1))); weeds.setColorAt(i, color.set(['#5c8f4a', '#477a43', '#7aa352'][i % 3])); }
  weeds.frustumCulled = false; add(weeds);
  // 얼음: 앞을 잘라 두께가 보인다. 밑면은 울퉁불퉁하고 위에는 눈이 쌓였다
  const pale = new THREE.Color('#e4f8fb'), iceMat = new THREE.MeshStandardMaterial({ color: '#d4eef5', emissive: '#ffffff', emissiveIntensity: 0.4, roughness: 0.25, flatShading: true, vertexColors: true }), snowMat = new THREE.MeshStandardMaterial({ color: '#f7fbff', emissive: '#dcecf5', emissiveIntensity: 0.35, roughness: 1 });
  iceMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;'); };
  const slab = (x0, x1, z0, z1) => {
    const g = new THREE.BoxGeometry(x1 - x0, 0.2, z1 - z0, Math.ceil((x1 - x0) * 6), 1, Math.ceil((z1 - z0) * 5)).translate((x0 + x1) / 2, 0.1, (z0 + z1) / 2), p = g.attributes.position, tint = [], n = (i, f, k) => noise(p.getX(i) * f + 11, p.getZ(i) * f + 11, k);
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < 0.05) p.setY(i, -0.13 * n(i, 2.6, 4));
      // 구멍 가까이와 얇은 곳은 빛이 비쳐 밝고, 두꺼운 곳은 깊은 푸른색
      const c = Math.min(1, 0.15 + 0.9 * n(i, 2.6, 4) ** 1.5 + 0.5 * n(i, 7, 6) - 0.25 + 0.9 * Math.exp(-Math.hypot(p.getX(i), p.getZ(i) + 0.2) * 1.6)); color.set('#3d8ca6').lerp(pale, Math.max(0, c)); tint.push(color.r, color.g, color.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    g.computeVertexNormals(); add(new THREE.Mesh(g, iceMat), 0, ICE_Y); add(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.2, z1 - z0), snowMat), (x0 + x1) / 2, ICE_Y + 0.27, (z0 + z1) / 2);
  };
  slab(-3.2, -HOLE, -4, 0.05); slab(HOLE, 3.2, -4, 0.05); slab(-HOLE, HOLE, -4, -0.5);
  // 구멍으로 드는 빛: 뒤에 넓은 빛기둥, 앞에 옅은 것 하나 더
  const ray = (z, power) => add(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), shine(`uniform float power; void main(){ float d = 1. - q.y, x = (q.x - .5) * 3.2 / mix(.24, 1.15, d); float s = .62 + .2 * sin(x * 9. + uTime * .5) + .18 * sin(x * 21. - uTime * .8); gl_FragColor = vec4(vec3(.72, 1., .96) * smoothstep(1., .25, abs(x)) * s * pow(1. - d, 1.3) * power * uLight, 1.); }`, { power: { value: power } })), 0, ICE_Y - 1.18, z);
  ray(-0.45, 0.4); ray(0.12, 0.13);
  // 떠다니는 티끌과 물방울
  const dust = new THREE.BufferGeometry(); dust.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 70 }, (_, i) => [(luck(i, 4) - 0.5) * 3.6, FLOOR_Y + luck(i, 5) * 1.9, 0.5 - luck(i, 6) * 2.4]).flat(), 3));
  const motes = add(new THREE.Points(dust, new THREE.PointsMaterial({ color: '#d8fff4', size: 0.014, transparent: true, opacity: 0.45, depthWrite: false })));
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhongMaterial({ color: '#bfeaf2', emissive: '#4d98a8', specular: '#ffffff', shininess: 90, transparent: true, opacity: 0.5, depthWrite: false }), BUBBLES); bubbles.frustumCulled = false; add(bubbles);
  // 찌, 줄, 바늘과 미끼
  const gloss = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3 }), float = new THREE.Group();
  float.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 12).scale(1, 1.25, 1), gloss('#f3efe2')), new THREE.Mesh(new THREE.SphereGeometry(0.0725, 18, 8, 0, 7, 0, 1.35).scale(1, 1.25, 1), gloss('#e0402f'))); add(float);
  const thread = () => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 5), new THREE.MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: 0.85 })); return add(l); };
  const hook = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#dfe6ea', roughness: 0.3, emissive: '#7f8c92', emissiveIntensity: 0.4 }), bait = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.05, 4, 8).rotateZ(0.7).translate(0.01, -0.045, 0), gloss('#f0926a'));
  hook.add(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 14, 4.2).rotateZ(-2.9).translate(0, -0.04, 0), steel), new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), steel), bait); add(hook);
  const glow = add(new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.2), shine('void main(){ float r = length((q - .5) * 2.); gl_FragColor = vec4(vec3(1., .78, .25) * pow(max(0., 1. - r), 2.) * (.55 + .15 * sin(uTime * 4.)), 1.); }')));
  return { scene, camera, sky, sun, motes, bubbles, float, upper: thread(), lower: thread(), hook, bait, glow, iceMat, snowMat, fish: new Map(), school: null };
}

// getLight(): 바깥의 밝기 0~1
export function createUnderwater(canvas, renderer, getLight = () => 1) {
  const ctx = canvas.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1); canvas.width = W * dpr; canvas.height = H * dpr;
  let S = null, h = newHunter(), t = 0, wait = 0, size = 0.95, next = 0, breath = 0, last = '';
  const wag = { value: 0 }, bub = Array.from({ length: BUBBLES }, () => ({ x: 0, y: 9, z: 0, r: 0 })), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  // 헤엄치는 고기 한 마리. 모형을 아직 못 받았으면 무지개송어로, 그것도 없으면 없이 간다
  function hunterMesh(id) {
    const src = fishModel(id); if (!src) return id === 'trout' ? null : hunterMesh('trout');
    if (!S.fish.has(id)) { const f = new THREE.Mesh(src.geometry, wet(src.material.clone(), { net: 0.35, bend: SWIM('uWag'), uniforms: { uWag: wag } })); f.frustumCulled = false; f.rotation.order = 'YXZ'; S.fish.set(id, f); S.scene.add(f); }
    return S.fish.get(id);
  }
  function bubble(x, y, r) { Object.assign(bub[next++ % BUBBLES], { x, y, z: (Math.random() - 0.5) * 0.3, r }); }
  const string = (l, x0, y0, x1, y1) => { p.set(x1 - x0, y1 - y0, 0); const d = p.length(); l.visible = d > 0.01; l.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); l.quaternion.setFromUnitVectors(up, p.normalize()); l.scale.set(1, d, 1); };

  function pose(v, dt) {
    t = (t + dt) % 3600; time.value = t; light.value = 0.4 + 0.6 * getLight();
    S.sky.intensity = 1.7 * light.value; S.sun.intensity = 2.1 * light.value; S.iceMat.emissiveIntensity = 0.4 * light.value; S.snowMat.emissiveIntensity = 0.35 * light.value; S.scene.fog.color.set('#2f8199').multiplyScalar(light.value);
    stepHunter(h, v, dt, t); wag.value = h.wag; size += (lengthOf(v.state === 'wait' ? 0 : v.cm) - size) * Math.min(1, dt * 3);
    const shown = hunterMesh(v.state === 'wait' ? 'trout' : v.fishId ?? 'trout'), gold = v.fishId === 'goldginseng' && v.state !== 'wait';
    for (const f of S.fish.values()) f.visible = f === shown;
    if (shown) { shown.position.set(h.x, h.y, 0); shown.rotation.set(h.sway, h.yaw, h.pitch); shown.rotation.order = 'YZX'; shown.scale.setScalar(size); }
    S.glow.visible = gold; if (gold) S.glow.position.set(h.x - Math.cos(h.yaw) * size * 0.45, h.y, -0.2);
    if (!S.school && fishModel('trout')) { const src = fishModel('trout'); S.school = new THREE.InstancedMesh(src.geometry, wet(src.material.clone(), { net: 0.2, bend: SWIM('uTime * 6. + instanceMatrix[3].z * 9.') }), SCHOOL); S.school.frustumCulled = false; S.scene.add(S.school); }
    if (S.school) { for (let i = 0; i < SCHOOL; i++) { const f = schoolAt(i, t); S.school.setMatrixAt(i, m.compose(p.set(f.x, f.y, f.z), q.setFromEuler(e.set(0, f.yaw, 0)), s.setScalar(f.size))); } S.school.instanceMatrix.needsUpdate = true; }
    S.motes.position.set(0.06 * Math.sin(t * 0.3), 0.05 * Math.sin(t * 0.23), 0);
    if ((breath -= dt) < 0) { breath = v.state === 'fight' && v.surge ? 0.05 : 0.45 + Math.random() * 0.5; if (v.state === 'fight') bubble(h.x + (Math.random() - 0.5) * 0.3, h.y, 0.012 + Math.random() * 0.024); else bubble((Math.random() - 0.5) * 2.4, FLOOR_Y + 0.05, 0.01 + Math.random() * 0.018); }
    bub.forEach((b, i) => { b.y += (0.3 + b.r * 6) * dt; b.x += Math.sin(t * 3 + i) * 0.03 * dt; const r = b.y < ICE_Y - 0.06 || (Math.abs(b.x) < HOLE && b.y < ICE_Y + 0.15) ? b.r : 0; S.bubbles.setMatrixAt(i, m.compose(p.set(b.x, b.y, b.z), q.identity(), s.setScalar(r))); }); S.bubbles.instanceMatrix.needsUpdate = true;
    S.float.position.set(h.hook.x * 0.35, h.float, 0); S.float.rotation.z = -h.hook.x * 0.5; S.hook.position.set(h.hook.x, h.hook.y, 0); S.bait.visible = v.state === 'wait'; S.hook.visible = v.state !== 'fight';
    string(S.upper, 0, 1.4, S.float.position.x, h.float); string(S.lower, S.float.position.x, h.float, h.hook.x, h.hook.y);
  }
  function draw(v) {
    const w = window.innerWidth, high = window.innerHeight, k = Math.min(1, w / W, high / H), el = renderer.domElement, pr = renderer.getPixelRatio();
    renderer.setRenderTarget(null); renderer.setViewport(0, 0, W * k, H * k); renderer.setScissor(0, 0, W * k, H * k); renderer.setScissorTest(true);
    renderer.render(S.scene, S.camera);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, high); renderer.setScissor(0, 0, w, high);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.drawImage(el, 0, el.height - H * k * pr, W * k * pr, H * k * pr, 0, 0, W, H);
    // 깊이 눈금
    const at = (d) => H / 2 - depthY(d) * 100; ctx.shadowColor = 'rgba(8, 40, 52, .8)'; ctx.shadowBlur = 3; ctx.fillStyle = '#fff'; ctx.font = '700 10px sans-serif'; ctx.textAlign = 'right';
    for (const d of [0, 50, 100]) { ctx.fillRect(W - 26, at(d), 12, 1.5); ctx.fillText(String(d), W - 30, at(d) + 4); }
    ctx.fillRect(W - 21, at(0), 2, at(100) - at(0)); ctx.fillStyle = '#f6d860'; ctx.beginPath(); ctx.arc(W - 20, at(v.depth), 4.5, 0, 7); ctx.fill();
    if (v.fishId === 'goldginseng' && v.state !== 'wait') { ctx.fillStyle = '#ffe27a'; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('✨ 황금인삼송어!', 10, H - 10); }
    ctx.shadowBlur = 0;
  }
  return {
    // 꽁꽁낚시터에 들어올 때 미리 준비해, 찌를 내릴 때 멈칫하지 않게 한다
    load() { loadFish('trout'); loadFish('ginseng'); if (!S) { S = build(); renderer.compile(S.scene, S.camera); } },
    update(v, dt) {
      canvas.classList.toggle('hidden', !v.on); if (!v.on) { last = ''; return; }
      if (!S) this.load();
      if (v.state !== last) { if (v.state === 'wait') h = newHunter(); if (v.state === 'fight') for (let i = 0; i < 16; i++) bubble(h.x + (Math.random() - 0.5) * 0.5, h.y + (Math.random() - 0.5) * 0.35, 0.015 + Math.random() * 0.03); last = v.state; wait = FRAME; }
      if ((wait += dt) < FRAME) return;      // 1초에 30장 남짓이면 충분하다
      pose(v, Math.min(wait, 0.05)); draw(v); wait = 0;
    },
  };
}
