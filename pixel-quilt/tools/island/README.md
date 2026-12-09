# 냥봉섬 섬 만들기 스크립트 (2026-12-09 다른 대화창에서 옮겨 옴)

자세한 결정·상태는 `art/island/인수인계-2026-12-09.md`.

| 파일 | 하는 일 |
| --- | --- |
| `blockout10.py` | 섬 전체 덩어리 10차(확정). 구불구불한 기둥을 층층이 쌓고 → 복셀 0.2로 한 덩어리로 녹이고 → 매끈하게 + 면 줄이기(약 5만 면) → 면 기울기·높이로 색(위 = 풀/모래, 옆 = 바위) → 눈 동굴 불리언 → 평평한 곳에 나무. 결과 `art/island/nyangbong_island_blockout_v10.blend`, `raw10.png`, `labels.json` |
| `post10.py` | `raw10.png`를 56색으로 줄이고 3배 확대 → `island_blockout_v10.png`, `island_head_closeup_v10.png` (art/island/에서 실행) |
| `terrain_test_build.py` | 선반 3층 시험 조각: 발판을 산과 따로 두고 위치 표만 바꿔 루트를 바꾸는 방식 → `art/island/nyang_terrain_test.blend`, `cells.json`, `raw.png` |

실행: `blender -b -P blockout10.py` 또는 pip `bpy`(5.3)로 `python3 blockout10.py`.
크기: 고양이 키 0.5, 산 높이 약 24.4(귀 끝), 카메라 정사영 위에서 30°(회전 X 60°) 폭 84, 렌더 640×360.
