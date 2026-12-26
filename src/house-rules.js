// 🏠 규칙으로 짓는 건물(프로시저럴 모델링)의 설계: 폭·깊이·높이·지붕·문과 창문을 적으면 네모 면의 목록을 돌려준다. THREE 를 쓰지 않는다 (시험: node tools/test-house.mjs)
// 면 하나 = { p: [네 꼭짓점], uv: [네 무늬 자리], c: [네 밝기] }. 꼭짓점은 바깥에서 볼 때 왼쪽 아래부터 시계 반대 방향
// 재료 이름: wall 벽, stone 기단·굴뚝, wood 기둥·처마, door 문, glass 유리, frame 창틀, roof 기와, ridge 용마루

// 내 집. 겉 크기와 문·창문 자리는 막히는 자리(solids.js)와 이름표(home.js)에 맞춰져 있어 바꾸지 않는다
export const MY_HOUSE = {
  w: 3.2, d: 2.6, h: 1.9, base: 0.16, band: 0.36,
  roof: { w: 3.68, d: 3.12, h: 1.3, rows: 6 },
  open: [
    { kind: 'door', side: 'front', x: 0.6, y: 0, w: 0.7, h: 1.3 }, { kind: 'window', side: 'front', x: -0.7, y: 0.8, w: 0.7, h: 0.6 },
    { kind: 'window', side: 'left', x: 0, y: 0.8, w: 0.8, h: 0.6 }, { kind: 'window', side: 'right', x: 0, y: 0.8, w: 0.8, h: 0.6 }, { kind: 'window', side: 'back', x: -0.6, y: 0.9, w: 0.6, h: 0.45 },
  ],
  chimney: { x: -0.95, z: -0.6, w: 0.34, top: 3.2 },
};
const SIZE = { wall: 1.6, wood: 1.2 }, GRAIN = { wood: 1, door: 1, frame: 1 };      // 무늬 한 장의 크기(m, 없으면 1), 결이 긴 쪽을 따라가는 재료
// 벽면마다 (벽을 따라, 높이, 벽 밖으로) → 자리
export const SIDES = { front: (a, y, o) => [a, y, o], back: (a, y, o) => [-a, y, -o], right: (a, y, o) => [o, y, -a], left: (a, y, o) => [-o, y, a] };

// 미리 칠해 두는 그늘(밝기 0~1): 처마 바로 밑이 가장 어둡고 땅에 닿는 곳도 조금 어둡다. 지붕 위는 그대로
export const shadeAt = (h, y) => (y >= h ? 1 : (1 - 0.5 * Math.exp((y - h) / 0.2)) * (1 - 0.28 * Math.exp(-Math.max(0, y) / 0.12)));

// 면을 모으는 도구. h: 처마 높이(그늘의 기준). 다른 건물(town-rules.js)도 함께 쓴다
export function maker(h) {
  const out = {}, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  function face(m, p, uv) {
    if (!uv) { const size = SIZE[m] ?? 1, u = Math.max(len(p[0], p[1]), len(p[3], p[2])) / size, v = Math.max(len(p[0], p[3]), len(p[1], p[2])) / size; uv = GRAIN[m] && v > u ? [[0, 0], [0, u], [v, u], [v, 0]] : [[0, 0], [u, 0], [u, v], [0, v]]; }
    // 서 있는 긴 면은 그늘이 부드럽게 번지도록 높이에 따라 나눈다
    const y0 = p[0][1], y1 = p[3][1], cut = m === 'roof' || m === 'ridge' || p[1][1] !== y0 || p[2][1] !== y1 || y1 > h ? undefined : [0.3, h - 0.6, h - 0.25].find((y) => y > y0 + 0.02 && y < y1 - 0.02);
    if (cut) {
      const t = (cut - y0) / (y1 - y0), mix = (a, b) => a.map((v, i) => v + (b[i] - v) * t), L = mix(p[0], p[3]), R = mix(p[1], p[2]), l = mix(uv[0], uv[3]), r = mix(uv[1], uv[2]);
      face(m, [p[0], p[1], R, L], [uv[0], uv[1], r, l]); face(m, [L, R, p[2], p[3]], [l, r, uv[2], uv[3]]); return;
    }
    (out[m] ??= []).push({ p, uv, c: p.map((q) => (m === 'roof' || m === 'ridge' ? 1 : shadeAt(h, q[1]))) });
  }
  // 가운데가 (a, y, o) 인 상자. at: 자리를 돌려주는 함수(벽면). 가로 w, 높이 tall, 두께 t. back: 벽에 붙어 안 보이는 뒷면은 뺀다
  function block(m, at, a, y, o, w, tall, t, back = true) {
    const [l, r, b, c, n, f] = [a - w / 2, a + w / 2, y - tall / 2, y + tall / 2, o - t / 2, o + t / 2];
    face(m, [at(l, b, f), at(r, b, f), at(r, c, f), at(l, c, f)]); if (back) face(m, [at(r, b, n), at(l, b, n), at(l, c, n), at(r, c, n)]);
    face(m, [at(r, b, f), at(r, b, n), at(r, c, n), at(r, c, f)]); face(m, [at(l, b, n), at(l, b, f), at(l, c, f), at(l, c, n)]);
    face(m, [at(l, c, f), at(r, c, f), at(r, c, n), at(l, c, n)]); face(m, [at(l, b, n), at(r, b, n), at(r, b, f), at(l, b, f)]);
  }
  // a 에서 b 로 비스듬히 놓인 막대. 폭 bw, 높이 bh (a, b 는 밑면 가운데)
  function beam(m, a, b, bw, bh) {
    const dx = b[0] - a[0], dz = b[2] - a[2], k = bw / 2 / Math.hypot(dx, dz), at = (p, s, up) => [p[0] - dz * k * s, p[1] + up, p[2] + dx * k * s];
    const [al, ar, bl, br, Al, Ar, Bl, Br] = [at(a, -1, 0), at(a, 1, 0), at(b, -1, 0), at(b, 1, 0), at(a, -1, bh), at(a, 1, bh), at(b, -1, bh), at(b, 1, bh)];
    face(m, [Al, Ar, Br, Bl]); face(m, [ar, br, Br, Ar]); face(m, [bl, al, Al, Bl]); face(m, [br, bl, Bl, Br]);
  }
  return { out, face, block, beam };
}

export function houseFaces(spec) {
  const { w, d, h, base, band, roof, open, chimney } = spec, { out, face, block, beam } = maker(h), mid = SIDES.front, outOf = (s) => (s === 'front' || s === 'back' ? d : w) / 2, wide = (s) => (s === 'front' || s === 'back' ? w : d);
  // 몸체: 기단, 벽, 아랫벽 띠, 네 모서리 기둥, 처마 밑 도리
  block('stone', mid, 0, base / 2, 0, w + 0.16, base, d + 0.16); block('wall', mid, 0, (h + base) / 2, 0, w, h - base, d); block('stone', mid, 0, base + band / 2, 0, w + 0.05, band, d + 0.05);
  for (const x of [-1, 1]) for (const z of [-1, 1]) block('wood', mid, x * (w / 2 - 0.05), (h + base) / 2, z * (d / 2 - 0.05), 0.16, h - base, 0.16);
  for (const s of Object.keys(SIDES)) {
    const o = outOf(s), W = wide(s), eave = (s === 'front' || s === 'back' ? roof.d : roof.w) / 2 - o, n = Math.max(2, Math.round(W / 0.34));
    block('wood', SIDES[s], 0, h - 0.17, o, W, 0.12, 0.1);
    for (let i = 0; i < n; i++) block('wood', SIDES[s], ((i + 0.5) / n - 0.5) * W, h - 0.065, o + eave / 2 - 0.02, 0.07, 0.07, eave - 0.02);      // 서까래 끝
  }
  // 문과 창문: 틀, 살, 유리, 창턱. 문 앞에는 디딤돌
  for (const { kind, side, x, y, w: ow, h: oh } of open) {
    const at = SIDES[side], o = outOf(side), y0 = kind === 'door' ? base : y, y1 = y + oh, my = (y0 + y1) / 2, H = y1 - y0, part = (m, a, b, bw, bh, t, lift = 0) => block(m, at, a, b, o + lift + t / 2, bw, bh, t);
    for (const e of [-1, 1]) part('frame', x + e * (ow / 2 + 0.035), my, 0.07, H + 0.14, 0.09); part('frame', x, y1 + 0.035, ow, 0.07, 0.09);
    if (kind === 'door') {
      part('door', x, my, ow, H, 0.05); part('glass', x, y1 - 0.26, ow - 0.24, 0.3, 0.012, 0.05); for (const e of [-1, 0, 1]) part('frame', x + e * (ow - 0.24) / 3, y1 - 0.26, 0.025, 0.3, 0.03, 0.05); part('frame', x, y1 - 0.26, ow - 0.24, 0.025, 0.03, 0.05);
      part('stone', x - ow / 2 + 0.12, y0 + H * 0.45, 0.05, 0.12, 0.04, 0.05); block('stone', at, x, 0.05, o + 0.24, ow + 0.2, 0.1, 0.3);
    } else {
      part('glass', x, my, ow, H, 0.03); part('frame', x, my, 0.035, H, 0.06); part('frame', x, my, ow, 0.035, 0.06); part('frame', x, y0 - 0.03, ow + 0.22, 0.06, 0.15);
    }
  }
  // 지붕: 아래에서 위로 겹쳐 얹은 기와 줄(우진각). t 는 용마루 0 → 처마 1
  const X = roof.w / 2, Z = roof.d / 2, rx = Math.max(0.15, X - Z), LIFT = 0.05, half = (t) => [rx + (X - rx) * t, Z * t], top = (t) => h + roof.h * (1 - t) ** 1.12;
  for (const s of Object.keys(SIDES)) {
    const at = SIDES[s], long = s === 'front' || s === 'back';
    for (let i = 0; i < roof.rows; i++) {
      const t0 = i / roof.rows, t1 = (i + 1) / roof.rows, [a0, o0] = long ? half(t0) : half(t0).reverse(), [a1, o1] = long ? half(t1) : half(t1).reverse(), y0 = top(t0), y1 = top(t1) + LIFT, foot = i === roof.rows - 1 ? 0.07 : 0;
      face('roof', [at(-a1, y1, o1), at(a1, y1, o1), at(a0, y0, o0), at(-a0, y0, o0)], [[-a1 * 2, 0], [a1 * 2, 0], [a0 * 2, 1], [-a0 * 2, 1]]);
      face('roof', [at(-a1, y1 - LIFT - foot, o1), at(a1, y1 - LIFT - foot, o1), at(a1, y1, o1), at(-a1, y1, o1)], [[-a1 * 2, 0], [a1 * 2, 0], [a1 * 2, 0.08], [-a1 * 2, 0.08]]);      // 기와의 앞면
    }
  }
  face('wood', [[-X, h - 0.02, -Z], [X, h - 0.02, -Z], [X, h - 0.02, Z], [-X, h - 0.02, Z]]);      // 처마 밑면
  block('ridge', mid, 0, top(0) + 0.04, 0, rx * 2 + 0.24, 0.14, 0.16);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) {      // 네 귀를 따라 내려오는 마루
    const end = (t) => { const [x, z] = half(t); return [sx * x, top(t) - 0.02, sz * z]; }; beam('ridge', end(i / 3), end((i + 1) / 3), 0.15, 0.13);
  }
  if (chimney) { const { x, z, w: cw, top: ct } = chimney; block('stone', mid, x, (h + ct - 0.1) / 2, z, cw, ct - 0.1 - h, cw); block('stone', mid, x, ct - 0.05, z, cw + 0.1, 0.1, cw + 0.1); }
  return out;
}
