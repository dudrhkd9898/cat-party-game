// 치즈가 빗을 세요: 수를 건너뜀 → 같은 것을 두 번 셈 → 바르게 셈. 틀리게 세면 '잠깐!'
import { G, shot, tween, wait, E, height } from './stage.js';
import { at } from './world.js';
import { sfx, voice, hush } from './sound.js';
import { say, tip, tipOff, el } from './talk.js';
import { note } from './store.js';
import { stars, puff } from './mill.js';
const $ = (i) => document.getElementById(i), KO = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const Y = -1.0, X = (i) => -2.85 + i * .46; export const combAt = (i) => [X(i), Y + .40];
export async function countCombs(P, me, ch) {
  ch.tag = null; document.body.classList.add('low'); shot({ x: -.95, y: Y + .2, w: 5.1, pit: 40, min: 4.35 }); P.combs.forEach((o, i) => { o.visible = true; const a = me.x, b = me.y; tween(.5 + i * .06, (u) => { o.position.copy(at(a + (X(i) - a) * u, b + (Y - b) * u, height(X(i), Y) + .015 + Math.sin(u * Math.PI) * .6)); o.rotation.set(.06, .15 - u * .15, 0); }).then(() => sfx('tap', { v: .5, r: .9 + i * .05 })); }); G.on = false; me.path = null; await Promise.all([goTo(me, X(8) - .18, Y - .78, -.35), wait(1.3)]);
  await say('c1', 'c2'); const btn = $('stop'); let n = 0;
  const go = (i, low) => { const x0 = ch.x, y0 = ch.y, x1 = X(i), y1 = Y + .40; ch.want = 0; return tween(.30, (u) => { ch.x = x0 + (x1 - x0) * u; ch.y = y0 + (y1 - y0) * u; ch.lift = Math.sin(u * Math.PI) * (low ? .16 : .26); }).then(() => { ch.lift = 0; }); };
  /** list = [[몇 번째 빗, 말하는 수]…], bad = 틀리는 자리(-1 없음). → 'hit' 바르게 잡음, 'end' 끝까지 감 */
  async function round(list, bad, pace) {
    let hit = null, k = -1; btn.hidden = false; btn.onclick = () => { if (hit) return; hit = k; sfx('tap'); btn.classList.add('dn'); setTimeout(() => btn.classList.remove('dn'), 200); }; const seen = P.combs.map(() => 0); let r = 'end';
    for (k = 0; k < list.length; k++) {
      const [i, num] = list[k], o = P.combs[i]; await go(i); sfx('jump', { v: .4 }); $('num').textContent = KO[num]; $('num').hidden = false; $('num').dataset.i = i; voice('n' + num); seen[i]++; tween(.35, (u) => { o.position.y = height(X(i), Y) + .015 + Math.sin(u * Math.PI) * .14; }); if (k === bad && pace > 1) ch.feel('fluster', 1.2); await wait((k === bad ? .95 : .60) * pace);
      if (hit != null) { if (bad >= 0 && k >= bad) { r = 'hit'; break; } hush(); btn.hidden = true; note({ kind: '세기', ok: false, why: '맞는데 멈춤' }); await say('c5'); btn.hidden = false; hit = null; }
    }
    btn.hidden = true; $('num').hidden = true; return r;
  }
  const home = () => goTo(ch, X(0) - .55, Y + .45, .5); await home();
  // ① 넷을 건너뜀
  for (let t = 0; ; t++) { const r = await round([1, 2, 3, 5, 6, 7, 8, 9, 10].map((v, i) => [i, v]), 3, 1 + t * .45); note({ kind: '세기', what: '넷을 건너뜀', ok: r === 'hit', tries: t + 1 }); if (r === 'hit') { sfx('get'); stars(ch.x, ch.y, .6); ch.feel('fluster', 1.6); await say('c3'); break; } if (t >= 2) break; ch.feel('fluster', 2); await say('c4'); await home(); }
  // ② 같은 빗을 두 번
  await home(); await say('c7'); for (let t = 0; ; t++) { const r = await round([[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [5, 7], [6, 8], [7, 9], [8, 10]], 5, 1 + t * .45); note({ kind: '세기', what: '두 번 셈', ok: r === 'hit', tries: t + 1 }); if (r === 'hit') { sfx('get'); stars(ch.x, ch.y, .6); ch.feel('fluster', 1.6); await say('c6'); break; } if (t >= 2) break; ch.feel('fluster', 2); await say('c4'); await home(); }
  // ③ 바르게 셈 → 모두 몇 개
  await home(); await say('c11'); await round([1, 2, 3, 4, 5, 6, 7, 8, 9].map((v, i) => [i, v]), -1, .92); await say('c8');
  for (let t = 0; ; t++) { const v = await stones(); note({ kind: '모두 몇', target: 9, read: v, ok: v === 9, tries: t + 1 }); if (v === 9) break; sfx('cloud', { v: .5 }); await say('c10'); await home(); await round([1, 2, 3, 4, 5, 6, 7, 8, 9].map((q, i) => [i, q]), -1, .7); }
  sfx('fanfare', { v: .6 }); ch.feel('joy', 2.5, true); me.feel('joy', 2.5, true); P.combs.forEach((o, i) => { stars(X(i), Y, .1, 4); }); await say('c9'); document.body.classList.remove('low'); P.combs.forEach((o, i) => { tween(.4 + i * .04, (u) => { o.scale.setScalar(1.05 * (1 - u)); }).then(() => { o.visible = false; o.scale.setScalar(1.05); }); });
}
/** 숫자 돌 1~9 */
const stones = () => new Promise((ok) => { const b = $('stones'); b.replaceChildren(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => { const q = el('button', '', String(v)); q.onclick = () => { sfx('tap'); b.hidden = true; ok(v); }; return q; })); b.hidden = false; });
import { walk } from './stage.js';
const goTo = (m, x, y, face) => walk(m, x, y, { v: 2.0, face, direct: true });
