#!/bin/bash
# 챕터를 끝까지 돌리고 짧게만 보여 줌: runq.sh 챕터 '{봇 옵션}' [시작 장면] [더 넣을 옵션 json 조각]
o="{\"ch\":$1,\"bots\":[$2,$2,$2],\"lim\":${LIM:-280}${3:+,\"step\":\"$3\"}${4:+,$4}}"
timeout $((${LIM:-280}+20)) python3 co_play.py "$o" 2>&1 | bash flt.sh ${CUT:-420} | grep -v "agent\|Use the\|Allowed\|accounts\|If a host\| 한 일" | grep -v "^  장면" | tail -${TAIL:-9}
