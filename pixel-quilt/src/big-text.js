// 색은 어디서나 노랑-주황 하나(2026-12-24 사용자: 알록달록하면 촌스러움)
// 파티 게임의 큰 글자(2026-12-24 사용자: 시작할 때와 끝날 때 큰 글자): 글자가 하나씩 떨어지며 통통 찌그러졌다가, 잠시 뒤 한꺼번에 튀어 나감. 숫자는 OK Mallang 글자 그림
import { setTimeout } from './pause.js';
import { en } from './en-glyph.js';
const CSS = `
.bigt { position: absolute; inset: 0; z-index: 7; display: grid; place-content: center; justify-items: center; pointer-events: none; font-family: 'Kedu', 'Jua', sans-serif; color: #fff; }
.bigt .ln { display: flex; font-size: var(--s, 15cqw); line-height: 1; white-space: pre; filter: drop-shadow(.026em 0 0 #fff) drop-shadow(-.026em 0 0 #fff) drop-shadow(0 .026em 0 #fff) drop-shadow(0 -.026em 0 #fff) drop-shadow(.036em 0 0 var(--k)) drop-shadow(-.036em 0 0 var(--k)) drop-shadow(0 .036em 0 var(--k)) drop-shadow(0 -.036em 0 var(--k)) drop-shadow(0 .07em 0 var(--k)); }
.bigt .ln span { display: inline-block; padding: .1em .02em; margin: -.1em 0; background: linear-gradient(180deg, var(--a) 22%, var(--c) 52%, var(--b) 84%); -webkit-background-clip: text; background-clip: text; color: transparent; paint-order: stroke; transform-origin: 50% 100%; rotate: var(--r); animation: bigin .62s cubic-bezier(.3, 0, .3, 1) backwards; animation-delay: var(--d); }
.bigt.out .ln span { animation: bigout .28s cubic-bezier(.6, -.4, .9, .6) forwards; animation-delay: calc(var(--d) * .4); }
.bigt.low { place-content: start center; padding-top: 11cqh; }
@keyframes bigin { 0% { opacity: 0; transform: translateY(-1.5em) scale(.8, 1.35); } 38% { opacity: 1; transform: translateY(0) scale(1.28, .62); } 58% { transform: translateY(-.16em) scale(.92, 1.12); } 78% { transform: translateY(0) scale(1.06, .94); } 100% { transform: none; } }
@keyframes bigout { to { opacity: 0; transform: scale(1.5, .2); } }
@media (prefers-reduced-motion: reduce) { .bigt .ln span, .bigt.out .ln span { animation-duration: .01s; } }`;
const INK = '--a:#fff3a0;--c:#ffc21f;--b:#f5761a'; let gid = 0;
/** 숫자·영어는 그림이라 그라데이션을 그림 안에 넣음 */
const glyph = (ch) => { const id = `bigg${gid++}`; return en(ch).replace('fill="currentColor">', `fill="url(#${id})" style="${INK}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".08" style="stop-color:var(--a)"/><stop offset=".5" style="stop-color:var(--c)"/><stop offset=".95" style="stop-color:var(--b)"/></linearGradient></defs>`); };
/** o = {ms 보이는 시간(0 이면 지울 때까지), size(cqw), low 위쪽에}. 반환 = 지우기 */
export function bigText(host, text, { ms = 1100, size, low = false } = {}) {
  if (!document.getElementById('bigcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'bigcss', textContent: CSS }));
  host.querySelectorAll(':scope > .bigt').forEach((e) => e.remove());
  const el = document.createElement('div'), L = [...text]; el.className = `bigt${low ? ' low' : ''}`; el.setAttribute('role', 'status'); el.setAttribute('aria-label', text); el.style.setProperty('--k', '#4a1d86'); el.style.setProperty('--s', `${size ?? Math.min(low ? 13 : 17, (low ? 56 : 88) / Math.max(2, L.length))}cqw`);
  el.innerHTML = `<div class="ln">${L.map((c, i) => `<span style="${INK};--d:${(i * 0.055).toFixed(3)}s;--r:${((i % 2 ? 1 : -1) * (2 + (i * 7) % 4)).toFixed(0)}deg">${/[0-9A-Z]/.test(c) ? glyph(c) : c}</span>`).join('')}</div>`; host.append(el);
  let gone = false; const out = () => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 520); }; if (ms) setTimeout(out, ms); return out;
}
