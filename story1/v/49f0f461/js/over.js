// 게임 끝내기를 받았을 때. TV: '오늘은 여기까지'와 아이들이 모은 코인. 패드: 별명에서 나가고, 잠깐 뒤 게임이 없는 끝 화면(bye.html)으로 감(다시 하려면 QR 코드로 새로 들어옴). 끝내기를 누르는 곳은 bye.js
import { V, setting, watch, coinsOf, mirrorNow } from './vault.js';
import { tab } from './net.js';
import { el } from './talk.js';
import { sfx, hush, music } from './sound.js';
import { G } from './stage.js';
import { coin } from './room.js';
import { KIND } from './actors.js';
const $ = (i) => document.getElementById(i);
let base, shown = false; export const over = () => shown;
/** 오늘 모은 코인(쓴 것과 돌려받은 것은 셈하지 않음) */
const todays = (k) => { const d = new Date(); d.setHours(0, 0, 0, 0); return Object.entries(V.coins[k] || {}).reduce((a, [u, [v, t]]) => a + (v > 0 && t >= +d && !u.startsWith('back.') ? v : 0), 0); };
/** who = 이 패드의 아이(TV 는 null), kids = TV 에 보여 줄 아이들.
 *  막 열린 기기가 전에 끝낸 것을 뒤늦게 전해 받은 것은 그냥 지나감. 자고 있던 패드는 깨어나서 받으면(이 화면이 열린 뒤에 끝냈으면) 바로 나감 */
export function onEnd(who, kids) {
  base = setting('bye'); const born = performance.timeOrigin; let set = false; setTimeout(() => { set = true; base ??= setting('bye'); }, 6500);
  watch(() => { const v = setting('bye'); if (shown || !v || v === base) return; const fresh = Math.abs(Date.now() - v) < 20000; if (!fresh && (!set || v < born)) { base = v; return; } show(who(), kids()); });
}
function show(k, L) {
  shown = true; G.hold = true; hush(); try { music(null); } catch { /* 소리 없음 */ } sfx('end', { own: true }); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); tab.set('nb-back', '0'); const pad = !document.body.classList.contains('tv'), of = (id) => ({ nick: V.kids[id]?.nick, today: todays(id), all: coinsOf(id), cat: KIND[V.kids[id]?.cat] });
  const m = $('bye'), c = el('div', 'card'); c.append(el('h1', '', '오늘은 여기까지!'), el('p', '', pad ? '하던 곳까지 모두 저장했어요. 다음에 또 만나요!' : '하던 곳까지 모두 저장했어요. 다음에 이어서 해요.')); const row = el('div', 'folks'); for (const id of pad ? [k] : L) { const q = of(id); if (!q.nick) continue; const d = el('div'); d.append(el('b', '', q.nick), el('span', '', '오늘 모은 코인'), coin('+' + q.today), el('small', '', `모두 ${q.all}개`)); row.append(d); } c.append(row);
  if (pad) { try { sessionStorage.setItem('nb-bye', JSON.stringify(k ? of(k) : {})); } catch { /* 저장을 못 쓰는 곳 */ } mirrorNow(); for (const q of ['nb-kid', 'nb-solo', 'nb-step', 'nb-tv', 'nb-rest']) tab.set(q, ''); setTimeout(() => { mirrorNow(); window.__go = 1; location.replace('bye.html'); }, 3600); }
  else { const b = el('button', 'quiet', '처음 화면으로'); b.onclick = () => (window.__go = 1, location.reload()); c.append(b); } m.replaceChildren(c); m.hidden = false;
}

/** 선생님이 이 패드만 내보냄(seat.js): 저장하고 끝 화면으로 */
export function depart(k) { if (shown) return; shown = true; G.hold = true; hush(); try { music(null); } catch { /* 소리 없음 */ } try { sessionStorage.setItem('nb-bye', JSON.stringify(k && V.kids[k] ? { nick: V.kids[k].nick, today: todays(k), all: coinsOf(k), cat: KIND[V.kids[k].cat] } : {})); } catch { /* 저장을 못 쓰는 곳 */ } if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); for (const q of ['nb-kid', 'nb-solo', 'nb-step', 'nb-tv', 'nb-rest']) tab.set(q, ''); tab.set('nb-back', '0'); mirrorNow(); setTimeout(() => { window.__go = 1; location.replace('bye.html'); }, 900); }
