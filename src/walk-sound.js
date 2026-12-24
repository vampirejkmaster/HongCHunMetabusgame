// 9경 산책의 소리: 물가에서만 아주 작게 들리는 졸졸 물소리
const WATER = 0.22;

// 잡음 없이 물방울 소리만으로 만든 물소리. from~to초에 울릴 만큼 예약한다
function drops(ctx, out, from, to, flow) {
  for (let t = from; t < to; t += (0.03 + Math.random() * 0.1) / flow) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = 380 / flow ** 0.5 + Math.random() ** 2 * 900, d = 0.05 + Math.random() * 0.08;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (1.15 + Math.random() * 0.35), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.02 + Math.random() * 0.05, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02);
  }
}

// flow: 물살. 클수록 물방울이 잦고 굵다
export function createWalkSound(flow = 1) {
  let ctx = null, water, pan, timer = 0, off = 0, near = 0, wet = 0;
  function start() {
    clearTimeout(off);
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      water = ctx.createGain(); water.gain.value = 0; pan = ctx.createStereoPanner?.() ?? null;
      if (pan) { water.connect(pan); pan.connect(ctx.destination); } else water.connect(ctx.destination);
    }
    ctx.resume();
  }
  const quiet = () => { ctx.suspend().catch(() => {}); };
  const fade = (node, v, k = 0.4) => node.gain.setTargetAtTime(v, ctx.currentTime, k);
  return {
    // 버튼을 누른 순간에 부른다. 휴대폰은 누를 때 시작한 소리만 틀어 주므로, 버스를 타는 동안 소리 없이 틀어 둔다
    prime() { try { start(); } catch {} },
    play() {
      try {
        start();
        clearInterval(timer); wet = 0;
        timer = setInterval(() => { const t = ctx.currentTime; if (near > 0.01 && wet < t + 1) { wet = Math.max(wet, t + 0.02); drops(ctx, water, wet, t + 1.4, flow); wet = t + 1.4; } }, 300);
      } catch {}
      return {
        // 물소리 크기 v(0~1)와 방향 p(-1 왼쪽 ~ 1 오른쪽)
        setWater(v, p) { near = v; if (!ctx) return; fade(water, v * WATER, 0.5); pan?.pan.setTargetAtTime(p, ctx.currentTime, 0.3); },
        stop() { clearInterval(timer); if (!ctx) return; fade(water, 0, 0.2); clearTimeout(off); off = setTimeout(quiet, 1000); },
      };
    },
  };
}
