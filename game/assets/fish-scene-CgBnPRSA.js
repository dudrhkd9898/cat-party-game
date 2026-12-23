import{H as e,J as t,L as n,O as r,Pn as i,Rt as a,T as o,U as s,Ut as c,Vn as l,W as u,Wn as d,Zt as f,_r as p,br as m,c as h,ct as g,dr as _,dt as v,f as y,g as b,gr as x,hr as S,k as C,kt as w,lt as T,p as E,rr as D,s as O,vt as k,yt as A}from"./three.core-C6JXUb1u.js";import{a as j,c as M,i as N,o as P,r as F,s as I}from"./hide-scene-DeP12bqW.js";import{r as L}from"./camp-scene-D7XN-V3V.js";import{n as R}from"./raft-scene-Daxz_ceq.js";import{r as z}from"./load-glb-Ctu1xF0B.js";var B=`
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
`,V=`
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
`,H=`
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
`,U=`
${H}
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
`,W=`
${H}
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
uniform float uCrestStart, uCrestEnd, uContactSize, uShoreWash, uShoreFoam, uScattered;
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
  return normalize(cross(az, ax));
}
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float valueNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
float noise2(vec2 p) { return valueNoise(p) * 0.65 + valueNoise(p * 2.13 + 17.0) * 0.35; }
float foamPattern(float amount, float pattern) {
  return smoothstep(1.0 - amount, 1.0 - amount + foam_softness, pattern) * step(0.001, amount);
}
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
${B}
${V}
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
  float wash = 1.0 - smoothstep(uShoreWash * 0.6, uShoreWash, verticalDepth);
  float foam = max(foamPattern(crest, pattern), wash);
  specks = sqrt(specks);
  float clumps = smoothstep(0.35, 0.8, noise2(vFlat / uLen2.z + 7.3));
  float speckAmount = uScattered * clumps * 4.0 * (1.0 - smoothstep(uLen2.w, uLen3.x, camDist)) * (1.0 - paintK);
  foam = max(foam, foamPattern(speckAmount, specks));
  float reach = uShoreFoam * max(1.0 + rise / max(uLen1.w, 1e-3) * 0.6 * shore_foam_breath, 0.3);
  float band = (1.0 - smoothstep(0.0, max(reach, 1e-3), verticalDepth + (edgeNoise - 0.5) * reach * 0.5)) * step(0.001, uShoreFoam) * flatFloor;
  foam = max(foam, foamPattern(band, pattern));
  float contact = uContactSize * (1.0 + max(rise / max(uLen1.w, 1e-3) * 0.6, 0.0) * contact_foam_rise);
  float edgeFoam = 1.0 - step(contact, waterDepth + (edgeNoise - 0.5) * uLen3.w);
  foam = max(foam, edgeFoam);
  vec2 wake = trailWake(vWorld.xz, pattern);
  foam = max(foam, wake.x);
#if defined(OCEAN_FLOW) && !defined(OCEAN_FLOW_PAINT)
  vec2 flow = flowPattern(vFlat);
  foam = max(foam, flow.x);
#endif
  color = mix(color, uShore, wake.y * 0.45);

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
  vec3 albedo = mix(color, uFoamColor, foam) * cover;
  vec3 glowShallow = color * uShallowGlow * (1.0 - deepness) * (1.0 - foam) * cover * flatFloor * (1.0 - paintK);
  vec3 emission = below * (1.0 - cover) + uFoamColor * foam * uFoamGlow + sss * cover + vec3(sparkle) + glowShallow;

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
  gl_FragColor = vec4(lit, 1.0);
#ifdef OCEAN_FLOW_PAINT
  if (uFlowPaint.w > 0.5 && paint.y > 0.0) gl_FragColor.rgb = uFlowPaint.w > 7.5 ? flowRamp(paint.x) : vec3(pow(paint.z, 2.2));
#endif
  #include <colorspace_fragment>
}
`,G=9.8,K={calm:[[30,24,.14,.16],[75,14,.09,.14],[-15,8,.05,.12],[125,5,.025,.1]],lively:[[30,32,.45,.28],[75,19,.28,.24],[-15,11,.16,.2],[125,7,.08,.14],[50,4.5,.04,.1]],rough:[[30,48,1.1,.3],[65,28,.65,.26],[-10,16,.35,.2],[115,9,.16,.12],[45,5.5,.07,.08]]},ee={albedo:[0,.78,.8],deep:[.02,.3,.66],shore:[.45,.97,.88],shallowTint:[.55,.95,.9],sss:[.2,.75,.7],sky:[.78,.93,.98],foamColor:[1,1,1],depthColorDist:5,depthFadeDist:8,shoreColorDepth:1.2,shallowGlow:.35,colorPatches:.3,colorPatchSize:22,colorSteps:2,darkStrength:.5,shallowOpacity:.1,waveShading:.6,sssStrength:.6,skyReflection:.3,glintSize:.05,glint:.7,sparkle:.9,wind:[1,.3],detailScale:.08,detailSpeed:.03,detailStrength:.55,foamScale:.35,foamSpeed:.04,foamGlow:.15,crestStart:.2,crestEnd:.6,contactSize:.35,shoreWash:.12,shoreFoam:1.2,scattered:.12,detailFade:[30,120],sparkleDist:90,sssHeight:.6,dark:[70,300],scatterArea:14,scatterFade:[80,180],floorRefraction:.012,edgeScale:.3,edgeWobble:1,waveFade:[6,12],sunDir:[.4,.6,.7],sunColor:[1,1,1],ambSky:[.78,.86,.93],ambGround:[.42,.46,.48]},q=e=>new b().setRGB(e[0],e[1],e[2],v),J=e=>new b().setRGB(e[0],e[1],e[2],l);function Y(e){return()=>{e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}function X(e,t,n){let r=new Float32Array(t*t*2);for(let e=0;e<t*t;e++){let t=n()*Math.PI*2;r[e*2]=Math.cos(t),r[e*2+1]=Math.sin(t)}let i=new Float32Array(e*e),a=e=>e*e*e*(e*(e*6-15)+10);for(let n=0;n<e;n++)for(let o=0;o<e;o++){let s=o/e*t,c=n/e*t,l=Math.floor(s),u=Math.floor(c),d=s-l,f=c-u,p=(e,n,i,a)=>{let o=(n%t*t+e%t)*2;return r[o]*i+r[o+1]*a},m=p(l,u,d,f),h=p(l+1,u,d-1,f),g=p(l,u+1,d,f-1),_=p(l+1,u+1,d-1,f-1),v=a(d),y=a(f);i[n*e+o]=m+(h-m)*v+(g+(_-g)*v-(m+(h-m)*v))*y}return i}function te(e=256){let t=Y(7),n=new Float32Array(e*e);[[5,1],[10,.5],[20,.25]].forEach(([r,i])=>{let a=X(e,r,t);for(let e=0;e<n.length;e++)n[e]+=a[e]*i});let r=new Uint8Array(e*e*4),i=6*e/512*2.2;for(let t=0;t<e;t++)for(let a=0;a<e;a++){let o=(t,r)=>n[(r+e)%e*e+(t+e)%e],s=(o(a+1,t)-o(a-1,t))*i,c=(o(a,t+1)-o(a,t-1))*i,l=Math.hypot(s,c,1),u=(t*e+a)*4;r[u]=Math.round((-s/l*.5+.5)*255),r[u+1]=Math.round((-c/l*.5+.5)*255),r[u+2]=Math.round((1/l*.5+.5)*255),r[u+3]=255}return Z(new o(r,e,e))}function ne(e=256,t=8){let n=Y(11),r=[];for(let e=0;e<t;e++)for(let i=0;i<t;i++)r.push([(i+n())/t,(e+n())/t]);let i=new Float32Array(e*e),a=1e9,s=-1e9;for(let n=0;n<e;n++)for(let o=0;o<e;o++){let c=(o+.5)/e,l=(n+.5)/e,u=Math.floor(c*t),d=Math.floor(l*t),f=9;for(let e=-1;e<=1;e++)for(let n=-1;n<=1;n++){let i=(u+n+t)%t,a=r[(d+e+t)%t*t+i],o=a[0]+Math.floor((u+n)/t)*1,s=a[1]+Math.floor((d+e)/t)*1,p=Math.hypot(o-c,s-l);p<f&&(f=p)}i[n*e+o]=f,a=Math.min(a,f),s=Math.max(s,f)}let c=new Uint8Array(e*e*4);for(let e=0;e<i.length;e++){let t=Math.round((i[e]-a)/(s-a)*255);c[e*4]=c[e*4+1]=c[e*4+2]=t,c[e*4+3]=255}return Z(new o(c,e,e))}function Z(e){return e.wrapS=e.wrapT=i,e.magFilter=g,e.minFilter=T,e.generateMipmaps=!0,e.colorSpace=``,e.needsUpdate=!0,e}var re=null,ie=()=>re||={detail:te(),foam:ne()};function ae(e={}){let t={...ee,...e},i=e.scale??1,c=e.size??120,l=e.step??Math.max(.05,.5*i),u=Math.min(1024,Math.round(c/l)),h=e.geometry??new a(c,c,u,u);e.geometry||h.rotateX(-Math.PI/2);let g=ie(),v=e=>new x(e[0],e[1],e[2]),y={uWaveShape:{value:Array.from({length:8},()=>new p)},uWaveSize:{value:Array.from({length:8},()=>new S)},uWaveClock:{value:Array(8).fill(0)},uWaveCount:{value:0},uCalmX:{value:Array.from({length:8},()=>new p)},uCalmZ:{value:Array.from({length:8},()=>new p)},uCalmCount:{value:0},uEye:{value:new S},uWaveFade:{value:new S(...t.waveFade)},uAlbedo:{value:J(t.albedo)},uDeep:{value:J(t.deep)},uShore:{value:J(t.shore)},uShallowTint:{value:J(t.shallowTint)},uSss:{value:J(t.sss)},uSky:{value:J(t.sky)},uFoamColor:{value:J(t.foamColor)},uDepthColorDist:{value:t.depthColorDist*i},uDepthFadeDist:{value:t.depthFadeDist*i},uShoreColorDepth:{value:t.shoreColorDepth*i},uShallowGlow:{value:t.shallowGlow},uColorPatches:{value:t.colorPatches},uColorPatchSize:{value:t.colorPatchSize*i},uDarkStrength:{value:t.darkStrength},uShallowOpacity:{value:t.shallowOpacity},uColorSteps:{value:t.colorSteps},uWaveShading:{value:t.waveShading},uSssStrength:{value:t.sssStrength},uSkyReflection:{value:t.skyReflection},uGlintSize:{value:t.glintSize},uGlint:{value:t.glint},uSparkle:{value:t.sparkle},uWind:{value:new S(...t.wind)},uDetail:{value:g.detail},uDetailScale:{value:t.detailScale/i},uDetailSpeed:{value:t.detailSpeed},uDetailStrength:{value:t.detailStrength},uFoamTex:{value:g.foam},uFoamScale:{value:t.foamScale/i},uFoamSpeed:{value:t.foamSpeed},uFoamGlow:{value:t.foamGlow},uCrestStart:{value:t.crestStart},uCrestEnd:{value:t.crestEnd},uContactSize:{value:t.contactSize*i},uShoreWash:{value:t.shoreWash*i},uShoreFoam:{value:t.shoreFoam*i},uScattered:{value:t.scattered},uTrail:{value:Array.from({length:64},()=>new p)},uTrailEnd:{value:Array(8).fill(0)},uTrailBox:{value:Array.from({length:8},()=>new p)},uTrailCount:{value:0},uLen1:{value:new p(t.detailFade[0]*i,t.detailFade[1]*i,t.sparkleDist*i,t.sssHeight*i)},uLen2:{value:new p(t.dark[0]*i,t.dark[1]*i,t.scatterArea*i,t.scatterFade[0]*i)},uLen3:{value:new p(t.scatterFade[1]*i,t.floorRefraction/i,t.edgeScale/i,t.edgeWobble*i)},uSunDir:{value:v(t.sunDir).normalize()},uSunColor:{value:J(t.sunColor)},uAmbSky:{value:J(t.ambSky)},uAmbGround:{value:J(t.ambGround)},uTime:{value:0},uScreen:{value:null},uDepth:{value:null},uRes:{value:new S(1,1)},uProjInv:{value:new k},uViewInv:{value:new k},uRect:{value:new p(0,0,1,1)}},C={};if(e.flow){let t=e.flow,r=(e,t)=>typeof e==`function`?e:()=>e??t,i=r(t.center,0),a=r(t.halfWidth,1),s=r(t.speed,.3),c=r(t.strength,1),l=new Float32Array(2048),u=t.speedRef??s(t.t0??0),d=0;for(let e=0;e<512;e++){let n=(t.t0??0)+e/511*t.len;e&&(d+=t.len/511/Math.max(.02,s(n-t.len/511/2))),l[e*4]=i(n),l[e*4+1]=a(n),l[e*4+2]=c(n),l[e*4+3]=d}let m=new o(l,512,1,f,n);if(m.magFilter=m.minFilter=w,m.needsUpdate=!0,y.uFlowTex={value:m},y.uFlow={value:new p(t.t0??0,t.len,512,u)},y.uFlowLook={value:new p(t.amount??1,t.lines??.6,t.comb??.75,t.unit??1)},C.OCEAN_FLOW=1,t.style===`fall`)C.OCEAN_FLOW_PAINT=1,C.OCEAN_FLOW_FALL=1,y.uFlowPaint={value:new p(t.fallSpeed??.3,0,t.cover??.97,0)},y.uFlowPaint2={value:new p(0,0,0,0)},y.uFlowRamp={value:[q(t.top??[.456,.604,.25]),q(t.bottom??[.16,.209,.09]),new b,new b,new b]};else if(t.style===`paint`){C.OCEAN_FLOW_PAINT=1;let e=t.ramp??[`#4a55c8`,`#6f8fe0`,`#8fd0ea`,`#c9eef5`,`#f6fcfd`];y.uFlowPaint={value:new p(t.across??15,t.along??1.1,t.cover??.96,t.debug??0)},y.uFlowPaint2={value:new p(t.warp??1.1,t.hard??.7,t.border??.75,t.soft??.08)},y.uFlowRamp={value:e.map(e=>new b(e))}}}let T=new d({vertexShader:U,fragmentShader:W,uniforms:y,defines:C,side:2}),E=new A(h,T);E.position.set(e.center?.[0]??0,e.y??0,e.center?.[1]??0),E.frustumCulled=!1,E.name=`Ocean`,E.userData.noLine=!0;let D=[],O=[],j=0,M=Math.sqrt(i)*(e.speed??1);function N(e){let t=typeof e==`string`?K[e]:e;D=[],O=[];for(let[e,n,r,a]of t.slice(0,8)){let t=e*Math.PI/180,o=Math.PI*2/(n*i);D.push([Math.cos(t),Math.sin(t),o,Math.sqrt(G*o)*M]),O.push([r*i,a])}y.uWaveCount.value=D.length;for(let e=0;e<8;e++){let t=D[e]||[0,0,1,0],n=O[e]||[0,0];y.uWaveShape.value[e].set(...t),y.uWaveSize.value[e].set(...n)}}N(e.sea??`lively`);let P=(e,t,n)=>{let r=D[e];return r[2]*(r[0]*t+r[1]*n)-r[3]*j},F=[];function I(){y.uCalmCount.value=Math.min(F.length,8);for(let e=0;e<8;e++){let t=F[e];if(!t){y.uCalmX.value[e].set(0,0,0,0),y.uCalmZ.value[e].set(0,0,0,0);continue}let n=Math.cos(t.rot||0),r=Math.sin(t.rot||0),i=n/t.rx,a=r/t.rx,o=-r/t.rz,s=n/t.rz;y.uCalmX.value[e].set(i,a,-(i*t.x+a*t.z),t.calm??.8),y.uCalmZ.value[e].set(o,s,-(o*t.x+s*t.z),t.softness??.5)}}function L(e,t){let n=1;for(let r=0;r<y.uCalmCount.value;r++){let i=y.uCalmX.value[r],a=y.uCalmZ.value[r],o=i.x*e+i.y*t+i.z,s=a.x*e+a.y*t+a.z,c=Math.min(1,Math.max(0,(Math.hypot(o,s)-(1-a.w))/Math.max(a.w,1e-4))),l=1-c*c*(3-2*c);n=Math.min(n,1-i.w*l)}return n}function R(e,t){let n=0,r=0;for(let i=0;i<D.length;i++){let a=D[i],o=O[i][1]/a[2]*Math.cos(P(i,e,t));n+=a[0]*o,r+=a[1]*o}return[n,r]}function z(e,t,n=6){let r=L(e,t),i=e,a=t;for(let o=0;o<n;o++){let[n,o]=R(i,a);i=e-n*r,a=t-o*r}let o=0;for(let e=0;e<D.length;e++)o+=O[e][0]*Math.sin(P(e,i,a));return E.position.y+o*r}let B=[];function V(){let e=0,t=0;for(let n of B){if(t>=8)break;let r=e,i=n.isMoving(),a=64-e-!!i,o=n.points;for(let t=Math.max(o.length-a,0);t<o.length;t++){let r=o[t],i=n.ageOf(r[3]);y.uTrail.value[e++].set(r[0],r[2],i,n.widthAt(r[1],i))}if(i&&e<64&&e>r){let t=n.obj.getWorldPosition(new x);y.uTrail.value[e++].set(t.x,t.z,0,n.widthAt(n.speedFactor(),0))}if(e-r<2){e=r;continue}let s=1e9,c=1e9,l=-1e9,u=-1e9;for(let t=r;t<e;t++){let e=y.uTrail.value[t],n=e.w*1.2;s=Math.min(s,e.x-n),c=Math.min(c,e.y-n),l=Math.max(l,e.x+n),u=Math.max(u,e.y+n)}y.uTrailEnd.value[t]=e,y.uTrailBox.value[t].set(s,c,l,u),t++}y.uTrailCount.value=t}let H=null,Y=new S;function X(e){e.getDrawingBufferSize(Y);let t=Math.max(1,Y.x|0),n=Math.max(1,Y.y|0);return H&&H.width===t&&H.height===n||(H?.dispose(),H=new m(t,n,{type:s,depthTexture:new r(t,n)}),H.depthTexture.type=_,y.uScreen.value=H.texture,y.uDepth.value=H.depthTexture,y.uRes.value.set(t,n)),H}return{mesh:E,material:T,uniforms:y,scale:i,get time(){return j},set time(e){j=e},setWaves:N,setSun(e,t){y.uSunDir.value.copy(e).normalize(),t&&y.uSunColor.value.copy(t)},addCalm(e){return F.push(e),I(),e},removeCalm(e){let t=F.indexOf(e);t>=0&&F.splice(t,1),I()},addTrail(e){return B.push(e),e},removeTrail(e){let t=B.indexOf(e);t>=0&&B.splice(t,1)},getHeight:z,calmAt:L,getNormal(e,t,n=.4*i,r=2){let a=z(e+n,t,r)-z(e-n,t,r),o=z(e,t+n,r)-z(e,t-n,r);return new x(-a,2*n,-o).normalize()},update(e,t,n){j+=e,y.uTime.value+=e;for(let e=0;e<D.length;e++){let t=D[e][3]*j%(Math.PI*2);y.uWaveClock.value[e]=t<0?t+Math.PI*2:t}n?y.uEye.value.set(n.x,n.y??n.z):y.uEye.value.set(t.position.x,t.position.z);for(let t of B)t.update(e);V()},render(e,t,n,r=null){let i=X(e);if(n.updateMatrixWorld(),y.uProjInv.value.copy(n.projectionMatrixInverse),y.uViewInv.value.copy(n.matrixWorld),r){let t=e.getPixelRatio(),n=Math.floor(r.x*t),a=Math.floor(r.y*t),o=Math.floor(r.w*t),s=Math.floor(r.h*t);i.viewport.set(n,a,o,s),i.scissor.set(n,a,o,s),i.scissorTest=!0,y.uRect.value.set(n/i.width,a/i.height,o/i.width,s/i.height),e.setViewport(r.x,r.y,r.w,r.h),e.setScissor(r.x,r.y,r.w,r.h),e.setScissorTest(!0)}else i.viewport.set(0,0,i.width,i.height),i.scissorTest=!1,y.uRect.value.set(0,0,1,1);let a=E.visible;E.visible=!1,e.setRenderTarget(i),e.render(t,n),E.visible=a,e.setRenderTarget(null),e.render(t,n)},dispose(){h.dispose(),T.dispose(),H?.dispose()}}}function oe(e,t,n={}){let r=n.radius??.8*e.scale,i=n.follow??6,a=n.sink??0,o=n.tilt??!0,s=t.position.y,l=new x(0,1,0),u=new x(0,1,0),d=new c,f=new c;return{obj:t,update(n){s=e.getHeight(t.position.x,t.position.z,2)-a,o&&l.copy(e.getNormal(t.position.x,t.position.z,r));let c=1-Math.exp(-i*n);t.position.y+=(s-t.position.y)*c,o&&(f.setFromAxisAngle(u,t.userData.yaw??0),d.setFromUnitVectors(u,l).multiply(f),t.quaternion.slerp(d,c))}}}var Q=(e,t,n)=>new x(e,t,n),se={albedo:[.42,.75,.73],deep:[.24,.57,.6],shore:[.74,.93,.87],shallowTint:[.66,.9,.85],sss:[.45,.78,.73],sky:[.86,.94,.95],glint:.25,sparkle:.5,scattered:.05},ce=[{light:`#a9c4e6`,mid:`#6f97c8`,dark:`#4f74a8`},{light:`#f0b3a6`,mid:`#dd7a6a`,dark:`#b85a52`}];function $(e,t,n=1){let r=new b(t),i=e.attributes.position.count,a=new Float32Array(i*4);for(let e=0;e<i;e++)a.set([r.r,r.g,r.b,n],e*4);return e.setAttribute(`color`,new h(a,4)),e}async function le(n,r){let i=L(),a=N(11);F(i),R(i);let[o,s]=await Promise.all([j(`fish`),j(`plants`)]),c=I(i),l=(e,t,n)=>{let r=new A($(e,t,n),c);return r.castShadow=r.receiveShadow=!0,r},d=(e,t,n,r,i,a=0,o=0,s=1)=>{let l=P(t,n,c);return l.position.set(r,a,-i),l.rotation.y=o,l.scale.setScalar(s),e.add(l),l},f=3.22,p=-.27;n.background=new b(`#4aa9b4`);let m=new x(-3.6,8,3.4).normalize(),h=ae({size:30,step:.085,center:[0,-2],y:p,scale:.125,sea:`lively`,...se});h.setSun(m,new b(`#fff3dc`)),h.mesh.renderOrder=5,n.add(h.mesh);let g={PlankA:[],PlankB:[]};for(let e=0;e<13;e++){let t=-3.22+(e%2?0:-.55);for(;t<3.12;){let n=a()<.6?`PlankA`:`PlankB`,r=n===`PlankA`?1.6:1.1,i=Math.max(t,-3.22),o=Math.min(t+r,f);o-i>.15&&g[n].push([(i+o)/2,-1.52+.243*(e+.5),(o-i-.012)/r,.92+a()*.16]),t+=r}}for(let[e,n]of Object.entries(g)){let i=new t(o[e],c,n.length),a=new k,s=new b;n.forEach(([e,t,n,r],o)=>{i.setMatrixAt(o,a.makeScale(n,1,1).setPosition(e,0,-t)),i.setColorAt(o,s.setScalar(r))}),i.castShadow=i.receiveShadow=!0,r.add(i)}{let e=l(new O(f*2-.1,.02,2.94),`#8a5f4a`,.6);e.position.set(0,-.075,-0),r.add(e)}for(let e=0;e<5;e++)d(r,o,`Barrel`,-2.6+e*(f*2-1.24)/4,-1.46,-.42,0,1.1);for(let e=0;e<3;e++)for(let t of[-1,1])d(r,o,`Barrel`,t*3.18,-1.02+e*1,-.42,Math.PI/2,1.1);for(let e=0;e<4;e++)d(r,o,`Barrel`,-2.12+e*(f*2-2.2)/3,1.46,-.42,0,1.1);{let e=[[f*2-.06,-1.5],[f*2-.06,1.5]];for(let[t,n]of e){let e=l(new M(t,.11,.09,3,.03),`#a87653`,.9);e.position.set(0,-.13,-n),r.add(e)}}let _=(e,t=.017,n=r,i=`#ecd6ac`)=>{let a=l(new D(new E(e),24,t,8),i);return n.add(a),a},v=(e,t,n,r)=>{let i=e.clone().lerp(t,.5);return i.y-=n,_([e,e.clone().lerp(i,.55).add(Q(0,-n*.12,0)),i,t.clone().lerp(i,.55).add(Q(0,-n*.12,0)),t],r)},w=[[-3.1,-1.4],[-3.1,-.1],[-3.1,1.4],[3.1,1.4],[3.1,-.1],[3.1,-1.4],[-1.75,1.4],[1.75,1.4]];w.forEach(([e,t],n)=>d(r,o,`Mast`,e,t,0,n,1));let T=e=>Q(w[e][0],.33,-w[e][1]);for(let[e,t,n]of[[0,1,.2],[1,2,.2],[3,4,.2],[4,5,.2],[2,6,.16],[7,3,.16]])v(T(e),T(t),n);for(let[e,t,n]of[[0,-1,-1],[2,-1,1],[3,1,1],[5,1,-1]]){let r=T(e);_([r,r.clone().add(Q(t*.16,-.1,-n*.1)),r.clone().add(Q(t*.42,-.42,-n*.32)),r.clone().add(Q(t*.78,-1.1,-n*.62))])}{let e=[],t=(e,t)=>Q(.72+e*.72,.86-t*.8-.22*Math.sin(e*Math.PI)*(1-t*.4),-(1.36-.1*Math.sin(t*Math.PI)));for(let n=-5;n<=7;n++)for(let r of[0,1]){let i=[];for(let e=0;e<=5;e++){let a=(n+e)/7;a>=-.001&&a<=1.001&&i.push(t(r?1-a:a,e/5))}i.length>1&&e.push(new D(new E(i),i.length*3,.0065,5))}let n=l(z(e),`#cdb792`);r.add(n);for(let e of[.72,1.44]){let t=l(new y(.026,.86,4,10),`#a87653`);t.position.set(e,.44,-1.36),r.add(t)}}d(r,o,`Stall`,0,1.18,0,0,.86),d(r,o,`Crate`,-2.86,1.08,0,.2),d(r,o,`Crate`,-2.58,1.22,0,-.1,.8),d(r,o,`Crate`,2.86,1.12,0,-.25);let B=d(r,o,`Barrel`,2.36,1.12,.3,0,1);B.rotation.z=Math.PI/2,B.position.set(2.54,.25,-1.12);let V=[[`BuoyBlue`,-.62,-1.72,0,1.1],[`BuoyRed`,-.36,-1.68,0,1.1],[`BuoyRed`,1.72,-1.7,0,1.1],[`BuoyBlue`,-3.22-.22,.42,0,1],[`Dinghy`,2.72,-1.98,.16,.85]].map(([e,t,r,i,a])=>{let s=d(n,o,e,t,r,p,i,a);if(s.userData.yaw=i,e[0]===`B`&&r<0){let e=Q(t,0,1.5);_([e.clone().add(Q(0,.02,-.06)),e,Q(t,-.09,-(r+.02))],.012)}return oe(h,s,{sink:e===`Dinghy`?0:.1,radius:e===`Dinghy`?.3:.12,follow:5})});d(n,o,`IsleA`,-3.55,3.15,p,.25,1),d(n,o,`IsleB`,3.55,3.05,p,-.3,1.05);for(let[e,t,r,i]of[[-2.35,2.45,.42,1],[2.45,2.35,.36,2.4],[-4.3,1.75,.5,.2]])d(n,s,`RockA`,e,t,p-.1*r,i,r);let H=new C(`#fff3d2`,2.5),U=new u(`#e9f1ff`,`#f0d6b8`,1.35),W=new C(`#cfe0f4`,.4);H.position.set(-3.6,8,3.4),W.position.set(4,5,5),H.castShadow=!0,H.shadow.mapSize.setScalar(navigator.maxTouchPoints>0?2048:4096),H.shadow.radius=4,H.shadow.bias=-5e-4,H.shadow.normalBias=.014,Object.assign(H.shadow.camera,{left:-5,right:5,top:4.6,bottom:-4.6,near:.5,far:18}),n.add(H,U,W);let G=[0,1,2,9].reduce((e,t)=>{let n=o[`Fish`+t].clone(),r=[.048,.036,.067][t]??.048;return n.translate(0,-r,0),e[t]=[n,r],e},{});return{U:i,F:o,P:s,mat:c,mesh:l,box:(e,t,n,r,i=.02)=>l(new M(e,t,n,3,Math.min(i,e/2.01,t/2.01,n/2.01)),r),prop:e=>P(o,e,c),mirror(e){let t=e.clone();t.scale(-1,1,1);let n=e.attributes.normal,r=t.attributes.normal;for(let e=0;e<n.count;e++)r.setXYZ(e,-n.getX(e),n.getY(e),n.getZ(e));let i=t.index;for(let e=0;e<i.count;e+=3){let t=i.getX(e);i.setX(e,i.getX(e+1)),i.setX(e+1,t)}return t},tuft:e=>P(s,`TuftS`+(1+e%3),c),fish(t,n){let[r,i]=G[n?t:9],a=new e,o=new A(r,c);return o.position.y=i,o.castShadow=o.receiveShadow=!0,a.add(o),a},sway:[0,0,0],update(e,t,n){i.uT.value=e,h.update(t,n,new S(0,0));for(let e of V)e.update(t);let r=(e,t)=>h.getHeight(e,t,2)-p,a=r(-2.4,1.1),o=r(2.4,1.1),s=r(-2.4,-1.1),c=r(2.4,-1.1),l=1-Math.exp(-2.2*t),u=[(a+o+s+c)/4*1.15,(a+o-s-c)/4.4*.85,(o+c-a-s)/9.6*1.5],d=this.sway;for(let e=0;e<3;e++)d[e]+=(u[e]-d[e])*l},render(e,t){e.shadowMap.autoUpdate=!1,e.shadowMap.needsUpdate=!0,h.render(e,n,t)},ocean:h,sunDir:m,fit(e,t,n){i.uRes.value.set(e,t),i.uOrtho.value=0,i.uCamDir.value.copy(n)}}}export{le as n,$ as r,ce as t};