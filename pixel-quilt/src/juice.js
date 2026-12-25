// 손맛(2026-12-25, 사용자 영상 '돌진이 빠르게 느껴지게 하는 다섯 단계'): 뒤로 젖혔다가 → 길게 늘어나며 튀어나가고 → 잔상이 뒤에 남고 → 속도선이 양옆을 스치고 → 떠난 자리에 먼지와 잔돌.
// 영상에서 잰 값: 늘어남 1.7배에서 0.2초 만에 제 모양, 잔상 다섯 장이 40%에서 0.3초 동안 사라짐, 속도선 0.3초, 먼지 0.8초.
// 고양이는 half/doll.js 가 저절로 씀(doll.dash(…) 돌진, doll.hit(…) 맞음, 뛰어오르기·착지·널브러짐은 부르지 않아도 됨). 보이는 것만 바꾸고 규칙의 자리와 시간은 그대로.
// 날아가는 물건: fxOf(scene).dot(자리, 크기, 색) 을 그릴 때마다 부르면 동그란 잔상이 남음. 장면마다의 먼지 색 = juiceLook(scene, {dust, line, dim 어두운 장면, off 알갱이 없이 몸만, steps: false 달릴 때 발밑 먼지 없음})
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
const DEF = { dust: '#fff4df', stone: '#b98f62', line: '#fffdf6', line2: '#7a4f42', dim: 1, off: false, steps: true }, SET = new WeakMap(), FX = new WeakMap();
export const juiceLook = (scene, o) => { SET.set(scene, { ...lookOf(scene), ...o }); };
export const lookOf = (scene) => SET.get(scene) || DEF;
export const rootOf = (o) => { while (o.parent) o = o.parent; return o; };
export const fxOf = (scene) => { let f = FX.get(scene); if (!f) FX.set(scene, f = new Fx(scene)); return f; };
const MAX = 200, GHOSTS = 14, GEO = new THREE.IcosahedronGeometry(1, 2);

/** 알갱이 하나의 재질: 위가 밝고 아래가 살짝 어두운 납작한 색 + 투명도 */
const mat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uDim: { value: 1 } },
  vertexShader: 'attribute vec4 aCol; varying vec4 vC; varying float vL; void main(){ vC = aCol; mat4 m = modelMatrix * instanceMatrix; vec3 n = normalize(mat3(m) * (normal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)))); vL = n.y; gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0); }',
  fragmentShader: 'uniform float uDim; varying vec4 vC; varying float vL; void main(){ gl_FragColor = vec4(vC.rgb * mix(0.80, 1.04, smoothstep(-0.7, 0.7, vL)) * uDim, vC.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
});

class Fx {
  constructor(scene) {
    this.scene = scene; this.L = []; this.g = new THREE.Group(); this.g.name = 'Juice'; this.g.matrixAutoUpdate = false; const geo = GEO.clone(), m = this.m = new THREE.InstancedMesh(geo, mat(), MAX); m.frustumCulled = false; m.count = 0; m.renderOrder = 8; m.matrixAutoUpdate = false;
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); geo.setAttribute('aCol', this.col); this.g.add(m); scene.add(this.g); this.last = null; this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.ghosts = [];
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
  /** 날아가는 물건의 동그란 잔상 */
  dot(at, s, c, d = 0.26, a = 0.4) { this.put({ x: at.x, y: at.y, z: at.z, s, grow: -0.55, d, a, c }); }
  /** 움직이는 물건을 그릴 때마다 부르면 지나온 자리에 동그란 잔상을 남김. s 크기(세계), c 색 */
  trail(o, s, c, { every = 0.026, a = 0.36, d = 0.26 } = {}) { const p = o.getWorldPosition(V()), u = o.userData, was = u.trP; if (was && p.distanceTo(was) < s * 0.35) return; if (was && this.last - u.trT < every && this.last >= u.trT) return; if (was && p.distanceTo(was) < s * 30 && this.last - u.trT < 0.3) this.dot(was, s, c, d, a); u.trP = p; u.trT = this.last || 0; }
  /** 땅에서 퍼지는 물방울·꽃가루처럼 둥근 알갱이 */
  pop(at, n, H, { c = '#ffffff', k = 1, d = 0.5, s = 0.03, up = 2.2, g = 9 } = {}) { for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * 6.283, q = H * rnd(0.7, 1.7) * k; this.put({ x: at.x, y: at.y, z: at.z, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: H * up * rnd(0.5, 1.3) * k, g: H * g, drag: 1, s: H * s * rnd(0.7, 1.5), d: d * rnd(0.7, 1.3), a: 0.95, c: Array.isArray(c) ? c[i % c.length] : c }); } }
  /** 고양이 모양 잔상 한 장: 지금 자세 그대로 굳혀 남김 */
  ghost(src, hex, a = 0.42, d = 0.3) {
    if (this.look.off) return; let g = this.ghosts.find((q) => q.t < 0); if (!g) { if (this.ghosts.length >= GHOSTS) g = this.ghosts.reduce((x, y) => (y.t > x.t ? y : x)); else { this.ghosts.push(g = { t: -1 }); } }
    if (!g.sk || g.sk.bones.length !== src.skeleton.bones.length) {
      g.sk = new THREE.Skeleton(src.skeleton.bones.map(() => new THREE.Bone()), src.skeleton.boneInverses); g.sk.computeBoneTexture(); g.sk.update = () => {}; g.pre?.removeFromParent(); g.col?.removeFromParent();
      const mk = (m) => { const q = new THREE.SkinnedMesh(src.geometry, m); q.frustumCulled = false; q.matrixAutoUpdate = false; q.castShadow = q.receiveShadow = false; this.g.add(q); return q; };
      g.pre = mk(new THREE.MeshBasicMaterial({ colorWrite: false })); g.col = mk(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth })); g.pre.material.transparent = true;      // 먼저 깊이만 그려서 겹친 팔다리가 두 번 칠해지지 않게
    }
    src.skeleton.update(); const A = src.skeleton.boneMatrices, B = g.sk.boneMatrices; B.set(A.length > B.length ? A.subarray(0, B.length) : A); g.sk.boneTexture.needsUpdate = true; const order = 6 + (this.n = ((this.n || 0) + 1) % 1000) * 0.001;
    for (const q of [g.pre, g.col]) { q.geometry = src.geometry; q.bind(g.sk, src.bindMatrix); q.matrixWorld.identity(); q.bindMatrixInverse.identity(); q.visible = true; } g.pre.renderOrder = order; g.col.renderOrder = order + 0.0004; g.col.material.color.set(hex).multiplyScalar(this.look.dim); g.t = 0; g.d = d; g.a = a;
  }
  /** 시간만큼 움직임. 고양이가 여럿이라 한 화면에 여러 번 불려도 한 번만 */
  tick(now) {
    if (this.last === now) return; const dt = this.last == null ? 0 : clamp(now - this.last, 0, 0.1); this.last = now; if (now < this.at0) { this.L.length = 0; } this.at0 = now; const { o, c, L } = this, M = this.m; M.material.uniforms.uDim.value = this.look.dim; let n = 0;
    for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) >= L[i].d) L.splice(i, 1);
    for (const p of L) {
      p.vy -= p.g * dt; const f = Math.exp(-p.drag * dt); p.vx *= f; p.vz *= f; if (p.drag) p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.floor != null && p.y < p.floor && p.vy < 0) { p.y = p.floor; p.vy *= -0.35; }
      const u = p.t / p.d, k = p.thin ? 1 : Math.min(1, 0.35 + u * 7) * (1 + p.grow * u) * (p.grow > 0 ? 1 : 1), fade = p.thin ? 1 - u * u : 1 - u ** 1.6; o.position.set(p.x, p.y, p.z); if (p.q) o.quaternion.copy(p.q); else o.quaternion.identity();
      if (p.thin) o.scale.set(p.sx * Math.min(1, 0.4 + u * 5), p.sy * fade, p.sz * fade); else o.scale.set(p.sx * k, p.sy * k, p.sz * k); o.updateMatrix(); M.setMatrixAt(n, o.matrix); c.set(p.c); this.col.setXYZW(n, c.r, c.g, c.b, p.a * fade); n++;
    }
    M.count = n; M.instanceMatrix.needsUpdate = this.col.needsUpdate = true; for (const g of this.ghosts) { if (g.t < 0) continue; g.t += dt; if (g.t >= g.d) { g.t = -1; g.pre.visible = g.col.visible = false; } else g.col.material.opacity = g.a * (1 - g.t / g.d); }
  }
}

// ───────── 고양이 몸 ─────────
const X = new THREE.Matrix4(), T = new THREE.Matrix4(), Mi = new THREE.Matrix4(), ax = V(), ease = (u) => 1 - (1 - clamp(u)) ** 3;
/** 돌진하는 몸 하나의 상태. air = 위아래로도 날아가는 방향(말판에서 칸 사이를 뛸 때). H 키(세계), body = {wp 발밑 자리, fwd 보는 쪽, skin 털 그물, tint 잔상 색} */
export class Dash {
  constructor(o) { Object.assign(this, { k: 1, wind: 0.07, dir: null, dust: true, ghosts: 5, lines: true, back: 0.3, t: 0, n: 0, m: 0, go: false }, o); }
  /** 한 장. 반환 = 끝났나 */
  step(dt, fx, b, H) {
    this.t += dt; const { wp } = b; this.at ??= wp.clone(); if (wp.distanceTo(this.at) > H * 9) return true; const d = (this.d ??= (this.dir ? (this.air ? this.dir.clone() : this.dir.clone().setY(0)) : b.fwd.clone()).normalize());
    if (this.t >= this.wind && !this.go) {
      this.go = true; const mv = wp.clone().sub(this.at).setY(0); if (!this.dir && mv.length() > H * 0.05) d.copy(mv.normalize()); const back = d.clone().negate();
      if (this.dust) { fx.puff(this.at, 5 + Math.round(2 * this.k), H, { dir: back, k: this.k }); fx.stones(this.at, 4, H, { dir: back, k: this.k }); }
    }
    if (!this.go) return false; const u = this.t - this.wind;
    while (this.n < this.ghosts && u >= this.n * 0.034) { this.n++; if (b.skin) b.after.push(() => fx.ghost(b.skin, b.tint, 0.58 * Math.min(1, 0.7 + 0.3 * this.k))); }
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
/** d 방향으로 a 배 늘이고(부피는 그대로) lean 만큼 기울여 shown 자리에 놓음 */
function shape(b, d, a, lean) {
  const c = 1 / Math.sqrt(a), e = a - c; X.set(c + e * d.x * d.x, e * d.x * d.y, e * d.x * d.z, 0, e * d.y * d.x, c + e * d.y * d.y, e * d.y * d.z, 0, e * d.z * d.x, e * d.z * d.y, c + e * d.z * d.z, 0, 0, 0, 0, 1);
  if (lean) X.premultiply(T.makeRotationAxis(ax.crossVectors(UP, d).normalize(), lean)); X.multiply(T.makeTranslation(-b.wp.x, -b.wp.y, -b.wp.z)); return X.premultiply(T.makeTranslation(b.shown.x, b.shown.y, b.shown.z));
}
/** 세계에서 X 만큼 바꾸는 일을 묶음 안의 행렬에 적용 */
export function bend(inner, world, x) { Mi.copy(world).invert().multiply(x).multiply(world); inner.premultiply(Mi); }
