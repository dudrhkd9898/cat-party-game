// 개울 물 셰이더. Water.blend(CC0, 2026-12-20 사용자 확인)의 물 재질 노드를 그대로 계산으로 옮김.
// 층(원본 노드 이름): 유리 바탕(Glass IOR 1.0 / 1.18 을 얼룩으로 섞음) · 깊은 물색(초록 얼룩 → 색조 이동)
//   · 흐름 줄기(Noise 70.6, 흐름 방향 0.11배) · 흰 점(White circle: Voronoi 12.55 × 얼룩 2.58)
//   · 반짝이 띠(circle group: Wave 2.06 띠 × 끊기 Noise 1.23 × 길쭉한 점 Voronoi 3장)
//   · 물가 띠(Graidnet: 양쪽 10%, 흔들림) · 반사(Glossy 0.07 + 요철 Noise 1.09)
//   · 물결 고리(Material.004: 둥근 그라디언트 + 시간 → Noise 15.1 → 가는 띠)
// 길이는 모두 '원본 단위'(원본 개울 폭 1.112) 로 적고, 셰이더 안에서 uUnit(m) 로 나눠 씀.
// 원본 시간(프레임 ÷ N)은 1초 24장 기준으로 바꿈.
export const MAX_RINGS = 24;

const NOISE = /* glsl */ `
vec3 cr_hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453123) * 2.0 - 1.0;
}
vec2 cr_hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453123);
}
// 그래디언트 잡음 (-1~1 가까이)
float cr_perlin(vec3 p) {
  vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(cr_hash3(i), f), b = dot(cr_hash3(i + vec3(1, 0, 0)), f - vec3(1, 0, 0));
  float c = dot(cr_hash3(i + vec3(0, 1, 0)), f - vec3(0, 1, 0)), d = dot(cr_hash3(i + vec3(1, 1, 0)), f - vec3(1, 1, 0));
  float e = dot(cr_hash3(i + vec3(0, 0, 1)), f - vec3(0, 0, 1)), g = dot(cr_hash3(i + vec3(1, 0, 1)), f - vec3(1, 0, 1));
  float h = dot(cr_hash3(i + vec3(0, 1, 1)), f - vec3(0, 1, 1)), k = dot(cr_hash3(i + vec3(1, 1, 1)), f - vec3(1, 1, 1));
  return mix(mix(mix(a, b, u.x), mix(c, d, u.x), u.y), mix(mix(e, g, u.x), mix(h, k, u.x), u.y), u.z) * 1.6;
}
// 블렌더 Noise Texture(정규화)처럼: 0~1, 가운데 0.5. detail = 겹 수 - 1
float cr_noise(vec3 p, int detail) {
  float s = 0.0, amp = 1.0, mx = 0.0;
  for (int o = 0; o < 3; o++) { if (o > detail) break; s += cr_perlin(p) * amp; mx += amp; amp *= 0.5; p *= 2.0; }
  return 0.5 + 0.5 * s / mx;
}
// 보로노이 F1(가장 가까운 점까지 거리). 원본은 3D 를 평면으로 자른 것 → 같은 넓이가 되도록 문턱을 바꿔 씀
float cr_vor(vec2 p) {
  vec2 i = floor(p), f = fract(p); float d = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), r = g + cr_hash2(i + g) - f; d = min(d, dot(r, r));
  }
  return sqrt(d);
}
`;

export const CREEK_VERT = /* glsl */ `
attribute vec4 aCreek;   // 가로(m, 왼쪽 +) · 물길을 따라 간 거리 s(m) · 흐름 시각 tau(초, ∫ds/속도) · 반폭(m)
attribute float aRough;  // 급류 0~1
varying vec4 vCreek;
varying float vRough;
varying vec3 vWorld;
void main() {
  vCreek = aCreek; vRough = aRough;
  vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const CREEK_FRAG = /* glsl */ `
precision highp float;
#define MAX_RINGS ${MAX_RINGS}
uniform float uTime, uUnit, uVRef;
uniform sampler2D uScreen; uniform vec2 uRes; uniform float uRefract;   // uRefract 0 = 바닥 비침 없이 반투명
uniform vec3 uTint, uWater, uDeepA, uDeepB, uEdgeGreen, uSkyTop, uSkyLow, uSunDir, uSunCol;
uniform float uWaterA, uIor, uEnv, uSun, uDotBright, uDepthK, uDeepMul;
uniform float uStreak, uSpeck, uLines, uEdge, uRim, uRingK;
uniform vec4 uRings[MAX_RINGS];   // x, z, 바깥 반지름(m), 안쪽 반지름(m)
uniform vec4 uRingT[MAX_RINGS];   // 세기(0 = 없음), 시간 기준, 0 = 늘 / 1 = 한 번 퍼짐, 나이 비율
varying vec4 vCreek;
varying float vRough;
varying vec3 vWorld;
${NOISE}
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float ramp(float x, float a, float b) { return clamp((x - a) / (b - a), 0.0, 1.0); }

void main() {
  float across = vCreek.x, s = vCreek.y, tau = vCreek.z, hw = vCreek.w;
  float T = uTime;
  // 원본 단위 좌표: 가로·흐름 방향. 흐르는 무늬는 adv(흐름에 실려 감), 제자리 무늬는 st
  float adv = (tau - T) * uVRef;
  vec2 st = vec2(across, s) / uUnit;
  vec2 fl = vec2(across, adv) / uUnit;
  float edgeM = hw - abs(across);            // 물가까지(m), 둑 아래는 음수
  float edgeU = edgeM / uUnit;

  // ---- 흐름 줄기 (Noise 70.6, UV 를 4D 잡음과 1.13% 섞어 일렁임, 흐름 방향 0.11배) ----
  // UV: 흐름 방향 1 = 5.83 단위, 가로 1 = 2.96 단위
  vec2 uv = vec2(fl.y / 5.83, fl.x / 2.96 + 0.5);
  float wob = cr_noise(vec3(st * 3.25, T * (24.0 / 500.0) * 3.25), 2);
  uv = mix(uv, vec2(wob), 0.0113);
  float nS = cr_noise(vec3(uv.x * 0.11 * 70.61, uv.y * 70.61, 0.0), 0);
  float streak = 1.0 - ramp(nS, 0.1955 + vRough * 0.08, 0.2591 + vRough * 0.08);
  streak *= mix(uStreak, 1.0, vRough);   // 급류에서는 줄기가 진하고 조금 많아짐
  // 급류 거품(원본에 없음): 흐름 방향으로 조금 늘인 얼룩이 희게, 빨리 바뀜
  float foam = vRough > 0.01 ? ramp(cr_noise(vec3(fl.x * 7.0, fl.y * 2.6, T * 0.8), 2), 0.7 - 0.06 * vRough, 0.74 - 0.06 * vRough) * vRough * 0.75 : 0.0;

  // ---- 흰 점 (White circle: Voronoi 12.55 를 얼룩 2.58 안에서만, 흐름에 실려 감) ----
  float blot = ramp(cr_noise(vec3(fl * 2.58, 0.0), 2), 0.4727 - vRough * 0.12, 0.5136 - vRough * 0.12);
  float speck = (1.0 - smoothstep(0.050, 0.066, cr_vor(fl * 12.55))) * blot * uSpeck;

  // ---- 물가 띠 (Graidnet: 양쪽 10% 를 12% 흔듦) ----
  float eW = cr_noise(vec3(st * 6.82, T * (24.0 / 100.0) * 6.82), 0);
  float edgeBand = 1.0 - clamp((edgeU + 0.139 * (eW - 0.5)) / 0.114, 0.0, 1.0);
  float edgeCol = 1.0 - clamp(edgeU / 0.114, 0.0, 1.0);

  // ---- 반짝이 띠 (circle group) ----
  // 제자리 띠: Wave BANDS 2.06(사인, 골 부분만), UV 를 잡음 12.18 과 1.96% 섞어 구불구불
  vec2 uvS = vec2(st.y / 5.83, st.x / 2.96 + 0.5);
  uvS = mix(uvS, vec2(cr_noise(vec3(st * 12.18, 0.0), 0)), 0.0196);
  float wave = 0.5 + 0.5 * sin(uvS.x * 2.06 * 20.0 - 1.5707963);
  float line = 1.0 - ramp(wave, 0.0, 0.0124);
  // 끊기: 가로 4.22배 늘인 4D 잡음(1.23), 1초 24장 ÷ 50
  float br = ramp(cr_noise(vec3(st.x * 4.22 * 1.23, st.y * 1.23, T * (24.0 / 50.0) * 1.23), 2), 0.4182, 0.5773);
  line = ramp(line * (0.3417 + 0.6583 * br), 0.2545, 0.7818);
  line *= clamp(edgeU / 0.114, 0.0, 1.0);   // 원본 Group.002: 물가에서 0
  // 길쭉한 점 3장(가로 2.55배, Voronoi 12.55), 흐름 따라 미끄러짐
  float v1 = cr_vor(vec2(fl.x * 2.55, fl.y) * 12.55);
  float d1 = 1.0 - smoothstep(0.125, 0.17, v1);
  // 번짐: 원본은 이 점을 밝기 50배로 그려 둘레가 빛나 보임 → 둘레에 옅은 빛을 더함
  float glow = line * (1.0 - smoothstep(0.1, 0.42, v1)) * 0.45 * uLines;
  float d2 = 1.0 - smoothstep(0.125, 0.17, cr_vor(vec2(fl.x * 2.55 + 0.07, fl.y * 1.27) * 12.55));
  float d3 = 1.0 - smoothstep(0.125, 0.17, cr_vor(vec2(fl.x * 2.55 + 0.21, fl.y * 1.27 + 0.29) * 12.55));
  float dots = line * (d1 + d2 + d3) * uLines;

  // ---- 물결 고리 (Material.004) ----
  float ring = 0.0;
  for (int i = 0; i < MAX_RINGS; i++) {
    vec4 R = uRings[i], RT = uRingT[i];
    if (RT.x <= 0.0) continue;
    vec2 d = vWorld.xz - R.xy; float r = length(d);
    if (r > R.z || r < R.w) continue;
    float g = 1.0 - r / R.z;                                  // 둥근 그라디언트(가운데 1)
    vec3 gen = vec3(d / (2.0 * R.z) + 0.5, 0.5);
    float tt = (T - RT.y) * (24.0 / 75.0);
    float n = cr_noise(15.1 * (0.7729 * vec3(g + tt) + 0.2271 * gen), 0) * g;
    float b = n < 0.2182 ? ramp(n, 0.1909, 0.2182) : 1.0 - ramp(n, 0.2182, 0.2636);
    b *= smoothstep(R.w, R.w + 0.02, r);
    if (RT.z > 0.5) b *= (1.0 - RT.w) * (1.0 - RT.w);       // 한 번 퍼지는 고리는 사라져 감
    ring = max(ring, b * RT.x);
  }
  ring *= uRingK * smoothstep(-0.01, 0.03, edgeM);

  // ---- 반사 (Glossy 0.07, 요철 = Noise 1.09) ----
  float h0 = cr_noise(vec3(st * 1.09, 0.0), 2);
  float e = 0.02;
  float hx = cr_noise(vec3((st + vec2(e, 0.0)) * 1.09, 0.0), 2), hz = cr_noise(vec3((st + vec2(0.0, e)) * 1.09, 0.0), 2);
  vec3 N = normalize(vec3(-(hx - h0) / e * 0.35, 1.0, (hz - h0) / e * 0.35));
  vec3 V = isOrthographic ? vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) : normalize(cameraPosition - vWorld);
  vec3 Rr = reflect(-V, N);
  vec3 env = mix(uSkyLow, uSkyTop, clamp(Rr.y, 0.0, 1.0)) * uEnv;
  float sunS = pow(max(dot(Rr, normalize(uSunDir)), 0.0), 220.0);
  vec3 glint = 0.8 * (env + uSunCol * sunS * uSun);

  // ---- 유리 바탕 ----
  float blotG = ramp(cr_noise(vec3(st * 5.0, T * (24.0 / 130.0) * 5.0), 2), 0.4455, 0.4864);
  float depth = smoothstep(0.0, hw * 0.9, edgeM);
  vec3 base; float alpha;
  if (uRefract > 0.5) {
    vec2 suv = gl_FragCoord.xy / uRes;
    vec2 off = vec2(N.x, -N.z) * uIor * blotG * vec2(uRes.y / uRes.x, 1.0);
    vec3 fl0 = texture2D(uScreen, suv).rgb, fl1 = texture2D(uScreen, suv + off).rgb;
    base = mix(fl0, fl1, blotG) * uTint;
    base *= mix(1.0, uDeepMul, depth * uDepthK);
    alpha = 1.0;
  } else {
    base = uWater * mix(1.0, uDeepMul, depth * uDepthK);
    alpha = uWaterA;
  }
  base += env * 0.25 * blotG;                                   // IOR 1.18 쪽은 살짝 하늘이 비침

  // ---- 깊은 물색(초록 얼룩) ----
  float gb = ramp(cr_noise(vec3(st * 5.0, 0.0), 2), 0.4, 0.6045);
  vec3 deep = mix(uDeepA, uDeepB, gb);
  deep += uEdgeGreen * edgeCol;   // 원본: 물가 쪽 색에 초록 (0, 1, 0.03) 을 10.8%
  // 급류: 줄기가 희어짐
  vec3 streakC = mix(deep, vec3(0.92), vRough * 0.5);

  // ---- 합치기 (원본 Mix Shader: 유리 ↔ 색, 비율 = 무늬 합) ----
  float F = streak + speck + foam * 0.85 + glow + uEdge * 0.9667 * edgeBand + dots + 0.9667 * lum(glint) + ring;
  vec3 Wc = mix(deep, streakC, clamp(streak, 0.0, 1.0)) + vec3(speck) + vec3(foam * 0.9) + vec3(dots * uDotBright + glow) + glint * 0.8917 + vec3(ring);
  F = clamp(F, 0.0, 1.0);
  vec3 col = mix(base, Wc, F);
  // 물가 가는 밝은 테
  float rim = (1.0 - smoothstep(0.0, 0.012, abs(edgeM - 0.01))) * uRim;
  col = mix(col, vec3(0.9, 1.0, 1.0), rim * 0.8);
  alpha = mix(alpha, 1.0, max(F, rim * 0.8));
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`;
