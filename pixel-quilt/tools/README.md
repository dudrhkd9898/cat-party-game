# 고양이 동작 데이터 만들기

`public/figure/cat-moves.glb`는 **Quaternius Universal Animation Library 1·2의 무료판(Standard, CC0 1.0)**에서
고양이에게 필요한 동작 34개만 골라, 사람 몸(메시)과 손가락 동작을 빼고 뼈대와 동작만 담은 파일이다.
Patch starter man(Patchwork Quilt 원본 인형)도 같은 뼈대라서, 원본처럼 "보이지 않는 뼈대 + 천 부품"으로 인형을 만든다.

- 원본: https://quaternius.com/packs/universalanimationlibrary.html , https://quaternius.com/packs/universalanimationlibrary2.html
  (itch.io / OpenGameArt에서도 받을 수 있다. 동작 미리보기: https://quaternius.com/animviewer.html)
- 라이선스: CC0 1.0 (출처 표시 의무 없음, 상업 사용 가능). 크레딧에는 "Animations by Quaternius"를 넣는다. 원본 안내문은 `ual-src/License.txt`.
- 받은 날: 2026-12-01. 작업 환경에서 quaternius.com에 바로 접속이 안 돼, 같은 파일(UAL1_Standard.glb, UAL2_Standard.glb)을
  공개 GitHub 저장소 dramaclaw/dramaclaw(`frontend/public/viewer-kit/quaternius/`)에서 받았다. 공식 사이트에서 받은 파일로 바꿔 넣어도 된다.
  - UAL1_Standard.glb sha256 d867292451e432b735e2a910c2db6640fbea97b205d85a2e8ffed26da87972cf
  - UAL2_Standard.glb sha256 9a0ffda4931f934f13fb584002c51673723b03f9655a581167e7e5dae744f086
- **매달려 버티기, 벽 타기 같은 동작은 유료판(Pro/Source, 역시 CC0)에만 있다.** 지금 매달리기는 코드로 팔을 들어 올려 만든다(`src/biped-demo.js`의 `reachUp`).

## 다시 만들기

1. 위 두 파일을 `tools/ual-src/`에 넣는다(용량이 커서 저장소에는 넣지 않음).
2. `pixel-quilt` 폴더에서 `npm i` 후 `node tools/pick-clips.mjs`.
3. 고를 동작은 `pick-clips.mjs` 맨 위 `PICK` 목록에서 바꾼다.

## 들어 있는 동작과 쓰임

| 쓰임 | 동작 |
| --- | --- |
| 서 있기, 기다리기 | Idle_Loop, Idle_FoldArms_Loop, Idle_No_Loop, Crouch_Idle_Loop, Sitting_Idle_Loop |
| 걷기, 달리기 | Walk_Loop, Jog_Fwd_Loop, Sprint_Loop |
| 점프 | Jump_Start, Jump_Loop, Jump_Land, NinjaJump_Start, NinjaJump_Idle_Loop, NinjaJump_Land, Roll |
| 오르기 | ClimbUp_1m_RM (몸 이동은 발판 높이에 맞춰 늘이고 줄임) |
| 매달리기 | Swim_Idle_Loop(다리 버둥) + 코드로 팔 들기 |
| 냥펀치 | Punch_Jab, Punch_Cross, Melee_Hook, Zombie_Scratch(할퀴기) |
| 맞기, 추락 | Hit_Chest, Hit_Head, Hit_Knockback(_RM), Death01(철퍼덕), LayToIdle(일어나기) |
| 줄다리기 | Push_Loop |
| 기쁨, 아이템 | Dance_Loop, Yes, Consume, OverhandThrow, PickUp_Table, Interact |
