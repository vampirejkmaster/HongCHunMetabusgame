// 이 브라우저에 저장하는 "내 아이디"와 내 농장 기록. 아이디가 다르면(다른 기기·저장 데이터 삭제) 새 농장에서 시작해요.
// 진짜 로그인과 서버 저장은 이후 과제예요. 이메일·전화번호 같은 개인정보는 다루지 않아요.
// 저장 버전: 올리면 새 아이디·새 저장칸·인트로 다시 보기로 "처음부터" 시작해요. 옛 저장은 브라우저에 지우지 않고 그대로 남겨 둬요.
export const SAVE_VERSION = 2;
export const ID_KEY = `hc.id.v${SAVE_VERSION}`;
export const INTRO_KEY = `hc.introSeen.v${SAVE_VERSION}`;
// 옛 버전(v1)의 아이디가 이 브라우저에 있으면 "초기화됐어요" 안내를 한 번 보여 줘요
export function hadOldVersion() { try { return !!localStorage.getItem('hc.id') && localStorage.getItem('hc.resetNoticed.v2') !== '1'; } catch { return false; } }
export function markResetNoticed() { try { localStorage.setItem('hc.resetNoticed.v2', '1'); } catch {} }
function newId() {
  const a = new Uint8Array(12); crypto.getRandomValues(a);
  return [...a].map((b) => (b % 36).toString(36)).join('');
}
export function getUserId() {
  let id = null;
  try { id = localStorage.getItem(ID_KEY); } catch {}
  if (!/^[a-z0-9]{8,24}$/.test(id || '')) {
    id = newId();
    try { localStorage.setItem(ID_KEY, id); } catch {}
  }
  return id;
}
export function createSave(id) {
  const key = `hc.save.v${SAVE_VERSION}.${id}`;
  let data = {};
  try { const d = JSON.parse(localStorage.getItem(key) || '{}'); if (d && typeof d === 'object') data = d; } catch {}
  return {
    data,
    write(patch) {
      Object.assign(data, patch);
      try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* 저장 공간이 없으면 그냥 넘어감 */ }
    },
  };
}
