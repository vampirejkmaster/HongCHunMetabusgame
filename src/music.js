// 풍경에 맞는 편안한 음악. 녹음 파일 없이 그 자리에서 소리를 만들어 내요(저작권 걱정 없음).
// 봄: 밝고 가벼운 선율 / 여름: 따뜻하고 넉넉한 화음 / 가을: 차분하고 느린 선율 / 겨울: 듬성듬성 울리는 맑은 종소리.
// 비가 오면 빗소리, 눈이 오면 고요한 바람 소리가 살짝 깔려요.
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

const STYLES = {
  spring: { scale: [60, 62, 64, 67, 69, 72, 74, 76], chords: [[48, 55, 64], [45, 52, 60], [53, 60, 69], [43, 55, 62]], gap: 0.55, len: 1.6, wave: 'triangle', vol: 0.11 },
  summer: { scale: [55, 57, 59, 62, 64, 67, 69, 71], chords: [[43, 50, 59], [40, 47, 55], [48, 55, 64], [50, 57, 66]], gap: 0.5, len: 1.8, wave: 'sine', vol: 0.12 },
  autumn: { scale: [57, 60, 62, 64, 67, 69, 72], chords: [[45, 52, 60], [41, 48, 57], [48, 55, 64], [43, 50, 59]], gap: 0.8, len: 2.2, wave: 'triangle', vol: 0.1 },
  winter: { scale: [76, 79, 81, 83, 86], chords: [[38, 45, 50], [38, 45, 52], [43, 50, 55], [38, 45, 50]], gap: 1.3, len: 3.4, wave: 'sine', vol: 0.09 },
};

function seeded(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

// ctx 의 [from, to) 초 구간에 들려줄 소리를 예약한다 (선율·화음·빗소리). out 은 소리가 모이는 곳.
export function scheduleScenery(ctx, out, { season = 'spring', kind = 'clear' } = {}, from = 0, to = 5) {
  const st = STYLES[season] || STYLES.spring;
  const rnd = seeded(7 + [...season].reduce((a, c) => a + c.charCodeAt(0), 0));
  const tone = (freq, t, len, type, vol, attack = 0.02) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + len + 0.05);
  };
  // 화음 (2.5초마다 바뀜, 부드럽게 올라왔다 내려감)
  const bar = 2.5;
  for (let b = Math.floor(from / bar); b * bar < to; b++) {
    const t = b * bar; if (t < from) continue;
    st.chords[b % st.chords.length].forEach((n, i) => {
      tone(midi(n), t, bar + 1.2, i === 0 ? 'sine' : 'triangle', st.vol * (i === 0 ? 0.9 : 0.55), 1.0);
      tone(midi(n) * 1.004, t, bar + 1.2, 'sine', st.vol * 0.25, 1.1);       // 살짝 어긋난 소리를 겹쳐 포근하게
    });
  }
  // 선율: 음계 위를 한 칸씩 오가며 걷는다
  let idx = Math.floor(rnd() * st.scale.length);
  for (let k = 0, t = 0; t < to; k++, t = k * st.gap) {
    const step = Math.floor(rnd() * 3) - 1;
    idx = Math.max(0, Math.min(st.scale.length - 1, idx + step * (rnd() < 0.25 ? 2 : 1)));
    if (t < from || rnd() < 0.18) continue;                                  // 가끔 쉰다
    tone(midi(st.scale[idx]), t + 0.15, st.len, st.wave, st.vol * (season === 'winter' ? 1.0 : 0.8), 0.015);
  }
  // 비·눈 소리
  if (kind === 'rain' || kind === 'snow') {
    const len = Math.max(0.5, to - from);
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = kind === 'rain' ? 'bandpass' : 'lowpass';
    f.frequency.value = kind === 'rain' ? 3200 : 500; f.Q.value = 0.6;
    const g = ctx.createGain(); g.gain.value = kind === 'rain' ? 0.05 : 0.025;
    src.connect(f); f.connect(g); g.connect(out); src.start(from);
  }
}

// 여행 가는 편안하고 경쾌한 곡 (인트로 전용, 계절·날씨와 무관). 밝은 장조(C-G-Am-F), 약 100박자, 가벼운 아르페지오와 통통 튀는 베이스.
export function scheduleTravel(ctx, out, from = 0, to = 12) {
  const beat = 0.6, bar = beat * 4;
  const CH = [[48, 55, 64, 67], [43, 55, 62, 67], [45, 52, 60, 64], [41, 53, 60, 65]];   // C G Am F
  const tone = (freq, t, len, type, vol, attack = 0.01) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.05);
  };
  const MEL = [76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 71, 72, 74];       // 밝은 선율 (한 마디에 4음)
  for (let b = 0; b * bar < to; b++) {
    const t0 = b * bar; if (t0 + bar < from) continue;
    const c = CH[b % 4];
    tone(midi(c[0] - 12), t0, beat * 1.6, 'sine', 0.2);                               // 통통 튀는 베이스: 1박, 3박
    tone(midi(c[1] - 12), t0 + beat * 2, beat * 1.6, 'sine', 0.16);
    c.forEach((n, i) => tone(midi(n), t0, bar, 'triangle', 0.035 + i * 0.002, 0.25)); // 포근한 받침 화음
    for (let k = 0; k < 8; k++) {                                                     // 8분음표 아르페지오
      const t = t0 + k * beat / 2; if (t < from) continue;
      tone(midi(c[1 + (k % 3)] + 12), t, 0.5, 'triangle', 0.05);
    }
    for (let k = 0; k < 4; k++) {                                                     // 선율
      const t = t0 + k * beat; if (t < from || (b % 4 === 3 && k === 3)) continue;
      tone(midi(MEL[(b * 4 + k) % MEL.length]), t, beat * 1.3, 'sine', 0.085, 0.015);
    }
    for (let k = 1; k < 8; k += 2) {                                                  // 가벼운 박자 (셰이커 느낌 잡음)
      const t = t0 + k * beat / 2; if (t < from) continue;
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.05), ctx.sampleRate);
      const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
      const g = ctx.createGain(); g.gain.value = 0.03;
      src.connect(f); f.connect(g); g.connect(out); src.start(t);
    }
  }
}

// 산들바람: 낮게 거른 잡음이 천천히 커졌다 작아진다
function breeze(ctx, out) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.07;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
  const depth = ctx.createGain(); depth.gain.value = 0.045;
  lfo.connect(depth); depth.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(out); src.start(); lfo.start();
}

// 재생: 부드럽게 커졌다가 stop() 하면 부드럽게 사라짐. 브라우저가 소리를 막으면 조용히 건너뜀.
export function playScenery(opts) {
  let ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { return { stop() {} }; }
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.gain.exponentialRampToValueAtTime((opts && opts.vol) || 0.7, ctx.currentTime + 1.0);
  // 살짝 울리는 공간감: 짧은 되울림
  const echo = ctx.createDelay(1); echo.delayTime.value = 0.32;
  const fb = ctx.createGain(); fb.gain.value = 0.32;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
  const bus = ctx.createGain();
  bus.connect(master); bus.connect(echo); echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(master);
  master.connect(ctx.destination);
  const t0 = ctx.currentTime;
  let timer = 0, end = 12;
  try { if (opts && opts.travel) scheduleTravel(ctx, bus, 0, end); else scheduleScenery(ctx, bus, opts, 0, end); } catch { /* 소리가 안 나도 게임은 계속 */ }
  if (opts && opts.loop) {                  // 멈출 때까지: 끝나기 전에 다음 10초를 이어서 예약하고, 산들바람 소리를 깐다
    timer = setInterval(() => {
      if (ctx.currentTime < end - 6) return;
      if (end < ctx.currentTime) end = Math.ceil(ctx.currentTime);   // 타이머가 밀렸으면 지난 구간은 건너뛴다(음이 한꺼번에 터지지 않게)
      try { scheduleScenery(ctx, bus, { season: opts.season }, end, end + 10); } catch {}
      end += 10;
    }, 1000);
    try { breeze(ctx, master); } catch {}
  }
  let stopped = false;
  return {
    stop(fade = 0.8) {
      if (stopped) return; stopped = true;
      clearInterval(timer);
      const t = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
        master.gain.exponentialRampToValueAtTime(0.0001, t + fade);
      } catch {}
      setTimeout(() => { try { ctx.close(); } catch {} }, fade * 1000 + 200);
    },
    t0,
  };
}
