// 미니게임을 하는 동안의 휴대폰 화면(2026-12-23, 구성만: 조이스틱과 버튼의 모양은 비주얼 단계에서). 왼쪽 조이스틱, 오른쪽 버튼 하나 또는 둘(둘째는 작게).
// TV 가 보내는 view.mini = {id, s: 'how'(시연, 준비 단추) | 'play', btn: {t 글, cd 다시 쓸 때까지 초, of 전체 초, hot 지금 눌러야 함}, btn2 둘째 버튼, up: 위로 휘두르기만 버튼으로 침, bz: [번호, 진동]}
// 보내는 것: {t:'in', id, x, y}(바뀔 때만, 1초에 30번까지) · {t:'hit', id, sw: 휘둘렀는지, n: 2 면 둘째 버튼} · 준비 = {t:'act', id, v:'ready'}
import { mix } from './pad-view.js';
import { inside } from './land.js';
import { createMotion } from './game/motion.js';
export const MINI_CSS = `
.mn { --me: #2f6f86; --side: calc(5cqmax + max(env(safe-area-inset-left), env(safe-area-inset-right), env(safe-area-inset-top), env(safe-area-inset-bottom))); position: absolute; inset: 0; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; background: var(--me); color: #fff; font: 20px/1.35 'Kedu', 'Jua', sans-serif; text-align: center; word-break: keep-all; }
.mn .who { position: absolute; left: var(--side); top: 6cqmin; font-size: 24px; line-height: 1; }
.mn .stick, .mn .act { position: absolute; bottom: 9cqmin; touch-action: none; }
.mn .stick { left: var(--side); width: min(58cqmin, 30cqmax); aspect-ratio: 1; border-radius: 50%; background: #0003; }
.mn .knob { position: absolute; left: 30%; top: 30%; width: 40%; height: 40%; border-radius: 50%; background: #fff4da; }
.mn .act { right: var(--side); width: min(50cqmin, 27cqmax); aspect-ratio: 1; padding: 0 8px; border: 0; border-radius: 50%; background: #fff4da; color: #5a3427; font: 27px/1.15 'Kedu', 'Jua', sans-serif; overflow: hidden; -webkit-tap-highlight-color: transparent; }
.mn .act.two { right: calc(var(--side) + min(50cqmin, 27cqmax) + 2cqmax); width: min(32cqmin, 17cqmax); font-size: 20px; }
.mn .act i { position: absolute; inset: auto 0 0; height: 0; background: #0002; }
.mn .act span { position: relative; }
.mn .act.hot { background: #5a3427; color: #fff4da; }
.mn .act:active { transform: scale(.95); }
.mn .ok { position: absolute; left: 50%; top: 30cqmin; transform: translateX(-50%); min-width: 25cqmax; min-height: 64px; border: 0; border-radius: 34px; background: #fff4da; color: #5a3427; font: 27px/1.15 'Kedu', 'Jua', sans-serif; touch-action: manipulation; }
.mn .ok:disabled { opacity: .55; }
.mn .cap { position: absolute; left: 0; right: 0; top: -26px; font: 18px/1.2 'Jua', sans-serif; }
.mn.play .cap, .mn.play .ok { display: none; }`;
export function createMini(el, send) {
  el.classList.add('mn'); el.innerHTML = `<div class="who"></div><button class="ok">준비</button><div class="stick" aria-label="조이스틱"><div class="cap">움직이기</div><div class="knob"></div></div><button class="act two" hidden><i></i><span></span></button><button class="act one"><i></i><span></span></button>`;
  const $ = (s) => el.querySelector(s), stick = $('.stick'), knob = $('.knob'), B = [$('.one'), $('.two')], ok = $('.ok'), mo = createMotion({ onJump: () => { if (on && v?.up) hit(true); } });
  let v = null, pid = null, x = 0, y = 0, sent = [0, 0], sentT = 0, timer = 0, bz = 0, swing = 0, on = false;
  const flush = () => { timer = 0; if (v?.s !== 'play' || (x === sent[0] && y === sent[1])) return; sent = [x, y]; sentT = performance.now(); send({ t: 'in', id: v.id, x, y }); };
  const aim = (nx, ny) => { x = Math.round(nx * 50) / 50; y = Math.round(ny * 50) / 50; if (!timer) timer = setTimeout(flush, Math.max(0, 33 - (performance.now() - sentT))); };
  const move = (e) => { const [px, py, w] = inside(stick, e.clientX, e.clientY), R = w / 2; let dx = (px - R) / R, dy = (py - R) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`; aim(dx, -dy); };
  const drop = () => { pid = null; knob.style.transform = ''; aim(0, 0); };
  stick.onpointerdown = (e) => { e.preventDefault(); pid = e.pointerId; try { stick.setPointerCapture(pid); } catch { /* 없음 */ } move(e); };
  stick.onpointermove = (e) => { if (e.pointerId === pid) move(e); };
  stick.onpointerup = stick.onpointercancel = (e) => { if (e.pointerId === pid) drop(); };
  const hit = (sw, n) => { if (v?.s === 'play') { send({ t: 'hit', id: v.id, sw, n }); navigator.vibrate?.(12); } };
  B.forEach((b, i) => { b.onpointerdown = (e) => { e.preventDefault(); hit(false, i + 1); }; b.onkeydown = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) hit(false, i + 1); }; });
  ok.onclick = () => { ok.disabled = true; send({ t: 'act', id: v.id, v: 'ready' }); };
  addEventListener('devicemotion', (e) => { const r = mo.read(e); if (!on || !r || v?.up || r.mag <= 16) return; const n = performance.now(); if (n - swing > 600) { swing = n; hit(true); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && pid != null) drop(); });
  return {
    show(view) {
      const m = view.mini, fresh = !v || v.id !== m.id || v.s !== m.s; v = m; on = true; el.style.setProperty('--me', view.color);
      if (fresh) { el.classList.toggle('play', m.s === 'play'); $('.who').innerHTML = `${mix(`${view.slot + 1}P`)} ${mix(view.name)}`; sent = [0, 0]; if (m.s === 'play' && (x || y)) aim(x, y); }
      ok.disabled = !!m.ready; ok.textContent = m.ready ? '기다리는 중' : '준비';
      [m.btn, m.btn2].forEach((b, i) => { const act = B[i], bar = act.children[0]; act.hidden = !b; if (!b) return; act.children[1].textContent = b.t; act.classList.toggle('hot', !!b.hot); bar.getAnimations().forEach((a) => a.cancel()); if (b.cd > 0) bar.animate([{ height: `${(b.cd / b.of) * 100}%` }, { height: '0%' }], { duration: b.cd * 1000 }); });      // 다시 쓸 때까지 남은 만큼 가려져 있다가 걷힘
      if (m.bz && m.bz[0] !== bz) { bz = m.bz[0]; navigator.vibrate?.(m.bz[1]); }
    },
    sleep() { if (!on) return; on = false; pid = null; x = y = 0; knob.style.transform = ''; v = null; },
  };
}
