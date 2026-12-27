// 📸 잡은 물고기 카드: 낚싯대와 물고기를 들고 크기를 보여 주는 그림. 새 기록이면 이미지로 저장할 수 있어요.
import { SPECIES, GOLD_REWARD } from './fish-data.js';

const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';

function drawFish(g, id, x, y, len, flip = 1) {
  const sp = SPECIES[id];
  g.save(); g.translate(x, y); g.scale(flip, 1);
  g.fillStyle = sp.color;
  g.beginPath(); g.ellipse(0, 0, len / 2, len / 5, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-len / 2 + 2, 0); g.lineTo(-len / 2 - len * 0.18, -len / 6); g.lineTo(-len / 2 - len * 0.18, len / 6); g.closePath(); g.fill();   // 꼬리
  g.beginPath(); g.moveTo(-len * 0.1, -len / 5 + 1); g.lineTo(len * 0.05, -len / 3.2); g.lineTo(len * 0.18, -len / 5 + 3); g.closePath(); g.fill();                // 등지느러미
  g.fillStyle = sp.spot;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(-len * 0.28 + i * len * 0.11, -len * 0.04 + (i % 2) * len * 0.05, len * 0.028, len * 0.028, 0, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.beginPath(); g.arc(len * 0.33, -len * 0.04, len * 0.04, 0, 7); g.fill();
  g.fillStyle = '#222'; g.beginPath(); g.arc(len * 0.34, -len * 0.04, len * 0.02, 0, 7); g.fill();
  g.restore();
}
// 간단한 낚시꾼: 둥근 머리 + 모자 + 몸 + 팔로 낚싯대를 쥐고 물고기를 매단 모습
function drawAngler(g, x, y, look, fishId, cm) {
  g.fillStyle = look.shirt; g.fillRect(x - 22, y - 70, 44, 60);
  g.fillStyle = '#3f5a7a'; g.fillRect(x - 22, y - 20, 44, 28); g.fillRect(x - 20, y + 8, 16, 26); g.fillRect(x + 4, y + 8, 16, 26);
  g.fillStyle = '#f0c9a0'; g.beginPath(); g.arc(x, y - 92, 24, 0, 7); g.fill();
  g.fillStyle = '#222'; g.beginPath(); g.arc(x - 8, y - 94, 3, 0, 7); g.arc(x + 8, y - 94, 3, 0, 7); g.fill();
  g.strokeStyle = '#a0603a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 88, 9, 0.2, Math.PI - 0.2); g.stroke();
  if (look.hat) { g.fillStyle = '#b8864e'; g.beginPath(); g.ellipse(x, y - 108, 38, 9, 0, 0, 7); g.fill(); g.fillRect(x - 20, y - 128, 40, 22); }
  else { g.fillStyle = '#4a3a2a'; g.beginPath(); g.arc(x, y - 100, 24, Math.PI, 0); g.fill(); }
  // 낚싯대: 오른팔에서 위로
  g.strokeStyle = '#2f5d50'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 22, y - 52); g.lineTo(x + 120, y - 170); g.stroke();
  g.strokeStyle = look.shirt; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 18, y - 62); g.lineTo(x + 32, y - 50); g.stroke();
  g.strokeStyle = '#eee'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 120, y - 170); g.lineTo(x + 120, y - 60); g.stroke();
  // 왼팔은 크기를 재듯 옆으로
  g.strokeStyle = look.shirt; g.lineWidth = 14; g.beginPath(); g.moveTo(x - 20, y - 60); g.lineTo(x - 40, y - 40); g.stroke();
  const len = Math.max(50, Math.min(170, cm * 2.4));
  g.save(); g.translate(x + 120, y - 60 + len * 0.12); g.rotate(Math.PI / 2); drawFish(g, fishId, len / 2, 0, len, 1); g.restore();
}

// canvas 에 카드를 그린다. info: { id, cm, scene: 'river'|'ice', look, isNew, gold, photo } photo 가 있으면(3D 물고기를 든 게임 화면) 그림 대신 쓴다
export function drawCatchCard(canvas, info) {
  canvas.height = info.photo ? 600 : 320;
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  const ice = info.scene === 'ice';
  const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, ice ? '#cfe6f5' : '#bfe0ee'); grd.addColorStop(1, ice ? '#f2f8fc' : '#8fb87a');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.fillStyle = ice ? '#e4f0f8' : '#6fa7b8'; g.fillRect(0, H * 0.62, W, H * 0.38);
  if (info.gold) { g.fillStyle = 'rgba(255,214,90,.35)'; g.beginPath(); g.arc(W * 0.62, H * 0.42, 120, 0, 7); g.fill(); }
  if (info.photo) g.drawImage(info.photo, 0, 0, W, H); else drawAngler(g, W * 0.3, H * 0.78, info.look, info.id, info.cm);
  const sp = SPECIES[info.id];
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(12, 12, W - 24, 46);
  g.fillStyle = '#2b3b2b'; g.font = `bold 26px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(`${sp.name}  ${info.cm}cm`, 24, 36);
  if (info.isNew) { g.fillStyle = '#d9453a'; g.textAlign = 'right'; g.fillText('🏆 신기록!', W - 24, 36); }
  // 자: 눈금으로 크기를 보여 준다
  const rx = 24, ry = H - 34, rw = W - 48;
  g.fillStyle = '#f4d58a'; g.fillRect(rx, ry, rw, 20);
  g.fillStyle = '#6a5320'; g.font = `12px ${FONT}`; g.textAlign = 'center';
  const maxCm = 100;
  for (let c = 0; c <= maxCm; c += 5) { const x = rx + (rw * c) / maxCm; g.fillRect(x, ry, 1, c % 10 === 0 ? 12 : 7); if (c % 20 === 0) g.fillText(String(c), x, ry + 16); }
  g.fillStyle = '#d9453a'; g.fillRect(rx + (rw * Math.min(info.cm, maxCm)) / maxCm - 2, ry - 8, 4, 36);
  g.fillStyle = 'rgba(0,0,0,.45)'; g.font = `11px ${FONT}`; g.textAlign = 'right'; g.fillText('홍천 한 달 살이', W - 12, H - 40);
}

export function saveCardImage(canvas, name) {
  return new Promise((res) => canvas.toBlob((b) => {
    if (!b) { res(false); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${name}.png`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); res(true);
  }, 'image/png'));
}
export { GOLD_REWARD };
