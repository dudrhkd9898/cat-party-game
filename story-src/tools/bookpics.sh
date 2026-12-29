#!/bin/bash
# 이야기 지도 그림을 모두 다시 찍음: bookpics.sh [챕터 번호들] — 줄마다 챕터 장면 카메라 기다릴초
while read -r c st cam sec; do [ -z "$c" ] && continue; [ -n "$1" ] && ! [[ " $* " == *" $c "* ]] && continue; for k in 1 2 3; do rm -f ../shots/bkbook$c.png; timeout 130 python3 bookpic.py $c $st "$cam" $sec >/tmp/bp.txt 2>&1; [ -f ../shots/bkbook$c.png ] && break; done; [ -f ../shots/bkbook$c.png ] && echo "$c 됨" || echo "$c 안 됨 $(tail -1 /tmp/bp.txt | cut -c1-200)"; done <<'L'
1 raft {"x":-1.3,"y":-0.6,"h":0.45,"w":8.4,"pit":21} 14
3 ask {"x":-1.6,"y":-0.3,"h":0.4,"w":4.8,"pit":21} 2
4 team {"x":-1.0,"y":0.9,"h":0.62,"w":7.4,"pit":20} 3
5 mimic {"x":7.7,"y":0.2,"h":0.5,"w":4.6,"pit":22} 3
6 why {"x":1.7,"y":-1.2,"h":0.6,"w":4.4,"pit":16} 3
7 mind {"x":-0.7,"y":0.9,"h":1.2,"w":6.2,"pit":11} 3
8 come {"x":-0.7,"y":0.7,"h":0.7,"w":5.4,"pit":17} 5
9 jump {"x":-1.0,"y":1.0,"h":0.8,"w":5.8,"pit":15} 2
10 read {"x":-0.8,"y":1.3,"h":1.42,"w":8.2,"pit":9} 2
11 book {"x":-0.15,"y":0.5,"h":0.95,"w":6.6,"pit":17} 2
12 six {"x":0.25,"y":0.6,"h":1.15,"w":6.4,"pit":10} 3
13 cross {"x":2.3,"y":0.3,"h":0.5,"w":9.0,"pit":19} 3
14 mind {"x":-0.5,"y":1.2,"h":1.75,"w":9.8,"pit":12} 3
15 light {"x":0.0,"y":1.4,"h":1.45,"w":9.6,"pit":12} 3
L
