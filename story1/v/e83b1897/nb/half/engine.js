// 캐릭터 채팅의 시험 페이지(아티팩트 141857cc…) engine.js 를 옮긴 것(2026-12-24). 게임용으로 고친 줄에는 [게임] 표시. 고양이 종류와 꼬리 값은 cats.js, 얼굴은 face.js
// [복습 게임] 학교 패드에서 가볍게 돌도록 물리 라이브러리(rapier)를 빼고, 관절마다 용수철 하나로 같은 느낌을 냄(2026-12-28). 부딪혀 널브러지는 동작은 없음. 자세·관절 한도·흔들림 값은 냥봉섬 것 그대로
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
export const eul = (x, y, z) => Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
export const DT = 1 / 60, K = 1.24 / 31.18, UP = V(0, 1, 0);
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
export const start = async () => {};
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

/** 고양이 한 마리의 세계(이름만 냥봉섬과 같게 둠: doll.js 가 부름) */
export class World {
  constructor() { this.cats = []; this.T = 0; }
  cat(o) { const c = new Cat(this, this.cats.length, o); this.cats.push(c); return c; }
  step() { for (const c of this.cats) c.step(); this.T += DT; }
  floor(y) { this.fy = y; }
  free() {}
}
export class Cat {
  constructor(world, i, { x = 0, y = 0, z = 0, yaw = 0, obj, kind }) {
    const { M, RP, RQ } = RIG[kind]; this.RP = RP; this.RQ = RQ; this.ears = M.ears;
    this.world = world; this.i = i; this.root = V(x, y, z); this.prev = this.root.clone(); this.vel = V(); this.yaw = yaw; this.mode = 'code'; this.str = 1; this.ko = 0; this.P = idle(i); this.sq = 1; this.sqV = 0; this.sqT = 1; this.blend = 1; this.push = V(); this.boost = {}; this.phase = i; this.tl = V(); this.tw = V(); this.pv = V(); this.prevRel = {}; this.legQ = {}; this.vyaw = yaw;
    this.obj = obj; this.B = {}; this.obj.traverse((o) => { if (o.isBone) this.B[o.name] = o; }); this.pel = V(); this.R = {}; this.W = {}; for (const k of ORDER) { this.R[k] = Q(); this.W[k] = V(); } this.reset(false);
  }
  p() { return this.pel.clone(); }
  q(k = 'pelvis') { return this.R[k].clone(); }
  v() { return this.vel.clone(); }
  fwd() { return V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  /** 골반 자리: 바닥에 있으면 낮은 발이 바닥에 딱 닿는 높이. 몸이 통째로 기울 때(tl)는 발밑을 축으로 기운다 */
  goal() {
    const P = this.P, h = Q().setFromAxisAngle(UP, this.vyaw), tv = V(this.tl.x, 0, this.tl.z), ang = tv.length(), T = ang > 1e-5 ? Q().setFromAxisAngle(tv.divideScalar(ang), ang) : Q();
    const th = T.clone().multiply(h), q = th.clone().multiply(P.pelvis), legs = { legL: th.clone().multiply(P.legL), legR: th.clone().multiply(P.legR) }; let y = RP.pelvis.y;
    if (P.ground) { let lo = 9; for (const k of ['legL', 'legR']) { const hp = HIP[k].clone().applyQuaternion(q); for (const s of SOLE[k]) lo = Math.min(lo, hp.y + s.clone().applyQuaternion(legs[k]).y); } y = -lo; }
    const sh = V(0, RP.pelvis.y, 0).applyQuaternion(T); sh.y = y;
    return [this.root.clone().add(P.off.clone().applyQuaternion(h)).add(sh), q, th, legs];
  }
  /** 온몸을 지금 자세로 바로 옮김 */
  reset() { this.prev.copy(this.root); this.push.set(0, 0, 0); this.calm(); const [p, q, h, legs] = this.goal(); this.legQ = legs; this.pel.copy(p); for (const k of ORDER) { this.R[k].copy(PARTS[k].par ? h.clone().multiply(this.P[k]) : q); this.W[k].set(0, 0, 0); } }
  calm() { this.vyaw = this.yaw; this.tl.set(0, 0, 0); this.tw.set(0, 0, 0); this.pv.set(0, 0, 0); this.prevRel = {}; }
  kick(v) { this.sqV += v; }
  /** 살짝 맞음: 자리는 지키고 몸이 통째로 기우뚱, 윗몸은 한 번 더 출렁 */
  stagger(dir, k = 1) { const ax = V(dir.z, 0, -dir.x); for (const [n, f] of [['chest', 5], ['head', 8], ['uaL', 7], ['uaR', 7]]) this.W[n].add(V(ax.x * f * k, (this.i % 2 ? 3 : -3) * k, ax.z * f * k)); this.tw.addScaledVector(ax, 5.5 * k); }
  knock() {} rise() {} leash() {}
  step() {
    const dt = DT, l = clamp(S.loose / 100, 0, 1);
    this.sqV += (this.sqT - this.sq) * 620 * dt - this.sqV * 17 * dt; this.sq = clamp(this.sq + this.sqV * dt, .5, 1.5);
    // 대본이 정한 움직임의 가속도만큼 몸이 통째로 기우뚱한다: 출발하면 윗몸이 늦게 따라오고, 멈추면 앞으로 쏠렸다 돌아온다
    if (this.root.distanceTo(this.prev) > .35) { this.prev.copy(this.root); this.calm(); }
    const sv = this.root.clone().sub(this.prev).divideScalar(dt).clampLength(0, 8), acc = sv.clone().sub(this.pv).divideScalar(dt); this.pv.copy(sv); acc.y = 0; acc.clampLength(0, 45);
    const wt = 6.2832 * lerp(3.4, 1.5, l), zt = lerp(.75, .28, l), G = lerp(.5, 4.4, l), tl = this.tl, tw = this.tw;
    if (!this.P.ground) acc.set(0, 0, 0); tw.x += (-wt * wt * tl.x - 2 * zt * wt * tw.x - G * acc.z) * dt; tw.z += (-wt * wt * tl.z - 2 * zt * wt * tw.z + G * acc.x) * dt; tl.x = clamp(tl.x + tw.x * dt, -.5, .5); tl.z = clamp(tl.z + tw.z * dt, -.5, .5);
    this.vyaw += clamp(wrap(this.yaw - this.vyaw), -16 * dt, 16 * dt); this.vel.copy(sv); this.prev.copy(this.root);
    const [p, q, , legs] = this.goal(); this.legQ = legs; const old = this.R.pelvis.clone(); this.pel.copy(p); this.R.pelvis.copy(q); const dq = neg(q.clone().multiply(old.invert())); this.W.pelvis.set(dq.x, dq.y, dq.z).multiplyScalar(2 / dt).clampLength(0, 25);
    this.drive();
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
  /** 관절마다 '부모를 기준으로 한 자세'로 돌아오는 용수철. 부모가 돌면 자식도 같이 돌고, 그 위에서 조금 늦게 따라온다 */
  drive() {
    const dt = DT, P = this.clearEars(this.P), l = clamp(S.loose / 100, 0, 1), a = clamp(S.arm / 100, 0, 1);
    const bodyF = Math.exp(lerp(Math.log(2.2), Math.log(.45), l)), bodyZ = lerp(1.6, .6, l), armF = Math.exp(lerp(Math.log(1.3), Math.log(9), a)), armZ = lerp(.3, .75, a);
    for (const k of ORDER) {
      const d = PARTS[k]; if (!d.par) continue; const w = this.W[k], pw = this.W[d.par], pq = this.R[d.par], R = this.R[k];
      let rel = P[d.par].clone().invert().multiply(P[k]); if (LIM[k]) rel = clampRel(k, rel)[0];
      const ff = V(), pr = this.prevRel[k]; if (pr) { const dq = neg(rel.clone().multiply(pr.clone().invert())); ff.set(dq.x, dq.y, dq.z).multiplyScalar(2 / dt).clampLength(0, 14).applyQuaternion(pq); } this.prevRel[k] = rel;
      const f = d.g === 'arm' ? armF * d.f : d.g === 'leg' ? d.f : d.f * bodyF, z = d.g === 'arm' ? armZ * d.d : d.g === 'leg' ? d.d : Math.min(1, d.d * bodyZ);
      const kp = Math.min((6.2832 * f) ** 2 * (this.boost[k] ?? 1), 1500), kd = Math.min(2 * z * Math.sqrt(kp), 48);
      const ex = neg(pq.clone().multiply(rel).multiply(R.clone().invert())), n = Math.hypot(ex.x, ex.y, ex.z), s = n > 1e-6 ? 2 * Math.atan2(n, ex.w) / n : 2;
      w.x += (kp * ex.x * s - kd * (w.x - pw.x - ff.x)) * dt; w.y += (kp * ex.y * s - kd * (w.y - pw.y - ff.y)) * dt; w.z += (kp * ex.z * s - kd * (w.z - pw.z - ff.z)) * dt; w.clampLength(0, 30);
      const m = w.length(); if (m > 1e-6) R.premultiply(tq.setFromAxisAngle(tv.copy(w).divideScalar(m), m * dt)).normalize();
      if (LIM[k]) { const [r, over] = clampRel(k, pq.clone().invert().multiply(R)); if (over) { R.copy(pq).multiply(r); w.lerp(pw, .5); } }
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
const tq = Q(), tv = V();
