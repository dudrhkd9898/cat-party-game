// 이 패드에만 남는 저장: 어디까지 했는지, 만든 낱말(아이 글씨), 선생님 기록
const KEY = 'np-review-co2';
const blank = () => ({ v: 1, cat: null, step: 0, words: {}, log: [], set: { voice: true, music: true }, done: false, secs: 0 });
export let S = blank();
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o?.v === 1) S = { ...blank(), ...o, set: { ...blank().set, ...o.set } }; } catch { /* 저장을 못 쓰는 곳 */ }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 저장을 못 쓰는 곳 */ } };
export const wipe = (keepLog = true) => { const { log, set } = S; Object.assign(S, blank(), { set }, keepLog ? { log } : {}); save(); };
/** 선생님 기록 한 줄 */
export const note = (o) => { S.log.push({ t: Date.now(), ...o }); if (S.log.length > 240) S.log.splice(0, S.log.length - 240); save(); const L = S.log[S.log.length - 1]; for (const f of notes) f(L); return L; };
const notes = []; /** 기록이 생길 때마다 부름(보고서, 쉬운 문제) */ export const onNote = (f) => { notes.push(f); };
/** 글씨를 짧은 글자로 바꿔 친구 기기에 보냄(점 하나 = 글자 셋) / 다시 글씨로 */
const AB = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).filter((c) => !'"/\\'.includes(c)), AT = Object.fromEntries(AB.map((c, i) => [c, i])), BN = AB.length;
export const inkOut = (W) => W.map((L) => L.map((s) => s.map(([x, y]) => { const q = (v) => Math.min(800, Math.max(0, Math.round(v * 4))), n = q(x) * 801 + q(y); return AB[Math.floor(n / BN / BN)] + AB[Math.floor(n / BN) % BN] + AB[n % BN]; }).join('')).join(' ')).join('/');
export const inkIn = (t) => t.split('/').map((L) => L.split(' ').filter(Boolean).map((s) => { const o = []; for (let i = 0; i + 2 < s.length; i += 3) { const n = (AT[s[i]] * BN + AT[s[i + 1]]) * BN + AT[s[i + 2]]; o.push([Math.floor(n / 801) / 4, n % 801 / 4]); } return o; }));
/** 글씨를 작게 줄여 담음(200칸) */
export const pack = (L, n) => L.map((s) => s.filter((_, i) => i % 2 === 0 || i === s.length - 1).map(([x, y]) => [Math.round(x / n * 200), Math.round(y / n * 200)]));
