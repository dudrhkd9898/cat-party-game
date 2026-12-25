// 잠깐 멈춤(2026-12-24): 게임이 쓰는 시계를 통째로 세움. 시계·예약·다음 장면을 쓰는 게임 파일은 이 파일에서 같은 이름을 가져다 씀:
//   import { performance, requestAnimationFrame, cancelAnimationFrame, setTimeout, clearTimeout } from './pause.js';
// 연결(net/title-room.js)과 소리는 여기에 매이지 않아 멈춘 동안에도 살아 있음. 멈춤 화면은 tv-menu.js
const G = globalThis; let at = null, lost = 0, id = 0, anims = [], seen = 0; const jobs = new Map(), frames = new Map();
export const paused = () => at != null;
export const performance = { now: () => (at ?? G.performance.now()) - lost };
function arm(j) { j.h = G.setTimeout(() => { if (at != null) return; if (j.end - performance.now() > 1) { arm(j); return; } jobs.delete(j.id); j.f(...j.a); }, Math.max(0, j.end - performance.now())); }
export function setTimeout(f, ms = 0, ...a) { const j = { id: ++id, f, a, end: performance.now() + ms }; jobs.set(j.id, j); arm(j); return j.id; }
export function clearTimeout(n) { const j = jobs.get(n); if (j) { G.clearTimeout(j.h); jobs.delete(n); } }
export function requestAnimationFrame(f) { const n = ++id, w = { f }; frames.set(n, w); w.h = G.requestAnimationFrame(() => { if (at != null) { w.held = true; return; } frames.delete(n); seen = G.performance.now(); f(performance.now()); }); return n; }
export function cancelAnimationFrame(n) { const w = frames.get(n); if (w) { G.cancelAnimationFrame(w.h); frames.delete(n); } }
/** 장면이 오류로 멎으면 실패하는 약속. 오류가 난 뒤 5초 동안 다음 장면이 없으면 멎은 것으로 봄(멈춤 화면과 숨은 탭은 빼고). off() 로 그만 봄 */
export function watchCrash() {
  let h = 0, hit, was = 0, miss = 0; const dead = new Promise((_, no) => { hit = (e) => { G.clearInterval(h); h = G.setInterval(() => { miss = at == null && !document.hidden && seen === was ? miss + 1 : 0; was = seen; if (miss >= 5) { off(); no(e.error || new Error(e.message)); } }, 1000); }; });
  const off = () => { G.clearInterval(h); removeEventListener('error', hit); }; addEventListener('error', hit); return { dead, off };
}
/** 멈춰 있던 장면을 한 번 그림 */
const step = () => { for (const [n, w] of [...frames]) if (w.held) { frames.delete(n); w.f(performance.now()); } };
/** 멈춤. box 안에서 움직이던 글상자도 같이 멈춤(skip 안의 것은 빼고) */
export function pause(box, skip) { if (at != null) return; at = G.performance.now(); anims = document.getAnimations().filter((a) => a.playState === 'running' && box?.contains(a.effect?.target) && !skip?.contains(a.effect.target)); anims.forEach((a) => a.pause()); }
export function resume() { if (at == null) return; lost += G.performance.now() - at; at = null; for (const a of anims) try { a.play(); } catch { /* 이미 사라진 것 */ } anims = []; for (const j of jobs.values()) { G.clearTimeout(j.h); arm(j); } step(); }
if (typeof addEventListener === 'function') addEventListener('resize', () => { if (at != null) G.setTimeout(() => { if (at != null) step(); }, 60); });      // 멈춘 채 화면 크기가 바뀌면 지워진 그림을 다시 그림
