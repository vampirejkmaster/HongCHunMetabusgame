// node tools/test-toast.mjs : 줄을 던진 동안(fish-focus)에는 알림을 조이스틱·낚시 버튼 위로 올리는 규칙이 듣지 않아야 한다.
// 그 규칙은 #id 가 들어 있어 .fish-low 의 top·bottom:auto 를 이긴다. top 과 bottom 이 함께 걸리면 알림이 화면 가운데를 세로로 덮는다
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const lifts = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel, body]) => /#fish-/.test(sel) && /\.toast\s*$/.test(sel) && /\bbottom:/.test(body)).map(([, sel]) => sel.trim());
assert.equal(lifts.length, 2, '조이스틱 위, 낚시 버튼 위');
for (const sel of lifts) assert.ok(sel.includes(':not(.fish-focus)'), `줄을 던진 동안에도 듣는다: ${sel}`);
assert.match(css, /\.fish-low \.toast \{ top:[^}]*bottom: auto; \}/);
console.log('알림 자리 시험 통과');
