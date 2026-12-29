// node tools/test-reel-sound.mjs : 드랙음이 잰 특징(빠르기·길이·높이)에 맞는지, 줄 풀림이 제자리로 돌아오는지
import assert from 'node:assert/strict';
import { dragClick, dragGap, dragPower, reelTick, splashWave, hitWave, snapWave, winWave, tightBeep, looseBeep } from '../src/reel-sound-rules.js';
import { stepRun, kickSec, RUN_MAX } from '../src/fishing-rules.js';
import { random } from '../src/tree-rules.js';

const sr = 48000, r = random(3), c = dragClick(sr, r), peak = (d) => d.reduce((a, v) => Math.max(a, Math.abs(v)), 0), part = (d, a, b) => peak(d.slice(sr * a, sr * b));
for (const [n, d] of Object.entries({ c, tick: reelTick(sr, r), splash: splashWave(sr, r), hit: hitWave(sr, r), snap: snapWave(sr, r), win: winWave(sr), tight: tightBeep(sr), loose: looseBeep(sr) })) assert.ok(d.every(Number.isFinite) && peak(d) > 0.85 && peak(d) <= 0.91 && part(d, d.length / sr - 0.002, 1) < 0.06, `${n}: 크기가 맞고 끝이 뚝 끊기지 않는다`);
assert.ok(part(c, 0, 0.003) > 0.85 && part(c, 0.009, 0.03) < 0.15, '딸깍은 빨리 솟고 빨리 사라진다');
const at = (d, hz) => { let a = 0, b = 0; d.forEach((v, i) => { a += v * Math.cos(2 * Math.PI * hz * i / sr); b += v * Math.sin(2 * Math.PI * hz * i / sr); }); return Math.hypot(a, b); };
const many = (hz) => Array.from({ length: 30 }, () => at(dragClick(sr, r), hz)).reduce((a, v) => a + v, 0);
assert.ok(many(7650) > many(1500) * 10 && many(7650) > many(300) * 1.2 && many(7650) > many(13000), '7.6kHz 가 가장 큰 맑은 금속음');
const mean = (p) => { let s = 0; for (let i = 0; i < 500; i++) s += dragGap(p, r); return s / 500; };
assert.ok(Math.abs(mean(0) - 1 / 26) < 0.002 && Math.abs(mean(1) - 1 / 47) < 0.002, '1초에 26~47번');
assert.equal(dragPower(0.2), 0); assert.equal(dragPower(1), 1);
const run = { x: 0, z: 0 }, sea = () => true, pond = (x) => x < 3;
for (let i = 0; i < 20; i++) stepRun(run, 1 / 30, 1, Math.PI / 2, sea); assert.ok(run.x > 4 && Math.abs(run.z) < 1e-9, '머리 둔 쪽으로 풀린다');
for (let i = 0; i < 90; i++) stepRun(run, 1 / 30, 1, Math.PI / 2, sea); assert.ok(run.x <= RUN_MAX && !stepRun(run, 1 / 30, 1, Math.PI / 2, sea));
for (let i = 0; i < 200; i++) stepRun(run, 1 / 30, 0, 0, sea); assert.equal(run.x, 0);
for (let i = 0; i < 90; i++) { stepRun(run, 1 / 30, 1, Math.PI / 2, pond); assert.ok(pond(run.x), '땅에 오르지 않는다'); }
assert.equal(kickSec(0.1), 0); assert.ok(kickSec(0.9) > kickSec(0.4));
console.log('릴 소리 시험 통과');
