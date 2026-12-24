# 생선가게 주인 고양이 (어부)

원본은 `art/creatures/fish-boss.blend` 하나다. 모델, 뼈대, 동작 다섯 가지, 색 그림이 모두 들어 있다.

## 블렌더에서 고친 뒤 게임에 넣기

```
python3 export.py                # art/creatures/fish-boss.blend → public/props/boss.glb + boss.jpg
python3 export.py 고친파일.blend   # 다른 파일을 넣을 때
```

- 뼈 이름과 동작 이름(대기, 넣음 (화면 오른쪽 기계) …)은 그대로 둔다.
- 렌더를 끈 물체(손질대 참고 상자)는 게임에 안 들어간다. 색 그림은 가장 큰 한 장만 쓴다.
- 필요한 것: Python `bpy`·`numpy`·`opencv`, Node(`pixel-quilt` 에서 `npm i`).

## 동작 바꾸기

`anim.py` 의 `idle`·`good`·`bad` 값을 고치고:

```
python3 sheet.py ../../../../art/creatures/fish-boss.blend bad_l "0.4,0.6,0.8" /tmp/look.png 0,24   # 몇 순간만 그려 보기
python3 motion.py ../../../../art/creatures/fish-boss.blend ../../../../art/creatures/fish-boss.blend
python3 export.py
```

블렌더에서 손으로 고친 동작은 `motion.py` 를 돌리면 다시 덮인다.
손질대를 때리는 순간은 `anim.py` 의 `H`(0.6초)와 `src/boss.js` 의 `BOSS_HIT` 가 같아야 한다.

## 처음부터 다시 만들기

`make/build.sh`. 사용자가 다듬은 마눌고양이 파일 두 개가 있어야 하고(저장소에 없음), 끝나면 `fish-boss.blend` 를 덮어쓴다. 사용자가 그 파일을 고친 뒤에는 돌리지 않는다.
