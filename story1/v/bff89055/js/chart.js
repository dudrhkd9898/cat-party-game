// 조각난 바다 지도(혼자)와 지도 보고 노 젓기(함께)
// 5번: 한 줄에 열 칸인 지도에서 가운데 수만 보고 위·왼쪽·오른쪽·아래 칸의 수를 되살림. 6번: 깃발의 수를 듣고 아래로 몇 칸(10씩), 오른쪽으로 몇 칸(1씩) 갈지 나누어 정함
// 수학 1-2 '100까지의 수'의 수 배열표: 옆으로 1씩, 아래로 10씩
import { mono } from './ko.js';
import { G, wait } from './stage.js';
import { sfx, voice } from './sound.js';
import { el } from './talk.js';
import { L } from './lines.js';
import { note } from './store.js';
import { desk, board, numpad, pic, idle, bad } from './desk.js';
import { slabs } from './count.js';
import { eased, easeAll, isEasy } from './ease.js';
import { TV, asPad, my, has, fact, put, until, each, hands, solo, kids, duty, mark, cheer } from './co.js';
const ms = (t) => new Promise((r) => setTimeout(r, t));
/** 아이마다 지도 조각의 가운데 수 */
export const MID = [59, 69, 79], AROUND = [['u', -10], ['l', -1], ['r', 1], ['d', 10]], known = () => [...new Set(MID.flatMap((c) => [c, ...AROUND.map(([, d]) => c + d)]))];
export const LEGS = [[13, 36], [36, 57], [57, 89]];

// ───────── 바다 지도(10칸씩 10줄) ─────────
export function sea(nums = []) {
  const d = el('div', 'sea'), g = el('div', 'grid'), ship = el('div', 'ship'), flag = pic('flag', '깃발', 'flag'), C = {}, show = new Set(nums); for (let n = 1; n <= 100; n++) { const c = el('i', show.has(n) ? 'on' : '', show.has(n) ? String(n) : ''); C[n] = c; g.append(c); } ship.append(pic('raft', '뗏목'), el('b')); ship.hidden = flag.hidden = true; d.append(g, flag, ship);
  const pos = (e, n) => { e.style.left = ((n - 1) % 10 + .5) * 10 + '%'; e.style.top = (Math.floor((n - 1) / 10) + .5) * 10 + '%'; };
  return { d, C, reveal(L0) { for (const n of L0) if (C[n]) { C[n].textContent = n; C[n].classList.add('on'); } }, ship(n, say = true) { ship.hidden = false; pos(ship, n); ship.lastChild.textContent = say ? n : ''; }, spin(v) { ship.classList.toggle('spin', v); }, flag(n) { flag.hidden = n == null; if (n != null) pos(flag, n); }, path(from, a, b) { for (const c of g.querySelectorAll('.p,.q')) c.classList.remove('p', 'q'); if (from == null) return; let n = from; for (let i = 0; i < (a || 0); i++) { n += 10; C[n]?.classList.add('p'); } for (let i = 0; i < (b || 0); i++) { if (n % 10 === 0) break; n += 1; C[n]?.classList.add('p'); } if (a || b) C[n]?.classList.add('q'); } };
}

// ───────── 5. 지워진 수 되살리기 ─────────
export const __m = { on: null };
export function piece(mid, halt, easy = false) {
  return new Promise((ok) => {
    const D = desk('chart'), wrap = el('div', 'left'), P = el('div', 'torn'), N = numpad({ max: 3, label: '적기', ok: write }), fin = el('button', 'go fin', '다 되살렸어요'), strip = el('div', 'strip'), W = Object.fromEntries(AROUND.map(([k, d]) => [k, mid + d])), V = {}, B = {}; let cur = 'u', tries = 0, busy = false, shut = false; const nag = idle(28, (k) => { if (!busy) D.msg(null, k % 2 ? 'q30' : Object.keys(V).length < 3 ? 'q31' : 'q32'); });
    for (const [k] of [['u'], ['l'], ['c'], ['r'], ['d']]) { const b = el(k === 'c' ? 'div' : 'button', 'cl ' + k, k === 'c' ? String(mid) : ''); if (k !== 'c') { b.onclick = () => { if (busy || b.classList.contains('ok')) return; nag.go(); pickC(k); sfx('tap', { v: .5 }); }; b.setAttribute('aria-label', '지워진 칸'); B[k] = b; } P.append(b); } strip.hidden = true; strip.innerHTML = Array.from({ length: 20 }, () => '<i></i>').join('') + '<b></b>'; wrap.append(P, strip, fin); D.d.append(wrap, N.d); fin.hidden = true; __m.on = { mid, W, get cur() { return cur; }, get busy() { return busy; } };
    const pickC = (k) => { cur = k; for (const q in B) B[q].classList.toggle('now', q === k); N.clear(); }, next = () => { const k = AROUND.map((a) => a[0]).find((q) => V[q] == null); if (k) pickC(k); else { for (const q in B) B[q].classList.remove('now'); cur = null; } fin.hidden = !!k; fin.classList.toggle('hey', !k); };
    function write(v) { if (busy || !cur) return; nag.go(); V[cur] = v; B[cur].textContent = v; B[cur].classList.remove('wet'); sfx('land', { v: .5 }); next(); N.clear(); }
    /** 열 칸을 하나씩 세며 다음 줄(앞 줄)까지 감 */
    async function walk10(dir) { strip.hidden = false; const c = (mid - 1) % 10, paw = strip.lastChild, at = (i) => { paw.style.left = (i % 10 + .5) * 10 + '%'; paw.style.top = (Math.floor(i / 10) + .5) * 50 + '%'; }, s = dir > 0 ? c : 10 + c; [...strip.querySelectorAll('i')].forEach((e, i) => { e.className = i === s ? 'st' : ''; e.textContent = i === s ? mid : ''; }); at(s); paw.textContent = ''; await ms(500); for (let i = 1; i <= 10; i++) { if (shut) return; at(s + dir * i); paw.textContent = i; strip.children[s + dir * i].classList.add('ps'); await Promise.race([voice('n' + i, true), ms(620)]); await ms(90); } strip.children[s + dir * 10].classList.add('en'); await ms(500); }
    fin.onclick = async () => {
      if (busy) return; nag.go(); tries++; const wrong = AROUND.map((a) => a[0]).filter((k) => V[k] !== W[k]); note({ kind: '지도 조각', target: `${mid} 둘레 ${AROUND.map(([k]) => W[k]).join(' ')}`, read: AROUND.map(([k]) => V[k]).join(' '), ok: !wrong.length, tries }); if (!wrong.length) { busy = true; sfx('get'); sfx('fanfare', { v: .35 }); for (const k in B) B[k].classList.add('ok'); fin.hidden = true; D.msg('지워진 수를 모두 되살렸어요!'); await ms(1500); end(1); return; }
      busy = true; sfx('splash', { v: .6 }); for (const k in B) if (wrong.includes(k)) { B[k].classList.add('wet'); } else B[k].classList.add('ok'); await ms(650); for (const k of wrong) { V[k] = null; B[k].textContent = ''; } fin.hidden = true; const v = ['d', 'u'].find((k) => wrong.includes(k));
      if (v && (tries > 1 || wrong.every((k) => k === 'd' || k === 'u'))) { await D.msg(null, v === 'd' ? 'q32' : 'q35'); await walk10(v === 'd' ? 1 : -1); if (!shut) await D.msg(null, v === 'd' ? 'q33' : 'q34'); } else await D.msg(v ? '물에 닿자 번져 버렸어요. 한 줄에 열 칸인 것을 떠올리며 다시 적어 봐요.' : null, v ? null : 'q31'); if (shut) return; busy = false; next(); nag.go();
    };
    const end = (v) => { if (shut) return; shut = true; nag.off(); D.shut(); __m.on = null; halt.removeEventListener('abort', stop); ok(v); }, stop = () => end(null); halt.addEventListener('abort', stop); if (halt.aborted) stop(); else if (easy) { for (const k of ['u', 'd']) { V[k] = W[k]; B[k].textContent = W[k]; B[k].classList.add('ok'); } D.msg('위와 아래는 되살려 두었어요. 옆 칸의 수를 적어 봐요.'); pickC('l'); } else { D.msg(null, 'q30'); pickC('u'); }
  });
}

/** 저마다 한 조각씩 되살리고, 끝나면 셋을 맞춰 봄. → 맞춘 지도를 치우는 함수 */
export async function restoreAll(bonus) {
  const cross = (s) => [MID[s], ...AROUND.map(([, d]) => MID[s] + d)], fin = (s) => fact('solo.chart.' + s) != null, seen = {}, off = each(() => { for (const s of kids()) if (!seen[s] && fin(s)) { seen[s] = 1; if (!G.rush) cheer(s); } });
  const close = slabs('저마다 지도 조각을 되살리는 중', (s) => (fin(s) ? el('b', 'big', '완성!') : null));      // 옆 조각의 수가 답이 되므로, 다 끝날 때까지 TV 에 수를 보이지 않음
  await solo({ id: 'chart', fill: bonus, run: (halt) => eased('⑤ 바다 지도', halt, (e, h) => piece(MID[my()], h, e)) }); off(); close(); hands(false); if (asPad()) return () => {};
  const A = sea(), Z = board('seab', el('h2', '', '세 조각을 맞췄어요!'), A.d); document.body.classList.add('chart'); for (const s of [0, 1, 2]) { if (!G.rush) await wait(.45); A.reveal(cross(s)); sfx('turn'); for (const n of cross(s)) A.C[n].classList.add('q'); } await wait(.5); for (const c of A.d.querySelectorAll('.q')) c.classList.remove('q'); return () => { Z.shut(); document.body.classList.remove('chart'); };
}

// ───────── 6. 지도 보고 노 젓기 ─────────
/** 모두 보는 지도: TV, TV 가 없으면 패드마다 */
export function seaBoard(from) { const M = sea(known()), t = el('h2', '', ''), who = el('p', 'ask'), B = asPad() ? null : board('seab', t, M.d, who); if (B) document.body.classList.add('chart'); M.ship(from); return { M, t, who, off() { B?.shut(); document.body.classList.remove('chart'); }, hide(v) { if (B) B.b.hidden = v; } }; }
const JOB = ['깃발', '아래로', '오른쪽으로'], ARR = { d: '<svg viewBox="0 0 24 24"><path d="M12 4v15m-6.500-6.500L12 19l6.500-6.500" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></svg>', r: '<svg viewBox="0 0 24 24"><path d="M4 12h15m-6.500-6.500L19 12l-6.500 6.500" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
/** 한 번 정하기. q = 몇 번째 깃발, t = 몇 번째 도전, from·to = 떠나는 수와 깃발의 수 → {d, r} */
export async function plan(q, t, from, to, S0) {
  const K = `lg.${q}.${t}`, R = K + '.go'; if (has(R)) return until(R); hands(true); let sig = '', p = ''; const ez = easeAll('⑥ 노 젓기 ' + (q + 1), () => { const N_ = Array.from({ length: 100 }, (_, i) => i + 1); S0.M.reveal(N_); __h.map?.reveal(N_); }); const D = my() >= 0 ? helm(q, t, from, to) : null; if (!TV() && !asPad()) S0.hide(true);
  const off = each(() => { const w = duty(q), a = fact(K + '.d'), b = fact(K + '.r'), z = [w, a != null, b != null].join('|'); if (`${a}|${b}` !== p) { p = `${a}|${b}`; S0.M.path(from, a, b); if (a != null || b != null) sfx('tap', { v: .5 }); } if (z !== sig) { sig = z; S0.t.innerHTML = w[0] >= 0 ? `깃발의 수는 ${mark(w[0])} 친구만 알아요!` : ''; S0.who.innerHTML = [1, 2].map((k) => `<span class="job${[0, a, b][k] != null ? ' ok' : ''}">${w[k] >= 0 ? mark(w[k]) : ''}${ARR[' dr'[k]]}<span>${JOB[k]} 몇 칸?</span><i></i></span>`).join(''); } });
  const v = await until(R, () => (fact(K + '.p') ? { d: fact(K + '.d') ?? 0, r: fact(K + '.r') ?? 0 } : null)); ez(); off(); D?.off(); hands(false); S0.hide(false); S0.t.textContent = ''; S0.who.textContent = ''; return v || { d: Math.floor(to / 10) - Math.floor(from / 10), r: to % 10 - from % 10 };
}
export const __h = { on: null };
/** 패드: 맡은 일(깃발의 수 / 아래로 몇 칸 / 오른쪽으로 몇 칸). 한 아이가 둘을 맡기도 함 */
function helm(q, t, from, to) {
  const D = desk('helm'), me = my(), K = `lg.${q}.${t}`, box = el('div', 'secs'), M = asPad() ? null : sea(known()); if (M) { M.ship(from); D.d.append(M.d); D.d.classList.add('map'); if (isEasy('⑥ 노 젓기 ' + (q + 1))) M.reveal(Array.from({ length: 100 }, (_, i) => i + 1)); } __h.map = M; D.d.append(box); let sig = ''; const val = (k) => fact(`${K}.${k}`), nag = idle(26, (n) => { const w = duty(q); if (w[0] === me) voice(n % 2 ? 'h18' : 'h28', true); else voice(n % 2 ? 'h28' : 'h27', true); });
  const go = el('button', 'go', '출발!'); go.onclick = () => { nag.go(); const a = val('d'), b = val('r'); if (a == null || b == null) { bad(go); D.msg(`${a == null ? '아래로' : '오른쪽으로'} 몇 칸 갈지 아직 정하지 않았어요.`); return; } if (!a && !b) { bad(go); D.msg('0칸이면 제자리예요. 몇 칸 갈지 다시 정해요.'); return; } sfx('go'); note({ kind: '노 젓기', target: `${from}에서 ${to}`, read: `아래 ${a}, 오른쪽 ${b}`, ok: from + a * 10 + b === to, tries: t + 1 }); put(K + '.p', 1); };
  const off = each(() => {
    const w = duty(q), z = w.map((s) => +(s === me)).join(); if (z !== sig) { sig = z; box.replaceChildren(...[0, 1, 2].filter((k) => w[k] === me).map((k) => { const s = el('div', 'sec s' + k); if (!k) { const f = el('div', 'fl'); f.append(pic('flag', '깃발'), el('b', '', String(to))); s.append(el('h3', '', '깃발의 수'), f, el('p', '', mono('친구들에게 말해 줘요! 다 정하면 출발해요.')), go); } else { const c = 'dr'[k - 1], r = el('div', 'nums'), h = el('h3'); h.innerHTML = ARR[c] + `<span>${JOB[k]} 몇 칸?</span>`; r.append(...[0, 1, 2, 3, 4, 5, 6].map((n) => { const b = el('button', 'n', String(n)); b.dataset.v = c + n; b.onclick = () => { nag.go(); sfx('tap'); put(`${K}.${c}`, n); }; return b; })); s.append(h, r); } return s; }));
      D.msg(w[0] === me ? (w.filter((s) => s === me).length > 1 ? '깃발의 수를 보고, 몇 칸 갈지 정해요.' : L.h18[1]) : `뗏목은 지금 ${from}에 있어요. 깃발의 수를 친구에게 물어봐요.`, w[0] === me ? 'h18' : null, t > 0); }
    for (const b of box.querySelectorAll('.n')) b.classList.toggle('on', val(b.dataset.v[0]) === +b.dataset.v.slice(1)); go.classList.toggle('hey', val('d') != null && val('r') != null); M?.path(from, val('d'), val('r'));
  });
  __h.on = { q, t, from, to }; return { off() { off(); nag.off(); __h.on = null; D.shut(); } };
}
