// '오늘은 여기까지' 화면. 끝내기를 누르는 곳은 bye.js
import { V, setting, watch, coinsOf } from './vault.js';
import { el } from './talk.js';
import { sfx, hush, music } from './sound.js';
import { G } from './stage.js';
import { coin } from './room.js';
const $ = (i) => document.getElementById(i);
let base, shown = false; export const over = () => shown;
/** 오늘 모은 코인(쓴 것은 빼지 않음) */
const todays = (k) => { const d = new Date(); d.setHours(0, 0, 0, 0); return Object.values(V.coins[k] || {}).reduce((a, [v, t]) => a + (v > 0 && t >= +d ? v : 0), 0); };
/** who = 이 패드의 아이(TV 는 null), kids = TV 에 보여 줄 아이들 */
export function onEnd(who, kids) {
  base = setting('bye'); setTimeout(() => { base = setting('bye'); }, 5000);
  watch(() => { const v = setting('bye'); if (shown || !v || v === base || Math.abs(Date.now() - v) > 3e5 || performance.now() < 6500) return; show(who(), kids()); });
}
function show(k, L) {
  shown = true; G.hold = true; hush(); try { music(null); } catch { /* 소리 없음 */ } sfx('end', { own: true }); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); try { sessionStorage.setItem('nb-back', '0'); } catch { /* 저장을 못 쓰는 곳 */ }
  const m = $('bye'), c = el('div', 'card'), b = el('button', 'quiet', k ? '다시 하기' : '처음 화면으로'); c.append(el('h1', '', '오늘은 여기까지!'), el('p', '', '하던 곳까지 모두 저장했어요. 다음에 이어서 해요.')); const row = el('div', 'folks'); for (const id of k ? [k] : L) { const q = V.kids[id]; if (!q) continue; const d = el('div'); d.append(el('b', '', q.nick), el('span', '', '오늘 모은 코인'), coin('+' + todays(id)), el('small', '', `모두 ${coinsOf(id)}개`)); row.append(d); } c.append(row); b.onclick = () => (window.__go = 1, location.reload()); c.append(b); m.replaceChildren(c); m.hidden = false;
}
