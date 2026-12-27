---
name: 3d-mapping
description: Use when 홍천 9경이나 다른 맵의 물·폭포·절벽·바위·땅 표면·나무·게임 건물을 바꿀 때. 플로우맵(flow map), 파티클(particle system), 디스플레이스먼트(displacement mapping), 노멀맵(normal map), 프랙탈 나무(fractal tree), 코드로 그린 무늬(procedural texture), 규칙으로 짓는 건물(procedural modeling), 물고기·동물·소품의 새 3D 모형, 턴어라운드 시트, 스마트 메시, UV 맵, 리토폴로지, 텍스처·3D 매핑 요청이나 "가령폭포처럼 바꿔줘" 같은 말이 나올 때.
---

# 3D 매핑

맵의 물·바위·나무를 가령폭포(`src/garyeong.js`)와 같은 방식으로 입힌다. 휴대폰에서 부드러운 것이 먼저이고, 큼직하게 각진 그림체를 지킨다.

`CLAUDE.md`의 규칙이 먼저다. 사용자가 "개발 진행"이라고 하기 전에는 계획만 말한다. 한 번에 한 곳만 바꾸고 확인받는다. 가지 만들기·시험·커밋·리뷰·보고는 `codex-check` 스킬을 따른다.

## 무엇을 쓸까

| 대상 | 방법 | 도구 |
|---|---|---|
| 흐르는 개울·강·소 | 플로우맵 | `src/water.js`의 `flowWater({ flow: { line, half, pool, fall, rocks }, y, speed, shallow, deep, rand })`. 물가 선에 꼭 맞춰야 하면 `flow` 대신 `grid`(예: `fish-river-rules.js`의 `riverGrid`) |
| 떨어지고 튀는 물, 물안개 | 파티클 | `src/water.js`의 `fallDrops({ top, foot, wide, bulge, drops, splash, mist, amount, rand })` |
| 큰 절벽 | 디스플레이스먼트 + 노멀맵 | `src/rock.js`의 `carved(geo, n, push, tile)`, 결은 `src/rock-rules.js`의 `cliffGrain` |
| 가까이 보이는 큰 바위 몇 개 | 디스플레이스먼트 + 노멀맵 | `boulder(3)`~`boulder(4)` |
| 자갈돌·숲 바위 수백 개 | 노멀맵만 | `boulder(1)` + `rockNormal()` |
| 나무 | 프랙탈 가지 + 노멀맵 껍질 | `src/tree.js`의 `fractalTree('pine'·'round'·'cloud'(납작한 솔잎의 소나무), 씨앗, 3 또는 2)`. 씨앗은 `SEEDS`에 있는 것만 쓰고, 길에서 가까우면 3, 멀면 2 |
| 땅·흙길·나무판의 무늬 | 코드로 그린 무늬 | `src/texture.js`의 `textured(재질, 무늬)`. 무늬는 부르지 않고 이름만 넘긴다(`groundTile()`이 아니라 `groundTile`. 그림을 한 번만 만들어 함께 쓴다): `src/texture-rules.js`의 `groundTile`·`pathTile`·`woodTile`, 땅은 `groundUv(geo, 5)`로 자리를 잡는다 |
| 큰 얼룩(흙·이끼·젖은 자국) | 꼭짓점 색 | `repaint(geo, paint)`. 자리 계산은 `*-rules.js`에 둔다(`soilAt`, `cliffStain`) |
| 게임 건물 | 규칙으로 짓기(프로시저럴 모델링) | 기와집은 `src/house-rules.js`의 `houseFaces(설계)`, 평평한 지붕의 건물은 `src/town-rules.js`의 `TOWN`에 설계와 색을 적고 `src/house.js`의 `townModel(id)`. 겉 크기는 `src/solids.js`에 맞추고 `tools/test-house.mjs`·`tools/test-town.mjs`로 확인한다. 밤 불빛과 쌓인 눈은 저절로 붙는다(`houseLook`). 품질 `낮음`에는 상자로 된 옛 모습을 남긴다. 사진은 `compare.mjs home`(또는 `school`·`coop`·`terminal`·`chicken`·`office`·`estate`·`bzoffice`·`gmoffice`)이고 `--hour 21`, `--season winter`로 밤과 겨울을 찍는다 |
| 멀리 보이는 산줄기, 내려다본 숲과 땅 | 꼭짓점 색으로 칠한 빛과 그늘 + 잎 무늬 | `src/far.js`의 `farRange`·`crownGeo`·`farLand`(금학산, 가리산), 산줄기만(팔봉산). 모양은 앞의 물을 덮지 않게 제자리 안에서만 움직인다 |
| 거울처럼 비치는 물, 고요한 연못 | 그대로 둔다 | 팔봉산 강, 수타사 연못, 가리산에서 보이는 소양호 |

- 9경의 새 구역은 `src/nine-dress.js`의 `dress({ g, many, loop })`를 먼저 쓴다. 돌·땅·길·나무·물을 한 번에 다루고 `낮음`도 나눠 준다. 구역의 `rand`를 더 부르면 돌과 꽃의 자리가 달라지므로 부르지 않는다.
- 새 라이브러리·그림·지도 자료를 넣지 않는다(아래 순서로 직접 만든 모형과 그 UV 무늬는 넣는다). 흐름과 결은 이미 있는 물길·바위 자리로 계산한다.
- 이미 적용된 곳은 `grep -l "from './water.js'\|from './rock.js'\|from './tree.js'\|from './texture.js'" src/*.js`로 확인한다.

## 새 3D 모형 만드는 순서

물고기·동물·소품·캐릭터의 모형은 늘 이 순서로 만든다. 단계마다 실제 모형을 찍은 그림을 남기고, 한 종을 먼저 확인받은 뒤 다음 종으로 넓힌다. 본보기는 저장소 밖 `모델링/물고기`(쏘가리)이다.

1. **턴어라운드 시트**: 좌측면·우측면·정면·후면·상면·하면과 머리·지느러미 확대. 참고 그림에서 등선·배선·폭을 길이에 대한 비율로 읽어 `fish_design.py`에 적는다. 참고 그림의 무늬를 잘라 쓰지 않는다.
2. **스마트 메시 + UV 맵**: 고르고 촘촘한 메시를 만들어 면이 보이게 찍고, 펼친 UV 무늬(1024)를 함께 보여 준다. 무늬는 겉면의 실제 자리로 칠해 이음매가 없게 하고, 비늘 같은 결은 노멀맵(512)으로 만든다.
3. **리토폴로지**: 스마트 메시를 기준으로 입·눈·아가미·휘는 자리에 맞춰 면을 다시 놓는다. 물고기는 세모 6,000개, 파일 400KB 이하. 움직이는 것은 마디 뼈를 넣는다. 접힌 면(어두운 자국)이 없는지 본다.
4. **게임에 넣기**: GLB를 `assets/models/`에 두고 쓸 때 한 번만 받는다. 못 받으면 전에 있던 모습으로 이어진다. 품질 `낮음`에서도 보인다. 물고기는 `src/fish-show-rules.js`의 `FISH_FILES`에 더하고 `tools/test-fish-show.mjs`를 돌린다.

```bash
# 모델링/물고기 폴더에서. 사진은 CPU 로만 그린다(몇 분 걸리므로 백그라운드로)
PYTHONPATH="$(pwd -W)" blender -b --factory-startup --python-use-system-env -P fish_build.py -- sogari
blender -b --factory-startup sogari.blend -P fish_views.py -- sogari all
python fish_sheet.py sogari
# 여러 종을 만들 때: 작은 사진과 세 단계 시트 한 장
bash run_all.sh small megi && python fish_sheet.py megi one
```

## 맵을 바꾸는 순서

1. **자리 읽기**: 그 구역의 `*-rules.js`에서 물길 선·반폭·수면 높이·폭포 자리, `*.js`에서 물·절벽·바위를 그리는 줄을 찾는다.
2. **품질 나누기**: `const amount = waterAmount()`. 0(`낮음`)이면 지금 있던 코드를 그대로 쓰고, 0.6(`보통`)·1(`높음`)이면 새것을 그린다. 물방울 수와 나누는 수(`보통` 3, `높음` 4~5)도 여기에 맞춘다.
3. **물**: `rocks`에는 물에 잠긴 바위와 징검돌을 모두 넣는다. 돌려받은 것의 `mesh`를 `g`에 더하고, 매 장면 `update(time)`을 부른다.
4. **바위**: 구역마다 `push(x, y, z) → [dx, dy, dz, 밝기]`를 `*-rules.js`에 둔다(THREE 없이 시험할 수 있게). 자리로만 정해지는 값이어야 면이 벌어지지 않는다.
5. **시험**: `tools/test-water.mjs`, `tools/test-rock.mjs`, `tools/test-tree.mjs`, `tools/test-texture.mjs`에 그 구역을 더한다. 물이 물길 밖으로 번지지 않는지, 바위가 물줄기 앞이나 길로 튀어나오지 않는지 본다.
6. **눈과 속도로 비교**: 아래 도구로 확인한다.
7. **문서**: `docs/game-guide.md`의 그래픽 품질 줄과 `CLAUDE.md`의 코드 찾기 표에 그 구역을 더한다.

바꾸지 않는 것: 산책 길이, 멈추는 시간, 음악, 물소리, 보상, 이야기.

## 비교 도구

저장소 맨 위 폴더에서 실행한다. 공개본과 작업본을 차례로 띄워 명소마다 찍고 속도를 잰다(약 1분). `--cam`은 가까이 볼 자리이고 여러 번 쓸 수 있다. 걷다가 멈추지 않는 폭포와 개울(가리산 용소폭포 등)은 저절로 찍히지 않으므로 꼭 `--cam`으로 찍는다. 저장 폴더는 저장소 밖(임시 폴더)으로 한다.

```bash
node .claude/skills/3d-mapping/compare.mjs garyeong "<임시 폴더>" --cam "4,3,-20:-12,9,-34"
```

`<구역>-비교.png`의 위 줄이 공개본, 아래 줄이 작업본이다. 사용자에게도 이 사진을 보낸다. 그래픽카드가 약하거나 PC가 꺼진 적이 있으면 `--cpu`를 붙인다(느리고 속도는 재지 못한다). 낚시터와 장터는 `river-down`·`river-mid`·`river-up`·`bazaar`·`gmarket`. 작업본만 볼 때는 `--new-only`. 코드는 찍기 전에 커밋해 둔다. 끝낼 때는 `--quality mid`로도 한 번 돌리고, `--quality low`에서 전과 같은지 본다.

## 자주 틀리는 것

| 보이는 것 | 원인과 할 일 |
|---|---|
| 속도가 갑자기 떨어짐 | 공개본도 같이 느리면 PC가 바쁜 것이다. 작업본만 재고 판단하지 않는다 |
| 들어갈 때 오래 걸림 | 도구가 출력한 `들어가기` 시간이 공개본보다 크게 늘었는지 본다(`--cpu`로도 보인다). 늘었으면 공개 전에 알리고 고친다. 점마다 `nearestOn`·`hillOf`를 되풀이해 부르는 곳이 흔한 원인이다. `tools/test-nine-load.mjs`가 장면 짓는 시간을 잰다 |
| 사진이 바뀌지 않음 | 촬영이 실패해 옛 사진을 본 것이다. 도구가 `사진:`을 출력했는지 먼저 본다 |
| 그래픽이 꺼짐(crash) | 화면을 너무 크게 했거나 크롬을 여러 개 띄웠다. 한 번에 하나만 돌린다 |
| 바위가 물줄기를 뚫음 | 물줄기 뒤에서는 `push`가 파이기만 하게 한다(`garyeong-rules.js`의 `cliffPush`) |
| 휴대폰에서 새 모습이 안 보임 | 휴대폰은 `낮음`으로 시작하는 경우가 많다. 설정에서 `보통`으로 바꾸도록 알린다 |
| 나무가 한쪽으로 쏠리거나 화면을 가림 | 씨앗마다 폭이 다르다. 규칙을 바꾸면 시험이 통과하는 씨앗을 다시 고른다 |
| 무늬가 너무 사실적임 | 큰 각은 살리고 결만 얹는다. 나무·땅과 따로 놀면 세기를 줄인다 |

실제 휴대폰 속도와 움직임은 사용자가 봐야 한다. 확인하지 못했다고 꼭 말한다.
