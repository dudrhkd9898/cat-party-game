#!/bin/bash
# 말판 배치 12장(배치 6 × 운과 안전 길 쪽 L·R)을 다시 만듦. 그림은 /tmp/board(지도·옆모습), 모아 본 것 art/board/board-20-maps-2026-12-23.jpg
cd "$(dirname "$0")/../.." || exit 1
for lay in 0 1 2 3 4 5; do for luck in L R; do
  f=$(mktemp); node tools/board/dump_route.mjs 20 $lay $luck > "$f" && python3 tools/board/place_island.py "$f" "board-20-$lay-$luck"; rm -f "$f"
done; done
