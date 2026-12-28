// 2챕터의 국어 문제 넷(글자 하나 바꾸기. 국어 1-2 의 5단원): ① 가운데 낱말 찾기(혼자) ④ 공에서 문까지(함께) ⑦ 곰이 쓴 쪽지(혼자) ⑨ 빈 창고 채우기(함께)
// 규칙: 한 번에 한 자리(첫 자음자, 모음자, 받침 가운데 하나)만 바꿈. 두 자리를 한꺼번에 바꾸는 오류(지도서 216쪽)는 몇 자리가 바뀌었는지 보여 줌
import { G } from './stage.js';
import { sfx, voice } from './sound.js';
import { el, goal } from './talk.js';
import { L } from './lines.js';
import { note, inkOut, inkIn, S as SAVE, save } from './store.js';
import { writeWord, inkCanvas, split, typeInk } from './write.js';
import { desk, board, speaker, idle, bad, pic } from './desk.js';
import { slabs } from './count.js';
import { TV, my, has, fact, put, share, until, each, hands, live, kids, duty, mark, solo, key, X, SHAPE } from './co.js';
import { cast } from './net.js';
import { eased, easeAll, isEasy } from './ease.js';
const ms = (t) => new Promise((r) => setTimeout(r, t));
export const __w2 = { note: null, fill: null };      // 시험할 때 쓰는 손잡이
export const SLOT = ['첫 자음자', '모음자', '받침'];
/** 두 글자에서 다른 자리들 */
export const diff = (a, b) => { const x = split(a), y = split(b); return x && y ? [0, 1, 2].filter((i) => x[i] !== y[i]) : [0, 1, 2]; };
/** 조사: j('공', '은', '는') → '‘공’은' */
export const j = (w, a, b) => { const c = split(w[w.length - 1]); return `‘${w}’${c && c[2] ? a : b}`; }, ro = (w) => { const c = split(w[w.length - 1]); return `‘${w}’${c && c[2] && c[2] !== 'ㄹ' ? '으로' : '로'}`; };
/** 글자 돌 하나. p = 그림 이름 */
export const stone = (w, p, cls = '') => { const d = el('div', 'stn ' + cls); if (p) d.append(pic(p)); d.append(el('b', '', w)); return d; }, arrow = () => { const i = el('i', 'arw'); return i; };
const row = (...k) => { const d = el('div', 'stones'); d.append(...k); return d; };
/** 바뀐 자리를 말로 */
const slots = (D) => D.map((i) => SLOT[i]).join('와 ').replace('받침와', '받침과');

// ───────── ① 가운데 낱말 찾기 ─────────
/** 아이마다 [처음, 가운데(맞는 낱말들), 끝, 처음 그림, 끝 그림] */
export const MID = [['벌', ['별'], '벽', 'w-bee', 'w-wall'], ['솜', ['몸'], '못', 'w-cotton', 'w-nail'], ['공', ['통', '곱'], '톱', 'w-ball', 'w-saw']];
export async function middle(fill) {
  const close = slabs('저마다 가운데 낱말을 찾는 중', (s) => { const v = fact('solo.mid.' + s); if (!v) return null; const c = inkCanvas(inkIn(v.t), 110); c.dataset.w = v.w; return c; });
  const v = await solo({ id: 'mid', fill, wait: '찾았어요! 친구들을 기다려요', run: (halt_) => eased('① 가운데 낱말', halt_, async (easy, halt) => { const [a, T, b, pa, pb] = MID[my()], D0 = diff(a, T[0])[0], r = await writeWord({ targets: T, head: row(stone(a, pa), arrow(), stone('?', null, 'ask'), arrow(), stone(b, pb)), title: easy ? `${j(a, '에서', '에서')} ${SLOT[D0]}만 바꿔 봐요. ${L['Rh3' + my()][1]}` : `${j(a, '에서', '에서')} ${ro(b)} 가는 길에 있는 낱말은?`, ask: easy ? `${SLOT[D0]} 자리만 바꾸면 돼요.` : '한 번에 한 자리만 바꿀 수 있어요.', lead: easy ? 'Rh3' + my() : 'Rh1', steps: easy ? ['Rf' + (D0 + 1)] : ['Rh2', 'Rh3' + my()], focus: 'ㅂㅁㅌ', halt, wrong: (t) => midWhy(a, t, b) }); return r.stop ? null : { w: r.word, t: inkOut(r.S) }; }) });
  hands(false); close(); return v;
}
function midWhy(a, t, b) {
  const x = diff(a, t), y = diff(t, b); if (!x.length) return { t: `${j(a, '은', '는')} 그대로예요. 한 자리를 바꿔 봐요.` }; if (!y.length) return { t: `한꺼번에 ${ro(b)} 갈 수는 없어요. 가운데 낱말이 있어야 해요.` };
  if (x.length > 1) return { t: `${j(a, '에서', '에서')} ${j(t, '은', '는')} ${slots(x)}, ${x.length === 2 ? '두' : '세'} 자리가 바뀌었어요. 한 자리만 바꿔요.` }; if (y.length > 1) return { t: `${SLOT[x[0]]}만 잘 바꿨어요! 그런데 ${j(t, '에서', '에서')} ${ro(b)} 가려면 ${y.length === 2 ? '두' : '세'} 자리를 바꿔야 해요.` }; return { t: `${j(t, '은', '는')} 뜻이 없는 말이에요. 다른 자리를 먼저 바꿔 봐요.` };
}

// ───────── ④ 공에서 문까지 ─────────
export const CHAIN = [{ w: '공', p: 'w-ball' }, { w: '곰', id: 'Re1', p: 'w-bear' }, { w: '몸', id: 'Re2', p: 'w-body' }, { w: '목', id: 'Re3', p: 'w-neck' }, { w: '묵', id: 'Re4', p: 'w-jelly' }, { w: '문', id: 'Re5', p: 'w-door' }];
/** 이 낱말을 쓸 아이: 차례대로. 자리를 비우면 다음 아이가 */
const writer = (k) => { const A = live(), s = fact('w.' + k); return !A.length ? -1 : s != null && A.includes(s) ? s : A[(k - 1) % A.length]; };
const line = (k) => row(...CHAIN.slice(0, k).slice(-2).flatMap((c, i) => (i ? [arrow(), stone(c.w, c.p)] : [stone(c.w, c.p)])), arrow(), stone('?', null, 'ask'));
/** k 번째 낱말 하나를 씀 → 그 낱말의 글씨. 쓰는 아이의 패드에는 수수께끼가 안 나오고, 친구들이 읽어 줌 */
export async function link(k) {
  const K = 'ln.' + k; if (has(K)) return until(K); hands(true); const me = my(), B = TV() ? chainBoard(k) : null; let role = null, stop = null, D = null, busy = Promise.resolve(); /* 앞의 쓰기 화면이 닫힌 다음에 새로 엶 */ const E = '④ ' + CHAIN[k].w, ez = easeAll(E);
  const quit = () => { stop?.abort(); stop = null; D?.off(); D = null; }, off = each(() => { if (me < 0 || has(K) || fact('an.' + k)) return; const w = writer(k), r = w === me ? 'write' + isEasy(E) : 'read' + w; if (r === role) return; role = r; quit(); if (w === me) { stop = new AbortController(); const q = stop.signal; busy = busy.then(() => (q.aborted ? null : pen(k, q, isEasy(E)))); } else D = riddle(k, w); });
  const v = await until(K, () => { const A = live(); if (fact('w.' + k) == null && A.length) put('w.' + k, A[(k - 1) % A.length]); return fact('an.' + k); }); ez(); off(); quit(); B?.off(); goal(null); hands(false); return v;
}
async function pen(k, halt, easy = false) {
  const { w, id } = CHAIN[k], a = CHAIN[k - 1].w, alone_ = live().length < 2, D = diff(a, w)[0], r = await writeWord({ targets: [w], head: line(k), title: easy ? `${SLOT[D]}만 바꿔요. ${L[id][1]}` : alone_ ? L[id][1] : '친구가 읽어 주는 수수께끼의 답을 써요', ask: `${j(a, '에서', '에서')} 한 자리만 바꿔요.`, lead: alone_ || easy ? id : 'Rf0', help: { [w]: id }, steps: ['Rf' + (D + 1)], focus: 'ㅁㄱㄴ', halt, wrong: (t) => { const x = diff(a, t); if (!x.length) return { t: `${j(a, '은', '는')} 그대로예요. 한 자리를 바꿔 봐요.` }; if (x.length > 1) return { t: `${j(t, '은', '는')} ${slots(x)}, ${x.length === 2 ? '두' : '세'} 자리가 바뀌었어요. ${j(a, '에서', '에서')} 한 자리만 바꿔요.` }; return { t: `${j(t, '도', '도')} 한 자리만 바꿨어요! 그런데 수수께끼의 답은 아니에요.` }; } });
  if (r.stop || halt.aborted) return; put('an.' + k, { w: r.word, s: my(), t: inkOut(r.S) });
}
/** 수수께끼를 읽어 주는 패드 */
function riddle(k, w) {
  const D = desk('riddle'), c = el('div', 'rcard'), b = el('button', 'cheer', '힘내!'); let t = 0; c.append(el('p', '', L[CHAIN[k].id][1]), speaker(CHAIN[k].id)); b.insertAdjacentHTML('afterbegin', mark(w)); b.onclick = () => { if (performance.now() - t < 1500) return; t = performance.now(); sfx('bell-pick', { v: .6 }); cast({ k: 'c', s: w, w: 'cheer' }); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }; D.d.append(line(k), c, b); const nag = idle(28, () => voice(CHAIN[k].id, true)); D.m.innerHTML = `${mark(w)} 친구에게 이 수수께끼를 읽어 줘요`; return { off() { nag.off(); D.shut(); } };
}
/** TV: 지금까지 이어 온 낱말 */
function chainBoard(k) {
  const g = el('div', 'stones big'); CHAIN.forEach((c, i) => { if (i) g.append(arrow()); g.append(i < k ? stone(c.w, c.p) : stone('?', null, i === k ? 'ask' : 'ask dim')); }); const who = el('p', 'ask'), B = board('chain', el('h2', '', '한 번에 한 자리만 바꿔요'), g, who); let sig = null;
  const off = each(() => { const w = writer(k); if (w === sig) return; sig = w; who.innerHTML = w < 0 ? '' : live().length > 1 ? `${mark(w)} 친구가 써요. 수수께끼는 다른 친구의 패드에 있어요!` : `수수께끼를 듣고 써요`; }); return { off() { off(); B.shut(); } };
}

// ───────── ⑦ 곰이 쓴 쪽지 ─────────
/** 아이마다 쪽지 하나: 글, 틀린 글자의 자리, 바른 글자, 읽는 소리, 틀린 글자일 때와 고쳤을 때의 그림 */
export const NOTES = [{ s: '밤하늘에 벌이 반짝인다.', i: 5, w: '별', id: 'Rg1', ok: 'Rg4', hint: 'Rg7' }, { s: '곰이 물을 열었다.', i: 3, w: '문', id: 'Rg2', ok: 'Rg5', hint: 'Rg8' }, { s: '감에 물고기가 산다.', i: 0, w: '강', id: 'Rg3', ok: 'Rg6', hint: 'Rg9' }];
export async function fixNotes(fill) {
  const close = slabs('저마다 곰의 쪽지를 고치는 중', (s) => { const v = fact('solo.note.' + s); return v ? inkCanvas(inkIn(v), 110) : null; });
  const v = await solo({ id: 'note', fill, wait: '쪽지를 고쳤어요! 친구들을 기다려요', run: (halt_) => eased('⑦ 곰의 쪽지', halt_, async (easy, halt) => { const n = my(), N = NOTES[n]; if (!fact('fd.' + n) && !easy) { if (!await findBad(N, halt)) return null; share('fd'); } const a = N.s[N.i], r = await writeWord({ targets: [N.w], head: row(stone(a), arrow(), stone('?', null, 'ask')), title: '곰이 쓰려던 글자를 써요', line: [...N.s].map((c, i) => (i === N.i ? '□' : c)).join(''), ask: `${j(a, '에서', '에서')} 한 자리만 바꾸면 돼요.`, lead: easy ? N.hint : 'Rg0', steps: [N.hint, 'Rf' + (diff(a, N.w)[0] + 1)], focus: 'ㅂㅁㄱ', halt, wrong: (t) => { const x = diff(a, t); return x.length > 1 ? { t: `${j(t, '은', '는')} ${slots(x)}, ${x.length === 2 ? '두' : '세'} 자리가 바뀌었어요. ${j(a, '에서', '에서')} 한 자리만 바꿔요.` } : !x.length ? { t: `${j(a, '은', '는')} 그대로예요. 한 자리를 바꿔 봐요.` } : { t: `${j(t, '을', '를')} 넣어서 다시 읽어 봐요. 말이 되나요?` }; } }); return r.stop ? null : inkOut(r.S); }) });
  hands(false); close(); return v;
}
/** 쪽지에서 틀린 글자를 찾아 누름 */
function findBad(N, halt) {
  return new Promise((ok) => {
    const D = desk('note'), p = el('div', 'memo'), t = el('p', ''); let miss = 0, shut = false; const C = [...N.s].map((c, i) => { if (c === ' ') { t.append(' '); return null; } const b = el(/[가-힣]/.test(c) ? 'button' : 'span', '', c); if (b.tagName === 'BUTTON') b.onclick = () => tap(i, b); return b; });
    N.s.split(' ').forEach((w, k, A) => { const o = A.slice(0, k).reduce((a, q) => a + q.length + 1, 0), q = el('span', 'wd'); q.append(...[...w].map((c, i) => C[o + i])); if (k) t.append(' '); t.append(q); }); p.append(pic('w-bear', '곰'), t, speaker(N.id, '읽어 주기')); D.d.append(p); __w2.note = { N, C }; const nag = idle(22, () => voice(N.id, true));
    const tap = (i, b) => { if (shut) return; nag.go(); if (i === N.i) { note({ kind: '틀린 글자', target: N.s[N.i], read: N.s[i], ok: true, tries: miss + 1 }); b.classList.add('hit'); sfx('get'); shut = true; D.msg(null, 'Ri3', true); setTimeout(() => end(true), 900); return; } miss++; note({ kind: '틀린 글자', target: N.s[N.i], read: N.s[i], ok: false, tries: miss }); sfx('cloud', { v: .5 }); bad(b); if (miss < 3) D.msg(`${j(N.s[i], '은', '는')} 괜찮아요. 소리 내어 읽고 이상한 낱말을 찾아봐요.`); else { C[N.i].parentElement.classList.add('hey'); D.msg('이 낱말이 이상해요. 어느 글자일까요?'); } };
    const end = (v) => { nag.off(); D.shut(); __w2.note = null; halt.removeEventListener('abort', stop); ok(v); }, stop = () => { shut = true; end(false); }; halt.addEventListener('abort', stop); if (halt.aborted) stop(); else { D.msg('곰의 쪽지에 이상한 글자가 하나 있어요. 찾아서 눌러요.', 'Ri2'); }
  });
}

// ───────── ⑨ 빈 창고 채우기 ─────────
export const BASE = ['감', '볼'], BPIC = { 감: 'w-gam', 볼: 'w-cheek' };
/** 바로 인정하는 낱말(처음 낱말마다 첫 자음자·모음자·받침을 바꾼 것). 여기에 없는 것은 친구들에게 물어봄 */
export const WORDS9 = { 감: ['담밤잠삼참남땀쌈암함짬맘탐캄', '곰금검김굼', '강각갓값간갑갈가'], 볼: ['돌솔골꼴올톨홀놀졸콜몰롤폴쫄', '발벌별불벨빌', '복봄봉본봇보북'.replace('북', '')] };
const job = (b, k) => `${b}${k}`, JOBS = BASE.flatMap((b, i) => [0, 1, 2].map((k) => [i, k]));
/** 셋이 맡은 자리만 바꿔 낱말 여섯을 만듦. onWord({w, s, b, k}) 는 모든 기기에서 */
export async function fillStore(onWord) {
  if (has('full')) { for (const [b, k] of JOBS) { const v = fact('fl.' + job(b, k)); if (v) onWord(v, true); } return until('full'); } hands(true); const me = my(), seen = new Set(), B = TV() ? fillBoard() : null; let cur = null, stop = null, asked = '', busy = Promise.resolve(); const ez = easeAll('⑨ 빈 창고', () => { for (const [b, k] of JOBS) { const J = job(b, k), w = WORDS9[BASE[b]][k][0]; if (b === 1 && !has('fl.' + J) && me >= 0) put('fl.' + J, { w, s: 3, b, k, t: inkOut(typeInk(w)) }); } });
  const mine = () => JOBS.filter(([b, k]) => duty(0)[k] === me && !has('fl.' + job(b, k)));
  const off = each(() => { for (const [b, k] of JOBS) { const J = job(b, k), v = fact('fl.' + J); if (v && !seen.has(J)) { seen.add(J); onWord(v); } } if (me < 0) return; const m = mine()[0], J = m ? job(...m) : ''; if (J !== (cur || '')) { cur = J || null; stop?.abort(); stop = null; if (m) { stop = new AbortController(); const q = stop.signal; busy = busy.then(() => (q.aborted ? null : one(m[0], m[1], q))); goal(null); } else goal('내가 맡은 낱말을 다 만들었어요!'); } const q = question(me); if ((q?.id || '') !== asked) { asked = q?.id || ''; ballot(q); } });
  await until('full', () => JOBS.every(([b, k]) => has('fl.' + job(b, k)))); await ms(400); ez(); off(); stop?.abort(); ballot(null); goal(null); for (const [b, k] of JOBS) if (!seen.has(job(b, k))) { const v = fact('fl.' + job(b, k)); if (v) onWord(v); } B?.off(); hands(false);
}
async function one(b, k, halt) {
  const a = BASE[b], J = job(b, k); __w2.fill = { a, k }; const parts = el('div', 'parts3'); SLOT.forEach((n, i) => { const d = el('span', i === k ? 'on' : '', n); parts.append(d); });
  const h = row(stone(a, BPIC[a]), arrow(), stone('?', null, 'ask')); h.append(parts); let hint = 0;
  const r = await writeWord({ n: 1, head: h, title: `${j(a, '의', '의')} ${SLOT[k]}만 바꿔서 창고에 넣을 낱말을 만들어요`, lead: 'Rj' + (k + 1), about: a, halt, onHelp: () => { const W = [...WORDS9[a][k]].slice(0, 5), P = split(W[hint++ % W.length]); return k === 0 ? `첫 자음자 자리에 ${P[0]}을 넣어 볼까요?`.replace(/([ㄱ-ㅎ])을/, (_, c) => c + '을') : k === 1 ? `모음자 자리에 ${P[1]}를 넣어 볼까요?` : P[2] ? `받침 자리에 ${P[2]}을 넣어 볼까요?` : '받침을 빼면 무슨 낱말이 될까요?'; },
    judge: async (t, like, tell) => {
      const W = [...WORDS9[a][k]]; if (!W.includes(t)) { const w = W.find(like); if (w) t = w; } const x = diff(a, t); if (!x.length) return { t: `${j(a, '은', '는')} 그대로예요. ${SLOT[k]}만 바꿔 봐요.` }; if (x.length > 1) return { t: `${j(t, '은', '는')} ${slots(x)}, ${x.length === 2 ? '두' : '세'} 자리가 바뀌었어요. ${SLOT[k]}만 바꿔요.` }; if (x[0] !== k) return { t: `${j(t, '은', '는')} ${SLOT[x[0]]}가 바뀌었어요. 나는 ${SLOT[k]}를 맡았어요.`.replace('받침가', '받침이').replace('받침를', '받침을') }; if (W.includes(t)) return { ok: t };
      return (await vouch(J, t, halt, tell)) ? { ok: t } : { t: `맷돌이 고개를 갸웃해요. ${j(t, '은', '는')} 어떤 낱말인지 모르겠대요. 다른 낱말을 써 볼까요?` };
    } });
  __w2.fill = null; if (r.stop || halt.aborted) return; if (!SAVE.words[r.word]) { SAVE.words[r.word] = r.S; save(); } put('fl.' + J, { w: r.word, s: my(), b, k, t: inkOut(r.S) });
}
/** 목록에 없는 낱말: 맷돌이 뜻을 묻고, 다른 친구가 모두 '있는 낱말이야!'라고 하면 인정 */
async function vouch(J, t, halt, tell) {
  const me = my(), id = `${J}.${X.keys(key(`aq.${J}.`)).length}`, F = () => live().filter((s) => s !== me); put('aq.' + id, { w: t, s: me }); if (!F().length) { tell(`맷돌이 물어요. ${j(t, '은', '는')} 무슨 뜻이야? 뜻을 말해 봐요.`); await ms(3200); note({ kind: '새 낱말', read: t, ok: true, by: 0 }); return true; }
  tell(`맷돌이 물어요. ${j(t, '은', '는')} 무슨 뜻이야? 친구들에게 뜻을 말해 줘요.`); const t0 = performance.now(); let v = null; while (v == null) { await ms(120); if (halt.aborted) return false; const A = F().map((s) => fact(`av.${id}.${s}`)); if (A.some((q) => q === 0)) v = false; else if (A.every((q) => q === 1)) v = true; else if (performance.now() - t0 > 45000) v = A.some((q) => q === 1); }
  put('aq.' + id, { w: t, s: me, end: 1 }); note({ kind: '새 낱말', read: t, ok: v, by: F().length }); return v;
}
/** 아직 대답하지 않은 물음 */
const question = (me) => { for (const K of X.keys(key('aq.'))) { const v = X.get(K), id = K.slice(key('aq.').length); if (v && !v.end && v.s !== me && fact(`av.${id}.${me}`) == null) return { ...v, id }; } return null; };
function ballot(q) {
  const b = document.getElementById('ballot'); b.hidden = !q; if (!q) return; const y = el('button', 'go', '있는 낱말이야!'), n = el('button', '', '처음 들어 봐'), h = el('p', ''); h.innerHTML = `${mark(q.s)} 친구가 만든 낱말 <b>${q.w}</b><br>이런 낱말이 있나요?`; for (const [e, v] of [[y, 1], [n, 0]]) e.onclick = () => { sfx('tap'); put(`av.${q.id}.${my()}`, v); b.hidden = true; }; b.replaceChildren(h, y, n); sfx('bell-pick'); navigator.vibrate?.(40);
}
/** TV: 창고 선반 여섯 칸 */
function fillBoard() {
  const g = el('div', 'shelf'), who = el('p', 'ask'), C = JOBS.map(([b, k]) => { const d = el('div', 'slot'); d.dataset.j = job(b, k); g.append(d); return d; }), B = board('fill', el('h2', '', '맡은 자리만 바꿔서 창고를 채워요'), el('div', 'cols3'), g, who); const H = B.b.querySelector('.cols3'); let sig = '';
  const off = each(() => { const w = duty(0), s = w.join() + JOBS.map(([b, k]) => (has('fl.' + job(b, k)) ? 1 : 0)).join('') + X.keys(key('aq.')).map((q) => (X.get(q)?.end ? 1 : 0)).join(''); if (s === sig) return; sig = s; H.replaceChildren(el('i'), ...SLOT.map((n, k) => { const d = el('div', 'hd'); d.innerHTML = `${w[k] >= 0 ? mark(w[k]) : ''}<span>${n}</span>`; return d; })); g.style.setProperty('--n', 3); C.forEach((d, i) => { const [b, k] = JOBS[i], v = fact('fl.' + job(b, k)); if (v && !d.classList.contains('ok')) { d.classList.add('ok'); d.replaceChildren(inkCanvas(inkIn(v.t), 110)); sfx('get', { v: .7 }); } }); const q = X.keys(key('aq.')).map((x) => X.get(x)).find((v) => v && !v.end); who.innerHTML = q ? `${mark(q.s)} ‘${q.w}’은(는) 무슨 뜻일까요?`.replace(/’은\(는\)/, split(q.w)?.[2] ? '’은' : '’는') : ''; });
  for (const [i, b] of BASE.entries()) g.insertBefore(stone(b, BPIC[b]), C[i * 3]); return { off() { off(); B.shut(); } };
}
void G; void kids; void SHAPE;
