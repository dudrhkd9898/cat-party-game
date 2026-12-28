// 우리말 조사: jo('곰', '이', '가') → '곰이'. 숫자로 끝나면 읽는 소리로 가림
const DIG = '0136780';
/** 받침이 있는지(2 = ㄹ 받침) */
export const batchim = (w) => { const c = String(w).replace(/[^가-힣0-9]/g, '').slice(-1); if (!c) return 0; if (/\d/.test(c)) return DIG.includes(c) ? ('178'.includes(c) ? 2 : 1) : 0; const f = (c.charCodeAt(0) - 0xAC00) % 28; return f === 8 ? 2 : f ? 1 : 0; };
export const jo = (w, a, b) => { const f = batchim(w); return w + (a === '으로' ? (f === 1 ? '으로' : '로') : f ? a : b); };
/** 따옴표를 두른 낱말에 조사를 붙임 */
export const q = (w, a, b) => { const f = batchim(w); return `‘${w}’${a === '으로' ? (f === 1 ? '으로' : '로') : f ? a : b}`; };
export const isYe = (w) => (batchim(w) ? '이에요' : '예요');
