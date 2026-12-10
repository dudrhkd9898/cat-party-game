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
// 지형에는 외곽선을 긋지 않는다(sprite-look 의 userData.noLine). 틈의 1픽셀 선과 윗모서리 밝은 테는 sprite-look 의 손그림 선이 맡는다.
// 색은 화면에서 보이는 색(sRGB)으로 계산한 뒤 마지막에 계산용 색으로 바꾼다 → 아래 색 값이 화면에 그대로 나온다.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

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
export function createIslandLook(meta) {
  const P = meta.P, C = meta.COL;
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
    uIslCrev: { value: new THREE.Vector3(1, 0.30, 0.62) },     // 틈 그늘: (켬 1/끔 0, 이 값보다 깊으면 그늘, 이 값보다 깊으면 짙은 보라)
    uIslStoneCrev: { value: 0.5 },                             // 다시 빚은 돌의 면에서 틈 그늘이 시작되는 값(0 = 다른 벽과 같음, 클수록 홈 가까이만)
    uIslAo: { value: new THREE.Vector2(0, 0.34) },             // 벽 밑·구석 그늘: (켬/끔, 기준). 기본 끔
    uIslFreshMax: { value: meta.freshMax },
    uIslP: { value: [P.STEEP, P.CLIFF, P.BANK, P.LUSH_DARK, P.LUSH, P.WOBBLE, P.SAND_Z, P.WET_Z, P.PEBBLE] },
    uIslC: { value: [...[C.dry, C.pebble, C.lush, C.lush_dark, C.bank, C.sand, C.wet].map(v3), hex3(SEEN.rock), hex3(SEEN.cliff)] },
    uIslDebug: { value: 0 },                                   // 1 = 단계만 회색으로, 2 = 세로 틈 정도, 3 = 바탕색만
  };

  const PARS = /* glsl */`
varying vec3 vViewPosition;
struct ToonMaterial { vec3 diffuseColor; };          // 여기서는 화면 색(sRGB) 그대로의 바탕색
uniform float uIslMode, uIslSunMax, uIslFreshMax, uIslDebug, uIslStoneCrev;
uniform vec3 uIslT, uIslWarm, uIslCool, uIslDeep, uIslInk, uIslCrev;
uniform vec3 uIslRWarm, uIslRCool, uIslRDeep, uIslRInk;
uniform vec4 uIslGain, uIslK, uIslSat, uIslRK, uIslRSat, uIslRCast;
uniform vec2 uIslAo;
uniform float uIslP[9];
uniform vec3 uIslC[9];
float gIslCrev = 0.0, gIslAo = 0.0, gIslRock = 0.0, gIslGround = 0.0, gIslCap = 0.0;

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
  float s = max(directLight.color.r, max(directLight.color.g, directLight.color.b)) / uIslSunMax;   // 1 = 해가 닿음, 0 = 드리운 그림자
  float nl = dot(geometryNormal, directLight.direction);
  float lv = nl >= uIslT.x ? 3.0 : nl >= uIslT.y ? 2.0 : nl >= uIslT.z ? 1.0 : 0.0;
  if (gIslGround > 0.5) lv = nl >= uIslT.z ? 2.0 : 0.0;          // 땅(풀·모래)은 빛/그늘 두 단계만: 넓은 면이 삼각형 조각으로 얼룩지지 않게
  if (gIslCap > 0.5) lv = 2.0;                                   // 칠한 덩어리 윗면은 한 가지 밝기(윗면의 삼각형 조각이 얼룩으로 드러나지 않게)
  bool castMul = s < 0.5 && gIslRock > 0.5 && uIslRCast.w > 0.5;   // 바위의 드리운 그림자를 '햇빛 색 × 그늘 빛'으로(영상의 어두운 곳)
  if (s < 0.5) lv = castMul ? min(lv, 2.0) : 0.0;                // 그 밖에는 드리운 그림자 = 항상 그늘 단계
  if (uIslCrev.x > 0.5 && gIslRock > 0.5) {                      // 틈은 항상 그늘, 깊은 곳은 짙은 보라
    if (gIslCrev > uIslCrev.z) lv = -1.0;
    else if (gIslCrev > uIslCrev.y) lv = min(lv, 0.0);
  }
  if (uIslAo.x > 0.5 && gIslAo > uIslAo.y) lv = min(lv, 0.0);    // 벽 밑·구석
  vec3 c = islRamp(material.diffuseColor, lv);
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
uniform sampler2D uRimMap;
uniform float uRimOn, uRimPx;
uniform vec4 uRimBox, uRimP;      // 지도가 덮는 곳(x0, y0, 1/가로, 1/세로) · (거리 범위 m, 높이 z0, z1, 높이 허용 폭)
/** 윗면 가장자리의 바위 테: 0 = 아님, 1 = 덩어리 윗면, 2 = 덩어리 사이 틈, 3 = 테 바로 바깥(24cm 안). p = Blender 좌표 */
float islRim(vec3 p) {
  vec2 uv = (p.xy - uRimBox.xy) * uRimBox.zw;
  if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return 0.0;
  vec3 m = texture2D(uRimMap, uv).rgb;
  if (abs(p.z - mix(uRimP.y, uRimP.z, m.b)) > uRimP.w) return 0.0;      // 같은 자리 아래쪽의 해변 같은 다른 높이는 빼고
  float dBand = (m.g - 0.5) * 2.0 * uRimP.x, dCap = (m.r - 0.5) * 2.0 * uRimP.x;
  if (dBand >= 0.0) return m.g < 0.98 ? 3.0 : 0.0;
  // 틈은 그림 한 칸보다 가늘면 점선처럼 끊기므로 한 칸 남짓이 되게 윗면을 조금 줄인다. 뒤쪽 가장자리(테의 경계 가까이)는 줄이지 않는다
  float grow = max(0.0, 0.55 * uRimPx - 0.025);
  bool cap = dCap < 0.0 && (dCap < -grow || dBand > -(grow + 0.02));
  return cap ? 1.0 : 2.0;
}
/** p = Blender 좌표(x 오른쪽, y 안쪽, z 위), nz = 면이 위를 향한 정도, fresh = 민물까지 거리(m) */
vec3 islSurface(vec3 p, float nz, float fresh) {
  // 겹치는 횟수는 Blender 보다 줄임: 작은 화면에서 경계가 자잘한 점으로 흩어지지 않고 큼직한 덩어리로 나뉘게.
  // 덜 겹치면 흔들림 폭이 커지므로 Blender 와 같은 폭이 되게 줄여 줌(× 0.655, × 0.825)
  float z = p.z + (islFbm(p * 0.9, 1) - 0.5) * 0.35 * 0.655;
  float dw = fresh + (islFbm(p * 0.55, 2) - 0.5) * uIslP[5] * 0.825;
  vec3 c = islFbm(p * 0.16, 2) > uIslP[8] ? uIslC[1] : uIslC[0];   // 마른 땅 / 자갈
  if (dw < uIslP[4]) c = uIslC[2];                                 // 물 가까운 곳 = 풀
  if (dw < uIslP[3]) c = uIslC[3];                                 // 물 바로 옆 = 짙은 풀
  if (z < uIslP[6]) c = uIslC[5];                                  // 낮은 곳 = 모래
  if (p.z < uIslP[7]) c = uIslC[6];                                // 물가 = 젖은 모래
  if (fresh < uIslP[2]) c = uIslC[4];                              // 물길 둑
  if (nz < uIslP[0]) c = uIslC[7];                                 // 가파른 면 = 바위
  if (nz < uIslP[1]) c = uIslC[8];                                 // 절벽
  return c;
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
  if (d < uSeaD.x + w * 0.05 + breath) return uSeaC[0];
  if (d < uSeaD.y + w * 0.28) return uSeaC[1];
  if (d < uSeaD.z + w * 0.55) return uSeaC[2];
  return deep;
}
`;
  const SEA = { uSeaMap: { value: null }, uSeaBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uSeaRange: { value: new THREE.Vector2(-0.5, 3.5) },
    uSeaC: { value: [hex3('#FAFFFF'), hex3('#C2EEEE'), hex3('#A8E0EC')] }, uSeaD: { value: new THREE.Vector3(0.11, 0.62, 1.7) }, uIslTime: { value: 0 } };

  function patch(m, terrain, sea = false) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_toon_pars_fragment>', PARS + (terrain ? TERRAIN_PARS : sea ? SEA_PARS : ''));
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
          .replace('#include <common>', '#include <common>\nattribute vec2 aIslData;\nattribute vec2 aIslData2;\nattribute float aIslUp;\nvarying vec3 vIslWp;\nvarying float vIslUp;\nvarying vec4 vIslData;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIslWp = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvIslUp = aIslUp;\nvIslData = vec4(aIslData, aIslData2);');
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_toon_fragment>', /* glsl */`
ToonMaterial material;
bool islStone = vIslData.w > 1.5 && vIslData.w < 2.5;      // 다시 빚은 돌의 면(표시 2)
bool islNotch = vIslData.w > 2.5;                           // 홈이 윗면을 파고든 자리의 면(표시 3)
float islUp = islStone ? min(vIslUp, uIslP[0] - 0.01) : vIslUp;      // 다시 빚은 돌의 면은 누워 있어도 바위로 침 → 풀·모래 색이 아니라 밝은 바위 윗면
vec3 islPos = vec3(vIslWp.x, -vIslWp.z, vIslWp.y);
// 윗면 가장자리의 바위 테: 땅 면과, 홈이 윗면을 파고든 자리의 면에 칠한다(벽 앞면과 다시 빚은 돌의 면은 그대로)
float rim = (uRimOn > 0.5 && (islNotch || (!islStone && vIslUp >= uIslP[0]))) ? islRim(islPos) : 0.0;
if (rim > 0.5 && rim < 2.5) { islUp = uIslP[0] - 0.01; gIslCap = 1.0; }      // 덩어리 윗면·틈 = 바위
else if (rim > 2.5 && islNotch) { islUp = 1.0; gIslCap = 1.0; }              // 테 뒤로 삐져나온 홈 자리 = 둘레 땅과 같은 색으로 덮음(풀밭에 어두운 쐐기가 남지 않게)
material.diffuseColor = islSurface(islPos, islUp, vIslData.x * uIslFreshMax);
gIslRock = islUp < uIslP[0] ? 1.0 : 0.0; gIslGround = 1.0 - gIslRock;
gIslCrev = (rim > 1.5 && rim < 2.5) ? 1.0 : rim > 0.5 ? 0.0 : vIslData.y; gIslAo = vIslData.z;
if (islStone) gIslCrev = clamp((gIslCrev - uIslStoneCrev) / (1.0 - uIslStoneCrev), 0.0, 1.0);   // 다시 빚은 돌: 큰 면 하나가 홈 바닥까지 이어지므로, 홈에 가까운 쪽만 틈으로(옆면은 빛 방향대로 밝거나 어둡게)
`);
      } else {
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_toon_fragment>', /* glsl */`
ToonMaterial material;
material.diffuseColor = islToScreen(diffuseColor.rgb);
`);
      }
    };
    m.customProgramCacheKey = () => 'island-look-8' + (terrain ? '-terrain' : sea ? '-sea' : '');
    m.userData.islandLook = true;
    return m;
  }
  /** 지형 재질: 바탕색을 표면 규칙으로 정함. 점 속성 aIslData(민물 거리, 세로 틈)·aIslData2(둘레 가림, 선 표시)가 있어야 함 */
  const terrainMaterial = () => patch(new THREE.MeshToonMaterial({ color: '#ffffff' }), true);
  /** 한 색 재질(물·소품·고양이): color = 화면에서 보일 '빛' 단계 색 */
  const plainMaterial = (color, opt = {}) => patch(new THREE.MeshToonMaterial({ color, ...opt }), false);
  /** 바다 재질: color = 깊은 물 색, map = 물가까지 거리 지도(그림), shore = island-slice.json 의 shore */
  const seaMaterial = (color, map, shore) => {
    map.minFilter = map.magFilter = THREE.LinearFilter; map.generateMipmaps = false; map.colorSpace = THREE.NoColorSpace;
    SEA.uSeaMap.value = map;
    SEA.uSeaBox.value.set(shore.x0, shore.y0, 1 / (shore.x1 - shore.x0), 1 / (shore.y1 - shore.y0));
    SEA.uSeaRange.value.set(shore.min, shore.max);
    return patch(new THREE.MeshToonMaterial({ color }), false, true);
  };
  /** 물길·폭포 재질(빛을 받지 않음): 가파른 면 = 아래로 흐르는 흰 줄무늬, 고인 물 = 한 색 */
  const fallMaterial = (color = '#B8E6F5', streak = '#F2FDFF') => new THREE.ShaderMaterial({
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
          if (t < 0.42) c = uS;
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  /** 바위 색조 고르기: 'video'(참고 영상: 밝은 곳·어두운 곳) | 'bright'(회보라, 첫 시도) | 'before'(처음 색). 채색 규칙은 그대로 */
  const setRockTone = (name) => {
    const t = ROCK_TONES[name] || ROCK_TONES.video;
    U.uIslC.value[7].copy(hex3(t.rock)); U.uIslC.value[8].copy(hex3(t.cliff));
    U.uIslRWarm.value.copy(hex3(t.warm)); U.uIslRCool.value.copy(hex3(t.cool)); U.uIslRDeep.value.copy(hex3(t.deep)); U.uIslRInk.value.copy(hex3(t.ink));
    U.uIslRK.value.set(...t.k); U.uIslRSat.value.set(...t.sat);
    U.uIslRCast.value.set(...(t.cast || [1, 1, 1]), t.cast ? 1 : 0);
    if (t.pebble) U.uIslC.value[1].copy(hex3(t.pebble)); else U.uIslC.value[1].set(C.pebble[0], C.pebble[1], C.pebble[2]);
  };
  /** 윗면 가장자리의 바위 테 지도 넣기: map = island-rim.png, rim = island-rim.json */
  const setRim = (map, rim) => {
    map.minFilter = map.magFilter = THREE.LinearFilter; map.generateMipmaps = false; map.colorSpace = THREE.NoColorSpace;
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    U.uRimMap.value = map;
    U.uRimBox.value.set(rim.x0, rim.y0, 1 / (rim.x1 - rim.x0), 1 / (rim.y1 - rim.y0));
    U.uRimP.value.set(rim.range, rim.z0, rim.z1, rim.ztol);
  };
  return { uniforms: U, sea: SEA, terrainMaterial, plainMaterial, seaMaterial, fallMaterial, setRockTone, setRim };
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
export function splitTerrain(geo, steep, crease = [26, 40]) {
  const g = prepareTerrainGeometry(geo), n = g.getAttribute('normal'), tri = n.count / 3;
  const pick = (rock) => {
    const idx = [];
    const d2 = g.getAttribute('aIslData2');                    // 둘째 값의 y 가 2 = 다시 빚은 돌의 면(누워 있어도 바위 면으로)
    for (let t = 0; t < tri; t++) if ((n.getY(t * 3) < steep || (!!d2 && d2.getY(t * 3) > 1.5)) === rock) idx.push(t * 3, t * 3 + 1, t * 3 + 2);
    const o = new THREE.BufferGeometry();
    for (const name of Object.keys(g.attributes)) {
      const a = g.getAttribute(name), arr = new Float32Array(idx.length * a.itemSize);
      for (let i = 0; i < idx.length; i++) for (let c = 0; c < a.itemSize; c++) arr[i * a.itemSize + c] = a.array[idx[i] * a.itemSize + c];
      o.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
    }
    const fn = o.getAttribute('normal'), upArr = new Float32Array(fn.count);
    for (let i = 0; i < fn.count; i++) upArr[i] = fn.getY(i);
    o.setAttribute('aIslUp', new THREE.BufferAttribute(upArr, 1));
    const ang = crease[rock ? 0 : 1];
    if (ang > 0) toCreasedNormals(o, ang * Math.PI / 180);
    o.computeBoundingSphere(); o.computeBoundingBox();
    return o;
  };
  return { rock: pick(true), ground: pick(false) };
}
