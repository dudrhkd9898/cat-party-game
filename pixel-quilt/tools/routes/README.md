# 냥봉산 루트 만들기

사용자 지형을 다듬은 `art/blender/terrain-3.blend`(물체 이름 `Plane`; 원본 `terrain-2.blend`)의 벽에 발판 길을 짠다. pip `bpy`, `numpy`, `scipy`가 필요하다.

1. `python3 hgrid.py ../../../art/blender/terrain-3.blend` → 위에서 본 높이 지도 `H.npy`, `xs.npy` (0.04m 칸, git 제외)
2. `python3 gen.py B`, `gen.py C`, `gen.py A` (한 벌에 5~15분). 기준표(`SPEC`, 기획서 5장과 같게)를 지킬 때까지 다시 시도하고, 다른 버전의 갈림길 자리(`v_*.json`)를 피한다. 갈림길 계획은 `PLANS`
3. `python3 gen.py` → 세 벌을 합쳐 `routes.json` + 검사표 `check.md`(기준마다 ✓/✗, 시뮬레이션 포함)
4. 발판 모양: `foothold.py`(`params` = 숫자만, `make` = Blender 물체), 견본 `foothold_samples.py`
5. `python3 build.py 지형.blend routes.json 결과.blend 그림폴더` → 발판·휴식 바위·비용 색 선(`루트/Route_A|B|C`)과 지도 카메라 미리보기

규칙(설정은 `gen.py` 맨 위)
- 체력 1/2/3칸 = 오름 0.24m 이하 / 0.24~0.48 / 0.48~0.72m(`CLASS_LIMIT`). 칸 수를 줄이려고 점프는 등급마다 위쪽 끝 가까이에서 뽑는다(`CLASS`). 옆으로 0.4m 넘게 뛰면 넘는 만큼의 절반을 오름에 더한다.
- 항상 위로. 단(넓은 평지)은 휴식 자리이고, 단 위에서 옆으로 걷는 것은 칸으로 세지 않는다.
- 3m 넘는 벽은 중간에 휴식 바위(폭 1m)를 1~2개 둔다.
- 갈래는 두 갈래(가파른 길 = 칸 적음·3칸 점프 많음, 완만한 길 = 칸 많음), 두 갈래 체력 합 차이 10% 이하, 갈래 사이 1.2m 띄움.
- 발판은 지도 카메라(+x 쪽, 12° 내려다봄)에서 가려지지 않고, 점프 궤적이 바위를 뚫지 않고, 발판 바로 위 0.45m 안에 다른 발판이 없게.
- 상자 칸 15%, 왕관 조각 칸 4개(가파른 길 먼저).

`routes.json`: `nodes`(kind start/step/rest/top, Blender 좌표 x·y·z, `fall_to` = 체력이 바닥나면 떨어지는 휴식 자리, `special` box/crown), `edges`(from, to, cost).

2026-12-05: 점프 궤적(`hop`, `hop_up_over`)은 발판 앞·위를 지나 윗면에 내려앉는 곡선, 벽·바위(높이 지도)·발판·해먹을 뚫지 않는지 생성 때 확인하고 `edges[].arc`에 저장. 휴식 바위는 사용자 조립 해먹(`art/blender/hammock.blend`), 받침과 합판 위 0.22m 안에는 발판·궤적 금지. 갈림길이 계획대로 안 되면 같은 벽 안 다른 구간으로 옮겨 봄.
결과 Blender: `python3 build.py ../../../art/blender/terrain-3.blend routes.json ../../../art/blender/terrain-3-routes.blend 그림폴더`

2026-12-05 4판: 고양이 0.4m 몸 규칙(머리 여유 0.42m, 등 0.09m, 매달릴 자리 0.45m), 벽 중간 해먹 없음(벽 하나 = 구간 하나, 단 → 단, 갈림길은 벽마다), 점프 기준 `JUMP_K` 1.05배, 1/2/3칸 25/25/50. 검사표 시뮬레이션은 새 이동 규칙(`simulate_rules`: 주사위 안에서 몇 칸 갈지 고르기, 지나간 칸만 보임, 깜짝 칸 5%, 받는 체력 10/9/8/7)으로 꼭대기 도착·말판 등수별 차례당 추락률을 봄. 순서: `H.npy`를 지형 3판(`hgrid.py terrain-3.blend`)으로 → `gen.py B/C/A` → `../terrain/build_terrain4.py`(새 발판 자리를 3판 벽면 그대로) → `hgrid.py terrain-4.blend` → `gen.py`(합치기 + 검사) → `build.py terrain-4.blend routes.json terrain-4-routes.blend 그림폴더` → `export_board.py terrain-4-routes.blend ../../public/route` → `routes.json`도 `public/route/`로 복사.
