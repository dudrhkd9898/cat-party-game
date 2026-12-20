// 배 뒤 거품 자국 (2026-12-21, 사용자가 보낸 영상의 방식을 우리 코드로)
// - 배가 지나간 자리를 따라가는 띠 하나. 배 꽁무니에서 좁게 시작해 V 자로 넓어짐(한쪽 16° 안팎, 길이 = 배 길이 4~5배)
// - 양쪽 끝에 굵고 부드러운 흰 선 + 그 바깥에 옅은 물결 선 한두 줄
// - 안쪽 = 세포 무늬(보로노이)의 경계선만 가는 선으로. 뒤로 갈수록 세포가 커지고 선이 가늘어지다 끊김
// - 무늬는 '배에서 떨어진 거리'로 그리므로 배에 붙어 따라옴. 배가 멈추면 새 자리가 안 생겨 띠가 물 위에 그대로 남고, 띠 전체가 한꺼번에 옅어짐
// - 꽁무니에 흰 물방울 몇 개
//
// 쓰는 법: const wake = createWake({ y }); scene.add(wake.mesh); 매 그림마다 wake.update(dt, x, z, 앞 방향 각도)
import * as THREE from 'three';

const VERT = /* glsl */ `
attribute vec2 aWake;   // x = 배 꽁무니에서 떨어진 거리(m), y = 가로(-1.35 ~ 1.35, ±1 = 띠 가장자리)
attribute float aHalf;  // 그 자리 띠 반폭(m)
varying vec2 vWake; varying float vHalf;
void main() { vWake = aWake; vHalf = aHalf; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const FRAG = /* glsl */ `
uniform float uLen, uFade, uTime, uCell0, uCellK;
uniform vec3 uColor;
varying vec2 vWake; varying float vHalf;
vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
// 보로노이 경계까지 거리(F2 - F1 이 아니라 진짜 경계선 거리)
float vorEdge(vec2 x) {
  vec2 n = floor(x), f = fract(x), mg, mr; float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), o = 0.15 + 0.7 * hash2(n + g), r = g + o - f; float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  md = 8.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 g = mg + vec2(float(i), float(j)), o = 0.15 + 0.7 * hash2(n + g), r = g + o - f;
    if (dot(mr - r, mr - r) > 1e-5) md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
  }
  return md;
}
void main() {
  float d = vWake.x, s = vWake.y, as = abs(s), k = clamp(d / uLen, 0.0, 1.0);
  float tail = 1.0 - smoothstep(0.55, 1.0, k);              // 끝으로 갈수록 옅게
  float head = smoothstep(0.0, 0.06, d);                     // 꽁무니 바로 뒤는 부드럽게 시작
  // ① 가장자리 흰 선(굵고 부드러움) — 바깥 가장자리 쪽이 진함
  float rim = smoothstep(0.62, 0.9, as) * (1.0 - smoothstep(0.95, 1.06, as));
  rim *= mix(1.0, 0.55, k);
  // ② 바깥 옅은 물결 선 한두 줄
  float rip = (1.0 - smoothstep(0.0, 0.035, abs(as - 1.17))) * 0.45 * smoothstep(0.08, 0.3, k) + (1.0 - smoothstep(0.0, 0.03, abs(as - 1.3))) * 0.22 * smoothstep(0.25, 0.5, k);
  // ③ 안쪽 세포 무늬 경계선: 세포 크기 c(d) = uCell0 + uCellK·d. 가로 = 실제 m / c, 세로 = ∫ dd / c → 세포가 어디서나 둥글게 커짐
  float c = uCell0 + uCellK * d;
  vec2 p = vec2(s * vHalf / c, log(c) / uCellK);
  float e = vorEdge(p);
  float w = mix(0.045, 0.025, k);                             // 선 굵기(세포 크기에 대한 비율): 뒤로 갈수록 가늘게
  float aa = fwidth(e) * 1.2 + 1e-4;
  float mesh = 1.0 - smoothstep(w, w + aa, e);
  float breakUp = smoothstep(0.25 + 0.55 * k, 0.4 + 0.55 * k, fract(sin(dot(floor(p * 2.0), vec2(12.9898, 78.233))) * 43758.5453) + 0.3);
  mesh *= mix(1.0, breakUp, smoothstep(0.2, 0.7, k)) * (1.0 - smoothstep(0.85, 1.0, as)) * mix(0.6, 0.35, k);
  // ④ 꽁무니 흰 물방울
  vec2 q = vec2(s * vHalf, d) * 22.0; vec2 qi = floor(q), qf = fract(q) - 0.5;
  vec2 hh = hash2(qi + floor(uTime * 6.0));
  float drop = (1.0 - smoothstep(0.12, 0.2, length(qf - (hh - 0.5) * 0.5))) * step(0.82, hh.x) * (1.0 - smoothstep(0.08, 0.3, d));
  float a = max(max(rim, mesh), max(rip, drop)) * tail * head * uFade;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor, a);
  #include <colorspace_fragment>
}
`;

export function createWake(o = {}) {
  const P = { y: 0.006, length: 3.6, w0: 0.11, spread: Math.tan(16 * Math.PI / 180), spacing: 0.04, cell0: 0.055, cellK: 0.07,
    stern: 0.38, cols: 9, minSpeed: 0.12, fadeIn: 3, fadeOut: 0.9, color: '#f4fbff', ...o };
  const maxN = Math.ceil(P.length / P.spacing) + 4, cols = P.cols;
  const nv = maxN * cols;
  const pos = new Float32Array(nv * 3), wk = new Float32Array(nv * 2), hf = new Float32Array(nv);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aWake', new THREE.BufferAttribute(wk, 2).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aHalf', new THREE.BufferAttribute(hf, 1).setUsage(THREE.DynamicDrawUsage));
  const idx = [];
  for (let i = 0; i < maxN - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = i * cols + j, b = a + 1, c = a + cols, dd = c + 1; idx.push(a, c, b, b, c, dd); }
  geo.setIndex(idx); geo.setDrawRange(0, 0);
  const U = { uLen: { value: P.length }, uFade: { value: 0 }, uTime: { value: 0 }, uCell0: { value: P.cell0 }, uCellK: { value: P.cellK },
    uColor: { value: new THREE.Color(P.color) } };
  const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.userData.noLine = true;

  const pts = [];          // 꽁무니가 지나간 자리(새 것이 앞)
  let speed = 0, last = null, fade = 0;
  const S = [-1.35, -1.17, -1, -0.8, 0, 0.8, 1, 1.17, 1.35];
  function update(dt, x, z, h) {
    U.uTime.value += dt;
    const sx = x + Math.sin(h) * P.stern, sz = z + Math.cos(h) * P.stern;   // 앞 = (-sin h, -cos h) 이므로 꽁무니는 반대쪽
    if (last) { const v = Math.hypot(sx - last[0], sz - last[1]) / Math.max(dt, 1e-4); speed += (v - speed) * Math.min(1, dt * 6); }
    last = [sx, sz];
    const moving = speed > P.minSpeed;
    fade = moving ? Math.min(1, fade + dt * P.fadeIn) : Math.max(0, fade - dt * P.fadeOut);
    U.uFade.value = fade * Math.min(1, 0.45 + speed * 0.9);
    // 움직일 때만 새 자리를 더함 → 멈추면 띠가 물 위에 그대로 남음
    if (moving) {
      if (!pts.length || Math.hypot(pts[0][0] - sx, pts[0][1] - sz) >= P.spacing) pts.unshift([sx, sz]);
      else pts[0] = [sx, sz];
    }
    // 띠 만들기: 꽁무니 쪽 첫 점부터 거리를 재며 반폭을 넓힘
    let n = 0, d = 0;
    for (let i = 0; i < pts.length && n < maxN; i++) {
      if (i) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (d > P.length) { pts.length = i + 1; break; }
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const half = P.w0 + d * P.spread;
      for (let j = 0; j < cols; j++) {
        const k = n * cols + j, s = S[j];
        pos[k * 3] = pts[i][0] - tz * s * half; pos[k * 3 + 1] = P.y; pos[k * 3 + 2] = pts[i][1] + tx * s * half;
        wk[k * 2] = d; wk[k * 2 + 1] = s; hf[k] = half;
      }
      n++;
    }
    geo.setDrawRange(0, n > 1 ? (n - 1) * (cols - 1) * 6 : 0);
    geo.attributes.position.needsUpdate = geo.attributes.aWake.needsUpdate = geo.attributes.aHalf.needsUpdate = true;
  }
  return { mesh, update, uniforms: U, get speed() { return speed; }, reset() { pts.length = 0; last = null; fade = 0; speed = 0; } };
}
