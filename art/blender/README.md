# Blender로 고양이 인형 다듬기

`cat-doll-start.blend`는 지금 게임에 쓰는 니들펠트 고양이(치즈) 시작 파일이다.
몸, 귀, 꼬리, 눈·코·입, 뼈대(게임과 같은 이름·같은 자리), 그림 참고 이미지가 들어 있다.
다듬은 뒤 glb로 내보내 Claude에게 주면 게임이 그대로 쓴다(`pixel-quilt/src/felt-doll.js`의 `makeFromBlender`).
시작 파일은 `pixel-quilt/tools/doll/make_blend.py`가 만든다.

## 준비

1. https://www.blender.org/download/ 에서 Blender **5.3 이상**을 받아 설치한다(무료). 파일이 5.3으로 만들어져서 옛 버전은 열 때 경고가 날 수 있다.
2. `cat-doll-start.blend`를 연다. 가운데 고양이, 오른쪽 옆에 그림이 떠 있다.
3. 화면 위쪽 오른편의 동그라미 아이콘 중 **세 번째(Material Preview)** 를 누르면 색이 보인다. 키보드 숫자패드 `1` = 앞모습, `3` = 옆모습, 가운데 버튼 끌기 = 돌려 보기.

## 할 수 있는 것

| 하고 싶은 것 | 방법 |
| --- | --- |
| 몸 모양 다듬기(통통하게, 볼 살 등) | `doll_body` 클릭 → 왼쪽 위 모드에서 **Sculpt Mode** → 왼쪽 도구: Grab(잡아 끌기), Inflate(부풀리기), Smooth(매끈하게), Draw(덧붙이기). 좌우 대칭이 켜져 있다. |
| 귀·꼬리 모양 | `doll_ear_l` / `doll_ear_r` / `doll_tail`을 같은 방법으로 Sculpt |
| 무늬·색 칠하기 | 부품 클릭 → **Vertex Paint** 모드 → 붓으로 칠하기(색 정보 이름은 `Col`) |
| 눈·코·입 위치·크기 | **Object Mode**에서 `eye_l`, `eye_r`, `nose`, `mouth` 등을 클릭 → `G` 이동, `S` 크기, `R` 회전 |
| 부품 새로 붙이기(예: 리본) | 만들고 나서, 머리에 붙일 거면 그 부품 → `Shift` 누른 채 뼈대(CatRig) 클릭 → Pose Mode에서 `Head` 뼈 선택 → `Ctrl+P` → **Bone** |

## 지켜 주세요

- **뼈대(CatRig)는 건드리지 않는다.** 뼈 이름, 위치, 팔 벌린 자세(T자)를 그대로 둔다. 게임의 동작(달리기, 매달리기, 냥펀치…)이 이 뼈대에 맞춰져 있다.
- **부품 이름을 바꾸지 않는다** (`doll_body`, `doll_ear_l` 등).
- 팔다리 위치를 크게 옮기면 관절이 안 맞아 동작할 때 이상해질 수 있다. 굵기·통통함은 괜찮다.
- Sculpt의 **Dyntopo**나 **Remesh**를 쓰면 "뼈에 입힌 정보"가 사라진다. 써도 되지만 그러면 Claude에게 말해 준다(게임 쪽에서 자동으로 다시 입히는데, 관절 부분은 덜 자연스러울 수 있다).

## 내보내기 (게임에 넣을 파일)

1. 위 메뉴 **File → Export → glTF 2.0 (.glb/.gltf)**
2. 오른쪽 설정:
   - Format: **glTF Binary (.glb)**
   - Include → Limit to: **Visible Objects** 체크
   - Animation: **끄기** (체크 해제)
   - 나머지는 그대로
3. 파일 이름 `cat-doll.glb`로 저장 → 이 파일을 Claude와의 대화에 첨부한다.

## 게임에서 미리 보기 (Claude가 함)

- 받은 파일은 `pixel-quilt/public/figure/cat-doll-blender.glb`로 넣고 치즈 고양이 기본으로 쓴다.
- 시험: `biped.html?doll=test`는 시작 파일을 그대로 내보낸 `cat-doll-blender-test.glb`(저장소에는 없음, `make_blend.py`로 만듦)를 쓴다.
- 다른 고양이(고등어, 딸기, 턱시도)는 아직 코드로 빚은 몸에 색만 바꾼 것. Blender 모양이 정해지면 같은 모양에 색만 바꿔 맞춘다.
