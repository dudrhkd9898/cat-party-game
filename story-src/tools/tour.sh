#!/bin/bash
# 챕터를 화면마다 찍어 둘씩 이어 붙임: tour.sh 챕터 [장수] [시작 장면] → shots/t챕터/x0.jpg … (안 되면 두 번까지 다시)
for k in 1 2 3; do CH=$1 timeout 285 python3 co_tour.py "{\"shots\":\"t$1\",\"max\":${2:-72},\"pads\":1,\"size\":[[800,1165]],\"lim\":255,\"h\":300,\"per\":8,\"until\":\"end\"${3:+,\"step\":\"$3\"}}" > /tmp/t$1.txt 2>&1; grep -aq " 장 " /tmp/t$1.txt && break; done
grep -a "^!!\|Error\| 장 " /tmp/t$1.txt | cut -c1-400 | tail -3; python3 sheet.py t$1 .8
