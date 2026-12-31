// node tools/test-sound.mjs : 곳마다 맞는 음악이 골라지고 소리 파일이 모두 있는지
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createSound, EFFECTS, SONGS, songFor } from '../src/sound.js';
const want = { duchon: 'main', myfarm: 'main', hongcheon: 'main', gunchung: 'main', chulleong: 'main', bazaar: 'market', gmarket: 'market', fishing: 'river', festival: 'river', miyakgol: null, yongso: null, saldun: null, garyeong: null, sutasa: null, sambong: null, garisan: null, geumhak: null, palbong: null };
for (const [area, song] of Object.entries(want)) assert.equal(songFor(area), song, area);
// 홍천치킨 앞: 가까우면 장터 음악, 경계에서 자꾸 바뀌지 않는다
assert.equal(songFor('duchon', 11, 'main'), 'market'); assert.equal(songFor('duchon', 14, 'main'), 'main'); assert.equal(songFor('duchon', 14, 'market'), 'market'); assert.equal(songFor('duchon', 17, 'market'), 'main');
assert.equal(songFor('myfarm', 0), 'main');
for (const s of [...Object.values(SONGS), ...Object.values(EFFECTS)]) assert.ok(existsSync(new URL('../' + s.url, import.meta.url)), s.url);
for (const e of Object.values(EFFECTS)) assert.ok(e.duck <= 1 && e.vol > 0);
assert.ok(EFFECTS.till.vol < 0.2 && EFFECTS.till.duck === 1, '밭 가는 소리는 음악보다 작게');
// 쉬는 의자와 버스: 가짜 소리 장치로 순서만 본다. 버스 곡은 다른 곡 뒤에 미리 받고, 의자 곡은 미리 받지 않고 흘려 튼다
{ const got = [], live = [], tapes = [], ears = {}; let fail = false, broken = false, clock = 0;
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime(v) { this.value = v; } });
  const box = () => ({ gain: param(), connect() {} });
  globalThis.window = { AudioContext: class { state = 'running'; currentTime = 0; createGain = box; decodeAudioData = async (b) => ({ url: b.url, duration: 1 });
    createMediaElementSource() { if (broken) throw new Error('소리 장치'); return box(); }
    createBufferSource() { const s = { ...box(), start(_, at) { s.at = at; live.push(s); }, stop() { s.off = true; } }; return s; } } };
  globalThis.Audio = class { paused = true; currentTime = 0; error = null; constructor(url) { this.url = url; tapes.push(this); } play() { if (fail) { this.error = {}; return Promise.reject(new Error('못 받음')); } this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } };
  globalThis.fetch = async (url) => { got.push(url); return { ok: true, arrayBuffer: async () => ({ slice: () => ({ url }) }) }; };
  globalThis.addEventListener = (k, f) => { ears[k] = f; }; globalThis.document = { hidden: false };
  Object.defineProperty(globalThis, 'performance', { value: { now: () => clock }, configurable: true });
  const rest = () => new Promise((r) => setTimeout(r, 5)), on = () => live.filter((s) => !s.off).map((s) => s.buffer.url), s = createSound();
  s.enable(true); assert.equal(got.length, 0, '누르기 전에는 아무것도 받지 않는다'); ears.click(); await rest();
  assert.equal(got.at(-1), SONGS.bus.url); assert.ok(!got.includes(SONGS.rest.url));
  s.music('main'); await rest(); s.music('bus'); assert.deepEqual(on(), [SONGS.bus.url], '버스 곡은 풀 틈 없이 곧바로 나온다'); assert.ok(!live.at(-1).loop && live.at(-1).at === 0);
  s.music('main'); await rest(); assert.deepEqual(on(), [SONGS.main.url]); assert.ok(live.at(-1).loop);
  s.music('rest'); assert.ok(!tapes[0].paused && tapes[0].loop, '누른 그 자리에서 곧바로 튼다'); assert.deepEqual(on(), []); await rest();
  tapes[0].currentTime = 50; tapes[0].pause(); s.music('rest'); assert.ok(!tapes[0].paused && tapes[0].currentTime === 50, '전화로 멈추면 그 자리부터'); await rest();
  document.hidden = true; s.music(null); await rest(); assert.ok(tapes[0].paused, '화면을 내리면 멈춘다'); document.hidden = false;
  s.music('rest'); await rest(); assert.ok(!tapes[0].paused && tapes.length === 1); s.enable(false); assert.equal(s.song, null, '소리 끄기'); s.enable(true);
  s.music('rest'); await new Promise((r) => setTimeout(r, 1300)); assert.ok(!tapes[0].paused, '곧바로 다시 앉으면 앞서 멈추려던 것이 끄지 않는다');
  s.music('main'); await rest(); fail = true; s.music('rest'); await rest(); assert.equal(s.song, null); s.music('main'); await rest(); assert.deepEqual(on(), [SONGS.main.url], '의자 음악을 못 받아도 마을 음악은 나온다');
  s.music('rest'); await rest(); assert.equal(tapes.length, 1, '10초 안에는 다시 받지 않는다'); clock += 10001; broken = true; s.music('rest'); await rest(); assert.equal(s.song, null, '소리 장치가 막혀도 게임은 이어진다');
  broken = fail = false; clock += 10001; s.music('rest'); await rest(); assert.equal(s.song, 'rest'); }
console.log('sound ok');
