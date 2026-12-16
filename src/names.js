// 캐릭터 이름 규칙 (게임 화면과 서버가 같은 규칙을 쓴다. server/src/names.js 는 이 파일의 복사본)
// - 8글자 이내, 글자·숫자·공백·-·_ 만, 욕설·사칭으로 보이는 이름은 거절
export const NAME_MAX = 8;

const BAD = [
  '시발', '씨발', '씨빨', '시빨', 'ㅅㅂ', 'ㅆㅂ', '병신', 'ㅂㅅ', '개새', '새끼', '좆', '존나', '졸라', '지랄', '미친', '꺼져',
  '섹스', '야동', '느금', '니미', '엿먹', '창녀', '걸레', '꼴통', 'fuck', 'shit', 'bitch', 'sex', 'porn', 'dick',
];
const IMPERSONATE = ['홍천군', '군청', '관리자', '운영자', '공무원', '공식', 'admin', 'gm'];

const flat = (s) => s.toLowerCase().replace(/[^0-9a-zㄱ-ㆎ가-힣]/g, '');

// 이름 다듬기. 쓸 수 없으면 '' 를 돌려준다.
export function cleanName(raw) {
  if (typeof raw !== 'string') return '';
  let s = raw.normalize('NFC').replace(/[^0-9A-Za-zㄱ-ㆎ가-힣 _-]/g, '').replace(/\s+/g, ' ').trim();
  s = [...s].slice(0, NAME_MAX).join('').trim();
  if (!s) return '';
  const f = flat(s);
  if (BAD.some((w) => f.includes(w)) || IMPERSONATE.some((w) => f.includes(w))) return '';
  return s;
}

// 처음 접속할 때 붙는 이름. 아이디에서 숫자 4자리를 뽑는다.
export function autoName(id) {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `토박이-${String(h % 10000).padStart(4, '0')}`;
}
