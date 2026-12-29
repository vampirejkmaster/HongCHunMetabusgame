// 🎧 낚시 소리를 낸다: 드랙·감기는 이어지는 동안 딸깍임을 조금 앞서 예약하고, 히트·물 튐·줄 끊김은 한 번씩. 소리 모양은 reel-sound-rules.js, 켜고 끄기(🔊)는 sound.js 를 따른다
import { dragClick, dragGap, reelTick, REEL_GAP, splashWave, hitWave, snapWave, winWave, tightBeep, looseBeep, thudWave, jerkWave } from './reel-sound-rules.js';

const AHEAD = 0.12, VOL = { drag: 0.5, reel: 0.13, hit: 0.9, splash: 0.5, snap: 0.8, win: 0.5, tight: 0.35, loose: 0.4, thud: 0.6, jerk: 0.3 };
export function createReelSound(sound) {
  let made = null, dragAt = 0, reelAt = 0, hushed = false; const rand = Math.random;
  function bank(ctx) {
    if (made?.ctx === ctx) return made;
    const buf = (d) => { const b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.copyToChannel(d, 0); return b; }, sr = ctx.sampleRate;
    return made = { ctx, drag: [0, 1, 2, 3].map(() => buf(dragClick(sr, rand))), reel: [0, 1].map(() => buf(reelTick(sr, rand))), hit: buf(hitWave(sr, rand)), splash: buf(splashWave(sr, rand)), snap: buf(snapWave(sr, rand)), win: buf(winWave(sr)), tight: buf(tightBeep(sr)), loose: buf(looseBeep(sr)), thud: buf(thudWave(sr, rand)), jerk: buf(jerkWave(sr, rand)) };
  }
  function shot(L, buffer, at, vol, rate = 1) { const s = L.ctx.createBufferSource(), g = L.ctx.createGain(); s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(L.out); s.start(at); }
  // vary: 부를 때마다 달라지는 높낮이
  const one = (name, vary = 0) => (power = 1) => { const L = sound.live; if (L) shot(L, bank(L.ctx)[name], L.ctx.currentTime, VOL[name] * (0.4 + 0.6 * power), (1.1 - 0.2 * power) * (1 + vary * (2 * rand() - 1))); };
  const hit = one('hit', 0.06);
  // 음악이 잠깐 물러난다. 겹쳐 부르면 가장 늦은 때에 되돌리고, 드랙이 우는 동안에는 드랙이 정한 크기를 따른다
  let until = 0;
  const duck = (ms) => { if (!hushed) sound.hush(0.35); until = Math.max(until, Date.now() + ms); setTimeout(() => { if (!hushed && Date.now() >= until - 20) sound.hush(1); }, ms); };
  return {
    prepare() { const L = sound.live; if (L) bank(L.ctx); },
    hit(power) { hit(power); duck(400); },
    // 잡았다. special: 기록을 넘긴 고기와 황금 인삼 송어는 한 옥타브 위가 뒤따른다
    win(special) { const L = sound.live; if (!L) return; const at = L.ctx.currentTime, b = bank(L.ctx).win, rate = 0.97 + 0.06 * rand(); shot(L, b, at + 0.1, VOL.win, rate); if (special) shot(L, b, at + 0.42, VOL.win * 0.7, rate * 2); duck(900); },
    splash: one('splash', 0.06), snap: one('snap'), tight: one('tight'), loose: one('loose'), thud: one('thud', 0.08), jerk: one('jerk', 0.08),
    // 매 프레임. drag: 줄이 풀리는 세기 0~1(없으면 null), reel: 감는 중, tension: 줄 팽팽함 0~1
    update({ drag = null, reel = false, tension = 0 }) {
      if ((drag !== null) !== hushed) { hushed = drag !== null; sound.hush(hushed ? 0.45 : 1); }      // 드랙이 울 때는 음악이 물러난다. 소리를 꺼 둔 사이에 끝나도 되돌린다
      const L = sound.live; if (!L) return;
      if (drag === null && !reel) return;
      const B = bank(L.ctx), now = L.ctx.currentTime;
      if (drag !== null) for (dragAt = Math.max(dragAt, now); dragAt < now + AHEAD; dragAt += dragGap(drag, rand)) shot(L, B.drag[Math.floor(rand() * 4)], dragAt, VOL.drag * (0.55 + 0.45 * drag) * (0.82 + 0.36 * rand()), 0.97 + 0.06 * drag);
      else for (reelAt = Math.max(reelAt, now); reelAt < now + AHEAD; reelAt += REEL_GAP * (1 + 0.5 * tension)) shot(L, B.reel[Math.floor(rand() * 2)], reelAt, VOL.reel * (0.8 + 0.4 * rand()), (1 + 0.6 * tension) * (0.96 + 0.08 * rand()));      // 팽팽할수록 느리고 높게
    },
  };
}
