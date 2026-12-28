#!/bin/bash
# 챕터를 끝까지 돌리고 짧게만 보여 줌: runq.sh 챕터 '{봇 옵션}' [시작 장면] [더 넣을 옵션 json 조각] — 오류, 끝났는지, 장면마다 걸린 때, 멈췄으면 기기들의 모습
o="{\"ch\":$1,\"bots\":[$2,$2,$2],\"lim\":${LIM:-280}${3:+,\"step\":\"$3\"}${4:+,$4}}"
timeout $((${LIM:-280}+20)) python3 co_play.py "$o" > /tmp/run.txt 2>&1
grep -a "^!!" /tmp/run.txt | cut -c1-${CUT:-420} | sort | uniq -c | sort -rn | head -6
grep -aq "끝까지 감" /tmp/run.txt && echo "끝까지 감" || grep -a "^tv\|^p[0-9] \|멈춤\|Error" /tmp/run.txt | cut -c1-${CUT:-420} | tail -7
tail -1 /tmp/run.txt | cut -c1-500
