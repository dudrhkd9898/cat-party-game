// 불독(받은 그림 14, 모양 tools/fine/dog.py): 네 발로 선 몸은 한 덩어리이고 다리 뼈를 따라 휨. 머리·귀·눈·턱·꼬리·방울은 따로 움직임
import * as THREE from 'three';
import { unpack } from './look.js';
import { fineMat } from './fine.js';
import { at } from './world.js';
import { view, get, height } from './stage.js';
const lerp = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), V3 = (a) => new THREE.Vector3(...a), bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
let F = null, T = null, M = null, wait_ = null;
export const dogReady = () => (wait_ ??= get('data/fine_dog.json').then((J) => { F = unpack(J.geo); T = J.fit; F.Body.setAttribute('skinIndex', new THREE.BufferAttribute(bytes(J.geo.Body.ji), 4)); F.Body.setAttribute('skinWeight', new THREE.BufferAttribute(bytes(J.geo.Body.jw), 4, true)); }));
/** 부품을 엮음. 움직이지 않는 인형으로도 씀 */
export function dogDoll(to = new THREE.Group()) {
  M ??= { body: fineMat('clay', null, { k: { k1: .05, p1: 14, k2: .08, p2: 5, fuzz: .03 } }), shiny: fineMat('clay', null, { k: { k1: .26, p1: 44, k2: .12, p2: 8 } }), eye: fineMat('clay', null, { k: { k1: .32, p1: 120, k2: 0, p2: 8 } }) };
  const one = (n, m = 'body', cast = true) => { const o = new THREE.Mesh(F[n], M[m]); o.castShadow = cast; o.receiveShadow = true; return o; }, piv = ([x, y, z], ...L) => { const g = new THREE.Group(); g.position.set(x, y, z); for (const o of L) { o.position.set(-x, -y, -z); g.add(o); } return g; }, flip = (...L) => { const q = new THREE.Group(); q.scale.x = -1; q.add(...L); return q; };
  // 몸과 다리 뼈: 1~4 위(앞 오른쪽, 앞 왼쪽, 뒤 오른쪽, 뒤 왼쪽), 5~8 아래
  const torso = new THREE.Group(), root = new THREE.Bone(), bones = [root], at_ = [[0, 0, 0]]; for (const L of [T.up, T.low]) for (const i of [0, 1]) for (const s of [1, -1]) { bones.push(new THREE.Bone()); at_.push([L[i][0] * s, L[i][1], L[i][2]]); }
  for (let i = 1; i < 9; i++) { const p = i > 4 ? i - 4 : 0; bones[p].add(bones[i]); bones[i].position.set(...at_[i].map((v, k) => v - at_[p][k])); }
  const body = new THREE.SkinnedMesh(F.Body, M.body); body.castShadow = body.receiveShadow = true; body.frustumCulled = false; torso.add(root, body); body.bind(new THREE.Skeleton(bones, at_.map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]))), new THREE.Matrix4());
  const head = new THREE.Group(), top = new THREE.Group(); head.position.set(...T.neck); top.position.set(...T.neck.map((v) => -v)); head.add(top); const collar = piv(T.neck, one('Collar', 'shiny')); torso.add(head, collar);
  const jaw = piv(T.jaw, one('Jaw')); top.add(one('Head'), one('Lips'), one('Mouth', 'body', false), one('Nose', 'shiny'), jaw); const ea = piv(T.ear, one('Ear')), eb = piv(T.ear, one('Ear')); top.add(ea, flip(eb));
  const tag = piv(T.tag, one('Tag', 'shiny')), ring = piv(T.ring, one('Ring', 'shiny'), tag); tag.position.set(...T.tag.map((v, i) => v - T.ring[i])); torso.add(ring); const tail = piv(T.tail, one('Tail')); torso.add(tail);
  // 눈: 반지름 1 인 공을 얼굴에 판 구멍 방향으로 눌러 놓음
  const eye = [1, -1].map((k) => { const E = T.eye, f = ([x, y, z]) => V3([k * x, y, z]), n = f(E.n), Y = f(E.Y), X = new THREE.Vector3().crossVectors(Y, n), g = new THREE.Group(), q = k > 0 ? 'L' : 'R', ball = one('Eye' + q, 'eye', false), up = one('LidUp' + q, 'body', false), low = one('LidLow' + q, 'body', false), smile = one('Smile', 'body', false); smile.visible = false; for (const o of [up, low, smile]) o.rotation.order = 'ZYX'; const ax = X.clone().normalize(), ay = Y.clone().normalize(); g.matrixAutoUpdate = false; g.matrix.makeBasis(X.multiplyScalar(E.R[0]), Y.multiplyScalar(E.R[1]), n.multiplyScalar(E.R[2])).setPosition(f(E.c)); g.add(ball, up, low, smile); top.add(g); return { ball, up, low, smile, ax, ay, roll: 0 }; });
  const brow = [1, -1].map((k) => { const g = piv(T.brow.c, one('Brow')), a = V3(T.brow.n); top.add(k > 0 ? g : flip(g)); return (turn, rise) => { g.quaternion.setFromAxisAngle(a, -turn); g.position.set(T.brow.c[0], T.brow.c[1] + rise, T.brow.c[2] - rise * .3); }; });
  to.add(torso);
  const D = { torso, head, top, jaw, collar, brow, eye, tag, ring, tail, ear: [ea, eb], up: bones.slice(1, 5), low: bones.slice(5), /** 눈꺼풀(라디안, 위로 +)과 눈길 */ lids(up, low, gx = 0, gy = 0) { for (const e of eye) { e.up.rotation.x = -up; e.low.rotation.x = -low; e.ball.rotation.set(gy, gx, 0); e.smile.visible = up < -.86; } }, /** 내려다보는 쪽에서 눈꺼풀 선이 눕게 돌림(대왕 갈매기와 같음) */ level(p, y) { const d = V3([Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]); eye.forEach((e, i) => { const a = e.ax.y - d.y * e.ax.dot(d), b = e.ay.y - d.y * e.ay.dot(d), q = Math.max(-.4, Math.min(.4, Math.atan2(-a * Math.sign(b), Math.abs(b) + .15))); e.roll = q; e.up.rotation.z = e.low.rotation.z = e.smile.rotation.z = q; }); } }; D.lids(1.02, -1.14); return D;
}
/** 표정: 위 눈꺼풀, 아래 눈꺼풀, 눈썹 기울기(+ 는 안쪽이 올라감), 눈썹 높이, 고개(+ 는 숙임), 벌린 입 */
const FACE = { calm: [1.02, -1.14, 0, 0, 0, 0], sad: [.42, -1.0, .30, .006, .20, 0], joy: [-1.12, -1.2, .05, .022, -.10, .55], wow: [1.25, -1.2, .10, .036, -.14, .85], fluster: [1.2, -1.2, .34, .026, 0, .25], glare: [.52, -.80, -.62, -.012, .06, 0], smug: [.40, -.62, -.20, .010, -.08, 0] };
/** 불독: 네 발로 뒤뚱뒤뚱 걷고, 꼬리를 흔듦. sleep = 1 이면 배를 깔고 엎드려 앞발에 턱을 괴고 잠. roll 은 옆으로 구르는 각 */
export class Dog {
  constructor(W, scene, { x = 0, y = 0, face = 0 } = {}) { this.g = new THREE.Group(); this.b = new THREE.Group(); this.g.add(this.b); scene.add(this.g); this.d_ = dogDoll(this.b); Object.assign(this, { x, y, face, r: .56, want: null, go: null, sleep: 0, lift: 0, nod: 0, sq: 0, zz: 0, ph: 0, step: 0, roll: 0, blink: 2, mood: null, md: 0, wag: 0, gape: 0, bow: 0, f: [...FACE.calm], gx: 0, gy: 0, gl: 0, sw: 0 }); this.tick(0, 0); }
  tick(dt, t) {
    const D = this.d_, v = dt > 0 && this.px != null ? Math.min(4, Math.hypot(this.x - this.px, this.y - this.py) / dt) : 0, ease = (k) => Math.min(1, dt * k); this.px = this.x; this.py = this.y; this.sq *= Math.exp(-dt * 7); this.zz = lerp(this.zz, this.sleep, ease(3.2)); const z = this.zz, up = 1 - z; this.step = lerp(this.step, v > .06 && z < .4 ? 1 : 0, ease(9)); this.ph += dt * (v > .06 ? 6.2 + v * 1.9 : 0); this.md -= dt; if (this.md <= 0) this.mood = null;
    const k = this.step, S1 = Math.sin(this.ph), C1 = Math.cos(this.ph), br = Math.sin(t * (z > .5 ? 1.5 : 2.2)) * (.010 + .020 * z), q = this.sq, big = Math.min(1, v / 2.4);
    this.g.position.copy(at(this.x, this.y, height(this.x, this.y) + this.lift)); this.g.rotation.y = this.face; this.b.scale.set(1 + q * .4, 1 - q, 1 + q * .4); this.b.rotation.z = this.roll; const c0 = lerp(.78, .455, z), ro = this.roll; this.b.position.set(c0 * Math.sin(ro), c0 * (1 - Math.cos(ro)) + .07 * Math.abs(Math.sin(ro)), 0);
    // 몸: 걸을 때 옆으로 뒤뚱, 잘 때는 배를 깔고 엎드림
    D.torso.position.y = -.325 * z + Math.abs(S1) * .030 * k * (1 + big); D.torso.rotation.set(.05 * z + Math.sin(this.ph * 2) * .02 * k, Math.sin(this.ph) * .04 * k, S1 * .055 * k); D.torso.scale.set(1 + br, 1 + br * (z > .5 ? 1.2 : .6), 1);
    // 다리: 앞 오른쪽과 뒤 왼쪽, 앞 왼쪽과 뒤 오른쪽이 짝
    const air = Math.min(1, Math.max(0, this.lift - .10) * 3) * up; [0, 1, 2, 3].forEach((i) => { const s = (i === 0 || i === 3) ? 1 : -1, front = i < 2, sw = s * S1, lf = Math.max(0, s * C1); D.up[i].rotation.set(up * (-sw * (.35 + .15 * big) * k + (front ? -.45 : .5) * air) + z * (front ? -1.44 : 1.39), 0, z * (front ? (i % 2 ? -.10 : .10) : (i % 2 ? -.22 : .22))); D.low[i].rotation.x = up * (lf * (front ? .75 : .55) * k + (front ? .7 : .4) * air) + z * (front ? .06 : -.10); });
    // 표정
    const K = FACE[this.mood] || FACE.calm, f = this.f; for (let i = 0; i < 6; i++) f[i] = lerp(f[i], K[i], ease(i < 2 ? 15 : 9)); this.blink -= dt; if (this.blink < -.16) this.blink = 2.4 + Math.random() * 3.6; const closed = this.shut ?? z > .5, shut = closed || (this.blink < 0 && this.mood !== 'joy') ? 1 : 0; this.lid = lerp(this.lid ?? 0, closed ? 1 : 0, ease(8)); this.gl -= dt; if (this.gl < 0) { this.gl = 1.5 + Math.random() * 2.8; this.tx = Math.random() < .5 ? 0 : (Math.random() - .5) * .34; this.ty = this.mood === 'sad' ? .14 : 0; } this.gx = lerp(this.gx, this.tx || 0, ease(14)); this.gy = lerp(this.gy, this.ty || 0, ease(14));
    D.lids(closed ? lerp(f[0], -.92, this.lid) : shut ? -.55 : f[0], closed ? lerp(f[1], -.98, this.lid) : shut ? -.62 : f[1], this.gx, this.gy); const see = Math.cos(wrap(view.yaw * Math.PI / 180 - this.face)) > -.2 ? 1 : 0; D.level((view.pit * Math.PI / 180 + this.bow) * see * .7, wrap(view.yaw * Math.PI / 180 - this.face) * see * .7); D.brow.forEach((b) => b(f[2], f[3] - (shut ? .004 : 0)));
    const talk = this.talk ? .5 + .5 * Math.sin(t * 12) * Math.sin(t * 4.7 + 1) : 0; this.gape = lerp(this.gape, Math.max(talk * .8, f[5], closed && z > .5 ? .16 + .16 * Math.sin(t * 1.5) : 0), ease(18)); D.jaw.rotation.x = this.gape * .20; D.jaw.position.y = T.jaw[1] - this.gape * .020;
    this.bow = lerp(this.bow, f[4] + this.nod - talk * .06 + z * .52, ease(8)); D.head.rotation.set(this.bow + Math.sin(this.ph * 2 + .7) * .035 * k, Math.sin(t * .41 + 1) * .09 * (1 - k) * up + this.gx * .2 * up, Math.sin(t * .33) * .03 * up - S1 * .04 * k); D.head.position.y = T.neck[1]; D.collar.rotation.x = Math.max(0, this.bow) * .42; D.collar.position.y = T.neck[1] - .022 * z;
    // 귀는 늦게 따라 흔들리고, 꼬리는 기분만큼 흔듦
    const flop = Math.sin(this.ph * 2 - .9) * .10 * k + q * .8 + (this.mood === 'wow' ? .16 : this.mood === 'sad' ? -.12 : 0); D.ear.forEach((e, i) => { e.rotation.z = flop + Math.sin(t * 1.1 + i * 2) * .012; e.rotation.x = -flop * .4; }); this.wag = lerp(this.wag, z > .5 ? .05 : this.mood === 'joy' ? 1 : this.mood === 'sad' ? .02 : .34, ease(4)); D.tail.rotation.set(this.mood === 'sad' ? -.5 : 0, Math.sin(t * (6 + 9 * this.wag)) * .62 * this.wag, 0);
    this.sw = lerp(this.sw, S1 * .22 * k + q, ease(6)); D.ring.rotation.set(z * .9, 0, 0); D.tag.rotation.set(Math.sin(t * 2.1) * .05 * up + .10 * k * Math.sin(this.ph * 2), 0, this.sw);
  }
  turn(a, dt, k = 7) { this.face += wrap(a - this.face) * Math.min(1, dt * k); }
  faceTo(o) { return Math.atan2(o.x - this.x, -(o.y - this.y)); }
  /** 표정: joy 웃는 눈과 헥헥 · sad · wow · fluster · glare · smug */
  feel(m, s = 2) { this.sq = .13; if (!m) return; this.mood = FACE[m] ? m : null; this.md = s || 2; }
  /** 등이나 머리 위의 한 자리 [옆, 높이, 앞뒤](몸 자리, 미터) → {x, y, h} */
  spot(p) { this.g.updateMatrixWorld(true); const q = this.d_.torso.localToWorld(new THREE.Vector3(...p)); return { x: q.x, y: -q.z, h: q.y }; }
  hide(v) { this.g.visible = !v; }
}
