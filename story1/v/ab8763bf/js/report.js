// 보고서: 아이마다 무엇을 어떻게 틀렸는지 모아 보충할 부분을 보여 줌. 저장(vault.js)의 푼 기록만 보고 만듦
import { V, coinsOf } from './vault.js';
import { BOOK, SKILL, problem } from './book.js';
import { inkIn } from './store.js';
import { q as Q, jo } from './ko.js';
import { leafCanvas } from './leaf.js';
const DAY = 864e5, WHY = { dir: '방향이 반대', order: '차례가 다름', merge: '두 획을 이어 씀', shape: '모양이 다름', more: '획이 더 많음' };
/** 셋이 함께 낸 답은 한 아이의 실력으로 보지 않고 따로 셈 */
const JOINT = new Set(['글자 조각', '가장 많은 수', '갈매기 떼', '창문', '함께']);
const SIDE = new Set(['획순', '도움', '막힘', '듣기', '글자 돌', '자유', '시작', '쉬운 문제', '오독', '새 낱말', '열 개 묶기']);
/** 한 아이의 기록을 문제마다 묶음. from = 이때부터 */
export function study(k, from = 0) {
  const L = (V.notes[k] || []).filter((o) => o.t >= from).sort((a, b) => a.t - b.t), T = {}, stroke = {}; let easy = 0, stuck = 0;
  for (const o of L) {
    if (o.kind === '획순') { if (!o.ok) { const s = stroke[o.target] ??= { n: 0, why: {} }; s.n++; s.why[o.why] = (s.why[o.why] || 0) + 1; } continue; } const p = problem(o.ch, o.st); if (!p) continue; const key = `${o.ch}|${p[0]}|${SIDE.has(o.kind) ? '' : (o.q || o.kind) + (o.target ?? '')}|${Math.floor(o.t / DAY)}`;
    if (o.kind === '쉬운 문제') { easy++; (T[`e|${o.ch}|${p[0]}`] ??= { side: 1, p, ch: o.ch, easy: 0 }).easy++; continue; } if (o.kind === '막힘') { stuck++; continue; } if (o.kind === '도움') { (T[`h|${o.ch}|${p[0]}`] ??= { side: 1, p, ch: o.ch, help: 0 }).help = ((T[`h|${o.ch}|${p[0]}`]).help || 0) + 1; continue; }
    if (o.kind === '오독') { const back = L.filter((x) => x.t <= o.t && x.kind === '쓰기' && x.read === o.read && x.ok === false).pop(); if (back) back.mis = 1; continue; } if (SIDE.has(o.kind)) continue;
    const t = T[key] ??= { p, ch: o.ch, st: p[0], sk: o.sk || p[5], target: o.target, kind: o.kind, joint: JOINT.has(o.kind) || !!o.joint, bad: [], ok: false, e: 0, t: o.t, t1: o.t }; t.t1 = o.t; if (o.e) t.e = 1; if (o.f) t.f = 1; if (o.l != null) t.l = Math.min(t.l ?? 2, o.l); if (o.ok) { t.ok = true; t.ink = o.s || t.ink; } else if (o.ok === false) t.bad.push(o);
  }
  const A = Object.values(T).filter((t) => !t.side); for (const t of A) { t.bad = t.bad.filter((o) => !o.mis); const n = t.bad.length; t.score = t.e ? .3 : !t.ok ? .1 : n === 0 ? 1 : n === 1 ? .7 : n === 2 ? .45 : .25; if (t.l === 0 && !t.e) t.score *= .6; }
  const S = {}; for (const t of A) { if (t.f && t.ok && !t.bad.length) continue; /* 스스로 고른 쉬운 문제(얕은 곳 낚시)를 맞힌 것은 실력으로 셈하지 않음 */ const s = S[t.sk] ??= { sk: t.sk, L: [], joint: [], sum: 0 }; if (t.joint) s.joint.push(t); else { s.L.push(t); } }
  for (const s of Object.values(S)) { const M = s.L.length ? s.L : s.joint; s.few = s.L.length < 2; s.avg = M.reduce((a, t) => a + t.score, 0) / (M.length || 1); s.first = s.L.filter((t) => t.score === 1).length; s.wrong = s.L.reduce((a, t) => a + t.bad.length, 0); s.easy = s.L.filter((t) => t.e).length; s.lv = s.avg >= .8 ? 2 : s.avg >= .5 ? 1 : 0; s.help = Object.values(T).filter((t) => t.help && t.p[5] === s.sk).reduce((a, t) => a + t.help, 0); }
  return { L, A, S: Object.values(S).sort((a, b) => a.lv - b.lv || a.avg - b.avg), stroke, easy, stuck, n: A.length };
}
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
function ink(s, size = 54) { const W = inkIn(s), c = el('canvas'), g = c.getContext('2d'); c.width = size * 2 * W.length; c.height = size * 2; c.style.height = size + 'px'; g.strokeStyle = '#3b2a22'; g.lineWidth = size * .12; g.lineCap = g.lineJoin = 'round'; W.forEach((B, k) => B.forEach((s_) => { g.beginPath(); s_.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((k + x / 200) * size * 2, y / 200 * size * 2)); g.stroke(); })); return c; }
const LV = ['보충이 필요해요', '조금 더 해 봐요', '잘해요'], show = (v) => (v == null || v === '' ? '' : Array.isArray(v) ? v.join(', ') : String(v));
/** 틀린 답 하나를 말로 */
const wrongText = (t, o) => { const a = show(t.target), b = show(o.read); if (o.why && /[가-힣]/.test(o.why)) return `${a ? a + ' → ' : ''}${b}${b ? ' ' : ''}(${o.why})`; if (o.kind === '쓰기') return `${Q(a, '을', '를')} ${Q(b, '으로', '로')} 씀`; return a ? `${a} → ${b}` : b; };
/** 보충할 것 한 줄(선생님이 먼저 볼 요약) */
export function summary(k, from = 0) { const R = study(k, from), low = R.S.filter((s) => s.lv < 2 && !s.few); if (!R.n) return '아직 푼 문제가 없어요.'; if (!low.length) return '고르게 잘하고 있어요.'; return low.slice(0, 3).map((s) => SKILL[s.sk]?.n || s.sk).join(', '); }
/** 한 아이의 보고서 화면 */
export function sheet(k, from = 0) {
  const K = V.kids[k], R = study(k, from), box = el('article', 'rep'), head = el('header'); head.append(el('h2', '', K.nick), el('p', '', R.n ? `푼 문제 ${R.n}개 · 쉬운 문제로 바꾼 것 ${R.easy}번 · 30초 넘게 멈춘 것 ${R.stuck}번 · 코인 ${coinsOf(k)}개` : '아직 푼 문제가 없어요.')); box.append(head); if (!R.n) return box;
  const low = R.S.filter((s) => s.lv < 2), A = el('section', 'need'); A.append(el('h3', '', '먼저 보충하면 좋은 것')); if (!low.length) A.append(el('p', '', '고르게 잘하고 있어요. 지금은 따로 보충할 것이 보이지 않아요.')); else for (const s of low.slice(0, 3)) { const i = SKILL[s.sk], d = el('div', 'tip lv' + s.lv); d.append(el('b', '', i?.n || s.sk), el('span', '', s.few ? '푼 문제가 적어서 아직 확실하지 않아요. ' : ''), el('p', '', i?.tip || '')); A.append(d); } box.append(A);
  const B = el('section'); B.append(el('h3', '', '배운 것마다')); const tb = el('table'), th = el('tr'); for (const t of ['배운 것', '어떤가요', '한 번에 맞힘', '틀린 횟수', '도움']) th.append(el('th', '', t)); tb.append(th); for (const s of [...R.S].sort((a, b) => (SKILL[a.sk]?.s || '').localeCompare(SKILL[b.sk]?.s || '') || a.avg - b.avg)) { const i = SKILL[s.sk], r = el('tr'), n = el('td'); n.append(el('b', '', i?.n || s.sk), el('small', '', i?.at || '')); const v = el('td'); if (s.L.length) { const u = el('span', 'lv lv' + s.lv, s.few ? '아직 몰라요' : LV[s.lv]); if (s.few) u.className = 'lv'; v.append(u); } else v.append(el('span', 'lv', '함께 푼 것만 있어요')); r.append(n, v, el('td', '', s.L.length ? `${s.first} / ${s.L.length}` : '-'), el('td', '', s.L.length ? String(s.wrong) : '-'), el('td', '', [s.help ? `도움말 ${s.help}번` : '', s.easy ? `쉬운 문제 ${s.easy}번` : ''].filter(Boolean).join(', ') || '-')); tb.append(r); } B.append(tb); box.append(B);
  const W = R.A.filter((t) => t.bad.length && !t.joint).sort((a, b) => b.t1 - a.t1); if (W.length) { const C = el('section'); C.append(el('h3', '', '이렇게 틀렸어요')); for (const t of W.slice(0, 40)) { const d = el('div', 'miss'), l = el('div'); l.append(el('small', '', `${t.ch}챕터 ${t.p[1]}`)); const seen = new Set(), P = el('p'); for (const o of t.bad) { const x = wrongText(t, o); if (seen.has(x)) continue; seen.add(x); P.append(el('span', '', x)); } l.append(P); d.append(l); const K_ = t.bad.filter((o) => o.s).slice(-3); if (K_.length) { const g = el('div', 'inks'); for (const o of K_) g.append(ink(o.s)); d.append(g); } C.append(d); } box.append(C); }
  const Z = Object.entries(R.stroke).sort((a, b) => b[1].n - a[1].n); if (Z.length) { const D = el('section'); D.append(el('h3', '', '획의 차례를 다시 볼 낱자')); const g = el('div', 'jamo'); for (const [j, s] of Z.slice(0, 10)) { const w = Object.entries(s.why).sort((a, b) => b[1] - a[1])[0][0]; const d = el('div'); d.append(el('b', '', j), el('small', '', `${WHY[w] || ''} ${s.n}번`)); g.append(d); } D.append(g); box.append(D); }
  const F = (V.notes[k] || []).filter((o) => o.kind === '글쓰기' && o.pg && o.t >= from).sort((a, b) => b.t - a.t); if (F.length) { const E = el('section'); E.append(el('h3', '', '직접 쓴 글과 그림')); for (const o of F.slice(0, 12)) { const f = el('figure'), i = leafCanvas(o.pg, o.dr); i.setAttribute('role', 'img'); i.setAttribute('aria-label', o.target || '직접 쓴 글'); f.append(i, el('figcaption', '', `${o.ch}챕터 · ${o.target || ''}`)); E.append(f); } box.append(E); }
  return box;
}
export { jo };
