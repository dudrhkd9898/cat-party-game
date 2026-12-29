// 게임의 동작 이름(cat-moves.glb 의 이름) → 반반 고양이의 자세 P. 자세는 캐릭터 채팅의 motions.js(사용자가 보고 고른 움직임)에서 옮김(2026-12-24).
// 앉기·밀기·버둥거리기는 그 파일에 없어서 같은 방식으로 새로 적음.
import { V, Q, eul, DT, S, lerp, clamp, ease, arm, armC, idle } from './engine.js';

/** 걷기·달리기: 간 거리로 박자를 셈(발이 미끄러지지 않게). 너무 빠르면 다리가 부르르 떨리지 않게 박자에 위 한도 */
export function gait(c, v, run) {
  const m = run ? .95 : .62, P = idle(c.world.T); c.phase += Math.min(v / (.215 * m), 21) * DT; const sw = Math.sin(c.phase), cw = Math.cos(c.phase), w = S.waddle, k = clamp(v / (run ? 2 : .8), 0, 1);
  P.legL = eul(-sw * m * k, 0, 0); P.legR = eul(sw * m * k, 0, 0); const roll = cw * (run ? .12 : .2) * w * k, ln = (run ? .38 : .08) * k;
  P.pelvis = eul(ln, -sw * .16 * k, roll); P.chest = eul(ln * 1.15, sw * .24 * k, roll * 1.15); P.head = eul(ln * .25, 0, roll * .4); P.off.y = Math.abs(sw) * (run ? .05 : .02) * k;
  for (const [s, a] of [[1, -sw], [-1, sw]]) { const g = (run ? -.3 + a * .3 : a * .26) * k, e = g + (run ? .85 : .5), o = (run ? .16 : .04) * k; armC(P, s, [.36 + o, -Math.cos(g), Math.sin(g) + .02], [.24 + o, -Math.cos(e), Math.sin(e)]); }
  for (const [n, y] of [['t1', .3], ['t2', .5], ['t3', .7]]) P[n] = eul(run ? -.15 : .15, Math.sin(c.phase - y) * .35 * k, 0);
  return P;
}
export function crouch(k) { const P = idle(0); P.pelvis = eul(.28 * k, 0, 0); P.chest = eul(.42 * k, 0, 0); P.head = eul(-.05 * k, 0, 0); for (const s of [1, -1]) arm(P, s, [.42, -1 + .55 * k, -.95 * k], [.35, -1 + .25 * k, -.55 * k]); return P; }
export function flying(u, side = 1) { const P = idle(0), k = Math.sin(clamp(u, 0, 1) * Math.PI); P.ground = false; P.legL = eul(-side * .95 * k, 0, .12); P.legR = eul(side * .95 * k, 0, -.12); P.pelvis = eul(lerp(.12, -.1, u), side * .12 * k, 0); P.chest = eul(lerp(.1, -.05, u), -side * .15 * k, 0); P.head = eul(-.08, 0, 0); for (const s of [1, -1]) arm(P, s, [.85, .15 + .5 * k, .25], [.6, .5 + .5 * k, .3]); return P; }
/** 냥펀치 한 순간: k -1 당김 ~ 1 뻗음, l 몸을 숙인 정도 */
function jab(k, l) { const P = idle(0); P.pelvis = eul(l, -.35 * k, 0); P.chest = eul(l * 1.2, .55 * k, 0); P.head = eul(l * .15, .1 * k, 0); P.legL = eul(-.7 * Math.abs(k), 0, 0); P.legR = eul(.75 * Math.abs(k), 0, 0); arm(P, -1, k > 0 ? [.12, .1, 1] : [.75, -.1, -.8], k > 0 ? [-.1, .15, 1] : [.75, .45, .25]); arm(P, 1, k > 0 ? [.75, -.35, -.6] : [.3, -.2, .8], k > 0 ? [.8, -.55, 0] : [0, .3, .8]); return P; }
function punch(t) { const u = (t % .6) / .6; return u < .16 ? jab(-.8 * ease(u / .1), -.12) : u < .6 ? jab(ease((u - .16) / .14), .62) : jab(1 - ease((u - .6) / .4), .5 * (1 - ease((u - .6) / .4))); }
/** 만세: 두 팔을 k 만큼 위로 */
export function raise(P, k) { if (k <= 0) return P; const A = {}; for (const s of [1, -1]) arm(A, s, [.3, 1, .18], [.12, 1, .3]); for (const n of ['uaL', 'uaR', 'faL', 'faR']) P[n].slerp(A[n], Math.min(1, k)); return P; }
function win(c) {
  const T = c.world.T + c.i * .13, n = Math.floor(T / .52), t = T - n * .52, sd = n % 2 ? 1 : -1; let P;
  if (t < .12) { P = crouch(.35 * t / .12); c.sqT = .86; } else if (t < .46) { const u = (t - .12) / .34; P = flying(u, sd); P.off.y = 1.28 * u * (1 - u); P.pelvis.multiply(eul(0, sd * .18, 0)); c.sqT = 1.08; } else { P = crouch(.4 * (1 - (t - .46) / .06)); c.sqT = .9; }
  P.head = eul(-.14, 0, sd * .13); return raise(P, 1);
}
/** 매달려 버둥거리거나(말판) 물에 빠져 허우적(뗏목) */
function dangle(c, t) { const P = idle(0), a = Math.sin(t * 3.4), b = Math.sin(t * 3.4 + 1.9); P.ground = false; P.pelvis = eul(-.04 + .06 * a, .1 * b, .1 * a); P.chest = eul(-.08, .12 * a, .06 * a); P.head = eul(-.28, .12 * b, -.06 * a); P.legL = eul(-.35 + .55 * a, 0, .14); P.legR = eul(-.35 - .55 * a, 0, -.14); arm(P, 1, [.3, 1, .4 + .12 * a], [.1, 1, .45]); arm(P, -1, [.3, 1, .4 - .12 * a], [.1, 1, .45]); return P; }
/** 발판 끝에 매달림(말판, 2026-12-25). h = {legs 다리가 앞으로 나온 각 [왼, 오른], nod 고개 숙임, look 고개 돌림, free 빠진 손(1 왼 · -1 오른 · 0 없음), pull 끌어올리는 힘 0~1}. 붙잡은 손은 doll.js 의 hold() 가 발판 끝에 붙임 */
function hang(c, h) {
  const P = idle(0), T = c.world.T; P.ground = false; P.pelvis = eul(-.05, 0, 0); P.chest = eul(-.08 - .1 * h.pull, 0, 0); P.head = eul(-.12 + h.nod, h.look, 0); P.legL = eul(-h.legs[0], 0, .12); P.legR = eul(-h.legs[1], 0, -.12);
  for (const s of [1, -1]) if (h.free === s) arm(P, s, [.95, .35, .35], [.7, .9, .4]); else arm(P, s, [.22, 1, .3], [.05, 1, .3]);
  P.t1 = eul(.25, Math.sin(T * 3) * .3, 0); P.t2 = eul(.45, Math.sin(T * 3 - .7) * .45, 0); P.t3 = eul(.6, Math.sin(T * 3 - 1.4) * .55, 0); return P;
}
/** 배로 발판에 걸침(말판, 2026-12-25). lay = 엎드린 정도 0~1(0 이면 허우적거리며 떨어지는 중), legs = 다리가 앞으로 나온 각, back = 다리를 뒤로 뻗은 각(발밑이 바로 땅일 때), flat = 더 납작 엎드린 각 */
function drape(c, h) {
  const P = idle(0), T = c.world.T, k = h.lay, a = Math.sin(T * 11), lp = (x, y) => x.map((v, i) => lerp(v, y[i], k)); P.ground = false; P.pelvis = eul(.25 + (.85 + (h.flat || 0)) * k, .22 * (h.legs[0] - h.legs[1]) * k, .06 * a * (1 - k)); P.chest = eul(.3 + (.7 + (h.flat || 0)) * k, 0, 0); P.head = eul(-.1 + .35 * k + h.nod, h.look, 0); P.legL = eul((h.back || 0) * k - h.legs[0], 0, .1); P.legR = eul((h.back || 0) * k - h.legs[1], 0, -.1);
  for (const s of [1, -1]) arm(P, s, lp([.75, .7 + .3 * a * s, .35], [.45, -.12, 1]), lp([.5, .8 - .3 * a * s, .45], [.3, -.35, 1])); P.t1 = eul(.5 + .5 * k, Math.sin(T * 4) * .3, 0); P.t2 = eul(.8 + .5 * k, Math.sin(T * 4 - .7) * .4, 0); P.t3 = eul(1 + .5 * k, Math.sin(T * 4 - 1.4) * .5, 0); return P;
}
/** 몸을 말고 구름(말판, 2026-12-25). pitch = 앞으로 넘어간 각(뒤로 구르면 줄어듦), tuck = 몸을 만 정도 0~1 */
function tumble(c, h) {
  const P = idle(0), k = h.tuck, a = h.pitch, lp = (x, y) => x.map((v, i) => lerp(v, y[i], k)); P.ground = false; P.pelvis = eul(-.1 * k, 0, 0); P.chest = eul(.4 * k, 0, 0); P.head = eul(.75 * k, 0, 0); P.legL = eul(-1.15 * k, 0, .15); P.legR = eul(-1.15 * k, 0, -.15);
  for (const s of [1, -1]) arm(P, s, lp([.8, .3, .4], [.45, -.35, .8]), lp([.6, .6, .5], [.05, -.45, .9])); P.t1 = eul(.1, 0, 0); P.t2 = eul(-.2 * k, 0, 0); P.t3 = eul(-.5 * k, 0, 0);
  const q = eul(a, 0, 0); for (const n of KEYS) P[n].premultiply(q); return P;
}
// 높이 .12 = 말판의 sit() 이 엉덩이를 0.14m 내리는 것에 맞춤
function sit(c) { const T = c.world.T, P = idle(T); P.ground = false; P.off.y = .12; P.pelvis = eul(-.12, 0, 0); P.chest = eul(-.05 + Math.sin(T * 2.1) * .012, 0, 0); P.legL = eul(-1.42 + .06 * Math.sin(T * 2.3), .16, .1); P.legR = eul(-1.42 - .06 * Math.sin(T * 2.3), -.16, -.1); for (const s of [1, -1]) armC(P, s, [.42, -.9, .16], [.2, -.75, .62]); P.t1 = eul(.3, Math.sin(T * 1.3) * .3, 0); return P; }
function push(t) { const P = idle(0), l = .22 + clamp(t - .35, -.15, .15) * 1.6; P.pelvis = eul(l * .6, 0, 0); P.chest = eul(l, 0, 0); P.head = eul(-.1, 0, 0); P.legL = eul(-.25, 0, 0); P.legR = eul(.3, 0, 0); for (const s of [1, -1]) arm(P, s, [.3, -.12, 1], [0, .05, 1]); return P; }

/** 앞발로 물을 휘저어 낚아챔(밀당 낚시터). u = 0~1 이 한 마리: 휘젓다가 끝에 위로 홱 */
function scoop(u) { const f = ease(clamp((u - .8) / .1, 0, 1)) * (1 - ease(clamp((u - .93) / .07, 0, 1))), w = Math.sin(u * 25), P = crouch(.62 - .3 * f); P.chest.multiply(eul(.12, .28 * w * (1 - f) + .3 * f, 0)); arm(P, -1, [.2 + .22 * w * (1 - f), lerp(-.75, .55, f), .75], [.1 + .3 * w * (1 - f), lerp(-.8, .9, f), .55]); arm(P, 1, [.5, -.75, .35], [.4, -.85, .3]); P.t1 = eul(.1, .3 * w, 0); return P; }

/** 휘청휘청: 헛쳤거나 얻어맞아 두 팔을 저으며 버팀(생선가게 무궁화꽃) */
function wobble(t) { const P = idle(0), a = Math.sin(t * 9), b = Math.cos(t * 9), k = clamp(1.15 - t * .5, .35, 1); P.pelvis = eul(.16 * b * k, 0, .24 * a * k); P.chest = eul(-.12 * b * k, .2 * a * k, .3 * a * k); P.head = eul(.1 * a * k, 0, -.3 * a * k); P.legL = eul(-.35 * a * k, 0, .1); P.legR = eul(.35 * a * k, 0, -.1); arm(P, 1, [.8, .35 + .6 * a * k, .3 * b], [.5, .5 + .6 * b * k, .3]); arm(P, -1, [.8, .35 - .6 * a * k, -.3 * b], [.5, .5 - .6 * b * k, .3]); P.t1 = eul(.3 * b, .5 * a, 0); return P; }

/** 후 불기(생선 꼬치 굽기). k = 0 숨 고르기 ~ 1 힘껏: 몸을 숙이고 두 앞발을 입가에 모음 */
function blow(k) { const P = crouch(.22 + .3 * k); P.chest.multiply(eul(-.16 + .3 * k, 0, 0)); P.head = eul(-.12 + .16 * k, 0, 0); for (const s of [1, -1]) arm(P, s, [.42, -.35 + .1 * k, .8], [-.18, .72, .62]); P.t1 = eul(.25 + .3 * k, 0, 0); return P; }
/** 손잡이 돌리기: a = 손잡이가 돈 각 */
function crank(a) { const P = idle(0), u = Math.sin(a), f = Math.cos(a); P.pelvis = eul(.10 + .05 * f, 0, 0); P.chest = eul(.20 + .10 * f, .06 * u, 0); P.head = eul(-.08, 0, 0); P.legL = eul(-.22, 0, .05); P.legR = eul(.26, 0, -.05); for (const s of [1, -1]) arm(P, s, [.26, -.05 + .42 * u, 1], [-.06, .16 + .55 * u, 1]); P.t1 = eul(.1, .2 * u, 0); return P; }

const HUNG = { pitch: 0, tuck: 1, lay: 1, legs: [0, 0], nod: 0, look: 0, free: 0, pull: 0 };
/** 동작 이름 → 자세. v 는 고양이가 진짜로 움직이는 빠르기(고양이 키 1.24 기준), t 는 그 동작의 시각 */
const MAP = {
  Walk_Loop: (c, t, m) => gait(c, m.v > .2 ? m.v : .8, false),
  Jog_Fwd_Loop: (c, t, m) => gait(c, m.v > .3 ? m.v : 2, true),
  Jump_Start: (c, t) => crouch(ease(clamp((t - .3) / .15, 0, 1))),
  Jump_Loop: (c, t, m) => flying(m.air, m.side),
  Jump_Land: (c, t) => crouch(.55 * (1 - clamp(t / .29, 0, 1))),
  Punch_Jab: (c, t) => punch(t), Punch_Cross: (c, t) => punch(t),
  Hang_Loop: (c) => hang(c, c.hang || HUNG), Drape_Loop: (c) => drape(c, c.hang || HUNG), Tumble_Loop: (c) => tumble(c, c.hang || HUNG),
  Dance_Loop: (c) => win(c), Swim_Idle_Loop: (c, t) => dangle(c, t), Sitting_Idle_Loop: (c) => sit(c), Push_Loop: (c, t) => push(t),
  Scoop: (c, t) => scoop(t % 1), Wobble: (c, t) => wobble(t), Blow: (c, t) => blow(clamp(t, 0, 1)), Crank: (c, t) => crank(t),
};
export const poseOf = (name, c, t, m) => (MAP[name] ? MAP[name](c, t, m) : idle(c.world.T));
export const HOLD = { Punch_Jab: 2, Punch_Cross: 2, Swim_Idle_Loop: 6, Hang_Loop: 3, Drape_Loop: 3, Tumble_Loop: 3, Push_Loop: 4, Dance_Loop: 1.6, Sitting_Idle_Loop: 1.5, Wobble: 2, Blow: 2, Crank: 3 };   // 그 동작을 하는 동안 팔 힘 배율

const KEYS = ['pelvis', 'chest', 'head', 'uaL', 'faL', 'uaR', 'faR', 'legL', 'legR', 't1', 't2', 't3'];
/** 자세 섞기: a 를 b 쪽으로 k 만큼 */
export function blend(a, b, k) { for (const n of KEYS) a[n].slerp(b[n], k); a.off.lerp(b.off, k); if (k > .5) a.ground = b.ground; return a; }
/** 게임이 몸을 통째로 기울였을 때(q): 온몸의 자세에 얹고 발밑을 축으로 */
export function lean(P, q, h) { if (Math.abs(q.w) > .99999) return P; for (const n of KEYS) P[n].premultiply(q); const o = V(0, h, 0).applyQuaternion(q); P.off.x += o.x; P.off.z += o.z; if (!P.ground) P.off.y += o.y - h; return P; }
