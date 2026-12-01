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
| `art/3d-compare/` | 3D 비교 페이지 (Three.js). `npm i && npm run build` → `dist/index.html`(고양이 제작 방법 6가지), `dist/pixel-methods.html`(화면 전체 픽셀 / 무늬만 픽셀 / 섞기), `dist/baked-light.html`(구운 픽셀 + 실시간 빛: 픽셀마다 색·면 방향·3D 위치를 굽고 빛과 그림자만 매 순간 계산), `dist/felt.html`(펠트 인형 감성: 코드로 짠 천 무늬, 바늘땀, 단추 눈, 스톱모션). 공통 코드는 `src/cats.js`, `src/rockpaint.js`. 6번 모델은 `blender/cat_blender.py`로 만든 GLB |
| `tests/connection_test.py` | TV-휴대폰 연결 자동 테스트 |
| `docs/기획서.md` | 기획서 |

빌드 단계 없는 순수 HTML/CSS/JS다. 프레임워크를 들이기 전에 사용자와 먼저 상의한다.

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

- **펠트 인형 + 퀼트 감성으로 결정됐다.** 픽셀아트 시안(`art/mockup/`)과 3D 비교 페이지들(`art/3d-compare/`)은 탐색 기록이다. 새 작업에 픽셀 규칙(480×270 등)을 적용하지 않는다.
- 우리가 직접 만든 펠트 참고 데모: `art/3d-compare/src/felt.js` → `dist/felt.html`. 천 무늬, 바늘땀, 단추 눈, 보풀, 스톱모션, AO, 초점 흐림, 필름 색감.
- 고양이는 부품(머리, 몸, 팔다리, 꼬리)을 꿰맨 관절 인형으로 만들어 동작을 준다. 동작은 스톱모션처럼 끊어 보여 준다.
- 보드 구도: 미니게임 후 C(산 전체 지도) → 차례인 고양이로 카메라가 다가가 A(정면 클로즈업). 3D 카메라 이동으로 전환.
- 빛은 따뜻하게, 어둡지 않게. 무거운 효과(AO, 초점 흐림)는 끌 수 있게 만든다.
- 글꼴은 아직 미정. 펠트 감성에 맞는 손글씨나 둥근 글꼴을 사용자와 정한다.

## Patchwork Quilt 가져오기

사용자는 블렌디(@blendi)의 Patchwork Quilt(https://patch.gg/blendi/patchwork-quilt) 코드를 가져와 고쳐 쓰기로 했다(코드 MIT, 그림 CC0, 물리 Rapier Apache-2.0, 인형 뼈대와 동작은 Patch 기본 뼈대 + Quaternius CC0). Patch 신규 가입 크레딧을 쓸 생각이다.

1. **Patch 도구 설치는 사용자 허락을 받고 한다.** 설치 안내: https://patch.gg/llms.txt (Windows PowerShell `irm https://patch.gg/install.ps1 | iex`, macOS/Linux `curl -fsSL https://patch.gg/install.sh | sh`, 또는 Node 20+에서 `npm i -g @patchgg/cli`). 설치 프로그램이 코딩 에이전트에 Patch MCP 서버, 스킬, "게임과 Blender는 Patch를 기본으로" 하는 지시를 추가한다는 점을 사용자에게 먼저 알린다. 그 뒤 `pch login`(브라우저에서 승인). 설치 후 에이전트를 다시 시작해야 Patch 도구가 보인다.
2. `pch clone blendi/patchwork-quilt`(또는 `pch remix`)로 받는다. **작업은 이 GitHub 저장소에서 한다.** 받은 코드는 `quilt/` 폴더에 넣는다. Patch 안에서 만든 리믹스는 기본적으로 Patch 라이선스가 붙어 Patch 밖으로 가져가려면 허락이 필요할 수 있으므로, 원본(MIT)을 우리 저장소로 가져와 여기서 고친다.
3. **받은 날짜와 함께 원본의 라이선스 파일과 `LICENCE-NOTES.md`를 그대로 보관**한다(`quilt/LICENSE`, `quilt/LICENCE-NOTES.md`, `quilt/SOURCE.md`에 출처 URL·받은 날짜·원본 버전 기록). 상업 판매 시 MIT·Apache 문구 유지와 크레딧이 필요하다.
4. 이 프로젝트의 배포는 **GitHub + Netlify**다. Patch 지시가 추가되더라도 `pch publish`로 공개하지 말고, 사용자가 정하기 전에는 기존 방식대로 한다.
5. **Cloud Blender는 유료(초 단위 크레딧)다.** 쓰기 전에 예상 비용을 말하고 허락을 받는다. Blender는 사용자 PC에 무료로 설치해 쓸 수도 있다(`art/3d-compare/blender/cat_blender.py` 참고).
6. 원본의 구조(공개 설명 기준): `src/making/world.js`(장면 조립, 시작점), `src/making/land.js`(지형, 강, 단추 길), `src/quilt.js`·`src/sew.js`·`src/fabric.js`(퀼트, 리본, 천 무늬), `src/post.js`(카메라, 후처리), `src/country/buildings.js`·`nature.js`(마을, 자연), `src/doll.js`·`src/cape.js`(헝겊 인형, 망토). 빌드: `npm install`, `npm run build`, `npm run serve`(http://127.0.0.1:5412/). 주소 옵션 `?lens=0`(초점 흐림 끔), `?ao=0`(주름 그림자 끔), `?fps=`(인형 동작 장 수).

### 가져온 다음 할 일 (순서대로, 단계마다 사용자에게 화면을 보여 주고 확인받는다)

1. 원본을 그대로 실행해 사용자에게 보여 준다.
2. 헝겊 인형을 **펠트 고양이 인형**으로 바꾼다: 귀, 꼬리, 단추 눈, 수놓은 코와 수염. 고양이 4마리(치즈, 고등어, 딸기, 턱시도).
3. 고양이가 **발판에 매달리고 오르는 동작**(관절 회전, 스톱모션)을 만든다.
4. 장면을 **퀼트 산**으로 바꾼다: 리본 길, 갈림길, 휴식 바위(단추·쿠션), 망사 천 안개, 꼭대기 해 아플리케.
5. **C 지도 ↔ A 클로즈업 카메라 전환**을 넣는다.
6. 기존 TV 페이지(`index.html`, `js/tv.js`)와 휴대폰 연결에 붙인다.

## 다음 할 일

`docs/기획서.md` 12장의 체크리스트를 따른다. 지금 차례는 **Patchwork Quilt 가져오기**(위 절차) → 펠트 고양이 → 퀼트 산 C/A → 암벽 보드 규칙(주사위, 체력, 안개, 갈림길, 임시 등수 버튼) → 첫 미니게임 3개(오이 피하기, 털뭉치 하키, 왕을 잡아라)다.

## 컴퓨터를 옮길 때

사용자가 "컴퓨터 옮길 거야", "여기까지 하고 다른 데서 할게"라고 하면:

1. 이 파일 맨 아래 "지금 진행 상황"에 방금까지 한 일, 하다 만 일, 다음에 할 일, 사용자가 정한 것을 짧게 적는다.
2. 테스트를 통과하지 못한 작업은 `main` 대신 `wip/<날짜>` 브랜치에 올리고, 그 사실을 진행 상황에 적는다.
3. 커밋하고 푸시한 뒤, 올라간 것을 확인하고 사용자에게 알린다.

새 컴퓨터에서 처음 시작할 때 필요한 것: Git, Node.js 20 이상, (테스트용) Python + playwright, (Patch를 쓰면) pch 설치와 `pch login` 다시, (Blender를 쓰면) Blender. 비밀번호나 키는 저장소에 넣지 않는다.

## 지금 진행 상황

- 2026-12-01: claude.ai에서 기획, 연결 시제품, 비주얼 탐색을 마쳤다. 비주얼은 펠트 인형 + 퀼트로 결정. 다음은 "Patchwork Quilt 가져오기"부터.
