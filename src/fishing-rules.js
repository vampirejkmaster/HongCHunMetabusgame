// 🎣 낚시 한 판의 규칙: 입질 기다리기 → 입질(짧은 시간 안에 누르기) → 릴링 줄다리기. THREE·DOM 을 쓰지 않는다.
// 릴링: 버튼을 누르고 있는 동안 줄이 감기지만 줄 팽팽함(tension)이 오른다. 물고기가 세게 당길 때(surge) 계속 감으면 줄이 끊겨요.
// → 당길 때는 잠깐 놓고, 잠잠해지면 다시 감는 줄다리기. 큰 놈일수록 세게, 자주 당겨요.
export const BITE_WINDOW = 1.6;     // 입질이 오고 이 시간 안에 릴을 눌러야 걸린다(초)

export function createCast(biteSec, baitBite = 1, rand = Math.random) {
  return { t: 0, biteAt: (biteSec[0] + rand() * (biteSec[1] - biteSec[0])) * baitBite, window: BITE_WINDOW };
}
// 기다리는 중 매 프레임: 'wait' | 'bite' | 'miss'
export function castPhase(c) { return c.t < c.biteAt ? 'wait' : c.t < c.biteAt + c.window ? 'bite' : 'miss'; }

// strength: 0~1 (fish-data.strengthOf)
export function createFight(strength, rand = Math.random) {
  const s = Math.min(1, Math.max(0, strength));
  return {
    s, progress: 0.18, tension: 0.1, status: 'fight', t: 0,
    surgeLeft: 0, nextSurge: 0.6 + rand() * 0.8, surge: 0, rand,
    rate: 0.29 - 0.08 * s,                    // 큰 놈은 느리게 감긴다
  };
}
export const isSurging = (f) => f.surgeLeft > 0;
// dt초 지남, reeling: 릴 버튼을 누르는 중인지. status 가 'win' | 'snap'(줄 끊김) | 'lost'(놓침) 으로 바뀌면 끝
export function stepFight(f, dt, reeling) {
  if (f.status !== 'fight') return f;
  f.t += dt;
  f.nextSurge -= dt;
  if (f.surgeLeft > 0) { f.surgeLeft -= dt; if (f.surgeLeft <= 0) { f.surge = 0; f.nextSurge = (1.2 - 0.6 * f.s) + f.rand() * (1.2 - 0.5 * f.s); } }
  else if (f.nextSurge <= 0) { f.surgeLeft = 0.6 + f.rand() * (0.5 + 0.6 * f.s); f.surge = 0.12 + 0.88 * f.s * (0.7 + 0.3 * f.rand()); }
  const surging = f.surgeLeft > 0;
  if (reeling) {
    f.progress += f.rate * (surging ? 0.25 : 1) * dt;
    f.tension += (0.25 + (surging ? f.surge * 1.5 : 0.08 * f.s)) * dt;
  } else {
    f.tension -= 0.65 * dt;
    f.progress -= (surging ? 0.14 + 0.1 * f.s : 0.03) * dt;
  }
  f.tension = Math.min(1, Math.max(0, f.tension));
  if (f.tension >= 1) f.status = 'snap';
  else if (f.progress >= 1) f.status = 'win';
  else if (f.progress <= 0) f.status = 'lost';
  return f;
}
// 얼음낚시 찌 깊이(0=수면, 1=바닥). dir: 1 내리기, -1 감기. 바닥까지 3초, 감아 올리기 2초
export const stepDepth = (d, dir, dt) => Math.min(1, Math.max(0, d + (dir * dt) / (dir > 0 ? 3 : 2)));
// 휴대폰 진동: 당길 때 세기에 따라 길게
export const vibeMs = (s) => Math.round(18 + 70 * s);
