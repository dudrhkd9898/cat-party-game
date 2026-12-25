// 단독 페이지에서 말판과 똑같은 휴대폰 조작 화면(pad-mini.js)으로 하기(2026-12-25): 게임 화면 위에 겹쳐 그리고, 누른 것을 휴대폰이 보낸 것처럼 게임에 넘긴다. 컴퓨터는 키보드로도.
//   방향키·WASD 움직임(레버·조준) · 스페이스·K 첫 버튼 · L·쉬프트 둘째 버튼 · 종이배 노는 왼쪽·오른쪽 방향키
import { createMini, MINI_CSS } from './pad-mini.js';
import { feed, take, zero } from './board-mini.js';
import { INFO } from './mini-hud.js';
import { performance } from './pause.js';
import './senses.js';
const CSS = `
#pad.over { position: absolute; inset: 0; width: auto !important; height: auto !important; padding: 0; background: none; border: 0; overflow: hidden; pointer-events: none; container-type: size; z-index: 3; }
#pad.over .mn { background: none; pointer-events: none; } #pad.over .mn > * { pointer-events: auto; } #pad.over .who, #pad.over .cap { display: none; }
#pad.over .stick, #pad.over .act, #pad.over .bar, #pad.over .oars { opacity: .82; } #pad.over .act:active { opacity: 1; }
#pad.over .stick { width: min(46cqmin, 26cqmax); } #pad.over .act { width: min(36cqmin, 20cqmax); } #pad.over .act.two { width: min(28cqmin, 16cqmax); right: calc(var(--side) + min(36cqmin, 20cqmax) + 2cqmax); } #pad.over .aiming .act.two { right: var(--side); width: min(36cqmin, 20cqmax); }
#pad.over .aim { inset: 0; background: none !important; box-shadow: none !important; font-size: 0; } #pad.over .act { z-index: 2; } #pad.over .oars { inset: 46cqmin var(--side) 5cqmin; grid-template-columns: 19cqmax 19cqmax; justify-content: space-between; } #pad.over .mic { top: 14cqmin; }
#pad.over .bar.h { bottom: 4cqmin; width: 30cqmax; height: 21cqmin; } #pad.over .bar.v { bottom: 5cqmin; margin-left: 0; width: 21cqmin; height: 62cqmin; } #pad.over .bar b { width: 19cqmin; height: 19cqmin; margin: -9.5cqmin; }
#pad.over canvas { width: 34cqmax; opacity: .92; }`;
/** team 에 내 고양이 me 의 조작을 붙임. 반환 = 닫기 */
export function soloPad(pad, team, me) {
  if (!document.getElementById('solopadcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'solopadcss', textContent: MINI_CSS + CSS }));
  const info = INFO[team.game], look = team.look[me], q = zero(), off = [], keys = new Set(), box = document.createElement('div'); pad.innerHTML = ''; pad.append(box); pad.classList.add('over'); box.style.cssText = 'position:absolute;inset:0'; let key = '', at = [], m = null, mapT = 0;
  const mini = createMini(box, (e) => feed(q, e)), show = (x) => mini.show({ color: look.color, slot: look.slot, name: look.name, mini: { id: 1, ...x } }), on = (n, f) => { addEventListener(n, f); off.push(() => removeEventListener(n, f)); };
  const K = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', ' ': 'act', k: 'act', enter: 'act', l: 'act2', shift: 'act2' }, move = () => { q.x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); q.y = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0); };
  on('keydown', (e) => { const k = K[e.key?.toLowerCase()]; if (!k || !m) return; if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; keys.add(k); if (k === 'act') { q.act = true; q.hold = true; } else if (k === 'act2') q.act2 = true; else if (m.ctl === 'oars') { if (k === 'l' || k === 'u') q.sL = 0.85; if (k === 'r' || k === 'u') q.sR = 0.85; } else if (m.ctl !== 'aim') move(); });
  on('keyup', (e) => { const k = K[e.key?.toLowerCase()]; if (!k) return; keys.delete(k); if (k === 'act') q.hold = false; else if (k !== 'act2' && m?.ctl !== 'aim' && m?.ctl !== 'oars') move(); });
  let last = performance.now();
  Object.assign(team, {
    solo: true, me, read(k) { if (k !== me) return null; const n = performance.now(), dt = Math.min(0.1, (n - last) / 1000); last = n; if (m?.ctl === 'aim') { const g = info.drag || [0.006, 0.006]; q.ax += ((keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0)) * dt * 230 * g[0]; q.ay += ((keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0)) * dt * 160 * g[1]; } return take(q); },
    button(k, list, o = {}) {
      if (k !== me) return; const now = performance.now() / 1000, A = list.map((b) => (b.left > 0.05 ? now + b.left : 0)), s = `${list.map((b) => b.mode + (b.hot ? '!' : '')).join()}|${o.ctl || ''}|${o.role || ''}|${o.shake || ''}`; if (s === key && A.every((t, i) => Math.abs(at[i] - t) < 0.4)) return; key = s; at = A;
      const [btn, btn2] = list.map((b) => ({ t: info.btn[b.mode], cd: +(b.left || 0).toFixed(2), of: b.of || 1, hot: b.hot ?? b.mode === info.hot, hold: b.hold })); show(m = { s: 'play', btn, btn2, up: info.up, drag: info.drag, ...o, scene: null });
    },
    map(k, d) { const t = performance.now(); if (k === me && m && t - mapT > 90) { mapT = t; show({ ...m, map: d }); } },
    buzz(k, z) { if (k === me) try { navigator.vibrate?.(z); } catch { /* 없음 */ } },
  });
  return () => { off.forEach((f) => f()); mini.sleep(); pad.classList.remove('over'); pad.innerHTML = ''; };
}
