// 손맛(2026-12-25, 사용자 영상 '돌진이 빠르게 느껴지게 하는 다섯 단계'): 뒤로 젖혔다가 → 길게 늘어나며 튀어나가고 → 속도선이 양옆을 스치고 → 떠난 자리에 먼지와 잔돌. 잔상은 넣지 않음(사용자).
// 맞는 순간(같은 날, 망치·때리기·물풍선): 세 단계 HIT 로 게임끼리 같은 세기. 모두 아주 잠깐 멈춤(createStop) → 맞은 고양이가 납작 → 튕기며 제 모양(Squash) + 화면 흔들림 + 진동.
// 고양이는 half/doll.js 가 저절로 씀(doll.dash(…) 돌진, doll.hit(…) 맞음, 뛰어오르기·착지·널브러짐은 부르지 않아도 됨). 보이는 것만 바꾸고 규칙의 자리와 시간은 그대로.
// 장면마다의 먼지 색 = juiceLook(scene, {dust, line, dim 어두운 장면, off 알갱이 없이 몸만, steps: false 달릴 때 발밑 먼지 없음})
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
const DEF = { dust: '#fff4df', stone: '#b98f62', line: '#fffdf6', line2: '#7a4f42', dim: 1, off: false, steps: true }, SET = new WeakMap(), FX = new WeakMap();
export const juiceLook = (scene, o) => { SET.set(scene, { ...lookOf(scene), ...o }); };
export const lookOf = (scene) => SET.get(scene) || DEF;
export const rootOf = (o) => { while (o.parent) o = o.parent; return o; };
export const fxOf = (scene) => { let f = FX.get(scene); if (!f) FX.set(scene, f = new Fx(scene)); return f; };
const MAX = 200, GEO = new THREE.IcosahedronGeometry(1, 2);

/** 맞는 세기 세 단계: stop 모두 멈추는 초, shake 화면 흔들림(1 = 화면 높이의 1.2%), buzz 맞은 휴대폰의 진동 ms, k 찌그러지는 정도 */
export const HIT = { weak: { stop: 0.035, shake: 0.5, buzz: 40, k: 0.5 }, mid: { stop: 0.07, shake: 1, buzz: 90, k: 0.85 }, strong: { stop: 0.12, shake: 2, buzz: 200, k: 1.2 } };
/** 맞는 순간 규칙의 시계만 잠깐 세움. take(dt) = 이번에 규칙을 굴릴 초. 여러 번 겹쳐도 더하지 않고 가장 긴 것만, 막 멈췄다 풀렸으면 더 센 것만 다시 멈춤(여러 마리가 잇달아 맞아도 끊겨 보이지 않게) */
export function createStop() { let left = 0, was = 0, now = 0, end = -9; return { hit(s) { if (left > 0) { left = was = Math.max(left, s); return; } if (now - end < 0.2 && s <= was) return; left = was = s; }, take(dt) { now += dt; const h = Math.min(left, dt); left -= h; if (h > 0 && left < 1e-6) { left = 0; end = now; } return dt - h; }, get on() { return left > 0; } }; }

/** 알갱이 하나의 재질: 위가 밝고 아래가 살짝 어두운 납작한 색 + 투명도 */
const mat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uDim: { value: 1 } },
  vertexShader: 'attribute vec4 aCol; varying vec4 vC; varying float vL; void main(){ vC = aCol; mat4 m = modelMatrix * instanceMatrix; vec3 n = normalize(mat3(m) * (normal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)))); vL = n.y; gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0); }',
  fragmentShader: 'uniform float uDim; varying vec4 vC; varying float vL; void main(){ gl_FragColor = vec4(vC.rgb * mix(0.80, 1.04, smoothstep(-0.7, 0.7, vL)) * uDim, vC.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
});

class Fx {
  constructor(scene) {
    this.scene = scene; this.L = []; this.g = new THREE.Group(); this.g.name = 'Juice'; this.g.matrixAutoUpdate = false; const geo = GEO.clone(), m = this.m = new THREE.InstancedMesh(geo, mat(), MAX); m.frustumCulled = false; m.count = 0; m.renderOrder = 8; m.matrixAutoUpdate = false;
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); geo.setAttribute('aCol', this.col); this.g.add(m); scene.add(this.g); this.last = null; this.o = new THREE.Object3D(); this.c = new THREE.Color();
  }
  get look() { return lookOf(this.scene); }
  put(p) { if (this.look.off) return; if (this.L.length >= MAX) this.L.shift(); this.L.push({ t: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, grow: 0, a: 1, sx: p.s, sy: p.s, sz: p.s, q: null, ...p }); }
  /** 뭉게 먼지 n 개. dir = 밀려나는 쪽(세계), H = 고양이 키 */
  puff(at, n, H, { dir = null, k = 1, c = this.look.dust, up = 0.25 } = {}) { for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * 6.283, r = dir ? 0.35 : 1, q = H * rnd(0.5, 1.1) * k; this.put({ x: at.x + Math.cos(a) * H * 0.1, y: at.y + H * 0.05, z: at.z + Math.sin(a) * H * 0.1, vx: Math.cos(a) * q * r + (dir ? dir.x * q : 0), vz: Math.sin(a) * q * r + (dir ? dir.z * q : 0), vy: H * up * rnd(0.6, 1.6), drag: 4.2, s: H * rnd(0.09, 0.19) * (0.6 + 0.4 * k), grow: 0.9, d: rnd(0.4, 0.8), a: 0.9, c }); } }
  /** 튀는 잔돌 */
  stones(at, n, H, { dir = null, c = this.look.stone, k = 1 } = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = H * rnd(0.6, 1.6) * k; this.put({ x: at.x, y: at.y + H * 0.06, z: at.z, vx: Math.cos(a) * q * 0.5 + (dir ? dir.x * q : 0), vz: Math.sin(a) * q * 0.5 + (dir ? dir.z * q : 0), vy: H * rnd(1.6, 3.2) * k, g: H * 11, floor: at.y + H * 0.02, drag: 0.8, s: H * rnd(0.018, 0.034), d: rnd(0.5, 0.85), c }); } }
  /** 속도선 하나: at 을 가운데로 dir 방향, len 길이 */
  line(at, dir, len, H, { c = this.look.line, d = 0.28, a = 0.9, w = 0.013, v = 0 } = {}) { this.put({ x: at.x, y: at.y, z: at.z, vx: dir.x * v, vy: dir.y * v, vz: dir.z * v, s: 1, sx: len / 2, sy: H * w, sz: H * w, q: new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir), thin: true, d, a, c }); }
  /** 부딪힌 자리: 사방으로 뻗는 빛줄기 + 뭉게 먼지 */
  impact(at, H, k = 1, c = '#fff2b0') { const n = 7 + Math.round(3 * k); for (let i = 0; i < n; i++) { const a = (i + rnd(-0.2, 0.2)) / n * 6.283, e = rnd(-0.2, 0.75), d = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), L = H * rnd(0.3, 0.55) * k; this.line(at.clone().addScaledVector(d, H * 0.22 + L * 0.5), d, L, H, { c: i % 2 ? c : '#ffffff', d: rnd(0.14, 0.24), w: 0.03 * (0.7 + 0.3 * k), v: H * 2.6, a: 1 }); } this.dot(at, H * 0.2 * k, '#ffffff', 0.12, 0.85); }
  /** 잠깐 번쩍이는 동그라미 */
  dot(at, s, c, d = 0.26, a = 0.4) { this.put({ x: at.x, y: at.y, z: at.z, s, grow: -0.55, d, a, c }); }
  /** 땅에서 퍼지는 물방울·꽃가루처럼 둥근 알갱이 */
  pop(at, n, H, { c = '#ffffff', k = 1, d = 0.5, s = 0.03, up = 2.2, g = 9 } = {}) { for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * 6.283, q = H * rnd(0.7, 1.7) * k; this.put({ x: at.x, y: at.y, z: at.z, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: H * up * rnd(0.5, 1.3) * k, g: H * g, drag: 1, s: H * s * rnd(0.7, 1.5), d: d * rnd(0.7, 1.3), a: 0.95, c: Array.isArray(c) ? c[i % c.length] : c }); } }
  /** 시간만큼 움직임. 고양이가 여럿이라 한 화면에 여러 번 불려도 한 번만 */
  tick(now) {
    if (this.last === now) return; const dt = this.last == null ? 0 : clamp(now - this.last, 0, 0.1); this.last = now; if (now < this.at0) { this.L.length = 0; } this.at0 = now; const { o, c, L } = this, M = this.m; M.material.uniforms.uDim.value = this.look.dim; let n = 0;
    for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) >= L[i].d) L.splice(i, 1);
    for (const p of L) {
      p.vy -= p.g * dt; const f = Math.exp(-p.drag * dt); p.vx *= f; p.vz *= f; if (p.drag) p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.floor != null && p.y < p.floor && p.vy < 0) { p.y = p.floor; p.vy *= -0.35; }
      const u = p.t / p.d, k = p.thin ? 1 : Math.min(1, 0.35 + u * 7) * (1 + p.grow * u) * (p.grow > 0 ? 1 : 1), fade = p.thin ? 1 - u * u : 1 - u ** 1.6; o.position.set(p.x, p.y, p.z); if (p.q) o.quaternion.copy(p.q); else o.quaternion.identity();
      if (p.thin) o.scale.set(p.sx * Math.min(1, 0.4 + u * 5), p.sy * fade, p.sz * fade); else o.scale.set(p.sx * k, p.sy * k, p.sz * k); o.updateMatrix(); M.setMatrixAt(n, o.matrix); c.set(p.c); this.col.setXYZW(n, c.r, c.g, c.b, p.a * fade); n++;
    }
    M.count = n; M.instanceMatrix.needsUpdate = this.col.needsUpdate = true;
  }
}

// ───────── 고양이 몸 ─────────
const X = new THREE.Matrix4(), T = new THREE.Matrix4(), Mi = new THREE.Matrix4(), ax = V(), ease = (u) => 1 - (1 - clamp(u)) ** 3;
/** 돌진하는 몸 하나의 상태. air = 위아래로도 날아가는 방향(말판에서 칸 사이를 뛸 때). H 키(세계), body = {wp 발밑 자리, fwd 보는 쪽} */
export class Dash {
  constructor(o) { Object.assign(this, { k: 1, wind: 0.07, dir: null, dust: true, lines: true, back: 0.3, t: 0, m: 0, go: false }, o); }
  /** 한 장. 반환 = 끝났나 */
  step(dt, fx, b, H) {
    this.t += dt; const { wp } = b; this.at ??= wp.clone(); if (wp.distanceTo(this.at) > H * 9) return true; const d = (this.d ??= (this.dir ? (this.air ? this.dir.clone() : this.dir.clone().setY(0)) : b.fwd.clone()).normalize());
    if (this.t >= this.wind && !this.go) {
      this.go = true; const mv = wp.clone().sub(this.at).setY(0); if (!this.dir && mv.length() > H * 0.05) d.copy(mv.normalize()); const back = d.clone().negate();
      if (this.dust) { fx.puff(this.at, 5 + Math.round(2 * this.k), H, { dir: back, k: this.k }); fx.stones(this.at, 4, H, { dir: back, k: this.k }); }
    }
    if (!this.go) return false; const u = this.t - this.wind;
    while (this.lines && this.m < 8 && u >= this.m * 0.019) { const s = this.m++ % 2 ? 1 : -1, p = b.shown.clone().addScaledVector(ax.set(-d.z, 0, d.x), s * H * rnd(0.34, 0.78)).addScaledVector(d, H * rnd(-0.35, 0.15)); p.y += H * rnd(0.12, 0.95); fx.line(p, d, H * rnd(0.55, 1.15) * this.k, H, this.m % 3 === 0 ? { c: fx.look.line2, a: 0.6, w: 0.011 } : { w: 0.016 }); }
    return u > 0.42;
  }
  /** 몸의 모양을 바꾸는 행렬(세계): 젖히며 움츠림 → 길게 늘어남 → 제 모양 */
  matrix(b, H) {
    const d = this.d; if (!d) return null; const u = this.t - this.wind, w = clamp(this.t / Math.max(this.wind, 1e-3)), k = this.k; let a, lean, lag;
    if (u < 0) { a = 1 - 0.2 * k * ease(w); lean = -this.back * k * ease(w); lag = 1; } else { const q = clamp(u / 0.2); a = 1 + 0.8 * k * (1 - q) ** 2 * clamp(u / 0.012 + 0.35) - 0.1 * k * Math.sin(clamp((u - 0.2) / 0.16) * Math.PI); lean = 0.2 * k * (1 - clamp(u / 0.24)); lag = 1 - ease(u / 0.1); }
    b.shown.copy(b.wp).lerp(this.at, this.at.distanceTo(b.wp) < H * 2.5 ? lag : 0); return shape(b, d, a, lean);
  }
}
/** 맞은 몸: dir 쪽으로 납작해진 채 hold 초 버티다가 튕기며 제 모양. down = 위에서 눌림 */
export class Squash {
  constructor({ dir = null, k = 1, hold = 0.05, down = false } = {}) { Object.assign(this, { dir: down ? UP.clone() : dir, k: Math.min(1.3, k), hold, t: 0 }); }
  step(dt) { this.t += dt; return this.t > this.hold + 0.5; }
  matrix(b) { const d = (this.dir ??= b.fwd.clone().negate()), u = this.t - this.hold; b.shown.copy(b.wp); return shape(b, d, 1 - 0.46 * this.k * (u < 0 ? 1 : Math.exp(-7.5 * u) * Math.cos(u * 21)), 0, 0.38); }
}
/** d 방향으로 a 배 늘이고(부피는 그대로) lean 만큼 기울여 shown 자리에 놓음 */
function shape(b, d, a, lean, w = 0.5) {
  const c = a ** -w, e = a - c; X.set(c + e * d.x * d.x, e * d.x * d.y, e * d.x * d.z, 0, e * d.y * d.x, c + e * d.y * d.y, e * d.y * d.z, 0, e * d.z * d.x, e * d.z * d.y, c + e * d.z * d.z, 0, 0, 0, 0, 1);
  if (lean) X.premultiply(T.makeRotationAxis(ax.crossVectors(UP, d).normalize(), lean)); X.multiply(T.makeTranslation(-b.wp.x, -b.wp.y, -b.wp.z)); return X.premultiply(T.makeTranslation(b.shown.x, b.shown.y, b.shown.z));
}
/** 세계에서 X 만큼 바꾸는 일을 묶음 안의 행렬에 적용 */
export function bend(inner, world, x) { Mi.copy(world).invert().multiply(x).multiply(world); inner.premultiply(Mi); }
