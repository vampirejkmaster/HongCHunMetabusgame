// 군청 지역 고르기의 홍천군 그림지도. 이웃 관계와 대략의 위치만 보고 새로 그린 그림이라 실제 경계·넓이와 다르다(지도 자료를 쓰지 않음).
// 이웃한 면은 아래 꼭짓점을 함께 써서 틈이 없다. 자리를 옮길 때는 P 의 숫자만 고친다
const P = {
  a: [8, 112], b: [40, 92], c: [74, 104], d: [80, 132], e: [66, 160], f: [34, 156], g: [10, 138],
  h: [88, 84], i: [84, 56], j: [114, 42], k: [142, 60], l: [138, 94], m: [122, 116], n: [102, 130],
  o: [112, 158], p: [128, 182], q: [112, 204], r: [82, 200], s: [62, 182], t: [152, 112], u: [158, 138], v: [150, 166],
  w: [158, 48], x: [176, 66], y: [192, 88], z: [214, 104], A: [208, 132], B: [184, 138],
  C: [160, 22], D: [186, 6], E: [214, 14], F: [234, 32], G: [224, 52], H: [198, 58],
  I: [246, 62], J: [250, 88], K: [232, 108], L: [216, 154], M: [198, 178], N: [170, 190],
  O: [270, 98], Q: [288, 124], R: [278, 154], S: [254, 172], T: [232, 160],
  U: [268, 72], V: [292, 50], W: [322, 44], X: [350, 64], Y: [344, 98], Z: [326, 122],
};
const shape = (id, name, corners, label) => ({ id, name, d: `M${[...corners].map((k) => P[k].join(' ')).join('L')}Z`, label });

export const VIEW = '0 0 360 220';      // 떠오른 면의 그림자까지 들어가는 크기
// id 는 regions.js 와 같다. label: 이름 글자의 가운데
export const SHAPES = [
  shape('seo', '서면', 'abcdefg', [42, 129]),
  shape('bukbang', '북방면', 'chijklmnd', [111, 86]),
  shape('nam', '남면', 'ednopqrs', [92, 172]),
  shape('hongcheon-eup', '홍천읍', 'nmltuvpo', [133, 144]),
  shape('hwachon', '화촌면', 'lkwxyzABut', [174, 108]),
  shape('duchon', '두촌면', 'wCDEFGHx', [194, 36]),
  shape('naechon', '내촌면', 'xHGIJKzy', [220, 79]),
  shape('yeonggwimi', '영귀미면', 'vuBALMN', [181, 158]),
  shape('seoseok', '서석면', 'AzKJOQRSTL', [248, 131]),
  shape('nae', '내면', 'OUVWXYZQ', [309, 86]),
];
// 색 제안. side: 떠오른 면의 옆면(두께), text: 이름 글자
export const COLORS = {
  open: { fill: '#4f7f3d', side: '#2f5226', text: '#ffffff' },
  picked: { fill: '#f0b43c', side: '#a8701a', text: '#3a2a12' },
  office: { fill: '#477b88', side: '#2c525c', text: '#ffffff' },      // 홍천읍(군청)
  locked: { fill: '#d3cdbf', side: '#aaa394', text: '#524c41' },
  line: '#fbf7ec',
};
