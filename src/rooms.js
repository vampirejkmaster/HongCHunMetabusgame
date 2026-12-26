// 서버 방 이름을 정하는 곳: 마을은 면마다 따로(v-<면>), 장터·5일장·군청 민원실은 모든 면이 함께 쓰는 market,
// 홍천읍·낚시터·축제는 지역 이름 그대로, 개인 농장·철정리·9경(미약골·용소계곡·살둔계곡)은 혼자(null). server/src/index.js 의 ROOM_IDS 와 맞춰야 해요.
export const VILLAGES = ['duchon', 'hwachon', 'naechon', 'seoseok', 'yeonggwimi', 'nam', 'seo', 'bukbang', 'nae'];
export function roomFor(area, face = 'duchon') {
  if (area === 'chulleong' || area === 'myfarm' || area === 'miyakgol' || area === 'yongso' || area === 'saldun' || area === 'garyeong' || area === 'sutasa' || area === 'sambong' || area === 'garisan' || area === 'geumhak' || area === 'palbong') return null;
  if (area === 'bazaar' || area === 'gmarket' || area === 'gunchung') return 'market';
  if (area === 'duchon') return `v-${VILLAGES.includes(face) ? face : 'duchon'}`;   // 모든 면이 두촌면 지도를 쓰니 area 는 'duchon' 이고, 방은 내 면
  return area;
}
