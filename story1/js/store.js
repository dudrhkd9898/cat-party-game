// 이 패드에만 남는 저장: 어디까지 했는지, 만든 낱말(아이 글씨), 선생님 기록
const KEY = 'nb-review-1';
const blank = () => ({ v: 1, cat: null, step: 0, words: {}, log: [], set: { voice: true, music: true }, sail: null, done: false, secs: 0 });
export let S = blank();
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o?.v === 1) S = { ...blank(), ...o, set: { ...blank().set, ...o.set } }; } catch { /* 저장을 못 쓰는 곳 */ }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 저장을 못 쓰는 곳 */ } };
export const wipe = (keepLog = true) => { const { log, set } = S; Object.assign(S, blank(), { set }, keepLog ? { log } : {}); save(); };
/** 선생님 기록 한 줄 */
export const note = (o) => { S.log.push({ t: Date.now(), ...o }); if (S.log.length > 240) S.log.splice(0, S.log.length - 240); save(); return S.log[S.log.length - 1]; };
/** 글씨를 작게 줄여 담음(200칸) */
export const pack = (L, n) => L.map((s) => s.filter((_, i) => i % 2 === 0 || i === s.length - 1).map(([x, y]) => [Math.round(x / n * 200), Math.round(y / n * 200)]));
