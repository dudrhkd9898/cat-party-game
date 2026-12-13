# 냥봉섬 섬 만들기 스크립트 (2026-12-09 다른 대화창에서 옮겨 옴)

자세한 결정·상태는 `art/island/인수인계-2026-12-09.md`.

| 파일 | 하는 일 |
| --- | --- |
| `blockout10.py` | 섬 전체 덩어리 10차(확정). 구불구불한 기둥을 층층이 쌓고 → 복셀 0.2로 한 덩어리로 녹이고 → 매끈하게 + 면 줄이기(약 5만 면) → 면 기울기·높이로 색(위 = 풀/모래, 옆 = 바위) → 눈 동굴 불리언 → 평평한 곳에 나무. 결과 `art/island/nyangbong_island_blockout_v10.blend`, `raw10.png`, `labels.json` |
| `post10.py` | `raw10.png`를 56색으로 줄이고 3배 확대 → `island_blockout_v10.png`, `island_head_closeup_v10.png` (art/island/에서 실행) |
| `terrain_test_build.py` | 선반 3층 시험 조각: 발판을 산과 따로 두고 위치 표만 바꿔 루트를 바꾸는 방식 → `art/island/nyang_terrain_test.blend`, `cells.json`, `raw.png` |

실행: `blender -b -P blockout10.py` 또는 pip `bpy`(5.3)로 `python3 blockout10.py`.
크기: 고양이 키 0.5, 산 높이 약 24.4(귀 끝), 카메라 정사영 위에서 30°(회전 X 60°) 폭 84, 렌더 640×360.

## 벽에 홈 접어 넣기 (2026-12-09~, 해변 뒤 첫 선반 벽)

규칙과 결정은 `docs/기획서.md` 10장, 지난 과정은 `docs/진행기록.md`. 지금 기준은 9차(`groove_fold_v8.py`).

| 파일 | 하는 일 |
| --- | --- |
| `groove_fold_v8.py` | 벽 구간(`SEGS`)마다 홈 선·어깨 선을 긋고 점을 옮겨 홈과 덩어리를 만든 뒤 면을 합친다 → `art/island/groove_fold_v8.blend`, `_lines.json`(선의 자리), `_views.json`(그림 자리). `NO_RENDER=1` 그림 없이(약 20초), `RENDER_ONLY=1` 저장해 둔 결과로 그림만, `SEG=구간,구간` 몇 구간만, `DEBUG=1` 자세히, `OUT=이름` 결과 파일 이름(받아들인 `groove_fold_v8.blend`는 덮어쓰지 않는다: 지금 = `OUT=groove_fold_v9`). 구간마다 줄 수 있는 것(2026-12-12 높은 절벽 시험): `level` 벽 선의 높이(기본 1.5), `zband` 그 아래·위로 다루는 높이 범위(기본 1.1·2.2), `scale` 크기 배율(숫자 또는 `('auto', 기준 높이, 최대)`. 홈 간격·깊이·폭과 덩어리가 나오는 양을 함께 키움). 주지 않으면 전과 한 점도 다르지 않다. 구간 `ma` = 높은 절벽 시험('마'의 테라스 벽 2.05m, 사용자 확인 대기) |
| `wall_same.py <이전.blend> <새.blend>` | **벽을 더 만든 뒤 꼭 돌린다.** 사용자가 손으로 만든 점, 구간 밖, 이전 결과의 구간이 그대로인지 센다 |
| `wall_measure.py <구간> <결과.blend>` | 홈·덩어리의 크기와 면 크기를 원본과 견줘 숫자와 지도로(`art/island/measure_*.png`). 구간 `user` = 사용자가 직접 만든 벽 |
| `wire_shot.py <파일> <앞이름> cx cy cz 폭 [보기] [돌림]` | 모서리 선(과 `LINES=…_lines.json`의 홈 선·어깨 선)을 겹쳐 찍는다. 보기 game·high·top·front·side |
| `sheet.py <결과> "제목\|설명\|그림" …` | 그림 여러 장을 제목 띠와 함께 세로로 이어 붙인다(휴대폰용 1080 폭). `PIX=1`이면 56색·3배 |
| `ledge_map.py` | 첫 선반 벽 지도 `art/island/first_ledge_map.jpg`(만든 곳·남은 곳) |
| `export_slice.py [결과.blend]` | **게임 화면 방식 시험 화면**(`pixel-quilt/island-slice.html`)용 내보내기. 섬은 고치지 않고 `public/island/island-slice.glb`(섬·물길·임시 고양이) + `island-slice.json`(표면 규칙 값·해 방향) + `island-shore.png`(물가까지 거리 지도)를 만든다. 점마다 민물까지 거리, 세로 틈 정도(`CREV_R`·`CREV_N`), 둘레 가림(`AO_R`)을 함께 보냄. 벽을 더 만들면 다시 돌린다(7초쯤). `NAME=island-slice-round python3 export_slice.py art/island/round_test_v1.blend`처럼 이름을 주면 모양만 다른 비교용 지형(glb 하나)만 만든다. 면 층 `stone`이 있는 면(다시 빚은 돌)은 둘째 UV의 v를 2로 보내고, 틈 정도는 홈 선 위의 점만 남긴다. 홈이 윗면을 파고든 자리의 면은 v = 3(홈 선 기록 `LINES`, 기본 `art/island/groove_fold_v8_lines.json`으로 찾음: 화면의 '윗면 바위 테'가 덮어 칠하는 곳) |
| `round_test_v2.py` | **둥글게 시험 2차 = 섞기**(2026-12-10, 사용자 확인 대기). 1차와 같은 방법으로 `art/island/round_test_v2.blend`를 만든다. `STONES`(살펴볼 덩어리, 1차와 같은 순서) 가운데 `FLAT`(기본 `2-3`)은 그대로 두고 나머지만 둥글게. 그대로 두는 덩어리도 주사위는 똑같이 굴려서 둥근 덩어리가 1차 모양 그대로 나온다. 홈이 윗면을 파고든 자리의 면은 걷어 내지 않는다. 돌린 뒤 `wall_same.py groove_fold_v8.blend round_test_v2.blend` → `NAME=island-slice-round python3 export_slice.py art/island/round_test_v2.blend` → `rim_map.py`. 파일 이름은 `SRC`·`LINES`·`OUT`으로 바꿀 수 있다(2026-12-12: `SRC=groove_fold_v9.blend LINES=groove_fold_v9_lines.json OUT=round_test_v3.blend` → 9차에 '마'를 더한 벽 위에 같은 섞기. east 의 결과는 v2 와 같음) → `NAME=island-slice-ma LINES=<…/groove_fold_v9_lines.json> python3 export_slice.py art/island/round_test_v3.blend`(시험 화면의 '마 벽의 홈' 지형) |
| `rim_map.py [결과.blend]` | **윗면 가장자리의 바위 테 지도**(2026-12-10): 섬 모양은 그대로 두고(읽기만 함), 덩어리마다 윗면 자리(바위색으로 칠할 곳)와 덩어리 사이 틈을 위에서 내려다본 그림 `public/island/island-rim.png`(R 윗면까지 거리·G 테 전체까지 거리·B 그 자리 벽 윗모서리의 높이)과, 세밀하게 칠하는 데 쓰는 둘째 그림 `island-rim2.png`(R 덩어리 안 가로 자리·G 벽이 뻗은 방향·B 덩어리마다 다른 값), `island-rim.json`으로 만든다. `SEGS`(기본 `user\|na,east,da`: 쉼표 = 벽을 따라 이어진 순서, `\|` = 서로 떨어진 벽. `user` = 직접 만드신 벽) · `DEPTH`(윗면 깊이 0.45m)·`DEPTH_J` · `BULGE`(뒤쪽 선 가운데가 더 깊은 정도) · `GAP`(틈 폭) · `ROUND`(모퉁이 반지름) · `DEBUG=그림.png`(위에서 본 확인 그림). **직접 만드신 벽**은 홈 선 기록이 없어 모양에서 홈 자리를 찾는다: 벽 선(`beach_v1.blend`의 등고선)을 따라 윗모서리를 재고 둘레보다 `USER_RECESS`(0.10m) 넘게 들어간 꼭지 = 홈(찾은 자리가 출력에 나옴. 직접 적으려면 `USER_S="1.5,2.12,…"`). 폭포 오른쪽 벽(`na,east,da`)은 처음 만든 때와 같은 윗면이 나오게 같은 순서로 뽑는다. 벽 윗모서리가 바뀌면(벽을 더 만들면) 다시 돌린다 |
| `groove_lines.py` | 홈 선 기록(`groove_fold_v8_lines.json`)을 읽는 공용 도우미: 벽 부분과 윗면 꼬리 가르기 `split_groove`, 메시의 점 찾기 `groove_verts`, 홈이 윗면을 파고든 자리의 면 `notch_faces`(`round_test_v2.py`·`export_slice.py`·`rim_map.py`가 씀) |
| `round_test_v1.py` | **덩어리 둥글게 빚기 시험 1차**(2026-12-10, 사용자: 잘했어 → 2차로 이어짐). `groove_fold_v8.blend`는 그대로 두고 `art/island/round_test_v1.blend`를 만든다. east 구간의 홈 번호 쌍 `STONES`(기본 `1-2,2-3,3-4,4-5`) 사이의 벽 면을 걷어 내고, 같은 테두리 안에 앞판(여섯 각, `BULGE` m 앞으로, 크기 `PLATE`·`PLATE_Z`) + 비탈 면으로 다시 채운다. 테두리 점은 옮기지 않는다. 끝에 덩어리마다 숫자(걷어 낸 면 → 새 면, 뒤를 보는 새 면, 누운 새 면)와 열린 모서리 수가 나온다. 돌린 뒤 `wall_same.py groove_fold_v8.blend round_test_v1.blend` |
| `make_tex.py` | **원래 지형 + 텍스처 시험**(2026-12-13, 사용자 확인 대기)의 텍스처를 코드로 그림 → `public/island/tex/{rock,grass,dirt,sand}_{c,n}.jpg`(1024칸). 2판 = 무늬 없이 고운 알갱이만(`grain`: 띠만 남긴 잡음). `_c` = 밝기 무늬(평균 128), `_n` = 울퉁불퉁한 결. 지형은 `NAME=island-slice-orig LINES=/없는/경로 python3 export_slice.py <art/island/surface_v1.blend 전체 경로>` |
| `rock_kit.py R042 R046 …` | **벽에 바위 덧붙이기 시험**(2026-12-12, 사용자 확인 대기)의 바위 묶음. 전에 만든 바위 100가지(`public/rocks/rocks-100.glb`)에서 이름을 준 바위만 꺼내, 같은 평면의 잘게 나뉜 면을 합치고(`FLAT` 1°) 색·재질을 빼고, 점마다 틈·금처럼 움푹한 정도(`CAV` 0.09m 안에서 제 몸에 막히는 비율)를 UV 첫 값에 적어 `public/island/island-rockkit.glb`·`island-rockkit.json`(크기·삼각형 수)으로. pip `bpy` 필요, 2초쯤. 지금 묶음: `R042 R046 R077 R078 R079 R084 R088 R094 R096 R100` |
| `rock_dress.py` | 덧붙일 바위의 자리 계산(numpy 만). 위쪽 `PLAN` 에 '어느 바위를 어디쯤에'만 적으면, 시험 화면용으로 내보낸 지형(`island-slice-round.glb`, 읽기만)에 선을 쏘아 가장 가까운 벽과 그 방향·땅 높이를 찾아 `public/island/island-rocks.json` 으로 적는다(`src/island-rocks.js` 가 읽음). `near`+`out`+`lean`+`turn` = 벽에 묻는 바위, `at`+`rz` = 땅에 놓는 바위, `s` 크기·`sink` 묻는 깊이. 돌리면 벽에 묻는 바위마다 '벽 높이의 몇 %'가 나옴(꼭대기는 벽 윗모서리보다 낮게). 섬(.blend)은 손대지 않음. 묶음에 없는 바위를 쓰려면 `rock_kit.py` 부터 |

새 벽을 만드는 순서: `SEGS`에 구간을 더함(이웃이 있으면 `prev`/`next`) → `NO_RENDER=1 DEBUG=1 python3 groove_fold_v8.py`(뒤집힌 면 0, 끊긴 선 0인지) → `wall_same.py` → `RENDER_ONLY=1 python3 groove_fold_v8.py` → `ledge_map.py`.
높은 절벽(2m 넘는 곳)은 만드는 방식을 사용자에게 먼저 묻는다(2026-12-12 '마'의 테라스 벽 2.05m 를 시험으로 만듦: 구간 `ma`. 사용자가 이 모습을 받아들이기 전에는 다른 높은 절벽을 만들지 않는다).

**나머지 암벽·풀밭은 `docs/스킬-냥봉섬-벽과-풀밭.md`(스킬 `nyangbong-walls-grass`의 원본, 2026-12-11)의 순서대로 만든다. 만들어 본 종류(높이 0.8~1.9m 낮은 선반 벽과 그 풀밭)만 만들고, 처음 보는 종류의 벽·땅을 만나면 멈추고 사용자에게 알린다.**

**셰이딩 방식 시안(2026-12-13)** `shading_mock/`: 게임 셰이더는 그대로 두고, 시험 화면(`island-slice.html?ground=tex`)의 같은 자리를 재료별로 찍은 뒤(`capture.py`: 바탕색 `uIslDebug` 3 · 햇빛만 · 둘레 빛만 · 면 방향 · 카메라에서 거리, 넓은 화면은 바탕 + 거리만) 방식마다 다시 칠함(`compose.py`: 부드러운 빛·단계(툰)·부드러운 단계·색조 바꾸기 그늘·빛마다 따로·테두리 빛·외곽선·매트캡·찰흙·하프톤·물감·공기감). 실행: 개발 서버를 켜고 `OUT=/tmp/shading_mock/ python3 capture.py && OUT=/tmp/shading_mock/ python3 compose.py` → `p_<방식>.png` → `sheet.py` 로 묶음. 재료로 다시 맞춘 '지금' 그림은 실제 화면과 평균 0.3% 차이.
