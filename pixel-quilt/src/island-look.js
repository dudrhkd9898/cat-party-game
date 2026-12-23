// 냥봉섬 색 입히기 — "영상 방식" (2026-12-10)
// 참고 영상(Fawndell)의 바위 색 분석과 3D 스프라이트 픽셀아트 기법(Never's End)의 툰 단계·틈 그늘·색조 이동을 섬 지형에 옮긴 것.
//   1) 바탕색: Blender 미리보기에서 쓰던 표면 규칙(tools/island/surface_rule.py) 그대로 — 기울기 + 민물까지 거리 + 높이. 무늬 그림 없음
//   2) 명암: 면이 해를 향한 정도를 4단계로 딱 끊음(하이라이트 / 빛 / 반그늘 / 그늘). 드리운 그림자는 항상 그늘 단계
//   3) 색조 이동: "같은 색을 어둡게"가 아니라 밝은 쪽은 따뜻하게(노랑 쪽), 어두운 쪽은 차갑게(보라 쪽) 단계마다 색을 고름
//   4) 틈: 세로 홈 바닥은 해가 비쳐도 항상 그늘, 가장 깊은 곳은 짙은 보라(점마다 미리 잰 '세로 틈 정도'를 씀)
//   5) 바위 색조(2026-12-10): 바위만 따로 고르는 색 한 벌(ROCK_TONES) — 참고 영상의 돌 색: 해를 받는 면은 크림·황토색, 드리운 그림자 안은 회보라.
//      규칙 1~4 는 그대로, 단계마다 섞는 색만 바위 전용. 바위의 드리운 그림자는 '그늘 단계 한 색'이 아니라 '햇빛 색 × 그늘 빛'(영상의 어두운 곳)
//   6) 윗면 가장자리의 바위 테(2026-12-10): 위에서 내려다본 지도(tools/island/rim_map.py)를 읽어, 벽 위쪽의 땅 면에 덩어리마다 윗면(바위색)과 덩어리 사이 틈을 칠함
//      → 풀과 바위가 만나는 선이 삼각형 조각이 아니라 둥글고 고른 선이 되고, 덩어리마다 밝은 윗면이 보인다(영상의 돌 띠처럼)
//   7) 바위 테 세밀하게(2026-12-10 사용자: 이끼가 넘어온 구역 · 아래쪽과 이어지는 곳의 음영 나누기 · 홈 그늘): 둘째 지도(덩어리 안 가로 자리·벽 방향·덩어리마다 다른 값)를 읽어
//      ① 덩어리 윗면 뒤쪽에서 풀이 들쭉날쭉 넘어온 이끼 구역 ② 윗면 색이 앞면 위쪽으로 넘어오고 그 아래 한 단계 밝은 띠(해 쪽이 깊게 → 비스듬한 계단 경계)
//      ③ 홈과 맞닿은 윗면 가장자리 가운데 해 반대쪽: 그늘·반그늘 띠(앞으로 갈수록 넓게)
//   8) 풀 바탕(2026-12-10 사용자: 풀 부분도 바탕 채색, 그 위에 픽셀로 그린 풀을 얹을 것): 풀 면을 영상의 풀밭 색 네 가지로 큼직한 구역으로 나눠 칠함(GRASS_TONES).
//      풀의 그늘은 '햇빛 색 × 그늘 빛'(바위와 같은 방식)
// 지형에는 외곽선을 긋지 않는다(sprite-look 의 userData.noLine). 틈의 1픽셀 선과 윗모서리 밝은 테는 sprite-look 의 손그림 선이 맡는다.
// 색은 화면에서 보이는 색(sRGB)으로 계산한 뒤 마지막에 계산용 색으로 바꾼다 → 아래 색 값이 화면에 그대로 나온다.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { boundaryLines } from './island-edge.js';

/** '#RRGGBB' → 화면 색 그대로의 세 숫자(색 공간 변환 없음) */
export const hex3 = (h) => new THREE.Vector3(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

/** 고칠 수 있는 값(화면의 버튼·주소 옵션·window.__slice 로 바꿈) */
// 바위·절벽의 '빛' 단계 색: Blender 미리보기에서 해를 받은 면이 보이던 색에 맞춤(표면 규칙의 바탕색은 빛을 받기 전 색이라 더 어둡다)
const SEEN = { rock: '#DEAEA2', cliff: '#A27E8A' };
/** 바위 색조(채색 규칙 = 명암 단계·밝기 비율·틈 그늘은 같고, 단계마다 고르는 색만 다름)
 *  video  = 참고 영상(Fawndell)의 돌 색(2026-12-10 사용자가 보내 준 장면 '영상 속 어두운 곳과 밝은 곳'에서 잼).
 *           영상의 돌은 한 가지 돌인데 햇빛을 받는 곳과 그늘진 곳의 색이 다르다:
 *             밝은 곳(햇빛)  윗면 #E8CB96 · 앞면 #BFA574(밝은 쪽)~#9A8A60(가장 넓은 색) · 등진 면 #82775F(회색빛) · 깊은 틈 #463D44(보랏빛)
 *             어두운 곳(그늘) 윗면 #8C7F85 · 앞면 #726666 · 비낀 면 #5A5252 · 깊은 곳 #434040  = 밝은 곳 색 × (0.60, 0.62, 0.87)
 *           → 해를 받는 면은 밝은 곳 색(단계마다), 드리운 그림자 안은 같은 색에 그늘 빛 cast 를 곱해 어두운 곳 색이 되게 한다
 *             화면에 나오는 색: 윗면 #E8CB96(하이라이트 #F6D8A1) · 앞면 #B09969(하이라이트 #CAB07D) · 비낀 면 #8F8059 · 등진 면 #7C725A · 틈 #423A41,
 *             드리운 그림자 안: 윗면 #8B7E83 · 앞면 #6A5F5B
 *  bright = 영상의 어두운 곳 돌 색조만 가져와 밝게 한 것(2026-12-10 첫 시도: 그늘진 돌을 재서 햇빛 밝기로 올림 → 분홍빛 연한 색. 사용자: 영상이랑 다르다). 비교용
 *  before = 처음 색(섬 기준 그림에서 온 붉은빛 바위: 밝은 쪽 살구색, 그늘 진한 보라)
 *  rock·cliff = 누운 바위 면(윗면·비탈)·절벽 면(앞면)의 '빛' 단계 색, warm·cool·deep·ink = 하이라이트·반그늘·그늘·틈 단계에 섞는 색, k = 섞는 정도, sat = 채도 보정,
 *  cast = 드리운 그림자 안에서 곱하는 색(없으면 예전처럼 그림자 = 그늘 단계), pebble = 자갈 바닥 색(없으면 섬 기준 색: 돌 부스러기라 바위와 같은 계열로) */
export const ROCK_TONES = {
  video: { rock: '#E8CB96', cliff: '#B09969', warm: '#F3D7A4', cool: '#98976D', deep: '#9B9A90', ink: '#322D57', k: [0.24, 0.20, 0.32, 0.45], sat: [1.0, 1.0, 1.0, 1.0], cast: [0.60, 0.62, 0.87], pebble: '#BFAE90' },
  bright: { rock: '#CBB3BD', cliff: '#9A8485', warm: '#FFF0EA', cool: '#6A6270', deep: '#4E4A66', ink: '#2E2A3E', k: [0.24, 0.20, 0.32, 0.45], sat: [1.0, 1.0, 1.05, 1.0] },
  before: { rock: '#DEAEA2', cliff: '#A27E8A', warm: '#FFE9B0', cool: '#7068B0', deep: '#40387A', ink: '#33214D', k: [0.24, 0.20, 0.32, 0.45], sat: [1.0, 1.15, 1.2, 1.1] },
};
/** 풀 바탕(나중에 픽셀로 그린 풀포기·꽃을 얹을 자리). zone = 밝은 곳부터 네 가지(따뜻한 올리브 · 올리브 초록 · 짙은 초록 · 가장 짙은 초록)
 *  video  = 참고 영상(Fawndell) 밝은 곳의 풀밭에서 잰 색: 가장 넓은 색 #8F8A3D(겨자빛 올리브) · #7B8536 · 짙은 얼룩 #64732E. 물 바로 옆과 바위 위 이끼는 한 단계씩 짙게.
 *           cast = 그늘에서 곱하는 색(영상의 풀: 밝은 곳 #6F793D → 어두운 곳 #465033)
 *  before = 처음 색(섬 기준 그림의 초록 두 가지: 풀 #73AD45 · 물 바로 옆 #3D803D). 구역을 나누지 않음 */
export const GRASS_TONES = {
  video: { zone: ['#8F8A3D', '#7B8536', '#64732E', '#52632B'], cast: [0.62, 0.66, 0.84] },
  before: null,
};
export function createIslandLook(meta, opt = {}) {
  const P = meta.P, C = meta.COL;
  let SMOOTH = !!opt.smooth;                                    // 매끈한 방식(2026-12-12 비교용): 단계로 끊지 않는 부드러운 빛. 재질에 ISL_SMOOTH 를 붙여 따로 짬 → 픽셀 방식의 셰이더는 그대로. setSmooth 로 바꿈
  const mats = new Set();                                       // 이 색 입히기로 만든 재질들(방식을 바꿀 때 다시 짜게 함)
  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const U = {
    uIslMode: { value: 0 },                                    // 0 = 영상 방식(단계마다 색조가 바뀜) · 1 = 밝기만(같은 색을 어둡게)
    uIslSunMax: { value: 1 },                                  // 해의 세기(그림자 여부를 가리는 데만 씀)
    uIslT: { value: new THREE.Vector3(0.86, 0.30, 0.02) },     // 면이 해를 향한 정도: 이 값 이상이면 하이라이트 / 빛 / 반그늘, 그 아래는 그늘
    uIslGain: { value: new THREE.Vector4(1.05, 0.80, 0.62, 0.45) },   // 단계별 밝기: 하이라이트 / 반그늘 / 그늘 / 틈 (빛 단계 = 바탕색 그대로)
    uIslK: { value: new THREE.Vector4(0.24, 0.20, 0.32, 0.45) },      // 단계별로 아래 색을 섞는 정도
    uIslSat: { value: new THREE.Vector4(1.0, 1.15, 1.2, 1.1) },       // 섞은 뒤 채도 보정(그늘이 회색으로 죽지 않게)
    uIslWarm: { value: hex3('#FFE9B0') },                      // 하이라이트에 섞는 따뜻한 색
    uIslCool: { value: hex3('#7068B0') },                      // 반그늘에 섞는 차가운 색
    uIslDeep: { value: hex3('#40387A') },                      // 그늘에 섞는 색
    uIslInk: { value: hex3('#33214D') },                       // 틈에 섞는 짙은 보라
    // 바위 전용(풀·모래는 위의 색 그대로): 단계마다 섞는 색·정도·채도. setRockTone 이 바꿈
    uIslRWarm: { value: hex3('#FFE9B0') }, uIslRCool: { value: hex3('#7068B0') }, uIslRDeep: { value: hex3('#40387A') }, uIslRInk: { value: hex3('#33214D') },
    uIslRK: { value: new THREE.Vector4(0.24, 0.20, 0.32, 0.45) }, uIslRSat: { value: new THREE.Vector4(1.0, 1.15, 1.2, 1.1) },
    uIslRCast: { value: new THREE.Vector4(1, 1, 1, 0) },        // 바위의 드리운 그림자: (곱하는 색, 켬 1/끔 0). 켜면 그림자 안에서도 면 방향대로 단계를 고른 뒤 이 색을 곱함
    // 윗면 가장자리의 바위 테(tools/island/rim_map.py 가 만든 지도): 덩어리 윗면 = 바위색, 덩어리 사이 = 틈. setRim 이 채움
    uRimMap: { value: null }, uRimOn: { value: 0 }, uRimBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uRimP: { value: new THREE.Vector4(0.25, 0, 4, 0.5) },
    uRimPx: { value: 0.03 },                                   // 그림 한 칸이 땅에서 몇 m 인지(틈이 한 칸보다 가늘어 끊기지 않게 넓히는 데 씀)
    // 바위 테 세밀하게(둘째 지도 uRimMap2 가 있을 때): 켬/끔 · 이끼 · 윗면과 앞면이 이어지는 곳 · 홈 그늘
    uRimMap2: { value: null }, uRimDetail: { value: 0 },
    uRimMoss: { value: new THREE.Vector4(0.04, 0.30, 0.46, 0.64) },    // 이끼: (가장 얕은 폭 m, 가장 깊이 넘어오는 폭 m, 넘어오기 시작하는 무늬 값, 가장 깊어지는 무늬 값)
    uRimJoin: { value: new THREE.Vector4(0.10, 0.32, 0.15, 0.05) },      // 이음: (윗면 색이 앞면으로 넘어오는 폭 m, 그 아래 밝은 띠 폭 m, 해 반대쪽 끝에서의 비율 둘)
    uRimGroove: { value: new THREE.Vector4(0.035, 0.04, 0.11, 1.1) },  // 홈: (틈이 앞쪽에서 한쪽으로 더 벌어지는 폭 m, 그늘 띠의 뒤쪽 폭 m, 앞쪽 폭 m, 그늘 띠가 가장 가늘 때 = 그림 몇 칸)
    uIslSunXY: { value: new THREE.Vector2(meta.toSun[0], meta.toSun[1]).normalize() },   // 해가 있는 쪽(위에서 본 방향, Blender 좌표)
    // 풀 바탕: 켬/끔 · 색 네 가지 · (무늬 크기 1/m, 짙은 구역 문턱, 초록 구역 문턱, 물에 가까울수록 짙은 쪽으로 옮기는 정도) · 그늘에서 곱하는 색
    uIslGrassOn: { value: 0 }, uIslGrass: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0.45, 0.68, 0.27)) },
    uIslGZone: { value: new THREE.Vector4(0.8, 0.40, 0.53, 0.10) }, uIslGCast: { value: new THREE.Vector4(1, 1, 1, 0) },
    uIslCrev: { value: new THREE.Vector3(1, 0.30, 0.62) },     // 틈 그늘: (켬 1/끔 0, 이 값보다 깊으면 그늘, 이 값보다 깊으면 짙은 보라)
    uIslStoneCrev: { value: 0.5 },                             // 다시 빚은 돌의 면에서 틈 그늘이 시작되는 값(0 = 다른 벽과 같음, 클수록 홈 가까이만)
    uIslAo: { value: new THREE.Vector2(0, 0.34) },             // 벽 밑·구석 그늘: (켬/끔, 기준). 기본 끔
    uIslFreshMax: { value: meta.freshMax },
    uIslP: { value: [P.STEEP, P.CLIFF, P.BANK, P.LUSH_DARK, P.LUSH, P.WOBBLE, P.SAND_Z, P.WET_Z, P.PEBBLE] },
    uIslC: { value: [...[C.dry, C.pebble, C.lush, C.lush_dark, C.bank, C.sand, C.wet].map(v3), hex3(SEEN.rock), hex3(SEEN.cliff)] },
    uIslDebug: { value: 0 },                                   // 1 = 단계만 회색으로, 2 = 세로 틈 정도, 3 = 바탕색만, 4 = 풀결을 심을 자리 지도
    uIslTuftA: { value: 1 },                                   // 3D 풀포기가 그림 틀에 남기는 알파(카메라 필터가 0 으로 두고 '풀포기 자리'로 읽어 띠를 안 넣음. 화면에는 늘 1)
    // 매끈한 방식(ISL_SMOOTH)에서만 읽는 값: 햇빛 색 · 하늘에서 오는 둘레 빛 · 땅에서 되비치는 둘레 빛 · (빛을 감싸는 정도, 틈 그늘 세기, 구석 그늘 세기, 풀포기 끝을 밝히는 정도)
    uSmSun: { value: new THREE.Vector3(0.88, 0.82, 0.70) }, uSmSky: { value: new THREE.Vector3(0.44, 0.51, 0.66) }, uSmGnd: { value: new THREE.Vector3(0.36, 0.31, 0.30) },
    uSmP: { value: new THREE.Vector4(0.12, 0.55, 0.35, 0.30) },
    uRockProp: { value: new THREE.Vector4(0.15, 0.74, 1.0, 0.35) },  // 덧붙인 바위(rockMaterial): (윗면 색으로 넘어가기 시작·끝나는 '위를 향한 정도', 맞닿는 곳 그늘을 구석 그늘로 치는 정도, 틈 그늘로 치는 정도)
    uRkH: { value: null }, uRkBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uRkAo: { value: new THREE.Vector3(0.2, 0.3, 1.0) },   // 지형 윗면 높이 지도 · 지도가 덮는 곳(x0, z0, 1/가로, 1/세로: 화면 좌표) · (땅 그늘이 닿는 높이 m, 벽 그늘이 닿는 거리 m, 바위 틈 그늘의 세기). setRockHeight 가 채움
    uSmRock: { value: new THREE.Vector2(0.15, 0.74) },         // 매끈한 방식의 바위 바탕색: 그 둘레가 위를 향한 정도(aIslTone: 점마다, 이웃까지 고르게 편 값)가 이 범위에서 앞면 색 → 윗면 색으로 서서히
  };

  const PARS = /* glsl */`
varying vec3 vViewPosition;
struct ToonMaterial { vec3 diffuseColor; };          // 여기서는 화면 색(sRGB) 그대로의 바탕색
uniform float uIslMode, uIslSunMax, uIslFreshMax, uIslDebug, uIslStoneCrev;
uniform vec3 uIslT, uIslWarm, uIslCool, uIslDeep, uIslInk, uIslCrev;
uniform vec3 uIslRWarm, uIslRCool, uIslRDeep, uIslRInk;
uniform vec4 uIslGain, uIslK, uIslSat, uIslRK, uIslRSat, uIslRCast, uIslGCast;
uniform vec2 uIslAo;
uniform float uIslP[9];
uniform vec3 uIslC[9];
float gIslCrev = 0.0, gIslAo = 0.0, gIslRock = 0.0, gIslGround = 0.0, gIslCap = 0.0;
float gIslCapLv = 2.0, gIslLvAdd = 0.0, gIslGrass = 0.0;       // 칠한 윗면의 단계(보통 2 = 빛, 홈 옆 그늘 띠는 1·0) · 벽 앞면 위쪽의 밝은 띠(+1) · 풀 바탕(그늘 = 곱하기)
#if defined(ISL_SMOOTH) || defined(ISL_TUFT)
uniform vec3 uSmSun, uSmSky, uSmGnd;
uniform vec4 uSmP;
uniform vec2 uSmRock;
#endif

vec3 islSat(vec3 c, float k) { float l = dot(c, vec3(0.299, 0.587, 0.114)); return clamp(vec3(l) + (c - vec3(l)) * k, 0.0, 1.0); }
/** 단계 색: lv 3 하이라이트 · 2 빛 · 1 반그늘 · 0 그늘 · -1 틈 */
vec3 islRamp(vec3 b, float lv) {
  if (uIslMode > 0.5) {
    float k = lv > 2.5 ? uIslGain.x : lv > 1.5 ? 1.0 : lv > 0.5 ? uIslGain.y : lv > -0.5 ? uIslGain.z : uIslGain.w;
    return min(b * k, vec3(1.0));
  }
  bool r = gIslRock > 0.5;                                       // 바위는 바위 전용 색조로(밝기 비율 uIslGain 은 함께 씀)
  vec4 k = r ? uIslRK : uIslK, st = r ? uIslRSat : uIslSat;
  if (lv > 2.5) return islSat(min(mix(b, r ? uIslRWarm : uIslWarm, k.x) * uIslGain.x, vec3(1.0)), st.x);
  if (lv > 1.5) return b;
  if (lv > 0.5) return islSat(mix(b * uIslGain.y, r ? uIslRCool : uIslCool, k.y), st.y);
  if (lv > -0.5) return islSat(mix(b * uIslGain.z, r ? uIslRDeep : uIslDeep, k.z), st.z);
  return islSat(mix(b * uIslGain.w, r ? uIslRInk : uIslInk, k.w), st.w);
}
vec3 islToLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
vec3 islToScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }

void RE_Direct_Toon(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
#ifdef ISL_SMOOTH
  // 매끈한 방식: 같은 바탕색에 부드러운 햇빛 + 부드러운 그림자 + 하늘·땅에서 오는 둘레 빛. 틈과 구석은 서서히 어둡게
  float smS = clamp(max(directLight.color.r, max(directLight.color.g, directLight.color.b)) / uIslSunMax, 0.0, 1.0);
  float smD = clamp(dot(geometryNormal, directLight.direction) * (1.0 - uSmP.x) + uSmP.x, 0.0, 1.0);
  float smUp = inverseTransformDirection(geometryNormal, viewMatrix).y * 0.5 + 0.5;
  float smAo = (1.0 - uSmP.y * smoothstep(0.12, 0.75, gIslCrev)) * (1.0 - uSmP.z * smoothstep(0.15, 0.60, gIslAo));
  vec3 smC = islToLinear(material.diffuseColor) * (mix(uSmGnd, uSmSky, smUp) * smAo + uSmSun * (smD * smS * mix(1.0, smAo, 0.6)));
  smC /= max(1.0, max(smC.r, max(smC.g, smC.b)));            // 가장 밝은 면이 하얗게 날아가지 않게(색조는 그대로)
  if (uIslDebug > 2.5) smC = islToLinear(material.diffuseColor);
  reflectedLight.directDiffuse += smC;
  return;
#endif
  float s = max(directLight.color.r, max(directLight.color.g, directLight.color.b)) / uIslSunMax;   // 1 = 해가 닿음, 0 = 드리운 그림자
  float nl = dot(geometryNormal, directLight.direction);
  float lv = nl >= uIslT.x ? 3.0 : nl >= uIslT.y ? 2.0 : nl >= uIslT.z ? 1.0 : 0.0;
  if (gIslGround > 0.5) lv = nl >= uIslT.z ? 2.0 : 0.0;          // 땅(풀·모래)은 빛/그늘 두 단계만: 넓은 면이 삼각형 조각으로 얼룩지지 않게
  if (gIslCap > 0.5) lv = gIslCapLv;                             // 칠한 덩어리 윗면은 면 방향과 상관없이 정해 둔 단계(윗면의 삼각형 조각이 얼룩으로 드러나지 않게)
  else if (gIslRock > 0.5) lv = clamp(lv + gIslLvAdd, 0.0, 3.0); // 벽 앞면 위쪽의 밝은 띠
  bool grassMul = gIslGrass > 0.5 && uIslGCast.w > 0.5;          // 풀 바탕: 그늘(드리운 그림자·해를 등진 면) = 햇빛 색 × 그늘 빛
  bool castMul = s < 0.5 && gIslRock > 0.5 && uIslRCast.w > 0.5;   // 바위의 드리운 그림자를 '햇빛 색 × 그늘 빛'으로(영상의 어두운 곳)
  if (grassMul) lv = (s < 0.5 || lv < 1.0) ? 0.0 : 2.0;
  else if (s < 0.5) lv = castMul ? min(lv, 2.0) : 0.0;           // 그 밖에는 드리운 그림자 = 항상 그늘 단계
  if (uIslCrev.x > 0.5 && gIslRock > 0.5) {                      // 틈은 항상 그늘, 깊은 곳은 짙은 보라
    if (gIslCrev > uIslCrev.z) lv = -1.0;
    else if (gIslCrev > uIslCrev.y) lv = min(lv, 0.0);
  }
  if (uIslAo.x > 0.5 && gIslAo > uIslAo.y) lv = min(lv, 0.0);    // 벽 밑·구석
  vec3 c = grassMul ? (lv < 1.0 ? material.diffuseColor * uIslGCast.rgb : material.diffuseColor) : islRamp(material.diffuseColor, lv);
  if (castMul) c *= uIslRCast.rgb;
  if (uIslDebug > 2.5) c = material.diffuseColor;
  else if (uIslDebug > 1.5) c = vec3(gIslCrev);
  else if (uIslDebug > 0.5) c = vec3((lv + 1.0) / 4.0);
  reflectedLight.directDiffuse += islToLinear(c);
}
void RE_IndirectDiffuse_Toon(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
  // 둘레 빛은 따로 더하지 않는다: 그늘 색이 단계 색 안에 이미 들어 있음
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`;

  // 표면 규칙(지형 전용): Blender 의 노이즈 무늬와 같은 종류(펄린 + 겹치기)를 화면 쪽에서 다시 계산
  const NOISE = /* glsl */`
varying vec3 vIslWp;
uint islHash(ivec3 p) {
  uint h = uint(p.x) * 0x8da6b343u ^ uint(p.y) * 0xd8163841u ^ uint(p.z) * 0xcb1ab31fu;
  h ^= h >> 15; h *= 0x2c1b3c6du; h ^= h >> 12; h *= 0x297a2d39u; h ^= h >> 15;
  return h;
}
float islGrad(uint h, vec3 p) {
  h &= 15u;
  float u = h < 8u ? p.x : p.y;
  float v = h < 4u ? p.y : ((h == 12u || h == 14u) ? p.x : p.z);
  return ((h & 1u) == 0u ? u : -u) + ((h & 2u) == 0u ? v : -v);
}
float islPerlin(vec3 p) {
  vec3 pf = floor(p); ivec3 i = ivec3(pf); vec3 f = p - pf;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = mix(mix(islGrad(islHash(i), f), islGrad(islHash(i + ivec3(1, 0, 0)), f - vec3(1, 0, 0)), u.x),
                mix(islGrad(islHash(i + ivec3(0, 1, 0)), f - vec3(0, 1, 0)), islGrad(islHash(i + ivec3(1, 1, 0)), f - vec3(1, 1, 0)), u.x), u.y);
  float b = mix(mix(islGrad(islHash(i + ivec3(0, 0, 1)), f - vec3(0, 0, 1)), islGrad(islHash(i + ivec3(1, 0, 1)), f - vec3(1, 0, 1)), u.x),
                mix(islGrad(islHash(i + ivec3(0, 1, 1)), f - vec3(0, 1, 1)), islGrad(islHash(i + ivec3(1, 1, 1)), f - vec3(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z);
}
float islFbm(vec3 p, int oct) {
  float s = 0.0, a = 1.0, m = 0.0;
  for (int i = 0; i < oct; i++) { s += islPerlin(p) * a; m += a; a *= 0.5; p *= 2.0; }
  return 0.5 * s / m + 0.5;
}
`;
  const TERRAIN_PARS = NOISE + /* glsl */`
varying float vIslUp;
varying vec4 vIslData;
uniform sampler2D uRimMap, uRimMap2;
uniform float uRimOn, uRimPx, uRimDetail, uIslGrassOn;
uniform vec4 uRimBox, uRimP, uRimMoss, uRimJoin, uRimGroove, uIslGZone;      // 지도가 덮는 곳(x0, y0, 1/가로, 1/세로) · (거리 범위 m, 높이 z0, z1, 높이 허용 폭)
uniform vec3 uIslGrass[4];
uniform vec2 uIslSunXY;
float gRimCap = 1.0, gRimBand = 1.0, gRimZ = 0.0, gRimT = 0.0, gRimSeed = 0.0, gIslKind = 0.0, gIslMoss = 0.0, gIslWet = 0.0;
#ifdef ISL_SMOOTH
varying float vIslTone;
float gIslTone = 1.0;
#endif
vec2 gRimDir = vec2(1.0, 0.0);
float gIslJz = 0.0, gIslJd = 0.0, gIslJn = 0.0;      // 경계 섞기(ISL_TEX): 알갱이 값으로 높이·민물 거리·풀 구역 무늬를 조금 밀어 경계가 알갱이를 따라가게. 평소에는 0
/** 바위 테 지도 읽기(p = Blender 좌표): 덩어리 윗면까지·테 전체까지 거리(m, 안쪽이 -), 그 자리 벽 윗모서리의 높이. 지도 밖이면 false */
bool islRimRead(vec3 p) {
  vec2 uv = (p.xy - uRimBox.xy) * uRimBox.zw;
  if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return false;
  vec3 m = texture2D(uRimMap, uv).rgb;
  gRimCap = (m.r - 0.5) * 2.0 * uRimP.x; gRimBand = (m.g - 0.5) * 2.0 * uRimP.x; gRimZ = mix(uRimP.y, uRimP.z, m.b);
  return true;
}
/** 둘째 지도: 덩어리 안 가로 자리(0 왼쪽 홈 ~ 1 오른쪽 홈, 밖에서 볼 때), 벽이 오른쪽으로 뻗은 방향, 덩어리마다 다른 값 */
void islRimRead2(vec3 p) {
  vec3 m = texture2D(uRimMap2, (p.xy - uRimBox.xy) * uRimBox.zw).rgb;
  float a = (m.g - 0.5) * 6.2831853;
  gRimT = m.r; gRimDir = vec2(cos(a), sin(a)); gRimSeed = m.b;
}
/** 윗면 가장자리의 바위 테: 0 = 아님, 1 = 덩어리 윗면, 2 = 덩어리 사이 틈, 3 = 테 바로 바깥(24cm 안). islRimRead 뒤에 부름 */
float islRimKind() {
  if (gRimBand >= 0.0) return gRimBand < 0.24 ? 3.0 : 0.0;
  // 틈은 그림 한 칸보다 가늘면 점선처럼 끊기므로 한 칸 남짓이 되게 윗면을 조금 줄인다. 뒤쪽 가장자리(테의 경계 가까이)는 줄이지 않는다
  float grow = max(0.0, 0.55 * uRimPx - 0.025);
  bool cap = gRimCap < 0.0 && (gRimCap < -grow || gRimBand > -(grow + 0.02));
  return cap ? 1.0 : 2.0;
}
/** 풀 바탕 구역 번호: 큼직한 구역 셋(0 = 밝은 올리브 / 1 = 초록 / 2 = 짙은 초록) + 3 = 가장 짙은 초록(바위 위 이끼). wet = 물에 가까운 정도 0~1(가까울수록 짙은 구역이 늘어남). 바위 위 이끼(gIslMoss)는 둘레 풀보다 늘 짙게 */
float islGrassZone(vec3 p, float wet) {
  float n = islFbm(p * uIslGZone.x + vec3(7.3, 2.1, 0.0), 2);
  n += (islFbm(p * uIslGZone.x * 2.7 + vec3(1.7, 9.2, 4.4), 1) - 0.5) * 0.10;      // 경계가 너무 매끈하지 않게
  n -= wet * uIslGZone.w;
  n += gIslJn;
  float z = n < uIslGZone.y ? 2.0 : n < uIslGZone.z ? 1.0 : 0.0;
  if (gIslMoss > 0.5) z = max(z, 1.0) + 1.0;                  // 바위 위 이끼: 둘레 풀보다 늘 짙게(짙은 초록 둘 중 하나)
  return min(z, 3.0);
}
/** 풀 바탕색 = 구역 번호의 색 */
vec3 islGrassCol(vec3 p, float wet) {
  float z = islGrassZone(p, wet);
  return z < 0.5 ? uIslGrass[0] : z < 1.5 ? uIslGrass[1] : z < 2.5 ? uIslGrass[2] : uIslGrass[3];
}
#ifdef ISL_TEX
uniform sampler2D uTxC[4], uTxN[4];
uniform vec4 uTxS;           // 텍스처 한 장이 덮는 m 의 역수(바위, 풀, 흙, 모래)
uniform vec2 uTxK;           // (결의 세기: 그림 밝기 무늬를 곱하는 정도, 울퉁불퉁한 결 세기)
uniform vec4 uTxB;           // 경계 섞기: (경계선을 흔드는 폭 m, 알갱이를 따라 번지는 폭 m, 흔드는 무늬의 잦기 1/m, 가장자리 부드러움 m)
uniform vec3 uTxJ;           // 땅 종류끼리의 경계를 알갱이로 미는 양: (높이 m, 민물 거리 m, 풀 구역 무늬)
uniform float uTxMix;        // 1 = 경계 섞기 켬
varying float vIslEdge;      // 바위/땅 경계까지의 거리(m): 바위 쪽 +, 땅 쪽 -
uniform float uTxLine;       // 바위/땅 경계선(경계 섞기를 켰을 때): 0 = 물결(흔들기 + 알갱이), 1 = 부드러운 선, 2 = 각진 선
uniform float uTxLineDbg;    // 확인용(0 = 끔)
varying vec4 vIslSegA, vIslSegB;   // 이 삼각형에서 다시 잴 선 토막(부드러운 선, 각진 선): (시작, 토막 수, 둘째 묶음 시작, 토막 수). 토막 수 0 = 선에서 멂(점마다 잰 값을 씀)
varying vec3 vIslQ;          // 이 자리를 게임 카메라 화면에 놓은 자리(m): 가로, 세로, 깊이
uniform highp sampler2D uTxSeg;   // 다듬은 선의 점들: (화면 가로, 세로, 깊이, 그 점에서 시작하는 토막의 바위 쪽: +1 왼쪽 / -1 오른쪽 / 0 안 보이는 토막). 한 줄 1024 칸
uniform vec3 uTxLineK;       // (처음 경계에서 벗어나도 되는 거리 m, 깊이 확인: 화면 거리 × 이 값 + 다음 값 m 보다 깊이 차가 크면 앞에 있는 다른 면)
vec4 islSegAt(int k) { return texelFetch(uTxSeg, ivec2(k % 1024, k / 1024), 0); }
vec2 islSegN(vec4 a, vec4 b) { vec2 d = b.xy - a.xy; float l = length(d); return l > 1e-6 ? a.w * vec2(-d.y, d.x) / l : vec2(0.0); }
// 다듬은 선까지 화면에서 잰 거리(바위 쪽 +): st 번째 점부터 n 토막 가운데 가장 가까운 토막. 안 보이는 토막·깊이가 크게 다른 자리는 건너뜀(잴 수 없으면 1e4)
// 꺾인 곳(토막 끝)은 다음 토막과 법선을 합쳐 바위 쪽을 정함
float islLineDist(float st, float n, vec3 q) {
  int s0 = int(st + 0.5), nn = int(n + 0.5), bi = -1;
  float bd = 1e9, bt = 0.0; vec2 bq = vec2(0.0), bn = vec2(0.0);
  vec4 a = islSegAt(s0);
  for (int i = 0; i < 32; i++) {
    if (i >= nn) break;
    vec4 b = islSegAt(s0 + i + 1);
    vec2 ab = b.xy - a.xy; float l2 = dot(ab, ab);
    if (a.w != 0.0 && l2 > 1e-12) {
      float t = clamp(dot(q.xy - a.xy, ab) / l2, 0.0, 1.0);
      vec2 dq = q.xy - (a.xy + t * ab); float d = length(dq);
      if (d < bd && abs(q.z - mix(a.z, b.z, t)) <= uTxLineK.y * d + uTxLineK.z) { bd = d; bi = s0 + i; bt = t; bq = dq; bn = islSegN(a, b); }
    }
    a = b;
  }
  if (bi < 0) return 1e4;
  if (bt >= 1.0) bn += islSegN(islSegAt(bi + 1), islSegAt(bi + 2));
  float sd = dot(bq, bn);
  return (bt > 0.0 && bt < 1.0) ? sd : (sd >= 0.0 ? bd : -bd);
}
varying vec3 vIslLine;       // 경계선 다듬기(island-edge.js): 선까지 거리(m 쯤, 바위 쪽 +) — x = 부드러운 선, y = 각진 선 · z = 바위 바탕색 값(땅 면도 바위와 맞닿은 점은 그 바위 값)
varying vec4 vIslRim;        // 바위 면: 그 삼각형의 볼록한 모서리 셋까지의 거리(÷ 테 폭. 모서리가 아니면 9) · 판마다 다른 값(-1~1)
uniform vec4 uTxP;           // 바위 채색 규칙: (판마다 밝기 차 ±, 모서리 밝기 +, 판 가운데 어둡기 -, 얼룩 세기 배수)
uniform vec4 uTxQ;           // (큰 얼룩의 잦기 1/m, 어두운 부분의 잦기 1/m, 어두운 부분의 문턱, 어두운 정도)
uniform float uTxPaint;      // 1 = 바위 채색 규칙 켬
uniform vec4 uTxSt;          // 지층 줄: (줄 자리 간격 m, 줄 어둡기, 줄 굵기(반쯤 진한 폭) m, 띠마다 밝기 ±)
uniform vec4 uTxSt2;         // (큰 물결 m, 잔 물결 m, 아주 큰 기울기 m, 줄이 빠지는 몫(가장 적을 때))
uniform vec4 uTxSt3;         // (줄 자리 흔들기(간격 배), 더 휘는 줄의 몫, 모든 줄이 휘는 정도, -): 휘는 정도 = 둘레보다 튀어나온(+)·들어간(-) m 에 곱함
uniform vec4 uTxSt4;         // (경계 우글우글 m, 우글우글 잦기 1/m, 줄마다 큰 흐름(간격 배), 줄마다 잔 흔들림(간격 배)): 줄을 따라 자리가 바뀜 → 한 띠 안에서도 두께가 바뀜
uniform vec4 uTxSt5;         // (큰 흐름 잦기 1/m, 잔 흔들림 잦기 1/m, 줄 가장자리 부드러움 0~1, -)
uniform vec4 uTxSt6;         // (빠지는 몫의 폭, 더 휘는 줄이 휘는 정도(튀어나온 m 에 곱함), 이웃 줄에 닿을 때 부드러움(간격 배), -)
uniform float uTxStrataOn;   // 1 = 지층 줄 켬
varying float vIslRelief;    // 바위 면이 둘레(0.7m 안)보다 튀어나온(+)·들어간(-) m
float islH1(float k) { return fract(sin(k * 127.1 + 31.7) * 43758.5453); }
float islH2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float islVN1(float x) { float i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); return mix(islH1(i + 0.37), islH1(i + 1.37), f); }      // 값 잡음(0~1, 가벼움)
float islVN2(vec2 p) {
  vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  return mix(mix(islH2(i), islH2(i + vec2(1.0, 0.0)), f.x), mix(islH2(i + vec2(0.0, 1.0)), islH2(i + vec2(1.0, 1.0)), f.x), f.y);
}
/** 지층 줄 k 가 빠질 몫: 천천히 바뀌어서 빠지는 줄이 몰린 곳(두꺼운 띠)과 촘촘한 곳(얇은 띠)이 생김 */
float islStSkip(float k) { return uTxSt2.w + uTxSt6.x * smoothstep(0.3, 0.7, islVN1(k * 0.29 + 11.0)); }
/** 지층 줄 k 의 자리(줄 자리 간격 단위) = 줄 번호 + 줄마다 흔들기 + 줄을 따라 천천히 바뀌는 큰 흐름 + 잔 흔들림(줄마다 따로) */
float islStZ(float k, vec2 xy) {
  return k + (islH1(k) - 0.5) * uTxSt3.x
       + (islVN2(xy * uTxSt5.x + vec2(k * 7.13, k * 3.71)) - 0.5) * 2.0 * uTxSt4.z
       + (islVN2(xy * uTxSt5.y + vec2(k * 5.31 + 0.3, k * 2.17)) - 0.5) * 2.0 * uTxSt4.w;
}
vec3 gTxDx = vec3(0.0), gTxDy = vec3(0.0);      // 화면 한 점이 땅에서 얼마를 덮는지(그림을 읽을 때 씀)
/** 세 방향에서 비춰 입히기(옆·위·앞 평면에 그림을 깔고 면 방향 무게로 섞음): 절벽에서도 그림이 늘어나지 않게 */
vec3 islTri(sampler2D t, vec3 p, vec3 bw, float s) {
  return textureGrad(t, p.zy * s, gTxDx.zy * s, gTxDy.zy * s).rgb * bw.x + textureGrad(t, p.xz * s, gTxDx.xz * s, gTxDy.xz * s).rgb * bw.y + textureGrad(t, p.xy * s, gTxDx.xy * s, gTxDy.xy * s).rgb * bw.z;
}
/** 울퉁불퉁한 결을 세 방향에서(평면마다 그림의 결을 면 방향에 얹어 섞음) → 세계 좌표 면 방향 */
vec3 islTriN(sampler2D t, vec3 p, vec3 bw, vec3 n, float s, float k) {
  vec3 a = textureGrad(t, p.zy * s, gTxDx.zy * s, gTxDy.zy * s).xyz * 2.0 - 1.0, b = textureGrad(t, p.xz * s, gTxDx.xz * s, gTxDy.xz * s).xyz * 2.0 - 1.0, c = textureGrad(t, p.xy * s, gTxDx.xy * s, gTxDy.xy * s).xyz * 2.0 - 1.0;
  a.xy *= k; b.xy *= k; c.xy *= k;
  a = vec3(a.xy + n.zy, abs(a.z) * n.x); b = vec3(b.xy + n.xz, abs(b.z) * n.y); c = vec3(c.xy + n.xy, abs(c.z) * n.z);
  return normalize(a.zyx * bw.x + b.xzy * bw.y + c.xyz * bw.z);
}
#endif
/** p = Blender 좌표(x 오른쪽, y 안쪽, z 위), nz = 면이 위를 향한 정도, fresh = 민물까지 거리(m). gIslKind 에 표면 종류를 남김(2·3 = 풀) */
vec3 islSurface(vec3 p, float nz, float fresh) {
  // 겹치는 횟수는 Blender 보다 줄임: 작은 화면에서 경계가 자잘한 점으로 흩어지지 않고 큼직한 덩어리로 나뉘게.
  // 덜 겹치면 흔들림 폭이 커지므로 Blender 와 같은 폭이 되게 줄여 줌(× 0.655, × 0.825)
  float z = p.z + (islFbm(p * 0.9, 1) - 0.5) * 0.35 * 0.655 + gIslJz;
  float dw = fresh + (islFbm(p * 0.55, 2) - 0.5) * uIslP[5] * 0.825 + gIslJd;
  float kind = islFbm(p * 0.16, 2) > uIslP[8] ? 1.0 : 0.0;         // 마른 땅 / 자갈
  if (dw < uIslP[4]) kind = 2.0;                                   // 물 가까운 곳 = 풀
  if (dw < uIslP[3]) kind = 3.0;                                   // 물 바로 옆 = 짙은 풀
  if (z < uIslP[6]) kind = 5.0;                                    // 낮은 곳 = 모래
  if (p.z + gIslJz < uIslP[7]) kind = 6.0;                                  // 물가 = 젖은 모래
  if (fresh < uIslP[2]) kind = 4.0;                                // 물길 둑
  if (nz < uIslP[0]) kind = 7.0;                                   // 가파른 면 = 바위
  if (nz < uIslP[1]) kind = 8.0;                                   // 절벽
  gIslKind = kind;
#ifdef ISL_SMOOTH
  if (kind > 6.5) return mix(uIslC[8], uIslC[7], smoothstep(uSmRock.x, uSmRock.y, gIslTone));      // 매끈한 방식: 바위는 한 가지 돌(앞면 색 ~ 윗면 색을 서서히). 면마다 문턱으로 딱 가르면 꺾이는 곳마다 삼각형 조각이 드러남
#endif
  if (kind > 1.5 && kind < 3.5) {                                  // 풀: 바탕 구역을 나눠 칠함(끄면 처음 색 두 가지)
    gIslWet = 1.0 - smoothstep(0.0, uIslP[3] * 2.2, dw);
    if (uIslGrassOn > 0.5) return islGrassCol(p, gIslWet);
    return (kind > 2.5 || gIslMoss > 0.5) ? uIslC[3] : uIslC[2];
  }
  return uIslC[int(kind + 0.5)];
}
`;

  // 바다: 물가까지 거리 지도(export_slice.py 가 만든 흑백 그림)로 물거품 줄 → 얕은 물 → 중간 → 깊은 물 띠를 나눔. 경계는 살짝 일렁임
  const SEA_PARS = NOISE + /* glsl */`
uniform sampler2D uSeaMap;
uniform vec4 uSeaBox;       // 지도가 덮는 곳: x0, y0, 1/가로, 1/세로 (Blender 좌표)
uniform vec2 uSeaRange;     // 밝기 0 → 이 거리(m), 밝기 1 → 이 거리
uniform vec3 uSeaC[3];      // 물거품, 얕은 물, 중간 (깊은 물 = 재질 색)
uniform vec3 uSeaD;         // 띠 경계 거리(m): 물거품, 얕은 물, 중간
uniform float uIslTime;
vec3 islSea(vec3 deep, vec3 p) {
  vec2 uv = (p.xy - uSeaBox.xy) * uSeaBox.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return deep;
  float d = mix(uSeaRange.x, uSeaRange.y, texture2D(uSeaMap, uv).r);
  float w = islPerlin(vec3(p.xy * 0.9, uIslTime * 0.35)) ;             // 경계 일렁임(-1~1)
  float breath = sin(uIslTime * 1.1 + p.x * 0.7 + p.y * 0.4) * 0.035;   // 물거품이 들락날락
#ifdef ISL_SMOOTH
  {                                                                    // 매끈한 방식: 띠를 끊지 않고 서서히(물거품 줄만 또렷하게)
    float e1 = uSeaD.x + w * 0.05 + breath, e2 = uSeaD.y + w * 0.28, e3 = uSeaD.z + w * 0.55;
    vec3 c = mix(uSeaC[1], uSeaC[2], smoothstep(e1, e2, d));
    c = mix(c, deep, smoothstep(e2 * 0.7, e3 * 1.3, d));
    return mix(uSeaC[0], c, smoothstep(e1 - 0.015, e1 + 0.03, d));
  }
#endif
  if (d < uSeaD.x + w * 0.05 + breath) return uSeaC[0];
  if (d < uSeaD.y + w * 0.28) return uSeaC[1];
  if (d < uSeaD.z + w * 0.55) return uSeaC[2];
  return deep;
}
`;
  const SEA = { uSeaMap: { value: null }, uSeaBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uSeaRange: { value: new THREE.Vector2(-0.5, 3.5) },
    uSeaC: { value: [hex3('#FAFFFF'), hex3('#C2EEEE'), hex3('#A8E0EC')] }, uSeaD: { value: new THREE.Vector3(0.11, 0.62, 1.7) }, uIslTime: { value: 0 } };

  function patch(m, terrain, sea = false, turf = false) {
    if (SMOOTH) m.defines = { ...(m.defines || {}), ISL_SMOOTH: '' };
    mats.add(m); m.addEventListener('dispose', () => mats.delete(m));
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      const rockp = !!m.userData.islRockProp;      // 덧붙인 바위: 색 = 벽과 같은 돌(둥글린 면 방향으로 앞면 색 ~ 윗면 색), 맞닿는 곳 그늘은 지형 높이 지도(uRkH)에서 그리는 점마다 계산
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_toon_pars_fragment>', PARS + (terrain || turf ? TERRAIN_PARS : sea ? SEA_PARS : rockp ? 'varying float vRkTone;\nvarying float vRkCav;\nvarying vec3 vRkWp;\nuniform vec4 uRockProp, uRkBox;\nuniform vec3 uRkAo;\nuniform sampler2D uRkH;\n' : ''));
      if (!terrain && !turf && !sea && !rockp) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0));');      // 작은 면의 점 색은 가장자리에서 0 아래로 넘칠 수 있음(겹쳐 찍기 4번): 그대로 두면 검은 점이 됨
      if (m.defines && 'ISL_TUFT' in m.defines) sh.fragmentShader = sh.fragmentShader.replace('varying vec4 vIslData;', 'varying vec4 vIslData;\nvarying float vTuftH;\nuniform float uIslTuftA;')
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = uIslTuftA;');      // 카메라 필터용 표시(기본 1 = 전과 같음)
      if (sea) {
        Object.assign(sh.uniforms, SEA);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIslWp;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIslWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_toon_fragment>', /* glsl */`
ToonMaterial material;
material.diffuseColor = islSea(islToScreen(diffuseColor.rgb), vec3(vIslWp.x, -vIslWp.z, vIslWp.y));
`);
      } else if (terrain) {
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec2 aIslData;\nattribute vec2 aIslData2;\nattribute float aIslUp;\nvarying vec3 vIslWp;\nvarying float vIslUp;\nvarying vec4 vIslData;\n#ifdef ISL_SMOOTH\nattribute float aIslTone;\nvarying float vIslTone;\n#endif\n#ifdef ISL_TEX\nattribute float aIslEdge;\nvarying float vIslEdge;\nattribute vec3 aIslLine;\nvarying vec3 vIslLine;\nattribute vec4 aIslSegA, aIslSegB;\nvarying vec4 vIslSegA, vIslSegB;\nvarying vec3 vIslQ;\nuniform vec3 uTxAx, uTxBx, uTxVw;\nattribute vec4 aIslRim;\nvarying vec4 vIslRim;\nattribute float aIslRelief;\nvarying float vIslRelief;\n#endif')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIslWp = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvIslUp = aIslUp;\nvIslData = vec4(aIslData, aIslData2);\n#ifdef ISL_SMOOTH\nvIslTone = aIslTone;\n#endif\n#ifdef ISL_TEX\nvIslEdge = aIslEdge;\nvIslLine = aIslLine;\nvIslSegA = aIslSegA;\nvIslSegB = aIslSegB;\nvIslQ = vec3(dot(transformed, uTxAx), dot(transformed, uTxBx), dot(transformed, uTxVw));\nvIslRim = aIslRim;\nvIslRelief = aIslRelief;\n#endif');
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_toon_fragment>', /* glsl */`
ToonMaterial material;
bool islStone = vIslData.w > 1.5 && vIslData.w < 2.5;      // 다시 빚은 돌의 면(표시 2)
bool islNotch = vIslData.w > 2.5;                           // 홈이 윗면을 파고든 자리의 면(표시 3)
float islUp = islStone ? min(vIslUp, uIslP[0] - 0.01) : vIslUp;      // 다시 빚은 돌의 면은 누워 있어도 바위로 침 → 풀·모래 색이 아니라 밝은 바위 윗면
vec3 islPos = vec3(vIslWp.x, -vIslWp.z, vIslWp.y);
float islFresh = vIslData.x * uIslFreshMax;
gIslAo = vIslData.z;
// 윗면 가장자리의 바위 테: 땅 면과, 홈이 윗면을 파고든 자리의 면에 칠한다(다시 빚은 돌의 면은 그대로)
bool islTop = islNotch || (!islStone && vIslUp >= uIslP[0]);
float rim = 0.0;
if (uRimOn > 0.5 && islRimRead(islPos)) {
  float below = gRimZ - islPos.z;                             // 그 자리 벽 윗모서리에서 얼마나 내려왔나(m)
  if (islTop) { if (abs(below) <= uRimP.w) rim = islRimKind(); }      // 같은 자리 아래쪽의 해변 같은 다른 높이는 빼고
  else if (uRimDetail > 0.5 && !islStone && gRimBand < 0.0 && below > -0.04 && below < 0.8) {
    // 벽 앞면의 위쪽(윗면과 이어지는 곳): 윗면 색이 모서리를 넘어 조금 내려오고, 그 아래는 한 단계 밝은 띠.
    // 덩어리의 해 쪽 끝으로 갈수록 깊게 → 경계가 비스듬한 계단이 됨(둥근 덩어리가 위·해 쪽에서 빛을 받은 모양)
    islRimRead2(islPos);
    float tl = dot(uIslSunXY, gRimDir) >= 0.0 ? gRimT : 1.0 - gRimT;        // 0 = 해 반대쪽 끝, 1 = 해 쪽 끝
    float w1 = islFbm(vec3(islPos.xy * 2.3, 3.7), 2), w2 = islFbm(vec3(islPos.xy * 1.4, 8.1), 2);
    float spill = uRimJoin.x * mix(uRimJoin.z, 1.0, tl) * (0.4 + 1.2 * w1);
    float light = spill + uRimJoin.y * mix(uRimJoin.w, 1.0, tl) * (0.5 + 1.0 * w2);
    if (below < spill) { islUp = uIslP[0] - 0.01; gIslCap = 1.0; }
    else if (below < light) gIslLvAdd = 1.0;
  }
}
if (rim > 0.5 && rim < 2.5) {                                 // 덩어리 윗면·틈 = 바위
  islUp = uIslP[0] - 0.01; gIslCap = 1.0;
  if (rim < 1.5 && uRimDetail > 0.5) {
    islRimRead2(islPos);
    float back = -gRimBand, side = -gRimCap;                  // 테의 뒤쪽 선에서 들어온 거리 · 가장 가까운 윗면 가장자리까지
    float tl = dot(uIslSunXY, gRimDir) >= 0.0 ? gRimT : 1.0 - gRimT;
    // ① 이끼: 뒤쪽(풀 쪽)에서 들쭉날쭉 넘어옴. 덩어리마다 양이 다름. 뒤가 풀일 때만
    islSurface(islPos, 1.0, islFresh);
    if (gIslKind > 1.5 && gIslKind < 3.5) {
      float m1 = islFbm(vec3(islPos.xy * 1.15, 5.0), 2), m2 = islFbm(vec3(islPos.xy * 4.5, 9.0), 1);
      float amt = smoothstep(uRimMoss.z, uRimMoss.w, m1) * (0.3 + 1.0 * gRimSeed);
      // 이끼가 있는 곳은 화면에서 한 칸 남짓은 되게(더 가늘면 점선처럼 끊김: 누운 면이라 한 칸 = 땅에서 약 1.6칸 거리), 없는 곳은 아예 없이
      float mossD = amt > 0.03 ? max((uRimMoss.x + uRimMoss.y * amt) * (0.7 + 0.6 * m2), 1.6 * uRimPx) : 0.0;
      if (back < mossD) gIslMoss = 1.0;
    }
    // ③ 홈: 틈이 앞으로 갈수록 벌어지고(V 모양의 짙은 곳), 해 반대쪽 가장자리는 그늘 → 반그늘 띠(앞으로 갈수록 넓게, 화면에서 한 칸은 되게)
    if (back - side > 0.03) {
      float fr = clamp(back / 0.4, 0.0, 1.0);
      if (side < uRimGroove.x * fr) rim = 2.0;
      else if (gIslMoss < 0.5 && tl < 0.5) {
        float w = uRimGroove.x * fr + max(mix(uRimGroove.y, uRimGroove.z, fr), uRimGroove.w * uRimPx);
        if (side < w) gIslCapLv = side < uRimGroove.x * fr + (w - uRimGroove.x * fr) * 0.4 ? 0.0 : 1.0;
      }
    }
  }
  if (rim > 1.5) gIslMoss = 0.0;                              // 벌어진 틈은 이끼로 덮지 않음
  if (gIslMoss > 0.5) islUp = 1.0;                            // 이끼 = 풀 색(둘레 풀보다 짙게), 밝기는 윗면처럼 한 가지
} else if (rim > 2.5 && islNotch) { islUp = 1.0; gIslCap = 1.0; }      // 테 뒤로 삐져나온 홈 자리 = 둘레 땅과 같은 색으로 덮음(풀밭에 어두운 쐐기가 남지 않게)
#ifdef ISL_SMOOTH
gIslTone = (gIslCap > 0.5 || islStone) ? 1.0 : vIslTone;      // 칠한 덩어리 윗면·다시 빚은 돌 = 윗면 색
#endif
material.diffuseColor = islSurface(islPos, islUp, islFresh);
#ifdef ISL_TEX
if (uIslDebug < 3.5) {      // 지형 텍스처(2026-12-13 시험): 바탕색(지금 팔레트)에 그림의 밝기 무늬를 곱하고, 면 방향에 울퉁불퉁한 결을 얹음. 풀포기를 심을 자리 지도(debug 4)를 찍을 때는 건너뜀 → 풀포기 자리는 그대로
  gTxDx = dFdx(vIslWp) + vec3(1e-5, 2e-5, 3e-5); gTxDy = dFdy(vIslWp) + vec3(3e-5, 1e-5, 2e-5);      // 아주 작은 값을 더함: 한 평면에서 기울기가 딱 0 이면 그림 읽기가 깨지는 그래픽 장치가 있음(면이 통째로 하얗게 나옴)
  vec3 txN = normalize(inverseTransformDirection(normal, viewMatrix));
  vec2 txQd = fwidth(vIslQ.xy);      // 화면 점 한 칸의 크기(m): 경계선 다듬기에서 선 가장자리를 부드럽게 할 폭
  vec3 txB = pow(abs(txN), vec3(4.0)); txB /= txB.x + txB.y + txB.z;
  float txR = gIslKind > 6.5 ? 1.0 : 0.0, txKg = gIslKind;      // 바위인 정도(0 땅 ~ 1 바위) · 땅 쪽의 종류
  if (uTxLineDbg > 2.5) { gl_FragColor = vec4(txR, 1.0 - txR, uTxLineDbg > 3.5 ? clamp(abs(vIslEdge) * 2.0, 0.0, 1.0) : 0.0, 1.0); return; }      // 확인용: 3 = 바위/땅 나누기 그대로, 4 = + 경계까지 면을 따라 잰 거리(파랑)
  vec3 txCr = material.diffuseColor, txCg = material.diffuseColor;
  if (uTxMix > 0.5) {
    // 경계 섞기(2026-12-13 사용자: 경계가 섞이게, 2 + 3 만): ③ 바위/땅 경계선을 큰 무늬로 흔들고 ② 그 가장자리는 알갱이가 튀어나온 곳부터 번지게.
    // 면이 아니라 그리는 점마다 정함: 경계까지의 거리(vIslEdge) + 흔들기 + 알갱이 → 삼각형 모서리 모양이 사라짐
    float txG = clamp((islTri(uTxC[1], vIslWp, txB, uTxS.y).g - 0.502) * 14.0, -1.0, 1.0);
    if (uTxLine > 0.5) {
      // 경계선 다듬기(2026-12-13 사용자: 선을 깔끔하게 — 암벽 곡선을 따라 부드러운 선 / 암벽이 끝나는 선까지 꽉 채워 각지게):
      // 점마다 잰 '다듬은 선까지 거리'의 0 이 경계. 흔들기·알갱이 번짐 없이 화면 점 한 칸 폭으로만 부드럽게
      // 선 가까이의 삼각형은 그리는 점마다 다듬은 선을 그대로 잼(부드러운 선은 매끄럽게, 각진 선은 곧고 꺾인 곳은 또렷하게), 먼 삼각형은 점마다 잰 값
      float txL = uTxLine > 1.5 ? vIslLine.y : vIslLine.x;
      vec4 txS = uTxLine > 1.5 ? vIslSegB : vIslSegA;
      float txE = vIslEdge + (txR > 0.5 ? 0.002 : -0.002);      // 처음 경계까지 면을 따라 잰 거리(세 꼭짓점이 모두 경계 위인 삼각형은 그 삼각형 쪽으로)
      if (txS.y > 0.5) {
        float d1 = islLineDist(txS.x, txS.y, vIslQ);
        if (txS.w > 0.5) { float d2 = islLineDist(txS.z, txS.w, vIslQ); if (abs(d2) < abs(d1)) d1 = d2; }      // 경계의 두 갈래가 걸친 삼각형: 더 가까운 갈래
        txL = d1 < 1e3 ? d1 : txE;      // 잴 수 없으면(안 보이는 경계·앞에 다른 면) 처음 경계 그대로
      }
      txL = clamp(txL, txE - uTxLineK.x, txE + uTxLineK.x);      // 처음 경계에서 멀리 벗어나지 않게(화면에서 겹쳐 보이는 다른 곳의 선 때문에 생기는 얼룩 막기)
      float txA = 0.7 * max(max(txQd.x, txQd.y), 1e-5);      // 화면 점 한 칸만큼만 부드럽게
      txR = smoothstep(-txA, txA, txL);
      if (uTxLineDbg > 0.5) { float pv = uTxLine > 1.5 ? vIslLine.y : vIslLine.x; gl_FragColor = vec4(txR, uTxLineDbg > 1.5 ? step(0.0, pv) : 1.0 - txR, txS.y > 0.5 ? 0.8 : 0.0, 1.0); return; }      // 확인용: 빨강 = 바위, 초록 = 땅(2 = 점마다 잰 값), 파랑 = 그리는 점마다 잰 삼각형
      if (gIslCap < 0.5 && !islStone) gIslTone = vIslLine.z;      // 선이 땅 면으로 들어간 곳의 바위색 = 맞닿은 벽의 색(윗면 크림색 띠가 생기지 않게)
    } else {
      float txW = (islFbm(islPos * uTxB.z + vec3(3.1, 7.7, 1.3), 2) - 0.5) * 2.0;
      txR = smoothstep(-uTxB.w, uTxB.w, vIslEdge + txW * uTxB.x + txG * uTxB.y);
    }
    gIslJz = txG * uTxJ.x; gIslJd = txG * uTxJ.y; gIslJn = txG * uTxJ.z;      // 풀·흙·모래·풀 구역끼리의 경계도 알갱이를 따라
    if (txR < 1.0) { txCg = islSurface(islPos, 1.0, islFresh); txKg = gIslKind; }
    if (txR > 0.0) txCr = islSurface(islPos, uIslP[0] - 0.01, islFresh);
    gIslJz = 0.0; gIslJd = 0.0; gIslJn = 0.0;
  }
  if (uTxPaint > 0.5 && txR > 0.0) {
    // 바위 채색 규칙(2026-12-02 두 바위 팩의 그림에서 잰 것을 2026-12-13 에 옮김). 그림이 아니라 자리마다 계산 → 같은 무늬가 되풀이되지 않음. 색조는 그대로, 밝기만
    //  ③ 얼룩은 클수록 진하게(큰 얼룩 ±6%, 중간은 그 3분의 1) ④ 어두운 부분 = 면의 4분의 1쯤·10~15% 어둡게·들쭉날쭉 ⑤ 경계는 모두 번지게(또렷한 얼룩 없음)
    float pBig = islFbm(islPos * uTxQ.x, 2) - 0.5, pMid = islFbm(islPos * uTxQ.x * 2.7 + vec3(11.3, 4.1, 7.9), 1) - 0.5;
    float pK = 1.0 + (pBig * 0.24 + pMid * 0.06) * uTxP.w;
    float pDk = islFbm(islPos * uTxQ.y + vec3(5.7, 1.9, 8.3), 2) + pBig * 0.5;
    pK *= 1.0 - uTxQ.w * uTxP.w * (1.0 - smoothstep(uTxQ.z - 0.07, uTxQ.z + 0.07, pDk));      // 경계를 넓게 번지게(좁으면 색종이를 붙인 것처럼 보임: 2026-12-02 에 겪은 것)
    if (vIslUp < uIslP[0]) {      // 바위 면에서만: ① 판마다 기본 밝기가 다름 ② 모서리는 밝고(그라데이션) 판 가운데는 살짝 어두움
      pK *= 1.0 + vIslRim.w * uTxP.x;
      pK *= 1.0 + mix(uTxP.y, -uTxP.z, smoothstep(0.0, 1.0, min(vIslRim.x, min(vIslRim.y, vIslRim.z))));
    }
    txCr = clamp(txCr * pK, 0.0, 1.0);
  }
  if (uTxStrataOn > 0.5 && txR > 0.0) {
    // 지층 줄(2026-12-13, 사용자: 파스텔 구름 섬 무늬 따와봐도 좋을 듯 → 바위 옆면의 지층 줄부터). 그 영상에서 잰 것(그림은 쓰지 않고 그리는 법만):
    //  줄은 둘레보다 어둡고 가늚 · 줄 사이 띠마다 밝기 ± · 물결치며 이어지다 군데군데 끊김 · 위를 향한 면에는 없음
    // 2판: 줄이 빠지는 몫이 높이 따라 천천히 바뀜(두꺼운 띠·얇은 띠), 경계 우글우글, 튀어나온 곳은 아래로·들어간 곳은 위로 휘는 줄
    // 3판: 진하기 1.5배, 가운데만 진하고 양옆으로 서서히 옅어지는 굵은 줄, 줄마다 자리가 줄을 따라 바뀜(islStZ → 한 띠 안에서도 두께 차이)
    // 4판(같은 날 사용자: 휘는 줄 5줄 중 하나 훨씬 더 크게, 얇은 띠 수를 줄이고, 영상처럼 깔끔하면서 선은 불규칙하게,
    //   곡선이 이웃과 닿아도 되지만 넘어가지 않게, 닿으면 어느 정도 닿은 채 이어지다 떨어지게):
    //  · 줄 자리 간격을 넓히고(빠지는 몫은 줄임) 흔들기를 키움 → 얇은 띠가 드물고 띠 두께는 고르게 다름
    //  · 줄을 따라 바뀌는 자리를 키움(선이 더 불규칙)
    //  · 다섯 줄에 하나는 줄마다 따로 훨씬 크게 휨: 이웃 줄(휘기 전 자리)까지만 가고 거기서 멈춤 → 닿은 채 이어지다 떨어짐, 넘어가지 않음
    //    (이웃 줄이 같은 쪽으로 더 휘더라도 휘기 전 자리까지만 가므로 줄끼리 엇갈리지 않음)
    //  · 닿은 두 줄은 한 줄로 그리고, 띠 밝기는 '그 자리 아래에 있는 가장 위 줄'로 정함(닿은 곳에서 띠 색이 틀리지 않게)
    //  자리마다 계산(되풀이 없음), 멀어서 줄이 한 점보다 가늘면 그만큼 옅게(반짝임 막기)
    float sS = uTxSt.x;
    float sZ = islPos.z + (islFbm(vec3(islPos.xy * 0.55, 1.7), 2) - 0.5) * uTxSt2.x + (islFbm(vec3(islPos.xy * 2.1, 4.3), 1) - 0.5) * uTxSt2.y
             + (islFbm(vec3(islPos.xy * 0.12, 7.0), 1) - 0.5) * uTxSt2.z + vIslRelief * uTxSt3.z
             + (islFbm(vec3(islPos.xy * uTxSt4.y, islPos.z * 3.0 + 2.2), 1) - 0.5) * 2.0 * uTxSt4.x;
    float sU = sZ / sS, sK0 = floor(sU), sBd = 1e3;
    // 1) 보이는 줄을 기본 자리(줄마다 흔들기만)로 모으고, 가장 가까운 줄을 찾음
    float sVk[15];
    for (int i = 0; i < 15; i++) sVk[i] = 0.0;
    int sN = 0, sNi = 0;
    for (int j = -7; j <= 7; j++) {
      float k = sK0 + float(j);
      if (islH1(k + 17.3) < islStSkip(k)) continue;
      float dd = abs(sU - (k + (islH1(k) - 0.5) * uTxSt3.x));
      if (dd < sBd) { sBd = dd; sNi = sN; }
      sVk[sN] = k; sN++;
    }
    // 2) 그 둘레 보이는 줄 일곱(아래 셋·가까운 줄·위 셋)의 진짜 자리(줄을 따라 바뀌는 흐름 포함, 더 휘기 전)
    float sL[7], sZu[7], sZf[7];
    for (int i = 0; i < 7; i++) {
      int ix = sNi - 3 + i;
      bool ok = ix >= 0 && ix < sN;
      float k = ok ? sVk[clamp(ix, 0, 14)] : sK0 + (ix < 0 ? -30.0 : 30.0) + float(ix);
      sL[i] = k; sZu[i] = ok ? islStZ(k, islPos.xy) : k;
    }
    // 3) 다섯 줄에 하나는 훨씬 더 휨(튀어나온 곳은 아래로·들어간 곳은 위로). 이웃 줄의 휘기 전 자리에 닿으면 거기 머묾(부드럽게 닿고 떨어짐)
    float sDb = -vIslRelief * uTxSt6.y / sS, sKs = uTxSt6.z;
    sZf[0] = sZu[0]; sZf[6] = sZu[6];
    for (int i = 1; i <= 5; i++) {
      float z = sZu[i];
      if (islH1(sL[i] + 71.3) < uTxSt3.y) {
        float room = max(sDb < 0.0 ? z - sZu[i - 1] : sZu[i + 1] - z, 0.0), am = abs(sDb);
        float h = max(sKs - abs(am - room), 0.0) / sKs;
        z += sign(sDb) * max(min(am, room) - h * h * sKs * 0.25, 0.0);
      }
      sZf[i] = z;
    }
    // 4) 가장 가까운 줄 자리, 그 위 띠·아래 띠(닿은 줄은 같은 자리 → 그 가운데 가장 위 줄이 위 띠)
    float zN = sZf[1], sD = abs(sU - sZf[1]);
    for (int i = 2; i <= 5; i++) { float d = abs(sU - sZf[i]); if (d < sD) { sD = d; zN = sZf[i]; } }
    float kA = sL[0] - 1.0, kB = sL[0] - 1.0;
    for (int i = 0; i <= 6; i++) { if (sZf[i] <= zN + 1e-3) kA = sL[i]; if (sZf[i] < zN - 1e-3) kB = sL[i]; }
    // 5) 줄 그리기: 가까이 있는 줄마다(닿은 줄은 겹쳐 하나로 보임). 가운데만 진하고 양옆으로 서서히 옅어짐
    float sFw = max(fwidth(sZ), 1e-5), sH = uTxSt.z * 0.5, sF = max(2.0 * uTxSt5.z * sH, sFw), sC = max(sH - 0.5 * sF, 0.0), sLine = 0.0;
    for (int i = 1; i <= 5; i++) {
      float d = abs(sU - sZf[i]) * sS;
      if (d < sC + sF) {
        float l = (1.0 - smoothstep(sC, sC + sF, d)) * (0.6 + 0.8 * islH1(sL[i] + 5.1))       // 줄마다 진하기 다름
                * smoothstep(0.30, 0.42, islFbm(vec3(islPos.xy * 0.9 + vec2(sL[i] * 3.1, sL[i] * 1.7), 2.9), 2));   // 군데군데 끊김
        sLine = max(sLine, l);
      }
    }
    sLine *= min(1.0, uTxSt.z / sFw);
    float sBw = max(fwidth(sU), sH / sS);
    float sB = mix(islH1(kB + 41.0), islH1(kA + 41.0), smoothstep(-sBw, sBw, sU - zN)) - 0.5;            // 줄 아래·위 띠의 밝기(줄 폭에 걸쳐 서서히 바뀜)
    float sK = 1.0 + sB * 2.0 * uTxSt.w - uTxSt.y * sLine;
    txCr = clamp(txCr * mix(1.0, sK, 1.0 - smoothstep(0.45, 0.75, txN.y)), 0.0, 1.0);                       // 위를 향한 면에서는 사라짐
  }
  vec3 txC = vec3(0.0), txW3 = vec3(0.0);
  if (txR > 0.0) { txC += txR * txCr * mix(vec3(1.0), islTri(uTxC[0], vIslWp, txB, uTxS.x) * (255.0 / 128.0), uTxK.x); txW3 += txR * islTriN(uTxN[0], vIslWp, txB, txN, uTxS.x, uTxK.y); }
  if (txR < 1.0) {
    vec3 c, w;
    if (txKg > 1.5 && txKg < 3.5 || gIslMoss > 0.5) { c = islTri(uTxC[1], vIslWp, txB, uTxS.y); w = islTriN(uTxN[1], vIslWp, txB, txN, uTxS.y, uTxK.y); }
    else if (txKg > 4.5 && txKg < 6.5) { c = islTri(uTxC[3], vIslWp, txB, uTxS.w); w = islTriN(uTxN[3], vIslWp, txB, txN, uTxS.w, uTxK.y); }
    else { c = islTri(uTxC[2], vIslWp, txB, uTxS.z); w = islTriN(uTxN[2], vIslWp, txB, txN, uTxS.z, uTxK.y); }
    txC += (1.0 - txR) * txCg * mix(vec3(1.0), c * (255.0 / 128.0), uTxK.x); txW3 += (1.0 - txR) * w;
  }
  material.diffuseColor = clamp(txC, 0.0, 1.0);
  normal = normalize((viewMatrix * vec4(normalize(txW3), 0.0)).xyz);
  if (uTxMix > 0.5) { islUp = txR > 0.5 ? min(islUp, uIslP[0] - 0.01) : max(islUp, uIslP[0]); gIslKind = txR > 0.5 ? 7.0 : txKg; }
}
#endif
gIslRock = islUp < uIslP[0] ? 1.0 : 0.0; gIslGround = 1.0 - gIslRock;
gIslGrass = (gIslGround > 0.5 && gIslKind > 1.5 && gIslKind < 3.5 && uIslGrassOn > 0.5) ? 1.0 : 0.0;
#ifdef ISL_SMOOTH
gIslCrev = (rim > 1.5 && rim < 2.5) ? 1.0 : rim > 0.5 ? 0.0 : vIslData.y;      // 세로 틈 정도(점마다 미리 잰 값) · 윗면 덩어리 사이 틈 = 가장 깊게
#ifdef ISL_TEX
gIslCrev = 0.0;      // 원래 지형 + 텍스처(2026-12-13 사용자: 풀과 만나는 부분의 듬성듬성 이상한 그림자 없애기): 홈이 없는 지형이라 이 값이 벽 윗모서리 둘레(풀밭·바위 어깨)에 짙은 얼룩으로만 나왔음 → 쓰지 않음
#endif
if (islStone) gIslCrev = clamp((gIslCrev - uIslStoneCrev) / (1.0 - uIslStoneCrev), 0.0, 1.0);
#endif
// 풀결(세운 풀 그림)을 심을 자리 지도(island-turf.js 가 위에서 내려다보고 찍어 감): 빨강 = 풀 면(바위 테의 돌 윗면은 빼고, 돌 위로 넘어온 이끼 자리는 넣음), 초록 = 높이, 파랑 = 이끼 자리, 투명도 자리 = 풀 바탕 구역 번호((번호 + 0.5) / 4)
if (uIslDebug > 3.5) { gl_FragColor = vec4(gIslGrass > 0.5 && (gIslCap < 0.5 || gIslMoss > 0.5) ? 1.0 : 0.0, clamp(vIslWp.y / 16.0 + 0.25, 0.0, 1.0), gIslMoss > 0.5 ? 1.0 : 0.0, gIslGrass > 0.5 ? (islGrassZone(islPos, gIslWet) + 0.5) / 4.0 : 1.0); return; }
`);
      } else if (turf) {
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec4 aTurf;\nattribute vec2 aTurfFoot;\nvarying vec3 vIslWp;\nvarying float vIslUp;\nvarying vec4 vIslData;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIslWp = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvIslUp = 1.0;\nvIslData = aTurf;')
          // 그림자는 조각이 선 자리의 땅에 드리운 것을 받음(세운 그림의 높이·앞뒤로 당긴 만큼 어긋나면 그림자가 조각조각 흩어짐)
          .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#ifdef USE_SHADOWMAP\n#ifdef ISL_TUFT\nworldPosition.xyz = vec3(aTurf.x, aTurf.z + 0.02, -aTurf.y);\n#else\nworldPosition.yz = aTurfFoot;\n#endif\n#endif');
        if (m.defines && 'ISL_TUFT' in m.defines) sh.vertexShader = sh.vertexShader.replace('varying vec4 vIslData;', 'varying vec4 vIslData;\nvarying float vTuftH;').replace('vIslData = aTurf;', 'vIslData = aTurf;\nvTuftH = uv.y;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_toon_fragment>', /* glsl */`
ToonMaterial material;
float islTw = vIslData.w;
if (islTw > 1.5) { gIslMoss = 1.0; islTw -= 2.0; }             // 돌 위로 넘어온 이끼 자리에 선 조각(island-turf 가 2 를 더해 둠): 그 자리에 칠한 색(둘레 풀보다 짙은 초록)을 띰
islSurface(vIslData.xyz, 1.0, islTw * uIslFreshMax);          // 물 가까운 정도(gIslWet)를 얻으려고 부름
material.diffuseColor = islGrassCol(vIslData.xyz, gIslWet);
#ifdef TURF_TONE
material.diffuseColor *= diffuseColor.rgb * (255.0 / 128.0);   // 밝기 단계가 있는 풀 그림: 그림의 색 자리에 적힌 값(128 = 1배)을 바탕색에 곱함
#endif
#ifdef ISL_TUFT
material.diffuseColor = min(material.diffuseColor * mix(0.86, 1.0 + uSmP.w, vTuftH) + vec3(0.05, 0.045, 0.0) * vTuftH, vec3(1.0));   // 3D 풀포기: 밑동은 땅보다 조금 어둡게, 끝은 밝고 노랗게
#endif
gIslGround = 1.0; gIslGrass = 1.0;                              // 그늘 = 풀 바탕과 같은 규칙(색 × 그늘 빛)
`);
      } else if (rockp) {
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float aRkTone;\nattribute float aRkCav;\nvarying float vRkTone;\nvarying float vRkCav;\nvarying vec3 vRkWp;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRkTone = aRkTone;\nvRkCav = aRkCav;\nvRkWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_toon_fragment>', /* glsl */`
ToonMaterial material;
material.diffuseColor = mix(uIslC[8], uIslC[7], smoothstep(uRockProp.x, uRockProp.y, vRkTone));
// 맞닿는 곳 그늘: 이 자리 아래 땅까지의 높이가 낮을수록, 그리고 둘레의 지형이 이 자리보다 높으면(= 벽이 가까이 있음) 가까울수록 어둡게.
// 벽 쪽은 여덟 방향으로 세 거리씩 재서 방향마다 가장 가까이 막힌 정도를 평균 → 띠가 지지 않고 서서히, 오목한 구석은 더 어둡게
vec2 rkUv = (vRkWp.xz - uRkBox.xy) * uRkBox.zw;
float rkG = 1.0 - smoothstep(0.0, uRkAo.x, vRkWp.y - texture2D(uRkH, rkUv).r), rkW = 0.0;
for (int i = 0; i < 8; i++) {
  float an = float(i) * 0.7853982 + 0.3; vec2 d = vec2(cos(an), sin(an)) * uRkBox.zw; float m = 0.0;
  for (int k = 1; k <= 3; k++) {
    float fr = float(k) / 3.0;
    m = max(m, smoothstep(0.02, 0.16, texture2D(uRkH, rkUv + d * (uRkAo.y * fr)).r - vRkWp.y) * (1.0 - 0.75 * fr * fr));
  }
  rkW += m;
}
float rkA = max(rkG, min(rkW / 3.2, 1.0));
// 바위의 틈·금: 바탕색부터 어둡게(빛을 받아도 밝아지지 않게)
float rkC = smoothstep(0.22, 0.62, vRkCav) * uRkAo.z;
material.diffuseColor = mix(material.diffuseColor, uIslC[8] * vec3(0.46, 0.42, 0.50), rkC);
gIslRock = 1.0; gIslAo = rkA * uRockProp.z; gIslCrev = max(rkC, rkA * uRockProp.w);
`);
      } else {
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_toon_fragment>', /* glsl */`
ToonMaterial material;
material.diffuseColor = islToScreen(diffuseColor.rgb);
`);
      }
    };
    m.customProgramCacheKey = () => 'island-look-14' + (terrain ? '-terrain' : sea ? '-sea' : turf ? '-turf' : '') + (m.defines && m.defines.TURF_TONE ? '-tone' : '') + (SMOOTH ? '-smooth' : '') + (m.defines && 'ISL_TUFT' in m.defines ? '-tuft' : '') + (m.userData.islRockProp ? '-rockprop' : '') + (m.defines && 'ISL_TEX' in m.defines ? '-tex' : '');
    m.userData.islandLook = true;
    return m;
  }
  /** 지형 재질: 바탕색을 표면 규칙으로 정함. 점 속성 aIslData(민물 거리, 세로 틈)·aIslData2(둘레 가림, 선 표시)가 있어야 함 */
  const terrainMaterial = () => patch(new THREE.MeshToonMaterial({ color: '#ffffff' }), true);
  /** 텍스처를 입힌 지형 재질(2026-12-13 시험): terrainMaterial 과 같고, 그 위에 바위·풀·흙·모래 그림을 세 방향에서 입힘. setTerrainTex 를 먼저 부를 것 */
  const texMaterial = () => { const m = new THREE.MeshToonMaterial({ color: '#ffffff' }); m.defines = { ISL_TEX: '' }; return patch(m, true); };
  /** 지형 텍스처 넣기: maps = { c:[바위, 풀, 흙, 모래], n:[같은 차례] }, meters = 그림 한 장이 덮는 m(같은 차례) */
  function setTerrainTex(maps, meters) {
    U.uTxC = { value: maps.c }; U.uTxN = { value: maps.n };
    U.uTxS = { value: new THREE.Vector4(...meters.map((m) => 1 / m)) };
    U.uTxK = U.uTxK || { value: new THREE.Vector2(1, 1) };
    U.uTxB = U.uTxB || { value: new THREE.Vector4(0.12, 0.02, 2.2, 0.012) };      // 알갱이를 따라 번지는 폭: 1판 0.05m → 0.02m(2026-12-13 사용자: 암벽 꺾이는 부분 깔끔하게 → 경계의 풀·바위 점박이를 줄임)
    U.uTxJ = U.uTxJ || { value: new THREE.Vector3(0.03, 0.30, 0.035) };
    U.uTxMix = U.uTxMix || { value: 1 };
    U.uTxLine = U.uTxLine || { value: 1 };       // 경계선: 1 = 부드러운 선(기본), 2 = 각진 선, 0 = 물결(전)
    U.uTxLineDbg = U.uTxLineDbg || { value: 0 };
    if (!U.uTxSeg) { const t = new THREE.DataTexture(new Float32Array(1024 * 4), 1024, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; U.uTxSeg = { value: t }; }
    U.uTxAx = U.uTxAx || { value: new THREE.Vector3(1, 0, 0) }; U.uTxBx = U.uTxBx || { value: new THREE.Vector3(0, 1, 0) }; U.uTxVw = U.uTxVw || { value: new THREE.Vector3(0, 0, 1) };
    U.uTxLineK = U.uTxLineK || { value: new THREE.Vector3(0.4, 2.5, 0.05) };
    U.uTxP = U.uTxP || { value: new THREE.Vector4(0.04, 0.04, 0.02, 0.3) };      // 잰 값(판 ±10%·모서리 +9%·가운데 -5%·얼룩 1배)은 사용자: 무늬가 너무 진해, 완전 은은하게 → 얼룩 0.3배·나머지 절반 아래
    U.uTxQ = U.uTxQ || { value: new THREE.Vector4(5.5, 1.7, 0.43, 0.12) };
    U.uTxPaint = U.uTxPaint || { value: 1 };
    // 4판(3판 = 줄 자리 12.5cm·흔들기 0.3·빠짐 6~56%·큰 흐름 ±0.14·잔 흔들림 ±0.03(3/m)·더 휘는 줄 = 둘레 줄과 함께 +0.65(가우스 폭 1.6줄))
    //  잘 지킬 것: 1 - 흔들기 - 2 × (큰 흐름 + 잔 흔들림) > 0 이어야 휘기 전 줄끼리 엇갈리지 않음(지금 0.11)
    U.uTxSt = U.uTxSt || { value: new THREE.Vector4(0.17, 0.0675, 0.0255, 0.0525) };   // 줄 자리 17cm(보이는 줄 20cm 안팎)·줄 6.75% 어둡게·반쯤 진한 폭 2.55cm·띠 ±5.25%
    U.uTxSt2 = U.uTxSt2 || { value: new THREE.Vector4(0.5, 0.06, 1.0, 0.05) };         // 빠지는 몫 5~30%(높이 따라 천천히, 폭은 uTxSt6.x)
    U.uTxSt3 = U.uTxSt3 || { value: new THREE.Vector4(0.45, 0.2, 0.25, 0) };            // 줄 자리 ±0.225, 더 휘는 줄 20%(다섯 줄에 하나), 모든 줄이 휘는 정도 0.25
    U.uTxSt4 = U.uTxSt4 || { value: new THREE.Vector4(0.008, 9.0, 0.17, 0.05) };        // 우글우글 0.8cm·9/m, 줄을 따라 큰 흐름 ±0.17(±2.9cm)·잔 흔들림 ±0.05(±0.85cm)
    U.uTxSt5 = U.uTxSt5 || { value: new THREE.Vector4(0.35, 2.5, 0.75, 0) };            // 큰 흐름 잦기 0.35/m(3m 안팎)·잔 흔들림 2.5/m, 줄 가장자리 부드러움 0.75
    U.uTxSt6 = U.uTxSt6 || { value: new THREE.Vector4(0.25, 3.5, 0.15, 0) };            // 빠지는 몫의 폭 0.25, 더 휘는 줄 = 튀어나온 m × 3.5(6cm 튀어나온 곳에서 21cm → 이웃 줄에 닿음), 닿을 때 부드러움 0.15줄
    U.uTxStrataOn = U.uTxStrataOn || { value: 1 };
  }
  /** 다듬은 경계선 넣기(splitTerrain 의 linePack: 선의 점들을 담은 자료 그림과 화면 축). setTerrainTex 다음에 부를 것 */
  function setLineTex(pack) {
    if (!pack) return;
    const t = new THREE.DataTexture(pack.data, pack.width, pack.height, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    if (U.uTxSeg.value) U.uTxSeg.value.dispose();
    U.uTxSeg.value = t;      // 같은 그릇에 넣음(이미 짠 재질도 새 값을 읽게)
    U.uTxAx.value.set(...pack.axes.slice(0, 3)); U.uTxBx.value.set(...pack.axes.slice(3, 6)); U.uTxVw.value.set(...pack.axes.slice(6, 9)); U.uTxLineK.value.set(...pack.hold);
  }
  /** 한 색 재질(물·소품·고양이): color = 화면에서 보일 '빛' 단계 색 */
  const plainMaterial = (color, opt = {}) => patch(new THREE.MeshToonMaterial({ color, ...opt }), false);
  /** 풀결(세운 풀 그림) 재질: map = 풀 그림 묶음(투명한 곳은 잘라 냄). 색은 조각마다 뿌리 자리의 풀 바탕색. toned = 그림에 밝기 단계가 있음(그림의 색 자리 = 바탕색에 곱할 값, 128 = 1배) */
  const turfMaterial = (map, toned = false) => {
    const m = new THREE.MeshToonMaterial({ color: '#ffffff', map, alphaTest: 0.5, side: THREE.DoubleSide });
    if (toned) m.defines = { ...(m.defines || {}), TURF_TONE: '' };
    return patch(m, false, false, true);
  };
  /** 덧붙인 바위 재질(src/island-rocks.js): 점마다 aRkTone(둥글린 면 방향이 위를 향한 정도)·aRkCav(틈·금처럼 움푹한 정도 0~1)가 있어야 함. 맞닿는 곳 그늘은 setRockHeight 로 넣은 높이 지도에서 계산 */
  const setRockHeight = (tex, box, ao) => { U.uRkH.value = tex; U.uRkBox.value.set(...box); U.uRkAo.value.set(ao.ground, ao.wall, ao.cav); };
  const rockMaterial = () => { const m = new THREE.MeshToonMaterial({ color: '#ffffff' }); m.userData.islRockProp = true; return patch(m, false); };
  /** 3D 풀포기 재질(매끈한 방식, src/island-tufts.js): 색 = 뿌리 자리의 풀 바탕색(aTurf), 높이(uv.y)에 따라 밑동은 어둡게·끝은 밝게. 그림 없음 */
  const tuftMaterial = () => { const m = new THREE.MeshToonMaterial({ color: '#ffffff' }); m.defines = { ISL_TUFT: '' }; return patch(m, false, false, true); };
  /** 바다 재질: color = 깊은 물 색, map = 물가까지 거리 지도(그림), shore = island-slice.json 의 shore */
  const seaMaterial = (color, map, shore) => {
    map.minFilter = map.magFilter = THREE.LinearFilter; map.generateMipmaps = false; map.colorSpace = THREE.NoColorSpace;
    SEA.uSeaMap.value = map;
    SEA.uSeaBox.value.set(shore.x0, shore.y0, 1 / (shore.x1 - shore.x0), 1 / (shore.y1 - shore.y0));
    SEA.uSeaRange.value.set(shore.min, shore.max);
    return patch(new THREE.MeshToonMaterial({ color }), false, true);
  };
  /** 물길·폭포 재질(빛을 받지 않음): 가파른 면 = 아래로 흐르는 흰 줄무늬, 고인 물 = 한 색 */
  const fallMaterial = (color = '#B8E6F5', streak = '#F2FDFF') => track(new THREE.ShaderMaterial({
    defines: SMOOTH ? { ISL_SMOOTH: '' } : {},
    uniforms: { uIslTime: SEA.uIslTime, uC: { value: new THREE.Color(color) }, uS: { value: new THREE.Color(streak) } },
    vertexShader: /* glsl */`
      varying vec3 vWp; varying float vUp;
      void main() { vWp = (modelMatrix * vec4(position, 1.0)).xyz; vUp = normalize(mat3(modelMatrix) * normal).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uIslTime; uniform vec3 uC, uS; varying vec3 vWp; varying float vUp;
      float h1(float x) { return fract(sin(x * 91.7) * 43758.5453); }
      void main() {
        vec3 c = uC;
        if (abs(vUp) < 0.6) {                                   // 떨어지는 물: 세로 줄마다 다른 박자로 흰 토막이 내려감
          float col = floor(vWp.x * 9.0 + vWp.z * 9.0);
          float t = fract(vWp.y * (0.55 + 0.3 * h1(col)) + uIslTime * (0.9 + 0.5 * h1(col + 7.0)) + h1(col + 3.0));
          #ifdef ISL_SMOOTH
          float f = fract(vWp.x * 9.0 + vWp.z * 9.0);           // 매끈한 방식: 흰 토막의 가장자리를 부드럽게
          c = mix(uC, uS, smoothstep(0.0, 0.05, t) * smoothstep(0.42, 0.34, t) * smoothstep(0.0, 0.22, f) * smoothstep(1.0, 0.78, f));
          #else
          if (t < 0.42) c = uS;
          #endif
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  function track(m) { mats.add(m); m.addEventListener('dispose', () => mats.delete(m)); return m; }
  /** 그리는 방식 바꾸기: true = 매끈한 방식(부드러운 빛), false = 픽셀 방식(단계 빛). 이 색 입히기로 만든 재질을 모두 다시 짬 */
  const setSmooth = (on) => {
    SMOOTH = !!on;
    for (const m of mats) { m.defines = { ...(m.defines || {}) }; if (SMOOTH) m.defines.ISL_SMOOTH = ''; else delete m.defines.ISL_SMOOTH; m.needsUpdate = true; }
  };
  /** 바위 색조 고르기: 'video'(참고 영상: 밝은 곳·어두운 곳) | 'bright'(회보라, 첫 시도) | 'before'(처음 색). 채색 규칙은 그대로 */
  const setRockTone = (name) => {
    const t = ROCK_TONES[name] || ROCK_TONES.video;
    U.uIslC.value[7].copy(hex3(t.rock)); U.uIslC.value[8].copy(hex3(t.cliff));
    U.uIslRWarm.value.copy(hex3(t.warm)); U.uIslRCool.value.copy(hex3(t.cool)); U.uIslRDeep.value.copy(hex3(t.deep)); U.uIslRInk.value.copy(hex3(t.ink));
    U.uIslRK.value.set(...t.k); U.uIslRSat.value.set(...t.sat);
    U.uIslRCast.value.set(...(t.cast || [1, 1, 1]), t.cast ? 1 : 0);
    if (t.pebble) U.uIslC.value[1].copy(hex3(t.pebble)); else U.uIslC.value[1].set(C.pebble[0], C.pebble[1], C.pebble[2]);
  };
  /** 윗면 가장자리의 바위 테 지도 넣기: map = island-rim.png, rim = island-rim.json, map2 = island-rim2.png(세밀하게 칠할 때만. 없으면 세밀하게 칠하지 않음) */
  const setRim = (map, rim, map2 = null) => {
    for (const m of [map, map2]) {
      if (!m) continue;
      m.minFilter = m.magFilter = THREE.LinearFilter; m.generateMipmaps = false; m.colorSpace = THREE.NoColorSpace;
      m.wrapS = m.wrapT = THREE.ClampToEdgeWrapping;
    }
    U.uRimMap.value = map; U.uRimMap2.value = map2 || map;
    U.uRimBox.value.set(rim.x0, rim.y0, 1 / (rim.x1 - rim.x0), 1 / (rim.y1 - rim.y0));
    U.uRimP.value.set(rim.range, rim.z0, rim.z1, rim.ztol);
    return !!map2;
  };
  /** 풀 바탕 고르기: 'video'(참고 영상의 풀밭 색으로 구역을 나눠 칠함) | 'before'(처음 색 두 가지) */
  const setGrassTone = (name) => {
    const t = GRASS_TONES[name];
    U.uIslGrassOn.value = t ? 1 : 0;
    if (t) { t.zone.forEach((h, i) => U.uIslGrass.value[i].copy(hex3(h))); U.uIslGCast.value.set(...t.cast, 1); }
    else U.uIslGCast.value.set(1, 1, 1, 0);
  };
  return { uniforms: U, sea: SEA, get smooth() { return SMOOTH; }, setSmooth, terrainMaterial, texMaterial, setTerrainTex, setLineTex, plainMaterial, turfMaterial, tuftMaterial, rockMaterial, setRockHeight, seaMaterial, fallMaterial, setRockTone, setRim, setGrassTone };
}

/** glb 에서 읽은 메시를 면마다 한 방향(각진 면)으로 풀고, 점 값을 재질이 읽는 이름으로 옮김 */
export function prepareTerrainGeometry(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.computeVertexNormals();
  if (g.getAttribute('uv')) { g.setAttribute('aIslData', g.getAttribute('uv')); g.deleteAttribute('uv'); }
  if (g.getAttribute('uv1')) { g.setAttribute('aIslData2', g.getAttribute('uv1')); g.deleteAttribute('uv1'); }
  return g;
}

/** 지형을 바위 면(가파름)과 땅 면(풀·모래)으로 나눔: 손그림 선(틈 선·밝은 테)은 바위 면에만 긋기 위해. 점 자리는 그대로라 틈이 생기지 않는다.
 *  steep = 표면 규칙의 STEEP(면이 위를 향한 정도가 이보다 작으면 바위)
 *  crease = [바위, 땅] 이 각도(도)보다 덜 꺾인 이웃 면끼리는 명암을 매끄럽게 이어 계산한다(0 = 면마다 따로).
 *    모양은 그대로이고 빛 계산에 쓰는 면 방향만 다듬는 것: 단계 경계가 삼각형 조각을 따라 얼룩지지 않고 큼직한 덩어리로 나뉜다.
 *    표면 종류(바위/풀/모래)는 진짜 면 방향(aIslUp)으로 정하므로 바뀌지 않는다. */
export function splitTerrain(geo, steep, crease = [26, 40], clean = null) {
  const g = prepareTerrainGeometry(geo), n = g.getAttribute('normal'), tri = n.count / 3;
  const d2 = g.getAttribute('aIslData2');                    // 둘째 값의 y 가 2 = 다시 빚은 돌의 면(누워 있어도 바위 면으로)
  const isRock = new Uint8Array(tri), upF = new Float32Array(tri);
  for (let t = 0; t < tri; t++) { upF[t] = n.getY(t * 3); isRock[t] = (upF[t] < steep || (!!d2 && d2.getY(t * 3) > 1.5)) ? 1 : 0; }
  const info = clean ? cleanKinds(g, steep, isRock, upF, { ...CLEAN, ...clean }) : null, stats = info && info.stats;
  // 바위 바탕색을 고를 값(매끈한 방식): 점마다 '그 둘레의 바위 면들이 위를 향한 정도'를 넓이로 평균하고 이웃 점끼리 몇 번 고르게 폄 → 색이 면마다 뚝뚝 바뀌지 않고 큰 덩어리를 따라 서서히
  let tone = null;
  if (info) {
    const { vid, NV, area } = info, acc = new Float32Array(NV * 3), o = { ...CLEAN, ...clean };
    for (let t = 0; t < tri; t++) if (isRock[t]) for (let j = 0; j < 3; j++) { const v = vid[t * 3 + j] * 3; acc[v] += n.getX(t * 3) * area[t]; acc[v + 1] += n.getY(t * 3) * area[t]; acc[v + 2] += n.getZ(t * 3) * area[t]; }
    tone = new Float32Array(NV).fill(1);
    for (let v = 0; v < NV; v++) { const l = Math.hypot(acc[v * 3], acc[v * 3 + 1], acc[v * 3 + 2]); if (l > 0) tone[v] = acc[v * 3 + 1] / l; }
    for (let pass = 0; pass < o.toneSmooth; pass++) {
      const sum = new Float32Array(NV), cnt = new Float32Array(NV);
      for (let t = 0; t < tri; t++) if (isRock[t]) for (let j = 0; j < 3; j++) { const a = vid[t * 3 + j], b = vid[t * 3 + (j + 1) % 3]; sum[a] += tone[b]; cnt[a]++; sum[b] += tone[a]; cnt[b]++; }
      for (let v = 0; v < NV; v++) if (cnt[v]) tone[v] = 0.5 * tone[v] + 0.5 * sum[v] / cnt[v];
    }
  }
  // 바위/땅 경계까지의 거리(점마다, m. 바위 쪽 +, 땅 쪽 -): 경계 섞기(ISL_TEX)에 씀. 경계에 놓인 점 = 0 에서 모서리를 따라 번져 나감(1.5m 까지)
  let edge = null;
  if (info && clean.edge) {
    const { vid, NV } = info, pos = g.getAttribute('position'), P = new Float32Array(NV * 3), tr = new Uint8Array(NV), tg = new Uint8Array(NV), CAP = 1.5;
    for (let i = 0; i < tri * 3; i++) { const v = vid[i]; P[v * 3] = pos.getX(i); P[v * 3 + 1] = pos.getY(i); P[v * 3 + 2] = pos.getZ(i); if (isRock[Math.floor(i / 3)]) tr[v] = 1; else tg[v] = 1; }
    edge = new Float32Array(NV).fill(CAP);
    for (let v = 0; v < NV; v++) if (tr[v] && tg[v]) edge[v] = 0;
    const len = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
    for (let pass = 0, moved = true; moved && pass < 80; pass++) {
      moved = false;
      for (let t = 0; t < tri; t++) for (let j = 0; j < 3; j++) {
        const a = vid[t * 3 + j], b = vid[t * 3 + (j + 1) % 3], l = len(a, b);
        if (edge[a] + l < edge[b] - 1e-5) { edge[b] = edge[a] + l; moved = true; }
        if (edge[b] + l < edge[a] - 1e-5) { edge[a] = edge[b] + l; moved = true; }
      }
    }
    for (let v = 0; v < NV; v++) if (!tr[v]) edge[v] = -edge[v];
  }
  // 경계선 다듬기(2026-12-13 사용자: 선을 깔끔하게 — 부드러운 선 / 각진 선): 점마다 '다듬은 선까지 거리'(island-edge.js). 셰이더가 0 을 경계로 칠함
  let lines = null;
  if (info && clean.edge) {
    const { vid, NV } = info, pos = g.getAttribute('position'), P = new Float64Array(NV * 3);
    for (let i = 0; i < tri * 3; i++) { const v = vid[i]; P[v * 3] = pos.getX(i); P[v * 3 + 1] = pos.getY(i); P[v * 3 + 2] = pos.getZ(i); }
    lines = boundaryLines(P, vid, isRock, clean.lines || {});
    stats.lines = lines.stats;
  }
  // 바위 면이 둘레보다 튀어나온(+)·들어간(-) 정도(점마다, m): 지층 줄을 튀어나온 곳은 아래로, 들어간 곳은 위로 휘게(ISL_TEX)
  //  반지름 R 안의 바위 삼각형 가운데를 넓이로 평균한 자리·면 방향에 견줘, 그 점이 면 방향으로 얼마나 앞(+)·뒤(-)에 있는지
  let relief = null;
  if (info && clean.edge) {
    const { vid, NV } = info, pos = g.getAttribute('position'), R = clean.reliefR || 0.9, R2 = R * R;
    const C = new Float32Array(tri * 3), Nw = new Float32Array(tri * 3), grid = new Map(), key = (x, y, z) => (x + 512) + (y + 512) * 1024 + (z + 512) * 1048576;
    for (let t = 0; t < tri; t++) {
      if (!isRock[t]) continue;
      const i = t * 3, ax = pos.getX(i), ay = pos.getY(i), az = pos.getZ(i), bx = pos.getX(i + 1) - ax, by = pos.getY(i + 1) - ay, bz = pos.getZ(i + 1) - az, cx = pos.getX(i + 2) - ax, cy = pos.getY(i + 2) - ay, cz = pos.getZ(i + 2) - az;
      C[i] = ax + (bx + cx) / 3; C[i + 1] = ay + (by + cy) / 3; C[i + 2] = az + (bz + cz) / 3;
      const ar = Math.hypot(by * cz - bz * cy, bz * cx - bx * cz, bx * cy - by * cx) / 2, nl0 = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) || 1;
      Nw[i] = n.getX(i) / nl0 * ar; Nw[i + 1] = n.getY(i) / nl0 * ar; Nw[i + 2] = n.getZ(i) / nl0 * ar;      // 면 방향(그리는 데 쓰는 방향) × 넓이
      const k = key(Math.floor(C[i] / R), Math.floor(C[i + 1] / R), Math.floor(C[i + 2] / R));
      if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t);
    }
    const P = new Float32Array(NV * 3), isR = new Uint8Array(NV);
    for (let i = 0; i < tri * 3; i++) { const v = vid[i]; P[v * 3] = pos.getX(i); P[v * 3 + 1] = pos.getY(i); P[v * 3 + 2] = pos.getZ(i); if (isRock[Math.floor(i / 3)]) isR[v] = 1; }
    relief = new Float32Array(NV);
    for (let v = 0; v < NV; v++) {
      if (!isR[v]) continue;
      const px = P[v * 3], py = P[v * 3 + 1], pz = P[v * 3 + 2], gx = Math.floor(px / R), gy = Math.floor(py / R), gz = Math.floor(pz / R);
      let w = 0, mx = 0, my = 0, mz = 0, nx = 0, ny = 0, nz = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const list = grid.get(key(gx + dx, gy + dy, gz + dz)); if (!list) continue;
        for (const t of list) {
          const i = t * 3, ex = C[i] - px, ey = C[i + 1] - py, ez = C[i + 2] - pz, d2 = ex * ex + ey * ey + ez * ez;
          if (d2 > R2) continue;
          const a = Math.hypot(Nw[i], Nw[i + 1], Nw[i + 2]) * (1 - d2 / R2);
          w += a; mx += C[i] * a; my += C[i + 1] * a; mz += C[i + 2] * a; nx += Nw[i] * (1 - d2 / R2); ny += Nw[i + 1] * (1 - d2 / R2); nz += Nw[i + 2] * (1 - d2 / R2);
        }
      }
      const nl = Math.hypot(nx, ny, nz);
      if (w > 0 && nl > 0) relief[v] = ((px - mx / w) * nx + (py - my / w) * ny + (pz - mz / w) * nz) / nl;
    }
    // 이웃 점과 고르게 펴기(꼭짓점 사이를 곧게 잇는 값이라 크게 휘는 줄은 삼각형 모서리에서 꺾여 보임 → 꺾임을 줄임)
    for (let pass = 0; pass < (clean.reliefSmooth ?? 10); pass++) {
      const sum = new Float32Array(NV), cnt = new Float32Array(NV);
      for (let t = 0; t < tri; t++) if (isRock[t]) for (let j = 0; j < 3; j++) { const a = vid[t * 3 + j], b = vid[t * 3 + (j + 1) % 3]; sum[a] += relief[b]; cnt[a]++; sum[b] += relief[a]; cnt[b]++; }
      for (let v = 0; v < NV; v++) if (cnt[v]) relief[v] = 0.5 * relief[v] + 0.5 * sum[v] / cnt[v];
    }
    const sorted = Array.from(relief).filter((x, i) => isR[i]).sort((a, b) => a - b), q = (f) => sorted[Math.floor(f * (sorted.length - 1))] || 0;
    // 가운데값을 0 으로(바위 덩어리는 대개 볼록해서 거의 모든 곳이 '튀어나옴'으로 나옴 → 줄이 어디서나 아래로 쏠려 늘 닿아 있게 됨): 둘레보다 더 튀어나온 곳만 아래로·덜 튀어나온 곳은 위로
    const mid = q(0.5);
    for (let v = 0; v < NV; v++) if (isR[v]) relief[v] -= mid;
    stats.relief = [q(0.05), q(0.25), q(0.5), q(0.75), q(0.95)].map((x) => +(x - mid).toFixed(3));
    stats.reliefMid = +mid.toFixed(3);
  }
  // 바위 채색 규칙용(ISL_TEX): 판(거의 한 평면으로 이어진 바위 삼각형들)마다 다른 값, 삼각형의 볼록한 모서리 셋까지의 거리(÷ 테 폭 = 판 너비의 15%)
  let rim = null;
  if (info && clean.edge) {
    const { vid } = info, pos = g.getAttribute('position'), P3 = (i) => [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const nrm = new Float32Array(tri * 3), cen = new Float32Array(tri * 3), ar = new Float32Array(tri), byEdge = new Map();
    for (let t = 0; t < tri; t++) {
      const a = P3(t * 3), b = P3(t * 3 + 1), c = P3(t * 3 + 2), u = sub(b, a), v = sub(c, a);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
      ar[t] = l / 2; for (let k = 0; k < 3; k++) { nrm[t * 3 + k] = n[k] / l; cen[t * 3 + k] = (a[k] + b[k] + c[k]) / 3; }
      for (let k = 0; k < 3; k++) {      // 모서리 k = 꼭짓점 k 의 맞은편
        const i = vid[t * 3 + (k + 1) % 3], j = vid[t * 3 + (k + 2) % 3], key = i < j ? i * 4194304 + j : j * 4194304 + i;
        if (!byEdge.has(key)) byEdge.set(key, []); byEdge.get(key).push(t);
      }
    }
    const N = (t) => [nrm[t * 3], nrm[t * 3 + 1], nrm[t * 3 + 2]], C = (t) => [cen[t * 3], cen[t * 3 + 1], cen[t * 3 + 2]];
    const par = new Int32Array(tri).map((_, i) => i), find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    for (const ts of byEdge.values()) if (ts.length === 2 && isRock[ts[0]] && isRock[ts[1]] && dot(N(ts[0]), N(ts[1])) > 0.978) par[find(ts[0])] = find(ts[1]);      // 12°보다 덜 꺾였으면 같은 판
    const pArea = new Float32Array(tri); for (let t = 0; t < tri; t++) if (isRock[t]) pArea[find(t)] += ar[t];
    const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return (h - Math.floor(h)) * 2 - 1; };
    rim = new Float32Array(tri * 3 * 4).fill(9);
    for (let t = 0; t < tri; t++) {
      if (!isRock[t]) { for (let j = 0; j < 3; j++) rim[(t * 3 + j) * 4 + 3] = 0; continue; }
      const r = find(t), W = Math.min(0.25, Math.max(0.04, 0.15 * Math.sqrt(pArea[r]))), rnd = hash(cen[r * 3], cen[r * 3 + 1], cen[r * 3 + 2]);
      for (let j = 0; j < 3; j++) rim[(t * 3 + j) * 4 + 3] = rnd;
      for (let k = 0; k < 3; k++) {
        const i = vid[t * 3 + (k + 1) % 3], j = vid[t * 3 + (k + 2) % 3], ts = byEdge.get(i < j ? i * 4194304 + j : j * 4194304 + i);
        const o = ts.find((x) => x !== t);
        const sharp = o === undefined || ((!isRock[o] || find(o) !== r) && dot(N(t), sub(C(o), C(t))) < -1e-4);      // 볼록하게 꺾인 모서리(오목한 틈은 밝히지 않음)
        if (!sharp) continue;
        const e = sub(P3(t * 3 + (k + 2) % 3), P3(t * 3 + (k + 1) % 3)), h = 2 * ar[t] / (Math.hypot(...e) || 1);
        for (let c = 0; c < 3; c++) rim[(t * 3 + c) * 4 + k] = c === k ? h / W : 0;
      }
    }
  }
  const pick = (rock) => {
    const idx = [];
    for (let t = 0; t < tri; t++) if ((isRock[t] === 1) === rock) idx.push(t * 3, t * 3 + 1, t * 3 + 2);
    const o = new THREE.BufferGeometry();
    for (const name of Object.keys(g.attributes)) {
      const a = g.getAttribute(name), arr = new Float32Array(idx.length * a.itemSize);
      for (let i = 0; i < idx.length; i++) for (let c = 0; c < a.itemSize; c++) arr[i * a.itemSize + c] = a.array[idx[i] * a.itemSize + c];
      o.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
    }
    const fn = o.getAttribute('normal'), upArr = new Float32Array(fn.count);
    for (let i = 0; i < fn.count; i++) upArr[i] = clean ? upF[Math.floor(idx[i] / 3)] : fn.getY(i);      // 정리했으면 정리한 값(바위로 친 면은 문턱 바로 아래, 땅으로 친 면은 문턱 바로 위)
    o.setAttribute('aIslUp', new THREE.BufferAttribute(upArr, 1));
    if (rim) { const rm = new Float32Array(fn.count * 4); for (let i = 0; i < fn.count; i++) for (let c = 0; c < 4; c++) rm[i * 4 + c] = rim[idx[i] * 4 + c]; o.setAttribute('aIslRim', new THREE.BufferAttribute(rm, 4)); }
    if (relief) { const rl = new Float32Array(fn.count); for (let i = 0; i < fn.count; i++) rl[i] = relief[info.vid[idx[i]]]; o.setAttribute('aIslRelief', new THREE.BufferAttribute(rl, 1)); }
    if (edge) { const ed = new Float32Array(fn.count); for (let i = 0; i < fn.count; i++) ed[i] = edge[info.vid[idx[i]]]; o.setAttribute('aIslEdge', new THREE.BufferAttribute(ed, 1)); }
    if (lines) {
      // 선까지 거리(부드러운 선, 각진 선) · 바위 바탕색 값. 세 꼭짓점이 모두 선 위에 놓인 삼각형(선이 그 삼각형의 두 변을 따라 돎)은 값이 0 뿐이라 반반 섞여 보임 → 그 삼각형의 바위/땅 쪽으로
      const ln = new Float32Array(fn.count * 3);
      for (let i = 0; i < fn.count; i++) { const v = info.vid[idx[i]]; ln[i * 3] = lines.smooth[v]; ln[i * 3 + 1] = lines.angular[v]; ln[i * 3 + 2] = tone ? tone[v] : 1; }
      for (let i = 0; i < fn.count; i += 3) for (let c = 0; c < 2; c++) if (Math.max(Math.abs(ln[i * 3 + c]), Math.abs(ln[i * 3 + 3 + c]), Math.abs(ln[i * 3 + 6 + c])) < 1e-3) for (let j = 0; j < 3; j++) ln[(i + j) * 3 + c] = rock ? 0.003 : -0.003;
      o.setAttribute('aIslLine', new THREE.BufferAttribute(ln, 3));
      for (const [name, TS] of [['aIslSegA', lines.triSeg[0]], ['aIslSegB', lines.triSeg[1]]]) {
        const sg = new Float32Array(fn.count * 4); for (let i = 0; i < fn.count; i++) { const t = Math.floor(idx[i] / 3); for (let c = 0; c < 4; c++) sg[i * 4 + c] = TS[t * 4 + c]; }
        o.setAttribute(name, new THREE.BufferAttribute(sg, 4));
      }
    }
    if (tone) { const tn = new Float32Array(fn.count); for (let i = 0; i < fn.count; i++) tn[i] = rock ? tone[info.vid[idx[i]]] : 1; o.setAttribute('aIslTone', new THREE.BufferAttribute(tn, 1)); }
    const ang = crease[rock ? 0 : 1];
    if (ang > 0) toCreasedNormals(o, ang * Math.PI / 180);
    o.computeBoundingSphere(); o.computeBoundingBox();
    return o;
  };
  return { rock: pick(true), ground: pick(false), stats, lines: lines && lines.lines, linePack: lines && lines.pack };
}

/** 색을 면마다 미리 정해 두기(2026-12-12, 매끈한 방식. 사용자: 꺾이는 부분에 색이 어색하게 들어감):
 *  면 하나하나의 기울기로 바위/땅을 가르면, 꺾이는 곳에서 삼각형마다 색이 뒤섞여 삼각형 조각이 드러난다(면이 클수록 크게).
 *  → 바위인지 땅인지를 '이어진 덩어리'로 정한다. 모양은 그대로, 어느 면이 바위색이고 어느 면이 풀·모래색인지만 정리.
 *    seed      : 면이 위를 향한 정도가 이보다 작으면 확실한 바위(씨앗). 씨앗에서 이웃으로 번져 가며 문턱(steep)보다 가파른 면까지 바위
 *                → 벽에 붙은 비탈은 바위, 벽과 떨어진 완만한 모래 둔덕(문턱보다 조금 가파른 면)은 땅 그대로
 *    minRock   : 이보다 작은(㎡) 바위 덩어리는 땅으로(모래밭 가운데 삼각형 한두 장짜리 턱)
 *    minGround : 이보다 작은(㎡) 땅 덩어리는 바위로(벽 가운데 누운 면 한두 장)
 *    passes·maj·soft : 경계의 이빨 다듬기 — 둘레의 maj 넘게(변 길이로) 다른 쪽과 맞닿은 면은 그쪽으로(기울기가 soft 범위 안일 때만: 확실히 가파르거나 확실히 누운 면은 안 바꿈)
 *    toneSmooth : 바위 바탕색을 고르는 값(aIslTone)을 이웃 점끼리 고르게 펴는 횟수
 *  다시 빚은 돌·홈 자리로 표시된 면(둘째 값 y > 1.5)은 그대로 둔다. */
export const CLEAN = { seed: 0.5, minRock: 1.2, minGround: 0.3, passes: 2, maj: 0.7, soft: [0.5, 0.9], toneSmooth: 2 };
function cleanKinds(g, steep, isRock, upF, o) {
  const P = g.getAttribute('position').array, d2 = g.getAttribute('aIslData2'), T = upF.length;
  // 같은 자리의 점 = 같은 번호
  const ids = new Map(), vid = new Int32Array(T * 3);
  for (let i = 0; i < T * 3; i++) {
    const k = Math.round(P[i * 3] * 2000) + ',' + Math.round(P[i * 3 + 1] * 2000) + ',' + Math.round(P[i * 3 + 2] * 2000);
    let v = ids.get(k); if (v === undefined) { v = ids.size; ids.set(k, v); } vid[i] = v;
  }
  // 변을 함께 쓰는 이웃 면과 그 변의 길이
  const NV = ids.size, em = new Map(), nb = Array.from({ length: T }, () => []), area = new Float32Array(T), lock = new Uint8Array(T);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), V = [A, B, C];
  for (let t = 0; t < T; t++) {
    A.fromArray(P, t * 9); B.fromArray(P, t * 9 + 3); C.fromArray(P, t * 9 + 6);
    area[t] = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A)).length() / 2;
    lock[t] = d2 && d2.getY(t * 3) > 1.5 ? 1 : 0;
    for (let e = 0; e < 3; e++) {
      const a = vid[t * 3 + e], b = vid[t * 3 + (e + 1) % 3], k = a < b ? a * NV + b : b * NV + a, len = V[e].distanceTo(V[(e + 1) % 3]);
      const l = em.get(k); if (l) l.push(t, len); else em.set(k, [t, len]);
    }
  }
  for (const l of em.values()) for (let i = 0; i < l.length; i += 2) for (let j = 0; j < l.length; j += 2) if (i !== j) nb[l[i]].push(l[j], l[i + 1]);
  // 1) 씨앗(확실히 가파른 면·표시된 면)에서 번지기
  const rock = new Uint8Array(T), q = [];
  for (let t = 0; t < T; t++) if (lock[t] || upF[t] < o.seed) { rock[t] = 1; q.push(t); }
  while (q.length) { const t = q.pop(); for (let i = 0; i < nb[t].length; i += 2) { const u = nb[t][i]; if (!rock[u] && upF[u] < steep) { rock[u] = 1; q.push(u); } } }
  // 2) 작은 덩어리는 둘레 쪽으로
  const stats = { toGround: 0, toRock: 0, teeth: 0, before: 0 };
  for (let t = 0; t < T; t++) if (isRock[t] !== rock[t]) stats.before++;
  for (const [cls, min, key] of [[1, o.minRock, 'toGround'], [0, o.minGround, 'toRock']]) {
    const seen = new Uint8Array(T);
    for (let s0 = 0; s0 < T; s0++) {
      if (seen[s0] || rock[s0] !== cls) continue;
      const comp = [s0]; seen[s0] = 1; let sum = 0, locked = false;
      for (let h = 0; h < comp.length; h++) {
        const t = comp[h]; sum += area[t]; if (lock[t]) locked = true;
        for (let i = 0; i < nb[t].length; i += 2) { const u = nb[t][i]; if (!seen[u] && rock[u] === cls) { seen[u] = 1; comp.push(u); } }
      }
      if (sum < min && !locked) { for (const t of comp) rock[t] = 1 - cls; stats[key] += comp.length; }
    }
  }
  // 3) 경계의 이빨 다듬기
  for (let pass = 0; pass < o.passes; pass++) {
    const flip = [];
    for (let t = 0; t < T; t++) {
      if (lock[t]) continue;
      let same = 0, other = 0;
      for (let i = 0; i < nb[t].length; i += 2) { if (rock[nb[t][i]] === rock[t]) same += nb[t][i + 1]; else other += nb[t][i + 1]; }
      if (other > o.maj * (same + other) && (rock[t] ? upF[t] >= o.soft[0] : upF[t] < o.soft[1])) flip.push(t);
    }
    for (const t of flip) rock[t] = 1 - rock[t];
    stats.teeth += flip.length;
  }
  for (let t = 0; t < T; t++) {
    isRock[t] = rock[t];
    if (lock[t]) continue;
    if (rock[t] && upF[t] >= steep) upF[t] = steep - 0.01; else if (!rock[t] && upF[t] < steep) upF[t] = steep + 0.001;
  }
  return { stats, vid, NV, area };
}
