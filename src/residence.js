// 🏠 주소지(입주한 면). 처음 접속하면 군청 ③ 주소지 이전 창구에서 지낼 면을 한 번 고르고, 그 뒤로는 그 면만 열려요.
// 면 특징·명소는 한국민족문화대백과 「홍천군」(encykorea.aks.ac.kr/Article/E0064461) 서술을 짧게 줄인 거예요(2015년 기준 서술이라 지금과 다를 수 있어요).
// 각 면의 지도는 지금은 모두 두촌면 지도와 같아요. 면별 지도 파일을 받으면 MAP_OF 만 바꾸면 돼요(교체 자리).
export const TRANSFER_COST = 10000;          // 주소지 이전(추후 기능) 비용. 지금은 안내 문구와 상수만 있어요.
export const MAP_OF = () => 'duchon';        // 면 id → 지도 id. 면별 지도가 생기면 여기서 갈라요

// 철정리는 입주 대상이 아니라서 여기 없어요(별도 마당). feature 는 30자 안쪽.
// open: 새 입주를 받는 면. 없는 면은 준비 중이라 새로 고를 수 없지만, 이미 사는 사람이 있으니 목록에서 지우지 않는다
export const MYEON = [
  { id: 'hwachon', name: '화촌면', open: true, feature: '군 중앙의 벼농사·잣 재배 마을', spots: ['군업리 아양정', '군업리 지석묘군'] },
  { id: 'duchon', name: '두촌면', open: true, feature: '산 깊은 북부, 옥수수·고랭지채소 고장', spots: ['역내리 용소계곡', '가리산 자연휴양림', '철정리 북창농촌관광휴양원'] },
  { id: 'naechon', name: '내촌면', feature: '내촌천 따라 벼·메밀·버섯을 키우는 마을', spots: ['화상대리 물골안 유원지', '물걸리 석조여래좌상', '팔렬각'] },
  { id: 'seoseok', name: '서석면', feature: '군내 벼농사 1위, 인삼·산채의 고장', spots: ['서봉사 유원지', '모둘자리 관광농원', '풍암리 김학균가옥'] },
  { id: 'yeonggwimi', name: '영귀미면', feature: '공작산을 품은 수타사 계곡 마을', spots: ['수타사', '공작산·수타사계곡', '수타사 관광지'] },
  { id: 'nam', name: '남면', open: true, feature: '벼·인삼을 키우는 군 서남쪽 평야 마을', spots: ['양덕원리 삼층석탑'] },
  { id: 'seo', name: '서면', feature: '홍천강과 청평호가 만나는 팔봉산 마을', spots: ['팔봉산 관광지', '마곡 유원지', '모곡리 남궁억 묘'] },
  { id: 'bukbang', name: '북방면', feature: '벼·잣·약초·산채가 나는 북서쪽 마을', spots: ['매곡리 홍천온천', '성동리 강재구공원', '하화계리 중석기유적지'] },
  { id: 'nae', name: '내면', feature: '계방산·오대산 아래 고랭지 산악 마을', spots: ['삼봉자연휴양림', '내린천 모래소 유원지', '명개리 열목어 서식지'] },
];
// 주민등록 때 고르는 캐릭터. 고르기가 생기기 전에 입주한 사람은 기록이 없어 남성이다
export const WHO = { man: { name: '남성', nick: '홍이' }, woman: { name: '여성', nick: '청이' } };
export const whoOf = (v) => (v === 'woman' ? 'woman' : 'man');
export const faceImg = (who, emote = 'basic') => `assets/images/emote-${who === 'woman' ? 'woman-' : ''}${emote}.webp`;
export const myeonOf = (id) => MYEON.find((m) => m.id === id) || null;
export const CLOSED_MSG = '해당 면은 아직 개발 진행 중입니다';
export const isMyeon = (id) => !!myeonOf(id);

// save: { data, write(patch) }. 저장 모양: save.data.residence = { region, who, at, history: [{ region, at }], v: 1 }
// history 는 나중에 주소지 이전 기능을 붙일 때 이전 기록을 쌓는 자리예요.
export function createResidence(save, now = () => Date.now()) {
  const raw = save.data.residence;
  let rec = raw && typeof raw === 'object' && isMyeon(raw.region) ? raw : null;
  const api = {
    get region() { return rec ? rec.region : null; },
    get at() { return rec ? rec.at : 0; },
    get info() { return rec ? myeonOf(rec.region) : null; },
    get who() { return whoOf(rec?.who); },
    // 아직 입주 전에만 성공해요. 이미 입주했으면 거절(이전은 추후 기능)
    moveIn(id, who) {
      if (rec) return { ok: false, msg: '이미 입주한 면이 있어요' };
      if (!isMyeon(id)) return { ok: false, msg: '입주할 수 없는 곳이에요' };
      if (!myeonOf(id).open) return { ok: false, msg: CLOSED_MSG };
      if (!Object.hasOwn(WHO, who)) return { ok: false, msg: '캐릭터를 먼저 골라 주세요' };
      rec = { region: id, who, at: now(), history: [{ region: id, at: now() }], v: 1 };
      save.write({ residence: rec });
      return { ok: true, msg: `${myeonOf(id).name} 입주 접수 완료` };
    },
    // 추후 이전 기능 자리: 비용만 알려 주고 아직 열지 않아요
    transfer() { return { ok: false, cost: TRANSFER_COST, msg: `주소지 이전(${TRANSFER_COST.toLocaleString('ko-KR')}P)은 추후 열려요` }; },
    // 버스로 갈 수 있나? 면이 아니면(홍천읍·철정리) 언제나, 면이면 내 주소지만
    canEnter(id) { return !isMyeon(id) || (!!rec && rec.region === id); },
  };
  return api;
}
