// 곰(받은 그림 a_bear, 모양 tools/fine/bear.py): 몸과 두 다리는 한 덩어리로 뼈를 따라 휘고, 머리·귀·눈·입·팔·꼬리·목도리는 따로 움직임. 고양이(Cat)와 같은 이름으로 다룸(x, y, face, want, go, tag, clip, feel, hold …)
import * as THREE from 'three';
import { unpack } from './look.js';
import { fineMat } from './fine.js';
import { at } from './world.js';
import { view, get } from './stage.js';
const lerp = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), V3 = (a) => new THREE.Vector3(...a), bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const BEARH = .92;      // 곰의 키(m). 고양이는 .5
let F = null, T = null, M = null, wait_ = null;
export const bearReady = () => (wait_ ??= get('data/fine_bear.json').then((J) => { F = unpack(J.geo); T = J.fit; F.Body.setAttribute('skinIndex', new THREE.BufferAttribute(bytes(J.geo.Body.ji), 4)); F.Body.setAttribute('skinWeight', new THREE.BufferAttribute(bytes(J.geo.Body.jw), 4, true)); }));
/** 벌어지는 입: 세로 줄마다 얼굴 겉면의 점들. open(0~1) */
function gape() {
  const L = T.gape, nx = L.length, nt = L[0].length, g = new THREE.BufferGeometry(), P = new Float32Array(nx * nt * 3), N = new Float32Array(nx * nt * 3), K = new Float32Array(nx * nt * 4), I = [], C = ['#5b2424', '#7a3030', '#e8928c'].map((c) => new THREE.Color(c));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) { const k = i * nt + j, u = Math.abs(i / (nx - 1) * 2 - 1), t = j / (nt - 1), c = t > .52 + .30 * u * u && u < .86 ? C[2] : t < .2 ? C[0] : C[1]; N.set([0, 0, 1], k * 3); K.set([c.r, c.g, c.b, 1], k * 4); if (i < nx - 1 && j < nt - 1) I.push(k, k + 1, k + nt, k + nt, k + 1, k + nt + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 4)); g.setIndex(I); const o = new THREE.Mesh(g, M.body); o.frustumCulled = false; o.visible = false; let was = -1;
  return { o, open(v) { v = Math.min(1, Math.max(0, v)); o.visible = v > .04; if (!o.visible || Math.abs(v - was) < .01) return; was = v; for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) { const q = j * v, a = Math.min(nt - 2, Math.floor(q)), f = q - a, A = L[i][a], B = L[i][a + 1]; for (let k = 0; k < 3; k++) P[(i * nt + j) * 3 + k] = A[k] + (B[k] - A[k]) * f; } g.attributes.position.needsUpdate = true; } };
}
/** 부품을 엮음. 움직이지 않는 인형으로도 씀 */
export function bearDoll(to = new THREE.Group()) {
  M ??= { body: fineMat('clay', null, { k: { k1: .05, p1: 14, k2: .09, p2: 5, fuzz: .04 } }), knit: fineMat('cloth', null, { k: { k1: 0, p1: 14, k2: .05, p2: 5, fuzz: .16 } }), shiny: fineMat('clay', null, { k: { k1: .30, p1: 44, k2: .14, p2: 8 } }), eye: fineMat('clay', null, { k: { k1: .30, p1: 120, k2: 0, p2: 8 } }) };
  const one = (n, m = 'body', cast = true) => { const o = new THREE.Mesh(F[n], M[m]); o.castShadow = cast; o.receiveShadow = true; return o; }, piv = ([x, y, z], ...L) => { const g = new THREE.Group(); g.position.set(x, y, z); for (const o of L) { o.position.set(-x, -y, -z); g.add(o); } return g; }, flip = (...L) => { const q = new THREE.Group(); q.scale.x = -1; q.add(...L); return q; };
  const torso = new THREE.Group(), root = new THREE.Bone(), bone = (p) => [1, -1].map((s) => { const b = new THREE.Bone(); b.position.set(p[0] * s, p[1], p[2]); root.add(b); return b; }), leg = bone(T.leg), sho = bone(T.arm), body = new THREE.SkinnedMesh(F.Body, M.body); body.castShadow = body.receiveShadow = true; body.frustumCulled = false; torso.add(root, body); body.bind(new THREE.Skeleton([root, ...leg, ...sho], [[0, 0, 0], ...[T.leg, T.arm].flatMap((p) => [p, [-p[0], p[1], p[2]]])].map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]))), new THREE.Matrix4());
  const arm = [piv(T.arm, one('Arm')), piv(T.arm, one('Arm'))], tail = piv(T.tail, one('Tail')); torso.add(arm[0], flip(arm[1]), tail);
  const t1 = piv(T.tail1, one('Tail1', 'knit')), t2 = piv(T.tail2, one('Tail2', 'knit')), scarf = new THREE.Group(); scarf.add(one('Scarf', 'knit'), t1, t2); torso.add(scarf);
  const neck = one('Neck'); neck.position.y = T.head[1] - .012; neck.visible = false; torso.add(neck);
  const head = new THREE.Group(), top = new THREE.Group(); head.position.set(...T.head); top.position.set(...T.head.map((v) => -v)); head.add(top); torso.add(head); const ear = [piv(T.ear, one('Ear')), piv(T.ear, one('Ear'))], mouth = gape(); top.add(one('Head'), one('Nose', 'shiny'), ear[0], flip(ear[1]), mouth.o);
  // 눈: 반지름 1 인 공을 얼굴에 판 구멍 방향으로 눌러 놓음
  const eye = [1, -1].map((k) => { const E = T.eye, f = ([x, y, z]) => V3([k * x, y, z]), n = f(E.n), Y = f(E.Y), X = new THREE.Vector3().crossVectors(Y, n), g = new THREE.Group(), ball = one('Eye' + (k > 0 ? 'L' : 'R'), 'eye', false), up = one('LidUp', 'body', false), low = one('LidLow', 'body', false), smile = one('Smile', 'body', false); smile.visible = false; for (const o of [up, low, smile]) o.rotation.order = 'ZYX'; const ax = X.clone().normalize(), ay = Y.clone().normalize(); g.matrixAutoUpdate = false; g.matrix.makeBasis(X.multiplyScalar(E.R[0]), Y.multiplyScalar(E.R[1]), n.multiplyScalar(E.R[2])).setPosition(f(E.c)); g.add(ball, up, low, smile); top.add(g); return { g, ball, up, low, smile, ax, ay, roll: 0 }; });
  to.add(torso);
  const D = { torso, head, top, body, leg, arm, /** 팔 하나를 돌림(어깨의 살도 함께). i = 0 은 +x 쪽 */ swing(i, x, z) { arm[i].rotation.set(x, 0, z); sho[i].rotation.set(x, 0, i ? -z : z); }, tail, ear, scarf, t1, t2, neck, eye, open: mouth.open, /** 눈꺼풀(라디안, 위로 +)과 눈길 */ slant: 0, lids(up, low, gx = 0, gy = 0, slant = 0) { this.slant = slant; for (const e of eye) { e.up.rotation.x = -up; e.low.rotation.x = -low; e.ball.rotation.set(gy, gx, 0); e.smile.visible = up < -.86; } }, /** 내려다보는 쪽에서 눈꺼풀 선이 눕게 돌림 */ level(p, y) { const d = V3([Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]); eye.forEach((e, i) => { const a = e.ax.y - d.y * e.ax.dot(d), b = e.ay.y - d.y * e.ay.dot(d), q = Math.max(-.4, Math.min(.4, Math.atan2(-a * Math.sign(b), Math.abs(b) + .15))); e.roll = q; e.low.rotation.z = e.smile.rotation.z = q; e.up.rotation.z = q - this.slant * (i ? -1 : 1); }); } }; D.lids(1.5, -1.5); return D;
}
/** 표정: 위 눈꺼풀, 아래 눈꺼풀, 고개(+ 는 숙임), 벌린 입, 눈꺼풀 기울기(+ 는 바깥쪽이 처짐) */
const FACE = { calm: [1.5, -1.5, 0, 0, 0], sad: [.62, -1.4, .30, 0, .50], joy: [-1.12, -1.2, -.08, .85, 0], wow: [1.6, -1.6, -.12, 1, 0], fluster: [.95, -1.5, 0, .45, .40], glare: [.42, -.85, .04, 0, -.42], smug: [.40, -.62, -.04, 0, -.12] };
export class Bear {
  constructor(world, scene, { x = 0, y = 0, face = 0 } = {}) {
    this.W = world; this.scene = scene; this.g = new THREE.Group(); this.b = new THREE.Group(); this.g.add(this.b); scene.add(this.g); this.d_ = bearDoll(this.b);
    Object.assign(this, { x, y, face, r: .24, h: null, base: null, lift: 0, tilt: 0, want: null, go: null, clip: null, talk: 0, up: 0, upTo: 0, sq: 0, ph: 0, mood: 'base', until: 0, blink: 2, puff: 0, neck: 0, sp: 0, size: 1, nod: 0, k: {}, f: [...FACE.calm], gx: 0, gy: 0, gl: 0, sw: 0, gape: 0 });
    this.d = { hit: ({ k = 1 } = {}) => { this.sq = .20 * k; }, arms: (v) => { this.upTo = v; }, object: this.b, feel: () => {} }; this.tick(0, 0);
  }
  tick(dt, t) {
    const D = this.d_, v = dt > 0 && this.px != null ? Math.min(6, Math.hypot(this.x - this.px, this.y - this.py) / dt) : 0; this.px = this.x; this.py = this.y; this.sp = lerp(this.sp, v, Math.min(1, dt * 12)); const g = this.base ?? (this.W.ground || this.W.hAt)(this.x, this.y); this.h = this.h == null || dt <= 0 ? g : lerp(this.h, g, 1 - Math.exp(-dt * 16));
    const w = Math.min(1, this.sp / .9), c = this.clip?.[0]; this.ph += dt * (4.2 + this.sp * 3.0) * (w > .05 ? 1 : 0); const s = Math.sin(this.ph), q = this.k, ez = (k) => (dt > 0 ? 1 - Math.exp(-dt * k) : 1), to = (n, val, k = 12) => (q[n] = lerp(q[n] ?? val, val, ez(k))); this.up = to('up', Math.max(this.upTo, c === 'Jump_Loop' ? .8 : 0), 9); this.sq *= Math.exp(-dt * 8); if (t > this.until) this.mood = 'base'; const m = this.mood;
    const dance = c === 'Dance_Loop' ? 1 : 0, push = to('push', c === 'Push_Loop' ? 1 : 0), A = to('dance', dance), wave = to('wave', c === 'Wave_Loop' ? 1 : 0), sit = to('sit', c === 'Sit_Loop' ? 1 : 0), sl = to('sleep', this.sleep ? 1 : 0, 4), dq = Math.sin(t * 7.2), br = Math.sin(t * (sl > .5 ? 1.5 : 2.3)) * (sl > .5 ? .022 : .012);
    this.g.position.copy(at(this.x, this.y, this.h + this.lift + Math.abs(s) * .035 * w + Math.abs(dq) * .06 * A - sit * .145 * this.size)); this.g.rotation.set(this.tilt, this.face, 0, 'YXZ'); this.g.scale.setScalar(this.size); const pf = 1 + this.puff, ph = 1 + this.puff * .22; this.b.scale.set((1 + this.sq * .6) * pf, (1 - this.sq) * ph, (1 + this.sq * .6) * pf); this.b.rotation.set(push * .16, A * dq * .10, s * .055 * w + A * dq * .10);
    D.torso.scale.set(1 + br * .5, 1 + br, 1 + br * .5); D.head.scale.set(1 / pf, 1 / ph / (1 + br), 1 / pf); D.head.position.y = T.head[1] + this.neck; D.neck.visible = this.neck > .004; D.neck.scale.set(1, this.neck + .03, 1); const talk = this.talk ? Math.abs(Math.sin(t * 12)) : 0, shy = m === 'fluster' ? Math.sin(t * 22) * .05 : 0;
    // 표정과 고개
    const K = FACE[m] || FACE.calm, f = this.f; for (let i = 0; i < 5; i++) f[i] = lerp(f[i], K[i], ez(i < 2 ? 18 : 8)); this.blink -= dt; if (this.blink < -.15) this.blink = 1.8 + Math.random() * 3.2; const closed = sl > .5, shut = closed || (this.blink < 0 && m !== 'joy'); this.gl -= dt; if (this.gl < 0) { this.gl = 1.5 + Math.random() * 2.8; this.tx = Math.random() < .5 ? 0 : (Math.random() - .5) * .30; } this.gx = lerp(this.gx, this.tx || 0, ez(14));
    D.lids(closed ? -.62 : shut ? -.34 : f[0], closed ? -.74 : shut ? -.42 : f[1], this.gx, this.gy, shut ? 0 : f[4]); const rel = wrap(view.yaw * Math.PI / 180 - this.face), see = Math.cos(rel) > -.2 ? 1 : 0; D.level((view.pit * Math.PI / 180 + f[2] + sl * .42) * see * .7, rel * see * .7); const wide = m === 'wow' ? 1.10 : 1; for (const e of D.eye) e.ball.scale.setScalar(lerp(e.ball.scale.x, wide, ez(16)));
    this.gape = lerp(this.gape, Math.max(this.talk ? .18 + .62 * talk : 0, f[3], closed ? .10 + .10 * Math.sin(t * 1.5) : 0), ez(18)); D.open(this.gape);
    D.head.rotation.set(f[2] + sl * .42 + push * -.12 + this.nod - talk * .07 + Math.sin(t * 1.1) * .02, shy + this.gx * .25, Math.sin(t * .8) * .035 - s * .04 * w - A * dq * .12 + to('hz', m === 'smug' ? .14 : 0, 8)); D.ear.forEach((e, i) => { e.rotation.z = this.sq * .7 + Math.sin(t * 1.3 + i * 2) * .02 - (m === 'sad' ? .20 : 0); });
    // 팔, 다리, 꼬리, 목도리
    const a = this.up, swing = s * .62 * w; D.arm.forEach((o, i) => { const k = i ? -1 : 1, wv = i ? wave : 0; D.swing(i, -push * 1.35 + k * swing * (1 - a) - sit * .5, a * 2.55 + wv * (2.15 + Math.sin(t * 9) * .32) + A * (1.5 + k * dq * .5) + Math.abs(br) * 1.5 + (m === 'wow' ? .5 : 0) * (1 - a)); });
    D.leg.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(k * s * .72 * w - sit * 1.45, 0, k * -1 * sit * .22 + A * dq * .08); }); D.tail.rotation.set(0, Math.sin(t * (m === 'joy' ? 15 : 3)) * (m === 'joy' ? .30 : .06), 0);
    this.sw = lerp(this.sw, s * .10 * w + A * dq * .16 + this.sq * .6, ez(6)); D.t1.rotation.set(-w * .10 - this.sq * .5 - sit * .10, 0, this.sw + Math.sin(t * 1.7) * .015); D.t2.rotation.set(-w * .08 - this.sq * .4 - sit * .10, 0, this.sw * .8 + Math.sin(t * 1.7 + 1) * .015);
  }
  turn(a, dt, k = 9) { this.face += wrap(a - this.face) * Math.min(1, dt * k); }
  faceTo(o) { return Math.atan2(o.x - this.x, -(o.y - this.y)); }
  feel(m, s = 2) { this.mood = m; this.until = (window.__clock || 0) + s; }
  hold(o) { if (this.held) { this.g.remove(this.held); this.held = null; } this.upTo = o ? 1 : 0; if (o) { this.held = o; o.position.set(0, BEARH + .02, .04); this.g.add(o); } }
  hide(v) { this.g.visible = !v; }
}
