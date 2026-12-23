// 새 버전 자동 확인 (빌드 없는 정적 사이트용)
// - 접속 직후: 새 버전이면 자동으로 한 번 새로고침해서 최신으로 바꿔요.
// - 플레이 중: 새 버전이 보이면 알림만 띄워요 (화면이 갑자기 바뀌지 않게).
// - localStorage 등 저장 데이터는 건드리지 않아요.
(function () {
  'use strict';
  var meta = document.querySelector('meta[name="hc-version"]');
  var mine = meta && meta.content;
  if (!mine) return; // 개발 중(도장 안 찍힌 상태)에는 쉬어요
  var TRY_KEY = 'hc.updTry'; // sessionStorage: 같은 새 버전으로 두 번 이상 자동 새로고침하지 않기(무한 반복 방지)
  var CHECK_MS = 5 * 60 * 1000;
  var bannerShown = false;

  function latest() {
    // 주소에 시간값을 붙이고 no-store로 받아서 캐시를 확실히 피해요
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function tried(ver, key) {
    try { return sessionStorage.getItem(key || TRY_KEY) === ver; } catch (e) { return true; }
  }

  function refreshCaches(info) {
    // 옛 파일이 브라우저 캐시에 남아 있으면 새로 받아 덮어써요
    // src 파일끼리는 ?v= 없이 서로 부르므로 그 주소로도 새로 받아요
    var src = info.files || [];
    var urls = ['index.html'].concat(src, ['style.css', 'updater.js', 'src/main.js'].map(function (f) { return f + '?v=' + info.version; }));
    return Promise.all(urls.map(function (u) {
      return fetch(u, { cache: 'reload' }).catch(function () {});
    }));
  }

  function reloadTo(info) {
    var url = new URL(location.href);
    url.searchParams.set('_v', info.version); // 주소가 달라지면 index.html도 새로 받아와요
    location.replace(url.toString());
  }

  function autoUpdate(info, key) {
    try { sessionStorage.setItem(key || TRY_KEY, info.version); } catch (e) { return; }
    var done = false;
    var go = function () { if (!done) { done = true; reloadTo(info); } };
    setTimeout(go, 4000); // 받기가 늦어져도 4초 뒤엔 넘어가요
    refreshCaches(info).then(go);
  }

  function showBanner(info) {
    if (bannerShown) return;
    bannerShown = true;
    var el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:99999;' +
      'background:#fff8e7;color:#4a3b24;border:2px solid #e7cf9c;border-radius:16px;padding:10px 14px;font:600 14px/1.3 system-ui,sans-serif;' +
      'box-shadow:0 4px 14px rgba(0,0,0,.25);display:flex;gap:10px;align-items:center;max-width:92vw';
    var t = document.createElement('span');
    t.textContent = '✨ 새 버전이 나왔어요! 새로고침 해주세요';
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = '새로고침';
    b.style.cssText = 'border:0;border-radius:12px;background:#f2a43a;color:#fff;font:700 14px system-ui,sans-serif;padding:6px 12px;cursor:pointer';
    b.addEventListener('click', function () { refreshCaches(info).then(function () { reloadTo(info); }); });
    var x = document.createElement('button');
    x.type = 'button';
    x.textContent = '✕';
    x.setAttribute('aria-label', '닫기');
    x.style.cssText = 'border:0;background:none;color:#8a7650;font:700 14px system-ui,sans-serif;cursor:pointer';
    x.addEventListener('click', function () { el.remove(); });
    el.appendChild(t); el.appendChild(b); el.appendChild(x);
    document.body.appendChild(el);
  }

  function check(auto) {
    return latest().then(function (info) {
      if (!info || !info.version || info.version === mine) return;
      if (auto && !tried(info.version)) autoUpdate(info);
      else showBanner(info); // 이미 한 번 시도했는데도 같으면(캐시 문제) 알림으로만
    });
  }

  // 옛 파일과 새 파일이 섞이면 게임이 시작되지 못해요(SyntaxError): 파일을 새로 받아 한 번만 다시 열어요
  window.addEventListener('error', function (e) {
    if (!(e.error instanceof SyntaxError)) return;
    latest().then(function (info) { if (info && info.version && !tried(info.version, 'hc.updFix')) autoUpdate(info, 'hc.updFix'); });
  });

  check(true);
  setInterval(function () { check(false); }, CHECK_MS);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(false); });
})();
