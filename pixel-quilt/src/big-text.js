// 파티 게임의 큰 글자(2026-12-24 사용자: 시작할 때와 끝날 때 큰 글자): 글자가 하나씩 떨어지며 통통 찌그러졌다가, 잠시 뒤 한꺼번에 튀어 나감. 숫자는 OK Mallang 글자 그림
import { en } from './en-glyph.js';
const CSS = `
.bigt { position: absolute; inset: 0; z-index: 7; display: grid; place-content: center; justify-items: center; pointer-events: none; font-family: 'Kedu', 'Jua', sans-serif; color: #fff; }
.bigt .ln { display: flex; font-size: var(--s, 15cqw); line-height: 1; white-space: pre; filter: drop-shadow(.045em 0 0 var(--k)) drop-shadow(-.045em 0 0 var(--k)) drop-shadow(0 .045em 0 var(--k)) drop-shadow(0 -.045em 0 var(--k)) drop-shadow(0 .07em 0 var(--k)); }
.bigt .ln span { display: inline-block; color: var(--c); transform-origin: 50% 100%; rotate: var(--r); animation: bigin .62s cubic-bezier(.3, 0, .3, 1) backwards; animation-delay: var(--d); }
.bigt.out .ln span { animation: bigout .28s cubic-bezier(.6, -.4, .9, .6) forwards; animation-delay: calc(var(--d) * .4); }
.bigt.low { place-content: start center; padding-top: 11cqh; }
@keyframes bigin { 0% { opacity: 0; transform: translateY(-1.5em) scale(.8, 1.35); } 38% { opacity: 1; transform: translateY(0) scale(1.28, .62); } 58% { transform: translateY(-.16em) scale(.92, 1.12); } 78% { transform: translateY(0) scale(1.06, .94); } 100% { transform: none; } }
@keyframes bigout { to { opacity: 0; transform: scale(1.5, .2); } }
@media (prefers-reduced-motion: reduce) { .bigt .ln span, .bigt.out .ln span { animation-duration: .01s; } }`;
const HUE = ['#ffd44c', '#ff9f5a', '#ff8fae', '#b79bff', '#7ec8f2', '#8fe0a0'];
/** o = {ms 보이는 시간(0 이면 지울 때까지), size(cqw), tint 한 가지 색, low 위쪽에}. 반환 = 지우기 */
export function bigText(host, text, { ms = 1100, size, tint, low = false } = {}) {
  if (!document.getElementById('bigcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'bigcss', textContent: CSS }));
  host.querySelectorAll(':scope > .bigt').forEach((e) => e.remove());
  const el = document.createElement('div'), L = [...text]; el.className = `bigt${low ? ' low' : ''}`; el.setAttribute('role', 'status'); el.setAttribute('aria-label', text); el.style.setProperty('--k', '#5a3427'); el.style.setProperty('--s', `${size ?? Math.min(17, 88 / Math.max(2, L.length))}cqw`);
  el.innerHTML = `<div class="ln">${L.map((c, i) => `<span style="--c:${tint || HUE[i % HUE.length]};--d:${(i * 0.055).toFixed(3)}s;--r:${((i % 2 ? 1 : -1) * (2 + (i * 7) % 4)).toFixed(0)}deg">${/[0-9A-Z]/.test(c) ? en(c) : c}</span>`).join('')}</div>`; host.append(el);
  let gone = false; const out = () => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 520); }; if (ms) setTimeout(out, ms); return out;
}
