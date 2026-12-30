// 모두에게 잠깐 보이는 소식(위쪽 띠)과, 놀이에서 점수를 크게 보여 주는 글
import { el } from './talk.js';
const $ = (i) => document.getElementById(i); let nt = 0, pt = 0;
export const pic = (id, c = '') => { const i = new Image(); i.src = `img/g-${id}.webp`; i.alt = ''; i.draggable = false; if (c) i.className = c; return i; };
/** 소식. L = 넣을 것들(글자는 굵게), sec 초 동안 */
export function news(L, sec = 5.2) { const n = $('news'); clearTimeout(nt); n.replaceChildren(); for (const q of L.filter(Boolean)) { if (typeof q !== 'string') n.append(q); else if (q[0] === '<') n.insertAdjacentHTML('beforeend', q); else n.append(el('b', '', q)); } n.hidden = false; n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); nt = setTimeout(() => { n.hidden = true; }, sec * 1000); }
/** 가운데에 크게: 큰 글과 작은 글 */
export function shout(big, small = '', sec = 1.7, cls = '') { const n = $('shout'); clearTimeout(pt); n.className = cls; n.replaceChildren(el('b', '', big), el('span', '', small)); n.hidden = false; void n.offsetWidth; n.classList.add('boing'); pt = setTimeout(() => { n.hidden = true; }, sec * 1000); return new Promise((ok) => setTimeout(ok, sec * 1000)); }
export const hush = () => { $('shout').hidden = true; };
