// 다음 할 일 따라 하기: 도착한 뒤 무엇을 누를지 한 단계씩 알려 준다. tutorial-steps.js 처럼 지금 상태만 보고 정한다. DOM·THREE 를 쓰지 않는다 (시험: node tools/test-todo-steps.mjs)
// 단계 모양은 tutorial-steps.js 와 같고 아래가 더 있다
//  watch = 화면은 밝게 두고 누르지만 못하게 한다      hold = 화면은 밝게 두고 sel 버튼만 누를 수 있다 (낚시처럼 보면서 해야 할 때)
//  next: 말풍선에 '다음' 버튼을 띄운다      tap: 밝은 곳을 누르면 그 단계를 한 것으로 친다.  둘 다 한 단계 이름을 ack 로 돌려받는다
const el = (id, n, text, sel, more) => ({ id, n, text, kind: 'el', sel, ...more });
const wait = (id, n, text) => ({ id, n, text, kind: 'wait' });
const spot = (c, id, n, text, go) => (c.moving ? wait(`${id}-walk`, n, '🚶 걸어가고 있어요…') : { id, n, text, kind: 'spot', go });
const act = (c, at, n, text) => (!c.moving && c.at === at ? el(`${at}-open`, n, text, '#act-btn') : null);      // 그 가게 앞에 서서 버튼이 나와 있으면 누르게 한다
const QUIT = { id: 'quit', n: 0, text: '', kind: 'quit' };

// 시장에 내놓기. c.kind: 'crop' | 'fish'
export const SELL_TOTAL = 5;
export function sellStep(c, ack) {
  if (c.riding || !c.playing) return null;
  if (c.listed) return { id: 'done', n: SELL_TOTAL, text: '', kind: 'done' };
  if (c.area !== 'gmarket') return QUIT;
  if (c.sheet !== 'trade') return act(c, 'office', 1, '거래소에 왔어요. <b>🧺 사고팔기</b>를 눌러요') ?? spot(c, 'office', 1, '물건을 파는 <b>시장 거래소</b>로 가요', 'office');
  if (!c.connected) return wait('connect', 1, '시장에 연결하고 있어요. 오래 걸리면 <b>그만 볼래요</b>를 누르고 나중에 다시 와요');
  if (c.sending) return wait('sending', 5, '🧺 물건을 내놓고 있어요…');
  if (c.full) return wait('full', 1, '내놓은 물건이 벌써 5칸이에요. 하나가 팔린 뒤에 다시 와요. <b>그만 볼래요</b>를 눌러요');
  if (c.tab !== 'sell') return el('sell-tab', 1, '물건을 팔 거예요. <b>팔기</b>를 눌러요', '#trade-body [data-tab="sell"]');
  if (!c.has) return QUIT;
  const what = c.kind === 'fish' ? '물고기' : '수확물';
  if (!ack.has('pick') || c.pickKind !== c.kind) return el('pick', 2, `창고에 있는 ${what}이에요. 팔고 싶은 것을 하나 <b>눌러요</b><small>옆의 숫자는 가진 개수예요</small>`, `#trade-body [data-kind="${c.kind}"]`, { tap: true });
  if (!ack.has('qty')) return el('qty', 3, `몇 개 팔까요? <b>＋</b>를 누르면 늘고 <b>−</b>를 누르면 줄어요. 지금은 <b>${c.qty}개</b>예요<small>다 정했으면 다음을 눌러요</small>`, '#trade-body .qty', { next: true });
  if (!ack.has('price')) return el('price', 4, c.price > c.limit ? `<b>${c.price}P</b>는 비싸서 상인이 안 사 가요. <b>−</b>를 눌러 <b>${c.limit}P</b>로 낮춰요` : `한 개에 받을 값이에요. <b>${c.price}P</b>면 상인이 사 가요. 그대로 두고 <b>다음</b>을 눌러요`, '#trade-body .price', { next: true });
  return el('sell', 5, `<b>내놓기</b>를 누르면 끝! 모두 팔리면 <b>${c.qty * c.price}P</b>쯤 받아요`, '#trade-body [data-sell]');
}

// 부동산에서 밭 사기. c.bought: 이번에 새 밭을 샀는지      c.more: 밭 하나에서 더 거두는 개수      c.lack: 농사 %가 모자랄 때의 말
export const LAND_TOTAL = 6;
export function landStep(c, ack) {
  if (c.riding || !c.playing) return null;
  if (c.bought) {
    if (c.area === 'myfarm') return c.near && !c.moving ? { id: 'done', n: LAND_TOTAL, text: '', kind: 'done' } : spot(c, 'newplot', 6, '새로 산 밭이에요! 그 앞으로 가 봐요', 'newplot');
    if (c.area !== 'duchon') return QUIT;
    if (c.sheet === 'estate') return el('estate-close', 5, '새 밭이 생겼어요! <b>✕</b>를 눌러 창을 닫아요', '#estate-close');
    return el('farm', 5, '<b>🌱 재배</b>를 눌러 내 농장으로 새 밭을 보러 가요', '.bottom-menu [data-action="farm"]');
  }
  if (c.area !== 'duchon' || !c.canBuy) return QUIT;
  if (c.sheet !== 'estate') return act(c, 'estate', 1, '부동산에 왔어요. <b>🏢 밭 거래하기</b>를 눌러요') ?? spot(c, 'estate', 1, '밭을 더 사려면 <b>부동산</b>으로 가요', 'estate');
  if (c.tab !== 'buy') return el('land-tab', 1, '<b>밭 사기</b>를 눌러요', '#estate-body [data-tab="buy"]');
  if (!ack.has('shape')) return el('shape', 2, `초록 칸은 <b>내 밭</b>, 노란 칸은 <b>이번에 살 밭</b>이에요. 밭이 하나 늘면 한 번에 <b>${c.more}개</b>를 더 거둬요`, '#estate-body .plot-shape', { next: true });
  if (c.lack) return el('less', 3, `밭 ${c.qty}개: <b>${c.lack}</b>. <b>−</b>를 눌러 줄여요`, '#estate-body .srow');
  if (c.cost > c.points) return el('less', 3, `밭 ${c.qty}개는 <b>${c.cost}P</b>라서 포인트가 모자라요. <b>−</b>를 눌러 줄여요`, '#estate-body .srow');
  if (!ack.has('count')) return el('count', 3, `밭 <b>${c.qty}개</b>에 <b>${c.cost}P</b>예요. 처음에는 1개면 충분해요<small>내 포인트 ${c.points}P · 다 정했으면 다음을 눌러요</small>`, '#estate-body .srow', { next: true });
  return el('land-buy', 4, `<b>밭 ${c.qty}개 사기</b>를 눌러요. ${c.cost}P를 내면 바로 내 밭이 돼요`, '#estate-body [data-buy]');
}

// 꽁꽁낚시터에서 송어 잡기. c.fish: 낚시 상태(idle·wait·bite·fight)
export const TROUT_TOTAL = 7;
export function troutStep(c) {
  if (c.riding || !c.playing || c.show) return null;
  if (c.kept) return { id: 'done', n: TROUT_TOTAL, text: '', kind: 'done' };
  if (c.card) return el('keep', 7, '와, 잡았어요! <b>창고에 넣기</b>를 눌러요. 나중에 시장에서 팔 수 있어요', '#catch-keep:not(.hidden), #catch-close:not(.hidden)');
  if (c.area !== 'festival') return QUIT;
  if (c.fish === 'fight') return { id: 'fight', n: 6, kind: 'hold', sel: '#fish-btn', text: c.surge || c.tight ? '✋ 물고기가 당겨요! <b>손을 떼요</b>' : '👇 버튼을 <b>꾹</b> 눌러 감아요. 물고기가 올라와요<small>막대가 초록 칸에 있으면 잘하는 거예요</small>' };
  if (c.fish === 'bite') return { id: 'bite', n: 5, kind: 'hold', sel: '#fish-btn', text: '❗ 물고기가 물었어요! <b>히트</b> 버튼을 눌러요' };
  if (c.fish === 'wait') return { id: 'wait', n: 5, kind: 'watch', text: '🤫 물고기가 올 때까지 <b>기다려요</b><small>빨간 찌가 톡톡 흔들려도 아직! <b>쑥 들어가면</b> 눌러요</small>' };
  if (c.charging) return { id: 'drop', n: 4, kind: 'hold', sel: '#fish-btn', text: '좋아요, 미끼가 내려가요! 막대가 반쯤 차면 <b>손을 떼요</b>' };
  if (c.need) {
    if (c.broke) return QUIT;
    if (c.sheet !== 'fishshop') return act(c, 'iceshop', 1, '매점에 왔어요. <b>🛒 구매하기</b>를 눌러요') ?? spot(c, 'shop', 1, '낚시하려면 <b>낚싯대</b>와 <b>미끼</b>가 있어야 해요. 매점으로 가요', 'iceshop');
    return c.need === 'icerod' ? el('buy-icerod', 1, '먼저 <b>얼음낚싯대</b>를 사요. 옆의 <b>사기</b>를 눌러요<small>한 번 사면 계속 써요</small>', '#fishshop-body [data-gear="icerod"]')
      : el('buy-icebait', 1, '물고기가 좋아하는 <b>송어 미끼</b>도 사요. 옆의 <b>사기</b>를 눌러요<small>미끼가 없으면 낚시를 못 해요</small>', '#fishshop-body [data-gear="icebait"]');
  }
  if (c.sheet === 'fishshop') return el('shop-close', 2, '다 샀어요! <b>✕</b>를 눌러 창을 닫아요', '#fishshop-close');
  if (!c.seated) return c.near && !c.moving ? el('sit', 3, '구멍 앞에 왔어요. <b>자리 앉기</b>를 눌러요', '#fish-sit') : spot(c, 'hole', 2, '얼음에 뚫린 <b>빈 구멍</b> 앞으로 가요', 'hole');
  return el('cast', 4, '<b>미끼 내리기</b>를 <b>꾹</b> 눌러요. 아직 손을 떼지 말아요!<small>누르는 동안 미끼가 물속으로 내려가요</small>', '#fish-btn');
}

// 홍천강 루어낚시. c.fish: 낚시 상태(idle·wait·bite·fight)      c.tab, c.step: 낚시터 창에서 보는 칸      c.sunk, c.reeled, c.jerked: 이번에 가라앉았는지, 릴링·저킹을 해 봤는지
export const RIVER_TOTAL = 10;
const FISH_MENU = '.bottom-menu [data-action="fish"]';
export function riverStep(c, ack) {
  if (c.riding || !c.playing || c.show) return null;
  if (c.kept) return { id: 'done', n: RIVER_TOTAL, text: '', kind: 'done' };
  if (c.card) return el('keep', 10, '와, 잡았어요! <b>창고에 넣기</b>를 눌러요. 나중에 시장에서 팔 수 있어요', '#catch-keep:not(.hidden), #catch-close:not(.hidden)');
  const hold = (id, n, text, sel = '#fish-btn') => ({ id, n, text, kind: 'hold', sel });
  const watch = (id, n, text, more) => ({ id, n, text, kind: 'watch', ...more });
  const tabs = (n) => (ack.has('tabs') ? null : el('tabs', n, '<b>📍 낚시터</b> 갈 곳을 골라요<br><b>🎒 장비</b> 낚싯대와 루어를 봐요<br><b>📖 기록</b> 잡은 물고기를 봐요', '#fish-body .tabs', { next: true }));
  if (c.area !== 'fishing') {
    if (c.sheet !== 'fish') return el('menu', 1, '낚시하러 갈 때는 아래 <b>🎣 낚시터</b>를 눌러요', FISH_MENU);
    if (tabs(1)) return tabs(1);
    if (c.tab !== 'place') return el('tab-place', 2, '갈 곳을 고르러 <b>📍 낚시터</b>를 눌러요', '#fish-body [data-tab="place"]');
    return c.step === 'river' ? el('down', 2, '처음에는 돌이 적은 <b>하류</b>가 좋아요. <b>홍천강 하류</b>를 눌러요', '#fish-body [data-pick="down"]')
      : el('river', 2, '쏘가리는 강에 살아요. <b>홍천강</b>을 눌러요<small>꽁꽁축제는 송어를 잡는 얼음낚시터예요</small>', '#fish-body [data-pick="river"]');
  }
  if (c.gift && !ack.has('gift')) return watch('gift', 3, `🎁 전부터 낚시를 하셔서 <b>${c.gift}</b>를 드렸어요!`, { next: true });
  if (c.fish === 'fight') return hold('fight', 10, c.dig ? '돌틈으로 숨으려고 해요! <b>꾹</b> 눌러 감아서 머리를 돌려요' : c.surge || c.tight ? '✋ 물고기가 당겨요! <b>손을 떼요</b><small>빨간 칸이 끝까지 차면 줄이 끊어져요</small>'
    : '👇 <b>감기</b>를 <b>꾹</b> 눌러요<small>막대가 초록 칸에 있으면 잘하는 거예요. 파란 칸이면 느슨해서 도망가요</small>');
  if (c.fish === 'bite') return hold('bite', 9, '❗ 물고기가 물었어요! <b>히트</b>를 눌러요');
  if (c.fish === 'wait') {
    if (c.stuck) return watch('stuck', 9, '루어가 <b>돌에 걸렸어요</b>. 빠질 때까지 잠깐 기다려요');
    if (!c.reeled) return c.sunk ? hold('reel', 7, '<b>릴링</b>을 <b>꾹</b> 눌러요. 루어가 <b>떠올라요</b><small>노란 점이 바닥에서 조금 올라오면 손을 떼요</small>')
      : watch('sink', 7, '가만히 두면 루어가 <b>가라앉아요</b><small>왼쪽 노란 점이 루어의 깊이예요. 바닥에 닿을 때까지 기다려요</small>');
    if (!c.jerked) return hold('jerk', 8, '좋아요! 이 깊이에서 <b>저킹</b>을 <b>톡</b> 눌러요<small>루어가 좌우로 꺾이며 내 쪽으로 와서 물고기를 꾀어요</small>', '#fish-jerk');
    return hold('play', 9, '잘했어요! 가라앉으면 <b>릴링</b>으로 띄우고, <b>저킹</b>으로 꾀어요<small><b>히트</b>가 나올 때까지 되풀이해요</small>', '#fish-jerk, #fish-btn');
  }
  if (c.charging) return hold('throw', 6, '막대가 반쯤 차면 <b>손을 떼요</b>');
  if (c.need) {
    if (c.broke) return QUIT;
    const rod = c.need === 'lurerod';
    if (c.sheet === 'fish') return el('fish-close', 3, '<b>✕</b>를 눌러 창을 닫아요', '#fish-close');
    if (c.sheet !== 'fishshop') return act(c, 'rivershop', rod ? 3 : 4, '매점에 왔어요. <b>🛒 구매하기</b>를 눌러요') ?? spot(c, 'shop', rod ? 3 : 4, rod ? '강에서 낚시하려면 <b>낚싯대</b>와 <b>루어</b>가 있어야 해요. 매점으로 가요' : '<b>루어</b>가 없어요. 사러 매점으로 가요', 'rivershop');
    if (c.cat !== 'sogari') return el('cat', rod ? 3 : 4, '<b>🎣 쏘가리낚시</b>를 눌러요', '#fishshop-body [data-cat="sogari"]');
    return rod ? el('buy-rod', 3, '먼저 <b>루어 낚싯대</b>를 사요. 옆의 <b>사기</b>를 눌러요<small>한 번 사면 계속 써요</small>', '#fishshop-body [data-gear="lurerod"]')
      : el('buy-lure', 4, '<b>루어</b>는 물고기처럼 생긴 가짜 미끼예요. 마음에 드는 색을 하나 눌러 사요<small>색은 모양만 달라요</small>', '#fishshop-body [data-gear="minnow"]');
  }
  if (c.sheet === 'fishshop') return el('shop-close', 4, '다 샀어요! <b>✕</b>를 눌러 창을 닫아요', '#fishshop-close');
  if (!ack.has('swap') && !c.again) {
    if (c.sheet !== 'fish') return c.moving ? wait('gear-walk', 5, '🚶 걸어가고 있어요…') : el('gear', 5, '가진 루어를 확인해 봐요. 아래 <b>🎣 낚시터</b>를 눌러요', FISH_MENU);
    if (tabs(5)) return tabs(5);      // 강에서 바로 시작한 사람
    if (c.tab !== 'gear') return el('tab-gear', 5, '<b>🎒 장비</b>를 눌러요', '#fish-body [data-tab="gear"]');
    if (!ack.has('now')) return el('now', 5, '<b>✅</b>가 지금 쓰는 루어예요. 그 아래는 가진 개수예요', `#fish-body [data-pick="${c.method}"]`, { next: true });
    return el('swap', 5, '루어나 색이 여러 개면 <b>여기서 눌러</b> 바꿔요<small>미노우는 천천히, 지그헤드는 빨리 가라앉아요</small>', '#fish-body [data-pick="minnow"], #fish-body .lure-colors, #fish-body [data-pick="jighead"]', { next: true });
  }
  if (c.sheet === 'fish') return el('fish-close', 5, '<b>✕</b>를 눌러 창을 닫아요', '#fish-close');
  if (!c.near || c.moving) return spot(c, 'shore', 6, '이제 <b>강가</b>로 가요', 'shore');
  return el('cast', 6, `${c.again ? '괜찮아요, 다시 던져 봐요. ' : ''}<b>캐스팅</b>을 <b>꾹</b> 눌러요. 아직 손을 떼지 말아요!<small>막대가 찰수록 멀리 날아가요</small>`, '#fish-btn');
}
