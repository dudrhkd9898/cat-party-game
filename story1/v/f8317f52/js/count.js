// 빗 세기: ① 저마다 자기가 주운 빗을 혼자 세기 → ② 한데 모아 놓고 치즈가 셈(수를 건너뜀, 같은 것을 두 번 셈). 틀리게 세면 '잠깐!' → ③ 모두 같은 수를 골라야 끝
// 수학 1-1 '9까지의 수': 하나씩 짚으며 세기, 빠뜨리거나 두 번 세지 않기, 마지막에 말한 수가 모두의 수
import { G, shot, tween, wait, height, walk } from './stage.js';
import { at } from './world.js';
import { sfx, voice, hush } from './sound.js';
import { say, el, goal } from './talk.js';
import { note } from './store.js';
import { stars } from './mill.js';
import { asPad, my, has, fact, share, until, done, hands, solo, kids, facts, live } from './co.js';
import { lead } from './net.js';
const $ = (i) => document.getElementById(i), KO = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const Y = -1.0, X = (i) => -2.85 + i * .46, SPOT = [[-2.45, -1.95], [-.95, -2.05], [.55, -1.95]]; export const combAt = (i) => [X(i), Y + .40];
const goTo = (m, x, y, face) => walk(m, x, y, { v: 2.4, face, direct: Math.hypot(m.x - x, m.y - y) < 1.2 });
export async function countCombs(P, ch, who) {
  // ① 내가 주운 빗
  ch.tag = null; document.body.classList.add('low'); const piles = [0, 1, 2].map((s) => P.combs.map((_, i) => i).filter((i) => who[i] === s)), spot = (s, n) => [SPOT[s][0] + [-.30, .02, .30, -.14, .18, .40, -.42, 0, .3][n], SPOT[s][1] + .62 + [.06, .20, .02, .40, .42, .30, .28, .60, .56][n]]; shot({ x: -.95, y: -1.55, w: 5.4, pit: 41, min: 4.5 });
  P.combs.forEach((o, i) => { const s = who[i], n = piles[s]?.indexOf(i) ?? 0, c = G.team[s] || ch, [x, y] = spot(Math.max(0, s), Math.max(0, n)), a = c.x, b = c.y; o.visible = true; o.scale.setScalar(1.05); tween(.5 + n * .08, (u) => { o.position.copy(at(a + (x - a) * u, b + (y - b) * u, height(x, y) + .015 + Math.sin(u * Math.PI) * .6)); o.rotation.set(.06, i * 1.7, 0); }).then(() => sfx('tap', { v: .4, r: .9 + n * .06 })); }); await Promise.all([...kids().map((s) => goTo(G.team[s], SPOT[s][0], SPOT[s][1], Math.PI)), goTo(ch, 1.45, -1.35, -.9), wait(1.0)]);
  await say('c12'); await solo({ id: 'mine', run: (halt) => (piles[my()].length ? mineCount(piles[my()].map((i) => i % 3), halt) : null) }); /* 빗 줍기가 끝난 뒤에 들어온 아이는 주운 빗이 없음 */ hands(false);
  for (const s of kids()) { const c = G.team[s]; stars(c.x, c.y, .7, 9); c.feel('joy', 2, true); } sfx('fanfare', { v: .4 });
  // ② 한데 모아 치즈가 셈
  shot({ x: -.95, y: Y + .2, w: 5.1, pit: 40, min: 4.35 }); P.combs.forEach((o, i) => { const a = o.position.clone(), r = o.rotation.y % 6.283; tween(.55 + i * .06, (u) => { o.position.lerpVectors(a, at(X(i), Y, height(X(i), Y) + .015), u); o.position.y += Math.sin(u * Math.PI) * .55; o.rotation.set(.06, r * (1 - u), 0); }).then(() => sfx('tap', { v: .5, r: .9 + i * .05 })); });
  await Promise.all([...kids().map((s, n) => goTo(G.team[s], X(3 + n * 2) + .1, Y - .95, Math.PI * .92)), wait(1.3)]); await say('c15', 'c2');
  const go = (i) => { const x0 = ch.x, y0 = ch.y, x1 = X(i), y1 = Y + .40; ch.want = 0; return tween(.30, (u) => { ch.x = x0 + (x1 - x0) * u; ch.y = y0 + (y1 - y0) * u; ch.lift = Math.sin(u * Math.PI) * .26; }).then(() => { ch.lift = 0; }); }, home = () => goTo(ch, X(0) - .55, Y + .45, .5);
  /** list = [[몇 번째 빗, 말하는 수]…], bad = 틀리는 자리(-1 없음). 박자는 앞장이 정함. → 'hit' 바르게 잡음, 'end' 끝까지 감 */
  async function round(tag, list, bad, pace) {
    const s = my(), btn = $('stop'), P0 = `${tag}.p`, total = () => facts(P0).reduce((a, b) => a + (b || 0), 0); let seen = 0, t1 = 0, k = 0, n = 0, r = 'end', caught = false; hands(true);
    if (s >= 0) { btn.hidden = false; let last = 0; btn.onclick = () => { if (G.t - last < .6) return; last = G.t; share(P0, (fact(`${P0}.${s}`) || 0) + 1); caught = bad >= 0 && k > bad; sfx('tap'); navigator.vibrate?.(30); btn.classList.add('dn'); setTimeout(() => btn.classList.remove('dn'), 260); if (!caught) note({ kind: '세기', ok: false, why: '맞는데 멈춤' }); }; }
    for (;;) {
      const v = await until(`${tag}.${n++}`, () => { if (G.t < t1) return null; if (total() > seen) return bad >= 0 && k > bad ? 'hit' : 'early'; return k >= list.length ? 'end' : 'go'; });
      if (v === 'early') { seen = total(); hush(); $('num').hidden = true; if (s >= 0) btn.hidden = true; hands(false); await say('c5'); hands(true); if (s >= 0) btn.hidden = false; seen = total(); continue; } if (v !== 'go') { r = v; break; }
      const [i, num] = list[k], o = P.combs[i], wrong = k === bad; k++; go(i); await wait(.3); sfx('jump', { v: .4 }); $('num').textContent = KO[num]; $('num').hidden = asPad(); $('num').dataset.i = i; if (!asPad()) voiceOnce('n' + num); tween(.35, (u) => { o.position.y = height(X(i), Y) + .015 + Math.sin(u * Math.PI) * .14; }); if (wrong && pace > 1) ch.feel('fluster', 1.2); t1 = G.t + (wrong ? 1.25 : .60) * pace;
    }
    btn.hidden = true; $('num').hidden = true; if (bad >= 0 && s >= 0) { note({ kind: '세기', what: bad === 3 ? '넷을 건너뜀' : '두 번 셈', ok: caught }); if (caught) sfx('get', { own: true }); } hands(false); return r;
  }
  const again = async (tag, list, bad, ok) => { for (let t = 0; ; t++) { const r = await round(tag + t, list, bad, 1 + t * .45); if (r === 'hit') { sfx('get'); stars(ch.x, ch.y, .6); ch.feel('fluster', 1.6); await say(ok); return; } if (t >= 2) return; ch.feel('fluster', 2); await say('c4'); await home(); } };
  await home(); await again('a', [1, 2, 3, 5, 6, 7, 8, 9, 10].map((v, i) => [i, v]), 3, 'c3');      // 넷을 건너뜀
  await home(); await say('c7'); await again('b', [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [5, 7], [6, 8], [7, 9], [8, 10]], 5, 'c6');      // 같은 빗을 두 번
  const right = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((v, i) => [i, v]); await home(); await say('c11'); await round('c', right, -1, .92); await say('c8', 'c16');
  // ③ 모두 같은 수를 고르기
  for (let t = 0; ; t++) {
    const s = my(), K = 'sum.' + t; hands(true); if (s >= 0 && !has(K) && !has(`${K}.${s}`)) goal('빗은 모두 몇 개일까요?'); if (s >= 0 && !has(K) && !has(`${K}.${s}`)) stones().then((v) => { if (v == null) return; note({ kind: '모두 몇', target: 9, read: v, ok: v === 9, tries: t + 1 }); share(K, v); if (live().length > 1 && !has(K)) goal('골랐어요! 친구들을 기다려요'); });
    const v = await until(K, () => (done(K) ? (live().every((q) => fact(`${K}.${q}`) === 9) ? 'ok' : 'no') : null)); $('stones').hidden = true; goal(null); hands(false); if (v !== 'no') break; sfx('cloud', { v: .5 }); const same = new Set(facts(K).filter((q) => q != null)).size < 2; /* 모두 같은 수를 골랐는데 틀렸으면 '서로 다르네'라고 하지 않음 */ await say(same ? 'c10' : 'c17'); await home(); await round('d' + t, right, -1, .75);
  }
  sfx('fanfare', { v: .6 }); for (const c of [ch, ...kids().map((s) => G.team[s])]) c.feel('joy', 2.5, true); P.combs.forEach((o, i) => { stars(X(i), Y, .1, 4); }); await say('c9'); document.body.classList.remove('low'); P.combs.forEach((o, i) => { tween(.4 + i * .04, (u) => { o.scale.setScalar(1.05 * (1 - u)); }).then(() => { o.visible = false; o.scale.setScalar(1.05); }); });
}
const voiceOnce = (id) => { if (lead()) voice(id); };
/** 숫자 돌 1~9 */
const stones = (max = 9) => new Promise((ok) => { const b = $('stones'); b.replaceChildren(...Array.from({ length: max }, (_, i) => { const v = i + 1, q = el('button', '', String(v)); q.onclick = () => { sfx('tap'); b.hidden = true; ok(v); }; return q; })); b.hidden = false; });

/** 내 빗 세기(패드 화면). kinds = 빗 모양들. 누르면 발자국이 찍혀서 센 것과 안 센 것을 알 수 있음. 도움: 줄을 맞춰 놓고 누를 때마다 수를 읽어 줌 */
export function mineCount(kinds, halt) {
  return new Promise((ok) => {
    const box = $('mine'), rug = $('mRug'), msg = $('mMsg'), key = $('mKeys'), n = kinds.length; let tries = 0, on = 0, help = false, t0 = performance.now(); const text = (t, id) => { msg.textContent = t; msg.classList.remove('pop'); void msg.offsetWidth; msg.classList.add('pop'); if (id) voice(id); };
    const POS = [[18, 30], [60, 18], [38, 62], [80, 58], [14, 74], [58, 84], [88, 22], [34, 14], [76, 86]], lay = () => { on = 0; rug.classList.toggle('line', help); rug.replaceChildren(...kinds.map((k, i) => { const b = el('button', 'comb'), im = new Image(); im.src = `img/comb-${'abc'[k]}.webp`; im.alt = ''; b.append(im, el('i')); b.setAttribute('aria-label', '빗'); if (!help) { const [x, y] = POS[(i * 2 + n) % POS.length]; b.style.left = x + '%'; b.style.top = y + '%'; b.style.setProperty('--r', (i * 67 + 20) % 90 - 45 + 'deg'); } b.onclick = () => { t0 = performance.now(); if (b.classList.toggle('on')) { on++; if (help) voice('n' + on); sfx('bell-score' + Math.min(8, on), { v: .5 }); } else { on--; sfx('tap', { v: .5 }); } }; return b; })); };
    lay(); key.replaceChildren(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => { const b = el('button', '', String(v)); b.onclick = () => pick(v, b); return b; })); text('내가 주운 빗은 몇 개일까요? 누르면서 세어 봐요.', 'c13'); box.hidden = false;
    function pick(v, b) { t0 = performance.now(); note({ kind: '내 빗', target: n, read: v, ok: v === n, tries: ++tries }); if (v === n) { sfx('get'); b.classList.add('ok'); text(`맞아요, ${KO[n]}!`, 'n' + n); setTimeout(close, 1500, v); return; } sfx('cloud', { v: .5 }); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); help = true; lay(); text('다시 세어 봐요. 빗을 하나씩 누르면 수를 읽어 줄게요.', 'c14'); }
    const nag = setInterval(() => { if (performance.now() - t0 < 26000 || document.hidden) return; t0 = performance.now(); help = true; lay(); voice('c13'); }, 1000); const close = (v) => { clearInterval(nag); box.hidden = true; halt.removeEventListener('abort', close0); ok(v); }, close0 = () => close(null); halt.addEventListener('abort', close0); if (halt.aborted) close0();
  });
}
