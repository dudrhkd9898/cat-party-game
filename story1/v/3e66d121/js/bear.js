// 곰(사용자 그림): 뼈 일곱 개로 움직임. 고양이(Cat)와 같은 이름으로 다룸(x, y, face, want, go, tag, clip, feel, hold …)
import * as THREE from 'three';
import { clay } from './look.js';
import { at } from './world.js';
const lerp = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), U8 = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; };
export const BEARH = .92;      // 곰의 키(m). 고양이는 .5
export class Bear {
  constructor(world, scene, { x = 0, y = 0, face = 0 } = {}) {
    const G = world.G, D = G.Bear.userData.rig, g = G.Bear; if (!g.attributes.skinIndex) { g.setAttribute('skinIndex', new THREE.BufferAttribute(U8(D.ji), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(U8(D.jw), 4, true)); }
    this.W = world; this.scene = scene; this.g = new THREE.Group(); this.b = new THREE.Group(); this.g.add(this.b); scene.add(this.g); const [names, pos] = D.bones, B = this.B = {}; names.forEach((n) => { B[n] = new THREE.Bone(); B[n].name = n; }); const P = Object.fromEntries(names.map((n, i) => [n, new THREE.Vector3(...pos[i])])), UP = { chest: 'hip', head: 'chest', armL: 'chest', armR: 'chest', legL: 'hip', legR: 'hip' }; for (const n of names) { B[n].position.copy(P[n]); if (UP[n]) { B[n].position.sub(P[UP[n]]); B[UP[n]].add(B[n]); } } this.P0 = Object.fromEntries(names.map((n) => [n, B[n].position.clone()]));
    const m = this.m = new THREE.SkinnedMesh(g, clay('prop')); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.b.add(B.hip, m); this.b.updateMatrixWorld(true); m.bind(new THREE.Skeleton(names.map((n) => B[n])), new THREE.Matrix4());
    const c = G.BearEye.boundingBox.getCenter(new THREE.Vector3()), e = this.eye = new THREE.Group(), o = new THREE.Mesh(G.BearEye, clay('prop')); o.position.copy(c).negate(); e.add(o); e.position.copy(c).sub(P.head); B.head.add(e); this.lids = ['BearJoy', 'BearZzz'].map((n) => { const q = new THREE.Mesh(G[n], clay('prop')); q.position.copy(P.head).negate(); q.visible = false; B.head.add(q); return q; });
    Object.assign(this, { x, y, face, r: .24, h: null, base: null, lift: 0, tilt: 0, want: null, go: null, clip: null, talk: 0, up: 0, upTo: 0, sq: 0, ph: 0, mood: 'base', until: 0, blink: 2, puff: 0, neck: 0, sp: 0, size: 1, nod: 0, k: {} });
    this.d = { hit: ({ k = 1 } = {}) => { this.sq = .20 * k; }, arms: (v) => { this.upTo = v; }, object: this.b, feel: () => {} }; this.tick(0, 0);
  }
  tick(dt, t) {
    const v = dt > 0 && this.px != null ? Math.min(6, Math.hypot(this.x - this.px, this.y - this.py) / dt) : 0; this.px = this.x; this.py = this.y; this.sp = lerp(this.sp, v, Math.min(1, dt * 12)); const g = this.base ?? (this.W.ground || this.W.hAt)(this.x, this.y); this.h = this.h == null || dt <= 0 ? g : lerp(this.h, g, 1 - Math.exp(-dt * 16));
    const w = Math.min(1, this.sp / .9), c = this.clip?.[0], B = this.B; this.ph += dt * (4.2 + this.sp * 3.0) * (w > .05 ? 1 : 0); const s = Math.sin(this.ph), q = this.k, to = (n, val, k = 12) => (q[n] = lerp(q[n] ?? val, val, dt > 0 ? 1 - Math.exp(-dt * k) : 1)); this.up = to('up', Math.max(this.upTo, c === 'Jump_Loop' ? .8 : 0), 9); this.sq *= Math.exp(-dt * 8); if (t > this.until) this.mood = 'base'; const m = this.mood;
    const dance = c === 'Dance_Loop' ? 1 : 0, push = to('push', c === 'Push_Loop' ? 1 : 0), D = to('dance', dance), wave = to('wave', c === 'Wave_Loop' ? 1 : 0), sit = to('sit', c === 'Sit_Loop' ? 1 : 0), sl = to('sleep', this.sleep ? 1 : 0, 4), dq = Math.sin(t * 7.2), br = Math.sin(t * (sl > .5 ? 1.5 : 2.3)) * (sl > .5 ? .022 : .012);
    this.g.position.copy(at(this.x, this.y, this.h + this.lift + Math.abs(s) * .035 * w + Math.abs(dq) * .06 * D - sit * .16 * this.size)); this.g.rotation.set(this.tilt, this.face, 0, 'YXZ'); this.g.scale.setScalar(this.size); const pf = 1 + this.puff, ph = 1 + this.puff * .22; this.b.scale.set((1 + this.sq * .6) * pf, (1 - this.sq) * ph, (1 + this.sq * .6) * pf); this.b.rotation.set(push * .16, D * dq * .10, s * .055 * w + D * dq * .10);
    B.chest.scale.set(1, 1 + br, 1); B.head.scale.set(1 / pf, 1 / ph / (1 + br), 1 / pf); B.head.position.copy(this.P0.head); B.head.position.y += this.neck; const talk = this.talk ? Math.abs(Math.sin(t * 12)) : 0, shy = m === 'fluster' ? Math.sin(t * 22) * .05 : 0;
    B.head.rotation.set(to('hx', (m === 'sad' ? .30 : m === 'wow' ? -.12 : m === 'joy' ? -.08 : 0) + sl * .42 + push * -.12 + this.nod, 8) - talk * .07 + Math.sin(t * 1.1) * .02, shy, Math.sin(t * .8) * .035 - s * .04 * w - D * dq * .12 + to('hz', m === 'smug' ? .14 : 0, 8));
    const a = this.up, swing = s * .62 * w; for (const [n, k] of [['armL', 1], ['armR', -1]]) { const wv = n === 'armR' ? wave : 0; B[n].rotation.set(-push * 1.35 + k * swing * (1 - a) - sit * .5, 0, k * (a * 2.55 + wv * (2.15 + Math.sin(t * 9) * .32) + D * (1.5 + k * dq * .5) + Math.abs(br) * 1.5 + (m === 'wow' ? .5 : 0) * (1 - a))); }
    for (const [n, k] of [['legL', -1], ['legR', 1]]) B[n].rotation.set(k * s * .72 * w - sit * 1.45, 0, k * -1 * sit * .22 + D * dq * .08);
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.6 + Math.random() * 3; const joy = m === 'joy' && sl < .5, zz = sl > .5; this.lids[0].visible = joy; this.lids[1].visible = zz; this.eye.visible = !joy && !zz; const ey = to('ey', this.blink < 0 ? .09 : m === 'wow' ? 1.28 : m === 'glare' ? .62 : m === 'sad' ? .8 : 1, 30); this.eye.scale.set(m === 'wow' ? 1.12 : 1, ey, 1);
  }
  turn(a, dt, k = 9) { this.face += wrap(a - this.face) * Math.min(1, dt * k); }
  faceTo(o) { return Math.atan2(o.x - this.x, -(o.y - this.y)); }
  feel(m, s = 2) { this.mood = m; this.until = (window.__clock || 0) + s; }
  hold(o) { if (this.held) { this.g.remove(this.held); this.held = null; } this.upTo = o ? 1 : 0; if (o) { this.held = o; o.position.set(0, BEARH + .02, .04); this.g.add(o); } }
  hide(v) { this.g.visible = !v; }
}
