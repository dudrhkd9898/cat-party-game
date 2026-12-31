// 텐트: 바깥 모습과 이름표, 안(네모칸 방), 꾸미기, 친구 텐트에 놀러 가기(주인의 허락을 받음), 앉기와 눕기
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
import { loadFine } from './fine.js';
import { cars, sway, piano } from './fun.js';
import { CELL as C, GEAR, KINDS, gearOf, tentOf, has, foot, fits, laid, vacant, layer } from './gear.js';
const $ = (i) => document.getElementById(i), HX = 50, HY = (s) => s * 22, who = (s) => X.get('slot' + s)?.kid, nickOf = (s) => V.kids[who(s)]?.nick || '친구';
/** 텐트 셋이 서는 곳(문은 앞쪽) */
export const SPOT = [[-2.85, 2.72], [-.10, 2.98], [2.65, 2.80]];
// 또렷하게 빚은 가구·텐트·상점(tools/fine). 캠핑장을 열기 전에 불러 둠
let FG = null, FC = null, FY = null, FP = null; export const fineReady = () => Promise.all(['fine_gear', 'fine_camp', 'fine_yard', 'fine_play'].map((n) => loadFine(n))).then((L) => { [FG, FC, FY, FP] = L; });
/** 섬에 심은 것들 [[이름, x, y, 크기, 각]…]을 한 덩어리로 */
export function fineField(L) { const S = L.map(([n, x, y, s, r]) => ({ g: FY.G[n], m: new THREE.Matrix4().compose(at(x, y, height(x, y) - .012), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(s, s, s)) })), n = S.reduce((a, q) => a + q.g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Uint16Array(n * 2), K = new Uint8Array(n), I = [], v = new THREE.Vector3(); let o = 0; for (const { g, m } of S) { const a = g.attributes, c = a.position.count; for (let i = 0; i < c; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m).toArray(P, (o + i) * 3); v.fromBufferAttribute(a.normal, i).transformDirection(m).toArray(N, (o + i) * 3); } U.set(a.uv.array, o * 2); K.set(a.kind.array, o); for (const i of g.index.array) I.push(i + o); o += c; } const G_ = new THREE.BufferGeometry(); G_.setAttribute('position', new THREE.BufferAttribute(P, 3)); G_.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G_.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); G_.setAttribute('kind', new THREE.BufferAttribute(K, 1)); G_.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); const q = new THREE.Mesh(G_, FY.mix(false)); q.castShadow = q.receiveShadow = true; return q; }
/** 그 이름의 모양(유리가 있으면 함께). 없으면 null */
const more = []; /** 나중에 부른 묶음(보물섬, 별섬)도 fineMesh 로 찾게 함 */ export const addFine = (F) => { if (!more.includes(F)) more.push(F); };
export function fineMesh(n) { const F = [FG, FC, FY, FP, ...more].find((f) => f?.G[n]); if (!F) return null; const g = new THREE.Group(), o = new THREE.Mesh(F.G[n], F.mix(false)); o.castShadow = o.receiveShadow = true; o.name = n; g.add(o); if (F.G[n + '_g']) { const q = new THREE.Mesh(F.G[n + '_g'], F.mix(true)); q.renderOrder = 2; g.add(q); } return g; }
const lit = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false });

// ───────── 바깥 ─────────
const out = [null, null, null];
/** 이름표가 달린 말뚝. 글은 별명 */
function plate(s) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 176; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, .213), new THREE.MeshLambertMaterial({ map: t, transparent: true })), g = new THREE.Group(); g.add(fineMesh('SignB')); m.scale.setScalar(.92); m.position.set(0, .43, .0605); g.add(m); let old = null; g.userData.say = (n) => { if (old === n) return; old = n; const f = () => { x.clearRect(0, 0, 512, 176); x.fillStyle = '#fff3d8'; x.beginPath(); x.roundRect(8, 8, 496, 160, 44); x.fill(); x.fillStyle = SHAPE[s].c; x.beginPath(); if (s === 0) x.arc(74, 88, 34, 0, 7); else if (s === 1) { x.moveTo(74, 50); x.lineTo(114, 120); x.lineTo(34, 120); } else x.roundRect(42, 56, 64, 64, 10); x.fill(); x.fillStyle = '#5a3624'; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = 96; x.font = `${z}px Jua, sans-serif`; while (x.measureText(n).width > 350 && z > 40) x.font = `${z -= 4}px Jua, sans-serif`; x.fillText(n, 306, 94); t.needsUpdate = true; }; f(); document.fonts?.load('40px Jua', '냥').then(f).catch(() => {}); }; return g; }
/** 텐트를 저장에 적힌 대로 세움. 바뀌면 다시 세움 */
export function pitch() {
  for (const s of [0, 1, 2]) {
    const k = who(s), T = k ? tentOf(k) : null, q = out[s] ??= { id: null, g: new THREE.Group(), sign: plate(s), wall: [] }, [x, y] = SPOT[s]; if (!q.g.parent) { G.scene.add(q.g); G.scene.add(q.sign); }
    q.sign.visible = !!k; if (k) { q.sign.userData.say(nickOf(s)); const w = T.big ? 1.16 : 1.03, d = T.big ? 1.04 : .92; q.sign.position.copy(at(x + w, y - d, height(x + w, y - d))); q.sign.rotation.y = -.10; }
    /* 자리를 두른 울타리(앞이 열림) */ const big = T?.big ? 1.13 : 1; if (q.big !== big) { if (q.ring) { G.scene.remove(q.ring); G.blocks = G.blocks.filter((b) => !q.fence.includes(b)); } q.big = big; q.ring = fineMesh('Site'); q.ring.scale.set(big, 1, big); q.ring.position.copy(at(x, y, height(x, y - .5) - .01)); G.scene.add(q.ring); const p = (i) => { const a = (34 + i * 292 / 10) * Math.PI / 180; return [x + 1.10 * big * Math.sin(a), y - 1.0 * big * Math.cos(a)]; }; q.fence = Array.from({ length: 10 }, (_, i) => { const [a, b] = p(i), [c, d2] = p(i + 1); return { x: (a + c) / 2, y: (b + d2) / 2, r: .05, seg: [a, b, c, d2] }; }); G.blocks.push(...q.fence); }
    const id = T ? T.id + s : 'none'; if (q.id === id) continue; if (T?.pack && !fineMesh(T.mesh)) { gearReady(T).catch(() => {}); continue; } /* 묶음이 오면 다음 번에 세움 */ const first = q.id == null; q.id = id; q.g.clear(); for (const b of q.wall) G.blocks.splice(G.blocks.indexOf(b), 1); q.wall = []; const wall = (dx, dy, r) => { const b = { x: x + dx, y: y + dy, r }; q.wall.push(b); G.blocks.push(b); };
    if (!T) continue;
    const m = fineMesh(T.mesh), z = 1; m.position.copy(at(x, y, height(x, y) - .01)); m.rotation.y = (s - 1) * -.10; q.g.add(m); for (const w of T.wall) wall(...w);
    if (!first && !G.rush) { sfx('appear-up'); puff(x, y - .5, .2, 12, 1.3); stars(x, y - .4, .8, 20, '#ffe08a'); tween(.7, (u) => m.scale.setScalar(Math.max(.01, z * E.back(u)))); }
  }
}
/** 문 앞의 자리 */
export const doorOf = (s) => { const T = tentOf(who(s)); return [SPOT[s][0] + (T.dx || 0), SPOT[s][1] - T.door]; };

// ───────── 안 ─────────
/** 지금 들어가 있는 방: {s 주인 자리, k 주인, T 텐트, g 묶음, hall, items [{g, o 물건, …}]} */
export let inn = null; const Fl = {};
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** 텐트 안의 방: 네모칸 바닥과 벽(tools/fine/tents.py 의 Room1~3, room8.py 의 Room4~11) */
function shell(T) {
  const g = new THREE.Group(), b = T.d * C / 2; g.add(fineMesh(T.room)); const S = T.sky || ['#54406e', '#8a5c78', '#6a4a5e'];
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 28, 18), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: paint(4, 128, (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h); S.forEach((c, i) => q.addColorStop(i / 2, c)); x.fillStyle = q; x.fillRect(0, 0, w, h); }) })); dome.renderOrder = -8; dome.name = 'dome'; g.add(dome);
  const mat_ = fineMesh('DoorMat'); mat_.position.set(0, -.012, b + .22); g.add(mat_); return g;
}
/** 나중에 부르는 가구의 묶음을 불러 둠 */
const packs = {}; export const gearReady = (g) => (g?.pack ? packs[g.pack] ??= loadFine(g.pack).then(addFine, (e) => { delete packs[g.pack]; throw e; }) : Promise.resolve());
const build = (g) => { const o = fineMesh(g.mesh) || (() => { const q = new THREE.Group(); q.add(G.W.mesh(g.mesh)); return q; })(), q = new THREE.Group(); q.add(o); if (g.s) o.scale.setScalar(g.s); if (g.kind === 'rug') { if (g.a > 1) o.scale.y = .55; o.traverse((m) => { m.castShadow = false; }); }
  for (const [n, x, h, z] of g.part || []) { const p = fineMesh(n), t = new THREE.Group(); t.position.set(x, h, z); if (g.fun === 'globe') t.rotation.z = -.401; t.add(p); q.add(t); (q.userData.part ??= {})[n] = g.fun === 'train' ? t : p; } if (g.fun === 'train') cars(q.userData.part, .22); q.userData.ready = true; return q; };
/** 가구 하나. 아직 못 받은 묶음이면 빈 채로 두었다가 오는 대로 채움 */
const model = (g) => { if (!g.pack || fineMesh(g.mesh)) return build(g); const q = new THREE.Group(), go = (k = 0) => gearReady(g).then(() => { const b = build(g); q.add(...b.children); Object.assign(q.userData, b.userData); }, () => { if (k < 8) setTimeout(() => go(k + 1), 1500 * (k + 1)); }); go(); return q; };
/** 상점에서 보여 줄 모양. room = 텐트의 안 */
export const gearMesh = (g, room = false) => (g.slot === 'tent' ? fineMesh(room ? g.room : g.mesh) : model(g));
/** 가구를 그 칸에 놓음 */
function seat(o, g, p, T, h = 0) { const [a, b] = foot(g, p.r); o.position.set((p.x + a / 2) * C - T.w * C / 2, h + (layer(g) === 'body' || layer(g) === 'lamp' ? .001 : 0), -((p.y + b / 2) * C - T.d * C / 2)); o.rotation.y = -p.r * Math.PI / 2; }
function furnish(keep = null) {
  if (!inn) return; const L = laid(inn.k), old = new Map(inn.items.map((q) => [q.g.id, q])); for (const q of inn.items) if (!L.some((n) => n.g === q.g) && q.g !== keep) inn.g.remove(q.o);
  inn.items = L.map((q) => { const o = old.get(q.g.id)?.o || model(q.g); if (!o.parent) { inn.g.add(o); if (!G.rush && inn.done) tween(.35, (u) => o.scale.setScalar(Math.max(.01, E.back(u)))); } seat(o, q.g, q, inn.T, q.h); return { ...q, o }; });
  for (const b of inn.wall) G.blocks.splice(G.blocks.indexOf(b), 1); inn.wall = []; if (!G.deco) for (const q of inn.items) { const W = q.g.wall; if (layer(q.g) !== 'body' || q.g.lie || W === 0) continue; const [a, b] = foot(q.g, q.r), [x, y] = spotOf(q), w = { x, y, r: W > 0 ? W : .12 }, f = q.o.rotation.y; if (W === 'back') { const cx = x - Math.sin(f) * .24, cy = y + Math.cos(f) * .24, ux = Math.cos(f) * .27, uy = Math.sin(f) * .27; Object.assign(w, { x: cx, y: cy, seg: [cx - ux, cy - uy, cx + ux, cy + uy] }); } else if (a !== b) { const e = (Math.max(a, b) - 1) * C / 2; w.seg = a > b ? [x - e, y, x + e, y] : [x, y - e, x, y + e]; } inn.wall.push(w); G.blocks.push(w); } inn.done = true;
}
/** 방 안의 물건이 놓인 자리 */
export const spotOf = (q) => [HX + q.o.position.x, HY(inn.s) - q.o.position.z];
/** 방 전체가 보이는 카메라 */
export const look_ = (now = false) => { const T = inn.T, W = T.w * C, D = T.d * C, port = innerHeight > innerWidth; shot(G.deco ? { x: HX, y: HY(inn.s) + .10, h: .10, w: Math.max(W * 1.25 + .5, D * 2.0), min: port ? W + .42 : (W + .55) / .68, pit: 56 } : { x: HX, y: HY(inn.s) + (port ? .15 : .12), h: { tent1: .34, tent2: .46 }[T.id] || .42, w: port ? Math.max(W * 1.18 + .5, D * 1.75 + .5) : D * 1.95 + 1.1, min: W + .50, pit: 38 }, { now }); };
/** 방마다 다른 빛. 방이 없으면 캠핑장의 빛으로 되돌림 */
export function lights(T = inn?.T) { const W = G.W, [a, b, c] = T?.light || [W.place.sun, ...W.place.hemi]; W.sun.color.set(a); W.hemi.color.set(b); W.hemi.groundColor.set(c); }
const veil = async (v) => { $('fade').classList.toggle('off', !v); await new Promise((r) => setTimeout(r, v ? 420 : 60)); };
let back = null;
/** 그 자리의 텐트로 들어감 */
export async function enter(s) {
  const m = G.me; if (!m || inn) return; G.on = false; m.path = null; sfx('swish'); await veil(true); const k = who(s), T = tentOf(k), late = (t) => new Promise((r) => setTimeout(r, t)); await Promise.all([Promise.race([gearReady(T).catch(() => {}), late(12000)]), Promise.race([Promise.all(laid(k).map((q) => gearReady(q.g).catch(() => {}))), late(6000)])]);
  if (!fineMesh(T.room)) { await veil(false); G.on = !!G.roam; goal('텐트를 아직 받는 중이에요. 조금 뒤에 다시 해 봐요.'); await late(2400); goal(null); return; } back = doorOf(s); inn = { s, k, T, g: shell(T), items: [], wall: [], done: false }; inn.g.position.copy(at(HX, HY(s), 0)); G.scene.add(inn.g); G.W.water.visible = false; lights(); inn.hall = { x: HX, y: HY(s), w: T.w * C, d: T.d * C }; halls.push(inn.hall); furnish();
  m.x = HX + (my() === s ? 0 : (my() - 1) * .2); m.y = HY(s) - T.d * C / 2 + .16; m.h = 0; m.px = m.x; m.py = m.y; m.face = Math.PI; m.lift = 0; document.body.classList.add('inn_'); look_(true); bar(); await veil(false); sfx('land', { v: .4 }); G.on = !!G.roam;
}
export async function leave() {
  const m = G.me; if (!inn) return; if (G.deco) stopDeco(); G.on = false; if (m) m.path = null; sfx('swish'); await veil(true); drop_(); if (m && back) { [m.x, m.y] = back; m.px = m.x; m.py = m.y; m.h = null; m.face = 0; m.lift = 0; m.tilt = 0; m.clip = null; } shot('follow', { now: true }); await veil(false); G.on = !!G.roam;
}
function drop_() { for (const b of inn.wall) G.blocks.splice(G.blocks.indexOf(b), 1); halls.splice(halls.indexOf(inn.hall), 1); G.scene.remove(inn.g); G.W.water.visible = true; inn = null; lights(); $('innBar').hidden = true; document.body.classList.remove('inn_'); }
/** 텐트 안의 단추들: 꾸미기, 옷장, 도감, 나가기 */
let extra = []; export const setBar = (L) => { extra = L; };
function bar() { const b = $('innBar'), mine = inn.s === my(), B = (t, f, c = '') => { const q = el('button', c, t); q.onclick = () => { if (G.on) { sfx('tap'); f(); } }; return q; }; b.replaceChildren(el('b', '', mine ? '내 텐트' : `${nickOf(inn.s)}의 텐트`), ...(mine ? [B('꾸미기', () => deco(), 'go'), ...extra.map(([t, f]) => B(t, f))] : []), B('나가기', () => leave())); b.hidden = false; }
/** 텐트 안에서 앉거나 눕거나 갖고 놀 수 있는 것 가운데 가장 가까운 것 */
export function restSpot(m) { if (!inn || G.deco) return null; let b = null, d = .60; for (const q of inn.items) { if (!q.g.sit && !q.g.lie && !q.g.fun) continue; const [x, y] = spotOf(q), [a, c] = foot(q.g, q.r), k = Math.hypot(Math.max(0, Math.abs(m.x - x) - (a - 1) * C / 2), Math.max(0, Math.abs(m.y - y) - (c - 1) * C / 2)); if (k < d) { d = k; b = { x, y, g: q.g, r: q.r, o: q.o, h: q.h }; } } return b; }

// ───────── 앉기, 눕기 ─────────
/** 내 몸짓을 모두에게: {c 동작, l 높이, t 눕는 각, f 보는 쪽} 또는 0 */
export const pose = (v) => { const m = G.me; if (!m) return; put('pose.' + my(), v || 0); act_(m, v); };
const act_ = (m, v) => { m.clip = v?.c ? [v.c] : null; m.tilt = v?.t || 0; m.sleepy = v?.z || 0; };
/** 모든 기기에서: 친구의 몸짓과 쿨쿨 */
export function poses() { const old = [0, 0, 0]; let t = 0; each((dt) => { t -= dt; const puffZ = t <= 0; if (puffZ) t = 1.5; for (const s of kids()) { const m = G.team[s], v = fact('pose.' + s) || 0, sig = JSON.stringify(v); if (!m) continue; if (m !== G.me && sig !== old[s]) { old[s] = sig; act_(m, v); } if (puffZ && m.sleepy && !G.rush) stars(m.x, m.y + .1, (m.h || 0) + .55, 3, '#cfd8ff'); } }); }
/** 의자에 앉거나 침대에 누움. 단추를 누르거나 움직이면 일어남 */
export async function rest(q0) {
  const m = G.me, g = q0.g, x0 = m.x, y0 = m.y, f = -q0.r * Math.PI / 2, q = { ...q0, x: q0.x + Math.sin(f) * (g.at || 0), y: q0.y - Math.cos(f) * (g.at || 0) }; G.on = false; m.path = null; sfx('jump', { v: .5 }); await tween(.32, (u) => { m.x = x0 + (q.x - x0) * u; m.y = y0 + (q.y - y0) * u; m.lift = Math.sin(u * Math.PI) * .16 + (g.lie || g.sit) * u; }); m.want = null;
  if (g.lie) { m.lift = g.lie + .02; m.face = g.across ? f - Math.PI / 2 : f; m.x = q.x + Math.sin(m.face) * .22; m.y = q.y - Math.cos(m.face) * .22; pose({ c: 'Idle_Loop', t: -Math.PI / 2 + .06, z: 1 }); m.feel('sad', 600, true); } else { m.face = g.fun === 'piano' ? f + Math.PI : f; m.lift = g.sit - .10; pose({ c: 'Sitting_Idle_Loop' }); m.feel('joy', 3, true); }
  m.px = m.x; m.py = m.y; m.want = m.face;      // 옮겨 앉은 것을 걸은 것으로 보고 돌아서지 않게
  const stop = g.fun === 'swing' ? sway(q, f, m.lift) : null; if (g.fun === 'piano') await piano(q0); else await getUp(g.lie ? '일어나기' : g.fun === 'swing' ? '내리기' : '일어서기'); stop?.(); m.feel('joy', 1.4, true); m.lift = 0; m.want = null; m.x = x0; m.y = y0; m.px = x0; m.py = y0; pose(0); sfx('land', { v: .4 });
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
