// 화촌면 구성포리: 건물이 일렬로 서고, 시작 위치가 건물 줄 앞쪽 경계 안에 있는지만 본다
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/hwachon.js', import.meta.url), 'utf8');
const n = [...src.matchAll(/\{ icon: /g)].length;
assert(n >= 2, '명소가 둘 이상');
const gap = +src.match(/GAP = (\d+)/)[1], bound = +src.match(/minX: HW\.cx - (\d+)/)[1];
assert((n - 1) / 2 * gap + 7 < bound, '건물이 경계 안에 들어온다');
assert(!/roads-data|terrain-data/.test(src), '실제 지도 자료를 쓰지 않는다');
console.log('hwachon ok', n);
