#!/bin/bash
# 여러 상황을 차례로. 한 줄에 하나씩 결과
cd /home/claude/ch1
while IFS= read -r q; do [ -z "$q" ] && continue; echo "== $q"; timeout 200 python3 tools/co_break.py "$q" 2>&1 | grep -v "agent-proxy\|google\|allow\|README\|Allowed\|If a host" | grep -v '^    \[' | grep -E "멈춤|저절로|Error|끝까지|다 함|!!|닫음|끊김|초 " | cut -c1-420; done
