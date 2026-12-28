// 읍·면 목록. open: true 인 곳만 들어갈 수 있다. myeon: true 는 입주 대상 면(철정리·홍천읍은 아님).
// 입주한 면(residence.js)이 아닌 면은 지역 선택 화면에서 "주민센터에서 주소지 이전이 필요합니다"로 막혀요.
// 모든 면은 지금 두촌면 지도·건물 배치를 똑같이 써요(residence.js MAP_OF).
// hidden: true 는 지역 선택 화면과 버스표 목록에 나오지 않는다(맵과 이미 산 표는 그대로 둔다)
// label: 지역 선택 버튼에만 쓰는 이름(없으면 name)
export const REGIONS = [
  { id: 'hongcheon-eup', name: '홍천읍', label: '홍천군청', open: true, wide: true },
  { id: 'hwachon', name: '화촌면', open: true, myeon: true },
  { id: 'duchon', name: '두촌면', open: true, myeon: true },
  { id: 'chulleong', name: '두촌면 철정리', open: true, hidden: true },
  { id: 'naechon', name: '내촌면', open: true, myeon: true },
  { id: 'seoseok', name: '서석면', open: true, myeon: true },
  { id: 'yeonggwimi', name: '영귀미면', open: true, myeon: true },
  { id: 'nam', name: '남면', open: true, myeon: true },
  { id: 'seo', name: '서면', open: true, myeon: true },
  { id: 'bukbang', name: '북방면', open: true, myeon: true },
  { id: 'nae', name: '내면', open: true, myeon: true },
];
