# 그래픽 디자인 뼈대

방향: 복잡한 텍스처 대신 **단순하고 귀여운 형태 + 깔끔한 색면**.

## 1. 모델과 재질
- 재질은 `src/graphics.js` 의 `toy(색)` 을 써요(거칠기 0.9, 반사 없음, 각진 면). 물·유리·비닐처럼 반짝여야 하는 것만 따로 만들어요.
- 캐릭터·소품은 구·캡슐·원기둥·상자를 조합한 로우폴리.
- 복잡한 캐릭터·소품은 GLB 로: `assets/models/이름.glb` 를 넣고 `src/models.js` 목록에 적은 뒤, 도형 묶음에 `useModel('이름', 묶음)`. 연결된 자리: 태클박스(`tacklebox`, 샘플 파일은 `tools/make_sample_glb.py` 로 만듦), 낚시터 매점(`fishshop`, 파일 없음).
- 불러오는 도구를 넣은 뒤 `src/models.js` 의 `LOADER_READY` 를 true 로 바꿔요.
- GLB 는 원점이 바닥 가운데, 1 단위 = 1m, 앞면이 +Z.

## 2. 조명과 그림자
- 환경광(HemisphereLight) + 해(DirectionalLight). `createLights` 한 곳에서 만들어요.
- 물체는 `castShadow`, 바닥은 `receiveShadow`.
- 그림자 범위는 `followSun` 이 카메라 거리에 맞춰 조절, 해상도는 휴대폰 1024 / PC 2048.

## 3. 연출과 2D UI
- 글자·버튼·카드는 3D 위에 얹는 HTML/CSS(`index.html`, `style.css`). 3D 장면에 글자를 만들지 않아요.
- 세로 화면 기준: 위 = 배지(지역·기록), 가운데 = 3D, 아래 = 행동 버튼과 메뉴.
- 낚시 상태는 `src/fishing.js`: 대기(idle) → 기다림(wait) → 입질(bite) → 줄다리기(fight) → 잡음 카드. 애니메이션·카메라는 상태가 바뀔 때 붙여요.
