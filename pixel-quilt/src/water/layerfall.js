// 층으로 쌓는 폭포(2026-12-21, 2판): 폭포 효과를 층마다 나눠 보여 주는 영상(vfx_therapy 소개, 원본 제작 jangafx)을
// 단계마다 장면과 나란히 놓고 맞춘 것. 영상에 나오는 순서 그대로:
//   휜 판 → UV 늘이기 → 잡음 1 → 잡음 2 → 밀기 → 다른 무늬로 반복 → 잡음 1 과 섞기 → 그라데이션 → 잡음으로 태우기(번)
//   → 더하기 → 거울 그라데이션 → 스크린 → 밝은 줄 → (색) → 덮는 정도 잡음 → 닷지 → (투명) → 노멀 → 변위
//   → 일그러진 원판 → 반으로 가르고 깊이 → (웅덩이 물) → 물보라 → 거품 1 → 거품 2 → (모두) → 무지개
// 괄호 = 영상에 글자 없이 지나가는 단계. 잡음은 모두 계산으로 만든다(그림 파일 없음).
// 값은 모두 '빛의 양'(선형)으로 계산하고 화면에 낼 때 sRGB 로 바꾼다 → 영상처럼 잡음이 밝은 쪽으로 치우쳐 보임.
// 쓰는 법: const fall = createLayerFall(); scene.add(fall.group); fall.setStep(n); fall.update(t)
//          const stream = createLayerStream({ path, len, halfWidth }); scene.add(stream.mesh); stream.update(t)   // 같은 층을 물길 띠에
import * as THREE from 'three';

// [영상의 글자, 우리말, 영상에 글자가 있는가]
export const STEPS = [
  ['bended plane', '휜 판', 1], ['stretch UVs', 'UV 늘이기', 1], ['noise 1', '잡음 1', 1], ['noise 2', '잡음 2', 1], ['advect', '밀기', 1],
  ['repeat with another pattern', '다른 무늬로 반복', 1], ['blend with noise 1', '잡음 1 과 섞기', 1], ['gradient', '그라데이션', 1],
  ['blend with noise (burn)', '잡음으로 태우기', 1], ['add', '더하기', 1], ['mirrored gradient', '거울 그라데이션', 1], ['blend screen', '스크린으로 섞기', 1],
  ['add highlights', '밝은 줄 더하기', 1], ['', '색 입히기', 0], ['opacity noise', '덮는 정도 잡음', 1], ['blend dodge', '닷지로 섞기', 1],
  ['', '투명하게', 0], ['normal', '노멀(빛 반짝임)', 1], ['displacement', '변위(울퉁불퉁)', 1], ['deformed disk', '일그러진 원판', 1],
  ['split and add depth', '반으로 가르고 깊이', 1], ['', '웅덩이 물', 0], ['splashes', '물보라', 1], ['foam 1', '거품 1', 1], ['foam 2', '거품 2', 1],
  ['', '모두 합치기', 0], ['rainbow!!', '무지개', 1],
];
const S_OPACITY = 16, S_NORMAL = 17, S_DISP = 18, S_DISK = 19, S_SPLIT = 20, S_POOL = 21, S_SPLASH = 22, S_FOAM1 = 23, S_FOAM2 = 24, S_ALL = 25, S_RAINBOW = 26;

// ---------- 층 계산(폭포 판·물길 띠·웅덩이가 같이 씀) ----------
// uv.x = 옆 0~1, uv.y = 흐르는 쪽으로 잰 길이(판 높이 = 1), gTop = 꼭대기에서 잰 길이, gBot = 바닥이 1 이 되는 길이, t = 초
export const LAYERS = /* glsl */`
vec2 lf_h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0; }
float lf_gn(vec2 p) {   // 기울기 잡음(대략 -0.6 ~ 0.6)
  vec2 i = floor(p), f = fract(p), w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(dot(lf_h2(i), f), dot(lf_h2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), w.x),
             mix(dot(lf_h2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), dot(lf_h2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), w.x), w.y) * 1.5;
}
float lf_f2(vec2 p) { return lf_gn(p) * 0.66 + lf_gn(p * 2.03 + 17.3) * 0.34; }
float lf_f3(vec2 p) { return lf_gn(p) * 0.56 + lf_gn(p * 2.03 + 17.3) * 0.29 + lf_gn(p * 4.07 + 31.7) * 0.15; }
float lf_fs(vec2 p) { return lf_gn(p) * 0.8 + lf_gn(p * 2.03 + 17.3) * 0.2; }
struct LF { float n1, n2, adv, oth, mixed, grad, burn, added, mir, scr, hi, opnA, opn, dodge; };
float lf_n2raw(vec2 uv, float t) { return lf_f3(vec2(uv.x * 20.0 + 3.7, uv.y * 4.6 - t * 3.3 + 11.0)) + 0.3 * lf_gn(vec2(uv.x * 3.5 + 2.0, uv.y * 1.8 - t * 1.3)); }
// 밀기: 잡음 2 로 옆으로 밀면서 흐르는 쪽으로 아주 길게 늘인 부드러운 줄(렌즈 모양으로 두 겹이 번갈아 보임)
float lf_adv(vec2 uv, float t, float f2) {
  vec2 q = vec2(uv.x * 32.0 + f2 * 1.0, uv.y * 0.5 - t * 0.3);
  float ph = smoothstep(-0.1, 0.1, lf_gn(vec2(uv.x * 3.5 + 9.0, uv.y * 2.0 - t * 1.3)));
  return clamp(0.86 + 1.3 * mix(lf_fs(q), lf_fs(q + vec2(7.3, 0.41)), ph), 0.45, 1.0);
}
// 다른 무늬로 반복: 같은 일을 굵은 무늬로 한 번 더(넓고 부드러운 어두운 띠)
float lf_oth(vec2 uv, float t, float f2) { return 0.08 + 0.92 * smoothstep(-0.38, 0.26, lf_f2(vec2(uv.x * 4.2 + f2 * 0.3 + 40.0, uv.y * 1.4 - t * 0.57 + 5.0))); }
float lf_gradient(float g) { return 1.8 * exp(-(g * g) / 0.062); }   // 꼭대기가 1 보다 밝은 그라데이션
LF lf_layers(vec2 uv, float gTop, float gBot, float t) {
  LF L; float u = uv.x, v = uv.y;
  float f1 = lf_f3(vec2(u * 28.0, v * 8.0 - t * 7.2)) + 0.45 * lf_gn(vec2(u * 4.0 + 7.0, v * 2.2 - t * 1.98)), f2 = lf_n2raw(uv, t);
  L.n1 = clamp(0.81 + 1.6 * f1, 0.0, 1.0);                       // 잡음 1: 짧게 끊긴 줄
  L.n2 = clamp(0.72 + 1.5 * f2, 0.0, 1.0);                       // 잡음 2: 더 길게 늘인 줄
  L.adv = lf_adv(uv, t, f2);
  L.oth = lf_oth(uv, t, f2);
  float wisp = smoothstep(0.4, 0.9, L.n1 * L.n2) * smoothstep(0.7, 1.0, L.adv);
  L.mixed = min((0.16 + 0.84 * L.oth) * (0.82 + 0.18 * L.adv * L.adv) + 0.12 * wisp, 1.0);       // 셋이 다 밝은 곳만 흰 실오라기로 남음
  L.grad = min(lf_gradient(gTop), 1.0);
  float G = 1.5 * lf_gradient(gTop * 1.6);                            // 태울 때는 같은 그라데이션을 더 좁혀 씀
  vec2 pb = vec2(u * 8.0 + 13.0, v * 2.6 - t * 2.9);
  float nb = 0.5 + 0.5 * tanh(3.6 * (lf_gn(pb) * 0.55 + lf_gn(pb * vec2(2.4, 1.6) + 17.3) * 0.28 + lf_gn(pb * vec2(5.5, 2.7) + 31.7) * 0.17));
  L.burn = smoothstep(0.05, 0.32, clamp(1.0 - (1.0 - nb) / max(G, 1e-3), 0.0, 1.0)) * smoothstep(0.003, 0.03, G) * mix(0.6, 1.0, smoothstep(0.35, 0.8, L.n1))
    * mix(0.35, 1.0, smoothstep(-0.15, 0.1, lf_gn(vec2(u * 3.2 + 5.0, v * 0.6 - t * 0.5))));   // 컬러 번: 꼭대기는 얼룩진 흰 띠, 아래로 고드름
  L.added = clamp(L.mixed + L.burn, 0.0, 1.0);
  float m = abs(u - 0.5) * 2.0;
  L.mir = clamp(pow(m / 0.82, 4.5) * 0.97 + 0.03, 0.0, 1.0);       // 거울 그라데이션: 양옆이 희고 가운데가 접힌 듯 어두움
  L.scr = 1.0 - (1.0 - L.added) * (1.0 - L.mir);
  float bottom = smoothstep(0.74, 0.98, gBot + (L.adv - 0.8) * 0.5);
  float hl = clamp(1.0 - abs(L.n2 - 0.72) * 9.0, 0.0, 1.0) * smoothstep(0.4, 0.9, L.n1);                 // 얼룩의 테두리를 따라가는 가는 밝은 줄
  L.hi = clamp(1.0 - pow(1.0 - L.scr, 1.35) + hl * 0.15 + bottom * 1.3 + (L.mir + L.burn) * 0.3, 0.0, 1.3);   // 밝은 줄: 밝은 곳을 더 밝게. 1 을 넘는 곳(양옆·꼭대기·바닥)만 새하얗게
  float wob = lf_gn(vec2(u * 2.2 + 3.0, v * 2.6 - t * 1.0));
  L.opnA = clamp(0.33 + 0.8 * lf_fs(vec2(u * 10.0 + wob * 0.8 + 21.0, v * 1.6 - t * 0.8)), 0.0, 1.0);   // 살짝 구불거리는 띠
  L.opn = L.opnA * clamp(0.52 + 0.8 * lf_fs(vec2(u * 17.0 - wob * 1.1 + 55.0, v * 2.6 - t * 1.25)), 0.0, 1.0);
  float cm = 1.0 - smoothstep(0.58, 0.86, m);
  L.dodge = pow(clamp(cm / max(1.0 - L.opn * 2.6 - (L.n2 - 0.5) * 0.2, 0.05), 0.0, 1.0), 3.0);   // 컬러 닷지: 가운데는 꽉 차고 양옆은 잡음 따라 뜯김
  return L;
}
// 색 띠: 0 짙은 색 → 0.3 가운데 색 → 0.85 밝은 색 → 1 아주 밝은 색, 1 을 넘으면 흰색
vec3 lf_color(float h, vec3 deep, vec3 teal, vec3 light, vec3 bright) {
  vec3 c = mix(deep, teal, smoothstep(0.0, 0.3, h)); c = mix(c, light, smoothstep(0.35, 0.85, h)); c = mix(c, bright, smoothstep(0.8, 1.0, h)); return mix(c, vec3(0.92, 1.0, 0.98), smoothstep(1.0, 1.25, h));
}
`;

const VERT = /* glsl */`
uniform float uTime, uDisp;
attribute vec2 aTB;
varying vec2 vUv, vTB; varying vec3 vN, vView;
${LAYERS}
void main() {
  vUv = uv; vTB = aTB;
  vec3 p = position;
  if (uDisp > 0.0) {   // 변위: 굵은 띠·가는 줄을 높이로 보고 면 밖으로 밀어냄, 꼭대기 턱은 울퉁불퉁
    float f2 = lf_n2raw(uv, uTime), lip = 1.0 - smoothstep(0.0, 0.24, aTB.x);
    float d = (lf_oth(uv, uTime, f2) - 0.65) * 0.16 + (lf_adv(uv, uTime, f2) - 0.9) * 0.04 + lip * lf_gn(vec2(uv.x * 6.0, uTime * 0.8)) * 0.12;
    p += normal * d * uDisp;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vN = normalize(normalMatrix * normal); vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
uniform float uTime, uStep;
uniform vec3 uDeep, uTeal, uLight, uBright, uSun;
varying vec2 vUv, vTB; varying vec3 vN, vView;
${LAYERS}
vec3 gray(float g) { return mix(vec3(0.004, 0.006, 0.005), vec3(0.87, 0.96, 0.92), clamp(g, 0.0, 1.0)); }
void main() {
  vec2 uv = vUv; float t = uTime, s = uStep;
  vec3 outc; float outa = 1.0;
  if (s < 0.5) {            // 휜 판: 연보라 면에 가는 그물 선
    vec2 c = uv * vec2(56.0, 96.0), gl = abs(fract(c - 0.5) - 0.5) / fwidth(c);
    outc = mix(vec3(0.06, 0.03, 0.35), vec3(0.38, 0.27, 0.83), min(min(gl.x, gl.y), 1.0));
  } else if (s < 1.5) {     // UV 늘이기: 빨강 = 옆, 초록 = 흐르는 쪽 + 바둑판
    float ch = mod(floor(uv.x * 10.0) + floor(uv.y * 13.0), 2.0);
    outc = vec3((1.0 - uv.x) * 0.8, min(uv.y * 3.0, 1.0) * 0.72, 0.02) * mix(0.72, 1.0, ch);
  } else {
    LF L = lf_layers(uv, vTB.x, vTB.y, t);
    vec3 col = lf_color(L.hi, uDeep, uTeal, uLight, uBright);
    if (s < 2.5) outc = gray(L.n1);
    else if (s < 3.5) outc = gray(L.n2);
    else if (s < 4.5) outc = gray(L.adv);
    else if (s < 5.5) outc = gray(L.oth);
    else if (s < 6.5) outc = gray(L.mixed);
    else if (s < 7.5) outc = gray(L.grad);
    else if (s < 8.5) outc = gray(L.burn);
    else if (s < 9.5) outc = gray(L.added);
    else if (s < 10.5) outc = gray(L.mir);
    else if (s < 11.5) outc = gray(L.scr);
    else if (s < 12.5) outc = gray(L.hi);
    else if (s < 13.5) outc = col;
    else if (s < 14.5) outc = gray(L.opn);
    else if (s < 15.5) outc = gray(L.dodge);
    else {
      outc = col; outa = L.dodge * mix(0.62, 0.96, smoothstep(0.25, 1.0, L.hi));   // 흰 물거품은 꽉 차고 짙은 물은 살짝 비침
      if (s > 16.5) {       // 노멀: 밝기를 높이로 보고 기울기를 구해 가는 반짝임 줄
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        float hgt = L.scr * 0.6 + L.oth * 0.7;
        vec2 g2 = clamp(vec2(dFdx(hgt), dFdy(hgt)) / max(fwidth(uv.y) * 50.0, 1e-4), -1.8, 1.8);
        vec3 pn = normalize(n + vec3(-g2 * 0.7, 0.0)), v = normalize(vView), h = normalize(normalize(uSun) + v);
        float spec = pow(max(dot(pn, h), 0.0), 18.0), lam = mix(0.76 + 0.3 * max(dot(pn, normalize(uSun)), 0.0), 1.0, smoothstep(0.75, 1.0, L.hi));
        outc = col * lam + vec3(0.8, 1.0, 0.95) * (spec * 0.6 + smoothstep(0.5, 1.6, length(g2)) * 0.3);
      }
    }
  }
  gl_FragColor = vec4(outc, outa);
  #include <colorspace_fragment>
}`;

const POOL_VERT = /* glsl */`
uniform float uDepth; uniform vec2 uC;
attribute float aK, aTh;
varying vec3 vP, vN, vView; varying float vK, vTh;
void main() {
  vK = aK; vTh = aTh; vec3 p = position;
  float r = length(p.xz - uC);
  p.y -= uDepth * 0.4 * exp(-pow(r / 0.75, 1.6));   // 깊이: 떨어지는 자리가 움푹
  vP = p; vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * vec3(0.0, 1.0, 0.0)); vView = -mv.xyz; gl_Position = projectionMatrix * mv;
}`;
const POOL_FRAG = /* glsl */`
uniform float uTime, uWire, uSplit, uRings, uSegs; uniform vec3 uDeep, uTeal, uLight, uBright, uSun; uniform vec2 uC;
varying vec3 vP, vN, vView; varying float vK, vTh;
${LAYERS}
void main() {
  if (uSplit > 0.5 && vP.z < uC.y) discard;        // 가르기: 폭포 앞쪽 반만 남김
  vec2 d = vP.xz - uC; float r = length(d), th = atan(d.y, d.x), t = uTime;
  vec3 col;
  if (uWire > 0.5) {          // 일그러진 원판: 회색 면 + 부채꼴 그물 선(가운데가 촘촘)
    vec2 c = vec2(vK * uRings, vTh * uSegs), gl = abs(fract(c - 0.5) - 0.5) / fwidth(c);
    float line = 1.0 - min(min(gl.x, gl.y), 1.0);
    vec3 fn = normalize(cross(dFdx(vP), dFdy(vP))); if (fn.y < 0.0) fn = -fn;
    col = mix(vec3(0.33), vec3(0.22, 0.16, 0.75), clamp(line * 0.85 + 0.5 * exp(-r * 2.6), 0.0, 1.0));
    col *= 0.55 + 0.45 * clamp(dot(fn, normalize(vec3(0.35, 0.9, 0.25))), 0.0, 1.0);
  } else {                    // 웅덩이 물: 떨어진 자리에서 바깥으로 퍼지는 줄기 + 흰 거품 무늬 + 흰 테두리
    float f2 = lf_f2(vec2(th * 2.2 + 3.0, r * 1.3 - t * 0.5));
    float streak = lf_f2(vec2(th * 9.0 + f2 * 1.6, r * 0.7 - t * 0.55));
    float band = lf_f2(vec2(th * 2.6 + 9.0 + f2, r * 0.6 - t * 0.3));
    float cells = lf_f3(vP.xz * 1.9 + vec2(f2, band) * 1.1 + vec2(0.0, t * 0.12));
    float h = clamp(0.5 + 1.5 * band + 0.9 * streak, 0.0, 1.0) * mix(0.25, 1.0, smoothstep(0.1, 1.0, r));   // 떨어지는 자리는 짙게
    float foam = smoothstep(0.3, 1.0, 1.0 - abs(cells) * 3.2) * smoothstep(0.35, 1.1, r) * (0.25 + 0.75 * clamp(0.5 + 2.0 * band, 0.0, 1.0));
    vec2 fp = vP.xz - (uC + vec2(-0.25, 1.15));    // 앞쪽에서 부글거리는 흰 자리
    float froth = smoothstep(0.8, 0.1, length(fp * vec2(1.0, 1.4))) * smoothstep(-0.12, 0.2, lf_f3(vP.xz * 7.0 + vec2(0.0, t * 0.8)));
    float rim = smoothstep(0.96, 0.992, vK + 0.03 * lf_gn(vec2(th * 6.0, 1.0))) + (1.0 - smoothstep(0.015, 0.05, vP.z - uC.y)) * smoothstep(0.75, 1.0, abs(d.x));
    h = clamp(h * 0.3 + foam * 0.5 + froth * 1.3 + rim * 1.3, 0.0, 1.3);
    col = lf_color(h, uDeep, uTeal, uLight, uBright);
    vec3 n = normalize(vN + vec3(dFdx(h), 0.0, dFdy(h)) * 6.0), v = normalize(vView), hh = normalize(normalize(uSun) + v);
    col = col * (0.8 + 0.2 * max(dot(n, normalize(uSun)), 0.0)) + pow(max(dot(n, hh), 0.0), 40.0) * 0.4;
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

// 휜 판: 위쪽이 뒤로 눕는 호(반지름 R) + 곧게 내려오는 면. uv.y = 판을 따라 잰 길이(0 꼭대기 ~ 1 바닥)
function bentPlane(W, H, R, nx = 72, ny = 120) {
  const arc = R * Math.PI / 2, L = arc + (H - R), pos = [], nor = [], uvs = [], tb = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, s = (j / ny) * L, x = (u - 0.5) * W;
    let y, z, ny_, nz;
    if (s < arc) { const th = s / R; z = -R + R * Math.sin(th); y = H - R + R * Math.cos(th); ny_ = Math.cos(th); nz = Math.sin(th); }
    else { z = 0; y = H - R - (s - arc); ny_ = 0; nz = 1; }
    pos.push(x, y, z); nor.push(0, ny_, nz); uvs.push(u, j / ny); tb.push(j / ny, j / ny);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aTB', new THREE.Float32BufferAttribute(tb, 2)); g.setIndex(idx); return g;
}

// 일그러진 원판: 폭포가 떨어지는 자리(c)를 가운데로 한 부채꼴 그물, 가장자리가 들쭉날쭉. 가운데로 갈수록 고리가 촘촘
const POOL_RINGS = 22, POOL_SEGS = 72;
function poolGeometry(c, R) {
  const out = (th) => R * (1 + 0.5 * Math.max(0, Math.sin(th)) ** 1.5) * (1 + 0.1 * Math.sin(2 * th + 0.7) + 0.08 * Math.sin(3 * th + 2.1) + 0.05 * Math.sin(5 * th + 0.3) + 0.03 * Math.sin(9 * th + 1.0));
  const pos = [], ks = [], ths = [], idx = [];
  for (let k = 0; k <= POOL_RINGS; k++) for (let i = 0; i <= POOL_SEGS; i++) {
    const th = (i / POOL_SEGS) * Math.PI * 2, r = (k / POOL_RINGS) ** 1.5 * out(th);
    pos.push(c[0] + Math.cos(th) * r, 0, c[1] + Math.sin(th) * r); ks.push(k / POOL_RINGS); ths.push(i / POOL_SEGS);
  }
  for (let k = 0; k < POOL_RINGS; k++) for (let i = 0; i < POOL_SEGS; i++) { const a = k * (POOL_SEGS + 1) + i, b = a + 1, e = a + POOL_SEGS + 1, d = e + 1; idx.push(a, e, b, b, e, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(ks, 1));
  g.setAttribute('aTh', new THREE.Float32BufferAttribute(ths, 1)); g.setIndex(idx); return g;
}

// 뭉게뭉게한 흰 덩어리 그림(코드로 그림): 작은 둥근 덩이를 겹쳐 가장자리가 올록볼록
function puffTexture(lumps, seed, spread = 30) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < lumps; i++) {
    const a = rnd() * 6.283, q = Math.sqrt(rnd()) * spread, px = 64 + Math.cos(a) * q * 1.15, py = 64 + Math.sin(a) * q * 0.8, r = 6 + rnd() * 12, g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(255,255,255,0.6)'); g.addColorStop(0.55, 'rgba(255,255,255,0.4)'); g.addColorStop(0.85, 'rgba(255,255,255,0.1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const rnd01 = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
// 색은 영상에서 잰 것: 층을 하나씩 보여 줄 때의 맑은 청록(LAYER)과, 다 합친 장면의 물 빠진 청록(SCENE)
export const LAYER_PAL = { deep: '#2a7568', teal: '#4fbfae', light: '#86ecdc', bright: '#dafff7' }, SCENE_PAL = { deep: '#3f6a63', teal: '#5d8e86', light: '#8ebcb7', bright: '#b4d9d5' };
const colors = (o, pal = SCENE_PAL) => Object.fromEntries(['deep', 'teal', 'light', 'bright'].map((k) => [k, new THREE.Color(o[k] ?? pal[k])]));

export function createLayerFall(o = {}) {
  const W = o.width ?? 1.6, H = o.height ?? 2.5, R = o.bend ?? 0.45, DROP = 0.22;
  const lay = colors(o, LAYER_PAL), scn = colors(o, SCENE_PAL), deep = lay.deep.clone(), teal = lay.teal.clone(), light = lay.light.clone(), bright = lay.bright.clone(), sun = new THREE.Vector3(0.5, 0.8, 0.6);
  const group = new THREE.Group();
  const U = { uTime: { value: 0 }, uStep: { value: S_DISP }, uDisp: { value: 1 }, uDeep: { value: deep }, uTeal: { value: teal }, uLight: { value: light }, uBright: { value: bright }, uSun: { value: sun } };
  const sheet = new THREE.Mesh(bentPlane(W, H, R), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
  sheet.position.y = -DROP; sheet.renderOrder = 2; group.add(sheet);   // 판의 발이 웅덩이의 움푹한 자리로 내려감
  const C = [0, -0.02], PR = 1.7;
  const PU = { uTime: U.uTime, uWire: { value: 0 }, uSplit: { value: 1 }, uDepth: { value: 1 }, uRings: { value: POOL_RINGS }, uSegs: { value: POOL_SEGS }, uC: { value: new THREE.Vector2(C[0], C[1]) },
    uDeep: { value: new THREE.Color('#33625d') }, uTeal: { value: scn.teal }, uLight: { value: scn.light }, uBright: { value: scn.bright }, uSun: U.uSun };
  const pool = new THREE.Mesh(poolGeometry(C, PR), new THREE.ShaderMaterial({ vertexShader: POOL_VERT, fragmentShader: POOL_FRAG, uniforms: PU, side: THREE.DoubleSide }));
  pool.renderOrder = 1; group.add(pool);

  // 물보라: 떨어진 자리에서 위·바깥으로 튀었다 떨어지는 작은 물방울(크기가 제각각, 가운데는 겹쳐서 하얗게 뭉침)
  const NS = 2600, NC = 1700, sp = new Float32Array(NS * 3), ss = new Float32Array(NS), sa = new Float32Array(NS), sg = new THREE.BufferGeometry();
  for (let i = 0; i < NS; i++) { const core = i < NC; ss[i] = core ? 0.03 + rnd01(i, 9) * 0.07 : 0.015 + rnd01(i, 9) ** 2 * 0.05; sa[i] = core ? 0.55 : 0.9; }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aSize', new THREE.BufferAttribute(ss, 1)); sg.setAttribute('aAlpha', new THREE.BufferAttribute(sa, 1));
  const splashes = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: { value: 600 } },
    vertexShader: 'attribute float aSize, aAlpha; uniform float uPx; varying float vA; void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uPx / -mv.z; }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.95, 1.0, 1.0), smoothstep(1.0, 0.3, d) * vA); }' }));
  splashes.renderOrder = 4; splashes.frustumCulled = false; group.add(splashes);
  // 거품 1(작고 진한 덩어리)·거품 2(넓게 퍼지는 물안개)
  const mk = (n, tex, order) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: '#f2fcff' })); s.renderOrder = order; g.add(s); } group.add(g); return g; };
  const foam1 = mk(44, puffTexture(40, 7, 30), 5), foam2 = mk(84, puffTexture(46, 91, 36), 6);
  // 무지개: 폭포 뒤로 낮게 걸친 가늘고 옅은 띠
  const RB0 = 2.15, RB1 = 2.26;
  const rainbow = new THREE.Mesh(new THREE.RingGeometry(RB0, RB1, 128, 1, 0, Math.PI), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uR: { value: new THREE.Vector2(RB0, RB1 - RB0) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec2 uR; varying vec2 vP; void main(){ float r = (length(vP) - uR.x) / uR.y; vec3 c = clamp(abs(mod((1.0 - r) * 4.6 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); float a = smoothstep(0.0, 0.3, r) * smoothstep(1.0, 0.7, r) * smoothstep(1.12, 1.35, vP.y); gl_FragColor = vec4(mix(vec3(1.0), c, 0.8), a * 0.32); }' }));
  rainbow.position.set(0, -1.1, -0.35); rainbow.renderOrder = 0; group.add(rainbow);

  let step = STEPS.length - 1;
  function setStep(n) {
    step = Math.max(0, Math.min(STEPS.length - 1, n)); U.uStep.value = Math.min(step, S_DISP); U.uDisp.value = step >= S_DISP ? 1 : 0;
    const pal = step >= S_POOL ? scn : lay; deep.copy(pal.deep); teal.copy(pal.teal); light.copy(pal.light); bright.copy(pal.bright);   // 장면 단계부터는 영상처럼 물 빠진 색
    const clear = step >= S_OPACITY;
    if (sheet.material.transparent !== clear) { sheet.material.transparent = clear; sheet.material.depthWrite = !clear; sheet.material.needsUpdate = true; }
    // 영상처럼: 원판 단계는 원판만, 물보라·거품 단계는 그것만 따로 보여 줌
    const disk = step === S_DISK || step === S_SPLIT, solo = step >= S_SPLASH && step <= S_FOAM2, all = step >= S_ALL;
    sheet.visible = !disk && !solo; pool.visible = disk || step === S_POOL || all;
    PU.uWire.value = disk ? 1 : 0; PU.uSplit.value = step === S_DISK ? 0 : 1; PU.uDepth.value = step === S_DISK ? 0 : 1;
    splashes.visible = step === S_SPLASH || all; foam1.visible = step === S_FOAM1 || all; foam2.visible = step === S_FOAM2 || all; rainbow.visible = step >= S_RAINBOW;
  }
  function update(t, pxHeight) {
    U.uTime.value = t; if (pxHeight) splashes.material.uniforms.uPx.value = pxHeight * 1.9;
    for (let i = 0; i < NS; i++) {
      const core = i < NC, life = (core ? 0.45 : 0.55) + rnd01(i, 1) * (core ? 0.6 : 0.75), ph = (t / life + rnd01(i, 2)) % 1, tau = ph * life;
      const g1 = rnd01(i, 3) + rnd01(i, 7) + rnd01(i, 8) - 1.5, x0 = g1 * W * (core ? 0.5 : 0.7), ang = rnd01(i, 4) * Math.PI - Math.PI / 2;
      const v = core ? 0.1 + rnd01(i, 5) * 0.7 : 0.3 + rnd01(i, 5) ** 2 * 2.4, vy = core ? 0.4 + rnd01(i, 6) * 1.3 : 0.5 + rnd01(i, 6) ** 2 * 2.8;
      sp[i * 3] = x0 + Math.sin(ang) * v * tau * 0.9; sp[i * 3 + 1] = Math.max(-0.05, 0.03 + rnd01(i, 11) * 0.12 + vy * tau - 3.4 * tau * tau); sp[i * 3 + 2] = C[1] + 0.12 + rnd01(i, 10) * 0.3 + Math.cos(ang) * v * tau * 0.8;
    }
    sg.attributes.position.needsUpdate = true;
    const puff = (g, k, life0, size0, rise, spread, a0) => g.children.forEach((s, i) => {
      const life = life0 * (0.8 + rnd01(i, k) * 0.5), ph = (t / life + rnd01(i, k + 1)) % 1, e = 1 - (1 - ph) * (1 - ph);
      const x0 = (rnd01(i, k + 2) + rnd01(i, k + 8) - 1) * W * spread, z0 = C[1] + 0.15 + rnd01(i, k + 3) * 0.5 * spread;
      s.position.set(x0 * (1 + e * 0.3), 0.12 + e * rise * (0.5 + rnd01(i, k + 4) * 0.8), z0 + e * 0.3);
      const sc = size0 * (0.6 + e * 0.8) * (0.7 + rnd01(i, k + 5) * 0.6); s.scale.set(sc * 1.2, sc, 1);
      s.material.opacity = Math.sin(Math.PI * Math.min(1, ph * 1.1)) * a0; s.material.rotation = rnd01(i, k + 6) * 6.28 + t * 0.2 * (rnd01(i, k + 7) - 0.5);
    });
    puff(foam1, 10, 1.5, 0.66, 0.26, 0.4, 0.85); puff(foam2, 30, 2.4, 1.0, 0.5, 0.75, 0.58);
  }
  setStep(step); update(0);
  return { group, sheet, pool, setStep, update, get step() { return step; }, size: { W, H, pool: PR } };
}

// 같은 층을 물길 띠에: 폭포 판을 물길을 따라 길게 눕힌 것. 옆 = 물길 폭, 흐르는 쪽 = unit(판 높이에 해당하는 m)마다 한 판
//   path(t) → [x, z] 또는 [x, z, 높이] (t = 물길을 따라 잰 m. 높이를 주면 내리막을 따라 눕음), halfWidth(t), speed = 무늬가 흘러가는 빠르기(m/s)
//   t0·tail = 이 띠 앞·뒤로 물길이 더 이어진 길이(m): 여러 띠를 이어 붙일 때 띠마다 '꼭대기·바닥' 무늬가 다시 나오지 않게
export function createLayerStream(o) {
  const { path, len, halfWidth } = o, unit = o.unit ?? 4, step = o.step ?? 0.08, cols = o.cols ?? 28, over = o.over ?? 1.4, y = o.y ?? 0.03;   // over: 뜯긴 가장자리가 물가에 오게 띠를 물길보다 넓게
  const speed = o.speed ?? 0.7, { deep, teal, light, bright } = colors(o);
  const n = Math.ceil(len / step) + 1, pos = [], nor = [], uvs = [], tb = [], idx = [];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * len, p = path(t), a = path(Math.max(0, t - 0.05)), b = path(Math.min(len, t + 0.05));
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const w = halfWidth(t) * over, t0 = o.t0 ?? 0, tail = o.tail ?? 0;
    for (let j = 0; j <= cols; j++) { const u = j / cols, s = (u * 2 - 1) * w; pos.push(p[0] - dz * s, y + (p[2] ?? 0), p[1] + dx * s); nor.push(0, 1, 0); uvs.push(u, (t + t0) / unit); tb.push((t + t0) / unit, 1 - (len - t + tail) / unit); }
    if (i) for (let j = 0; j < cols; j++) { const q = (i - 1) * (cols + 1) + j, r = q + 1, d = q + cols + 1, e = d + 1; idx.push(q, r, d, r, e, d); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aTB', new THREE.Float32BufferAttribute(tb, 2)); g.setIndex(idx);
  const U = { uTime: { value: 0 }, uStep: { value: o.stage ?? S_DISP }, uDisp: { value: o.disp ?? 0.35 }, uDeep: { value: deep }, uTeal: { value: teal }, uLight: { value: light }, uBright: { value: bright },
    uSun: { value: new THREE.Vector3(...(o.sunDir ?? [0.5, 0.8, 0.6])) } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
  mesh.renderOrder = 2; mesh.frustumCulled = false;
  // 폭포에서 무늬는 1초에 판 높이의 0.9배쯤 흘러내림 → 물길에서는 speed(m/s)가 되게 시간을 늦춤
  return { mesh, uniforms: U, update(t) { U.uTime.value = t * speed / (0.9 * unit); } };
}
