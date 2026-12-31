// 아이가 쓴 글과 그림(kit 의 free)을 짧은 글자로 남기고 다시 그림. 보고서와 15챕터의 별이 함께 씀
export const COL = ['#3b2a22', '#e0605a', '#3fa7a6', '#e8a52c', '#6fa948', '#9b7fd0'], LW = 800;
const AB = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).filter((c) => !'"\\ '.includes(c)), BN = AB.length, AT = Object.fromEntries(AB.map((c, i) => [c, i]));
/** 획들 [{c 색, p [[x, y]…]}] → 글자(색 하나 + 점마다 셋) */
export const inkPack = (S) => S.map((s) => s.c + s.p.map(([x, y]) => { const n = Math.max(0, Math.min(800, Math.round(x))) * 901 + Math.max(0, Math.min(900, Math.round(y))); return AB[Math.floor(n / BN / BN)] + AB[Math.floor(n / BN) % BN] + AB[n % BN]; }).join('')).join(' ');
export const inkOpen = (t) => String(t || '').split(' ').filter(Boolean).map((s) => { const p = []; for (let i = 1; i + 2 < s.length; i += 3) { const n = (AT[s[i]] * BN + AT[s[i + 1]]) * BN + AT[s[i + 2]]; p.push([Math.floor(n / 901), n % 901]); } return { c: +s[0] || 0, p }; });
/** 그림으로: w = 너비(점), dr = 그림 칸도 있는 것 */
export function leafCanvas(t, dr, w = 400) { const c = document.createElement('canvas'), g = c.getContext('2d'), H = dr ? 900 : 620; c.width = w; c.height = Math.round(w * H / LW); g.scale(w / LW, w / LW); g.fillStyle = '#fffdf7'; g.fillRect(0, 0, LW, H); if (dr) { g.strokeStyle = '#d8c6de'; g.lineWidth = 4; g.strokeRect(14, 14, LW - 28, 396); } g.lineCap = g.lineJoin = 'round'; for (const s of inkOpen(t)) { if (!s.p.length) continue; g.strokeStyle = COL[s.c] || COL[0]; g.lineWidth = s.c ? 13 : 9; g.beginPath(); s.p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); if (s.p.length === 1) g.lineTo(s.p[0][0] + .1, s.p[0][1]); g.stroke(); } return c; }
/** 너무 길면 점을 솎아서 줄임(친구들 기기로 보낼 때) */
export function thin(t, max = 9000) { let S = inkOpen(t), o = t; for (let k = 0; k < 6 && o.length > max; k++) { S = S.map((s) => ({ c: s.c, p: s.p.filter((_, i) => i % 2 === 0 || i === s.p.length - 1) })); o = inkPack(S); } return o; }
