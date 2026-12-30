// 군청 지역 고르기의 홍천군 그림지도: 두툼한 장난감 땅 조각. 이웃 관계와 대략의 위치만 살린 게임용 그림이라 실제 경계·넓이와 다르다(지도 자료를 쓰지 않음).
// 그리는 순서는 아래 SOIL 의 설명을 본다. 이웃한 면은 꼭짓점을 함께 쓴다. 자리를 옮길 때는 P 의 숫자만 고친다
const P = {
  a: [8, 138], b: [36, 114], c: [66, 129], d: [71, 162], e: [59, 196], f: [31, 191], g: [10, 170],
  h: [74, 105], i: [71, 71], j: [96, 54], k: [120, 76], l: [114, 118], m: [106, 143], n: [90, 160],
  o: [97, 194], p: [114, 224], q: [100, 249], r: [73, 244], s: [56, 222], t: [132, 140], u: [142, 170], v: [138, 205],
  w: [139, 62], x: [156, 83], y: [174, 109], z: [194, 129], A: [189, 163], B: [165, 170],
  C: [142, 30], D: [165, 11], E: [189, 21], F: [208, 42], G: [198, 66], H: [175, 74],
  I: [219, 78], J: [223, 110], K: [207, 134], L: [198, 190], M: [181, 221], N: [156, 233],
  O: [240, 122], Q: [255, 153], R: [247, 189], S: [227, 211], T: [209, 198],
  U: [249, 78], V: [276, 40], W: [318, 32], X: [352, 66], Y: [354, 128], Z: [322, 174],
};
const ROUND = 11;      // 모서리를 둥글리는 길이
const blob = (corners) => { const g = [...corners].map((k) => P[k]);
  return g.map((p, i) => { const toward = (q) => { const len = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(ROUND, len * 0.48) / len; return p.map((v, k) => +(v + (q[k] - v) * t).toFixed(1)).join(' '); };
    return `${i ? 'L' : 'M'}${toward(g.at(i - 1))}Q${p.join(' ')} ${toward(g[(i + 1) % g.length])}`; }).join('') + 'Z'; };
const shape = (id, name, corners, label, art, fill) => ({ id, name, d: blob(corners), label, art, ...(fill && { fill }) });

export const VIEW = '0 12 360 246';      // 땅 두께까지 꼭 맞는다. 떠오른 면은 밖으로 조금 나가니 overflow: visible 로 둔다
// id 는 regions.js 와 같다. label: 이름 글자의 가운데(13px). 그 아래 12칸에 '준비 중'·'여기' 자리가 있다
// art: [ART 의 이름, 바닥 가운데 x, y, 크기]. fill: 열린 면마다 다른 땅 색(없으면 COLORS 의 fill)
export const SHAPES = [
  shape('duchon', '두촌면', 'wCDEFGHx', [174, 61], [['hill', 164, 48, 0.8], ['corn', 184, 50, 0.85], ['corn', 193, 50, 0.7]], '#6fa64b'),
  shape('naechon', '내촌면', 'xHGIJKzy', [198, 99], [['cloud', 201, 86, 0.75]]),
  shape('bukbang', '북방면', 'chijklmnd', [94, 112], [['cloud', 95, 93, 0.95]]),
  shape('nae', '내면', 'OUVWXYZQ', [303, 118], [['cloud', 288, 96, 1.3], ['cloud', 320, 158, 1.1]]),
  shape('hwachon', '화촌면', 'lkwxyzABut', [155, 148], [['pine', 131, 105, 0.85], ['pine', 142, 111, 1], ['rice', 158, 135, 0.85]], '#8fbd57'),
  shape('seo', '서면', 'abcdefg', [37, 164], [['cloud', 37, 148, 0.9]]),
  shape('seoseok', '서석면', 'AzKJOQRSTL', [224, 166], [['cloud', 226, 150, 1]]),
  shape('hongcheon-eup', '홍천읍', 'nmltuvpo', [118, 189], [['office', 118, 178, 0.95]]),
  shape('yeonggwimi', '영귀미면', 'vuBALMN', [168, 202], [['cloud', 167, 188, 0.8]]),
  shape('nam', '남면', 'ednopqrs', [82, 234], [['rice', 80, 200, 0.85], ['ginseng', 84, 221, 0.95]], '#a8c45c'),
];
// 홍천강(흐르는 느낌만). 면마다 그 면의 d 로 잘라서(clipPath) 그려야 떠오를 때 함께 올라간다
export const RIVER = { d: 'M262 178Q236 150 214 158Q184 166 160 150Q140 140 124 168Q108 186 88 166Q70 150 48 158Q24 166 4 152', bank: 8, water: 5 };      // bank·water: 선 굵기
// 한 면을 그리는 순서(아래부터): 그림자(떠오른 면만) → 맨 밑 흙(base, deep 만큼 아래) → 옆면(side, 1칸씩 겹쳐 deep-1 까지) → 땅(fill) → 강 → 테두리(line) → 작은 그림.
// 면은 SHAPES 차례대로, 떠오른 면은 다른 면 뒤에, 이름은 모든 면 뒤에(떠오른 면의 이름이 맨 끝) 그려야 이웃 이름을 가리지 않는다
export const SOIL = { deep: 8, upDeep: 12, lift: 10, shadow: 11 };      // lift: 떠오르는 높이, shadow: 그림자가 내려가는 거리
// text: 이름 글자, halo: 글자 둘레
export const COLORS = {
  open: { fill: '#8fbd57', side: '#a87c49', base: '#6d4a28', text: '#2c2415', halo: '#fffaf0', bank: '#3f8fb0', water: '#74c3dc' },
  picked: { fill: '#ffc93d', side: '#a87c49', base: '#6d4a28', text: '#3a2a12', halo: '#ffc93d', bank: '#3f8fb0', water: '#74c3dc' },      // fill 은 떠오른 면의 테두리와 이름판. 땅 색은 그대로 둔다
  office: { fill: '#e6cf98', side: '#a87c49', base: '#6d4a28', text: '#2c2415', halo: '#fffaf0', bank: '#3f8fb0', water: '#74c3dc' },      // 홍천읍(군청)
  locked: { fill: '#cbc6b9', side: '#a59f92', base: '#8b8578', text: '#4d483e', halo: '#e9e5db', bank: '#b3b8b6', water: '#c3c9c8' },
  line: '#f6f0df',
  shadow: 'rgba(51, 41, 26, 0.35)',      // 떠오른 면 아래에 같은 모양으로 한 번 더 그린다(filter 를 쓰지 않는다)
};
// 작은 그림. 바닥 가운데가 0,0 이고 <symbol> 이나 <g transform="translate(x y) scale(크기)"> 로 쓴다
export const ART = {
  hill: '<path d="M-19 0L-7-20L0-9L6-16L18 0Z" fill="#4f8244"/><path d="M-7-20L0-9L-3 0H-9Z" fill="#6a9d55"/><path d="M6-16L18 0H8Z" fill="#416e3a"/><path d="M-10-15L-7-20L-3.6-14.7L-7-12.5Z" fill="#f4f1e4"/>',
  corn: '<path d="M0 0V-17" stroke="#4d7a2c" stroke-width="2.2"/><path d="M0-3Q-8-6-9-13Q-2-10 0-3M0-5Q8-8 9-15Q2-12 0-5" fill="#5f9438"/><rect x="-3" y="-21" width="6" height="12" rx="3" fill="#f2c13a"/><path d="M-3-15h6M-3-18h6M0-21v12" stroke="#cf9620" stroke-width=".7"/><path d="M-4-9Q-4-15-1-14L0-8Z" fill="#7fb04c"/>',
  pine: '<path d="M-1.5 0V-5h3V0Z" fill="#7a5433"/><path d="M-7-4L0-13L7-4Z" fill="#33663a"/><path d="M-6-9L0-18L6-9Z" fill="#3f7a45"/><path d="M-4.5-14L0-22L4.5-14Z" fill="#4f8d52"/><ellipse cx="2" cy="-8" rx="1.5" ry="2.2" fill="#a8763f"/>',
  rice: '<path d="M-15-1L-10-12H12L16-1Z" fill="#7cc0c4" stroke="#a7834f" stroke-width="1.6"/><path d="M-7-8v-3M-1-8v-3M5-8v-3M10-8v-3M-10-3v-3.5M-4-3v-3.5M3-3v-3.5M10-3v-3.5" stroke="#5a8f2f" stroke-width="1.6" stroke-linecap="round"/>',
  ginseng: '<path d="M-15 0L-11-5H15L12 0Z" fill="#8a6238"/><path d="M-13 0v-9M12 0v-9M0 0v-9" stroke="#6b4a2a" stroke-width="1.2"/><path d="M-17-7L-12-14H16L13-7Z" fill="#3e4c63"/><path d="M-9-7L-5-14M-1-7L2-14M7-7L9-14" stroke="#5e7090"/><path d="M-8-1v-3M-4-1v-3M4-1v-3M8-1v-3" stroke="#74a84a" stroke-width="2"/><circle cx="-4" cy="-4.5" r="1.3" fill="#d5483b"/><circle cx="4" cy="-4.5" r="1.3" fill="#d5483b"/>',
  office: '<path d="M-16 0V-12H16V0Z" fill="#f3ecda"/><path d="M-18-11V-14H18V-11Z" fill="#cdbf9e"/><path d="M-7-14Q-7-21 0-21Q7-21 7-14Z" fill="#6fa392"/><path d="M0-21v-5" stroke="#6b5a40"/><path d="M0-26h6l-1.5 2 1.5 2H0Z" fill="#d9593f"/><path d="M-13.5-9h4v5h-4ZM-7.5-9h4v5h-4ZM3.5-9h4v5h-4ZM9.5-9h4v5h-4Z" fill="#5d8896"/><path d="M-2.5 0V-7h5V0Z" fill="#7a5433"/>',
  cloud: '<path d="M-14 0Q-19-1-18-5Q-17-9-12-8Q-10-14-3-13Q3-17 8-11Q15-12 16-6Q19-1 13 0Z" fill="#fbf9f2"/><path d="M-14 0Q-19-1-18-4Q-8-1 16-4Q18-1 13 0Z" fill="#dcd8cc"/>',
};
