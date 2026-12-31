// 🍗 홍천치킨 주인장(게임 속 가상 인물)의 말과 서 있는 자리. THREE·DOM 을 쓰지 않는다 (시험: node tools/test-owner.mjs)
// 실제 가게나 주인의 이야기로 들리는 말(가게 역사, 재료 원산지, 맛 비교, 주인 사정)은 쓰지 않는다.
import { CHICKEN_AT, OWNER_SPOT } from './solids.js';

export const HELLO = '어서 와요! 무슨 이야기를 해 볼까요?';
const BREEZE = '오늘은 바람이 참 좋네요. 앞마당에 앉아 있기 딱이에요!';      // 비나 눈이 올 때는 하지 않는다
export const TOPICS = {
  news: { label: '🌤️ 요즘 근황', lines: [BREEZE, '앞마당을 쓸고 돌아서면 나뭇잎이 또 떨어져 있어요. 허허!',
    '손님이 웃으면서 나가면 저도 하루 종일 기분이 좋아요.', '요즘 밭일은 어때요? 쉬엄쉬엄 해요. 물도 꼭 마시고요!'] },
  chicken: { label: '🍗 치킨 이야기', lines: ['치킨은 바삭! 하는 첫입이 제일 신나지요.', '양념이냐 후라이드냐, 저도 매일 고민이에요!', '이 모자요? 치킨 모자예요. 쓰면 기분이 좋아져요!',
    '밭일하고 먹는 치킨은 두 배로 맛있는 법이지요!', '앞마당 테이블에 앉으면 주문할 수 있어요. 천천히 골라요!'] },
};
const [SIDE, FRONT] = OWNER_SPOT, sin = Math.sin(CHICKEN_AT.rot), cos = Math.cos(CHICKEN_AT.rot);
export const OWNER_AT = { x: CHICKEN_AT.x + SIDE * cos + FRONT * sin, z: CHICKEN_AT.z - SIDE * sin + FRONT * cos, rot: CHICKEN_AT.rot };
export const OWNER_R = 2.6;
// 바로 앞에 한 말(last)은 되풀이하지 않는다. sky: 지금 날씨(src/weather.js 의 kind)
export function ownerLine(topic, last, sky, random = Math.random) {
  const list = TOPICS[topic].lines.filter((t) => t !== last && !(t === BREEZE && (sky === 'rain' || sky === 'snow')));
  return list[Math.floor(random() * list.length)];
}
