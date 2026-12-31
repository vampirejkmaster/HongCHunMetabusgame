// 첫 퀘스트가 끝난 뒤의 "다음 할 일" 8가지. 게임의 큰 흐름(팔기, 다시 심기, 낚시, 9경, 땅 넓히기)을 한 번씩 해 보게 한다. DOM·THREE 를 쓰지 않는다 (시험: node tools/test-todo.mjs)
// 막지 않는다: 순서는 권하는 것일 뿐이고, 어느 것이든 먼저 해도 채워진다
import { GEAR } from './fish-gear.js';
import { SPOTS } from './fish-data.js';

export const TODO_REWARD = 10;
export const GUIDED = ['list', 'trout', 'river', 'fish', 'land'];      // 도착한 뒤에도 한 단계씩 알려 주는 일(todo-steps.js). 다 한 뒤에도 다시 배울 수 있다
export const TODOS = [
  { id: 'list', emoji: '🧺', name: '수확물 시장에 내놓기', how: '홍천 시장 거래소에서 거둔 작물을 골라 팔기 가격을 정해요' },
  { id: 'plant', emoji: '🌱', name: '두 번째 밭에도 심기', how: '작물은 10분이면 자라요. 팔리는 동안 옆 밭도 일궈요' },
  { id: 'trout', emoji: '🎣', name: '꽁꽁낚시터에서 송어 잡기', how: '얼음낚싯대 20P + 송어 미끼 8P. 힘이 세면 놓고, 쉬면 감아요' },
  { id: 'river', emoji: '🌊', name: '홍천강에서 루어낚시 하기', how: `루어 낚싯대 ${GEAR.lurerod.price}P + 미노우 ${GEAR.minnow.price}P. 릴링으로 띄우고, 저킹으로 꾀어요` },
  { id: 'nine', emoji: '🏞️', name: '홍천 9경 한 곳 걷기', how: '무료예요. 저절로 걸으니 1분쯤 구경만 하면 돼요' },
  { id: 'paid', emoji: '💰', name: '판 돈 받기', how: '내놓고 2~4분쯤 뒤 시장에 가면 상인이 사 간 돈을 받아요' },
  { id: 'fish', emoji: '🐟', name: '잡은 물고기 시장에 내놓기', how: '물고기도 작물처럼 시장 거래소에서 팔 수 있어요' },
  { id: 'land', emoji: '🚜', name: '세 번째 밭 사기', how: '농사 3%가 되면 우리 면 부동산에서 100P에 살 수 있어요' },
];
const ICE_FISH = ['trout', 'ginseng', 'goldginseng'], RIVER_FISH = Object.keys(SPOTS).filter((p) => p !== 'ice').flatMap((p) => Object.keys(SPOTS[p].w));

// 저장된 값만 보고 이미 한 일을 고른다. s: { plots, owned, records(물고기 기록), nine(9경 기록), sold(판 돈을 받은 적) }
export const doneNow = (s) => [
  s.plots.slice(1).some((p) => p.crop) && 'plant',
  ICE_FISH.some((id) => s.records[id]) && 'trout',
  RIVER_FISH.some((id) => s.records[id]) && 'river',
  Object.values(s.nine ?? {}).some((r) => r?.done) && 'nine',
  s.owned > 2 && 'land',
].filter(Boolean);
// 전부터 놀던 사람: 지금은 비어 있어도 거둔 적이 있는 밭은 심어 본 것으로(등급이 오르면 hv 는 0 이 되므로 lv 도 본다), 돈을 받은 적이 있으면 팔아 본 것으로 본다
export const donePast = (s) => [...new Set([...doneNow(s), ...(s.plots.slice(1).some((p) => p.hv > 0 || p.lv > 0) ? ['plant'] : []), ...(s.sold ? ['list', 'paid'] : [])])];
// 저장된 값에서 아는 할 일만 남긴다
export const cleanTodo = (v) => TODOS.map((t) => t.id).filter((id) => Array.isArray(v) && v.includes(id));
// 다음에 권할 일. 직접 고른 일(pick)이 있으면 그것부터. 물고기 팔기는 송어를 잡은 뒤에 권한다. 다 했으면 null
export const nextTodo = (done, pick) => TODOS.find((t) => t.id === pick && !done.includes(pick)) ?? TODOS.find((t) => !done.includes(t.id) && (t.id !== 'fish' || done.includes('trout'))) ?? null;
