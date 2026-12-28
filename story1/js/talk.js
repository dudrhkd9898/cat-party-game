// 말풍선·고르기·알림. 화면을 누르면 다음으로
import { L, WHO } from './lines.js';
import { voice, hush, sfx } from './sound.js';
const $ = (i) => document.getElementById(i), wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
let next = null; export const talkState = { on: false, id: null, who: null, mask: null, quick: false };      // mask = 아직 누구인지 모를 때의 이름
$('talk').addEventListener('pointerup', (e) => { e.stopPropagation(); next?.(); }); addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && next) { e.preventDefault(); next(); } });
/** 대사 여러 줄을 차례로. 말하는 이를 카메라와 몸짓이 알 수 있게 onSay 로 알림 */
export let onSay = () => {}; export const setOnSay = (f) => { onSay = f; };
export async function say(...ids) {
  const box = $('talk'), txt = $('talkText'), name = $('talkName'); talkState.on = true; box.hidden = false; document.body.classList.add('talking');
  for (const id of ids.flat()) {
    const [who, text] = L[id], [nm0, col] = WHO[who], nm = talkState.mask || nm0; talkState.id = id; talkState.who = who; name.textContent = nm; name.style.setProperty('--c', col); box.dataset.who = who; onSay(who, id); box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); $('talkGo').classList.remove('on');
    const ch = [...text]; txt.replaceChildren(...ch.map((c) => el('span', c === ' ' ? 's' : 'c', c))); const sp = txt.children; let k = 0, done = false; const all = () => { for (const s of sp) s.classList.add('on'); done = true; $('talkGo').classList.add('on'); }, v = voice(id);
    await new Promise((ok) => { let t0 = performance.now(); const tick = () => { if (done) return; const n = talkState.quick ? 999 : Math.floor((performance.now() - t0) / 42); while (k < n && k < sp.length) sp[k++].classList.add('on'); if (k >= sp.length) all(); else requestAnimationFrame(tick); }; next = () => { if (!done) { if (talkState.quick || performance.now() - t0 > 160) all(); return; } next = null; ok(); }; tick(); });
    sfx('tap', { v: .35 }); hush(); await v;
  }
  onSay(null); talkState.on = false; box.hidden = true; document.body.classList.remove('talking');
}
/** 말풍선 없이 목소리와 짧은 글만(놀이 도중). ms 동안 보임 */
let tipT = 0; export async function tip(id, ms) { const [who, text] = L[id], b = $('tip'); b.replaceChildren(el('b', '', WHO[who][0]), el('span', '', text)); b.querySelector('b').style.setProperty('--c', WHO[who][1]); b.classList.add('on'); const me = ++tipT; if (!await voice(id)) await wait(talkState.quick ? 0 : 700 + text.length * 90); await wait(talkState.quick ? 0 : ms ?? 900); if (tipT === me) b.classList.remove('on'); }
export const tipOff = () => { tipT++; $('tip').classList.remove('on'); };
/** 단추로 고르기. L = [[글, 값, 꾸밈]…] */
export const ask = (list) => new Promise((ok) => { const b = $('asks'); b.replaceChildren(...list.map(([t, v, c]) => { const q = el('button', c || '', t); q.onclick = () => { sfx('tap', { v: .6 }); b.hidden = true; ok(v); }; return q; })); b.hidden = false; });
/** 할 일 한 줄 */
let goalId = null; export function goal(text, id = null) { const g = $('goal'); goalId = id; g.hidden = !text; if (!text) return; $('goalText').textContent = text; g.classList.remove('new'); void g.offsetWidth; g.classList.add('new'); }
$('goal').onclick = () => { if (goalId) voice(goalId); };
