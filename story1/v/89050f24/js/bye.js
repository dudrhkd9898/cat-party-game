// 게임 끝내기(선생님): TV 메뉴·TV 첫 화면·선생님 화면에서 두 번 누르면 TV 는 '오늘은 여기까지'로 바뀌고, 패드는 모두 별명에서 나가 끝 화면(bye.html)으로 감(over.js). 들어오는 문은 '허락 받기'로 돌아가고 '오늘만' 허락은 없어짐(gate.js). 캠핑장 문도 함께 닫힘(다시 여는 것은 TV 의 '캠핑장 열고 가기'나 선생님 화면). 하던 곳과 코인은 그대로 남고, 다음에는 처음 모이는 곳에서 시작. 선생님 화면(teacher.html)도 쓰므로 3D 는 부르지 않음
import { X } from './net.js';
import { add } from './vault.js';
import { doorCamp } from './door.js';
import { gateBye } from './gate.js';
/** 두 번 눌러야 끝나는 단추. mk(글, 누르면) → 단추 */
export function endKey(mk, after) { const b = mk('게임 끝내기', () => { if (b.dataset.s) { delete b.dataset.s; b.textContent = '게임 끝내기'; endAll(); after?.(); return; } b.dataset.s = 1; b.textContent = '한 번 더 누르면 끝나요'; setTimeout(() => { delete b.dataset.s; b.textContent = '게임 끝내기'; }, 5000); }); return b; }
export function endAll() { add('set', { s: 'bye', v: Date.now() }); doorCamp(false); gateBye(); setTimeout(() => X.fresh([...X.dump().filter(([k]) => /^(ch|was\d+)$/.test(k) || k.startsWith('ink')), ['at', X.get('at') ?? 0], ['lob', Date.now()], ['bye', Date.now()]]), 250); }
/** 모두 캠핑장으로(선생님 화면에서도 부름). 하던 이야기는 어디까지 했는지 적어 둠 */
export function campAll() { doorCamp(true); const ch = X.get('ch') || 1; if (ch === 16) return; X.fresh([...X.dump().filter(([k]) => /^(slot|was)\d+$/.test(k) && k !== 'was' + ch), ['was' + ch, X.get('at') ?? 0], ['ch', 16], ['at', 0]]); }
