// 캐릭터 채팅의 시험 페이지(아티팩트 141857cc…) engine.js 를 옮긴 것(2026-12-24). 게임용으로 고친 줄에는 [게임] 표시. 고양이 종류와 꼬리 값은 cats.js, 얼굴은 face.js
// 반반 방식: 위치는 코드가 정확히 정하고(골반), 가슴·머리·팔·꼬리는 물리로 따라온다. 세게 맞으면 온몸이 물리로 바뀐다.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
export const eul = (x, y, z) => Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
export const DT = 1 / 120, K = 1.24 / 31.18, UP = V(0, 1, 0);
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** 막대로 바꾸는 값 */
export const S = { waddle: 1.7, loose: 70, arm: 65, squash: 1.9, speed: 1, prep: .1, power: 1, ko: 1.5 };   // 사용자가 맞춘 값 (2026-12-24, 직접 조작하며 마지막으로 맞춘 것. 2026-12-25 뒤뚱거림·휘청임·말랑함을 10%씩 늘림)

// 물리 덩어리: 어느 뼈에서 시작하는지. f 는 자세로 돌아오는 빠르기(1초에 출렁이는 횟수), d 는 출렁임이 잦아드는 정도. kp·z 는 쓰러졌다 일어날 때만 쓴다
const PARTS = {
  pelvis: { bone: 'pelvis', kp: 700, z: .5 },
  chest: { bone: 'spine_02', par: 'pelvis', kp: 620, z: .4, g: 'body', f: 3.3, d: .5 }, head: { bone: 'Head', par: 'chest', kp: 330, z: .26, g: 'body', f: 3.0, d: .42 },
  uaL: { bone: 'upperarm_l', par: 'chest', kp: 150, z: .26, g: 'arm', f: 1, d: 1 }, faL: { bone: 'lowerarm_l', par: 'uaL', kp: 130, z: .24, g: 'arm', f: .7, d: .75 }, uaR: { bone: 'upperarm_r', par: 'chest', kp: 150, z: .26, g: 'arm', f: 1, d: 1 }, faR: { bone: 'lowerarm_r', par: 'uaR', kp: 130, z: .24, g: 'arm', f: .7, d: .75 },
  legL: { bone: 'thigh_l', par: 'pelvis', kp: 900, z: .6, g: 'leg', f: 7, d: .9 }, legR: { bone: 'thigh_r', par: 'pelvis', kp: 900, z: .6, g: 'leg', f: 7, d: .9 },
  t1: { bone: 'tail_01', par: 'pelvis', kp: 190, z: .3, g: 'body', f: 1.7, d: .36 }, t2: { bone: 'tail_02', par: 't1', kp: 130, z: .25, g: 'body', f: 1.45, d: .34 }, t3: { bone: 'tail_03', par: 't2', kp: 95, z: .22, g: 'body', f: 1.25, d: .32 } };
export const ORDER = Object.keys(PARTS);
// 관절마다 그 아래 달린 부위들 (가슴이 움직이면 머리와 팔도 함께 움직인다)
const SUB = {}; for (const k of ORDER) { SUB[k] = [k]; for (let p = PARTS[k].par; p; p = PARTS[p].par) SUB[p].push(k); }
// 관절 한도(라디안): tw 비틀림, sw 꺾임. 비틀리면 살이 사탕 포장지처럼 가늘어지므로 막는다
const LIM = { chest: { ax: [0, 1, 0], tw: .45, sw: .7 }, head: { ax: [0, 1, 0], tw: .7, sw: .75 }, legL: { ax: [0, -1, 0], tw: .35, sw: 1.15 }, legR: { ax: [0, -1, 0], tw: .35, sw: 1.15 }, uaL: { ax: [1, 0, 0], tw: .8, sw: 2.3 }, uaR: { ax: [-1, 0, 0], tw: .8, sw: 2.3 }, faL: { ax: [1, 0, 0], tw: .3, sw: 2.0, fwd: -.12 }, faR: { ax: [-1, 0, 0], tw: .3, sw: 2.0, fwd: -.12 }, t1: { ax: [0, -.32, -.95], tw: .12, sw: .75 }, t2: { ax: [0, -.24, -.97], tw: .1, sw: .6 }, t3: { ax: [0, -.12, -.99], tw: .1, sw: .6 } };
for (const k in LIM) LIM[k].a = V(...LIM[k].ax).normalize();
const neg = (q) => (q.w < 0 ? q.set(-q.x, -q.y, -q.z, -q.w) : q), I = Q();
function clampRel(k, rel) {
  const L = LIM[k], a = L.a, d = rel.x * a.x + rel.y * a.y + rel.z * a.z, tw = new THREE.Quaternion(a.x * d, a.y * d, a.z * d, rel.w);
  if (tw.lengthSq() < 1e-8) tw.identity(); else neg(tw.normalize());
  const sw = neg(rel.clone().multiply(tw.clone().invert())), at = 2 * Math.acos(Math.min(1, tw.w)), as = 2 * Math.acos(Math.min(1, sw.w)); let over = false;
  if (at > L.tw) { tw.slerp(I, 1 - L.tw / at); over = true; } if (as > L.sw) { sw.slerp(I, 1 - L.sw / as); over = true; }
  // 팔꿈치는 앞으로만 굽는다 (뒤로 꺾이지 않게)
  if (L.fwd !== undefined) { const v = a.clone().applyQuaternion(sw); if (v.z < L.fwd) { v.z = L.fwd; const r = Math.hypot(v.x, v.y), m = Math.sqrt(1 - L.fwd * L.fwd); if (r < 1e-4) v.set(a.x * m, 0, L.fwd); else { v.x *= m / r; v.y *= m / r; } sw.setFromUnitVectors(a, v); over = true; } }
  return [sw.multiply(tw), over];
}
const LIMP = { chest: eul(.1, 0, 0), head: eul(.12, 0, 0), uaL: eul(0, 0, -.75), uaR: eul(0, 0, .75), faL: eul(0, -.35, 0), faR: eul(0, .35, 0), legL: eul(-.5, .2, .2), legR: eul(-.3, -.2, -.2) };

/* ── 자세 ── 모든 방향은 고양이가 앞(+z)을 볼 때 기준 */
export const arm = (P, s, up, fore = up) => { const b = V(s, 0, 0), k = s > 0 ? 'L' : 'R', d = (v) => V(v[0] * s, v[1], v[2]).normalize(); P['ua' + k] = Q().setFromUnitVectors(b, d(up)); P['fa' + k] = Q().setFromUnitVectors(b, d(fore)); };
/** 가슴을 기준으로 한 팔 방향 (몸통이 기울면 팔도 같이 기운다). P.chest 를 먼저 정해 둘 것 */
export const armC = (P, s, up, fore = up) => { arm(P, s, up, fore); const k = s > 0 ? 'L' : 'R'; P['ua' + k].premultiply(P.chest); P['fa' + k].premultiply(P.chest); };
export function idle(t = 0) {
  const P = { ground: true, off: V(), pelvis: Q(), chest: eul(.03 + Math.sin(t * 2.1) * .012, Math.sin(t * .8) * .03, 0), head: eul(Math.sin(t * 1.7 + 1) * .02, Math.sin(t * .55) * .12, 0), legL: Q(), legR: Q(), t1: eul(.12, Math.sin(t * 1.3) * .25, 0), t2: eul(.3, Math.sin(t * 1.3 - .6) * .4, 0), t3: eul(.5, Math.sin(t * 1.3 - 1.2) * .5, 0) };
  const b = Math.sin(t * 2.1) * .015; for (const s of [1, -1]) armC(P, s, [.36 + b, -.93, .02], [.26 + b, -.9, .42]); return P;
}

/** [게임] 종류마다 모델과 뼈 자리. 몸통·팔·다리의 뼈는 모두 똑같고 머리·귀·꼬리만 다르다. RP = 몸의 뼈 자리(처음 넣은 고양이 것) */
const RIG = {}; let RP = null;
export const start = () => RAPIER.init();
/** [게임] 게임이 불러온 glb 하나를 넣는다. M = 꼬리 모양과 머리 공(cats.js) */
export function add(id, g, M) {
  if (RIG[id]) return; const r = RIG[id] = { scene: g.scene, face: g.scene.userData.face, M, RP: {}, RQ: {} };
  r.scene.updateMatrixWorld(true);
  r.scene.traverse((o) => { if (o.isBone) { r.RP[o.name] = o.getWorldPosition(V()); r.RQ[o.name] = o.getWorldQuaternion(Q()); } });
  if (RP) return; RP = r.RP;
  // 발바닥 네 귀퉁이(골반 관절 기준)
  for (const [k, s] of [['legL', 1], ['legR', -1]]) { HIP[k] = RP[PARTS[k].bone].clone().sub(RP.pelvis); SOLE[k] = []; for (const x of [-1.7, 1.7]) for (const z of [-2.2, 1.9]) SOLE[k].push(V(x * K, .04 * K - RP[PARTS[k].bone].y, z * K)); }
}
const HIP = {}, SOLE = {};
export const rigOf = (id) => RIG[id];
/** [게임] 뼈가 든 새 몸 하나 */
export const body = (id) => cloneSkeleton(RIG[id].scene);

export class World {
  constructor(scene) { this.scene = scene; this.cats = []; this.boxes = []; this.T = 0; this.stop = 0; this.w = new RAPIER.World({ x: 0, y: -9.8, z: 0 }); this.w.timestep = DT; this.w.numSolverIterations = 6; }
  /** 발판·벽: 가운데 x,z / 윗면 y / 크기 */
  box(x, top, z, w, h, d, mesh) { this.w.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, top - h / 2, z).setFriction(.9)); this.boxes.push({ x, z, top, w, d }); if (mesh) { mesh.position.set(x, top - h / 2, z); this.scene.add(mesh); (this.meshes ??= []).push(mesh); } }
  groundAt(x, z, below = 9) { let y = -Infinity; for (const b of this.boxes) if (Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2 && b.top <= below && b.top > y) y = b.top; return y; }
  cat(o) { const c = new Cat(this, this.cats.length, o); this.cats.push(c); return c; }
  step() { for (const c of this.cats) c.step(); this.w.step(); this.T += DT; }
  /** [게임] 고양이 발밑의 바닥 하나. 높이만 옮긴다 */
  floor(y) { if (!this.fl) { this.fl = this.w.createRigidBody(RAPIER.RigidBodyDesc.fixed()); this.w.createCollider(RAPIER.ColliderDesc.cuboid(40, 1, 40).setFriction(.9), this.fl); } if (y !== this.fy) { this.fy = y; this.fl.setTranslation({ x: this.fx || 0, y: y - 1, z: this.fz || 0 }, true); } }
  free() { this.w.free(); }
}

const grp = (m, f) => ((m << 16) | f) >>> 0;
export class Cat {
  constructor(world, i, { x = 0, y = 0, z = 0, yaw = 0, obj, kind }) {
    const { M, RP, RQ } = RIG[kind]; this.RP = RP; this.RQ = RQ; this.ears = M.ears;
    this.world = world; this.i = i; this.home = V(x, y, z); this.homeYaw = yaw; this.root = this.home.clone(); this.prev = this.root.clone(); this.vel = V(); this.yaw = yaw; this.mode = 'code'; this.str = 1; this.ko = 0; this.P = idle(i); this.sq = 1; this.sqV = 0; this.sqT = 1; this.blend = 1; this.push = V(); this.boost = {}; this.phase = i; this.tl = V(); this.tw = V(); this.pv = V(); this.prevRel = {}; this.legQ = {}; this.vyaw = yaw; this.passes = [];
    this.obj = obj; this.B = {}; this.obj.traverse((o) => { if (o.isBone) this.B[o.name] = o; });
    this.b = {}; const w = world.w, S_ = (c) => c * K, all = 0xffff, tor = 1 << i, fa = 1 << (i + 4), lm = 1 << (i + 8), own = tor | fa | lm;
    for (const k of ORDER) this.b[k] = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setLinearDamping(.05).setAngularDamping(.6).setCcdEnabled(k === 'pelvis' || k === 'head'));
    const O = (k, X, Y, Z) => V(S_(X), S_(Y), S_(Z)).sub(RP[PARTS[k].bone]), col = (k, d, off, den, g, fr = .6) => w.createCollider(d.setTranslation(off.x, off.y, off.z).setDensity(den).setFriction(fr).setRestitution(.12).setCollisionGroups(g), this.b[k]);
    const GT = grp(tor, (all & ~own) | fa), GF = grp(fa, (all & ~own) | tor); this.GF = [grp(fa, all & ~own), GF]; this.faC = []; this.GL = grp(lm, all & ~own); const GL = this.GL, C = RAPIER.ColliderDesc;
    col('pelvis', C.ball(S_(6.5)), O('pelvis', 0, 9.2, 0), 60, GT, .3); col('chest', C.ball(S_(5.6)), O('chest', 0, 14.2, 0), 45, GT, .3); col('head', C.ball(S_(M.hr)), O('head', 0, 24.4, .4), 24, GT, .4); this.legC = [];
    const rz = Q().setFromAxisAngle(V(0, 0, 1), Math.PI / 2);
    for (const [s, u, f, l] of [[1, 'uaL', 'faL', 'legL'], [-1, 'uaR', 'faR', 'legR']]) { col(u, C.capsule(S_(0.9), S_(2.0)).setRotation(rz), O(u, s * 10.2, 17.6, 0), 40, GL); this.faC.push(col(f, C.capsule(S_(1.5), S_(1.9)).setRotation(rz), O(f, s * 16.0, 17.6, 0), 40, GF)); this.legC.push(col(l, C.roundCuboid(S_(1.7), S_(1.6), S_(2.0), S_(1.0)), O(l, s * 3.8, 2.65, 0), 110, 0, .9)); }
    this.tailC = []; this.GTL = grp(lm, 1 << 15); for (const n of [0, 1, 2]) {                 // 꼬리 마디: 뼈 두 점 사이를 채우는 알약 모양
      const [y0, z0] = M.tail[n], [y1, z1] = M.tail[n + 1], L = Math.hypot(y1 - y0, z1 - z0), r = M.tr[n], k = 't' + (n + 1); this.tailC.push(col(k, C.capsule(S_(Math.max(.1, L / 2 + .45 - r)), S_(r)).setRotation(Q().setFromUnitVectors(UP, V(0, (z1 - z0) / L, -(y1 - y0) / L))), O(k, 0, (z0 + z1) / 2, -(y0 + y1) / 2), 14, GL, .4)); }
    this.reset(false);
    for (const k of ORDER) { const d = PARTS[k]; if (!d.par) continue; const a = RP[d.bone].clone().sub(RP[PARTS[d.par].bone]), j = w.createImpulseJoint(RAPIER.JointData.spherical(a, V()), this.b[d.par], this.b[k], true); j.setContactsEnabled(false); }
    this.mass = ORDER.reduce((s, k) => s + this.b[k].mass(), 0); this.In = {}; for (const k of ORDER) { const b = this.b[k], pi = b.principalInertia(), c = b.localCom(); this.In[k] = Math.max(pi.x, pi.y, pi.z) + b.mass() * (c.x * c.x + c.y * c.y + c.z * c.z); } this.kin(true);
  }
  p(k = 'pelvis') { const t = this.b[k].translation(); return V(t.x, t.y, t.z); }
  q(k = 'pelvis') { const r = this.b[k].rotation(); return new THREE.Quaternion(r.x, r.y, r.z, r.w); }
  v(k = 'pelvis') { const t = this.b[k].linvel(); return V(t.x, t.y, t.z); }
  mid() { return this.p('chest').add(this.p('pelvis')).multiplyScalar(.5); }
  fwd() { return V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  /** 코드가 움직일 때(on): 골반은 정한 자리 그대로, 다리와 아래팔은 제 몸에 걸리지 않게 */
  /** (꼬리도 코드가 움직일 때는 바닥하고만 부딪힌다) */
  kin(on) { this.b.pelvis.setBodyType(on ? RAPIER.RigidBodyType.KinematicPositionBased : RAPIER.RigidBodyType.Dynamic, true); for (const c of this.legC) c.setCollisionGroups(on ? 0 : this.GL); for (const c of this.faC) c.setCollisionGroups(this.GF[on ? 0 : 1]); for (const c of this.tailC) c.setCollisionGroups(on ? this.GTL : this.GL); }
  /** 골반 자리: 바닥에 있으면 낮은 발이 바닥에 딱 닿는 높이. 몸이 통째로 기울 때(tl)는 발밑을 축으로 기운다 */
  goal() {
    const P = this.P, h = Q().setFromAxisAngle(UP, this.vyaw), tv = V(this.tl.x, 0, this.tl.z), ang = tv.length(), T = ang > 1e-5 ? Q().setFromAxisAngle(tv.divideScalar(ang), ang) : Q();
    const th = T.clone().multiply(h), q = th.clone().multiply(P.pelvis), legs = { legL: th.clone().multiply(P.legL), legR: th.clone().multiply(P.legR) }; let y = RP.pelvis.y;
    if (P.ground) { let lo = 9; for (const k of ['legL', 'legR']) { const hp = HIP[k].clone().applyQuaternion(q); for (const s of SOLE[k]) lo = Math.min(lo, hp.y + s.clone().applyQuaternion(legs[k]).y); } y = -lo; }
    const sh = V(0, RP.pelvis.y, 0).applyQuaternion(T); sh.y = y;
    return [this.root.clone().add(P.off.clone().applyQuaternion(h)).add(sh), q, th, legs];
  }
  /** 온몸을 지금 자세로 바로 옮김 */
  reset(home = true) {
    if (home) { this.root.copy(this.home); this.yaw = this.homeYaw; this.P = idle(this.i); this.mode = 'code'; this.str = 1; this.ko = 0; this.kin(true); this.blend = 1; } this.prev.copy(this.root); this.push.set(0, 0, 0); this.calm();
    const [p, q, h, legs] = this.goal(), pos = { pelvis: p }, rot = { pelvis: q }; this.legQ = legs;
    for (const k of ORDER) { const d = PARTS[k]; if (d.par) { rot[k] = h.clone().multiply(this.P[k]); pos[k] = this.RP[d.bone].clone().sub(this.RP[PARTS[d.par].bone]).applyQuaternion(rot[d.par]).add(pos[d.par]); } const b = this.b[k]; b.setTranslation(pos[k], true); b.setRotation(rot[k], true); b.setLinvel(V(), true); b.setAngvel(V(), true); }
  }
  calm() { this.vyaw = this.yaw; this.tl.set(0, 0, 0); this.tw.set(0, 0, 0); this.pv.set(0, 0, 0); this.prevRel = {}; }
  kick(v) { this.sqV += v; }
  /** 살짝 맞음: 자리는 지키고 몸이 통째로 기우뚱, 윗몸은 한 번 더 출렁 */
  stagger(dir, k = 1) { if (this.mode !== 'code') return; const ax = V(dir.z, 0, -dir.x); for (const [n, f] of [['chest', 5], ['head', 8], ['uaL', 7], ['uaR', 7]]) { const w = this.b[n].angvel(); this.b[n].setAngvel({ x: w.x + ax.x * f * k, y: w.y + (this.i % 2 ? 3 : -3) * k, z: w.z + ax.z * f * k }, true); } this.tw.addScaledVector(ax, 5.5 * k); this.push.addScaledVector(dir, 1.1 * k); }
  /** 세게 맞음: 온몸이 물리로 */
  knock(dir, k = 1, ko = S.ko) {
    if (this.mode === 'code') { this.kin(false); for (const n of ORDER) { const v = this.b[n].linvel(); this.b[n].setLinvel({ x: v.x + this.vel.x * (n === 'pelvis' ? 1 : 0), y: v.y, z: v.z + this.vel.z * (n === 'pelvis' ? 1 : 0) }, true); } }
    this.mode = 'limp'; this.str = 0; this.ko = ko; this.boost = {};
    for (const [n, h, u] of [['head', 4.4, 2.5], ['chest', 3.7, 2.3], ['pelvis', 3.0, 2.1]]) { const m = this.b[n].mass() * k; this.b[n].applyImpulse({ x: dir.x * h * m, y: u * m, z: dir.z * h * m }, true); }
  }
  /** 잠깐 동안 상대와 부딪히지 않게: 세게 맞는 순간, 때린 팔에 한 번 더 밀려서 날아가는 거리가 들쭉날쭉해지지 않도록 */
  pass(o, sec) { this.touch(o, false); this.passes.push([o, sec]); }
  /** 다른 고양이와 부딪힘 켜고 끄기 (들고 있을 때) */
  touch(o, on) { const m = (1 << o.i) | (1 << (o.i + 4)) | (1 << (o.i + 8)); for (const k of ORDER) for (let n = 0; n < this.b[k].numColliders(); n++) { const c = this.b[k].collider(n), g = c.collisionGroups(); if (g) c.setCollisionGroups((on ? g | m : g & ~m) >>> 0); } }
  /** [게임] 일으키기: 지금 누운 자세에서 sec 초에 걸쳐 코드 자세로 */
  rise(sec = .3) { if (this.mode === 'code') return; this.from = [this.p(), this.q()]; this.blend = 0; this.blendT = sec; this.str = 1; this.ko = 0; this.prev.copy(this.root); this.vel.set(0, 0, 0); this.calm(); this.mode = 'code'; this.kin(true); }
  /** [게임] 널브러진 몸을 코드가 정한 자리에 묶는 줄: 가로로는 늘, 높이는 공중(air)일 때만. 그래서 맞은 고양이가 정해진 자리를 벗어나지 않는다 */
  leash(air) {
    const p = this.p(), v = this.v(), r = this.root, V0 = this.vel, h = air ? RP.pelvis.y + .1 : 0, ax = clamp((r.x - p.x) * 60 + (V0.x - v.x) * 9, -90, 90), az = clamp((r.z - p.z) * 60 + (V0.z - v.z) * 9, -90, 90), ay = air ? clamp((r.y + h - p.y) * 120 + (V0.y - v.y) * 16 + 9.8, -140, 140) : 0;
    for (const k of ORDER) { const m = this.b[k].mass() * DT; this.b[k].applyImpulse({ x: ax * m, y: ay * m, z: az * m }, true); }
  }
  step() {
    const dt = DT, W = this.world, code = this.mode === 'code', l = clamp(S.loose / 100, 0, 1);
    if (this.passes.length) this.passes = this.passes.filter((p) => { p[1] -= dt; if (p[1] > 0) return true; this.touch(p[0], true); this.kin(this.mode === 'code'); return false; });
    this.sqV += ((code ? this.sqT : 1) - this.sq) * 620 * dt - this.sqV * 17 * dt; this.sq = clamp(this.sq + this.sqV * dt, .5, 1.5);
    if (code) {
      // 대본이 정한 움직임의 가속도만큼 몸이 통째로 기우뚱한다: 출발하면 윗몸이 늦게 따라오고, 멈추면 앞으로 쏠렸다 돌아온다
      const jump = this.root.clone().sub(this.prev), tele = jump.length() > .35; if (tele) { for (const k of ORDER) if (k !== 'pelvis') { const t = this.b[k].translation(); this.b[k].setTranslation({ x: t.x + jump.x, y: t.y + jump.y, z: t.z + jump.z }, true); } this.prev.copy(this.root); this.calm(); }
      const sv = this.root.clone().sub(this.prev).divideScalar(dt).clampLength(0, 8), acc = sv.clone().sub(this.pv).divideScalar(dt); this.pv.copy(sv); acc.y = 0; acc.clampLength(0, 45);
      const wt = 6.2832 * lerp(3.4, 1.5, l), zt = lerp(.75, .28, l), G = lerp(.5, 4.4, l), tl = this.tl, tw = this.tw;
      if (!this.P.ground) acc.set(0, 0, 0); tw.x += (-wt * wt * tl.x - 2 * zt * wt * tw.x - G * acc.z) * dt; tw.z += (-wt * wt * tl.z - 2 * zt * wt * tw.z + G * acc.x) * dt; tl.x = clamp(tl.x + tw.x * dt, -.5, .5); tl.z = clamp(tl.z + tw.z * dt, -.5, .5);
      // 보는 방향은 대본이 바로 바꾸지만, 몸은 빠르게 돌아서 따라간다 (한 번에 휙 돌면 팔과 꼬리가 튄다)
      this.vyaw += clamp(wrap(this.yaw - this.vyaw), -16 * dt, 16 * dt);
      if (this.push.lengthSq() > 1e-4) { this.root.addScaledVector(this.push, dt); this.push.multiplyScalar(Math.exp(-dt * 7)); }
      this.vel.copy(this.root).sub(this.prev).divideScalar(dt).clampLength(0, 8); this.prev.copy(this.root);
      let [p, q, , legs] = this.goal(); this.legQ = legs; if (this.blend < 1) { this.blend = Math.min(1, this.blend + dt / (this.blendT || .3)); const e = ease(this.blend); p = this.from[0].clone().lerp(p, e); q = this.from[1].clone().slerp(q, e); }
      if (tele) this.b.pelvis.setTranslation(p, true); this.b.pelvis.setNextKinematicTranslation(p); this.b.pelvis.setNextKinematicRotation(q); this.str = 1; this.drive();
    } else {
      this.P = idle(W.T); if (this.ko > 0) { this.ko -= dt; if (this.ko <= 0) { const f = V(0, 0, 1).applyQuaternion(this.q()), u = V(0, 1, 0).applyQuaternion(this.q()); if (Math.hypot(f.x, f.z) < .4) f.copy(u); this.yaw = Math.atan2(f.x, f.z); this.riseT = 0; } }
      else { this.str = Math.min(1, this.str + dt / (this.str < .35 ? 1 : .6)); this.riseT += dt; }
      const h = Q().setFromAxisAngle(UP, this.yaw), p = this.p(), s = this.str;
      if (this.ko <= 0) {
        const g = W.groundAt(p.x, p.z, p.y + .05), e = RP.pelvis.y + g - p.y, v = this.v(), b = this.b.pelvis;
        if (g > -9 && e > -.2) { const f = s > .5 ? 9.8 * .75 + e * 170 - v.y * 9 : (9.8 * .7 + Math.max(0, e) * 60) * s; b.applyImpulse({ x: -v.x * this.mass * dt * 1.6, y: Math.max(0, f) * this.mass * dt, z: -v.z * this.mass * dt * 1.6 }, true); }
        if (s >= 1 && this.riseT > 1.1 && V(0, 1, 0).applyQuaternion(this.q()).y > .93 && Math.abs(e) < .06 && v.length() < .7) { this.from = [p, this.q()]; this.blend = 0; this.root.set(p.x, g, p.z); this.prev.copy(this.root); this.vel.set(0, 0, 0); this.calm(); this.mode = 'code'; this.kin(true); this.risen = true; }
      }
      // 널브러졌다 일어날 때의 근육: 온몸이 물리라서, 똑바로 선 자세 쪽으로 천천히 힘이 돌아온다
      for (const k of ORDER) {
        const d = PARTS[k], b = this.b[k], q = this.q(k), w = b.angvel(), kp0 = d.kp;
        const add = (qt, kp, kd, r) => { const ex = qt.multiply(q.clone().invert()); neg(ex); const n = Math.hypot(ex.x, ex.y, ex.z), f = n > 1e-5 ? 2 * Math.atan2(n, ex.w) / n : 2; w.x += (kp * ex.x * f - kd * (w.x - r.x)) * dt; w.y += (kp * ex.y * f - kd * (w.y - r.y)) * dt; w.z += (kp * ex.z * f - kd * (w.z - r.z)) * dt; };
        add(h.clone().multiply(this.P[k]), kp0 * s * s, 2 * d.z * Math.sqrt(kp0) * s, ZERO);
        const mag = Math.hypot(w.x, w.y, w.z); if (mag > 40) { w.x *= 40 / mag; w.y *= 40 / mag; w.z *= 40 / mag; }
        b.setAngvel(w, true);
        // 축 늘어진 자세로 돌아가는 힘과 관절 한도는 부모와 주고받는다: 한쪽을 돌리는 만큼 부모를 반대로 돌려서, 누워 있는 몸에 없던 힘이 생기지 않게 한다
        if (d.par) {
          const pb = this.b[d.par], In = this.In[k];
          const pair = (qt, kp, kd) => { const ex = neg(qt.multiply(q.clone().invert())), n = Math.hypot(ex.x, ex.y, ex.z), f = n > 1e-5 ? 2 * Math.atan2(n, ex.w) / n : 2, pw = pb.angvel(), wc = b.angvel(), t = { x: (kp * ex.x * f - kd * (wc.x - pw.x)) * In * dt, y: (kp * ex.y * f - kd * (wc.y - pw.y)) * In * dt, z: (kp * ex.z * f - kd * (wc.z - pw.z)) * In * dt }; b.applyTorqueImpulse(t, true); pb.applyTorqueImpulse({ x: -t.x, y: -t.y, z: -t.z }, true); };
          if (s < 1) { const wk = k[0] === 't' ? .2 : 1; pair(this.q(d.par).multiply(LIMP[k] || I), 38 * wk * (1 - s), 5.5 * Math.sqrt(wk) * (1 - s)); }
          if (LIM[k]) { const pq = this.q(d.par), [r, over] = clampRel(k, pq.clone().invert().multiply(q)); if (over) pair(pq.multiply(r), ...(d.g === 'arm' ? [300, 22] : [1500, 45])); }      // 팔은 약하게: 깔린 팔이 버팀목처럼 몸을 받치지 않고 접힌다 (그릴 때는 한도 안으로 고쳐 그린다)
        }
      }
    }
    if (this.p().y < this.root.y - 4 || !Number.isFinite(this.p().y)) { this.reset(); this.fell = true; }
  }
  /** 귀가 옆으로 넓은 고양이(cats.js 의 ears = 모래고양이): 손이 귀 높이까지 올라가는 자세면 팔이 귀를 뚫지 않게 귀 앞쪽으로 든다(사용자 결정). 팔을 내린 자세는 그대로 */
  clearEars(P) {
    const E = this.ears; if (!E) return P; const R = { ...P }, h = P.head, hi = h.clone().invert();
    for (const [s, X] of [[1, 'L'], [-1, 'R']]) {
      const dir = (q) => { const v = V(s, 0, 0).applyQuaternion(q).applyQuaternion(hi); v.x *= s; return v; }, u = dir(P['ua' + X]), f = dir(P['fa' + X]);
      const w = ease(clamp(((7.6 * u.y + 6 * f.y) / 13.6 - E.from) / (E.to - E.from), 0, 1)); if (w <= 0) continue;
      const put = (k, v, t) => { const n = v.clone().lerp(V(...t).normalize(), w).normalize(), a = V(v.x * s, v.y, v.z).applyQuaternion(h), b = V(n.x * s, n.y, n.z).applyQuaternion(h); R[k] = Q().setFromUnitVectors(a, b).multiply(P[k]); };
      put('ua' + X, u, E.ua); put('fa' + X, f, E.fa);
    }
    return R;
  }
  /**
   * 코드가 움직일 때의 근육. 관절마다 '부모를 기준으로 한 자세'를 따라간다 (가슴이 기울면 팔도 같이 기운다).
   * 힘은 덩어리 한가운데가 아니라 관절을 축으로 걸고, 그 아래 달린 부위는 한 몸처럼 같이 돌린다.
   * 그래서 무게와 상관없이 정한 빠르기(f)로 자세에 돌아온다.
   */
  drive() {
    const dt = DT, P = this.clearEars(this.P), l = clamp(S.loose / 100, 0, 1), a = clamp(S.arm / 100, 0, 1);
    const bodyF = Math.exp(lerp(Math.log(2.2), Math.log(.45), l)), bodyZ = lerp(1.6, .6, l), armF = Math.exp(lerp(Math.log(1.3), Math.log(9), a)), armZ = lerp(.3, .75, a);
    for (const k of ORDER) {
      const d = PARTS[k]; if (!d.par) continue;
      const b = this.b[k], q = this.q(k), pq = this.q(d.par), pw = this.b[d.par].angvel(), w = b.angvel();
      let rel = P[d.par].clone().invert().multiply(P[k]); if (LIM[k]) rel = clampRel(k, rel)[0];
      // 자세가 바뀌는 속도를 미리 더해 줘서 늦지 않게 한다
      const ff = V(), pr = this.prevRel[k]; if (pr) { const dq = neg(rel.clone().multiply(pr.clone().invert())); ff.set(dq.x, dq.y, dq.z).multiplyScalar(2 / dt).clampLength(0, 14).applyQuaternion(pq); } this.prevRel[k] = rel;
      const f = d.g === 'arm' ? armF * d.f : d.g === 'leg' ? d.f : d.f * bodyF, z = d.g === 'arm' ? armZ * d.d : d.g === 'leg' ? d.d : Math.min(1, d.d * bodyZ);
      const kp = Math.min((6.2832 * f) ** 2 * (this.boost[k] ?? 1), 5600), kd = Math.min(2 * z * Math.sqrt(kp), 90);
      const ex = neg(pq.clone().multiply(rel).multiply(q.clone().invert())), n = Math.hypot(ex.x, ex.y, ex.z), s = n > 1e-6 ? 2 * Math.atan2(n, ex.w) / n : 2;
      // 자세가 멀리 있어도 정한 속도(vmax)보다 빨리 휘두르지 않는다: 일어난 직후나 자세가 확 바뀔 때 팔이 튕기듯 움직이지 않게
      const vmax = (d.g === 'arm' ? 24 : d.g === 'leg' ? 30 : k[0] === 't' ? 18 : 12) * Math.min(2, Math.sqrt(this.boost[k] ?? 1)), ang = s * n, esat = vmax * kd / kp, sc = ang > esat ? esat / ang : 1;
      const rw = V(w.x - pw.x, w.y - pw.y, w.z - pw.z), dw = V(ex.x, ex.y, ex.z).multiplyScalar(kp * s * sc).addScaledVector(rw.clone().sub(ff), -kd).multiplyScalar(dt);
      if (LIM[k]) { const [r, over] = clampRel(k, pq.clone().invert().multiply(q)); if (over) { const e2 = neg(pq.clone().multiply(r).multiply(q.clone().invert())); dw.add(V(e2.x, e2.y, e2.z).multiplyScalar(3000 * dt)).addScaledVector(rw, -40 * dt); } }
      dw.clampLength(0, 30); const o = b.translation();
      for (const m of SUB[k]) { const bm = this.b[m], wm = bm.angvel(), vm = bm.linvel(), c = bm.worldCom(), rx = c.x - o.x, ry = c.y - o.y, rz = c.z - o.z; let ax = wm.x + dw.x, ay = wm.y + dw.y, az = wm.z + dw.z; const mg = Math.hypot(ax, ay, az); if (mg > 70) { ax *= 70 / mg; ay *= 70 / mg; az *= 70 / mg; } bm.setAngvel({ x: ax, y: ay, z: az }, true); bm.setLinvel({ x: vm.x + dw.y * rz - dw.z * ry, y: vm.y + dw.z * rx - dw.x * rz, z: vm.z + dw.x * ry - dw.y * rx }, true); }
    }
  }
  draw() {
    const B = this.B, o = this.obj; o.position.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrixWorld(true);
    const set = (n, q, pos) => { const b = B[n]; if (!b) return; b.parent.updateWorldMatrix(false, false); b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q.clone().multiply(this.RQ[n]))); if (pos) b.position.copy(b.parent.worldToLocal(pos.clone())); b.updateMatrixWorld(false); };
    // 손목: 팔꿈치가 굽은 만큼 조금 더 굽혀서, 팔이 한 군데서 꺾이지 않고 둥글게 휜다
    const wrist = (u, f) => { const rel = neg(u.clone().invert().multiply(f)), ang = 2 * Math.acos(Math.min(1, rel.w)); return ang < 1e-4 ? f : f.clone().multiply(I.clone().slerp(rel, Math.min(.6, .6 / ang))); };
    const pq = this.q(), lim = (k, a) => a.clone().multiply(clampRel(k, a.clone().invert().multiply(this.q(k)))[0]), cq = lim('chest', pq), hq = lim('head', cq), J = {}; for (const [k, p] of [['uaL', cq], ['uaR', cq], ['faL', 'uaL'], ['faR', 'uaR'], ['t1', pq], ['t2', 't1'], ['t3', 't2']]) J[k] = lim(k, typeof p === 'string' ? J[p] : p);
    const h = Q().setFromAxisAngle(UP, this.yaw), e = this.mode === 'code' ? ease(this.blend) : 0; for (const k of ['legL', 'legR']) { J[k] = lim(k, pq); if (e) J[k].slerp(this.legQ[k] || h.clone().multiply(this.P[k]), e); }
    set('pelvis', pq, this.p()); set('spine_01', pq.clone().slerp(cq, .4)); set('spine_02', cq.clone().slerp(pq, .15)); set('spine_03', cq); set('neck_01', cq.clone().slerp(hq, .45)); set('Head', hq);
    for (const [s, X] of [['l', 'L'], ['r', 'R']]) { set('clavicle_' + s, cq); set('upperarm_' + s, J['ua' + X]); set('lowerarm_' + s, J['fa' + X]); set('hand_' + s, wrist(J['ua' + X], J['fa' + X])); set('thigh_' + s, J['leg' + X]); set('calf_' + s, J['leg' + X]); set('foot_' + s, J['leg' + X]); }
    set('tail_01', J.t1); set('tail_02', J.t2); set('tail_03', J.t3);
    // 말랑함: 발밑을 기준으로 눌리고 늘어남 (부피 유지)
    const y = clamp(1 + (clamp(this.sq, .82, 1.13) - 1) * S.squash, .55, 1.35), xz = 1 / Math.sqrt(y), a = this.mode === 'code' ? this.root : this.p(); o.scale.set(xz, y, xz); o.position.set(a.x * (1 - xz), a.y * (1 - y), a.z * (1 - xz));
  }
}
const ZERO = { x: 0, y: 0, z: 0 };
