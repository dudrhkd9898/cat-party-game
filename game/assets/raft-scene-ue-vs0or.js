import{A as e,B as t,Ct as n,D as r,G as i,Gn as a,Ht as o,Jn as s,K as c,Nt as l,Rn as u,Sr as d,St as f,Tr as p,_ as m,br as h,dt as g,ft as _,gr as v,i as y,j as b,mt as x,or as S,q as C,qt as w,r as T,tn as E,v as D,xr as O}from"./three.core-DQAk5Xn1.js";import{a as k}from"./felt-doll-sy2oj_Zr.js";import{n as A,r as j,s as M}from"./clay-look-Do1o4xIn.js";import{r as N,t as P}from"./camp-scene-D6HrlM6P.js";import{t as F}from"./props-1mXJQSf6.js";var I=`
#define bl_rot(x, k) (((x) << (k)) | ((x) >> (32 - (k))))
uint bl_hash3(uint kx, uint ky, uint kz) {
  uint a, b, c; a = b = c = 0xdeadbeefu + (3u << 2u) + 13u;
  c += kz; b += ky; a += kx;
  c ^= b; c -= bl_rot(b, 14); a ^= c; a -= bl_rot(c, 11); b ^= a; b -= bl_rot(a, 25); c ^= b; c -= bl_rot(b, 16);
  a ^= c; a -= bl_rot(c, 4); b ^= a; b -= bl_rot(a, 14); c ^= b; c -= bl_rot(b, 24);
  return c;
}
uint bl_hash4(uint kx, uint ky, uint kz, uint kw) {
  uint a, b, c; a = b = c = 0xdeadbeefu + (4u << 2u) + 13u;
  a += kx; b += ky; c += kz;
  a -= c; a ^= bl_rot(c, 4); c += b; b -= a; b ^= bl_rot(a, 6); a += c; c -= b; c ^= bl_rot(b, 8); b += a;
  a -= c; a ^= bl_rot(c, 16); c += b; b -= a; b ^= bl_rot(a, 19); a += c; c -= b; c ^= bl_rot(b, 4); b += a;
  a += kw;
  c ^= b; c -= bl_rot(b, 14); a ^= c; a -= bl_rot(c, 11); b ^= a; b -= bl_rot(a, 25); c ^= b; c -= bl_rot(b, 16);
  a ^= c; a -= bl_rot(c, 4); b ^= a; b -= bl_rot(a, 14); c ^= b; c -= bl_rot(b, 24);
  return c;
}
float bl_u2f(uint k) { return float(k) / float(0xFFFFFFFFu); }
// 칸 → 그 칸의 점 자리(0~1). 블렌더는 판마다 난수가 다름:
//   BL_HASH_PCG 가 있으면 요즘 블렌더(5.x: 정수 PCG) — 기준 그림(bpy 5.3 Cycles)과 점 단위로 같음
//   없으면 예전 블렌더(4.1 = 원본 파일을 저장한 판: 젠킨스 해시)
#ifdef BL_HASH_PCG
vec3 bl_hash33(vec3 k) {
  uvec3 v = uvec3(ivec3(k));
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= uvec3(ivec3(v) >> 16);
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return vec3(v & 0x7FFFFFFFu) * (1.0 / 2147483647.0);
}
#else
vec3 bl_hash33(vec3 k) {
  uint x = floatBitsToUint(k.x), y = floatBitsToUint(k.y), z = floatBitsToUint(k.z);
  return vec3(bl_u2f(bl_hash3(x, y, z)), bl_u2f(bl_hash4(x, y, z, floatBitsToUint(1.0))), bl_u2f(bl_hash4(x, y, z, floatBitsToUint(2.0))));
}
#endif
// 보로노이 F1 (3D, 무작위 1): 가장 가까운 점까지 거리
float bl_voronoi_f1(vec3 coord) {
  vec3 cell = floor(coord), local = coord - cell; float d = 3.4e38;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec3 o = vec3(float(i), float(j), float(k));
    d = min(d, distance(o + bl_hash33(cell + o), local));
  }
  return d;
}
// 보로노이 Smooth F1 (부드러움 1 → 안에서 0.5)
float bl_voronoi_smooth_f1(vec3 coord) {
  const float sm = 0.5;
  vec3 cell = floor(coord), local = coord - cell; float sd = 0.0, h = -1.0;
  for (int k = -2; k <= 2; k++) for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec3 o = vec3(float(i), float(j), float(k));
    float d = distance(o + bl_hash33(cell + o), local);
    h = h == -1.0 ? 1.0 : smoothstep(0.0, 1.0, 0.5 + 0.5 * (sd - d) / sm);
    sd = mix(sd, d, h) - sm * h * (1.0 - h);
  }
  return sd;
}
// 펄린 잡음 (Noise Texture, fBM 겹 0, 정규화): 0~1
float bl_grad(uint hash, float x, float y, float z) {
  uint h = hash & 15u; float u = h < 8u ? x : y; float vt = (h == 12u || h == 14u) ? x : z; float v = h < 4u ? y : vt;
  return ((h & 1u) != 0u ? -u : u) + ((h & 2u) != 0u ? -v : v);
}
float bl_fade(float t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
float bl_noise(vec3 p) {
  vec3 fl = floor(p), f = p - fl; ivec3 I = ivec3(fl);
  uint X = uint(I.x), Y = uint(I.y), Z = uint(I.z);
  float u = bl_fade(f.x), v = bl_fade(f.y), w = bl_fade(f.z);
  float v0 = bl_grad(bl_hash3(X, Y, Z), f.x, f.y, f.z), v1 = bl_grad(bl_hash3(X + 1u, Y, Z), f.x - 1.0, f.y, f.z);
  float v2 = bl_grad(bl_hash3(X, Y + 1u, Z), f.x, f.y - 1.0, f.z), v3 = bl_grad(bl_hash3(X + 1u, Y + 1u, Z), f.x - 1.0, f.y - 1.0, f.z);
  float v4 = bl_grad(bl_hash3(X, Y, Z + 1u), f.x, f.y, f.z - 1.0), v5 = bl_grad(bl_hash3(X + 1u, Y, Z + 1u), f.x - 1.0, f.y, f.z - 1.0);
  float v6 = bl_grad(bl_hash3(X, Y + 1u, Z + 1u), f.x, f.y - 1.0, f.z - 1.0), v7 = bl_grad(bl_hash3(X + 1u, Y + 1u, Z + 1u), f.x - 1.0, f.y - 1.0, f.z - 1.0);
  float r = mix(mix(mix(v0, v1, u), mix(v2, v3, u), v), mix(mix(v4, v5, u), mix(v6, v7, u), v), w);
  return 0.5 * (0.9820 * r) + 0.5;
}
`,L=`
float bl_dodge1(float a, float b, float fac) { if (a == 0.0) return 0.0; float t = 1.0 - fac * b; if (t <= 0.0) return 1.0; t = a / t; return t > 1.0 ? 1.0 : t; }
vec3 bl_dodge(vec3 a, vec3 b, float fac) { return vec3(bl_dodge1(a.r, b.r, fac), bl_dodge1(a.g, b.g, fac), bl_dodge1(a.b, b.b, fac)); }
float bl_burn1(float a, float b, float fac) { float t = (1.0 - fac) + fac * b; if (t <= 0.0) return 0.0; t = 1.0 - (1.0 - a) / t; return clamp(t, 0.0, 1.0); }
vec3 bl_burn(vec3 a, vec3 b, float fac) { return vec3(bl_burn1(a.r, b.r, fac), bl_burn1(a.g, b.g, fac), bl_burn1(a.b, b.b, fac)); }
float bl_soft(float a, float b, float fac) { float scr = 1.0 - (1.0 - b) * (1.0 - a); return (1.0 - fac) * a + fac * ((1.0 - a) * b * a + a * scr); }
float bl_screen(float a, float b, float fac) { return 1.0 - ((1.0 - fac) + fac * (1.0 - b)) * (1.0 - a); }
float bl_ramp(float x, float p0, float p1) { return clamp((x - p0) / (p1 - p0), 0.0, 1.0); }
vec3 bl_agx(vec3 color) {
  const mat3 TO2020 = mat3(vec3(0.6274, 0.0691, 0.0164), vec3(0.3293, 0.9195, 0.0880), vec3(0.0433, 0.0113, 0.8956));
  const mat3 FROM2020 = mat3(vec3(1.6605, -0.1246, -0.0182), vec3(-0.5876, 1.1329, -0.1006), vec3(-0.0728, -0.0083, 1.1187));
  const mat3 INSET = mat3(vec3(0.856627153315983, 0.137318972929847, 0.11189821299995), vec3(0.0951212405381588, 0.761241990602591, 0.0767994186031903), vec3(0.0482516061458583, 0.101439036467562, 0.811302368396859));
  const mat3 OUTSET = mat3(vec3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826), vec3(-0.11060664309660323, 1.157823702216272, -0.11060664309660294), vec3(-0.016493938717834573, -0.016493938717834257, 1.2519364065950405));
  color = INSET * (TO2020 * color);
  color = clamp((log2(max(color, 1e-10)) + 12.47393) / (4.026069 + 12.47393), 0.0, 1.0);
  vec3 x2 = color * color, x4 = x2 * x2;
  color = 15.5 * x4 * x2 - 40.14 * x4 * color + 31.96 * x4 - 6.868 * x2 * color + 0.4298 * x2 + 0.1191 * color - 0.00232;
  color = OUTSET * color;
  color = pow(max(vec3(0.0), color), vec3(2.2));
  color = clamp(FROM2020 * color, 0.0, 1.0);
  // three.js 근사식과 블렌더 5.3 AgX 의 남은 차이를 기준 그림에 맞춰 보정(채도 1.076 · 감마 1.053 · 밝기 0.977)
  float L = dot(color, vec3(0.2126, 0.7152, 0.0722));
  return clamp(0.97652507 * pow(max(L + 1.07601232 * (color - L), 1e-6), vec3(1.05269472)), 0.0, 1.0);
}
`,R=`
#define MAX_WAVES 8
#define MAX_CALM 8
uniform vec4 uWaveShape[MAX_WAVES]; // xy = 방향, z = k(2π/파장), w = 각속도
uniform vec2 uWaveSize[MAX_WAVES];  // x = 높이, y = 가파름 0~1
uniform float uWaveClock[MAX_WAVES];
uniform int uWaveCount;
uniform vec4 uCalmX[MAX_CALM];
uniform vec4 uCalmZ[MAX_CALM];
uniform int uCalmCount;
uniform vec2 uEye;          // 파도가 사라지는 거리의 기준점(보통 카메라가 바라보는 곳의 x, z)
uniform vec2 uWaveFade;     // 몇 파장 거리에서 사라지기 시작/끝

float waveFade(int i, float dist) {
  float len = 6.2832 / uWaveShape[i].z;
  return 1.0 - smoothstep(len * uWaveFade.x, len * uWaveFade.y, dist);
}
float calmFactor(vec2 p) {
  float k = 1.0;
  for (int i = 0; i < MAX_CALM; i++) {
    if (i >= uCalmCount) break;
    vec2 local = vec2(dot(uCalmX[i].xy, p) + uCalmX[i].z, dot(uCalmZ[i].xy, p) + uCalmZ[i].z);
    float inside = 1.0 - smoothstep(1.0 - uCalmZ[i].w, 1.0, length(local));
    k = min(k, 1.0 - uCalmX[i].w * inside);
  }
  return k;
}
float wavePhase(int i, vec2 p) { return uWaveShape[i].z * dot(uWaveShape[i].xy, p) - uWaveClock[i]; }
#ifdef OCEAN_RIDGE
// 밀려오는 물마루(원본에 없음, 2026-12-24): 바다 겉면이 길게 솟아 앞으로 말리며 지나감
uniform vec4 uRidge[OCEAN_RIDGE];   // xy = 나아가는 방향, z = 마루가 있는 자리(방향으로 잰 거리), w = 높이(0 = 없음)
uniform vec4 uRidgeB[OCEAN_RIDGE];  // x = 옆으로 가운데, y = 옆 반길이, z = 앞쪽 너비, w = 앞으로 말리는 정도
const float ridge_back = 2.5;       // 뒤쪽 비탈은 앞쪽보다 이만큼 길게
// q = 마루에서 앞으로 잰 거리 ÷ 앞쪽 너비 → x 앞으로 밀림(너비 단위), y 높이 0~1
vec2 ridgeShape(float q, float curl) {
  float h = 0.5 + 0.5 * cos(3.14159 * clamp(q < 0.0 ? q / ridge_back : q, -1.0, 1.0));
  return vec2(curl * h * h, h);
}
// 그 자리가 물마루의 어디인지: x = q, y = 양끝에서 낮아지는 정도, z = 옆 자리
vec3 ridgeAt(int i, vec2 p) {
  vec4 a = uRidge[i], b = uRidgeB[i];
  float side = dot(vec2(-a.y, a.x), p) - b.x;
  float wob = 0.10 * sin(side * 3.1 + 1.0) + 0.06 * sin(side * 7.3);
  return vec3((dot(a.xy, p) - a.z) / b.z + b.w + wob, (1.0 - smoothstep(b.y * 0.62, b.y, abs(side))) * calmFactor(p), side);
}
#endif
`,ee=`
${R}
varying vec2 vFlat;
varying vec3 vWorld;
varying vec3 vView;
vec3 waveOffset(vec2 p, float dist) {
  vec3 o = vec3(0.0);
  float calm = calmFactor(p);
  for (int i = 0; i < MAX_WAVES; i++) {
    if (i >= uWaveCount) break;
    float f = waveFade(i, dist) * calm;
    float th = wavePhase(i, p);
    o.xz += uWaveShape[i].xy * (uWaveSize[i].y / uWaveShape[i].z * f * cos(th));
    o.y += uWaveSize[i].x * f * sin(th);
  }
#ifdef OCEAN_RIDGE
  for (int i = 0; i < OCEAN_RIDGE; i++) {
    if (uRidge[i].w <= 0.0) continue;
    vec3 r = ridgeAt(i, p); vec2 m = ridgeShape(r.x, uRidgeB[i].w) * r.y;
    o.xz += uRidge[i].xy * m.x * uRidgeB[i].z; o.y += uRidge[i].w * m.y;
  }
#endif
  return o;
}
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vFlat = wp.xz;
  wp.xyz += waveOffset(wp.xz, distance(wp.xz, uEye));
  vWorld = wp.xyz;
  vec4 mv = viewMatrix * wp;
  vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`,te=`
${R}
#define MAX_TRAIL_POINTS 64
#define MAX_TRAILS 8
varying vec2 vFlat;
varying vec3 vWorld;
varying vec3 vView;

uniform vec3 uAlbedo, uDeep, uShore, uShallowTint, uSss, uSky, uFoamColor;
uniform float uDepthColorDist, uDepthFadeDist, uShoreColorDepth, uShallowGlow;
uniform float uColorPatches, uColorPatchSize, uDarkStrength, uShallowOpacity;
uniform int uColorSteps;
uniform float uWaveShading, uSssStrength, uSkyReflection, uGlintSize, uGlint, uSparkle;
uniform vec2 uWind;
uniform sampler2D uDetail; uniform float uDetailScale, uDetailSpeed, uDetailStrength;
uniform sampler2D uFoamTex; uniform float uFoamScale, uFoamSpeed, uFoamGlow;
uniform float uCrestStart, uCrestEnd, uContactSize, uContactFlat, uShoreWash, uShoreFoam, uScattered;
uniform vec4 uTrail[MAX_TRAIL_POINTS];
uniform int uTrailEnd[MAX_TRAILS];
uniform vec4 uTrailBox[MAX_TRAILS];
uniform int uTrailCount;
// 길이 상수(원본은 고정값, 여기서는 크기 배율을 곱해 넘김):
// x 잔물결 사라짐 시작, y 끝, z 반짝임 거리, w 물마루 빛 높이
uniform vec4 uLen1;
// x 어두워짐 시작, y 끝, z 흩뿌린 거품 구역 크기, w 흩뿌린 거품 사라짐 시작
uniform vec4 uLen2;
// x 흩뿌린 거품 사라짐 끝, y 바닥 굴절(화면 비율/m), z 접촉선 흔들림 무늬 크기(반복/m), w 접촉선 흔들림(m)
uniform vec4 uLen3;
uniform vec3 uSunDir, uSunColor, uAmbSky, uAmbGround;
uniform float uTime;
uniform sampler2D uScreen;   // 물을 뺀 장면(선형 색)
uniform sampler2D uDepth;    // 그 깊이
uniform vec2 uRes;
uniform vec4 uRect;          // 화면을 나눠 그릴 때 이 그림이 차지한 자리(0~1: x, y, 폭, 높이). 보통 0,0,1,1
uniform mat4 uProjInv, uViewInv;
#ifdef OCEAN_FLOW
// 흐르는 물 무늬(개울): 물길을 따라 흘러가는 긴 줄기와 잔 빗살. 우리가 새로 짠 무늬(2026-12-21)
uniform sampler2D uFlowTex;  // 물길 표: 칸마다 (가운데 x, 반폭, 세기, 흐름 시각)
uniform vec4 uFlow;          // x 물길 시작 t(= -z), y 물길 길이, z 표 칸 수, w 기준 빠르기(m/s)
uniform vec4 uFlowLook;      // x 전체 세기, y 긴 줄기, z 빗살, w 무늬 크기(m)
#ifdef OCEAN_FLOW_PAINT
// 칠한 듯한 흐름 무늬(2026-12-21, 공개 강좌 영상의 순서를 따라 우리 코드로): 길게 늘인 얼룩 두 장 → 밀어 일그러뜨려 곱함
// → 뚝 끊은 얼룩을 더함 → 물가를 밝게 → 급류를 밝게 → 색 단계로 칠함
uniform vec4 uFlowPaint;     // x 옆 방향 잦기, y 흐름 방향 잦기, z 바닥을 덮는 정도, w 확인용 층(0 = 끔)
uniform vec4 uFlowPaint2;    // x 일그러뜨림, y 끊은 얼룩 세기, z 물가 밝기, w 색 경계 부드러움
uniform vec3 uFlowRamp[5];   // 어두운 것부터 다섯 색(선형)
#endif
#endif

#ifdef OCEAN_MARKS
uniform vec4 uMark[OCEAN_MARKS];   // 물 위에 붙는 표시(원본에 없음): x, z, 반지름, 세기(+ 퍼지는 물거품 고리, - 어두운 그늘, 0 = 없음)
#endif
//@HEAD
const float color_step_softness = 0.25;
const float sss_base = 0.3;
const float sss_power = 3.0;
const float sparkle_roughness = 1.6;
const float sparkle_sharpness = 600.0;
const float foam_softness = 0.05;
const float contact_foam_rise = 1.5;
const float shore_foam_breath = 1.5;
const float scattered_foam_scale = 1.4;

vec3 waveNormal(vec2 p, float dist, out float squeeze, out float rise) {
  float sx = 0.0, sz = 0.0, xx = 0.0, zz = 0.0, xz = 0.0;
  rise = 0.0;
  float calm = calmFactor(p);
  for (int i = 0; i < MAX_WAVES; i++) {
    if (i >= uWaveCount) break;
    vec2 d = uWaveShape[i].xy;
    float f = waveFade(i, dist) * calm;
    float th = wavePhase(i, p);
    float s = sin(th), c = cos(th);
    float ka = uWaveShape[i].z * uWaveSize[i].x * f;
    float q = uWaveSize[i].y * f;
    sx += d.x * ka * c; sz += d.y * ka * c;
    xx += d.x * d.x * q * s; zz += d.y * d.y * q * s; xz += d.x * d.y * q * s;
    rise += uWaveSize[i].x * f * s;
  }
  vec3 ax = vec3(1.0 - xx, sx, -xz);
  vec3 az = vec3(-xz, sz, 1.0 - zz);
  squeeze = (1.0 - xx) * (1.0 - zz) - xz * xz;
  vec3 wn = normalize(cross(az, ax));
#ifdef OCEAN_RIDGE
  for (int i = 0; i < OCEAN_RIDGE; i++) {
    if (uRidge[i].w <= 0.0) continue;
    vec3 r = ridgeAt(i, p); float e = 0.03, w = uRidgeB[i].z;
    vec2 m = (ridgeShape(r.x + e, uRidgeB[i].w) - ridgeShape(r.x - e, uRidgeB[i].w)) * r.y / (2.0 * e);
    vec2 t = normalize(vec2(1.0 + m.x, m.y * uRidge[i].w / w));       // 앞뒤로 자른 면에서 겉면이 뻗는 쪽
    float bend = length(t - vec2(1.0, 0.0));
    wn = normalize(mix(wn, vec3(-uRidge[i].x * t.y, t.x, -uRidge[i].y * t.y), clamp(bend * 3.0, 0.0, 1.0)));
  }
#endif
  return wn;
}
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float valueNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
float noise2(vec2 p) { return valueNoise(p) * 0.65 + valueNoise(p * 2.13 + 17.0) * 0.35; }
#ifdef OCEAN_SOFT_FOAM
// 부드러운 물거품(바다 뗏목 2026-12-25): 칸마다 크기가 다른 둥근 방울. 가운데가 1, 가장자리로 갈수록 0. 진할수록 방울끼리 붙어 폭신한 덩어리가 됨
float foamBubbles(vec2 p) {
  vec2 i = floor(p), f = p - i; float s = 0.0;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 o = vec2(a, b), c = o + 0.5 + 0.55 * (vec2(hash12(i + o), hash12(i + o + 31.7)) - 0.5); float r = 0.42 + 0.36 * hash12(i + o + 7.9), d = length(f - c) / r; float v = max(0.0, 1.0 - d * d); s = 1.0 - (1.0 - s) * (1.0 - v * 0.92); }
  return s;
}
float foamPattern(float amount, float pattern) { return smoothstep(1.0 - amount - 0.16, 1.0 - amount + 0.34, pattern) * smoothstep(0.02, 0.35, amount); }
#else
float foamPattern(float amount, float pattern) {
  return smoothstep(1.0 - amount, 1.0 - amount + foam_softness, pattern) * step(0.001, amount);
}
#endif
#ifdef OCEAN_FLOW
vec4 flowRow(float t) {
  float f = clamp((t - uFlow.x) / uFlow.y, 0.0, 1.0) * (uFlow.z - 1.0);
  int i = int(floor(f)); int j = min(i + 1, int(uFlow.z) - 1);
  return mix(texelFetch(uFlowTex, ivec2(i, 0), 0), texelFetch(uFlowTex, ivec2(j, 0), 0), fract(f));
}
float flowHash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
// x = 흰 줄기·빗살(0~1), y = 물길 안쪽(0~1)
vec2 flowPattern(vec2 p) {
  float t = -p.y;
  vec4 row = flowRow(t);
  float across = p.x - row.x, hw = max(row.y, 1e-3);
  float inside = 1.0 - smoothstep(hw * 0.92, hw * 1.05, abs(across));
  inside *= step(uFlow.x, t) * step(t, uFlow.x + uFlow.y);
  if (inside <= 0.0 || row.z <= 0.0) return vec2(0.0, inside);
  float u = uFlowLook.w;
  float a = across / u;                       // 물길 옆 방향
  float s = (row.w - uTime) * uFlow.w / u;    // 물길 따라(흘러감)
  // 긴 줄기: 길게 늘인 잡음의 등고선 → 나뭇결처럼 굽이치며 갈라지는 가는 선
  float aw = a + 0.16 * (valueNoise(vec2(s * 0.6, a * 0.8 + 2.0)) - 0.5);
  float g = noise2(vec2(aw * 2.4, s * 0.5)) + 0.22 * valueNoise(vec2(aw * 6.0 + 3.1, s * 1.3));
  float gs = g * 2.3;
  float band = abs(fract(gs) - 0.5);
  float wline = 0.022 + fwidth(gs) * 0.8;
  float line = 1.0 - smoothstep(wline * 0.5, wline * 1.5, band);
  line *= smoothstep(0.47, 0.6, noise2(vec2(a * 1.1 + 9.0, s * 0.3 + 4.0)));   // 군데군데만
  line *= 1.0 - smoothstep(0.5, 1.5, fwidth(gs));                                 // 멀리서 뭉개지면 뺌
  // 빗살: 잘게 선 세로 줄 무리. 무리의 위아래 끝이 줄마다 들쭉날쭉
  float ca = a * 60.0, col = floor(ca), fc = fract(ca);
  float jag = flowHash(col) - 0.5;
  float blob = noise2(vec2(a * 2.0 + 5.0, s * 3.2 + jag * 1.6));
  float comb = smoothstep(0.58, 0.62, blob) * step(0.42, flowHash(col + 17.0));
  comb *= smoothstep(0.0, 0.3, fc) * (1.0 - smoothstep(0.7, 1.0, fc));
  comb *= 1.0 - smoothstep(0.35, 0.8, fwidth(ca));                               // 멀리서는 사라짐
  float k = max(line * uFlowLook.y, comb * uFlowLook.z) * row.z * uFlowLook.x;
  return vec2(clamp(k, 0.0, 1.0) * inside, inside);
}
#ifdef OCEAN_FLOW_FALL
${I}
${L}
// 폭포 무늬를 물길 위에: 가로 = 물길 옆 방향(원본 판 폭 2 = 무늬 크기), 세로 = 물길 따라(원본 판 길이 4), 무늬는 하류로 흘러감.
// 원본의 층(큰 물결·가는 줄·그늘)과 4.1 난수를 쓰되 수치를 조금 바꿈. 둥근 자리 반사 층은 뺌. rgb = 색, a = 물길 안쪽
// 부드러운 보로노이의 가벼운 판(깊이 방향 이웃을 ±1 칸만 봄: 평면 위에서는 거의 같은 그림)
float fallSmoothF1(vec3 coord) {
  const float sm = 0.5;
  vec3 cell = floor(coord), local = coord - cell; float sd = 0.0, h = -1.0;
  for (int k = -1; k <= 1; k++) for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec3 o = vec3(float(i), float(j), float(k));
    float d = distance(o + bl_hash33(cell + o), local);
    h = h == -1.0 ? 1.0 : smoothstep(0.0, 1.0, 0.5 + 0.5 * (sd - d) / sm);
    sd = mix(sd, d, h) - sm * h * (1.0 - h);
  }
  return sd;
}
vec4 flowFall(vec2 p) {
  float t = -p.y;
  vec4 row = flowRow(t);
  float across = p.x - row.x, hw = max(row.y, 1e-3);
  float inside = 1.0 - smoothstep(hw * 0.97, hw * 1.08, abs(across));
  inside *= step(uFlow.x, t) * step(t, uFlow.x + uFlow.y);
  if (inside <= 0.0) return vec4(0.0);
  float u = uFlowLook.w, F = uTime * 30.0 * uFlowPaint.x;
  vec2 uv = vec2(across / u + 0.5, -t / (2.0 * u));
  // 바탕: 원본의 위(연두) ~ 아래(짙은 초록) 사이 한 색(물가 쪽이 조금 밝음)
  vec3 col = mix(uFlowRamp[0], uFlowRamp[1], 0.35 + 0.3 * smoothstep(0.1, 0.9, 1.0 - abs(across) / hw));
  float d0 = bl_voronoi_smooth_f1(vec3(uv.x, uv.y * 0.05 + F / 400.0, 0.0) * 15.0);
  float big = bl_voronoi_f1(vec3(d0) * 0.5) >= 0.75 ? 1.0 : 0.0;
  col = bl_dodge(col, vec3(big), 0.5583333373069763);
  float thin = 1.0 - bl_ramp(bl_voronoi_f1(vec3(uv.x * 18.6, uv.y * 1.2 + F / 30.0, 0.0) * 6.0), 0.2909, 0.5682);
  thin *= 1.0 - smoothstep(0.02, 0.06, fwidth(uv.x));   // 멀리서 줄이 한 점보다 가늘어지면 뺌
  float patch_ = 1.0 - bl_ramp(bl_voronoi_f1(vec3(uv.x * 0.15, uv.y * 0.9 + F / 50.0, 0.0) * 6.9), 0.0, 0.4273);
  col = bl_dodge(col, vec3(thin), max(patch_, row.z));   // 급류에서는 가는 줄이 어디나
  float n = bl_noise(vec3(uv.x * 5.1, uv.y * 0.1, F / 30.0) * 5.0);
  col = bl_burn(col, vec3(n < 0.5136 ? 1.0 : 0.0), 0.09083302319049835);
  return vec4(bl_agx(col), inside);
}
#endif
#ifdef OCEAN_FLOW_PAINT
vec3 flowRamp(float v) {
  float w = uFlowPaint2.w;
  vec3 c = uFlowRamp[0];
  c = mix(c, uFlowRamp[1], smoothstep(0.13 - w, 0.13 + w, v));
  c = mix(c, uFlowRamp[2], smoothstep(0.33 - w, 0.33 + w, v));
  c = mix(c, uFlowRamp[3], smoothstep(0.55 - w, 0.55 + w, v));
  c = mix(c, uFlowRamp[4], smoothstep(0.8 - w, 0.8 + w, v));
  return c;
}
// x = 밝기 값(0 어두운 파랑 ~ 1 흰색), y = 물길 안쪽(0~1), z = 확인용 층 값
vec3 flowPaint(vec2 p) {
  float t = -p.y;
  vec4 row = flowRow(t);
  float across = p.x - row.x, hw = max(row.y, 1e-3);
  float inside = 1.0 - smoothstep(hw * 0.97, hw * 1.08, abs(across));
  inside *= step(uFlow.x, t) * step(t, uFlow.x + uFlow.y);
  if (inside <= 0.0) return vec3(0.0);
  float u = uFlowLook.w;
  float a = across / u * uFlowPaint.x;
  float s = (row.w - uTime) * uFlow.w / u * uFlowPaint.y;
  // ① 옅은 얼룩(큼직하고 흐릿함): 다른 얼룩을 미는 데 씀
  float n2 = noise2(vec2(a * 0.45 + 3.7, s * 0.5 + 1.3));
  // ② 진한 얼룩(길게 늘어난 줄기, 대비 셈)
  float n1 = smoothstep(0.18, 0.82, noise2(vec2(a, s)));
  // ③ 옅은 얼룩으로 자리를 밀어 다시 읽고(일그러뜨림) 진한 얼룩과 곱함
  vec2 push = (n2 - 0.5) * uFlowPaint2.x * vec2(1.0, 0.45);
  float adv = smoothstep(0.15, 0.85, noise2(vec2(a * 1.35 + 11.0, s * 0.8 + 5.0) + push));
  float base = adv * mix(0.35, 1.0, n1);
  // ④ 뚝 끊은 얼룩(또렷한 덩어리). 조금 더 빨리 흘러 덩어리끼리 엇갈림
  float n3 = noise2(vec2(a * 0.8 + 21.0, s * 0.62 - uTime * 0.07 + 9.0) + push * 0.7);
  float hard = smoothstep(0.5, 0.53, n3);
  float v = max(base * 0.75, hard * uFlowPaint2.y * mix(0.75, 1.0, adv));
  v = v * 0.8 + base * hard * 0.25;
  // ⑤ 물가를 밝게(가장자리 선은 얼룩을 따라 들쭉날쭉)
  float e = abs(across) / hw + (n1 - 0.5) * 0.22 + (n2 - 0.5) * 0.12;
  float border = smoothstep(0.4, 1.0, e);
  v += border * uFlowPaint2.z;
  // ⑥ 급류(물길 표의 세기)를 밝게: 줄기를 따라 희어짐
  v += row.z * (0.3 + 0.55 * n1);
  v = clamp(v, 0.0, 1.0);
  float dbg = uFlowPaint.w;
  float layer = dbg < 1.5 ? n1 : dbg < 2.5 ? n2 : dbg < 3.5 ? adv : dbg < 4.5 ? base : dbg < 5.5 ? hard : dbg < 6.5 ? border : v;
  return vec3(v, inside, layer);
}
#endif
#endif
// 물결 자국(배가 지나간 자리): x = 거품, y = 휘저어진 정도
vec2 trailWake(vec2 p, float pattern) {
  float foam = 0.0, churn = 0.0;
  int start = 0;
  for (int k = 0; k < MAX_TRAILS; k++) {
    if (k >= uTrailCount) break;
    int end = uTrailEnd[k];
    vec4 box = uTrailBox[k];
    if (any(lessThan(p, box.xy)) || any(greaterThan(p, box.zw))) { start = end; continue; }
    for (int i = 1; i < MAX_TRAIL_POINTS; i++) {
      if (i <= start) continue;
      if (i >= end) break;
      vec4 b = uTrail[i]; vec4 a = uTrail[i - 1];
      vec2 ab = b.xy - a.xy;
      float t = clamp(dot(p - a.xy, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
      float d = distance(p, a.xy + ab * t);
      float w = mix(a.w, b.w, t);
      if (d > w * 1.2) continue;
      float life = 1.0 - mix(a.z, b.z, t);
      float arm = 1.0 - smoothstep(w * 0.1, w * 0.3, abs(d - w * (0.8 + (pattern - 0.5) * 0.3)));
      float middle = (1.0 - smoothstep(w * 0.3, w * 0.75, d)) * life;
      foam = max(foam, max(foamPattern(arm * sqrt(life), pattern), foamPattern(middle, pattern)));
      churn = max(churn, (1.0 - smoothstep(w * 0.5, w * 1.1, d)) * life);
    }
    start = end;
  }
  return vec2(foam, churn);
}

void main() {
  vec3 sun = normalize(uSunDir);
  vec2 suv = gl_FragCoord.xy / uRes;
  float depthValue = texture(uDepth, suv).r;
  bool hasFloor = depthValue < 1.0;
  float camDist = length(vView);
  float squeeze, rise;
  vec3 waveN = waveNormal(vFlat, distance(vFlat, uEye), squeeze, rise);

  // 잔물결: 바람 따라 흐르는 노멀 그림 두 겹
  vec2 wind = normalize(uWind + vec2(1e-5));
  vec2 uv = vFlat * uDetailScale;
  vec2 d1 = texture(uDetail, uv + wind * uDetailSpeed * uTime).xy * 2.0 - 1.0;
  vec2 d2 = texture(uDetail, uv * 2.3 + vec2(wind.y, -wind.x) * uDetailSpeed * 1.4 * uTime).xy * 2.0 - 1.0;
  vec2 rippleXZ = (d1 + d2) * 0.5;
  float near = 1.0 - smoothstep(uLen1.x, uLen1.y, camDist);
  // 거품 무늬
  vec2 foamDrift = wind * uFoamSpeed * uTime;
  float pattern = texture(uFoamTex, vFlat * uFoamScale + foamDrift).r;
  float edgeNoise = texture(uFoamTex, vFlat * uLen3.z - foamDrift).r;
#ifdef OCEAN_SOFT_FOAM
  { vec2 q = vWorld.xz * OCEAN_SOFT_FOAM + 0.10 * vec2(sin(uTime * 0.9 + vWorld.z * 5.0), cos(uTime * 0.8 + vWorld.x * 5.0)); pattern = max(foamBubbles(q), 0.86 * foamBubbles(q * 1.9 + 3.7)); edgeNoise = noise2(vWorld.xz * OCEAN_SOFT_FOAM * 0.45 + uTime * 0.12); }
#endif
  vec2 sp = vFlat * uFoamScale * scattered_foam_scale - foamDrift * 0.5;
  float specks = texture(uFoamTex, sp + vec2(0.37, 0.71)).r
      * texture(uFoamTex, mat2(vec2(0.8, 0.6), vec2(-0.6, 0.8)) * sp * 0.73 + vec2(0.11, 0.53)).r;
  // 물 뒤의 바닥 자리(깊이 그림에서)
  vec4 viewFloor = uProjInv * vec4((suv - uRect.xy) / uRect.zw * 2.0 - 1.0, depthValue * 2.0 - 1.0, 1.0);
  viewFloor /= viewFloor.w;
  vec3 worldFloor = (uViewInv * vec4(viewFloor.xyz, 1.0)).xyz;
  vec3 floorN = normalize(cross(dFdx(worldFloor), dFdy(worldFloor)));
  float flatFloor = smoothstep(0.75, 0.9, abs(floorN.y));

  vec3 viewDir = normalize(cameraPosition - vWorld);
  if (isOrthographic) viewDir = normalize((uViewInv * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
  vec3 ripple = vec3(rippleXZ.x, 0.0, rippleXZ.y);
  vec3 n = normalize(mix(vec3(0.0, 1.0, 0.0), waveN, uWaveShading) + ripple * uDetailStrength * near);

  // 물 깊이
  float waterDepth = hasFloor ? vView.z - viewFloor.z : 1e4;
  float verticalDepth = hasFloor ? max(0.0, vWorld.y - worldFloor.y) : 1e4;
  float path = hasFloor ? distance(viewFloor.xyz, vView) : 1e4;
  float depthFactor = 1.0 - exp(-path / uDepthFadeDist);

  // 색: 얕으면 청록, 깊으면 파랑
  float deepness = 1.0 - exp(-path / uDepthColorDist);
  deepness = clamp(deepness + (noise2(vFlat / uColorPatchSize) - 0.5) * 2.0 * uColorPatches * smoothstep(0.1, 0.5, deepness), 0.0, 1.0);
  if (uColorSteps > 0) {
    float s = deepness * float(uColorSteps);
    float edge = smoothstep(1.0 - color_step_softness, 1.0, fract(s));
    deepness = min((floor(s) + edge) / float(uColorSteps), 1.0);
  }
  vec3 color = mix(uAlbedo, uDeep, deepness);
  color = mix(uShore, color, max(smoothstep(uShoreColorDepth * 0.7, uShoreColorDepth, verticalDepth), 1.0 - flatFloor));

  float paintK = 0.0;
#ifdef OCEAN_FLOW_PAINT
#ifdef OCEAN_FLOW_FALL
  vec4 fall = flowFall(vFlat);
  vec3 paint = vec3(0.0, fall.a, 0.0);
  paintK = fall.a * uFlowLook.x;
  color = mix(color, fall.rgb, paintK);
#else
  vec3 paint = flowPaint(vFlat);
  paintK = paint.y * uFlowLook.x;
  color = mix(color, flowRamp(paint.x), paintK);
#endif
#endif

  // 거품
  float crest = 1.0 - smoothstep(uCrestStart, uCrestEnd, squeeze);
#ifdef OCEAN_SOFT_FOAM
  crest *= 0.40 * smoothstep(0.42, 0.62, noise2(vWorld.xz * 1.1 + 3.0));      // 먼바다의 물마루는 군데군데 옅은 방울로만
#endif
  float wash = 1.0 - smoothstep(uShoreWash * 0.6, uShoreWash, verticalDepth);
#ifdef OCEAN_SOFT_FOAM
  wash = foamPattern(wash * 0.85, pattern);
#endif
  float foam = max(foamPattern(crest, pattern), wash);
  specks = sqrt(specks);
  float clumps = smoothstep(0.35, 0.8, noise2(vFlat / uLen2.z + 7.3));
  float speckAmount = uScattered * clumps * 4.0 * (1.0 - smoothstep(uLen2.w, uLen3.x, camDist)) * (1.0 - paintK);
  foam = max(foam, foamPattern(speckAmount, specks));
  float reach = uShoreFoam * max(1.0 + rise / max(uLen1.w, 1e-3) * 0.6 * shore_foam_breath, 0.3);
  float band = (1.0 - smoothstep(0.0, max(reach, 1e-3), verticalDepth + (edgeNoise - 0.5) * reach * 0.5)) * step(0.001, uShoreFoam) * flatFloor;
  foam = max(foam, foamPattern(band, pattern));
  float contact = uContactSize * mix(1.0, uContactFlat, flatFloor) * (1.0 + max(rise / max(uLen1.w, 1e-3) * 0.6, 0.0) * contact_foam_rise);
#ifdef OCEAN_SOFT_FOAM
  float edgeFoam = foamPattern(0.92 * (1.0 - smoothstep(contact * 0.10, contact * 1.25, waterDepth + (edgeNoise - 0.5) * contact * 0.6)), pattern);
#else
  float edgeFoam = 1.0 - step(contact, waterDepth + (edgeNoise - 0.5) * uLen3.w);
#endif
  foam = max(foam, edgeFoam);
  vec2 wake = trailWake(vWorld.xz, pattern);
  foam = max(foam, wake.x);
#if defined(OCEAN_FLOW) && !defined(OCEAN_FLOW_PAINT)
  vec2 flow = flowPattern(vFlat);
  foam = max(foam, flow.x);
#endif
  color = mix(color, uShore, wake.y * 0.45);
#ifdef OCEAN_SOFT_FOAM
  color = mix(color, uShore, (1.0 - smoothstep(0.0, contact * 2.2, waterDepth)) * 0.55);      // 거품 둘레의 물은 살짝 뽀얗게
#endif
#ifdef OCEAN_MARKS
  for (int i = 0; i < OCEAN_MARKS; i++) {
    vec4 m = uMark[i]; if (m.w == 0.0) continue;
    float d = distance(vWorld.xz, m.xy) + (edgeNoise - 0.5) * min(m.z * 0.16, 0.2 / uFoamScale);
    if (m.w > 0.0) { float w = min(0.02 / uFoamScale + m.z * 0.10, 0.22 / uFoamScale); foam = max(foam, foamPattern((1.0 - smoothstep(w * 0.35, w, abs(d - m.z))) * m.w, pattern)); }
    else color *= 1.0 + m.w * (1.0 - smoothstep(m.z * 0.82, m.z, d));
  }
#endif
#ifdef OCEAN_RIDGE
  for (int i = 0; i < OCEAN_RIDGE; i++) {
    if (uRidge[i].w <= 0.0) continue;
    vec3 r = ridgeAt(i, vFlat); if (r.x < -ridge_back || r.x > 1.6 || r.y <= 0.0) continue;
    float up = min(uRidge[i].w / (uRidgeB[i].z * 1.2), 1.0) * r.y, cur = texture(uFoamTex, vec2(r.z * uFoamScale * 0.83 + 0.25 * valueNoise(vec2(r.z * 1.7, 3.0)), r.x * 0.13 - uTime * 0.42)).r * 0.62 + texture(uFoamTex, vec2(r.z * uFoamScale * 1.31 + 0.4, r.x * 0.17 - uTime * 0.6)).r * 0.55;
    // 마루의 흰 테 + 앞면으로 쏟아지는 줄기 + 앞 발치의 거품 + 뒤에 남는 거품
    float lip = smoothstep(-0.55, -0.12, r.x) * (1.0 - smoothstep(0.22, 0.42, r.x)), fall = smoothstep(0.1, 0.4, r.x) * (1.0 - smoothstep(0.75, 1.0, r.x));
    float foot = smoothstep(0.7, 0.95, r.x) * (1.0 - smoothstep(1.1, 1.55, r.x)), tail = smoothstep(-ridge_back, -0.8, r.x) * (1.0 - smoothstep(-0.7, -0.3, r.x));
    foam = max(foam, foamPattern(max(max(lip * 1.05, fall * 0.55), max(foot * 0.8, tail * 0.5)) * up, max(cur, pattern * 0.9)));
    color = mix(color, uShore, (lip * 0.5 + fall * 0.75) * up * 0.6);
  }
#endif

  color *= 1.0 - smoothstep(uLen2.x, uLen2.y, camDist) * uDarkStrength;
  float fresnel = pow(1.0 - clamp(dot(n, viewDir), 0.0, 1.0), 4.0);
  #ifdef OCEAN_FLOW_FALL
  color = mix(color, uSky, fresnel * uSkyReflection * (1.0 - paintK));
#else
  color = mix(color, uSky, fresnel * uSkyReflection * (1.0 - 0.75 * paintK));
#endif

  // 물마루를 통과하는 빛
  vec2 look = -viewDir.xz;
  float towardSun = max(dot(normalize(look + vec2(1e-5)), normalize(sun.xz + vec2(1e-5))), 0.0);
  float glow = clamp(rise / uLen1.w, 0.0, 1.0) * mix(sss_base, 1.0, pow(towardSun, sss_power));
  vec3 sss = uSss * glow * uSssStrength * (1.0 - foam) * (1.0 - 0.7 * paintK);
  // 반짝임
  vec3 sparkleN = normalize(waveN + ripple * sparkle_roughness);
  float sparkle = pow(max(dot(reflect(-viewDir, sparkleN), sun), 0.0), sparkle_sharpness);
  sparkle = smoothstep(0.3, 0.6, sparkle) * uSparkle * (1.0 - foam) * (1.0 - smoothstep(uLen1.z * 0.7, uLen1.z, camDist));

  float cover = max(mix(uShallowOpacity, 1.0, depthFactor), foam);
#ifdef OCEAN_FLOW_PAINT
  cover = max(cover, paintK * uFlowPaint.z);
#endif
  vec2 bend = ripple.xz * uLen3.y * near * min(path, 2.0 * uLen1.w / 0.6);
  vec3 below = textureLod(uScreen, clamp(suv + bend, uRect.xy + 0.5 / uRes, uRect.xy + uRect.zw - 0.5 / uRes), 0.0).rgb * mix(uShallowTint, color * 1.4, depthFactor);
#ifdef OCEAN_SOFT_FOAM
  foam *= 0.94; vec3 foamC = mix(mix(uShore, uFoamColor, 0.62), uFoamColor, smoothstep(0.25, 0.85, pattern));      // 방울 가운데는 희고 사이는 물빛이 돎
#else
#define foamC uFoamColor
#endif
  vec3 albedo = mix(color, foamC, foam) * cover;
  vec3 glowShallow = color * uShallowGlow * (1.0 - deepness) * (1.0 - foam) * cover * flatFloor * (1.0 - paintK);
  vec3 emission = below * (1.0 - cover) + foamC * foam * uFoamGlow + sss * cover + vec3(sparkle) + glowShallow;

  // 빛: 둘레 빛 + 햇빛(램버트) + 툰 반짝임(원본 specular_toon 흉내)
  float ndl = max(dot(n, sun), 0.0);
  vec3 amb = mix(uAmbGround, uAmbSky, n.y * 0.5 + 0.5);
  vec3 h = normalize(sun + viewDir);
  float mid = (1.0 - uGlintSize) * (1.0 - uGlintSize);
  float spec = smoothstep(mid - uGlintSize * 0.5, mid + uGlintSize * 0.5, max(dot(n, h), 0.0)) * mid;
  vec3 light = amb + uSunColor * ndl;
#ifdef OCEAN_FLOW_PAINT
  // 칠한 무늬는 잔잔한 물에서 정한 색 그대로 보이게(파도는 그 둘레로만 밝고 어둡게)
  light = mix(light, light / (uAmbSky + uSunColor * max(sun.y, 0.0)), paintK * (1.0 - foam));
#endif
  vec3 lit = albedo * light + uSunColor * spec * uGlint * (1.0 - foam) * (1.0 - 0.85 * paintK) * 0.5 + emission;
#ifdef OCEAN_FLOW_FALL
  lit = mix(lit, fall.rgb, paintK * (1.0 - foam));   // 원본처럼 빛을 받지 않는 색 그대로
#endif
  //@FINISH
  gl_FragColor = vec4(lit, 1.0);
#ifdef OCEAN_FLOW_PAINT
  if (uFlowPaint.w > 0.5 && paint.y > 0.0) gl_FragColor.rgb = uFlowPaint.w > 7.5 ? flowRamp(paint.x) : vec3(pow(paint.z, 2.2));
#endif
  #include <colorspace_fragment>
}
`,z=9.8,B={calm:[[30,24,.14,.16],[75,14,.09,.14],[-15,8,.05,.12],[125,5,.025,.1]],lively:[[30,32,.45,.28],[75,19,.28,.24],[-15,11,.16,.2],[125,7,.08,.14],[50,4.5,.04,.1]],rough:[[30,48,1.1,.3],[65,28,.65,.26],[-10,16,.35,.2],[115,9,.16,.12],[45,5.5,.07,.08]]},V={albedo:[0,.78,.8],deep:[.02,.3,.66],shore:[.45,.97,.88],shallowTint:[.55,.95,.9],sss:[.2,.75,.7],sky:[.78,.93,.98],foamColor:[1,1,1],depthColorDist:5,depthFadeDist:8,shoreColorDepth:1.2,shallowGlow:.35,colorPatches:.3,colorPatchSize:22,colorSteps:2,darkStrength:.5,shallowOpacity:.1,waveShading:.6,sssStrength:.6,skyReflection:.3,glintSize:.05,glint:.7,sparkle:.9,wind:[1,.3],detailScale:.08,detailSpeed:.03,detailStrength:.55,foamScale:.35,foamSpeed:.04,foamGlow:.15,crestStart:.2,crestEnd:.6,contactSize:.35,contactFlat:1,shoreWash:.12,shoreFoam:1.2,scattered:.12,detailFade:[30,120],sparkleDist:90,sssHeight:.6,dark:[70,300],scatterArea:14,scatterFade:[80,180],floorRefraction:.012,edgeScale:.3,edgeWobble:1,waveFade:[6,12],sunDir:[.4,.6,.7],sunColor:[1,1,1],ambSky:[.78,.86,.93],ambGround:[.42,.46,.48]},H=e=>new D().setRGB(e[0],e[1],e[2],x),U=e=>new D().setRGB(e[0],e[1],e[2],a);function W(e){return()=>{e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}function G(e,t,n){let r=new Float32Array(t*t*2);for(let e=0;e<t*t;e++){let t=n()*Math.PI*2;r[e*2]=Math.cos(t),r[e*2+1]=Math.sin(t)}let i=new Float32Array(e*e),a=e=>e*e*e*(e*(e*6-15)+10);for(let n=0;n<e;n++)for(let o=0;o<e;o++){let s=o/e*t,c=n/e*t,l=Math.floor(s),u=Math.floor(c),d=s-l,f=c-u,p=(e,n,i,a)=>{let o=(n%t*t+e%t)*2;return r[o]*i+r[o+1]*a},m=p(l,u,d,f),h=p(l+1,u,d-1,f),g=p(l,u+1,d,f-1),_=p(l+1,u+1,d-1,f-1),v=a(d),y=a(f);i[n*e+o]=m+(h-m)*v+(g+(_-g)*v-(m+(h-m)*v))*y}return i}function K(e=256){let t=W(7),n=new Float32Array(e*e);[[5,1],[10,.5],[20,.25]].forEach(([r,i])=>{let a=G(e,r,t);for(let e=0;e<n.length;e++)n[e]+=a[e]*i});let i=new Uint8Array(e*e*4),a=6*e/512*2.2;for(let t=0;t<e;t++)for(let r=0;r<e;r++){let o=(t,r)=>n[(r+e)%e*e+(t+e)%e],s=(o(r+1,t)-o(r-1,t))*a,c=(o(r,t+1)-o(r,t-1))*a,l=Math.hypot(s,c,1),u=(t*e+r)*4;i[u]=Math.round((-s/l*.5+.5)*255),i[u+1]=Math.round((-c/l*.5+.5)*255),i[u+2]=Math.round((1/l*.5+.5)*255),i[u+3]=255}return J(new r(i,e,e))}function q(e=256,t=8){let n=W(11),i=[];for(let e=0;e<t;e++)for(let r=0;r<t;r++)i.push([(r+n())/t,(e+n())/t]);let a=new Float32Array(e*e),o=1e9,s=-1e9;for(let n=0;n<e;n++)for(let r=0;r<e;r++){let c=(r+.5)/e,l=(n+.5)/e,u=Math.floor(c*t),d=Math.floor(l*t),f=9;for(let e=-1;e<=1;e++)for(let n=-1;n<=1;n++){let r=(u+n+t)%t,a=i[(d+e+t)%t*t+r],o=a[0]+Math.floor((u+n)/t)*1,s=a[1]+Math.floor((d+e)/t)*1,p=Math.hypot(o-c,s-l);p<f&&(f=p)}a[n*e+r]=f,o=Math.min(o,f),s=Math.max(s,f)}let c=new Uint8Array(e*e*4);for(let e=0;e<a.length;e++){let t=Math.round((a[e]-o)/(s-o)*255);c[e*4]=c[e*4+1]=c[e*4+2]=t,c[e*4+3]=255}return J(new r(c,e,e))}function J(e){return e.wrapS=e.wrapT=u,e.magFilter=g,e.minFilter=_,e.generateMipmaps=!0,e.colorSpace=``,e.needsUpdate=!0,e}var Y=null,ne=()=>Y||={detail:K(),foam:q()};function X(i={}){let a={...V,...i},u=i.scale??1,m=i.size??120,g=i.step??Math.max(.05,.5*u),_=Math.min(1024,Math.round(m/g)),y=i.geometry??new o(m,m,_,_);i.geometry||y.rotateX(-Math.PI/2);let b=ne(),x=e=>new O(e[0],e[1],e[2]),S={uWaveShape:{value:Array.from({length:8},()=>new d)},uWaveSize:{value:Array.from({length:8},()=>new h)},uWaveClock:{value:Array(8).fill(0)},uWaveCount:{value:0},uCalmX:{value:Array.from({length:8},()=>new d)},uCalmZ:{value:Array.from({length:8},()=>new d)},uCalmCount:{value:0},uEye:{value:new h},uWaveFade:{value:new h(...a.waveFade)},uAlbedo:{value:U(a.albedo)},uDeep:{value:U(a.deep)},uShore:{value:U(a.shore)},uShallowTint:{value:U(a.shallowTint)},uSss:{value:U(a.sss)},uSky:{value:U(a.sky)},uFoamColor:{value:U(a.foamColor)},uDepthColorDist:{value:a.depthColorDist*u},uDepthFadeDist:{value:a.depthFadeDist*u},uShoreColorDepth:{value:a.shoreColorDepth*u},uShallowGlow:{value:a.shallowGlow},uColorPatches:{value:a.colorPatches},uColorPatchSize:{value:a.colorPatchSize*u},uDarkStrength:{value:a.darkStrength},uShallowOpacity:{value:a.shallowOpacity},uColorSteps:{value:a.colorSteps},uWaveShading:{value:a.waveShading},uSssStrength:{value:a.sssStrength},uSkyReflection:{value:a.skyReflection},uGlintSize:{value:a.glintSize},uGlint:{value:a.glint},uSparkle:{value:a.sparkle},uWind:{value:new h(...a.wind)},uDetail:{value:b.detail},uDetailScale:{value:a.detailScale/u},uDetailSpeed:{value:a.detailSpeed},uDetailStrength:{value:a.detailStrength},uFoamTex:{value:b.foam},uFoamScale:{value:a.foamScale/u},uFoamSpeed:{value:a.foamSpeed},uFoamGlow:{value:a.foamGlow},uCrestStart:{value:a.crestStart},uCrestEnd:{value:a.crestEnd},uContactSize:{value:a.contactSize*u},uContactFlat:{value:a.contactFlat},uShoreWash:{value:a.shoreWash*u},uShoreFoam:{value:a.shoreFoam*u},uScattered:{value:a.scattered},uTrail:{value:Array.from({length:64},()=>new d)},uTrailEnd:{value:Array(8).fill(0)},uTrailBox:{value:Array.from({length:8},()=>new d)},uTrailCount:{value:0},uLen1:{value:new d(a.detailFade[0]*u,a.detailFade[1]*u,a.sparkleDist*u,a.sssHeight*u)},uLen2:{value:new d(a.dark[0]*u,a.dark[1]*u,a.scatterArea*u,a.scatterFade[0]*u)},uLen3:{value:new d(a.scatterFade[1]*u,a.floorRefraction/u,a.edgeScale/u,a.edgeWobble*u)},uSunDir:{value:x(a.sunDir).normalize()},uSunColor:{value:U(a.sunColor)},uAmbSky:{value:U(a.ambSky)},uAmbGround:{value:U(a.ambGround)},uTime:{value:0},uScreen:{value:null},uDepth:{value:null},uRes:{value:new h(1,1)},uProjInv:{value:new f},uViewInv:{value:new f},uRect:{value:new d(0,0,1,1)}},C={};if(i.flow){let e=i.flow,n=(e,t)=>typeof e==`function`?e:()=>e??t,a=n(e.center,0),o=n(e.halfWidth,1),s=n(e.speed,.3),c=n(e.strength,1),u=new Float32Array(2048),f=e.speedRef??s(e.t0??0),p=0;for(let t=0;t<512;t++){let n=(e.t0??0)+t/511*e.len;t&&(p+=e.len/511/Math.max(.02,s(n-e.len/511/2))),u[t*4]=a(n),u[t*4+1]=o(n),u[t*4+2]=c(n),u[t*4+3]=p}let m=new r(u,512,1,E,t);if(m.magFilter=m.minFilter=l,m.needsUpdate=!0,S.uFlowTex={value:m},S.uFlow={value:new d(e.t0??0,e.len,512,f)},S.uFlowLook={value:new d(e.amount??1,e.lines??.6,e.comb??.75,e.unit??1)},C.OCEAN_FLOW=1,e.style===`fall`)C.OCEAN_FLOW_PAINT=1,C.OCEAN_FLOW_FALL=1,S.uFlowPaint={value:new d(e.fallSpeed??.3,0,e.cover??.97,0)},S.uFlowPaint2={value:new d(0,0,0,0)},S.uFlowRamp={value:[H(e.top??[.456,.604,.25]),H(e.bottom??[.16,.209,.09]),new D,new D,new D]};else if(e.style===`paint`){C.OCEAN_FLOW_PAINT=1;let t=e.ramp??[`#4a55c8`,`#6f8fe0`,`#8fd0ea`,`#c9eef5`,`#f6fcfd`];S.uFlowPaint={value:new d(e.across??15,e.along??1.1,e.cover??.96,e.debug??0)},S.uFlowPaint2={value:new d(e.warp??1.1,e.hard??.7,e.border??.75,e.soft??.08)},S.uFlowRamp={value:t.map(e=>new D(e))}}}let w=i.marks??0,T=i.ridges??0;i.softFoam&&(C.OCEAN_SOFT_FOAM=i.softFoam.toFixed(2)),w&&(C.OCEAN_MARKS=w,S.uMark={value:Array.from({length:w},()=>new d)}),T&&(C.OCEAN_RIDGE=T,S.uRidge={value:Array.from({length:T},()=>new d)},S.uRidgeB={value:Array.from({length:T},()=>new d(0,1,1,0))}),i.finish&&Object.assign(S,i.finish.uniforms);let k=new s({vertexShader:ee,fragmentShader:te.replace(`//@HEAD`,i.finish?.head??``).replace(`//@FINISH`,i.finish?.body??``),uniforms:S,defines:C,side:2}),A=new n(y,k);A.position.set(i.center?.[0]??0,i.y??0,i.center?.[1]??0),A.frustumCulled=!1,A.name=`Ocean`,A.userData.noLine=!0;let j=[],M=[],N=0,P=Math.sqrt(u)*(i.speed??1);function F(e){let t=typeof e==`string`?B[e]:e;j=[],M=[];for(let[e,n,r,i]of t.slice(0,8)){let t=e*Math.PI/180,a=Math.PI*2/(n*u);j.push([Math.cos(t),Math.sin(t),a,Math.sqrt(z*a)*P]),M.push([r*u,i])}S.uWaveCount.value=j.length;for(let e=0;e<8;e++){let t=j[e]||[0,0,1,0],n=M[e]||[0,0];S.uWaveShape.value[e].set(...t),S.uWaveSize.value[e].set(...n)}}F(i.sea??`lively`);let I=1,L=(e,t,n)=>{let r=j[e];return r[2]*(r[0]*t+r[1]*n)-r[3]*N},R=[];function W(){S.uCalmCount.value=Math.min(R.length,8);for(let e=0;e<8;e++){let t=R[e];if(!t){S.uCalmX.value[e].set(0,0,0,0),S.uCalmZ.value[e].set(0,0,0,0);continue}let n=Math.cos(t.rot||0),r=Math.sin(t.rot||0),i=n/t.rx,a=r/t.rx,o=-r/t.rz,s=n/t.rz;S.uCalmX.value[e].set(i,a,-(i*t.x+a*t.z),t.calm??.8),S.uCalmZ.value[e].set(o,s,-(o*t.x+s*t.z),t.softness??.5)}}function G(e,t){let n=1;for(let r=0;r<S.uCalmCount.value;r++){let i=S.uCalmX.value[r],a=S.uCalmZ.value[r],o=i.x*e+i.y*t+i.z,s=a.x*e+a.y*t+a.z,c=Math.min(1,Math.max(0,(Math.hypot(o,s)-(1-a.w))/Math.max(a.w,1e-4))),l=1-c*c*(3-2*c);n=Math.min(n,1-i.w*l)}return n}function K(e,t){let n=0,r=0;for(let i=0;i<j.length;i++){let a=j[i],o=M[i][1]/a[2]*Math.cos(L(i,e,t));n+=a[0]*o,r+=a[1]*o}return[n,r]}function q(e,t,n=6){let r=G(e,t),i=e,a=t;for(let o=0;o<n;o++){let[n,o]=K(i,a);i=e-n*r,a=t-o*r}let o=0;for(let e=0;e<j.length;e++)o+=M[e][0]*Math.sin(L(e,i,a));return A.position.y+o*r*I}function J(e,t){let n=0;for(let r=0;r<T;r++){let i=S.uRidge.value[r],a=S.uRidgeB.value[r];if(i.w<=0)continue;let o=Math.abs(-i.y*e+i.x*t-a.x);if(o>a.y)continue;let s=(i.x*e+i.y*t-i.z)/a.z+a.w,c=s,l=0;for(let e=0;e<5;e++)l=.5+.5*Math.cos(Math.PI*Math.min(1,Math.max(-1,c<0?c/2.5:c))),c=s-a.w*l*l;n=Math.max(n,i.w*l*Math.min(1,(a.y-o)/(a.y*.38)))}return n&&n*G(e,t)}let Y=[];function X(){let e=0,t=0;for(let n of Y){if(t>=8)break;let r=e,i=n.isMoving(),a=64-e-!!i,o=n.points;for(let t=Math.max(o.length-a,0);t<o.length;t++){let r=o[t],i=n.ageOf(r[3]);S.uTrail.value[e++].set(r[0],r[2],i,n.widthAt(r[1],i))}if(i&&e<64&&e>r){let t=n.obj.getWorldPosition(new O);S.uTrail.value[e++].set(t.x,t.z,0,n.widthAt(n.speedFactor(),0))}if(e-r<2){e=r;continue}let s=1e9,c=1e9,l=-1e9,u=-1e9;for(let t=r;t<e;t++){let e=S.uTrail.value[t],n=e.w*1.2;s=Math.min(s,e.x-n),c=Math.min(c,e.y-n),l=Math.max(l,e.x+n),u=Math.max(u,e.y+n)}S.uTrailEnd.value[t]=e,S.uTrailBox.value[t].set(s,c,l,u),t++}S.uTrailCount.value=t}let Z=null,Q=new h;function re(t){t.getDrawingBufferSize(Q);let n=Math.max(1,Q.x|0),r=Math.max(1,Q.y|0);return Z&&Z.width===n&&Z.height===r||(Z?.dispose(),Z=new p(n,r,{type:c,depthTexture:new e(n,r)}),Z.depthTexture.type=v,S.uScreen.value=Z.texture,S.uDepth.value=Z.depthTexture,S.uRes.value.set(n,r)),Z}return{mesh:A,material:k,uniforms:S,scale:u,get time(){return N},set time(e){N=e},setWaves:F,setSun(e,t){S.uSunDir.value.copy(e).normalize(),t&&S.uSunColor.value.copy(t)},addCalm(e){return R.push(e),W(),e},removeCalm(e){let t=R.indexOf(e);t>=0&&R.splice(t,1),W()},addTrail(e){return Y.push(e),e},removeTrail(e){let t=Y.indexOf(e);t>=0&&Y.splice(t,1)},setStrength(e){if(e!==I){I=e;for(let t=0;t<j.length;t++)S.uWaveSize.value[t].x=M[t][0]*e}},setMarks(e){for(let t=0;t<w;t++){let n=e[t];n?S.uMark.value[t].set(...n):S.uMark.value[t].w=0}},setRidges(e){for(let t=0;t<T;t++){let n=e[t];n?(S.uRidge.value[t].set(n.dx,n.dz,n.s,n.h),S.uRidgeB.value[t].set(n.mid??0,n.half??1,n.width??.2,n.curl??.9)):S.uRidge.value[t].w=0}},getHeight:q,calmAt:G,ridgeHeight:J,getNormal(e,t,n=.4*u,r=2){let i=q(e+n,t,r)-q(e-n,t,r),a=q(e,t+n,r)-q(e,t-n,r);return new O(-i,2*n,-a).normalize()},update(e,t,n){N+=e,S.uTime.value+=e;for(let e=0;e<j.length;e++){let t=j[e][3]*N%(Math.PI*2);S.uWaveClock.value[e]=t<0?t+Math.PI*2:t}n?S.uEye.value.set(n.x,n.y??n.z):S.uEye.value.set(t.position.x,t.position.z);for(let t of Y)t.update(e);X()},render(e,t,n,r=null){let a=re(e);if(n.updateMatrixWorld(),S.uProjInv.value.copy(n.projectionMatrixInverse),S.uViewInv.value.copy(n.matrixWorld),r){let t=e.getPixelRatio(),n=Math.floor(r.x*t),i=Math.floor(r.y*t),o=Math.floor(r.w*t),s=Math.floor(r.h*t);a.viewport.set(n,i,o,s),a.scissor.set(n,i,o,s),a.scissorTest=!0,S.uRect.value.set(n/a.width,i/a.height,o/a.width,s/a.height),e.setViewport(r.x,r.y,r.w,r.h),e.setScissor(r.x,r.y,r.w,r.h),e.setScissorTest(!0)}else a.viewport.set(0,0,a.width,a.height),a.scissorTest=!1,S.uRect.value.set(0,0,1,1);let o=A.visible,s=t.background;if(A.visible=!1,i.under){t.background=i.under.color;for(let e of i.under.hide??[])e.visible=!1}if(e.setRenderTarget(a),e.render(t,n),A.visible=o,i.under){t.background=s;for(let e of i.under.hide??[])e.visible=!0}e.setRenderTarget(null),e.render(t,n)},dispose(){y.dispose(),k.dispose(),Z?.dispose()}}}var Z=class{constructor(e,t={}){let n=t.scale??1;this.obj=e,this.lifetime=t.lifetime??6,this.width=(t.width??.8)*n,this.spread=t.spread??2.5,this.spacing=(t.spacing??.8)*n,this.minSpeed=(t.minSpeed??.3)*n,this.fullSpeed=(t.fullSpeed??8)*n,this.slowWidth=t.slowWidth??.4,this.points=[],this.clock=0,this.last=null,this.prev=null,this.speed=0}update(e){this.clock+=e;let t=this.obj.getWorldPosition(new O);if(this.last||(this.last=t.clone(),this.prev=t.clone()),e>0){let n=Math.hypot(t.x-this.prev.x,t.z-this.prev.z);this.speed+=(n/e-this.speed)*(1-Math.exp(-8*e))}for(this.prev.copy(t),Math.hypot(t.x-this.last.x,t.z-this.last.z)>=this.spacing?(this.last.copy(t),this.speed>=this.minSpeed&&this.points.push([t.x,this.speedFactor(),t.z,this.clock])):this.speed<this.minSpeed&&this.last.copy(t);this.points.length&&this.clock-this.points[0][3]>this.lifetime;)this.points.shift()}ageOf(e){return Math.min(1,Math.max(0,(this.clock-e)/this.lifetime))}speedFactor(){return Math.min(1,Math.max(0,(this.speed-this.minSpeed)/Math.max(this.fullSpeed-this.minSpeed,.01)))}widthAt(e,t){return this.width*(this.slowWidth+(1-this.slowWidth)*e)*(1+this.spread*t)}isMoving(){return this.speed>=this.minSpeed}};function Q(e,t,n={}){let r=n.radius??.8*e.scale,i=n.follow??6,a=n.sink??0,o=n.tilt??!0,s=t.position.y,c=new O(0,1,0),l=new O(0,1,0),u=new w,d=new w;return{obj:t,update(n){s=e.getHeight(t.position.x,t.position.z,2)-a,o&&c.copy(e.getNormal(t.position.x,t.position.z,r));let f=1-Math.exp(-i*n);t.position.y+=(s-t.position.y)*f,o&&(d.setFromAxisAngle(l,t.userData.yaw??0),u.setFromUnitVectors(l,c).multiply(d),t.quaternion.slerp(u,f))}}}var re=1.12,ie=.45,ae={Head:.24,Spine1:-.14,Spine2:-.12,Tail:-.12,TailFin:-.16};async function oe(e,t=window.PROPS_BASE||`./props/`){let n=await k(window.PROPS_SHARK||`${t}shark.glb`),r=n.scene,a=new i,o=Object.fromEntries(n.animations.map(e=>[e.name,e])),s=new T(r);r.traverse(t=>{t.isMesh&&(t.material=e,t.castShadow=t.receiveShadow=!0,t.frustumCulled=!1)}),r.rotation.y=Math.PI/2,r.scale.setScalar(re),a.add(r),a.updateMatrixWorld(!0);for(let e of n.animations)e.tracks=e.tracks.filter(e=>e.name.endsWith(`.quaternion`)||e.name===`Root.position`);let c=new O(0,1,0),l=new w,u=Object.entries(ae).map(([e,t])=>{let n=r.getObjectByName(e);return{b:n,k:t,ax:c.clone().applyQuaternion(n.getWorldQuaternion(l).invert()),q0:n.quaternion.clone()}}),d=s.clipAction(o.swim),f=s.clipAction(y.makeClipAdditive(o.bite.clone(),0,o.rest,40));d.play(),f.play(),f.timeScale=0,f.setEffectiveWeight(0),s.update(0);let p=0,m=1,h=0;return{group:a,mixer:s,update(e,{speed:t=1,turn:n=0,chew:r=null}){let i=1-Math.exp(-6*e);m+=(t-m)*i,p+=(Math.max(-1.9,Math.min(1.9,n/Math.max(.45,m)))-p)*i,d.timeScale=Math.min(2.3,.55+.75*m),d.setEffectiveWeight(Math.min(1,.55+.4*m));let a=r!=null&&r>-.45*.65;h+=Math.max(-e/.25,Math.min(e/.14,+!!a-h)),f.setEffectiveWeight(h),r!=null&&(f.time=(r%ie+ie)%ie);for(let e of u)e.b.quaternion.copy(e.q0);s.update(e);for(let e of u)e.q0.copy(e.b.quaternion),e.b.rotateOnAxis(e.ax,e.k*p)}}}var $=e=>new D(e),se={albedo:[.42,.75,.73],deep:[.24,.57,.6],shore:[.74,.93,.87],shallowTint:[.66,.9,.85],sss:[.45,.78,.73],sky:[.86,.94,.95],glint:.25,sparkle:.5,scattered:.05};function ce(e){e.uSkyTL.value=$(`#a9cfe8`),e.uSkyTR.value=$(`#c7e1f1`),e.uSkyHL.value=$(`#f5e9dc`),e.uSkyHR.value=$(`#f7ecdc`),e.uSunGlow.value=$(`#2c2412`),e.uSeaNear.value=$(`#4fbac0`),e.uSeaMid.value=$(`#6ccbc8`),e.uSeaFar.value=$(`#bfe4dc`),e.uFoam.value=$(`#f2fbf6`)}async function le(e,t={}){let r=t.base||window.MAP_BASE||`./maps/`,a=N();ce(a),a.uHorizon.value=.8;let s=new b(`#fff3d2`,2.55);s.position.set(.75,.62,.42).normalize().multiplyScalar(12),s.castShadow=!0,s.shadow.mapSize.setScalar(t.touch?2048:4096),s.shadow.radius=t.touch?3:4,s.shadow.bias=-5e-4,s.shadow.normalBias=.012,Object.assign(s.shadow.camera,{left:-3.2,right:3.2,top:3.2,bottom:-3.2,near:1,far:30}),e.add(s,s.target);let c=new C(`#e6f1ff`,`#f2d9bd`,1.35);e.add(c);let l=new b(`#cfe0f4`,.42);l.position.set(-3.5,4.5,6),e.add(l);let u=M(a),d=[u];e.add(u);let f=e=>new Promise((t,n)=>new S().load(e,e=>{e.colorSpace=``,e.wrapS=e.wrapT=m,t(e)},void 0,n)),p=await(await fetch(r+`raft-sea.json`)).json(),[g,_,v,y,x]=await Promise.all([k(window.RAFT_GLB||r+`raft-sea.glb`),f(r+p.ao.file),f(r+p.shore.file),oe(A(`shark`,a)),F(`raftlogs`)]);p.sea_z-=.015,a.uAoMap.value=_,a.uAoBox.value.set(...p.ao.box),a.uShore.value=v,a.uShoreBox.value.set(...p.shore.box),a.uShoreMax.value=p.shore.max;let w=new i;w.position.y=-.05,e.add(w);let T=new i;e.add(T);let E={},O=e=>E[e]||(E[e]=A(e,a)),P=[],I=null,L=null;g.scene.updateMatrixWorld(!0),g.scene.traverse(e=>{if(!e.isMesh)return;let t=e.name||e.parent?.name||``,r=e.geometry.clone();r.applyMatrix4(e.matrixWorld);let i=t.startsWith(`K_`)?t.slice(2).replace(/_\d+$/,``):/^(Plank|Log)_/.test(t)?`wood`:/^Rope_/.test(t)?`rope`:/^Shark/.test(t)?`shark`:/^Fish/.test(t)?`fish`:`wood`,a=new n(r,O(i));a.name=t,a.castShadow=!0,a.receiveShadow=!0,/^(Plank|Log|Rope)_/.test(t)||/^Shark/.test(t)||(/^Fish_small/.test(t)?I=a:/^Fish_big/.test(t)?L=a:w.add(a))});let R=p.raft,ee=[`#b58560`,`#c4966f`,`#aa7955`,`#bc8c66`,`#b07f5b`,`#c89b75`,`#ad7c58`].map(e=>new D(e)),te=new D(`#ecd0a4`),z=new Map,B=(e,t,n,r)=>{let i=e.clone(),a=i.attributes.position;e.boundingBox||e.computeBoundingBox();let o=Math.max(e.boundingBox.max.x,-e.boundingBox.min.x),s=.012,c=(t/2-s)/(o-s);for(let e=0;e<a.count;e++){let n=a.getX(e),r=Math.abs(n);a.setX(e,r>o-s?n+Math.sign(n)*(t/2-o):n*c)}if(r){let e=i.attributes.color;for(let t=0;t<e.count;t++){let n=e.getZ(t)<.9?te:r;e.setXYZ(t,n.r,n.g,n.b)}}return n&&i.rotateY(n),i.computeBoundingBox(),i.computeBoundingSphere(),i},V=(e,t)=>z.get(e)||(z.set(e,t()),z.get(e)),H=e=>(e.castShadow=e.receiveShadow=!0,e),U=(e,t)=>H(new n(V(`${e}:${Math.round(t*1e3)}`,()=>B(e%2?x.LogB:x.LogA,t,e%4<2?Math.PI/2:-Math.PI/2,ee[e*3%7])),O(`wood`))),W=e=>H(new n(V(`b${Math.round(e*1e3)}`,()=>B(x.Beam,e,0)),O(`wood`)));R.log_y.forEach((e,t)=>{for(let r=0;r<R.cols;r++){let i=R.x0+(r+.5)*R.cell,a=H(new n(r%2?x.RopeB:x.RopeA,O(`rope`)));if(a.position.set(i,0,-e),T.add(a),P.push({cols:[r],log:t,mesh:a}),r<R.cols-1){let a=H(new n(x.RopeGap,O(`rope`)));a.position.set(i+R.cell/2,0,-e),T.add(a),P.push({cols:[r,r+1],log:t,mesh:a})}}});let G=new o(12,12.5,240,250),K=[1e4,2e4];G.rotateX(-Math.PI/2);let q=X({geometry:G,center:[0,1.2],y:p.sea_z,scale:.125,sea:[[30,20,.36,.3],[75,12,.2,.28],[-15,7,.11,.24],[125,4.5,.06,.18],[50,3,.03,.12]],...se,scattered:0,softFoam:13,waveShading:1,contactSize:.22,contactFlat:.2,shoreFoam:.35,shoreWash:.05,shoreColorDepth:.02,shallowGlow:0,under:{color:new D(`#58c0c4`),hide:d},detailFade:K,dark:K,scatterFade:K,sparkleDist:1e4,marks:16,ridges:3,finish:j(a,p.sea_z)});q.setSun(s.position,s.color.clone().multiplyScalar(1.45)),e.add(q.mesh),q.addCalm({x:0,z:-2.15,rx:2.6,rz:.95,calm:.9,softness:.45});let J=new h(0,0);function Y(e,t,n){a.uT.value=e,q.update(t,n,J)}function ne(t,n){t.shadowMap.autoUpdate=!1,t.shadowMap.needsUpdate=!0,q.render(t,e,n)}return{info:p,U:a,sun:s,hemi:c,fill:l,world:w,raftG:T,logPiece:U,beamPiece:W,ropes:P,shark:y,fishSmall:I,fishBig:L,ocean:q,unseen:d,update:Y,render:ne}}function ue(e,t,n,r,{w:i=4.4,cx:a=0,cy:o=.36,shake:s=[0,0]}={}){let c=Math.max(i,i/(16/9)*n),l=c/n;e.left=-c/2,e.right=c/2,e.top=l/2,e.bottom=-l/2,e.near=.1,e.far=80,e.updateProjectionMatrix();let u=new O(0,-Math.sin(P),-Math.cos(P)),d=new O(a+s[0],s[1],-o);e.position.copy(d).addScaledVector(u,-30),e.up.set(0,Math.cos(P),-Math.sin(P)),e.lookAt(d);let f=((r.island?r.island.front*.35+r.island.back*.65:2.6)-o)*Math.sin(P)+r.sea_z*Math.cos(P);t.uHorizon.value=Math.min(.97,.5+f/l),t.uOrtho.value=1,t.uCamDir.value.copy(u),t.uSunUV.value.set(.9,t.uHorizon.value+.08),t.uGlitter.value.set(.82,.16)}export{Z as a,ue as i,le as n,X as o,ce as r,Q as s,se as t};