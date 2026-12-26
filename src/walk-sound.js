// 9경 산책의 소리: 음악 파일 하나와, 물가에서만 아주 작게 들리는 졸졸 물소리. 둘은 따로 커지고 작아진다
const MUSIC = 0.3, WATER = 0.22;

// 잡음 없이 물방울 소리만으로 만든 물소리. from~to초에 울릴 만큼 예약한다
function drops(ctx, out, from, to, flow) {
  for (let t = from; t < to; t += (0.03 + Math.random() * 0.1) / flow) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = 380 / flow ** 0.5 + Math.random() ** 2 * 900, d = 0.05 + Math.random() * 0.08;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (1.15 + Math.random() * 0.35), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.02 + Math.random() * 0.05, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02);
  }
}

// 절의 종: 낮은 '솔'(음악과 어울리는 음)이 천천히 맥놀이를 치며 14초쯤 남는다. [높이, 크기, 남는 초]
const BELL = [[98, 0.5, 14], [196, 1, 14], [196.7, 0.8, 14], [392, 0.55, 9], [393.1, 0.4, 9], [588, 0.25, 6], [784, 0.16, 4], [1047, 0.12, 2.2], [1610, 0.08, 0.9]], BELL_VOL = 0.035;
function strike(ctx, out) {
  const t = ctx.currentTime + 0.02;
  for (const [f, v, d] of BELL) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * BELL_VOL, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
  }
}

// 약수의 거품: 작고 높은 방울이 세 구멍에서 차례로 톡톡 터지다 잦아든다 (약 5초)
const FIZZ_VOL = 0.012;
function fizz(ctx, out) {
  const t0 = ctx.currentTime + 0.02;
  for (let i = 0; i < 110; i++) {
    const at = 5.2 * Math.random() ** 1.5, t = t0 + at, o = ctx.createOscillator(), g = ctx.createGain(), f = 1300 + Math.random() ** 1.6 * 2600, d = 0.025 + Math.random() * 0.05;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.35, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(FIZZ_VOL * (0.4 + 0.6 * Math.random()) * (1 - at / 6.5), t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02);
  }
}

// 봉우리를 깨우는 음: 실로폰처럼 맑게 울리고 4초쯤 남는다
const NOTE_VOL = 0.05;
function ding(ctx, out, f) {
  const t = ctx.currentTime + 0.02;
  for (const [k, v, d] of [[1, 1, 4], [2, 0.35, 2.4], [3.01, 0.12, 1.1], [0.5, 0.25, 3]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * NOTE_VOL, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
  }
}

// flow: 물살. 클수록 물방울이 잦고 굵다
export function createWalkSound(url, flow = 1) {
  let ctx = null, el, music, water, chime, pan, timer = 0, off = 0, near = 0, wet = 0, hush = 0, on = false, skip = 0, goal = null;
  function start() {
    clearTimeout(off);
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      el = new Audio(url); el.loop = true;
      music = ctx.createGain(); music.gain.value = 0; ctx.createMediaElementSource(el).connect(music); music.connect(ctx.destination);
      chime = ctx.createGain(); chime.connect(ctx.destination);
      water = ctx.createGain(); water.gain.value = 0; pan = ctx.createStereoPanner?.() ?? null;
      if (pan) { water.connect(pan); pan.connect(ctx.destination); } else water.connect(ctx.destination);
    }
    ctx.resume(); el.play().catch(() => {});
  }
  const quiet = () => { el.pause(); ctx.suspend().catch(() => {}); };
  const fade = (node, v, k = 0.4) => node.gain.setTargetAtTime(v, ctx.currentTime, k);
  return {
    // 버튼을 누른 순간에 부른다. 휴대폰은 누를 때 시작한 소리만 틀어 주므로, 버스를 타는 동안 소리 없이 틀어 둔다
    prime() { try { start(); } catch {} },
    // 처음부터 다시 (새 산책을 시작할 때)
    rewind() { if (el) el.currentTime = 0; },
    // 음악이 흐른 자리(초)와, 그 자리로 부드럽게 돌아가기. 바라보기로 멈췄던 만큼 되돌려 장면과 음악을 다시 맞춘다
    get at() { return goal ?? el?.currentTime ?? 0; },
    back(t) {
      if (!el) return; clearTimeout(skip);
      if (!on) { el.currentTime = t; return; }
      fade(music, 0, 0.15); goal = t; skip = setTimeout(() => { el.currentTime = t + 0.6; goal = null; fade(music, MUSIC * (1 - 0.92 * hush), 0.4); }, 600);
    },
    play() {
      try {
        start(); on = true; fade(music, MUSIC, 0.8); fade(chime, 1, 0.05); hush = 0;
        clearInterval(timer); wet = 0;
        timer = setInterval(() => { const t = ctx.currentTime; if (near > 0.01 && wet < t + 1) { wet = Math.max(wet, t + 0.02); drops(ctx, water, wet, t + 1.4, flow); wet = t + 1.4; } }, 300);
      } catch {}
      return {
        // 물소리 크기 v(0~1)와 방향 p(-1 왼쪽 ~ 1 오른쪽). shut: 눈을 감거나 종소리를 듣는 정도(0~1). 음악이 잦아들고 물소리가 두 배로 커진다
        setWater(v, p, shut = 0) { near = v; if (!ctx) return; fade(water, v * WATER * (1 + shut), 0.5); if (shut !== hush) { hush = shut; fade(music, MUSIC * (1 - 0.92 * shut), 0.25); } pan?.pan.setTargetAtTime(p, ctx.currentTime, 0.3); },
        bell(kind) { if (ctx) (kind === 'fizz' ? fizz : strike)(ctx, chime); },
        note(f) { if (ctx) ding(ctx, chime, f); },
        stop() { on = false; clearTimeout(skip); if (goal !== null) { el.currentTime = goal; goal = null; } clearInterval(timer); if (!ctx) return; fade(music, 0, 0.2); fade(chime, 0, 0.2); fade(water, 0, 0.2); clearTimeout(off); off = setTimeout(quiet, 1000); },
      };
    },
  };
}
