// 🌿 잡초가 항상 나게 하는 체험용 설정. 공개 게임(Pages)은 false 그대로 두고(심을 때 25% 확률),
// 체험 링크(아티팩트) 사본에서만 true 로 바꿔 올린다. 시험할 땐 주소 끝에 ?weed=always 를 붙여도 된다.
export const WEED_ALWAYS_DEFAULT = false;
export const weedAlways = (search = location.search) => WEED_ALWAYS_DEFAULT || new URLSearchParams(search).get('weed') === 'always';
