#!/usr/bin/env bash
# TV + 휴대폰 페이지를 저장소 맨 위 game/ 폴더로 빌드 (GitHub Pages 주소: .../cat-party-game/game/)
set -e
cd "$(dirname "$0")/.."
npx vite build --config vite.tv.config.mjs
OUT=../game
mkdir -p $OUT/figure
cp -r public/vendor public/fonts public/flora public/route public/cave public/title public/sign public/foothold public/cloud public/props public/sfx public/music public/mini public/tips public/boat $OUT/
rm -rf $OUT/island; mkdir -p $OUT/island $OUT/board   # 섬 말판(title.html → board-scene.js)
cp public/island/island-slice.json public/island/island-shore.png $OUT/island/
cp public/board/board-*.json public/board/land.glb public/board/land-props.json $OUT/board/
mkdir -p $OUT/maps && cp public/maps/potato-camp* public/maps/raft-sea* $OUT/maps/   # 미니게임 맵(뜨거운 군고구마, 바다 뗏목)
cp public/figure/cat-moves.glb public/figure/cat-doll.glb public/figure/cat-user.glb public/figure/manul-cat.glb public/figure/scottish-fold.glb public/figure/sand-cat.glb public/figure/animals-cat.glb $OUT/figure/
# 짧은 주소: game/ → TV 화면
cat > $OUT/index.html <<'H'
<!doctype html><meta charset="utf-8"><title>냥봉섬 왕좌쟁탈전</title>
<script>location.replace('title.html' + location.search)</script>
<a href="title.html">TV 화면 열기</a>
H
# 예비 주소: game/backup.html → 예비 서버(중계)를 쓰는 타이틀
cat > $OUT/backup.html <<'H'
<!doctype html><meta charset="utf-8"><title>냥봉섬 (예비 서버)</title>
<script>const q = new URLSearchParams(location.search); q.set('net', '2'); location.replace('title.html?' + q)</script>
<a href="title.html?net=2">예비 서버로 열기</a>
H
mkdir -p $OUT/figure/cats && cp public/figure/cats/*.glb public/figure/cats/drawn.bin $OUT/figure/cats/   # 새 고양이 아홉 마리(2026-12-25부터 기본): <이름>.glb = 3D 얼굴, <이름>-pic.glb + drawn.bin = 그림 얼굴
# 예전 고양이(펠트 인형)로 여는 주소: game/old.html. 새 고양이가 느리거나 이상할 때 돌아갈 곳
cat > $OUT/old.html <<'H'
<!doctype html><meta charset="utf-8"><title>냥봉섬 (예전 고양이)</title>
<script>const q = new URLSearchParams(location.search); q.set('cat', 'old'); location.replace('title.html?' + q)</script>
<a href="title.html?cat=old">예전 고양이로 열기</a>
H
# 새 고양이 시험 주소였던 곳: 이제 평소 주소와 같으므로 그리로 보냄
for p in cats:title cats-join:join; do cat > $OUT/${p%%:*}.html <<H
<!doctype html><meta charset="utf-8"><title>냥봉섬</title>
<script>const q = new URLSearchParams(location.search); q.delete('cat'); location.replace('${p##*:}.html?' + q)</script>
<a href="${p##*:}.html">열기</a>
H
done
du -sh $OUT
