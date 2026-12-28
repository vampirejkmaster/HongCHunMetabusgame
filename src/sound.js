// 게임 음악(마을·장터·강)과 효과음. 효과음이 날 때는(밭 가는 소리는 빼고) 음악이 잠깐 작아져서 묻히지 않는다
// 첫 화면 음악은 title-music.js, 9경의 음악·물소리는 walk-sound.js
// len: 한 바퀴 길이(초). 파일 앞뒤에는 이어지는 부분이 PAD초씩 덧붙어 있어, 가운데만 되풀이하면 빈틈이 없다
const PAD = 0.2;
export const SONGS = {
  main: { url: './assets/music/main.mp3', len: 1799895 / 44100, vol: 0.5 },
  market: { url: './assets/music/market.mp3', len: 1806103 / 44100, vol: 0.45 },
  river: { url: './assets/music/river.mp3', len: 2583666 / 44100, vol: 0.55 },
};
// duck: 소리가 나는 동안 음악을 몇 배로 줄이나
export const EFFECTS = {
  till: { url: './assets/sfx/se_till_soil.wav', vol: 0.13, duck: 1 },      // 0.9초마다 되풀이되므로 음악보다 작게, 음악은 줄이지 않는다
  stone: { url: './assets/sfx/se_clear_stone.wav', vol: 1, duck: 0.35 },
  harvest: { url: './assets/sfx/se_harvest_pop.wav', vol: 0.9, duck: 0.35 },
  click: { url: './assets/sfx/se_ui_click.wav', vol: 1, duck: 0.5 },
};
// 지금 있는 곳에 맞는 음악. chicken: 두촌치킨까지의 거리, now: 지금 나오는 음악(가게 앞을 오갈 때 자꾸 바뀌지 않게 12 안에서 켜고 16 밖에서 끈다)
export function songFor(area, chicken = Infinity, now = null) {
  if (area === 'miyakgol' || area === 'yongso' || area === 'saldun' || area === 'garyeong' || area === 'sutasa' || area === 'sambong' || area === 'garisan' || area === 'geumhak' || area === 'palbong') return null;      // 9경은 자기 음악이 있다
  if (area === 'bazaar' || area === 'gmarket') return 'market';
  if (area === 'fishing' || area === 'festival') return 'river';
  if (area === 'duchon' && chicken < (now === 'market' ? 16 : 12)) return 'market';
  return 'main';
}

export function createSound() {
  let ctx = null, duck, out, cur = null, node = null, on = false, retryAt = 0;
  const se = {};
  const files = new Map();                     // 받아 둔 파일. 풀어 놓은 소리는 커서(곡마다 약 15MB) 틀 때 푼다
  function get(url) {
    if (!files.has(url)) files.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).catch((e) => { files.delete(url); throw e; }));
    return files.get(url);
  }
  const load = async (url) => ctx.decodeAudioData((await get(url)).slice(0));      // 풀면 원본이 비므로 복사해서 쓴다
  function open() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.connect(ctx.destination);
    duck = ctx.createGain(); duck.connect(out);
    for (const [k, e] of Object.entries(EFFECTS)) load(e.url).then((b) => { se[k] = b; }, () => { /* 못 받으면 소리 없이 */ });
    for (const s of Object.values(SONGS)) get(s.url).catch(() => { /* 틀 때 다시 받는다 */ });      // 첫 화면에서 미리 받아 두어 도착하자마자 나오게
  }
  // 휴대폰은 사람이 누를 때만 소리를 열어 준다. 전화 등으로 멈췄을 때도 다음 누름에 다시 연다
  const wake = () => { if (!on) return; try { open(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch { /* 소리를 못 쓰는 기기 */ } };
  for (const t of ['pointerup', 'click', 'keydown']) addEventListener(t, wake, true);

  async function start(name) {
    const S = SONGS[name], me = node = { gain: null, src: null };
    try {
      const buffer = await load(S.url);
      if (node !== me) return;                                     // 받는 동안 다른 곳으로 갔다
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = buffer; src.loop = true; src.loopStart = PAD; src.loopEnd = PAD + S.len;
      gain.gain.setValueAtTime(0, ctx.currentTime); gain.gain.linearRampToValueAtTime(S.vol, ctx.currentTime + 0.3);
      src.connect(gain); gain.connect(duck); src.start(0, PAD);
      Object.assign(me, { src, gain });
    } catch { if (node === me) { node = null; cur = null; retryAt = performance.now() + 10000; } }   // 못 받으면 10초 뒤에 다시
  }
  function stop() {
    const n = node; node = null; cur = null;
    if (!n?.src) return;
    n.gain.gain.cancelScheduledValues(ctx.currentTime); n.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.2); n.src.stop(ctx.currentTime + 1.2);
  }
  return {
    get song() { return cur; },
    // 코드로 만든 소리(reel-sound.js)를 낼 곳. 꺼져 있거나 아직 못 여는 때는 null
    get live() { return on && ctx?.state === 'running' ? { ctx, out } : null; },
    // 음악을 v배로 줄여 둔다. 1 이면 되돌린다
    hush(v) { if (!ctx) return; const t = ctx.currentTime; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(v, t, v < 1 ? 0.04 : 0.3); },
    // 소리를 켜 두었나(🔊). 끄면 효과음도 나지 않는다
    enable(v) { on = v; if (!v) stop(); },
    // 틀 음악을 정한다. null 이면 멈춘다
    music(name) {
      if (!on || !ctx || ctx.state !== 'running') { if (!name && cur) stop(); return; }
      if (name === cur) return;
      if (name && performance.now() < retryAt) { if (cur) stop(); return; }
      stop(); if (name) { cur = name; start(name); }
    },
    play(name) {
      const b = se[name], E = EFFECTS[name];
      if (!on || !b || ctx.state !== 'running') return;
      const t = ctx.currentTime, src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = b; g.gain.value = E.vol; src.connect(g); g.connect(out); src.start(t);
      if (E.duck === 1) return;                                    // 다른 효과음이 줄여 둔 음악을 되돌리지 않게
      duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(E.duck, t, 0.02); duck.gain.setTargetAtTime(1, t + b.duration * 0.85, 0.25);
    },
  };
}
