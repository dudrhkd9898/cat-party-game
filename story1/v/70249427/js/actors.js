// 고양이(냥봉섬 half 고양이 그대로), 섬지기 차림, 갈매기
import * as THREE from 'three';
import { loadHalf, makeHalfDoll } from '../nb/half/doll.js';
import { clay, tinted, unpack } from './look.js';
import { loadFine, drape, fineMat } from './fine.js';
import { at } from './world.js';
import { SHAPE } from './co.js';
import { view, get } from './stage.js';
export const KIND = { 치즈: 'orange', 삼색이: 'calico', 까망이: 'hood', 회색이: 'fold_gray', 크림이: 'fold_cream', 하양이: 'fold_white', 모래: 'sand', 턱시도: 'tux', 섬지기: 'manul' };
export const SIZE = .5, S = SIZE / 1.24;      // 고양이 키 0.5m
const lerp = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export { loadHalf };

/** 고양이 한 마리. 자리는 (x, y), 보는 쪽 face = 라디안(0 = 화면 앞, 커지면 오른쪽) */
export class Cat {
  constructor(world, scene, kind, { x = 0, y = 0, face = 0, r = .17 } = {}) {
    this.W = world; this.kind = kind; this.d = makeHalfDoll({}, kind); this.g = new THREE.Group(); this.g.add(this.d.object); this.d.object.scale.setScalar(S); scene.add(this.g); Object.assign(this, { x, y, face, r, h: null, sp: 0, clip: null, lift: 0, tilt: 0, busy: false }); this.to = null; this.place();
  }
  place(dt = 0) { const g = this.base ?? (this.W.ground || this.W.hAt)(this.x, this.y); this.h = this.h == null || dt <= 0 ? g : lerp(this.h, g, 1 - Math.exp(-dt * 16)); this.g.position.copy(at(this.x, this.y, this.h + this.lift)); this.g.rotation.set(this.tilt, this.face, 0, 'YXZ'); }
  /** 그리기 한 장면. 움직인 만큼 걷기·달리기를 고름 */
  tick(dt, t) {
    const v = dt > 0 && this.px != null ? Math.min(6, Math.hypot(this.x - this.px, this.y - this.py) / dt) : 0; this.px = this.x; this.py = this.y; this.sp = lerp(this.sp, v, Math.min(1, dt * 12)); this.place(dt);
    const q = this.clip ? [[this.clip[0], this.clip[1] == null ? t : this.clip[1], 1]] : this.sp > 1.25 ? [['Jog_Fwd_Loop', t, 1]] : this.sp > .06 ? [['Walk_Loop', t, 1]] : [['Idle_Loop', t, 1]]; this.d.poseMix(q);
  }
  /** 그쪽을 봄(부드럽게) */
  turn(a, dt, k = 12) { this.face += wrap(a - this.face) * Math.min(1, dt * k); }
  faceTo(o) { return Math.atan2(o.x - this.x, -(o.y - this.y)); }
  feel(m, s, o) { this.d.feel(m, s, o); }
  /** 손에 든 물건: 두 팔을 들고 머리 위에 */
  hold(o) { if (this.held) { this.g.remove(this.held); this.held = null; } this.d.arms(o ? 1 : 0); if (o) { this.held = o; o.position.set(0, .56, .02); this.g.add(o); } }
  hide(v) { this.g.visible = !v; }
}

/** 머리 위의 표시(파랑 동그라미·노랑 세모·초록 네모): 누가 누구인지 멀리서도 보이게 */
export function badge(cat, slot, scene, big) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; g.lineJoin = 'round'; g.fillStyle = SHAPE[slot].c; g.strokeStyle = '#ffffff'; g.lineWidth = 20; g.beginPath(); if (slot === 0) g.arc(64, 64, 40, 0, 7); else if (slot === 1) { g.moveTo(64, 20); g.lineTo(112, 104); g.lineTo(16, 104); g.closePath(); } else g.roundRect(26, 26, 76, 76, 10); g.stroke(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, fog: false, transparent: true })); s.scale.setScalar(big ? .24 : .17); s.renderOrder = 20; scene.add(s); cat.slot = slot; cat.mark = s;
  // 풍선: 늦은 고양이가 친구들에게 날아올 때만 보임
  const b = new THREE.Group(), o = new THREE.Mesh(tinted(new THREE.SphereGeometry(.17, 24, 18), SHAPE[slot].c), clay('prop')), r = new THREE.Mesh(tinted(new THREE.CylinderGeometry(.004, .004, .34, 5), '#ffffff'), clay('prop')); o.position.y = .98; o.scale.y = 1.15; r.position.y = .64; b.add(o, r); b.visible = false; cat.g.add(b); cat.balloon = b;
  const old = cat.tick.bind(cat); cat.tick = (dt, q) => { old(dt, q); s.visible = cat.g.visible && !document.body.classList.contains('shop_'); s.position.copy(cat.g.position); s.scale.setScalar(Math.min(big ? .25 : .19, Math.max(.11, view.w * (big ? .037 : .031)))); s.position.y += (cat.held ? 1.08 : cat.tilt < -1 ? .52 : .56 + s.scale.x * .62 + (cat.top || 0)) + (cat.fly ? .7 : 0); b.visible = !!cat.fly; }; return cat;
}
/** 섬지기: 마눌 고양이 + 망토·안경·지팡이(사용자 그림) */
export function dressGuard(cat) {
  const B = cat.d.B, st = new THREE.Group(); let sway = null; st.position.set(-.392, 0, .235); cat.d.object.add(st); cat.staff = st;
  // 부품마다 따로인 또렷한 옷(tools/fine). 얼굴이 정면인 자세의 뼈 자리(fit)에 맞춰 붙임
  loadFine('fine_guard').then(({ G, fit, mat }) => { const put = (to, name, kind, at) => { const o = new THREE.Mesh(G[name], mat(kind)); o.castShadow = kind !== 'lamp'; o.receiveShadow = kind !== 'lamp'; if (at) { o.matrixAutoUpdate = false; o.matrix.copy(new THREE.Matrix4().fromArray(at).invert()); } to.add(o); return o; }; sway = drape(cat, G.GuardCape, mat('cloth'), fit); put(B.spine_03, 'GuardBadge', 'metal', fit.spine_03); put(B.Head, 'GuardGlasses', 'metal', fit.Head); put(st, 'GuardStaff', 'wood'); put(st, 'GuardLamp', 'lamp'); });
  // 오른손이 지팡이를 잡음
  const old = cat.tick.bind(cat), p = new THREE.Vector3(), h = { legs: [0, 0], nod: 0, look: 0, free: 0, pull: 0, pitch: 0, tuck: 0, lay: 0 }; cat.tick = (dt, t) => { old(dt, t); if (sway) { cat.g.updateMatrixWorld(); sway(); } st.visible = !cat.held; if (cat.held) { cat.d.hang(null, null); return; } st.rotation.x = Math.sin(t * 9) * .10 * Math.min(1, cat.sp); cat.g.updateMatrixWorld(); st.localToWorld(p.set(-.038, .50, .0)); cat.d.object.grip = { l: null, r: p.clone(), k: 1 }; };
  return cat;
}
/** 망토와 안경을 맞춘 자세(숨쉬는 자세)에서 뼈의 자리 */
export const IDLE = {"neck_01": [0.9983, 0.0003, -0.057, 0, 0.0002, 0.9999, 0.0104, 0, 0.057, -0.0104, 0.9982, 0, 0.0002, 0.6422, 0.0067, 1], "spine_03": [0.9995, -0.0, -0.0301, 0, 0.0006, 0.9998, 0.0196, 0, 0.0301, -0.0196, 0.9994, 0, 0.0001, 0.5229, 0.0025, 1], "Head": [0.9963, -0.002, -0.086, 0, 0.0007, 0.9999, -0.0151, 0, 0.086, 0.015, 0.9962, 0, 0.0001, 0.7376, 0.005, 1]};

/** 닭: 맷돌에서 나온 친구. 걷고, 콕콕 쪼고, 폴짝 뜀. host 를 주면 그 물건(뗏목 돛대 등) 위에 올라탐 */
export class Hen {
  constructor(world, scene, { x = 0, y = 0, face = 0 } = {}) {
    this.W = world; this.g = new THREE.Group(); this.b = new THREE.Group(); this.g.add(this.b); scene.add(this.g); this.d_ = henDoll(this.b); Object.assign(this, { scene, x, y, face, r: .14, h: 0, lift: 0, base: null, nod: 0, sq: 0, want: null, go: null, host: null, size: 1, ph: 0, blink: 1.5, mood: null, md: 0, flap: 0, wing: 0, beat: 0, step: 0 }); this.tick(0, 0);
  }
  tick(dt, t) {
    const D = this.d_, v = dt > 0 && this.px != null ? Math.min(4, Math.hypot(this.x - this.px, this.y - this.py) / dt) : 0, ease = (k) => Math.min(1, dt * k); this.px = this.x; this.py = this.y; this.step = lerp(this.step, v > .06 ? 1 : 0, ease(12)); this.ph += dt * (v > .06 ? 9 + v * 3 : 0);
    const S1 = Math.sin(this.ph), k = this.step, air = this.host ? 0 : this.lift > .05 ? 1 : 0, st = Math.abs(S1) * .012 * k, br = Math.sin(t * 2.6) * .010; this.sq *= Math.exp(-dt * 8); this.md -= dt; if (this.md <= 0) this.mood = null; this.flap = Math.max(0, this.flap - dt);
    if (!this.host) { this.g.position.copy(at(this.x, this.y, (this.base ?? (this.W.ground || this.W.hAt)(this.x, this.y)) + this.lift + st)); this.g.rotation.set(0, this.face, 0); } this.g.scale.setScalar(this.size); this.b.scale.set(1 + this.sq * .5 - br, 1 + br - this.sq, 1 + this.sq * .5 - br);
    // 다리와 몸: 뒤뚱뒤뚱
    D.leg[0].rotation.x = S1 * .62 * k - air * .5; D.leg[1].rotation.x = -S1 * .62 * k - air * .35; D.leg[0].position.y = HEN.hip[1] + Math.max(0, Math.cos(this.ph)) * .014 * k; D.leg[1].position.y = HEN.hip[1] + Math.max(0, -Math.cos(this.ph)) * .014 * k; D.torso.rotation.set(.05 * k + (this.nod || 0) * .35, 0, S1 * .055 * k);
    // 고개: 걸을 때 앞뒤로 까딱, 말할 때 부리를 엶, 가끔 갸웃
    const talk = this.talk ? .5 + .5 * Math.sin(t * 15) * Math.sin(t * 6.1 + 1) : 0, wow = this.mood === 'wow' ? 1 : 0, low = this.mood === 'sad' ? 1 : 0, q = Math.sin(t * .37 + 1) * Math.sin(t * .9), look = k < .3 && !this.talk ? Math.max(0, Math.abs(q) - .55) * Math.sign(q) : 0; this.gape = lerp(this.gape || 0, Math.max(talk, wow * .8), ease(22)); this.tip = lerp(this.tip || 0, low * .22 + (this.talk ? -.07 * talk : 0) - (this.mood === 'joy' ? .10 : 0) + (this.nod || 0) * .65, ease(14)); this.lk = lerp(this.lk || 0, look, ease(7));
    D.head.rotation.set(this.tip, this.lk * .9, this.lk * .55); D.head.position.set(0, HEN.neck, Math.sin(this.ph * 2 + .6) * .011 * k); D.jaw.rotation.x = this.gape * .42;
    // 눈: 깜빡임, 웃는 눈, 놀란 눈, 처진 눈
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.8 + Math.random() * 3; const joy = this.mood === 'joy', shut = !joy && this.blink < 0; D.eyes.visible = !joy && !shut; D.joy.visible = joy; D.shut.visible = shut; D.lids.forEach((o, i) => { o.visible = D.eyes.visible && this.mood === ['smug', 'sad', 'glare'][i]; });
    // 날개: 접었다가 기쁘거나 놀라거나 뛰어오르면 펴서 파닥임
    this.beat += dt * 22; this.wing = lerp(this.wing, this.flap > 0 || air ? 1 : 0, ease(12)); const w = this.wing, fl = Math.sin(this.beat) * .50; D.fold.forEach((o, i) => { o.visible = w < .5; o.rotation.set(0, 0, .02 + Math.abs(br) * 2 + S1 * (i ? -1 : 1) * .05 * k + w * 1.2); }); D.wing.forEach((o) => { o.visible = w >= .5; o.scale.setScalar(.5 + .5 * w); o.rotation.set(0, .10, -.05 + fl * w); });
  }
  turn(a, dt, k = 12) { this.face += wrap(a - this.face) * Math.min(1, dt * k); }
  faceTo(o) { return Math.atan2(o.x - this.x, -(o.y - this.y)); }
  /** 표정: joy 웃는 눈과 날갯짓 · wow 부리를 벌리고 날갯짓 · sad 눈꺼풀이 처짐 · glare · smug */
  feel(m, s = 2) { this.sq = .22; if (!m) return; this.mood = m; this.md = s || 2; if (m === 'joy' || m === 'wow') this.flap = Math.min(1.1, this.md); }
  /** 다른 물건에 올라탐(null 이면 내려옴) */
  ride(host, p = [0, 0, 0], ry = 0) { this.host = host; (host || this.scene).add(this.g); if (host) { this.g.position.set(...p); this.g.rotation.set(0, ry, 0); } }
  hide(v) { this.g.visible = !v; }
}
const HEN = { hip: [.03476, .05143, -.02286], neck: .1660, sh: [.0720, .1500, .002], jaw: [.2075, .066] };
/** 닭의 부품(tools/fine/hen.py)을 엮음. 머리·목·몸·꼬리는 이어진 한 덩어리이고 머리 뼈를 따라 휨. 움직이지 않는 인형으로도 씀 */
export function henDoll(to = new THREE.Group()) {
  const F = henF, M = henM ??= { body: fineMat('clay', null, { k: { k1: .05, p1: 14, k2: .10, p2: 5, fuzz: .04 } }), shiny: fineMat('clay', null, { k: { k1: .22, p1: 40, k2: .12, p2: 8 } }), eye: fineMat('clay', null, { k: { k1: .30, p1: 120, k2: 0, p2: 8 } }) }, one = (n, m = 'body') => { const o = new THREE.Mesh(F[n], M[m]); o.castShadow = o.receiveShadow = true; return o; }, piv = ([x, y, z], ...L) => { const g = new THREE.Group(); g.position.set(x, y, z); for (const o of L) { o.position.set(-x, -y, -z); g.add(o); } return g; }, flip = (g) => { const q = new THREE.Group(); q.scale.x = -1; q.add(g); return q; };
  const n = HEN.neck, head = new THREE.Bone(), root = new THREE.Bone(), body = new THREE.SkinnedMesh(F.HenBody, M.body), torso = new THREE.Group(); head.position.y = n; body.castShadow = body.receiveShadow = true; body.frustumCulled = false; root.add(head); torso.add(root, body); body.bind(new THREE.Skeleton([root, head], [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(0, -n, 0)]), new THREE.Matrix4());
  const face = (o) => { o.position.y = -n; head.add(o); return o; }; face(one('HenComb')); face(one('HenWattle')); face(one('HenBeak', 'shiny')); const [jy, jz] = HEN.jaw, jaw = piv([0, jy, jz], one('HenJaw', 'shiny')); jaw.position.y -= n; head.add(jaw); const eyes = face(one('HenEyes', 'eye')), lids = [face(one('HenLids')), face(one('HenSad')), face(one('HenGlare'))], joy = face(one('HenJoy')), shut = face(one('HenShut')); for (const o of [eyes, joy, shut, ...lids]) { o.castShadow = false; o.visible = o === eyes; }
  const two = (name, p) => { const a = piv(p, one(name)), b = piv(p, one(name)); torso.add(a, flip(b)); return [a, b]; }, fold = two('HenFold', HEN.sh), wing = two('HenWing', HEN.sh); for (const o of wing) o.visible = false; const la = piv(HEN.hip, one('HenLeg', 'shiny')), lb = piv(HEN.hip, one('HenLeg', 'shiny')); to.add(torso, la, flip(lb)); return { torso, head, jaw, eyes, lids, joy, shut, fold, wing, leg: [la, lb] };
}
let henF = null, henM = null; export const henReady = () => get('data/fine_hen.json').then((J) => { henF = unpack(J.geo); const b = atob(J.geo.HenBody.hw), G = henF.HenBody, N = b.length, I = new Uint8Array(N * 4), W = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const w = b.charCodeAt(i) / 255; I[i * 4 + 1] = 1; W[i * 4] = 1 - w; W[i * 4 + 1] = w; } G.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); });

/** 갈매기 한 마리(사용자 갈매기: 몸·눈·접은 날개·편 날개·다리) */
export class Gull {
  constructor(world, scene, { x = 0, y = 0, face = 0, s = .42 } = {}) {
    const G = world.G, m = world.M.prop, part = (n) => { const o = new THREE.Mesh(G[n], m); o.castShadow = o.receiveShadow = true; return o; }; this.W = world; this.g = new THREE.Group(); this.b = new THREE.Group(); this.g.add(this.b); this.body = part('Gull'); this.fold = [part('GullFoldL'), part('GullFoldR')]; this.legs = part('GullLegs'); this.eye = part('GullEye'); this.b.add(this.body, this.eye, ...this.fold); this.g.add(this.legs);
    this.wing = [1, -1].map((k) => { const p = new THREE.Group(), w = part('GullWing'); w.scale.x = k; p.position.set(k * .17, .42, 0); p.add(w); this.b.add(p); return p; }); Object.assign(this, { x, y, h: 0, face, s, fat: 0, ph: Math.random() * 6, fly: 0, hop: 0, nod: 0 }); this.g.scale.setScalar(s); scene.add(this.g); this.tick(0, 0);
  }
  tick(dt, t) {
    const f = this.fly, q = t + this.ph, br = Math.sin(q * 2.2) * .02; this.g.position.copy(at(this.x, this.y, this.h + this.hop)); this.g.rotation.y = this.face; const w = 1 + this.fat * .34, sy = (1 + br - Math.max(0, this.sq || 0)) * (1 + this.fat * .06); this.sq = (this.sq || 0) * Math.exp(-dt * 9); this.b.scale.set(w * (1 - br * .6 + (this.sq || 0) * .5), sy, w * (1 - br * .6 + (this.sq || 0) * .5)); this.b.rotation.x = f * .5 + this.nod; this.b.rotation.z = Math.sin(q * 1.3) * .03 * (1 - f);
    for (const x of this.fold) x.visible = f < .5; for (const [i, p] of this.wing.entries()) { p.visible = f >= .5; p.rotation.z = (i ? -1 : 1) * (Math.sin(q * 13) * .85 + .15); } this.legs.visible = true; this.legs.rotation.x = f * .9; this.legs.position.y = f * .05;
  }
  faceTo(o) { return Math.atan2(o.x - this.x, -(o.y - this.y)); }
}
