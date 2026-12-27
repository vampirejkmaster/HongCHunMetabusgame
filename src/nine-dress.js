// 🎨 9경 여러 곳이 함께 쓰는 꾸미기: 돌의 결, 땅·길·나무판의 무늬, 프랙탈 나무, 흐르는 물. 도구는 rock.js, texture.js, tree.js, water.js
// 그래픽 품질이 '낮음'이면 amount 가 0 이고, 구역 파일은 전부터 쓰던 간단한 모습을 그린다
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { waterAmount, flowWater, fallDrops } from './water.js';
import { flowGrid } from './water-rules.js';
import { carved, boulder, rockNormal } from './rock.js';
import { noise } from './rock-rules.js';
import { fractalTree } from './tree.js';
import { SEEDS, random } from './tree-rules.js';
import { textured, groundUv, repaint } from './texture.js';
import { groundTile, pathTile, woodTile } from './texture-rules.js';
import { nearestOn } from './nine-walk.js';

export function dress({ g, many, loop }) {
  const amount = waterAmount(), grain = amount ? { normalMap: rockNormal(), vertexColors: true } : {}, live = [], paths = [], rand = random(41);      // 구역의 rand 를 쓰면 돌과 꽃의 자리가 달라진다
  const keep = (o, to = g) => { to.add(o.mesh); live.push(o); return o.mesh; };
  return {
    amount,
    // 돌 재질. stone·carve 로 만든 모양에만 쓴다(꼭짓점 색이 없는 모양에 쓰면 검게 나온다)
    rock: (color, o = {}) => makeMat(color, { ...grain, ...o }),
    // 색을 칠한 세모 그물의 재질. rocky: carve 로 만든 모양이라 돌의 결을 입힌다
    painted: (o = {}, rocky = false) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, ...o, ...(rocky && amount && { normalMap: grain.normalMap }) }),
    stone: (n = 1) => (amount ? boulder(n > 1 && amount < 1 ? 3 : n) : new THREE.DodecahedronGeometry(1, 0)),
    carve: (geo, push = () => [0, 0, 0, 1], n = amount < 1 ? 2 : 3, tile = 3.2) => (amount ? carved(geo, n, push, tile) : geo),
    wood: (mat) => (amount ? textured(mat, woodTile) : mat),
    path(mat) { if (amount) { textured(mat, pathTile); mat.transparent = true; mat.depthWrite = false; paths.push(mat); } return mat; },
    // 땅: 결을 입히고, mask(x, y, z) 0~1 만큼 두 빛깔(풀, 흙)의 부드러운 얼룩으로 섞는다
    ground(geo, mat, grass, dirt, mask) {
      if (!amount) return geo;
      const a = new THREE.Color(grass), b = new THREE.Color(dirt), mix = new THREE.Color();
      repaint(geo, (c, x, y, z) => { const k = mask(x, y, z); if (k > 0) c.lerp(mix.copy(a).lerp(b, THREE.MathUtils.smoothstep(0.7 * noise(x * 0.16 + 40, 2, z * 0.16) + 0.3 * noise(x * 0.7, 6, z * 0.7), 0.5, 0.75)), 0.65 * k); });
      groundUv(geo, 5); textured(mat, groundTile); return geo;
    },
    // 나무 { x, y, z, k }. kind: pine 침엽수, round 활엽수, cloud 납작한 솔잎 구름의 소나무. size: [둘레, 키] 배율, near: 이보다 길에 가까우면 촘촘한 나무
    plant(trees, kind, colors, bark, size = [1, 1], near = amount < 1 ? 9 : 14) {
      const skin = makeMat(bark, grain), green = colors.map((c) => makeMat(c, { vertexColors: true, side: THREE.DoubleSide })), close = trees.map((t) => nearestOn(loop, t.x, t.z).d < near), seeds = SEEDS[kind === 'pine' ? 'pine' : 'round'];
      for (const levels of [3, 2]) seeds.forEach((seed, i) => {
        const own = trees.filter((_, n) => close[n] === levels > 2 && n % seeds.length === i).map((t) => ({ x: t.x, y: t.y, z: t.z, s: [t.k * size[0], t.k * size[1], t.k * size[0]], r: t.x * 3 })); if (!own.length) return;
        const m = fractalTree(kind, seed, levels); many(m.wood, skin, own); many(m.leaf, green[i % green.length], own);
      });
    },
    // 흐르는 물. level(x, z): 자리마다 다른 물 높이, 물이 떨어지는 곳은 빨라지고 흰 거품이 인다
    water({ flow, level = null, ...o }) {
      const grid = flowGrid(flow);
      if (level) {
        grid.y = [];
        for (let i = 0, k = 0; i < grid.pos.length; i += 2, k += 4) {
          const x = grid.pos[i], z = grid.pos[i + 1], vx = grid.flow[k], vz = grid.flow[k + 1], v = Math.hypot(vx, vz) || 1, drop = Math.max(0, level(x - vx / v * 0.6, z - vz / v * 0.6) - level(x + vx / v * 0.6, z + vz / v * 0.6)), fast = 1 + Math.min(0.6, drop);
          grid.y.push(level(x, z)); grid.flow[k] *= fast; grid.flow[k + 1] *= fast; grid.flow[k + 2] = Math.min(1, grid.flow[k + 2] + Math.min(0.9, drop * 1.3));
        }
      }
      const m = keep(flowWater({ grid, y: 0, rand, ...o })); if (o.fade) m.renderOrder = -1; return m;
    },
    drops: (o, to) => keep(fallDrops({ amount, rand, ...o }), to),
    // 물에 잠긴 돌 → 물이 돌아 흐를 자리
    wet: (list, edgeOf) => list.filter((o) => edgeOf(o.x, o.z) < 0.4).map((o) => ({ x: o.x, z: o.z, r: Math.min(1.1, Math.max(o.s[0], o.s[2]) * 0.9) })),
    // 다 그린 뒤에 부른다 → 매 장면 부를 함수(time). 길은 비치는 것들 가운데 가장 먼저 그려 눈·안개를 가리지 않는다
    done() { for (const m of g.children) if (paths.includes(m.material)) m.renderOrder = -1; return (time) => { for (const o of live) o.update(time); }; },
  };
}
