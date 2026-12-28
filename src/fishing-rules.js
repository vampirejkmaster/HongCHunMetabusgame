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
    surgeLeft: 0, nextSurge: 1.2 + rand() * 0.8, surge: 0, rand, over: 0,
    rate: 0.46 - 0.30 * s,                    // 작은 놈일수록 거리 게이지가 빨리 차고, 큰 놈일수록 느리게 감긴다
  };
}
export const isSurging = (f) => f.surgeLeft > 0;
export const SURGE_WARN = 0.8;      // 세게 당기기 전에 미리 알려 주는 시간(초): 이때 손을 놓을 준비를 해요
export const SNAP_GRACE = 0.4;      // 줄이 가득 찬 뒤 이 시간 안에 놓으면 끊기지 않아요(초)
export const isWarning = (f) => f.surgeLeft <= 0 && f.nextSurge > 0 && f.nextSurge < SURGE_WARN;
// dt초 지남, reeling: 릴 버튼을 누르는 중인지. status 가 'win' | 'snap'(줄 끊김) | 'lost'(놓침) 으로 바뀌면 끝
export function stepFight(f, dt, reeling) {
  if (f.status !== 'fight') return f;
  f.t += dt;
  f.nextSurge -= dt;
  if (f.surgeLeft > 0) { f.surgeLeft -= dt; if (f.surgeLeft <= 0) { f.surge = 0; f.nextSurge = (1.6 - 0.6 * f.s) + f.rand() * (1.4 - 0.5 * f.s); } }
  else if (f.nextSurge <= 0) { f.surgeLeft = 0.6 + f.rand() * (0.5 + 0.6 * f.s); f.surge = 0.12 + 0.88 * f.s * (0.7 + 0.3 * f.rand()); }
  const surging = f.surgeLeft > 0;
  if (reeling) {
    f.progress += f.rate * (surging ? 0.25 : 1) * dt;
    f.tension += (0.22 + (surging ? f.surge * 1.0 : 0.06 * f.s)) * dt;
  } else {
    f.tension -= 0.9 * dt;
    f.progress -= (surging ? 0.14 + 0.1 * f.s : 0.03) * dt;
  }
  f.tension = Math.min(1, Math.max(0, f.tension));
  if (f.tension >= 1) { f.over += dt; if (f.over >= SNAP_GRACE) f.status = 'snap'; } else f.over = 0;
  if (f.status === 'snap') return f;
  else if (f.progress >= 1) f.status = 'win';
  else if (f.progress <= 0) f.status = 'lost';
  return f;
}
// 줄 풀림(보이는 것만 바뀌고 잡히는 셈에는 들어가지 않는다): 세게 당기는 동안 head 쪽으로 차고 나갔다가 잠잠해지면 끌려 돌아온다.
// run: { x, z } 감기는 자리에서 벗어난 거리, ok(x, z): 그만큼 벗어나도 물속인지. 막혀서 더 못 가면 false
export const RUN_MAX = 9;
export function stepRun(run, dt, pull, head, ok) {
  if (pull > 0) {
    const v = (2 + 6.5 * pull) * dt, x = run.x + Math.sin(head) * v, z = run.z + Math.cos(head) * v;
    if (Math.hypot(x, z) > RUN_MAX || !ok(x, z)) { settle(run, ok); return false; }
    run.x = x; run.z = z; return true;
  }
  const d = Math.hypot(run.x, run.z), k = d > 0 ? Math.max(0, 1 - 2.6 * dt / d) : 0; run.x *= k; run.z *= k; settle(run, ok); return true;
}
function settle(run, ok) { for (let i = 0; i < 12 && !ok(run.x, run.z); i++) { run.x *= 0.7; run.z *= 0.7; } }      // 감기는 자리가 물가로 오면 벗어난 만큼을 줄인다
// 걸리자마자 차고 나가는 시간(초). 작은 고기는 0
export const kickSec = (s) => (s > 0.3 ? 0.35 + 0.6 * s : 0);
// 휴대폰 진동: 당길 때 세기에 따라 길게
export const vibeMs = (s) => Math.round(18 + 70 * s);

// 🌊 꽁꽁축제 방류: 매시 정각부터 10분 동안 얼음 아래에 송어를 풀어 줘서 입질이 활발해요(한국 시간 기준 정각 = 어디서나 같은 정각).
// 이 시간 동안 자리를 잡은 낚시꾼 중 한 자리에서 황금 인삼 송어가 나와요. 순수 함수라 시험할 수 있어요.
export const RELEASE_MS = 10 * 60 * 1000;
export const RELEASE_BOOST = 2.4;            // 방류 중 입질 빠르기 배수
export function releaseInfo(now) {
  const HOUR = 3600000, inHour = now % HOUR;
  return { no: Math.floor(now / HOUR), active: inHour < RELEASE_MS, msLeft: Math.max(0, RELEASE_MS - inHour), msToNext: HOUR - inHour };
}
