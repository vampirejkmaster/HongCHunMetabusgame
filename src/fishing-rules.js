// 🎣 낚시 한 판의 규칙: 입질 기다리기 → 입질(짧은 시간 안에 누르기) → 릴링 줄다리기. THREE·DOM 을 쓰지 않는다.
// 릴링: 버튼을 누르고 있는 동안 줄이 감기지만 줄 팽팽함(tension)이 오른다. 팽팽함은 느슨(파랑)·안전(초록)·위험(빨강) 세 영역이다.
// 고기가 차고 나갈 때(surge)는 놓아도 고기가 줄을 당겨 안전에 머물고, 계속 감으면 위험해진다. 쉴 때 놓으면 느슨해져 바늘이 빠진다.
// → 당기면 놓고, 쉬면 감는 줄다리기. 큰 놈일수록 세게, 자주 당겨요.
export const BITE_WINDOW = 1.6;     // 입질이 오고 이 시간 안에 릴을 눌러야 걸린다(초)

export function createCast(biteSec, baitBite = 1, rand = Math.random) {
  return { t: 0, biteAt: (biteSec[0] + rand() * (biteSec[1] - biteSec[0])) * baitBite, window: BITE_WINDOW };
}
// 기다리는 중 매 프레임: 'wait' | 'bite' | 'miss'
export function castPhase(c) { return c.t < c.biteAt ? 'wait' : c.t < c.biteAt + c.window ? 'bite' : 'miss'; }

// 걸리자마자 차고 나가는 시간(초). 작은 고기는 0
export const kickSec = (s) => (s > 0.3 ? 0.35 + 0.6 * s : 0);
const away = (s) => 0.14 + 0.1 * s;                                         // 차고 나갈 때 놓으면 1초에 밀리는 거리. 걸린 직후 밀릴 만큼의 대부분은 미리 보태 둔다
// strength: 0~1 (fish-data.strengthOf)
// easy: 처음 배우는 한 판. 줄이 끊기거나 바늘이 빠지지 않는다
// big: 육식 어종의 크기 0~1. 클수록 안전 칸이 좁고 감을 때 빨리 빨개진다. rock: 돌틈으로 파고드는 고기
export function createFight(strength, rand = Math.random, easy = false, { big = 0, rock = false } = {}) {
  const s = Math.min(1, Math.max(0, strength));
  return {
    easy, s, progress: 0.18 + 0.75 * kickSec(s) * away(s), tension: 0.4, status: 'fight', t: 0, slack: 0,
    surgeLeft: kickSec(s), nextSurge: 1.2 + rand() * 0.8, surge: s > 0.3 ? 0.45 + 0.5 * s : 0, rand, over: 0,
    lo: SLACK + 0.1 * big, hi: DANGER - 0.2 * big, rise: 1 + 0.4 * big, rock, aim: rock, dig: DIG.start, freed: false,
    rate: 0.46 - 0.30 * s + HASTE * big,                    // 작은 놈일수록 거리 게이지가 빨리 차고, 큰 놈일수록 느리게 감긴다
  };
}
export const isSurging = (f) => f.surgeLeft > 0;
const HASTE = 0.045;                 // 큰 육식 어종의 싸움이 너무 길어지지 않게 더 감기는 빠르기
export const SURGE_WARN = 0.8;      // 세게 당기기 전에 미리 알려 주는 시간(초): 이때 손을 놓을 준비를 해요
export const SNAP_GRACE = 0.4;      // 줄이 가득 찬 뒤 이 시간 안에 놓으면 끊기지 않아요(초)
export const SLACK = 0.2, DANGER = 0.75;                                    // 이보다 낮으면 느슨, 높으면 위험
export const zoneOf = (f) => (f.tension < f.lo ? 'slack' : f.tension > f.hi ? 'danger' : 'safe');
export const slackSec = (s) => 2.5 - 1.1 * s;                               // 느슨한 채 이만큼 지나면 도망간다(초). 작은 고기는 더 봐준다
export const slackLeft = (f) => Math.max(0, slackSec(f.s) - f.slack);
export const isWarning = (f) => f.surgeLeft <= 0 && f.nextSurge > 0 && f.nextSurge < SURGE_WARN;
// 돌틈. dig: 머리의 방향. 0 낚시꾼 쪽(막았다) ~ start 돌틈을 본다 ~ 1 파고들었다. 감으면 머리가 돌아오고 놓으면 파고든다.
// 걸린 직후와 차고 나갈 때마다 다시 노린다(aim). 힘센 고기일수록 천천히 돌고 빨리 파고든다. 낚시꾼 가까이 끌려오면 돌틈이 멀어져 힘이 빠지고, near 를 넘으면 더 노리지 않는다. calm: 걸린 직후 이 시간(초)까지는 파고들지 않아, 안내를 보고 감을 틈이 있다. free: 파고든 뒤 빠져나올 확률
export const DIG = { start: 0.5, near: 0.8, calm: 0.9, free: 0.1 };
export const digPace = (f) => (0.12 + 0.54 * f.s) * (1 - 0.6 * Math.min(1, f.progress)), turnPace = (s) => 2.6 - 2.25 * s;      // 1초에 움직이는 양
function stepDig(f, dt, reeling) {
  f.dig = Math.max(0, f.dig + (reeling ? -turnPace(f.s) : f.t < DIG.calm ? 0 : digPace(f)) * dt);
  if (f.dig <= 0) f.aim = false;
  else if (f.dig >= 1) { if (f.rand() < DIG.free) { f.aim = false; f.dig = 0; f.freed = true; } else f.status = 'rock'; }
}
// dt초 지남, reeling: 릴 버튼을 누르는 중인지. status 가 'win' | 'snap'(줄 끊김) | 'away'(느슨해서 도망) | 'rock'(돌틈에 박힘) 으로 바뀌면 끝
export function stepFight(f, dt, reeling) {
  if (f.status !== 'fight') return f;
  f.t += dt;
  f.nextSurge -= dt;
  if (f.surgeLeft > 0) { f.surgeLeft -= dt; if (f.surgeLeft <= 0) { f.surge = 0; f.nextSurge = (1.6 - 0.6 * f.s) + f.rand() * (1.4 - 0.5 * f.s); } }
  else if (f.nextSurge <= 0) { f.surgeLeft = 0.6 + f.rand() * (0.5 + 0.6 * f.s); f.surge = 0.12 + 0.88 * f.s * (0.7 + 0.3 * f.rand()); if (f.rock && !f.aim && f.progress < DIG.near) { f.aim = true; f.dig = DIG.start; } }
  const surging = f.surgeLeft > 0;
  if (reeling) {
    f.progress += f.rate * (surging ? 0.25 : 1) * (f.tension < f.lo ? 0.4 : 1) * dt;
    f.tension += (surging ? 0.18 + 0.6 * f.surge : 0.12 + 0.04 * f.s) * f.rise * dt;
  } else {
    const hold = 0.36 + 0.04 * f.s;                                          // 차고 나가는 고기가 스스로 당기는 팽팽함
    if (!surging) f.tension -= 0.42 * dt;
    else if (f.tension > hold) f.tension = Math.max(hold, f.tension - 0.9 * dt);
    else f.tension = Math.min(hold, f.tension + (0.4 + f.surge) * dt);
    f.progress -= (surging ? away(f.s) : 0.03) * dt;
  }
  f.progress = Math.max(0, f.progress); f.tension = Math.min(1, Math.max(0, f.tension));
  if (f.tension >= 1 && !f.easy) { f.over += dt; if (f.over >= SNAP_GRACE) f.status = 'snap'; } else f.over = 0;
  f.slack = f.easy ? 0 : f.tension < f.lo ? f.slack + dt : Math.max(0, f.slack - 0.5 * dt);
  if (f.status === 'snap') return f;
  if (f.aim) { stepDig(f, dt, reeling); if (f.status === 'rock') return f; }
  if (f.slack >= slackSec(f.s)) f.status = 'away';
  else if (f.progress >= 1) f.status = 'win';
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
// 휴대폰 진동: 당길 때 세기에 따라 길게
// 히트의 손맛. s: 고기의 힘 0~1, t: 히트를 누른 뒤 흐른 초
export const hitStop = (s) => 0.06 + 0.06 * s;                                // 모두 함께 멈추는 시간
export const punchAt = (t, s) => (0.035 + 0.03 * s) * (t < 0.05 ? Math.max(0, t) / 0.05 : Math.max(0, 1 - (t - 0.05) / 0.3) ** 2);      // 화면이 다가간 정도. 확 다가갔다가 돌아온다
export const kickAt = (t, s) => (t < hitStop(s) ? 0 : Math.max(0, 1 - (t - hitStop(s)) / 0.4));      // 멈춤이 풀리며 고기가 처박히고 대가 휘는 정도 1 → 0
// 릴링: 감는 박자에 맞춰 대가 까딱인다. 줄이 팽팽할수록 화면이 천천히 다가간다(많아야 4%)
export const nodAt = (t) => 0.1 * Math.sin(t * 16);
export const closeIn = (tension) => 0.04 * Math.min(1, Math.max(0, (tension - 0.35) / 0.5));
// 드랙: 힘센 고기는 차고 나가기 0.3초 전에 대 끝이 떨린다. 터지면 0.04초 멈춘 뒤 고기 쪽으로 쏠린다
export const isTrembling = (f) => f.s > 0.3 && f.surgeLeft <= 0 && f.nextSurge > 0 && f.nextSurge < 0.3;
export const turnsSide = (surging, was, t) => surging && !was && t > 0.2;      // 얼음낚시: 차고 나가기 시작할 때마다 쪽을 바꾼다. 히트 직후의 첫 돌진은 그대로 간다
export const DRAG_STOP = 0.04;
export const lungeAt = (t) => (t < DRAG_STOP ? 0 : Math.max(0, 1 - (t - DRAG_STOP) / 0.5));
export const vibeMs = (s) => Math.round(18 + 70 * s);

// 🌊 꽁꽁축제 방류: 매시 정각부터 10분 동안 얼음 아래에 송어를 풀어 줘서 입질이 활발해요(한국 시간 기준 정각 = 어디서나 같은 정각).
// 이 시간 동안 자리를 잡은 낚시꾼 중 한 자리에서 황금 인삼 송어가 나와요. 순수 함수라 시험할 수 있어요.
export const RELEASE_MS = 10 * 60 * 1000;
export const RELEASE_BOOST = 2.4;            // 방류 중 입질 빠르기 배수
export function releaseInfo(now) {
  const HOUR = 3600000, inHour = now % HOUR;
  return { no: Math.floor(now / HOUR), active: inHour < RELEASE_MS, msLeft: Math.max(0, RELEASE_MS - inHour), msToNext: HOUR - inHour };
}

// 건물이 농부보다 카메라 쪽에 있나(반폭 half 만큼 여유). 그러면 낚시하는 동안 화면 앞을 가린다
export const inFront = (cam, who, it, half = 2.5) => { const dx = who.x - cam.x, dz = who.z - cam.z, d = Math.hypot(dx, dz); return (it.x - cam.x) * dx + (it.z - cam.z) * dz < (d + half) * d; };
// 카메라에서 사람을 보는 줄이 가게(it)의 몸통을 지나는지: 옆으로 half, 높이 high 안
export const covers = (cam, who, it, half = 3, high = 4.8) => { const dx = who.x - cam.x, dz = who.z - cam.z, d = Math.hypot(dx, dz), along = ((it.x - cam.x) * dx + (it.z - cam.z) * dz) / d, side = Math.abs((it.x - cam.x) * dz - (it.z - cam.z) * dx) / d; return along > 0 && along < d - 0.5 && side < half && cam.y + (who.y + 1 - cam.y) * Math.min(1, (along + 1) / d) < high; };
