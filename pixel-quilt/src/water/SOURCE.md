# 바다 부품 출처

- 원본: **BuldiDev, "Water for Godot 4.7"** (고도 엔진용 바다 셰이더·스크립트)
  - 저장소: https://github.com/BuldiDev/buldidev-godot-kit
  - 라이선스: **CC BY 4.0** (원문은 이 폴더의 `LICENSE`)
  - 받은 날짜: 2026-12-20 (사용자가 받은 `godot-water-water.zip`)
- 크레딧 문구(게임 크레딧·시험 화면에 그대로): `바다: BuldiDev "Water for Godot" (CC BY 4.0)을 옮겨 고침`

## 옮긴 파일

| 원본 | 여기 | 내용 |
| --- | --- | --- |
| `water.gdshader` | `ocean-shader.js` | 파도(Gerstner)·잔잔한 구역·얕은/깊은 색(단계 색)·물가 색 띠·물마루/물가/접촉/흩뿌린 거품·물결 자국·물마루 빛·반짝임·하늘 반사·바닥 비침 |
| `water.gd` | `ocean.js` `createOcean` | 파도 묶음(잔잔·보통·거침), 파도 값 넘기기, 높이 묻기(`getHeight`), 잔잔한 구역, 물결 자국 모으기 |
| `calm_zone/calm_zone.gd` | `ocean.js` `addCalm` | 타원 잔잔한 구역 |
| `water_trail.gd` | `ocean.js` `WaterTrail` | 물결 자국 |
| `demo/floater.gd` | `ocean.js` `floatOn` | 물에 뜨는 물체(높이·기울기 따라가기) |
| `water_splash.gd`, `water_splash_sheet.gdshader`, `water_splash_drops.gdshader` | `splash.js` | 물보라(왕관·거품 고리·물방울·물기둥), 물속으로 빠르게 들어가면 저절로 |

## 고친 것

- 고도의 카메라를 따라다니는 둥근 고리 그물(LOD)은 빼고, 정해진 넓이의 평평한 그물 하나(`size`, `step`).
- 길이 배율 `scale`을 넣음: 원본은 m 단위 바다(배 몇 m), 우리 게임은 고양이 0.4m 세계라 1/8쯤으로 줄여 씀. 파장·높이·거품 무늬 크기·거리 값이 함께 줄어듦. 파도 빠르기는 √scale 을 곱해 원본을 멀리서 본 것과 같은 느낌으로(그냥 줄이면 작은 파도라 물살이 빨라 보임).
- 고도의 빛 계산 대신 셰이더 안에서 직접: 둘레 빛(하늘/땅) + 햇빛 + 툰 반짝임(원본 `specular_toon` 흉내). 값은 `OCEAN_DEFAULTS`의 `sunDir`·`sunColor`·`ambSky`·`ambGround`.
- 화면·깊이 텍스처: 물을 뺀 장면을 먼저 그림(색 + 깊이)으로 그려 두고 물이 읽음(`ocean.render`). 장면이 두 번 그려짐.
- 파도가 멀리서 사라지는 기준점을 카메라 대신 따로 넘김(`update(dt, camera, eye)`): 평행 카메라는 멀리 떠 있어서.
- 휴대폰 셰이더 자리 한도 때문에 개수를 줄임: 잔잔한 구역 64 → 8, 물결 자국 점 128 → 64, 자국 16 → 8.
- 무늬 그림(잔잔물결 노멀·거품 칸 무늬)은 고도 FastNoiseLite 대신 같은 성격의 잡음을 자바스크립트로 만듦.
- 물방울은 고도 GPU 입자 대신 InstancedMesh + 자바스크립트 계산.
- **아직 안 옮긴 것**: 물속에서 올려다본 면·물속 연출(`underwater/`), 배 안쪽 물 가리기(hull), 물마루 거품 남기기(`crest_foam_memory.gdshader`, `add_foam`), 배 앞머리 물살(bow wave)·계속 튀는 물방울.

## 2026-12-21 더한 것 (원본에 없음, 우리 코드)
- 물길 띠 그물 `riverGeometry`, `createOcean({ geometry })`
- 흐르는 물 무늬 `flow` 옵션과 셰이더 `OCEAN_FLOW` 갈래(`flowPattern`): 긴 줄기 + 빗살. 우리가 새로 짠 계산
- 화면을 나눠 그리기 `render(…, rect)`·`uRect`
- 칠한 듯한 흐름 무늬 `flow.style = 'paint'`·셰이더 `OCEAN_FLOW_PAINT` 갈래(`flowPaint`·`flowRamp`): 공개 강좌 영상(lotthus_art 'Stylized Waterfall')이 보여 주는 순서(길게 늘인 얼룩 두 장 → 밀어 일그러뜨려 곱함 → 뚝 끊은 얼룩 → 물가·급류 밝게 → 색 단계)를 따라 우리 코드로 짬. 남의 파일·그림은 쓰지 않음
- 폭포 무늬 `flow.style = 'fall'`(`OCEAN_FLOW_FALL`): bling.dev "Stylized Waterfall in Ghibli Style"(https://blingdev.gumroad.com/l/woiwgh, 라이선스 표시 없음) 폭포 재질의 계산을 수치를 조금 바꿔 물길에 씀. 2026-12-21 사용자 결정. 크레딧을 넣을 것
- 층으로 쌓는 폭포(`layerfall.js`, 2026-12-21, 2판): 폭포 효과를 층으로 나눠 보여 주는 영상(vfx_therapy 소개, 원본 제작 jangafx)을 보고 단계마다 모습을 맞춰 새로 짬. 영상에는 층의 이름과 결과 모습만 나오고, 우리 코드의 잡음·수식·색 값은 모두 우리가 계산으로 만든 것(영상의 장면은 저장소에 두지 않음). 게임 크레딧에 `층 순서: jangafx 폭포 분해 영상` 한 줄을 넣는다.

## 2026-12-24 더한 것 (원본에 없음, 우리 코드. 쓰는 곳에서만 켜지고, 안 켜면 셰이더에 들어가지 않음)
- `marks` + `setMarks`(`OCEAN_MARKS`): 물결 위에 붙는 물거품 고리와 그늘
- `ridges` + `setRidges`·`ridgeHeight`(`OCEAN_RIDGE`): 바다 겉면이 길게 솟아 앞으로 말리며 밀려오는 물마루
- `finish`: 다 칠한 색을 마지막에 손보는 계산을 끼워 넣음(평행 카메라의 수평선 `clay-look.js` `horizonFinish`)
- `under`: 물을 뺀 그림에서 바닥 없는 곳의 색과 그때만 숨길 것
- `contactFlat`: 물에 살짝 잠긴 평평한 면에서 접촉 거품을 줄이는 몫(기본 1 = 원본 그대로)
