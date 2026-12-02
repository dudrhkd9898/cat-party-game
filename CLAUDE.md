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
| `pixel-quilt/assets-compare.html` | **에셋 팩 비교(바위·나무)**: 팩마다 바위·나무를 말판과 같은 빛·픽셀 방식으로 나란히 그림(픽셀/매끈, 칸 확대/지도 크기, 정면/비스듬히). 모델은 `tools/assets/convert_compare.py`(bpy)가 `public/compare/`에 만듦(**git 제외**, 비공개 팩이 섞여서). artifact에는 재배포 가능한 팩 5개만 넣음 |
| `pixel-quilt/cliff.html` | **절벽 보기**: ① **넓은 절벽 벽**(`public/cliff/cliff-wall.glb`, 그림 `art/reference/cliff-wall-gemini-2026-12-02.png`)과 ② **바위 근경**(`cliff-detail.glb`, 그림 `cliff-gemini-2026-12-02.png`)은 **그림을 그대로 옮긴 부조**: `tools/cliff/relief_analyze.py`(얼룩 지운 면 색, 틈·금·이끼 찾기, 바위 나누기, 빛 방향 추정) → `relief_build.py`(면 밝기와 바위 가장자리로 면 기울기를 정해 푸리에 적분 → 높이, 금은 홈, 틈은 뒤로, 원본 해상도 면 색 그림을 앞에서 입힘, 바탕색은 점마다). **바위 근경(덩어리)**(`cliff-rocks-detail.glb`, `?model=rocks`): 같은 분석으로 바위 하나하나를 떨어진 덩어리로 만듦 `tools/cliff/relief_rocks.py`(외곽선을 매끈한 꺾은선으로, 가장자리를 지키는 삼각형 나누기(pip `triangle`), 앞면 = 음영으로 추론한 높이(`relief_height.py`, 부조와 공통), 옆면 = 뒤쪽 바탕판까지 안쪽으로 좁아짐, 긴 금만 홈, 바위에 입힌 그림은 가는 어두운 붓질을 지움, 뒤에 원본 그림을 입힌 바탕판). 버튼: 정면(그림과 맞춤)/게임 각도/비스듬히, 그림 음영/빛으로 음영, 원본 겹치기. ③ 지난 시안 **절벽 조각 A** (사용자 Gemini 그림 `art/reference/cliff-gemini-2026-12-02.png` 기준): 모따기한 기둥 바위·V자 홈 금·윗면 이끼·풀 덤불·잔돌. 모델은 `tools/cliff/make_cliff.py`(Blender 스크립트, SEED로 같은 결과)가 만든 `public/cliff/cliff-a.glb`. 사용자 Blender에도 MCP로 같은 스크립트를 넣어 둠(글 창 `make_cliff.py`, Alt+P로 다시 만들기). 화면 버튼: 게임 각도/그림 각도, 전체/칸 확대, 픽셀/매끈, 손그림 선, 원본 그림 |
| `pixel-quilt/rocks.html` | **바위 모델 100가지** (2026-12-02 3판, 지금 기준): `tools/rocks/make_rocks.py`(Blender 스크립트, SEED로 같은 결과, `ROCKS_ONLY="1-50"`로 일부만)가 만든 `public/rocks/rocks-100.glb`. 기둥 25(위가 넓음·아래가 넓음·불룩·기울어짐·두 덩어리·가늘고 높음·꺾임·잘록) · 덩어리 25(앞뒤로 두껍고 윗면 제각각) · 발판 15(윗면 거의 평평) · **넓은 벽 15**(4판: 한 덩어리 몸통에서 각진 조각이 떨어져 나간 자리를 파냄 + 일부는 같은 조각을 반대로 솟게 해 튀어나온 부분, 동그란 자리는 얕게·길쭉한 자리만 깊게, 얇고 넓게 뜯겨 나간 자리, 윗모서리는 완만하게(67·69·70·71·73·75·77번은 사용자가 좋다고 한 3판 윗부분 그대로 — 3판 주사위 순서를 `plan_v3`로 다시 따라가서 같은 조각을 얻음, 새 무작위는 `r2`), 절반은 아래가 넓게 퍼져 옆에서 보면 둔각) · 잔돌 20. 꺾인 모서리(평면에서 잘라 한쪽을 밀어 꺾음), 모서리를 가로지르는 틈(모서리 쪽이 넓고 안으로 가늘어짐), 넓은 면은 가장자리에 걸쳐 한 겹 뜯겨 나감(넓은 벽 제외). 불리언은 MANIFOLD(실패하면 EXACT), 모양이 망가지면 모따기를 줄이고 안팎을 맞춤. 색은 점마다: 튀어나온 정도 밝기 + 약한 돌 얼룩 + 자연스러운 이끼. 픽셀 모드에서 바위는 명암 8단계(`sprite-look.js` `makeFineRamp`). 사용자 Blender 모음 `Rocks_100`(2판 `Rocks_20`은 숨김, 글 창 `make_rocks.py`). 화면: 종류 고르기(모두/기둥/덩어리/발판/넓은 벽/잔돌), 모아 보기/하나씩(게임 크기), 정면/게임 각도/비스듬히, 픽셀/매끈, 손그림 선, 튀어나옴 밝기/한 색. artifact https://claude.ai/artifact/QieiezKyNPn7oV9qF6gc3g |
| `assets/packs/` | 받은 3D 에셋 원본 압축 파일(**CC0 등 다시 나눠 줘도 되는 것만**, 공개 저장소라서). 목록·라이선스·쓸 곳은 `README.md`. 재배포가 안 되는 묶음·라이선스 불명 묶음은 **비공개 저장소 `dudrhkd9898/cat-party-assets-private`**(`packs/`, 목록 `README.md`)에 둔다 |
| `tests/connection_test.py` | TV-휴대폰 연결 자동 테스트 |
| `docs/기획서.md` | 기획서 |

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

- `main` 브랜치에 올리면 Netlify가 자동으로 배포한다(`netlify.toml`, 빌드 명령 없음).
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

`docs/기획서.md` 12장의 체크리스트를 따른다. **2026-12-02 기준 지금 차례는 말판 시안(`board.html`) 확인·다듬기** → TV 페이지에 붙이기 (아래 옛 순서의 퀼트 항목은 무시) → 원래 순서: 펠트 고양이 인형 → 퀼트 암벽 A 다듬기 → TV 페이지에 붙이기 → 암벽 보드 규칙(주사위, 체력, 안개, 갈림길, 임시 등수 버튼) → 첫 미니게임 3개(오이 피하기, 털뭉치 하키, 왕을 잡아라)다.

## 컴퓨터를 옮길 때

사용자가 "컴퓨터 옮길 거야", "여기까지 하고 다른 데서 할게"라고 하면:

1. 이 파일 맨 아래 "지금 진행 상황"에 방금까지 한 일, 하다 만 일, 다음에 할 일, 사용자가 정한 것을 짧게 적는다.
2. 테스트를 통과하지 못한 작업은 `main` 대신 `wip/<날짜>` 브랜치에 올리고, 그 사실을 진행 상황에 적는다.
3. 커밋하고 푸시한 뒤, 올라간 것을 확인하고 사용자에게 알린다.

새 컴퓨터에서 처음 시작할 때 필요한 것: Git, Node.js 20 이상, (테스트용) Python + playwright, (Patch를 쓰면) pch 설치와 `pch login` 다시, (Blender를 쓰면) Blender. 비밀번호나 키는 저장소에 넣지 않는다.

## 지금 진행 상황

- 2026-12-01: claude.ai에서 기획, 연결 시제품, 비주얼 탐색을 마쳤다. 비주얼은 **퀼트 세계 + 구운 픽셀 + 실시간 빛**으로 결정(펠트 고해상도 방식은 원본을 본 뒤 픽셀이 낫다고 판단). Patchwork Quilt에서 가져올 것/보류/뺄 것은 기획서 10장 표대로. 다음은 "Patchwork Quilt에서 필요한 것만 가져오기" 1단계(원본 받기)부터.
- 2026-12-01 (Claude Code): Patchwork Quilt v1.0.3을 `quilt-src/`에 받고(pch 2.1.0, 에이전트 설정 없이 설치 `PCH_NO_AGENT_INSTALL`), 원본을 실행해 보여 줬다. 필요한 코드(천 무늬, 퀼트, 리본, 후처리)만 `pixel-quilt/src/from-quilt/`로 옮겨 퀼트 산을 **구운 픽셀 버전과 퀼트 버전 둘 다** 만들어 비교했고, 사용자가 **퀼트 버전으로 확정**했다. 남은 일: `quilt-src/lib/patch-block.js` 라이선스 미확인, 폴더 이름 `pixel-quilt`를 `board/` 등으로 바꿀지, 글꼴 재확인. 다음은 펠트 고양이 인형.
- 2026-12-01 (claude.ai): 두 발 2등신 펠트 고양이 시안(`pixel-quilt/biped.html`, artifact https://claude.ai/artifact/6oosQJP9iHwCWtBT3dvTQt). 원본 동작 묶음(Patch starter man)에는 매달리기·냥펀치·추락이 없어서, 같은 뼈대의 Quaternius UAL 1·2 무료판(CC0)에서 동작 34개를 골라 `cat-moves.glb`로 만들었다(starter man 파일은 더 안 씀). 남은 결정: 두 발 고양이 채택 여부, 매달리기 동작을 유료판(Pro $9.99 / Source $14.99, CC0)으로 할지 코드로 계속할지.
- 2026-12-01 (claude.ai): Netlify 무료 크레딧 소진(배포 1번에 15크레딧)으로 새 배포가 멈춤. GitHub Pages로 옮기자고 제안(`.nojekyll` 추가, 사용자가 Settings → Pages 켜기 대기). 사용자 요청 5가지 반영해 biped 2판과 꾸미기 화면 만듦. 다음: 사용자가 꾸민 "설정 복사" 값을 받아 기본 모양으로 고정.
- 2026-12-01 (claude.ai): 사용자가 부품 조립 모델링이 마음에 안 든다며 Gemini로 그린 니들펠트 고양이 그림을 줌. 그림대로 한 덩어리 인형을 새로 빚어(`felt-doll.js`, `tools/doll/`) biped 시안의 고양이를 바꿈. 비율은 그림을 따라 약 2.5등신(다리 짧고 몸 김, 목 없음). 확인 대기.
- 2026-12-01 (claude.ai): 사용자가 "Blender를 직접 써 보겠다"고 함. 시작 파일 `art/blender/cat-doll-start.blend`와 안내 `art/blender/README.md`를 만들어 줌. 받은 glb를 쓰는 길(`makeFromBlender`, 뼈에 안 입혀진 점 자동 처리)까지 시험 완료(`biped.html?doll=test`). 다음: 사용자가 보낸 `cat-doll.glb`를 `public/figure/cat-doll-blender.glb`로 넣고 기본으로 쓰기.
- 2026-12-02 (claude.ai): 사용자가 `/3d-sprite-pixel-art` 스킬(GDC 2026 Never's End 기법)을 써 보자고 함. 펠트·퀼트 방식은 그대로 두고, 같은 동작 시안에 "픽셀 스프라이트로 보기" 버튼을 붙여 비교 시안을 만듦(`sprite-look.js`). 안 쓴 것: 스프라이트 정렬(진짜 깊이로 충분), 헤어 반사, 구름. 비교 이미지 `art/reference/felt-vs-sprite-2026-12-02.png`. 사용자 선택 대기.
- 2026-12-02 (claude.ai): 사용자가 픽셀 스프라이트를 고르고 **펠트·퀼트 컨셉을 버리고 진짜 암벽등반으로** 하기로 함. 바위 배경 A(화강암+이끼)와 C(푸른 바위+눈)를 만들어 동작 시안에 붙임(`rock-world.js`, artifact 기본은 바위 A + 픽셀). 비교 이미지 `art/reference/rock-A-vs-C-2026-12-02.png`. 다음: A/C 선택 → 기획서 10장 바위 버전으로 다시 쓰기 → C 지도·A 클로즈업 카메라 전환을 바위로.
- 2026-12-02 (claude.ai): 바위는 A+C 섞기로. 사용자가 "횡스크롤 같다, 말판에서 말이 움직이는 느낌으로"라고 해서 말판 시안 `board.html` 새로 만듦(artifact https://claude.ai/artifact/AroMQ9zSDgXJZprqsoa8dv). 점프로만 이동, 칸 = 튀어나온 돌, 안개, 갈림길, 체력 0이면 매달렸다 추락. 기획서 10장을 바위+픽셀 버전으로 다시 씀. 다음: 사용자 확인 → 다듬기 → TV 페이지에 붙이기.
- 2026-12-02 (claude.ai): 사용자가 무료 3D 에셋 묶음을 줌("더 있음"). CC0·배포 허용 13개는 `assets/packs/`에 보관, 재배포 불가·라이선스 불명 11개는 사용자가 만든 비공개 저장소 `cat-party-assets-private`에 올림.
- 2026-12-02 (claude.ai): 사용자가 "여러 팩의 바위·나무를 비교하고 싶다"고 해서 비교 화면 `assets-compare.html`을 만듦(artifact https://claude.ai/artifact/B9YdvXXULngyxuTpGEEWWk, 자유 사용 팩 5개만). 팩 11개 전체 비교 그림은 비공개 저장소 `reference/assets-rocks-trees-2026-12-02.png`. 이어서 Low Poly Stones·Stylized Free Rocks(라이선스 불명, 비공개 저장소)도 추가. 실수로 비공개 모델이 공개 저장소에 올라갔던 커밋은 사용자 허락을 받아 기록에서 지움(강제 푸시). 추천: 바위·나무 모두 Quaternius(이끼/눈 짝), 지도용 숲 덩어리는 KayKit 육각 마을 나무. 진짜 암벽 느낌은 Rocks.zip이 가장 강하지만 라이선스 불명. 라이선스 확인(2026-12-02): Stylized Nature(BloxBits)·Stylized Free Rocks(JustCreate3D)는 게임 사용 OK·원본 재배포 불가(JustCreate3D는 "컴파일된 프로젝트" 조건이 있어 웹 게임은 문의 필요), Low Poly Stones(TridentGame)는 페이지를 못 읽어 미확인. 다음: 사용자 선택 → 말판 산에 배치.
- 2026-12-02 (claude.ai): 사용자 결정: 산 꾸밈은 **Quaternius + KayKit + Low Poly Stones(색을 말판 바위 색으로)** 섞어 쓰기(Low Poly Stones는 라이선스 확인 전까지 공개 배포 금지). "Stylized Free Rocks처럼 안쪽에도 선"을 요청받아 `sprite-look.js`의 안쪽 선을 고침: 인라인(능선, 25°) + 내부선(재질 경계), 기본 어두운 선, `setInner({mode: 0 끔/1 어두운/2 밝은, angle})`, `setSun(방향)`. 비교 화면에 안쪽 선 버튼과 "Low Poly Stones → 우리 산 색으로" 줄 추가. 다음: 선 종류 확정 → 말판 산에 에셋 배치.
- 2026-12-02 (claude.ai): 사용자가 Never's End 소개 영상(쇼츠)을 줌 → 규칙 정리(해상도+1px 외곽선, 안쪽 선은 **밝은 선**, 계단 명암, 빛 방향 편집, 그림자용 모양, 위치·관절·입자 픽셀 맞춤, 회전 띄엄띄엄, 그리는 순서). 빠진 것: 회전 띄엄띄엄, 매달릴 때 벽 앞에 그리기, 관절·입자 맞춤, 노멀 편집·그림자 대역. 이어서 "단색 에셋에도 손그림 채색" 요청 → `sprite-look.js`에 손그림 채색(얼룩 3단계 + 금, `userData.paint`, `setPaint`) 추가, 비교 화면에 "손그림 채색" 버튼. 결정 대기: 안쪽 선 밝은/어두운, 채색 채택 여부.
- 2026-12-02 (claude.ai): 사용자: "막 칠하지 말고 형태를 생각해서, 각진 부분은 밝게, 쪼개진 부분은 어둡게" → 손그림 채색을 형태 기반으로 다시 만듦(무작위 얼룩·금 삭제). 선 그리는 단계에서 꺾인 곳을 찾아 볼록=밝은 띠, 오목=어두운 칠, 면마다 밝기 조금씩. 물체 번호 인코딩이 `물체×16 + 손그림×8 + 재질`로 바뀜. V자 홈/능선 시험 도형으로 볼록·오목 판정 확인. 결정 대기: 안쪽 선 밝은/어두운(Never's End는 밝은 선), 채색 채택.
- 2026-12-02 (claude.ai): 사용자: "모서리만 하얗다, 가장 밝은 면 색과 비슷해야" → 두 팩 텍스처를 분석(대비 낮음, 모서리 거리로 밝기, 넓은 면 가운데 어두운 덩어리, 거친 붓 경계, 금 적게). 스킬의 계단 명암과 맞추려고 **칠도 계단식(밝은 띠/보통/어두운 덩어리/금) + 밝기 사다리로 색 수 제한** 방식을 사용자 허락 받고 만듦(`setPaint({mode: 2})`, 기본). 비교 화면 버튼: 원래 색 / 지난 방식 / 새 방식. 결정 대기: 새 방식 채택, 안쪽 선 밝은/어두운.
- 2026-12-02 (claude.ai): 사용자 요청으로 "계획대로" 방식도 추가(`setPaint({mode: 3})`: 계단 없이 띠 = 옆 밝은 면 색, 가운데·틈 15% 어둡게, 면마다 ±8%, 금). 비교 화면 버튼: 원래 색 / 지난 방식 / 계단식 / 계획대로. 결정 대기: 계단식 vs 계획대로, 안쪽 선 밝은/어두운.
- 2026-12-02 (claude.ai): **사용자 결정: 띠·덩어리 칠(계단식·계획대로) 취소.** 대신 손그림 선만: 오목한 틈 = 어두운 선, 해를 직접 받는 볼록 모서리 = 밝은 선(면 색 × 1.3, 하얗게 튀지 않게), 중간 밝기 모서리 = 선 없음, 같은 면은 같은 색. `sprite-look.js`에서 칠 관련 코드(재질 쪽 면마다 밝기, 띠/덩어리/금) 삭제, `setPaint({on, edge, lit, gain})`. 비교 화면 버튼: 원래 색 / 손그림 선. 다음: 말판 산에 에셋 배치(안쪽 선 밝은/어두운은 손그림 선으로 대체됨).
- 2026-12-02 (claude.ai): 사용자가 Gemini 절벽 그림을 주며 "이걸로 절벽을 모델링" 요청. **사용자 컴퓨터 Blender를 MCP로 연결해서** 같은 스크립트로 만듦(유료 AI 생성 기능은 안 씀). 바위 = 흔들린 상자 → 볼록 껍질 → 큰 면 합치기 → 모서리 모따기(clamp_overlap로 가시 방지), 금 = 평행 3번 잘라 가운데만 밀어 넣은 V자 홈(손그림 선 규칙으로 어두운 선), 위로 갈수록 뒤로 물러나고 앞으로 살짝 기울여 정면에서도 이끼 윗면이 보이게. 미리보기 artifact https://claude.ai/artifact/EceCM8LTh6uEnBWcDV94s9. 사용자 Blender와 작업 공간의 결과는 배치가 조금 다를 수 있음(같은 규칙). 다음: 사용자 확인 → 말판 산의 벽을 이 절벽 조각으로 바꾸기.
- 2026-12-02 (claude.ai): 사용자: "특징만 말고 원본 바위 하나하나를 모델링(음영으로 깊이 추론, 쪼개진 부분 일치, 음영 그대로, 얼룩 빼고), 넓은 절벽 벽 그림도" → 그림 → 부조 파이프라인을 만듦(분석은 클라우드 작업 공간, 결과는 사용자 Blender로). 처음엔 Pentland 방식이라 빛 방향 줄무늬가 생겨 면 단위 기울기 + 푸리에 적분으로 바꿈, 큰 판이 억지로 나뉘는 것은 경계가 밝으면 합치기(크기 제한), 그늘진 넓은 면을 틈으로 착각하는 것은 좁은 것만 틈으로. 사용자에게 MCP로 한다고 해 놓고 클라우드로 바꿔 진행한 것을 사과함 → 사용자: "정확도 높은 방식으로". 다음: 사용자 확인 → 말판 벽에 넓은 절벽 벽 적용. 사용자 Blender는 인터넷(GitHub) 접속이 SSL 오류로 안 되고, 폴더 연결 요청도 막혀서, glb를 대화로 보내 사용자가 다운로드 폴더에 받으면 MCP로 불러오기로 함.
- 2026-12-02 (claude.ai): 사용자: "앞쪽 매끈한 버전은 만족, 픽셀은 윤곽이 자글자글, 옆모습이 별로 → 처음처럼 바위 하나하나 덩어리로". 자글자글한 원인 = 선 규칙이 아니라 모델(그림 픽셀로 만든 판이라 계단 경계와 잔 울퉁불퉁마다 선이 붙음). 선 규칙(스킬)은 그대로 두고 모델을 깨끗한 면·모서리로 다시 만들기로 함. 바위 근경으로 먼저 시험: `relief_rocks.py` → `cliff-rocks-detail.glb`(바위 100개), 비교 그림 `art/reference/cliff-rocks-vs-relief-2026-12-02.png`, artifact 같은 주소(기본으로 덩어리 버전). 남은 문제: 바위 나누기가 한 바위를 여러 조각으로 나눈 곳에 그림에 없는 선이 생김(틈 없이 맞닿은 조각을 합쳐 봤더니 34개로 너무 뭉쳐 되돌림). 다음: 사용자 확인 → 나누기 다듬기 → 넓은 절벽 벽에도 적용 → 사용자 Blender로.
- 2026-12-02 (claude.ai): **사용자 결정: 그림으로 만든 절벽(부조·덩어리)은 포기.** 대신 MCP(사용자 Blender)로 Low Poly Stones·Stylized Free Rocks를 참고해 다양한 바위를 만들기로. 채택: ① 쪼개진 듯한 틈(모양 또는 음영) ② 빛 방향과 튀어나온 정도에 따른 밝기 차이. 모양은 사용자 절벽 그림 2장 참고(기다란 기둥, 절벽 벽을 이루는 거대하고 넓은 바위, 자잘한 돌). 첫 20가지 `tools/rocks/make_rocks.py` → `rocks.html`(artifact https://claude.ai/artifact/QieiezKyNPn7oV9qF6gc3g), 사용자 Blender 모음 `Rocks_20`. 사용자 Blender와 작업 공간 결과는 넓은 벽 몇 개가 조금 다를 수 있음(같은 규칙). 다음: 사용자 확인 → 다듬기 → 말판 산에 배치.
- 2026-12-02 (claude.ai): 바위 20가지 2판. 사용자 지적 반영: 틈이 직선 → 지그재그·폭이 변하는 틈, 상자 모양 → 겹친 둥근 덩어리, 넓은 벽 = 그림 2의 가장 큰 바위(거대한 한 덩어리, 바둑판 느낌 없게), 1판 넓은 벽 → 덩어리(두껍게, 윗면 제각각, 발판만 평평), 면마다 한 색 → 점마다 색(약한 얼룩, 자연스러운 이끼), 픽셀에서 음영 차이 사라짐 → 바위만 명암 8단계, 기둥 모양 다양하게. 사용자 Blender에도 같은 스크립트로 다시 만듦. 다음: 사용자 확인.
- 2026-12-02 (claude.ai): 바위 3판, 100가지. 사용자: 꺾인 모서리도, 틈은 모서리를 가로지르고 모서리 쪽이 넓게, 넓은 면은 갈라지지 말고 넓게 뜯겨 높이 차이, 100개로. 이어서 "넓은 벽의 혹이 알감자 같다" → "덩어리를 붙이지 말고 넓은 벽에서 다른 부분이 떨어져 나가 볼록한 부분이 남은 한 덩어리로(그림에 노랑=넓은 벽, 파랑=이어진 덩어리 표시), 추가 바위는 나중에 암벽 만들 때 옆에 붙이면 됨" → 넓은 벽을 한 덩어리 몸통에서 각진 조각을 파내는 방식으로 다시 만듦(좁은 세로 틈은 픽셀에서 점선처럼 보여 뺌). 사용자 Blender `Rocks_100`에 2번에 나눠 넣음. 다음: 사용자 확인.
- 2026-12-02 (claude.ai): 넓은 벽 4판. 사용자: 떨어져 나간 것 위주라 튀어나온 부분도(파인 것 일부를 반대로), 깊게 파인 것만 있음 → 얇고 넓게 뜯긴 것도(동그란·타원 자리는 깊으면 어색), 맨 위 손톱처럼 뾰족한 곳을 완만하게(67·69·70·71·73·75·77번 윗부분이 적당), 아래가 평평해 옆에서 90도 → 절반은 둔각. 모두 반영. 불리언을 여러 칼로 한꺼번에 하다 실패하면 하나씩 하도록 고침. 사용자 Blender는 넓은 벽만 다시 만듦. 다음: 사용자 확인.
