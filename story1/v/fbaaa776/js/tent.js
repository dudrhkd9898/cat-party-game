// 텐트 셋: 바깥 모습과 이름표, 안(네모칸 방), 꾸미기, 친구 텐트에 놀러 가기(주인의 허락을 받음), 앉기와 눕기
import * as THREE from 'three';
import { G, shot, tween, wait, E, height, halls, pick } from './stage.js';
import { at } from './world.js';
import { clay, tinted } from './look.js';
import { V, add, watch } from './vault.js';
import { X, cast, on } from './net.js';
import { my, kids, present, SHAPE, each, fact, put, TV, mark } from './co.js';
import { kid } from './who.js';
import { sfx } from './sound.js';
import { goal, el } from './talk.js';
import { jo } from './ko.js';
import { rbox, rod } from './goods.js';
import { stars, puff } from './mill.js';
import { CELL as C, TENT, GEAR, KINDS, gearOf, tentOf, has, foot, fits, laid, vacant, layer } from './gear.js';
const $ = (i) => document.getElementById(i), HX = 50, HY = (s) => s * 22, who = (s) => X.get('slot' + s)?.kid, nickOf = (s) => V.kids[who(s)]?.nick || '친구';
/** 텐트 셋이 서는 곳(문은 앞쪽) */
export const SPOT = [[-2.62, 2.72], [-.12, 2.98], [2.40, 2.82]], DOOR = [.86, .92, 1.30];
const lit = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false });

// ───────── 바깥 ─────────
const out = [null, null, null];
/** 이름표가 달린 말뚝. 글은 별명 */
function plate(s) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 176; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, .213), new THREE.MeshLambertMaterial({ map: t, transparent: true })), g = new THREE.Group(); g.add(rod('#8d5f41', .018, [0, 0, 0], [0, .40, 0]), rbox('#c08a58', .70, .27, .05, .05, [0, .42, 0])); m.position.set(0, .42, .031); g.add(m); let old = null; g.userData.say = (n) => { if (old === n) return; old = n; const f = () => { x.clearRect(0, 0, 512, 176); x.fillStyle = '#fff3d8'; x.beginPath(); x.roundRect(8, 8, 496, 160, 44); x.fill(); x.fillStyle = SHAPE[s].c; x.beginPath(); if (s === 0) x.arc(74, 88, 34, 0, 7); else if (s === 1) { x.moveTo(74, 50); x.lineTo(114, 120); x.lineTo(34, 120); } else x.roundRect(42, 56, 64, 64, 10); x.fill(); x.fillStyle = '#5a3624'; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = 96; x.font = `${z}px Jua, sans-serif`; while (x.measureText(n).width > 350 && z > 40) x.font = `${z -= 4}px Jua, sans-serif`; x.fillText(n, 306, 94); t.needsUpdate = true; }; f(); document.fonts?.load('40px Jua', '냥').then(f).catch(() => {}); }; return g; }
/** 텐트를 저장에 적힌 대로 세움. 바뀌면 다시 세움 */
export function pitch() {
  for (const s of [0, 1, 2]) {
    const k = who(s), T = k ? tentOf(k) : null, q = out[s] ??= { id: null, g: new THREE.Group(), sign: plate(s), wall: [] }, [x, y] = SPOT[s], n = TENT.indexOf(T); if (!q.g.parent) { G.scene.add(q.g); G.scene.add(q.sign); }
    q.sign.visible = !!k; if (k) { q.sign.userData.say(nickOf(s)); const w = [.62, .74, 1.12][n]; q.sign.position.copy(at(x + w, y - DOOR[n] - .02, height(x + w, y - DOOR[n]))); q.sign.rotation.y = -.10; }
    const id = T ? T.id + s : 'none'; if (q.id === id) continue; const first = q.id == null; q.id = id; q.g.clear(); for (const b of q.wall) G.blocks.splice(G.blocks.indexOf(b), 1); q.wall = []; const wall = (dx, dy, r) => { const b = { x: x + dx, y: y + dy, r }; q.wall.push(b); G.blocks.push(b); };
    if (!T) { for (const [a, b] of [[-.5, -.4], [.5, -.4], [-.5, .4], [.5, .4]]) { const p = rod('#8d5f41', .022, [0, 0, 0], [0, .16, 0]); p.position.copy(at(x + a, y + b, height(x + a, y + b))); q.g.add(p); } continue; }
    const m = G.W.mesh(T.id === 'tent2' && s === 1 ? 'Tent2B' : T.mesh), z = [1.05, 1.42, 1.0][n]; m.scale.setScalar(z); m.position.copy(at(x, y, height(x, y) - .01)); m.rotation.y = (s - 1) * -.10; q.g.add(m); if (n === 2) wall(0, .02, .86); else { wall(-.30, .1, n ? .52 : .36); wall(.30, .1, n ? .52 : .36); }
    if (!first && !G.rush) { sfx('appear-up'); puff(x, y - .5, .2, 12, 1.3); stars(x, y - .4, .8, 20, '#ffe08a'); tween(.7, (u) => m.scale.setScalar(Math.max(.01, z * E.back(u)))); }
  }
}
/** 문 앞의 자리 */
export const doorOf = (s) => [SPOT[s][0], SPOT[s][1] - DOOR[TENT.indexOf(tentOf(who(s)))] - .12];

// ───────── 안 ─────────
/** 지금 들어가 있는 방: {s 주인 자리, k 주인, T 텐트, g 묶음, hall, items [{g, o 물건, …}]} */
export let inn = null; const Fl = {};
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** 칸이 그려진 바닥 */
const floorT = (T) => (Fl[T.id] ??= paint(T.w * 96, T.d * 96, (x, w, h) => { for (let i = 0; i < T.w; i++) for (let j = 0; j < T.d; j++) { x.fillStyle = (i + j) % 2 ? '#e9cfa2' : '#efd8b0'; x.fillRect(i * 96, j * 96, 96, 96); } x.strokeStyle = '#d8b884'; x.lineWidth = 3; for (let i = 1; i < T.w; i++) { x.beginPath(); x.moveTo(i * 96, 0); x.lineTo(i * 96, h); x.stroke(); } for (let j = 1; j < T.d; j++) { x.beginPath(); x.moveTo(0, j * 96); x.lineTo(w, j * 96); x.stroke(); } x.fillStyle = '#00000008'; for (let i = 0; i < w; i += 6) x.fillRect(i, 0, 2, h); }));
const cloth = (shape, c, depth = .05) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: .012, bevelSize: .014, bevelSegments: 3, curveSegments: 40 }); const m = new THREE.Mesh(tinted(g, c), clay('prop')); m.receiveShadow = true; return m; };
/** 방의 천 벽: 뒤는 높게, 옆은 낮게 */
function shell(T) {
  const g = new THREE.Group(), W = T.w * C, D = T.d * C, a = W / 2 + .05, b = D / 2, n = TENT.indexOf(T), COL = [['#f1dfbd', '#d9b98a'], ['#8fcfb3', '#fdf0d6'], ['#fbefd6', '#ee7d66']][n]; const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: floorT(T) })); fl.receiveShadow = true; fl.position.y = .001; g.add(fl, rbox('#b98a5c', W + .16, .10, D + .16, .04, [0, -.056, 0]));
  const s = new THREE.Shape(); if (n === 0) { s.moveTo(-a, -.02); s.lineTo(-a, .74); s.quadraticCurveTo(0, .60, a, .74); s.lineTo(a, -.02); } else if (n === 1) { s.moveTo(-a - .06, -.02); s.quadraticCurveTo(-a * .55, .62, -.05, 1.52); s.quadraticCurveTo(0, 1.58, .05, 1.52); s.quadraticCurveTo(a * .55, .62, a + .06, -.02); } else { s.moveTo(-a, -.02); s.lineTo(-a, .72); s.quadraticCurveTo(-a * .55, 1.16, 0, 1.62); s.quadraticCurveTo(a * .55, 1.16, a, .72); s.lineTo(a, -.02); } const back = cloth(s, COL[0]); back.position.set(0, 0, -b - .07); g.add(back);
  if (n === 2) { for (let i = -3; i <= 3; i++) { const w = W / 14, x = i * W / 7, h0 = .06, h1 = Math.max(.6, 1.52 - Math.abs(x) * .78 - .16), p = rbox(COL[1], w, h1 - h0, .012, .006, [x, (h0 + h1) / 2, -b + .006]); if (i % 2) g.add(p); } for (const k of [-1, 1]) { const o = new THREE.Mesh(new THREE.CircleGeometry(.17, 36), lit('#ffd9a0')); o.position.set(k * W * .286, .58, -b + .022); const r = new THREE.Mesh(tinted(new THREE.TorusGeometry(.175, .022, 10, 40), '#c08a58'), clay('prop')); r.position.copy(o.position); g.add(o, r, rod('#c08a58', .011, [k * W * .286 - .17, .58, -b + .03], [k * W * .286 + .17, .58, -b + .03]), rod('#c08a58', .011, [k * W * .286, .41, -b + .03], [k * W * .286, .75, -b + .03])); } }
  if (n === 0) for (const [x, y, w, h, c] of [[-.30, .42, .20, .17, '#e3a27d'], [.34, .30, .16, .20, '#a9c79a']]) { const p = rbox(c, w, h, .012, .006, [x, y, -b + .004]); p.rotation.z = .08; g.add(p); }
  const trim = [];  if (n === 1) for (const k of [-1, 1]) { const Q = []; for (let i = 0; i <= 12; i++) { const u = i / 12, v = 1 - u; Q.push([k * (v * v * (a + .06) + 2 * u * v * a * .55 + u * u * .02), v * v * -.02 + 2 * u * v * .62 + u * u * 1.55]); } trim.push(Q); } else if (n === 2) trim.push([[-a, 0], [-a, .74]], [[a, 0], [a, .74]], [[-a, .74], [0, 1.66]], [[a, .74], [0, 1.66]]); else trim.push([[-a, 0], [-a, .84]], [[a, 0], [a, .84]]); for (const P of trim) for (let i = 0; i + 1 < P.length; i++) g.add(rod('#a8714c', .026, [P[i][0], P[i][1], -b + .02], [P[i + 1][0], P[i + 1][1], -b + .02]));
  /* 옆 벽: 뒤에서 앞으로 낮아짐 */ for (const k of [-1, 1]) { const q = new THREE.Shape(); q.moveTo(-b, -.02); q.lineTo(-b, .46); q.quadraticCurveTo(0, .30, b, .16); q.lineTo(b, -.02); const w = cloth(q, n === 2 ? '#f3e2c2' : COL[0], .04); w.rotation.y = -Math.PI / 2; w.position.set(k * (a + .02) + .02, 0, 0); w.scale.z = 1; w.rotation.y = -Math.PI / 2; w.scale.x = 1; g.add(w); w.geometry.computeVertexNormals(); w.rotation.y = Math.PI / 2; w.scale.x = -1; w.material.side = THREE.DoubleSide; }
  /* 뒷벽의 알전구 */ const N = Math.round(W / .24), y0 = [.64, .86, .92][n]; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, x = u * (a - .06) * (n === 1 ? .52 : 1), o = new THREE.Mesh(new THREE.SphereGeometry(.024, 12, 9), lit(['#ffe08a', '#ffc4a0', '#c4ecc9', '#ffd6ea'][i % 4])); o.position.set(x, y0 - .10 * (1 - u * u), -b + .055); g.add(o); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 28, 18), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: paint(4, 128, (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#54406e'); q.addColorStop(.5, '#8a5c78'); q.addColorStop(1, '#6a4a5e'); x.fillStyle = q; x.fillRect(0, 0, w, h); }) })); dome.renderOrder = -8; g.add(dome);
  const mat_ = rbox('#c9705c', .52, .03, .22, .012, [0, -.02, b + .22]); g.add(mat_); return g;
}
/** 깔개는 납작해서 그림으로 그림(가로 1 = 한 칸). 세 겹을 겹쳐 도톰해 보임 */
const ell_ = (x, a, b, r, q = r) => { x.beginPath(); x.ellipse(a, b, r, q, 0, 0, 7); x.fill(); }, RUG = {
  r1: [2, 2, (x) => { x.fillStyle = '#fbeed6'; for (let i = 0; i < 11; i++) for (const y of [6, 180]) { x.beginPath(); x.roundRect(17 + i * 14.4, y, 7, 14, 3); x.fill(); } x.beginPath(); x.roundRect(12, 14, 176, 172, 8); x.fill(); x.save(); x.clip(); x.fillStyle = '#ee7d66'; for (let i = 0; i < 5; i++) x.fillRect(0, 22 + i * 36, 200, 18); x.restore(); }],
  r2: [2, 2, (x) => { x.fillStyle = '#7fb9dd'; ell_(x, 100, 100, 94); x.fillStyle = '#fbf3e0'; ell_(x, 100, 100, 74); x.fillStyle = '#7fb9dd'; ell_(x, 100, 100, 58); x.fillStyle = '#a9d6ef'; ell_(x, 100, 100, 30); }],
  r3: [3, 2, (x) => { x.fillStyle = '#ff9d52'; x.beginPath(); x.moveTo(196, 100); x.quadraticCurveTo(250, 40, 286, 34); x.quadraticCurveTo(272, 100, 286, 166); x.quadraticCurveTo(250, 160, 196, 100); x.fill(); ell_(x, 118, 100, 106, 78); x.save(); x.beginPath(); x.ellipse(118, 100, 106, 78, 0, 0, 7); x.clip(); x.strokeStyle = '#fff1d8'; x.lineWidth = 15; for (const c of [92, 140, 188]) { x.beginPath(); x.arc(c - 80, 100, 108, -.95, .95); x.stroke(); } x.restore(); x.fillStyle = '#4a3036'; ell_(x, 52, 78, 9, 10); x.fillStyle = '#ffc49a'; ell_(x, 56, 122, 13, 8); }],
  r4: [3, 2, (x) => { x.fillStyle = '#fbfdff'; for (const [a, b, r] of [[150, 104, 78], [76, 118, 60], [228, 116, 62], [112, 74, 54], [190, 72, 56]]) ell_(x, a, b, r); x.strokeStyle = '#d3e2f2'; x.lineWidth = 8; x.lineCap = 'round'; for (const [a, b, r] of [[112, 86, 34], [196, 92, 36], [150, 136, 30]]) { x.beginPath(); x.arc(a, b, r, .2, 2.6); x.stroke(); } }],
  r5: [2, 2, (x) => { x.save(); x.beginPath(); x.roundRect(8, 8, 184, 184, 14); x.clip(); ['#f29a8c', '#ffd98a', '#a8d8b8', '#a9cbe8', '#fbe9cf', '#d3b8e6', '#ffc2a0', '#b9dc98', '#f5b8cf'].forEach((c, i) => { x.fillStyle = c; x.fillRect(8 + (i % 3) * 61.4, 8 + Math.floor(i / 3) * 61.4, 62, 62); }); x.restore(); x.strokeStyle = '#fffaf0'; x.lineWidth = 3; x.setLineDash([8, 6]); for (const q of [69.4, 130.8]) { x.beginPath(); x.moveTo(q, 10); x.lineTo(q, 190); x.moveTo(10, q); x.lineTo(190, q); x.stroke(); } x.setLineDash([]); }],
  paw: [1, 1, (x) => { x.fillStyle = '#f0a03c'; ell_(x, 50, 62, 21, 17); for (const [a, b] of [[22, 42], [39, 27], [61, 27], [78, 42]]) ell_(x, a, b, 8.5, 10); }] }, RT = {};
const sheet_ = (id) => { const [w, h, f] = RUG[id], t = RT[id] ??= paint(w * 200, h * 200, (x) => { x.scale(2, 2); f(x); }), m = (c) => new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, color: c }), q = new THREE.Group(), g = new THREE.PlaneGeometry(w * C * .97, h * C * .97).rotateX(-Math.PI / 2); if (id === 'paw') { const o = new THREE.Mesh(new THREE.PlaneGeometry(.20, .20).rotateX(-Math.PI / 2), m('#ffffff')); o.position.y = .0935; return o; } for (const [y, c] of [[.004, '#b9a08f'], [.010, '#cdb7a6'], [.017, '#ffffff']]) { const o = new THREE.Mesh(g, m(c)); o.position.y = y; o.receiveShadow = true; q.add(o); } return q; };
const model = (g) => { if (RUG[g.mesh]) return sheet_(g.mesh); const o = G.W.mesh(g.mesh), q = new THREE.Group(); q.add(o); if (g.s) o.scale.setScalar(g.s); if (g.kind === 'rug') { o.castShadow = false; o.position.y = .003; if (g.mesh === 'r6') q.add(sheet_('paw')); } return q; };
export const gearMesh = (g) => (g.slot === 'tent' ? (() => { const q = new THREE.Group(); q.add(G.W.mesh(g.mesh)); return q; })() : model(g));
/** 가구를 그 칸에 놓음 */
function seat(o, g, p, T, h = 0) { const [a, b] = foot(g, p.r); o.position.set((p.x + a / 2) * C - T.w * C / 2, h + (layer(g) === 'body' || layer(g) === 'lamp' ? .001 : 0), -((p.y + b / 2) * C - T.d * C / 2)); o.rotation.y = -p.r * Math.PI / 2; }
function furnish(keep = null) {
  if (!inn) return; const L = laid(inn.k), old = new Map(inn.items.map((q) => [q.g.id, q])); for (const q of inn.items) if (!L.some((n) => n.g === q.g) && q.g !== keep) inn.g.remove(q.o);
  inn.items = L.map((q) => { const o = old.get(q.g.id)?.o || model(q.g); if (!o.parent) { inn.g.add(o); if (!G.rush && inn.done) tween(.35, (u) => o.scale.setScalar(Math.max(.01, E.back(u)))); } seat(o, q.g, q, inn.T, q.h); return { ...q, o }; });
  for (const b of inn.wall) G.blocks.splice(G.blocks.indexOf(b), 1); inn.wall = []; if (!G.deco) for (const q of inn.items) { if (layer(q.g) !== 'body' || q.g.lie) continue; const [a, b] = foot(q.g, q.r), x = HX + q.o.position.x, y = HY(inn.s) - q.o.position.z, w = { x, y, r: .12 }; if (a !== b) { const e = (Math.max(a, b) - 1) * C / 2; w.seg = a > b ? [x - e, y, x + e, y] : [x, y - e, x, y + e]; } inn.wall.push(w); G.blocks.push(w); } inn.done = true;
}
/** 방 전체가 보이는 카메라 */
export const look_ = (now = false) => { const T = inn.T, W = T.w * C, D = T.d * C, port = innerHeight > innerWidth; shot(G.deco ? { x: HX, y: HY(inn.s) + .10, h: .10, w: Math.max(W * 1.25 + .5, D * 2.0), min: port ? W + .42 : (W + .55) / .68, pit: 56 } : { x: HX, y: HY(inn.s) + (port ? .15 : .12), h: [.34, .46, .42][TENT.indexOf(T)], w: port ? Math.max(W * 1.18 + .5, D * 1.75 + .5) : D * 1.95 + 1.1, min: W + .50, pit: 38 }, { now }); };
const veil = async (v) => { $('fade').classList.toggle('off', !v); await new Promise((r) => setTimeout(r, v ? 420 : 60)); };
let back = null;
/** 그 자리의 텐트로 들어감 */
export async function enter(s) {
  const m = G.me; if (!m || inn) return; G.on = false; m.path = null; sfx('swish'); await veil(true); const k = who(s), T = tentOf(k); back = doorOf(s); inn = { s, k, T, g: shell(T), items: [], wall: [], done: false }; inn.g.position.copy(at(HX, HY(s), 0)); G.scene.add(inn.g); G.W.water.visible = false; inn.hall = { x: HX, y: HY(s), w: T.w * C, d: T.d * C }; halls.push(inn.hall); furnish();
  m.x = HX + (my() === s ? 0 : (my() - 1) * .2); m.y = HY(s) - T.d * C / 2 + .16; m.h = 0; m.px = m.x; m.py = m.y; m.face = Math.PI; m.lift = 0; document.body.classList.add('inn_'); look_(true); bar(); await veil(false); sfx('land', { v: .4 }); G.on = !!G.roam;
}
export async function leave() {
  const m = G.me; if (!inn) return; if (G.deco) stopDeco(); G.on = false; if (m) m.path = null; sfx('swish'); await veil(true); drop_(); if (m && back) { [m.x, m.y] = back; m.px = m.x; m.py = m.y; m.h = null; m.face = 0; m.lift = 0; m.tilt = 0; m.clip = null; } shot('follow', { now: true }); await veil(false); G.on = !!G.roam;
}
function drop_() { for (const b of inn.wall) G.blocks.splice(G.blocks.indexOf(b), 1); halls.splice(halls.indexOf(inn.hall), 1); G.scene.remove(inn.g); G.W.water.visible = true; inn = null; $('innBar').hidden = true; document.body.classList.remove('inn_'); }
/** 텐트 안의 단추들: 꾸미기, 옷장, 도감, 나가기 */
let extra = []; export const setBar = (L) => { extra = L; };
function bar() { const b = $('innBar'), mine = inn.s === my(), B = (t, f, c = '') => { const q = el('button', c, t); q.onclick = () => { if (G.on) { sfx('tap'); f(); } }; return q; }; b.replaceChildren(el('b', '', mine ? '내 텐트' : `${nickOf(inn.s)}의 텐트`), ...(mine ? [B('꾸미기', () => deco(), 'go'), ...extra.map(([t, f]) => B(t, f))] : []), B('나가기', () => leave())); b.hidden = false; }
/** 텐트 안에서 앉거나 누울 수 있는 것 가운데 가장 가까운 것 */
export function restSpot(m) { if (!inn || G.deco) return null; let b = null, d = .60; for (const q of inn.items) { if (!q.g.sit && !q.g.lie) continue; const x = HX + q.o.position.x, y = HY(inn.s) - q.o.position.z, [a, c] = foot(q.g, q.r), k = Math.hypot(Math.max(0, Math.abs(m.x - x) - (a - 1) * C / 2), Math.max(0, Math.abs(m.y - y) - (c - 1) * C / 2)); if (k < d) { d = k; b = { x, y, g: q.g, r: q.r }; } } return b; }

// ───────── 앉기, 눕기 ─────────
/** 내 몸짓을 모두에게: {c 동작, l 높이, t 눕는 각, f 보는 쪽} 또는 0 */
export const pose = (v) => { const m = G.me; if (!m) return; put('pose.' + my(), v || 0); act_(m, v); };
const act_ = (m, v) => { m.clip = v?.c ? [v.c] : null; m.tilt = v?.t || 0; m.sleepy = v?.z || 0; };
/** 모든 기기에서: 친구의 몸짓과 쿨쿨 */
export function poses() { const old = [0, 0, 0]; let t = 0; each((dt) => { t -= dt; const puffZ = t <= 0; if (puffZ) t = 1.5; for (const s of kids()) { const m = G.team[s], v = fact('pose.' + s) || 0, sig = JSON.stringify(v); if (!m) continue; if (m !== G.me && sig !== old[s]) { old[s] = sig; act_(m, v); } if (puffZ && m.sleepy && !G.rush) stars(m.x, m.y + .1, (m.h || 0) + .55, 3, '#cfd8ff'); } }); }
/** 의자에 앉거나 침대에 누움. 단추를 누르거나 움직이면 일어남 */
export async function rest(q) {
  const m = G.me, g = q.g, x0 = m.x, y0 = m.y, f = -q.r * Math.PI / 2; G.on = false; m.path = null; sfx('jump', { v: .5 }); await tween(.32, (u) => { m.x = x0 + (q.x - x0) * u; m.y = y0 + (q.y - y0) * u; m.lift = Math.sin(u * Math.PI) * .16 + (g.lie || g.sit) * u; }); m.want = null;
  if (g.lie) { m.lift = g.lie + .02; m.face = g.across ? f - Math.PI / 2 : f; m.x = q.x + Math.sin(m.face) * .22; m.y = q.y - Math.cos(m.face) * .22; pose({ c: 'Idle_Loop', t: -Math.PI / 2 + .06, z: 1 }); m.feel('sad', 600, true); } else { m.face = f; m.lift = g.sit - .10; pose({ c: 'Sitting_Idle_Loop' }); m.feel('joy', 3, true); }
  await getUp(g.lie ? '일어나기' : '일어서기'); m.feel('joy', 1.4, true); m.lift = 0; m.x = x0; m.y = y0; m.px = x0; m.py = y0; pose(0); sfx('land', { v: .4 });
}
/** '일어나기' 단추를 누를 때까지 기다림 */
export const getUp = (t) => new Promise((ok) => { const b = $('act'); b.textContent = t; b.hidden = false; const f = () => { b.hidden = true; b.onclick = null; removeEventListener('keydown', kd); ok(); }, kd = (e) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); f(); } }; b.onclick = f; addEventListener('keydown', kd); });

// ───────── 놀러 가기 ─────────
let ans = null; const ASK = 20;
/** 친구 텐트의 문을 두드림. 허락하면 들어감 */
export async function knock(s, tip) {
  if (!present(s)) { await tip('xk1', 500); return; } const id = Math.random().toString(36).slice(2, 8), me = my(); sfx('hit-soft'); goal(`${nickOf(s)}에게 물어보는 중이에요`); cast({ k: 'knock', s: me, to: s, id }); G.me.want = Math.PI; const v = await new Promise((ok) => { ans = { id, ok }; let n = 0; const t = setInterval(() => { if (++n * 2 >= ASK || !ans) { clearInterval(t); ok(null); return; } if (n < 3) cast({ k: 'knock', s: me, to: s, id }); }, 2000); }); ans = null; goal(null); if (v == null) await tip('xk2', 500); else if (!v) await tip('xk3', 500); else { sfx('get'); await enter(s); }
}
on('knock2', (o) => { if (ans?.id === o.id) { const f = ans.ok; ans = null; f(o.v); } });
const seen = new Set(); on('knock', (o) => {
  if (o.to !== my() || !G.playing || seen.has(o.id)) return; seen.add(o.id); const b = $('knock'), d = el('div'), done = (v) => { cast({ k: 'knock2', id: o.id, v }); clearTimeout(t); d.remove(); if (!b.children.length) b.hidden = true; sfx(v ? 'get' : 'tap'); }, B = (t, v, c = '') => { const q = el('button', c, t); q.onclick = () => done(v); return q; }, t = setTimeout(() => { d.remove(); if (!b.children.length) b.hidden = true; }, ASK * 1000); d.innerHTML = mark(o.s); d.append(el('p', '', `${jo(nickOf(o.s), '이', '가')} 내 텐트에 놀러 오고 싶대요!`), B('들어와!', 1, 'go'), B('다음에', 0)); b.append(d); b.hidden = false; sfx('bell-pick', { own: true }); navigator.vibrate?.(60);
});

// ───────── 꾸미기 ─────────
const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let sel = null, drag = null, tab = 'all', plateM = null, off = [];
const cellAt = (sx, sy) => { const p = pick(sx, sy, .02); return p ? [(p[0] - HX) / C + inn.T.w / 2, (p[1] - HY(inn.s)) / C + inn.T.d / 2] : null; };
const under = (sx, sy) => { ray.setFromCamera(v2.set(sx / innerWidth * 2 - 1, 1 - sy / innerHeight * 2), G.cam); let b = null, d = 1e9; for (const q of inn.items) for (const h of ray.intersectObject(q.o, true)) { const k = h.distance + (q.g.kind === 'rug' ? .05 : 0); if (k < d) { d = k; b = q; } } if (b) return b; const c = cellAt(sx, sy); if (!c) return null; const x = Math.floor(c[0]), y = Math.floor(c[1]), L = inn.items.filter((q) => { const [a, e] = foot(q.g, q.r); return x >= q.x && x < q.x + a && y >= q.y && y < q.y + e; }); return L[L.length - 1] || null; };
/** 고른 가구 밑의 네모(초록 = 놓을 수 있음, 빨강 = 없음) */
function tile(g, p, ok) { if (!plateM) { plateM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .62, depthWrite: false, fog: false })); plateM.renderOrder = 4; } if (!g) { plateM.parent?.remove(plateM); return; } if (plateM.parent !== inn.g) inn.g.add(plateM); const [a, b] = foot(g, p.r); plateM.scale.set(a * C - .02, 1, b * C - .02); plateM.position.set((p.x + a / 2) * C - inn.T.w * C / 2, .034, -((p.y + b / 2) * C - inn.T.d * C / 2)); plateM.material.color.set(ok ? '#8fd45a' : '#ff6a5a'); }
const others_ = (g) => inn.items.filter((q) => q.g !== g), save = (g, p) => add('tent', { k: inn.k, w: g.id, v: p ? { x: p.x, y: p.y, r: p.r } : null });
const say = (t) => { const p = $('deco').querySelector('.tell'); if (p) { p.textContent = t; p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); } };
const HELP = '가구를 손가락으로 끌어서 옮겨요.';
function choose(g) { sel = g; const q = g && inn.items.find((i) => i.g === g); if (q) { tile(g, q, true); say(`${g.n}: 끌어서 옮기거나 돌려요.`); } else { tile(null); say(HELP); } tools(); }
/** 꾸미기 화면을 엶 */
export function deco() {
  if (!inn || G.deco) return; G.deco = true; G.on = false; document.body.classList.add('deco_'); G.me.hide(true); $('innBar').hidden = true; furnish(); look_(); const P = $('deco'); P.hidden = false; tab = 'all'; sel = null; draw(); const pad = $('decoPad'); pad.hidden = false;
  const down = (e) => { if (drag) return; e.preventDefault(); const q = under(e.clientX, e.clientY); if (!q) { choose(null); return; } sfx('tap', { v: .6 }); choose(q.g); const c = cellAt(e.clientX, e.clientY); drag = { g: q.g, id: e.pointerId, p: { x: q.x, y: q.y, r: q.r }, from: { x: q.x, y: q.y, r: q.r }, dx: c[0] - q.x, dy: c[1] - q.y, ok: true, o: q.o }; };
  const move = (e) => { if (drag && e.pointerId === drag.id) slide_(e.clientX, e.clientY); }, up = (e) => { if (drag && e.pointerId === drag.id) release(); }; pad.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); off = [() => pad.removeEventListener('pointerdown', down), () => removeEventListener('pointermove', move), () => removeEventListener('pointerup', up), () => removeEventListener('pointercancel', up)];
}
function slide_(sx, sy) { const c = cellAt(sx, sy), d = drag, T = inn.T, [a, b] = foot(d.g, d.p.r); if (!c) return; const x = Math.max(0, Math.min(T.w - a, Math.round(c[0] - d.dx))), y = Math.max(0, Math.min(T.d - b, Math.round(c[1] - d.dy))); if (x === d.p.x && y === d.p.y && d.moved) return; if (x !== d.p.x || y !== d.p.y) { d.moved = true; sfx('tick', { v: .5 }); } d.p.x = x; d.p.y = y; const h = fits(d.g, d.p, T, others_(d.g)); d.ok = h >= 0; seat(d.o, d.g, d.p, T, Math.max(0, h) + (d.moved ? .05 : 0)); tile(d.g, d.p, d.ok); }
function release() { const d = drag; drag = null; if (!d.moved && !d.fresh) { choose(d.g); return; } if (d.ok) { save(d.g, d.p); sfx('land', { v: .7 }); furnish(); choose(d.g); } else { sfx('repel', { v: .5 }); if (d.fresh) { inn.g.remove(d.o); choose(null); } else { furnish(); choose(d.g); } say('거기에는 놓을 수 없어요. 빈 칸에 놓아요.'); } draw(); }
/** 넣어 둔 것을 꺼내어 빈자리에 놓음 */
function bring(g) { const p = vacant(g, inn.T, inn.items); if (!p) { sfx('repel', { v: .5 }); say('놓을 자리가 없어요. 다른 가구를 옮기거나 넣어 봐요.'); return; } save(g, p); sfx('get', { v: .7 }); furnish(); choose(g); draw(); }
function turn() { const q = inn.items.find((i) => i.g === sel); if (!q) return; for (let k = 1; k < 4; k++) { const r = (q.r + k) % 4, [a, b] = foot(sel, r); for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [1, 0], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = { x: Math.max(0, Math.min(inn.T.w - a, q.x + dx)), y: Math.max(0, Math.min(inn.T.d - b, q.y + dy)), r }; if (fits(sel, p, inn.T, others_(sel)) >= 0) { save(sel, p); sfx('swish', { v: .6 }); furnish(); choose(sel); return; } } } say('자리가 좁아서 돌릴 수 없어요.'); }
function stow() { if (!sel) return; const g = sel; save(g, null); sfx('box-open', { v: .6 }); furnish(); choose(null); say(`${g.n}: 넣어 두었어요. 아래에서 다시 꺼낼 수 있어요.`); draw(); }
function tools() { const b = $('deco').querySelector('.tools'); if (!b) return; const on_ = !!inn.items.find((i) => i.g === sel); for (const q of b.querySelectorAll('[data-t]')) q.disabled = !on_; for (const q of $('deco').querySelectorAll('.gd')) q.classList.toggle('on', q.dataset.id === sel?.id); }
/** 아래(눕힌 화면에서는 오른쪽)의 판: 도구와 가진 가구 */
function draw() {
  const P = $('deco'), B = (t, f, c = '') => { const q = el('button', c, t); q.onclick = () => f(); return q; }, h = el('header'), nav = el('nav'), g = el('div', 'goods'), T = el('div', 'tools'), y = P.querySelector('.goods')?.scrollTop || 0, told = P.querySelector('.tell')?.textContent || HELP, own = GEAR.filter((q) => has(q.id, inn.k));
  T.append(B('돌리기', turn), B('넣어 두기', stow), B('다 했어요', () => { sfx('go'); stopDeco(); }, 'go')); T.children[0].dataset.t = T.children[1].dataset.t = 1; h.append(el('p', 'tell', told));
  for (const [id, n] of [['all', '모두'], ...Object.entries(KINDS)]) { if (id !== 'all' && !own.some((q) => q.kind === id)) continue; nav.append(B(n, () => { sfx('tap'); tab = id; draw(); P.querySelector('.goods').scrollTop = 0; }, id === tab ? 'on' : '')); }
  for (const q of own.filter((o) => tab === 'all' || o.kind === tab)) { const b = el('button', 'gd'), i = new Image(), here = inn.items.some((o) => o.g === q); i.src = `img/g-${q.id}.webp`; i.alt = ''; i.draggable = false; b.dataset.id = q.id; b.append(i, el('span', '', q.n)); if (here) b.append(el('em', '', '놓았어요')); b.classList.toggle('have', here); b.onclick = () => { if (here) { sfx('tap'); choose(q); } else bring(q); }; g.append(b); }
  P.replaceChildren(h, T, nav, g); g.scrollTop = y; tools();
}
function stopDeco() { for (const f of off) f(); off = []; drag = null; tile(null); sel = null; G.deco = false; document.body.classList.remove('deco_'); $('deco').hidden = true; $('decoPad').hidden = true; furnish(); const m = G.me; if (m && inn) { m.hide(false); /* 가구가 놓인 자리면 비킴 */ m.x = HX; m.y = HY(inn.s) - inn.T.d * C / 2 + .16; G.slide(m); look_(); bar(); G.on = !!G.roam; } }
watch((t) => { if (!['tent', 'own', 'wear', 'file', 'join', 'kid'].includes(t) || !out[0]) return; pitch(); if (inn && !drag) { if (tentOf(inn.k) !== inn.T && !G.deco) { const s = inn.s; drop_(); inn = null; const b = back; enter(s).then(() => { back = b; }); } else if (!G.deco || inn.s !== my()) furnish(); } });
void gearOf; void wait; void TV;
