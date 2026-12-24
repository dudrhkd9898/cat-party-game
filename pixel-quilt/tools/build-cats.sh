#!/usr/bin/env bash
# 새 고양이 일곱 마리를 보는 시험 주소만 만든다: game/cats.html(TV) · game/cats-join.html(휴대폰) + game/cats-assets/ · game/figure/cats/. (2026-12-24)
# 지금 쓰는 주소(game/title.html)의 파일은 한 글자도 바뀌지 않는다. build-tv.sh 는 game/ 을 비우므로 마지막에 이것도 부른다. 새 고양이가 기본이 되면 지움
set -e
cd "$(dirname "$0")/.."
OUT=../game
node tools/cats/pages.mjs
rm -rf $OUT/cats-assets
npx vite build --config vite.cats.config.mjs
rm -f cats.html cats-join.html
rm -rf $OUT/figure/cats; mkdir -p $OUT/figure/cats && cp public/figure/cats/*.glb $OUT/figure/cats/
