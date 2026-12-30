# 친구와 만나는 무전기 중계소 (server/)

같은 지역 방에 들어온 사람끼리 이름·캐릭터·위치만 전달하는 작은 서버예요 (Cloudflare Worker + Durable Object, 무료 플랜 가능).
서버가 저장하는 것은 집터 번호(겉 아이디 → 자리 번호, 마지막 접속 시각), 장터 장부, 접속자 기록, 날짜별 작업 합계이고, 이메일·전화번호는 받지 않아요. 비밀 아이디는 해시(앞 12자리)만 "겉 아이디"로 쓰여요.

## 올리는 법 (GitHub 연결, 이후 push 할 때마다 자동 배포)
1. Cloudflare → Workers 및 Pages → 애플리케이션 생성 → Git 리포지토리에서 → GitHub 연결 → `HongCHunMetabusgame` 선택
2. 프로젝트 이름 `hongcheon-rooms`(wrangler.toml의 name과 같아야 해요), 프로덕션 브랜치 `claude/project-thread-5jcvfw`
3. 고급 설정의 **루트 디렉터리** `/server`, 빌드 명령은 비우고, 배포 명령은 `npx wrangler deploy`
4. 저장 후 배포. 끝나면 `https://hongcheon-rooms.<계정>.workers.dev` 를 열어 `hongcheon rooms ok` 가 보이면 성공
5. 계정 주소가 `src/multiplayer.js` 의 `MP_CONFIG.server` 와 다르면 그쪽을 고쳐요 (`wss://hongcheon-rooms.<계정>.workers.dev`)

## 규칙
- 방: 면마다 마을 방 `v-duchon`·`v-hwachon`·`v-naechon`·`v-seoseok`·`v-yeonggwimi`·`v-nam`·`v-seo`·`v-bukbang`·`v-nae`, 혼자 있는 곳을 세기만 하는 `solo`, 홍천읍 `hongcheon`, 낚시터 `fishing`·`festival`, 모든 면이 함께 쓰는 장터 `market` (장터 장부·5일장·부동산 게시판). `market` 과 옛 `duchon` 은 같은 저장소를 써서 장부를 옮기지 않아도 돼요
- 접속 주소에 `led=1` 이면 장부 전용 연결(위치 없음, 자리·채널 안 차지). `nolot=1` 이면 집터를 안 나눠요
- 이 게임 주소(`https://vampirejkmaster.github.io`)와 내 컴퓨터(`localhost:8080`)에서 온 접속만 받아요 (`ORIGINS`)
- 한 인터넷 주소는 방당 4명까지, 접속 후 10초 동안 위치를 안 보낸 자리는 다음 사람이 들어올 때 비워요. 이름 바꾸기는 2초에 한 번
- 마을 방마다 집터 20곳을 겹치지 않게 나눠 줘요. 30일 동안 안 온 사람의 자리는 회수하고, 그래도 꽉 차면 접속 중이 아닌 사람 중 가장 오래 안 온 사람의 자리를 넘겨요 (시험: `node server/test/lots.mjs`)
- 위치 메시지는 80ms 이상 간격만 받고, 범위를 벗어난 값·긴 메시지는 버려요
- 이름 규칙은 `src/names.js` 와 `server/src/names.js` 가 같아야 해요 (복사본)

## 접속자 기록 (관리자만)
- 보는 곳: `https://hongcheon-rooms.<계정>.workers.dev/admin`. 비밀번호를 넣어야 숫자가 나와요
- 비밀번호 정하기: Cloudflare → Workers 및 Pages → `hongcheon-rooms` → 설정 → 변수 및 암호 → 추가 → 유형 **암호**, 이름 `ADMIN_PASSWORD`, 값 12자 이상. 저장소·채팅에는 적지 않아요
- 세는 것: 하루에 기기마다 한 번, 처음 온 기기, 튜토리얼 시작·끝, 첫 판매. 이름과 인터넷 주소는 저장하지 않고 (비밀번호를 틀린 곳만 알아볼 수 없는 값으로 잠깐 두고, 10분이 지나면 다음에 페이지를 열 때 지워요), 접속 로그는 90일 뒤 지워요 (`src/stats.js`)
- 지금 접속: 페이지를 열거나 새로고침한 때 방마다 연결된 사람을 세요. 저장하지 않아요. 내 농장·9경처럼 방이 없는 곳은 게임이 `solo` 방에 세기만 하는 연결을 열어요(주고받는 것 없음, 50초마다 ping). 2분 30초 동안 소식이 없는 연결은 빼요
- 자주 하는 작업: 날짜마다 작업별 횟수와 기기 수의 합계(`a:<날짜>`)만 저장해요. 게임이 5분마다, 화면을 떠날 때 모아서 한 번에 보내고 아이디는 보내지 않아요. "오늘 처음"은 기기가 기억해서 알려 줘요. 이름은 `src/stats.js` 의 `ACTS` 만 받아요
- 진짜 게임 주소에서 온 것만 세요. 미리보기와 내 컴퓨터는 세지 않아요. `?nocount=1` 을 붙여 게임을 열면 그 기기는 빠져요

## 내 컴퓨터에서 시험
`cd server && npx wrangler dev --port 8787` 후, 게임을 `python3 -m http.server 8080` 으로 열고 `http://localhost:8080/?mp=ws://localhost:8787` 로 접속해요.
