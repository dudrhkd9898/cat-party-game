// 말 가루로 뗏목 고치기: 치즈가 가루를 마구 뿌려 물건 여섯이 이상해짐 → 저마다 두 개씩 맡아, 뜻이 반대인 낱말(겹받침)을 스스로 떠올려 혼자 씀
// 국어 1-2 '겹받침이 있는 낱말'. 다른 낱말을 쓰면 그 낱말대로 우스운 일이 벌어지고, 도움은 뜻 → 낱말 → 소리 내 보기 → 회색 글자
import * as THREE from 'three';
import { G, shot, shake, tween, wait, E } from './stage.js';
import { at } from './world.js';
import { PLACE, PARTS } from './set.js';
import { sfx } from './sound.js';
import { tip } from './talk.js';
import { L } from './lines.js';
import { inkOut, inkIn } from './store.js';
import { writeWord, inkCanvas, split } from './write.js';
import { stars, puff, squash, THING } from './mill.js';
import { slabs } from './count.js';
import { eased } from './ease.js';
import { spellPick } from './kit.js';
import { fxOf } from '../nb/juice.js';
import { my, X, key, fact, share, each, hands, solo, kids, SHAPE } from './co.js';
const [RX, RY] = PLACE.raft, lerp = (a, b, k) => a + (b - a) * k;
/** 자리마다 맡은 물건과, 물건마다 필요한 낱말 */
export const TURN = [['oar', 'leak'], ['sail', 'lamp'], ['rope', 'plank']], WORD = { oar: '짧다', leak: '없다', sail: '넓다', lamp: '밝다', rope: '굵다', plank: '얇다' };
/** 물건의 자리(뗏목 가운데에서 오른쪽, 뒤, 높이)와 가까이 볼 때의 너비 */
const WHERE = { oar: [.1, -.55, .25, 3.4], sail: [-.12, .05, .72, 2.5], lamp: [.64, .40, .25, 2.0], rope: [.2, -.1, .15, 2.5], plank: [.36, -.1, .2, 2.2], leak: [.02, -.16, .3, 2.2] }, spot = (n) => [RX + WHERE[n][0], RY + WHERE[n][1], WHERE[n][2]];
/** 다른 낱말을 썼을 때: [크기 바꾸기 | 장난 이름, 대사] */
const SIZE = { 크다: [1.7, 1.7, 1.7], 작다: [.3, .3, .3], 길다: [1.7, 1, 1], 짧다: [.45, 1, 1], 넓다: [1.7, 1, 1.4], 좁다: [.35, 1, 1], 굵다: [1, 1.9, 1.9], 얇다: [1, .3, 1] };
const PRANK = { 널다: 'j23', 박다: 'j24', 밟다: 'j25', 굽다: 'j26', 긁다: 'j27', 굶다: 'j28', 업다: 'j29', 엎다: 'j30', 있다: 'j31', 얕다: 'j32', 깊다: 'j32', 낮다: 'j33', 높다: 'j33', 밝다: 'j33', 없다: 'j33', 많다: 'j33', 적다: 'j33', 좋다: 'j33', 싫다: 'j33', 무겁다: 'j33' };
const lineFor = (n, t) => (PRANK[t] ? PRANK[t] : n === 'oar' && t === '작다' ? 'j20' : n === 'sail' && t === '크다' ? 'j22' : 'j21');

/** 물 새는 틈에서 물이 퐁퐁 */
export function leaking(P) { let t = 0; return each((dt) => { const v = P.raft.odd.leak; if (!(v > .05) || G.dark || G.rush || (t -= dt) > 0) return; t = .13; const p = new THREE.Vector3(...P.raft.leakAt).applyMatrix4(P.raft.g.matrixWorld); fxOf(G.scene).pop(p, 3, .5, { c: ['#6fc4e6', '#ffffff', '#8fd3ea'], k: .7, d: .8, s: .05, up: 4.6 * Math.min(1.3, v), g: 8 }); }); }
/** 맷돌 쪽에서 반짝이 가루가 날아옴 */
async function dust(n, c = '#ffe08a') { const [x, y, h] = spot(n), a = at(RX + 3.6, RY + 1.9, 1.5), b = at(x, y, h), p = new THREE.Vector3(); sfx('appear-up', { v: .6 }); let k = 0; await tween(.8, (u) => { p.lerpVectors(a, b, u); p.y += Math.sin(u * Math.PI) * .7; if (k++ % 2 === 0) fxOf(G.scene).pop(p, 3, .5, { c: [c, '#ffffff', '#ffd1e0'], k: .45, d: .7, s: .035, up: .6 }); }); stars(x, y, h, 12, c); }
/** 하나를 고침. s = 고친 아이(3 = 치즈) */
async function mend(P, ch, n, s) { const c = s < 3 ? SHAPE[s].c : '#ffb060'; await dust(n, c); const v0 = P.raft.odd[n] ?? 1; sfx({ oar: 'stretch', sail: 'appear-up', lamp: 'crown', rope: 'rope', plank: 'hammer-hit', leak: 'splash' }[n]); await tween(.7, (u) => P.raft.put(n, v0 * Math.max(-.07, 1 - E.back(u)))); P.raft.put(n, 0); const [x, y, h] = spot(n); stars(x, y, h, 12); sfx('get', { v: .6 }); (G.team[s] || ch).feel('joy', 2, true); }
/** 모든 물건을 이상한 만큼 v 로 */
export const oddAll = (P, v) => { for (const n of PARTS) P.raft.put(n, v); };

/** 다른 낱말의 장난(모든 기기에서 보임) */
async function prank(P, ch, n, t, s) {
  const R = P.raft, o = { oar: R.oar, sail: R.sail, lamp: R.lamp, plank: R.plank }[n] || R.g, [x, y, h] = spot(n), z = SIZE[t], c = G.team[s] || ch; await dust(n, '#d9c3f0'); ch.feel('wow', 3, true);
  if (z) { const a = o.scale.clone(), w = new THREE.Vector3(...z); sfx('stretch', { r: z[0] > 1 ? .9 : 1.25 }); await tween(.4, (u) => { const k = E.back(u); o.scale.set(a.x * lerp(1, w.x, k), a.y * lerp(1, w.y, k), a.z * lerp(1, w.z, k)); }); await wait(1.7); sfx('cloud', { v: .6 }); puff(x, y, h, 6, .9); o.scale.copy(a); return; }
  if (t === '널다') { const L = ['Pants', 'Skirt', 'Pants'].map((m, i) => { const q = G.W.mesh(m); q.scale.setScalar(.62); q.position.set(-.42 + i * .42, .66, .16); R.mast.add(q); return q; }); sfx('swish'); await tween(1.9, () => L.forEach((q, i) => { q.rotation.x = Math.sin(G.t * 5 + i) * .25; })); for (const q of L) R.mast.remove(q); puff(x, y, h, 6, .9); return; }
  if (t === '박다') { for (let i = 0; i < 4; i++) { sfx('hammer-hit', { r: .95 + i * .06 }); shake(.7); stars(x, y, h, 5); squash(R.g, 1, .05); await wait(.32); } return; }
  if (t === '밟다') { const x0 = ch.x, y0 = ch.y; sfx('jump'); await tween(.5, (u) => { ch.x = lerp(x0, x, u); ch.y = lerp(y0, y, u); ch.lift = Math.sin(u * Math.PI) * .9 + u * .2; }); sfx('land'); shake(1); const k = o.scale.y; o.scale.y = k * .35; puff(x, y, h, 8, 1.1); await wait(.9); o.scale.y = k; sfx('jump'); await tween(.5, (u) => { ch.x = lerp(x, x0, u); ch.y = lerp(y, y0, u); ch.lift = Math.sin(u * Math.PI) * .7 + (1 - u) * .2; }); ch.lift = 0; return; }
  if (t === '굽다') { sfx('cloud'); for (let i = 0; i < 6; i++) { puff(x + (Math.random() - .5) * .6, y, h + .1, 4, 1.1, i % 2 ? '#b98a63' : '#8a6a5a'); await wait(.3); } return; }
  if (t === '긁다') { await tween(1.8, () => { ch.x += Math.sin(G.t * 50) * .006; }); sfx('swish'); return; }
  if (t === '굶다') { ch.feel('sad', 3, true); for (const q of [0, 1]) { sfx('stretch', { r: .6 }); ch.d.hit?.({ k: .4, lines: false }); await wait(.8 - q * .2); } return; }
  if (t === '업다') { const x0 = ch.x, y0 = ch.y; sfx('jump'); await tween(.45, (u) => { ch.x = lerp(x0, c.x, u); ch.y = lerp(y0, c.y + .02, u); ch.lift = Math.sin(u * Math.PI) * .5 + u * .42; }); ch.want = c.want = 0; c.feel('fluster', 3, true); await tween(1.4, () => { ch.lift = .42 + Math.abs(Math.sin(G.t * 7)) * .03; }); sfx('jump'); await tween(.45, (u) => { ch.x = lerp(c.x, x0, u); ch.y = lerp(c.y, y0, u); ch.lift = Math.sin(u * Math.PI) * .4 + (1 - u) * .42; }); ch.lift = 0; return; }
  if (t === '엎다') { const p = R.g.position.y; sfx('drum'); shake(1.2); await tween(.6, (u) => { R.g.rotation.x = E.io(u) * Math.PI; R.g.position.y = p + Math.sin(u * Math.PI) * .7 + u * .12; }); sfx('splash'); puff(RX, RY, .2, 12, 1.5); await wait(.8); sfx('swish'); await tween(.6, (u) => { R.g.rotation.x = Math.PI + E.io(u) * Math.PI; R.g.position.y = p + Math.sin(u * Math.PI) * .7 + (1 - u) * .12; }); R.g.rotation.x = 0; R.g.position.y = p; sfx('land'); return; }
  if (t === '있다') { for (let i = 0; i < 12; i++) { fxOf(G.scene).pop(at(RX - .4, RY - .2, .2), 4, .5, { c: ['#8fd3ea', '#ffffff'], k: .7, d: .8, s: .04, up: 4, g: 7 }); if (i % 4 === 0) sfx('splash', { v: .5 }); await wait(.14); } return; }
  sfx('cloud', { v: .6 }); puff(x, y, h, 9, 1.2, '#e9dcef'); await wait(.8);
}
/** 쉬운 문제: 바르게 쓴 것을 고른 다음, 보고 기억해서 씀 */
export const SPELL = { 짧다: ['짤다', '짭다'], 없다: ['업다', '엄다'], 넓다: ['널다', '넙다'], 밝다: ['박다', '발다'], 굵다: ['굴다', '국다'], 얇다: ['얄다', '얍다'] };
/** 낱말 하나를 스스로 떠올려 씀 → 글씨, 그만두면 null */
async function powder(n, halt, easy = false) {
  const w = WORD[n], me = my(); if (easy && !await spellPick({ title: L['i' + w][1], lead: 'i' + w, word: w, wrong: SPELL[w], halt })) return null; const like = (t) => { const a = split(t[0] || ''), b = split(w[0]); return a && a[0] === b[0] && a[1] === b[1]; }; for (let k = X.keys(key(`gag.${me}.`)).length; ;) {
    const [x, y] = spot(n), q = shot({ x, y: y + .1, h: WHERE[n][2] * .7, w: WHERE[n][3], pit: 28 }), r = await writeWord({ targets: [w], title: L['i' + w][1], lead: 'i' + w, ask: '스스로 떠올려서 두 글자로 써요.', flash: easy, steps: [1, 2, 3].map((v) => 'i' + w + v), focus: 'ㄹㅂㄱㅅㅈ', wrong: (t) => 'i' + w + (like(t) ? 3 : 1), odd: (t) => t !== w && !!(SIZE[t] || PRANK[t] || THING[t]), halt }); if (r.stop) return null; if (!r.odd) return r.S;
    if (THING[r.odd]) { X.set(key(`pop.${me}.g${++k}`), { w: r.odd, s: me }); await tip('j33', 300); } else { X.set(key(`gag.${me}.${++k}`), { n, t: r.odd }); await tip(lineFor(n, r.odd), 200); } await wait(1.2); if (halt.aborted) return null;
  }
}
/** 저마다 두 개씩 고치기 */
export async function mendAll(P, ch, bonus) {
  const done_ = {}, seen = new Set(X.keys(key('gag.')).filter(() => G.join || G.rush)); let busy = Promise.resolve();
  const off = each(() => { for (const s of kids()) while ((done_[s] || 0) < (fact('fx.' + s) || 0)) { const i = done_[s] || 0; done_[s] = i + 1; if (G.rush) P.raft.put(TURN[s][i], 0); else mend(P, ch, TURN[s][i], s); } for (const k of X.keys(key('gag.'))) if (!seen.has(k)) { seen.add(k); const v = X.get(k), s = +k.split('.')[1]; busy = busy.then(() => prank(P, ch, v.n, v.t, s)).catch((e) => console.error(e)); } });
  const close = slabs('저마다 말 가루를 만드는 중', (s) => { const n = fact('fx.' + s) || 0; if (!n) return null; const A = TURN[s].slice(0, n).map((q) => X.get(`ink${WORD[q]}${s}`)).filter(Boolean).map((t) => inkCanvas(inkIn(t), 110)); A.done = n > 1; return A; });
  await solo({ id: 'fix', fill: bonus, run: async (halt) => { const me = my(); for (let i = fact('fx.' + me) || 0; i < 2; i++) { const n = TURN[me][i], ink = await eased('④ ' + WORD[n], halt, (e, h) => powder(n, h, e)); if (!ink) return null; X.set(`ink${WORD[n]}${me}`, inkOut(ink)); share('fx', i + 1); shot({ x: spot(n)[0], y: spot(n)[1] + .1, h: .4, w: WHERE[n][3] + .6, pit: 28 }); await wait(2.2); } return 1; } });
  hands(false); close(); await busy; await wait(.3); shot({ x: RX + .25, y: RY + .15, w: 4.3, pit: 34, h: .35 }); const rest = PARTS.filter((n) => P.raft.odd[n] > 0); if (rest.length && !G.rush) await Promise.all([tip('h19', 300), (async () => { for (const n of rest) await mend(P, ch, n, 3); })()]); off(); oddAll(P, 0);
}
