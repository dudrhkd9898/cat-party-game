// 섬 넓히기(캠핑장): 이야기를 세 개 끝낼 때마다 새 놀이가 하나씩 열림. 바다에서 작은 섬이 솟아오르고, 다리가 한 칸씩 놓이고, 팻말이 섬
//  · 땅은 data/islets.json(벼랑, 물가까지의 거리)과 fine_islets(윗면) — tools/make_islets.py. 다리와 팻말은 fine_play
//  · 몇 개까지 열렸는지는 지워지지 않는 저장(set 'isle')에 적음. 혼자 하기에서 연 것은 그 아이의 것(own 'isle1'…)으로만 적어서, 반의 섬이 먼저 열리지 않게 함
import * as THREE from 'three';
import { G, shot, wait, tween, E, isles, decks, mapSize, get } from './stage.js';
import { at, LAND } from './world.js';
import { unpack } from './look.js';
import { loadFine } from './fine.js';
import { V, add, setting, progress } from './vault.js';
import { SOLO, X, lead } from './net.js';
import { TV, each, fact, put } from './co.js';
import { S } from './store.js';
import { kid } from './who.js';
import { sfx } from './sound.js';
import { goal, talkState } from './talk.js';
import { puff, stars } from './mill.js';
import { fineMesh, addFine } from './tent.js';
import { news, pic } from './news.js';
/** 열리는 차례. land = 새로 솟는 섬(없으면 있던 곳에 물건이 옴) */
export const PLAN = [{ id: 'bowl', n: '솔방울 볼링', land: 'A' }, { id: 'mallow', n: '마시멜로 굽기' }, { id: 'dig', n: '보물찾기', land: 'B' }, { id: 'star', n: '별 잇기', land: 'C' }], EACH = 3;
const SEA = -.62, LANDS = {
  A: { c: [-4.15, -7.45], half: [2.2, 2.45], p: 5, a: [-4.15, -3.62], b: [-4.15, -5.18], ch: 'x', buoy: [-4.15, -4.95], look: [-3.7, -6.25, 11.4], sg: [-3.40, -3.44] },
  B: { c: [1.35, -7.35], half: [2.2, 1.55], p: 2.7, a: [-.55, -3.68], b: [.12, -6.12], ch: 'y', buoy: [-.2, -5.2], look: [.6, -5.9, 10.5], sg: [-1.24, -3.46] },
  C: { c: [-9.95, -1.1], half: [1.6, 1.62], p: 2.3, a: [-7.02, -1.12], b: [-8.50, -1.12], ch: 'z', buoy: [-8.6, -1.1], look: [-8.6, -.8, 9.6], sg: [-6.52, -.90] } };
export const LANDC = Object.fromEntries(Object.entries(LANDS).map(([k, q]) => [k, q.c]));
let D = null, F = null, geo = null, tex = null, mat = null; const grow = new THREE.Vector3(), up = new Map(), props = {};
/** 섬마다 놓을 물건(놀이마다 따로 정함): (넣기) => 만들기. 넣기(물건, x, y, {r 각, s 크기, h 높이}) 의 x, y 는 섬 가운데에서 잰 자리 */
export const furnish = (id, f) => { props[id] = f; };
/** 그 놀이에만 쓰는 묶음: 열릴 때가 된 것만 부름 */
const PACK = { dig: 'fine_dig', star: 'fine_star' }, got = {}, fileOf = (n) => PACK[PLAN[n - 1]?.id], load_ = (n) => { const f = fileOf(n); if (!f) return Promise.resolve(); return (got[f] ??= { p: loadFine(f).then((F_) => { addFine(F_); got[f].ok = true; }, () => { setTimeout(() => { delete got[f]; }, 2500); }) }).p; }, has_ = (n) => !fileOf(n) || (load_(n), !!got[fileOf(n)].ok);
export const ready = async () => { const more = Promise.all(Array.from({ length: Math.max(due(), opened()) }, (_, i) => load_(i + 1)));
  [D, F] = await Promise.all([get('data/islets.json'), loadFine('fine_islets', document.body.classList.contains('tv') ? '4' : '')]); geo = unpack(D.geo); mat = F.mat('cloth', { k: { k2: .03, fuzz: .02 } }); F.map.anisotropy = 8;
  tex = await new Promise((ok) => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; ok(t); }; i.onerror = () => ok(null); i.src = 'data:image/png;base64,' + D.shore; }); await more;
};
/** 바다: 솟아오른 섬 둘레에도 얕은 물빛과 물거품을 그림(캠핑장의 바다만 고침) */
function sea() {
  const m = G.W.water.material; if (!tex || m.uniforms.uIsle) return; Object.assign(m.uniforms, { uIsle: { value: tex }, uIBox: { value: new THREE.Vector4(D.box[0], D.box[2], D.box[1], D.box[3]) }, uGrow: { value: grow } });
  m.fragmentShader = m.fragmentShader.replace('uniform float uOpen,', 'uniform sampler2D uIsle; uniform vec4 uIBox; uniform vec3 uGrow; uniform float uOpen,').replace('if (uv.y > 1.0) d = uOpen * 3.0;', 'if (uv.y > 1.0) d = uOpen * 3.0; { vec2 iv = (q - uIBox.xy) / (uIBox.zw - uIBox.xy); if (iv.x > .0 && iv.x < 1. && iv.y > .0 && iv.y < 1.) { vec3 w = mix(vec3(9.), texture2D(uIsle, iv).rgb * 3. + (1. - uGrow) * 1.6, step(.001, uGrow)); d = min(d, min(w.r, min(w.g, w.b))); } }'); m.needsUpdate = true;
}
// ───────── 몇 개까지 ─────────
/** 끝낸 이야기의 수(반이 함께 한 것, 혼자 하기에서는 내가 한 것도) */
export const told = () => { let n = 0; for (let c = 1; c <= 15; c++) if (progress(c)?.done || (SOLO && progress(c, kid())?.done)) n++; return n; };
export const due = () => Math.min(PLAN.length, Math.floor(told() / EACH));
export const opened = () => Math.min(PLAN.length, Math.max(setting('isle', 0), SOLO ? Object.keys(V.own[kid()] || {}).filter((u) => /^isle\d$/.test(u)).length : 0));
/** 그 놀이가 지금 되는지 */
export const isOpen = (id) => !!up.get(PLAN.findIndex((q) => q.id === id) + 1)?.done;
/** 새 놀이까지 남은 이야기 */
const left = () => Math.max(1, EACH * (opened() + 1) - told());
// ───────── 세우기 ─────────
/** 두 줄까지 적는 나무 팻말 */
export function signOf(text, big = 1) { const g = new THREE.Group(), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 192; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(.60, .225), new THREE.MeshLambertMaterial({ map: t, transparent: true })); g.add(fineMesh('SignB')); m.position.set(0, .43, .0605); g.add(m); let old = null; g.userData.say = (s) => { if (old === s) return; old = s; const f = () => { write(x, s, 512, 192); t.needsUpdate = true; }; f(); document.fonts?.load('40px Jua', '냥').then(f).catch(() => {}); }; g.userData.say(text); g.scale.setScalar(big); return g; }
function write(x, s, W, H) { const L = String(s).split('\n'); x.clearRect(0, 0, W, H); x.fillStyle = '#4a2a18'; x.textAlign = 'center'; x.textBaseline = 'middle'; L.forEach((l, i) => { let z = L.length > 1 ? H * .44 : H * .62; x.font = `${z}px Jua, sans-serif`; while (x.measureText(l).width > W * .94 && z > 20) x.font = `${z -= 4}px Jua, sans-serif`; x.fillText(l, W / 2, H * (L.length > 1 ? .29 + .45 * i : .54)); }); }
const TUFT = [['Tuft1', 1.4], ['Tuft2', 1.3], ['FlowW', .8], ['FlowP', .8], ['FlowY', .8]];
/** 섬 하나를 만듦(아직 물속). bits = 나중에 하나씩 돋아나는 물건들 */
function build(n) {
  const P = PLAN[n - 1], L = LANDS[P.land], g = new THREE.Group(), [cx, cy] = L.c, bits = [], put_ = (ge, m, cast) => { if (!ge) return; const o = new THREE.Mesh(ge, m); o.castShadow = cast; o.receiveShadow = true; o.layers.set(LAND); g.add(o); }; put_(F.G['Isl' + P.land], mat, false); put_(geo[`Isl${P.land}_rock`], G.W.M.rock, true); put_(geo[`Isl${P.land}_cap`], G.W.M.sand, true); g.position.copy(at(cx, cy, 0)); G.scene.add(g);
  const set = (o, x, y, o2 = {}) => { o.position.copy(at(x, y, o2.h || 0)); o.rotation.y = o2.r || 0; o.userData.s = o2.s || 1; o.scale.setScalar(o.userData.s); g.add(o); bits.push(o); return o; }, q = { n, id: P.id, L, g, bits, set, blocks: [], done: false, block: (x, y, r, more = {}) => { const b = { x: cx + x, y: cy + y, r, ...more }; if (b.seg) b.seg = [cx + b.seg[0], cy + b.seg[1], cx + b.seg[2], cy + b.seg[3]]; q.blocks.push(b); G.blocks.push(b); return b; } };
  props[P.id]?.(q); { const sg = signOf(P.n); sg.userData.name = 1; q.sign = sg; }
  /* 다리: 널빤지와 네 귀의 말뚝 */ const [ax, ay] = L.a, [bx, by] = L.b, len = Math.hypot(bx - ax, by - ay), rot = Math.atan2(-(bx - ax), -(by - ay)), N = Math.round(len / .185), br = q.bridge = []; for (let i = 0; i < N; i++) { const o = fineMesh('BrPk'), u = (i + .5) / N, x = ax + (bx - ax) * u, y = ay + (by - ay) * u; o.position.copy(at(x, y, .028 + .05 * Math.sin(u * Math.PI))); o.rotation.y = -rot; G.scene.add(o); br.push(o); }
  q.posts = [[ax, ay], [bx, by]].flatMap(([x, y]) => [-1, 1].map((s) => { const o = fineMesh('BrPo'); o.position.copy(at(x + Math.cos(rot) * .43 * s, y - Math.sin(rot) * .43 * s, 0)); G.scene.add(o); return o; })); return q;
}
/** 다 자란 모습으로 */
function finish(q) {
  const L = q.L; q.g.position.y = 0; q.g.rotation.set(0, 0, 0); q.g.visible = true; for (const o of q.bits) { o.visible = true; o.scale.setScalar(o.userData.s); } for (const o of [...q.bridge, ...q.posts]) { o.visible = true; o.scale.setScalar(1); } grow[L.ch] = 1; if (q.done) return; q.done = true;
  isles.push({ x: L.c[0], y: L.c[1], hx: L.half[0], hy: L.half[1], p: L.p, h: 0, on: true }); decks.push({ a: L.a, b: L.b, w: .32, h: .06, pad: .46 }); if (!q.sign.parent) plant(q); q.open?.(); reach();
}
/** 놀이 이름 팻말: 건너가는 다리 앞(본섬 쪽, LANDS 의 sg) */
function plant(q) { const [x, y] = q.L.sg; q.sign.position.copy(at(x, y, G.W.hAt(x, y))); q.sign.rotation.y = -.08; G.scene.add(q.sign); G.blocks.push({ x, y, r: .08 }); q.signAt = [x, y]; }
/** 카메라와 길 찾기가 새 섬까지 닿게 */
const B0 = [-4.8, 7.0, -3.0, 2.2]; function reach() { const b = [...B0]; for (const q of up.values()) { if (!q.L) continue; const [x, y] = q.L.c, [hx, hy] = q.L.half; b[0] = Math.min(b[0], x + hx * .3); b[2] = Math.min(b[2], y + hy * .05); } if (float) { const [x, y] = LANDS[PLAN[float.userData.n - 1].land].buoy; b[0] = Math.min(b[0], x + 2.2); b[2] = Math.min(b[2], y + 1.35); } G.W.place.bound = b; if (up.size) mapSize(-11.8, -10, 21.2, 15.4); }
/** 바로 있던 것처럼 놓음 */
function settle(n) { if (up.has(n) || !has_(n)) return; const q = PLAN[n - 1].land ? build(n) : { n, id: PLAN[n - 1].id, bits: [] }; up.set(n, q); if (q.L) finish(q); else { props[q.id]?.(q); q.done = true; } }
/** 솟아오르는 장면. see = 이 기기가 그쪽을 바라볼 수 있는지 */
async function rise(n, see) {
  const P = PLAN[n - 1], q = build(n), L = q.L, [cx, cy] = L.c, bell = (i, v = .5) => sfx('bell-score' + (1 + i % 8), { v }); up.set(n, q); q.g.position.y = -1.7; q.g.visible = false; for (const o of [...q.bits, ...q.bridge, ...q.posts]) o.visible = false; for (const b of q.blocks) b.off = true; q.g.visible = true;
  if (see) { sfx('bell-pick', { r: .7 }); goal('바다에서 무언가 올라와요!'); for (const c of G.team) c?.feel('wow', 2.4, true); await wait(1.0); shot({ x: L.look[0], y: L.look[1], h: -.1, w: L.look[2], pit: 36 }, { speed: 1.5 }); await wait(1.5); }
  const [hx, hy] = L.half, spot = () => { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()); return [cx + Math.cos(a) * hx * r, cy + Math.sin(a) * hy * r]; }; for (let i = 0; i < 9; i++) { const [x, y] = spot(); G.W.water.userData.ring?.(x, y, .7 + Math.random() * .5); puff(x, y, SEA + .05, 4, .9, '#f4fbff'); if (i % 3 === 0) sfx('splash', { v: .28, r: .8 + i * .05 }); await wait(.16); }
  let k = 0, ring = 0; const done = tween(3.6, (u) => { const e = u < .8 ? 1.045 * (1 - Math.pow(1 - u / .8, 2.4)) : 1.045 - .045 * E.out((u - .8) / .2); q.g.position.y = -1.7 * (1 - e); q.g.rotation.set(Math.sin(u * 19) * .016 * (1 - u), 0, Math.cos(u * 23) * .018 * (1 - u)); grow[L.ch] = Math.max(.002, Math.min(1, (u - .22) / .62)); if (u * 8 > k) sfx('appear-up', { v: .34, r: .62 + k++ * .07 }); if (u * 14 > ring) { ring++; const a = Math.random() * 6.283, x = cx + Math.cos(a) * hx * 1.05, y = cy + Math.sin(a) * hy * 1.05; G.W.water.userData.ring?.(x, y, 1.1); puff(x, y, SEA + .15, 5, 1.2, '#f4fbff'); } }); await done; sfx('land', { v: .7 }); stars(cx, cy, .5, 26, '#fff3c0');
  const show = (o, s) => { o.visible = true; return tween(.42, (u) => o.scale.setScalar(Math.max(.001, s * E.back(u)))); }; for (const [i, o] of q.bits.entries()) { show(o, o.userData.s); if (i % 2 === 0) bell(i >> 1, .35); await wait(Math.min(.12, 1.8 / q.bits.length)); } await wait(.35);
  for (const o of q.posts.slice(0, 2)) show(o, 1); await wait(.2); for (const [i, o] of q.bridge.entries()) { const y = o.position.y; o.visible = true; tween(.30, (u) => { o.position.y = y + .55 * (1 - E.out(u)) ** 2 + (u > .75 ? Math.sin((u - .75) * 12.56) * .012 : 0); o.scale.setScalar(Math.min(1, .4 + u)); }); bell(i, .6); await wait(.15); } for (const o of q.posts.slice(2)) show(o, 1); await wait(.4);
  plant(q); show(q.sign, 1); puff(...q.signAt, .1, 8, 1); for (const b of q.blocks) b.off = false; finish(q); q.sign.scale.setScalar(1); sfx('fanfare', { v: .8 }); sfx('crown', { v: .7 }); goal(null); news(['새 놀이가 열렸어요!', P.n], 6); for (const c of G.team) c?.feel('joy', 3, true); await wait(see ? 2.6 : .1);
}
// ───────── 다음 섬 알림 ─────────
let float = null, post = null; const POST = [1.42, -.02];
function buoy() {
  const n = opened() + 1, P = PLAN[n - 1], L = P && LANDS[P.land], word = (land) => (due() >= n ? (land ? '곧 새 섬이\n올라와요!' : '곧 새 놀이가\n와요!') : `새 ${land ? '섬' : '놀이'}까지\n이야기 ${left()}개!`); if (post && (!P || L || up.has(n) || fact('isle') === n)) { G.scene.remove(post); G.blocks.splice(G.blocks.indexOf(post.userData.b), 1); post = null; }
  /* 땅이 새로 생기지 않는 놀이는 그 자리에 팻말을 세워 둠 */ if (P && !L && !up.has(n) && fact('isle') !== n) { if (!post) { post = signOf('', 1); post.position.copy(at(...POST, G.W.hAt(...POST))); post.rotation.y = -.1; G.scene.add(post); G.blocks.push(post.userData.b = { x: POST[0], y: POST[1], r: .08 }); } post.userData.say(word(false)); }
  if (!L || up.has(n)) { if (float) { G.scene.remove(float); float = null; } return; } if (!float || float.userData.n !== n) { if (float) G.scene.remove(float); const g = new THREE.Group(), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 236; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(.66, .304), new THREE.MeshLambertMaterial({ map: t, transparent: true })); g.add(fineMesh('FloatS')); m.position.set(0, .505, .0445); g.add(m); let old = ''; g.userData = { n, say: (s) => { if (s === old) return; old = s; const f = () => { write(x, s, 512, 236); t.needsUpdate = true; }; f(); document.fonts?.load('40px Jua', '냥').then(f).catch(() => {}); } }; g.position.copy(at(...L.buoy, SEA)); G.scene.add(g); float = g; reach(); } float.userData.say(word(true));
}
/** 장면이 열린 뒤. take(f) = 이 패드가 바쁘지 않으면 f 를 하고 참, 바쁘면 거짓 */
export function live(take) {
  sea(); for (let i = 1; i <= opened(); i++) settle(i); buoy(); let t = 3.4, seen = 0, slow = 0, rising = 0; const fr = new THREE.Frustum(), vp = new THREE.Matrix4(), ball = new THREE.Sphere();
  each((dt) => {
    /* 화면 밖의 섬은 그리지 않음(그림자까지 빠져서 패드가 가벼움) */ fr.setFromProjectionMatrix(vp.multiplyMatrices(G.cam.projectionMatrix, G.cam.matrixWorldInverse)); for (const q of up.values()) if (q.g && q.done) { ball.center.copy(q.g.position); ball.radius = Math.max(...q.L.half) + 1.3; q.g.visible = fr.intersectsSphere(ball); }
    if (float) { float.position.y = SEA + .01 + Math.sin(G.t * 1.3) * .025; float.rotation.set(Math.sin(G.t * .9) * .04, .06 + Math.sin(G.t * .5) * .05, Math.cos(G.t * 1.1) * .035); }
    const k = Math.min(fact('isle') || 0, PLAN.length); /* 다른 기기가 더 새 판이면 내가 모르는 놀이는 건너뜀 */ if (k && k !== seen) { seen = k; if (!up.has(k)) { if (G.rush || X.age(`${S.step}/isle`) > 5000) settle(k); else { const go = async (see) => { rising = k; await load_(k); if (up.has(k)) return; if (float) { const f = float; float = null; tween(.5, (u) => f.scale.setScalar(Math.max(.001, 1 - u))).then(() => G.scene.remove(f)); } if (PLAN[k - 1].land) await rise(k, see); else { settle(k); await up.get(k).arrive?.(see); } if (lead()) mark(k); if (TV()) shot('follow'); rising = 0; }; if (TV()) go(true); else if (!take(() => go(true))) go(false); } } }
    slow -= dt; if (slow < 0) { slow = 1; for (let i = 1; i <= Math.max(opened(), seen); i++) if (i !== rising) settle(i); buoy(); }
    t -= dt; if (t > 0 || fact('isle') || !lead()) return; t = 1.5; if (due() > opened()) put('isle', opened() + 1);
  });
}
function mark(k) { if (SOLO) { if (k > opened()) add('own', { k: kid(), w: 'isle' + k }); } else if (k > setting('isle', 0)) add('set', { s: 'isle', v: k }); }
void talkState; void pic; void TUFT;
