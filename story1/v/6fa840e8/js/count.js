// 빗 세기(혼자)와 치즈의 빗 맞히기(함께)
// 1번: 치즈가 열 개씩 묶다가 지쳐서 10개씩 묶음 5개와 낱개 열몇 개가 남음. 낱개 10개를 묶음 1개로 바꾸어 세기(수학 1-2 '100까지의 수', 지도서 156쪽 유의점)
// 2번: 저마다 다른 단서로 카드를 뒤집어 치즈의 수를 찾고(셋의 단서가 모두 있어야 하나만 남음), 네 수 가운데 가장 큰 수를 고름
import { G, shot, tween, wait, height, walk } from './stage.js';
import { at } from './world.js';
import './set.js';
import { sfx, voice } from './sound.js';
import { say, el, goal } from './talk.js';
import { L } from './lines.js';
import { note } from './store.js';
import { stars, puff } from './mill.js';
import { desk, board, numpad, speaker, pic, tagAt, idle, bad } from './desk.js';
import { eased, easeAll } from './ease.js';
import { TV, my, has, fact, put, share, until, done, each, hands, solo, kids, live, duty, mark, SHAPE, facts, catPic } from './co.js';
/** 아이마다 낱개의 수(자리 순서), 모두의 수, 치즈의 수 */
export const LOOSE = [13, 14, 18], SUM = LOOSE.map((n) => 50 + n), CHEESE = 67, CARDS = [56, 63, 64, 65, 66, 67, 68, 76, 78];
export const CLUE = [{ id: 'h20', ok: (n) => n > 64 }, { id: 'h21', ok: (n) => n < 68 }, { id: 'h22', ok: (n) => n % 10 === Math.floor(n / 10) + 1 }];
const SPOT = [[-2.60, -2.0], [-1.08, -2.1], [.44, -2.0]], HOME = [1.82, -1.95], heapAt = (s) => (s < 3 ? [SPOT[s][0], SPOT[s][1] + .72] : [HOME[0], HOME[1] + .72]), ms = (t) => new Promise((r) => setTimeout(r, t));
const goTo = (m, x, y, face) => walk(m, x, y, { v: 2.4, face, direct: Math.hypot(m.x - x, m.y - y) < 1.2 });

// ───────── 모래밭의 빗 더미 ─────────
let piles = null; const rnd = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
/** 낱개가 놓이는 자리(겹치지 않게 칸을 나누고 조금씩 흐트러뜨림) */
const looseAt = (s, i) => { const [x, y] = heapAt(s), c = i % 6, r = Math.floor(i / 6); return [x + (c - 2.5) * .185 + (rnd(i + s * 31) - .5) * .06, y - .02 - r * .155 + (rnd(i * 3 + s) - .5) * .05]; }, bunAt = (s, i) => { const [x, y] = heapAt(s); return [x + (i % 5 - 2) * .235 + (i > 4 ? .1 : 0), y + .28 + (i > 4 ? .02 : 0), i > 4 ? .15 : 0]; };
const mesh = (n, x, y, h, r, k) => { const o = G.W.mesh(n); o.position.copy(at(x, y, height(x, y) + h)); o.rotation.set(0, r, 0); o.scale.setScalar(k); G.scene.add(o); return o; };
/** 빗을 쏟아 놓음. now = 이미 다 놓인 것으로 */
async function pour(now) {
  if (piles) return; piles = [0, 1, 2, 3].map(() => ({ loose: [], bun: [] })); const jobs = []; for (const s of kids()) for (let i = 0; i < LOOSE[s]; i++) { const [x, y] = looseAt(s, i), o = mesh('Comb' + 'ABC'[(i + s) % 3], x, y, .012, rnd(i * 7 + s) * 6.28, .74); piles[s].loose.push(o); if (now) continue; const c = G.team[s], b = o.position.clone(); o.visible = false; jobs.push(wait(.02 * i + s * .06).then(() => { o.visible = true; if (i % 4 === 0) sfx('tap', { v: .3, r: .9 + i * .02 }); const a = at(c.x, c.y, height(c.x, c.y) + .6); return tween(.42, (u) => { o.position.lerpVectors(a, b, u); o.position.y += Math.sin(u * Math.PI) * .5; }); })); } await Promise.all(jobs);
}
const bundle = (s, i) => { const [x, y, h] = bunAt(s, i), o = mesh('Bundle', x, y, h, (rnd(i + s * 9) - .5) * .25, .92); piles[s].bun.push(o); return o; };
function clear() { if (!piles) return; const L0 = piles.flatMap((p) => [...p.loose, ...p.bun]); piles = null; for (const o of L0) { const k = o.scale.x; tween(.4 + Math.random() * .3, (u) => o.scale.setScalar(k * (1 - u))).then(() => G.scene.remove(o)); } }
const settle = (P, ch) => { for (const s of kids()) Object.assign(G.team[s], { x: SPOT[s][0], y: SPOT[s][1], want: Math.PI, path: null, go: null }); Object.assign(ch, { x: HOME[0], y: HOME[1], want: -.6, go: null }); };

// ───────── 1. 빗 세기 ─────────
export async function countCombs(P, ch) {
  ch.tag = null; document.body.classList.add('low'); P.combs.forEach((o) => { o.visible = false; }); shot({ x: -.6, y: -1.55, w: 6.4, pit: 42, min: 5.6 });
  if (has('solo.mine')) { settle(P, ch); await pour(true); for (const s of kids()) for (let i = 0; i < 5; i++) bundle(s, i); } else {
    await Promise.all([...kids().map((s) => goTo(G.team[s], ...SPOT[s], Math.PI)), goTo(ch, ...HOME, -.9)]); await pour(); await say('c1');
    for (const s of kids()) { const [x, y] = heapAt(s); await goTo(ch, x + .1, y + .62, 0); ch.clip = ['Push_Loop']; for (let i = 0; i < 5; i++) { const o = bundle(s, i), k = o.scale.x; sfx('rope', { v: .5, r: .95 + i * .06 }); puff(x, y + .2, .1, 3, .7); tween(.28, (u) => o.scale.setScalar(k * u * (1 + Math.sin(u * Math.PI) * .3))); await wait(.17); } ch.clip = null; } await goTo(ch, ...HOME, -.6); ch.feel('fluster', 4, true);
  }
  await say('c2', 'c3'); const close = slabs('저마다 빗을 세는 중', (s) => (fact('solo.mine.' + s) != null ? el('b', 'big', String(fact('solo.mine.' + s))) : null)); await solo({ id: 'mine', run: (halt) => eased('① 빗 세기', halt, (e, h) => mineCount(LOOSE[my()], h, e)) }); hands(false); close();
  for (const s of kids()) { const c = G.team[s]; stars(c.x, c.y, .7, 9, SHAPE[s].c); c.feel('joy', 2, true); } sfx('fanfare', { v: .4 }); await wait(.8);
}
/** TV: 저마다 하는 동안의 판. get(자리) = 끝냈으면 보여 줄 것, 아니면 null */
export function slabs(title, get) { if (!TV()) return () => {}; const b = document.getElementById('slabs'); b.replaceChildren(el('p', '', title), ...kids().map((s) => { const d = el('div', 'slab'); d.dataset.s = s; d.innerHTML = mark(s) + '<div class="ink"></div><i class="pen"></i>'; return d; })); b.hidden = false; const n = {}, off = each(() => { for (const d of b.querySelectorAll('.slab')) { const s = +d.dataset.s, v = get(s); if (!v) continue; const e = [v].flat(), k = e.length + (v.done ? '!' : ''); if (n[s] === k) continue; n[s] = k; d.querySelector('.ink').replaceChildren(...e); d.classList.toggle('many', e.length > 1); sfx('get', { v: .7 }); if (v.done !== false) d.classList.add('ok'); } }); return () => { off(); b.hidden = true; }; }

/** 패드: 묶음 다섯과 낱개 n 개 → 모두 몇 개인지 */
export function mineCount(n, halt, easy = false) {
  return new Promise((ok) => {
    const D = desk('count'), want = 50 + n, A = el('div', 'bunds'), B = el('div', 'loose'), tie = el('button', 'tie', '묶기'), Z = el('div', 'zone a'), Y = el('div', 'zone b'), N = numpad({ label: '다 셌어요', ok: check }); let bun = 0, miss = 0, tries = 0, busy = false, shut = false; const on = new Set(), nag = idle(26, (k) => { if (busy) return; if (bun < 6 && k > 1) { tie.classList.add('hey'); D.msg(null, 'q21'); } else D.msg(null, k > 1 ? 'q26' : 'q20'); });
    const addBun = (cls = '') => { const d = el('div', 'bun ' + cls); d.append(pic('bundle')); A.append(d); bun++; return d; }; for (let i = 0; i < (easy ? 6 : 5); i++) addBun(); tie.hidden = easy; /* 쉬운 문제: 이미 다 묶여 있어서 묶음과 낱개만 셈 */ Z.append(el('h3', '', '10개씩 묶음'), A); const head = el('h3', '', '낱개'); Y.append(head, B, tie); D.d.append(Z, Y, N.d); __c.on = { n, want, get bun() { return bun; } };
    const cells = Array.from({ length: 18 }, (_, i) => i).sort((a, b) => rnd(a * 5 + n) - rnd(b * 5 + n)).slice(0, easy ? n - 10 : n).sort((a, b) => a - b), C = cells.map((c, i) => { const b = el('button', 'cmb'), x = c % 6, y = Math.floor(c / 6); b.append(pic('comb-' + 'abc'[i % 3]), el('i')); b.setAttribute('aria-label', '빗'); b.style.left = (x + .5 + (rnd(c + n) - .5) * .22) / 6 * 100 + '%'; b.style.top = 15 + y * 35 + (rnd(c * 3 + n) - .5) * 6 + '%'; b.style.setProperty('--r', Math.round(rnd(c * 11 + n) * 70 - 35) + 'deg'); b.onclick = () => { if (busy) return; nag.go(); if (on.has(b)) { on.delete(b); b.classList.remove('on'); sfx('tap', { v: .5 }); } else { on.add(b); b.classList.add('on'); sfx('tap', { v: .6, r: 1.15 }); } }; B.append(b); return b; });
    const rest = () => C.filter((b) => b.isConnected);
    /** 고른 열 개가 날아가 묶음 하나가 됨 */
    async function bind() { busy = true; const z = A.getBoundingClientRect(); [...on].forEach((b, i) => { const r = b.getBoundingClientRect(); b.style.transition = `transform .45s ${i * .025}s cubic-bezier(.4,0,.7,1), opacity .2s ${.38 + i * .025}s`; b.style.transform = `translate(${z.x + z.width * .7 - r.x - r.width / 2}px,${z.y + z.height * .8 - r.y - r.height / 2}px) scale(.4)`; b.style.opacity = 0; }); sfx('swish'); await ms(720); for (const b of on) b.remove(); on.clear(); addBun('new'); sfx('get'); navigator.vibrate?.(40); tie.classList.remove('hey'); tie.disabled = true; busy = false; }
    tie.onclick = async () => { if (busy) return; nag.go(); if (!on.size) { D.msg(null, 'q21'); return; } if (on.size !== 10) { miss++; sfx('cloud', { v: .5 }); bad(tie); note({ kind: '열 개 묶기', read: on.size, ok: false }); if (miss < 2) D.msg(null, 'q22'); else D.msg(`지금은 ${on.size}개를 골랐어요. 딱 10개여야 묶을 수 있어요.`); return; } note({ kind: '열 개 묶기', read: 10, ok: true, first: !miss }); await bind(); D.msg('착! 낱개 10개가 묶음 1개가 됐어요.'); };
    /** 여러 번 틀리면 함께 셈: 열, 스물, … 예순, 예순하나, … */
    async function together() { busy = true; D.msg(null, 'q28'); await ms(1500); const hit = async (e, id) => { if (shut) return; e.classList.add('now'); const v = voice(id, true); await Promise.race([v, ms(1200)]); await ms(120); e.classList.remove('now'); }; for (let i = 0; i < 6; i++) await hit(A.children[i], 'n' + (i + 1) * 10); for (const [i, b] of rest().entries()) await hit(b, 'n' + (61 + i)); if (!shut) D.msg('모두 몇 개였나요? 숫자로 적어 봐요.'); busy = false; nag.go(); }
    async function check(v, t) {
      if (busy) return; nag.go(); const right = v === want; note({ kind: '빗', target: want, read: t, ok: right, tries: ++tries, tied: bun > 5 }); if (right) { busy = true; sfx('get'); sfx('fanfare', { v: .35 }); N.d.classList.add('ok'); if (bun < 6) { rest().slice(0, 10).forEach((b) => { on.add(b); b.classList.add('on'); }); await bind(); busy = true; } D.msg(`맞아요! 10개씩 묶음 6개와 낱개 ${want - 60}개, 모두 ${want}개예요.`); await ms(2300); end(want); return; }
      sfx('cloud', { v: .5 }); N.bad(); const id = t === '5' + n ? 'q24' : v === want - 10 ? 'q24' : v === 5 + n || v === 6 + n - 10 ? 'q23' : t === [...String(want)].reverse().join('') ? 'q27' : Math.abs(v - want) < 4 ? 'q25' : 'q26';
      if (tries >= 3 && bun < 6) { for (const b of on) b.classList.remove('on'); on.clear(); rest().slice(0, 10).forEach((b) => { on.add(b); b.classList.add('on'); }); tie.classList.add('hey'); D.msg('낱개 10개를 골라 두었어요. ‘묶기’를 눌러 봐요.'); return; } if (tries >= 3) { await together(); return; }
      if (tries > 1 && bun < 6) tie.classList.add('hey'); await D.msg(`${t}개? ${L[id][1]}`, id);
    }
    const end = (v) => { if (shut) return; shut = true; nag.off(); D.shut(); __c.on = null; halt.removeEventListener('abort', stop); ok(v); }, stop = () => end(null); halt.addEventListener('abort', stop); if (halt.aborted) stop(); else if (easy) D.msg('다 묶여 있어요! 10개씩 묶음과 낱개를 세어 모두 몇 개인지 적어요.'); else D.msg(null, 'q20');
  });
}
export const __c = { on: null };      // 시험할 때 쓰는 손잡이

// ───────── 2. 치즈가 정말 1등? ─────────
export async function guess(P, ch) {
  ch.tag = null; document.body.classList.add('low'); P.combs.forEach((o) => { o.visible = false; }); settle(P, ch); if (!piles) { await pour(true); for (const s of kids()) for (let i = 0; i < 5; i++) bundle(s, i); } shot({ x: -.3, y: -1.55, w: 6.8, pit: 42, min: 5.9 });
  // 치즈의 빗은 상자에 숨겨 둠
  const [hx, hy] = heapAt(3), box = mesh('Crate', hx, hy + .12, 0, .25, 1.5), peek = [0, 1, 2, 3].map((i) => { const o = mesh('Comb' + 'ABC'[i % 3], hx + (i - 1.5) * .11, hy + .12, .40, i, .8); o.rotation.x = 1.1; return o; }); let q = tagAt('?', () => [hx, hy + .12, .82], 'ask'); const nums = kids().map((s) => tagAt(SUM[s], () => [SPOT[s][0], SPOT[s][1], 1.02], 'k' + s));
  ch.feel('smug', 6, true); await say('c5', 'c6', 'c7'); const left = () => CARDS.some((n, i) => n !== CHEESE && !has('cd.' + i));
  if (!has('cards')) { const ez = easeAll('② 치즈의 수', () => { if (my() >= 0) [56, 64, 65, 68, 78].forEach((n, i) => { const q = 'cd.' + CARDS.indexOf(n); if (!has(q)) put(q, i % 3); }); }); hands(true); const B = TV() ? guessBoard() : null, D = my() >= 0 ? guessPad() : null; await until('cards', () => !left()); ez(); await wait(1.4); B?.off(); D?.off(); hands(false); }
  q.off(); shot({ x: 1.2, y: -1.6, w: 4.6, pit: 38 }); sfx('box-open'); sfx('drum'); puff(hx, hy + .1, .4, 10, 1.2); for (const o of [box, ...peek]) G.scene.remove(o); for (let i = 0; i < 6; i++) { const o = bundle(3, i); tween(.3, (u) => o.scale.setScalar(.92 * u)); } for (let i = 0; i < 7; i++) { const [x, y] = looseAt(3, i + 1); piles[3].loose.push(mesh('Comb' + 'ABC'[i % 3], x, y, .012, i * 1.7, .74)); } nums.push(tagAt(CHEESE, () => [ch.x, ch.y, 1.02], 'k3')); ch.feel('wow', 3, true); ch.d.hit?.({ k: .5 }); stars(hx, hy, .5, 14); await say('c8');
  // 누가 가장 많이?
  shot({ x: -.3, y: -1.6, w: 6.8, pit: 42, min: 5.9 }); const all = [...kids().map((s) => [s, SUM[s]]), [3, CHEESE]], best = all.reduce((a, b) => (b[1] > a[1] ? b : a))[0]; await say('c10');
  for (let t = 0; ; t++) { const K = 'top.' + t, s = my(); let D = null; if (!has(K)) { hands(true); if (s >= 0 && !has(`${K}.${s}`)) D = topPad(all, (v) => { note({ kind: '가장 많은 수', target: all.find((a) => a[0] === best)[1], read: all.find((a) => a[0] === v)[1], ok: v === best, tries: t + 1 }); share(K, v); if (live().length > 1 && !has(K)) goal('골랐어요! 친구들을 기다려요'); }); }
    const v = await until(K, () => (done(K) ? (live().every((x) => fact(`${K}.${x}`) === best) ? 'ok' : 'no') : null)); D?.shut(); goal(null); hands(false); if (v !== 'no') break; sfx('cloud', { v: .5 }); await say(new Set(facts(K).filter((x) => x != null)).size < 2 ? 'c12' : 'c11'); }
  document.body.classList.remove('low'); const W = best < 3 ? G.team[best] : ch; sfx('fanfare', { v: .6 }); W.clip = ['Dance_Loop']; W.want = 0; stars(W.x, W.y, .9, 22); for (const s of kids()) G.team[s].feel('joy', 3, true); ch.feel(best < 3 ? 'sad' : 'joy', 3, true); await say(best < 3 ? 'c13' : 'c15'); W.clip = null; await say('c14'); for (const n of nums) n.off(); clear(); await wait(.5);
}
/** TV: 카드 아홉 장이 뒤집히는 것을 함께 봄 */
function guessBoard() {
  const g = el('div', 'cards9'), who = el('p', 'ask'), C = CARDS.map((n) => { const d = el('div', 'cd'); d.innerHTML = `<b>${n}</b><i></i>`; g.append(d); return d; }), B = board('guess', el('h2', '', '치즈의 빗은 몇 개일까요?'), g, who); let sig = ''; const off = each(() => { CARDS.forEach((n, i) => { const s = fact('cd.' + i); if (s == null || C[i].dataset.s) return; C[i].dataset.s = s; C[i].classList.add('off'); C[i].lastChild.innerHTML = mark(s); sfx('turn'); }); const w = duty(0).join(); if (w !== sig) { sig = w; who.innerHTML = `단서는 저마다 패드에 있어요 ${duty(0).filter((s, i, a) => s >= 0 && a.indexOf(s) === i).map((s) => mark(s)).join('')}`; } if (C.filter((c) => !c.dataset.s).length === 1) C[CARDS.indexOf(CHEESE)].classList.add('win'); });
  return { off() { off(); B.shut(); } };
}
/** 패드: 내 단서와 카드 아홉 장 */
function guessPad() {
  const D = desk('guess'), me = my(), T = el('div', 'clues'), g = el('div', 'cards9'); D.d.prepend(T); D.d.insertBefore(g, D.m); let sig = '', mine = [], told = false;
  const why = (n, c) => (c === 0 ? `${n}${n === 64 ? '는 64와 같아요' : n > 64 ? '은(는) 64보다 커요' : '은(는) 64보다 작아요'}` : c === 1 ? `${n}은(는) 68보다 ${n < 68 ? '작아요' : '작지 않아요'}` : `${n}은(는) 묶음이 ${Math.floor(n / 10)}, 낱개가 ${n % 10}${'2459'.includes(n % 10) ? '예요' : '이에요'}`).replace(/(\d)은\(는\)/g, (_, d) => d + ('0136780'.includes(d) ? '은' : '는'));
  const C = CARDS.map((n, i) => { const b = el('button', 'cd'); b.innerHTML = `<b>${n}</b><i></i>`; b.onclick = () => { if (has('cd.' + i) || b.dataset.s || !mine.length) return; nag.go(); if (mine.every((c) => CLUE[c].ok(n))) { sfx('cloud', { v: .5 }); bad(b); note({ kind: '단서 카드', target: mine.map((c) => L[CLUE[c].id][1]).join(' '), read: `${n}을 뒤집으려 함`, ok: false }); D.msg(`${why(n, mine[0])}. 단서에 맞으니 남겨 둬요!`); return; } put('cd.' + i, me); sfx('turn'); navigator.vibrate?.(25); note({ kind: '단서 카드', target: mine.map((c) => L[CLUE[c].id][1]).join(' '), read: n, ok: true }); }; g.append(b); return b; });
  const mineLeft = () => CARDS.map((n, i) => i).filter((i) => !has('cd.' + i) && mine.some((c) => !CLUE[c].ok(CARDS[i])));
  const nag = idle(20, (k) => { const L0 = mineLeft(); if (!L0.length) return; if (k % 2) voice(CLUE[mine[(k >> 1) % mine.length]].id, true); else { C[L0[0]].classList.add('hey'); D.msg('이 카드가 단서에 맞는지 살펴봐요.'); setTimeout(() => C[L0[0]].classList.remove('hey'), 5000); } });
  const off = each(() => {
    const w = duty(0).map((s, c) => (s === me ? c : -1)).filter((c) => c >= 0); if (w.join() !== sig) { sig = w.join(); mine = w; T.replaceChildren(...w.map((c) => { const d = el('div', 'clue'); d.append(pic('cat-orange', '치즈'), el('p', '', L[CLUE[c].id][1]), speaker(CLUE[c].id)); return d; })); D.msg('단서에 안 맞는 카드를 모두 뒤집어요.', null, true); if (w.length) voice(CLUE[w[0]].id, true); told = false; }
    CARDS.forEach((n, i) => { const s = fact('cd.' + i); if (s == null || C[i].dataset.s) return; C[i].dataset.s = s; C[i].classList.add('off'); C[i].lastChild.innerHTML = mark(s); C[i].disabled = true; if (s !== me) sfx('turn', { v: .4 }); }); const n = CARDS.filter((_, i) => !has('cd.' + i)).length;
    if (n === 1) { C[CARDS.indexOf(CHEESE)].classList.add('win'); if (told !== 'end') { told = 'end'; D.msg('딱 한 장만 남았어요!'); } } else if (!told && mine.length && !mineLeft().length) { told = true; D.msg('내 단서로는 다 뒤집었어요! 친구가 뒤집을 카드를 함께 찾아봐요.'); }
  });
  return { off() { off(); nag.off(); D.shut(); } };
}
/** 패드: 넷 가운데 빗이 가장 많은 고양이 고르기 */
function topPad(all, pick) { const D = desk('top'), g = el('div', 'four'); D.d.append(g); for (const [s, n] of all) { const b = el('button', 'one4'); b.append(s < 3 ? pic('cat-' + catPic(s)) : pic('cat-orange'), el('b', '', `${n}개`)); if (s < 3) b.insertAdjacentHTML('beforeend', mark(s)); b.dataset.s = s; b.onclick = () => { sfx('bell-pick'); D.shut(); pick(s); }; g.append(b); } D.msg('누가 빗을 가장 많이 주웠을까요?'); return D; }
