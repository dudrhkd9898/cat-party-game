// 1챕터 '떠내려온 뗏목'의 이야기. 장면마다 저장하므로 어느 장면에서든 이어서 할 수 있음
import * as THREE from 'three';
import { G, shot, shake, walk, tag, wait, tween, E, height, goal as aim } from './stage.js';
import { at } from './world.js';
import { PLACE, TOPY, MS, dress, sailOf, crown, bottle, drawMap, paper } from './set.js';
import { Cat, Gull, dressGuard, KIND, SIZE } from './actors.js';
import { say, tip, tipOff, goal, el, talkState, setOnSay } from './talk.js';
import { sfx, voice, hush, music, talking } from './sound.js';
import { S, save, note } from './store.js';
import { writeWord, inkCanvas, hasTail } from './write.js';
import { spin, pop, squash, flyTo, puff, stars, THING, KNOWN } from './mill.js';
import { countCombs } from './count.js';
import { arrive, feed, carryLog, ORDERS } from './gulls.js';
import { guide, glance, go, press, progress, near } from './guide.js';
import { happen, bigWave } from './things.js';
import { fxOf } from '../nb/juice.js';
const $ = (i) => document.getElementById(i), [MX, MY] = PLACE.mill, [RX, RY] = PLACE.raft, [IX, IY] = PLACE.islet, lerp = (a, b, k) => a + (b - a) * k;
/** 장면: [이름, 선생님 메뉴에 보일 글] */
export const SCENES = [['intro', '바다 위'], ['wake', '해변에서 깨어남'], ['raft', '뗏목 찾기'], ['combs', '빗 줍기'], ['count', '빗 세기'], ['islet', '섬지기 만나기'], ['mill', '맷돌 고치기'], ['namu', '‘나무’ 쓰기'], ['no', '‘노’ 쓰기'], ['sail', '돛 만들기'], ['trip', '노 젓기'], ['pear', '‘배’ 두 번 쓰기'], ['crown', '왕관 이야기'], ['dict', '받아쓰기'], ['gulls', '갈매기 먹이'], ['end', '끝 장면'], ['free', '자유 맷돌']];
const idx = (n) => SCENES.findIndex((q) => q[0] === n), past = (n) => S.step > idx(n);
let P, me, ch, gd;

// ───────── 배우들 ─────────
/** 말할 때의 표정(없으면 그대로) */
const EMO = { p1: 'joy', p3: 'wow', p4: 'fluster', w2: 'joy', w4: 'wow', w5: 'sad', w6: 'wow', w7: 'base', c1: 'joy', c2: 'smug', c3: 'fluster', c4: 'fluster', c6: 'fluster', c8: 'smug', c9: 'joy', g0: 'fluster', g1: 'wow', g3: 'sad', g4: 'sad', m1: 'wow', m3: 'joy', m5: 'joy', m6: 'joy', m7: 'fluster', m8: 'joy', m11: 'joy', m12: 'joy', m13: 'joy', m14: 'joy', m15: 'fluster', m16: 'joy', r2: 'joy', r3: 'joy', b1: 'sad', b2: 'wow', b3: 'glare', b4: 'joy', b6: 'sad', b7: 'sad', b8: 'glare', b9: 'joy', d4: 'joy', u1: 'wow', u2: 'fluster', u4: 'wow', e1: 'joy', e2: 'wow', e3: 'glare', e4: 'glare', e5: 'joy', f3: 'fluster', s3: 'joy' };
setOnSay((who, id) => { for (const m of [ch, gd]) if (m) m.talk = 0; if (!who) return; const m = { 치: ch, 섬: gd }[who]; if (!m) return; m.talk = 1; if (EMO[id]) m.feel(EMO[id], 3.2, true); });
/** 그쪽을 봄. 얼굴이 화면에 보이도록 옆모습까지만 돌림(all = 등을 돌려서라도 그쪽을 봄) */
const look = (a, b, all) => { const q = Math.atan2(Math.sin(a.faceTo(b)), Math.cos(a.faceTo(b))); a.want = all ? q : Math.sign(q) * Math.min(Math.abs(q), 1.12); };
/** 그 자리로 옮김(장면이 바뀔 때) */
const put = (m, x, y, face = 0) => { Object.assign(m, { x, y, want: face, face, path: null, go: null, h: null, base: null, lift: 0, clip: null, px: null }); };
const crew = () => [me, ch];
/** 여럿이 이야기하는 장면을 비춤 */
const talkShot = (L, o = {}) => { const xs = L.map((m) => m.x), ys = L.map((m) => m.y), a = Math.min(...xs), b = Math.max(...xs); shot({ x: (a + b) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 - .22, h: .3, w: Math.max(3.1, b - a + 2.1), pit: 32, ...o }, { speed: o.speed || 3 }); };
export const fade = async (on, dark = false) => { const f = $('fade'); f.classList.toggle('dark', dark); f.classList.toggle('off', !on); await wait(.5); };
const cut = async (f, dark) => { await fade(true, dark); await f(); await wait(.12); await fade(false, dark); };
/** 물건을 들고 있을 때의 모양 */
const mini = (o, k) => { const g = new THREE.Group(); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); g.add(o); g.scale.setScalar(k); return g; };
const drop = (o) => o?.parent?.remove(o);

// ───────── 처음 자리 ─────────
/** 첫 화면: 해변과 치즈 */
export function opening() { P = G.P = dress(); ch = new Cat(G.W, G.scene, 'orange', { x: .25, y: -1.0, face: .15 }); G.actors.push(ch); return ch; }
/** 이어 할 장면에 맞게 모든 것을 놓음 */
export function arrange() {
  const k = S.step, SZ = SIZE / 1.24; me = new Cat(G.W, G.scene, KIND[S.cat] || 'calico', { x: -.4, y: -1.4 }); gd = dressGuard(new Cat(G.W, G.scene, 'manul', { x: IX, y: IY }), G.W.G); G.actors.push(me, gd); G.me = me; ch.clip = null;
  G.every.push(() => { for (const m of [ch, gd]) { const q = m.talk && (talkState.on || m.talk === 2) ? Math.max(0, Math.sin(G.t * 13)) : 0; m.bob = lerp(m.bob || 0, q, .4); m.d.object.scale.y = SZ * (1 + .035 * m.bob); } });
  P.raft.set({ hole: !past('namu'), oar: past('sail'), sail: past('sail') ? S.sail || '모자' : null }); if (past('wake')) emptyBarrel(); P.combs.forEach((o, i) => { if (past('combs') || S.got?.includes(i)) o.visible = false; }); if (!past('mill')) topDown(); if (past('gulls')) { P.perch.visible = false; P.perchWall.off = true; } if (past('trip')) put(gd, .95, -1.15, -.3); else put(gd, IX, IY, -1.1);
  const pos = { wake: [[-.55, -2.35], [9, 9]], raft: [[.9, -1.9], [1.5, -2.0]], combs: [[-2.5, -2.2], [-3.0, -1.9]], count: [[.9, -2.1], [.3, -2.15]], islet: [[.8, -1.7], [1.5, -1.6]], mill: [[4.0, -1.5], [3.5, -1.3]], namu: [[2.45, -1.1], [1.25, -1.1]], no: [[-2.6, -2.3], [-3.0, -1.9]], sail: [[2.45, -1.1], [1.25, -1.1]], trip: [[-2.7, -2.3], [-3.2, -2.0]], pear: [[2.4, -1.2], [1.8, -1.35]], crown: [[.0, -1.35], [-.6, -1.2]], dict: [[.0, -1.35], [-.6, -1.2]], gulls: [[.1, -1.55], [-.6, -1.35]], end: [[2.6, .9], [2.0, .8]], free: [[2.45, -1.1], [1.25, -1.1]] }[SCENES[k][0]]; if (pos) { put(me, ...pos[0], 0); put(ch, ...pos[1], 0); } if (k > idx('wake')) tag(ch, me, .75); if (!past('wake')) ch.hide(true);
  if (past('pear')) boat(); return P;
}
const world2mill = (x, y, h) => new THREE.Vector3((x - MX) / MS, (h - TOPY) / MS, -(y - MY) / MS);
const BAR = [2.62, -2.2];      // 치즈가 나온 뒤 통이 굴러가 멈춘 자리
let topWall = null; function topDown() { const [x, y] = PLACE.top; P.top.position.copy(world2mill(x, y, .005)); P.top.rotation.y = .6; topWall = { x, y, r: .26 }; G.blocks.push(topWall); }
function emptyBarrel() { const o = P.barrel; o.position.copy(at(...BAR, height(...BAR))); o.rotation.set(0, .7, 0); [P.barrelWall.x, P.barrelWall.y] = BAR; }
/** 물가에 놓인 배(아이가 만든 것). 옆에 아이 글씨 */
let dinghy = null; function boat(o) { dinghy = o || G.W.mesh('Dinghy'); G.scene.add(dinghy); dinghy.scale.setScalar(.8); if (!o) { dinghy.position.copy(at(-1.0, -2.95, -.04)); dinghy.rotation.y = .5; } const ink = S.words['배']; if (ink) { const t = new THREE.CanvasTexture(inkCanvas(ink, 128, '#5a3624')); t.colorSpace = THREE.SRGBColorSpace; const q = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ map: t, transparent: true })); q.position.set(.02, .20, .285); q.rotation.x = -.18; dinghy.add(q); } return dinghy; }

// ───────── 뗏목 타기 ─────────
/** 뗏목이 물에 떠서 흔들리고, 탄 고양이의 자리를 맞춤 */
function ride(o) {
  const r = { x: RX, y: RY, h: -.08, a: 0, rock: 1, crew: [], ...o }, g = P.raft.g, f = () => { const t = G.t, b = Math.sin(t * 1.7) * .022 * r.rock, roll = Math.sin(t * 1.25) * .035 * r.rock, pit = Math.sin(t * 1.7 + 1) * .03 * r.rock; g.position.copy(at(r.x, r.y, r.h + b)); g.rotation.set(roll, r.a, pit, 'YXZ'); for (const c of r.crew) { if (c.off) continue; const ca = Math.cos(r.a), sa = Math.sin(r.a); c.m.x = r.x + c.lx * ca + c.lz * sa; c.m.y = r.y + c.lx * sa - c.lz * ca; c.m.base = r.h + b + .012 + c.lx * Math.sin(pit) - c.lz * Math.sin(roll); if (!c.m.clip) c.m.clip = ['Idle_Loop']; } }; G.every.push(f); r.end = () => { G.every.splice(G.every.indexOf(f), 1); for (const c of r.crew) { c.m.base = null; c.m.clip = null; } }; f(); return r;
}
/** 폴짝 뛰어 (x, y)로 */
async function hop(m, x, y, h = null, up = .45, sec = .5) { const x0 = m.x, y0 = m.y, b0 = m.base ?? height(m.x, m.y), b1 = h ?? height(x, y); m.want = null; m.face = Math.atan2(x - x0, -(y - y0)); m.clip = ['Jump_Loop']; sfx('jump', { v: .7 }); await tween(sec, (u) => { m.x = lerp(x0, x, u); m.y = lerp(y0, y, u); m.base = lerp(b0, b1, u); m.lift = Math.sin(u * Math.PI) * up; }); m.lift = 0; m.clip = null; m.base = h == null ? null : h; sfx('land', { v: .6 }); puff(x, y, b1, 4, .6); }

// ───────── 맷돌로 만들기 ─────────
const atMill = async (now) => { if (now) { put(me, MX - .25 + .62, MY - 1.18, Math.PI); put(ch, MX - .25 - .62, MY - 1.18, Math.PI); return; } G.on = false; ch.tag = null; await Promise.all([walk(me, MX - .25 + .62, MY - 1.18, { v: 2, face: Math.PI }), walk(ch, MX - .25 - .62, MY - 1.18, { v: 2, face: Math.PI })]); };
const LAND = [MX - 1.5, MY - 1.2]; let told = false;
/** 쓰고 → 돌리고 → 나옴. 다른 낱말을 쓰면 그 물건이 튀어나오고 다시 씀 */
async function grind(q) {
  for (;;) {
    shot({ x: MX - .02, y: MY - .55, h: .35, w: 3.7, pit: 34 }); guide(null); me.want = ch.want = Math.PI; const r = await writeWord({ ...q, odd: (t) => !!THING[t] }); if (r.stop) return r; if (!told) { told = true; tip('spin', 200); } guide({ id: '맷돌 돌리기', say: 'spin', el: $('spinBar') }); await spin(P, crew(), r.odd ? 1.3 : 2.2); guide(null); tipOff(); if (!r.odd) return r;
    await gag(r.odd); await say(q.oddSay || 'm16');
  }
}
let last = {};
/** 낱말의 물건 하나를 꺼냄. 일이 벌어지는 낱말이면 그 일 */
async function make(w, { x = LAND[0], y = LAND[1], s, up, turn = 1 } = {}) { const T = THING[w]; if (T.fx) return happen(T.fx, crew()); const n = last[w] = ((last[w] ?? -1) + 1) % T.length, o = T[n](); o.rotation.y = .3; await pop(o, x, y, { s: s || o.userData.k || 1, up, spinY: turn }); return o; }
/** 엉뚱한 물건이 튀어나와 우당탕 */
async function gag(w) { shot({ x: MX - .7, y: MY - .7, w: 4.2, pit: 36 }); const o = await make(w, { x: ch.x - .15, y: ch.y - .5 }); if (o?.position) { ch.feel('wow', 2, true); me.feel('wow', 2, true); ch.d.hit?.({ k: .5 }); sfx('flop'); await wait(.5); await flyTo(o, o.position.x - 2.2, -o.position.z - 1.4, -.2, { up: 1.1, sec: .8, turn: 6 }); sfx('splash', { v: .6 }); drop(o); } }

// ───────── 장면들 ─────────
export const SC = {
  // 1. 바다 위. 섬이 보임 → 큰 물결
  async intro() {
    music('title'); P.raft.set({ sail: '돛' }); ch.hide(false); const r = ride({ x: -.6, y: -10.6, a: Math.PI / 2, crew: [{ m: me, lx: .1, lz: .33 }, { m: ch, lx: .36, lz: -.30 }] }); me.want = Math.PI - .5; ch.want = Math.PI + .6; const drift = (dt) => { r.y += dt * .16 * (r.stop ? 0 : 1); }; G.every.push(drift); shot({ x: -.6, y: -9.2, h: .56, w: 5.2, pit: 11 }, { now: true }); aim.y += .6; await fade(false); await wait(.8);
    ch.want = Math.PI + .1; await say('p1'); ch.want = .5; me.want = -.4; shot({ x: -.55, y: r.y + .1, h: .35, w: 3.0, pit: 17 }, { speed: 1.6 }); await say('p2');
    // 뒤에서 큰 물결이 일어남
    music(null); r.rock = 2.2; sfx('wave'); const w = bigWave(); G.scene.add(w); let wy = r.y - 9; w.scale.set(1, .1, 1); w.position.copy(at(-.6, wy, -.3)); shot({ x: -.6, y: r.y - .2, h: .55, w: 4.2, pit: 8, yaw: 180 }, { now: true }); me.want = Math.PI + .35; ch.want = Math.PI - .35; let hh = .1; const swell = (dt) => { hh = Math.min(2.6, hh + dt * .55); if (r.crash) { wy += dt * 7; hh = Math.min(3.3, hh + dt * 1.5); } else wy = Math.min(r.y - 3.4, wy + dt * .9); w.scale.set(1, hh, 1.1); w.position.copy(at(-.6, wy, -.35)); G.W.sun.intensity = 2.35 - .8 * Math.min(1, hh / 2.4); }; G.every.push(swell); await wait(.7); await say('p3'); r.rock = 4; me.want = .3; ch.want = -.3; shake(.7); await wait(.9); me.want = Math.PI + .2; ch.want = Math.PI - .2; me.feel('wow', 4, true); ch.feel('wow', 4, true); await say('p4'); for (const m of [me, ch]) m.feel('fluster', 5, true);
    r.crash = true; r.stop = true; sfx('wave', { r: .8 }); shake(1.6); const lift = tween(1.05, (u) => { r.h = -.08 + 1.6 * E.in(u); r.rock = 4 + 14 * u; }); await wait(.55); sfx('splash'); $('fade').classList.remove('dark'); await fade(true); await lift; sfx('fall', { v: .5 }); for (const f of [drift, swell]) G.every.splice(G.every.indexOf(f), 1); r.end(); G.scene.remove(w); G.W.sun.intensity = 2.35; $('fade').classList.add('dark');
    P.raft.set({ hole: true, oar: false }); P.raft.g.position.copy(at(RX, RY, .06)); P.raft.g.rotation.set(0, 0, .05); ch.hide(true); put(ch, 9, 9); await wait(.5);
  },
  // 2. 해변에서 깨어남 → 통 속의 치즈
  async wake() {
    music('board'); put(me, ...PLACE.wake, .4); ch.hide(true); me.tilt = -1.40; me.lift = .055; me.feel('hurt', 99, true); const lid = $('lids'), tap = $('wakeTap'); lid.hidden = false; lid.style.setProperty('--o', .10); shot({ x: PLACE.wake[0] + .05, y: PLACE.wake[1] + .30, h: .05, w: 3.0, pit: 38 }, { now: true }); await wait(.9); await fade(false, true);
    const rattle = (k = 1) => { sfx('shake', { v: .8 * k }); return tween(.6, (u) => { const o = P.barrel; o.rotation.z = Math.sin(u * 34) * .13 * (1 - u) * k; o.position.y = -.02 + Math.abs(Math.sin(u * 16)) * .07 * (1 - u) * k; }); }; talkState.mask = '누구지?'; rattle(.6); await say('w0'); tap.hidden = false; const dots = [...tap.querySelectorAll('i')]; guide({ id: '깨우기', el: tap.firstElementChild });
    for (let k = 0; k < 3; k++) { await new Promise((ok) => { tap.onclick = ok; }); sfx('tap'); sfx('bell-score' + (k + 1), { v: .5 }); dots[k].classList.add('on'); progress(); lid.style.setProperty('--o', [.35, .62, 1][k]); puff(me.x + .1, me.y, .03, 3, .5, '#f3d6a6'); await tween(.28, (u) => { me.lift = .055 + Math.sin(u * Math.PI) * .09; me.tilt = -1.40 + Math.sin(u * Math.PI) * .16; }); }
    guide(null); tap.hidden = true; me.feel('fluster', 2.4, true); sfx('stretch', { v: .6 }); await tween(.75, (u) => { me.tilt = -1.40 * (1 - E.back(u)); me.lift = .055 * (1 - u) + Math.sin(u * Math.PI) * .12; }); me.tilt = me.lift = 0; sfx('land', { v: .6 }); puff(me.x, me.y, .02, 5, .7, '#f3d6a6'); await wait(.45); lid.hidden = true; shot('follow'); me.want = me.faceTo({ x: 1.55, y: -1.7 }); await wait(.4); rattle(); await say('w1');
    let shaken = false, beat = 0; const wf = () => { const n = Math.floor(G.t / 2.6); if (!shaken && G.on && n !== beat) { beat = n; rattle(.8); } }; G.every.push(wf);
    goal('흔들리는 통으로 가요', 'h1'); await glance([1.55, -1.7, .3], { w: 4 }); G.on = true;
    await press({ id: '통', label: '톡톡', r: 1.05, n: 3, p: () => [PLACE.barrel[0], PLACE.barrel[1], .55], from: () => [.72, -1.78], say: () => (Math.hypot(me.x - 1.55, me.y + 1.7) < 1.05 ? 'h2' : 'h1'), each: async (k) => { shaken = true; G.on = false; me.want = me.faceTo({ x: 1.55, y: -1.7 }); me.d.hit?.({ k: .15, lines: false }); sfx('hit-soft'); puff(1.3, -1.72, .2, 4, .7); await rattle(1 + k * .35); if (k < 3) await say(k === 1 ? 'w8' : 'w9'); G.on = k < 3; } });
    G.every.splice(G.every.indexOf(wf), 1); goal(null); G.on = false; tag(ch, null); talkShot([me, { x: 1.7, y: -1.7 }]);
    // 펑: 치즈가 솟구침
    const o = P.barrel; sfx('drum'); await tween(.35, (u) => { o.scale.set(1.6 * (1 + .18 * u), 1.6 * (1 - .28 * u), 1.6 * (1 + .18 * u)); }); sfx('appear-up'); sfx('jump'); stars(1.55, -1.7, .6, 16); puff(1.55, -1.7, .4, 10, 1.2); shake(.8); ch.hide(false); put(ch, 1.55, -1.7, 0); ch.clip = ['Jump_Loop']; ch.feel('joy', 4, true); o.scale.setScalar(1.6); const tx = 1.12, ty = -2.12;
    await Promise.all([tween(.95, (u) => { ch.x = lerp(1.55, tx, u); ch.y = lerp(-1.7, ty, u); ch.base = lerp(.4, height(tx, ty), u); ch.lift = Math.sin(u * Math.PI) * 1.05; ch.face = u * Math.PI * 4; }), tween(.9, (u) => { o.position.copy(at(lerp(1.55, BAR[0], E.out(u)), lerp(-1.7, BAR[1], E.out(u)), lerp(-.02, height(...BAR), u) + Math.sin(Math.min(1, u * 1.3) * Math.PI) * .25)); o.rotation.set(-Math.PI * 2 * E.out(u), .5 + u * .2, 0, 'YXZ'); })]); emptyBarrel(); ch.base = null; ch.lift = 0; ch.clip = null; sfx('land'); puff(tx, ty, .02, 6, .8);
    talkState.mask = null; look(ch, me); look(me, ch); talkShot(crew(), { w: 2.9 }); await say('w2', 'w3'); tag(ch, me); shot('follow');
  },
  // 3. 부서진 뗏목
  async raft() { music('board'); await go({ id: '뗏목 찾기', text: '부서진 뗏목을 찾아요', say: 'h3', p: [RX + .6, RY + .62], r: .95, size: 1.8 }); ch.tag = null; shot({ x: RX + .25, y: RY + .1, w: 3.7, pit: 38 }); await walk(ch, RX - .35, RY + .62, { v: 2, face: 0 }); look(me, P.raft.at = { x: RX, y: RY }); me.feel('wow', 2, true); await say('w4', 'w5'); const c = P.combs[1].userData; ch.want = ch.faceTo(c); me.want = me.faceTo(c); shot({ x: c.x - .3, y: c.y - .2, w: 3.2, pit: 38 }); stars(c.x, c.y, .15, 6); sfx('bell-pick', { v: .6 }); await say('w6'); shot({ x: -.2, y: -.9, w: 6.6, pit: 44 }); await say('w7'); tag(ch, me); },
  // 4. 빗 아홉 개 줍기. 몇 개인지는 알려 주지 않음
  async combs() {
    S.got ??= []; goal('빗을 모두 주워요', 'h4'); const left = () => P.combs.filter((o) => !S.got.includes(o.userData.i)), next = () => left().sort((a, b) => Math.hypot(a.userData.x - me.x, a.userData.y - me.y) - Math.hypot(b.userData.x - me.x, b.userData.y - me.y))[0]; guide({ id: '빗 줍기', at: () => { const o = next(); return o && [o.userData.x, o.userData.y, .25]; }, say: 'h4', r: .8 }); shot('follow'); G.on = true;
    await new Promise((ok) => { const f = () => { for (const o of left()) { const u = o.userData; if (Math.hypot(me.x - u.x, me.y - u.y) < .40) { S.got.push(u.i); save(); progress(); sfx('get'); stars(u.x, u.y, .15, 8, '#ffe9a8'); me.feel('joy', .9); const a = o.position.clone(); tween(.5, (q) => { o.position.set(lerp(a.x, me.x, q), a.y + Math.sin(q * Math.PI) * .75 + q * .4, lerp(a.z, -me.y, q)); o.rotation.y += .25; o.scale.setScalar(1.05 * (1 - q * .85)); }).then(() => { o.visible = false; }); } } if (!left().length) { G.every.splice(G.every.indexOf(f), 1); ok(); } }; G.every.push(f); }); G.on = false; me.path = null; guide(null); goal(null); await wait(.7);
  },
  // 5. 치즈가 세고, 틀리면 아이가 잡아 줌
  async count() { music('board'); G.on = false; for (const o of P.combs) { o.visible = true; o.scale.setScalar(1.05); } await countCombs(P, me, ch); S.got = null; tag(ch, me); await wait(.4); },
  // 6. 바위 위의 섬지기
  async islet() {
    G.on = false; talkState.mask = '누구지?'; shot('follow'); sfx('wave', { v: .5 }); await say('g0'); talkState.mask = null; look(ch, { x: 6, y: -3.5 }); look(me, { x: 6, y: -3.5 }); await say('g1'); const [a, b] = PLACE.pier, q = (u, s) => [lerp(a[0], b[0], u) + s * .67, lerp(a[1], b[1], u) + s * .742]; await go({ id: '나무다리', text: '나무다리 끝까지 가요', say: 'h5', p: q(.84, 0), r: .62 }); ch.tag = null; walk(ch, ...q(.80, -.17), { v: 2 }); await walk(me, ...q(.90, .16), { v: 2 }); look(me, gd); await wait(.3); look(ch, gd); look(gd, me); shot({ x: 7.75, y: -4.35, h: .35, w: 5.0, pit: 25 }); await wait(.4); await say('g2', 'g3'); await say('g4'); shot({ x: IX - .15, y: IY - .1, h: .7, w: 2.7, pit: 20 }); await say('g5', 'g6'); tag(ch, me);
  },
  // 7. 맷돌을 찾아 윗돌 올리기
  async mill() {
    music('board'); await go({ id: '맷돌 찾기', text: '신기한 맷돌을 찾아요', say: 'h6', p: [MX, MY], r: 1.75, size: 2.8, h: .8 }); ch.tag = null; const [tx, ty] = PLACE.top; shot({ x: 1.15, y: -.15, w: 4.5, pit: 38 }); await Promise.all([walk(ch, .75, -.55, { v: 2, face: 2.6 }), walk(me, 1.42, -1.12, { v: 2, face: 2.8 })]); await say('m1'); await say('m2'); let x = tx, y = ty; const stone = (nx, ny, h = .005) => P.top.position.copy(world2mill(nx, ny, h)); topWall.off = true; goal('윗돌을 밀어서 올려요', 'h7'); shot({ x: 1.0, y: -.1, w: 4.7, pit: 40 }); G.on = true;
    await press({ id: '윗돌 밀기', label: '밀기', r: 1.6, n: 5, say: 'h7', p: () => [x, y, .35], from: () => [x - .5, y - .1], each: async (k) => {
      G.on = false; await Promise.all([walk(me, x - .47, y - .12, { v: 2.4, direct: true, face: 1.45 }), walk(ch, x - .40, y + .26, { v: 2.4, direct: true, face: 1.45 })]); me.want = ch.want = 1.5; await wait(.12); me.clip = ch.clip = ['Push_Loop']; me.feel('glare', 1.2, true); ch.feel('glare', 1.2, true); voice('m17'); sfx('rock', { r: .85 + k * .06 }); const x0 = x, y0 = y, a = [x0 - me.x, x0 - ch.x, y0 - me.y, y0 - ch.y];
      if (k < 5) { await tween(.55, (u) => { x = lerp(x0, tx + (.92 - tx) * k / 4, E.out(u)); y = lerp(y0, ty + (.22 - ty) * k / 4, E.out(u)); stone(x, y); P.top.rotation.y -= .012; me.x = x - a[0]; ch.x = x - a[1]; me.y = y - a[2]; ch.y = y - a[3]; }); puff(x + .2, y, .04, 4, .8, '#efe0cf'); shake(.35); me.clip = ch.clip = null; } else { sfx('stretch'); await tween(.8, (u) => { const e = E.io(u); P.top.position.lerpVectors(world2mill(x0, y0, .005), new THREE.Vector3(0, .232, 0), e); P.top.position.y += Math.sin(e * Math.PI) * .75; P.top.rotation.y += .05; }); P.top.position.set(0, .232, 0); P.top.rotation.y = 0; sfx('hammer-hit'); shake(1.3); puff(MX, MY, .35, 12, 1.2, '#e9dcef'); stars(MX, MY, .6, 12); me.clip = ch.clip = null; tween(.4, (u) => { const s = MS * (1 + Math.sin(u * 18) * .06 * (1 - u)); P.mill.scale.set(s, MS * 2 - s, s); }).then(() => P.mill.scale.setScalar(MS)); }
      G.on = k < 5; } });
    topWall.r = 0; goal(null); G.on = false; me.feel('joy', 2, true); await say('m3');
  },
  // 8. '나무'로 뗏목 구멍 막기
  async namu() {
    music('board'); shot({ x: RX, y: RY + .1, w: 3.4, pit: 44 }); await wait(.6); await say('m4'); await atMill(); await grind({ targets: ['나무'], pic: ['나무'], title: '이 그림을 글자로 써요', help: { 나무: 'k나무' }, focus: 'ㅁㄴ' }); shot({ x: MX - .9, y: MY - .8, w: 4, pit: 36 }); const o = await make('나무', { up: 1.2 }); look(ch, { x: LAND[0], y: LAND[1] }); look(me, { x: LAND[0], y: LAND[1] }); me.feel('joy', 2, true); await say('m5'); await lift(me, o, .34); tag(ch, me); await toRaft('나무를 뗏목으로 가져가요');
    const t = me.held; me.hold(null); G.scene.add(t); t.position.copy(at(me.x, me.y, .6)); await flyTo(t, RX, RY, .55, { up: .8, sec: .7, turn: 5 }); for (let k = 0; k < 3; k++) { sfx('hammer-hit', { r: 1 + k * .12 }); puff(RX, RY, .3, 8, 1.1, '#f6dfb8'); stars(RX + (k - 1) * .3, RY, .3, 5); shake(.5); t.scale.multiplyScalar(.72); if (k === 1) { P.raft.set({ hole: false, oar: false }); } await squash(P.raft.g, 1, .10); } drop(t); sfx('get'); me.feel('joy', 2, true); await say('m6');
  },
  // 9. '노'
  async no() { music('board'); shot({ x: RX + .5, y: RY + .4, w: 3.6 }); await say('m7'); tag(ch, me); await go({ id: '맷돌로', text: '맷돌로 가요', say: 'h6', p: [MX, MY], r: 1.75, size: 2.8, h: .8, look: false }); await atMill(); await grind({ targets: ['노'], pic: ['노'], title: '이 그림을 글자로 써요', help: { 노: 'k노' }, focus: 'ㄴㅗ' }); shot({ x: MX - .9, y: MY - .8, w: 4, pit: 36 }); await make('노', { up: 1.1, turn: 2 }).then(async (o) => { me.feel('joy', 2, true); await say('m8'); await lift(ch, o, 1.15); }); },
  // 10. 돛: 모자·바지·치마 가운데 하나
  async sail() {
    music('board'); if (!ch.held) ch.hold(mini(G.W.mesh('Oar'), 1.15)); await atMill(); shot({ x: MX - .4, y: MY - .7, w: 3.8, pit: 34 }); await say('m9', 'm10'); const r = await grind({ targets: ['모자', '바지', '치마'], pic: ['모자', '바지', '치마'], title: '하나만 골라 써요', help: { 모자: 'k모자', 바지: 'k바지', 치마: 'k치마' }, focus: 'ㅁㅂㅈㅊ', oddSay: 'm15' }); S.sail = r.word; save(); shot({ x: MX - .9, y: MY - .8, w: 4, pit: 36 }); const o = await make(r.word, { up: 1.3 }); ch.feel('joy', 3, true); me.feel('joy', 3, true); await say({ 모자: 'm11', 바지: 'm12', 치마: 'm13' }[r.word]); await lift(me, o, r.word === '모자' ? 1.0 : .85); tag(ch, me); await toRaft('뗏목으로 가져가요');
    ch.tag = null; const a = me.held, b = ch.held; me.hold(null); ch.hold(null); for (const [m, t] of [[me, a], [ch, b]]) if (t) { G.scene.add(t); t.position.copy(at(m.x, m.y, .6)); } sfx('rope'); await Promise.all([a && flyTo(a, RX - .12, RY, .85, { up: .5, sec: .7 }), b && flyTo(b, RX - .3, RY - .5, .2, { up: .7, sec: .6, turn: 4 })]); drop(a); drop(b); P.raft.set({ sail: r.word }); sfx('hammer-hit'); puff(RX, RY, .5, 9, 1.1); stars(RX, RY, .9, 14); await squash(P.raft.g, 1, .12); for (const m of crew()) { m.clip = ['Dance_Loop']; m.want = 0; } sfx('fanfare', { v: .7 }); shot({ x: RX + .2, y: RY + .2, w: 3.8, pit: 28, h: .4 }); await wait(1.5); for (const m of crew()) m.clip = null; await say('m14');
  },
  // 11. 노를 저어 섬지기에게. 하나~넷은 함께 세고, 다섯~아홉은 다음 수를 골라 저음
  async trip() {
    music('fun'); ch.tag = null; document.body.classList.add('low'); P.raftWall.off = true; shot({ x: RX + .3, y: RY - .3, w: 4.4, pit: 34 }); const r = ride({ h: .06, rock: 0, crew: [] }); await Promise.all([hop(me, RX + .42, RY - .20, .07), wait(.18).then(() => hop(ch, RX - .30, RY - .38, .07))]); r.crew = [{ m: me, lx: .42, lz: .20 }, { m: ch, lx: -.30, lz: .38 }]; me.want = 1.2; ch.want = 1.0; sfx('stretch'); const A = [RX, RY], B = [-2.7, -4.35], C = [2.4, -5.75], D = [7.5, -4.62]; await tween(1.6, (u) => { const e = E.io(u); r.x = lerp(A[0], B[0], e); r.y = lerp(A[1], B[1], e); r.h = lerp(.06, -.08, e); r.rock = e; }); sfx('splash', { v: .6 }); G.W.water.userData.ring(r.x, r.y, 1.4);
    const cam = () => { aim.x = r.x + .7; aim.y = r.y + .55; }; shot({ x: r.x + .7, y: r.y + .55, h: .2, w: 5.2, pit: 33 }, { speed: 2.4 }); G.every.push(cam); await say('r1'); let done = 0; const pt = (t) => [(1 - t) ** 2 * B[0] + 2 * t * (1 - t) * C[0] + t * t * D[0], (1 - t) ** 2 * B[1] + 2 * t * (1 - t) * C[1] + t * t * D[1]], row = $('row'), big = $('num');
    const stroke = async (k) => { voice('n' + k); sfx('row'); big.textContent = k; big.hidden = false; G.count = r; me.clip = ch.clip = ['Push_Loop']; me.d.hit?.({ k: .12, lines: false }); for (const s of [.45, -.45]) G.W.water.userData.ring(r.x + .2, r.y + s, .55); const t0 = (k - 1) / 9, t1 = k / 9; await tween(.95, (u) => { const [x, y] = pt(lerp(t0, t1, E.out(u))); r.x = x; r.y = y; r.a = .10 * Math.sin(u * Math.PI) * (k % 2 ? 1 : -1); }); me.clip = ch.clip = ['Idle_Loop']; done = k; };
    const spinOut = async () => { sfx('wave', { v: .5 }); me.feel('fluster', 1.6, true); ch.feel('fluster', 1.6, true); await tween(1.0, (u) => { r.a = E.io(u) * Math.PI * 2; r.rock = 1 + 3 * Math.sin(u * Math.PI); }); r.a = 0; r.rock = 1; };
    guide({ id: '노 젓기', say: 'h9', el: row }); for (let k = 1; k <= 4; k++) { row.replaceChildren(); const b = el('button', 'go', '젓기'); row.append(b); row.hidden = false; await new Promise((ok) => { tapKey(b, ok); }); row.hidden = true; progress(); await stroke(k); }
    big.hidden = true; await say('r4'); for (let k = 5; k <= 9; k++) { let tries = 0; for (;;) { const o = [k, k - 1, k < 9 ? k + 1 : k - 2].sort((a, b) => a - b), v = await new Promise((ok) => { row.replaceChildren(...o.map((n) => { const b = el('button', 'n', String(n)); b.onclick = () => { sfx('tap'); ok(n); }; return b; })); row.hidden = false; }); row.hidden = true; progress(); note({ kind: '다음 수', target: k, read: v, ok: v === k, tries: ++tries }); if (v === k) break; await spinOut(); big.textContent = done; big.hidden = false; await tip('r5', 300); tipOff(); } await stroke(k); }
    guide(null); G.count = null; big.hidden = true; G.every.splice(G.every.indexOf(cam), 1); sfx('boat-bump'); shake(.8); sfx('fanfare', { v: .6 }); me.want = 1.4; ch.want = 1.4; look(gd, me); shot({ x: 8.2, y: -4.75, h: .3, w: 4.4, pit: 28 }); await say('r2'); gd.want = null; await hop(gd, r.x + .48, r.y + .30, r.h + .01, .55, .65); r.crew.push({ m: gd, lx: .48, lz: -.30 }); G.W.water.userData.ring(r.x, r.y, 1.5); r.rock = 3; tween(1, (u) => { r.rock = 3 - 2 * u; }); gd.want = -.5; await say('r3');
    document.body.classList.remove('low'); await cut(async () => { r.end(); P.raft.g.position.copy(at(RX, RY, .06)); P.raft.g.rotation.set(0, 0, 0); P.raftWall.off = false; put(gd, .95, -1.15, -.3); put(me, 1.55, -1.45, 0); put(ch, .3, -1.45, .3); shot({ x: 1.0, y: -1.3, w: 3.6, pit: 32 }, { now: true }); });
  },
  // 12. 배와 배
  async pear() {
    music('board'); G.on = false; ch.tag = null; put(gd, .95, -1.15, -.2); put(me, 1.75, -1.45, -.6); put(ch, .3, -1.5, .6); shot({ x: 1.0, y: -1.4, w: 3.5, pit: 30 }); await say('b1'); const w2 = walk(gd, .35, -.75, { v: 1.4, face: .9 }); await atMill(); await w2; const q = { targets: ['배'], lead: null, help: { 배: 'k배' }, focus: 'ㅂㅐ', wrong: (t) => (t === '베' ? 'b11' : null) }; await grind({ ...q, title: '섬지기에게 줄 배를 써요' });
    // 타는 배가 쿵
    shot({ x: .9, y: -1.0, w: 4.4, pit: 36 }); const o = THING.배[0](); o.rotation.y = .5; wait(.85).then(() => { gd.feel('wow', 2, true); gd.d.hit?.({ k: .8 }); }); await pop(o, .30, -1.72, { s: .8, up: 1.7, sec: .95, spinY: 1.4 }); shake(1.4); sfx('drum'); puff(.3, -1.72, .05, 12, 1.3, '#f3d6a6'); me.feel('wow', 2, true); look(ch, { x: .3, y: -1.7 }); look(me, { x: .3, y: -1.7 }); await say('b2'); look(gd, me); await say('b3'); boat(o); sfx('swish'); tween(1.4, (u) => { o.position.lerpVectors(at(.3, -1.72, 0), at(-1.0, -2.95, -.04), E.io(u)); }); await grind({ ...q, title: '이번에는 먹는 배!' }); shot({ x: .7, y: -.95, w: 3.7, pit: 32 }); last.배 = 0; const p = await make('배', { x: .2, y: -1.25, up: 1.1 }); gd.feel('joy', 4, true); look(gd, { x: .2, y: -1.25 }); await wait(.3); p.userData.k = 1; await lift(gd, p, 1.5); shot({ x: gd.x + .1, y: gd.y - .25, h: .4, w: 2.4, pit: 24 }); await wait(.3); for (let k = 0; k < 3; k++) { sfx('chew'); gd.held.scale.multiplyScalar(.72); gd.held.position.set(0, .37 - .02 * k, .25); stars(gd.x + .1, gd.y - .2, .5, 3, '#fff0b0'); await wait(.36); } gd.hold(null); tween(.5, (u) => { gd.fat = u; }); const f = () => { const k = 1 + .15 * (gd.fat || 0); gd.d.object.scale.x = gd.d.object.scale.z = gd.sz * k; }; gd.sz = gd.d.object.scale.x; G.every.push(f); await say('b4'); tween(3, (u) => { gd.fat = 1 - u; }).then(() => { G.every.splice(G.every.indexOf(f), 1); gd.d.object.scale.x = gd.d.object.scale.z = gd.sz; });
  },
  // 13. 왕관 이야기
  async crown() {
    music('title'); G.on = false; ch.tag = null; await Promise.all([walk(gd, .95, -1.0, { v: 1.6 }), walk(me, .1, -1.55, { v: 1.8 }), walk(ch, -.5, -1.35, { v: 1.8 })]); look(gd, me); look(me, gd); look(ch, gd); const s0 = G.W.sun.intensity, h0 = G.W.hemi.intensity; tween(1, (u) => { G.W.sun.intensity = s0 * (1 - .32 * u); }); shot({ x: .45, y: -1.1, h: .55, w: 3.3, pit: 20 }); const c = crown(), l = new THREE.PointLight('#ffd98a', 0, 4, 1.5); c.add(l); G.scene.add(c); const cx = .45, cy = -.95; sfx('crown'); let sp = 1; const turn = (dt) => { c.rotation.y += dt * 1.1 * sp; }; G.every.push(turn); tween(1, (u) => { c.scale.setScalar(1.9 * E.back(u)); c.position.copy(at(cx, cy, .62 + .22 * u + Math.sin(G.t * 2) * .01)); l.intensity = 3 * u; }); stars(cx, cy, .9, 14); await say('b5');
    sp = 0; sfx('hammer-hit'); shake(1); stars(cx, cy, .95, 18, '#fff3c0'); const W = [[-3.0, 2.4, 2.2], [2.6, 2.6, 2.4], [-.4, 3.2, 2.9]]; c.p.forEach((o, i) => { const a = o.position.clone(); sfx('swish', { d: .25 + i * .15 }); tween(1.5, (u) => { const e = E.in(Math.max(0, u * 1.25 - .25)), j = Math.min(1, u * 5); o.position.set(a.x + [0, .05, -.05][i] * j + e * W[i][0], a.y + e * W[i][2], a.z + [.05, -.02, -.02][i] * j - e * W[i][1]); o.rotation.set(e * 5 * (i - 1), e * 7, e * 4); }); }); tween(1.2, (u) => { l.intensity = 3 * (1 - u); }); await wait(.3); await say('b6'); G.scene.remove(c); G.every.splice(G.every.indexOf(turn), 1); tween(1.2, (u) => { G.W.sun.intensity = s0 * (.68 - .28 * u); G.W.hemi.intensity = h0 * (1 - .25 * u); }); me.feel('sad', 5, true); ch.feel('sad', 5, true); await say('b7'); tween(1, (u) => { G.W.sun.intensity = s0 * (.4 + .6 * u); G.W.hemi.intensity = h0 * (.75 + .25 * u); }); me.feel('glare', 2, true); ch.lift = 0; tween(.45, (u) => { ch.lift = Math.sin(u * Math.PI) * .22; }); talkShot([me, ch], { w: 2.8 }); await say('b8');
  },
  // 14. 유리병 주문 받아쓰기
  async dict() {
    music('board'); G.on = false; ch.tag = null; put(me, .1, -1.55, 0); put(ch, -.55, -1.4, .3); put(gd, .95, -1.0, -.5); look(gd, me); const b = bottle(), bx = .42, by = -1.62; b.scale.setScalar(.01); G.scene.add(b); shot({ x: .4, y: -1.3, h: .3, w: 3.1, pit: 27 }); await wait(.4); sfx('appear-up'); await tween(.6, (u) => { b.position.copy(at(lerp(gd.x, bx, u), lerp(gd.y, by, u), lerp(.4, height(bx, by), u) + Math.sin(u * Math.PI) * .5)); b.scale.setScalar(2.3 * Math.min(1, u * 1.5)); b.rotation.y = u * 6; }); sfx('land'); stars(bx, by, .3, 8); look(me, { x: bx, y: by }); look(ch, { x: bx, y: by }); await say('b9', 'b10'); shot({ x: bx + .1, y: by + .15, h: .25, w: 2.5, pit: 26 }); const cork = b.cork, y0 = cork.position.y;
    const part = [['바다', 'd1', '□□에 ·· ··', 'ㅂㄷ'], ['배가', 'd2', '바다에 □□ ··', 'ㅂㄱ'], ['가요', 'd3', '바다에 배가 □□.', 'ㄱㅇㅛ']], hear = [['보통', 'd0'], ['느리게', 'd0s'], ['끊어서', 'd0p']]; goal('섬지기의 말을 잘 들어요'); await wait(.5); gd.talk = 2; await voice('d0', true); gd.talk = 0; await wait(.4); goal(null); for (const [i, [w, id, line, focus]] of part.entries()) { await writeWord({ targets: [w], title: '잘 듣고 빈칸에 써요', line, lead: id, hear, focus, help: { [w]: id }, wrong: (t) => (t === '베가' ? 'd6' : /^가[여유오이]$/.test(t) ? 'd7' : null) }); sfx('box-open', { v: .5, r: 1 + i * .1 }); stars(bx, by, .5, 8 + i * 4); for (const m of crew()) m.feel('joy', 1.6, true); await tween(.5, (u) => { cork.position.y = y0 + .012 * (i + E.back(u)); b.rotation.z = Math.sin(u * 30) * .09 * (1 - u); }); await wait(.3); }
    shot({ x: bx, y: by + .25, h: .5, w: 3.2, pit: 24 }); await tween(.7, (u) => { b.rotation.z = Math.sin(u * 60) * .07; b.scale.setScalar(2.3 * (1 + u * .12)); }); sfx('drum'); sfx('appear-up'); stars(bx, by, .6, 22); puff(bx, by, .5, 10, 1); shake(.8); tween(1.2, (u) => { cork.position.y = y0 + .04 + u * 1.6 - u * u * .6; cork.position.x = u * .5; cork.rotation.z = u * 9; }).then(() => { cork.visible = false; }); const map = paper(false, .5); map.position.copy(at(bx, by, .4)); G.scene.add(map); tween(1.1, (u) => { map.position.copy(at(bx, by, .4 + .55 * E.out(u))); map.scale.setScalar(.2 + .8 * E.back(u)); map.rotation.y = (1 - u) * 7; }); await wait(1.0);
    // 쓴 문장 그대로: 바다에 배가 감
    boatGo(); await wait(.5); await say('d4'); const M = $('map'); drawMap(M.firstElementChild.getContext('2d'), 1200, 936); names(M.firstElementChild.getContext('2d')); M.hidden = false; sfx('turn'); await say('d5'); M.hidden = true; ch.hold(null); drop(b); shot({ x: .4, y: -1.2, h: .35, w: 3.4, pit: 28 }); G.map = map; await flyTo(map, ch.x, ch.y, .62, { up: .3, sec: .5, s: .7 }); drop(map); ch.hold(mapHand(false));
  },
  // 15. 줄 선 갈매기
  async gulls() {
    music('fun'); G.on = false; ch.tag = null; if (!ch.held) ch.hold(mapHand(false)); if (!S.gull) { sfx('gull'); await say('u1'); shot({ x: 3.2, y: 1.25, w: 5.4, pit: 34 }); for (const m of [me, ch, gd]) look(m, { x: 3.2, y: 1.7 }); const a = arrive(P); await wait(1.2); await a; await say('u2'); talkShot([gd, me], { w: 3.2 }); await say('u3'); } else await arrive(P, true); await fade(true); ch.hold(null); me.clip = null; setTimeout(() => fade(false), 60); G.onOrder = (n) => { S.gull = n; save(); }; guide({ id: '갈매기 먹이', say: () => (me.y > .85 && me.y < 1.62 ? 'h12' : 'h11'), el: $('bThrow') }); await feed(P, me, ch, gd, S.gull || 0); guide(null); shot({ x: 3.2, y: 1.6, h: .5, w: 5.8, pit: 30 }); for (const m of [me, ch, gd]) look(m, { x: 3.4, y: 2.4 }); const c = carryLog(P); await wait(1.1); await say('u4'); await c; S.gull = 0;
  },
  // 16. 지도 반쪽과 숲길
  async end() {
    music('win'); G.on = false; ch.tag = null; await fade(true); put(gd, 4.3, .55, -.8); put(me, 3.65, .25, .6); put(ch, 3.12, .62, .7); ch.hold(mapHand(false)); look(gd, me); shot({ x: 3.7, y: .25, w: 3.4, pit: 28, h: .35 }, { now: true }); await fade(false); await say('e1');
    // 갈매기가 휙
    const g = new Gull(G.W, G.scene, { x: 7, y: 2.6, s: .5 }); g.h = 2.2; g.fly = 1; G.actors.push(g); sfx('gull'); shot({ x: 3.5, y: .4, w: 4.4, pit: 28, h: .5 }); await tween(1.0, (u) => { const e = E.io(u); g.x = lerp(8.2, ch.x + .25, e); g.y = lerp(2.4, ch.y - .05, e); g.h = lerp(2.4, .62, e); g.face = -1.4; }); sfx('gull-steal'); shake(.8); puff(ch.x, ch.y, .7, 7, 1); stars(ch.x, ch.y, .8, 8); ch.hold(mapHand(true)); ch.feel('wow', 3, true); ch.d.hit?.({ k: .6 }); const bit = paper(true, .36); bit.rotation.y = Math.PI; bit.position.set(0, -.12, .25); g.g.add(bit); bit.scale.setScalar(2); tween(2.4, (u) => { const e = E.in(u); g.x = ch.x + .25 - e * 7; g.y = ch.y + e * 6; g.h = .62 + u * 1.2 + e * 2.6; g.face = 2.6; }).then(() => { G.scene.remove(g.g); G.actors.splice(G.actors.indexOf(g), 1); }); await say('e2'); look(gd, ch); await say('e3'); look(ch, me); look(me, ch); await say('e4'); ch.hold(null);
    tag(ch, me); tag(gd, ch, .8); goal('숲길로 걸어가요', 'h10'); guide({ id: '숲길', at: () => [4.05, 2.55, .7], say: 'h10', r: 1.6 }); await glance([4.0, 2.5, .3], { w: 5 }); G.on = true; await near([4.0, 2.5], .95); G.on = false; me.path = null; guide(null); goal(null); ch.tag = gd.tag = null; for (const [m, d] of [[me, 0], [ch, .5], [gd, 1.0]]) wait(d).then(() => walk(m, 4.15, 4.9, { v: 1.4, direct: true })); shot({ x: 3.9, y: 3.4, w: 5.6, pit: 34, h: .6 }, { speed: 1.4 }); await wait(1.9); await say('e5'); S.done = true; save(); await fade(true); await endCard(); put(me, MX + .37, MY - 1.18, 0); put(ch, MX - .87, MY - 1.18, 0); put(gd, .3, -.4, .6);
  },
  // 17. 자유 맷돌
  async free() {
    music('board'); G.on = false; ch.tag = gd.tag = null; await atMill(true); put(gd, .35, -.55, .8); shot({ x: MX - .5, y: MY - .6, w: 4, pit: 34 }, { now: true }); await fade(false); await say('f4'); const kept = [];
    for (;;) {
      shot({ x: MX - .02, y: MY - .55, h: .35, w: 3.7, pit: 34 }); me.want = ch.want = Math.PI; const pic = IDEA.filter((w) => !S.words[w]).sort(() => Math.random() - .5).slice(0, 3), r = await writeWord({ n: 3, pic, title: pic.length ? '이런 것도 나와요! 무엇이든 써 봐요' : '무엇이든 써 봐요', stop: '그만하기' }); if (r.stop) break; const w = r.word; if (hasTail(w)) { await say('f1'); continue; } const fit = !!THING[w], known = KNOWN.has(w); await spin(P, crew(), fit ? 1.8 : 1.2); shot({ x: MX - .7, y: MY - .75, w: 4.3, pit: 35 });
      if (fit) { const o = await make(w, { x: LAND[0] + (Math.random() - .5) * .9, y: LAND[1] + .1 - Math.random() * .5 }); if (o?.position) { kept.push(o); if (kept.length > 6) { const a = kept.shift(); puff(a.position.x, -a.position.z, .1, 5, .8); drop(a); } for (const m of crew()) m.feel('joy', 2, true); await say(w === '거미' ? 'f18' : w === '치즈' ? 'f10' : 'f5'); } if (!S.words[w]) S.words[w] = r.S; save(); }
      else if (known) { sfx('shake'); await tween(1, (u) => { P.mill.position.x = MX + Math.sin(u * 70) * .025 * (1 - u * .5); }); P.mill.position.x = MX; sfx('fail', { v: .6 }); puff(MX, MY, .5, 9, 1.1, '#e9dcef'); ch.feel('fluster', 2, true); await say('f3'); } else { sfx('repel'); const b = G.W.mesh('RockC'); b.scale.setScalar(.6); G.scene.add(b); await pop(b, LAND[0], LAND[1], { s: .7, up: .6, sec: .5 }); ch.feel('wow', 2, true); await say('f2'); puff(LAND[0], LAND[1], .05, 5, .7); drop(b); }
    }
    S.step = idx('free') - 1; await fade(true); await endCard();      // 끝 카드로 돌아감. 다시 고르면 또 놀 수 있음
  },
};
/** 자유 맷돌에서 그림으로 귀띔하는 낱말(아직 안 만든 것 가운데 셋) */
const IDEA = '오리 비버 바구니 조개 소라 게 바나나 포도 토마토 오이 우유 고구마 피자 무 버스 기차 토끼 개구리 거미 소 고래'.split(' ');
/** 물건을 들어 올려 머리 위에 */
async function lift(m, o, k) { m.want = m.faceTo({ x: o.position.x, y: -o.position.z }); await walk(m, o.position.x + (m.x > o.position.x ? .3 : -.3), -o.position.z + .02, { v: 2, direct: true }); sfx('swish'); const s = o.userData.s || o.scale.x; await tween(.3, (u) => { o.position.y = Math.sin(u * Math.PI / 2) * .5; o.scale.setScalar(s * (1 - .3 * u)); }); drop(o); m.hold(mini(o, k)); sfx('get', { v: .7 }); }
const toRaft = (text) => go({ id: '뗏목으로', text, say: 'h8', p: [RX + .55, RY + .62], r: .95, size: 1.8 });
/** 단추를 누르거나 사이 띄개·엔터 */
const tapKey = (b, ok) => { const f = (e) => { if (/Space|Enter/.test(e.code) && !e.repeat) { e.preventDefault(); end(); } }, end = () => { removeEventListener('keydown', f); ok(); }; b.onclick = end; addEventListener('keydown', f); };
function mapHand(half) { const g = new THREE.Group(), p = paper(half, .46); p.rotation.x = -.35; p.position.y = .10; g.add(p); return g; }
/** 배가 바다를 가로질러 감 */
function boatGo() { const o = dinghy || boat(); shot({ x: -1.1, y: -3.9, h: .1, w: 5.6, pit: 30 }, { speed: 2.2 }); const a = o.position.clone(), r = o.rotation.y; sfx('stretch', { v: .6 }); tween(6.5, (u) => { const e = E.io(Math.min(1, u * 1.15)), x = lerp(a.x, 3.6, e), y = lerp(-a.z, -4.9, Math.min(1, u * 3)); o.position.copy(at(x, y, lerp(a.y, -.17, Math.min(1, u * 4)) + Math.sin(G.t * 2.2) * .02)); o.rotation.set(Math.sin(G.t * 1.7) * .06, lerp(r, 0, Math.min(1, u * 3)), Math.sin(G.t * 2.2) * .05); if (Math.random() < .05) G.W.water.userData.ring(x - .4, y, .7); }); wait(.7).then(() => sfx('splash', { v: .6 })); }
/** 지도에 곳 이름 */
function names(g) { g.font = '40px Jua, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; for (const [t, x, y] of [['해변', .5, .87], ['숲', .235, .565], ['절벽', .75, .47], ['노을 지는 벽', .50, .37], ['제단', .51, .235]]) { g.lineWidth = 10; g.strokeStyle = '#fff6e0'; g.strokeText(t, x * 1200, y * 936); g.fillStyle = '#5a3624'; g.fillText(t, x * 1200, y * 936); } }

// ───────── 끝 카드 ─────────
const PIECE = ['#ef6f68', '#4fbdb6', '#a98ad0'];
function endCard() {
  return new Promise((ok) => {
    const E0 = $('end'), words = ['나무', '노', S.sail, '배', '바다', '배가', '가요'].filter((w) => w && S.words[w]), more = Object.keys(S.words).filter((w) => !['나무', '노', '모자', '바지', '치마', '배', '바다', '배가', '가요'].includes(w)).slice(-8); E0.replaceChildren(); sfx('win', { v: .7 });
    const h = el('h2', '', '첫 번째 이야기 끝!'), cols = el('div', 'cols'), a = el('div', 'card'), n = el('div', 'card'), ink = el('div', 'ink'), ps = el('div', 'pieces'), k = el('div', 'keys'); a.append(el('h3', '', '내가 써서 만든 글자'), ink); for (const w of [...words, ...more]) { const c = inkCanvas(S.words[w], 120); c.setAttribute('role', 'img'); c.setAttribute('aria-label', w); ink.append(c); } n.id = 'next'; n.append(el('h3', '', '다음 이야기: 곰이 나왔다')); const i = new Image(); i.src = 'img/next.webp'; i.alt = '숲에서 기다리는 커다란 그림자'; n.append(i); cols.append(a, n);
    ps.append(el('span', '', '왕관 조각')); for (const c of PIECE) { const s = el('span'); s.innerHTML = '<svg viewBox="0 0 48 40"><path d="M7 34 5 9l11 10 8-14 8 14L43 9l-2 25z" fill="#fff7e8" stroke="#8c779f" stroke-width="3" stroke-dasharray="5 4" stroke-linejoin="round"/></svg>'; ps.append(s); } ps.append(el('span', '', '숲에서 찾아요'));
    const b = el('button', 'go', '맷돌로 더 놀기'); b.onclick = () => { sfx('tap'); E0.hidden = true; ok(); }; k.append(b); E0.append(h, cols, ps, k); E0.hidden = false; $('fade').classList.add('off'); music('win');
  });
}
/** 저장된 장면부터 끝까지 */
export async function play() { for (;;) { const s = SCENES[S.step]; if (!s) break; G.scene_ = s[0]; await SC[s[0]](); S.step++; save(); } }
