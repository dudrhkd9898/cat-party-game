#!/usr/bin/env bash
# 냥봉섬 벽 시험 화면을 저장소 맨 위 island-slice/ 폴더로 빌드 (GitHub Pages 주소: .../cat-party-game/island-slice/)
# 지형을 다시 내보냈으면(tools/island/export_slice.py) 이것도 다시 돌린다. 결과 폴더는 직접 고치지 않는다.
set -e
cd "$(dirname "$0")/.."
npx vite build --config vite.slice.config.mjs
OUT=../island-slice
mv $OUT/island-slice.html $OUT/index.html
mkdir -p $OUT/island $OUT/fonts
cp public/island/island-slice.glb public/island/island-slice-round.glb public/island/island-slice-ma.glb public/island/island-slice-orig.glb public/island/island-slice.json public/island/island-shore.png public/island/island-rim.json public/island/island-rim.png public/island/island-rim2.png public/island/turf-user.json public/island/turf-user.png public/island/turf-clump.json public/island/turf-clump.png public/island/turf-base.json public/island/turf-base.png public/island/turf-colony.json public/island/turf-colony.png public/island/turf-point.json public/island/turf-point.png public/island/island-rockkit.glb public/island/island-rocks.json $OUT/island/
mkdir -p $OUT/island/turf-light $OUT/island/tex
cp public/island/tex/*.jpg $OUT/island/tex/
cp public/island/turf-light/turf-user.json public/island/turf-light/turf-user.png public/island/turf-light/turf-clump.json public/island/turf-light/turf-clump.png $OUT/island/turf-light/
cp public/fonts/Galmuri11.woff2 public/fonts/Galmuri11-Bold.woff2 public/fonts/OFL-Galmuri.md $OUT/fonts/
du -sh $OUT
