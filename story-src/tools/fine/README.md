# 또렷하게 빚는 방법 (2026-12-29, 섬지기 망토 견본)
1. 그림의 앞·옆·뒤에서 선을 재어 cape.py 의 곡선(u: 0 뒤, ±1 배지)으로 옮김 → /tmp/look1.py 식으로 그림에 겹쳐 확인
2. fit.py push: 몸(ref2/cat_dump.json)이 뚫는 곳만 밀어냄 → push.npy, hood.npy
3. build.py: 부품별 격자 → co/data/fine_guard.json (GuardCape, GuardBadge) / paint.py: 텍스처 → co/img/fine_guard.webp
4. co/js/fine.js: loadFine(name), 재질 cloth·metal·wood·glass
게임에 넣을 때: actors.js dressGuard 에서 Cape 대신 두 모양을 spine_03 에 붙임(tools/fine.html 의 add 참고), 지팡이 자리 st.position (-.45, 0, .235) (actors.staff.js)
아직 게임에는 안 넣음 (사용자 확인 대기)

## 2026-12-29 오후: 게임에 넣음
- 가구·텐트·상점: kit.py(도구) · gear1.py(랜턴) · gear2.py(깔개, 침대) · gear3.py(소품) · tents.py(텐트, 방, 상점). 다시 빚기: python3 camp_all.py [gear] [camp] → icons8.py(상점 그림) 
- 하나만 볼 때: ../gearshot.py fine_gear 이름,이름 나갈파일.jpg '{"yaw":-35,"pit":24}'
- 게임 쪽: js/fine.js mixMat(재질 번호 kind), js/tent.js fineReady/fineMesh. 그래픽 단계: js/stage.js GRADE, backdrop(), 층 LAND(js/world.js)

## 2026-12-29 저녁: 모자와 옷
- body.py(고양이 체형 셋의 겉면, 미터) ← ../wear_dump.py 가 ref2/body_*.json 을 만듦 · wears.py(모자 12, 안경 2×머리 3, 목도리, 망토, 배낭, 날개, 풍선) → fine_hat, fine_wear
- 입혀 보기: ../wear_shot.py(정지), ../wear_move.py(움직임), ../wear_sheet.py(한 장으로). 상점 그림: ../icons7.py
- 게임 쪽: js/dress.js(outfit, wearMesh, live), 모자 자리는 js/goods.js 의 on/fold/sand
