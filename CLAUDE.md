# 냥봉산 등반대회: 작업 안내

고양이들이 암벽을 오르는 2~4인 홈파티 게임이다. TV(또는 프로젝터)가 게임판이고, 각자의 휴대폰이 컨트롤러다.
게임 규칙과 결정 사항은 모두 **`docs/기획서.md`**에 있다. 작업 전에 먼저 읽는다.

## 함께 일하는 사람

- 한국어로 대화한다. 코드 주석도 한국어로 쓴다.
- 직접 코드를 짜지는 않고, 바이브코딩 경험이 있다. 기술 용어는 쉬운 말로 풀어서 설명한다.
- 기획과 디자인 결정은 사용자가 한다. 선택지가 필요하면 한 번에 하나씩, 추천안과 이유를 붙여서 묻는다.
- 사용자가 직접 할 일(배포, 휴대폰 테스트)은 최소한으로 줄이고, 할 때는 단계별로 짧게 안내한다.
- 기획 문서와 화면 시안은 claude.ai 쪽에서도 관리한다. 기획이 바뀌면 `docs/기획서.md`도 함께 고친다.

## 구조

| 경로 | 역할 |
| --- | --- |
| `index.html`, `js/tv.js`, `css/tv.css` | TV 화면: 방 만들기, QR, 게임 화면 |
| `play.html`, `js/pad.js`, `css/pad.css` | 휴대폰 컨트롤러: 조이스틱, 냥! 버튼, 흔들기, 위로 휘두르기 점프, 기울기 |
| `js/common.js` | 공통 설정: 고양이 4마리 색, 방 코드, PeerJS/ICE 설정 |
| `vendor/` | PeerJS 1.5.5, qrcode-generator 2.0.4 (빌드 없이 그대로 불러씀) |
| `art/mockup/` | 픽셀아트 시안과 그리는 코드 (`pix.js`: 팔레트, 디더, 스프라이트 / `scenes.js`: C 지도, A 클로즈업) |
| `art/3d-compare/` | 3D 비교 페이지 (Three.js). `npm i && npm run build` → `dist/index.html`(고양이 제작 방법 6가지), `dist/pixel-methods.html`(화면 전체 픽셀 / 무늬만 픽셀 / 섞기), `dist/baked-light.html`(구운 픽셀 + 실시간 빛: 픽셀마다 색·면 방향·3D 위치를 굽고 빛과 그림자만 매 순간 계산), `dist/felt.html`(펠트 인형 감성: 코드로 짠 천 무늬, 바늘땀, 단추 눈, 스톱모션), `dist/proportions.html?n=2.5&pose=stand|hang`(펠트 고양이 등신 시안 한 장씩 그리기, 결과 이미지는 `art/proportions/`). 공통 코드는 `src/cats.js`, `src/rockpaint.js`. 6번 모델은 `blender/cat_blender.py`로 만든 GLB |
| `quilt-src/` | Patchwork Quilt 원본 v1.0.3 (참고용, 고치지 않음). 출처·라이선스는 `SOURCE.md`, `LICENSE`, `LICENCE-NOTES.md` |
| `pixel-quilt/` | 퀼트 산 시제품 (Three.js + Vite). `npm i && npm run dev` → http://localhost:5413/quilt.html(**퀼트 버전, 채택**), `/`(구운 픽셀 버전, 비교용), `/cat.html`(고양이 동작 시안: 2등신 펠트 고양이 네 발 점프, 움직임 방식 12장/24장/섞기/부드럽게 비교, `?mode=`). `/biped.html`(**두 발 고양이 동작 시안 2판**: 달리다 점프 → 매달렸다 끌어올라 가기 → 냥펀치 → 반격 맞고 뒤로 떨어지기 → 어질어질 일어나기 + 게임 주스(찌그러짐·늘어남, 히트스톱, 화면 흔들림, 솜뭉치 먼지, 별, 쿠션 눌림, 머리 출렁, 귀 납작, 번쩍). 효과는 모두 "시각 → 모습" 함수라 `window.__freezeT`로 멈춰 찍을 수 있다. `?clip=이름&t=초&zoom=3` 한 자세 보기, `?shake=0`, **`?bg=granite|snow|quilt`(또는 주소 끝 `#granite`) 배경 고르기, `?look=sprite` 또는 화면의 "픽셀 스프라이트로 보기" 버튼: 같은 장면을 픽셀 스프라이트 방식(`src/sprite-look.js`: 360p 직교 카메라, 툰 3단계 명암, 1px 외곽선, 픽셀 스내핑, nearest 확대)으로 비교**). `/tune.html`(**고양이 꾸미기**: 슬라이더로 머리·귀·눈·주둥이·몸·꼬리·털·색 조절, 브라우저에 저장되어 biped의 "내 고양이"로 나옴, "설정 복사"로 Claude에게 전달). (꾸미기는 이전 부품 조립 고양이용. 새 인형에는 아직 없음.) **지금 고양이: 니들펠트 인형 `src/felt-doll.js`** (사용자 그림 `art/reference/felt-cat-gemini-2026-12-01.png` 기준, 몸은 `tools/doll/make_cat.py`가 빚은 `public/figure/cat-doll.glb`, 뼈 비율 `tools/doll/proportions.json`). 이전 두 발 고양이 `src/felt-biped.js`(보이지 않는 뼈대 + 천 부품, 뼈 길이를 줄여 2등신), 동작 데이터 `public/figure/cat-moves.glb`(Quaternius UAL 1·2 무료판 CC0에서 34개 골라 만듦, 만드는 법·출처 `tools/README.md`). 네 발 고양이(이전 시안) `src/felt-cat.js`. 장면 `src/mountain.js`, 퀼트 버전 `src/quilt-view.js`, 원본에서 옮긴 코드 `src/from-quilt/` |
| `art/blender/` | **Blender 시작 파일** `cat-doll-start.blend`(사용자가 직접 다듬음)와 사용법 `README.md`. 내보낸 glb는 `pixel-quilt/public/figure/cat-doll-blender.glb`로 넣으면 `felt-doll.js`의 `makeFromBlender`가 뼈 이름으로 연결해 그대로 씀. 시작 파일은 `pixel-quilt/tools/doll/make_blend.py`(pip `bpy`)로 만듦 |
| `pixel-quilt/board.html` | **냥봉산 말판 시안 (지금 기준)**: 산 모양 지도 → 계단식 확대 → 주사위 → 칸마다 깡총 점프 → 갈림길 고르기 → 체력 바닥나면 매달렸다 휴식 바위로 추락 → 지도로. 코드 `src/board-demo.js`(연출 대본, 시각→모습), `src/rock-board.js`(산·칸 돌·분필 길·안개·하늘), `src/sprite-look.js`(픽셀 스프라이트). 글꼴 갈무리 `public/fonts/` |
| `pixel-quilt/island.html` | **냥봉산 섬 느낌 시험 (2026-12-02, 사용자 구상 그림 `art/reference/cat-island-concept-2026-12-02.png` 기준)**: 작은 바위를 이어 붙이지 않고 구역마다 큰 덩어리. 아래 = 주상절리(육각 기둥) 계단 단 9개(윗면 풀, 가끔 맨 돌·한 마디 낮은 기둥), 칸 = 단 앞에 홀로 선 밝은 육각 기둥(연두 이끼 윗면 + 풀포기), 휴식 공간 = 앞으로 넓게 나온 평평한 기둥 단 + 고양이 물건(도리이, 상자, 털실, 생선 말리는 대, 스크래처, 귀 달린 돌등) + 나무·덤불(Quaternius CC0, `public/board/plants.glb`). 위 바위산·설산은 임시(봉우리 두 개 = 고양이 귀), 바다·물거품·발바닥 젤리 섬 3개. 코드 `src/island-world.js`(장면), `src/island-test.js`(화면: 지도/칸 확대/휴식 공간, 픽셀/매끈, 손그림 선, `?view=`). artifact https://claude.ai/artifact/CskbjqUjJtf6nHNFqFnRfY |
| `pixel-quilt/assets-compare.html` | **에셋 팩 비교(바위·나무)**: 팩마다 바위·나무를 말판과 같은 빛·픽셀 방식으로 나란히 그림(픽셀/매끈, 칸 확대/지도 크기, 정면/비스듬히). 모델은 `tools/assets/convert_compare.py`(bpy)가 `public/compare/`에 만듦(**git 제외**, 비공개 팩이 섞여서). artifact에는 재배포 가능한 팩 5개만 넣음 |
| `pixel-quilt/cliff.html` | **절벽 보기**: ① **넓은 절벽 벽**(`public/cliff/cliff-wall.glb`, 그림 `art/reference/cliff-wall-gemini-2026-12-02.png`)과 ② **바위 근경**(`cliff-detail.glb`, 그림 `cliff-gemini-2026-12-02.png`)은 **그림을 그대로 옮긴 부조**: `tools/cliff/relief_analyze.py`(얼룩 지운 면 색, 틈·금·이끼 찾기, 바위 나누기, 빛 방향 추정) → `relief_build.py`(면 밝기와 바위 가장자리로 면 기울기를 정해 푸리에 적분 → 높이, 금은 홈, 틈은 뒤로, 원본 해상도 면 색 그림을 앞에서 입힘, 바탕색은 점마다). **바위 근경(덩어리)**(`cliff-rocks-detail.glb`, `?model=rocks`): 같은 분석으로 바위 하나하나를 떨어진 덩어리로 만듦 `tools/cliff/relief_rocks.py`(외곽선을 매끈한 꺾은선으로, 가장자리를 지키는 삼각형 나누기(pip `triangle`), 앞면 = 음영으로 추론한 높이(`relief_height.py`, 부조와 공통), 옆면 = 뒤쪽 바탕판까지 안쪽으로 좁아짐, 긴 금만 홈, 바위에 입힌 그림은 가는 어두운 붓질을 지움, 뒤에 원본 그림을 입힌 바탕판). 버튼: 정면(그림과 맞춤)/게임 각도/비스듬히, 그림 음영/빛으로 음영, 원본 겹치기. ③ 지난 시안 **절벽 조각 A** (사용자 Gemini 그림 `art/reference/cliff-gemini-2026-12-02.png` 기준): 모따기한 기둥 바위·V자 홈 금·윗면 이끼·풀 덤불·잔돌. 모델은 `tools/cliff/make_cliff.py`(Blender 스크립트, SEED로 같은 결과)가 만든 `public/cliff/cliff-a.glb`. 사용자 Blender에도 MCP로 같은 스크립트를 넣어 둠(글 창 `make_cliff.py`, Alt+P로 다시 만들기). 화면 버튼: 게임 각도/그림 각도, 전체/칸 확대, 픽셀/매끈, 손그림 선, 원본 그림 |
| `pixel-quilt/rocks.html` | **바위 모델 100가지** (2026-12-02 3판, 지금 기준): `tools/rocks/make_rocks.py`(Blender 스크립트, SEED로 같은 결과, `ROCKS_ONLY="1-50"`로 일부만)가 만든 `public/rocks/rocks-100.glb`. 기둥 25(위가 넓음·아래가 넓음·불룩·기울어짐·두 덩어리·가늘고 높음·꺾임·잘록) · 덩어리 25(앞뒤로 두껍고 윗면 제각각) · 발판 15(윗면 거의 평평) · **넓은 벽 15**(4판: 한 덩어리 몸통에서 각진 조각이 떨어져 나간 자리를 파냄 + 일부는 같은 조각을 반대로 솟게 해 튀어나온 부분, 동그란 자리는 얕게·길쭉한 자리만 깊게, 얇고 넓게 뜯겨 나간 자리, 윗모서리는 완만하게(67·69·70·71·73·75·77번은 사용자가 좋다고 한 3판 윗부분 그대로 — 3판 주사위 순서를 `plan_v3`로 다시 따라가서 같은 조각을 얻음, 새 무작위는 `r2`), 절반은 아래가 넓게 퍼져 옆에서 보면 둔각; 5판은 번호별 손질 표 `WALL_EDIT`: 조각 이름 F·T·B·C·P는 `ROCKS_DEBUG=폴더`로 실행하면 `ops_번호.json`에 윤곽이 나옴) · 잔돌 20. 꺾인 모서리(평면에서 잘라 한쪽을 밀어 꺾음), 모서리를 가로지르는 틈(모서리 쪽이 넓고 안으로 가늘어짐), 넓은 면은 가장자리에 걸쳐 한 겹 뜯겨 나감(넓은 벽 제외). 불리언은 MANIFOLD(실패하면 EXACT), 모양이 망가지면 모따기를 줄이고 안팎을 맞춤. 색은 점마다: 튀어나온 정도 밝기 + 약한 돌 얼룩 + 자연스러운 이끼. 픽셀 모드에서 바위는 명암 8단계(`sprite-look.js` `makeFineRamp`). 사용자 Blender 모음 `Rocks_100`(2판 `Rocks_20`은 숨김, 글 창 `make_rocks.py`). 화면: 종류 고르기(모두/기둥/덩어리/발판/넓은 벽/잔돌), 모아 보기/하나씩(게임 크기), 정면/게임 각도/비스듬히, 픽셀/매끈, 손그림 선, 튀어나옴 밝기/한 색. artifact https://claude.ai/artifact/QieiezKyNPn7oV9qF6gc3g |
| `pixel-quilt/route-board.html` | **루트 말판 초안**(2026-12-05): 다듬은 지형 + 루트 A/B/C(`public/route/`, `tools/routes/export_board.py`가 terrain-3·routes blend에서 내보냄) 위에서 말판 연출(지도 → 확대 → 주사위 → 저장된 궤적대로 깡총 → 갈림길 → **턱시도: 주사위 5에서 "3칸만 갈래" → 안개 속 깜짝 칸(오이)에 화들짝 → 아래 들판으로 추락**). 2026-12-05부터 루트 4판(해먹 없음), 고양이 0.4m·칸 확대 화면 높이 1.3m, 단 위에 **사용자가 그린 풀**(`public/flora/grass_1~4.png` 4색 + `flower_blue.png`, `src/flora.js` `loadUserGrass`/`userGrassField`, 64×64 = 0.23m, `?grass=0`으로 끔). 코드 `src/route-board.js`, 주소 `?v=A|B|C`. **그림 방식 `?look=painted|skill|video|mix`: 기본 `painted` = 4 그림 절벽(지형 4판 각진 벽 + 벽 무늬 그림, 기획서 10장)**, 비교용 3가지(`src/route-looks.js`: 스킬대로 = 한 색·툰 빛·모든 외곽선·손그림 선 / 영상대로(beatender 광고 영상 분석) = 배경 외곽선 없음·약한 빛·그림 무늬(세로 판·홈·밝은 테두리, 풀 얼룩·꽃 점)·청록 그늘·흘러내리는 풀·울퉁불퉁한 구 + 잎 그림 나무 / 섞기 = 스킬 빛·손그림 선 + 영상 색·무늬·풀·나무, 배경 외곽선만 끔), 세 방식 같은 바탕색(영상에서 잰 색), 비교 그림 `art/reference/route-board-looks-2026-12-05.png`. 사진용 `?cam=x,y,h`. **고양이 = 사용자 고양이**(`art/blender/cat1204.blend`, 2026-12-05 임시 뼈대: `tools/doll/rig_user_cat.py` → `public/figure/cat-user.glb`·`art/blender/cat1204-rigged.blend`, 팔만 T자로 들어 올림, 색은 고양이마다 한 색), `?cat=doll`은 예전 펠트 인형. 화면 높이 픽셀 `?px=240`. `sprite-look.js`에 물체별 외곽선 끄기 `userData.noLine`(번호 = 물체×32 + 손그림×16 + 외곽선 없음×8 + 재질). 투명 반구는 `userData.glass`(선·번호 그리기에서 뺌). artifact https://claude.ai/artifact/5tG4cXEgXwueNsUBXVsGJP |
| `pixel-quilt/board-game.html` | **말판 · 혼자 시험**(2026-12-06, 말판 뼈대 1·2단계): 휴대폰 하나로 위 = TV 화면, 아래 = 차례인 고양이의 휴대폰 화면, 고양이 2~4마리를 번갈아 조작. 라운드(임시 등수 버튼 → 체력 10/9/8/7) → 1등부터 주사위 → 1~주사위 수 중 칸 수 고르기(보이는 칸 높이·합, 안개 칸은 ?) → 깡총 이동 → 갈림길 5초 → 체력 모자람(매달렸다 추락)·깜짝 칸(오이) → 들판, 꼭대기 도착 또는 10라운드. **2단계**: 상자(꼴찌·상자 칸, 흔들기/버튼으로 열기, 최대 2개)·아이템 15가지(밧줄 빼고, 확률은 기획서 7장), 같은 칸 대결·냥펀치(5초 양쪽 버튼 연타, 진 쪽 2칸 아래·조각 빼앗김), 왕관 조각 칸, 승리 = 조각 3개 + 꼭대기. 추락 예측은 없앰. **규칙은 화면과 따로 `src/game/board-rules.js`**(진짜 TV+휴대폰 연결에도 그대로 쓸 것, gen.py 시뮬레이션과 같은 결과 확인: A 60%·B 54%·C 62%). 화면 `src/board-game.js`(그림·동작은 route-board.js에서 옮김), 안개 = 발판을 덮는 구름. 주소 `?v=A|B|C&n=2|3|4&seed=`. 라운드 시작에 미니게임 '동굴 물웅덩이'(나 1마리 + 컴퓨터) 또는 등수 직접 정하기. 아직 없음: 밧줄, 다른 미니게임, 팀전·왕 사냥. artifact https://claude.ai/artifact/TiUCL3z3RfuYMB1syVeF7q |
| `pixel-quilt/cave-game.html` | **첫 미니게임 "동굴 물웅덩이" 첫 판**(2026-12-06): 휴대폰 하나로 나 1마리(화면 조이스틱·점프·냥! / 키보드 방향키·스페이스·K) + 컴퓨터 3마리, 또는 관전. 규칙 `src/game/cave-rules.js`(60초, 종유석 그림자·구멍, 물방울, 물결 점프, 밀치기, 컴퓨터 고양이 `botInput`, 연잎 V자 틈 안쪽은 건널 수 있게 '다리'), 화면 `src/cave-game.js`(`runCaveGame()`: 말판에서도 불러 씀), 단독 페이지 `src/cave-page.js`. 배경 `public/cave/cave-scene.glb`(`tools/cave/export_cave_glb.py`가 Blender 초안에서 큰 연잎 빼고 내보냄), 큰 연잎은 `leaf_shape.json` 윤곽 + 사용자 윗면 그림 + 발광 맵. 화면 높이 360픽셀. **그림 작업 도구(2026-12-07)**: `runCaveGame({tools:true})`(단독 페이지만)이면 오른쪽 위에 빛 번짐 비교(`src/pixel-bloom.js`: pixel/soft/mix/none, localStorage `catparty-cave-bloom`, 기본 pixel), 멈춤, 🎨 내 그림 넣어 보기(`src/cave-art.js`: 2D 그림 PNG를 localStorage에 저장해 자리표시 위치·구멍·효과에 바로 씀, 1칸 = 1/147 m, `_glow` 발광). **빛(2026-12-07)**: 잎맥 발광 없음, 광원 = 물 아래·천장 반딧불이·버섯·꽃봉오리, 빛 받은 면을 2단계 납작한 색 면으로(`src/pool-light.js` `createPooler`: MeshToonMaterial의 빛 계산을 바꿔 끼움, 값 `POOL`), 외곽선·픽셀 맞춤은 `sprite-look.js`(`render(target)`로 번짐과 이어 씀). 기본 그림 `public/cave/art/`(`cave-art.js` `defaultArt`). **구멍(2026-12-08)**: 연잎을 진짜로 뚫음(구멍 그림에서 가장 많이 쓴 색 = 뚫리는 곳, 나머지 = 테두리 장식). **빛 조절 패널** `src/cave-tune.js`(`🎛 빛 조절`, 기본값 `TUNE_DEFAULT`, "설정 복사" 글을 받으면 기본값에 넣음). artifact https://claude.ai/artifact/UMS272RYYDwFyAG7NJZTwb |
| `pixel-quilt/hockey-game.html` | **2대2 미니게임 "털뭉치 하키" 첫 판**(2026-12-06): 나 + 컴퓨터 동료 vs 컴퓨터 2마리, 또는 관전. 규칙 `src/game/hockey-rules.js`(60초, 연장 골든골, 냥! 꾹→떼기 슛·밀치기, 끼임 방지, 컴퓨터 `hockeyBot`), 화면 `src/hockey-game.js`(`runHockeyGame()`: 말판 룰렛에서도 불러 씀), 단독 페이지 `src/hockey-page.js`. 그림은 코드로 그린 임시(풀밭·나무 울타리·상자 골대·털실). artifact https://claude.ai/artifact/4ehTZTE9TqNqjvuBchJfFq |
| `pixel-quilt/king-game.html` | **1대3 미니게임 "왕을 잡아라" 2판**(2026-12-06): 왕 또는 사냥꾼 1마리 + 컴퓨터, 또는 관전. 규칙 `src/game/king-rules.js`(60초, 4.4×2.6m 고리 마당, 왕 등 뒤 바구니 생선 3마리를 등 뒤에서 덮쳐 빼 가기, 왕 방어 자세·돌진, 낮은 담(왕만 넘음, 3번이면 부서짐)·트램폴린·넘어지는 기둥·고양이 문 터널 `WALLS`·`PILLARS`·`PADS`·`DOORS`, 컴퓨터 `kingBot`·손맛 값 `BOT`), 화면 `src/king-game.js`(`runKingGame()`), 단독 페이지 `src/king-page.js`. 말판: `board-rules.js` `kingCheck`(4마리, 1·2위 7칸 이상 차이, 2라운드 쉼)·`kingStams`. artifact https://claude.ai/artifact/AD1j3S4zo37Vx2RU1CDsqd |
| `pixel-quilt/laser-game.html` | **개인전 미니게임 "레이저 포인터 쟁탈" 첫 판**(2026-12-06): 나 1마리 + 컴퓨터 3마리, 또는 관전. 규칙 `src/game/laser-rules.js`(60초, 거실 러그 3.6×2.2m, 움직이는 빨간 점에서 가장 가운데 한 마리만 점수, 몸 충돌, 냥! 밀치기, 생쥐 + 흔들기/연타 게이지 덮치기, 컴퓨터 `laserBot`·`LASER_BOT`), 화면 `src/laser-game.js`(`runLaserGame()`: 말판 룰렛 개인전에서도 불러 씀), 단독 페이지 `src/laser-page.js`. artifact https://claude.ai/artifact/AXzUyo4f3cz4DShP67sNfe |
| `pixel-quilt/hide-game.html` | **1대3 왕 사냥 미니게임 "덤불 숨바꼭질" 2판**(2026-12-06): 왕(생쥐 옷, 작고 빠름) 또는 사냥꾼 1마리 + 컴퓨터, 또는 관전. 규칙 `src/game/hide-rules.js`(60초, 정원 5.6×3.2m 덤불 22개 `BUSHES`, 덤불 안 = TV에서 사라짐, 10초마다 찍 소리 + 그때만 덤불 바스락, 찾히면 화들짝 위로 점프 → 내려오며 연막·가까움 진동 `near()`, 냥! 뒤지기 3번 찾기, 찾힌 왕은 놀래키고 연막, 컴퓨터 `hideBot`·`HIDE_BOT`), 화면 `src/hide-game.js`(`runHideGame()`), 단독 페이지 `src/hide-page.js`. 말판 왕 사냥 = 왕을 잡아라/숨바꼭질 반반. artifact https://claude.ai/artifact/7SvX7AJ9pZYy3SChkVmVzD |
| `pixel-quilt/maze-game.html` | **2대2 미니게임 "털뭉치 미로 쟁반" 첫 판**(2026-12-06): 나 + 컴퓨터 동료 vs 컴퓨터 2마리, 또는 관전. 규칙 `src/game/maze-rules.js`(60초, 쟁반 1.5×1.0m 같은 미로 둘, 한 명 좌우·한 명 앞뒤 기울기, 구멍·확인 지점, 냥! 같이 누르면 톡 점프, 컴퓨터 `mazeBot`·`MAZE_BOT`), 화면 `src/maze-game.js`(`runMazeGame()`: 휴대폰 기울기 센서/막대 끌기/키보드), 단독 페이지 `src/maze-page.js`. artifact https://claude.ai/artifact/YZtgmamiNgKo5HwKLNrkqz |
| `pixel-quilt/boat-game.html` | **2대2 미니게임 "종이배 개울 경주" 첫 판**(2026-12-06): 나 + 컴퓨터 동료 vs 컴퓨터 2마리, 또는 관전. 규칙 `src/game/boat-rules.js`(개울 40m `creekX`·`creekHW`, 왼쪽/오른쪽 노, 같이 저으면 영차, 바위·연잎·소용돌이·생선, 물 튀기기, 뒤처지면 물살, 끼임 방지, 컴퓨터 `boatBot`·`BOAT_BOT`), 화면 `src/boat-game.js`(`runBoatGame()`: 카메라가 두 배 가운데를 따라감, 젓기 버튼/앞뒤 기울기), 단독 페이지 `src/boat-page.js`. 말판 2대2 룰렛 = 하키·미로·종이배 중 하나. artifact https://claude.ai/artifact/4UU2q1fUGdAYTZToe6S1ZV |
| `pixel-quilt/potato-game.html` | **개인전 미니게임 "뜨거운 군고구마" 4판**(2026-12-06): 나 1마리 + 컴퓨터 3마리, 또는 관전. 규칙 `src/game/potato-rules.js`(마당은 맵 데이터 `map`(기본 흙 마당 4.4×2.6m, 맵 편집기로 바꿈), 새 고구마는 모닥불에서 튀어나와 무작위 고양이 머리 위로, 8~15초 뒤 펑, 받은 뒤 1.5초 못 던짐, 앞쪽 고양이로 휘는 던지기, 닿으면 자동으로 받음, 안 들고 있으면 냥! = 앞으로 돌진(부딪히면 밀침, 돌진 중에도 받음), 던지는 거리 1.4m, 떨어지면 0.6초 뒤 던진 고양이에게 빠르게 굴러감(아무도 안 받은 채 터지면 던진 고양이 탈락), 컴퓨터 `potatoBot`·`POTATO_BOT`), 화면 `src/potato-game.js`(`runPotatoGame()`: 휴대폰 휘두르기로도 던짐), 단독 페이지 `src/potato-page.js`. 말판 개인전 룰렛 = 동굴·레이저·군고구마 중 하나. artifact https://claude.ai/artifact/4ALCL7M1c8WGRSfvpKJjD9 |
| `pixel-quilt/map-editor.html` | **미니게임 맵 편집기 첫 판**(2026-12-06, 지금은 군고구마 마당): 물건(끌기·돌리기·크기·복사·지우기, 기본 물건 + 사용자가 만든 새 물건: 이름·모양·색·크기·부딪힘), 벽(끌어 그리기, 재질·높이·두께), 바닥 칠하기(흙·풀·모래·돌길·진흙·물, 물은 고양이 못 들어감), 환경(마당 크기·바탕·울타리·가장자리 풀·바깥 색·낮/노을/밤), 되돌리기, 브라우저 자동 저장, 이 맵으로 시험하기, 설정 복사/붙여 넣기. 맵 형식·충돌 `src/game/map-data.js`(규칙 공용), 그리기 `src/map-view.js`(편집기·게임 공용), 편집기 `src/map-editor.js`. 테스트용 `window.__editor.screenOf(x,y)`. artifact https://claude.ai/artifact/XDZD9QU8AkjKnoxbAM6wtM |
| `pixel-quilt/flora-sample.html` | **풀밭·나무 견본**(2026-12-05, 영상 분석): `src/flora.js` = 화면을 보게 세운 그림 카드(투명 배경, 코드로 그림). 풀밭 = 바탕색 위 풀 카드(4색 무리 + 섞임, 나무 둘레·벽 밑은 어둡게, 풀포기·꽃 점), 나무 = 3D 줄기 + 어두운 속 덩어리 + 모양보다 크게 쌓은 잎 카드(둥근 나무·침엽수), 덤불 = 잎 카드 + 분홍 꽃 + 외곽선. 카드는 그림자를 따로 받음. `sprite-look.js`가 카드의 투명한 곳을 번호·깊이에서 뺌(`userData.cutMap`). `?view=close|mid|map`. 그림 `art/reference/flora-sample-2026-12-05.png` |
| `pixel-quilt/tools/routes/` | **루트 생성기**(2026-12-04, **4판 2026-12-05**: 고양이 0.4m 몸 규칙, 해먹 없음, 점프 1.05배, 1/2/3칸 25/25/50, 새 이동 규칙 시뮬레이션 `simulate_rules`, 순서는 `README.md` 끝, 결과 `art/blender/terrain-4-routes.blend`): 사용자 지형의 벽에 발판·휴식 바위·갈래를 짜서 `routes.json`(게임용 칸·연결·비용·추락 자리)과 `art/blender/terrain-2-routes.blend`(모음 `루트/Route_A·B·C`, 선 색 초록 1·노랑 2·빨강 3칸)를 만든다. 쓰는 법 `README.md` |
| `pixel-quilt/tools/terrain/` | **지형 4판**(2026-12-05): `build_terrain4.py`가 지형 3판 윤곽(`outlines3.json`)을 0.35~0.9m마다 꺾어 진짜 세로 모서리를 만들고(발판·해먹 자리는 3판 벽면 그대로) 벽마다 무늬 그림(`painted_wall3.py`, 밝기 0~3 패턴, 128칸=1m)을 입혀 `art/blender/terrain-4.blend`(+`terrain-4-tex/`)를 만듦. 루트는 그대로 쓰고 `routes/gen.py`로 검사(새 줄 '발판이 벽에 붙어 있음'), `build.py`·`export_board.py`로 `terrain-4-routes.blend`·`public/route/`. 견본 `wall-sample.html?sample=painted`(`painted_sample3.py`). 이전: **지형 다듬기**(2026-12-05): 사용자 지형 `terrain-2.blend`의 단 윤곽에서 4cm 계단과 약 1m보다 작은 굴곡을 펴서(`smooth_outline.py`, 가우스 흐림 1m) 수직 벽 + 평평한 단으로 다시 세움(`build_terrain.py`) → `art/blender/terrain-3.blend`(물체 이름 `Plane`, 단 높이·크기 같음). 비교 그림 `art/reference/terrain2-vs-terrain3-2026-12-05.png` |
| `art/blender/cave-pool-draft.blend` | **동굴 물웅덩이 미니게임 Blender 초안**(2026-12-05, 기획서 9장): 큰 연잎(3.0×2.2m, **2026-12-06부터 사용자 제미나이 그림 `art/reference/cave-gemini-2026-12-06.png`의 윤곽·잎맥을 그대로 뽑아 씀**: 윤곽 `pixel-quilt/tools/cave/leaf_shape.json`, 뽑는 코드 `tools/cave/leaf_trace/`(그림 40° 시점을 위에서 본 모양으로 펼침), 윗면 평평·두께 5cm), 작은 연잎 8, 종유석 10 + 떨어지는 것, 석순 10, 뒤쪽 낮은 천장·양옆 벽, 물, 2D 자리 표시(`Cave_2D_자리표시`), 고양이 0.4m 크기 표시, 카메라 40° 원근 없음 640×360, 조명(천장 따뜻한 빛·잎 빛·버섯 점빛), 컴포지터 Glare. 만드는 코드 `pixel-quilt/tools/cave/make_cave_draft.py`(사용자 Blender에도 MCP로 넣음). 텍스처 밑그림 `art/textures/cave/`(1m=160칸, 바꿔 넣는 법 `README.md`), 팔레트 `art/palettes/cave-palette.txt` |
| `assets/packs/` | 받은 3D 에셋 원본 압축 파일(**CC0 등 다시 나눠 줘도 되는 것만**, 공개 저장소라서). 목록·라이선스·쓸 곳은 `README.md`. 재배포가 안 되는 묶음·라이선스 불명 묶음은 **비공개 저장소 `dudrhkd9898/cat-party-assets-private`**(`packs/`, 목록 `README.md`)에 둔다 |
| `pixel-quilt/tv-game.html`, `pixel-quilt/pad.html` | **진짜 TV + 휴대폰 1대**(2026-12-07): TV = 말판 그림(board-game.js를 그대로 불러옴, 조작 화면 `#pad`는 화면 밖에 숨김) + QR·방 코드, 휴대폰 = TV가 보내는 조작 화면을 그대로 보여 주고 누름·끌기·흔들기·기울기를 TV로 보냄(TV의 숨긴 #pad에 같은 자리 '누름'을 일으킴, 진동은 휴대폰에서). 코드 `src/tv-game.js`, `src/pad-remote.js`, 공용 `src/net/remote-pad.js`(PeerJS 설정, 바뀐 곳만 고치는 `morph`). PeerJS id `catparty-tv1-<방코드>`, 방 코드는 다시 불러와도 유지(sessionStorage). 휴대폰 1대가 모든 차례를 맡음. **2026-12-08 안정화**: 조이스틱 손잡이는 휴대폰이 직접 그리고 좌표는 판(.stick) 기준, 1초 핑·4초 무응답이면 조용히 다시 붙음, 휴대폰 왼쪽 아래 상태 글(연결 방식·ms·끊김 횟수). **배포: `pixel-quilt/tools/build-tv.sh` → 저장소 맨 위 `game/`(빌드 결과, 직접 고치지 않음) → https://dudrhkd9898.github.io/cat-party-game/game/** |
| `art/island/`, `pixel-quilt/tools/island/` | **냥봉섬 (2026-12-09, 다른 대화창에서 옮겨 옴, 지금 무대)**: 초승달 섬 + 고양이 머리 산. 섬 덩어리·얼굴 확정 10차 `art/island/nyangbong_island_blockout_v10.blend`(그림 `island_blockout_v10.png`·`island_head_closeup_v10.png`), 기준 그림 `island_ref_confirmed.png`(섬 구성·색만, 얼굴은 블렌더 것이 기준), 인수인계 원문 `art/island/인수인계-2026-12-09.md`. 만드는 스크립트 `tools/island/blockout10.py`(결과를 art/island/에 저장), `post10.py`, 발판 시험 조각 `terrain_test_build.py`. **암벽(기둥 덩어리) 시험 1~11차는 쓰지 않기로 함(2026-12-09 사용자 결정: 원래 지형 `beach_v1.blend`로 돌아감). 아래는 기록.** 11차 `tools/island/cliff_test_v11.py`(10차 바탕: 오른쪽 튀어나온 바위 `round`·`cliff`는 위에서 짧게 꺾이고 발치에서 한 번 더 꺾이는 기둥 `KIND_PF`, 깎기를 어깨·발치에 → `art/island/cliff_test_v11.blend`), 10차 `cliff_test_v10.py`(9차 바탕, 위에서 본 모양 다듬기는 끔: 튀어나온 덩어리만 옆 실루엣을 평면 깎기로 둥글림 `round_side`·`ROUND_OUT`, 풀 `GRASS_IN` 0.16 → `art/island/cliff_test_v10.blend`), 9차 `cliff_test_v9.py`(8차 바탕: 오른쪽 덩어리 종류와 리듬 `kinds`·`KIND_PF`(round·cliff 튀어나옴 / slant·pillar 들어감), 둥근 덩어리 다듬기 `roundish`, 윗면 = 바위색 `Ledge_top` + 안쪽 풀 `Ledge_grass`(`GRASS_IN`) → `art/island/cliff_test_v9.blend`), 8차 `cliff_test_v8.py`(6차 바탕: 기둥 먼저 배치, 오른쪽은 둥근 기둥 `round_`·`CONVEX`, 윗면 = 기둥 윗면 합친 모양 그대로 + 좁게 패인 곳만 메움 `Cliff_fill`, 구간 윗면 한 높이 `Hf` → `art/island/cliff_test_v8.blend`), 7차(쓰지 않음: 순서를 바꿔 사용자 뜻과 반대) `cliff_test_v7.py`(윗면 모서리 선 `EDGE`를 먼저 정함 → 기둥 윗면 앞 모서리를 EDGE에 맞춤 → 윗면 `Ledge_top` = EDGE 안쪽 한 장, 볼록한 실루엣 `CONVEX`·`OTHERS`, 둥근 바위 덩어리 `boulder` → `art/island/cliff_test_v7.blend`), 6차 `cliff_test_v6.py`(윗면 = 기둥 윗면 바깥 모서리를 따라 그린 새 면 `Ledge_top`(섬 위에 얹음, `ztop`), 오른쪽 기둥은 왼쪽 느낌으로 `S_SPLIT`, 옆 실루엣 `PROFILES` → `art/island/cliff_test_v6.blend`), 5차 `cliff_test_v5.py`(가로 어깨 띠 + 옆 실루엣 여섯 가지 `PROFILES`, 섬 선반을 바위 윗면 모양까지 넓힘(시험 파일 안의 Island만 고침) → `art/island/cliff_test_v5.blend`), 4차 `cliff_test_v4.py`(영상 분석대로 자르기: 곧은 세로 면 + 윗 꼭짓점 Y자·긴 빗금, 뒤 바위 띠 `BAND_F`, 풀은 윗면을 합쳐 둥글게 한 장(shapely) `paint`, 낮은 덩어리 `LOW_KEEP` 2개 → `art/island/cliff_test_v4.blend`), 3차 `cliff_test_v3.py`(1차 기둥 모양 + 사용자 표시 반영: 선반 높이 덩어리 `full`은 윗면 = 선반 높이 `HI`, 받침·사이 덩어리, 조금만 깎기 `cut`, 납작한 색 칠 `Cliff_paint` → `art/island/cliff_test_v3.blend`), 2차(쓰지 않음) `cliff_test_v2.py`(이웃 덩어리가 이음면을 함께 씀, 평면으로 모서리 깎기 `cut`, 윗면 바깥 모서리 = 매끄러운 곡선 `RIM_OUT`, 풀 덮개·바위 테 `RIM` → `art/island/cliff_test_v2.blend`), 1차 `cliff_test_v1.py`(영상 느낌: 첫 선반 벽 한 구간 앞에 각진 바위 덩어리·틈 바탕·풀을 따로 놓음, 면 방향으로 4단계 색 `FACE_COL` → `art/island/cliff_test_v1.blend`). **홈 접어 넣기 3차(지금 하는 일)** `tools/island/groove_fold_v2.py`(사용자 그림 `art/island/user_sketch_outline_profile_2026-12-09.jpg`의 윤곽·단면대로: 홈 선 + 양옆 어깨 선을 나이프로 긋고, 홈을 넣은 뒤 어깨 선·덩어리 면의 점을 윤곽(호 `ARC`·어긋남 `STEP`)과 단면(`PROFILES` 5가지)에 맞게 옮김 → `art/island/groove_fold_v2.blend`). **홈 접어 넣기 1·2차(이전)** `tools/island/groove_fold_v1.py`(사용자가 Blender에서 직접 판 홈 예시 `art/island/user_groove_example.blend` 위에, 같은 방식(나이프로 선을 내고 안으로 밀어 넣기, 홈 옆 벽 점은 따라 들어가지 않고 4~11cm 바깥으로 내밈 `OUT`, 가끔 칸 가운데를 더 불룩하게 `BIG`)으로 홈을 이어 팜 → `art/island/groove_fold_v1.blend`). **지형 손보기 2차(틀로 도려내는 방식, 쓰지 않음)** `tools/island/terrain_cut_v2.py`(beach_v1의 원래 지형에 모서리 부드럽게 `SMOOTH` → (면 줄이기는 끔 `RATIO` 1.0) → 간격 `CELL` 0.5~1.35m로 불규칙하게 세로 선을 긋고, 선마다 위·아래 귀퉁이를 사면체로 도려낸 뒤(`FACET_AT`·`FACET_ANG`·`FACET_W`) V자 홈 90~130°를 곧게 팜(각이 작으면 깊게·크면 얕게 `V_ANG`·`V_DEP`), 시험 구간 `X0~X1` → `art/island/terrain_cut_v2.blend`). **돌 띠 벽 1차(쓰지 않음)** `tools/island/ledge_wall_v1.py`(beach_v1을 열어 첫 선반 벽 한 구간을 참고 영상의 돌 띠 모양으로 다시 세움: 칸·V자 홈·볼록한 앞면·깎은 윗모서리, 물체 `LedgeWall_v1` → `art/island/ledge_wall_v1.blend`; `STEP3=1`로 실행하면 깎기 전 ③단계까지만 → `ledge_wall_step3.blend`, 사용자가 예시를 만들어 주기로 함). **지형 손보기 1차(쓰지 않음)** `tools/island/terrain_cut_v1.py`(beach_v1을 열어 섬을 직접 깎음: 면 합치기 `ANGLE`, 홈 `GAP`·`G_W`·`G_D`, 윗모서리 `CHAMFER`, 모서리 `CHIP`, 시험 구간 `X0~X1` → `art/island/terrain_cut_v1.blend`), 표면 규칙 재질 공용 `surface_rule.py`. **표면 규칙 시험 1차** `tools/island/surface_v1.py`(beach_v1을 열어 섬 재질만 규칙 재질 `Terrain_rule`로 바꿈: 기울기 + 민물과의 거리 `fresh` + 높이, 값 `P`·`COL` → `art/island/surface_v1.blend`). **해변 클로즈업** `tools/island/beach_v1.py`(10차를 열어 해변 소품만 따로 놓고 `art/island/beach_v1.blend`로 저장) + `beach_post.py`(56색·3배·칸 표시 → `beach_v1.png`). 결정은 기획서 2·5·10장. **확정된 얼굴은 건드리지 않음. 암벽을 붙이는 곳의 선반 윗면은 섬을 고치지 않고 기둥 윗면 모서리를 따라 새 면으로 만들어 얹는다(2026-12-09 사용자 결정). 정확한 위치는 사용자 표시 캡처를 받음** |
| `tests/connection_test.py` | TV-휴대폰 연결 자동 테스트 |
| `docs/기획서.md` | 기획서 |
| `docs/진행기록.md` | 날짜순 작업 기록(필요할 때만 읽음, 새 기록은 맨 아래에) |
| `docs/사용자-할-일.md` | **사용자가 따로 할 일**(그림·Blender·결정·나중에 맞출 밸런스·배포). 새로 생기거나 끝나면 고친다 |

TV·휴대폰 페이지는 빌드 단계 없는 순수 HTML/CSS/JS다(`pixel-quilt/`만 Vite 사용). 프레임워크를 들이기 전에 사용자와 먼저 상의한다.

## 연결 방식

- TV 페이지가 방장(PeerJS id `catparty-v1-<방코드>`)이고, 휴대폰이 WebRTC로 직접 연결한다. 처음 찾을 때만 PeerJS 공개 서버를 쓴다.
- 모든 기기가 **같은 와이파이**여야 안정적이다. 다른 네트워크끼리는 직접 연결이 실패한 적이 있다(중계 서버 미도입).
- 주소 뒤에 `?peerhost=127.0.0.1&peerport=9000`을 붙이면 로컬 PeerJS 서버를 쓴다(테스트용). TV가 이 설정을 QR 주소에도 넘긴다.
- 메시지 (JSON)
  - 휴대폰 → TV: `join {id, name}`, `in {x, y, s, tx, ty, r, m}`(초당 30회: 조이스틱, 흔들기 0~1, 기울기, 지연, 센서 유무), `btn`, `jump {p}`(세기 0~1), `ping {ts}`
  - TV → 휴대폰: `welcome {slot, cat, color, name}`, `full`, `pong {ts}`, `buzz {ms}`(진동)
- 같은 `clientId`(localStorage)로 다시 들어오면 원래 자리로 돌아간다. 연결이 끊긴 자리는 30초 유지.
- 실측: 같은 와이파이 태블릿 2대에서 지연 보통 10ms, 최대 40ms. 흔들기와 점프 감도(`pad.js`의 `SWING_START` 9, `SWING_MAX` 30, 흔들기 `(mag-2)/18`)는 사용자가 "딱 적당"하다고 확인했다. 바꿀 때는 먼저 상의한다.

## 실행과 테스트

- 로컬에서 보기: 저장소 폴더에서 `python3 -m http.server 8080` → `http://localhost:8080`.
- 휴대폰 동작 센서(흔들기, 점프)는 **https에서만** 켜진다. 같은 와이파이의 휴대폰으로 PC의 http 주소에 접속하면 연결과 조이스틱은 되지만 센서는 안 된다. 센서까지 시험하려면 Netlify에 배포하거나 https 터널을 쓴다.
- 자동 테스트: `python tests/connection_test.py` (playwright와 Node.js 필요). 로컬 PeerJS 서버와 정적 서버를 띄우고 TV 1대 + 가상 휴대폰 최대 5대로 참가, 이동, 흔들기, 점프, 냥펀치, 새로고침 재접속, 5번째 참가 거절을 확인한다. 출력의 `errors` 가 비어 있고 각 단계 값이 바뀌면 통과다. 화면은 `tests/out/`에 저장된다.
- 컴퓨터 브라우저에서 `play.html` 조작: 방향키/WASD 이동, 스페이스 냥펀치, J 점프.

## 배포

- `main` 브랜치에 올리면 **GitHub Pages**가 저장소를 그대로 보여 준다(https://dudrhkd9898.github.io/cat-party-game/, Netlify는 무료 크레딧 소진으로 멈춤). Vite로 만든 게임은 `pixel-quilt/tools/build-tv.sh`로 `game/`에 빌드해서 함께 올린다.
- 커밋과 푸시는 테스트를 통과한 뒤에 한다.

## 비주얼 규칙 (자세한 건 기획서 10장)

- **2026-12-02 방향 바뀜: 펠트·퀼트 컨셉을 버리고 "진짜 암벽등반 + 픽셀 스프라이트"로 간다.** 사용자가 펠트·퀼트와 픽셀 스프라이트를 비교한 뒤 픽셀 쪽을 골랐다. 그리는 방식은 `pixel-quilt/src/sprite-look.js`(GDC 2026 Never's End 기법: 360p 직교 카메라, 3단계 툰 명암, 1px 외곽선, 픽셀 스내핑). 배경은 `src/rock-world.js`(각진 바위 덩어리 벽, 바위 턱 발판, 하늘 그라디언트, 먼 산). 바위는 **A+C 섞기**(아래 이끼 화강암 → 위 눈)로 결정. **말판 연출: 횡스크롤이 아니라 말이 칸을 따라 깡총깡총 점프로만 이동**(걷기·달리기 없음), 칸은 절벽에서 튀어나온 돌, 위는 안개(기획서 10장). 고양이 모양(그림 기준)은 그대로, 펠트 질감 설정만 뺀다. 아래 퀼트 관련 규칙은 기록으로만 남긴다.

- **2026-12-01 확정: 퀼트 세계를 "퀼트 버전"(매끈한 3D + 원본 후처리)으로 그린다.** 같은 산을 구운 픽셀과 퀼트 버전으로 둘 다 만들어 비교한 뒤 사용자가 퀼트 버전을 골랐다. 컨셉, 스토리, 규칙은 그대로이고 산과 절벽을 퀼트(천 조각을 이어 꿰맨 것)로 만든다. 게임 요소를 퀼트로 옮긴 표가 기획서 10장에 있다.
- 진짜 빛과 그림자로 매 순간 3D를 그리고, 원본 `post.js`의 솔기 그늘·초점 흐림·필름 색감을 쓴다. 무거운 효과는 끌 수 있게 한다(`?lens=0`, `?ao=0`, 화면의 "효과 끄기").
- 보드 구도: C(산 전체 지도) → 차례인 고양이로 **카메라가 다가가** A(정면 클로즈업). 3D 카메라 이동으로 전환한다.
- 고양이는 펠트 인형. 부품(머리, 몸, 팔다리, 꼬리)을 꿰맨 관절 인형으로 만들고, 동작은 스톱모션처럼 정해진 장 수로 끊어 보여 준다.
- 빛은 탁상 스탠드처럼 따뜻하게, 어둡지 않게. 라운드가 진행되며 낮 → 노을 → 밤.
- TV 쪽 기기 부담이 크므로 노트북을 TV에 연결하는 것을 기본으로 본다.
- 글꼴: 갈무리(`art/mockup/fonts/`, OFL)로 정했었다. 픽셀 글꼴이라 퀼트 화면에 맞는지 다시 사용자와 확인한다.
- 탐색 기록(참고만): `pixel-quilt/index.html`(같은 산의 구운 픽셀 버전), `art/3d-compare/src/baked.js`(→ `dist/baked-light.html`), `art/mockup/`(2D 픽셀 시안), `art/3d-compare/dist/index.html`·`pixel-methods.html`·`felt.html`. 새 작업에 픽셀 규칙(480×270 등)을 적용하지 않는다. 펠트 천 무늬·바늘땀·단추 눈을 코드로 만든 예는 `art/3d-compare/src/felt.js`에 있다.

## Patchwork Quilt에서 필요한 것만 가져오기

블렌디(@blendi)의 Patchwork Quilt(https://patch.gg/blendi/patchwork-quilt; 코드 MIT, 그림 CC0, 물리 Rapier Apache-2.0, 인형 뼈대와 동작은 Patch 기본 뼈대 + Quaternius CC0)는 **그대로 쓰지 않고, 기획서 10장 "가져올 것" 표에 있는 기법과 동작만 가져와 고친다.** 망토, 물리 엔진은 보류, 탁자와 방·키보드/패드 조작은 뺀다.

1. **Patch 도구 설치는 사용자 허락을 받고 한다.** 설치 안내: https://patch.gg/llms.txt (Windows PowerShell `irm https://patch.gg/install.ps1 | iex`, macOS/Linux `curl -fsSL https://patch.gg/install.sh | sh`, 또는 Node 20+에서 `npm i -g @patchgg/cli`). 설치 프로그램이 코딩 에이전트에 Patch MCP 서버, 스킬, "게임과 Blender는 Patch를 기본으로" 하는 지시를 추가한다는 점을 먼저 알린다. 로그인은 `pch login`, **사용자는 GitHub 계정으로 로그인하기로 했다**(컴퓨터를 옮겨도 같은 방법으로). 설치 후 에이전트를 다시 시작해야 Patch 도구가 보인다.
2. `pch clone blendi/patchwork-quilt`로 원본을 `quilt-src/` 폴더에 받는다(참고용 원본, 고치지 않음, `.git` 기록은 빼고 파일만). `pch clone`은 Git이 필요하다. 가져다 쓰는 코드는 우리 코드 쪽(`pixel-quilt/src/from-quilt/`)으로 옮겨서 고치고, 옮긴 파일과 출처는 그 폴더 `README.md`에 적는다. **작업과 배포는 이 GitHub 저장소에서** 한다. Patch 안에서 만든 리믹스에는 기본적으로 Patch 라이선스가 붙을 수 있으므로 Patch 안에서 작업하지 않는다.
3. **받은 날짜와 함께 원본의 라이선스 파일과 `LICENCE-NOTES.md`를 보관**한다(`quilt-src/LICENSE`, `quilt-src/LICENCE-NOTES.md`, `quilt-src/SOURCE.md`에 출처 URL·받은 날짜·원본 버전). 상업 판매 시 MIT·Apache 문구 유지와 크레딧이 필요하다.
4. 배포는 **GitHub + Netlify**. Patch 지시가 추가되더라도 `pch publish`는 사용자가 정하기 전에는 하지 않는다.
5. **Cloud Blender는 유료(초 단위 크레딧)다.** 쓰기 전에 예상 비용을 말하고 허락을 받는다. 사용자는 Patch 신규 가입 크레딧이 있다. Blender는 PC에 무료로 설치해 쓸 수도 있다(`art/3d-compare/blender/cat_blender.py` 참고).
6. 원본 구조(공개 설명 기준): `src/making/world.js`(장면 조립), `src/making/land.js`(지형, 강, 단추 길), `src/quilt.js`·`src/sew.js`·`src/fabric.js`(퀼트, 리본, 천 무늬), `src/post.js`(카메라, 후처리), `src/country/buildings.js`·`nature.js`(마을, 자연), `src/doll.js`·`src/cape.js`(헝겊 인형, 망토). 빌드 `npm install` → `npm run build` → `npm run serve`(http://127.0.0.1:5412/), 주소 옵션 `?lens=0`, `?ao=0`, `?fps=`.

### 순서 (단계마다 사용자에게 화면을 보여 주고 확인받는다)

1. ~~원본을 받아 그대로 실행해 사용자에게 보여 준다.~~ (완료)
2. ~~퀼트 산 시제품: 리본 길, 단추 휴식 바위, 펠트 해, 낮/노을/밤, C 지도 ↔ A 클로즈업 카메라 이동~~ (완료, `pixel-quilt/quilt.html`)
3. **펠트 고양이 인형**: 원본 뼈대와 동작 데이터에 고양이 몸(귀, 꼬리, 단추 눈, 수놓은 코와 수염)을 입히고, 매달리기·오르기·추락·냥펀치 동작을 만든다. 고양이 4마리. **비율은 2등신으로 확정**(시안 `art/proportions/cat_2_*.jpg`) → 사용자 그림(니들펠트, 약 2.5등신)으로 새로 만듦. 네 발 모델링이 별로라서 **두 발로 서는 고양이**로 바꿔 원본 인형 방식(뼈대 + 천 부품)을 쓰는 시안을 만들었다(`biped.html`, 사용자 확인 대기). 동작은 Quaternius UAL 무료판(CC0). 매달려 버티기·벽 타기 동작은 유료판(역시 CC0)에만 있어 지금은 코드로 팔을 들어 만든다.
4. **퀼트 암벽 A 클로즈업** 다듬기: 천 조각 칸, 갈림길, 망사 안개.
5. 기존 TV 페이지(`index.html`, `js/tv.js`)와 휴대폰 연결에 붙인다.

## 다음 할 일

`docs/기획서.md` 12장의 체크리스트를 따른다. **2026-12-09 기준 순서:**

1. **냥봉섬 해변 클로즈업**(뗏목, 난파선, 징검다리, 첫 선반으로 오르는 발판을 실제 고양이 크기로) → 숲 → 절벽 → 얼굴 벽 → 두 귀.
2. 동굴 물웅덩이·군고구마 캠프 그림 작업(사용자 그림이 오면).
3. 휴대폰 여러 대가 차례를 나눠 맡기.
4. 냥봉섬 40칸 말판 + 구름바다 규칙으로 말판 코드·시뮬레이션 옮기기, 밧줄.
5. 게임을 다 만든 뒤 손맛·밸런스.

## 컴퓨터를 옮길 때

사용자가 "컴퓨터 옮길 거야", "여기까지 하고 다른 데서 할게"라고 하면:

1. `docs/진행기록.md` 맨 아래에 방금까지 한 일, 하다 만 일, 다음에 할 일, 사용자가 정한 것을 짧게 적고, 이 파일 "지금 진행 상황"의 요약과 최근 3줄을 고친다.
2. 테스트를 통과하지 못한 작업은 `main` 대신 `wip/<날짜>` 브랜치에 올리고, 그 사실을 진행 상황에 적는다.
3. 커밋하고 푸시한 뒤, 올라간 것을 확인하고 사용자에게 알린다.

새 컴퓨터에서 처음 시작할 때 필요한 것: Git, Node.js 20 이상, (테스트용) Python + playwright, (Patch를 쓰면) pch 설치와 `pch login` 다시, (Blender를 쓰면) Blender. 비밀번호나 키는 저장소에 넣지 않는다.

## 지금 진행 상황

지난 기록 전체는 **`docs/진행기록.md`**에 있다(필요할 때만 읽는다). 새 기록도 그 파일 맨 아래에 덧붙이고, 여기에는 요약과 최근 3줄만 둔다.

**요약(2026-12-08)**
- 비주얼: 진짜 암벽 + 픽셀 스프라이트(`sprite-look.js`). 지형 4판 + 루트 A/B/C 4판.
- 말판: 규칙 `board-rules.js` 1·2단계 완료(밧줄·여러 휴대폰은 아직). 혼자 시험 `board-game.html`.
- 미니게임 첫 판 9개: 동굴·레이저·군고구마(개인전), 하키·미로·종이배(2대2), 왕을 잡아라·숨바꼭질(왕 사냥) + 맵 편집기. **손맛·밸런스는 게임을 다 만든 뒤에.**
- 진짜 TV + 휴대폰 1대: 배포됨(https://dudrhkd9898.github.io/cat-party-game/game/), **2026-12-08 사용자 집 와이파이 실기기 시험 통과**(조이스틱·끊김 복구·버튼 동시 입력·센서 점프, 학교 네트워크에서는 연결 실패).
- 지금 하는 일: **냥봉섬**(2026-12-09 옮겨 옴, 무대가 냥봉산 → 냥봉섬) 해변 클로즈업. 동굴·군고구마 그림은 사용자 그림이 오면.
- 사용자 규칙: **새로 만들기 전에는 항상 확인 질문.**

**최근 기록**
- 2026-12-09 (claude.ai): **홈 접어 넣기 1차**(사용자 예시 방식을 스크립트로 옮김, 사용자 확인 후 따로 제작). 사용자 예시 파일을 저장소에 보관(`art/island/user_groove_example.blend`, 사용자 컴퓨터에는 복사본 `beach_v1_user_example.blend`를 하나 저장함) → 그 위에 같은 방식으로 홈 6개를 이어 팜: 벽을 세로로 지나는 면으로 그 둘레 면만 잘라 원래 모서리 위에 새 점을 만들고(나이프) → 그 점을 안으로 11~22cm 밀어 넣고 모서리마다 조금 꺾음 → 양옆 22cm 안의 점을 조금 따라 들어가게. 사용자가 판 홈 3개와 55cm 안은 건드리지 않음, 왼쪽 구석(1.3m)은 파지 않음, 윗면으로는 4~10cm만 올림. `tools/island/groove_fold_v1.py`(값 `CELL`·`DEPTH`·`KINK`·`SIDE`·`SIDE_IN`·`BULGE`·`KEEP_AWAY`·`SKIP_LEFT`) → `art/island/groove_fold_v1.blend`·`groove_fold_v1_close.png`·`_beach.png`. 손으로 다듬은 것만큼 깔끔하지는 않음(옆 점 다듬기가 기계적). 사용자 확인 대기.
- 2026-12-09 (claude.ai): **홈 접어 넣기 2차**(사용자 지적: 옆 점은 따라 들어가면 안 되고 오히려 조금 튀어나와야 함). 사용자 예시를 다시 분석(전체 점 비교, 옮긴 원래 점 89개·새 점 27개): 홈 선은 10~24cm 안으로 / 홈에서 0.2~0.65m 떨어진 벽 점은 대부분 **4~11cm 바깥으로**(돌이 홈 사이에서 불룩) / 홈 바로 옆 0.15m 안과 윗면 점은 거의 그대로이거나 살짝 안으로 / 홈 선 바로 옆에 6~11cm 바깥으로 내민 줄이 붙어 있는 곳도 있음 / 한 덩어리는 15~36cm까지 크게 내밈. 스크립트: 옆 점을 안으로 따라가게 하던 것을 없애고, 홈에서 0.15~0.62m 사이 벽 점을 4~11cm 바깥으로(`OUT_FROM`·`OUT_TO`·`OUT`), 칸의 30%는 가운데를 10~20cm 더 불룩하게(`BIG`). 홈마다 범위가 마지막 홈 것으로 잘못 묶이던 버그도 고침. `tools/island/groove_fold_v1.py` → `art/island/groove_fold_v1.blend`·`groove_fold_v1_close.png`·`_beach.png`. 사용자 확인 대기.
- 2026-12-09 (claude.ai): **홈 접어 넣기 3차**(사용자 그림 `art/island/user_sketch_outline_profile_2026-12-09.jpg` + 사용자 방법). 그림: 위에서 본 윤곽(빨강) = 칸마다 바깥으로 부푼 호 + 칸 사이 안으로 뾰족한 꼭지 + 가끔 한 칸이 앞뒤로 어긋남 / 옆에서 본 단면(민트 5가지) = 모두 맨 위가 뒤로 비스듬히 깎이고 몸통이 칸마다 다름. 방법(사용자): 홈 선 양옆에 V자의 양 꼭짓점이 될 **어깨 선 두 줄을 같은 방향으로 더 긋고**, 홈을 넣은 뒤 어깨 선과 덩어리 면의 점을 윤곽·단면에 맞게 옮김(면을 새로 짜지 않음). 스크립트 `tools/island/groove_fold_v2.py`: 나이프 세 줄(`SHOULDER` 5~9cm) → 홈 선 안으로(`DEPTH`) → 벽 띠의 점을 벽 선에 수직으로만 옮겨 윤곽(호 `ARC`, 어긋남 `STEP`)과 단면(`PROFILES` 5가지, `FACE_U`) 자리에 맞춤. 사용자가 판 홈 둘레·왼쪽 구석·선반 풀밭·바닥은 그대로. 홈 5개·칸 6개. → `art/island/groove_fold_v2.blend`·`groove_fold_v2_close.png`·`_top.png`(바로 위에서)·`_beach.png`. 남은 것: 윗모서리 깎인 띠가 풀색·돌색으로 얼룩짐, 원래 점이 성겨서 호와 단면이 거칠게만 나옴. 사용자 확인 대기.
