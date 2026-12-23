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

## 밸런스 전면 수정 계획 (2026-12-23, 개발 중)
아래 남은 항목은 코드와 안내서에 아직 반영되지 않았다. 한 항목씩 만들고, 그때 `docs/game-guide.md`도 고친 뒤 이 목록에서 지운다.

사용자가 정한 것(모두 확정). 아래 순서로 만든다:
4. 시세 게시판과 NPC: 5일장과 일반 시장 두 곳에 시세 게시판을 만들고, 앞에 시세 안내 NPC를 잘 보이게 세운다.
5. 돈 쓸 곳: 5일장 좌판비 5,000P → 450P. 스프링쿨러 100P → 500P. 밭값은 3번째 100P부터 100P씩 올라 10번째 800P(이미 산 밭은 그대로 둔다).

## 코드에서 값을 찾는 곳
| 내용 | 파일 |
|---|---|
| 농사·작물·품질·땅 등급·도구 | `src/farm-rules.js` |
| 게임 시간 / 계절 | `src/game-time.js`, `src/game-season.js` |
| 장터·좌판 | `src/market-rules.js` (서버 `server/src/market.js`와 같은 값 유지) |
| 낚시 | `src/fish-data.js`, `src/fishing-rules.js`, `src/fish-gear.js` |
| 시설·먹거리·표 | `src/estate-rules.js`, `src/snacks.js`, `src/chicken.js`, `src/tickets.js` |
| 입주·주소지 | `src/residence.js`, `src/regions.js` |

## 시험
화면 없이 `node tools/test-<이름>.mjs`. 서버 시험은 `server/test/`.

## 출시 전에 정리할 시험용 설정
- `src/testmode.js`: 주소 끝 `?testpoints=`로 포인트를 채울 수 있다.
- `src/elder-talk.js`의 `TEST_RULE = true`: 어르신에게서 4번 말로만 풀려난다.
- `src/main.js`의 `festivalOpen`: 꽁꽁축제가 항상 열려 있다.
