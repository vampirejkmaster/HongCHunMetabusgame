// 쉬는 의자의 음악: 앉는 시각에 따라 세 곡 중 하나. 녹음 파일 없이 소리를 만들어 낸다.
// 아침(5~11시) 시냇물 산책 / 점심~저녁(11~18시) 처마 끝 풍경 / 저녁~새벽(18~5시) 풀벌레 우는 저녁
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// 음 하나: vib 는 떨림(대금), partials 는 [배수, 크기] (종소리)
function tone(ctx, out, f, t, len, vol, { type = 'sine', attack = 0.02, vib = 0, partials = [[1, 1]] } = {}) {
  for (const [mult, amp] of partials) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f * mult;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * amp, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.05);
    if (vib) {
      const l = ctx.createOscillator(), d = ctx.createGain();
      l.frequency.value = 4.8; d.gain.value = f * vib; l.connect(d); d.connect(o.frequency); l.start(t); l.stop(t + len);
    }
  }
}
// 거른 잡음: 바람·물소리
function noise(ctx, out, type, freq, vol, swell) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.7;
  const g = ctx.createGain(); g.gain.value = vol;
  const l = ctx.createOscillator(), depth = ctx.createGain();
  l.frequency.value = swell; depth.gain.value = vol * 0.6; l.connect(depth); depth.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(out); src.start(); l.start();
}

export const TRACKS = {
  afternoon: { beat: 1.6,
    bed: (c, o) => noise(c, o, 'lowpass', 300, 0.05, 0.07),
    step(c, o, n, t) {
      if (n % 3 === 0) [48, 55, 64].forEach((m) => tone(c, o, midi(m), t, 6, 0.035, { attack: 2 }));
      if (Math.random() < 0.6) tone(c, o, midi(pick([79, 81, 84, 86, 88])), t + Math.random(), 4, 0.06, { attack: 0.004, partials: [[1, 1], [2.76, 0.35], [5.4, 0.12]] });
    } },
  morning: { beat: 0.7,
    bed: (c, o) => { noise(c, o, 'bandpass', 900, 0.06, 0.7); noise(c, o, 'bandpass', 2200, 0.025, 1.9); },
    step(c, o, n, t) {
      const chord = [[48, 55, 64], [53, 60, 69], [45, 52, 60], [43, 55, 62]][Math.floor(n / 6) % 4];
      if (n % 6 === 0) chord.forEach((m) => tone(c, o, midi(m), t, 4.8, 0.05, { attack: 1.2 }));
      if (Math.random() < 0.65) tone(c, o, midi(pick(chord) + 12), t, 0.9, 0.11, { attack: 0.005, partials: [[1, 1], [4, 0.15]] });
    } },
  evening: { beat: 1,
    bed: (c, o) => noise(c, o, 'lowpass', 350, 0.04, 0.05),
    step(c, o, n, t) {
      const chord = [[48, 55, 59, 64], [41, 53, 57, 64], [45, 52, 55, 60], [43, 50, 57, 59]][Math.floor(n / 5) % 4];
      if (n % 5 === 0) chord.forEach((m) => tone(c, o, midi(m), t, 6.5, 0.055, { type: 'triangle', attack: 2.2 }));
      if (n % 3 !== 2) for (let k = 0; k < 4; k++) tone(c, o, 4300 + (n % 3) * 250, t + k * 0.07, 0.05, 0.016, { attack: 0.008 });
      if (n % 5 === 2) tone(c, o, midi(pick(chord) + 12), t, 3, 0.06, { attack: 0.3 });
    } },
};

export const trackFor = (hour) => (hour >= 5 && hour < 11 ? 'morning' : hour >= 11 && hour < 18 ? 'afternoon' : 'evening');

// 재생: 부드럽게 커지고 stop() 하면 부드럽게 사라진다. 소리가 막혀 있으면 조용히 건너뛴다.
export function playRestMusic(hour = new Date().getHours(), vol = 0.8) {
  let ctx, timer = 0;
  try {
    const track = TRACKS[trackFor(hour)];
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    const master = ctx.createGain(), out = ctx.createGain();      // out: 음악, master: 음악 + 목소리
    master.connect(ctx.destination);
    out.gain.setValueAtTime(0.0001, ctx.currentTime);
    out.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 1);
    out.connect(master);
    track.bed(ctx, out);
    let n = 0, next = ctx.currentTime + 0.1;
    const fill = () => {
      if (next < ctx.currentTime) next = ctx.currentTime;   // 타이머가 밀리면 지난 음은 건너뛴다
      while (next < ctx.currentTime + 1.5) { track.step(ctx, out, n++, next); next += track.beat; }
    };
    fill();
    timer = setInterval(fill, 500);
    const duck = (v) => { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v, ctx.currentTime, 0.4); };
    return {
      // 목소리를 at초부터 들려주고, 그동안 음악을 작게 한다. 돌려준 함수를 부르면 멈춘다
      speak(buffer, at = 0) {
        const src = ctx.createBufferSource(); src.buffer = buffer; src.connect(master);
        src.onended = () => duck(vol); duck(vol * 0.35); src.start(0, at);
        return () => { try { src.stop(); } catch {} };
      },
      stop(fade = 0.8) {
        clearInterval(timer);
        try {
          master.gain.setValueAtTime(1, ctx.currentTime);
          master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + fade);
        } catch {}
        setTimeout(() => ctx.close().catch(() => {}), fade * 1000 + 200);
      },
    };
  } catch {
    clearInterval(timer);
    return { stop() {} };
  }
}
