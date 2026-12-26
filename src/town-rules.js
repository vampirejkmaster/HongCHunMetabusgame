// 🏫 규칙으로 짓는 마을 건물의 설계: 학교, 농협, 터미널, 치킨집, 홍천군청. 도구는 house-rules.js. THREE 를 쓰지 않는다 (시험: node tools/test-town.mjs)
// 벽 크기와 문 자리는 막히는 자리(solids.js)와 문 앞에서 하는 일(places.js, main.js)에 맞춰져 있어 바꾸지 않는다
// 재료 이름(house-rules.js 의 것에 더해): sash 새시, trim 흰 띠, brick 아랫벽, cap 지붕 테두리, deck 옥상, pane 밤에 불이 켜지지 않는 유리, sign 간판 자리, dark 짙은 쇠, tin 골철판, rust 녹
import { maker, houseFaces, SIDES } from './house-rules.js';
import { random } from './tree-rules.js';

const box = (M, m, x, y, z, w, h, d) => M.block(m, SIDES.front, x, y, z, w, h, d);
// 새시 창이나 유리문. o: 벽면까지의 거리, y: 아래쪽 높이, cols: 세로로 나눈 칸, lit: 밤에 불이 켜지는지
function opening(M, side, o, { x, y, w, h, cols = 2, bar = 0, lit = false, door = false }) {
  const at = SIDES[side], part = (a, b, bw, bh, t = 0.08, m = 'sash') => M.block(m, at, a, b, o + t / 2, bw, bh, t, false), l = x - w / 2, r = x + w / 2, g = o + 0.03;
  M.face(lit ? 'glass' : 'pane', [at(l, y, g), at(r, y, g), at(r, y + h, g), at(l, y + h, g)]);
  for (const e of [l, r]) part(e, y + h / 2, 0.07, h + 0.07); part(x, y + h, w, 0.07);
  for (let i = 1; i < cols; i++) part(l + w * i / cols, y + h / 2, 0.05, h, 0.06); if (bar) part(x, y + bar, w, 0.05, 0.06);
  if (door) for (const e of cols > 1 ? [-0.1, 0.1] : [w / 2 - 0.16]) part(x + e, y + h * 0.48, 0.035, 0.45, 0.11, 'dark'); else part(x, y - 0.03, w + 0.16, 0.06, 0.13);
}
// 옥상: 평평한 판과 둘레 테두리
function flatRoof(M, x, y, z, w, d, slab, rim) {
  box(M, 'deck', x, y + slab / 2, z, w - 0.1, slab, d - 0.1);
  for (const e of [-1, 1]) { box(M, 'cap', x + e * (w / 2 - 0.09), y + rim / 2, z, 0.18, rim, d); box(M, 'cap', x, y + rim / 2, z + e * (d / 2 - 0.09), w - 0.36, rim, 0.18); }
}
// 몸체: 기단, 벽, 아랫벽
function body(M, w, d, h, band) { box(M, 'stone', 0, 0.08, 0, w + 0.16, 0.16, d + 0.16); box(M, 'wall', 0, (h + 0.16) / 2, 0, w, h - 0.16, d); box(M, 'brick', 0, 0.16 + band / 2, 0, w + 0.05, band, d + 0.05); }

// 학교: 2층 교사. 한 층에 교실 여섯 칸, 가운데 현관과 시계
function school() {
  const w = 10, d = 3.4, h = 4.4, bay = w / 6, M = maker(h); body(M, w, d, h, 0.55); box(M, 'trim', 0, 2.32, 0, w + 0.12, 0.14, d + 0.12);
  for (const side of ['front', 'back']) {
    for (let i = 0; i <= 6; i++) { const low = side === 'front' && i === 3 ? 2.39 : 0.16; M.block('trim', SIDES[side], Math.max(-4.9, Math.min(4.9, i * bay - w / 2)), (low + h) / 2, d / 2 + 0.03, 0.2, h - low, 0.09, false); }
    for (let i = 0; i < 6; i++) { const x = (i + 0.5) * bay - w / 2; opening(M, side, d / 2, { x, y: 2.85, w: 1, h: 0.75 }); if (side === 'back' || Math.abs(i - 2.5) > 1) opening(M, side, d / 2, { x, y: 1.02, w: 1, h: 0.8, lit: side === 'front' && i < 2 }); }
  }
  for (const side of ['left', 'right']) for (const y of [1.02, 2.85]) opening(M, side, w / 2, { x: 0, y, w: 1.1, h: 0.75 });
  opening(M, 'front', d / 2, { x: 0, y: 0.16, w: 1.4, h: 1.7, lit: true, door: true }); for (const x of [-1.17, 1.17]) opening(M, 'front', d / 2, { x, y: 0.8, w: 0.5, h: 1.02, cols: 1, lit: true });
  box(M, 'trim', 0, 2.1, d / 2 + 0.45, 3, 0.14, 0.9); box(M, 'glass', 0, 2.01, d / 2 + 0.45, 0.4, 0.05, 0.2); box(M, 'stone', 0, 0.06, d / 2 + 0.3, 2.2, 0.12, 0.6);
  box(M, 'trim', 0, 4.05, d / 2 + 0.08, 0.6, 0.6, 0.08); box(M, 'sash', 0, 4.05, d / 2 + 0.13, 0.5, 0.5, 0.03); box(M, 'dark', 0, 4.12, d / 2 + 0.155, 0.04, 0.18, 0.02); box(M, 'dark', 0.06, 4.05, d / 2 + 0.155, 0.14, 0.04, 0.02);      // 시계
  flatRoof(M, 0, h, 0, w + 0.4, d + 0.4, 0.16, 0.42); return M.out;
}
// 농협: 단층, 앞으로 나온 넓은 처마와 큰 유리창
function coop() {
  const w = 7, d = 4, h = 3, o = d / 2, M = maker(h); body(M, w, d, h, 0.3);
  for (const x of [-1, 1]) for (const s of ['front', 'back']) M.block('trim', SIDES[s], x * (w / 2 - 0.13), (h + 0.16) / 2, o + 0.03, 0.26, h - 0.16, 0.1, false);
  opening(M, 'front', o, { x: -0.6, y: 0.35, w: 4.5, h: 1.55, cols: 4, bar: 1.18, lit: true }); opening(M, 'front', o, { x: 2.3, y: 0.16, w: 1.2, h: 1.84, lit: true, door: true });
  box(M, 'cap', 0, 2.55, o + 0.05, 4.6, 0.86, 0.1); box(M, 'sign', 0, 2.55, o + 0.11, 4.4, 0.68, 0.04); box(M, 'glass', 0, h - 0.03, 2.7, 5.6, 0.05, 0.12);
  for (const side of ['left', 'right']) for (const x of [-0.95, 0.95]) opening(M, side, w / 2, { x, y: 1.15, w: 1.1, h: 0.85 }); for (const x of [-2.1, 0, 2.1]) opening(M, 'back', o, { x, y: 1.3, w: 1.1, h: 0.7 });
  box(M, 'stone', 2.3, 0.06, o + 0.25, 1.5, 0.12, 0.5); flatRoof(M, 0, h, 0.4, w + 0.6, 5.2, 0.14, 0.42); return M.out;
}
// 터미널: 기와지붕을 얹은 작은 대합실(여기서는 대합실 가운데가 원점). 옆에 승강장 지붕과 긴 의자
function terminal() {
  const out = houseFaces({
    w: 4, d: 3, h: 2.6, base: 0.12, band: 0.5, roof: { w: 4.4, d: 3.4, h: 0.95, rows: 5 },
    open: [{ kind: 'door', side: 'front', x: 0.9, y: 0, w: 1.1, h: 1.9 }, { kind: 'window', side: 'front', x: -0.75, y: 0.95, w: 1.5, h: 0.9 }, { kind: 'window', side: 'left', x: 0, y: 1, w: 1.2, h: 0.8 }, { kind: 'window', side: 'back', x: -0.9, y: 1.1, w: 1, h: 0.7 }, { kind: 'window', side: 'back', x: 0.9, y: 1.1, w: 1, h: 0.7 }],
  }), M = maker(2.4);
  box(M, 'sign', -0.75, 2.17, 1.56, 1.5, 0.36, 0.1);
  for (const [x, z] of [[3, 1.4], [6.5, 1.4], [3, -0.3], [6.5, -0.3]]) { box(M, 'dark', x, 1.2, z, 0.12, 2.4, 0.12); box(M, 'stone', x, 0.08, z, 0.26, 0.16, 0.26); }
  box(M, 'dark', 4.75, 2.36, 1.4, 3.9, 0.1, 0.1); box(M, 'dark', 4.75, 2.36, -0.3, 3.9, 0.1, 0.1); box(M, 'cap', 4.75, 2.46, 0.6, 4.2, 0.12, 2.2); box(M, 'glass', 4.75, 2.38, 0.55, 1.4, 0.05, 0.12);
  for (const z of [-0.3, -0.12, 0.06]) box(M, 'wood', 4.75, 0.46, z, 3, 0.05, 0.15); for (const x of [3.6, 4.75, 5.9]) box(M, 'dark', x, 0.22, -0.12, 0.08, 0.44, 0.4);
  for (const [m, faces] of Object.entries(M.out)) (out[m] ??= []).push(...faces); return out;
}
// 치킨집: 단층 상가. 간판 그림은 chicken.js 가 붙인다
function chicken() {
  const w = 11, d = 4.6, h = 3, o = d / 2, M = maker(h); body(M, w, d, h, 0.45);
  for (const x of [-1, 1]) for (const s of ['front', 'back']) M.block('trim', SIDES[s], x * (w / 2 - 0.1), (h + 0.16) / 2, o + 0.03, 0.2, h - 0.16, 0.1, false);
  box(M, 'cap', 0, 3.1, 0.35, w + 0.3, 0.2, d + 0.9); box(M, 'deck', 0, 3.25, 0, w, 0.1, d); box(M, 'tin', 0, 3.95, 0.2 - o, w, 1.5, 0.3); box(M, 'dark', 0, 4.73, 0.2 - o, w + 0.1, 0.07, 0.38);
  for (const [x, y, rw, rh] of [[-3.6, 4.1, 2.2, 0.5], [2.4, 3.9, 1.3, 0.7]]) box(M, 'rust', x, y, 0.37 - o, rw, rh, 0.03);
  opening(M, 'front', o, { x: -3.5, y: 0.65, w: 3.4, h: 1.9, cols: 3, lit: true }); opening(M, 'front', o, { x: 0.3, y: 0.16, w: 1.1, h: 2.04, cols: 1, lit: true, door: true });
  box(M, 'door', -1, 1.18, o + 0.04, 1.2, 2.04, 0.08); for (const x of [-1.62, -0.35]) box(M, 'sash', x, 1.22, o + 0.05, 0.08, 2.12, 0.1); box(M, 'dark', -0.6, 1.1, o + 0.1, 0.05, 0.2, 0.05);
  box(M, 'blue', 3.7, 1.35, o + 0.04, 3.4, 2.3, 0.1); for (const y of [0.18, 2.52]) box(M, 'sash', 3.7, y, o + 0.05, 3.5, 0.06, 0.12);
  for (let i = 0; i < 9; i++) box(M, 'glass', -5 + i * 0.85, 2.64, 3.12, 0.12, 0.12, 0.12);      // 큰 간판 밑의 전구
  for (const side of ['left', 'right']) for (const x of [-1.1, 1.1]) opening(M, side, w / 2, { x, y: 1.2, w: 1, h: 0.8 }); for (const x of [-3.8, 0, 3.8]) opening(M, 'back', o, { x, y: 1.4, w: 1, h: 0.7 });
  box(M, 'dark', w / 2 + 0.1, 2.6, -1.9, 0.16, 3.2, 0.16); box(M, 'dark', w / 2 + 0.1, 4.25, -1.9, 0.3, 0.1, 0.3); return M.out;      // 주방 연통
}
// 홍천군청: 가로로 긴 유리벽과 층 사이 흰 띠, 가운데 현관. 로고·둥근 장식·안테나는 hongcheon.js 가 붙인다
function office() {
  const w = 30, d = 8, M = maker(6.5), rand = random(17), floors = [[0.2, 2.65], [3.15, 5.8]];
  box(M, 'stone', 0, 0.1, 0, w + 0.3, 0.2, d + 0.3); box(M, 'trim', 0, 2.9, 0, 31, 0.5, 8.6); box(M, 'trim', 0, 6.15, 0, 31, 0.7, 8.8);
  for (const side of Object.keys(SIDES)) {
    const at = SIDES[side], long = side === 'front' || side === 'back', W = long ? w : d, o = (long ? d : w) / 2, n = long ? 20 : 5, cell = W / n;
    for (const [y0, y1] of floors) {
      for (let i = 0; i < n; i++) { const l = i * cell - W / 2, hall = side === 'front' && y0 < 1 && Math.abs(l + cell / 2) < 3; M.face(hall || rand() < 0.3 ? 'glass' : 'pane', [at(l, y0, o), at(l + cell, y0, o), at(l + cell, y1, o), at(l, y1, o)]); }
      for (let i = 0; i <= n; i++) if (!long || i % 4) M.block('dark', at, i * cell - W / 2, (y0 + y1) / 2, o + 0.03, 0.08, y1 - y0, 0.08, false);
      M.block('dark', at, 0, y0 + 0.75, o + 0.02, W, 0.07, 0.06, false); M.block('sill', at, 0, y0 + 0.3, o + 0.02, W, 0.6, 0.05, false);
    }
    if (long) for (let i = 0; i <= n; i += 4) M.block('trim', at, Math.max(-14.75, Math.min(14.75, i * cell - W / 2)), 2.9, o + 0.1, 0.5, 5.8, 0.24, false);      // 흰 기둥
  }
  for (const e of [-1, 1]) box(M, 'trim', e * 15.4, 6.62, 0, 0.2, 0.26, 8.8); box(M, 'trim', 0, 6.62, -4.3, 30.6, 0.26, 0.2);      // 앞쪽 턱은 로고를 가려 두지 않는다
  box(M, 'deck', 0, 6.52, 0, 30.6, 0.04, 8.4);
  box(M, 'trim', 0, 7.3, 0, 10, 1.6, 5); box(M, 'cap', 0, 8.1, 0, 10.4, 0.14, 5.4);
  // 현관: 지붕, 두 기둥, 유리문, 계단
  box(M, 'trim', 0, 3.4, 5.4, 6, 0.4, 3); box(M, 'cap', 0, 3.63, 5.4, 6.2, 0.08, 3.2); box(M, 'glass', 0, 3.18, 5.6, 2.6, 0.05, 0.3);
  for (const x of [-2.6, 2.6]) { box(M, 'trim', x, 1.6, 6.5, 0.4, 3.2, 0.4); box(M, 'stone', x, 0.6, 6.5, 0.54, 0.4, 0.54); }
  box(M, 'dark', 0, 1.55, 4.1, 3.7, 1.75, 0.08); for (const x of [-0.85, 0.85]) opening(M, 'front', 4.14, { x, y: 0.7, w: 1.6, h: 1.6, lit: true, door: true });
  for (let i = 0; i < 4; i++) box(M, 'stone', 0, 0.1 + i * 0.2, 7.4 - i * 0.7, 7, 0.2, 1.1);
  return M.out;
}

const BASE = { stone: '#a39d90', sash: '#f3f1ea', dark: '#59606a', glass: '#a9cbe0', pane: '#a9cbe0', deck: '#8f9089' };
export const TOWN = {
  school: { build: school, colors: { ...BASE, wall: '#f1ead8', brick: '#c08468', trim: '#fbf7ec', cap: '#c8664a' } },
  coop: { build: coop, colors: { ...BASE, wall: '#e9e4d6', brick: '#8f9a8c', trim: '#f7f3ea', cap: '#5d7d6a', sign: '#f7f3ea' } },
  terminal: { build: terminal, colors: { ...BASE, wall: '#efe2c4', wood: '#8a6240', door: '#8a6440', frame: '#6e5232', roof: '#6f6a7a', ridge: '#57535f', cap: '#6f6a7a', sign: '#d9a441' } },
  chicken: { build: chicken, colors: { ...BASE, wall: '#f1ede2', brick: '#b9a58c', trim: '#fbf7ec', cap: '#6f6a60', deck: '#e4dcc6', tin: '#e4dcc6', rust: '#b98b5e', door: '#5b4f45', blue: '#1f3f9e' } },
  office: { build: office, colors: { ...BASE, stone: '#b9b5aa', trim: '#f2f0ea', dark: '#4a5560', glass: '#7f9fb3', pane: '#7f9fb3', sill: '#6b8698', cap: '#d9d6cc', deck: '#a9aaa4' } },
};
