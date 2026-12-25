// 자석 버튼(2026-12-25 사용자: N과 S가 스위칭된다는 그림으로): 빨강 N · 파랑 S 가 반씩 든 원판. 위에 온 쪽이 지금 내 극이고, 누르면 반 바퀴 돌아 둘이 자리를 바꿈
import { en } from './en-glyph.js';
import { addCss } from './ui-look.js';
const CSS = `
.pole { position: absolute; inset: 0; z-index: 0; border-radius: 50%; }
.pole .disc { position: absolute; inset: 10%; border-radius: 50%; overflow: hidden; transform: rotate(var(--turn, 0deg)); transition: transform .42s cubic-bezier(.3, 1.7, .5, 1); background: linear-gradient(#f2544b 0 47%, #fff6e6 47% 53%, #3d86ee 53%); }
.pole .disc b { position: absolute; left: 50%; width: 34%; height: 30%; margin-left: -17%; display: grid; place-items: center; color: #fff; font-size: calc(var(--px, 120px) * .27); line-height: 1; transform: rotate(calc(-1 * var(--turn, 0deg))) scale(var(--z)); transition: transform .42s cubic-bezier(.3, 1.7, .5, 1); }
.pole .disc .n { top: 11%; } .pole .disc .s { bottom: 11%; } .pole .n { --z: 1.3; } .pole .s { --z: .72; } .pole.south .n { --z: .72; } .pole.south .s { --z: 1.3; }
.pole::before { content: ''; position: absolute; z-index: 1; inset: 10%; border-radius: 50%; background: linear-gradient(#fff0 53%, #1d133066 53%), radial-gradient(60% 34% at 40% 14%, #ffffffa0, #fff0); pointer-events: none; }
.pole svg.arr { position: absolute; z-index: 2; inset: 0; width: 100%; height: 100%; fill: none; stroke: #5a3427; stroke-width: 5.5; stroke-linecap: round; stroke-linejoin: round; filter: none; }
.pole svg.arr .w { stroke: #fff6e6; stroke-width: 11; }`;
const A = 'M9 63A43 43 0 0 1 9 37M4 44 9 35 17 41M91 37A43 43 0 0 1 91 63M96 56 91 65 83 59';
/** 버튼 안을 채움. box = 크기를 잴 버튼(b 가 그 안의 칸일 때). set(극 1 = N · -1 = S) */
export function createPole(b, box = b) {
  addCss('pole', CSS); b.innerHTML = `<span class="pole"><span class="disc"><b class="n">${en('N')}</b><b class="s">${en('S')}</b></span><svg class="arr" viewBox="0 0 100 100" aria-hidden="true"><path class="w" d="${A}"/><path d="${A}"/></svg></span>`;
  const e = b.firstChild; let was = 0, turn = 0;
  return { set(pole) { e.style.setProperty('--px', `${box.clientWidth || 120}px`); if (pole === was) return; turn = was ? turn + 180 : pole > 0 ? 0 : 180; was = pole; e.style.setProperty('--turn', `${turn}deg`); e.classList.toggle('south', pole < 0); } };
}
