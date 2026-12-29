// ✨ 빛 효과 8가지. 하나씩 켜고 끌 수 있다(목록·기본값·자동 규칙은 gfx-rules.js).
// 그림자·빛 입자는 장면 안에서, 나머지는 다 그린 화면 위에 한 번 더 입힌다. 입힐 것이 없으면 예전처럼 바로 그린다
import * as THREE from 'three';
import { MIST } from './gfx-rules.js';

const VERT = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const SPACE = `
uniform sampler2D tDepth; uniform mat4 invProj, camWorld; uniform vec3 camPos, sunDir; varying vec2 v;
vec3 viewPos(vec2 uv){ vec4 p = invProj * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2. - 1., 1.); return p.xyz / p.w; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float grain(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }`;

// 1) 작은 화면에 밝은 곳(rgb)과 빛줄기(a)를 뽑는다. 빛줄기는 그림자 지도를 따라가며 햇빛이 닿는 공기만 밝힌다
const GLOW = `#include <common>
#include <packing>
${SPACE}
uniform sampler2D tColor, tShadow; uniform mat4 shadowMat; uniform float time, bloom, rays; uniform vec2 px;
float lit(vec3 p){ vec4 s = shadowMat * vec4(p, 1.); s.xyz /= s.w; if (min(s.x, s.y) < 0. || max(s.x, s.y) > 1. || s.z > 1.) return 1.; return step(s.z, unpackRGBAToDepth(texture2D(tShadow, s.xy)) + .002); }
void main(){
  vec3 c = .25 * (texture2D(tColor, v + px).rgb + texture2D(tColor, v - px).rgb + texture2D(tColor, v + vec2(px.x, -px.y)).rgb + texture2D(tColor, v + vec2(-px.x, px.y)).rgb);
  c = min(c, vec3(4.)); float l = max(c.r, max(c.g, c.b));
  vec3 b = c * smoothstep(.62, 1.15, l) * bloom; float a = 0.;
  if (rays > 0.) {
    vec3 to = (camWorld * vec4(viewPos(v), 1.)).xyz - camPos; float far = length(to); vec3 rd = to / far; far = min(far, 45.);
    float sum = 0., j = grain(gl_FragCoord.xy);
    for (int i = 0; i < 12; i++) sum += lit(camPos + rd * far * (float(i) + j) / 12.);
    vec3 e = normalize(cross(sunDir, vec3(0., 1., 0.))), f = cross(sunDir, e);
    float phi = atan(dot(rd, e), dot(rd, f)), beam = noise(vec2(phi * 9., time * .12)) * .65 + noise(vec2(phi * 23. + 7., time * .2)) * .35;
    beam *= smoothstep(PI, PI - .3, abs(phi));
    a = sum / 12. * smoothstep(.32, .78, beam) * (.4 + .6 * smoothstep(-.6, .7, dot(rd, sunDir))) * (1. - exp(-far * .07)) * rays;
  }
  gl_FragColor = vec4(b, a);
}`;
// 2) 번지게 한다
const BLUR = `uniform sampler2D tMap; uniform vec2 dir; varying vec2 v;
void main(){ vec4 s = texture2D(tMap, v) * .227; s += (texture2D(tMap, v + dir * 1.385) + texture2D(tMap, v - dir * 1.385)) * .3162; s += (texture2D(tMap, v + dir * 3.231) + texture2D(tMap, v - dir * 3.231)) * .0703; gl_FragColor = s; }`;
// 3) 원래 화면에 합친다
const MIX = `${SPACE}
uniform sampler2D tColor, tGlow; uniform vec3 fogColor, sunColor; uniform vec2 px, sunScreen; uniform float time, baseY, thin, near, unit, glow, rim, mist, vignette, grade, aspect;
void main(){
  vec3 c = clamp(texture2D(tColor, v).rgb, 0., 1.);
  if (rim + mist > 0.) {
    vec3 p = viewPos(v); float z = -p.z;
    if (z < 250.) {
      if (rim > 0.) {      // 해 쪽 바로 옆이 훨씬 멀면 = 물체의 해 쪽 가장자리
        float side = -viewPos(v + sunScreen * px * clamp(unit / z, 1.5, 7.)).z;
        c += rim * smoothstep(.02, .06, (side - z) / z - .3 / z) * smoothstep(48., 20., z) * sunColor * (c * .9 + .14);
      }
      if (mist > 0.) {     // 높이 안개: 낮은 곳에 짙게 고이고 위로 갈수록 옅다. 눈에서 그 자리까지 지나온 안개를 모두 더한다
        vec3 to = (camWorld * vec4(p, 1.)).xyz - camPos; float far = length(to), from = min(near, far), up = to.y / far * thin; vec3 w = camPos + to;
        float wave = noise(w.xz * .07 + time * vec2(.05, .03)) + .5 * noise(w.xz * .19 - time * .06) + .7 * noise((camPos + to * .6).xz * .11 + time * .04) - 1.1;      // 천천히 흐르는 안개 뭉치
        float h = max(-1.5, (camPos.y - baseY) * thin - wave * .7), a = exp(-clamp(h + up * from, -1.5, 30.)), b = exp(-clamp(h + up * far, -1.5, 30.));
        float sum = abs(up) < .001 ? a * (far - from) : (a - b) / up;
        c = mix(c, fogColor, min(.88, 1. - exp(-max(0., sum) * mist)));
      }
    }
  }
  vec4 g = texture2D(tGlow, v);
  c = 1. - (1. - clamp(c, 0., 1.)) * (1. - clamp(g.rgb * glow + sunColor * g.a * .42, 0., 1.));
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0031308)), vec3(1. / 2.4)) - .055, step(.0031308, c));   // 여기부터 화면 색
  if (grade > 0.) {        // 색보정: 밝은 곳은 따뜻하게, 어두운 곳은 푸르게, 색은 조금 진하게
    vec3 o = c; c = mix(c, c * c * (3. - 2. * c), .26); float l = dot(c, vec3(.299, .587, .114));
    c = mix(vec3(l), c, 1.08) + mix(vec3(-.01, .0, .026), vec3(.022, .006, -.012), smoothstep(.15, .85, l)); c = mix(o, c, grade);
  }
  vec2 q = (v - .5) * vec2(mix(1., aspect, .35), 1.);
  c *= 1. - vignette * smoothstep(.32, .82, length(q));
  gl_FragColor = vec4(c + (grain(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

const COUNT = 240, BOX = new THREE.Vector3(34, 9, 34);
function createMotes() {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(COUNT * 3).map(() => Math.random());
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, center: { value: new THREE.Vector3() }, box: { value: BOX }, size: { value: 1 }, color: { value: new THREE.Color() } },
    vertexShader: `uniform float time, size; uniform vec3 center, box; varying float a;
void main(){ vec3 s = position, p = s * box + vec3(sin(time * .3 + s.y * 40.) * .8 + time * .25, sin(time * .4 + s.x * 50.) * .5 - time * .06, cos(time * .25 + s.z * 40.) * .8);
  vec3 lo = center - vec3(box.x * .5, .4, box.z * .5); p = lo + mod(p - lo, box); vec3 e = abs((p - lo) / box - .5) * 2.;
  vec4 m = viewMatrix * vec4(p, 1.); a = (.45 + .55 * sin(time * (1. + s.x * 2.) + s.z * 60.)) * smoothstep(1., .75, max(e.x, max(e.y, e.z))) * smoothstep(1.5, 4., -m.z);
  gl_PointSize = clamp(size * (.09 + .1 * s.y) / -m.z, 2., 40.); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform vec3 color; varying float a; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(color, max(a, 0.) * (smoothstep(1., 0., r) * .6 + smoothstep(.45, .1, r) * .5));
#include <colorspace_fragment>
}`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5;
  return pts;
}

// on: { shadow, rim, rays, bloom, fog, motes, vignette, grade } 켜짐 상태. 밖에서 바꾸면 다음 화면부터 적용된다
export function createLights({ renderer, scene, camera, sun, hemi, on }) {
  const ext = renderer.extensions, type = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const motes = createMotes(); scene.add(motes);
  const u = (o) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]));
  const shared = u({ tDepth: null, tColor: null, invProj: camera.projectionMatrixInverse, camWorld: camera.matrixWorld, camPos: new THREE.Vector3(), sunDir: new THREE.Vector3(), time: 0, px: new THREE.Vector2(), sunColor: new THREE.Color() });
  const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const glowMat = pass(GLOW, { ...shared, ...u({ tShadow: null, shadowMat: sun.shadow.matrix, bloom: 0, rays: 0 }) });
  const blurMat = pass(BLUR, u({ tMap: null, dir: new THREE.Vector2() }));
  const mixMat = pass(MIX, { ...shared, ...u({ tGlow: null, fogColor: scene.fog.color, sunScreen: new THREE.Vector2(), baseY: 0, thin: 0.2, near: 7, unit: 1, glow: 0, rim: 0, mist: 0, vignette: 0, grade: 0, aspect: 1 }) });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mixMat); quad.frustumCulled = false;
  const flat = new THREE.Scene(), eye = new THREE.Camera(); flat.add(quad);
  const none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true;
  const size = new THREE.Vector2(), dir = new THREE.Vector3();
  let full = null, small = null, time = 0;

  function fit() {
    renderer.getDrawingBufferSize(size);
    if (full && full.width === size.x && full.height === size.y) return;
    drop();
    full = new THREE.WebGLRenderTarget(size.x, size.y, { type, samples: 4, depthTexture: new THREE.DepthTexture(size.x, size.y, THREE.UnsignedIntType) });
    const w = Math.max(1, size.x >> 2), h = Math.max(1, size.y >> 2);
    small = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false }));
  }
  function drop() { if (!full) return; full.depthTexture.dispose(); full.dispose(); small.forEach((t) => t.dispose()); full = small = null; }
  function draw(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(flat, eye); }

  // at: 캐릭터 자리(입자의 기준), night: 밤인가, mist: 그곳의 높이 안개 (gfx-rules.js 의 MIST)
  function render(dt, at, night, mist = MIST) {
    time = (time + dt) % 3600;
    // 빛줄기도 그림자 지도를 쓴다. 그림자를 껐으면 지도만 만들고 땅에는 드리우지 않는다
    sun.castShadow = on.shadow || on.rays; sun.shadow.intensity = on.shadow ? 1 : 0;
    motes.visible = on.motes;
    if (on.motes) { const m = motes.material.uniforms; m.time.value = time; m.center.value.copy(at); m.color.value.set(night ? '#d6ff7a' : '#fff0b8'); m.size.value = renderer.getDrawingBufferSize(size).y / Math.tan(camera.fov * Math.PI / 360); }
    const post = on.rim || on.rays || on.bloom || on.fog || on.vignette || on.grade;
    const s0 = sun.intensity, h0 = hemi.intensity;
    if (on.shadow) { sun.intensity *= 1.35; hemi.intensity *= 0.82; }      // 그림자가 또렷하게: 햇빛은 세게, 그늘은 어둡게
    if (post) { fit(); renderer.setRenderTarget(full); } else drop();
    renderer.render(scene, camera);
    sun.intensity = s0; hemi.intensity = h0;
    if (!post) return;

    const day = THREE.MathUtils.smoothstep(s0, 0.15, 1.3), S = shared, g = glowMat.uniforms, m = mixMat.uniforms;
    S.tDepth.value = full.depthTexture; S.tColor.value = full.texture; S.time.value = time; S.px.value.set(1 / size.x, 1 / size.y);
    S.camPos.value.setFromMatrixPosition(camera.matrixWorld); S.sunColor.value.copy(sun.color);
    S.sunDir.value.copy(sun.position).sub(sun.target.position).normalize();
    const away = S.camPos.value.distanceTo(at);      // 멀리서 볼 때는 사이에 낀 안개·빛줄기를 옅게 해 뿌옇지 않게
    m.tGlow.value = none;
    if (on.bloom || on.rays) {
      g.tShadow.value = sun.shadow.map?.texture ?? none; g.bloom.value = on.bloom ? 1 : 0; g.rays.value = on.rays && sun.shadow.map ? day * Math.min(1, 16 / away) : 0;
      draw(glowMat, small[0]);
      for (const k of [1, 2.2]) for (const side of [0, 1]) {
        blurMat.uniforms.tMap.value = small[side].texture; blurMat.uniforms.dir.value.set(side ? 0 : k / small[0].width, side ? k / small[0].height : 0);
        draw(blurMat, small[1 - side]);
      }
      m.tGlow.value = small[0].texture;
    }
    dir.copy(S.sunDir.value).transformDirection(camera.matrixWorldInverse); m.sunScreen.value.set(dir.x, dir.y).normalize();
    m.baseY.value = mist.y; m.thin.value = mist.thin; m.near.value = Math.max(7, away * 0.85); m.unit.value = size.y * 0.035; m.aspect.value = size.x / size.y;
    m.glow.value = 0.55; m.rim.value = on.rim ? 0.25 + 0.75 * day : 0; m.mist.value = on.fog ? mist.power : 0; m.vignette.value = on.vignette ? 0.42 : 0; m.grade.value = on.grade ? 1 : 0;
    draw(mixMat, null);
  }
  // 불 하나를 켜기 전에 그 불이 든 셰이더를 한 장면에 하나씩 미리 만든다(한꺼번에 만들면 몇 초 멈춘다). 지금 보이는 것만 만든다.
  // 돌려주는 함수를 장면마다 부른다. true 면 다 됐다
  function warm(light) {
    const seen = new Set(), left = [], info = renderer.info;
    scene.traverseVisible((o) => { if (!o.material) return; for (const m of [o.material].flat()) { const key = `${m.uuid} ${!!o.isInstancedMesh} ${!!o.receiveShadow}`; if (!seen.has(key)) { seen.add(key); left.push(o); } } });
    return () => {
      const post = on.rim || on.rays || on.bloom || on.fog || on.vignette || on.grade, n = info.programs.length;
      if (!left.length) return info.programs.every((p) => p.isReady());
      if (post) { fit(); renderer.setRenderTarget(full); }      // 그릴 때와 같은 곳에 맞춰야 같은 셰이더가 나온다
      light.visible = true; while (left.length && info.programs.length === n) renderer.compile(left.pop(), camera, scene);
      light.visible = false; renderer.setRenderTarget(null); return false;
    };
  }
  return { render, warm };
}

// 켜고 끄는 목록. list: LIGHTS, on: 지금 켜진 것, picked: 직접 고른 값(비면 자동), onChange: 바꾼 뒤(적용·저장)
export function createLightUI(body, list, on, picked, onChange) {
  const sync = () => { for (const r of body.querySelectorAll('[data-light]')) { const v = String(on[r.dataset.light]); if (r.getAttribute('aria-checked') !== v) r.setAttribute('aria-checked', v); } };
  function render() {
    body.innerHTML = list.map((l) => `<button type="button" class="light-row" role="switch" data-light="${l.id}" aria-checked="${on[l.id]}"><span><b>${l.icon} ${l.name}</b><small>${l.note}</small></span><i aria-hidden="true"></i></button>`).join('')
      + '<div class="btns light-all"><button type="button" data-light-all="auto">기본(자동)</button><button type="button" data-light-all="1">모두 켜기</button><button type="button" data-light-all="">모두 끄기</button></div>';
  }
  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-light]'), all = e.target.closest('[data-light-all]');
    if (b) picked[b.dataset.light] = !on[b.dataset.light];
    else if (all) for (const l of list) { if (all.dataset.lightAll === 'auto') delete picked[l.id]; else picked[l.id] = !!all.dataset.lightAll; }
    else return;
    onChange(); sync();
  });
  return { render, sync };
}
