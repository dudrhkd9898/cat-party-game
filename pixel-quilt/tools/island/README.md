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
| `groove_fold_v8.py` | 벽 구간(`SEGS`)마다 홈 선·어깨 선을 긋고 점을 옮겨 홈과 덩어리를 만든 뒤 면을 합친다 → `art/island/groove_fold_v8.blend`, `_lines.json`(선의 자리), `_views.json`(그림 자리). `NO_RENDER=1` 그림 없이(약 20초), `RENDER_ONLY=1` 저장해 둔 결과로 그림만, `SEG=구간,구간` 몇 구간만, `DEBUG=1` 자세히 |
| `wall_same.py <이전.blend> <새.blend>` | **벽을 더 만든 뒤 꼭 돌린다.** 사용자가 손으로 만든 점, 구간 밖, 이전 결과의 구간이 그대로인지 센다 |
| `wall_measure.py <구간> <결과.blend>` | 홈·덩어리의 크기와 면 크기를 원본과 견줘 숫자와 지도로(`art/island/measure_*.png`). 구간 `user` = 사용자가 직접 만든 벽 |
| `wire_shot.py <파일> <앞이름> cx cy cz 폭 [보기] [돌림]` | 모서리 선(과 `LINES=…_lines.json`의 홈 선·어깨 선)을 겹쳐 찍는다. 보기 game·high·top·front·side |
| `sheet.py <결과> "제목\|설명\|그림" …` | 그림 여러 장을 제목 띠와 함께 세로로 이어 붙인다(휴대폰용 1080 폭). `PIX=1`이면 56색·3배 |
| `ledge_map.py` | 첫 선반 벽 지도 `art/island/first_ledge_map.jpg`(만든 곳·남은 곳) |
| `export_slice.py [결과.blend]` | **게임 화면 방식 시험 화면**(`pixel-quilt/island-slice.html`)용 내보내기. 섬은 고치지 않고 `public/island/island-slice.glb`(섬·물길·임시 고양이) + `island-slice.json`(표면 규칙 값·해 방향) + `island-shore.png`(물가까지 거리 지도)를 만든다. 점마다 민물까지 거리, 세로 틈 정도(`CREV_R`·`CREV_N`), 둘레 가림(`AO_R`)을 함께 보냄. 벽을 더 만들면 다시 돌린다(7초쯤) |

새 벽을 만드는 순서: `SEGS`에 구간을 더함(이웃이 있으면 `prev`/`next`) → `NO_RENDER=1 DEBUG=1 python3 groove_fold_v8.py`(뒤집힌 면 0, 끊긴 선 0인지) → `wall_same.py` → `RENDER_ONLY=1 python3 groove_fold_v8.py` → `ledge_map.py`.
높은 절벽(2m 넘는 곳)은 만드는 방식을 사용자에게 먼저 묻는다.
