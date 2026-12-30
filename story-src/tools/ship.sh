#!/bin/bash
# 묶음(pub3)을 저장소의 story1/ 에 넣고 올림: ship.sh '커밋 글 첫 줄' '이어지는 글'
set -e; R=/home/claude/dudrhkd9898/cat-party-game; T=/home/claude/ch1/tools; cd $R; git pull -q --rebase --autostash origin main
# 켜 둔 TV와 패드가 옛 코드를 마저 부를 수 있게(네모 그림 등) 앞의 세 판을 남겨 둠. 차례는 v/list.txt
K=$(mktemp -d); [ -d story1/v ] && cp -r story1/v $K/; rm -rf story1; cp -r /home/claude/ch1/pub3 story1; NEW=$(ls story1/v); { [ -f $K/v/list.txt ] && cat $K/v/list.txt || ls $K/v; } | grep -vx "$NEW" > $K/l || true; echo "$NEW" >> $K/l; tail -4 $K/l > story1/v/list.txt; for q in $(cat story1/v/list.txt); do [ -d story1/v/$q ] || cp -r $K/v/$q story1/v/; done; rm -rf $K
 cp /home/claude/ch1/co/bot.js /home/claude/ch1/co/js/lab.js story-src/
for f in $T/*.py $T/*.mjs $T/*.sh $T/*.html; do n=$(basename $f); case $n in babble*|co_*|icons*|make_*|book*|bank*|tour*|sheet*|land*|pack3*|script3*|spec*|used*|voice3*|lab*|look4*|flt*|runq*|ship*|rec_*|pack.py) cp $f story-src/tools/;; esac; done
mkdir -p story-src/tools/fine story-src/tools/beach story-src/tools/lod; cp $T/lod/*.mjs story-src/tools/lod/; cp $T/beach/*.py story-src/tools/beach/; cp $T/fine/*.py $T/fine/README.md story-src/tools/fine/; cp $T/place.py $T/headrock.py $T/iconf.* $T/spots.py $T/hen* $T/king* $T/dog* $T/bear* $T/pt.* $T/chick* $T/icons*.js $T/scene.py $T/tris.py $T/tris2.py $T/tris3.py $T/names.py $T/show_bear.py $T/isle_*.py $T/wear*.py $T/wear.html $T/gear.html $T/gearshot.py $T/iconf.py story-src/tools/
git add story1 story-src; git commit -qm "$1

$2

Co-Authored-By: Claude <noreply@anthropic.com>"; git push -q origin main; git log --oneline -1; git status --short | head -3
