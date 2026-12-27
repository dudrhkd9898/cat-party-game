// 반반 물리 고양이를 게임의 고양이 자리에 끼우는 이음매(2026-12-24). 주소 ?cat=half.
// 게임은 지금까지처럼 poseMix([[동작 이름, 시각, 무게]…]) 와 object 의 자리·방향·크기만 정한다. 화면을 그리기 직전(updateMatrixWorld)에
// 그 자리를 물리 세계로 옮겨 시간만큼 계산하고, 몸을 그 자리에 다시 붙인다. 이동과 승부는 게임 코드 그대로, 몸만 물리로 따라온다.
// 고양이마다 작은 물리 세계를 하나씩 쓴다(고양이끼리 부딪히는 것은 게임 규칙이 정함).
// 얼굴(face.js)은 머리 뼈 아래의 뼈만 움직이므로 물리와 겹치지 않는다. 표정은 지금 하는 동작에서 저절로 정해지고(MOOD), 이기고 지는 것처럼 동작만으로 모르는 때는 게임이 feel() 로 알려 준다.
import * as THREE from 'three';
import { start as startPhysics, add, rigOf, body, World, S, DT, V, lerp, clamp, wrap } from './engine.js';
import { poseOf, HOLD, blend, raise, lean } from './poses.js';
import { Face, bones as faceBones, keys as faceKeys } from './face.js';
import { Drawn, LOOK, loadDrawn, paint, still, moved as redraw } from './drawn.js';
import { MODELS, TALL, idOf, isPic, plain } from './cats.js';
import { Dash, Squash, bend, fxOf, rootOf } from '../juice.js';
import { aim, turn } from '../limbs.js';
import { loadGLB } from '../load-glb.js';
import { performance as game } from '../pause.js';      // 잠깐 멈추면 고양이도 멈춤

/** 모델을 불러옴. only = 이 종류들만(휴대폰처럼 한 마리면 될 때), 안 쓰면 3D 얼굴 모두(그림 얼굴은 getPics 로 뒤이어 받음) */
const files = {};
export async function loadHalf(only) {
  const ids = [...new Set((only || Object.keys(MODELS).filter((k) => !isPic(k))).map(idOf))], base = window.CATS_BASE || './figure/cats/';
  await Promise.all([startPhysics(), ids.some(isPic) && loadDrawn(base), ...ids.map(async (id) => add(id, await (files[id] ??= loadGLB(`${base}${id}.glb`).catch((e) => { delete files[id]; throw e; })), MODELS[id]))]);
}
/** 그림 얼굴 아홉 마리(2.2MB)를 받아 둠. 이미 받았으면 바로 끝남. 못 받으면 다음에 부를 때 다시 */
let pics = null;
export const getPics = () => (pics ??= loadHalf(Object.keys(MODELS).filter(isPic)).catch((e) => { pics = null; throw e; }));
export const hasPic = (kind) => !!rigOf(idOf(kind));
/** 게임이 동작 이름을 찾아볼 때 쓰는 목록(동작 파일은 불러오지 않음) */
export const CLIPS = Object.fromEntries(['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Jump_Start', 'Jump_Loop', 'Jump_Land', 'Punch_Jab', 'Punch_Cross', 'Swim_Idle_Loop', 'Push_Loop', 'Dance_Loop', 'Sitting_Idle_Loop', 'Hit_Knockback', 'LayToIdle'].map((n) => [n, null]));
const clock = () => window.__clock ?? game.now() / 1000, HIP_Y = .37;
const FINE = { fine: .0085 };      // 얼굴 값이 이만큼 바뀌어야 다시 셈함
const live = []; const MAX = 14;   // 물리 세계는 오래 안 그린 고양이 것부터 치운다(타이틀·미니게임을 오가며 쌓이지 않게)
export const stat = { ms: 0, steps: 0, face: 0, paint: 0 };   // 시험용: 물리와 얼굴에 쓴 시간, 그림 얼굴을 다시 그린 횟수
const PX = 512;      // 그림판 가로세로
/** 그 종류의 고양이 모두에게 표정을 정해 줌(미니게임 결과처럼 고양이를 직접 들고 있지 않은 곳에서) */
export const feel = (kind, name, sec, over) => { for (const d of live) if (d.kind === kind) d.feel(name, sec, over); };
/** 그 종류의 고양이에게 돌진 연출(juice.js) */
export const dash = (kind, o) => { for (const d of live) if (d.kind === kind) d.dash(o); };
export const hit = (kind, o) => { for (const d of live) if (d.kind === kind) d.hit(o); };

// ───────── 얼굴 ─────────
/** 동작 → 표정. 여러 개면 앞의 것 */
const MOOD = [['LayToIdle', 'fluster'], ['Swim_Idle_Loop', 'fluster'], ['Hang_Loop', 'fluster'], ['Drape_Loop', 'fluster'], ['Punch_Jab', 'glare'], ['Punch_Cross', 'glare'], ['Dance_Loop', 'joy']];
/** 한 번 나온 표정이 적어도 머무는 초(동작이 짧아도 표정이 다 지어지도록) */
const STAY = { glare: .95, hurt: 1.15, fluster: 1.1, wow: .9, joy: 1.4, sad: 2, smug: 1.5 };
// face.js 는 z 가 위인 축, three 는 y 가 위 → C 로 옮김. 뼈의 새 자리 = L(부모 제자리의 거꾸로) · 움직임 · R(제자리)
const Dm = new THREE.Matrix4(), C = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), Ci = C.clone().invert(), M = new THREE.Matrix4(), I = [1, 0, 0, 0, 1, 0, 0, 0, 1], one = [1, 1, 1], p0 = V(), s0 = V(), q0 = new THREE.Quaternion(), NONE = [];
/** 그 고양이의 얼굴 뼈마다 L·R(모델마다 한 번) */
function faceRig(id) {
  const r = rigOf(id); if (r.fb) return r.fb; const H = r.scene.getObjectByName('Head'), out = {}; r.scene.updateMatrixWorld(true);
  H.traverse((b) => { const h = b.isBone && r.face.heads[b.name]; if (h) out[b.name] = { h, R: Ci.clone().multiply(b.matrixWorld), L: (b === H ? b : b.parent).matrixWorld.clone().invert().multiply(C) }; }); return (r.fb = out);
}
function moved(x, [A0, t, k]) {      // 움직임 하나 → 행렬 M (z 가 위인 축, 뼈 머리 h 를 중심으로)
  const A = A0 || I, s = k == null ? one : k.length ? k : [k, k, k], h = x.h, m = []; for (let i = 0; i < 3; i++) { const a = A[i * 3] * s[0], b = A[i * 3 + 1] * s[1], c = A[i * 3 + 2] * s[2]; m.push(a, b, c, h[i] - a * h[0] - b * h[1] - c * h[2] + (t ? t[i] : 0)); }
  return M.set(...m, 0, 0, 0, 1).premultiply(x.L).multiply(x.R);
}

class HalfDoll extends THREE.Group {
  constructor(kind) {
    super(); this.kind = kind; this.model = idOf(kind); this.inner = new THREE.Group(); this.inner.matrixAutoUpdate = false; this.add(this.inner); this.bones = body(this.model); this.inner.add(this.bones);
    this.B = {}; this.mats = []; const mat = {};
    this.bones.traverse((o) => {
      if (o.isBone) this.B[o.name] = o; if (!o.isMesh) return; const n = o.material.name, draw = n === 'Draw', eye = n === 'Eye' || draw;      // 재질: 털 Fur · 얼굴 Face(눈꺼풀·입·코·눈썹) · 눈알 Eye · 그림판 Draw · 수염 Whisk
      o.material = mat[n] ??= draw ? this.sheet() : new THREE.MeshStandardMaterial({ name: n, map: o.material.map, color: o.material.map ? '#fff' : o.material.color, roughness: eye ? .42 : .8 }); if (o.material.map) o.material.map.anisotropy = 4; if (draw) o.renderOrder = 1;
      o.castShadow = o.receiveShadow = true; (this.meshes ??= []).push(o); o.boundingSphere = new THREE.Sphere(); if (eye) for (const k of ['castShadow', 'receiveShadow']) Object.defineProperty(o, k, { get: () => false, set() {} });      // 눈알은 그림자를 안 만듦
    });
    this.mats = Object.values(mat); this.bones.traverse((o) => { if (o.isSkinnedMesh && o.material === mat.Fur && (!this.skin || o.geometry.attributes.position.count > this.skin.geometry.attributes.position.count)) this.skin = o; }); this.face_ = this.newFace(); this.fb = faceRig(this.model); this.kids = this.B.Head.children; this.head0 = this.B.Head.position.clone(); for (const n in this.fb) if (n !== 'Head') this.B[n].matrixAutoUpdate = false; this.mood = 'base'; this.kept = 9; this.wish = null; this.target = null;
    this.mix = [['Idle_Loop', 0, 1]]; this.now = {}; this.arms = 0; this.m = { v: 0, air: 0, side: 1, vy: 0, top: 3 }; this.idx = live.n = (live.n || 0) + 1;
    this.wp = V(); this.wq = new THREE.Quaternion(); this.ws = V(); this.pp = V(); this.root0 = V(); this.squash = V(1, 1, 1); this.draw();
  }
  /** 그림 얼굴이 그려지는 투명한 판의 재질 */
  sheet() {
    const c = document.createElement('canvas'); c.width = c.height = PX; this.pen = c.getContext('2d'); const t = this.tex = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true;
    return new THREE.MeshStandardMaterial({ name: 'Draw', map: t, roughness: .8, transparent: true, premultipliedAlpha: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }
  /** 싸움구름에서 튀어나온 머리의 얼굴: 질끈 감은 > < (한 번만 그림) */
  painSheet() { if (this.pain) return this.pain; const p = this.pen, t = this.tex, m = this.pain = this.sheet(); paint(this.pen, still('hurt', 21), LOOK[this.face_.id], PX); this.tex.needsUpdate = true; this.pen = p; this.tex = t; return m; }
  newFace() { return this.pen ? new Drawn(plain(this.model)) : new Face(rigOf(this.model).face, FINE); }
  start() {
    const w = this.w = new World(); w.floor(0); this.c = w.cat({ obj: this.bones, kind: this.model }); this.c.i = this.idx % 4; this.last = clock(); this.acc = 0; this.pp.copy(this.wp); this.face(); this.c.yaw = this.c.vyaw = this.yaw; this.c.reset(false); this.scale0 = this.s; this.now = {};
    live.push(this); if (live.length > MAX) live.shift().stop();
  }
  stop() { const i = live.indexOf(this); if (i >= 0) live.splice(i, 1); this.w?.free(); this.w = this.c = null; }
  face() { const f = V(0, 0, 1).applyQuaternion(this.wq); if (Math.hypot(f.x, f.z) > .05) this.yaw = Math.atan2(f.x, f.z); this.yaw ??= 0; }
  /** 화면을 그리려고 자리를 계산할 때마다 불림. 한 화면에 여러 번 불려도 시간이 안 흘렀으면 물리는 한 번만 */
  updateMatrixWorld(force) {
    this.shownNow = this.visible && this.parent?.visible !== false; if (this.busy) return super.updateMatrixWorld(force);
    if (this.matrixAutoUpdate) this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix);
    this.matrixWorld.decompose(this.wp, this.wq, this.ws); this.s = Math.cbrt(Math.abs(this.ws.x * this.ws.y * this.ws.z)) || 1;
    if (!this.c || Math.abs(this.s / this.scale0 - 1) > .5) { if (this.c) this.stop(); this.start(); }
    const n = clock(), dt = n - this.last; if (dt > 0 || dt < -.5) { this.last = n; const q = clamp(dt, 0, .12); this.advance(q); this.juice(q, n); }
    this.show(); if (this.ds || this.sq) { const x = (this.sq || this.ds).matrix(this.jb, this.jb.H); if (x) bend(this.inner.matrix, this.matrixWorld, x); } this.matrixWorldNeedsUpdate = false; super.updateMatrixWorld(true); if (this.grip || this.arm0) this.hold(); for (const m of this.meshes) { m.boundingSphere.center.setFromMatrixPosition(this.B.pelvis.matrixWorld).applyMatrix4(Dm.copy(m.matrixWorld).invert()); m.boundingSphere.radius = 1.7 * TALL * this.s / m.matrixWorld.getMaxScaleOnAxis(); } this.post?.();      // 화면 밖의 고양이는 안 그리게. post = 물리 뒤에 뼈를 덧고침(엔딩의 쉬는 자세)
  }
  // ───────── 손맛(juice.js) ─────────
  /** 돌진: {dir 세계 방향(없으면 보는 쪽), k 세기 0.5~1.4, wind 젖히는 초, dust·lines 끄기} */
  dash(o = {}) { this.ds = new Dash(o); this.top = 0; }
  /** 맞음: {dir 밀리는 쪽, k 세기, hold 납작한 채 버티는 초, down 위에서 눌림, lines 부딪힌 자리의 빛줄기}. 몸이 찌그러졌다 튕기고 기우뚱 */
  hit({ dir = null, k = 1, hold = .05, down = false, lines = true } = {}) { this.wantHit = { dir, k, hold, down, lines }; }
  juice(dt, now) {
    const b = (this.jb ??= { wp: V(), fwd: V(0, 0, 1), shown: V() }); b.wp.copy(this.wp); b.shown.copy(this.wp); b.fwd.set(Math.sin(this.yaw || 0), 0, Math.cos(this.yaw || 0)); const H = b.H = TALL * this.s, R = (this.jr = this.parent ? rootOf(this) : null); if (!R?.isScene) { this.ds = this.sq = null; return; }
    const F = fxOf(R), c = this.c, fly = this.m.fly && c.mode === 'code', limp = c.mode !== 'code'; F.tick(now);
    if (this.wantHit) { const { dir, k, hold, down, lines } = this.wantHit; this.wantHit = null; this.sq = new Squash({ dir: dir && dir.clone().setY(0).normalize(), k, hold, down }); this.wasLimp = limp; if (lines) F.impact(this.wp.clone().addScaledVector(UP, H * .5), H, k); if (!limp) c.stagger(dir ? dir.clone().setY(0).normalize() : b.fwd.clone().negate(), k); c.kick(-3.2 * k); }
    if (limp && !this.wasLimp && !this.soft) { F.impact(this.wp.clone().addScaledVector(UP, H * .5), H, 1.15); this.ds = new Dash({ k: .7, wind: .05, lines: false, dust: false, back: 0 }); } this.wasLimp = limp;
    if (fly && !this.wasFly && !this.ds) F.puff(this.wp, 3, H, { k: .55 }); if (!fly && this.wasFly && !limp && !this.grip) { F.puff(this.wp, 7, H, { k: .8 }); F.stones(this.wp, 2, H, { k: .6 }); } this.wasFly = fly;
    { const v = this.m.v; if (v > 2.3 && !fly && !limp && !this.grip && !this.soft && !this.ds && F.look.steps && Math.abs(this.m.vy) < .4) { if (now - (this.stepT || 0) > .19 || now < this.stepT) { this.stepT = now; F.puff(this.wp.clone().addScaledVector(b.fwd, -H * .12), 1, H, { dir: b.fwd.clone().negate(), k: .5, up: .35 }); } } }      // 달리는 발밑의 작은 먼지
    if (this.sq?.step(dt)) this.sq = null;
    if (this.ds) { const v = this.m.v; this.top = Math.max(this.top, v); if (this.ds.step(dt, F, b, H)) { if (this.ds.dust && !fly && !limp && v < this.top * .55 && this.top > 1.5) F.puff(this.wp, 4, H, { dir: b.fwd, k: .6 }); this.ds = null; } }
  }
  advance(dt) {
    const c = this.c, w = this.w, m = this.m, t0 = performance.now(), d = this.wp.clone().sub(this.pp).divideScalar(this.s); this.pp.copy(this.wp); if (dt <= 0) return;
    if (d.length() > 2.5) d.set(0, 0, 0);   // 순간 이동
    { const L = Math.hypot(d.x, d.z), mx = 6 * dt; if (L > mx) { d.x *= mx / L; d.z *= mx / L; } }   // 배처럼 빠른 탈것 위: 몸이 뒤로 눕지 않게
    const sum = this.mix.reduce((a, x) => a + Math.max(0, x[2]), 0) || 1, has = (k) => this.mix.reduce((a, x) => a + (x[0] === k ? x[2] : 0), 0) / sum, limp = has('Hit_Knockback') > .5, fly = has('Jump_Loop') > .4;
    this.act(dt, has, limp); const t1 = performance.now(); stat.face += t1 - t0;
    this.acc += dt; const N = Math.floor(this.acc / DT + 1e-6); this.acc -= N * DT; this.rest = (this.rest || V()).add(d); if (!N) return;
    d.copy(this.rest); this.rest.set(0, 0, 0); const T = N * DT, y0 = c.yaw; this.face(); const dy = wrap(this.yaw - y0);
    m.v = lerp(m.v, Math.hypot(d.x, d.z) / T, 1 - Math.exp(-T * 14)); m.vy = lerp(m.vy, d.y / T, 1 - Math.exp(-T * 30));
    if (fly && !m.fly) { m.side = -m.side; m.top = 3; m.air = 0; } m.fly = fly; if (fly) { m.top = Math.max(m.top, Math.abs(m.vy)); m.air = lerp(m.air, clamp(.5 - m.vy / m.top * .5, .05, .95), 1 - Math.exp(-T * 18)); }
    const moving = Math.abs(d.y) / T > .35; if (limp && c.mode === 'code') this.knock(); else if (!limp && c.mode !== 'code') { c.root.x += 0; c.rise(has('LayToIdle') > 0 ? .75 : .32); }
    const h = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), this.yaw), tilt = h.invert().multiply(this.wq); let boost = 1; for (const [k, , x] of this.mix) if (HOLD[k]) boost = Math.max(boost, 1 + (HOLD[k] - 1) * x / sum); if (this.arms > .3) boost = Math.max(boost, 5);
    c.boost = { uaL: boost, faL: boost, uaR: boost, faR: boost }; w.fx = c.root.x; w.fz = c.root.z;
    if (this.crowd) this.touch(T);
    for (let i = 0; i < N; i++) {
      c.root.x += d.x / N; c.root.y += d.y / N; c.root.z += d.z / N; c.yaw = y0 + dy * (i + 1) / N; c.sqT = 1;
      if (c.mode === 'code') {
        let P = null, a = 0; for (const [k, t, x] of this.mix) { if (x <= 0) continue; const o = (this.now[k] ??= { t }); o.t = Math.abs(t - o.t) > .25 ? t : o.t + (t - o.t) * (1 - Math.exp(-DT * 28)); const q = poseOf(k, c, o.t, m); a += x; P = P ? blend(P, q, x / a) : q; }
        c.P = lean(raise(P, this.arms), tilt, HIP_Y); w.floor(P.ground ? c.root.y : c.root.y - (this.arms > .5 ? 3 : .02));
      } else { c.vel.copy(d).divideScalar(T); const air = moving; this.fy = air ? c.root.y - .3 : Math.min(c.root.y, (this.fy ?? c.root.y) + DT * 4); w.floor(this.fy); c.leash(air); c.ko = 9; }
      w.step();
    }
    for (const k in this.now) if (!this.mix.some((x) => x[0] === k)) delete this.now[k];
    stat.ms += performance.now() - t1; stat.steps += N;
  }
  /**
   * 고양이끼리 닿음(2026-12-25 사용자): 가까운 고양이와 몸통·머리가 서로 밀려 기우뚱한다. 보이는 몸만 건드리고 자리(wp)는 읽기만 하므로 규칙·거리·승부는 달라지지 않는다.
   * this.crowd = {list 같은 판의 고양이들, k 세기}. 상대의 부위는 world = wp + s·(부위 − root) 로 내 물리 세계에 옮겨 본다
   */
  touch(dt) {
    const c = this.c, s = this.s, code = c.mode === 'code', k = this.crowd.k; this.met ??= new Map();
    for (const o of this.crowd.list) {
      if (o === this || !o.c || !o.shownNow || o.ghost || this.ghost || Math.abs(o.wp.y - this.wp.y) > 1.1 * s) continue; const gap = Math.hypot(o.wp.x - this.wp.x, o.wp.z - this.wp.z) / s, was = this.met.get(o) || { gap, k: 0, t: 0 }; this.met.set(o, was); was.t -= dt;
      const close = clamp((was.gap - gap) / dt, 0, 6); was.v = lerp(was.v || 0, close, 1 - Math.exp(-dt * 20)); was.gap = gap; if (gap > 1.7) { was.k = 0; continue; }
      let dir = V(this.wp.x - o.wp.x, 0, this.wp.z - o.wp.z); if (dir.length() < 1e-3) dir.set(this.idx > o.idx ? 1 : -1, 0, 0); dir.normalize();
      if (code && gap < NEAR && was.v > 1.1 && was.t <= 0) { was.t = .6; const p = Math.min(1.25, clamp(was.v / 3.2, .3, 1) * k); c.stagger(dir, .75 * p); c.kick(-1.1 * p); }      // 달려와 부딪히는 순간 한 번
      let deep = 0, n = V(); for (const a of TOUCH) { const A = c.b[a].worldCom(); for (const b of TOUCH) {
        const B = o.c.b[b].worldCom(), x = A.x - c.root.x + (this.wp.x - o.wp.x - o.s * (B.x - o.c.root.x)) / s, y = A.y - c.root.y + (this.wp.y - o.wp.y - o.s * (B.y - o.c.root.y)) / s, z = A.z - c.root.z + (this.wp.z - o.wp.z - o.s * (B.z - o.c.root.z)) / s, L = Math.hypot(x, y, z), pen = SHELL[a] + SHELL[b] - L; if (pen <= 0) continue;
        if (code) { if (a !== 'pelvis') { deep = Math.max(deep, pen); n.x += x / (L || 1) * pen; n.z += z / (L || 1) * pen; } } else { const f = Math.min(pen, .3) * 42 * k * dt * c.b[a].mass(); c.b[a].applyImpulse({ x: x / (L || 1) * f, y: Math.max(0, y / (L || 1)) * f * .5, z: z / (L || 1) * f }, true); } } }
      was.k = lerp(was.k, Math.min(deep, .35), 1 - Math.exp(-dt * 12)); if (!code || was.k < .01) continue;      // 힘은 부드럽게 들어가고 한도가 있음(떨림 막기)
      if (n.lengthSq() > 1e-6) dir = n.normalize(); const ax = V(dir.z, 0, -dir.x), q = was.k * k * clamp(1.4 - (c.tl.x * ax.x + c.tl.z * ax.z) / .22, 0, 1); c.tw.addScaledVector(ax, q * 30 * dt); for (const [m, f] of [['chest', 60], ['head', 95]]) { const w = c.b[m].angvel(); c.b[m].setAngvel({ x: w.x + ax.x * q * f * dt, y: w.y, z: w.z + ax.z * q * f * dt }, true); }
    }
  }
  /** 맞음: 밀려나는 자리는 게임 규칙이 정하고, 온몸이 그 줄에 묶인 채 물리로 널브러짐 */
  knock() { const c = this.c, v = c.pv, L = Math.hypot(v.x, v.z), d = L > .4 ? V(v.x / L, 0, v.z / L) : c.fwd().negate(); this.fy = c.root.y; c.knock(d, .75 * S.power, 9); }
  /** 물리 세계의 몸을 게임이 정한 자리로: inner = (물리 세계에서의 자리)⁻¹. 몸의 뼈를 놓는 동안 얼굴 뼈 수십 개는 떼어 둠(뼈 하나를 놓을 때마다 아래를 다 훑으므로) */
  show() {
    const c = this.c, b = this.bones, H = this.B.Head; b.parent = null; H.children = NONE; c.draw(); H.children = this.kids; b.parent = this.inner; b.updateMatrix(); this.inner.matrix.compose(c.root, this.wq, ONE).invert();
    if (this.nod) { H.position.copy(this.head0).add(p0.copy(this.nod[0]).applyQuaternion(H.quaternion)); H.quaternion.multiply(this.nod[1]); H.scale.copy(this.squash).multiply(this.nod[2]); }      // 표정의 고갯짓은 물리가 정한 머리 위에 더함
  }

  /** 매달린 손(2026-12-25): grip = {l, r = 손목이 있을 세계의 점(null 이면 놓은 손), k 붙는 정도 0~1, to 손끝이 넘어가는 쪽}. 어깨에서 그 점까지 팔을 굽히거나 고무처럼 늘려 잇는다 */
  hold() {
    const B = this.B, g = this.grip, J = (this.arm0 ??= Object.fromEntries(['lowerarm_l', 'hand_l', 'lowerarm_r', 'hand_r'].map((n) => [n, B[n].position.clone()]))), at = (b, v) => v.setFromMatrixPosition(b.matrixWorld);
    for (const s of ['l', 'r']) {
      const u = B['upperarm_' + s], e = B['lowerarm_' + s], h = B['hand_' + s]; e.position.copy(J['lowerarm_' + s]); h.position.copy(J['hand_' + s]); u.updateMatrixWorld(true); if (!g?.[s] || !(g.k > 0)) continue;
      const S = at(u, V()), E = at(e, V()), H = at(h, V()), T = H.clone().lerp(g[s], g.k), a = E.distanceTo(S), b = H.distanceTo(E), d = T.clone().sub(S), D = d.length(), r = Math.max(1, D / (a + b) / .985); d.divideScalar(D);
      const x = clamp((D * D + a * a * r * r - b * b * r * r) / (2 * D), -a * r, a * r), o = V(s === 'l' ? 1 : -1, -.3, .2).applyQuaternion(this.wq); o.addScaledVector(d, -o.dot(d)).normalize();      // 팔꿈치는 바깥쪽으로
      const M = S.clone().addScaledVector(d, x).addScaledVector(o, Math.sqrt(Math.max(0, a * a * r * r - x * x))); aim(u, e, M.clone().sub(S).normalize()); e.position.multiplyScalar(r); u.updateMatrixWorld(true); at(e, E); aim(e, h, T.clone().sub(E).normalize()); h.position.multiplyScalar(r); e.updateMatrixWorld(true);
      if (g.to) { const w = at(h, H).sub(E).normalize(); turn(h, new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(w, g.to), .75 * g.k)); }
    }
    if (!g) this.arm0 = null;
  }

  // ───────── 표정 ─────────
  /** 표정을 정해 줌: sec 초 동안(그 뒤에는 다시 동작을 따름). over = 널브러지는 동안에도(떨어질 때의 놀람). name 이 없으면 풀림 */
  feel(name, sec = 1.5, over = false) { this.wish = name ? { name, t: sec, over } : null; }
  /** 이름표를 더 띄울 높이: 귀 끝이 서 있을 때보다 얼마나 더 올라가 있는지(세계 단위). 오르면 바로, 내려오면 천천히 → 폴짝거리는 동안 얼굴을 가리지 않고 위에 떠 있음 */
  get lift() { const n = clock(), y = Math.max(0, p0.setFromMatrixPosition(this.B.Head.matrixWorld).y - this.wp.y + (.5 * this.bones.scale.y - TALL) * this.s), d = clamp(n - (this.lt ?? n), 0, .2); this.lt = n; return (this.ly = Math.max(y, (this.ly || 0) * Math.exp(-d * 1.6))); }
  /** 볼 곳(세계의 점). null 이면 혼자 두리번 */
  look(p) { this.target = p; }
  /** 사진 찍기(이름표 얼굴 mugs.js): 가만히 선 자세와 평소 얼굴로. 다음 장면부터는 다시 저절로 움직임 */
  portrait() { if (this.c) this.stop(); this.wish = null; this.mood = 'base'; this.kept = 9; this.face_ = this.newFace(); this.draw(); }
  act(dt, has, limp) {
    const f = this.face_, w = this.wish; if (w && (w.t -= dt) <= 0) this.wish = null; this.kept += dt;
    const want = this.wish && (this.wish.over || !limp) ? this.wish.name : limp ? 'hurt' : MOOD.find(([k]) => has(k) > .5)?.[1] || 'base';
    if (want !== this.mood && (limp || this.wish || want === 'hurt' || this.kept >= (STAY[this.mood] || 0))) { this.mood = want; this.kept = 0; f.set(want); }
    if (this.target) { const a = p0.copy(this.target).sub(s0.setFromMatrixPosition(this.B.Head.matrixWorld)), y = wrap(Math.atan2(a.x, a.z) - (this.yaw || 0)) * 57.3; if (Math.abs(y) < 95) f.watch(y * .55, Math.atan2(a.y, Math.hypot(a.x, a.z)) * 57.3 * .7); else f.watch(null); } else if (f.aim) f.watch(null);
    this.draw(f.step(dt));
  }
  /** 얼굴 값 → 뼈 */
  draw(q = this.face_.step(.0001)) {
    if (this.pen && redraw(q, this.shown)) { paint(this.pen, q, LOOK[this.face_.id], PX); this.tex.needsUpdate = true; (this.shown ??= q.slice()).set(q); stat.paint++; }
    const P = this.pen ? this.face_.bones() : faceBones(q, this.face_.d); for (const n in P) { const x = this.fb[n]; if (!x) continue; if (n === 'Head') { (this.nod ??= [V(), new THREE.Quaternion(), V()]); moved(x, P[n]).decompose(...this.nod); } else this.B[n].matrix.copy(moved(x, P[n])); }
  }
}
/** 이를 악물고 눈을 질끈 감은 채 굳은 머리(싸움구름 brawl-cloud.js 가 떼어 갈 때). 그물마다 점의 자리를 그 그물에 적힌 단위로 돌려줌 */
function frozen(o) {
  const b = body(o.model), d = o.face_.d; 
  const P = o.pen ? {} : faceBones(faceKeys(o.model, 'hurt', d).filter((k) => k[1].grit[0] === 1).pop()[1], d), out = [], v = V(), D = new THREE.Matrix4(); b.updateMatrixWorld(true); const H0 = b.getObjectByName('Head').matrixWorld.clone().invert();
  b.traverse((x) => { if (x.isBone && x.name !== 'Head' && P[x.name] && o.fb[x.name]) { x.matrixAutoUpdate = false; x.matrix.copy(moved(o.fb[x.name], P[x.name])); } }); b.updateMatrixWorld(true);
  b.traverse((m) => { if (!m.isSkinnedMesh) return; const A = m.geometry.attributes.position, a = new Float32Array(A.count * 3), i0 = m.skeleton.bones.findIndex((x) => x.name === 'Head'); D.copy(m.skeleton.boneInverses[i0]).invert().multiply(H0); for (let i = 0; i < A.count; i++) m.applyBoneTransform(i, v.fromBufferAttribute(A, i)).applyMatrix4(D).toArray(a, i * 3); out.push(a); }); return out;
}
const TOUCH = ['pelvis', 'chest', 'head'], SHELL = { pelvis: .36, chest: .38, head: .42 }, NEAR = 1.05;      // 닿기 시작하는 껍질 반지름과 거리(고양이 키 1.24 기준). 물리 공보다 큼: 털과 팔까지
const ONE = V(1, 1, 1), UP = V(0, 1, 0);

/** felt-doll.js 의 makeFeltDoll 과 같은 모양을 돌려준다 */
export function makeHalfDoll(rig, kind) {
  const o = new HalfDoll(kind), bob = new THREE.Group(); bob.position.set(0, .99, .02); o.add(bob); const no = () => {};
  const poseMix = (mix) => { o.mix = mix.filter((x) => x[2] > 0); if (!o.mix.length) o.mix = [['Idle_Loop', 0, 1]]; };
  return { object: o, B: o.B, poseMix, pose: (n, t) => poseMix([[n, t, 1]]), arms: (k) => { o.arms = k; }, feel: (...a) => o.feel(...a), hang: (h, grip, soft = false) => { if (o.c) o.c.hang = h; o.grip = grip; o.soft = soft; if (grip) o.ds = null; }, dash: (a) => o.dash(a), hit: (a) => o.hit(a), look: (p) => o.look(p), lift: () => o.lift, swish: no, earFlick: no, setHeadSquash: (q) => o.squash.set(1 + q * .1, 1 - q * .15, 1 + q * .1), flash: (k) => { for (const m of o.mats) { m.emissive.setRGB(1, .97, .9); m.emissiveIntensity = k * .35; } }, ears: [], bob, tail: [], actions: {}, motion: rig.motion, kind, clips: rig.clips, doll: true, blender: true, half: true, tall: TALL, frozen: () => frozen(o), mugMat: (m) => (o.pen && m.name === 'Draw' ? o.painSheet() : null), portrait: () => o.portrait(), wide: MODELS[o.model].ears ? 1.24 : 1 };      // wide = 얼굴 사진을 이만큼 멀리서(귀가 옆으로 넓은 모래고양이)
}
