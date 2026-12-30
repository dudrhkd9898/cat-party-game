# 또렷하게 빚는 방법 (2026-12-29, 섬지기 망토 견본)
1. 그림의 앞·옆·뒤에서 선을 재어 cape.py 의 곡선(u: 0 뒤, ±1 배지)으로 옮김 → /tmp/look1.py 식으로 그림에 겹쳐 확인
2. fit.py push: 몸(ref2/cat_dump.json)이 뚫는 곳만 밀어냄 → push.npy, hood.npy
3. build.py: 부품별 격자 → co/data/fine_guard.json (GuardCape, GuardBadge) / paint.py: 텍스처 → co/img/fine_guard.webp
4. co/js/fine.js: loadFine(name), 재질 cloth·metal·wood·glass
게임에 넣을 때: actors.js dressGuard 에서 Cape 대신 두 모양을 spine_03 에 붙임(tools/fine.html 의 add 참고), 지팡이 자리 st.position (-.45, 0, .235) (actors.staff.js)

## 2026-12-29 오후: 게임에 넣음
- 가구·텐트·상점: kit.py(도구) · gear1.py(랜턴) · gear2.py(깔개, 침대) · gear3.py(소품) · tents.py(텐트, 방, 상점). 다시 빚기: python3 camp_all.py [gear] [camp] → icons8.py(상점 그림) 
- 하나만 볼 때: ../gearshot.py fine_gear 이름,이름 나갈파일.jpg '{"yaw":-35,"pit":24}'
- 게임 쪽: js/fine.js mixMat(재질 번호 kind), js/tent.js fineReady/fineMesh. 그래픽 단계: js/stage.js GRADE, backdrop(), 층 LAND(js/world.js)

## 2026-12-29 저녁: 모자와 옷
- body.py(고양이 체형 셋의 겉면, 미터) ← ../wear_dump.py 가 ref2/body_*.json 을 만듦 · wears.py(모자 12, 안경 2×머리 3, 목도리, 망토, 배낭, 날개, 풍선) → fine_hat, fine_wear
- 입혀 보기: ../wear_shot.py(정지), ../wear_move.py(움직임), ../wear_sheet.py(한 장으로). 상점 그림: ../icons7.py
- 게임 쪽: js/dress.js(outfit, wearMesh, live), 모자 자리는 js/goods.js 의 on/fold/sand

## 2026-12-29 밤 ~ 12-30 새벽: 받은 그림 모두 게임에 넣음
### 캐릭터 (sculpt.py: 거리 함수로 빚고 점에 색)
- 차례: *_ref.py 로 그림에서 윤곽을 땀 → 그 선대로 *.py 에서 부피를 빚음 → ../*_over.py 로 그림 위에 겹쳐 어긋난 만큼 고침 → ../*_shot.py 로 표정과 움직임을 찍어 봄
- hen(닭) king(대왕 갈매기) dog(불독) chick(끼룩이) bear(곰) cloud(먹구름). 눈은 얼굴에 눈구멍을 파고 그 안에 넣음
- 색 경계가 톱니처럼 보이면 split(세모를 경계에서 자름)·crisp, 좁은 자리만 촘촘히 할 때는 dense. ±180도 경계에서 split 하면 끝없이 늘어나므로 각도는 sin 으로 자름
### 물건 (kit.py: 부품마다 따로, 색은 텍스처)
- gear5 창고 · gear6 집 넷 · gear7 시장 · gear8 동굴 · gear9 얼굴 바위의 문 · gear10 책방 · gear11 밤의 다리 · gear12 시계탑·일기장·제단·왕좌 · gear13 먹을 것과 물건 · gear14 동물 · gear15 물고기 20과 꽃 12 · gear16 맷돌에서 나오는 것 묶음 · gear17 맷돌·왕관·빗·병 · gear18 해변 · gear19, gear19w 곳에 놓이는 작은 물건과 새 낱말 물건 · nature 나무·덤불·꽃·돌
### 땅 (../place.py + ../make_*.py)
- 그림대로 길과 풀밭, 벼랑, 물을 놓고 fine_<곳>.json/webp(윗면 텍스처)를 구움. 심는 것은 <곳>.json 의 plant (이름은 fine_tree 의 것)
### 묶음을 불러오는 때 (../../co/js/world.js)
- 늘: fine_sign(맷돌·팻말), fine_prop · 곳마다: lands.js 의 fine 목록 · 놀이가 열린 뒤 천천히: fine_thing, fine_word(그 전에 꺼낸 것은 W.late 에 적어 두었다가 채움)
- 옛 모양은 갈매기 떼 부품 여섯(data/base.json)만 남음. have, new, more, two, kit3, play 는 올리지 않음
### 가벼운 모양 (../lod/lod.mjs)
- 모양마다 세모 차례를 하나 더(l) 넣음. 점은 함께 쓰므로 모양이 바뀌면 다시 돌려야 함: node lod.mjs fine_tree (이름 없이 돌리면 l 이 없는 것만). 묶음을 다시 구우면 l 이 사라지므로 pack3.py 가 올리기 전에 스스로 돌림
- 그림자는 늘 가벼운 모양(js/stage.js 의 S.render), 나무·덤불·바위는 그래픽 '아주 높음'만 본디 모양(js/world.js 의 detail)

## 2026-12-30: 캠핑장의 새 섬과 놀이, 새 옷·가구·물고기·꽃
### 물건
- gear20 황금 왕좌 · gear21 가장 큰 물고기 판 · gear22 솔방울 볼링 · gear23 마시멜로 굽기 · gear24 보물섬(→ fine_dig) · gear26 물고기 12와 꽃 12(→ fine_fish2) · gear27 새 옷 16(→ fine_hat2, fine_wear2) · gear28 랜턴·깔개·의자, gear29 침대, gear30 꾸미기 8과 새 가구 굽기(→ fine_gear2~4) · gear31 별섬(→ fine_star) · gear32 도감 선물 넷(→ fine_gift) · steps 발자국의 상점 그림
- 묶음마다 `python3 gearNN.py all`, 캠핑장 놀이 물건은 `python3 play_all.py`(→ fine_play). 이름을 주면 fine_test 에 구움 → `python3 ../gearshot.py fine_test 이름 나갈.jpg '{"yaw":-35,"pit":24}'`(각도는 도)
- 상점·도감의 그림: `python3 ../iconf.py 묶음 '[["g-이름","모양",yaw,pit]]' 220`(각도는 라디안) → co/img/g-이름.webp
- 묶은 뒤 `node ../lod/slim.mjs 묶음` 으로 쓸데없는 세모를 덜어 냄
### 섬
- ../make_islets.py: 볼링·보물·별 섬(islets.json, fine_islets). 이야기를 3·6·9·12개 끝낼 때 놀이가 하나씩 열림(js/isles.js 의 PLAN, PACK)
### 움직이는 가구 (js/fun.js)
- 부품을 따로 구워(gear.js 의 part) TICK 에서 돌림: 오르골, 팝콘, 기차, 지구본, 분수, 그네, 피아노, 별밤 램프(sky: 켜짐은 fact 'sky.자리')
### 새 문제를 넣었으면
- `node ../bank_chk.mjs all`: 국어·수학 놀이 문제의 빈칸, 답, 글자, 보기, 깊은 곳 목록을 살핌
