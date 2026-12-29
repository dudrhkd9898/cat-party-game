// 갈매기 먹이. ① 저마다 갈매기 세 마리의 주문을 혼자 해결: 수 카드 세 장 가운데 두 장으로 '~보다 많고 ~보다 적은' 몇십몇 만들기
// ② 몰려온 떼의 주문을 셋이 함께: 한 명은 주문을 듣고, 한 명은 10마리 상자, 한 명은 낱개를 실음. 상자가 모자라서 낱개를 열 마리 넘게 채워야 함
// 수학 1-2 '100까지의 수': 두 수의 크기 비교, 몇십몇을 여러 가지로 나타내기(74 = 10개씩 묶음 6개와 낱개 14개). 넘치면 갈매기가 재채기 → 비눗방울에 갇힌 친구 구하기
import { mono } from './ko.js';
import * as THREE from 'three';
import { G, shot, tween, wait, E, height, shake, walk } from './stage.js';
import { at } from './world.js';
import { PLACE } from './set.js';
import { Gull } from './actors.js';
import { sfx, voice } from './sound.js';
import { say, el, goal } from './talk.js';
import { L } from './lines.js';
import { note } from './store.js';
import { stars, puff } from './mill.js';
import { clay } from './look.js';
import './net.js';
import { desk, board, pic, speaker, idle, bad } from './desk.js';
import { eased, easeAll, isEasy } from './ease.js';
import { TV, asPad, my, has, fact, put, share, until, each, hands, solo, kids, live, duty, big, SHAPE, mark, call, cats } from './co.js';
const N = 9, HB = .245, LANE = 1.16, [PX, PY] = PLACE.perch, GX = (i) => PX - .12 + (i - 4) * .375;
/** 아이마다 수 카드 세 장과 주문들(앞의 둘은 꼭, 셋째는 먼저 끝낸 아이의 덤). [소리 이름, 이 수보다 많고, 이 수보다 적게] */
export const DECK = [{ c: [5, 6, 8], q: [['oa1', 60, 68], ['oa2', 80, 86], ['oa3', 56, 65]] }, { c: [6, 7, 9], q: [['ob1', 70, 79], ['ob2', 90, 97], ['ob3', 67, 76]] }, { c: [5, 7, 8], q: [['oc1', 70, 78], ['oc2', 80, 87], ['oc3', 75, 85]] }];
/** 카드 두 장으로 만들 수 있는 수 */
export const makes = (c) => c.flatMap((a) => c.filter((b) => b !== a).map((b) => a * 10 + b)).sort((a, b) => a - b);
/** 떼의 주문: [소리 이름, 모두 몇 마리, 상자가 몇 개뿐인지] */
export const HERD = [['of1', 74, 6], ['of2', 85, 7], ['of3', 92, 8]];
/** 갈매기들이 날아와 통나무에 앉음 */
export async function arrive(P, now = false) {
  P.gulls = []; const L0 = []; for (let i = 0; i < N; i++) { const g = new Gull(G.W, G.scene, { x: GX(i), y: PY, face: 0, s: .37 }); g.h = HB; g.i = i; P.gulls.push(g); G.actors.push(g); if (now) continue; const x0 = GX(i) + 5 + i * .3, y0 = 4.5; g.fly = 1; g.x = x0; g.y = y0; g.h = 4; g.face = -.8; L0.push((async () => { await wait(.25 + (i * 5 % N) * .17); if (i % 3 === 0) sfx('gull', { v: .6, r: .95 + i * .02 }); await tween(1.15, (u) => { const e = E.out(u); g.x = x0 + (GX(i) - x0) * e; g.y = y0 + (PY - y0) * e; g.h = 4 + (HB - 4) * E.io(u); g.face = -.8 * (1 - u); }); g.fly = 0; g.sq = .3; sfx('land', { v: .4 }); puff(g.x, g.y, HB, 2, .5); })()); } await Promise.all(L0);
}
const fishOf = (i) => G.W.mesh(['Fish0', 'Fish1', 'Fish2'][i % 3]);
/** 갈매기가 하나 받아먹음 */
const gulp = (g, k = .06) => { g.sq = .28; g.fat = Math.min(1.6, g.fat + k); g.nod = -.35; tween(.25, (u) => { g.nod = -.35 * (1 - u); }); };
/** 고양이가 상자 t 개와 생선 o 마리를 갈매기들에게 던짐 */
async function volley(from, L0, t, o, quiet) { const J = []; for (let i = 0; i < t + o; i++) { const g = L0[i % L0.length], b = i < t, f = b ? G.W.mesh('Crate') : fishOf(i); f.visible = false; G.scene.add(f); J.push(wait(i * .055).then(async () => { const c = from[i % from.length], a = at(c.x, c.y, .5), z = at(g.x + (Math.random() - .5) * .12, g.y - .1, g.h + .36); f.visible = true; if (i % 3 === 0) sfx('swish', { v: quiet ? .25 : .5 }); await tween(.42, (u) => { f.position.lerpVectors(a, z, u); f.position.y += Math.sin(u * Math.PI) * .6; f.rotation.set(u * 6, u * 3, u * 4); f.scale.setScalar(b ? .62 - .2 * u : 1 - .3 * u); }); G.scene.remove(f); gulp(g, b ? .13 : .03); if (i % 2 === 0) sfx('chew', { v: quiet ? .3 : .55, r: 1.05 + (i % 7) * .05 }); })); } await Promise.all(J); }
/** 도로 뱉음 */
async function spit(L0) { sfx('repel', { v: .6 }); await Promise.all(L0.map(async (g) => { g.sq = .4; const f0 = g.fat; tween(.4, (u) => { g.fat = f0 * (1 - u); }); for (let i = 0; i < 5; i++) { const f = fishOf(i); G.scene.add(f); const a = at(g.x, g.y - .1, g.h + .34), b = at(g.x + (Math.random() - .5) * 1.2, g.y - 1.0 - Math.random() * .4, .05); tween(.5 + i * .05, (u) => { f.position.lerpVectors(a, b, u); f.position.y += Math.sin(u * Math.PI) * .5; f.rotation.set(u * 9, 0, u * 5); f.scale.setScalar(.8); }).then(() => G.scene.remove(f)); } })); await wait(.7); }

// ───────── ① 갈매기의 주문 ─────────
export const __g = { on: null };
export async function cards(P, ch, gd, hen) {
  const B = P.gulls, mine = (s) => [0, 1, 2].map((i) => B[s * 3 + i]), me = my(); for (const s of kids()) Object.assign(G.team[s], { x: GX(1 + s * 3), y: LANE - .12, want: Math.PI, path: null, go: null }); Object.assign(ch, { x: 1.10, y: 1.05, want: 1.7 }); Object.assign(gd, { x: .62, y: .95, want: 1.6 }); if (hen) Object.assign(hen, { x: 1.36, y: .80, want: 1.9 });
  const wide = () => shot({ x: PX - .05, y: 1.45, w: 5.0, pit: 36, h: .3, min: 3.75 }), own = () => shot({ x: GX(1 + me * 3), y: 1.5, w: 2.5, pit: 24, h: .35 }); if (me >= 0) own(); else wide(); await say('u5'); if (has('solo.cards')) return;
  const seen = {}, busy = {}, tally = TV() ? el('div', 'tally') : null; let sig = ''; const BD = tally ? board('tally', tally) : null;
  /** 친구가 던진 것도 보임 */
  const off = each(() => { for (const s of kids()) { const v = fact('gv.' + s), n = fact('gd.' + s) || 0; if (!busy[s] && n < 3) B[s * 3 + n].hop = Math.abs(Math.sin(G.t * 5 + s)) * .09; /* 지금 주문하는 갈매기는 폴짝폴짝 */ if (v && seen[s] !== v.k) { seen[s] = v.k; const g = B[s * 3 + v.q]; busy[s] = (busy[s] || 0) + 1; g.hop = 0; if (!G.rush) (async () => { await volley([G.team[s]], [g], v.t, v.o, s !== me); if (v.r === 'ok') { stars(g.x, g.y, g.h + .5, 14, SHAPE[s].c); sfx('get', { v: s === me ? 1 : .5 }); tween(.6, (u) => { g.hop = Math.abs(Math.sin(u * Math.PI * 2)) * .12; }); G.team[s].feel('joy', 2, true); } else if (v.r === 'more') { await spit([g]); G.team[s].feel('fluster', 1.6, true); } else { sfx('cloud', { v: .5 }); tween(.7, (u) => { g.nod = Math.sin(u * Math.PI * 4) * .3; }).then(() => { g.nod = 0; g.fat = 0; }); G.team[s].feel('fluster', 1.6, true); } await wait(.8); busy[s]--; })(); else busy[s]--; } } if (tally) { const q = kids().map((s) => mark(s) + '<span>' + [0, 1, 2].map((i) => `<i class="${(fact('gd.' + s) || 0) > i ? 'on' : ''}${i > 1 ? ' plus' : ''}"></i>`).join('') + '</span>').join(''); if (q !== sig) { sig = q; tally.innerHTML = q; } } });
  const one = async (halt, q) => { const n = await eased('⑧ 갈매기 주문 ' + (q + 1), halt, (e, h) => order(DECK[me], q, h, e)); if (n == null) return false; share('gd', q + 1); await wait(1.2); return !halt.aborted; };
  await solo({ id: 'cards', run: async (halt) => { for (let q = Math.min(2, fact('gd.' + me) || 0); q < 2; q++) if (!await one(halt, q)) return null; return 1; }, fill: async (halt) => { await wait(1); if (halt.aborted) return; if ((fact('gd.' + me) || 0) < 3) await one(halt, 2); if (!halt.aborted) goal('다 줬어요! 친구들을 기다려요'); } });
  off(); BD?.shut(); hands(false); wide(); for (const g of B) g.hop = 0; const rest = B.filter((g, i) => (fact('gd.' + Math.floor(i / 3)) || 0) <= i % 3); if (rest.length) await volley([ch, gd], rest, 0, rest.length * 2); for (const g of B) g.fat = Math.max(g.fat, .5); sfx('fanfare', { v: .5 }); for (const c of [ch, ...cats()]) c.feel('joy', 2, true); await wait(.6);
}
const P_ = (n, a, b) => n + ('0136780'.includes(String(n).slice(-1)) ? a : b);
/** 패드: 주문 하나. 수 카드 두 장을 골라 던짐 → 맞힌 수(그만두면 null) */
function order(K, q, halt, easy = false) {
  return new Promise((ok) => {
    const [id, lo, hi] = K.q[q], me = my(), D = desk('cards', { half: true }), T = el('div', 'od'), Z = el('div', 'tens2'), H = el('div', 'hand'), I = el('div', 'load'), go = el('button', 'go', '던지기!'), S = [null, null]; let tries = 0, shut = false, busy = false; T.append(el('b', '', '섬지기'), el('p', '', L[id][1]), speaker(id)); D.d.prepend(T); D.d.append(Z, I, H, go); __g.on = { q, lo, hi, c: K.c }; const nag = idle(28, (k) => { if (k % 2) voice(id, true); else D.msg(`${lo + 1}부터 ${hi - 1}까지의 수를 떠올려 봐요.`); });
    const slots = ['10개씩 묶음', '낱개'].map((t, i) => { const d = el('button', 'sl'), b = el('b'); d.append(el('span', '', t), b); d.onclick = () => { if (S[i] == null || busy) return; sfx('swish', { v: .4 }); S[i] = null; paint(); }; Z.append(d); return b; }); Z.append(el('em', '', '마리'));
    const C = easy ? makes(K.c).map((n) => { const b = el('button', 'nc sm', String(n)); b.onclick = () => { if (busy) return; nag.go(); S[0] = Math.floor(n / 10); S[1] = n % 10; sfx('land', { v: .6 }); paint(); }; H.append(b); return b; }) : K.c.map((n) => { const b = el('button', 'nc', String(n)); b.onclick = () => { if (busy) return; nag.go(); const at_ = S.indexOf(n); if (at_ >= 0) { S[at_] = null; sfx('swish', { v: .4 }); } else { const i = S.indexOf(null); if (i < 0) { S[1] = n; } else S[i] = n; sfx('land', { v: .6 }); } paint(); }; H.append(b); return b; });
    const paint = () => { S.forEach((v, i) => { slots[i].textContent = v ?? ''; slots[i].parentNode.classList.toggle('full', v != null); }); if (easy) makes(K.c).forEach((n, i) => C[i].classList.toggle('used', S[0] * 10 + S[1] === n)); else K.c.forEach((n, i) => C[i].classList.toggle('used', S.includes(n))); I.replaceChildren(...Array.from({ length: S[0] || 0 }, () => pic('box')), ...Array.from({ length: S[1] || 0 }, () => pic('fish', '', 'f'))); go.disabled = S.includes(null); go.classList.toggle('hey', !S.includes(null)); };
    go.onclick = async () => {
      if (busy || S.includes(null)) return; nag.go(); busy = true; const [t, o] = S, n = t * 10 + o, r = n <= lo ? 'less' : n >= hi ? 'more' : 'ok'; note({ kind: '갈매기 주문', target: L[id][1], read: n, ok: r === 'ok', tries: ++tries }); share('gv', { k: `${q}.${tries}`, q, t, o, r }); go.disabled = true; if (r !== 'ok') D.msg('…', null, true);
      await wait((t + o) * .055 + .8); if (shut) return; if (r === 'ok') { D.msg(`딱 맞아요! ${P_(n, '은', '는')} ${lo}보다 크고 ${hi}보다 작아요.`); sfx('fanfare', { v: .35 }); await wait(1.7); end(n); return; }
      D.msg(tries > 3 ? `만들 수 있는 수는 ${makes(K.c).join(', ')}이에요. 하나씩 견주어 봐요.` : tries > 1 ? `${lo + 1}부터 ${hi - 1}까지의 수가 필요해요. ${P_(n, '은', '는')} 들어가지 않아요.` : n === lo ? `${lo}마리보다 많아야 해요. ${lo}마리는 모자라요!` : n === hi ? `${hi}마리보다 적어야 해요. ${hi}마리는 넘쳐요!` : r === 'less' ? `${P_(n, '은', '는')} ${lo}보다 작아요. 더 큰 수가 필요해요.` : `${P_(n, '은', '는')} ${hi}보다 커요. 더 작은 수가 필요해요.`); await wait(.8); S.fill(null); busy = false; paint();
    };
    const end = (v) => { if (shut) return; shut = true; nag.off(); D.shut(); __g.on = null; halt.removeEventListener('abort', stop); ok(v); }, stop = () => end(null); halt.addEventListener('abort', stop); if (halt.aborted) { stop(); return; } paint(); D.msg(easy ? '만들 수 있는 수를 모두 꺼내 놓았어요. 주문에 맞는 수를 골라요.' : '수 카드 두 장으로 주문에 맞는 수를 만들어요.', null, true); voice(id, true);
  });
}

// ───────── ② 몰려온 갈매기 떼 ─────────
const LAND = [[1.95, 2.45], [2.5, 2.75], [3.05, 2.5], [3.6, 2.85], [4.1, 2.5], [2.25, 3.15], [3.3, 3.2], [4.45, 2.95]];
export async function flock(P, ch, gd, hen) {
  const B = P.gulls, F = []; for (const s of kids()) Object.assign(G.team[s], { x: GX(2 + s * 2), y: LANE - .30, want: Math.PI, path: null, go: null }); Object.assign(ch, { x: 1.22, y: 1.15, want: 1.7 }); Object.assign(gd, { x: .74, y: .9, want: .9 }); if (hen) Object.assign(hen, { x: 1.4, y: .7, want: 1.9 }); for (const g of B) g.fat = Math.max(g.fat, .5);
  const wide = () => shot({ x: PX - .10, y: 1.75, w: 5.6, pit: 34, h: .35, min: 4.1 }); wide(); if (G.rush || G.join) LAND.forEach(([x, y]) => { const g = new Gull(G.W, G.scene, { x, y, face: 0, s: .35 }); F.push(g); G.actors.push(g); }); else { sfx('gull'); const J = LAND.map(async ([x, y], i) => { const g = new Gull(G.W, G.scene, { x: x + 4 + i * .4, y: y + 3, face: -.8, s: .35 }); F.push(g); G.actors.push(g); g.fly = 1; g.h = 4; const x0 = g.x, y0 = g.y; await wait(i * .22); if (i % 2 === 0) sfx('gull', { v: .6, r: .92 + i * .03 }); await tween(1.3, (u) => { const e = E.out(u); g.x = x0 + (x - x0) * e; g.y = y0 + (y - y0) * e; g.h = 4 + (height(x, y) - 4) * E.io(u); g.face = -.8 * (1 - u); }); g.fly = 0; g.sq = .3; sfx('land', { v: .4 }); puff(x, y, .02, 4, .7); }); for (const c of [ch, ...cats()]) c.feel('wow', 3, true); await Promise.all([say('u6'), ...J]); }
  await say('u7', 'u8'); let popped = false; const beg = each(() => { for (const g of F) if (g.beg) g.hop = Math.abs(Math.sin(G.t * 5 + g.x * 3)) * .10; });
  for (const [q, [id, want, cap0]] of HERD.entries()) {
    for (let t = 0; ; t++) {
      const K = `hd.${q}`, R = `hr.${q}.${t}`; for (const g of F) g.beg = true; if (!has(R)) { hands(true); if (TV()) shot({ x: PX - .10, y: 1.02, w: 5.9, pit: 36, h: .1 }); const cap = () => (isEasy('⑨ 갈매기 떼 ' + (q + 1)) ? Math.floor(want / 10) : cap0), ez = easeAll('⑨ 갈매기 떼 ' + (q + 1)); const BD = asPad() ? null : loadBoard(q, cap), D = my() >= 0 ? loader(q, t, id, want, cap) : null; if (BD && D) BD.hide(true); await until(R, () => { const g = fact(`${K}.go${t}`); return g ? { b: g[0], o: g[1] } : null; }); ez(); D?.off(); BD?.off(); hands(false); }
      const { b, o } = fact(R) || { b: cap0, o: want - cap0 * 10 }, n = b * 10 + o, r = n === want ? 'ok' : n < want ? 'less' : 'more'; note({ kind: '갈매기 떼', target: want, read: `상자 ${b}개와 낱개 ${o}마리`, ok: r === 'ok', tries: t + 1 }); wide(); if (!G.rush) await volley(cats().length ? cats() : [ch], F, b, o); for (const g of F) { g.beg = false; g.hop = 0; }
      if (r === 'ok') { sfx('get'); sfx('fanfare', { v: .6, d: .15 }); for (const g of F) { stars(g.x, g.y, g.h + .5, 5); tween(.7, (u) => { g.hop = Math.abs(Math.sin(u * Math.PI * 2)) * .14; }); } for (const c of [ch, ...cats()]) c.feel('joy', 2.4, true); await say(['y1', 'y2', 'y4'][q]); if (!popped) { popped = true; await bubble(q * 10 + t, F[2], 'v2'); } break; }
      if (r === 'less') { for (const g of F) g.fat = Math.max(0, g.fat - .25); sfx('gull', { v: .6, r: 1.15 }); await say('x1'); } else { await say('x2'); await spit(F); popped = true; await bubble(q * 10 + t, F[2], 'v1'); }
    }
    for (const g of F) g.fat = .15; if (q < HERD.length - 1) await say('u10');
  }
  beg(); for (const g of F) { g.fly = 1; const x0 = g.x, y0 = g.y, h0 = g.h; tween(2.2, (u) => { const e = E.in(u); g.x = x0 + e * 6; g.y = y0 + e * 5; g.h = h0 + e * 4 + Math.sin(G.t * 9 + x0) * .03; }).then(() => { G.scene.remove(g.g); const i = G.actors.indexOf(g); if (i >= 0) G.actors.splice(i, 1); }); } sfx('gull', { v: .6 }); await wait(.8);
}
/** 실은 것: 상자와, 열 칸씩 나뉜 낱개 상자 */
const frames = (o) => { const d = el('div', 'tens'); for (let k = 0; k < 3; k++) { const f = el('div', 'ten'); for (let i = 0; i < 10; i++) { const c = el('i'); if (k * 10 + i < o) c.append(pic('fish')); f.append(c); } d.append(f); } return d; };
const JOB = ['주문 듣기', '10마리 상자', '낱개'];
/** 모두 보는 판 */
function loadBoard(q, cap) {
  const K = `hd.${q}`, w0 = el('p', 'ask'), A = el('div', 'crates'), Z = el('div', 'fr'), B = board('herd', w0, A, Z); let sig = ''; const off = each(() => { const b = fact(K + '.b') || 0, o = fact(K + '.o') || 0, w = duty(q), s = [b, o, w, cap()].join(); if (s === sig) return; sig = s; w0.innerHTML = w[0] >= 0 ? `몇 마리인지는 ${mark(w[0])} 친구만 들었어요!` : ''; A.replaceChildren(...Array.from({ length: cap() }, (_, i) => pic('box', '', i < b ? '' : 'no')), el('span', '', `10마리 상자 ${cap()}개뿐!`)); Z.replaceChildren(frames(o)); });
  return { off() { off(); B.shut(); }, hide(v) { B.b.hidden = v; } };
}
/** 패드: 맡은 일(주문 듣기 / 상자 / 낱개) */
function loader(q, t, id, want, cap) {
  const D = desk('herd'), me = my(), K = `hd.${q}`, box = el('div', 'secs'); D.d.append(box); __g.herd = { q, t, want, get cap() { return cap(); } }; let sig = '', was = ''; const val = (k) => fact(`${K}.${k}`) || 0, nag = idle(26, (k) => { const w = duty(q); voice(w[0] === me ? (k % 2 ? id : 'h38') : t ? 'h37' : 'h36', true); });
  const go = el('button', 'go', '던지기!'); go.onclick = () => { nag.go(); if (!val('b') && !val('o')) { bad(go); D.msg('아직 생선을 하나도 싣지 않았어요.'); return; } sfx('go'); put(`${K}.go${t}`, [val('b'), val('o')]); };
  const add = (k, d, max) => { nag.go(); const v = Math.max(0, Math.min(max, val(k) + d)); if (v === val(k)) { sfx('cloud', { v: .4 }); if (d > 0 && k === 'b') D.msg('상자가 더 없어요! 모자란 만큼은 낱개로 채워요.'); return; } put(`${K}.${k}`, v); sfx(d > 0 ? 'land' : 'swish', { v: .5 }); navigator.vibrate?.(15); };
  const off = each(() => {
    const w = duty(q), z = w.map((s) => +(s === me)).join() + cap(); if (z !== sig) { sig = z; was = ''; box.replaceChildren(...[0, 1, 2].filter((k) => w[k] === me).map((k) => { const s = el('div', 'sec h' + k); s.append(el('h3', '', JOB[k])); if (!k) { const o = el('div', 'od'); o.append(el('b', '', '섬지기'), el('p', '', L[id][1]), speaker(id)); s.append(o, el('p', '', mono('친구들에게 말해 주고, 다 실으면 던져요.'))); if (!asPad()) s.append(el('div', 'mini')); s.append(go); } else if (k === 1) { const a = el('div', 'stock'); s.append(a, el('p', '', `상자는 ${cap()}개뿐이에요. 누르면 싣고, 한 번 더 누르면 내려요.`)); } else { const f = el('div', 'fr'), r = el('div', 'pm'), p = el('button', 'go', '한 마리 싣기'), m = el('button', '', '한 마리 내리기'); p.onclick = () => add('o', 1, 30); m.onclick = () => add('o', -1, 30); f.onclick = () => add('o', 1, 30); r.append(m, p); s.append(f, r); } return s; })); D.msg(w[0] === me ? '주문을 잘 듣고 친구들에게 말해 줘요.' : '몇 마리인지 친구에게 듣고 생선을 실어요.', w[0] === me && !t ? id : null, w[0] !== me || t > 0); if (t) D.msg(null, t > 1 ? 'h37' : 'h36'); }
    const v = `${val('b')}|${val('o')}`; if (v !== was) { was = v; const a = box.querySelector('.stock'), f = box.querySelector('.fr'), b = val('b'); a?.replaceChildren(...Array.from({ length: cap() }, (_, i) => { const c = el('button', i < b ? 'on' : ''); c.append(pic('box')); c.setAttribute('aria-label', '10마리 상자'); c.onclick = () => add('b', i < b ? -1 : 1, cap()); return c; })); f?.replaceChildren(frames(val('o'))); box.querySelector('.mini')?.replaceChildren(...Array.from({ length: b }, () => pic('box')), frames(val('o'))); /* TV 가 없으면 듣는 아이도 실은 것을 볼 수 있게 */ }
  });
  return { off() { off(); nag.off(); __g.herd = null; D.shut(); } };
}
/** 갈매기가 에취! → 고양이 하나가 비눗방울에 갇혀 떠오름 → 친구들이 톡톡 쳐서 구함 */
async function bubble(n, g, line) {
  const K = 'bub.' + n, { c: who } = await until(K + '.who', () => { const A = live(); return A.length ? { c: A[n % A.length] } : null; }), me = my(), c = G.team[who]; if (!c) return; if (has(K)) { await until(K); return; }
  await tween(.7, (u) => { g.nod = -.5 * u; g.sq = -.1 * Math.sin(u * 20) * u; }); g.nod = .5; g.sq = .5; sfx('repel', { r: .8 }); sfx('gull', { v: .6, r: .8 }); shake(1); puff(g.x, g.y - .4, g.h + .3, 14, 1.8, '#dff3f6'); tween(.5, (u) => { g.nod = .5 * (1 - u); });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.42, 28, 20), clay('prop', { opacity: .36, tint: '#bfe9f5' })); { const m = ball.geometry, k = new Float32Array(m.attributes.position.count * 4).fill(1); m.setAttribute('color', new THREE.BufferAttribute(k, 4)); } ball.renderOrder = 6; G.scene.add(ball); const x0 = c.x, y0 = c.y, x1 = PX - .1, y1 = .62; c.path = c.go = c.want = null; c.feel('wow', 9, true); let up = 1; const float = each(() => { ball.position.copy(at(c.x, c.y, height(c.x, c.y) + c.lift + .27)); ball.scale.setScalar(up * (1 + Math.sin(G.t * 5) * .03)); if (up === 1) { c.lift = c.lift0 + Math.sin(G.t * 1.8) * .06; c.face = Math.sin(G.t * .9) * .8; } });
  c.lift0 = 0; c.clip = ['Jump_Loop']; await tween(1.0, (u) => { const e = E.out(u); c.x = x0 + (x1 - x0) * e; c.y = y0 + (y1 - y0) * e; c.lift0 = .75 * E.back(u); }); c.lift0 = .75; shot({ x: x1, y: y1 + .3, h: .55, w: 3.6, pit: 26 }); cats().filter((q) => q !== c && !G.away(q.slot)).forEach((q, i) => walk(q, x1 + [-.80, .80][i % 2], y1 + .12, { v: 2, direct: true, face: [1.5, -1.5][i % 2] })); await say(line, 'v3');
  hands(true); const own = me === who, press = () => { const v = (fact(`${K}.${me}`) || 0) + 1; share(K, v); sfx('bell-score' + Math.min(8, v), { v: .6, own: true }); navigator.vibrate?.(25); }, hit = {}, need = (A) => (A.length ? A.length * 3 : 5); let shut = null; if (me >= 0) shut = own && live().length > 1 ? big('도와줘!', () => { sfx('jump', { own: true }); c.d.hit?.({ k: .4, lines: false }); call(); }) : big('톡!', press);
  const o3 = each(() => { for (const x of kids()) { const v = fact(`${K}.${x}`) || 0; if (v > (hit[x] || 0)) { hit[x] = v; tween(.25, (u) => { ball.scale.setScalar(1 - Math.sin(u * Math.PI) * .18); }); if (x !== me) sfx('bell-score' + Math.min(8, v), { v: .4 }); stars(c.x + .2 * (x - 1), c.y - .3, c.lift + .5, 4, SHAPE[x].c); } } });
  let wait0 = null; await until(K, () => { const A = live().filter((x) => x !== who), t = [0, 1, 2].filter((x) => x !== who || !A.length).reduce((a, x) => a + (fact(`${K}.${x}`) || 0), 0); wait0 ??= G.t; return t >= need(A) || (!A.length && G.t - wait0 > 12); }); o3(); shut?.(); hands(false);
  up = 1.25; sfx('appear-up'); stars(c.x, c.y, c.lift + .4, 18, '#dff6ff'); puff(c.x, c.y, c.lift + .3, 10, 1.4, '#e8fbff'); float(); G.scene.remove(ball); const h0 = c.lift; await tween(.4, (u) => { c.lift = h0 * (1 - u * u); }); c.lift = 0; c.clip = null; sfx('land'); puff(c.x, c.y, 0, 6, .8); for (const x of cats()) x.feel('joy', 2, true); if (line === 'v1') await say('v4'); else await wait(.5);
}

/** 고마워서 통나무를 들어 치워 줌 */
export async function carryLog(P) { const B = P.gulls, o = P.perch, x0 = o.position.x, z0 = o.position.z; sfx('gull', { v: .7 }); for (const g of B) g.fly = 1; await tween(.7, (u) => { B.forEach((g, i) => { g.h = HB + .22 * E.out(u) + Math.sin(G.t * 9 + i) * .02; }); }); sfx('stretch', { v: .6 }); shake(.6); P.perchWall.off = true; const off = B.map((g) => [g.x - PX, g.h]); await tween(3.0, (u) => { const e = E.in(u) * 6.5, k = E.io(Math.min(1, u * 1.6)); o.position.set(x0 + e * .75, k * 1.0 + e * .55, z0 - e * .25); o.rotation.z = Math.sin(G.t * 5) * .03; B.forEach((g, i) => { g.x = PX + off[i][0] + e * .75; g.y = PY + e * .25; g.h = off[i][1] + k * 1.0 + e * .55 + Math.sin(G.t * 9 + i) * .02; }); }); o.visible = false; for (const g of B) { g.g.visible = false; G.actors.splice(G.actors.indexOf(g), 1); } }
