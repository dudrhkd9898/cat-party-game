// 폭포 셰이더. 사용자가 받은 "Stylized Waterfall in Ghibli Style" 블렌더 파일의 폭포 재질(Material.001, 노드 55개)을
// 노드 하나하나 그대로 계산으로 옮김. 원본 재질은 빛을 받지 않는 색(색을 바로 출력)이라 평면 위 계산만으로 끝남.
// 블렌더의 난수(젠킨스 해시)·보로노이·펄린 잡음·섞기 공식을 똑같이 써서, 같은 프레임이면 점 하나까지 같은 그림이 나옴
// (블렌더 Cycles 기준 그림과 견줌: tools/water/waterfall_compare.py).
// 원본 프레임(1초 30장)은 uFrame 으로 받음.
// 층(원본 틀 이름): Base color(위 연두 → 아래 짙은 초록) · Large Ripples(세로로 길게 늘인 보로노이를 한 번 더 보로노이에)
//   · Small Ripples(가는 세로 줄 × 큰 얼룩) · Reflect(둥근 자리 두 곳에서만 보이는 빠른 줄) · Shadow(아래쪽 잡음 띠를 살짝 어둡게)

// ---- 블렌더와 같은 해시·잡음 ----
export const BLENDER_NOISE = /* glsl */ `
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
`;

// ---- 블렌더 섞기 노드 공식 + AgX(블렌더 기본 화면 색 처리, three.js 의 근사식) ----
export const BLENDER_MIX = /* glsl */ `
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
`;

export const FALL_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

export const FALL_FRAG = /* glsl */ `
precision highp float;
precision highp int;
uniform float uFrame, uAgx, uOpacity, uDbg;
uniform vec3 uTop, uBottom;
uniform vec2 uTile;       // 판이 원본(가로 2 × 세로 4)보다 넓거나 길 때 무늬를 이어 붙이는 배수
varying vec2 vUv;
${BLENDER_NOISE}
${BLENDER_MIX}
void main() {
  vec2 uv = vUv * uTile;
  float F = uFrame;

  // Base color: 위(v = 1) 연두 → 아래 짙은 초록
  vec3 col = mix(uTop, uBottom, clamp(1.0 - vUv.y, 0.0, 1.0));

  // Large Ripples: 세로로 20배 늘인 부드러운 보로노이(15)의 거리를 다시 보로노이(0.5)에, 0.75 넘는 곳만 흰색 → 닷지 0.558
  float d0 = bl_voronoi_smooth_f1(vec3(uv.x, uv.y * 0.05 + F / 400.0, 0.0) * 15.0);
  float big = bl_voronoi_f1(vec3(d0) * 0.5) >= 0.75 ? 1.0 : 0.0;
  col = bl_dodge(col, vec3(big), 0.5583333373069763);

  // Small Ripples: 가는 세로 줄(가로 18.6배) × 큰 얼룩(가로 0.15배) → 닷지
  // 가는 줄은 화면 한 점보다 가늘 수 있어 가로로 세 번 찍어 평균(반짝임 막기)
  float px = dFdx(uv.x), thin = 0.0, fast = 0.0;
  for (int i = -1; i <= 1; i++) {
    float x = uv.x + float(i) * px / 3.0;
    thin += 1.0 - bl_ramp(bl_voronoi_f1(vec3(x * 18.6, uv.y * 1.2 + F / 30.0, 0.0) * 6.0), 0.2909, 0.5682);
    fast += 1.0 - bl_ramp(bl_voronoi_f1(vec3(x * 18.3, uv.y * 3.6 + F / 10.0, 0.0) * 5.0), 0.0, 0.8364);
  }
  thin /= 3.0; fast /= 3.0;
  float patch_ = 1.0 - bl_ramp(bl_voronoi_f1(vec3(uv.x * 0.15, uv.y * 0.9 + F / 50.0, 0.0) * 6.9), 0.0, 0.4273);
  col = bl_dodge(col, vec3(thin), patch_);

  // Reflect: 빠른 세로 줄(프레임 ÷ 10)이 둥근 자리 두 곳에서만 → 스크린 → 닷지 0.5
  vec2 p1 = vec2(vUv.x * 0.5 - 0.4, vUv.y * 3.0 - 0.8), p2 = vec2(vUv.x * 0.5 - 0.1, vUv.y * 3.0 - 2.3);
  float s1 = max(0.999999 - length(p1), 0.0), s2 = max(0.999999 - length(p2), 0.0);
  float r1 = bl_ramp(bl_soft(bl_ramp(s1 * s1, 0.5636, 1.0), fast, 1.0), 0.2045, 0.4409);
  float r2 = bl_ramp(bl_soft(bl_ramp(s2 * s2, 0.5636, 1.0), fast, 1.0), 0.2045, 0.4409);
  col = bl_dodge(col, vec3(bl_screen(r2, r1, 1.0)), 0.5);

  // Shadow: 아래쪽에서 잡음이 만든 들쭉날쭉한 띠를 번 9%
  float n = bl_noise(vec3(uv.x * 5.1, uv.y * 0.1, F / 30.0) * 5.0);
  float sh = (n - vUv.y + 0.1) < 0.5136 ? 1.0 : 0.0;
  col = bl_burn(col, vec3(sh), 0.09083302319049835);

  if (uAgx > 0.5) col = bl_agx(col);
  // 확인용: 중간 값을 그대로 내보냄(블렌더에서 같은 노드를 출력에 이어 찍은 그림과 견줌)
  if (uDbg > 0.5) col = vec3(uDbg < 1.5 ? d0 : uDbg < 2.5 ? bl_voronoi_f1(vec3(d0) * 0.5) : uDbg < 3.5 ? n : uDbg < 4.5 ? sh : thin);
  gl_FragColor = vec4(col, uOpacity);
  #include <colorspace_fragment>
}
`;

// ---- 물보라(원본 Material.002): 프레넬로 흰색/밝은 회색 두 단계(밝기 3배) + 보로노이 거리만큼 투명 ----
export const FOAM_VERT = /* glsl */ `
attribute vec3 aGen;      // 원본 'Generated' 좌표(변형 전 모양의 0~1 상자 좌표)
varying vec3 vGen, vN, vV;
void main() {
  vGen = aGen;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalMatrix * normal;
  vV = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;
export const FOAM_FRAG = /* glsl */ `
precision highp float;
precision highp int;
uniform float uAgx, uOpacity;
varying vec3 vGen, vN, vV;
${BLENDER_NOISE}
${BLENDER_MIX}
// 블렌더 Fresnel 노드(유전체)
float bl_fresnel(float cosi, float eta) {
  float c = abs(cosi), g = eta * eta - 1.0 + c * c;
  if (g <= 0.0) return 1.0;
  g = sqrt(g); float A = (g - c) / (g + c), B = (c * (g + c) - 1.0) / (c * (g - c) + 1.0);
  return 0.5 * A * A * (1.0 + B * B);
}
void main() {
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  float fr = bl_fresnel(dot(N, normalize(vV)), 1.5);
  vec3 col = vec3(fr < 0.1045 ? 1.0 : 0.545) * 3.0;
  float a = 1.0 - clamp(bl_voronoi_f1(vGen * 5.0), 0.0, 1.0);
  // 원본은 밝기 3 짜리 빛을 색 처리 전에 섞으므로 반쯤 투명해도 거의 흰색으로 보임 → 덮는 정도를 그만큼 키움
  col *= mix(0.5, 1.0, a); a = clamp(a * 4.0, 0.0, 1.0);
  if (uAgx > 0.5) col = bl_agx(col); else col = min(col, vec3(1.0));
  gl_FragColor = vec4(col, a * uOpacity);
  #include <colorspace_fragment>
}
`;
