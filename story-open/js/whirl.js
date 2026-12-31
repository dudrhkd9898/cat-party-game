// 휘리릭 돌며 갈아입기: 냥봉섬 이정표(팻말)가 도는 것과 같은 움직임(뒤로 살짝 감았다가 → 휙 → 지나쳤다가 출렁)과 붓 줄 잔상
import * as THREE from 'three';
import { G } from './stage.js';
import { puff } from './mill.js';
import { sfx } from './sound.js';
const cl = (x) => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, WIND = .15, TURN = .56, BACK = .5, TOTAL = Math.PI * 6;
/** 돌기 한 번: s 초에 얼마나 돌았나 */
function spin(s) { if (s <= 0) return 0; if (s < WIND) return -BACK * ss(0, 1, s / WIND); const u = (s - WIND) / TURN; if (u < 1) return -BACK + (TOTAL + 2 * BACK) * (u < .35 ? u * u / .35 : 1 - (1 - u) ** 2 / .65); const k = s - WIND - TURN; return TOTAL + BACK * Math.exp(-6.5 * k) * Math.cos(15 * k); }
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
const smearMat = (o) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(o.c || '#fff') }, uW: { value: new THREE.Color(o.w || '#fffdf4') }, uA: { value: 0 }, uDir: { value: o.dir }, uM: { value: 0 }, uRows: { value: o.rows }, uH: { value: o.h || 1 }, uFill: { value: o.fill ? 1 : 0 }, uThin: { value: o.thin || 0.7 }, uTall: { value: o.tall ? 1 : 0 }, uNose: { value: o.nose ? 1 : 0 } } });

const COAT = { orange: '#f2a24a', calico: '#f4e6d2', hood: '#4a4550', fold_gray: '#8f99a8', fold_cream: '#f0d3a4', fold_white: '#f7f2ea', sand: '#dcb27c', tux: '#4a4a55', manul: '#b3a58d' };
/** 고양이가 돌면서 훑는 모양(키 .5) */
const SHAPE = new THREE.LatheGeometry(new THREE.SplineCurve([[.001, 0], [.11, .004], [.150, .06], [.152, .14], [.128, .22], [.104, .275], [.118, .32], [.128, .38], [.118, .44], [.085, .482], [.001, .500]].map((p) => new THREE.Vector2(...p))).getPoints(48), 44), WINDS = new THREE.CylinderGeometry(.235, .205, .34, 56, 1, true).translate(0, .24, 0);
/** cat 을 제자리에서 휘리릭 돌림. swap 은 가장 빨리 돌아 모습이 안 보일 때 한 번 부름(옷을 바꿈). 도는 중에 또 부르면 옷만 바꾸고 새로 돎 */
export function whirl(cat, swap) {
  cat.whirling?.(); const f0 = cat.want ?? cat.face, t0 = G.t, body = cat.d.object, S0 = body.scale.x, mk = (g, o) => { const m = new THREE.Mesh(g, smearMat(o)); m.frustumCulled = false; m.visible = false; cat.g.add(m); return m; }, a = mk(SHAPE, { c: COAT[cat.kind] || '#f4e6d2', w: '#fffdf4', dir: 1, rows: 8, h: .5, fill: true, thin: .56, tall: true }), b = mk(WINDS, { dir: 1, rows: 5, h: .47, thin: .26, tall: true, nose: true, w: '#fffdf4' }), keep = cat.want; let done = false, on = true; cat.want = null; sfx('swish');
  const put = () => { if (!done) { done = true; swap?.(); } }, fit = (v) => { for (const s in cat.fit || {}) if (cat.fit[s]) cat.fit[s].visible = v; }, end = () => { if (!on) return; on = false; put(); G.every.splice(G.every.indexOf(tick), 1); cat.g.remove(a, b); a.material.dispose(); b.material.dispose(); body.visible = true; body.scale.setScalar(S0); fit(true); cat.face = f0; cat.want = keep; cat.whirling = null; };
  const tick = () => { const s = G.t - t0, q = spin(s), v = (spin(s + .004) - spin(s - .004)) / .008, m = ss(9, 26, Math.abs(v)), k = Math.min(.10, Math.abs(v) * .005); cat.face = f0 + q; if (s > WIND + TURN * .42) put(); body.scale.set(S0 * (1 + k), S0 * (1 - k), S0 * (1 + k)); body.visible = m < .75; fit(m < .75); for (const o of [a, b]) { o.visible = m > .05; o.rotation.y = -cat.face; const u = o.material.uniforms; u.uA.value = cat.face; u.uM.value = m; } if (!tick.p && s > WIND + TURN) { tick.p = true; puff(cat.x, cat.y, .05, 7, .7, '#fffaf0'); sfx('land'); cat.feel?.('joy', 1.6, true); } if (s > WIND + TURN + .62) end(); };
  cat.whirling = end; G.every.push(tick); return end;
}
