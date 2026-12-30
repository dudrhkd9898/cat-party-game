// 선생님이 여닫는 문 둘: 캠핑장(set 'shut')과 혼자 하기(set 'noalone'). 지워지지 않는 저장에 적으므로 모든 기기가 같이 앎
//  · 닫으면 안에 있던 아이들은 모두 나오고(main.js 의 doors), 다시 들어와도 기다리는 화면만 나옴. 여는 것은 TV 와 선생님 화면에서만(패드에는 단추를 두지 않음)
//  · 게임 끝내기를 누르면 캠핑장도 함께 닫힘(bye.js). 선생님 화면(teacher.html)도 쓰므로 3D 는 부르지 않음
import { X } from './net.js';
import { add, setting, progress } from './vault.js';
import { BOOK } from './book.js';
export const shutCamp = () => !!setting('shut'), shutSolo = () => !!setting('noalone');
export const doorCamp = (open) => { if (shutCamp() === open) add('set', { s: 'shut', v: open ? 0 : 1 }); }, doorSolo = (open) => { if (shutSolo() === open) add('set', { s: 'noalone', v: open ? 0 : 1 }); };
/** 다음에 할 이야기: 아직 끝까지 안 한 것 가운데 첫째 */
export const nextStory = () => BOOK.slice(1).find((b) => !progress(b.n)?.done)?.n || 1;
/** 캠핑장에서 나와 다음 이야기에 모임(한 기기만 하면 모두 따라옴). 하던 이야기가 있으면 하던 곳부터 */
export function campOut() { if (X.get('ch') !== 16) return; const n = nextStory(); X.fresh([...X.dump().filter(([k]) => /^(slot|was)\d+$/.test(k) && k !== 'was' + n), ['ch', n], ['at', X.get('was' + n) ?? 0]]); }
/** 캠핑장을 여닫는 단추. 닫는 것은 두 번 눌러야 함(놀던 아이들이 모두 나오므로). mk(글, 누르면) → 단추 */
export function campKey(mk, after) { const t = () => (shutCamp() ? '캠핑장 열기 (지금 닫힘)' : '캠핑장 닫기'), b = mk(t(), () => { if (shutCamp()) doorCamp(true); else if (!b.dataset.s) { b.dataset.s = 1; b.textContent = '한 번 더 누르면 닫혀요'; setTimeout(() => { delete b.dataset.s; b.textContent = t(); }, 5000); return; } else { delete b.dataset.s; doorCamp(false); } b.textContent = t(); after?.(); }); return b; }
export function soloKey(mk, after) { const t = () => (shutSolo() ? '혼자 하기 열기 (지금 닫힘)' : '혼자 하기 닫기'), b = mk(t(), () => { doorSolo(shutSolo()); b.textContent = t(); after?.(); }); return b; }
