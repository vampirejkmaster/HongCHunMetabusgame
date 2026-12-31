// 실제 도로·하천 모양을 땅 위에 입히는 "스티커 판".
// 땅(지형) 위에 아주 얇고 촘촘한 투명 판을 한 장 더 깔고, 거기에 도로(흙길색)와 하천(물색)을 그림으로 칠해 붙인다.
// 모양 데이터는 tools/bake_roads_rivers.py 가 구운 src/roads-data.js (아주 작다).
// 출처: 도로 - 행정안전부 도로명주소 실폭도로(라이선스 확인 필요) / 하천 - 국토지리정보원 국가기본도 실폭하천(CC BY)
import * as THREE from 'three';
import { ROADS, RIVERS } from './roads-data.js';

// 점이 어떤 도형 안에 있는지 (바깥 테두리 안이고 구멍 밖)
function inRing(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const xi = r[i], zi = r[i + 1], xj = r[j], zj = r[j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
const inShape = (list, x, z) => {
  const X = x * 10, Z = z * 10;
  return list.some((p) => inRing(p.o, X, Z) && !p.h.some((h) => inRing(h, X, Z)));
};
export const inRiver = (x, z) => inShape(RIVERS, x, z);
export const inRoad = (x, z) => inShape(ROADS, x, z);
export const inRiverOf = (rivers, x, z) => inShape(rivers, x, z);

function paint(g, list, color, S) {
  g.fillStyle = color;
  for (const p of list) {
    g.beginPath();
    for (const r of [p.o, ...p.h]) {
      for (let i = 0; i < r.length; i += 2) {
        const px = (r[i] / 10 + 70) * S, py = (r[i + 1] / 10 + 70) * S;
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.closePath();
    }
    g.fill('evenodd');
  }
}

// 선 모양(마을 안 길·작은 물길): 정해진 너비의 굵은 선으로 칠해요
function stroke(g, lines, color, width, S) {
  g.strokeStyle = color; g.lineWidth = width * S; g.lineCap = g.lineJoin = 'round';
  for (const l of lines) {
    g.beginPath();
    for (let i = 0; i < l.length; i += 2) { const px = (l[i] / 10 + 70) * S, py = (l[i + 1] / 10 + 70) * S; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
  }
}

// data: { roads, rivers } 를 안 주면 두촌면 것. off: 길과 물을 지울 네모들 { x, z, hw, hd, rot }(가게 앞마당). parent는 판을 붙일 곳(철정리는 자기 마당 그룹)
export function buildRoadsOverlay(scene, heightAt, data = { roads: ROADS, rivers: RIVERS }, off = []) {
  const S = 8;                       // 그림 1칸당 8픽셀 (1칸=10m → 1.25m 정밀도)
  const N = 140 * S;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  stroke(g, data.streams ?? [], '#7fb3ca', 0.3, S);   // 너비 3m
  paint(g, data.rivers, '#6fa6c0', S);
  stroke(g, data.lanes ?? [], '#c9b88f', 0.4, S);     // 너비 4m
  paint(g, data.roads, '#c9b88f', S);
  for (const o of off) { g.save(); g.translate((o.x + 70) * S, (o.z + 70) * S); g.rotate(-o.rot); g.clearRect(-o.hw * S, -o.hd * S, o.hw * 2 * S, o.hd * 2 * S); g.restore(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const seg = 280;                   // 판은 땅보다 두 배 촘촘해서 언덕을 잘 따라간다
  const geo = new THREE.PlaneGeometry(140, 140, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightAt(x, z) + 0.05);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: tex, transparent: true, roughness: 1, flatShading: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  mesh.receiveShadow = true;
  mesh.name = 'roads-overlay';
  scene.add(mesh);
  return mesh;
}
