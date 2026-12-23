// 인스타·페이스북·카카오톡 안의 브라우저로 들어온 사람에게 외부 브라우저로 열라고 안내해요.
// 기록이 브라우저마다 따로 저장되고 옮길 수 없어서, 놀기 시작하기 전에 보여 줘요.
export function inAppKind(ua) {
  if (/KAKAOTALK/i.test(ua)) return 'kakao';
  if (/Instagram|FBAN|FBAV|FB_IAB/.test(ua)) return 'meta';
  return null;
}
// 외부 브라우저를 여는 주소. 버튼으로 열 방법이 없는 곳(아이폰 인스타·페이스북)은 null
export function externalUrl(ua, href) {
  const kind = inAppKind(ua), u = new URL(href);
  u.hash = '';
  if (kind === 'kakao') return `kakaotalk://web/openExternal?url=${encodeURIComponent(u.href)}`;
  if (kind === 'meta' && /Android/i.test(ua)) return `intent://${u.host}${u.pathname}${u.search}#Intent;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;scheme=${u.protocol.slice(0, -1)};end`;
  return null;
}
const KEY = 'hc.inappNoticed';
// 안내가 필요 없으면 바로, 필요하면 "그냥 여기서 할게요"를 누른 뒤에 done 을 불러요. played: 이 브라우저에서 이미 놀던 사람인가
export function inAppNotice(played, done) {
  const ua = navigator.userAgent;
  let seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch { /* 저장 불가면 매번 안내 */ }
  if (!inAppKind(ua) || seen) return done();
  const el = document.getElementById('inapp'), go = document.getElementById('inapp-go'), guide = document.getElementById('inapp-guide');
  const url = externalUrl(ua, location.href);
  if (played) document.getElementById('inapp-text').textContent = '하던 기록은 여기에 남아 있어요. 다른 브라우저에서 열면 처음부터 새로 시작해요. 여기서는 화면을 끌다가 창이 닫힐 수도 있어요.';
  go.classList.toggle('hidden', !url);
  guide.classList.toggle('hidden', !!url);
  el.classList.remove('hidden');
  go.addEventListener('click', () => { guide.classList.remove('hidden'); location.href = url; });   // 버튼이 안 먹히는 앱을 위해 직접 여는 법도 보여 준다
  document.getElementById('inapp-stay').addEventListener('click', () => {
    try { localStorage.setItem(KEY, '1'); } catch {}
    el.classList.add('hidden');
    done();
  }, { once: true });
}
