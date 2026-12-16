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

// 재생: 부드럽게 커졌다가 stop() 하면 부드럽게 사라짐. 브라우저가 소리를 막으면 조용히 건너뜀.
export function playScenery(opts) {
  let ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { return { stop() {} }; }
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.gain.exponentialRampToValueAtTime(0.7, ctx.currentTime + 1.0);
  // 살짝 울리는 공간감: 짧은 되울림
  const echo = ctx.createDelay(1); echo.delayTime.value = 0.32;
  const fb = ctx.createGain(); fb.gain.value = 0.32;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
  const bus = ctx.createGain();
  bus.connect(master); bus.connect(echo); echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(master);
  master.connect(ctx.destination);
  const t0 = ctx.currentTime;
  try { scheduleScenery(ctx, bus, opts, 0, 12); } catch { /* 소리가 안 나도 게임은 계속 */ }
  let stopped = false;
  return {
    stop(fade = 0.8) {
      if (stopped) return; stopped = true;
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
