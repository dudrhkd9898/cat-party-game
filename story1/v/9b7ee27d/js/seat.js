// 자리 비우기. 선생님이 잠깐 들어왔다가 못 나와서 학생이 앉지 못하던 일(2026-12-31 09:08) 때문에 넣음. TV 의 모이는 화면과 선생님 메뉴, 선생님 화면, 패드의 선생님 메뉴에서 씀.
// 모이는 동안에는 자리를 아주 비우고, 놀이하는 동안에는 자리는 두고 주인만 뺌(다른 패드가 '누구 자리를 이어서 할까요?'에서 이어받음). 내보낸 기기는 끝 화면(bye.html)으로 감(over.js 의 depart)
import { X, me, tab } from './net.js';
let gone = false; const free = (s) => { const o = X.get('slot' + s); X.set('slot' + s, X.has('~on') ? { ...o, id: '-' } : null); };
/** 그 자리의 기기를 내보냄 */
export function vacate(s) { const o = X.get('slot' + s); if (!o) return; if (o.id !== '-') X.set('kick', { id: o.id, at: Date.now() }); free(s); }
/** 내가 스스로 자리에서 일어남(다른 별명으로 들어가기) */
export function stand() { gone = true; for (const s of [0, 1, 2]) if (X.get('slot' + s)?.id === me.id) free(s); }
/** 이 기기가 내보내졌는지. 한 번 나간 뒤 같은 탭으로 다시 들어오면 괜찮음 */
export const kicked = () => { const k = X.get('kick'); return !!k && k.id === me.id && String(k.at) !== tab.get('nb-out'); };
export const obey = () => { tab.set('nb-out', String(X.get('kick')?.at)); gone = true; };
export const left = () => gone || kicked();
