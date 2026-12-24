// 새 미니게임 규칙들이 같이 쓰는 작은 계산(2026-12-25)
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), clamp01 = (v) => clamp(v, 0, 1), lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot, TAU = Math.PI * 2;
export const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
/** 각의 차이(-π~π) */
export const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** 씨앗으로 정해지는 무작위(같은 씨앗 = 같은 판) */
export function rng(seed) { let s = seed >>> 0 || 1; const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.range = (a, b) => a + (b - a) * r(); r.pick = (L) => L[Math.floor(r() * L.length)]; r.mix = (L) => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; return r; }
/** 조이스틱 입력을 길이 1 안으로 */
export function stick(q) { let x = q?.x || 0, y = q?.y || 0; const L = hyp(x, y); if (L > 1) { x /= L; y /= L; } return [x, y, Math.min(1, L)]; }
