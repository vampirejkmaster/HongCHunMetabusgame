// 건물 이름 = "내가 있는 면 이름 + 건물 종류". 면마다 이름을 따로 적지 않고 이 한 곳만 쓰면 돼요.
// 면 이름은 regions.js 의 name 을 그대로 써요(두촌면 → "두촌", 화촌면 → "화촌"). 한 글자 면(내면·남면·서면)은 "면"을 떼면 뜻이 안 통해 그대로 붙여요.
// 이 틀에 넣지 않는 곳: 홍천치킨(지어낸 이름, 모든 면에서 같은 이름), 철정리 가게들(실제 가게), 5일장·시장 — 이름을 그대로 둬요.
export const BUILDING_KINDS = {
  school: '초등학교',
  coop: '농협',
  terminal: '버스터미널',
  estate: '부동산',
};
export const regionShort = (name) => (name.endsWith('면') && name.length > 2 ? name.slice(0, -1) : name);
export const buildingName = (regionName, id) => `${regionShort(regionName || '두촌면')}${BUILDING_KINDS[id]}`;
