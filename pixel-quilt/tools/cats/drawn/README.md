# 그림 얼굴(3D | 그림 단추의 "그림")을 만든 코드

게임에 들어가는 것은 `public/figure/cats/<이름>-pic.glb`(얼굴 없는 몸 + 얼굴 앞의 투명한 판)와 `drawn.bin`(표정 일곱 가지의 선과 시간표). 그리는 쪽은 `src/half/drawn.js`.

| 파일 | 하는 일 |
| --- | --- |
| `joy` `sad` `flu2`(당황) `pain`(고통) `sur`(놀람) | 사용자가 그린 표정 그림에서 뽑은 선(`d.pkl`)과 움직임(`pose.py`·`anim.py`). 처음과 끝은 늘 평소 얼굴(ㅅ 입) |
| `poses0.py`, `gs.py` | 노려봄·능청(같은 화풍으로 Claude 가 그린 것) |
| `dump.py <joy\|sad\|flu2\|pain\|sur\|gs:glare\|gs:smug>` | 프레임마다 선을 `/tmp/dr_*.npz` 로 |
| `pack.py` | `/tmp/dr_*.npz` 일곱 개 → `drawn.bin` |
| `plain.py <이름 …>` | `cat_<이름>_rig.blend`(저장소에 없음, 사용자가 가짐) → `<이름>-pic.glb` |
| `whisk.py`, `tuxskin.py` | 까망이 수염 떼기, 턱시도 털 그림의 얼굴 자리 지우기 |

- 눈동자 색·눈 자리·선 굵기는 여기가 아니라 `src/half/drawn.js` 의 `LOOK` 에서 고침(다시 만들 것 없음).
- 코드 안의 폴더 이름은 만든 곳 그대로(`/home/claude/work/…`)이므로 다시 돌릴 때 맞춰 고칠 것.
- 빠르게 떨리는 움직임을 넣지 않는다(사용자: 오류난 것 같다).
