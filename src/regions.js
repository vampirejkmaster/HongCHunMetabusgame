// 읍·면 목록. myeon: true 는 입주 대상 면(철정리·홍천읍은 아님). 내 면(residence.js)과 홍천읍에만 갈 수 있다.
// 모든 면은 지금 두촌면 지도·건물 배치를 똑같이 써요(residence.js MAP_OF). 철정리로 가는 길은 없다(맵은 그대로 둔다)
export const REGIONS = [
  { id: 'hongcheon-eup', name: '홍천읍' },
  { id: 'hwachon', name: '화촌면', myeon: true },
  { id: 'duchon', name: '두촌면', myeon: true },
  { id: 'chulleong', name: '두촌면 철정리' },
  { id: 'naechon', name: '내촌면', myeon: true },
  { id: 'seoseok', name: '서석면', myeon: true },
  { id: 'yeonggwimi', name: '영귀미면', myeon: true },
  { id: 'nam', name: '남면', myeon: true },
  { id: 'seo', name: '서면', myeon: true },
  { id: 'bukbang', name: '북방면', myeon: true },
  { id: 'nae', name: '내면', myeon: true },
];
