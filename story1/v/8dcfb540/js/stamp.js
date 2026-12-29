// 도장: 이야기의 문제마다 3 금(모두 한 번에 맞힘), 2 은(풀어냄), 1 동(쉬운 문제로 풀어냄). 다시 풀면 더 좋은 도장으로 바뀜
import { V, add } from './vault.js';
import { study } from './report.js';
import { BOOK } from './book.js';
/** → {'챕터|장면': 1~3} */
export function stamps(k) { const T = {}, out = {}; for (const t of study(k).A) if (BOOK[t.ch]) (T[`${t.ch}|${t.st}|${Math.floor(t.t / 864e5)}`] ??= []).push(t); for (const id in T) { const L = T[id], key = id.slice(0, id.lastIndexOf('|')), ok = L.filter((t) => t.ok); if (!ok.length) continue; const v = L.some((t) => t.e) ? 1 : L.every((t) => t.ok && !t.bad.length) ? 3 : 2; out[key] = Math.max(out[key] || 0, v); } for (const o of V.notes[k] || []) if (o.kind === '글쓰기' && o.ok && BOOK[o.ch]) { const key = `${o.ch}|${o.st}`; out[key] = 3; } return out; }
/** 금 도장을 새로 받았으면 코인 → 새로 받은 수 */
export function golds(k) { let n = 0; const S = stamps(k), have = V.coins[k] || {}; for (const id in S) { if (S[id] < 3 || !BOOK[+id.split('|')[0]]) continue; const u = 'gold.' + id.replace('|', '.'); if (u in have) continue; add('coin', { k, u, v: 3 }); n++; } return n; }
export const paw = (v) => `<svg viewBox="0 0 48 48" class="paw v${v}" aria-hidden="true"><circle cx="24" cy="24" r="22" class="b"/><g class="p"><ellipse cx="24" cy="31" rx="9.500" ry="7.800"/><ellipse cx="11.800" cy="22" rx="4" ry="5.300"/><ellipse cx="19.600" cy="15" rx="4" ry="5.500"/><ellipse cx="28.400" cy="15" rx="4" ry="5.500"/><ellipse cx="36.200" cy="22" rx="4" ry="5.300"/></g></svg>`, PAWN = ['아직', '쉬운 문제로 풀었어요', '풀었어요', '한 번에 맞혔어요!'];
