// 개울 물 셰이더 2판. Water.blend(CC0, 2026-12-20 사용자 확인)의 물 재질(노드 49개 + 묶음 5개)을 노드 그대로 계산으로 옮김.
// 1판은 층을 어림해 옮겼고, 2판은 원본을 EEVEE 로 찍은 기준 그림(중간 값 하나씩)과 숫자로 견주며 맞춤(tools/water/creek_compare.py).
//
// 원본 물은 반지름 0.9326 인 공의 띠(가로 = X, 둘레 방향으로 흐름)이고, 무늬 대부분은 '물체 좌표'(공 위의 3D 자리)로 계산함.
//   → 게임의 평평한 개울은 점마다 '가상의 공 위 자리'를 만들어 같은 계산에 넣음.
// 원본 구조:  물 = 섞기( 유리(굴절률 1.0 과 1.18 을 얼룩으로 섞음),  빛나는 색,  비율 )
//   비율 = 흐름 줄기 + 흰 점 + 반짝이 띠 + 0.9667 × 물가 띠 + 0.9667 × 반사
//   색   = 깊은 물색(초록 얼룩 + 하늘 그림 5.8% → 색조 이동) + 흰 점 + 띠 선 + 반짝이 띠 × 50, 물가는 초록 10.8%, + 0.8917 × 반사
// 시간: 원본 프레임(1초 24장)을 uFrame 으로.
import { BLENDER_NOISE, BLENDER_MIX } from './waterfall-shader.js';

export const MAX_RINGS = 24;

const CREEK_NOISE = /* glsl */ `
// 부호 있는 펄린 3D·4D (블렌더와 같은 해시·기울기)
float cr_sn3(vec3 p) {
  vec3 fl = floor(p), f = p - fl; ivec3 I = ivec3(fl);
  uint X = uint(I.x), Y = uint(I.y), Z = uint(I.z);
  float u = bl_fade(f.x), v = bl_fade(f.y), w = bl_fade(f.z);
  float v0 = bl_grad(bl_hash3(X, Y, Z), f.x, f.y, f.z), v1 = bl_grad(bl_hash3(X + 1u, Y, Z), f.x - 1.0, f.y, f.z);
  float v2 = bl_grad(bl_hash3(X, Y + 1u, Z), f.x, f.y - 1.0, f.z), v3 = bl_grad(bl_hash3(X + 1u, Y + 1u, Z), f.x - 1.0, f.y - 1.0, f.z);
  float v4 = bl_grad(bl_hash3(X, Y, Z + 1u), f.x, f.y, f.z - 1.0), v5 = bl_grad(bl_hash3(X + 1u, Y, Z + 1u), f.x - 1.0, f.y, f.z - 1.0);
  float v6 = bl_grad(bl_hash3(X, Y + 1u, Z + 1u), f.x, f.y - 1.0, f.z - 1.0), v7 = bl_grad(bl_hash3(X + 1u, Y + 1u, Z + 1u), f.x - 1.0, f.y - 1.0, f.z - 1.0);
  return 0.9820 * mix(mix(mix(v0, v1, u), mix(v2, v3, u), v), mix(mix(v4, v5, u), mix(v6, v7, u), v), w);
}
float cr_grad4(uint hash, float x, float y, float z, float w) {
  uint h = hash & 31u; float u = h < 24u ? x : y, v = h < 16u ? y : z, s = h < 8u ? z : w;
  return ((h & 1u) != 0u ? -u : u) + ((h & 2u) != 0u ? -v : v) + ((h & 4u) != 0u ? -s : s);
}
float cr_sn4(vec4 p) {
  vec4 fl = floor(p), f = p - fl; ivec4 I = ivec4(fl);
  uint X = uint(I.x), Y = uint(I.y), Z = uint(I.z), W = uint(I.w);
  float u = bl_fade(f.x), v = bl_fade(f.y), t = bl_fade(f.z), s = bl_fade(f.w);
  float r[2];
  for (int k = 0; k < 2; k++) {
    uint Wk = W + uint(k); float fw = f.w - float(k);
    float v0 = cr_grad4(bl_hash4(X, Y, Z, Wk), f.x, f.y, f.z, fw), v1 = cr_grad4(bl_hash4(X + 1u, Y, Z, Wk), f.x - 1.0, f.y, f.z, fw);
    float v2 = cr_grad4(bl_hash4(X, Y + 1u, Z, Wk), f.x, f.y - 1.0, f.z, fw), v3 = cr_grad4(bl_hash4(X + 1u, Y + 1u, Z, Wk), f.x - 1.0, f.y - 1.0, f.z, fw);
    float v4 = cr_grad4(bl_hash4(X, Y, Z + 1u, Wk), f.x, f.y, f.z - 1.0, fw), v5 = cr_grad4(bl_hash4(X + 1u, Y, Z + 1u, Wk), f.x - 1.0, f.y, f.z - 1.0, fw);
    float v6 = cr_grad4(bl_hash4(X, Y + 1u, Z + 1u, Wk), f.x, f.y - 1.0, f.z - 1.0, fw), v7 = cr_grad4(bl_hash4(X + 1u, Y + 1u, Z + 1u, Wk), f.x - 1.0, f.y - 1.0, f.z - 1.0, fw);
    r[k] = mix(mix(mix(v0, v1, u), mix(v2, v3, u), v), mix(mix(v4, v5, u), mix(v6, v7, u), v), t);
  }
  return 0.8344 * mix(r[0], r[1], s);
}
// Noise Texture(fBM, 정규화, 거칠기 0.5, 배수 2): 0~1. detail 은 소수도 됨
float cr_fbm3(vec3 p, float detail) {
  float fs = 1.0, amp = 1.0, mx = 0.0, sum = 0.0; int n = int(detail);
  for (int i = 0; i <= n; i++) { sum += cr_sn3(fs * p) * amp; mx += amp; amp *= 0.5; fs *= 2.0; }
  float rmd = detail - floor(detail);
  if (rmd == 0.0) return 0.5 * sum / mx + 0.5;
  float sum2 = sum + cr_sn3(fs * p) * amp;
  return mix(0.5 * sum / mx + 0.5, 0.5 * sum2 / (mx + amp) + 0.5, rmd);
}
float cr_fbm4(vec4 p, float detail) {
  float fs = 1.0, amp = 1.0, mx = 0.0, sum = 0.0; int n = int(detail);
  for (int i = 0; i <= n; i++) { sum += cr_sn4(fs * p) * amp; mx += amp; amp *= 0.5; fs *= 2.0; }
  float rmd = detail - floor(detail);
  if (rmd == 0.0) return 0.5 * sum / mx + 0.5;
  float sum2 = sum + cr_sn4(fs * p) * amp;
  return mix(0.5 * sum / mx + 0.5, 0.5 * sum2 / (mx + amp) + 0.5, rmd);
}
// Voronoi F1, 겹 0.17 · 거칠기 0.6167 (정규화 안 함)
float cr_vor(vec3 c) { return bl_voronoi_f1(c) + 0.17 * 0.6167 * bl_voronoi_f1(c * 2.0); }
// Hue/Saturation/Value 노드
vec3 cr_rgb2hsv(vec3 c) {
  float cmax = max(c.r, max(c.g, c.b)), cmin = min(c.r, min(c.g, c.b)), d = cmax - cmin, h = 0.0, s = cmax != 0.0 ? d / cmax : 0.0;
  if (s != 0.0) { vec3 q = (vec3(cmax) - c) / d; h = c.r == cmax ? q.b - q.g : c.g == cmax ? 2.0 + q.r - q.b : 4.0 + q.g - q.r; h /= 6.0; if (h < 0.0) h += 1.0; }
  return vec3(h, s, cmax);
}
vec3 cr_hsv2rgb(vec3 k) {
  float h = k.x, s = k.y, v = k.z; if (s == 0.0) return vec3(v);
  if (h == 1.0) h = 0.0; h *= 6.0; float i = floor(h), f = h - i, p = v * (1.0 - s), q = v * (1.0 - s * f), t = v * (1.0 - s * (1.0 - f));
  return i == 0.0 ? vec3(v, t, p) : i == 1.0 ? vec3(q, v, p) : i == 2.0 ? vec3(p, v, t) : i == 3.0 ? vec3(p, q, v) : i == 4.0 ? vec3(t, p, v) : vec3(v, p, q);
}
vec3 cr_hsv(vec3 c, float hue, float sat, float val) {
  vec3 k = cr_rgb2hsv(c); k.x = fract(k.x + hue + 0.5); k.y = clamp(k.y * sat, 0.0, 1.0); k.z *= val; return max(cr_hsv2rgb(k), 0.0);
}
`;

// ---- 원본 재질 계산 ----
// uvB = 원본 UV(u = 둘레, v = 가로), ob = 원본 물체 좌표, F = 프레임
const CREEK_CORE = /* glsl */ `
uniform sampler2D uEnvMap;     // 원본 하늘 그림(forest.exr, 블렌더에 딸린 CC0 그림)을 64×32 로 줄인 것
uniform float uEnvMax;
vec3 cr_env(vec3 d) {
  float u = -atan(d.y, d.x) / 6.28318530718 + 0.5, v = atan(d.z, length(d.xy)) / 3.14159265359 + 0.5;
  vec3 e = texture2D(uEnvMap, vec2(u, v)).rgb; return uEnvMax * pow(e, vec3(2.2));
}
// 물가 띠(Graidnet): 가로 양 끝 10% 에서 0 으로. fac = 흔들림
float cr_edge(vec3 ob, float fac, vec3 loc, float F) {
  vec3 c = ob + loc; float x = c.x;
  if (fac > 0.0) x = mix(c.x, cr_fbm4(vec4(c, F / 100.0) * 6.82, 0.7), fac);
  float g = clamp(x + 0.51, 0.0, 1.0);
  return g < 0.1 ? g / 0.1 : g > 0.9 ? (1.0 - g) / 0.1 : 1.0;
}
// 띠 선(Wave 2.06 의 골) × 끊기 × 물가
float cr_line(vec2 uvB, vec3 ob, float F) {
  vec3 q = mix(vec3(uvB, 0.0), vec3(cr_fbm3(ob * 12.18, 0.0)), 0.0196);
  float wv = 0.5 + 0.5 * sin(q.x * 2.06 * 20.0 - 1.57079632679);
  float line = 1.0 - clamp(wv / 0.0124, 0.0, 1.0);
  if (line <= 0.0) return 0.0;
  float br = bl_ramp(cr_fbm4(vec4(ob.x * 4.22, ob.y, ob.z, F / 50.0) * 1.23, 2.0), 0.4182, 0.5773);
  float r4 = bl_ramp(line * ((1.0 - 0.6583) + 0.6583 * br), 0.2545, 0.7818);
  return r4 * cr_edge(ob, 0.0, vec3(0.0), F);
}
float cr_dot(vec3 ob, vec3 loc, vec3 sc, float F) {
  return 1.0 - bl_ramp(cr_vor((ob * sc + loc + vec3(0.0, F / 200.0, 0.0)) * 12.55), 0.2227, 0.2864);
}
struct CreekLayers { float streak, speck, line, dots, edge, blotG; vec3 deep; };
CreekLayers cr_layers(vec2 uvB, vec3 ob, float F) {
  CreekLayers L;
  // 흐름 줄기: UV 를 4D 잡음과 1.13% 섞고, 가로 0.11배 · Z 축으로 F/900 돌림 → 잡음 70.61
  vec3 q = mix(vec3(uvB, 0.0), vec3(cr_fbm4(vec4(ob, F / 500.0) * 3.25, 2.0)), 0.0113);
  q.x *= 0.11; float a = F / 900.0, ca = cos(a), sa = sin(a);
  q = vec3(q.x * ca - q.y * sa, q.x * sa + q.y * ca, q.z);
  L.streak = 1.0 - bl_ramp(cr_fbm3(q * 70.61, 0.0), 0.1955, 0.2591);
  // 흰 점: 물체 좌표를 X 축으로 -F/300 돌림(= 둘레를 따라 흐름) → 보로노이 12.55 × 얼룩 2.58
  float b = -F / 300.0, cb = cos(b), sb = sin(b);
  vec3 m = vec3(ob.x, ob.y * cb - ob.z * sb, ob.y * sb + ob.z * cb);
  float blot = bl_ramp(cr_fbm3(m * 2.58, 2.0), 0.4727, 0.5136);
  L.speck = blot > 0.0 ? (1.0 - bl_ramp(cr_vor(m * 12.55), 0.1227, 0.1545)) * blot : 0.0;
  // 띠 선과 그 안을 지나가는 길쭉한 점 세 겹
  L.line = cr_line(uvB, ob, F);
  L.dots = L.line > 0.0 ? L.line * (cr_dot(ob, vec3(0.0), vec3(2.55, 1.0, 1.0), F) + cr_dot(ob, vec3(0.07, 0.0, 0.0), vec3(2.55, 1.27, 1.0), F) + cr_dot(ob, vec3(0.21, 0.29, 0.0), vec3(2.55, 1.27, 1.0), F)) : 0.0;
  L.edge = cr_edge(ob, 0.1221, vec3(-0.08, 0.0, 0.0), F);
  L.blotG = bl_ramp(cr_fbm4(vec4(ob, F / 130.0) * 5.0, 2.0), 0.4455, 0.4864);
  // 깊은 물색
  vec3 dr = mix(vec3(0.05, 0.12, 0.048), vec3(0.037, 0.089, 0.019), bl_ramp(cr_fbm3(ob * 5.0, 2.0), 0.4, 0.6045));
  L.deep = cr_hsv(mix(cr_env(ob), cr_hsv(dr, 0.6, 2.0, 1.0), 0.9417), 0.59, 1.0, 1.0);
  return L;
}
float cr_fac(CreekLayers L, vec3 glint) {
  return L.streak + L.speck + L.dots + 0.9667 * (1.0 - L.edge) + 0.9667 * dot(glint, vec3(0.2126, 0.7152, 0.0722));
}
vec3 cr_color(CreekLayers L, vec3 glint, float dotBright) {
  vec3 m3 = L.deep + vec3(L.speck + L.line + L.dots * dotBright);
  vec3 m4 = mix(vec3(0.0, 1.0, 0.0327), m3, L.edge);
  return mix(m4, m3, 0.8917) + 0.8917 * glint;
}
// 반사(NodeGroup.002): 요철(잡음 1.09) 얹은 매끈한 반사 → 색. 해 둘 + 둘레 빛
float cr_bumpH(vec3 ob) { return cr_fbm3(ob * 1.09, 2.0); }
vec3 cr_bumpN(vec3 P, vec3 N, float h) {
  vec3 dPdx = dFdx(P), dPdy = dFdy(P); float dHdx = dFdx(h), dHdy = dFdy(h);
  vec3 Rx = cross(dPdy, N), Ry = cross(N, dPdx); float det = dot(dPdx, Rx);
  return normalize(abs(det) * N - sign(det) * (dHdx * Rx + dHdy * Ry));
}
float cr_ggx(vec3 N, vec3 V, vec3 Ld, float rough) {
  vec3 H = normalize(V + Ld); float a = rough * rough, a2 = a * a, nh = max(dot(N, H), 0.0), nl = max(dot(N, Ld), 0.0), nv = max(dot(N, V), 1e-4);
  float d = nh * nh * (a2 - 1.0) + 1.0, D = a2 / (3.14159265359 * d * d);
  float k = a * 0.5, G = 1.0 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));
  return D * G * 0.25 * nl;
}
`;

export const CREEK_VERT = /* glsl */ `
#ifdef CREEK_REF
attribute vec2 aUvB;
varying vec2 vUvB; varying vec3 vOb;
#else
attribute vec4 aCreek;   // 가로(m, 왼쪽 +) · 물길을 따라 간 거리 s(m) · 흐름 시각 tau(초, ∫ds/속도) · 반폭(m)
attribute float aRough;  // 급류 0~1
varying vec4 vCreek;
varying float vRough;
#endif
varying vec3 vWorld, vNrm;
void main() {
#ifdef CREEK_REF
  vUvB = aUvB; vOb = position;
#else
  vCreek = aCreek; vRough = aRough;
#endif
  vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vNrm = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const CREEK_FRAG = /* glsl */ `
precision highp float;
precision highp int;
#define MAX_RINGS ${MAX_RINGS}
uniform float uFrame, uTime, uUnit, uVRef, uDbg;
uniform sampler2D uScreen; uniform vec2 uRes; uniform float uRefract;   // uRefract 0 = 바닥 비침 없이 반투명
uniform vec3 uTint, uWater, uSunDirA, uSunColA, uSunDirB, uSunColB, uAmb;
uniform float uWaterA, uIor, uGlint, uDotBright, uDepthK, uDeepMul, uColorK;
uniform float uStreak, uSpeck, uLines, uEdge, uRingK, uFoam;
uniform vec4 uRings[MAX_RINGS];   // x, z, 바깥 반지름(m), 안쪽 반지름(m)
uniform vec4 uRingT[MAX_RINGS];   // 세기(0 = 없음), 시간 기준(초), 0 = 늘 / 1 = 한 번 퍼짐, 나이 비율
#ifdef CREEK_REF
varying vec2 vUvB; varying vec3 vOb;
#else
varying vec4 vCreek;
varying float vRough;
#endif
varying vec3 vWorld, vNrm;
${BLENDER_NOISE}
${BLENDER_MIX}
${CREEK_NOISE}
${CREEK_CORE}
void main() {
  float F = uFrame;
#ifdef CREEK_REF
  vec2 uvB = vUvB; vec3 ob = vOb; float rough = 0.0, edgeM = 1.0, hw = 1.0;
#else
  // 평평한 개울의 점 → 원본 공(반지름 0.9326) 위의 자리. 가로 = X(개울 폭 = 원본 폭 1), 물길 = 둘레(길이는 uUnit m = 원본 1).
  // 물살: 무늬가 (tau - 시간) × 기준 속도 자리에서 읽혀 하류로 실려 감(빠른 곳은 무늬가 길게 늘어남)
  float across = vCreek.x, hw = vCreek.w, rough = vRough;
  float along = uVRef > 0.0 ? (vCreek.z - uTime) * uVRef : vCreek.y;
  float x = clamp(across / (2.0 * hw), -0.9, 0.9);   // 물가가 늘 원본의 ±0.5 에 오게
  // 원본 공의 무늬는 스스로 둘레를 따라 th 가 줄어드는 쪽으로 흘러감(흐름 줄기 F/900 · 흰 점 F/300 돌림) → 하류 = th 가 줄어드는 쪽이 되게 부호를 뒤집음(2026-12-21)
  float rr = sqrt(0.9326 * 0.9326 - x * x), th = -along / (uUnit * 0.9326);
  vec3 ob = vec3(x, rr * sin(th), rr * cos(th));
  vec2 uvB = vec2(-th / 6.28318530718 + 0.16, 0.3314 * x + 0.5);
  float edgeM = hw - abs(across);
#endif
  CreekLayers L = cr_layers(uvB, ob, F);
  L.streak *= uStreak; L.speck *= uSpeck; L.line *= uLines; L.dots *= uLines; L.edge = mix(1.0, L.edge, uEdge);

  // 반사
  vec3 N0 = normalize(vNrm);
  vec3 V = isOrthographic ? vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) : normalize(cameraPosition - vWorld);
  vec3 Nb = cr_bumpN(vWorld, N0, cr_bumpH(ob) * uUnit);
  vec3 glint = 0.8 * (uSunColA * cr_ggx(Nb, V, normalize(uSunDirA), 0.0692) + uSunColB * cr_ggx(Nb, V, normalize(uSunDirB), 0.0692) + uAmb) * uGlint;

  // 물결 고리(원본은 돌 둘레에 따로 놓은 판: Material.004)
  float ring = 0.0;
  for (int i = 0; i < MAX_RINGS; i++) {
    vec4 R = uRings[i], RT = uRingT[i];
    if (RT.x <= 0.0) continue;
    vec2 d = vWorld.xz - R.xy; float r = length(d);
    if (r > R.z || r < R.w) continue;
    float g = 1.0 - r / R.z;
    vec3 gen = vec3(d / (2.0 * R.z) + 0.5, 0.5);
    float tt = (uTime - RT.y) * (24.0 / 75.0);
    float n = (0.5 + 0.5 * cr_sn4(vec4(15.1 * (0.7729 * vec3(g + tt) + 0.2271 * gen), 0.0))) * g;
    float b = n < 0.2182 ? bl_ramp(n, 0.1909, 0.2182) : 1.0 - bl_ramp(n, 0.2182, 0.2636);
    b *= smoothstep(R.w, R.w + 0.02, r);
    if (RT.z > 0.5) b *= (1.0 - RT.w) * (1.0 - RT.w);
    ring = max(ring, b * RT.x);
  }
  ring *= uRingK * smoothstep(-0.01, 0.03, edgeM);
  // 급류 거품(원본에 없음)
  float foam = rough > 0.01 ? bl_ramp(cr_fbm3(vec3(ob.x * 7.0, ob.yz * 2.6) + vec3(0.0, 0.0, uTime * 0.8), 2.0), 0.66 - 0.05 * rough, 0.72 - 0.05 * rough) * rough * uFoam : 0.0;

  float fac = clamp(cr_fac(L, glint) + ring + foam, 0.0, 1.0);
  vec3 emis = cr_color(L, glint, uDotBright) * uColorK + vec3(ring + foam);

  // 유리 바탕: 굴절률 1.0(그대로 비침) 과 1.18(조금 어긋나 비침) 을 얼룩으로 섞음 × 유리 색
  vec3 base; float alpha;
  if (uRefract > 0.5) {
    vec2 suv = gl_FragCoord.xy / uRes;
    vec3 Vv = (viewMatrix * vec4(Nb - N0, 0.0)).xyz;
    vec3 b0 = texture2D(uScreen, suv).rgb, b1 = texture2D(uScreen, suv + Vv.xy * uIor * vec2(uRes.y / uRes.x, 1.0)).rgb;
    base = mix(b0, b1, L.blotG) * uTint * mix(1.0, uDeepMul, smoothstep(0.0, hw * 0.9, edgeM) * uDepthK);
    alpha = 1.0;
  } else { base = uWater; alpha = uWaterA; }

  vec3 col = mix(base, emis, fac);
  alpha = mix(alpha, 1.0, fac);
#ifdef CREEK_REF
  // 확인용: 중간 값(블렌더에서 같은 노드를 출력에 이어 찍은 그림과 견줌)
  if (uDbg > 0.5) {
    int k = int(uDbg + 0.5);
    col = k == 1 ? vec3(cr_fac(L, glint)) : k == 2 ? cr_color(L, glint, 50.0) : k == 3 ? vec3(L.streak) : k == 4 ? vec3(L.streak + L.speck) : k == 5 ? vec3(L.dots)
        : k == 6 ? vec3(1.0 - L.edge) : k == 7 ? glint : k == 8 ? vec3(L.blotG) : k == 9 ? cr_color(L, vec3(0.0), 50.0) : L.deep;
    alpha = 1.0;
  }
#endif
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`;
