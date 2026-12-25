// 이 휴대폰에서 흔들기(동작 센서)가 되는지(2026-12-25 사용자: 불기와 흔들기 버튼은 안 되는 폰에서만 누를 수 있게).
// 센서 값이 진짜로 들어오면 되는 폰으로 봄(허락을 안 했거나 센서가 없으면 빈 값만 오거나 아무것도 안 옴). 되는 폰이면 <html class="can-shake">:
//   .by-shake 버튼은 눌리지 않는 그림이 되고(흔들라는 뜻으로 저절로 까딱거림), 안 되는 폰에서는 그대로 누르는 버튼.
// 불기는 마이크가 켜져 있는 동안 같은 방식으로 <html class="can-blow"> · .by-blow (setBlow 를 마이크를 켜고 끄는 곳에서 부름)
export const senses = { shake: false, blow: false };
const root = typeof document === 'undefined' ? null : document.documentElement;
let n = 0;
if (root) {
  const see = (e) => { const a = e.acceleration?.x != null ? e.acceleration : e.accelerationIncludingGravity; if (a?.x == null || (!a.x && !a.y && !a.z) || ++n < 3) return; senses.shake = true; root.classList.add('can-shake'); removeEventListener('devicemotion', see); };
  addEventListener('devicemotion', see);
  document.head.append(Object.assign(document.createElement('style'), { id: 'sensecss', textContent: `
.can-shake .by-shake, .can-blow .by-blow { pointer-events: none !important; background: #0002 !important; box-shadow: inset 0 0 0 3px #fff7 !important; }
.can-shake .by-shake :is(.ic, .tx) { animation: byshake .5s ease-in-out infinite alternate; } .can-blow .by-blow :is(.ic, .tx) { animation: byblow .7s ease-in-out infinite alternate; }
@keyframes byshake { from { transform: rotate(-16deg); } to { transform: rotate(16deg); } } @keyframes byblow { from { transform: translateX(-9%); } to { transform: translateX(12%) scale(1.08); } }` }));
}
export function setBlow(on) { senses.blow = on; root?.classList.toggle('can-blow', on); }
/** 아이폰은 누르는 순간에 허락을 물어야 함 */
export const askMotion = () => { for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) { try { E?.requestPermission?.().catch(() => {}); } catch { /* 센서 없음 */ } } };
