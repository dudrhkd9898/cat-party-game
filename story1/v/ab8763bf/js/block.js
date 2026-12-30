// 셋이 글자 조각을 나누어 들고 한 글자 만들기(흙, 닭). 받침 자리에는 조각을 둘까지 놓을 수 있고, 놓은 차례대로 나란히 섬
// 국어 1-2 '겹받침이 있는 낱말': 받침 하나를 빠뜨리거나(닥, 흑) 차례를 바꾸는 오류. 틀린 글자를 맷돌에 넣으면 그 글자의 물건이 나옴
import './stage.js';
import { sfx, voice } from './sound.js';
import { el } from './talk.js';
import { note, inkOut } from './store.js';
import { cheeseInk, merge } from './write.js';
import { Hangul as H } from './hangul.js';
import { desk, board, pic, speaker, idle, bad } from './desk.js';
import { easeAll } from './ease.js';
import { TV, my, has, fact, put, share, until, each, hands, live, duty, mark } from './co.js';
const PAIR = { ㄹㄱ: 'ㄺ', ㄹㅂ: 'ㄼ', ㄹㅁ: 'ㄻ', ㄹㅅ: 'ㄽ', ㅂㅅ: 'ㅄ', ㄱㅅ: 'ㄳ' }, VOW = 'ㅏㅓㅗㅜㅡㅣ';
/** 낱말마다: 글자의 틀, 바른 조각, 세 사람이 나누어 드는 조각(① 첫 자음자와 그림 ② 모음자와 받침 ③ 받침) */
export const BLOCK = {
  흙: { form: 'under', c: 'ㅎ', v: 'ㅡ', f: ['ㄹ', 'ㄱ'], P: [['ㅇ', 'ㅎ', 'ㅋ'], ['ㅡ', 'ㄹ', 'ㅜ'], ['ㅂ', 'ㄱ', 'ㅁ']], hint: 'h30' },
  닭: { form: 'side', c: 'ㄷ', v: 'ㅏ', f: ['ㄹ', 'ㄱ'], P: [['ㅌ', 'ㄱ', 'ㄷ'], ['ㅓ', 'ㅏ', 'ㄹ'], ['ㄱ', 'ㅅ', 'ㅂ']], hint: 'h31' },
};
const HEAD = ['첫 자음자 조각', '모음자와 받침 조각', '받침 조각'], kindOf = (k, j) => (VOW.includes(j) ? 'v' : k ? 'f' : 'c');
/** 놓인 조각들: 자리마다 먼저 놓은 것부터(첫 자음자 하나, 모음자 하나, 받침 둘까지) */
function placed(K, W) { const A = []; W.P.forEach((p, k) => p.forEach((j, i) => { const t = fact(`${K}.p${k}${i}`); if (t) A.push({ k, i, j, z: kindOf(k, j), t }); })); A.sort((a, b) => a.t - b.t || a.k - b.k || a.i - b.i); const o = { c: [], v: [], f: [], out: [] }; for (const q of A) (o[q.z].length < (q.z === 'f' ? 2 : 1) ? o[q.z] : o.out).push(q); return o; }
/** 놓인 조각으로 된 글자. 글자가 안 되면 null */
function spell(q) { const c = q.c[0]?.j, v = q.v[0]?.j, f = q.f.map((x) => x.j); if (!c || !v) return null; const t = f.length < 2 ? f[0] || '' : PAIR[f.join('')]; return t == null ? null : H.join(c, v, t); }
const sigOf = (q) => ['c', 'v', 'f'].map((z) => q[z].map((x) => `${x.k}${x.i}`).join('+')).join('|');
/** 글자 틀 그림(패드와 TV 가 같이 씀). onTap(조각) = 놓인 조각을 눌렀을 때 */
function cell(W, onTap) {
  const d = el('div', 'gl ' + W.form), Z = Object.fromEntries(['c', 'v', 'f'].map((z) => { const e = el('div', 'gz ' + z); d.append(e); return [z, e]; })); let sig = '';
  return { d, Z, paint(q) { const s = sigOf(q); if (s === sig) return false; const was = new Set([...d.querySelectorAll('.pc')].map((e) => e.dataset.k)); sig = s; for (const z of ['c', 'v', 'f']) { Z[z].classList.toggle('two', q[z].length > 1); Z[z].replaceChildren(...q[z].map((x) => { const b = el(onTap ? 'button' : 'div', 'pc' + (was.has(`${x.k}${x.i}`) ? '' : ' new'), x.j); b.dataset.k = `${x.k}${x.i}`; if (onTap) b.onclick = () => onTap(x, b); return b; })); } return true; } };
}
/**
 * 낱말 하나를 함께 만듦. n = 몇 번째(맡은 조각이 돌아감), t = 몇 번째 도전. → {w 만든 글자(글자가 안 되면 null), why 어디가 다른지}
 * why: ok, c 첫 자음자, v 모음자, less 받침이 모자람, swap 받침 차례가 바뀜, f 받침이 다름
 */
export async function build(word, n, t) {
  const W = BLOCK[word], K = 'b.' + word, R = `${K}.r${t}`; if (has(R)) return until(R); hands(true); const me = my(), go = (s) => fact(`${K}.g${t}.${s}`), B = TV() ? big(W, K, n, t) : null, D = me >= 0 ? pad(word, W, K, n, t) : null;
  const r = await until(R, () => { const q = placed(K, W), s = sigOf(q), A = live(); if (!A.length || !q.c.length || !q.v.length || !A.every((x) => go(x) === s)) return null; const f = q.f.map((x) => x.j).join(''), F = W.f.join(''), why = q.c[0].j !== W.c ? 'c' : q.v[0].j !== W.v ? 'v' : f === F ? 'ok' : f === W.f[1] + W.f[0] ? 'swap' : f.length < 2 && F.includes(f) ? 'less' : 'f'; return { w: spell(q), why, f }; });
  note({ kind: '글자 조각', target: word, read: r.w || '글자가 안 됨', ok: r.why === 'ok', tries: t + 1 }); B?.off(); D?.off(r.why === 'ok'); hands(false); return r;
}
/** 다 만들었으면 아이마다 글씨 대신 조각으로 된 글자를 남김 */
export const madeInk = (word) => { const W = BLOCK[word]; return inkOut([merge(word, cheeseInk(W.c), cheeseInk(W.v), ...W.f.map(cheeseInk))]); };
/** TV: 가운데에 글자 틀 하나. 조각은 저마다 패드에 있음 */
function big(W, K, n, t) {
  const C = cell(W), who = el('p', 'ask'), rd = el('div', 'jobs'), B = board('block', el('h2', '', '힘을 합쳐서 한 글자를 만들어요'), C.d, rd, who); document.body.classList.add('chart'); let s0 = '', s1 = '';
  const off = each(() => { const q = placed(K, W), A = live(), s = sigOf(q); if (C.paint(q)) sfx('land', { v: .5 }); const r = A.map((x) => `${x}${fact(`${K}.g${t}.${x}`) === s ? 1 : 0}`).join(); if (r !== s0) { s0 = r; rd.innerHTML = A.map((x) => `<div class="job${fact(`${K}.g${t}.${x}`) === s ? ' ok' : ''}">${mark(x)}<i></i></div>`).join(''); } const w = duty(n); if (w.join() !== s1) { s1 = w.join(); who.innerHTML = w[0] >= 0 ? `그림은 ${mark(w[0])} 친구만 볼 수 있어요` : ''; } }); return { off() { off(); B.shut(); document.body.classList.remove('chart'); } };
}
/** 패드: 왼쪽에 함께 채우는 글자, 오른쪽에 내 조각 */
function pad(word, W, K, n, t) {
  const D = desk('block'), me = my(), key = (k, i) => `${K}.p${k}${i}`, my_ = (k) => duty(n)[k] === me, L0 = el('div', 'lft'), R0 = el('div', 'trays'), foot = el('div', 'foot'), go = el('button', 'go', '맷돌에 넣기'), rd = el('span', 'marks'); let sig = '', rs = '', lastQ = null;
  const C = cell(W, (x, b) => { nag.go(); if (my_(x.k)) { sfx('swish', { v: .5 }); put(key(x.k, x.i), 0); } else { bad(b); D.msg('친구가 놓은 조각이에요. 바꾸고 싶으면 친구에게 말해요.'); } }); go.append(rd); L0.append(C.d); foot.append(go); D.d.append(L0, R0, foot);
  const set = (k, i) => { nag.go(); const q = placed(K, W), z = kindOf(k, W.P[k][i]); if (fact(key(k, i))) { put(key(k, i), 0); sfx('swish', { v: .5 }); return; } if (z !== 'f') { for (const o of q[z]) if (my_(o.k)) put(key(o.k, o.i), 0); } else if (q.f.length > 1) { const mineF = q.f.find((o) => my_(o.k)); if (!mineF) { sfx('cloud', { v: .4 }); D.msg('받침 자리가 꽉 찼어요. 친구 조각을 빼야 놓을 수 있어요.'); return; } put(key(mineF.k, mineF.i), 0); } const top = Math.max(0, ...[...q.c, ...q.v, ...q.f].map((x) => x.t)); put(key(k, i), top + 1); sfx('land', { v: .7 }); navigator.vibrate?.(25); };
  /** 눌러도 되고, 글자 틀로 끌어다 놓아도 됨 */
  const drag = (b, f) => { let id = null, x0 = 0, y0 = 0, far = false; b.onpointerdown = (e) => { if (id != null || b.classList.contains('used')) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; far = false; try { b.setPointerCapture(id); } catch { /* 괜찮음 */ } b.classList.add('up'); }; b.onpointermove = (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.hypot(dx, dy) > 12) far = true; if (far) b.style.transform = `translate(${dx}px,${dy}px) scale(1.08)`; }; const up = (e) => { if (e.pointerId !== id) return; id = null; b.classList.remove('up'); b.style.transform = ''; const r = C.d.getBoundingClientRect(), m = 40; if (e.type === 'pointerup' && (!far || (e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m))) f(); }; b.onpointerup = up; b.onpointercancel = up; b.onclick = (e) => { if (e.detail === 0) f(); }; };
  go.onclick = () => { const q = placed(K, W); nag.go(); if (!q.c.length || !q.v.length) { bad(go); D.msg(!q.c.length ? '첫 자음자가 아직 없어요.' : '모음자가 아직 없어요.'); return; } share(`${K}.g${t}`, sigOf(q)); sfx('tap'); if (live().length > 1) D.msg('좋아요! 친구들도 누르면 맷돌에 들어가요.'); };
  const nag = idle(28, (k) => { if (k % 2) voice('k' + word, true); else if (t > 0) D.msg(null, W.hint); else if (my_(0)) D.msg(null, 'h14'); });
  const off = each(() => {
    const w = duty(n).map((s, k) => (s === me ? k : -1)).filter((k) => k >= 0); if (w.join() !== sig) { sig = w.join(); R0.replaceChildren(...w.map((k) => { const d = el('div', 'tray k' + k), row = el('div', 'row'); const h = el('h3', '', HEAD[k]); d.append(h, row); if (k === 0) { const f = el('div', 'see'); f.append(pic(word === '흙' ? 'w-soil' : 'w-hen', word), speaker('k' + word)); d.prepend(f); } row.append(...W.P[k].map((j, i) => { const b = el('button', 'pc', j); b.dataset.k = `${k}${i}`; b.setAttribute('aria-label', j); drag(b, () => set(k, i)); return b; })); return d; })); if (!t) D.msg(w.includes(0) ? '이 그림을 친구들에게 말해 줘요. 내 조각을 글자에 놓아요.' : '무슨 글자인지 이야기하고, 내 조각을 글자에 놓아요.', null, true); lastQ = null; }
    const q = placed(K, W), s = sigOf(q); for (const o of q.out) if (my_(o.k)) { put(key(o.k, o.i), 0); sfx('repel', { v: .4 }); }      // 둘이 한꺼번에 놓아 넘친 조각은 돌아옴
    if (C.paint(q) || lastQ !== s) { const first = lastQ == null; lastQ = s; for (const b of R0.querySelectorAll('.pc')) { const [k, i] = b.dataset.k; b.classList.toggle('used', !!fact(key(k, i))); } for (const b of C.d.querySelectorAll('.pc')) b.classList.toggle('mine', my_(+b.dataset.k[0])); if (!first) nag.go(); go.classList.toggle('hey', !!q.c.length && !!q.v.length && q.f.length > 0); }
    const r = live().map((x) => `${x}${fact(`${K}.g${t}.${x}`) === s ? 1 : 0}`).join(); if (r !== rs) { rs = r; rd.innerHTML = live().map((x) => mark(x, fact(`${K}.g${t}.${x}`) === s ? 'on' : '')).join(''); go.classList.toggle('dn', fact(`${K}.g${t}.${me}`) === s); }
  });
  /** 세 번째 도전부터는 맞게 놓인 자리를 알려 주고, 쓸 일이 없는 조각을 흐리게 함 */
  const dim = () => { for (const b of R0.querySelectorAll('.pc')) { const j = b.textContent, k = +b.dataset.k[0]; if (![W.c, W.v, ...W.f].includes(j) || (k === 0 && j !== W.c)) b.classList.add('dim'); } }; if (t >= 2) setTimeout(dim, 300); const ez = easeAll('③ ' + word, () => setTimeout(() => { if (!D.on) return; dim(); D.msg('쓸 조각만 남겨 두었어요. 어디에 놓을까요?'); }, 350));
  __b.on = { word, W, K, n, t }; return { off(done) { ez(); off(); nag.off(); __b.on = null; if (done) D.msg('완성! 이제 맷돌을 돌려요.', null, true); D.shut(); } };
}
export const __b = { on: null, placed, sigOf, kindOf };      // 시험할 때 쓰는 손잡이
