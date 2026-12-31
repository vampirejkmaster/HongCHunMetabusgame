// 처음 온 사람의 첫 퀘스트: 군청 → 주민등록 → 내 면 → 농협 → 내 농장 → 첫 수확.
// 지금 게임 상태만 보고 다음 할 일을 정한다. 단계 번호를 따로 저장하지 않아 새로고침해도 이어진다. DOM·THREE 를 쓰지 않는다 (시험: node tools/test-tutorial.mjs)
import { CROPS, cropsInSeason } from './farm-rules.js';

export const QUEST_TOTAL = 12;
export const QUEST_WATER = 5;        // 물은 5번(품질이 가장 좋아지는 횟수)까지 함께 준다
export const QUEST_GROW_SEC = 10;    // 물을 다 주면 첫 작물만 이 시간 뒤에 익는다

// 밭 단계에 맞춰 아직 모자란 재료 하나. 없으면 null
// season: 지금 계절. 다른 계절 씨앗은 심을 수 없으니 없는 것으로 본다
// canTool: 농협이 있는 마을에 있고 가장 싼 농기구를 살 포인트가 있을 때만 농기구를 권한다. 맨손으로도 갈 수 있어서 그 밖에는 막지 않는다
export function needOf(phase, items, seeds, canTool, season) {
  const crops = cropsInSeason(season);
  const before = (...list) => list.includes(phase);
  if (before('wild', 'cleared') && !items.compost) return { id: 'compost', tab: 'fert', name: '퇴비' };
  if (before('wild', 'cleared', 'composting', 'composted') && !items.mulch) return { id: 'mulch', tab: 'fert', name: '멀칭 비닐' };
  if (canTool && phase === 'wild' && !items.hoe && !items.fork && !items.shovel) return { id: 'tool', tab: 'tool', name: '농기구' };
  if (before('wild', 'cleared', 'composting', 'composted', 'mulching', 'mulched') && !crops.some((id) => seeds[id] > 0)) return { id: `seed:${crops[0]}`, tab: 'seed', name: `${CROPS[crops[0]].name}씨앗` };
  return null;
}

// c: 지금 상태(main.js 의 questState). 돌려주는 값 { id, n, text, kind, sel?, go?, who? }
//  el   = sel 로 고른 화면 버튼만 누를 수 있다(still: 창을 저절로 스크롤하지 않는다)      spot = 게임 속 그 자리에 "여기를 누르세요" 버튼(go)을 띄운다
//  talk = 이장(who)의 말을 읽고 다음을 누른다. 화면을 어둡게 하지 않는다
//  wait = 기다리는 동안 아무것도 누를 수 없다        done = 끝 축하 창     quit = 이어 갈 수 없어 조용히 끝낸다
//  null = 버스·제목 화면처럼 안내를 숨길 때
export function nextStep(c) {
  if (!c.playing || c.riding || c.weeding) return null;
  const el = (id, n, text, sel) => ({ id, n, text, kind: 'el', sel });
  const still = (...a) => ({ ...el(...a), still: true });
  const spot = (id, n, text, go) => (c.moving ? { id: `${id}-walk`, n, text: '🚶 걸어가고 있어요…', kind: 'wait' } : { id, n, text, kind: 'spot', go });
  const wait = (id, n, text) => ({ id, n, text, kind: 'wait' });
  const act = (id, n, text) => el(id, n, text, '#act-btn');
  const here = (at) => !c.moving && c.at === at;      // 그 가게 앞에 서서 버튼이 나와 있다
  if (c.harvested) return { id: 'done', n: QUEST_TOTAL, text: '', kind: 'done' };

  if (c.area === 'gunchung') {
    if (c.sheet !== 'gunchung') return here('move') ? act('desk-open', 2, '창구에 왔어요. <b>🏠 주소지 창구</b>를 눌러요') : spot('desk', 2, '주민등록을 하러 <b>③ 주소지 이전</b> 창구로 가요', 'desk');
    if (c.phase === 'wait' || c.phase === 'count') return wait('issue', 3, '주민등록증을 만들고 있어요. 잠깐만 기다려 주세요');
    if (c.phase === 'card') return el('card', 4, '주민등록증이 나왔어요! <b>🚌 가기</b>를 누르면 버스를 타고 우리 면으로 가요', '#gunchung-body [data-act="go"]');
    if (c.region) return el('gohome', 4, '버스를 타고 우리 면으로 가요', '#gunchung-body [data-act="gohome"]');
    if (!c.who) return el('who', 3, '게임에서 쓸 <b>캐릭터</b>를 골라 눌러요', '#gunchung-body .who-grid');
    if (c.picked) return still('apply', 3, '이 면이 마음에 들면 <b>결정</b>을 눌러요. 다른 면을 눌러 구경해도 돼요', '#gunchung-body .county-map, #myeon-info, #gunchung-body .myeon-grid, #gunchung-body [data-act="rewho"], #gunchung-body [data-act="apply"]');
    return still('pick', 3, c.closed ? '구름 낀 면은 아직 준비 중이에요. <b>색이 있는 면</b>을 눌러요' : '한 달 동안 지낼 <b>면</b>을 골라요. 지도에서 <b>색이 있는 면</b>을 눌러요', '#gunchung-body .county-map, #myeon-info, #gunchung-body .myeon-grid');
  }
  if (!c.region) {
    if (c.arriving) return wait('arrive', 1, '🚌 홍천군청 앞에 도착했어요. 버스에서 내리고 있어요');
    return spot('gate', 1, '홍천에 살려면 먼저 주민등록을 해야 해요. <b>군청</b>으로 들어가요', 'gate');
  }
  if (c.need && c.broke) return { id: 'quit', n: 0, text: '', kind: 'quit' };

  if (c.area === 'duchon') {
    if (c.hello?.at < 2) return { id: `hello-${c.hello.at}`, n: 5, text: c.hello.lines[c.hello.at], kind: 'talk', who: c.hello.who, next: true };
    if (c.need) {
      if (c.sheet !== 'coop' && here('coop')) return act('coop-open', 5, '농협에 왔어요. <b>🛒 구매하기</b>를 눌러요<small>가게 앞에 서면 이 버튼이 나와요</small>');
      if (c.hello && c.sheet !== 'coop' && c.need.id === 'compost') return { ...spot('coop', 5, c.hello.lines[2], 'coop'), ...(!c.moving && { who: c.hello.who }) };
      if (c.sheet !== 'coop') return spot('coop', 5, '농사 재료를 사러 <b>농협</b>에 가요', 'coop');
      if (c.tab !== c.need.tab) return el('tab', 5, c.need.id === 'tool' ? '이번에는 밭을 갈 농기구를 사요. <b>도구</b> 칸을 눌러요' : `<b>${c.need.tab === 'fert' ? '비료' : '씨앗'}</b> 칸을 눌러요`, `#shop-body [data-tab="${c.need.tab}"]`);
      if (c.need.id === 'tool') return c.look ? el('buy-tool', 5, '설명을 읽고 <b>사기</b>를 눌러요. 다른 농기구도 보려면 <b>다른 도구 보기</b>를 눌러요', '#shop-body .tool-look')
        : el('look-tool', 5, '맨손으로 밭을 갈면 10초, 농기구가 있으면 4초예요. 궁금한 농기구의 <b>설명 보기</b>를 눌러요', '#shop-body [data-tool]');
      return el(`buy-${c.need.id}`, 5, `<b>${c.need.name}</b> 옆의 <b>사기</b>를 눌러요`, `#shop-body [data-buy="${c.need.id}"]`);
    }
    if (c.sheet === 'coop' && c.look === 'sprinkler') return el('sprinkler-read', 5, '물을 저절로 주는 <b>스프링쿨러</b>예요. 지금은 구경만 하고, 나중에 농사를 더 배우고 포인트를 모아 사요. 다 읽었으면 <b>알겠어요</b>를 눌러요', '#shop-body .tool-look');
    if (c.sheet === 'coop' && !c.sprinklerSeen) return c.tab !== 'tool' ? el('tab', 5, '하나만 더 알아봐요. <b>도구</b> 칸을 눌러요', '#shop-body [data-tab="tool"]')
      : el('look-sprinkler', 5, '좋아요! 하나만 더 알아봐요. <b>스프링쿨러</b>의 <b>설명 보기</b>를 눌러요', '#shop-body [data-look="sprinkler"]');
    if (c.sheet === 'coop') return el('coop-close', 5, '재료를 다 샀어요. <b>✕</b>를 눌러 창을 닫아요', '#coop-close');
    return el('farm', 6, '<b>🌱 재배</b>를 누르면 내 농장으로 가요', '.bottom-menu [data-action="farm"]');
  }
  if (c.area !== 'myfarm') return spot('home', 4, '우리 면으로 돌아가요', 'home');

  if (c.need) return spot('leave', 5, `재료(<b>${c.need.name}</b>)가 모자라요. 마을로 나가서 사 와요`, 'leave');
  if (c.busy) return wait('tilling', 7, '⛏️ 밭을 갈고 있어요…');
  if (!c.near) return spot('plot', 7, '내 <b>밭</b> 앞으로 가요', 'plot');
  if (c.weedy) return act('weed', 11, '잡초가 났어요! <b>잡초뽑기</b>를 누르고 빠르게 연타해요');
  switch (c.plot) {
    case 'wild': return act('till', 7, '돌과 풀을 치워야 해요. <b>밭 갈기</b>를 눌러요');
    case 'cleared': return act('compost', 8, '흙에 영양을 줘요. <b>퇴비 뿌리기</b>를 눌러요');
    case 'composting': return wait('composting', 8, '💩 퇴비가 흙에 섞이고 있어요…');
    case 'composted': return act('mulch', 9, '비닐을 덮어 땅을 지켜요. <b>멀칭하기</b>를 눌러요');
    case 'mulching': return wait('mulching', 9, '⬛ 비닐을 덮고 있어요…');
    case 'mulched': return act('plant', 10, '이제 씨앗을 심어요. <b>심기</b>를 눌러요');
    case 'ripe': return act('harvest', 12, '다 자랐어요! <b>수확하기</b>를 눌러요');
    default: return c.water < QUEST_WATER ? act('water', 11, `<b>물 주기</b>를 ${QUEST_WATER}번 눌러요 (${c.water}/${QUEST_WATER}). 5~6번이 가장 좋아요`)
      : wait('growing', 11, '🌱 쑥쑥 자라고 있어요… 첫 작물은 금방 자라요 <small>(다음부터는 10분)</small>');
  }
}
