// 이 휴대폰에서 흔들기(동작 센서)가 되는지(2026-12-25 사용자: 불기와 흔들기 버튼은 안 되는 폰에서만 누를 수 있게).
// 센서 값이 진짜로 들어오면 되는 폰으로 봄(허락을 안 했거나 센서가 없으면 빈 값만 오거나 아무것도 안 옴). 되는 폰이면 <html class="can-shake">:
//   .by-shake 는 버튼처럼 안 보이는 납작한 네모 안내가 되고(그림이 저절로 까딱거림), 안 되는 폰에서는 그대로 누르는 동그란 버튼. 안에는 sense('흔들기') 로 그림과 글자를 같이(2026-12-25 사용자)
// 불기는 마이크가 켜져 있는 동안 같은 방식으로 <html class="can-blow"> · .by-blow (setBlow 를 마이크를 켜고 끄는 곳에서 부름)
import { icon } from './mini-icons.js';
/** 센서로 하는 일의 그림 + 글자. 흔들기·불기처럼 휴대폰을 쓰는 것에만(보통 버튼은 글자만) */
export const sense = (t, i = 'shake') => `<span class="sn">${icon(i)}<span>${t}</span></span>`;
export const senses = { shake: false, blow: false };
const root = typeof document === 'undefined' ? null : document.documentElement;
let n = 0;
if (root) {
  const see = (e) => { const a = e.acceleration?.x != null ? e.acceleration : e.accelerationIncludingGravity; if (a?.x == null || (!a.x && !a.y && !a.z) || ++n < 3) return; senses.shake = true; root.classList.add('can-shake'); removeEventListener('devicemotion', see); };
  addEventListener('devicemotion', see);
  document.head.append(Object.assign(document.createElement('style'), { id: 'sensecss', textContent: `
.sn { font-family: 'Kedu', 'Jua', sans-serif; position: relative; z-index: 1; display: grid; justify-items: center; gap: .12em; line-height: 1.1; word-break: keep-all; } .sn .ic { width: 1.7em !important; height: 1.7em !important; fill: currentColor; stroke: currentColor; stroke-width: 0; }
.can-shake .by-shake:not([hidden]), .can-blow .by-blow:not([hidden]) { pointer-events: none !important; display: grid !important; place-items: center; border: 0 !important; border-radius: 14px !important; background: #2a1a4066 !important; box-shadow: none !important; color: #fff !important; opacity: 1 !important; transform: none !important; animation: none !important; }
html.can-shake .by-shake:not(.shake), html.can-blow .by-blow { aspect-ratio: 1.15 !important; height: auto !important; }
.can-shake .by-shake::after, .can-blow .by-blow::after { display: none !important; }
.can-shake .by-shake .ic { animation: byshake .5s ease-in-out infinite alternate; } .can-blow .by-blow .ic { animation: byblow .7s ease-in-out infinite alternate; }
@keyframes byshake { from { transform: rotate(-16deg); } to { transform: rotate(16deg); } } @keyframes byblow { from { transform: translateX(-9%); } to { transform: translateX(12%) scale(1.08); } }` }));
}
export function setBlow(on) { senses.blow = on; root?.classList.toggle('can-blow', on); }
/** 아이폰은 누르는 순간에 허락을 물어야 함 */
export const askMotion = () => { for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) { try { E?.requestPermission?.().catch(() => {}); } catch { /* 센서 없음 */ } } };
