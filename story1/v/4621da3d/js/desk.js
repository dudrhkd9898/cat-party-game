// 패드에서 푸는 화면(#desk)과 TV 의 판(#board)의 틀: 여닫기, 위에 나오는 말, 숫자판, 듣기 단추. 안은 놀이마다 새로 채움
import { el } from './talk.js';
import { sfx, voice, chatter } from './sound.js';
import { L } from './lines.js';
import { G, screen } from './stage.js';
import { each } from './co.js';
import { mono } from './ko.js';
const $ = (i) => document.getElementById(i); let gen = 0;
/** 화면을 엶. cls = 놀이 이름(꾸밈), half = 오른쪽 반만 덮어서 왼쪽에 섬이 보임. → {d, msg(글 | null, 소리 이름), shut} */
export function desk(cls, { half = false } = {}) {
  const d = $('desk'), me = ++gen, m = el('p', 'msg'); m.setAttribute('role', 'status'); d.className = cls + (half ? ' half' : ''); d.replaceChildren(m); d.hidden = false; G.cover = !half; document.body.classList.toggle('writing', half);
  return { d, m, get on() { return me === gen && !d.hidden; }, msg(t, id, quiet) { if (me !== gen) return; const s0 = t || L[id][1], s1 = mono(s0); m.textContent = s1; m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); if (!quiet) return id && s0 === s1 ? voice(id) : chatter(s1); }, shut() { if (me !== gen) return; gen++; d.hidden = true; d.replaceChildren(); G.cover = false; document.body.classList.remove('writing'); } };
}
/** TV(또는 TV 가 없을 때의 패드)에 모두 보는 판 */
export function board(cls, ...kids) { const b = $('board'); b.className = cls; b.replaceChildren(...kids); b.hidden = false; return { b, shut() { b.hidden = true; b.className = ''; b.replaceChildren(); } }; }
export const bad = (e) => { e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); };
/** 숫자판. ok(수, 적은 글) = 다 적고 눌렀을 때 */
export function numpad({ max = 3, label = '다 셌어요', ok }) {
  const d = el('div', 'npad'), out = el('b', 'nout'), K = el('div', 'nkeys'), go = el('button', 'go', label); let v = ''; const show = () => { out.textContent = v; go.disabled = !v; };
  const key = (t, f, c) => { const b = el('button', c, t); b.onclick = () => { sfx('tap', { v: .5 }); f(); show(); }; return b; }; K.append(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => key(String(n), () => { if (v.length < max) v += n; })), key('지우기', () => { v = v.slice(0, -1); }, 'del'), key('0', () => { if (v.length < max && v) v += 0; })); go.onclick = () => { if (v) ok(+v, v); }; d.append(out, K, go); show();
  return { d, out, go, clear() { v = ''; show(); }, get text() { return v; }, bad() { bad(out); v = ''; setTimeout(show, 420); } };
}
/** 다시 듣기 단추 */
export function speaker(id, label = '듣기') { const b = el('button', 'spk'); b.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.6L13 19V5L7.600 9.500z" fill="currentColor"/><path d="M16 8.500a5 5 0 0 1 0 7M18.600 5.800a9 9 0 0 1 0 12.400" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg><span>${label}</span>`; b.setAttribute('aria-label', label); b.onclick = () => voice(typeof id === 'function' ? id() : id, true); return b; }
export const pic = (src, alt = '', cls = '') => { const i = new Image(); i.src = `img/${src}.webp`; i.alt = alt; i.draggable = false; if (cls) i.className = cls; return i; };
/** 세계의 자리에 붙어 다니는 이름표(수). at() → [x, y, 높이] */
export function tagAt(text, at, cls = '') { const d = el('div', 'ntag ' + cls, text); $('tags').append(d); const off = each(() => { const [a, b] = screen(...at()); d.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-100%)`; }); return { d, off() { off(); d.remove(); } }; }
/** sec 초 동안 아무것도 하지 않으면 f(몇 번째)를 부름. go() 로 처음부터 */
export function idle(sec, f) { let t0 = performance.now(), n = 0; const h = setInterval(() => { if (document.hidden) { t0 = performance.now(); return; } if (performance.now() - t0 < sec * 1000) return; t0 = performance.now(); f(++n); }, 500); return { go() { t0 = performance.now(); }, off() { clearInterval(h); } }; }
