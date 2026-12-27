// 9경 한 곳을 공개본(origin/main)과 지금 작업본으로 번갈아 띄워 같은 장면을 찍고 속도를 잰다. 저장소 맨 위 폴더에서 실행한다
// node .claude/skills/3d-mapping/compare.mjs <구역 id> <저장 폴더> [--quality high] [--cam "x,y,z:x,y,z"]... [--cpu] [--new-only]
//   구역 id 를 home 으로 적으면 두촌면의 내 집을 찍는다. 이때는 --cam 이 꼭 있어야 하고, 좌표는 집 가운데·집 앞 땅이 기준이다
//   school, coop, terminal, chicken, office(군청), estate(부동산), bzoffice(5일장 거래소), gmoffice(시장 거래소)를 적으면 그 건물을 찍는다. --cam 은 건물 안 좌표(앞이 +z)
//   river-down, river-mid, river-up(강 낚시터), bazaar(5일장), gmarket(홍천 시장)은 그곳에 들어가서 찍는다. --cam 은 마당 안 좌표
//   --cam 보는 자리:바라볼 곳 (구역 안 좌표). 명소에 서 있는 장면과 물가 장면은 저절로 찍는다
//   --hour 21 게임 시각을 정한다 · --season winter 게임 계절을 정한다(spring, summer, autumn, winter)
//   --weather fog 날씨를 정한다(clear, cloud, fog, rain, snow). 9경은 날씨가 늘 같아 바뀌지 않는다
//   --cpu 그래픽카드를 쓰지 않고 천천히 그린다. 속도는 재지 않는다 · --new-only 작업본만 찍는다
// 결과: <저장 폴더>/<구역>-비교.png (위 줄 공개본, 아래 줄 작업본)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { spawn, execFileSync } from 'node:child_process';

const [zone, out, ...rest] = process.argv.slice(2), opt = (k) => rest.flatMap((v, i) => (v === k ? [rest[i + 1]] : []));
if (!zone || !out) { console.error('사용: compare.mjs <구역 id> <저장 폴더> [--quality high] [--cam "x,y,z:x,y,z"]'); process.exit(1); }
const quality = opt('--quality')[0] ?? 'high', cams = opt('--cam').map((c) => c.split(':').map((p) => p.split(',').map(Number))), W = 412, H = 760;
const cpu = rest.includes('--cpu'), newOnly = rest.includes('--new-only'), slow = cpu ? 2.5 : 1;      // CPU 로 그리면 한 장이 오래 걸려 더 기다린다
if (cams.some((c) => c.length !== 2 || c.flat().length !== 6 || c.flat().some(Number.isNaN))) { console.error('--cam 은 "x,y,z:x,y,z" 로 적는다'); process.exit(1); }
const chromePath = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/opt/pw-browsers/chromium'].find((p) => p && fs.existsSync(p));
if (!chromePath) { console.error('크롬을 찾지 못했다. CHROME 환경 변수에 경로를 적는다'); process.exit(1); }
const hour = opt('--hour')[0], season = opt('--season')[0], sky = opt('--weather')[0];
const TOWN = { school: [-5, 11.3, 0.15], coop: [27, 14, -Math.PI / 2], terminal: [27, 23, -Math.PI / 2], chicken: [22, 3.2, -Math.PI / 2], office: [400, -6, 0], estate: [27, 33, -Math.PI / 2] }, YARD = { 'river-down': [1200, "enterFishArea('down')"], 'river-mid': [1200, "enterFishArea('mid')"], 'river-up': [1200, "enterFishArea('up')"], bazaar: [2000, 'enterBazaar()'], gmarket: [2400, 'enterGMarket()'], bzoffice: [1991, 'enterBazaar()', 31], gmoffice: [2391, 'enterGMarket()', 34.5] }, yard = YARD[zone], town = yard ? [yard[0], yard[2] ?? 0, 0] : TOWN[zone];      // places.js, solids.js, hongcheon.js 의 자리
const home = zone === 'home' || !!town, AT = town ? `{x:${town[0]},y:__game.player.root.position.y,z:${town[1]}}` : home ? "{...__game.homes.spot('house'),y:__game.player.root.position.y}" : `{...__game.NINE.${zone}.zone.at,y:0}`;
if (home && !cams.length) { console.error('건물은 --cam 이 필요하다'); process.exit(1); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };

// 공개본의 코드만 임시 폴더에 꺼내 둔다 (그림·음악은 작업본 것을 같이 쓴다)
// 폴더는 늘 새로 만들고, 끝나면 이번에 만든 것만 지운다
let base = null;
function unpack() { base = fs.mkdtempSync(path.join(path.resolve(out), 'origin-main-')); execFileSync('git', ['archive', '-o', path.join(base, 'a.tar'), 'origin/main', 'index.html', 'style.css', 'src', 'vendor']); execFileSync('tar', ['-xf', 'a.tar'], { cwd: base }); }
let side = 'new', chrome = null, prof = null;
const server = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html', body;
  try { body = fs.readFileSync(path.join(side === 'old' && /\.(js|css|html)$/.test(f) ? base : process.cwd(), f)); } catch { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream', 'Cache-Control': 'max-age=600' }); r.end(body);
});
// 빈 번호를 그때그때 받아 쓴다. 남아 있는 다른 크롬이나 서버에 잘못 붙지 않게
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const PORT = server.address().port;

async function open() {
  prof = path.resolve(out, `profile-${Date.now()}`);
  chrome = spawn(chromePath, ['--headless=new', '--hide-scrollbars', '--mute-audio', ...(cpu ? ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []), '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
  let tab; for (let i = 0; i < 60 && !tab; i++) { await wait(250); try { const debug = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); tab = (await (await fetch(`http://127.0.0.1:${debug}/json`)).json()).find((t) => t.type === 'page'); } catch { /* 아직 켜지는 중 */ } }
  if (!tab) throw new Error('크롬이 켜지지 않았다');
  const ws = new WebSocket(tab.webSocketDebuggerUrl), calls = new Map(), errors = []; let n = 0; await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) calls.get(d.id)(d.result ?? {}); else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 600)); };
  const cmd = (method, params = {}) => new Promise((r) => { calls.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const ev = async (expression) => { const r = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? '화면 안 오류'); return r.result?.value; };
  const size = (width, height) => cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await cmd('Page.enable'); await cmd('Runtime.enable'); await size(W, H);
  return { cmd, ev, errors, size, shot: async () => (await cmd('Page.captureScreenshot')).data };
}
async function close() {
  if (!chrome) return; const gone = new Promise((r) => chrome.once('exit', r)); chrome.kill(); await Promise.race([gone, wait(3000)]); chrome = null; await wait(500);
  try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 8, retryDelay: 300 }); } catch { console.log('지우지 못한 임시 폴더:', prof); }
}
const FPS = 'new Promise((r)=>{let n=0,max=0,last=performance.now();const t=last,f=(x)=>{n++;max=Math.max(max,x-last);last=x;performance.now()-t>1500?r([Math.round(n/1.5),Math.round(max)]):requestAnimationFrame(f)};requestAnimationFrame(f)})';

async function run(which) {
  side = which; const b = await open(), pics = [], w = `__game.NINE.${zone}.walk`;
  const load = async () => { await b.cmd('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html?mp=ws://localhost:9&quality=${quality}` }); await wait(800); for (let i = 0; i < 60 && !(await b.ev('!!window.__game')); i++) await wait(400); await wait(600); };
  if (hour !== undefined || season) {      // 그 게임 시각과 계절이 되도록 화면 안의 시계만 옮긴다 (계절은 1주마다 바뀌고, 1주는 게임 날짜로 딱 떨어진다)
    const load = (f) => import(pathToFileURL(path.resolve(f)).href), { gameHourNow, GAME_HOUR_MS } = await load('src/game-time.js'), { gameSeason, WEEK_MS, SEASON_ORDER } = await load('src/game-season.js');
    if (season && !SEASON_ORDER.includes(season)) throw new Error(`없는 계절: ${season}`);
    let shift = hour === undefined ? 0 : Math.round((hour - gameHourNow()) * GAME_HOUR_MS); while (season && gameSeason(Date.now() + shift) !== season) shift += WEEK_MS;
    await b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `{const now=Date.now;Date.now=()=>now()+${shift}}` });
  }
  if (sky) {      // 날씨 서비스의 답을 정한 날씨로 바꿔치기한다
    const code = { clear: 0, cloud: 3, fog: 45, rain: 61, snow: 73 }[sky]; if (code === undefined) throw new Error(`없는 날씨: ${sky}`);
    await b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `{const real=window.fetch;window.fetch=(u,o)=>String(u).includes('open-meteo')?Promise.resolve(new Response('{"current":{"temperature_2m":8,"weather_code":${code},"is_day":1}}')):real(u,o)}` });
  }
  await load(); await b.ev("localStorage.setItem('hc.introSeen.v2','1');__game.save.write({residence:{region:'seoseok'},region:'seoseok'});__game.save.write=()=>{};0"); await load();
  await b.ev("document.querySelector('#intro-go')?.dispatchEvent(new MouseEvent('click',{bubbles:true}));0"); await wait(1200);
  if (!home && !(await b.ev(`!!__game.NINE.${zone}`))) throw new Error(`없는 구역: ${zone}`);
  await b.ev("document.querySelectorAll('.overlay').forEach((e)=>e.classList.add('hidden'));0");
  const enter = home && !yard ? 0 : await b.ev(`(()=>{const t=performance.now();__game.${yard ? yard[1] : `enterNine('${zone}')`};return Math.round(performance.now()-t)})()`); await wait(800);
  // 걷기를 빨리 감아 명소마다 서 있는 장면 가운데와 물가에서 멈춘다
  for (let k = 1; k < 9 && !home; k++) {
    const at = await b.ev(`(()=>{const w=${w};w.hold(false);for(let i=0;i<9000&&!w.waiting&&!(w.stood?.i>=${k}&&w.stood.t>2.5);i++)w.update(.05);w.hold(true);return w.waiting?'물가':w.stood?w.stood.i:'끝'})()`);
    await wait(1300 * slow); pics.push(await b.shot()); if (typeof at !== 'number') break; k = at;
  }
  if (town && !yard) await b.ev(`(()=>{const p=__game.player.root.position;p.x=${town[0] + Math.sin(town[2]) * 11};p.z=${town[1] + Math.cos(town[2]) * 11}})()`);      // 사람을 건물 앞에 세운다
  await wait(700); const speed = cpu ? [] : [await b.ev(FPS), await b.ev(FPS)];
  const turn = ([x, y, z]) => { const [c, s] = town ? [Math.cos(town[2]), Math.sin(town[2])] : [1, 0]; return [x * c + z * s, y, z * c - x * s]; };
  for (const [eye, to] of cams.map((c) => c.map(turn))) {
    await b.ev(`(()=>{const V=__game.player.root.position.constructor,at=${AT};__game.scene.onBeforeRender=(r,s,c)=>{if(!c.isPerspectiveCamera)return;c.position.set(at.x+${eye[0]},at.y+${eye[1]},at.z+${eye[2]});c.lookAt(new V(at.x+${to[0]},at.y+${to[1]},at.z+${to[2]}));c.updateMatrixWorld()}})()`); await wait(500 * slow); pics.push(await b.shot());
  }
  const errors = b.errors.filter((e) => !/WebSocket|ERR_CONNECTION/.test(e)); await close();
  console.log(`${which === 'old' ? '공개본' : '작업본'}: 들어가기 ${enter}ms, 속도 ${speed.map(([f, m]) => `${f}장(최장 ${m}ms)`).join(' / ') || '재지 않음'}, 오류 ${errors.length}`); errors.slice(0, 5).forEach((e) => console.log('  ', e));
  return { pics, fps: Math.max(...speed.map((s) => s[0])) };
}

async function finish(code) { await close(); if (base) fs.rmSync(base, { recursive: true, force: true }); server.close(); process.exit(code); }
setTimeout(() => { console.error('중단: 3분이 지나도 끝나지 않았다 (화면이 멈췄거나 PC가 바쁘다)'); finish(1); }, 180000);
let code = 0;
try {
  fs.mkdirSync(out, { recursive: true }); unpack(); const file = path.join(out, `${zone}-비교.png`); fs.rmSync(file, { force: true });      // 옛 사진을 새 사진으로 착각하지 않게
  const a = newOnly ? { pics: [], fps: 0 } : await run('old'), z = await run('new'), n = Math.max(a.pics.length, z.pics.length), b = await open();
  await b.size(n * 300, newOnly ? 554 : 1108); const tree = await b.cmd('Page.getFrameTree');
  await b.cmd('Page.setDocumentContent', { frameId: tree.frameTree.frame.id, html: `<body style="margin:0;background:#222;font-size:0">${(newOnly ? [z] : [a, z]).map((o) => `<div style="height:554px;white-space:nowrap">${o.pics.map((p) => `<img width=300 height=554 src="data:image/png;base64,${p}">`).join('')}</div>`).join('')}` });
  await wait(900); fs.writeFileSync(file, Buffer.from(await b.shot(), 'base64')); await close(); console.log('사진:', file);
  if (cpu || newOnly) console.log('속도는 비교하지 않았다');
  else if (a.fps < 50) console.log('⚠️ 공개본도 느리다. PC가 바쁜 상태라 이 속도로는 판단할 수 없다. 다시 잰다');
  else if (z.fps < a.fps * 0.85) { console.log('⚠️ 작업본이 공개본보다 느리다. 재는 사이 PC가 바빴을 수 있으니 한 번 더 재고, 또 느리면 가볍게 한다'); code = 2; }
} catch (e) { console.error('중단:', e.message); code = 1; }
await finish(code);
