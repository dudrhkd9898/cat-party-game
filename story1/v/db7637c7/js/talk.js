// 말풍선·고르기·알림. 이야기 대사는 모든 기기에서 한 줄씩 함께 넘어감: 앞장이 다 읽으면 저절로, 또는 모두 '넘기기'를 누르면 바로
import { L, WHO } from './lines.js';
import { voice, hush, sfx } from './sound.js';
import { beats } from './babble.js';
import { mono } from './ko.js';
import './store.js';
import { G } from './stage.js';
import { lead } from './net.js';
import { asPad, my, share, has, until, live, marks } from './co.js';
const $ = (i) => document.getElementById(i), wait = (ms) => new Promise((r) => setTimeout(r, ms)), now = () => performance.now();
export const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
export const talkState = { on: false, id: null, who: null, mask: null, quick: false };      // mask = 아직 누구인지 모를 때의 이름, quick = 시험할 때 기다리지 않음
let next = null; export const setFace = (w, src) => { FACE[w] = src; }; const FACE = { 치: 'img/cat-orange.webp', 섬: 'img/cat-manul.webp', 닭: 'img/w-hen.webp', 곰: 'img/w-bear.webp', 길: 'img/mill.webp', 끼: 'img/w-gull.webp', 불: 'img/w-dog.webp', 왕: 'img/w-king.webp', 모: 'img/cat-orange.webp', 갈: 'img/w-gulls.webp' };
for (const i of ['talk', 'tvcard']) $(i).addEventListener('pointerup', (e) => { e.stopPropagation(); next?.(); }); addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && next) { e.preventDefault(); next(); } });
/** 말하는 이를 카메라와 몸짓이 알 수 있게 알림 */
let onSay = () => {}; export const setOnSay = (f) => { onSay = f; };
let said = {}; export const resetSay = () => { said = {}; };
/** 1학년이 읽는 데 걸리는 시간(ms) */
const reading = (t) => 1200 + 200 * t.replace(/[^가-힣ㄱ-ㅣ0-9]/g, '').length;
/** 대사 여러 줄을 차례로 */
export async function say(...ids) {
  for (const id of ids.flat()) { const n = said[id] = (said[id] || 0) + 1, K = `s.${id}.${n}`; if (has(K)) { await until(K); continue; } await line(id, K); }
  onSay(null); talkState.on = false; $('talk').hidden = true; document.body.classList.remove('talking'); next = null; skip();
}
const skip = () => { const b = $('tvSkip'); if (!b.hidden) b.hidden = true; };
async function line(id, K) {
  const [who, text] = L[id], [nm0, col] = WHO[who], nm = talkState.mask || nm0, s = my(), box = $('talk'), txt = $('talkText'), name = $('talkName'); talkState.on = true; talkState.id = id; talkState.who = who; onSay(who, id); document.body.classList.add('talking');
  name.textContent = nm; name.style.setProperty('--c', col); box.dataset.who = who; box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); $('talkGo').classList.remove('on'); const w = $('tvWho'); if (w.dataset.w !== who + nm) { w.dataset.w = who + nm; w.src = (nm === nm0 && FACE[who]) || 'img/who.webp'; } $('tvSkip').hidden = s < 0;
  const ch = [...text], B = beats(text, who); /* 글자는 말소리와 함께 나타남 */ txt.replaceChildren(...ch.map((c) => el('span', c === ' ' ? 's' : 'c', c))); const sp = txt.children, t0 = now(); let k = 0, mine = false, started = false, end = Infinity, m = ''; next = s < 0 ? () => { if (now() - t0 > 250) end = now(); } : () => { if (mine || now() - t0 < 250) return; mine = true; share('k.' + K); sfx('tap', { v: .35, own: true }); };
  const paint = () => { const h = asPad(); if (box.hidden !== h) box.hidden = h; const u = talkState.quick ? 1e9 : (now() - t0) / 1000; while (k < sp.length && B.at[k] <= u) sp[k++].classList.add('on'); if (k >= sp.length) $('talkGo').classList.toggle('on', s >= 0); const q = marks((i) => has(`k.${K}.${i}`)); if (q !== m) { m = q; for (const e of document.querySelectorAll('.skipmk')) e.innerHTML = q; } }; G.every.push(paint);
  await until(K, () => { if (!started) { started = true; if (talkState.quick) end = now(); else voice(id).then((read) => { end = now() + (read ? 420 : Math.max(500, reading(text) - (now() - t0))); }); } const A = live(); return now() >= end || (A.length > 0 && A.every((i) => has(`k.${K}.${i}`))); });
  G.every.splice(G.every.indexOf(paint), 1); if (started) hush();
}
/** 말풍선 없이 목소리와 짧은 글만(놀이 도중). ms 동안 보임. 이 기기에서만 */
let tipT = 0; export async function tip(id, ms) { const [who, text] = L[id], b = $('tip'); b.replaceChildren(el('b', '', WHO[who][0]), el('span', '', text)); b.querySelector('b').style.setProperty('--c', WHO[who][1]); b.classList.add('on'); const me = ++tipT; if (!await voice(id)) await wait(talkState.quick ? 0 : 700 + text.length * 90); await wait(talkState.quick ? 0 : ms ?? 900); if (tipT === me) b.classList.remove('on'); }
/** 다 같이 듣는 짧은 말: TV 에서(TV 가 없으면 글은 모두, 목소리는 앞장만) */
export async function tipAll(id, ms) { if (asPad()) return; if (lead()) return tip(id, ms); const [who, text] = L[id], b = $('tip'), me = ++tipT; b.replaceChildren(el('b', '', WHO[who][0]), el('span', '', text)); b.querySelector('b').style.setProperty('--c', WHO[who][1]); b.classList.add('on'); await wait(1200 + text.length * 90); if (tipT === me) b.classList.remove('on'); }
export const tipOff = () => { tipT++; $('tip').classList.remove('on'); };
/** 단추로 고르기. L = [[글, 값, 꾸밈]…] */
export const ask = (list) => new Promise((ok) => { const b = $('asks'); b.replaceChildren(...list.map(([t, v, c]) => { const q = el('button', c || '', t); q.onclick = () => { sfx('tap', { v: .6 }); b.hidden = true; ok(v); }; return q; })); b.hidden = false; });
/** 할 일 한 줄 */
let goalId = null; export function goal(text, id = null) { const g = $('goal'); goalId = id; g.hidden = !text; if (!text) return; $('goalText').textContent = mono(text); g.classList.remove('new'); void g.offsetWidth; g.classList.add('new'); }
$('goal').onclick = () => { if (goalId) voice(goalId); };
