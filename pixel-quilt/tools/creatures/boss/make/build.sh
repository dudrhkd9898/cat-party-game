#!/usr/bin/env bash
# 그림 → 모델 → 뼈대 → 동작 → fish-boss.blend. 처음부터 다시 만들 때만(약 2분).
#   MANUL_SCULPT = 사용자가 다듬은 manul_cat_final.blend, MANUL_RIG = 그것을 리토폴로지·리깅한 manul_rig_v2.blend (둘 다 저장소에 없음: 캐릭터 모델링 채팅의 파일)
# 주의: art/creatures/fish-boss.blend 를 사용자가 블렌더에서 고쳤다면 돌리지 말 것(덮어씀)
set -e
H="$(cd "$(dirname "$0")" && pwd)"; ART="$H/../../../../../art"; W="${BOSS_WORK:-$(mktemp -d)}"; cd "$W"; echo "작업 폴더 $W"
cp "$ART/reference/fish-boss-sheet-2026-12-24.png" ref_bare.png; cp "$ART/reference/fish-boss-apron-2026-12-24.png" ref_apron.png
for s in seg ovl cam base; do python3 "$H/$s.py" > /dev/null; done      # 그림의 윤곽·카메라, 원본의 점과 무게
for s in rect head sculpt body uv paint; do python3 "$H/$s.py" > /dev/null; done
python3 "$H/rig.py" boss.blend | grep Boss_
python3 "$H/../motion.py" boss.blend "$ART/creatures/fish-boss.blend"
python3 "$H/../export.py"
