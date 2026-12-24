// 반반 물리 고양이를 게임의 고양이 자리에 끼우는 이음매(2026-12-24). 주소 ?cat=half.
// 게임은 지금까지처럼 poseMix([[동작 이름, 시각, 무게]…]) 와 object 의 자리·방향·크기만 정한다. 화면을 그리기 직전(updateMatrixWorld)에
// 그 자리를 물리 세계로 옮겨 시간만큼 계산하고, 몸을 그 자리에 다시 붙인다. 이동과 승부는 게임 코드 그대로, 몸만 물리로 따라온다.
// 고양이마다 작은 물리 세계를 하나씩 쓴다(고양이끼리 부딪히는 것은 게임 규칙이 정함).
import * as THREE from 'three';
import { load, body, World, S, DT, V, lerp, clamp, wrap } from './engine.js';
import { poseOf, HOLD, blend, raise, lean } from './poses.js';

export const loadHalf = (gltf) => load(gltf);
const TINT = { cheese: '#e9a65c', mack: '#93a5bd', berry: '#eeb0c0', tux: '#56535f', calico: '#f1e2cd', black: '#3f3c47' };
const clock = () => window.__clock ?? performance.now() / 1000, HIP_Y = .37;
const live = []; const MAX = 14;   // 물리 세계는 오래 안 그린 고양이 것부터 치운다(타이틀·미니게임을 오가며 쌓이지 않게)
export const stat = { ms: 0, steps: 0 };   // 시험용: 물리에 쓴 시간

class HalfDoll extends THREE.Group {
  constructor(kind) {
    super(); this.kind = kind; this.inner = new THREE.Group(); this.inner.matrixAutoUpdate = false; this.add(this.inner); this.bones = body(); this.inner.add(this.bones);
    this.mat = new THREE.MeshStandardMaterial({ color: TINT[kind] || TINT.cheese, roughness: .82 }); this.B = {};
    this.bones.traverse((o) => { if (o.isBone) this.B[o.name] = o; if (o.isMesh) { o.material = this.mat; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    this.mix = [['Idle_Loop', 0, 1]]; this.now = {}; this.arms = 0; this.m = { v: 0, air: 0, side: 1, vy: 0, top: 3 }; this.idx = live.n = (live.n || 0) + 1;
    this.wp = V(); this.wq = new THREE.Quaternion(); this.ws = V(); this.pp = V(); this.root0 = V();
  }
  start() {
    const w = this.w = new World(); w.floor(0); this.c = w.cat({ obj: this.bones }); this.c.i = this.idx % 4; this.last = clock(); this.acc = 0; this.pp.copy(this.wp); this.face(); this.c.yaw = this.c.vyaw = this.yaw; this.c.reset(false); this.scale0 = this.s; this.now = {};
    live.push(this); if (live.length > MAX) live.shift().stop();
  }
  stop() { const i = live.indexOf(this); if (i >= 0) live.splice(i, 1); this.w?.free(); this.w = this.c = null; }
  face() { const f = V(0, 0, 1).applyQuaternion(this.wq); if (Math.hypot(f.x, f.z) > .05) this.yaw = Math.atan2(f.x, f.z); this.yaw ??= 0; }
  /** 화면을 그리려고 자리를 계산할 때마다 불림. 한 화면에 여러 번 불려도 시간이 안 흘렀으면 물리는 한 번만 */
  updateMatrixWorld(force) {
    if (this.busy) return super.updateMatrixWorld(force);
    if (this.matrixAutoUpdate) this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix);
    this.matrixWorld.decompose(this.wp, this.wq, this.ws); this.s = Math.cbrt(Math.abs(this.ws.x * this.ws.y * this.ws.z)) || 1;
    if (!this.c || Math.abs(this.s / this.scale0 - 1) > .5) { if (this.c) this.stop(); this.start(); }
    const n = clock(), dt = n - this.last; if (dt > 0 || dt < -.5) { this.last = n; this.advance(clamp(dt, 0, .12)); }
    this.show(); this.matrixWorldNeedsUpdate = false; super.updateMatrixWorld(true); this.post?.();      // post = 물리 뒤에 뼈를 덧고침(엔딩의 쉬는 자세)
  }
  advance(dt) {
    const c = this.c, w = this.w, m = this.m, t0 = performance.now(), d = this.wp.clone().sub(this.pp).divideScalar(this.s); this.pp.copy(this.wp); if (dt <= 0) return;
    if (d.length() > 2.5) d.set(0, 0, 0);   // 순간 이동
    { const L = Math.hypot(d.x, d.z), mx = 6 * dt; if (L > mx) { d.x *= mx / L; d.z *= mx / L; } }   // 배처럼 빠른 탈것 위: 몸이 뒤로 눕지 않게
    this.acc += dt; const N = Math.floor(this.acc / DT + 1e-6); this.acc -= N * DT; this.rest = (this.rest || V()).add(d); if (!N) return;
    d.copy(this.rest); this.rest.set(0, 0, 0); const T = N * DT, y0 = c.yaw; this.face(); const dy = wrap(this.yaw - y0);
    m.v = lerp(m.v, Math.hypot(d.x, d.z) / T, 1 - Math.exp(-T * 14)); m.vy = lerp(m.vy, d.y / T, 1 - Math.exp(-T * 30));
    const sum = this.mix.reduce((a, x) => a + Math.max(0, x[2]), 0) || 1, has = (k) => this.mix.reduce((a, x) => a + (x[0] === k ? x[2] : 0), 0) / sum, limp = has('Hit_Knockback') > .5, fly = has('Jump_Loop') > .4;
    if (fly && !m.fly) { m.side = -m.side; m.top = 3; m.air = 0; } m.fly = fly; if (fly) { m.top = Math.max(m.top, Math.abs(m.vy)); m.air = lerp(m.air, clamp(.5 - m.vy / m.top * .5, .05, .95), 1 - Math.exp(-T * 18)); }
    const moving = Math.abs(d.y) / T > .35; if (limp && c.mode === 'code') this.knock(); else if (!limp && c.mode !== 'code') { c.root.x += 0; c.rise(has('LayToIdle') > 0 ? .75 : .32); }
    const h = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), this.yaw), tilt = h.invert().multiply(this.wq); let boost = 1; for (const [k, , x] of this.mix) if (HOLD[k]) boost = Math.max(boost, 1 + (HOLD[k] - 1) * x / sum); if (this.arms > .3) boost = Math.max(boost, 5);
    c.boost = { uaL: boost, faL: boost, uaR: boost, faR: boost }; w.fx = c.root.x; w.fz = c.root.z;
    for (let i = 0; i < N; i++) {
      c.root.x += d.x / N; c.root.y += d.y / N; c.root.z += d.z / N; c.yaw = y0 + dy * (i + 1) / N; c.sqT = 1;
      if (c.mode === 'code') {
        let P = null, a = 0; for (const [k, t, x] of this.mix) { if (x <= 0) continue; const o = (this.now[k] ??= { t }); o.t = Math.abs(t - o.t) > .25 ? t : o.t + (t - o.t) * (1 - Math.exp(-DT * 28)); const q = poseOf(k, c, o.t, m); a += x; P = P ? blend(P, q, x / a) : q; }
        c.P = lean(raise(P, this.arms), tilt, HIP_Y); w.floor(P.ground ? c.root.y : c.root.y - (this.arms > .5 ? 3 : .02));
      } else { c.vel.copy(d).divideScalar(T); const air = moving; this.fy = air ? c.root.y - .3 : Math.min(c.root.y, (this.fy ?? c.root.y) + DT * 4); w.floor(this.fy); c.leash(air); c.ko = 9; }
      w.step();
    }
    for (const k in this.now) if (!this.mix.some((x) => x[0] === k)) delete this.now[k];
    stat.ms += performance.now() - t0; stat.steps += N;
  }
  /** 맞음: 밀려나는 자리는 게임 규칙이 정하고, 온몸이 그 줄에 묶인 채 물리로 널브러짐 */
  knock() { const c = this.c, v = c.pv, L = Math.hypot(v.x, v.z), d = L > .4 ? V(v.x / L, 0, v.z / L) : c.fwd().negate(); this.fy = c.root.y; c.knock(d, .75 * S.power, 9); }
  /** 물리 세계의 몸을 게임이 정한 자리로: inner = (물리 세계에서의 자리)⁻¹ */
  show() { const c = this.c, b = this.bones; b.parent = null; c.draw(); b.parent = this.inner; b.updateMatrix(); this.inner.matrix.compose(c.root, this.wq, ONE).invert(); }
}
const ONE = V(1, 1, 1);

/** felt-doll.js 의 makeFeltDoll 과 같은 모양을 돌려준다 */
export function makeHalfDoll(rig, kind) {
  const o = new HalfDoll(kind), bob = new THREE.Group(); bob.position.set(0, .99, .02); o.add(bob); const no = () => {};
  const poseMix = (mix) => { o.mix = mix.filter((x) => x[2] > 0); if (!o.mix.length) o.mix = [['Idle_Loop', 0, 1]]; };
  return { object: o, B: o.B, poseMix, pose: (n, t) => poseMix([[n, t, 1]]), arms: (k) => { o.arms = k; }, swish: no, earFlick: no, setHeadSquash: (q) => o.B.Head.scale.set(1 + q * .1, 1 - q * .15, 1 + q * .1), flash: (k) => { o.mat.emissive.setRGB(1, .97, .9); o.mat.emissiveIntensity = k * .35; }, ears: [], bob, tail: [], actions: {}, motion: rig.motion, kind, clips: rig.clips, doll: true, blender: true, half: true };
}
