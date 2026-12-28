// 한 낱말을 셋이 나누어 만들기. 자음자 쓰기 · 모음자 쓰기 · 글자 맞추기(그림은 맞추는 아이만 볼 수 있어서 말로 알려 줘야 함)
// 국어 1-1 '글자 만들기 놀이': 자음자와 모음자를 나누어 맡고, 맞대어 글자를 만듦. 모음자가 오른쪽에 오는 글자와 아래에 오는 글자를 구별함
import { L, PIC } from './lines.js';
import { S, note, inkOut, inkIn } from './store.js';
import { split, writePiece, merge, cheeseInk, inkCanvas } from './write.js';
import { voice, sfx } from './sound.js';
import { el } from './talk.js';
import { wait } from './stage.js';
import { TV, my, has, fact, put, until, roles, stand, mark, each, hands } from './co.js';
import { Hangul as H } from './hangul.js';
const $ = (i) => document.getElementById(i), SIDE = new Set('ㅏㅑㅓㅕㅐㅔㅣ'), kindOf = (ch) => (SIDE.has(split(ch)[1]) ? 'side' : 'under'), JOB = ['자음자', '모음자', '맞추기'];
const drawInk = (c, L, col = '#3b2a22') => { const g = c.getContext('2d'), n = c.height; g.strokeStyle = col; g.lineWidth = n * .075; g.lineCap = g.lineJoin = 'round'; for (const s of L) { g.beginPath(); s.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x / 200 * n, y / 200 * n)); g.stroke(); } };
/** 낱자 글씨를 가운데로 모은 조각 */
const tile = (t, size = 150) => { const c = el('canvas'); c.width = c.height = size; const K = inkIn(t)[0], b = H.box(K), k = Math.min(1.5, 138 / Math.max(b.w, b.h, 40)); drawInk(c, K.map((s) => s.map(([x, y]) => [100 + (x - b.cx) * k, 100 + (y - b.cy) * k]))); return c; };

/**
 * 낱말 하나를 함께 만듦. n = 몇 번째인지(역할이 돌아감). → 글자마다 모은 글씨
 * 적는 것: w.c0 … 자음자 글씨, w.v0 … 모음자 글씨, fit = {f, c, v} 맞춘 데까지
 */
export async function build(word, n) {
  const id = word, W = [...word], J = W.map((c) => split(c)), K = 'w.' + id; const { r: R } = await roles(id, n), me = my(), job = me < 0 ? -1 : R.indexOf(me); const all = (q) => W.every((_, i) => has(`${K}.${q}${i}`));
  const ends = () => { const f = fact(K + '.fit'); return !!f && f.c.every(Boolean) && f.v.every(Boolean); }, stop = new AbortController(), offs = [];
  // 치즈가 대신: 맡은 아이가 없으면 앞장이 적음
  if (!has(K)) for (const [k, q] of ['c', 'v'].entries()) offs.push(stand(R[k], async () => { for (let i = 0; i < W.length; i++) if (!has(`${K}.${q}${i}`)) { put(`${K}.${q}${i}`, inkOut([cheeseInk(J[i][k])])); await wait(1.2); } }, 6));
  if (!has(K)) offs.push(stand(R[2], async () => { while (!stop.signal.aborted && (!all('c') || !all('v'))) await wait(.3); if (stop.signal.aborted) return; await wait(1.2); const f = { f: W.map(() => 1), c: W.map(() => 0), v: W.map(() => 0) }; for (let i = 0; i < W.length; i++) { f.c[i] = 1; put(K + '.fit', structuredClone(f)); await wait(.5); f.v[i] = 1; put(K + '.fit', structuredClone(f)); await wait(.6); } }, 3));
  const B = has(K) ? null : board(word, K, R); if (!has(K)) hands(true);
  const mine = has(K) || me < 0 || job < 0 ? null : (async () => {
    if (job < 2) { const q = 'cv'[job], open = R[2] < 0; for (let i = 0; i < W.length; i++) { if (has(`${K}.${q}${i}`)) continue; const r = await writePiece({ j: J[i][job], kind: q, pic: word, say: 'k' + word, open, quiet: i > 0, icon: open ? '' : `<span class="askmk">${mark(R[2])}<b>?</b></span>`, title: (W.length > 1 ? ['첫째', '둘째', '셋째'][i] + ' 글자의 ' : '') + JOB[job] + '를 써요', ask: open ? L.q19[1] : L[job ? 'q13' : 'q12'][1], halt: stop.signal }); if (r.stop) return; put(`${K}.${q}${i}`, inkOut([r.S])); } }
    else await fit({ word, W, J, K, R, halt: stop.signal }); if (!ends()) B?.show();
  })().catch((e) => console.error(e));
  await until(K, ends); stop.abort(); for (const f of offs) f(); await mine; if (me >= 0) hands(false); await wait(.9); B?.close(); const inks = W.map((c, i) => merge(c, inkIn(fact(`${K}.c${i}`) || '')[0], inkIn(fact(`${K}.v${i}`) || '')[0])); if (!S.words[word]) S.words[word] = inks; return inks;
}

/** 모두 보는 판(TV 에서는 처음부터, 패드에서는 내 일을 끝낸 뒤): 쓴 낱자가 나타나고 맞춘 글자가 채워짐 */
function board(word, K, R) {
  const box = $('board'), W = [...word]; let sig = ''; box.replaceChildren(); const jobs = el('div', 'jobs'), cells = el('div', 'cells'), tray = el('div', 'tray'), head = el('p', 'ask'); head.innerHTML = R[2] >= 0 ? `무엇을 만들까요? ${mark(R[2])} 친구만 알아요!` : '무엇을 만들까요?';
  const CH = JOB.map((t, k) => { const d = el('div', 'job'); d.innerHTML = (R[k] >= 0 ? mark(R[k]) : '<img src="img/cat-orange.webp" alt="치즈">') + `<span>${t}</span><i></i>`; jobs.append(d); return d; }); const C = W.map(() => { const c = el('canvas'); c.width = c.height = 200; cells.append(c); return c; }); box.append(head, jobs, cells, tray);
  const paint = () => { const f = fact(K + '.fit') || { f: [], c: [], v: [] }, got = ['c', 'v'].map((q) => W.map((_, i) => has(`${K}.${q}${i}`) ? 1 : 0)), s = JSON.stringify([f, got]); if (s === sig) return; sig = s;
    W.forEach((ch, i) => { const c = C[i], g = c.getContext('2d'); g.clearRect(0, 0, 200, 200); if (f.f[i]) { g.strokeStyle = '#b9a6c8'; g.lineWidth = 4; g.setLineDash([12, 10]); for (const [a, b, w, h] of kindOf(ch) === 'side' ? [[14, 24, 100, 152], [126, 14, 60, 172]] : [[34, 14, 132, 84], [14, 110, 172, 76]]) g.strokeRect(a, b, w, h); g.setLineDash([]); } const T = merge(ch, f.c[i] ? inkIn(fact(`${K}.c${i}`))[0] : [], f.v[i] ? inkIn(fact(`${K}.v${i}`))[0] : []); drawInk(c, T); c.classList.toggle('full', !!(f.c[i] && f.v[i])); if (f.c[i] && f.v[i] && !c.dataset.s) { c.dataset.s = 1; sfx('bell-score' + (i + 2)); } });
    tray.replaceChildren(...['c', 'v'].flatMap((q, k) => W.map((_, i) => got[k][i] && !f[q][i] ? tile(fact(`${K}.${q}${i}`), 110) : null)).filter(Boolean)); CH.forEach((d, k) => d.classList.toggle('ok', k < 2 ? got[k].every(Boolean) : f.v.length > 0 && f.v.every(Boolean) && f.c.every(Boolean))); };
  const off = each(paint); if (TV()) box.hidden = false; return { show() { box.hidden = false; }, close() { off(); box.hidden = true; } };
}

/** 글자 맞추기: 그림을 보고 친구에게 말해 줌 → 글자 틀(모음자가 오른쪽 / 아래) 고르기 → 친구가 쓴 낱자를 자리에 놓기 */
function fit({ word, W, J, K, R, halt }) {
  return new Promise((ok) => {
    const box = $('fit'), msgE = $('fMsg'), cells = $('fCells'), tray = $('fTray'); let T = fact(K + '.fit') || { f: W.map(() => 0), c: W.map(() => 0), v: W.map(() => 0) }, miss = 0, pick = null, t0 = performance.now(), nag = 0; T = structuredClone(T); box.hidden = false; document.body.classList.add('writing'); __f.on = true;
    const say = (t, id) => { msgE.textContent = t; msgE.classList.remove('pop'); void msgE.offsetWidth; msgE.classList.add('pop'); if (id) voice(id); }, tell = () => put(K + '.fit', structuredClone(T)), img = $('fPic'); img.src = `img/w-${PIC[word]}.webp`; img.dataset.w = word; $('fSay').onclick = () => { t0 = performance.now(); voice('k' + word, true); };
    const who = [0, 1].filter((k) => R[k] >= 0).map((k) => mark(R[k])).join(''); $('fTitle').innerHTML = who ? `${who} 친구에게 무엇인지 말해 주세요!` : '이 그림을 글자로 만들어요'; voice('k' + word, true).then(() => { if (who && !halt.aborted) voice('h14'); }); say(who ? '그림이 무엇인지 말해 주고, 글자의 틀을 골라요.' : '글자의 틀을 골라요.');
    const SL = W.map((ch, i) => { const c = el('div', 'cell'); c.append(el('b', '', W.length > 1 ? ['첫째', '둘째', '셋째'][i] : '')); cells.append(c); return c; }); cells.replaceChildren(...SL);
    const slots = (i) => { const c = SL[i]; c.classList.add(kindOf(W[i])); c.replaceChildren(...['c', 'v'].map((q) => { const d = el('button', 'slot ' + q); d.dataset.i = i; d.dataset.q = q; d.setAttribute('aria-label', q === 'c' ? '자음자 자리' : '모음자 자리'); d.onclick = () => { if (pick) drop(pick, d); }; if (T[q][i]) d.append(tile(fact(`${K}.${q}${i}`))); return d; })); };
    // ① 틀 고르기
    const frames = () => { const i = T.f.indexOf(0); SL.forEach((c, k) => c.classList.toggle('now', k === i)); if (i < 0) { SL.forEach((c, k) => slots(k)); tray.replaceChildren(); tray.className = ''; pieces(); return; } tray.className = 'pick'; tray.replaceChildren(...(__f.flip ^= 1, ['side', 'under']).map((k) => { const b = el('button', 'frame ' + k); b.dataset.k = k; b.setAttribute('aria-label', k === 'side' ? '모음자가 오른쪽에 오는 틀' : '모음자가 아래에 오는 틀'); b.append(el('i', 'c'), el('i', 'v')); b.onclick = () => choose(i, k, b); return b; })); if (i > 0) say(`이번에는 ${['첫째', '둘째', '셋째'][i]} 글자의 틀을 골라요.`); };
    const choose = (i, k, b) => { t0 = performance.now(); if (k !== kindOf(W[i])) { miss++; sfx('cloud', { v: .5 }); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); note({ kind: '틀', target: W[i], ok: false }); const j = J[i][1]; if (miss < 2) say(L.h16[1], 'h16'); else { say(k === 'side' ? `‘${W[i]}’의 ‘${j}’는 옆으로 길쭉해서 아래에 와요.` : `‘${W[i]}’의 ‘${j}’는 위아래로 길쭉해서 오른쪽에 와요.`); for (const q of tray.children) q.classList.toggle('hey', q !== b); } return; } note({ kind: '틀', target: W[i], ok: true, first: !miss }); miss = 0; sfx('bell-score' + (i + 1), { v: .7 }); T.f[i] = 1; tell(); slots(i); frames(); };
    // ② 낱자 놓기
    let shown = ''; const list = () => ['c', 'v'].flatMap((q, k) => W.map((_, i) => ({ q, i, j: J[i][k], id: q + i }))).filter((x) => has(`${K}.${x.id}`) && !T[x.q][x.i]), mix = (a, b) => (h(a.id) - h(b.id)), h = (s) => (s.charCodeAt(0) * 7 + s.charCodeAt(1) * 13) % 11;
    function pieces() {
      if (T.f.includes(0)) return; const A = list().sort(mix), wait_ = ['c', 'v'].flatMap((q, k) => W.map((_, i) => (has(`${K}.${q}${i}`) ? null : k))).filter((k) => k != null), sig = A.map((x) => x.id).join() + '|' + wait_.join(); if (sig === shown) return; const first = !shown; shown = sig; pick = null;
      tray.replaceChildren(...A.map((x) => { const b = el('button', 'piece'); b.append(tile(fact(`${K}.${x.id}`))); b.setAttribute('aria-label', x.j); b.dataset.j = x.j; b.x = x; drag(b); return b; }), ...wait_.map((k) => { const d = el('div', 'soon'); d.innerHTML = (R[k] >= 0 ? mark(R[k]) : '<img src="img/cat-orange.webp" alt="치즈">') + '<span>쓰는 중</span>'; return d; }));
      if (first || !A.length) say(A.length ? L.q16[1] : L.q17[1], A.length ? 'q16' : null); else sfx('get', { v: .5 });
    }
    function drag(b) { let id = null, x0 = 0, y0 = 0, far = false; b.onpointerdown = (e) => { if (id != null) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; far = false; t0 = performance.now(); try { b.setPointerCapture(id); } catch { /* 괜찮음 */ } b.classList.add('up'); }; b.onpointermove = (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.hypot(dx, dy) > 12) far = true; if (far) b.style.transform = `translate(${dx}px,${dy}px) scale(1.08)`; };
      const up = (e) => { if (e.pointerId !== id) return; id = null; b.classList.remove('up'); b.style.transform = ''; if (!far) { pick = pick === b ? null : b; for (const q of tray.children) q.classList.toggle('sel', q === pick); if (pick) sfx('tap', { v: .5 }); return; } let best = null, bd = 90; for (const s of cells.querySelectorAll('.slot')) { const r = s.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (d < bd) { bd = d; best = s; } } if (best) drop(b, best); }; b.onpointerup = up; b.onpointercancel = () => { id = null; b.classList.remove('up'); b.style.transform = ''; }; }
    function drop(b, s) {
      const x = b.x, i = +s.dataset.i, q = s.dataset.q; if (T[q][i]) return; t0 = performance.now(); const want = J[i][q === 'c' ? 0 : 1]; if (x.j === want) { const from = x.q + x.i; if (from !== q + i) { /* 같은 낱자가 두 번 나오는 낱말: 아무 데나 놓아도 됨 */ } T[q][i] = 1; s.append(tile(fact(`${K}.${from}`))); s.classList.add('got'); sfx('bell-score' + (T.c.concat(T.v).filter(Boolean).length + 1), { v: .7 }); shown = 'x'; tell(); pieces(); if (T.c.every(Boolean) && T.v.every(Boolean)) finish(); return; }
      miss++; sfx('repel', { v: .5 }); s.classList.remove('no'); void s.offsetWidth; s.classList.add('no'); note({ kind: '맞추기', target: word, read: x.j, ok: false }); if (x.q !== q) say(q === 'c' ? '거기는 자음자 자리예요.' : '거기는 모음자 자리예요.'); else { const c = q === 'c' ? x.j : J[i][0], v = q === 'v' ? x.j : J[i][1]; say(`그러면 ‘${H.join(c, v)}’가 돼요. ‘${W[i]}’가 되게 놓아 봐요.`); }
    }
    const off = each(() => { pieces(); const t = performance.now() - t0; if (t > 26000 && !nag) { nag = 1; t0 = performance.now(); note({ kind: '막힘', where: '맞추기 ' + word }); if (T.f.includes(0)) voice('h16'); else if (list().length) voice('q16'); else voice('h14'); setTimeout(() => { nag = 0; }, 9000); } });
    const close = () => { off(); box.hidden = true; __f.on = false; document.body.classList.remove('writing'); halt.removeEventListener('abort', close); ok(); }; function finish() { note({ kind: '맞추기', target: word, ok: true, first: !miss }); say('완성! 이제 맷돌을 돌려요.'); tray.replaceChildren(); }
    halt.addEventListener('abort', () => setTimeout(close, 700)); if (halt.aborted) close(); else frames();
  });
}
export const __f = { on: false, flip: 0 };      // 시험할 때 쓰는 손잡이
