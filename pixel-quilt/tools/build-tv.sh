#!/usr/bin/env bash
# TV + 휴대폰 페이지를 저장소 맨 위 game/ 폴더로 빌드 (GitHub Pages 주소: .../cat-party-game/game/)
set -e
cd "$(dirname "$0")/.."
npx vite build --config vite.tv.config.mjs
OUT=../game
mkdir -p $OUT/figure
cp -r public/vendor public/fonts public/flora public/route public/cave public/title $OUT/
cp public/figure/cat-moves.glb public/figure/cat-doll.glb public/figure/cat-user.glb public/figure/manul-cat.glb $OUT/figure/
# 짧은 주소: game/ → TV 화면
cat > $OUT/index.html <<'H'
<!doctype html><meta charset="utf-8"><title>냥봉산 등반대회</title>
<script>location.replace('tv-game.html' + location.search)</script>
<a href="tv-game.html">TV 화면 열기</a>
H
du -sh $OUT
