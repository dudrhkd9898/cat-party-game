// 이정표(2026-12-23): 누가 지나가기 전에는 두 화살표가 2초마다 휘리릭 돌아 어느 쪽인지 알 수 없고, 누가 지나가면 제 방향에 딱 멈춘다.
// 모델 public/sign/sign.glb ← tools/sign/make_sign.py. 자세는 모두 "시각 → 모습" 함수라 언제 불러도 같은 그림이 나온다.
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';

const cl = (x) => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const SPIN = { every: 2, wind: 0.17, turn: 0.46, turns: 2.5 };   // 되풀이(초) · 뒤로 감기 · 도는 시간 · 바퀴 수(반 바퀴가 남아 돌 때마다 방향이 바뀜)
const BACK = 0.55;                                                    // 뒤로 감는 각도 = 지나쳤다가 돌아오는 각도(rad)
/** 돌기 한 번: s 초에 얼마나 돌았나(0 → total). 뒤로 살짝 감았다가 휙 돌고, 지나쳤다가 출렁이며 멈춤 */
function whirl(s, total, turn) {
  if (s <= 0) return 0;
  if (s < SPIN.wind) return -BACK * ss(0, 1, s / SPIN.wind);
  const u = (s - SPIN.wind) / turn; if (u < 1) return -BACK + (total + 2 * BACK) * (u < 0.35 ? u * u / 0.35 : 1 - (1 - u) ** 2 / 0.65);
  const k = s - SPIN.wind - turn; return total + BACK * Math.exp(-6.5 * k) * Math.cos(15 * k);
}

const VERT = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
// 만화의 도는 잔상: 화살 끝 뒤로 끝이 뾰족한 붓 줄이 남는다. 경계는 또렷하게(흐린 번짐 없음)
const FRAG = /* glsl */`
varying vec3 vP; uniform vec3 uC, uW; uniform float uA, uDir, uM, uRows, uH, uFill, uThin, uTall, uNose;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  float g = fract((atan(-vP.z, vP.x) - uA) * -uDir / 6.2831853);               // 0 = 화살 끝, 뒤로 갈수록 1
  float r = (uTall > 0.5 ? vP.y / uH : uFill > 0.5 ? length(vP.xz) / 0.74 : vP.y / uH * 0.5 + 0.5) * uRows, i = floor(r), y = abs(fract(r) - 0.5) * 2.0;
  float two = uFill > 0.5 ? fract(g * 2.0 + h1(i) * 0.25) : fract(g + h1(i + 3.0) * 0.8), len = mix(0.35, 0.98, h1(i + 9.0)) * uM;
  float line = step(y, uThin * (1.0 - two / max(len, 0.01)) * (uNose > 0.5 ? sqrt(min(1.0, two / (0.16 * max(len, 0.01)))) : 1.0));
  if (uFill > 0.5) { if (uM < 0.12 || g > uM * 1.25) discard; gl_FragColor = vec4(mix(uC, uW, line * 0.85), 1.0); }
  else { if (line < 0.5 || uM < 0.05) discard; gl_FragColor = vec4(uW, 1.0); }
  #include <colorspace_fragment>
}`;
/** 휘리릭 잔상 재질. c = 바탕색, w = 줄 색, dir = 도는 쪽(±1), rows = 줄 수, fill = 바탕까지 칠함(아니면 줄만), tall = 바닥이 0 이고 높이가 h 인 세운 모양(싸움구름의 도는 고양이), nose = 줄의 앞 끝도 둥글게 가늘어짐(붓 자국). uA = 지금 각도, uM = 빠르기(0~1) */
export const smearMat = (o) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(o.c || '#fff') }, uW: { value: new THREE.Color(o.w || '#fffdf4') }, uA: { value: 0 }, uDir: { value: o.dir }, uM: { value: 0 }, uRows: { value: o.rows }, uH: { value: o.h || 1 }, uFill: { value: o.fill ? 1 : 0 }, uThin: { value: o.thin || 0.7 }, uTall: { value: o.tall ? 1 : 0 }, uNose: { value: o.nose ? 1 : 0 } } });
// 화살표를 한 바퀴 돌렸을 때 훑는 모양(가운데 통통, 날개, 뾰족한 끝)
const SWEEP = new THREE.LatheGeometry([[0.06, -0.15], [0.23, -0.17], [0.27, -0.27], [0.36, -0.25], [0.7, -0.03], [0.735, 0], [0.7, 0.03], [0.36, 0.25], [0.27, 0.27], [0.23, 0.17], [0.06, 0.15]].map((p) => new THREE.Vector2(...p)), 56);

let once = null;
export const loadSign = (url = window.SIGN_GLB || './sign/sign.glb') => (once ||= loadGLB(url).then((g) => { const o = {}; for (const k of ['Base', 'Safe', 'Risk']) o[k] = g.scene.getObjectByName(k).geometry; return o; }).catch((e) => { once = null; throw e; }));

/** geo = loadSign() 결과, material = 점 색을 읽는 재질. 반환 {group, update(t), reveal(운과 안전 길이 'L'|'R', t), hide(t)} */
export function createSign(geo, material, { phase = 0 } = {}) {
  const group = new THREE.Group(), top = new THREE.Group(), mk = (g) => { const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m; };
  group.add(mk(geo.Base), top);
  const arms = [['Safe', 1.505, 1, 0, '#4fe0bb', '#e9fff6'], ['Risk', 0.915, -1, Math.PI, '#ff7a9b', '#fff0ee']].map(([k, y, dir, a0, c, w]) => {
    const pivot = new THREE.Group(), mesh = mk(geo[k]), sweep = new THREE.Mesh(SWEEP, smearMat({ c, w, dir, rows: 7, fill: true, thin: 0.62 })), wind = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.80, 0.5, 72, 1, true), smearMat({ dir, rows: 5, h: 0.25, thin: 0.3 }));
    sweep.castShadow = true; sweep.frustumCulled = wind.frustumCulled = false; pivot.position.y = y; pivot.add(mesh, sweep, wind); top.add(pivot); return { mesh, sweep, wind, dir, a0 };
  });
  // 멈추는 순간 튀는 작은 솜뭉치
  const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshBasicMaterial({ color: '#fffaf0' }), 10), M = new THREE.Matrix4(); puffs.frustumCulled = false; group.add(puffs);
  let shown = null;
  const loop = (arm, t) => { t += phase; const n = Math.floor(t / SPIN.every), total = SPIN.turns * 2 * Math.PI, start = SPIN.every - SPIN.wind - SPIN.turn, one = (k) => whirl(t - k * SPIN.every - start, total, SPIN.turn); return arm.a0 + arm.dir * ((n - 1) * total + one(n - 1) + one(n)); };
  const angle = (arm, t, i) => {
    if (!shown || t < shown.t) return loop(arm, t);
    const from = shown.from[i], goal = (shown.side === 'L') === (i === 0) ? Math.PI : 0, rest = (((goal - from) * arm.dir) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    return from + arm.dir * whirl(t - shown.t, 8 * Math.PI + rest, 0.95);
  };
  function update(t) {
    let sway = 0;
    arms.forEach((arm, i) => {
      const a = angle(arm, t, i), v = (angle(arm, t + 0.004, i) - angle(arm, t - 0.004, i)) / 0.008, m = ss(9, 26, Math.abs(v));
      arm.mesh.rotation.y = a; const q = Math.min(0.12, Math.abs(v) * 0.006); arm.mesh.scale.set(1 + q, 1 - q, 1 + q); arm.mesh.visible = m < 0.75;
      for (const s of [arm.sweep, arm.wind]) { s.visible = m > 0.05; const u = s.material.uniforms; u.uA.value = a; u.uM.value = m; }
      sway += Math.sin(a) * Math.min(1, Math.abs(v) / 20) * 0.02;
    });
    top.rotation.z = sway;
    const s = shown ? t - shown.t - SPIN.wind - 0.95 : -1; puffs.visible = s > 0 && s < 0.5;
    if (puffs.visible) { const u = s / 0.5, e = 1 - (1 - u) ** 3; for (let k = 0; k < 10; k++) { const a = k * 2.4, up = k % 2 ? 1.505 : 0.915, sd = k % 4 < 2 ? 1 : -1, x = sd * (0.62 + 0.42 * e * (0.6 + 0.4 * Math.sin(a * 3))), r = 0.06 * (1 - u) * (0.7 + 0.5 * Math.abs(Math.sin(a))); M.makeScale(r, r, r).setPosition(x, up + Math.sin(a) * (0.12 + 0.34 * e), 0.12 + 0.2 * e * Math.cos(a)); puffs.setMatrixAt(k, M); } puffs.instanceMatrix.needsUpdate = true; }
  }
  return { group, update, reveal: (side, t) => { shown = { side, t, from: arms.map((a, i) => angle(a, t, i)) }; }, hide: () => { shown = null; }, get shown() { return shown?.side ?? null; } };
}
