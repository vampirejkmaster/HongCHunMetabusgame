# 홍천 한 달 살이 — Claude 작업 지침

홍천군을 배경으로 한 웹 3D 농촌 게임(Three.js, 빌드 도구 없음). 홍천군 공식 서비스가 아닌 개인 제작 프로젝트다.

게임의 흐름·콘텐츠·수치는 아래 안내서가 기준이다. 작업 전에 읽는다.

@docs/game-guide.md

## 작업 규칙
- 사용자에게는 한국어로, 새 개념은 비유를 들어 차근히 설명한다.
- 게임 코드는 사용자가 "개발 진행"이라고 할 때만 고친다. 그 전에는 정리와 논의만 한다.
- 기능은 하나씩 확인받고 다음으로 넘어간다. PR 병합은 사용자 승인 후에만 한다.
- `두촌면 철정리` 맵은 사용자의 개인 맵이라 허락 없이 고치지 않는다.
- 새 실제 지도 자료(도로·건물·DEM)는 더 넣지 않는다. 모든 면은 두촌면 지도를 복사해 쓴다(README "지도 가이드라인").
- 인증키(`TOUR_API_KEY` 등)는 코드·저장소·채팅에 넣지 않는다.
- 게임 규칙이나 값을 바꾸면 같은 PR에서 `docs/game-guide.md`도 고친다. 안내서와 코드가 다르면 코드가 맞다.

## 맵 개발 지침
모든 맵에서 감상이 중심이다. 홍천 9경처럼 저절로 걷는 맵은 아래를 지킨다.
- 주요 명소마다 감상할 수 있는 만큼 머문다. 풍경이 **다 드러난 뒤 5초 이상**이 기준이고, 화면이 옮겨 가거나 안개가 걷히는 시간은 여기에 넣지 않는다. 입구 간판은 명소가 아니므로 2초면 된다.
- 머무는 시간을 늘려 한 바퀴가 길어지면 걷는 거리를 줄여 전체 길이를 음악 한 곡 안에 맞춘다.
- 버튼을 기다리는 시간은 짧게(5초) 두고, 가장 볼 만한 장면이 음악의 특별한 순간과 겹치게 한다.
- 명소를 보는 동안 `가만히 바라보기` 버튼이 나온다(공통: `src/nine-zone.js`, 나오는 때는 `src/nine-walk.js`의 `canGaze`). 새 맵의 특별한 화면(`shot`)은 쓰지 않을 때 `null`을 돌려준다.
- 맵 시험(`tools/test-<이름>.mjs`)에서 명소마다 다 드러난 채 5초 이상 머무는지 확인한다.
- 물·폭포·절벽·바위·나무·땅의 모습을 바꿀 때(플로우맵, 파티클, 디스플레이스먼트, 노멀맵, 프랙탈 나무, 코드로 그린 무늬)는 `3d-mapping` 스킬을 먼저 불러 그 순서대로 한다.

## 코드에서 값을 찾는 곳
| 내용 | 파일 |
|---|---|
| 농사·작물·품질·땅 등급·도구 | `src/farm-rules.js` |
| 멀칭 비닐 높이·망가진 모양 | `src/mulch-rules.js` (그림은 `src/farm.js`) |
| 루어의 3D 모양(미노우·그럽웜 지그헤드)과 색 | `src/lure.js`, 색 목록 `src/lure-colors.js`, `assets/models/lure_*.glb`, 매점 그림 `assets/images/lure-*.webp`. 색마다 센 개수와 고른 색은 `src/fish-gear.js` |
| 3D 작물(자라는 다섯 모습) / 스프링쿨러 | `src/crop-model.js`, `assets/models/crop_*.glb`(모습이 바뀌는 때는 `src/farm-rules.js`의 `growthLook`. 모형 안의 `_low`는 그림자·`낮음`용, `_pick`은 거둔 것) / `src/sprinkler.js` |
| 군청 앞 도로의 탈것(버스·승용차·군용트럭·경운기) | `src/hc-traffic.js`(움직임, 버스 문, 못 받았을 때의 상자 모형), `assets/models/car_*.glb`(마디 `axle*`은 바퀴 축, `door`는 버스 가운데 문) |
| 수확 장면(왼쪽 작은 창) | `src/harvest-view.js`(그리기), `src/harvest-rules.js`(시간·셈) |
| 게임 시간 / 계절 | `src/game-time.js`, `src/game-season.js` |
| 장터·좌판 | `src/market-rules.js` (서버 `server/src/market.js`와 같은 값 유지) |
| 낚시 | `src/fish-data.js`, `src/fishing-rules.js`, `src/fish-gear.js` |
| 농부(나·이웃) 모형과 동작, 인사 표정 | `src/farmer.js`, `assets/models/farmer*.glb`, `assets/models/tools.glb`(삽·쇠스랑·괭이) |
| 시설·먹거리·표 | `src/estate-rules.js`, `src/snacks.js`, `src/chicken.js`, `src/tickets.js` |
| 입주·주소지 | `src/residence.js`, `src/regions.js` |
| 첫 퀘스트 / 그 뒤 다음 할 일 7가지 | `src/tutorial-steps.js` / `src/todo-rules.js` (화면은 `src/tutorial.js`, `src/todo.js`) |
| 다음 할 일의 따라 하기 안내(팔기·송어 잡기·밭 사기) 순서와 말 | `src/todo-steps.js` (화면은 `src/tutorial.js`, 시작은 `src/main.js`의 `startLesson`) |
| 접속자 기록 / 관리자 페이지 | `src/visit.js`, `server/src/stats.js` / `server/src/admin.js` |
| 규칙으로 짓는 건물 | 설계 `src/house-rules.js`(집)·`src/town-rules.js`(학교·농협·터미널·치킨집·군청·부동산·거래소), 모형 `src/house.js`, 쓰는 곳 `src/home.js`·`places.js`·`chicken.js`·`hongcheon.js`·`estate.js`·`bazaar.js`·`gmarket.js` |
| 농협·터미널의 간판과 유리 속 그림 / 농협 직원·버스 기사 | `src/town-art.js` / `src/coop-staff.js`, `assets/models/coop_staff.glb`·`bus_driver.glb` |
| 막히는 자리(건물·좌판) | `src/solids.js` (모형을 옮기면 여기도 같이) |
| 시장 손님 대화 | `src/hongcheon-talk.js` |
| 홍천 9경 탐험 수첩·엽서집 / 완주 장면·보상 | `src/nine-book.js` / `src/nine-finale.js` |
| 홍천 9경 공통 규칙·보상 / 구역별 이야기·산책로 | `src/nine-walk.js` / `src/miyak-rules.js`, `src/yongso-rules.js`, `src/saldun-rules.js`, `src/garyeong-rules.js`, `src/sutasa-rules.js`, `src/sambong-rules.js`, `src/garisan-rules.js`, `src/geumhak-rules.js`, `src/palbong-rules.js` |
| 면 마을의 땅·숲·냇물 / 냇물 계산 | `src/world.js` / `src/village-river-rules.js` |
| 장터 꾸미기(땅·천막·농산물 더미·둘레 나무) | `src/market-dress-rules.js` / `src/market-dress.js` |
| 3D 물고기와 잡아서 들어 보이는 장면 | `src/fish-show-rules.js`, `src/fish-show.js`, `assets/models/fish_*.glb` (만드는 순서는 `3d-mapping` 스킬) |
| 강 낚시터의 강 모양·돌·나무 자리 / 그림 | `src/fish-river-rules.js` / `src/fish-river.js` |
| 강 낚시터 둘레(산·벼랑·자갈밭·덤불·버드나무)의 자리 / 그림 | `src/river-scenery-rules.js` / `src/river-scenery.js` |
| 내 농장 둘레(산·길·나무·울타리·헛간·연못)의 자리 / 그림 | `src/farm-scenery-rules.js` / `src/farm-scenery.js` (밭 자리·적재는 `src/myfarm.js`) |
| 강의 물자리(소·상목·여울·하목)와 헤엄치는 쏘가리 | `src/sogari-den-rules.js`(계산), `src/sogari-den.js`(화면) |
| 낚시 소리(드랙·감기·히트) 모양 / 내기 | `src/reel-sound-rules.js` / `src/reel-sound.js` |
| 꽁꽁낚시 물속 창 몸짓 / 그리기 | `src/underwater-rules.js` / `src/underwater.js` |
| 9경 여러 곳이 함께 쓰는 꾸미기(가령폭포 밖 여덟 곳) | `src/nine-dress.js` |
| 9경의 흐르는 물·물방울(9경, 강 낚시터, 장터, 면 마을) | `src/water-rules.js`, `src/water.js` |
| 9경의 절벽·바위 결(9경, 강 낚시터, 장터, 면 마을) | `src/rock-rules.js`, `src/rock.js` |
| 9경에서 멀리 보이는 산줄기·내려다본 숲(금학산, 가리산, 팔봉산) / 노일마을 논밭 | `src/far-rules.js`, `src/far.js` / `src/noil-rules.js` |
| 9경의 프랙탈 나무(9경, 강 낚시터, 장터, 면 마을) | `src/tree-rules.js`, `src/tree.js` |
| 9경의 땅·길·나뭇결 무늬(9경, 강 낚시터, 장터, 면 마을) | `src/texture-rules.js`, `src/texture.js` |

## 시험
화면 없이 `node tools/test-<이름>.mjs`. 서버 시험은 `server/test/`.
