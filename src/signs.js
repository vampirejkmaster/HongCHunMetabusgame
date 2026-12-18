// 🪧 간판: 캔버스에 글자를 그려 만든 그림을 판자에 붙여요 (앞뒤 양면). 큰 글씨라 멀리서도 읽혀요.
import * as THREE from 'three';

export function makeSign(text, { w = 4.2, h = 1.2, bg = '#2f78c0', fg = '#ffffff', edge = '#f4efe2' } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext('2d');
  g.fillStyle = edge; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = bg; g.fillRect(12, 12, c.width - 24, c.height - 24);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.strokeRect(24, 24, c.width - 48, c.height - 48);
  let size = c.height * 0.56; g.font = `900 ${size}px "Noto Sans KR", "Malgun Gothic", sans-serif`;
  while (g.measureText(text).width > c.width - 70 && size > 20) { size -= 4; g.font = `900 ${size}px "Noto Sans KR", "Malgun Gothic", sans-serif`; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = size * 0.12; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeText(text, c.width / 2, c.height / 2 + 3);
  g.fillStyle = fg; g.fillText(text, c.width / 2, c.height / 2 + 3);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const grp = new THREE.Group();
  for (const side of [0, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.position.z = side ? -0.07 : 0.07; m.rotation.y = side ? Math.PI : 0; grp.add(m);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), new THREE.MeshBasicMaterial({ color: '#6e5232' }));
  grp.add(back);
  return grp;
}
