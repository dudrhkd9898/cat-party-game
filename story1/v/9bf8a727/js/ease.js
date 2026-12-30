// 쉬운 문제로 바꾸기: 오래 막히거나 여러 번 틀리면 단추가 나옴. 누르면 같은 것을 배우는 더 쉬운 문제로 바뀜(선생님 기록에 남음)
//  · 혼자 푸는 문제: eased(이름, 멈춤 신호, run(쉬운지, 신호)) — 바꾸면 하던 것을 멈추고 쉬운 판으로 다시 시작
//  · 함께 푸는 문제: easeAll(이름, 바뀌었을 때) — 한 명이 누르면 모두에게 바뀜. isEasy(이름) 으로 봄
//  · 선생님 화면에서도 바꿔 줄 수 있음('ez' 를 받음)
import { sfx } from './sound.js';
import { note, onNote } from './store.js';
import { on } from './net.js';
import { my, has, put, fact, each, live } from './co.js';
import { lead } from './net.js';
import { run as LV, lvl, softAll, begin, move, subject, above } from './level.js';
const $ = (i) => document.getElementById(i), now = () => performance.now();
/** 몇 초가 지나거나 몇 번 틀리면 단추가 나오는지 */
export const WAIT = { sec: 80, miss: 3 };
let cur = null; const list = [];
/** 지금 쉬운 문제를 푸는 중인지(기록에 함께 남김) */
export const mode = { easy: 0 };
onNote((o) => { if (cur && o.ok === false && o.kind !== '획순') { cur.miss++; } });
const top_ = () => { cur = list[list.length - 1] || null; paint(); };
function paint() { const b = $('ez'), v = !!cur && cur.open; if (b.hidden === v) { b.hidden = !v; document.body.classList.toggle('ez', v); if (v) { sfx('bell-pick', { v: .6 }); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } } }
setInterval(() => { if (!cur || document.hidden) return; cur.t += .5; const o = cur.open || cur.t >= WAIT.sec || cur.miss >= WAIT.miss; if (o !== cur.open) { cur.open = o; } paint(); }, 500);
function press() { const c = cur; if (!c) return; list.splice(list.indexOf(c), 1); note({ kind: '쉬운 문제', target: c.id, after: Math.round(c.t), miss: c.miss }); sfx('appear-up', { v: .6 }); top_(); if (!c.all) { const sj = subject(LV.sk); if (!above(sj)) move(sj, -1); if (LV.force) LV.force = 0; } c.go(); }
$('ez').onclick = press; on('ez', (o) => { if (o.s === my()) press(); });
/** 지금 푸는 문제를 알려 둠 → {off} */
function watch(id, go, all = false) { const c = { id, go, all, t: 0, miss: 0, open: false }; list.push(c); top_(); return { off() { const i = list.indexOf(c); if (i >= 0) { list.splice(i, 1); top_(); } }, get state() { return c; } }; }
/** sk = 배움 이름(과목을 알 수 있게. 이야기의 문제는 없어도 됨), force = 아이의 단계 대신 쓸 단계(0 쉬움, 2 도전) */
export async function eased(id, halt, run, sk = null, force = null) { LV.on++; LV.sk = sk; LV.force = force; begin(); try { return await eased_(id, halt, run); } finally { LV.on--; LV.sk = null; LV.force = null; } }
async function eased_(id, halt, run) {
  const s = my(), K = `ez.${id}.${s}`; for (;;) {
    if (!has(K) && lvl() === 0) return run(true, halt); /* 난이도가 '쉬움'이면 처음부터 쉬운 판 */ const easy = has(K); if (easy) { mode.easy++; try { return await run(true, halt); } finally { mode.easy--; } } const c = new AbortController(), stop = () => c.abort(); let sw = false; if (halt) { if (halt.aborted) stop(); else halt.addEventListener('abort', stop); }
    const E = watch(id, () => { sw = true; put(K, 1); c.abort(); }), v = await run(false, c.signal); E.off(); halt?.removeEventListener('abort', stop); if (sw && !halt?.aborted) { await new Promise((r) => setTimeout(r, 260)); continue; } return v;
  }
}
export const isEasy = (id) => has('ez.' + id);
/** 함께 푸는 문제. f() 는 쉬운 판으로 바뀌는 순간(이미 바뀌어 있으면 바로) 모든 기기에서 한 번. → 끝났을 때 부를 함수 */
export function easeAll(id, f) { let done = false; const go = () => { if (!done && has('ez.' + id)) { done = true; auto = fact('ez.' + id) === 9; if (!auto) mode.easy++; E?.off(); f?.(); } }; let auto = false; if (lead() && !has('ez.' + id) && softAll(live())) put('ez.' + id, 9); /* 9 = 난이도에 맞춰 저절로 */ const E = my() >= 0 && !has('ez.' + id) ? watch(id, () => put('ez.' + id, my() + 1), true) : null; go(); const off = each(go); return () => { off(); E?.off(); if (done) { done = false; if (!auto) mode.easy--; } }; }
/** 선생님 화면이 보는 것: 지금 무엇을 얼마나 오래 풀고 있는지 */
export const doing = () => (cur ? { id: cur.id, t: Math.round(cur.t), miss: cur.miss } : null);
void fact;
