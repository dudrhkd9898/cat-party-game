// 1챕터 '떠내려온 뗏목'의 이야기(셋이 함께). 모든 기기가 같은 이야기를 돌리고, 넘어갈 때는 until() 로 맞춤. 저마다 하는 일은 그 패드에서만 돌고 결과만 표 X 에 적음
// 문제 아홉(2026-12-28 사용자와 정함) — 혼자: ① 빗 세기 ④ 말 가루 ⑤ 바다 지도 조각 ⑦ 받아쓰기 ⑧ 갈매기의 주문 / 함께: ② 치즈가 정말 1등? ③ 흙과 닭 ⑥ 노 젓기 ⑨ 갈매기 떼
import * as THREE from 'three';
import { G, shot, shake, walk, tag, wait, tween, E, height, goal as aim } from './stage.js';
import { at } from './world.js';
import { U } from './look.js';
import { PLACE, PARTS, TOPY, MS, dress, crown, bottle, drawMap, paper, seaPaper } from './set.js';
import { Cat, Gull, Hen, dressGuard, KIND, SIZE, loadHalf, badge } from './actors.js';
import { say, tip, tipAll, tipOff, goal, el, talkState, setOnSay, resetSay } from './talk.js';
import { sfx, voice, music } from './sound.js';
import { S, save, inkOut, inkIn } from './store.js';
import { writeWord, inkCanvas } from './write.js';
import { spin, pop, flyTo, puff, stars, squash, THING, KNOWN, MILLSPOT } from './mill.js';
import { countCombs, guess } from './count.js';
import { build, madeInk, BLOCK } from './block.js';
import { mendAll, oddAll, leaking } from './fix.js';
import { restoreAll, seaBoard, plan, LEGS } from './chart.js';
import { arrive, cards, flock, carryLog } from './gulls.js';
import { guide, glance, progress } from './guide.js';
import { happen, bigWave } from './things.js';
import { X, lead, online } from './net.js';
import { eased } from './ease.js';
import { TV, asPad, my, present, live, kids, cats, key, has, fact, put, share, until, done, each, hands, roam, gather, together, taps, near, solo, dist, mark, SHAPE, resetSeg } from './co.js';
const $ = (i) => document.getElementById(i), [MX, MY] = PLACE.mill, [RX, RY] = PLACE.raft, [IX, IY] = PLACE.islet, lerp = (a, b, k) => a + (b - a) * k;
/** 장면: [이름, 선생님 메뉴에 보일 글] */
export const SCENES = [['intro', '바다 위'], ['wake', '해변에서 깨어남'], ['raft', '뗏목 찾기'], ['combs', '빗 줍기'], ['count', '① 빗 세기'], ['guess', '② 치즈가 정말 1등?'], ['islet', '섬지기 만나기'], ['mill', '맷돌 고치기'], ['clay', '③ 함께 ‘흙’'], ['hen', '③ 함께 ‘닭’'], ['carry', '흙 나르기'], ['fix', '④ 말 가루로 고치기'], ['chart', '⑤ 조각난 바다 지도'], ['trip', '⑥ 지도 보고 노 젓기'], ['crown', '왕관 이야기'], ['dict', '⑦ 받아쓰기'], ['cards', '⑧ 갈매기의 주문'], ['flock', '⑨ 몰려온 갈매기 떼'], ['end', '끝 장면'], ['free', '자유 맷돌']];
/** 다른 챕터(story2.js)가 이 파일의 도우미를 쓸 때 배우와 소품을 알려 줌 */
export function bind(o) { if ('P' in o) P = G.P = o.P; if ('ch' in o) ch = o.ch; if ('gd' in o) gd = o.gd; if ('hen' in o) hen = o.hen; if (o.EMO) Object.assign(EMO, o.EMO); if (o.who) who_ = o.who; }
let who_ = () => null;      // 치즈·섬지기·닭 말고 더 있는 배우: 이름 → 배우
const idx = (n) => SCENES.findIndex((q) => q[0] === n), past = (n) => S.step > idx(n);
let P, ch, gd, hen = null;

// ───────── 배우들 ─────────
/** 말할 때의 표정(없으면 그대로) */
const EMO = { p1: 'joy', p3: 'wow', p4: 'fluster', w2: 'joy', w4: 'wow', w5: 'sad', w6: 'wow', w7: 'base', w12: 'wow', c1: 'wow', c2: 'fluster', c3: 'base', c5: 'smug', c6: 'smug', c7: 'smug', c8: 'wow', c10: 'base', c11: 'fluster', c12: 'fluster', c13: 'fluster', c15: 'smug', c14: 'base', g0: 'fluster', g1: 'wow', g3: 'sad', g4: 'sad', m1: 'wow', m3: 'joy', m20: 'fluster', m4: 'base', m5: 'joy', m7: 'joy', m8: 'base', m9: 'joy', m10: 'joy', m26: 'fluster', m29: 'joy', x10: 'fluster', x11: 'sad', x12: 'joy', x13: 'fluster', f2: 'fluster', j1: 'joy', j2: 'joy', j3: 'smug', j4: 'fluster', j5: 'fluster', j6: 'joy', j8: 'wow', j11: 'joy', r1: 'joy', r5: 'fluster', r8: 'joy', r9: 'joy', r10: 'wow', r2: 'joy', r3: 'joy', b6: 'sad', b7: 'sad', b8: 'glare', b9: 'joy', b10: 'fluster', b16: 'joy', b18: 'wow', u1: 'wow', u2: 'fluster', u4: 'wow', u6: 'wow', x1: 'fluster', x2: 'fluster', y1: 'joy', y2: 'joy', y4: 'joy', v1: 'wow', v2: 'joy', e1: 'joy', e2: 'wow', e3: 'glare', e4: 'glare', e5: 'joy', f3: 'fluster', s3: 'joy' };
setOnSay((who, id) => { for (const m of [ch, gd, hen, who_('곰')]) if (m) m.talk = 0; if (!who) return; const m = { 치: ch, 섬: gd, 닭: hen }[who] || who_(who); if (!m) return; m.talk = 1; if (EMO[id]) m.feel(EMO[id], 3.2, true); });
/** 그쪽을 봄. 얼굴이 화면에 보이도록 옆모습까지만 돌림 */
export const look = (a, b, all) => { const q = Math.atan2(Math.sin(a.faceTo(b)), Math.cos(a.faceTo(b))); a.want = all ? q : Math.sign(q) * Math.min(Math.abs(q), 1.12); };
export const put1 = (m, x, y, face = 0) => { Object.assign(m, { x, y, want: face, face, path: null, go: null, h: null, base: null, lift: 0, fly: 0, tilt: 0, clip: null, px: null, net: null }); };
/** 아이들의 고양이 모두에게 */
export const T = () => cats(), crew = () => [...T(), ch], all = (f) => T().forEach((c) => f(c, c.slot)), lookAll = (b, more = []) => [...T(), ...more].forEach((c) => look(c, b)), glad = (m, s = 2, ...more) => [...T(), ...more].forEach((c) => c.feel(m, s, true));
/** 저마다의 자리로 걸어감. L = [[x, y, 보는 쪽]…] 자리마다 하나 */
export const go3 = (L, v = 2.1) => Promise.all(T().map((c) => walk(c, L[c.slot][0], L[c.slot][1], { v, face: L[c.slot][2] ?? null, direct: dist(c, L[c.slot][0], L[c.slot][1]) < .8 }))), put3 = (L) => all((c, s) => put1(c, ...L[s]));
export const fade = async (on, dark = false) => { const f = $('fade'); f.classList.toggle('dark', dark); f.classList.toggle('off', !on); await wait(.5); };
export const cut = async (f, dark) => { await fade(true, dark); await f(); await wait(.12); await fade(false, dark); };
export const drop = (o) => o?.parent?.remove(o);
/** 햇빛과 둘레 빛의 밝기(1 = 평소). 겹치면 나중 것이 이김 */
let lightNo = 0; export const light = (sun, hemi, sec) => { const n = ++lightNo, a = G.W.sun.intensity, b = G.W.hemi.intensity; return tween(sec, (u) => { if (n !== lightNo) return; G.W.sun.intensity = lerp(a, 2.35 * sun, u); G.W.hemi.intensity = lerp(b, 1.62 * hemi, u); }); };

// ───────── 처음 자리 ─────────
/** 첫 화면: 해변과 치즈 */
export function opening() { P = G.P = dress(); ch = new Cat(G.W, G.scene, 'orange', { x: .25, y: -1.0, face: .15 }); G.actors.push(ch); G.every.push(() => { if (ch.tag?.who === G.mid && !T().length) ch.tag = null; }); return ch; }
/** 자리 하나의 고양이를 만듦(고른 고양이가 바뀌면 다시) */
export async function seatCat(s) {
  const o = X.get('slot' + s), kind = o?.cat && KIND[o.cat], c = G.team[s]; if (c && (!kind || c.kind !== kind)) { G.actors.splice(G.actors.indexOf(c), 1); G.scene.remove(c.g, c.mark); if (G.me === c) G.me = null; G.team[s] = null; } if (!kind) return; await loadHalf([kind]); if (!G.team[s] && X.get('slot' + s)?.cat && KIND[X.get('slot' + s).cat] === kind) { const q = badge(new Cat(G.W, G.scene, kind, G.playing ? { x: G.mid.x + (s - 1) * .5, y: G.mid.y - .4 } : { x: -.95 + s * .55, y: -1.25 - (s % 2) * .2 }), s, G.scene, TV()); if (!G.playing) { sfx('appear-up', { v: .5 }); stars(q.x, q.y, .5, 10, SHAPE[s].c); q.feel('joy', 3, true); } G.team[s] = q; G.actors.push(q); } if (my() === s) G.me = G.team[s];
}
const START = {      // 장면마다 처음 서는 자리: 세 고양이, 치즈
  wake: [[-1.2, -2.32], [-.52, -2.42], [.14, -2.28], [9, 9]], raft: [[.9, -1.9], [.3, -2.1], [1.5, -2.15], [1.0, -1.45]], combs: [[-2.5, -2.2], [-2.0, -1.85], [-2.75, -1.7], [-3.4, -1.8]], count: [[-2.60, -2.0], [-1.08, -2.1], [.44, -2.0], [1.82, -1.95]], guess: [[-2.60, -2.0], [-1.08, -2.1], [.44, -2.0], [1.82, -1.95]], islet: [[.8, -1.7], [.2, -1.5], [1.2, -2.1], [1.7, -1.5]], mill: [[4.0, -1.5], [3.6, -1.9], [4.5, -1.75], [3.4, -1.3]], clay: [...MILLSPOT], hen: [...MILLSPOT], carry: [...MILLSPOT],
  fix: [[-2.95, -2.16], [-2.39, -2.14], [-3.93, -2.32], [-1.77, -2.06]], chart: [[-2.95, -2.16], [-2.39, -2.14], [-3.93, -2.32], [-1.77, -2.06]], trip: [[-2.95, -2.16], [-2.39, -2.14], [-3.93, -2.32], [-1.77, -2.06]], crown: [[-.22, -1.62], [1.02, -1.78], [-.76, -1.78], [-.78, -1.12]], dict: [[-.22, -1.62], [1.02, -1.78], [-.76, -1.78], [-.78, -1.12]], cards: [[.1, -1.55], [.6, -1.8], [-.4, -1.75], [-.7, -1.3]], flock: [[2.6, .86], [3.2, .86], [3.9, .86], [1.2, 1.15]], end: [[2.6, .9], [2.1, .6], [3.0, .5], [1.7, .9]], free: [...MILLSPOT] };
/** 닭이 처음 서는 자리 */
const HENAT = { crown: [1.55, -1.0], dict: [1.55, -1.0], cards: [1.3, -1.3], flock: [1.4, .7], end: [1.6, .5], free: [.35, -1.1] };
/** 닭을 맞이함 */
export const hatch = (x, y) => { hen = P.hen = new Hen(G.W, G.scene, { x, y }); G.actors.push(hen); return hen; }, onMast = () => hen?.ride(P.raft.mast, [.14, 1.015, 0], 1.2);
/** 이어 할 장면에 맞게 모든 것을 놓음 */
export function arrange() {
  gd = dressGuard(new Cat(G.W, G.scene, 'manul', { x: IX, y: IY }), G.W.G); G.actors.push(gd); ch.clip = null; const SZ = SIZE / 1.24;
  G.every.push(() => { for (const m of [ch, gd]) { const q = m.talk && (talkState.on || m.talk === 2) ? Math.max(0, Math.sin(G.t * 13)) : 0; m.bob = lerp(m.bob || 0, q, .4); m.d.object.scale.y = SZ * (1 + .035 * m.bob); } });
  P.raft.set({ hole: !past('carry'), clay: past('carry'), parts: past('fix') ? Object.fromEntries(PARTS.map((n) => [n, 0])) : null }); if (past('wake')) emptyBarrel(); P.combs.forEach((o) => { if (past('combs')) o.visible = false; }); if (!past('mill')) topDown(); if (past('flock')) { P.perch.visible = false; P.perchWall.off = true; } if (past('trip')) put1(gd, .95, -1.05, -.3); else put1(gd, IX, IY, -1.1);
  const now = SCENES[S.step][0], L = START[now]; if (L) { put3(L); put1(ch, ...L[3], 0); } if (S.step > idx('wake')) tag(ch, G.mid, .8); if (!past('wake')) ch.hide(true); if (past('hen')) { hatch(...(HENAT[now] || [RX + 1.9, RY + 1])); if (['fix', 'chart', 'trip'].includes(now)) onMast(); } return P;
}
const world2mill = (x, y, h) => new THREE.Vector3((x - MX) / MS, (h - TOPY) / MS, -(y - MY) / MS), BAR = [2.62, -2.2];      // 치즈가 나온 뒤 통이 굴러가 멈춘 자리
let topWall = null; function topDown() { const [x, y] = PLACE.top; P.top.position.copy(world2mill(x, y, .005)); P.top.rotation.y = .6; topWall = { x, y, r: .26 }; G.blocks.push(topWall); }
function emptyBarrel() { const o = P.barrel; o.position.copy(at(...BAR, height(...BAR))); o.rotation.set(0, .7, 0); [P.barrelWall.x, P.barrelWall.y] = BAR; }
// ───────── 뗏목 타기 ─────────
const SEAT0 = [[.44, .36], [.48, -.32], [-.46, .36], [-.48, -.32]], SEAT = [[-.18, .38], [.22, .30], [.60, .38], [-.58, .28]], SEATG = [.62, -.22];      // 앞의 셋은 아이들, 넷째는 치즈. SEAT0 = 바다 위 첫 장면(뒤에서 봄), SEAT = 노 젓기(앞에서 봄)
const aboard = (L = SEAT) => [...T().map((m) => ({ m, lx: L[m.slot][0], lz: L[m.slot][1] })), { m: ch, lx: L[3][0], lz: L[3][1] }];
/** 뗏목이 물에 떠서 흔들리고, 탄 고양이의 자리를 맞춤 */
function ride(o) {
  const r = { x: RX, y: RY, h: -.08, a: 0, rock: 1, crew: [], ...o }, g = P.raft.g, f = () => { const t = G.t, b = Math.sin(t * 1.7) * .022 * r.rock, roll = Math.sin(t * 1.25) * .035 * r.rock, pit = Math.sin(t * 1.7 + 1) * .03 * r.rock; g.position.copy(at(r.x, r.y, r.h + b)); g.rotation.set(roll, r.a, pit, 'YXZ'); for (const c of r.crew) { const ca = Math.cos(r.a), sa = Math.sin(r.a); c.m.x = r.x + c.lx * ca + c.lz * sa; c.m.y = r.y + c.lx * sa - c.lz * ca; c.m.base = r.h + b + .012 + c.lx * Math.sin(pit) - c.lz * Math.sin(roll); if (!c.m.clip) c.m.clip = ['Idle_Loop']; } }; G.every.push(f); r.end = () => { G.every.splice(G.every.indexOf(f), 1); for (const c of r.crew) { c.m.base = null; c.m.clip = null; } }; f(); return r;
}
/** 폴짝 뛰어 (x, y)로 */
export async function hop(m, x, y, h = null, up = .45, sec = .5) { const x0 = m.x, y0 = m.y, b0 = m.base ?? height(m.x, m.y), b1 = h ?? height(x, y); m.want = null; m.face = Math.atan2(x - x0, -(y - y0)); m.clip = ['Jump_Loop']; sfx('jump', { v: .7 }); await tween(sec, (u) => { m.x = lerp(x0, x, u); m.y = lerp(y0, y, u); m.base = lerp(b0, b1, u); m.lift = Math.sin(u * Math.PI) * up; }); m.lift = 0; m.clip = null; m.base = h == null ? null : h; sfx('land', { v: .6 }); puff(x, y, b1, 4, .6); }

// ───────── 맷돌 ─────────
export const atMill = async (now) => { ch.tag = null; const L = MILLSPOT; if (now) { put3(L.map((q) => [...q, Math.PI])); put1(ch, ...L[3], Math.PI * .8); return; } await Promise.all([go3(L.map((q) => [...q, Math.PI])), walk(ch, ...L[3], { v: 2.2, face: Math.PI * .8 })]); };
export const LAND = [MX - 1.5, MY - 1.45]; let told = false, last = {};
export const millShot = () => shot({ x: MX - .15, y: MY - .55, h: .35, w: 4.0, pit: 34 });
/** 낱말의 물건 하나를 꺼냄. 일이 벌어지는 낱말이면 그 일 */
export async function make(w, { x = LAND[0], y = LAND[1], s, up, turn = 1, sky = false, gentle = false } = {}) { const t = THING[w]; if (t.fx) return happen(t.fx, crew(), { gentle }); const n = last[w] = ((last[w] ?? -1) + 1) % t.length, o = t[n](); o.rotation.y = .3; await pop(o, x, y, { s: s || o.userData.k || 1, up, spinY: turn, sky }); return o; }
/** 다 같이 맷돌 돌리기 */
export async function grind(id, turns = 2.2) { if (!told) { told = true; tipAll('spin', 200); } await spin(P, crew(), id, turns); tipOff(); }
// ───────── 먼저 끝낸 아이의 덤: 아무 낱말이나 쓰면 그 물건이 하늘에서 떨어짐(TV 에 보임) ─────────
let popN = 0; const queue = []; let popping = false;
/** 이 장면에서 누가 덤으로 쓴 낱말이 있으면 차례로 떨어뜨림. where = 떨어질 자리 가운데 */
export function treats(where) { const seen = new Set(X.keys(key('pop.')).filter(() => G.join || G.rush)), off = each(() => { for (const k of X.keys(key('pop.'))) if (!seen.has(k)) { seen.add(k); queue.push([X.get(k), where]); } if (queue.length && !popping) next(); }); return () => { off(); queue.length = 0; }; }
async function next() { popping = true; const [{ w, s }, [x, y]] = queue.shift(), c = G.team[s]; try { const o = await make(w, { x: x + (Math.random() - .5) * 1.7, y: y + (Math.random() - .5) * .7, sky: true, gentle: true }); c?.feel('joy', 1.6, true); if (o?.position) wait(5).then(async () => { puff(o.position.x, -o.position.z, .1, 6, .9); await tween(.3, (u) => o.scale.setScalar((o.userData.s || 1) * (1 - u))); drop(o); }); await wait(.5); } finally { popping = false; } }
/** 덤으로 쓰기(친구들이 끝낼 때까지) */
export async function bonus(halt) {
  await wait(.8); if (halt.aborted) return; goal(null); voice('f19'); for (let k = 0; !halt.aborted; k++) {
    const pic = IDEA.filter((w) => !S.words[w]).sort(() => Math.random() - .5).slice(0, 3), r = await writeWord({ n: 3, pic, title: k ? '또 무엇을 써 볼까요?' : '기다리는 동안 맷돌로 놀아요!', stop: '그만 쓰기', halt }); if (r.halt || halt.aborted) return; if (r.stop) break; await drop1(r);
  } goal('친구들을 기다려요');
}
/** 아무 낱말이나 쓴 것: 아는 물건이면 떨어뜨리고, 아니면 맷돌이 뱉음 */
export async function drop1(r) { const w = r.word; if (THING[w]) { X.set(key(`pop.${my()}.${++popN}`), { w, s: my() }); if (!S.words[w]) { S.words[w] = r.S; save(); } await tip('f5', 300); } else await tip(KNOWN.has(w) ? 'f3' : 'f2', 300); }

// ───────── 장면들 ─────────
export const SC = {
  // 1. 바다 위. 섬이 보임 → 큰 물결. 꽉 잡기로 '패드에 단추가 나오면 누르기'를 배움
  async intro() {
    music('title'); P.raft.set({ parts: { oar: 0, sail: 0 } }); ch.hide(false); const r = ride({ x: -.6, y: -10.6, a: Math.PI / 2, crew: aboard(SEAT0) }); all((c, s) => { c.want = Math.PI - .5 + s * .3; }); ch.want = Math.PI + .6; const drift = (dt) => { r.y += dt * .16 * (r.stop ? 0 : 1); }; G.every.push(drift); shot({ x: -.6, y: -9.2, h: .30, w: 5.2, pit: 12 }, { now: true }); aim.y += .6; await fade(false); await wait(.8);
    ch.want = Math.PI + .1; await say('p1'); ch.want = .5; all((c, s) => { c.want = -.5 + s * .4; }); shot({ x: -.55, y: r.y + .1, h: .35, w: 3.2, pit: 17 }, { speed: 1.6 }); await say('p2');
    music(null); r.rock = 2.2; r.stop = true; sfx('wave'); const w = bigWave(); G.scene.add(w); let wy = r.y - 9; w.scale.set(1, .1, 1); w.position.copy(at(-.6, wy, -.3)); shot({ x: -.6, y: r.y - .2, h: .55, w: 4.4, pit: 8, yaw: 180 }, { now: true }); all((c, s) => { c.want = Math.PI + .35 - s * .3; }); ch.want = Math.PI - .35; let hh = .1; const swell = (dt) => { hh = Math.min(2.6, hh + dt * .55); if (r.crash) { wy += dt * 7; hh = Math.min(3.3, hh + dt * 1.5); } else wy = Math.min(r.y - 3.4, wy + dt * .9); w.scale.set(1, hh, 1.1); w.position.copy(at(-.6, wy, -.35)); G.W.sun.intensity = 2.35 - .8 * Math.min(1, hh / 2.4); }; G.every.push(swell); await wait(.7); await say('p3'); r.rock = 4; shake(.7); glad('wow', 4, ch); await say('p4');
    await taps({ id: 'hold', label: '꽉 잡아!', n: 4, hit: (s) => { const c = G.team[s]; if (!c) return; c.d.hit?.({ k: .3, lines: false }); sfx('hit-soft', { v: .6 }); c.feel('fluster', 2, true); } }); hands(false); glad('fluster', 5, ch);
    r.crash = true; sfx('wave', { r: .8 }); shake(1.6); const up = tween(1.05, (u) => { r.h = -.08 + 1.6 * E.in(u); r.rock = 4 + 14 * u; }); await wait(.55); sfx('splash'); $('fade').classList.remove('dark'); await fade(true); await up; sfx('fall', { v: .5 }); for (const f of [drift, swell]) G.every.splice(G.every.indexOf(f), 1); r.end(); G.scene.remove(w); G.W.sun.intensity = 2.35; $('fade').classList.add('dark');
    P.raft.set({ hole: true }); P.raft.g.position.copy(at(RX, RY, .06)); P.raft.g.rotation.set(0, 0, .05); ch.hide(true); put1(ch, 9, 9); await wait(.5);
  },
  // 2. 저마다 깨어나기(먼저 깬 아이는 친구를 깨워 줄 수 있음) → 다 같이 통을 두드려 치즈 꺼내기
  async wake() {
    music('board'); const LIE = START.wake, me = my(), up = (s) => [0, 1, 2].reduce((a, q) => a + (fact(`up.${s}.${q}`) || 0), 0), awake = {}; ch.hide(true); all((c, s) => { put1(c, LIE[s][0], LIE[s][1], [.4, -.1, -.5][s]); c.tilt = -1.40; c.lift = .055; c.feel('hurt', 99, true); }); shot({ x: -.52, y: -1.95, h: .05, w: 3.9, pit: 38 }, { now: true }); await wait(.9); await fade(false, true);
    const rattle = (k = 1) => { sfx('shake', { v: .8 * k }); return tween(.6, (u) => { const o = P.barrel; o.rotation.z = Math.sin(u * 34) * .13 * (1 - u) * k; o.position.y = -.02 + Math.abs(Math.sin(u * 16)) * .07 * (1 - u) * k; }); }; talkState.mask = '누구지?'; rattle(.6); await say('w0');
    if (!has('up')) {
      const lid = $('lids'), tap = $('wakeTap'), dots = [...tap.querySelectorAll('i')]; roam(true); G.on = false; if (me >= 0) { shot({ x: LIE[me][0] + .05, y: LIE[me][1] + .30, h: .05, w: 3.0, pit: 38 }, { now: true }); lid.hidden = false; lid.style.setProperty('--o', .10); tap.hidden = false; guide({ id: '깨우기', el: tap.firstElementChild }); tap.onclick = () => { if (up(me) < 3) { share(`up.${me}`, (fact(`up.${me}.${me}`) || 0) + 1); sfx('tap'); progress(); } }; }
      const rise = async (c) => { const s = c.slot; awake[s] = 1; if (s === me) { guide(null); tap.hidden = true; } c.feel('fluster', 2.4, true); sfx('stretch', { v: .6 }); await tween(.75, (u) => { c.tilt = -1.40 * (1 - E.back(u)); c.lift = .055 * (1 - u) + Math.sin(u * Math.PI) * .12; }); c.tilt = c.lift = 0; sfx('land', { v: .6 }); puff(c.x, c.y, .02, 5, .7, '#f3d6a6'); if (s === me) { lid.hidden = true; shot('follow'); if (G.roam) G.on = true; goal('자는 친구를 톡톡 깨워 줘요', 'w10'); } }, was = {};
      const off = each(() => { for (const c of T()) { const s = c.slot, n = Math.min(3, up(s)); if (n > (was[s] || 0)) { was[s] = n; puff(c.x + .1, c.y, .03, 3, .5, '#f3d6a6'); if (s === me) { dots.forEach((d, i) => d.classList.toggle('on', i < n)); lid.style.setProperty('--o', [.10, .35, .62, 1][n]); sfx('bell-score' + n, { v: .5 }); } if (n < 3) tween(.28, (u) => { c.lift = .055 + Math.sin(u * Math.PI) * .09; c.tilt = -1.40 + Math.sin(u * Math.PI) * .16; }); else if (!awake[s]) rise(c); } } }), sleepy = () => T().filter((c) => !awake[c.slot] && c !== G.me).sort((a, b) => dist(G.me, a.x, a.y) - dist(G.me, b.x, b.y))[0], shut = me >= 0 ? near('톡톡', () => { const c = sleepy(); return c && [c.x, c.y]; }, .85, () => { const c = sleepy(); if (!c) return; share(`up.${c.slot}`, (fact(`up.${c.slot}.${me}`) || 0) + 1); sfx('hit-soft', { v: .6 }); G.me.want = G.me.faceTo(c); }) : null;
      await until('up', () => { const A = live(); return A.length && A.every((s) => up(s) >= 3); }); for (const c of T()) if (!awake[c.slot]) rise(c); await wait(1.0); off(); shut?.(); lid.hidden = tap.hidden = true; goal(null); roam(false);
    } else { all((c) => { c.tilt = c.lift = 0; }); await until('up'); }
    lookAll({ x: 1.55, y: -1.7 }); shot({ x: .5, y: -1.75, w: 4.8, pit: 38 }); rattle(); await say('w1');
    if (!has('tap.barrel')) { let beat = 0, hot = false; const wf = each(() => { const n = Math.floor(G.t / 2.6); if (!hot && G.roam && n !== beat) { beat = n; rattle(.8); } }); goal('흔들리는 통으로 가요', 'h1'); hands(true); guide({ id: '통', at: () => [1.55, -1.7, .55], say: 'h1' }); await glance([1.55, -1.7, .3], { w: TV() ? 5.4 : 4 }); roam(true); const seen = [0, 0, 0]; guide({ id: '통', at: () => ((fact('tap.barrel.' + me) || 0) < 3 ? [1.55, -1.7, .55] : null), say: () => (G.me && dist(G.me, 1.55, -1.7) < 1.05 ? 'h2' : 'h1') });
      await taps({ id: 'barrel', label: '톡톡', n: 3, mode: 'near', at: [1.55, -1.7], r: 1.08, hit: (s) => { hot = true; seen[s]++; const c = G.team[s], n = seen[0] + seen[1] + seen[2], A = live().length || 1; if (c) { c.want = c.faceTo({ x: 1.55, y: -1.7 }); c.d.hit?.({ k: .15, lines: false }); } sfx('hit-soft'); puff(1.3, -1.72, .2, 4, .7); rattle(1 + n * .12); if (n === A) tipAll('w8', 200); if (n === A * 2 + 1) tipAll('w9', 200); } }); wf(); roam(false); } else await until('tap.barrel');
    goal(null); tag(ch, null); shot({ x: 1.35, y: -1.75, w: 3.6, pit: 34 }); const o = P.barrel; sfx('drum'); await tween(.35, (u) => { o.scale.set(1.6 * (1 + .18 * u), 1.6 * (1 - .28 * u), 1.6 * (1 + .18 * u)); }); sfx('appear-up'); sfx('jump'); stars(1.55, -1.7, .6, 16); puff(1.55, -1.7, .4, 10, 1.2); shake(.8); ch.hide(false); put1(ch, 1.55, -1.7, 0); ch.clip = ['Jump_Loop']; ch.feel('joy', 4, true); glad('wow', 2); o.scale.setScalar(1.6); const tx = 1.05, ty = -2.30;
    const step = go3([[.42, -2.05, 1.0], [-.12, -2.25, 1.0], [-.62, -1.95, 1.0]], 1.8); await Promise.all([tween(.95, (u) => { ch.x = lerp(1.55, tx, u); ch.y = lerp(-1.7, ty, u); ch.base = lerp(.4, height(tx, ty), u); ch.lift = Math.sin(u * Math.PI) * 1.05; ch.face = u * Math.PI * 4; }), tween(.9, (u) => { o.position.copy(at(lerp(1.55, BAR[0], E.out(u)), lerp(-1.7, BAR[1], E.out(u)), lerp(-.02, height(...BAR), u) + Math.sin(Math.min(1, u * 1.3) * Math.PI) * .25)); o.rotation.set(-Math.PI * 2 * E.out(u), .5 + u * .2, 0, 'YXZ'); })]); emptyBarrel(); ch.base = null; ch.lift = 0; ch.clip = null; sfx('land'); puff(tx, ty, .02, 6, .8); await step;
    talkState.mask = null; look(ch, { x: .2, y: -2.1 }); lookAll(ch); shot({ x: .30, y: -2.05, h: .3, w: 3.7, pit: 30 }); await say('w2', 'w3'); tag(ch, G.mid);
  },
  // 3. 부서진 뗏목
  async raft() { music('board'); await gather({ id: '뗏목 찾기', text: '부서진 뗏목을 찾아요', say: 'h3', p: [RX + .6, RY + .62], r: 1.15, size: 1.8 }); ch.tag = null; shot({ x: RX + .25, y: RY + .1, w: 3.9, pit: 38 }); await Promise.all([walk(ch, RX - .55, RY + .62, { v: 2, face: 0 }), go3([[RX + .15, RY + .74, 0], [RX + .72, RY + .72, -.3], [RX + 1.30, RY + .98, -.6]])]); lookAll({ x: RX, y: RY }); glad('wow', 2); await say('w4', 'w5'); const c = P.combs[1].userData; [...T(), ch].forEach((m) => { m.want = m.faceTo(c); }); shot({ x: c.x - .3, y: c.y - .2, w: 3.2, pit: 38 }); stars(c.x, c.y, .15, 6); sfx('bell-pick', { v: .6 }); await say('w6'); shot({ x: -.2, y: -.9, w: 6.6, pit: 44 }); await say('w7', 'w11'); tag(ch, G.mid); },
  // 4. 빗이 묻힌 아홉 곳을 나누어 찾기. 하나를 주우면 모래 속에서 우수수 쏟아져 나옴
  async combs() {
    const me = my(), own = P.combs.map(() => null), cap = () => Math.ceil(9 / Math.max(1, live().length)) + (live().length > 1 ? 1 : 0), num = (s) => P.combs.filter((o, i) => fact('comb.' + i) === s).length, left = () => P.combs.filter((o, i) => !has('comb.' + i)), full = () => num(me) >= cap() || left().length <= live().filter((s) => s !== me).reduce((a, s) => a + Math.max(0, 2 - num(s)), 0); /* 누구나 적어도 두 개는 줍게 남겨 둠 */ goal('빗을 모두 주워요', 'h4'); roam(true);
    const nextOne = () => { const m = G.me; return m && left().sort((a, b) => Math.hypot(a.userData.x - m.x, a.userData.y - m.y) - Math.hypot(b.userData.x - m.x, b.userData.y - m.y))[0]; }; guide({ id: '빗 줍기', at: () => { const o = !full() && nextOne(); return o ? [o.userData.x, o.userData.y, .25] : null; }, say: () => (full() ? null : 'h4'), r: .8 }); let told2 = false, said1 = G.join;
    const off = each(() => {
      P.combs.forEach((o, i) => { const s = fact('comb.' + i); if (s == null || own[i] === s) return; own[i] = s; if (!o.visible) return; const u = o.userData, c = G.team[s]; if (!c || G.rush) { o.visible = false; return; } sfx('get', { v: s === me ? 1 : .4 }); stars(u.x, u.y, .15, 8, SHAPE[s].c); c.feel('joy', .9); const a = o.position.clone(); tween(.5, (q) => { o.position.set(lerp(a.x, c.x, q), a.y + Math.sin(q * Math.PI) * .75 + q * .4, lerp(a.z, -c.y, q)); o.rotation.y += .25; o.scale.setScalar(1.05 * (1 - q * .85)); }).then(() => { o.visible = false; }); gush(u.x, u.y, c); if (!said1) { said1 = true; tipAll('w12', 300); } });
      const m = G.me; if (!m || !G.on) return; for (const o of left()) { const u = o.userData; if (Math.hypot(m.x - u.x, m.y - u.y) < .42) { if (full()) { if (!told2) { told2 = true; goal('손이 꽉 찼어요! 친구에게 맡겨요'); sfx('cloud', { v: .4 }); } } else { put('comb.' + u.i, me); progress(); navigator.vibrate?.(30); } } } });
    await until('combs', () => left().length === 0); off(); guide(null); goal(null); roam(false); P.combs.forEach((o) => { o.visible = false; }); await wait(.6);
  },
  // 5. ① 10개씩 묶음 다섯과 낱개 열몇 개: 저마다 자기 빗이 몇 개인지
  async count() { music('board'); await countCombs(P, ch); },
  // 6. ② 서로 다른 단서로 치즈의 빗이 몇 개인지 찾고, 누가 가장 많은지
  async guess() { music('board'); await guess(P, ch); tag(ch, G.mid); await wait(.4); },
  // 7. 바위 위의 섬지기
  async islet() {
    talkState.mask = '누구지?'; shot('follow'); sfx('wave', { v: .5 }); await say('g0'); talkState.mask = null; lookAll({ x: 6, y: -3.5 }, [ch]); await say('g1'); const [a, b] = PLACE.pier, q = (u, s) => [lerp(a[0], b[0], u) + s * .67, lerp(a[1], b[1], u) + s * .742]; await gather({ id: '나무다리', text: '나무다리 끝까지 가요', say: 'h5', p: q(.80, 0), r: .85 }); ch.tag = null; await Promise.all([go3([[...q(.92, .16)], [...q(.90, -.17)], [...q(.72, .15)]], 1.8), walk(ch, ...q(.70, -.17), { v: 2 })]); lookAll(gd, [ch]); await wait(.3); look(gd, G.mid); shot({ x: 7.65, y: -4.3, h: .35, w: 5.3, pit: 25 }); await wait(.4); await say('g2', 'g3', 'g4'); shot({ x: IX - .15, y: IY - .1, h: .7, w: 2.7, pit: 20 }); await say('g5', 'g6'); tag(ch, G.mid);
  },
  // 8. 맷돌을 찾아 윗돌을 다 같이 밀어 올리기
  async mill() {
    music('board'); await gather({ id: '맷돌 찾기', text: '신기한 맷돌을 찾아요', say: 'h6', p: [MX, MY], r: 1.8, size: 2.8, h: .8 }); ch.tag = null; const [tx, ty] = PLACE.top; shot({ x: 1.05, y: -.15, w: 4.9, pit: 38 }); await Promise.all([walk(ch, .55, -.55, { v: 2.2, face: 2.6 }), go3([[1.15, -.95, 2.7], [1.65, -1.2, 2.7], [.75, -1.25, 2.8]])]); await say('m1', 'm2', 'm18'); let x = tx, y = ty; const stone = (nx, ny, h = .005) => P.top.position.copy(world2mill(nx, ny, h)), OFF = [[-.47, -.10], [-.34, -.44], [-.40, .28]], CH = [-.22, .52]; topWall.off = true; shot({ x: .95, y: .05, w: 4.4, pit: 40 });
    const stand3 = () => Promise.all([...T().map((c) => walk(c, x + OFF[c.slot][0], y + OFF[c.slot][1], { v: 2.6, direct: true, face: 1.5 })), walk(ch, x + CH[0], y + CH[1], { v: 2.6, direct: true, face: 1.7 })]); await stand3(); const N = 3;
    for (let k = 1; k <= N; k++) {
      await together({ id: 'push' + k, label: '밀기', say: 'h7', onPress: (s) => { const c = G.team[s]; if (!c) return; c.clip = ['Push_Loop']; c.feel('glare', 1.6, true); }, late: async () => { for (const c of T()) c.clip = null; glad('fluster', 1.2, ch); sfx('cloud', { v: .5 }); await say('m20'); } });
      for (const c of [...T(), ch]) { c.clip = ['Push_Loop']; c.feel('glare', 1.2, true); } tipAll('m17', 100); sfx('rock', { r: .85 + k * .06 }); const x0 = x, y0 = y, A = [...T(), ch].map((c) => [c, x0 - c.x, y0 - c.y]);
      if (k < N) { await tween(.6, (u) => { x = lerp(x0, tx + (.92 - tx) * k / (N - 1), E.out(u)); y = lerp(y0, ty + (.22 - ty) * k / (N - 1), E.out(u)); stone(x, y); P.top.rotation.y -= .012; for (const [c, a, b] of A) { c.x = x - a; c.y = y - b; } }); puff(x + .2, y, .04, 4, .8, '#efe0cf'); shake(.35); for (const [c] of A) c.clip = null; }
      else { sfx('stretch'); await tween(.8, (u) => { const e = E.io(u); P.top.position.lerpVectors(world2mill(x0, y0, .005), new THREE.Vector3(0, .232, 0), e); P.top.position.y += Math.sin(e * Math.PI) * .75; P.top.rotation.y += .05; }); P.top.position.set(0, .232, 0); P.top.rotation.y = 0; sfx('hammer-hit'); shake(1.3); puff(MX, MY, .35, 12, 1.2, '#e9dcef'); stars(MX, MY, .6, 12); for (const [c] of A) c.clip = null; tween(.4, (u) => { const s = MS * (1 + Math.sin(u * 18) * .06 * (1 - u)); P.mill.scale.set(s, MS * 2 - s, s); }).then(() => P.mill.scale.setScalar(MS)); }
    }
    topWall.r = 0; hands(false); glad('joy', 2, ch); sfx('fanfare', { v: .5 }); await say('m3');
  },
  // 9. ③ 뗏목의 구멍을 메울 '흙'
  async clay() { music('board'); await atMill(); millShot(); ch.want = .4; await say('m4', 'm5'); ch.want = Math.PI * .8; heavy = await craft('흙', 0, 'm7'); },
  // 10. ③ 바다에서 길을 봐 줄 '닭'. 조각을 서로 바꿔서
  async hen() {
    music('board'); await atMill(); if (!heavy) heavy = soilAt(); millShot(); ch.want = .4; await say('m8', 'm9'); ch.want = Math.PI * .8; const o = await craft('닭', 1, 'm10', [LAND[0] + .95, LAND[1] - .1]); hatch(o.position.x, -o.position.z).face = o.rotation.y; drop(o); hen.want = hen.faceTo(ch); await wait(.3); sfx('jump'); tween(.5, (u) => { hen.lift = Math.sin(u * Math.PI) * .4; }).then(() => { hen.lift = 0; sfx('land', { v: .6 }); }); await say('m12'); glad('joy', 2, ch);
  },
  // 11. 무거운 흙덩이를 셋이 함께 들고 뗏목까지(닭은 위에 올라탐): 세 조이스틱을 합친 쪽으로 움직임 → 꾹꾹 눌러 구멍 메우기
  async carry() {
    music('fun'); const o = heavy || soilAt(); heavy = null; const HOLD = [[-.36, -.06], [.36, -.06], [.0, -.30]]; await go3(HOLD.map(([a, b]) => [LAND[0] + a, LAND[1] + b, 0])); sfx('swish'); const s0 = o.scale.x; ch.tag = null; await tween(.5, (u) => { o.position.copy(at(LAND[0], LAND[1], .56 * E.back(u))); o.scale.setScalar(lerp(s0, 1.1, u)); }); if (hen) { const hx = hen.x, hy = hen.y; hen.want = null; await tween(.5, (u) => { hen.x = lerp(hx, LAND[0], u); hen.y = lerp(hy, LAND[1], u); hen.lift = .92 * u + Math.sin(u * Math.PI) * .5; }); hen.lift = 0; hen.ride(o, [0, .37, 0], .2); sfx('land', { v: .6 }); } all((c) => c.d.arms(1)); sfx('get'); await say('m26'); let cx = LAND[0], cy = LAND[1];
    if (!has('car')) {
      const body = { x: cx, y: cy, r: .42, slot: -1 }, goalP = [RX + .75, RY + .85], me = my(); let told3 = 0, tellT = 0, sent = '', wob = 0, idle = 0, px = cx, py = cy; goal('다 같이 뗏목 쪽으로!', 'h17'); hands(true); G.carry = [0, 0]; guide({ id: '흙 나르기', at: () => [goalP[0], goalP[1], .5], say: 'h17', r: 1.7 }); shot({ x: cx, y: cy + .3, h: .4, w: 5.2, pit: 42 });
      const off = each((dt) => {
        if (me >= 0) { const v = G.carry, q = v.map((n) => +n.toFixed(1)), k = q.join(); if (k !== sent && G.t - tellT > .11) { sent = k; tellT = G.t; share('st', q); if (q[0] || q[1]) progress(); } }
        const L = live(); let vx = 0, vy = 0; for (const s of L) { const v = fact('st.' + s) || [0, 0]; vx += v[0]; vy += v[1]; } const n = Math.max(1, L.length), sp = 1.35; vx = vx / n * sp; vy = vy / n * sp; body.x += vx * dt; body.y += vy * dt; G.slide(body); if (lead()) { if (G.t - told3 > .13) { told3 = G.t; X.set(key('pos'), [+body.x.toFixed(2), +body.y.toFixed(2)]); } } else { const p = fact('pos'); if (p) { body.x += (p[0] - body.x) * Math.min(1, dt * 4); body.y += (p[1] - body.y) * Math.min(1, dt * 4); } }
        cx += (body.x - cx) * Math.min(1, dt * 12); cy += (body.y - cy) * Math.min(1, dt * 12); const v = Math.hypot(cx - px, cy - py) / Math.max(dt, .001); px = cx; py = cy; wob += dt * Math.min(9, v * 9); idle = v < .05 ? idle + dt : 0; o.position.copy(at(cx, cy, height(cx, cy) + .56 + Math.abs(Math.sin(wob)) * .03)); o.rotation.z = Math.sin(wob) * .10; o.rotation.x = Math.sin(wob * .7) * .06; for (const c of T()) { const [a, b] = HOLD[c.slot], q = fact('st.' + c.slot) || [0, 0]; c.x = cx + a; c.y = cy + b; if (Math.hypot(...q) > .2) c.turn(Math.atan2(q[0], -q[1]), dt, 8); } aim.x = cx - .4; aim.y = cy + .3; const w = [cx - .9, cy + .35]; ch.x += (w[0] - ch.x) * Math.min(1, dt * 3); ch.y += (w[1] - ch.y) * Math.min(1, dt * 3); ch.turn(.9, dt, 5);
      });
      await until('car', () => dist(body, ...goalP) < .75); off(); G.carry = null; goal(null); guide(null); hands(false);
    }
    all((c) => c.d.arms(0)); if (hen?.host === o) { hen.ride(null); hen.lift = .9; const x0 = cx, y0 = cy; tween(.7, (u) => { hen.x = lerp(x0, RX + 2.0, u); hen.y = lerp(y0, RY + 1.05, u); hen.lift = .9 * (1 - u) + Math.sin(u * Math.PI) * .6; }).then(() => { hen.lift = 0; hen.want = -1.0; }); } if (dist({ x: cx, y: cy }, RX, RY) > 2) { cx = RX + .7; cy = RY + .8; } o.rotation.set(0, 0, 0); shot({ x: RX + .2, y: RY + .1, w: 3.9, pit: 40 }); await flyTo(o, RX, RY - .05, .02, { up: .8, sec: .6, turn: 4 }); sfx('land'); puff(RX, RY, .3, 8, 1.1); shake(.6); ch.tag = null; await Promise.all([go3([[RX + .40, RY + .82, -.2], [RX + .96, RY + .84, -.4], [RX - .58, RY + .66, .3]]), walk(ch, RX + 1.58, RY + .92, { v: 2.4, face: -.6 })]); lookAll({ x: RX, y: RY }); await say('m28');
    let total = 0; const need = () => Math.max(1, live().length) * 6; await taps({ id: 'press', label: '꾹꾹!', n: 6, hit: (s) => { total++; const c = G.team[s]; sfx('hit-soft', { v: .8, r: .85 + (total % 5) * .07 }); c?.d.hit?.({ k: .25, lines: false }); puff(RX + (s - 1) * .3, RY, .3, 5, .9, '#d9a878'); shake(.25); const k = Math.min(1, total / need()); o.scale.set(1.1 + .55 * k, 1.1 * (1 - .80 * k), 1.1 + .35 * k); squash(P.raft.g, 1, .04); } }); hands(false); drop(o); P.raft.set({ clay: true }); sfx('get'); sfx('fanfare', { v: .5 }); stars(RX, RY, .4, 16); shake(.8); await squash(P.raft.g, 1, .12); glad('joy', 2, ch); await say('m29'); tag(ch, G.mid);
  },
  // 12. ④ 치즈가 말 가루를 마구 뿌려 물건 여섯이 이상해짐 → 저마다 두 개씩, 뜻이 반대인 낱말을 떠올려 씀
  async fix() {
    music('board'); ch.tag = null; P.raftWall.off = false; await Promise.all([go3([[RX + .40, RY + .82, -.2], [RX + .96, RY + .84, -.4], [RX - .58, RY + .66, .3]]), walk(ch, RX + 1.58, RY + .92, { v: 2.4, face: -.6 })]); const wide = () => shot({ x: RX + .30, y: RY + .15, w: 4.5, pit: 34, h: .35 }); wide(); lookAll({ x: RX, y: RY }); if (hen && !hen.host) { hen.go = null; const x0 = hen.x, y0 = hen.y; await tween(.7, (u) => { hen.x = lerp(x0, RX, u); hen.y = lerp(y0, RY, u); hen.lift = 1.1 * u + Math.sin(u * Math.PI) * .5; }); hen.lift = 0; onMast(); sfx('land', { v: .5 }); }
    if (!has('solo.fix') && !G.rush && !G.join) {
      await say('j1'); for (const [i, n] of ['oar', 'sail', 'lamp', 'plank'].entries()) { P.raft.put(n, 0); sfx('land', { r: .95 + i * .06 }); const o = { oar: P.raft.oar, sail: P.raft.sail, lamp: P.raft.lamp, plank: P.raft.plank }[n], a = o.scale.clone(); puff(RX + [0, -.1, .64, .36][i], RY + [-.4, .1, .4, 0][i], .3, 5, .8); tween(.35, (u) => { const k = E.back(u); o.scale.set(a.x * k, a.y * k, a.z * k); }); await wait(.32); } P.raft.put('rope', 0); await wait(.3); await say('j2', 'j3');
      ch.clip = ['Dance_Loop']; for (let i = 0; i < 5; i++) { sfx('appear-up', { v: .5, r: .9 + i * .08 }); stars(RX - .6 + i * .32, RY + (i % 2 ? .2 : -.2), .7, 9, ['#ffe08a', '#ffd1e0', '#bfe3ef'][i % 3]); await wait(.16); } ch.clip = null; shake(1); for (const [i, n] of PARTS.entries()) { sfx(['stretch', 'shake', 'cloud', 'rope', 'drum', 'splash'][i]); tween(.6, (u) => P.raft.put(n, E.back(u))); await wait(.26); } await wait(.5); glad('wow', 3, ch); await say('j4', 'j5');
    }
    oddAll(P, 1); const dry = leaking(P), stopT = treats([RX + 2.1, RY + 1.1]); await mendAll(P, ch, bonus); dry(); stopT(); wide(); for (const m of crew()) { m.clip = ['Dance_Loop']; m.want = 0; } sfx('fanfare', { v: .7 }); stars(RX, RY, .9, 20); await wait(1.4); for (const m of crew()) m.clip = null; await say('j6');
  },
  // 13. ⑤ 닭이 모래 속에서 찾은 찢어진 바다 지도: 저마다 한 조각씩 지워진 수를 되살림
  async chart() {
    music('board'); ch.tag = null; const x = RX + 2.0, y = RY + 1.0; go3([[RX + .40, RY + .82], [RX + .96, RY + .84], [RX - .58, RY + .66]]); walk(ch, RX + 1.58, RY + .92, { v: 2.4 }); if (hen?.host) { hen.ride(null); hen.x = RX; hen.y = RY; hen.lift = 1.1; const f = { u: 0 }; await tween(.8, (u) => { hen.x = lerp(RX, x, u); hen.y = lerp(RY, y, u); hen.lift = 1.1 * (1 - u) + Math.sin(u * Math.PI) * .45; hen.face = .9 * u; f.u = u; }); hen.lift = 0; sfx('land', { v: .6 }); puff(x, y, .05, 5, .7); } shot({ x: x - .35, y: y - .15, w: 3.6, pit: 30, h: .35 }); lookAll({ x, y }, [ch]);
    for (let i = 0; i < 3; i++) { await tween(.34, (u) => { hen.nod = Math.sin(u * Math.PI) * 1.0; }); hen.nod = 0; sfx('hit-soft', { v: .6 }); puff(x + .15, y - .2, .03, 5, .8, '#f3d6a6'); } await say('j7'); const bits = [0, 1, 2].map((i) => { const m = seaPaper(i); G.scene.add(m); m.position.copy(at(x + .2, y - .25, .05)); return m; }); sfx('appear-up'); stars(x + .2, y - .25, .3, 12); await Promise.all(bits.map((m, i) => tween(.8, (u) => { m.position.copy(at(x + .15 + (i - 1.0) * .58 * u, y - .25 - .10 * u - (i % 2) * .08 * u, .10 + .55 * u + Math.sin(u * Math.PI) * .35)); m.rotation.set(-.55, (1 - u) * 6, (i - 1) * .12 * u); m.scale.setScalar(.2 + .8 * u); }))); await say('j8', 'j9', 'j10'); await Promise.all(bits.map((m, i) => { const c = G.team[i] || ch, a = m.position.clone(), b = at(c.x, c.y, .7); return tween(.55, (u) => { m.position.lerpVectors(a, b, u); m.position.y += Math.sin(u * Math.PI) * .4; m.scale.setScalar(1 - .6 * u); }).then(() => G.scene.remove(m)); }));
    const stopT = treats([x, y - .3]), show = await restoreAll(bonus); stopT(); glad('joy', 3, ch); await say('j11'); show();
  },
  // 14. ⑥ 지도를 보고 깃발까지: 한 명은 깃발의 수를 말해 주고, 두 명은 아래로·오른쪽으로 몇 칸 갈지 정함. 세 번 모두 하는 일을 바꿈
  async trip() {
    music('fun'); ch.tag = null; document.body.classList.add('low'); P.raftWall.off = true; if (hen && !hen.host) onMast(); shot({ x: RX + .3, y: RY - .3, w: 4.6, pit: 34 }); const r = ride({ h: .06, rock: 0, crew: [] }), A0 = aboard(); await Promise.all(A0.map((c, i) => wait(i * .16).then(() => hop(c.m, RX + c.lx, RY - c.lz, .07)))); r.crew = A0; for (const c of A0) c.m.want = 1.1; sfx('stretch'); const A = [RX, RY], B = [-2.7, -4.35], C = [2.4, -5.75], D = [7.5, -4.62]; await tween(1.6, (u) => { const e = E.io(u); r.x = lerp(A[0], B[0], e); r.y = lerp(A[1], B[1], e); r.h = lerp(.06, -.08, e); r.rock = e; }); sfx('splash', { v: .6 }); G.W.water.userData.ring(r.x, r.y, 1.4);
    const cy = TV() ? .70 : .55, cam = () => { aim.x = r.x + (TV() ? .1 : .4); aim.y = r.y + cy; }; shot({ x: r.x + .4, y: r.y + cy, h: .2, w: 5.4, pit: 33 }, { speed: 2.4 }); G.every.push(cam); const pt = (t) => [(1 - t) ** 2 * B[0] + 2 * t * (1 - t) * C[0] + t * t * D[0], (1 - t) ** 2 * B[1] + 2 * t * (1 - t) * C[1] + t * t * D[1]], ALL = LEGS.reduce((a, [f, t]) => a + stepsOf(f, t), 0);
    const paddle = (s) => { const c = G.team[s]; if (!c) return; c.clip = ['Push_Loop']; c.d.hit?.({ k: .18, lines: false }); sfx('row', { v: .5 }); G.W.water.userData.ring(r.x + .2, r.y + (s - 1) * .5, .5); }; let pos = 0; const move = async (to, sec) => { const a = pos; pos = to; await tween(sec, (u) => { const [x, y] = pt(Math.max(0, Math.min(1, lerp(a, to, E.io(u)) / ALL))); r.x = x; r.y = y; r.a = .10 * Math.sin(u * Math.PI); }); r.a = 0; };
    const S0 = seaBoard(LEGS[0][0]); await say('r1', 'r6', 'r7'); let base = 0, mk = null; for (const [q, [from, to]] of LEGS.entries()) {
      const need = stepsOf(from, to); S0.M.flag(null); S0.M.ship(from); for (let t = 0; ; t++) {
        const v = await plan(q, t, from, to, S0), row = Math.floor((from - 1) / 10) + v.d, col = (from - 1) % 10 + v.r; if (row > 9 || col > 9) { sfx('cloud', { v: .5 }); await say('r10'); S0.M.path(null); continue; }
        S0.M.path(from, v.d, v.r); if (mk) { const o = mk; mk = null; tween(.4, (u) => o.scale.setScalar(1 - u)).then(() => drop(o)); } let n = from, k = 0; for (const [z, cnt, by] of [['d', v.d, 10], ['r', v.r, 1]]) { if (!cnt) continue; await together({ id: `rw.${q}.${t}.${z}`, label: '젓기', sec: 6, say: 'h9', onPress: paddle }); hands(false); for (let i = 0; i < cnt; i++) { n += by; k++; S0.M.ship(n); sfx('bell-score' + Math.min(8, k), { v: .5 }); if (i % 2 === 0) sfx('row', { v: .6 }); for (const c of A0) c.m.clip = ['Push_Loop']; G.W.water.userData.ring(r.x + .2, r.y + (i % 2 ? -.45 : .45), .55); await move(base + Math.min(k, need + 1), .62); } for (const c of A0) c.m.clip = ['Idle_Loop']; }
        S0.M.path(null); if (n === to) { S0.M.flag(to); sfx('fanfare', { v: .6 }); base += need; mk = G.W.mesh('Flag'); G.scene.add(mk); const [fx, fy] = [r.x + 1.05, r.y + .35]; mk.position.copy(at(fx, fy, -.12)); sfx('appear-up'); stars(fx, fy, .5, 14); await tween(.5, (u) => mk.scale.setScalar(1.25 * E.back(u))); glad('joy', 2, ch); if (q < 2) await say(q ? 'r9' : 'r8'); break; }
        S0.M.spin(true); sfx('wave', { v: .5 }); glad('fluster', 2, ch); tween(1.2, (u) => { r.rock = 1 + 3 * Math.sin(u * Math.PI); }).then(() => { r.rock = 1; }); await say('r5'); S0.M.ship(from); S0.M.spin(false); await move(base, .9); const swap = v.d === to % 10 - from % 10 && v.r === Math.floor(to / 10) - Math.floor(from / 10); if (t) S0.M.reveal([1, 2, 3, 4].flatMap((i) => [from + i * 10, from + i]).filter((i) => i <= 100)); await say(t || swap ? 'h27' : 'h28');
      }
    }
    S0.off(); hands(false); G.every.splice(G.every.indexOf(cam), 1); await move(ALL, .6); sfx('boat-bump'); shake(.8); for (const c of A0) c.m.want = 1.4; look(gd, G.mid); shot({ x: 8.2, y: -4.75, h: .3, w: 4.6, pit: 28 }); await say('r2'); gd.want = null; await hop(gd, r.x + SEATG[0], r.y - SEATG[1], r.h + .01, .55, .65); r.crew.push({ m: gd, lx: SEATG[0], lz: SEATG[1] }); G.W.water.userData.ring(r.x, r.y, 1.5); r.rock = 3; tween(1, (u) => { r.rock = 3 - 2 * u; }); gd.want = -.2; await say('r3');
    document.body.classList.remove('low'); await cut(async () => { r.end(); if (mk) drop(mk); P.raft.g.position.copy(at(RX, RY, .06)); P.raft.g.rotation.set(0, 0, 0); P.raftWall.off = false; put1(gd, .95, -1.05, -.3); put3(START.crown.slice(0, 3)); put1(ch, ...START.crown[3], .3); if (hen) { hen.ride(null); Object.assign(hen, { x: 1.55, y: -1.0, face: -.5, lift: 0 }); } shot({ x: .30, y: -1.15, h: .55, w: 3.6, pit: 20 }, { now: true }); });
  },
  // 15. 왕관 이야기
  async crown() {
    music('title'); ch.tag = null; if (hen) hen.want = -.6; await Promise.all([walk(gd, .95, -1.0, { v: 1.8 }), go3(START.crown.slice(0, 3)), walk(ch, ...START.crown[3], { v: 2 })]); look(gd, G.mid); lookAll(gd, [ch]); light(.68, 1, 1); shot({ x: .30, y: -1.15, h: .55, w: 3.6, pit: 20 }); const c = crown(), l = new THREE.PointLight('#ffd98a', 0, 4, 1.5); c.add(l); G.scene.add(c); const cx = .40, cy = -.85; sfx('crown'); let sp = 1; const turn = (dt) => { c.rotation.y += dt * 1.1 * sp; }; G.every.push(turn); tween(1, (u) => { c.scale.setScalar(1.9 * E.back(u)); c.position.copy(at(cx, cy, .72 + .22 * u + Math.sin(G.t * 2) * .01)); l.intensity = 3 * u; }); stars(cx, cy, 1.0, 14); await say('b5');
    sp = 0; sfx('hammer-hit'); shake(1); stars(cx, cy, 1.05, 18, '#fff3c0'); const W = [[-3.0, 2.4, 2.2], [2.6, 2.6, 2.4], [-.4, 3.2, 2.9]]; c.p.forEach((o, i) => { const a = o.position.clone(); sfx('swish', { d: .25 + i * .15 }); tween(1.5, (u) => { const e = E.in(Math.max(0, u * 1.25 - .25)), j = Math.min(1, u * 5); o.position.set(a.x + [0, .05, -.05][i] * j + e * W[i][0], a.y + e * W[i][2], a.z + [.05, -.02, -.02][i] * j - e * W[i][1]); o.rotation.set(e * 5 * (i - 1), e * 7, e * 4); }); }); tween(1.2, (u) => { l.intensity = 3 * (1 - u); }); await wait(.3); await say('b6'); G.scene.remove(c); G.every.splice(G.every.indexOf(turn), 1); light(.40, .75, 1.2); glad('sad', 5, ch); await say('b7'); light(1, 1, 1); glad('glare', 2); ch.lift = 0; tween(.45, (u) => { for (const m of crew()) m.lift = Math.sin(u * Math.PI) * .22; }); shot({ x: -.15, y: -1.6, h: .35, w: 3.0, pit: 30 }); await say('b8');
  },
  // 16. ⑦ 안개를 걷는 주문 받아쓰기: 자물쇠가 아이마다 하나. 문장 전체를 저마다 씀
  async dict() {
    music('board'); ch.tag = null; put3(START.dict.slice(0, 3)); put1(ch, ...START.dict[3], .3); put1(gd, .95, -1.0, -.5); const b = bottle(), bx = .42, by = -1.40; b.scale.setScalar(.01); G.scene.add(b); shot({ x: .3, y: -1.35, h: .3, w: 3.5, pit: 27 }); await wait(.4); sfx('appear-up'); await tween(.6, (u) => { b.position.copy(at(lerp(gd.x, bx, u), lerp(gd.y, by, u), lerp(.4, height(bx, by), u) + Math.sin(u * Math.PI) * .5)); b.scale.setScalar(2.3 * Math.min(1, u * 1.5)); b.rotation.y = u * 6; }); sfx('land'); stars(bx, by, .3, 8); lookAll({ x: bx, y: by }, [ch]); await say('b9'); const fog = U.uFogR.value, F0 = [fog.x, fog.y], F1 = [2.0, 6.2], mist = (to, sec) => { const a = [fog.x, fog.y]; return tween(sec, (u) => { const e = E.io(u); fog.set(lerp(a[0], to[0], e), lerp(a[1], to[1], e)); }); }; sfx('cloud'); mist(F1, 2.4); light(.72, 1, 2); glad('fluster', 2, ch); await say('b10', 'b15'); shot({ x: TV() ? .14 : bx, y: by + .2, h: .3, w: TV() ? 3.7 : 2.7, pit: 26 }); const cork = b.cork, y0 = cork.position.y, me = my();
    if (!has('heard')) { goal('섬지기의 말을 잘 들어요'); gd.talk = 2; let t0 = null; if (lead() && !talkState.quick) { t0 = Infinity; voice('d0', true).then(() => { t0 = G.t; }); } await until('heard', () => { t0 ??= G.t; return G.t - t0 > .5; }); gd.talk = 0; goal(null); }
    const part = [['바다가', 'd1', '□□□ ·· ··· ··.', 'ㅂㄷㄱ'], ['넓고', 'd2', '바다가 □□ ··· ··.', 'ㄴㄹㅂ'], ['하늘이', 'd3', '바다가 넓고 □□□ ··.', 'ㅎㄴㄹ'], ['맑다', 'd4', '바다가 넓고 하늘이 □□.', 'ㅁㄹㄱ']], NP = part.length, hear = [['보통', 'd0'], ['느리게', 'd0s'], ['끊어서', 'd0p']], stopT = treats([-.9, -2.2]), n = [0, 0, 0], lock = locks(NP), seen = new Set(X.keys(key('gag.')).filter(() => G.join || G.rush)); let busy = Promise.resolve();
    const off = each(() => { for (const s of kids()) { const v = fact('pin.' + s) || 0; if (v > n[s]) { n[s] = v; if (!G.rush) { sfx('box-open', { v: .5, r: 1 + v * .1 }); stars(bx, by, .5, 8 + v * 4, SHAPE[s].c); G.team[s]?.feel('joy', 1.6, true); tween(.5, (u) => { cork.position.y = y0 + .003 * (n[0] + n[1] + n[2]) * E.back(u); b.rotation.z = Math.sin(u * 30) * .09 * (1 - u); }); } } } for (const k of X.keys(key('gag.'))) if (!seen.has(k)) { seen.add(k); busy = busy.then(() => cloudy(bx, by)); } });
    const wrong = [() => null, (t) => (t[0] !== '넓' ? 'd5' : null), (t) => (/^하느/.test(t) || t[2] !== '이' ? 'd6' : null), (t) => (t[0] !== '맑' ? 'd7' : null)];
    const v = await solo({ id: 'dict', fill: bonus, wait: '자물쇠를 열었어요! 친구들을 기다려요', run: (halt_) => eased('⑦ 받아쓰기', halt_, async (easy, halt) => { const ink = [...(S.dictInk?.ep === X.ep ? S.dictInk.t : [])]; let g = X.keys(key(`gag.${me}.`)).length; for (let i = Math.min(ink.length, fact('pin.' + me) || 0); i < NP; i++) { const [w, id, line, focus] = part[i], r = await writeWord({ targets: [w], title: '잘 듣고 빈칸에 써요', line, lead: id, hear, focus, help: { [w]: id }, wrong: wrong[i], odd: (t) => t === '막다', flash: easy, halt }); if (r.stop) return null; if (r.odd) { X.set(key(`gag.${me}.${++g}`), r.odd); await tip('b18', 200); await wait(1.4); i--; continue; } ink[i] = inkOut(r.S); S.dictInk = { ep: X.ep, t: ink }; save(); share('pin', i + 1); sfx('get'); G.me.feel('joy', 1.6, true); await wait(.4); } return { t: ink }; }) }); hands(false); off(); lock(); stopT(); await busy; if (lead()) v.forEach((q, s) => { q?.t?.forEach((t, i) => X.set(`ink${part[i][0]}${s}`, t)); });
    shot({ x: bx, y: by + .25, h: .5, w: 3.4, pit: 24 }); lookAll({ x: bx, y: by }, [ch]); await tween(.7, (u) => { b.rotation.z = Math.sin(u * 60) * .07; b.scale.setScalar(2.3 * (1 + u * .12)); }); sfx('drum'); sfx('appear-up'); stars(bx, by, .6, 22); puff(bx, by, .5, 10, 1); shake(.8); tween(1.2, (u) => { cork.position.y = y0 + .04 + u * 1.6 - u * u * .6; cork.position.x = u * .5; cork.rotation.z = u * 9; }).then(() => { cork.visible = false; }); const map = paper(false, .5); map.position.copy(at(bx, by, .4)); G.scene.add(map); tween(1.1, (u) => { map.position.copy(at(bx, by, .4 + .55 * E.out(u))); map.scale.setScalar(.2 + .8 * E.back(u)); map.rotation.y = (1 - u) * 7; }); glad('joy', 3, ch); light(1, 1, 2); mist(F0, 3.2); await wait(1.0);
    shot({ x: .2, y: -3.6, h: 1.55, w: 9.8, pit: 7 }, { speed: 1.5 }); sfx('wave', { v: .5 }); all((c) => { c.want = 0; }); await wait(1.2); await say('b16'); fog.set(...F0); const M = $('map'); drawMap(M.firstElementChild.getContext('2d'), 1200, 936); names(M.firstElementChild.getContext('2d')); M.hidden = false; sfx('turn'); await say('b17'); M.hidden = true; drop(b); shot({ x: .2, y: -1.3, h: .35, w: 3.6, pit: 28 }); await flyTo(map, ch.x, ch.y, .62, { up: .3, sec: .5, s: .7 }); drop(map); ch.hold(mapHand(false));
  },
  // 17. ⑧ 줄 선 갈매기의 주문: 수 카드 두 장으로 저마다
  async cards() {
    music('fun'); ch.tag = null; if (!ch.held) ch.hold(mapHand(false)); if (!has('solo.cards') && !G.join) { sfx('gull'); await say('u1'); shot({ x: 3.2, y: 1.25, w: 5.6, pit: 34 }); lookAll({ x: 3.2, y: 1.7 }, [ch, gd]); if (hen) hen.want = 1.2; const a = arrive(P); await wait(1.2); await a; await say('u2'); shot({ x: gd.x - .1, y: gd.y - .3, h: .4, w: 3.4, pit: 30 }); await say('u3'); } else await arrive(P, true);
    await fade(true); ch.hold(null); setTimeout(() => fade(false), 60); await cards(P, ch, gd, hen);
  },
  // 18. ⑨ 몰려온 갈매기 떼: 셋이 힘을 합쳐 생선을 실음 → 고마워서 통나무를 치워 줌
  async flock() { music('fun'); ch.tag = null; if (!P.gulls) await arrive(P, true); await flock(P, ch, gd, hen); shot({ x: 3.2, y: 1.6, h: .5, w: 5.8, pit: 30 }); lookAll({ x: 3.4, y: 2.4 }, [ch, gd]); const c = carryLog(P); await wait(1.1); await say('u4'); await c; },
  // 19. 지도 반쪽과 숲길
  async end() {
    music('win'); ch.tag = null; await fade(true); put1(gd, 4.45, .55, -.8); put3([[3.80, .20, .6], [3.30, .02, .5], [4.35, -.10, -.3]]); put1(ch, 3.0, .60, .7); if (hen) Object.assign(hen, { x: 4.85, y: .15, want: -.7 }); ch.hold(mapHand(false)); look(gd, G.mid); shot({ x: 3.7, y: .20, w: 3.8, pit: 28, h: .35 }, { now: true }); await fade(false); await say('e1');
    const g = new Gull(G.W, G.scene, { x: 7, y: 2.6, s: .5 }); g.h = 2.2; g.fly = 1; G.actors.push(g); sfx('gull'); shot({ x: 3.5, y: .4, w: 4.6, pit: 28, h: .5 }); await tween(1.0, (u) => { const e = E.io(u); g.x = lerp(8.2, ch.x + .25, e); g.y = lerp(2.4, ch.y - .05, e); g.h = lerp(2.4, .62, e); g.face = -1.4; }); sfx('gull-steal'); shake(.8); puff(ch.x, ch.y, .7, 7, 1); stars(ch.x, ch.y, .8, 8); ch.hold(mapHand(true)); ch.feel('wow', 3, true); glad('wow', 3); ch.d.hit?.({ k: .6 }); const bit = paper(true, .36); bit.rotation.y = Math.PI; bit.position.set(0, -.12, .25); g.g.add(bit); bit.scale.setScalar(2); tween(2.4, (u) => { const e = E.in(u); g.x = ch.x + .25 - e * 7; g.y = ch.y + e * 6; g.h = .62 + u * 1.2 + e * 2.6; g.face = 2.6; }).then(() => { G.scene.remove(g.g); G.actors.splice(G.actors.indexOf(g), 1); }); await say('e2'); look(gd, ch); await say('e3'); look(ch, G.mid); lookAll(ch); await say('e4'); ch.hold(null);
    tag(ch, G.mid); tag(gd, ch, .8); await gather({ id: '숲길', text: '숲길로 걸어가요', say: 'h10', p: [4.0, 2.5], r: 1.05, size: 1.6, h: .7 }); ch.tag = gd.tag = null; if (hen) hen.want = null; const L = [...T(), ch, gd, ...(hen ? [hen] : [])]; L.forEach((m, i) => wait(i * .45).then(() => walk(m, 4.15, 4.9, { v: 1.4, direct: true }))); shot({ x: 3.9, y: 3.4, w: 5.6, pit: 34, h: .6 }, { speed: 1.4 }); await wait(1.9); await say('e5'); await fade(true); await endCard(); atMill(true); put1(gd, .15, -.55, .6); if (hen) Object.assign(hen, { x: .35, y: -1.1, face: .6, want: .6, go: null });
  },
  // 20. 자유 맷돌: 저마다 쓰면 차례로 튀어나옴
  async free() {
    music('board'); ch.tag = gd.tag = null; await atMill(true); put1(gd, .1, -.55, .8); shot({ x: MX - .7, y: MY - .75, w: 5.0, pit: 35 }, { now: true }); await fade(false); await freeMill();
  },
};
/** 자유 맷돌: 저마다 아무 낱말이나 씀. where = 물건이 떨어질 곳, card = 끝 카드에 보일 것 */
export async function freeMill(card, where = [MX - 1.6, MY - 1.7]) {
  await say('f4'); const stopT = treats(where); hands(true); let stop = false; const me = my(), halt = new AbortController();
    const mine = me < 0 ? null : (async () => { for (;;) { const pic = IDEA.filter((w) => !S.words[w]).sort(() => Math.random() - .5).slice(0, 3), r = await writeWord({ n: 3, pic, title: pic.length ? '이런 것도 나와요! 무엇이든 써 봐요' : '무엇이든 써 봐요', stop: '그만하기', halt: halt.signal }); if (r.stop) break; await drop1(r); } if (!halt.signal.aborted) { share('bye'); goal('다 놀았어요! 친구들을 기다려요'); } })();
    if (TV()) { $('tvStop').hidden = false; $('tvStop').onclick = () => { X.set(key('quit'), 1); }; } await until('free', () => has('quit') || done('bye')); halt.abort(); await mine; goal(null); $('tvStop').hidden = true; stopT(); hands(false); await fade(true); await endCard(card);
}
/** 자유 맷돌에서 그림으로 귀띔하는 낱말(아직 안 만든 것 가운데 셋) */
const IDEA = '닭 달 흙 오리 비버 바구니 조개 소라 게 바나나 포도 토마토 오이 우유 고구마 피자 무 버스 기차 토끼 개구리 거미 소 고래'.split(' ');

// ───────── 장면에 딸린 것들 ─────────
/** 모래 속에서 빗이 우수수 나와 그 고양이에게 */
function gush(x, y, c) { puff(x, y, .04, 6, 1, '#f3d6a6'); for (let i = 0; i < 6; i++) { const o = G.W.mesh('Comb' + 'ABC'[i % 3]), a = i * 1.05, tx = x + Math.cos(a) * .42, ty = y + Math.sin(a) * .3; o.scale.setScalar(.7); G.scene.add(o); tween(.42 + i * .03, (u) => { o.position.copy(at(lerp(x, tx, u), lerp(y, ty, u), .03 + Math.sin(u * Math.PI) * .7)); o.rotation.set(u * 5, i, u * 4); }).then(() => { sfx('tap', { v: .3, r: .9 + i * .06 }); return tween(.32, (u) => { o.position.lerpVectors(at(tx, ty, .03), at(c.x, c.y, .5), u); o.scale.setScalar(.7 * (1 - u * .8)); }); }).then(() => drop(o)); } }
let heavy = null; const soilAt = () => { const t = THING.흙[0](); G.scene.add(t); t.position.copy(at(...LAND, height(...LAND))); return t; };
/** 글자 돌: 맷돌이 뱉은 글자 */
export function letter(w) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256; g.fillStyle = '#d6c9e0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#b9a6c8'; g.lineWidth = 18; g.strokeRect(9, 9, 238, 238); g.fillStyle = '#49324a'; g.font = '168px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w || '?', 128, 138); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.MeshLambertMaterial({ color: '#b9a6c8' }), f = new THREE.MeshLambertMaterial({ map: t }), o = new THREE.Mesh(new THREE.BoxGeometry(.46, .46, .10), [s, s, s, s, f, f]); o.castShadow = true; const q = new THREE.Group(); o.position.y = .23; q.add(o); return q; }
/** 셋이 글자를 만들어 맷돌에 넣음. 맞을 때까지: 틀린 글자는 그 글자의 물건이나 글자 돌로 나오고, 어디가 다른지 하나씩 짚어 줌 → 나온 물건 */
async function craft(word, n, line, land = LAND) {
  for (let t = 0; ; t++) {
    const r = await build(word, n, t); millShot(); if (r.why === 'ok') { if (lead()) for (const s of kids()) X.set(`ink${word}${s}`, madeInk(word)); await grind(word); shot({ x: MX - .9, y: MY - .8, w: 4.3, pit: 36 }); const o = await make(word, { x: land[0], y: land[1], up: 1.1, turn: 2 }); lookAll({ x: land[0], y: land[1] }, [ch]); glad('joy', 2, ch); await say(line); return o; }
    sfx('shake'); await tween(.6, (u) => { P.mill.position.x = MX + Math.sin(u * 60) * .02; P.top.rotation.y = -u * 5; }); P.mill.position.x = MX; P.top.rotation.y = 0; const hint = { c: 'h32', v: 'h33', f: 'h34', swap: 'x13', less: BLOCK[word].hint }[r.why];
    if (r.w === '달') { await happen('moon', crew()); await say('x10', hint); } else if (THING[r.w] && !THING[r.w].fx) { const o = await make(r.w, { x: MX - 1.2, y: MY - 1.7 }); glad('joy', 2, ch); await say('x12', hint); drop(o); } else if (r.w === '흑') { glad('sad', 4, ch); await say('x11', hint); }
    else { const o = letter(r.w); await pop(o, MX - 1.25, MY - 1.75, { s: 1.15, up: 1.0, turn: 2 }); await wait(.5); sfx('repel', { v: .6 }); await say('f2', hint); puff(o.position.x, -o.position.z, .2, 6, .9); drop(o); }
  }
}
const stepsOf = (a, b) => Math.floor(b / 10) - Math.floor(a / 10) + b % 10 - a % 10;
/** '막다'라고 쓰면 구름이 몰려와 하늘을 막음 */
export async function cloudy(x, y) { const L = [0, 1, 2, 3, 4].map(() => { const o = G.W.mesh('Cloud'); G.scene.add(o); return o; }), put_ = (e) => L.forEach((o, i) => { o.position.copy(at(x + (i - 2) * .62 + (1 - e) * (i % 2 ? 6 : -6), y + .1 + (i % 2) * .45, .92 + (i % 3) * .2)); o.scale.setScalar(1.15 + (i % 2) * .3); }); sfx('cloud'); sfx('wave', { v: .4 }); light(.35, .7, .9); glad('wow', 2, ch); await tween(1.0, (u) => put_(E.out(u))); shake(.5); await wait(1.5); light(.72, 1, .8); await tween(.8, (u) => put_(1 - E.in(u))); for (const o of L) drop(o); }
/** TV: 받아쓰기 자물쇠(아이마다 하나) */
export function locks(n) { if (asPad() || (!TV() && live().length < 2)) return () => {}; const b = $('locks'); b.replaceChildren(...kids().map((s) => { const d = el('div', 'lock'); d.dataset.s = s; d.innerHTML = `<svg viewBox="0 0 64 80"><path class="bow" d="M17 38V24a15 15 0 0 1 30 0v14" fill="none" stroke="#8c779f" stroke-width="8" stroke-linecap="round"/><rect x="6" y="36" width="52" height="40" rx="10" fill="${SHAPE[s].c}" stroke="#fff" stroke-width="4"/></svg>${mark(s)}<span>${'<i></i>'.repeat(n)}</span>`; return d; })); b.hidden = false; let sig = ''; const off = each(() => { const q = kids().map((s) => fact('pin.' + s) || 0).join(); if (q === sig) return; sig = q; for (const d of b.children) { const v = fact('pin.' + d.dataset.s) || 0; [...d.querySelectorAll('i')].forEach((e, i) => e.classList.toggle('on', i < v)); d.classList.toggle('open', v >= n); } }); return () => { off(); b.hidden = true; }; }
export function mapHand(half) { const g = new THREE.Group(), p = paper(half, .46); p.rotation.x = -.35; p.position.y = .10; g.add(p); return g; }
/** 지도에 곳 이름 */
function names(g) { g.font = '40px Jua, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; for (const [t, x, y] of [['해변', .60, .805], ['숲', .243, .645], ['절벽', .61, .605], ['노을 지는 벽', .415, .365], ['제단', .51, .235]]) { g.lineWidth = 10; g.strokeStyle = '#fff6e0'; g.strokeText(t, x * 1200, y * 936); g.fillStyle = '#5a3624'; g.fillText(t, x * 1200, y * 936); } }

// ───────── 끝 카드 ─────────
const PIECE = ['#ef6f68', '#4fbdb6', '#a98ad0'];
/** TV: 세 아이가 쓴 글자 / 패드: 내가 쓴 글자. '맷돌로 더 놀기'를 누르면 모두 자유 맷돌로 */
export async function endCard({ title = '첫 번째 이야기 끝!', words = ['흙', '닭', '짧다', '없다', '넓다', '밝다', '굵다', '얇다', '바다가', '넓고', '하늘이', '맑다'], next = '다음 이야기: 곰이 나왔다', pic = 'next', alt = '숲에서 기다리는 커다란 그림자', piece = '숲에서 찾아요', go = 2 } = {}) {
  if (has('card')) { await until('card'); return; } const E0 = $('end'), me = my(); E0.replaceChildren(); sfx('win', { v: .7 }); hands(true); const h = el('h2', '', title), cols = el('div', 'cols'), n = el('div', 'card'), ps = el('div', 'pieces'), k = el('div', 'keys'), W = words;
  const group = (s) => { const a = el('div', 'card who'), ink = el('div', 'ink'); a.innerHTML = `<h3>${mark(s)} ${X.get('slot' + s)?.cat || ''}</h3>`; for (const w of W) { const t = X.get(`ink${w}${s}`); if (!t) continue; const c = inkCanvas(inkIn(t), 110); c.setAttribute('role', 'img'); c.setAttribute('aria-label', w); ink.append(c); } if (s === me) for (const w of Object.keys(S.words).filter((q) => !W.includes(q)).slice(-4)) { const c = inkCanvas(S.words[w], 110); c.setAttribute('aria-label', w); ink.append(c); } a.append(ink); return a; };
  const g = el('div', me >= 0 ? 'mine1' : 'all3'); g.append(...(me >= 0 ? [me] : kids()).map(group)); n.id = 'next'; n.append(el('h3', '', next)); const i = new Image(); i.src = `img/${pic}.webp`; i.alt = alt; n.append(i); cols.append(g, n); if (TV()) cols.classList.add('tvcols');
  ps.append(el('span', '', '왕관 조각')); for (let q = 0; q < PIECE.length; q++) { const s = el('span'); s.innerHTML = '<svg viewBox="0 0 48 40"><path d="M7 34 5 9l11 10 8-14 8 14L43 9l-2 25z" fill="#fff7e8" stroke="#8c779f" stroke-width="3" stroke-dasharray="5 4" stroke-linejoin="round"/></svg>'; ps.append(s); } ps.append(el('span', '', piece));
  const b = el('button', 'go', '맷돌로 더 놀기'); b.onclick = () => { sfx('tap'); X.set(key('more'), 1); }; if (go && (TV() || !asPad())) { const q = el('button', 'go', '다음 이야기 하기'); q.onclick = () => { sfx('go'); chapter(go); }; b.className = ''; k.append(q); } k.append(b); E0.append(h, cols, ps, k); E0.hidden = false; $('fade').classList.add('off'); music('win'); S.done = true; save(); await until('card', () => has('more')); E0.hidden = true; hands(false);
}
/** 저장된 장면부터 끝까지. 장면을 넘기는 것은 앞장이 표에 적음 */
export const play = () => run(SCENES, SC);
export async function run(SCENES, SC) {
  const t0 = G.t; for (let first = true; ; first = false) {
    S.step = X.get('at') ?? 0; const s = SCENES[S.step]; if (!s) break; await until('ready', () => !first || kids().every((q) => present(q) || !online(X.get('slot' + q).id)) && G.t - t0 > .5 || G.t - t0 > 9); /* 처음에는 불러오는 중인 패드를 잠깐 기다림. 도중에 들어온 패드는 이미 적혀 있어서 바로 지나감 */ G.scene_ = s[0]; if (lead()) G.onStep?.(S.step); if (G.W.sun.intensity < 2.3) light(1, 1, .3); resetSay(); resetSeg(); popN = X.keys(key(`pop.${my()}.`)).length; await SC[s[0]](); hands(false); await until('bye!', () => true); if (s[0] === 'free') { await wait(.3); if (lead()) again(); return; }
    await new Promise((ok) => { const off = each(() => { if ((X.get('at') ?? 0) !== S.step) { off(); ok(); } else if (lead()) X.set('at', S.step + 1); }); });
  }
}
/** 자유 맷돌을 한 번 더: 모두 다시 들어옴 */
let again = () => {}, chapter = () => {}; export const setAgain = (f, g) => { again = f; chapter = g; };
