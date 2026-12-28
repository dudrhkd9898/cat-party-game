// 줄 선 갈매기 아홉 마리: 몇째 갈매기에게 몇 마리를 줄지
import * as THREE from 'three';
import { G, shot, tween, wait, E, height, tapSpot, screen, route, shake } from './stage.js';
import { at } from './world.js';
import { PLACE } from './set.js';
import { Gull } from './actors.js';
import { sfx, voice, hush } from './sound.js';
import { tip, tipOff, el } from './talk.js';
import { L } from './lines.js';
import { note } from './store.js';
import { stars, puff } from './mill.js';
import { progress } from './guide.js';
const $ = (i) => document.getElementById(i), N = 9, HB = .245, LANE = 1.24, [PX, PY] = PLACE.perch, GX = (i) => PX - .12 + (i - 4) * .375;
export const ORDERS = [{ id: 'o1', side: '왼', n: 3, k: 7 }, { id: 'o2', side: '오른', n: 2, k: 4 }, { id: 'o3', side: '왼', n: 3, k: 1, all: true }, { id: 'o4', side: '오른', n: 6, k: 6 }, { id: 'o5', side: '왼', n: 9, k: 0 }];
const seat = (o, n) => (o.side === '왼' ? n - 1 : N - n);
/** 갈매기들이 날아와 통나무에 앉음 */
export async function arrive(P, now = false) {
  P.gulls = []; const L0 = []; for (let i = 0; i < N; i++) { const g = new Gull(G.W, G.scene, { x: GX(i), y: PY, face: 0, s: .37 }); g.h = HB; g.i = i; P.gulls.push(g); G.actors.push(g); if (now) continue; const x0 = GX(i) + 5 + i * .3, y0 = 4.5; g.fly = 1; g.x = x0; g.y = y0; g.h = 4; g.face = -.8; L0.push((async () => { await wait(.25 + (i * 5 % N) * .17); if (i % 3 === 0) sfx('gull', { v: .6, r: .95 + i * .02 }); await tween(1.15, (u) => { const e = E.out(u); g.x = x0 + (GX(i) - x0) * e; g.y = y0 + (PY - y0) * e; g.h = 4 + (HB - 4) * E.io(u); g.face = -.8 * (1 - u); }); g.fly = 0; g.sq = .3; sfx('land', { v: .4 }); puff(g.x, g.y, HB, 2, .5); })()); } await Promise.all(L0);
}
const fishOf = (i) => G.W.mesh(['Fish0', 'Fish1', 'Fish2'][i % 3]);
export async function feed(P, me, ch, gd, from = 0) {
  const B = P.gulls, line = B.map((_, i) => i); let order = null, gave = Array(N).fill(0), fly = 0, lock = true, bones = [], cur = -1, over = null; const by = (s) => B[line[s]];      // line[자리] = 갈매기 번호
  const pail = P.pail = G.W.mesh('Pail'); pail.position.copy(at(PX, .82, 0)); pail.scale.setScalar(1.1); for (let i = 0; i < 6; i++) { const f = fishOf(i); f.scale.setScalar(.8); f.position.set(Math.sin(i * 1.1) * .06, .15 + i * .012, Math.cos(i * 1.1) * .06); f.rotation.set(.4 * Math.sin(i), i, 1.0); pail.add(f); } G.scene.add(pail); const wall = { x: PX, y: .82, r: .15 }; G.blocks.push(wall);
  G.me = me; ch.tag = null; gd.tag = null; me.x = PX - .5; me.y = LANE; me.want = Math.PI; ch.x = 1.22; ch.y = 1.42; gd.x = .74; gd.y = 1.0; ch.want = 1.7; gd.want = .75; const cam = () => shot({ x: PX - .05, y: 1.42, w: 5.05, pit: 38, h: .22, min: 3.75 }); cam();
  const box = $('feed'), bub = $('order'), bThrow = $('bThrow'), bDone = $('bDone'); box.hidden = false;
  // 앞에 선 갈매기 표시
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.085, .15, 20).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffc53d' })); G.scene.add(arrow); const tick = () => { const s = Math.round((me.x - GX(0)) / .375), ok = !lock && s >= 0 && s < N && Math.abs(me.x - GX(s)) < .2 && me.y > .85 && me.y < 1.62; cur = ok ? s : -1; arrow.visible = ok; if (ok) { const g = by(s); arrow.position.copy(at(g.x, g.y, g.h + .52 + g.fat * .05 + Math.sin(G.t * 7) * .02)); arrow.rotation.y = G.t * 3; if (!me.path && G.dt && Math.hypot(me.x - (me.ax ?? 9), me.y - (me.ay ?? 9)) < .001) me.turn(Math.PI, G.dt, 10); } me.ax = me.x; me.ay = me.y; bThrow.classList.toggle('off', !ok); }; G.every.push(tick);
  tapSpot.f = (sx, sy) => { if (!G.on) return false; let b = null, bd = 70; for (let s = 0; s < N; s++) { const g = by(s), [x, y] = screen(g.x, g.y, g.h + .2), d = Math.hypot(sx - x, (sy - y) * .7); if (d < bd) { bd = d; b = s; } } if (b == null) return false; me.path = route(me, GX(b), LANE); if (!me.path.length) me.path = [[GX(b), LANE]]; else me.path[me.path.length - 1] = [GX(b), LANE]; return true; };
  const key = (e) => { if (e.repeat || lock) return; if (e.code === 'Space') { e.preventDefault(); toss(); } else if (e.code === 'Enter') { e.preventDefault(); done(); } }; addEventListener('keydown', key);
  async function toss() {
    if (lock || cur < 0) { if (!lock) { sfx('tap', { v: .3 }); } return; } progress(); const s = cur, g = by(s), f = fishOf(gave[s] + s); gave[s]++; fly++; G.scene.add(f); f.position.copy(at(me.x, me.y, .45)); const a = f.position.clone(), b = at(g.x, g.y - .12, g.h + .34); sfx('swish', { v: .5 }); me.d.hit?.({ k: .18, lines: false }); await tween(.34, (u) => { f.position.lerpVectors(a, b, u); f.position.y += Math.sin(u * Math.PI) * .34; f.rotation.set(u * 7, 0, u * 5); f.scale.setScalar(.95 - .35 * u); }); G.scene.remove(f); fly--; g.sq = .28; g.fat = Math.min(1.5, g.fat + .13); sfx('chew', { v: .55, r: 1.1 + Math.min(.5, gave[s] * .04) }); g.nod = -.35; tween(.25, (u) => { g.nod = -.35 * (1 - u); }); if (G.taught === 1 && gave[s] >= 4) { G.taught = 2; tip('h12'); }
  }
  bThrow.onclick = toss; bDone.onclick = done;
  function bone(s) { for (const o of bones) G.scene.remove(o); bones = []; const n = gave[s]; for (let i = 0; i < n; i++) { const o = G.W.mesh('Bone'), x = GX(s) + (i % 5 - 2) * .10, y = LANE - .30 - Math.floor(i / 5) * .16; o.scale.setScalar(.01); o.rotation.y = Math.PI / 2; G.scene.add(o); bones.push(o); const a = at(GX(s), PY - .1, HB + .3), b = at(x, y, .02); tween(.3 + i * .09, (u) => { o.position.lerpVectors(a, b, u); o.position.y += Math.sin(u * Math.PI) * .3; o.scale.setScalar(.95 * u); }).then(() => sfx('tap', { v: .4, r: .8 + i * .06 })); } }
  const sweep = () => { for (const o of bones) G.scene.remove(o); bones = []; };
  /** 잘못 준 생선을 도로 뱉음 */
  async function spit(L) { sfx('repel', { v: .6 }); await Promise.all(L.map(async (s) => { const g = by(s), n = gave[s]; gave[s] = 0; g.sq = .4; tween(.4, (u) => { g.fat = Math.max(0, g.fat * (1 - u)); }); for (let i = 0; i < Math.min(n, 9); i++) { const f = fishOf(i + s); G.scene.add(f); const a = at(g.x, g.y - .1, g.h + .34), b = at(pail.position.x, -pail.position.z, .2); tween(.45 + i * .06, (u) => { f.position.lerpVectors(a, b, u); f.position.y += Math.sin(u * Math.PI) * .5; f.rotation.set(u * 9, 0, u * 5); f.scale.setScalar(.7); }).then(() => G.scene.remove(f)); } })); await wait(.75); }
  /** 그쪽부터 하나씩 짚으며 첫째, 둘째, … */
  async function point(o) { const T = $('nth'); T.hidden = false; for (let n = 1; n <= o.n; n++) { const s = seat(o, n), g = by(s); T.textContent = L['t' + n][1]; T.dataset.s = s; G.nth = g; sfx('bell-score' + Math.min(8, n), { v: .45 }); tween(.3, (u) => { g.hop = Math.sin(u * Math.PI) * .12; }); voice('t' + n); await wait(.62); } await wait(.5); T.hidden = true; G.nth = null; }
  async function done() {
    if (lock || fly) return; progress(); const o = order, T = o.all ? Array.from({ length: o.n }, (_, i) => seat(o, i + 1)) : [seat(o, o.n)], fed = gave.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), wrongG = fed.filter((s) => !T.includes(s)), right = T.every((s) => gave[s] === o.k) && !wrongG.length; if (!fed.length && o.k > 0) { tip('x8'); return; }
    lock = true; G.on = false; me.path = null; note({ kind: '갈매기', target: L[o.id][1], gave: gave.join(''), ok: right, tries: ++o.tries }); hush(); tipOff();
    if (right) { sfx('get'); sfx('fanfare', { v: .5, d: .15 }); sweep(); for (const s of T) stars(GX(s), PY, HB + .5, 10); ch.feel('joy', 2, true); me.feel('joy', 2, true); B.forEach((g, i) => tween(.5 + i * .03, (u) => { g.hop = Math.abs(Math.sin(u * Math.PI * 2)) * .10; })); await tip(o.id === 'o5' ? 'y5' : ['y1', 'y2', 'y3', 'y4'][ORDERS.indexOf(o) % 4], 250); tipOff(); over(); return; }
    ch.feel('fluster', 1.6); sfx('cloud', { v: .5 });
    if (o.k === 0) { await tip('x7', 200); await spit(fed); } else if (wrongG.length) { const third = o.id === 'o1' && T.length === 1 && gave[0] && gave[1] && gave[2], only = o.all && fed.length === 1 && fed[0] === seat(o, o.n); await tip(only ? 'x5' : third ? 'x6' : o.side === '왼' ? 'x1' : 'x2', 200); await spit(wrongG); await point(o); }
    else if (o.all && T.some((s) => !gave[s])) { await tip('x5', 200); await point(o); }
    else { const s = T.find((q) => gave[q] !== o.k); if (gave[s] < o.k) { bone(s); await tip('x3', 300); } else { bone(s); await tip('x4', 200); await spit([s]); sweep(); } }
    tipOff(); lock = false; G.on = true;
  }
  for (let q = from; q < ORDERS.length; q++) {
    order = ORDERS[q]; order.tries = 0; gave = Array(N).fill(0); $('orderText').textContent = L[order.id][1]; $('orderNo').replaceChildren(...ORDERS.map((_, i) => el('i', i < q ? 'ok' : i === q ? 'on' : ''))); bub.hidden = false; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); gd.talk = 1; const v = voice(order.id); bub.onclick = () => voice(order.id); await wait(.5); lock = false; G.on = true; if (q === 0 && !G.taught) { G.taught = 1; v.then(() => wait(.6)).then(() => { if (!lock && order === ORDERS[0] && !gave.some(Boolean)) tip('h11'); }); } if (order.k === 0) by(8).beg = true;
    await new Promise((ok) => { over = ok; }); lock = true; G.on = false; for (const g of B) g.beg = false; G.onOrder?.(q + 1);
    if (q < ORDERS.length - 1) { bub.hidden = true; sweep(); await shuffle(q); }
  }
  // 자리 바꾸기: 자리가 바뀌면 몇째도 바뀜
  async function shuffle(q) { const swaps = [[2, 7], [1, 5], [0, 4], [3, 8]][q] || [2, 6], more = [[4, 8], [3, 6], [2, 7], [1, 5]][q]; for (const [a, b] of [swaps, more]) { const A = by(a), D = by(b); [line[a], line[b]] = [line[b], line[a]]; sfx('gull', { v: .35, r: 1.1 }); sfx('swish'); A.fly = D.fly = 1; const xa = A.x, xb = D.x; await tween(.62, (u) => { const e = E.io(u); A.x = xa + (GX(b) - xa) * e; D.x = xb + (GX(a) - xb) * e; A.h = HB + Math.sin(u * Math.PI) * .85; D.h = HB + Math.sin(u * Math.PI) * .45; A.face = Math.sin(u * Math.PI) * 1.3; D.face = -Math.sin(u * Math.PI) * 1.3; }); A.fly = D.fly = 0; A.sq = D.sq = .25; sfx('land', { v: .4 }); } tween(.8, (u) => { for (const g of B) g.fat *= 1 - u * .12; }); }
  removeEventListener('keydown', key); tapSpot.f = null; box.hidden = true; bub.hidden = true; G.every.splice(G.every.indexOf(tick), 1); G.scene.remove(arrow, pail); G.blocks.splice(G.blocks.indexOf(wall), 1); sweep();
}
/** 고마워서 통나무를 들어 치워 줌 */
export async function carryLog(P) { const B = P.gulls, o = P.perch, x0 = o.position.x, z0 = o.position.z; sfx('gull', { v: .7 }); for (const g of B) g.fly = 1; await tween(.7, (u) => { B.forEach((g, i) => { g.h = HB + .22 * E.out(u) + Math.sin(G.t * 9 + i) * .02; }); }); sfx('stretch', { v: .6 }); shake(.6); P.perchWall.off = true; const off = B.map((g) => [g.x - PX, g.h]); await tween(3.0, (u) => { const e = E.in(u) * 6.5, k = E.io(Math.min(1, u * 1.6)); o.position.set(x0 + e * .75, k * 1.0 + e * .55, z0 - e * .25); o.rotation.z = Math.sin(G.t * 5) * .03; B.forEach((g, i) => { g.x = PX + off[i][0] + e * .75; g.y = PY + e * .25; g.h = off[i][1] + k * 1.0 + e * .55 + Math.sin(G.t * 9 + i) * .02; }); }); o.visible = false; for (const g of B) { g.g.visible = false; G.actors.splice(G.actors.indexOf(g), 1); } }
