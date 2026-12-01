# 냥봉산 등반대회 🐾

고양이들이 냥봉산 꼭대기 왕좌를 두고 경쟁하는 2~4인 홈파티 게임입니다.
TV(또는 프로젝터)가 게임판이고, 각자의 휴대폰이 컨트롤러예요.

> 지금은 **연결 테스트 단계**입니다. TV와 휴대폰이 잘 연결되는지, 조작과 동작 센서가 잘 되는지 확인해요.

- 게임 규칙과 결정 사항: [`docs/기획서.md`](docs/기획서.md)
- 화면 시안: [`art/mockup/`](art/mockup/) (산 전체 지도 `map.png`, 정면 클로즈업 `close.png`)
- Claude Code 작업 안내: [`CLAUDE.md`](CLAUDE.md)

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `index.html`, `js/tv.js`, `css/tv.css` | TV 화면 (방 만들기, QR, 고양이 표시) |
| `play.html`, `js/pad.js`, `css/pad.css` | 휴대폰 컨트롤러 (조이스틱, 냥! 버튼, 흔들기, 점프) |
| `js/common.js` | 둘이 함께 쓰는 설정 (고양이 색, 방 코드) |
| `vendor/` | 외부 라이브러리 (PeerJS 1.5.5, qrcode-generator 2.0.4) |
| `art/mockup/` | 픽셀아트 시안과 그리는 코드, 갈무리 글꼴(OFL) |
| `tests/connection_test.py` | 연결 자동 테스트 |

서버 없이 TV 화면과 휴대폰이 직접 연결됩니다(WebRTC). 처음 서로를 찾을 때만 PeerJS의 무료 공개 서버를 써요.

## Netlify에 올리기 (처음 한 번만)

1. [app.netlify.com](https://app.netlify.com)에 로그인
2. **Add new site → Import an existing project → GitHub** 선택
3. `cat-party-game` 저장소 선택
4. 설정은 건드리지 말고 **Deploy** (빌드 명령 없음, 배포 폴더는 `netlify.toml`에 지정됨)
5. 생긴 주소(예: `https://xxxx.netlify.app`)를 기억해 두기

이후 저장소에 새 코드가 올라오면 Netlify가 자동으로 다시 배포해요.

## 테스트하는 법

1. 노트북에서 Netlify 주소를 열고 TV에 연결 (전체 화면: F11 또는 ⌃⌘F)
2. 휴대폰 카메라로 TV의 QR 찍기 → 이름 입력 → **참가하기**
3. 아이폰은 "동작 및 방향 접근" 허용 창이 뜨면 **허용**
4. 확인할 것
   - 조이스틱으로 고양이가 움직이는지
   - **냥!** 버튼으로 옆 고양이가 밀려나는지
   - 휴대폰을 흔들면 TV 오른쪽 게이지가 차는지
   - 휴대폰을 위로 휘두르면 고양이가 점프하는지 (세게 휘두를수록 높게)
   - TV 오른쪽에 보이는 지연 시간(ms)이 얼마인지

**모든 기기를 같은 와이파이에 연결**하는 걸 권장해요. 휴대폰 데이터와 집 와이파이가 섞이면 연결이 안 될 수 있어요.

컴퓨터 브라우저로 `play.html`을 열어도 테스트할 수 있어요. 방향키/WASD로 이동, 스페이스로 냥펀치, J로 점프.
