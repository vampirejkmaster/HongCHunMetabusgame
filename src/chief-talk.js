// 👋 이장(게임 속 가상 인물)의 말과 서 있는 자리. 새로 입주를 받는 면에만 있다. THREE·DOM 을 쓰지 않는다 (시험: node tools/test-chief.mjs)
// 면의 특색은 residence.js 의 feature·spots 에 있는 것만 말한다. 실제 이장이나 군·면의 약속처럼 들리는 말은 쓰지 않는다.
// hello: 처음 도착했을 때 차례로 하는 말 셋. 마지막은 농협으로 보내는 말이다      again: 나중에 눌렀을 때 하는 짧은 말
export const CHIEFS = {
  duchon: {
    hello: ['어서 와요! 먼 길 오느라 애썼어요. 나는 두촌면 이장이에요. 정말 반가워요!',
      '두촌면은 산이 깊은 곳이에요. 옥수수와 채소가 자라고, 용소계곡과 가리산 자연휴양림도 있어요!',
      '자, 우리도 농사를 지어 볼까요? 먼저 <b>농협</b>에 가서 농사 재료를 사요!'],
    again: ['오늘도 힘차게 해 봐요! 물은 5~6번 주는 게 가장 좋아요!', '가리산이 궁금해요? 아래 🗺️ 지역을 누르면 홍천 9경에서 만날 수 있어요!', '산이 깊은 우리 두촌면, 천천히 둘러봐요!'],
  },
  hwachon: {
    hello: ['어서 오세요. 오느라 힘들었지요? 저는 화촌면 이장이랍니다. 만나서 참 기뻐요.',
      '화촌면은 홍천군 가운데에 있답니다. 벼와 고소한 잣을 키우고, 옛날 무덤인 고인돌도 있어요.',
      '이제 농사를 지어 볼까요? 먼저 <b>농협</b>에 가서 농사 재료를 사면 된답니다.'],
    again: ['또 와 주었군요. 오늘은 무엇을 키우고 있나요?', '물은 5~6번이면 딱 좋답니다. 너무 많이 주지는 마세요.', '잣은 잣나무 솔방울 속에 들어 있답니다. 참 고소하지요.'],
  },
  nam: {
    hello: ['허허, 왔군요! 나는 남면 이장이에요. 기다리고 있었지요. 잘 왔어요, 잘 왔어!',
      '남면은 넓은 들이 있는 마을이지요. 벼도 키우고 인삼도 키워요. 돌로 쌓은 삼층 탑도 있지요.',
      '서두르지 않아도 괜찮아요. 먼저 <b>농협</b>에 가서 농사 재료부터 사 볼까요?'],
    again: ['허허, 또 만났네요! 쉬엄쉬엄 해요.', '잡초가 보이면 얼른 뽑아 줘요. 그래야 좋은 작물이 나오지요.', '넓은 들을 보면 마음도 넓어지지요. 허허!'],
  },
};
export const hasChief = (id) => Object.hasOwn(CHIEFS, id);

// 마을 가운데 빈자리. 남쪽(+z)을 본다. 모든 면이 같은 지도를 써서 자리는 하나다
export const CHIEF_AT = { x: 2, z: 20.5, rot: 0.15 };
export const TALK_R = 3;
// 처음 도착한 사람이 내리는 자리: 이장의 양옆 앞쪽. 같은 때 온 이웃과 겹치지 않게 집터 번호마다 다르고, 이장의 얼굴(한가운데)은 가리지 않는다
export function helloSpot(slot) {
  const a = (0.6 + Math.floor(slot / 2) * 0.32) * (slot % 2 ? -1 : 1);
  return { x: CHIEF_AT.x + Math.sin(a) * 2.5, z: CHIEF_AT.z + Math.cos(a) * 2.5 };
}
// 첫인사를 할 사람인지: 첫 퀘스트 중이고, 아직 듣지 않았고, 농사를 시작하지 않은(재료도 안 산) 사람. 이미 하던 사람에게는 띄우지 않는다
export const needsHello = (data, region, farm) => hasChief(region) && data.quest === 'on' && !data.hello && !farm.plots[0].tilled && Object.values(farm.items).every((n) => !n);
// 바로 앞에 한 말(last)은 되풀이하지 않는다
export function nextLine(id, last, random = Math.random) {
  const list = CHIEFS[id].again.filter((t) => t !== last);
  return list[Math.floor(random() * list.length)];
}
