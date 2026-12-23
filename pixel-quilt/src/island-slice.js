// 냥봉섬 · 벽 한 구간 시험 화면 (2026-12-10)
// 전체를 만들기 전에 한 구간을 게임 화면 방식(픽셀 스프라이트)으로 끝까지 뽑아 보는 화면.
//   지형: tools/island/export_slice.py 가 art/island/groove_fold_v8.blend 에서 내보낸 public/island/island-slice.glb (섬 모양은 그대로)
//   색: src/island-look.js (영상 방식) · 선·픽셀 맞춤: src/sprite-look.js
// 거리(구도)와 픽셀 굵기를 따로 고른다(2026-12-10 사용자: 우리가 보는 거리에 맞는 픽셀 크기를 찾고 싶다).
//   기준 화면 = TV 세로 360줄(가로 640칸), 거리 10m → 1m = 64칸 (2026-12-10 사용자: 기준을 360으로, Never's End 기준으로. 그 전에는 162줄).
//   거리 = 16:9 TV 의 가로에 몇 m 가 보이는지.  굵기 = 그 TV 의 세로가 그림 몇 줄인지.
//   → 1m 칸 수 = 줄 수 × 16/9 / 거리.  어느 기기에서나 이 값 그대로 그린다(그림은 1m 에 몇 칸인지에 맞춰 그리는 것이라, 기기마다 달라지면 안 됨).
//   그림 한 칸은 화면 점(기기 픽셀)의 정수 배로만 키우므로(칸이 고르게 보이게), TV 가 아닌 화면에서는 보이는 범위가 TV 보다 조금 좁거나 넓다
//   (예: 긴 쪽 2280점 휴대폰, 360줄 → 한 칸 = 4점, 긴 쪽에 570칸 = 8.9m). 1080p TV 에서는 360줄이 정확히 3배.
//   (처음에는 거꾸로 '보이는 범위를 기기에 맞추고 1m 칸 수가 기기마다 조금씩 달라지게' 했음: 휴대폰에서 360줄이 321줄·1m 57칸으로 나와 그림 규격과 어긋남)
// 주소 옵션: ?shape=round|now(벽 모양: 섞기/모두 평평) &ma=on|off(마 벽의 홈: 매끈한 방식 · 섞기일 때만) &rocks=on|off(바위 덧붙이기) &spot=ma(바위·홈 시험 자리로) &rim=detail|on|off(윗면 바위 테: 세밀하게/기본/끔) &grass=video|before(풀 바탕) &turf=on|off(풀결) &clump=new|old|off(포인트 풀: 가는 잎 군락 + 둥근 잎 하나씩 / 전의 포인트 포기(on 도 같음) / 끔) &lay=zone|dark|light(풀 배치: 구역별/진한 색 판만/옅은 판만) &base=grade|grade2|grade1|lie|baseonly|stand(풀 세우기: 구역별 3차 / 2차 / 1차 / 모두 눕힘 / 바탕풀만 눕힘 / 모두 세움) &gbase=&gdark=&gedge=&glight=&gyellow=(구역별 3차의 밀도 'N분의 1' 의 N) &bgap=&cgap=(모두 눕힘의 간격 배수) &tone=video|bright|before(바위 색) &x=&y=&z=(볼 곳, Blender 좌표) &dist=(TV 가로 m) &lines=(TV 세로 줄 수) &art=0(풀을 임시 그림으로)·&art=폴더(public/island/폴더/ 의 풀 그림으로: 시험용) &ppm=(1m 칸 수 직접)·&px=(한 칸의 CSS 크기: 사진 찍을 때. 이때는 긴 쪽에 거리 m 가 다 보이게 그림) &mode=video|plain &crev=on|off &line=paint|none|all &tag=on|off &ui=0 &debug=1|2|3 &stonecrev=(다시 빚은 돌의 틈 그늘 시작 값)
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { createSpriteLook } from './sprite-look.js';
import { createIslandLook, prepareTerrainGeometry, splitTerrain } from './island-look.js';
import { buildTurf, grassMask, loadTurfArt, CLUMP, COLONY, POINT, clumpClear, apartFrom } from './island-turf.js';
import { buildTufts } from './island-tufts.js';
import { loadRockDress, buildRockDress, ROCK_AO } from './island-rocks.js';
import { createCameraFilter } from './camera-filter.js';
import { buildCatwalk, buildBoard, KIT_CATS } from './island-catwalk.js';

const Q = new URLSearchParams(location.search);
// 그리는 방식(2026-12-12 비교용. 사용자: 픽셀 방식을 버려야 하나 → 같은 구간을 매끈한 방식으로 뽑아 나란히 보기): '그리는 방식' 버튼(?look=smooth) = 매끈한 방식.
//   같은 3D·같은 바탕색에 단계로 끊지 않는 부드러운 빛과 그림자, 선·픽셀 맞춤 없이 화면 점마다 그림(가장자리는 4배로 그려 다듬음), 풀은 그림 대신 3D 풀포기(src/island-tufts.js).
//   구도(보이는 범위)는 픽셀 방식과 같고, 버튼으로 그 자리에서 바로 바뀜. 픽셀 방식(기본)의 그림은 한 점도 안 바뀜. '카메라: 원근'(?persp=시야각) = 매끈한 방식에서 원근 카메라
// 카메라 필터(2026-12-13 시험, ?cam=on): 매끈한 방식 그림을 '픽셀 굵기'의 칸 수로 작게 그린 뒤 두 색 띠 + 점 격자 디더를 한 겹 얹음(src/camera-filter.js).
//   띠 색 ?band=sunsky(햇빛·하늘)|dusk(노을빛)|bg(배경 색 따라)|video(영상의 분홍·청록)|off. 3D 풀포기에는 띠를 넣지 않음(?tuftband=1 = 넣음, 비교용). 카메라는 칸 단위로만 움직임(평행 카메라일 때)
const GLB = window.ISLAND_GLB || './island/island-slice.glb';
const META = window.ISLAND_META || './island/island-slice.json';
const GLB_ROUND = window.ISLAND_GLB_ROUND || './island/island-slice-round.glb';   // 비교용: 덩어리 몇 개를 둥글게 다시 빚은 지형(tools/island/round_test_v1.py)
const GLB_MA = window.ISLAND_GLB_MA || './island/island-slice-ma.glb';   // 시험(2026-12-12): 섞은 지형 + 모퉁이 높은 절벽 '마'의 벽에도 홈·덩어리(tools/island/groove_fold_v8.py 의 구간 ma → round_test_v3.blend). 매끈한 방식에서만 씀
const GLB_ORIG = window.ISLAND_GLB_ORIG || './island/island-slice-orig.glb';   // 시험(2026-12-13 사용자: 암벽 바꾸기 전 지형에 텍스처를 넣어서 Peak 처럼): 홈을 넣기 전 지형(art/island/surface_v1.blend = beach_v1 + 표면 규칙). 매끈한 방식에서만
const TEX = window.ISLAND_TEX || './island/tex/';            // 지형 텍스처(tools/island/make_tex.py 가 코드로 그린 임시 그림. 진짜 텍스처를 받으면 같은 이름으로 바꿔 넣음)
const TEX_M = [2, 2, 2, 2];                                  // 그림 한 장(1024칸)이 덮는 m: 바위, 풀, 흙, 모래 → 알갱이 크기 1.3cm · 1cm · 2cm · 0.6cm 쯤
const DEF_LINES = 360;                                      // 기본 굵기 = 기준 화면: TV 세로 360줄(2026-12-10 사용자: 기준을 360으로. Never's End 와 같은 화면 높이. 그 전에는 162줄)
const LINES = [480, 360, 288, 240, 200, 160, 135];         // 고를 수 있는 굵기: TV 세로 줄 수
const B = (x, y, z) => new THREE.Vector3(x, z, -y);        // Blender 좌표(x 오른쪽, y 안쪽, z 위) → 화면 좌표
const num = (k, d) => (Q.get(k) === null || Number.isNaN(Number(Q.get(k))) ? d : Number(Q.get(k)));
const LIE_GAP = { lie: [num('bgap', 2), num('cgap', 3)], baseonly: [num('bgap', 2), 0] };   // 앞 단계 비교용. 눕힌 풀의 심는 간격 = 세웠을 때의 이 배(밀도 = 1/이 값²: 2 = 4분의 1 · 3 = 9분의 1): [바탕풀, 옅은 판·진한 판(0 = 세움)]
// 구역별 밀도: 값 = 처음 촘촘히 깔던 것의 몇 분의 1 인지(심는 간격은 그 제곱근 배). 바탕풀만 땅에 눕혀 칠하고(풀 면 끝에서 튀어나오는 바탕풀 조각은 그대로 세움), 나머지는 모두 세움.
// 3차 = 지금(2026-12-11 사용자: 누운 풀은 2갈래 풀만 놓을 것, 초록구역 지금의 1.5배, 가장 푸른 구역 지금의 0.8배)
//   v = 눕힌 바탕풀은 바탕풀 그림의 첫 장(2갈래 = V 모양)만. 풀 면 끝에서 튀어나와 세운 바탕풀 조각은 세 장 그대로
const GRADE = { base: num('gbase', 18), dark: num('gdark', 2.5 / 0.8), edge: num('gedge', 3), light: num('glight', 18 / 1.5), yellow: num('gyellow', 36), v: true };
// 2차 = 비교용 '구역별(전)'(2026-12-11 사용자: 초록 구역 밀도 절반, 가장 노란 구역 1/3, 가장 푸른 구역·벽 밑동과 바위 테 둘레 2배, 눕힌 풀 전체적으로 절반)
const GRADE2 = { base: 18, dark: 2.5, edge: 3, light: 18, yellow: 36 };
// 1차 = 비교용(주소로만. 2026-12-11 사용자: 바탕풀 9분의1 통일, 가장 푸른 구역 5분의 1, 벽 밑동·바위 테 둘레 6분의 1, 초록 구역 9분의 1, 가장 노란 구역 12분의 1)
const GRADE1 = { base: 9, dark: 5, edge: 6, light: 9, yellow: 12 };

const state = {
  look: Q.get('look') === 'pixel' ? 'pixel' : 'smooth',      // 그리는 방식: smooth = 매끈한 방식(2026-12-12 사용자: 매끈하게 하자 → 기본) · pixel = 픽셀 방식(그 전 기준. 그림은 그대로 둠)
  rocks: Q.get('rocks') || 'on',                               // 벽에 바위 덧붙이기 시험(매끈한 방식에서만. 2026-12-12: 첫 선반의 모퉁이 높은 절벽 '마' 한 곳)
  ground: Q.get('ground') || 'groove',                         // 지형(매끈한 방식): groove = 홈·덩어리를 넣은 지형(지금까지) · tex = 원래 지형 + 텍스처(2026-12-13 시험)
  strata: Q.get('strata') || 'on',                             // 지층 줄(원래 지형 + 텍스처): 바위 옆면에 가로 줄(파스텔 구름 섬 영상에서 잰 것)
  rockpaint: Q.get('rockpaint') || 'on',                       // 바위 채색(원래 지형 + 텍스처): on = 채색 규칙(판마다 밝기·모서리 밝은 테·번지는 얼룩), off = 알갱이만(전)
  blend: Q.get('blend') || 'smooth',                           // 경계선(원래 지형 + 텍스처): smooth = 부드러운 선(벽 곡선을 따라), angular = 각지게(벽이 끝나는 모서리까지), on = 물결(전: 경계선을 흔들고 알갱이를 따라 번지게), off = 처음(삼각형 모서리 그대로, 풀 구역 경계도 섞지 않음)
  ma: Q.get('ma') || 'on',                                     // 마 벽의 홈(매끈한 방식 · 벽 모양이 '섞기'일 때): on = 홈·덩어리를 넣은 지형, off = 넣기 전
  persp: Q.get('persp') ? 'on' : 'off',                       // 매끈한 방식의 카메라: off = 평행(픽셀 방식과 같은 구도) · on = 원근(가까운 것이 크게)
  cam: Q.get('cam') === 'on' ? 'on' : 'off',                  // 카메라 필터(매끈한 방식에서만): 저해상도 + 두 색 띠 + 점 격자 디더
  band: Q.get('band') || 'sunsky',                            // 카메라 필터의 띠 색: sunsky = 햇빛·하늘 · dusk = 노을빛 · bg = 배경 색 따라 · video = 영상(분홍·청록) · off
  mode: Q.get('mode') || 'video',     // video = 영상 방식(단계마다 색조가 바뀜) · plain = 밝기만
  crev: Q.get('crev') || 'on',        // 틈 그늘
  line: Q.get('line') || 'paint',     // paint = 틈 선 + 밝은 테 · none · all = 윤곽선도
  dist: num('dist', 3),               // 거리(구도): TV 가로에 보이는 m. 기준 3m(2026-12-10 사용자: 거리 기준을 3m로 해보자 → 360줄에서 1m = 213.3칸). 그 전 기준은 10m, 20 = 해변 클로즈업
  lines: num('lines', DEF_LINES),     // 굵기: TV 세로 줄 수(기준 360)
  tag: Q.get('tag') || 'on',
  shape: Q.get('shape') || 'round',   // 벽 모양: round = 둥근 덩어리와 평평한 덩어리를 섞은 시험, now = 9차 그대로(모두 평평)
  rim: Q.get('rim') || 'detail',      // 윗면 가장자리의 바위 테: on = 덩어리 윗면을 바위색으로·풀과 만나는 선을 둥글게, detail = 거기에 이끼 구역·윗면과 앞면의 이음 음영·홈 그늘까지, off
  grass: Q.get('grass') || 'video',   // 풀 바탕: video = 참고 영상의 풀밭 색으로 구역을 나눠 칠함(나중에 픽셀 풀을 얹을 자리), before = 처음 색
  turf: Q.get('turf') || 'on',        // 풀결: 풀 면 전체를 덮는 세운 풀 그림(beatender 방식, src/island-turf.js). 조각마다 제 자리의 풀 바탕색 → 구역 경계가 풀 모양
  clump: ({ on: 'old' })[Q.get('clump')] || Q.get('clump') || 'new',   // 포인트 풀: new = 가는 잎 그림 군락(turf-colony) + 둥근 잎 그림 하나씩(turf-point)(2026-12-11 사용자: 첫번째 이미지는 뭉쳐서 작은 군락, 두번째는 하나씩) · old = 전의 포인트 포기(turf-clump: 직접 그린 큰 포기를 밝게) · off
  base: Q.get('base') || 'grade',     // 풀 세우기(구역별 배치): grade = 구역별 밀도 3차(GRADE) · grade2 = 2차(GRADE2) · grade1 = 1차(GRADE1, 버튼은 뺌) · lie = 모든 풀을 눕혀 칠함(바탕풀 4분의 1·옅은 판과 진한 판 9분의 1) · baseonly = 바탕풀만 눕힘(버튼은 뺌) · stand = 모두 세움(처음)
  lay: Q.get('lay') || 'zone',        // 풀 배치(2026-12-11 사용자): zone = 구역별(가장 짙은 초록 구역 = 진한 색 판, 그 다음 초록 구역 = 바탕풀 + 옅은 판, 나머지 = 바탕풀) · dark = 진한 색 판만 · light = 옅은 판만(그 전의 비교)
  tone: Q.get('tone') || 'video',     // 바위 색: video = 참고 영상(햇빛 받는 곳 크림·황토, 그늘 회보라), bright = 회보라(첫 시도), before = 처음 색
  cat: Q.get('cat') || 'on',          // 크기 비교용 임시 고양이(키 0.4m)
  board: Q.get('board') || 'off',     // 섬 위 말판(2026-12-17, public/board/board-<길이>-<배치>-<L|R 운과 안전 길 쪽>.json, 원래 지형 + 텍스처에서만)
  kit: Q.get('kit') || 'on',          // 캣워커 발판·쉼터 시안(2026-12-16, 원래 지형 + 텍스처에서만: src/island-catwalk.js)
};
const SM = () => state.look === 'smooth';
const FILT = () => SM() && state.cam === 'on';

let turfs = [], points = [], turfNow = '', maskFn = null, maskNow = '';   // 풀결(세운 풀 그림을 합친 물체들: 구역별이면 바탕풀·옅은 판·진한 판 셋)·포인트 풀(군락·하나씩, 또는 전의 포인트 포기)과 그것을 만들 때의 조건 · 풀을 심을 자리 지도와 그것을 찍을 때의 지형·바위 테
let ppmNow = 32;                                           // 지금 1m 를 몇 칸으로 그리는지(layout 이 정함)
const ppm = () => ppmNow;
const view = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();

const meta = await (await fetch(META)).json();
const look = createIslandLook(meta);
look.uniforms.uIslDebug.value = num('debug', 0);
look.uniforms.uIslStoneCrev.value = num('stonecrev', 0.5);   // 다시 빚은 돌에서 틈 그늘이 시작되는 값(시험용 주소 옵션)
const toSun = B(...meta.toSun).normalize();                // 해가 있는 쪽(Blender 미리보기와 같은 방향: 앞 오른쪽 위)
const DIR = B(0, Math.sin(Math.PI / 3), -Math.cos(Math.PI / 3)).normalize();   // 게임 각도: 30° 내려다봄

// ---------- 해와 그림자 ----------
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const sR = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), toSun).normalize(), sU = new THREE.Vector3().crossVectors(toSun, sR).normalize();
/** 그림자 지도를 지금 보이는 곳에 맞춤(지도 칸에 맞춰 자리 잡아서 움직일 때 그림자 가장자리가 떨리지 않게) */
function fitShadow(center, viewW, viewH) {
  const half = Math.max(viewW, viewH * 2) / 2 + 4, cam = sun.shadow.camera;
  if (cam.right !== half) { cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half; cam.near = 1; cam.far = 130; cam.updateProjectionMatrix(); }
  const texel = 2 * half / sun.shadow.mapSize.x;
  const a = Math.round(center.dot(sR) / texel) * texel, b = Math.round(center.dot(sU) / texel) * texel, c = center.dot(toSun);
  sun.target.position.set(0, 0, 0).addScaledVector(sR, a).addScaledVector(sU, b).addScaledVector(toSun, c);
  sun.position.copy(sun.target.position).addScaledVector(toSun, 60);
  sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
}

// ---------- 지형 ----------
const gltf = await loadGLB(GLB);
const src = gltf.scene.getObjectByName('Island');
const parts = splitTerrain(src.geometry, meta.P.STEEP, [num('crease', 26), num('creaseg', 40)]), terrainMat = look.terrainMaterial();
const terrain = new THREE.Group(); terrain.name = 'Terrain';
terrain.userData.spriteId = 500;        // 바위 면과 땅 면은 같은 물체(둘 사이에 외곽선 없음)
terrain.userData.noLine = true;         // 지형에는 외곽선 없음
const rock = new THREE.Mesh(parts.rock, terrainMat), ground = new THREE.Mesh(parts.ground, terrainMat);
rock.userData.paint = 'rock';           // 손그림 선은 바위 면에만(오목한 틈 = 어두운 1픽셀 선, 해를 받는 볼록 모서리 = 밝은 1픽셀 선)
for (const o of [rock, ground]) { o.castShadow = o.receiveShadow = true; o.renderOrder = -2; terrain.add(o); }   // 지형을 가장 먼저 그림: 눕힌 바탕풀(깊이를 안 쓰는 땅 그림, renderOrder -1)을 그 위에 칠하고, 나머지는 그 뒤에
const terrainS = smoothTerrain(src.geometry, 'TerrainSmooth');
src.parent.remove(src); src.geometry.dispose();
gltf.scene.add(terrain, terrainS);
/** 매끈한 방식의 지형(2026-12-12 사용자: 꺾이는 부분에 색이 어색하게 들어감 → 추천대로 1·2번): 모양은 픽셀 방식과 같은 점 그대로.
 *  ① 바위인지 땅인지를 면 하나하나의 기울기가 아니라 이어진 덩어리로 미리 정함(island-look.js 의 splitTerrain(…, clean): 꺾이는 곳에서 삼각형마다 색이 뒤섞이지 않게)
 *  ② 바위는 면마다 한 가지 밝기(면 사이를 잇지 않음: 큰 삼각형에 얼룩이 번지지 않게), 땅(풀·모래)은 면 사이를 매끄럽게 이어 계산 */
function smoothTerrain(geo, name, mat = terrainMat, extra = null) {
  const p = splitTerrain(geo, meta.P.STEEP, [num('screase', 0), num('screaseg', 80)], Q.get('clean') === '0' && !extra ? null : { ...extra });
  const grp = new THREE.Group(); grp.name = name; grp.userData.spriteId = 500; grp.userData.noLine = true; grp.userData.stats = p.stats; if (p.lines) { grp.userData.lines = p.lines; grp.userData.linePack = p.linePack; }      // 다듬은 경계선(확인용)·그 자료 그림
  const r = new THREE.Mesh(p.rock, mat), gr = new THREE.Mesh(p.ground, mat);
  for (const o of [r, gr]) { o.castShadow = o.receiveShadow = true; o.renderOrder = -2; grp.add(o); }
  return grp;
}
// 비교용 지형(덩어리 몇 개를 둥글게): 같은 재질, 같은 물체 번호. 버튼으로 둘 중 하나만 보임
let terrain2 = null, terrain2S = null;
const terrainMeshes = [rock, ground];
try {
  const g2 = await loadGLB(GLB_ROUND), s2 = g2.scene.getObjectByName('Island');
  const p2 = splitTerrain(s2.geometry, meta.P.STEEP, [num('crease', 26), num('creaseg', 40)]);
  terrain2 = new THREE.Group(); terrain2.name = 'TerrainRound'; terrain2.userData.spriteId = 500; terrain2.userData.noLine = true;
  const r2 = new THREE.Mesh(p2.rock, terrainMat), gr2 = new THREE.Mesh(p2.ground, terrainMat);
  r2.userData.paint = 'rock';
  for (const o of [r2, gr2]) { o.castShadow = o.receiveShadow = true; o.renderOrder = -2; terrain2.add(o); terrainMeshes.push(o); }
  gltf.scene.add(terrain2);
  terrain2S = smoothTerrain(s2.geometry, 'TerrainRoundSmooth'); gltf.scene.add(terrain2S);
} catch (e) { terrain2 = null; terrain2S = null; console.warn('둥글게 빚은 지형을 못 읽음', e); document.querySelector('[data-shape]')?.closest('.set')?.remove(); }   // 못 읽으면 '벽 모양' 버튼을 치움(지금 모양만 보임)
// 시험용 지형: 섞은 지형에 '마' 벽의 홈·덩어리를 더한 것(매끈한 방식만. 픽셀(전)은 전 모습 그대로 둠). 못 읽으면 그 버튼을 치움
let terrainMaS = null;
try {
  if (!terrain2S) throw new Error('섞은 지형이 없음');
  const g3 = await loadGLB(GLB_MA);
  terrainMaS = smoothTerrain(g3.scene.getObjectByName('Island').geometry, 'TerrainMaSmooth'); gltf.scene.add(terrainMaS);
} catch (e) { terrainMaS = null; console.warn("'마' 벽에 홈을 넣은 지형을 못 읽음", e); document.querySelector('[data-ma]')?.closest('.set')?.remove(); }
// 시험용 지형: 원래 지형(홈을 넣기 전) + 텍스처. 못 읽으면 그 버튼을 치움
let terrainTexS = null;
try {
  const tl = new THREE.TextureLoader(), maxA = renderer.capabilities.getMaxAnisotropy();
  const ld = async (f) => { const t = await tl.loadAsync(TEX + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, maxA); return t; };
  const names = ['rock', 'grass', 'dirt', 'sand'];
  const [c, n] = await Promise.all([Promise.all(names.map((k) => ld(k + '_c.jpg'))), Promise.all(names.map((k) => ld(k + '_n.jpg')))]);
  look.setTerrainTex({ c, n }, TEX_M);
  const g4 = await loadGLB(GLB_ORIG);
  terrainTexS = smoothTerrain(g4.scene.getObjectByName('Island').geometry, 'TerrainTexSmooth', look.texMaterial(), { edge: true, reliefR: num('rr', 0.9), reliefSmooth: num('rs', 10), lines: { view: DIR.toArray() } }); gltf.scene.add(terrainTexS);      // edge = 점마다 바위/땅 경계까지의 거리(경계 섞기용), lines = 다듬은 경계선(카메라 방향에서 잼)
  look.setLineTex(terrainTexS.userData.linePack);
} catch (e) { terrainTexS = null; console.warn('원래 지형 + 텍스처를 못 읽음', e); document.querySelector('[data-ground]')?.closest('.set')?.remove(); }
const TX = () => !!terrainTexS && state.ground === 'tex';
/** 지금 보이는 매끈한 방식의 지형: 원래 지형 + 텍스처를 고르면 그것, 아니면 벽 모양이 '섞기'이고 마 벽의 홈이 켜져 있으면 홈을 넣은 지형 */
function smoothNow() {
  if (TX()) return terrainTexS;
  const round = !!terrain2S && state.shape === 'round';
  return round && terrainMaS && state.ma === 'on' ? terrainMaS : round ? terrain2S : terrainS;
}
for (const [name, color] of [['Waterfall', null], ['FaceHoles', '#3A2C3C'], ['Stone', '#A8949C']]) {
  const o = gltf.scene.getObjectByName(name);
  if (!o) continue;
  o.geometry = prepareTerrainGeometry(o.geometry);
  o.material = color ? look.plainMaterial(color) : look.fallMaterial();      // 물길·폭포는 빛을 받지 않는 물 재질
  o.castShadow = !!color; o.receiveShadow = !!color; o.userData.noLine = true;
}
// 바다: 물가까지 거리 지도로 물거품 줄·얕은 물 띠를 나눔
// 윗면 가장자리의 바위 테 지도(tools/island/rim_map.py). 없으면 버튼을 치우고 테 없이 그림
let rimOk = false, rimDetailOk = false;
try {
  const rimMeta = await (await fetch(window.ISLAND_RIM_META || './island/island-rim.json')).json();
  const loader = new THREE.TextureLoader();
  const map = await loader.loadAsync(window.ISLAND_RIM || './island/' + rimMeta.file);
  let map2 = null;                                          // 둘째 지도(세밀하게 칠할 때 씀). 못 읽으면 '세밀하게' 버튼만 치움
  try { if (rimMeta.file2) map2 = await loader.loadAsync(window.ISLAND_RIM2 || './island/' + rimMeta.file2); } catch (e) { console.warn('바위 테 둘째 지도를 못 읽음', e); }
  rimDetailOk = look.setRim(map, rimMeta, map2); rimOk = true;
  if (!rimDetailOk) { document.querySelector('[data-rim="detail"]')?.remove(); if (state.rim === 'detail') state.rim = 'on'; }
} catch (e) { console.warn('바위 테 지도를 못 읽음', e); document.querySelector('[data-rim]')?.closest('.set')?.remove(); }
const shoreMap = await new THREE.TextureLoader().loadAsync(window.ISLAND_SHORE || './island/' + meta.shore.file);
// 풀 그림 두 판: 진한 색이 들어간 판(기본)·뺀 판. 판마다 깔리는 풀(turf-user)과 포인트 포기(turf-clump). ?art=0 = 깔리는 풀을 임시 그림으로, ?art=폴더 = public/island/폴더/ 의 그림으로(시험용)
const artDir = Q.get('art') && Q.get('art') !== '0' ? './island/' + Q.get('art').replace(/[^\w-]/g, '') + '/' : null;
const loadArtSet = async (base) => ({ turf: Q.get('art') === '0' ? null : await loadTurfArt(artDir || base), clump: await loadTurfArt(base, 'turf-clump') });
const ART = { on: await loadArtSet('./island/'), off: await loadArtSet('./island/turf-light/') };
const baseArt = Q.get('art') === '0' ? null : await loadTurfArt('./island/', 'turf-base');     // 바탕풀(구역별 배치에서 가장 짙은 초록 구역을 뺀 모든 곳에 깖)
const baseV = baseArt && { ...baseArt, tufts: 1 };     // 바탕풀 그림의 첫 장만 = 2갈래(V 모양) 풀(구역별 3차에서 눕혀 칠하는 풀). 심는 간격(plant)은 세 장일 때 그대로 → 자리는 전과 같고 모양만 바뀜
// 포인트 풀(2026-12-11): 가는 잎 그림(제미나이 그림 셋째 장) = 뭉쳐 선 작은 군락, 둥근 잎 그림(둘째 장) = 하나씩. 둘 다 큰 포기 4장 + 작은 싹 4장(tools/island/turf_sheet_shaded.py, 색 단계 = 전의 포인트 포기와 같은 배수)
const colonyArt = Q.get('art') === '0' ? null : await loadTurfArt('./island/', 'turf-colony');
const pointArt = Q.get('art') === '0' ? null : await loadTurfArt('./island/', 'turf-point');
if (!ART.off.turf) { document.querySelector('[data-lay="light"]')?.remove(); if (state.lay === 'light') state.lay = 'dark'; }     // 옅은 판을 못 읽으면 그 버튼을 치움
if (!baseArt || !ART.on.turf || !ART.off.turf) { document.querySelector('[data-lay="zone"]')?.remove(); document.querySelector('[data-base]')?.closest('.set')?.remove(); if (state.lay === 'zone') state.lay = 'dark'; }     // 구역별에 쓸 그림이 모자라면 그 버튼(과 바탕풀 버튼)을 치움
let clumpArt = ART.on.clump;     // 전의 포기 그림이 없으면 그 버튼을 뺌 · 새 포인트 풀 그림이 둘 다 없으면 그 버튼을 뺌 · 다 없으면 줄째로
if (!colonyArt && !pointArt) { document.querySelector('[data-clump="new"]')?.remove(); if (state.clump === 'new') state.clump = 'old'; }
if (!clumpArt) document.querySelector('[data-clump="old"]')?.remove();
if (!clumpArt && !colonyArt && !pointArt) document.querySelector('[data-clump]')?.closest('.set')?.remove();
const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), look.seaMaterial('#8FD1E6', shoreMap, meta.shore));
sea.position.y = meta.shore.seaZ; sea.receiveShadow = true; sea.userData.noLine = true;
scene.add(gltf.scene, sea);

// ---------- 크기 비교용 임시 고양이(키 0.4m, 해변 클로즈업에서 쓰던 덩어리 모양) ----------
const CAT_H = 0.4;
let catSeen = CAT_H;                    // 화면에서 본 고양이 키(m): 카메라가 30° 내려다보므로 선 키와 조금 다름. 첫 고양이의 모양을 화면 위쪽 방향으로 재서 넣음
const CATS = [['#E39446', -5.0, 1.3, 0.5], ['#7F90AD', -3.4, 3.4, -0.4], ['#3A3942', 4.4, 2.0, 2.6], ['#E58FA8', 5.6, 3.1, -0.9]];   // 색, x, y(Blender), 돌린 각: 벽 앞·벽 위에 둘씩
const cats = new THREE.Group(); scene.add(cats);
let catGeo = null;
{
  const prop = gltf.scene.getObjectByName('CatProp');
  if (prop) {
    prop.parent.remove(prop);
    const g = prepareTerrainGeometry(prop.geometry); g.computeBoundingBox();
    catGeo = g;
    const sc = CAT_H / (g.boundingBox.max.y - g.boundingBox.min.y), ray = new THREE.Raycaster();
    for (const [color, x, y, rot] of CATS) {
      ray.set(new THREE.Vector3(x, 60, -y), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObjects([rock, ground])[0];
      if (!hit) continue;
      const c = new THREE.Mesh(g, look.plainMaterial(color));
      c.position.copy(hit.point); c.scale.setScalar(sc); c.rotation.y = rot; c.castShadow = c.receiveShadow = true;
      cats.add(c);
      if (cats.children.length === 1) {
        c.updateMatrixWorld(); const upv = new THREE.Vector3(0, Math.sqrt(3) / 2, -0.5), v = new THREE.Vector3(), P = g.attributes.position; let lo = 1e9, hi = -1e9;
        for (let i = 0; i < P.count; i++) { const u = v.fromBufferAttribute(P, i).applyMatrix4(c.matrixWorld).dot(upv); lo = Math.min(lo, u); hi = Math.max(hi, u); }
        catSeen = hi - lo;
      }
    }
  }
}
// ---------- 캣워커 발판·쉼터 시안(2026-12-16 사용자: 캣워커 사진 → 다듬어지지 않은 낡은 원목 판으로). 원래 지형 + 텍스처의 '마' 벽에 ----------
let kit = null;
if (terrainTexS) {
  try {
    kit = buildCatwalk(look.plainMaterial('#ffffff', { vertexColors: true }), [terrainTexS], { glassMat: new THREE.MeshStandardMaterial({ color: '#c4e2ff', transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }) });
    if (catGeo) {                         // 크기 비교용 고양이를 발판·기둥·쉼터 위에
      catGeo.computeBoundingBox(); const sc = CAT_H / (catGeo.boundingBox.max.y - catGeo.boundingBox.min.y), st = kit.userData.stands;
      for (const [where, color] of KIT_CATS) {
        const p = Array.isArray(where) ? null : st[where]; if (!p && !Array.isArray(where)) continue;
        let q = p;
        if (!q) { const r = new THREE.Raycaster(B(where[0], where[1], 60), new THREE.Vector3(0, -1, 0)); const h = r.intersectObjects([...kit.children, terrainTexS], true)[0]; if (!h) continue; q = h.point; }
        const c = new THREE.Mesh(catGeo, look.plainMaterial(color)); c.position.copy(q); c.position.y -= catGeo.boundingBox.min.y * sc; c.scale.setScalar(sc); c.rotation.y = 0.3; c.castShadow = c.receiveShadow = true;
        kit.add(c);
      }
    }
    scene.add(kit);
  } catch (e) { console.warn('캣워커 시안을 못 만듦', e); kit = null; }
}
// ---------- 섬 위 말판(2026-12-17: tools/board/place_island.py 가 놓은 칸에 캣워커 발판) ----------
let board = null, boardName = '';
const BOARD_CATS = ['#E39446', '#3A3942', '#E8E2D0', '#7F90AD'];
async function ensureBoard() {
  if (!terrainTexS || state.board === 'off' || boardName === state.board) return;
  const name = (boardName = state.board);
  try {
    const d = await (await fetch((window.ISLAND_BOARD_BASE || './board/') + `board-${name}.json`)).json();
    if (name !== state.board) return;
    if (board) scene.remove(board);
    board = buildBoard(look.plainMaterial('#ffffff', { vertexColors: true }), [terrainTexS], d, { paths: Q.get('paths') === '0' ? 0 : 0.035 });
    if (catGeo) {                         // 크기 비교용 고양이 넷: 왼쪽 길 · 오른쪽 길에 둘씩
      catGeo.computeBoundingBox(); const sc = CAT_H / (catGeo.boundingBox.max.y - catGeo.boundingBox.min.y), st = board.userData.stands;
      const pick = d.nodes.filter((n) => n.kind === 'step'), want = [pick.find((n) => n.side === 'L' && n.cost === 1), pick.filter((n) => n.side === 'L')[9], pick.find((n) => n.side === 'R' && n.cost === 3 && n.at === 'wall'), pick.filter((n) => n.side === 'R')[12]];
      want.forEach((n, i) => {
        if (!n || !st[n.id]) return;
        const c = new THREE.Mesh(catGeo, look.plainMaterial(BOARD_CATS[i])); c.position.copy(st[n.id]); c.position.y -= catGeo.boundingBox.min.y * sc; c.scale.setScalar(sc); c.rotation.y = 0.3; c.castShadow = c.receiveShadow = true;
        board.add(c);
      });
    }
    scene.add(board);
  } catch (e) { console.warn('섬 위 말판을 못 만듦', e); board = null; }
  apply();
}
scene.background = new THREE.Color('#8FD1E6');

// ---------- 픽셀 스프라이트 ----------
const sprite = createSpriteLook(renderer, scene, { orthoHeight: 10, lowH: 1e6 });   // lowH 를 아주 크게: 그리는 크기 = 캔버스 크기 그대로(확대는 CSS 로)
sprite.camera.far = 400;
sprite.prepare(scene);
scene.traverse((o) => { if (o.isMesh) o.userData.toonMat = o.userData.feltMat = o.material; });   // 색은 island-look 재질 그대로 씀
sprite.setSun(toSun);
sprite.setPaint({ on: true, edge: num('edge', 34), lit: num('lit', 0.5), gain: num('gain', 1.22), dark: true });
sprite.setInner({ mode: 1 });

// ---------- 보는 곳 ----------
// 매끈한 방식은 픽셀 맞춤 없이 제 카메라로 그림(픽셀 방식의 카메라는 sprite-look 것 그대로)
const camO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400), camP = new THREE.PerspectiveCamera(num('persp', 28) || 28, 1, 0.5, 600);
const cam = () => !SM() ? sprite.camera : state.persp === 'on' ? camP : camO;
const dress = await loadRockDress('./island/');              // 덧붙일 바위 묶음과 자리(없으면 그 버튼을 치움)
if (!dress) for (const k of ['rocks', 'spot']) document.querySelector(`[data-${k}]`)?.closest('.set')?.remove();
let rockMesh = null;
const rockOf = new Map();                                    // 지형마다 놓은 바위(자리는 같고, 땅·벽과 맞닿는 곳의 그늘이 지형마다 다름)
/** 지금 보이는 지형에 맞춘 바위를 고름(처음 볼 때 한 번 만들어 둠) */
function rocksFor(g) {
  if (!dress) return null;
  if (!rockOf.has(g)) { const m = buildRockDress(look, dress, g.children); if (m) scene.add(m); rockOf.set(g, m); }
  for (const o of rockOf.values()) if (o) o.visible = false;
  const m = rockOf.get(g);
  if (m) look.setRockHeight(m.userData.height.tex, m.userData.height.box, ROCK_AO);
  return m;
}
let orthoH = 10, tufts = null, tuftNow = '', lookNow = 'pixel', msaa = null;   // 매끈한 방식: 화면 세로에 보이는 m · 3D 풀포기와 그것을 심을 때의 조건 · 지금 그리는 방식 · 가장자리를 다듬어 그릴 곳
// 카메라 필터: 평행 카메라의 오른쪽·위쪽(게임 각도에서 늘 같음). 해가 화면에서 있는 쪽 = 따뜻한 띠를 넣을 윤곽 쪽
const CR = new THREE.Vector3(1, 0, 0), CU = new THREE.Vector3().crossVectors(CR, DIR).normalize(), snapT = new THREE.Vector3();
const filter = createCameraFilter(renderer, [toSun.dot(CR), toSun.dot(CU)]);
function placeCam() {
  const c = cam();
  let t = target;
  if (FILT() && !c.isPerspectiveCamera) {                     // 카메라 필터: 칸 단위로만 움직임(윤곽 띠·점 무늬가 끌 때마다 떨리지 않게)
    const a = Math.round(target.dot(CR) * ppmNow), b = Math.round(target.dot(CU) * ppmNow);
    t = snapT.copy(CR).multiplyScalar(a / ppmNow).addScaledVector(CU, b / ppmNow).addScaledVector(DIR, target.dot(DIR));
    filter.setCell(a, b);
  }
  c.position.copy(t).addScaledVector(DIR, -(c.isPerspectiveCamera ? orthoH / 2 / Math.tan(c.fov * Math.PI / 360) : 120)); c.lookAt(t); c.updateMatrixWorld();
}
// 매끈한 방식은 4배로 그려 가장자리를 다듬은 뒤 화면으로 옮김(그리는 틀은 픽셀 방식과 같은 것을 씀: 처음부터 다듬는 틀로 만들면 픽셀 방식의 그림이 달라짐)
const blit = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main() { gl_FragColor = texture2D(t, vUv);\n#include <colorspace_fragment>\n}' }));
blit.frustumCulled = false; const blitScene = new THREE.Scene(), blitCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); blitScene.add(blit);
/** 그리는 방식을 바꿈: 빛 계산(재질) · 그림자 · 땅과 고양이의 면 잇기 · 설정 줄 */
function switchLook() {
  const sm = SM(); lookNow = state.look;
  look.setSmooth(sm);
  sun.shadow.mapSize.setScalar(sm ? 4096 : 2048); sun.shadow.radius = sm ? 2.5 : 1;      // 매끈한 방식: 그림자 가장자리를 부드럽게
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  // 고양이: 매끈한 방식에서는 면 사이를 이어 둥글게 보이게. 모양은 그대로, 면 방향 값만 바꿔 끼움(지형은 매끈한 방식의 것을 따로 만들어 둠: smoothTerrain)
  if (catGeo) {
    if (!catGeo.userData.nP) { catGeo.userData.nP = catGeo.getAttribute('normal'); const t = catGeo.clone(); toCreasedNormals(t, 3.2); catGeo.userData.nS = t.getAttribute('normal'); }
    catGeo.setAttribute('normal', sm ? catGeo.userData.nS : catGeo.userData.nP);
  }
  for (const r of document.querySelectorAll('[data-only]')) r.style.display = (r.dataset.only === 'smooth') === sm ? '' : 'none';
  const tl = document.querySelector('[data-turf]')?.closest('.set')?.querySelector('label'); if (tl) tl.textContent = sm ? '풀포기' : '풀결';
  renderer.domElement.style.imageRendering = sm ? 'auto' : '';
}
const target = B(num('x', -3.5), num('y', 3.4), num('z', 2.0));    // 처음 보이는 곳: 직접 만드신 벽 위 풀밭의 고양이와 벽 윗모서리(거리 3m 에 맞춤. 10m 기준일 때는 -4.3, 2.6, 1.6). 섞은 덩어리는 오른쪽으로 끌면 나옴(x 4.85)
const right = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3();
let k = 1, nNow = 1, longDev = 1, bufW = 1, bufH = 1, dirty = true;
const fat = document.getElementById('fat'), info = document.getElementById('info');
function layout() {
  const dpr = window.devicePixelRatio || 1;
  const devW = Math.max(2, Math.round(view.clientWidth * dpr)), devH = Math.max(2, Math.round(view.clientHeight * dpr));
  const photo = Q.get('px') !== null;                         // 사진용: 한 칸의 크기를 직접 정하고, 긴 쪽에 거리 m 가 다 보이게
  longDev = Math.max(devW, devH);
  nNow = photo ? Math.max(1, Math.round(num('px', 1) * dpr)) : Math.max(1, Math.round(longDev * 9 / 16 / state.lines));   // 그림 한 칸의 화면 점 수: 정수 배 가운데 그 줄 수에 가장 가까운 값
  ppmNow = num('ppm', 0) || (photo ? longDev / state.dist / nNow : state.lines * 16 / 9 / state.dist);                  // 1m 칸 수: 기기와 상관없이 줄 수와 거리로만 정함
  look.uniforms.uRimPx.value = 1 / ppmNow;                    // 그림 한 칸이 땅에서 몇 m 인지(바위 테의 틈이 끊기지 않게)
  k = nNow / dpr;                                             // 그림 한 칸의 CSS 크기
  if (FILT()) {                                               // 매끈한 방식 + 카메라 필터: 픽셀 방식과 같은 칸 수로 작게 그린 뒤 칸 그대로 키움(가장자리 다듬기 없음)
    bufW = Math.ceil(devW / nNow); bufH = Math.ceil(devH / nNow); orthoH = bufH / ppmNow;
    renderer.setSize(bufW, bufH, false);
    const c = renderer.domElement, asp = bufW / bufH; c.style.width = bufW * k + 'px'; c.style.height = bufH * k + 'px'; c.style.imageRendering = '';
    filter.resize(bufW, bufH);
    camP.aspect = asp; camP.updateProjectionMatrix();
    camO.top = orthoH / 2; camO.bottom = -orthoH / 2; camO.left = -orthoH * asp / 2; camO.right = orthoH * asp / 2; camO.updateProjectionMatrix();
    plantTufts();
    rockMesh = rocksFor(smoothNow());
    if (rockMesh) rockMesh.visible = state.rocks === 'on' && !TX();
    info.textContent = `카메라 필터 · 1m = ${Math.round(ppmNow)}칸 · 고양이 키 ${Math.round(catSeen * ppmNow)}칸 · ${photo || num('ppm', 0) ? '사진용' : `TV ${state.lines}줄`} · 화면 긴 쪽 ${(longDev / nNow / ppmNow).toFixed(1)}m`;
    dirty = true; return;
  }
  if (SM()) {                                                 // 매끈한 방식: 보이는 범위는 위에서 정한 그대로, 화면 점마다 그림
    bufW = devW; bufH = devH; orthoH = devH / nNow / ppmNow;
    const sc = Math.min(1, 2 / dpr);                          // 화면 점이 아주 촘촘한 휴대폰에서는 CSS 점의 2배까지만 그림(더 그려도 눈에 잘 안 띄고 느려지기만 함)
    const w = Math.round(devW * sc), h = Math.round(devH * sc), asp = devW / devH, c = renderer.domElement;
    renderer.setSize(w, h, false); c.style.width = view.clientWidth + 'px'; c.style.height = view.clientHeight + 'px'; c.style.imageRendering = 'auto';
    if (!msaa || msaa.width !== w || msaa.height !== h) { msaa?.dispose(); msaa = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); msaa.texture.colorSpace = THREE.SRGBColorSpace; blit.material.uniforms.t.value = msaa.texture; }
    camP.aspect = asp; camP.updateProjectionMatrix();
    camO.top = orthoH / 2; camO.bottom = -orthoH / 2; camO.left = -orthoH * asp / 2; camO.right = orthoH * asp / 2; camO.updateProjectionMatrix();
    look.uniforms.uRimPx.value = 1 / (ppmNow * nNow * sc);
    plantTufts();
    rockMesh = rocksFor(smoothNow());
    if (rockMesh) rockMesh.visible = state.rocks === 'on' && !TX();
    info.textContent = `매끈한 방식 · 화면 긴 쪽 ${(longDev / nNow / ppmNow).toFixed(1)}m · 풀포기 ${tufts ? tufts.userData.count : 0}개`;
    dirty = true; return;
  }
  bufW = Math.ceil(devW / nNow); bufH = Math.ceil(devH / nNow);
  renderer.setSize(bufW, bufH, false);
  const c = renderer.domElement; c.style.width = bufW * k + 'px'; c.style.height = bufH * k + 'px';
  sprite.resize();
  sprite.setOrthoHeight(bufH / ppmNow);
  plantTurf();
  info.textContent = `1m = ${Math.round(ppmNow)}칸 · 고양이 키 ${Math.round(catSeen * ppmNow)}칸 · ${photo || num('ppm', 0) ? '사진용' : `TV ${state.lines}줄`} · 화면 긴 쪽 ${(longDev / nNow / ppmNow).toFixed(1)}m`;
  dirty = true;
}
/** 매끈한 방식의 풀: 3D 풀포기(src/island-tufts.js). 보이는 지형·바위 테가 바뀔 때만 다시 심음(화면 칸과 상관없음) */
function plantTufts() {
  const g = smoothNow();
  const key = `${g.name}|${look.uniforms.uRimOn.value}|${look.uniforms.uRimDetail.value}`;
  if (key === tuftNow) return;
  tuftNow = key;
  const mask = grassMask(renderer, look, g);      // 심을 자리 지도: 풀결(픽셀 방식)과 같은 방법으로, 매끈한 방식의 지형에서 찍음
  if (tufts) { scene.remove(tufts); tufts.geometry.dispose(); tufts.material.dispose(); }
  tufts = buildTufts(look, mask, g.children[1]);
  if (tufts) scene.add(tufts);
}
/** 풀결 심기: 보이는 지형·바위 테(풀이 아닌 자리)가 바뀌면 지도부터 다시 찍고, 화면 칸 수(거리·굵기·창 크기)가 바뀌면 그 칸에 맞춰 다시 심음 */
function plantTurf() {
  if (state.turf !== 'on') return;
  const round = !!terrain2 && state.shape === 'round', g = round ? terrain2 : terrain;
  const lay = state.lay === 'light' && ART.off.turf ? 'light' : state.lay === 'zone' && baseArt && ART.on.turf && ART.off.turf ? 'zone' : 'dark';
  const set = lay === 'light' ? ART.off : ART.on; clumpArt = set.clump;
  // 포인트 풀: new = 군락 + 하나씩 · old = 전의 포인트 포기 · off (그림이 없으면 있는 것으로)
  const pts = state.clump === 'off' ? 'off' : state.clump === 'new' && (colonyArt || pointArt) ? 'new' : clumpArt ? 'old' : 'off';
  const mode = lay !== 'zone' ? '' : state.base in LIE_GAP || ['stand', 'grade1', 'grade2'].includes(state.base) ? state.base : 'grade';
  const G = mode === 'grade1' ? GRADE1 : mode === 'grade2' ? GRADE2 : GRADE;
  const [bg, cg] = LIE_GAP[mode] || [0, 0];      // 앞 단계 비교용: 눕힌 풀의 간격 배수(바탕풀, 옅은 판·진한 판. 0 = 세움)
  const mKey = `${round}|${look.uniforms.uRimOn.value}|${look.uniforms.uRimDetail.value}`, tKey = `${mKey}|${ppmNow.toFixed(4)}|${pts}|${lay}|${mode}|${bg}|${cg}`;
  if (tKey === turfNow) return;
  if (mKey !== maskNow) { maskNow = mKey; maskFn = grassMask(renderer, look, g); }
  turfNow = tKey;
  const vis = turfs.length ? turfs[0].visible : true;
  for (const t of turfs) { scene.remove(t); t.geometry.dispose(); t.material.map.dispose(); t.material.dispose(); }
  turfs = [];
  // 무엇을 어느 구역에 심을지: [그림, 구역 번호들(0 = 밝은 올리브 · 1 = 초록 · 2 = 짙은 초록 · 3 = 바위 위 이끼, 없으면 모든 구역), 이름, 주사위 더하기, 고르기(island-turf.js 의 buildTurf 의 pick)]
  // 앞 단계(눕히기): 풀 면 가장자리에서 튀어나오는 조각(벽 밑동 등)과 바위 테 위 이끼 자리만 전처럼 세우고, 나머지는 듬성듬성 눕혀 칠함
  const layer = (art, zones, name, seed, gap) => gap
    ? [[art, zones, name + 'Edge', seed, { only: 'edge' }], [art, zones, name, seed + 900, { gap, only: 'inner', flat: true }]]
    : [[art, zones, name, seed, null]];
  const g2 = (v) => Math.sqrt(v);      // 'N분의 1' → 심는 간격 배수
  const plan = lay !== 'zone' ? [[set.turf, null, 'Turf', 0, null]]
    : mode.startsWith('grade') ? [
      [G.v ? baseV : baseArt, [0, 1], 'TurfBase', 900, { gap: g2(G.base), only: 'inner', flat: true }],      // 바탕풀: 땅에 눕혀 칠함(3차부터 2갈래 풀만)
      [baseArt, [0, 1], 'TurfBaseEdge', 0, { gap: g2(G.base), only: 'edge' }],                  //   그중 풀 면 끝에서 튀어나오는 조각은 세움
      [ART.on.turf, [2, 3], 'TurfDark', 600, { gap: g2(G.dark), only: 'inner' }],               // 가장 푸른 구역 = 진한 판
      [ART.off.turf, [1], 'TurfLight', 300, { gap: g2(G.light), only: 'inner' }],               // 초록 구역 = 옅은 판
      [ART.off.turf, [0], 'TurfYellow', 2100, { gap: g2(G.yellow), only: 'inner' }],            // 가장 노란 구역 = 옅은 판
      [ART.on.turf, [2, 3], 'TurfDarkEdge', 1500, { gap: g2(G.edge), only: 'edge' }],           // 벽 밑동·바위 테 둘레 = 그 구역의 판
      [ART.off.turf, [0, 1], 'TurfLightEdge', 1200, { gap: g2(G.edge), only: 'edge' }],
    ]
    : [...layer(baseArt, [0, 1], 'TurfBase', 0, bg), ...layer(ART.off.turf, [1], 'TurfLight', 300, cg), ...layer(ART.on.turf, [2, 3], 'TurfDark', 600, cg)];   // 가장 푸른 곳(짙은 초록·이끼) = 진한 색 판, 그 다음 푸른 곳(초록) = 바탕풀 + 옅은 판, 나머지 = 바탕풀
  // 세운 풀은 포인트 풀 바로 앞을 비워 심음(눕힌 풀은 포인트 풀에 늘 가려지므로 비울 필요 없음)
  const clearFor = (art) => pts === 'new' ? [colonyArt && clumpClear(art, colonyArt, COLONY), pointArt && clumpClear(art, pointArt, POINT)].filter(Boolean) : pts === 'old' ? clumpClear(art, clumpArt) : null;
  for (const [art, zones, name, seed, how] of plan) {
    const stands = !(how && how.flat);
    const t = buildTurf(look, maskFn, g.children[1], DIR, ppmNow, art, null, stands ? clearFor(art) : null, zones, seed, how);
    if (!t) continue;
    t.name = name; scene.add(t); sprite.prepare(t); t.userData.toonMat = t.userData.feltMat = t.material; t.visible = vis; turfs.push(t);
  }
  const vis2 = points.length ? points[0].visible : true;
  for (const p of points) { scene.remove(p); p.geometry.dispose(); p.material.map.dispose(); p.material.dispose(); }
  points = [];
  // [그림, 심는 법, 피할 자리, 이름]: 군락(가는 잎) · 하나씩(둥근 잎, 군락과 겹치는 자리는 뺌) / 전의 포인트 포기
  const pplan = pts === 'new' ? [[colonyArt, COLONY, null, 'TurfColony'], [pointArt, POINT, colonyArt ? apartFrom(COLONY) : null, 'TurfPoint']] : pts === 'old' ? [[clumpArt, CLUMP, null, 'TurfClump']] : [];
  for (const [art, spot, avoid, name] of pplan) {
    const p = art && buildTurf(look, maskFn, g.children[1], DIR, ppmNow, art, spot, avoid);
    if (!p) continue;
    p.name = name; scene.add(p); sprite.prepare(p); p.userData.toonMat = p.userData.feltMat = p.material; p.visible = vis2; points.push(p);
  }
}
const U0 = target.clone();
function pan(dx, dy) {
  cam().matrixWorld.extractBasis(right, up, fwd);
  target.addScaledVector(right, dx).addScaledVector(up, dy);
  const x = THREE.MathUtils.clamp(target.dot(right), -22, 22), u = THREE.MathUtils.clamp(target.dot(up), U0.dot(up) - 8, U0.dot(up) + 14);
  target.addScaledVector(right, x - target.dot(right)).addScaledVector(up, u - target.dot(up));
  dirty = true;
}

// ---------- 이름표 ----------
const TAGS = [['직접 만드신 벽', -4.3, 2.5, 2.5], ['폭포', 0.0, 3.2, 3.6], ['둥글게 · 그대로 · 둥글게 · 둥글게 · 그대로', 5.2, 3.0, 2.62], ['스크립트로 만든 벽(왼쪽)', -10.6, 4.6, 2.6]];   // 가운데 이름표 = round_test_v2.py 가 섞어 놓은 다섯 덩어리(왼쪽부터)
const tagBox = document.getElementById('tags');
const MIX_TAG = 2;
const tagEls = TAGS.map(([t]) => { const s = document.createElement('span'); s.textContent = t; tagBox.appendChild(s); return s; });
function placeTags() {
  tagBox.style.display = state.tag === 'on' ? '' : 'none';
  if (state.tag !== 'on') return;
  TAGS.forEach(([, x, y, z], i) => {
    let sx, sy;
    if (SM()) { const v = B(x, y, z).project(cam()), cv = renderer.domElement; sx = (v.x * 0.5 + 0.5) * cv.clientWidth; sy = (-v.y * 0.5 + 0.5) * cv.clientHeight; }     // 캔버스 크기 기준(카메라 필터에서는 칸에 맞춰 화면보다 조금 큼)
    else { const q = sprite.toScreen(B(x, y, z)); sx = q[0] * k; sy = q[1] * k; }
    tagEls[i].style.left = sx + 'px'; tagEls[i].style.top = sy + 'px';
  });
}

function draw() {
  dirty = false;
  if (SM()) {                                               // 매끈한 방식: 선·픽셀 맞춤 단계 없이, 가장자리만 다듬어 화면에
    placeCam();
    fitShadow(target, orthoH * bufW / bufH, orthoH);
    if (FILT()) {                                            // 카메라 필터: 작게 그린 뒤 띠·점 무늬를 얹어 캔버스에. 풀포기에는 띠를 넣지 않음(?tuftband=1 이면 넣음: 비교용)
      look.uniforms.uIslTuftA.value = Q.get('tuftband') === '1' ? 1 : 0;
      filter.render(scene, cam(), ppmNow);
      look.uniforms.uIslTuftA.value = 1;
    }
    else {
      renderer.setRenderTarget(msaa); renderer.clear(); renderer.render(scene, cam());
      renderer.setRenderTarget(null); renderer.render(blitScene, blitCam);
    }
    placeTags();
    return;
  }
  sprite.placeCamera(target, DIR);
  sprite.camera.position.addScaledVector(DIR, -100);      // 직교 카메라라 뒤로 물러나도 그림은 같음(큰 화면에서 앞쪽이 잘리지 않게)
  sprite.camera.updateMatrixWorld();
  fitShadow(target, bufW / ppm(), bufH / ppm());
  sprite.render();
  placeTags();
}

// ---------- 버튼 ----------
const KEYS = ['look', 'cam', 'band', 'ground', 'blend', 'rockpaint', 'strata', 'persp', 'rocks', 'ma', 'shape', 'rim', 'grass', 'turf', 'clump', 'lay', 'base', 'tone', 'mode', 'crev', 'line', 'dist', 'lines', 'tag', 'cat', 'kit', 'board'], NUMS = ['dist', 'lines'];
fat.innerHTML = LINES.map((l) => `<button data-lines="${l}">${l}줄</button>`).join('');
function apply() {
  if (lookNow !== state.look) switchLook();
  look.uniforms.uIslMode.value = state.mode === 'plain' ? 1 : 0;
  look.uniforms.uIslCrev.value.x = state.crev === 'on' ? 1 : 0;
  look.uniforms.uRimOn.value = rimOk && state.rim !== 'off' && !(SM() && TX()) ? 1 : 0;      // 원래 지형에는 홈이 없으므로 윗면 바위 테도 없음
  look.uniforms.uRimDetail.value = rimDetailOk && state.rim === 'detail' ? 1 : 0;
  if (look.uniforms.uTxMix) look.uniforms.uTxMix.value = state.blend === 'off' ? 0 : 1;
  if (look.uniforms.uTxLine) look.uniforms.uTxLine.value = { on: 0, smooth: 1, angular: 2 }[state.blend] ?? 1;
  if (look.uniforms.uTxPaint) look.uniforms.uTxPaint.value = state.rockpaint === 'on' ? 1 : 0;
  if (look.uniforms.uTxStrataOn) look.uniforms.uTxStrataOn.value = state.strata === 'on' ? 1 : 0;
  look.setRockTone(state.tone);
  look.setGrassTone(state.grass);
  sprite.setPaint({ on: state.line !== 'none' });
  for (const o of terrainMeshes) o.userData.noLineKind = state.line !== 'all';
  const round = !!terrain2 && state.shape === 'round', sm = SM();
  terrain.visible = !sm && !round; if (terrain2) terrain2.visible = !sm && round;
  const gS = smoothNow();
  for (const g of [terrainS, terrain2S, terrainMaS, terrainTexS]) if (g) g.visible = sm && g === gS;
  tagEls[MIX_TAG].style.display = round ? '' : 'none';          // 섞은 순서를 적은 이름표는 섞은 모양일 때만
  cats.visible = state.cat === 'on';
  layout();
  for (const t of turfs) t.visible = !SM() && state.turf === 'on' && state.grass === 'video';      // 풀 바탕이 '처음'이면 색 구역이 없으므로 숨김
  for (const p of points) p.visible = !SM() && state.turf === 'on' && state.grass === 'video' && state.clump !== 'off';      // 포인트 풀은 풀결이 켜져 있을 때만
  if (tufts) tufts.visible = SM() && state.turf === 'on' && state.grass === 'video';
  if (rockMesh) rockMesh.visible = SM() && state.rocks === 'on' && !TX();
  if (kit) kit.visible = SM() && TX() && state.kit === 'on';
  if (board) board.visible = SM() && TX() && state.board !== 'off' && state.board === boardName;
  { const r = document.querySelector('[data-board]')?.closest('.set'); if (r) r.style.display = terrainTexS && SM() && TX() ? '' : 'none'; }
  ensureBoard();
  { const r = document.querySelector('[data-kit]')?.closest('.set'); if (r) r.style.display = kit && SM() && TX() ? '' : 'none'; }
  for (const k of ['rocks', 'shape', 'rim']) { const r = document.querySelector(`[data-${k}]`)?.closest('.set'); if (r && (k !== 'rocks' || sm)) r.style.display = sm && TX() ? 'none' : ''; }      // 원래 지형에서는 듣지 않는 버튼을 숨김
  for (const k of ['blend', 'rockpaint', 'strata']) { const r = document.querySelector(`[data-${k}]`)?.closest('.set'); if (r) r.style.display = sm && TX() ? '' : 'none'; }      // 경계 섞기: 원래 지형 + 텍스처에서만 듣는 버튼
  const maRow = document.querySelector('[data-ma]')?.closest('.set');      // 마 벽의 홈: 매끈한 방식 · 벽 모양 '섞기'에서만 듣는 버튼
  if (maRow) maRow.style.display = sm && round && !TX() ? '' : 'none';
  filter.setBand(state.band);
  const bandRow = document.querySelector('[data-band]')?.closest('.set'), fatRow = fat.closest('.set');      // 띠 색: 카메라 필터를 켰을 때만 · 픽셀 굵기: 픽셀 방식이거나 카메라 필터를 켰을 때
  if (bandRow) bandRow.style.display = FILT() ? '' : 'none';
  if (fatRow) fatRow.style.display = !sm || FILT() ? '' : 'none';
  for (const b of document.querySelectorAll('.bar button')) {
    for (const key of KEYS) if (b.dataset[key] !== undefined) b.setAttribute('aria-pressed', String(NUMS.includes(key) ? Number(b.dataset[key]) === state[key] : b.dataset[key] === state[key]));
  }
}
const bar = document.getElementById('bar'), menu = document.getElementById('menu'), hint = document.getElementById('hint');
// 보는 곳 바로 가기: [x, y, z(Blender), 거리 m, 세로로 든 화면일 때의 거리 m(없으면 같은 거리)]
const SPOTS = { home: [-3.5, 3.4, 2.0, 3], ma: [-17.65, 11.3, 2.9, 7, 10], kit: [-18.75, 10.6, 2.5, 5, 6.5], board: [-1.5, 7.5, 9, 40, 56] };      // board = 섬 위 말판 전체      // kit = 캣워커 시안(원래 지형으로 바꿈)
function goSpot(name) {
  const [x, y, z, d, dTall] = SPOTS[name];
  if (name === 'kit') { state.ground = 'tex'; state.kit = 'on'; }
  if (name === 'board') { state.ground = 'tex'; state.kit = 'off'; if (state.board === 'off') state.board = '20-0-L'; }
  target.copy(B(x, y, z)); state.dist = dTall && innerWidth < innerHeight ? dTall : d;      // 세로 화면은 가로가 좁으므로 한 단계 멀리서(바위를 놓은 구간이 한 화면에 들어오게)
  apply();
}
/** 설정 줄이 펴져 있으면 그 높이의 절반만큼 장면을 위로 올려, 볼 곳이 설정 줄 위쪽 빈 화면의 가운데에 오게 함 */
function liftAboveBar() {
  if (Q.get('ui') === '0' || bar.classList.contains('off')) return;
  if (SM()) placeCam(); else { sprite.placeCamera(target, DIR); sprite.camera.updateMatrixWorld(); }     // 카메라 방향이 정해진 뒤에 옮겨야 화면 위쪽으로 정확히 움직임
  pan(0, -bar.offsetHeight / 2 / k / ppm());
}
bar.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.spot) { goSpot(b.dataset.spot); liftAboveBar(); return; }
  for (const key of KEYS) if (b.dataset[key] !== undefined) state[key] = NUMS.includes(key) ? Number(b.dataset[key]) : b.dataset[key];
  apply();
});
menu.addEventListener('click', () => { const on = bar.classList.toggle('off'); menu.setAttribute('aria-pressed', String(!on)); });
if (innerHeight < 480) menu.click();     // 가로로 눕힌 휴대폰: 설정을 접은 채로 시작
if (Q.get('ui') === '0') for (const id of ['bar', 'top', 'hint']) document.getElementById(id).style.display = 'none';

let drag = null;
view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; view.setPointerCapture(e.pointerId); view.style.cursor = 'grabbing'; hint.classList.add('off'); });
view.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const s = 1 / k / ppm();
  pan(-(e.clientX - drag.x) * s, (e.clientY - drag.y) * s);
  drag.x = e.clientX; drag.y = e.clientY;
});
const end = () => { drag = null; view.style.cursor = 'grab'; };
view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
addEventListener('keydown', (e) => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (d) { pan(d[0] * 0.5, d[1] * 0.5); e.preventDefault(); }
});
addEventListener('resize', layout);
setTimeout(() => hint.classList.add('off'), 6000);

apply();
// 처음 볼 곳: 주소에 ?spot=ma 가 있으면 그 자리. 설정 줄이 펴져 있으면(세로로 든 휴대폰) 그만큼 장면을 올림
if (SPOTS[Q.get('spot')]) goSpot(Q.get('spot'));
if (['x', 'y', 'z'].every((key) => Q.get(key) === null)) liftAboveBar();
// 물(물거품·폭포)은 1초에 6장으로 끊어서 움직임(매끈한 방식은 20장). ?still=1 이면 멈춤(사진용: ?t=초 로 시각 고정)
const STILL = Q.get('still') === '1'; let step = -1;
look.sea.uIslTime.value = num('t', 0);
(function loop(now) {
  if (!STILL) { const fps = SM() ? 20 : 6, s6 = Math.floor((now || 0) / 1000 * fps); if (s6 !== step) { step = s6; look.sea.uIslTime.value = s6 / fps; dirty = true; } }
  if (dirty) draw();
  requestAnimationFrame(loop);
})();
document.getElementById('loading').remove();
/** 시험·사진용: __slice.set({mode:'plain'}), __slice.go(x, y, z), __slice.look.uniforms…, __slice.redraw() */
window.__slice = {
  state, look, sprite, renderer, target, filter, terrain, terrainRound: terrain2, terrainS, terrainRoundS: terrain2S, terrainMaS, terrainTexS, sun, get rocks() { return rockMesh; }, get kit() { return kit; }, get smooth() { return SM(); }, get cam() { return cam(); }, get tufts() { return tufts; }, get turf() { return turfs[0] || null; }, get turfs() { return turfs; }, get clump() { return points[0] || null; }, get points() { return points; },
  set(o) { Object.assign(state, o); apply(); },
  go(x, y, z) { target.copy(B(x, y, z)); dirty = true; },
  redraw() { dirty = true; },
  isGrass(x, y, z) { return maskFn ? maskFn(x, y, z) : null; },      // 화면 좌표(x, 높이, 앞뒤) 자리가 풀을 심는 자리인지(확인용)
  get size() { return [bufW, bufH, nNow, Math.round(ppmNow * 10) / 10]; },
  ready: true,
};
