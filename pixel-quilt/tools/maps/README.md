# 미니게임 맵 빚기 (2026-12-19 첫 판)

"둥글고 매끈한" 미니게임 맵을 Blender 스크립트로 만든다. 기본 도형(상자·원기둥·공)을 그대로 쓰지 않는다.

| 파일 | 하는 일 |
| --- | --- |
| `clay.py` | 모양 도구. 윤곽 올리기 `solid`(절벽·덮개·풀·땅), 베개 돌 `pillow`, 둥근 각진 바위 `rock_poly`, 관 `tube`(통나무·줄기·밧줄), 천 `shell`(텐트·잎), 구석 그늘 `bake_ao` |
| `make_camp.py` | 군고구마 캠프 장면. 배치와 색은 파일 위쪽 `PAL`·`YARD`·`ISLAND`·`CLIFFS`·`TENTS` |
| `shot.py` | 보는 화면(`map-look.html`)을 그림으로 찍기 |

## 쓰는 법

```
pip install bpy==5.3.0 numpy shapely triangle scipy opencv-python playwright
python3 make_camp.py                 # 12초쯤. ONLY=terrain 이면 땅·절벽만, SEED=숫자 로 다른 모양
cd ../.. && npx vite --port 5413     # 보는 화면: http://localhost:5413/map-look.html
python3 tools/maps/shot.py /tmp/a.png "view=game"          # 게임 화면
python3 tools/maps/shot.py /tmp/b.png "view=wide"          # 멀리서
python3 tools/maps/shot.py /tmp/c.png "view=game&w=3&cx=-2&cy=0.2" 1000 620 1.5    # 가까이(가로 3m, 보는 곳)
```

만들어지는 것: `art/minigame-models/potato-camp-draft.blend`(물체가 종류별로 나뉜 파일, Blender에서 다듬을 수 있음), `public/maps/potato-camp.glb`(게임용)·`.json`·`-ao.png`·`-shore.png`.

## 약속

- 좌표: X 오른쪽 · Y 뒤(카메라에서 멀어짐) · Z 위, 단위 m, 원점 = 마당 한가운데. 고양이 키 0.4m.
- 색은 화면 색(`#RRGGBB`)으로 적고 `lin()`으로 바꿔 쓴다. 점 색 × 면 색 = 모서리 색 `Col`, 알파 = 둘레 가림(1 = 트임).
- 물체에 `kind`를 적는다(`rock`·`cap`·`ground`·`grass`·`stone`·`cloth`·`wood`·`leaf`·`flame`). 내보낼 때 종류별로 합쳐 `K_<종류>`가 되고, 화면(`src/clay-look.js`)이 종류에 따라 재질을 고른다.
- 같은 `SEED`면 늘 같은 모양이 나온다.
- 모닥불은 사용자 모델(`art/minigame-models/campfire-user-2026-12-19.blend`)을 절반 크기로 가져온다. 불꽃의 움직임은 화면 코드가 만든다.
