// 3챕터부터 함께 쓰는 이야기 틀: 배우 부르기, 한 줄로 서기, 말하기, 돌아다니며 하는 일(찾기·줍기·말 걸기), 저마다 푸는 문제, 받아쓰기, 끝 카드
import * as THREE from 'three';
import { G, shot, shake, walk, tag, wait, tween, E, height } from './stage.js';
import { at } from './world.js';
import { clay, tinted } from './look.js';
import { PLACE, TOPY, MS } from './set.js';
import { Cat, Gull, Hen, King, dressGuard, loadHalf, KIND, IDLE } from './actors.js';
import { Bear } from './bear.js';
import { say, tip, tipAll, goal, talkState, setFace, ask } from './talk.js';
import { sfx, music, voice } from './sound.js';
import { S, note, inkOut } from './store.js';
import { writeWord } from './write.js';
import { spellPick, __k } from './kit.js';
import { eased } from './ease.js';
import { lvl } from './level.js';
import { BOOK } from './book.js';
import { puff, stars, squash } from './mill.js';
import { guide, progress } from './guide.js';
import { lead } from './net.js';
import { X, TV, my, live, kids, key, has, fact, put, share, until, each, hands, roam, gather, solo, near, together, taps, dist, SHAPE, cats } from './co.js';
import { fade, seatCat, setAgain, run, bind, endCard, look, put1, cut, drop, light, atMill, treats, bonus, locks, freeMill, mapHand } from './story.js';
export { fade, seatCat, setAgain, cut, light, drop, look, treats, bonus, atMill, mapHand };
export const lerp = (a, b, k) => a + (b - a) * k, [MX, MY] = PLACE.mill, all = (L) => Promise.all(L);
/** 지금 나와 있는 배우: ch 치즈, gd 섬지기, hen 닭, bear 곰, kk 끼룩이, … */
export const A = {}; const NAME = { 치: 'ch', 섬: 'gd', 닭: 'hen', 곰: 'bear', 끼: 'kk', 불: 'dog', 주: 'shop', 왕: 'king', 책: 'book', 솔: 'v0', 도: 'v1', 방: 'v2' }; let T0 = null, SCN = [], N = {}, P = null;
export const mesh = (n, k) => G.W.mesh(n, k), stage = () => P, guests = () => T0.who.map((w) => A[NAME[w]]).filter(Boolean), everyone = () => [...cats(), A.ch, ...guests()].filter(Boolean), past = (n) => S.step > SCN.findIndex((q) => q[0] === n);
export const glad = (m = 'joy', s = 2.4) => { for (const a of everyone()) a.feel?.(m, s, true); };
/** 모두 그쪽을 봄 */
export const face = (t, who = everyone()) => { for (const m of who) if (m !== t) look(m, t); };

// ───────── 배우 ─────────
/** 끼룩이: 아기 갈매기. 걷고 통통 뜀 */
export class Chick extends Gull {
  constructor(W, scene, o) { super(W, scene, { s: .30, ...o }); Object.assign(this, { r: .14, want: null, go: null, sp: 0, hh: 0 }); }
  tick(dt, t) { const v = dt > 0 && this.px != null ? Math.min(4, Math.hypot(this.x - this.px, this.y - this.py) / dt) : 0; this.px = this.x; this.py = this.y; this.ph2 = (this.ph2 || 0) + dt * (v > .06 ? 11 : 0); if (!this.air) this.h = height(this.x, this.y); this.hop = (v > .06 ? Math.abs(Math.sin(this.ph2)) * .07 : 0) + (this.lift || 0); this.nod = this.talk ? .14 * Math.abs(Math.sin(t * 11)) : lerp(this.nod || 0, this.low || 0, .2); super.tick(dt, t); }
  turn(a, dt, k = 12) { this.face += Math.atan2(Math.sin(a - this.face), Math.cos(a - this.face)) * Math.min(1, dt * k); }
  feel(m) { this.sq = .2; if (m === 'joy' || m === 'wow') tween(.4, (u) => { this.lift = Math.sin(u * Math.PI) * .16; }); }
  hide(v) { this.g.visible = !v; }
}
/** 불독: 몸과 머리. sleep = 1 이면 엎드려 코를 곪 */
export class Dog {
  constructor(W, scene, { x = 0, y = 0, face = 0, s = 1.5 } = {}) { const mk = (n) => { const o = new THREE.Mesh(W.G[n], W.M.prop); o.castShadow = o.receiveShadow = true; return o; }; this.g = new THREE.Group(); this.b = new THREE.Group(); this.body = mk('DogBody'); this.head = new THREE.Group(); const h = mk('DogHead'), c = W.G.DogHead.boundingBox || (W.G.DogHead.computeBoundingBox(), W.G.DogHead.boundingBox), q = [0, c.min.y + (c.max.y - c.min.y) * .3, c.min.z + (c.max.z - c.min.z) * .3]; h.position.set(-q[0], -q[1], -q[2]); this.head.position.set(...q); this.head.add(h); this.hy = q[1]; for (const k of [-1, 1]) { const l = new THREE.Mesh(tinted(new THREE.SphereGeometry(1, 18, 12), k < 0 ? '#ead8c2' : '#a58f8c'), clay('prop')), c = new THREE.Mesh(tinted(new THREE.TorusGeometry(.030, .0065, 6, 14, Math.PI).rotateZ(Math.PI), '#4a3530'), clay('prop')); l.scale.set(.046, .044, .024); l.position.set(k * .113, .806 - q[1], .193 - q[2]); c.position.set(k * .115, .810 - q[1], .216 - q[2]); c.rotation.y = k * .45; (this.lids ||= []).push(l, c); this.head.add(l, c); } this.b.add(this.body, this.head); this.g.add(this.b); this.g.scale.setScalar(s); scene.add(this.g); Object.assign(this, { x, y, face, r: .42, want: null, go: null, sleep: 0, lift: 0, nod: 0, sq: 0, zz: 0, ph: 0 }); this.tick(0, 0); }
  tick(dt, t) { const v = dt > 0 && this.px != null ? Math.min(4, Math.hypot(this.x - this.px, this.y - this.py) / dt) : 0; this.px = this.x; this.py = this.y; this.ph += dt * (v > .06 ? 9 : 0); this.sq *= Math.exp(-dt * 7); this.zz = lerp(this.zz, this.sleep, Math.min(1, dt * 4)); const z = this.zz, br = Math.sin(t * (z > .5 ? 1.5 : 2.4)) * (.016 + .035 * z); this.g.position.copy(at(this.x, this.y, height(this.x, this.y) + this.lift + (v > .06 ? Math.abs(Math.sin(this.ph)) * .07 : 0))); this.g.rotation.y = this.face; this.b.scale.set(1 + this.sq * .4 + br * z, 1 + br * (1 - z) - this.sq, 1 + br * z); this.b.rotation.z = 1.42 * z; this.b.position.set(.42 * z, .30 * z, 0); this.head.rotation.x = .10 * z + this.nod + (this.talk ? -.10 * Math.abs(Math.sin(t * 10)) : 0); this.head.rotation.z = -.22 * z; const shut = this.shut ?? z > .5; for (const l of this.lids) l.visible = shut; }
  turn(a, dt, k = 7) { this.face += Math.atan2(Math.sin(a - this.face), Math.cos(a - this.face)) * Math.min(1, dt * k); }
  faceTo(o) { return Math.atan2(o.x - this.x, -(o.y - this.y)); }
  feel() { this.sq = .16; }
  hide(v) { this.g.visible = !v; }
}
/** 머리에 쓰는 것(모자 등) */
export const wear = (cat, o, [x, y, z] = [0, .47, 0], s = 1) => { const k = .4032, B = cat.d.B.Head, q = new THREE.Object3D(); q.position.set(x / k, y / k, z / k); q.scale.setScalar(s / k); q.updateMatrix(); const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(new THREE.Matrix4().fromArray(IDLE.Head).invert()).multiply(q.matrix); g.add(o); B.add(g); return g; };
/** 고르지 않은 고양이 가운데 k 번째 종류(마을 고양이로 씀) */
const spareKinds = () => { const used = kids().map((s) => KIND[X.get('slot' + s)?.cat]); return ['fold_white', 'calico', 'fold_gray', 'sand', 'tux', 'fold_cream', 'hood'].filter((k) => !used.includes(k)); };
function born(w) {
  const o = { x: 0, y: -1 }; let a; if (w === '섬') a = dressGuard(new Cat(G.W, G.scene, 'manul', o), G.W.G); else if (w === '닭') a = new Hen(G.W, G.scene, o); else if (w === '곰') a = new Bear(G.W, G.scene, o); else if (w === '끼') a = new Chick(G.W, G.scene, o); else if (w === '불') a = new Dog(G.W, G.scene, o); else if (w === '왕') a = new King(G.W, G.scene, o); else { const k = '주책솔도방'.indexOf(w), K = spareKinds(), kind = K[(k < 2 ? k : k - 2) % K.length]; a = new Cat(G.W, G.scene, kind, o); a.pic = kind; setFace(w, `img/cat-${kind}.webp`); }
  G.actors.push(a); return a;
}
export const leave = (m) => { if (!m) return; G.scene.remove(m.g); const i = G.actors.indexOf(m); if (i >= 0) G.actors.splice(i, 1); for (const k in A) if (A[k] === m) delete A[k]; };

// ───────── 자리 ─────────
const WIDE = { bear: .95, dog: 1.35, king: 1.25, hen: .62, kk: .58 };
/** (x, y) 를 가운데로 한 줄: 세 고양이, 치즈, 함께 온 친구들. → [배우, x, y] 들 */
export function spots(x, y, who = everyone()) { const W = who.map((m) => { const k = Object.keys(A).find((q) => A[q] === m); return WIDE[k] || .68; }), sum = W.reduce((a, b) => a + b, 0); let p = x - sum / 2; return who.map((m, i) => { const cx = p + W[i] / 2, u = (cx - x) / Math.max(1, sum / 2); p += W[i]; return [m, cx, y - u * u * .30 + (i % 2) * .10]; }); }
/** 한 줄로 섬. o = {now 바로, look 볼 곳, back 뒤를 봄, w·pit·dx·dy·h 카메라, cam false 면 카메라는 그대로, who} */
export async function line(x, y, o = {}) {
  A.ch.tag = null; const L = spots(x, y, o.who), end = o.back ? Math.PI : 0; if (o.cam !== false) shot({ x: x + (o.dx || 0), y: y + (o.dy ?? .15), h: o.h ?? .5, w: o.w ?? Math.max(4.2, L.length * .70 + .5), pit: o.pit ?? 20 }, { now: o.now });
  if (o.now) for (const [m, a, b] of L) put1(m, a, b, end); else await Promise.race([all(L.map(([m, a, b]) => { m.ghost = m === A.bear || m === A.dog || m === A.king; return walk(m, a, b, { v: o.v || 2.3, face: end, direct: dist(m, a, b) < .9 }).then(() => { m.ghost = false; }); })), wait(o.sec ?? 6)]); for (const [m, a, b] of L) if (dist(m, a, b) > .5) put1(m, a, b, end); if (o.look) face(o.look);
}
/** 묶음 하나를 말함(몇 번째부터 몇 번째까지). 말하는 이는 아이들 쪽을, 나머지는 말하는 이를 봄 */
export const talk = (b, a = 1, z = 99) => say(...Array.from({ length: Math.max(0, Math.min(z, N[b]) - a + 1) }, (_, i) => b + (a + i)));
const turn_ = (a, b, k) => { const q = Math.atan2(Math.sin(a.faceTo(b)), Math.cos(a.faceTo(b))); a.want = Math.sign(q) * Math.min(Math.abs(q), k); }; let turnTo = true; export const eyes = (v) => { turnTo = v; };
G.onTalk = (m) => { if (!turnTo || !m || G.roam) return; for (const o of everyone()) { if (o === m) { if (!m.sleep) turn_(m, G.mid, .42); } else if (!o.sleep) turn_(o, m, .8); } };

// ───────── 소품 ─────────
/** 물건을 놓음. o = {h 땅에서 높이, r 도는 각, s 크기, solid 막는 반지름} */
export function prop(n, x, y, o = {}) { const q = typeof n === 'string' ? mesh(n) : n; q.position.copy(at(x, y, height(x, y) + (o.h || 0))); q.rotation.y = o.r || 0; q.scale.setScalar(o.s || 1); q.userData.s = o.s || 1; G.scene.add(q); if (o.solid) q.userData.wall = solid(x, y, o.solid); return q; }
export const solid = (x, y, r, more = {}) => { const b = { x, y, r, ...more }; G.blocks.push(b); return b; };
export const grow = (o, sec = .6, s = o.userData.s || 1) => { o.visible = true; return tween(sec, (u) => o.scale.setScalar(Math.max(.001, s * E.back(u)))).then(() => o); }, gone = (o, sec = .3) => { const s = o.scale.x; return tween(sec, (u) => o.scale.setScalar(Math.max(.001, s * (1 - u)))).then(() => drop(o)); };
export const boom = (x, y, h = .5, c) => { sfx('appear-up', { v: .6 }); stars(x, y, h, 16, c); puff(x, y, h * .6, 8, 1.1); };
/** 글이 적힌 판(그림 같은 것): 너비 w(m) */
export function sheet(w, k, draw, { size = 512, glow = false, two = true } = {}) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = size; c.height = Math.round(size * k); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = glow ? new THREE.MeshBasicMaterial({ map: t, transparent: true }) : new THREE.MeshLambertMaterial({ map: t, transparent: true }); if (two) m.side = THREE.DoubleSide; const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w * k), m); o.userData.paint = (f = draw) => { g.clearRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'; f(g, c.width, c.height); t.needsUpdate = true; }; o.userData.paint(); document.fonts?.load('40px Jua', '냥').then(() => o.userData.paint()).catch(() => {}); return o; }
/** 세워 둔 팻말. set(글)로 바꿈 */
export function signpost(text, x, y, o = {}) { const g = new THREE.Group(), W = o.flat, s = mesh(W ? 'SignW' : 'Sign'); g.add(s); let txt = text; const p = sheet(W ? .37 : .42, W ? .45 : .42, (c, w, h) => { c.fillStyle = '#5a3624'; const L = txt.split('\n'), n = Math.max(...L.map((q) => q.length)), z = Math.min(170, w / n * 1.05, h / L.length * .80); c.font = `${z}px Jua, sans-serif`; L.forEach((q, i) => c.fillText(q, w / 2, h / 2 + (i - (L.length - 1) / 2) * z * 1.05 + 6)); }, { two: false }); p.position.set(W ? 0 : -.022, W ? .307 : .33, W ? .0625 : .0785); g.add(p); prop(g, x, y, { s: 1.35, solid: .12, ...o }); g.userData.set = (t) => { txt = t; p.userData.paint(); }; return g; }
/** 맷돌과 돌단 */
function putMill() { const [x, y] = PLACE.mill, g = P.mill = new THREE.Group(); P.plat = prop('Plat', x, y, { r: .3 }); P.plat.position.y = 0; g.add(mesh('Mill')); const t = P.top = new THREE.Group(); t.add(mesh('MillTop')); t.position.y = .232; g.add(t); g.position.copy(at(x, y, TOPY)); g.scale.setScalar(MS); G.scene.add(g); P.millWall = solid(x, y, 1.0, { id: 'mill' }); }
/** 맷돌이 한 번 돎 */
export async function churn(sec = .9) { sfx('rock', { r: 1.05 }); const a = P.top.rotation.y; await tween(sec, (u) => { P.top.rotation.y = a - u * 9; P.mill.position.x = MX + Math.sin(u * 55) * .015; }); P.mill.position.x = MX; P.top.rotation.y = 0; }
/** 단순한 물건 하나: 색을 입힌 공, 상자, 원기둥 */
export const blob = (c, r = .15, [a, b, d] = [1, 1, 1]) => { const o = new THREE.Mesh(tinted(new THREE.SphereGeometry(r, 26, 18).scale(a, b, d).translate(0, r * b, 0), c), clay('prop')); o.castShadow = o.receiveShadow = true; return o; }, slab = (c, w, h, d) => { const o = new THREE.Mesh(tinted(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), c), clay('prop')); o.castShadow = o.receiveShadow = true; return o; }, group = (...L) => { const g = new THREE.Group(); g.add(...L); return g; };
/** 반짝이는 자리(멈추는 함수를 돌려줌) */
export const twinkle = (x, y, h = .3, c = '#ffd65a', w = .5) => each((dt) => { if (!G.dark && !G.rush && Math.random() < dt * 6) stars(x + (Math.random() - .5) * w, y + (Math.random() - .5) * w, h, 2, c); });

// ───────── 챕터 ─────────
/** o = {n 챕터, place, who '섬닭곰끼'(처음부터 있는 친구), scenes [[이름, 글, [가운데 x, y], 하는 일]…], set() 소품 놓기 → P 에 더할 것, state(step) 그 장면 앞까지 벌어진 일, text {L, E, N}, begin(장면 이름, P) 장면마다 처음에(빛 맞추기 등), end 끝 카드, before() 미리 받을 것} */
export function tale(o) {
  T0 = { ...o, who: [...o.who] }; SCN = o.scenes; N = o.text.N; const SC = Object.fromEntries(o.scenes.map((q) => [q[0], async () => { o.begin?.(q[0], P); await q[3](); }]));
  if (!SC.free) { o.scenes.push(['free', '자유 맷돌', [MX - .5, MY - 1.6], SC.free = async () => { music('board'); A.ch.tag = null; await atMill(true); shot({ x: MX - 1.0, y: MY - .7, w: 5.4, pit: 33 }, { now: true }); await fade(false); await freeMill({ ...o.end, go: BOOK[o.n + 1] ? o.n + 1 : 0 }, [MX - 1.7, MY - 1.9]); }]); }
  return {
    SCENES: o.scenes, place: o.place, fade, seatCat, setAgain,
    async before() { for (const p of o.pics || []) { const i = new Image(); i.src = `img/${p}.webp`; pics.push(i); } await o.before?.(); },
    /** 아이들이 고양이를 고른 뒤: 마을 고양이는 고르지 않은 고양이로 */
    async ready() { if (/[주책솔도방]/.test((o.all || '') + o.who)) await loadHalf(spareKinds().slice(0, 4)); },
    opening() { P = G.P = o.yard ? o.yard() : {}; G.W.ground = height; if (!P.mill) putMill(); A.ch = new Cat(G.W, G.scene, 'orange', { x: 1.0, y: -1.7, face: .15 }); G.actors.push(A.ch); bind({ P, ch: A.ch, EMO: o.text.E, who: (w) => (w === '모' ? A.ch : A[NAME[w]]) }); Object.assign(P, o.set?.(P) || {}); return A.ch; },
    arrange() { for (const w of T0.who) A[NAME[w]] ??= born(w); bob(); const s = SCN[S.step]; o.state?.(S.step, P); if (s[2]) { const L = spots(...s[2]); for (const [m, a, b] of L) put1(m, a, b, 0); } bind({ gd: A.gd, hen: A.hen }); return P; },
    play() { wait(.45).then(() => { if (!document.getElementById('fade').classList.contains('off')) fade(false); }); return run(o.scenes, SC); },
  };
}
const pics = []; let bobbing = false; function bob() { if (bobbing) return; bobbing = true; const z = A.ch.d.object.scale.x; G.every.push(() => { for (const m of everyone()) if (m.d && !cats().includes(m)) { const q = m.talk && (talkState.on || m.talk === 2) ? Math.max(0, Math.sin(G.t * 13)) : 0; m.bob = lerp(m.bob || 0, q, .4); m.d.object.scale.y = z * (1 + .035 * m.bob); } }); }
/** 새 친구가 나옴(이야기 도중). 다음부터 한 줄에 함께 섬 */
export function join_(w, x, y, f = 0) { const k = NAME[w]; if (!A[k]) A[k] = born(w); if (!T0.who.includes(w)) T0.who.push(w); put1(A[k], x, y, f); bind({ gd: A.gd, hen: A.hen }); return A[k]; }
/** 줄에는 서지 않는 배우를 부름(잠든 불독처럼) */
export function call_(w, x, y, f = 0) { const k = NAME[w]; A[k] ||= born(w); put1(A[k], x, y, f); return A[k]; }
/** 친구가 떠남 */
export const part = (w) => { T0.who = T0.who.filter((q) => q !== w); leave(A[NAME[w]]); };

// ───────── 돌아다니며 하는 일 ─────────
/** 다 같이 그곳으로. 이름표는 기록에 남음 */
export const go = (id, text, x, y, o = {}) => { A.ch.tag = { who: G.mid, gap: .8 }; return gather({ id, text, p: [x, y], r: 1.15, size: 1.6, h: .5, ...o }); };
export const __t3 = { cur: null };
/** 흩어진 것을 저마다 n 개씩 찾기. o = {id, text, verb 단추 글, at [[x, y]…], make(i) → 물건, n, say, got(자리, 몇 번째 물건) 모든 기기에서} */
export async function hunt(o) {
  const K = 'hn.' + o.id, me = my(), c = (s) => fact(`${K}.n${s}`) || 0, L = o.at.map(([x, y], i) => { if (has(`${K}.i${i}`)) return null; const q = o.make(i); prop(q, x, y, { s: q.userData.k || 1, h: o.h || 0, r: i * 1.3 }); return q; }); if (has(K)) { L.forEach((q) => drop(q)); return until(K); }
  A.ch.tag = { who: G.mid, gap: .8 }; const offT = each((dt) => { if (G.dark || G.rush) return; L.forEach((q, i) => { if (q && !has(`${K}.i${i}`) && Math.random() < dt * .8) stars(...o.at[i], .25, 2); }); }), left = () => o.at.map((p, i) => i).filter((i) => !has(`${K}.i${i}`)), near1 = () => { const m = G.me; if (!m || c(me) >= o.n) return -1; let b = -1, d = .62; for (const i of left()) { const q = dist(m, ...o.at[i]); if (q < d) { d = q; b = i; } } return b; };
  roam(true); const tell = () => goal(c(me) >= o.n ? (live().length > 1 ? '다 찾았어요! 친구를 도와줘요' : '다 찾았어요!') : `${o.text} (${c(me)}/${o.n})`, o.say); if (me >= 0) { tell(); guide({ id: o.text, at: () => { if (c(me) >= o.n) return null; const R = left(), m = G.me; if (!R.length || !m) return null; const i = R.reduce((a, b) => (dist(m, ...o.at[a]) + ((a + me) % 3) * .4 < dist(m, ...o.at[b]) + ((b + me) % 3) * .4 ? a : b)); return [...o.at[i], .5]; }, say: o.say, r: .8 }); }
  const a1 = me < 0 ? null : near(o.verb || '줍기', () => { const i = near1(); return i < 0 ? null : o.at[i]; }, .75, () => { const i = near1(); if (i < 0) return; put(`${K}.i${i}`, me + 1); put(`${K}.n${me}`, c(me) + 1); progress(); sfx('get'); tell(); if (c(me) >= o.n) guide(null); }), seen = new Set();
  const off = each(() => { o.at.forEach((p, i) => { const v = fact(`${K}.i${i}`); if (v && !seen.has(i)) { seen.add(i); const m = G.team[v - 1], q = L[i]; if (q) { if (G.rush) drop(q); else { stars(...p, .4, 9, SHAPE[v - 1].c); const a = q.position.clone(), s = q.scale.x; tween(.5, (u) => { q.position.lerpVectors(a, at(m?.x ?? p[0], m?.y ?? p[1], (m?.h || 0) + .75), E.out(u)); q.rotation.y += .2; q.scale.setScalar(s * (1 - .7 * u)); }).then(() => drop(q)); } } if (m && !G.rush) m.feel('joy', 1.6, true); o.got?.(v - 1, i); } }); });
  await until(K, () => { const V = live(); return V.length && V.every((s) => c(s) >= o.n || !left().length); }); off(); offT(); a1?.(); guide(null); goal(null); roam(false); A.ch.tag = null; L.forEach((q) => { if (q?.parent) gone(q); });
}
/** 돌아다니며 말 걸기. L = [{m 배우, t [대사 이름…], ask {q 물을 말, a [[대답, 이어지는 대사]…]}}…]. 저마다 n 명과 말하고, 모두에게 누군가는 말을 걸어야 끝남 */
export async function meet(id, text, L, n = 1, sayId) {
  const K = 'mt.' + id, me = my(), seen = (i, s = me) => has(`${K}.${i}.${s}`), cnt = (s) => L.filter((_, i) => seen(i, s)).length, any = (i) => kids().some((s) => seen(i, s)); if (has(K)) return until(K); A.ch.tag = { who: G.mid, gap: .8 }; roam(true); let busy = false;
  const next = () => { const m = G.me; if (!m) return -1; const R = L.map((_, i) => i).filter((i) => !seen(i)), Q = cnt(me) < n ? R : R.filter((i) => !any(i)); if (!Q.length) return -1; return Q.reduce((a, b) => (dist(m, L[a].m.x, L[a].m.y) + ((a + me) % 3) * 2 < dist(m, L[b].m.x, L[b].m.y) + ((b + me) % 3) * 2 ? a : b)); }, tell = () => { const i = next(); goal(i < 0 ? (live().length > 1 ? '친구들을 기다려요' : '다 만났어요!') : `${text} (${Math.min(n, cnt(me))}/${n})`, sayId); }; if (me >= 0) { tell(); guide({ id: text, at: () => { if (busy) return null; const i = next(); return i < 0 ? null : [L[i].m.x, L[i].m.y - .3, .8]; }, say: sayId, r: 1 }); }
  const cl = () => { const m = G.me; if (!m || busy) return -1; let b = -1, d = 1.15; L.forEach((o, i) => { if (seen(i)) return; const q = dist(m, o.m.x, o.m.y); if (q < d) { d = q; b = i; } }); return b; };
  const a1 = me < 0 ? null : near(L[0].verb || '말 걸기', () => { const i = cl(); return i < 0 ? null : [L[i].m.x, L[i].m.y]; }, 1.2, async () => { const i = cl(); if (i < 0) return; busy = true; G.on = false; const o = L[i]; look(G.me, o.m); if (o.m.turn) look(o.m, G.me); o.m.talk = 2; o.m.feel?.('joy', 2, true); for (const t of o.t) await tip(t, 500); if (o.ask && !talkState.quick) { const v = await ask(o.ask.a.map(([t], j) => [t, j])); await tip(o.ask.a[v][1], 500); } o.m.talk = 0; put(`${K}.${i}.${me}`, 1); progress(); sfx('get', { v: .5 }); busy = false; G.on = !!G.roam; tell(); });
  const see = new Set(), off = each(() => { L.forEach((o, i) => kids().forEach((s) => { const k = i + '.' + s; if (seen(i, s) && !see.has(k)) { see.add(k); if (!G.rush) { stars(o.m.x, o.m.y, .8, 8, SHAPE[s].c); o.m.feel?.('joy', 1.6, true); } } })); });
  await until(K, () => { const V = live(); return V.length && V.every((s) => cnt(s) >= Math.min(n, L.length)) && L.every((_, i) => any(i)); }); off(); a1?.(); for (const o of L) o.m.talk = 0; guide(null); goal(null); roam(false); A.ch.tag = null;
}

// ───────── 문제 ─────────
/** 저마다 푸는 문제. o = {id, q 문제 이름, L 자리마다 낼 것들 [[…], […], […]], one(낼 것, 쉬운지, 신호, 몇 번째) → 값(그만두면 null), at 덤이 떨어질 곳, hit(자리, 몇 개째) 모든 기기에서, wait 기다릴 때의 글} */
export async function alone(o) {
  const n = o.L[0].length, me = my(), lock = locks(n), stop = o.at === null ? () => {} : treats(o.at || [G.mid.x + 1.2, G.mid.y - .6]), c = [0, 0, 0], off = each(() => { for (const s of kids()) { const v = fact('pin.' + s) || 0; if (v > c[s]) { c[s] = v; if (!G.rush) { G.team[s]?.feel('joy', 1.8, true); sfx('box-open', { v: .4, r: 1 + v * .1 }); if (G.team[s]) stars(G.team[s].x, G.team[s].y, .8, 9, SHAPE[s].c); } o.hit?.(s, v, G.rush); } } });
  const v = await solo({ id: o.id, fill: bonus, wait: o.wait || '다 풀었어요! 친구들을 기다려요', run: (h) => eased(o.q, h, async (easy, halt) => { const L = o.L[me % o.L.length]; for (let i = fact('pin.' + me) || 0; i < L.length; i++) { if (!easy && L[i].e && lvl() === 0) easy = true; /* 풀다가 '쉬움'으로 내려가면 다음 것부터 쉬운 판 */ const it = easy && L[i].e ? { ...L[i], ...L[i].e } : L[i], r = await o.one(it, easy, halt, i); if (r == null || r.stop || halt?.aborted) return null; share('pin', i + 1); G.me?.feel('joy', 1.6, true); await wait(.35); } return 1; }) }); hands(false); off(); lock(); stop(); return v;
}
/** 낱말 하나를 손으로 씀(글씨는 끝 카드에 보임). it = {w 낱말, id 들려줄 소리, title, line, x [틀린 낱말…](쉬운 문제: 바른 것 고르고 기억해서 쓰기), steps, focus} */
export async function pen(it, easy, halt, q, more = {}) {
  if (easy && it.x) { const v = await spellPick({ q, title: it.pick || '바르게 쓴 낱말을 골라요', word: it.w, wrong: it.x, halt }); if (!v) return null; }
  const r = await writeWord({ targets: [it.w], title: it.title || '낱말을 써요', line: it.line, lead: it.id, help: it.id || it.hid ? { [it.w]: it.id || it.hid } : undefined, steps: it.steps, focus: it.focus, wrong: it.wrong, flash: easy, halt, ...more }); if (r.stop) return null; X.set(`ink${it.w}${my()}`, inkOut(r.S)); return r;
}
/** 받아쓰기. o = {parts [어절…], focus [어절마다 획순을 볼 낱자], wrong [(읽은 글) → 소리 이름…], at, hit} 소리는 script.js 의 dictLines */
export function dictation(o) {
  const P_ = o.parts, hear = [['보통', 'Rs0'], ['느리게', 'Rs0s'], ['끊어서', 'Rs0p']], blank = (i) => P_.map((p, k) => (k < i ? p : [...p].map(() => (k === i ? '□' : '·')).join(''))).join(' ') + '.', L = P_.map((w, i) => ({ w, id: `Rs${i + 1}`, title: '잘 듣고 빈칸에 써요', line: blank(i), focus: o.focus?.[i] || 'ㄹㅁㅂ', wrong: o.wrong?.[i] }));
  return alone({ id: 'dict', q: o.q || '받아쓰기', L: [L, L, L], one: (it, easy, halt) => pen(it, easy, halt, o.q, { hear, flash: easy }), at: o.at, hit: o.hit, wait: '다 받아썼어요! 친구들을 기다려요' });
}
/** 받아쓰기 앞에: 누군가 문장을 말해 줌 */
export async function hearSentence(m = A.gd || A.ch) { goal('잘 들어요'); if (m) m.talk = 2; let t0 = null; if (lead() && !talkState.quick) { t0 = Infinity; voice('Rs0', true).then(() => { t0 = G.t; }); } await until('heard', () => { t0 ??= G.t; return G.t - t0 > .5; }); if (m) m.talk = 0; goal(null); }
/** 끝: 끝 카드를 보이고 맷돌로 */
export async function curtain(end) { await fade(true); await endCard({ ...end, go: BOOK[T0.n + 1] ? T0.n + 1 : 0 }); }
export { taps as taps_, together, guide, note, squash, puff, stars, walk, wait, tween, shot, shake, E, G, S, X, TV, my, live, kids, has, fact, put, share, until, each, hands, roam, dist, SHAPE, cats, key, lead, inkOut, sfx, music, voice, tip, tipAll, goal, tag, at, height, THREE, KIND, put1, say, __k };
