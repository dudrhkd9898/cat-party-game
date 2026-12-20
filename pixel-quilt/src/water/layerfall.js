// 층으로 쌓는 폭포(2026-12-21): 폭포 효과를 층마다 나눠 보여 주는 영상(vfx_therapy 소개, 원본 제작 jangafx)의
// 순서를 그대로 따라 만든 것. 영상의 그림·파일·코드는 쓰지 않고, 순서만 보고 우리 잡음으로 새로 짬.
//   휜 판 → UV 늘이기 → 잡음 1 → 잡음 2 → 밀기 → 다른 무늬로 반복 → 잡음 1 과 섞기 → 그라데이션 → 잡음으로 태우기
//   → 더하기 → 거울 그라데이션 → 스크린 → 밝은 줄 → 색 → 덮는 정도 잡음 → 닷지 → (투명) → 노멀 → 변위
//   → 일그러진 원판 + 깊이(웅덩이) → 물보라 → 거품 1 → 거품 2 → 무지개
// 쓰는 법: const fall = createLayerFall(); scene.add(fall.group); fall.setStep(n); fall.update(t)
import * as THREE from 'three';

export const STEPS = [
  ['bended plane', '휜 판'], ['stretch UVs', 'UV 늘이기'], ['noise 1', '잡음 1'], ['noise 2', '잡음 2'], ['advect', '밀기'],
  ['repeat with another pattern', '다른 무늬로 반복'], ['blend with noise 1', '잡음 1 과 섞기'], ['gradient', '그라데이션'],
  ['blend with noise (burn)', '잡음으로 태우기'], ['add', '더하기'], ['mirrored gradient', '거울 그라데이션'], ['blend screen', '스크린으로 섞기'],
  ['add highlights', '밝은 줄 더하기'], ['color', '색 입히기'], ['opacity noise', '덮는 정도 잡음'], ['blend dodge', '닷지로 섞기'],
  ['opacity', '투명하게'], ['normal', '노멀(빛 반짝임)'], ['displacement', '변위(울퉁불퉁)'], ['deformed disk + depth', '일그러진 원판 + 깊이'],
  ['splashes', '물보라'], ['foam 1', '거품 1'], ['foam 2', '거품 2'], ['rainbow!!', '무지개'],
];

const NOISE = /* glsl */`
float lf_hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float lf_vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(lf_hash(i), lf_hash(i + vec2(1, 0)), f.x), mix(lf_hash(i + vec2(0, 1)), lf_hash(i + vec2(1, 1)), f.x), f.y); }
float lf_n(vec2 p) { return lf_vn(p) * 0.6 + lf_vn(p * 2.03 + 11.0) * 0.28 + lf_vn(p * 4.1 + 37.0) * 0.12; }
// 늘인 UV 위의 층들(u 옆 0~1, v 위 0 ~ 아래 1, t 초)
float lf_noise1(vec2 uv, float t) { return smoothstep(0.28, 0.72, lf_n(vec2(uv.x * 26.0, uv.y * 5.0 - t * 1.6))); }
float lf_noise2(vec2 uv, float t) { return smoothstep(0.3, 0.7, lf_n(vec2(uv.x * 14.0 + 5.0, uv.y * 2.4 - t * 1.0 + 3.0))); }
float lf_advect(vec2 uv, float t, float n2) { return smoothstep(0.25, 0.7, lf_n(vec2(uv.x * 22.0 + (n2 - 0.5) * 1.3, uv.y * 0.28 - t * 0.3 + (n2 - 0.5) * 0.12))); }
float lf_other(vec2 uv, float t, float n2) { return smoothstep(0.32, 0.66, lf_n(vec2(uv.x * 6.0 + 23.0 + (n2 - 0.5) * 0.6, uv.y * 0.18 - t * 0.2 + 9.0))); }
`;

const VERT = /* glsl */`
uniform float uTime, uDisp;
varying vec2 vUv; varying vec3 vN, vView;
${NOISE}
void main() {
  vUv = uv;
  vec3 p = position;
  float n2 = lf_noise2(uv, uTime), a = lf_advect(uv, uTime, n2);
  float lip = 1.0 - smoothstep(0.0, 0.16, uv.y);
  float d = (a - 0.45) * 0.16 + (lf_other(uv, uTime, n2) - 0.5) * 0.1 + lip * (lf_vn(vec2(uv.x * 9.0, uTime * 0.6)) - 0.3) * 0.22;
  p += normal * d * uDisp;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vN = normalize(normalMatrix * normal); vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
uniform float uTime, uStep;
uniform vec3 uDeep, uTeal, uSun;
varying vec2 vUv; varying vec3 vN, vView;
${NOISE}
vec3 gray(float g) { return mix(vec3(0.05, 0.09, 0.08), vec3(0.84, 1.0, 0.92), clamp(g, 0.0, 1.0)); }
void main() {
  vec2 uv = vUv; float t = uTime, s = uStep;
  float n1 = lf_noise1(uv, t), n2 = lf_noise2(uv, t);
  float adv = lf_advect(uv, t, n2), oth = lf_other(uv, t, n2);
  float rep = mix(adv * 0.35, adv * 0.6 + 0.4, oth) * mix(0.08, 1.0, oth);                       // 다른 무늬로 반복: 굵고 어두운 줄기가 겹침
  float mixed = clamp(rep * mix(0.45, 1.25, n1) + (n1 - 0.5) * 0.18, 0.0, 1.0);   // 잡음 1 과 섞기: 줄기에 끊긴 얼룩
  float grad = 1.0 - smoothstep(0.02, 0.3, uv.y);              // 꼭대기가 밝은 그라데이션
  float burnN = lf_n(vec2(uv.x * 16.0 + (n2 - 0.5) * 0.8, uv.y * 0.8 - t * 0.5));
  float burn = smoothstep(0.0, 0.08, 1.0 - (1.0 - grad) / max(burnN * 1.25, 0.02));   // 컬러 번: 고드름처럼 끊긴 흰 띠
  float added = clamp(mixed + burn, 0.0, 1.0);
  float mir = pow(abs(uv.x - 0.5) * 2.0, 2.6);                 // 거울 그라데이션: 양옆이 밝음
  float scr = 1.0 - (1.0 - added) * (1.0 - mir);
  float hi = clamp(scr + smoothstep(0.7, 1.0, uv.y) * 0.9 + smoothstep(0.75, 0.95, adv * n1) * 0.3, 0.0, 1.0);   // 아래가 희어지고 가는 밝은 줄
  vec3 col = mix(uDeep, uTeal, smoothstep(0.0, 0.5, hi)); col = mix(col, vec3(1.0), smoothstep(0.6, 0.92, hi));
  // 덮는 정도: 길게 늘어난 잡음을 가운데 가림막과 닷지로 섞음 → 가운데는 꽉 차고 양옆은 뜯김
  float opn = smoothstep(0.2, 0.8, lf_n(vec2(uv.x * 7.0 + 41.0, uv.y * 0.6 - t * 0.45))) * mix(0.55, 1.0, lf_n(vec2(uv.x * 10.0, uv.y * 2.4 - t * 0.9 + 7.0)));
  float center = 1.0 - smoothstep(0.5, 0.9, abs(uv.x - 0.5) * 2.0);
  float tear = lf_n(vec2(uv.x * 5.0 + 17.0, uv.y * 4.0 - t * 1.1)) * 0.7 + adv * 0.3;      // 줄기를 따라 들쭉날쭉
  float dodge = clamp(center / max(1.0 - opn * 0.55 - tear * 0.4, 0.03), 0.0, 1.0);
  float alpha = smoothstep(0.45, 0.62, dodge * (0.55 + 0.75 * tear));
  alpha = max(alpha * (0.35 + 0.65 * smoothstep(0.02, 0.1, uv.y + burn * 0.2)), burn * center);
  // 노멀: 밝기 값을 높이로 보고 기울기를 구해 반짝임
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  vec2 g2 = clamp(vec2(dFdx(hi), dFdy(hi)) / max(fwidth(uv.y) * 90.0, 1e-4), -1.2, 1.2);
  vec3 pn = normalize(n + vec3(-g2 * 0.5, 0.0));
  vec3 v = normalize(vView), h = normalize(normalize(uSun) + v);
  float spec = pow(max(dot(pn, h), 0.0), 26.0), lam = 0.72 + 0.28 * max(dot(pn, normalize(uSun)), 0.0);

  vec3 outc; float outa = 1.0;
  if (s < 0.5) { vec2 gl = abs(fract(uv * vec2(48.0, 64.0)) - 0.5); float line = step(0.4, max(gl.x, gl.y)); outc = mix(vec3(0.62, 0.52, 0.86), vec3(0.36, 0.26, 0.7), line); }
  else if (s < 1.5) { float ch = mod(floor(uv.x * 12.0) + floor(uv.y * 16.0), 2.0); outc = vec3(uv.x * 0.2 + (1.0 - uv.y) * 0.85, 0.35 + uv.x * 0.5, 0.05) * (0.9 + 0.1 * ch); }
  else if (s < 2.5) outc = gray(n1);
  else if (s < 3.5) outc = gray(n2);
  else if (s < 4.5) outc = gray(adv);
  else if (s < 5.5) outc = gray(rep);
  else if (s < 6.5) outc = gray(mixed);
  else if (s < 7.5) outc = gray(grad);
  else if (s < 8.5) outc = gray(burn);
  else if (s < 9.5) outc = gray(added);
  else if (s < 10.5) outc = gray(mir);
  else if (s < 11.5) outc = gray(scr);
  else if (s < 12.5) outc = gray(hi);
  else if (s < 13.5) outc = col;
  else if (s < 14.5) outc = gray(opn);
  else if (s < 15.5) outc = gray(alpha);
  else { outc = col; outa = alpha; if (s > 16.5) outc = col * lam + vec3(spec) * 0.3; }
  gl_FragColor = vec4(outc, outa);
  #include <colorspace_fragment>
}`;

const POOL_VERT = /* glsl */`
varying vec3 vP, vN, vView; varying float vSide;
attribute float side;
void main() { vP = position; vSide = side; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vView = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const POOL_FRAG = /* glsl */`
uniform float uTime; uniform vec3 uDeep, uTeal, uSun; uniform vec2 uHit;
varying vec3 vP, vN, vView; varying float vSide;
${NOISE}
void main() {
  vec2 d = vP.xz - uHit; float r = length(d), a = atan(d.y, d.x), t = uTime;
  // 떨어진 자리에서 바깥으로 퍼지는 무늬(폭포와 같은 방식: 잡음으로 밀어 늘인 줄기)
  float n2 = lf_n(vec2(a * 2.0 + 3.0, r * 2.2 - t * 0.5));
  float flow = lf_n(vec2(a * 7.0 + (n2 - 0.5) * 2.2, r * 1.6 - t * 0.6 + (n2 - 0.5) * 0.8));
  float cell = lf_n(vP.xz * 5.5 + vec2(n2, flow) * 1.4 + t * 0.1);
  float ridge = 1.0 - abs(flow * 0.55 + cell * 0.55 - 0.55) * 7.0;
  float w = smoothstep(0.1, 0.8, ridge) * (0.35 + 0.65 * n2);
  float near = exp(-r * 1.6);
  vec3 col = mix(uDeep, uTeal, 0.25 + 0.6 * cell);
  col = mix(col, vec3(1.0), clamp(w * 0.75 + near * 0.9, 0.0, 1.0));
  vec3 n = normalize(vN), v = normalize(vView), h = normalize(normalize(uSun) + v);
  float spec = pow(max(dot(normalize(n + vec3(flow - 0.5, 0.0, cell - 0.5) * 0.5), h), 0.0), 40.0);
  col = col * (0.8 + 0.2 * max(dot(n, normalize(uSun)), 0.0)) + spec * 0.5;
  if (vSide > 0.5) col = mix(uDeep * 0.75, uTeal * 0.9, smoothstep(-0.28, 0.0, vP.y)) * (0.75 + 0.35 * lf_n(vec2(a * 6.0, vP.y * 8.0)));   // 옆면(깊이)
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

// 휜 판: 위쪽이 뒤로 눕는 호(반지름 R) + 곧게 내려오는 면. v = 판을 따라 잰 길이(0 꼭대기 ~ 1 바닥)
function bentPlane(W, H, R, nx = 72, ny = 110) {
  const arc = R * Math.PI / 2, L = arc + (H - R), pos = [], nor = [], uvs = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, s = (j / ny) * L, x = (u - 0.5) * W;
    let y, z, ny_, nz;
    if (s < arc) { const th = s / R; z = -R + R * Math.sin(th); y = H - R + R * Math.cos(th); ny_ = Math.cos(th); nz = Math.sin(th); }
    else { z = 0; y = H - R - (s - arc); ny_ = 0; nz = 1; }
    pos.push(x, y, z); nor.push(0, ny_, nz); uvs.push(u, j / ny);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); return g;
}

// 일그러진 원판 + 깊이: 폭포가 떨어지는 자리(hit)를 가운데로 한 부채꼴 그물, 가장자리는 들쭉날쭉, 옆면을 내려 두께를 줌
function poolGeometry(hit, depth = 0.28, rings = 18, seg = 96) {
  const out = (th) => (1.25 + 0.85 * Math.max(0, Math.sin(th)) ** 1.2 + 0.45 * Math.abs(Math.cos(th))) * (1 + 0.1 * Math.sin(3 * th + 1.3) + 0.07 * Math.sin(5 * th + 0.4) + 0.05 * Math.sin(9 * th));
  const pos = [], nor = [], side = [], idx = [];
  for (let k = 0; k <= rings; k++) for (let i = 0; i <= seg; i++) {
    const th = (i / seg) * Math.PI * 2, r = (k / rings) ** 1.4 * out(th);
    pos.push(hit[0] + Math.cos(th) * r, 0, hit[1] + Math.sin(th) * r); nor.push(0, 1, 0); side.push(0);
  }
  for (let k = 0; k < rings; k++) for (let i = 0; i < seg; i++) { const a = k * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const base = pos.length / 3;
  for (let lvl = 0; lvl < 2; lvl++) for (let i = 0; i <= seg; i++) {
    const th = (i / seg) * Math.PI * 2, r = out(th) * (lvl ? 0.93 : 1);
    pos.push(hit[0] + Math.cos(th) * r, lvl ? -depth : 0, hit[1] + Math.sin(th) * r); nor.push(Math.cos(th), -0.2, Math.sin(th)); side.push(1);
  }
  for (let i = 0; i < seg; i++) { const a = base + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1)); g.setIndex(idx); return g;
}

// 뭉게뭉게한 흰 덩어리 그림(코드로 그림)
function puffTexture(lumps, seed) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < lumps; i++) {
    const px = 64 + (rnd() - 0.5) * 44, py = 64 + (rnd() - 0.5) * 30, r = 12 + rnd() * 16, g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(255,255,255,0.4)'); g.addColorStop(0.55, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const rnd01 = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

export function createLayerFall(o = {}) {
  const W = o.width ?? 1.5, H = o.height ?? 2.5, R = o.bend ?? 0.42;
  const deep = new THREE.Color(o.deep ?? '#1f8f86'), teal = new THREE.Color(o.teal ?? '#4fd0c2'), sun = new THREE.Vector3(0.5, 0.8, 0.6);
  const group = new THREE.Group();
  const U = { uTime: { value: 0 }, uStep: { value: STEPS.length - 1 }, uDisp: { value: 1 }, uDeep: { value: deep }, uTeal: { value: teal }, uSun: { value: sun } };
  const sheet = new THREE.Mesh(bentPlane(W, H, R), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
  sheet.renderOrder = 2; group.add(sheet);
  const hit = [0, 0.05];
  const pool = new THREE.Mesh(poolGeometry(hit), new THREE.ShaderMaterial({ vertexShader: POOL_VERT, fragmentShader: POOL_FRAG, uniforms: { uTime: U.uTime, uDeep: { value: deep.clone().multiplyScalar(0.8) }, uTeal: { value: teal }, uSun: U.uSun, uHit: { value: new THREE.Vector2(hit[0], hit[1]) } } }));
  pool.renderOrder = 1; group.add(pool);

  // 물보라(작은 물방울): 떨어진 자리에서 위·바깥으로 튀었다가 떨어짐
  const NS = 420, sp = new Float32Array(NS * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 32; { const x = dot.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
  const splashes = new THREE.Points(sg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: 0.075, transparent: true, depthWrite: false, opacity: 0.9, color: '#ffffff' }));
  splashes.renderOrder = 4; splashes.frustumCulled = false; group.add(splashes);
  // 거품 1(작고 진한 덩어리)·거품 2(크고 옅은 물안개)
  const mk = (n, tex, order) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: '#f4fdff' })); s.renderOrder = order; g.add(s); } group.add(g); return g; };
  const foam1 = mk(30, puffTexture(18, 7), 5), foam2 = mk(46, puffTexture(16, 91), 6);
  // 무지개: 폭포 뒤의 옅은 띠
  const rainbow = new THREE.Mesh(new THREE.RingGeometry(1.72, 1.9, 96, 1, 0, Math.PI), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vP; void main(){ float r = (length(vP) - 1.72) / 0.18; vec3 c = clamp(abs(mod((1.0 - r) * 4.6 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); float a = smoothstep(0.0, 0.25, r) * smoothstep(1.0, 0.75, r) * smoothstep(0.0, 0.5, vP.y); gl_FragColor = vec4(mix(vec3(1.0), c, 0.75), a * 0.28); }' }));
  rainbow.position.set(0, 0.25, -0.55); rainbow.renderOrder = 0; group.add(rainbow);

  let step = STEPS.length - 1;
  function setStep(n) {
    step = Math.max(0, Math.min(STEPS.length - 1, n)); U.uStep.value = Math.min(step, 17); U.uDisp.value = step >= 18 ? 1 : 0;
    sheet.material.transparent = step >= 16; sheet.material.depthWrite = step < 16; sheet.material.needsUpdate = true;
    pool.visible = step >= 19; rainbow.visible = step >= 23; foam2.visible = step === 22 || step >= 23 || step > 22; foam1.visible = step >= 21; splashes.visible = step >= 20;
    // 영상처럼: 물보라·거품 단계는 그것만 따로 보여 줌
    const solo = step >= 20 && step <= 22;
    sheet.visible = !solo; if (solo) { pool.visible = false; splashes.visible = step === 20; foam1.visible = step === 21; foam2.visible = step === 22; }
  }
  function update(t) {
    U.uTime.value = t;
    for (let i = 0; i < NS; i++) {
      const life = 0.7 + rnd01(i, 1) * 0.6, ph = (t / life + rnd01(i, 2)) % 1, tau = ph * life;
      const x0 = (rnd01(i, 3) - 0.5) * W * 1.05, ang = rnd01(i, 4) * Math.PI - Math.PI / 2, v = 0.5 + rnd01(i, 5) * 1.3, vy = 0.8 + rnd01(i, 6) * 1.6;
      sp[i * 3] = x0 + Math.sin(ang) * v * tau * 0.8; sp[i * 3 + 1] = Math.max(0.01, 0.03 + vy * tau - 3.2 * tau * tau); sp[i * 3 + 2] = hit[1] + 0.05 + Math.cos(ang) * v * tau * 0.7;
    }
    sg.attributes.position.needsUpdate = true;
    const puff = (g, k, life0, size0, rise, spread, a0) => g.children.forEach((s, i) => {
      const life = life0 * (0.8 + rnd01(i, k) * 0.5), ph = (t / life + rnd01(i, k + 1)) % 1, e = 1 - (1 - ph) * (1 - ph);
      const x0 = (rnd01(i, k + 2) - 0.5) * W * spread, z0 = hit[1] + 0.08 + rnd01(i, k + 3) * 0.45 * spread;
      s.position.set(x0 * (1 + e * 0.35), 0.1 + e * rise * (0.6 + rnd01(i, k + 4) * 0.7), z0 + e * 0.25);
      const sc = size0 * (0.6 + e * 0.9) * (0.75 + rnd01(i, k + 5) * 0.6); s.scale.set(sc * 1.25, sc, 1);
      s.material.opacity = Math.sin(Math.PI * Math.min(1, ph * 1.15)) * a0; s.material.rotation = rnd01(i, k + 6) * 6.28 + t * 0.15 * (rnd01(i, k + 7) - 0.5);
    });
    puff(foam1, 10, 1.6, 0.6, 0.3, 0.95, 0.8); puff(foam2, 30, 2.6, 1.35, 0.55, 1.7, 0.5);
  }
  setStep(step); update(0);
  return { group, sheet, pool, setStep, update, get step() { return step; }, size: { W, H } };
}
