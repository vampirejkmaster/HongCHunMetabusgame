// 첫 화면을 살아 움직이게: 바람·안개·물결·햇살은 그림을 WebGL 로 일렁이게 하고, 농부는 관절이 있는 SVG 인형으로 그린다
export const LOOP_SEC = 12;
const START_SEC = 3.2;      // 들어오면 일하는 모습이 잠깐 보이고 곧 허리를 편다
const FPS = 30, MAX_SIDE = 1280;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;

// 시각(초) → 자세. bend 1 = 허리 숙임, 0 = 폄(음수는 뒤로 젖힘). lift = 괭이를 든 높이, sun = 햇살 세기
export function farmerPose(sec) {
  const t = ((sec % LOOP_SEC) + LOOP_SEC) % LOOP_SEC;
  const bend = 1 - smooth(5, 7, t) + smooth(10, 12, t) - 0.13 * smooth(6.6, 7.6, t) * (1 - smooth(8.6, 9.8, t));
  const stroke = Math.sin((t / 1.2) * Math.PI * 2);
  return { bend, lift: Math.max(0, stroke) * smooth(0.9, 1, bend), sun: 0.3 + 0.7 * smooth(4.5, 8, t) * (1 - smooth(9.8, 12, t)), breath: Math.sin((t / 3) * Math.PI * 2) };
}
export const RESTING = { bend: 0, lift: 0, sun: 0.6, breath: 0 };   // 움직이지 않을 때의 모습

const HIP = [398, 575], BACK = 200, LEAN = 0.8;
// 허리에서 목까지를 휘어지는 기둥으로 보고, 바로 섰을 때의 점을 숙인 자리로 옮긴다
function bendPoint([x, y], { bend, breath }) {
  const drop = 10 * clamp(bend), back = -12 * clamp(bend), h = HIP[1] - y;
  if (h <= 0) return [x + back * clamp(1 + h / 110), y + drop * clamp(1 + h / 110)];
  const a = LEAN * bend, u = Math.min(h / BACK, 1), over = Math.max(0, h - BACK), side = (x - HIP[0]) * (1 + 0.012 * breath * u);
  const along = Math.abs(a) < 1e-3 ? [0, BACK * u] : [(BACK * (1 - Math.cos(a * u))) / a, (BACK * Math.sin(a * u)) / a];
  const up = (along[1] + over * Math.cos(a)) * (1 - 0.12 * clamp(bend)) + 2.5 * breath * u, tilt = a * u * 0.45;
  return [HIP[0] + back + along[0] + over * Math.sin(a) + side * Math.cos(tilt), HIP[1] + drop - up + side * Math.sin(tilt)];
}
const pts = (list) => list.map((p) => p.map((v) => v.toFixed(1)).join()).join(' ');
const poly = (list, fill) => `<polygon points="${pts(list)}" fill="${fill}" stroke="${fill}" stroke-width="3" stroke-linejoin="round"/>`;
// 어깨 → 손: 팔꿈치 자리를 구해 각진 팔을 그린다. out = 팔꿈치가 나가는 쪽
function arm(s, h, out, light, dark) {
  const L = 78, dx = h[0] - s[0], dy = h[1] - s[1], d = Math.hypot(dx, dy) || 1, k = Math.sqrt(Math.max(0, L * L - (d * d) / 4));
  const n = [-dy / d, dx / d], e = [(s[0] + h[0]) / 2 + n[0] * k * out, (s[1] + h[1]) / 2 + n[1] * k * out];
  const at = (p, w) => [p[0] + n[0] * w, p[1] + n[1] * w];
  return `<circle cx="${h[0].toFixed(1)}" cy="${h[1].toFixed(1)}" r="17" fill="#f1c6a6"/>`
    + poly([at(s, 30), at(e, 27), at(h, 19), at(h, -19), at(e, -27), at(s, -30)], dark) + poly([at(s, 30), at(e, 27), at(h, 19), at(h, 2), at(e, 0), at(s, -2)], light);
}
export function farmerSvg(pose) {
  const { bend, lift, sun } = pose, b = clamp(bend), B = (p) => bendPoint(p, pose), W = (...l) => l.map(B), glow = (0.75 * sun).toFixed(2);
  const blade = [mix(655, 752 - 34 * lift, b), mix(668, 676 - 74 * lift, b)], grip = [mix(537, 632, b), mix(540, 578 - 26 * lift, b)];
  const dir = [blade[0] - grip[0], blade[1] - grip[1]], len = Math.hypot(...dir), end = [grip[0] - (dir[0] / len) * 60, grip[1] - (dir[1] / len) * 60];
  const left = [mix(352, 330, b), mix(520, 612, b)], neck = B([428, 352]), tilt = (LEAN * bend * 0.62 * 180) / Math.PI - 5 * (1 - b);
  return `<ellipse cx="372" cy="702" rx="118" ry="13" fill="#2a1608" opacity=".28"/>`
    + poly([...W([308, 565], [388, 580]), [383, 668], [308, 660]], '#2d5288') + poly([...W([414, 585], [490, 568]), [486, 675], [416, 675]], '#26477a')
    + poly([[308, 660], [383, 668], [381, 699], [305, 693]], '#33251c') + poly([[416, 674], [486, 674], [490, 701], [415, 702]], '#2b1f18')
    + `<g stroke-linecap="round"><path d="M${pts([end])}L${pts([blade])}" stroke="#8a5a2a" stroke-width="10"/><path d="M${pts([end])}L${pts([blade])}" stroke="#d3a25c" stroke-width="4"/></g>`
    + `<path d="M0-6L34 2L26 26L-8 16Z" transform="translate(${pts([blade])})" fill="#8f979b" stroke="#5d656a" stroke-width="3" stroke-linejoin="round"/>`
    + arm(B([486, 408]), grip, -1, '#f2a83d', '#d98724')
    + poly(W([335, 352], [480, 376], [506, 420], [492, 502], [410, 508], [306, 478], [298, 420]), '#de8d2b') + poly(W([452, 372], [480, 376], [506, 420], [492, 502], [440, 506]), '#eda13a')
    + poly(W([306, 474], [410, 504], [412, 600], [345, 590], [298, 560]), '#2b5290') + poly(W([410, 504], [492, 498], [497, 572], [470, 600], [412, 600]), '#23457c')
    + `<g fill="none" stroke="#34507f" stroke-width="10"><polyline points="${pts(W([356, 352], [340, 415], [322, 480]))}"/><polyline points="${pts(W([446, 372], [420, 435], [390, 500]))}"/></g>`
    + `<polyline points="${pts(W([484, 378], [507, 420], [494, 498], [498, 570]))}" fill="none" stroke="#ffd98a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity="${glow}"/>`
    + arm(B([322, 400]), left, 1, '#d98826', '#c97a1e')
    + `<g transform="translate(${pts([neck])}) rotate(${tilt.toFixed(2)}) translate(-428 -352)"><ellipse cx="420" cy="334" rx="92" ry="42" fill="#efc2a2"/><path d="M352 360Q420 384 492 364" fill="none" stroke="#b9752a" stroke-width="10"/>
<ellipse cx="447" cy="294" rx="168" ry="${(60 - 8 * b).toFixed(1)}" transform="rotate(9 447 294)" fill="#b27c33"/><ellipse cx="447" cy="287" rx="166" ry="${(56 - 8 * b).toFixed(1)}" transform="rotate(9 447 287)" fill="#c8923f"/>
<path d="M360 268L378 207L465 189L542 222L543 290Q450 318 360 268Z" fill="#c08a3a"/><path d="M465 189L542 222L543 290Q515 303 480 303Z" fill="#d3a04c"/><path d="M378 207L465 189L542 222L460 244Z" fill="#dbac5b"/><path d="M360 266Q450 316 543 288" fill="none" stroke="#5f3f1f" stroke-width="7"/>
<path d="M466 189L542 222L543 284M560 262Q622 296 604 326" fill="none" stroke="#fff0b8" stroke-width="7" stroke-linecap="round" opacity="${glow}"/></g>`;
}

const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D img,move;uniform vec2 size,sun;uniform vec2 fog;uniform float t,e;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=v*size;vec3 m=texture2D(move,v).rgb;
float gust=.55+.45*sin(p.x*.006-t*.8+2.*sin(t*.23));
vec2 o=vec2(m.r*6.*(sin(t*1.7-p.x*.02+p.y*.008)*gust+.3*sin(t*3.7+p.x*.08)),m.r*1.2*sin(t*2.1+p.x*.05));
o+=m.g*vec2(1.8*sin(p.y*.4+t*2.2),.9*sin(p.x*.13+t*1.5));o.x+=m.b*16.*sin(t*.16);
vec3 c=texture2D(img,(p+o)/size).rgb;
c+=m.g*vec3(1.,.95,.8)*pow(n(vec2(p.x*.16+t*.5,p.y*.5-t*.7)),6.)*(.5+.9*e);
float band=exp(-pow((p.y-fog.x)/fog.y,2.));
float mist=n(vec2(p.x*.006-t*.05,p.y*.016+t*.012))*.65+n(vec2(p.x*.015-t*.09,p.y*.034))*.35;
c=mix(c,vec3(1.,.97,.9),band*smoothstep(.38,.85,mist)*.5);
vec2 d=p-sun;float l=length(d),far=length(size)*.5;
c+=vec3(1.,.8,.42)*exp(-l/(far*.2))*(.03+.17*e);
float g=atan(d.x,d.y),r=n(vec2(g*7.+t*.05,2.))*.6+n(vec2(g*17.-t*.08,9.))*.4;
float ray=smoothstep(.42,.8,r)*exp(-l/(far*.95))*smoothstep(30.,far*.18,l)*smoothstep(-.25,.35,d.y/(l+1.))*e;
c=1.-(1.-c)*(1.-ray*vec3(.95,.76,.4));
float front=e*far*2.;c*=1.+.17*e*(1.-smoothstep(front-far*.6,front,l))*smoothstep(fog.x,fog.x+fog.y*2.,p.y)*vec3(1.15,1.,.6);
vec2 q=vec2(p.x+14.*sin(t*.4+p.y*.01),p.y+t*9.)/74.,i=floor(q);float s=h(i);vec2 w=fract(q)-.2-.6*vec2(s,h(i+7.));
c+=vec3(1.,.9,.6)*smoothstep(.034,.0,length(w))*step(.62,s)*(.5+.5*sin(t*1.3+s*40.))*e*.75*smoothstep(fog.x,fog.x+fog.y*3.,p.y);
gl_FragColor=vec4(c,1.);}`;

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// canvas 에 그림을 일렁이게 그린다. WebGL 이 안 되거나 그림을 못 받으면 onReady 를 부르지 않으므로 멈춘 그림이 그대로 보인다
export function createAlive({ canvas, onReady, onLost, onPose }) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(prog, 'a')); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = (name) => gl.getUniformLocation(prog, name), tex = [gl.createTexture(), gl.createTexture()];
  gl.uniform1i(U('img'), 0); gl.uniform1i(U('move'), 1);
  let art = null, raf = 0, last = -1, dead = false;
  const began = performance.now();
  canvas.addEventListener('webglcontextlost', () => { if (dead) return; stop(); onLost(); });
  function put(unit, image) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[unit]);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  }
  function tick() {
    raf = requestAnimationFrame(tick);
    const now = performance.now();
    if (now - last < 1000 / FPS - 4) return;
    last = now;
    const t = (now - began) / 1000 + START_SEC, pose = farmerPose(t);
    gl.uniform1f(U('t'), t); gl.uniform1f(U('e'), pose.sun); gl.drawArrays(gl.TRIANGLES, 0, 3);
    onPose(pose);
  }
  function stop() { dead = true; cancelAnimationFrame(raf); }
  return {
    // 그림이 바뀌면 새로 받고, 자리(rect: 화면 px)만 바뀌면 크기만 맞춘다
    async show(next, rect) {
      const k = Math.min(Math.min(devicePixelRatio || 1, 2), MAX_SIDE / Math.max(rect.w, rect.h));
      canvas.width = Math.round(rect.w * k); canvas.height = Math.round(rect.h * k); gl.viewport(0, 0, canvas.width, canvas.height);
      Object.assign(canvas.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px` });
      if (art === next) return;
      art = next; cancelAnimationFrame(raf);
      let got; try { got = await Promise.all([load(next.src), load(next.move)]); } catch { return; }
      if (dead || art !== next) return;       // 받는 사이 화면을 돌렸거나 떠났다
      put(0, got[0]); put(1, got[1]);
      gl.uniform2f(U('size'), next.w, next.h); gl.uniform2f(U('sun'), ...next.sun); gl.uniform2f(U('fog'), ...next.fog);
      cancelAnimationFrame(raf); last = -1; tick(); onReady(next);
    },
    stop() { stop(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
