// 그림 표정(2026-12-25): 사용자가 그린 얼굴(평소·기쁨·시무룩·당황·고통·놀람)을 턱시도에서 확인받은 시간표 그대로 틀고, 투명한 판(glb 의 재질 Draw)에 그때그때 그린다. 노려봄·능청은 같은 그림체로 만든 초안.
// 그림의 점과 시간표는 모두 public/figure/cats/drawn.bin(만들기: tools/cats/drawn/). 여기 있는 것 = 고양이마다 다른 자리·크기·색(LOOK), 지금 무슨 그림인지(Drawn), 그리기(paint).
// 규칙(사용자): 처음과 끝은 늘 ㅅ입 평소 얼굴, 빠른 떨림 없음, 흰색 반사광, 어두운 털 위의 감은 선은 크림색.
import { lidCurve, TEMPO, K } from './face.js';

const S = .032913, EX = 72.2, { PI, cos, sin, max, min, abs, sign, hypot } = Math, TAU = 2 * PI, clip = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const G = (...c) => [0, .28, .52, .78, 1].map((t, i) => [t, c[i]]), BROWN = G('#231512', '#2c1a14', '#5a3420', '#96602f', '#c08a4c');
/** ex·ez 눈 가운데(cm), k 눈 크기, nz 코 가운데, nk 코 크기, my 코에서 입까지 더 내림, mk 입 크기, hue 눈동자 색(위 → 아래), nose 코 색, dark 어두운 털 위의 눈 [화면 왼쪽, 오른쪽], cz 판 가운데 높이(glb 와 짝), ear 귀가 움직이는 정도, line 선 굵기 cm(하얀 얼굴은 흰자와 털이 같은 색이라 굵게) */
export const LOOK = {
  orange: { ex: 2.46, ez: 25.42, k: .99, nz: 24.02, nk: 1.08, my: .02, mk: 1.05, hue: BROWN, nose: '#e08a86', dark: [0, 0], cz: 24.6 },
  calico: { ex: 2.46, ez: 25.42, k: .99, nz: 24.00, nk: 1.08, my: .02, mk: 1.05, hue: BROWN, nose: '#e08a86', dark: [1, 0], cz: 24.6 },      // 삼색이 눈 = 치즈 눈(사용자)
  hood: { ex: 2.46, ez: 25.12, k: .95, nz: 23.70, nk: 1.05, my: .06, mk: 1.05, hue: G('#1f1a18', '#2a2320', '#57483a', '#8f7657', '#bfa27a'), nose: '#dd8d88', dark: [0, 0], cz: 24.4, line: .094 },
  manul: { ex: 2.73, ez: 24.30, k: 1.04, nz: 22.62, nk: 1.12, my: .06, mk: 1.12, hue: G('#1c1c18', '#26261f', '#4d4a38', '#7c7657', '#a49c78'), nose: '#c98078', dark: [0, 0], cz: 23.3 },
  fold_gray: { ex: 3.02, ez: 24.62, k: 1.08, nz: 23.10, nk: 1.3, my: .16, mk: 1.25, hue: G('#2a1710', '#3a1e10', '#8a4614', '#cf7a1c', '#f0a53a'), nose: '#4d464e', dark: [0, 0], cz: 23.7, ear: .4 },
  fold_cream: { ex: 2.84, ez: 24.26, k: 1.04, nz: 22.80, nk: 1.14, my: .05, mk: 1.12, hue: G('#101a2c', '#14233c', '#24487a', '#3f77b0', '#74aad6'), nose: '#dd8580', dark: [0, 0], cz: 23.4, ear: .4 },
  fold_white: { ex: 2.84, ez: 24.52, k: 1.04, nz: 23.02, nk: 1.14, my: .05, mk: 1.12, hue: G('#12242c', '#17323c', '#2a6478', '#4b9bad', '#8accd4'), nose: '#e8938f', dark: [0, 0], cz: 23.7, ear: .4, line: .094 },
  sand: { ex: 2.70, ez: 23.90, k: 1.02, nz: 22.30, nk: 1.2, my: .10, mk: 1.12, hue: G('#1b2014', '#262d18', '#555f2c', '#8b9546', '#bcc474'), nose: '#70463f', dark: [0, 0], cz: 22.9 },
  tux: { ex: 2.376, ez: 25.395, k: 1, nz: 24.03, nk: 1, my: 0, mk: 1, hue: G('#141e1f', '#141e18', '#2c3e22', '#566e36', '#7e984e'), nose: '#d3827d', dark: [1, 1], cz: 24.6 },
};
export const BOX = 5.4;      // 판의 반 너비 cm (tools/cats/drawn/plain.py 와 짝)
const INK = '#141316', WHITE = '#f4f0e6', MOUTH = '#5c262c', TONGUE = '#e28284';

// ───────── 자료 ─────────
let D = null, wait = null;
/** 그림의 점과 시간표를 한 번만 불러옴 */
export const loadDrawn = (base) => (wait ??= fetch(`${base}drawn.json`).then((r) => { if (!r.ok) throw new Error('drawn ' + r.status); return r.json(); }).then(({ b }) => unpack(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer)).catch((e) => { wait = null; throw e; }));
function unpack(buf) {
  const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), I = new Int16Array(buf, 4 + n), N = H.n, sc = new Float32Array(N); H.scale.forEach(([i, v]) => sc.fill(1 / v, i));
  const full = (p) => Float32Array.from({ length: N }, (_, i) => I[p + i] * sc[i]), C = {};
  for (const k in H.clips) { const c = H.clips[k], col = I.subarray(c.col, c.col + c.nc), t = I.subarray(c.t, c.t + c.nt), F = Array.from({ length: c.nt }, () => full(c.c)); for (let i = 0; i < c.nt; i++) for (let j = 0; j < c.nc; j++) F[i][col[j]] = I[c.d + i * c.nc + j] * sc[col[j]]; C[k] = { ...c, t, F }; }
  D = { N, o: H.off, C, SH: H.SH, base: full(H.base), shut: Float32Array.from({ length: 192 }, (_, i) => I[H.shut + i] / 20) }; return D;
}
/** 시간표 k 의 f 번째 프레임(24장 기준) → out */
function frame(k, f, out) { const { t, F } = D.C[k]; let i = 0; while (i < t.length - 2 && t[i + 1] <= f) i++; const u = clip((f - t[i]) / (t[i + 1] - t[i])), A = F[i], B = F[i + 1]; for (let j = 0; j < D.N; j++) out[j] = A[j] + (B[j] - A[j]) * u; return out; }

/** 지금 짓고 있는 표정. face.js 의 Face 와 같은 이름으로 부름: set(이름) · step(초) · watch(옆 도, 위 도) */
export class Drawn {
  constructor(id, { rnd = Math.random } = {}) {
    Object.assign(this, { id, rnd, name: 'base', f: 0, out: false, wrap: 0, mix: 0, t: 0, blink: -9, next: 1 + 2 * rnd(), twice: false, aim: null, look: null, lookT: 1.5 + 2 * rnd(), g: [0, 0], turn: 0, d: { sk: id } });
    this.v = D.base.slice(); this.tmp = D.base.slice(); this.from = D.base.slice(); this.tempo = TEMPO[id] || TEMPO.orange;
  }
  /** 표정 바꾸기. base = 하던 것을 마무리하고 평소로(짧은 깜빡임과 함께) */
  set(name) {
    if (name === 'base') { this.out = true; return; } if (!D.C[name]) return; if (name === this.name && !this.out) return;
    const c = D.C[name]; if (this.name !== 'base' || this.blink > -1) { this.from.set(this.v); this.mix = 1; } this.name = name; this.f = c.s0; this.out = false; this.wrap = 0; this.blink = -9;
  }
  watch(y, p) { this.aim = y == null ? null : [clip(y, -45, 45), clip(p, -25, 25)]; }
  step(dt) {
    const v = this.v, c = D.C[this.name]; this.t += dt; dt = min(dt, .1);
    if (c) {
      const p = this.f; this.f += dt * 24 * (p < c.h0 ? c.rate : 1);
      if (this.f >= c.h0 && this.out && p < c.e0) { if (this.f < c.h1 - 3 || p < c.h0) { this.from.set(v); this.mix = 1; } this.f = max(c.e0, min(this.f, c.e0)); }      // 그만하라고 하면 머무는 구간에서 바로 마무리로
      else if (!this.out && this.f >= c.h1) { this.from.set(v); this.mix = 1; this.f = c.h0 + (this.f - c.h1) % (c.h1 - c.h0); }      // 머무는 구간을 되풀이
      if (this.f >= c.e1) { this.name = 'base'; this.out = false; this.next = this.t + 1.2 + 2 * this.rnd(); v.set(D.base); } else frame(this.name, this.f, v);
    }
    if (this.name === 'base') v.set(D.base);
    if (this.mix > 0) { this.mix = max(0, this.mix - dt * 24 / 4); const m = this.mix * this.mix * (3 - 2 * this.mix); for (let j = 0; j < D.N; j++) v[j] += (this.from[j] - v[j]) * m; }
    // 평소: 깜빡임, 두리번. 다른 표정은 시간표에 들어 있음
    const base = this.name === 'base', o = D.o, F24 = 1 / 24;
    if (base && this.t >= this.next && this.blink < -1) { this.blink = 0; this.twice = !this.twice && this.rnd() < .22; this.next = this.t + (this.twice ? .42 : 2.6 + 2.6 * this.rnd()); }
    if (this.blink >= 0) {
      const a = clip(lidCurve(this.blink, this.tempo), -.04, 1), b = clip(lidCurve(this.blink - .5 * F24, this.tempo), -.04, 1); this.blink += dt;
      for (let i = 0; i < 48; i++) for (const [q, w] of [[o.t0, a], [o.b0, b], [o.t1, a], [o.b1, b]]) { const j = q + i; v[j] += (D.shut[j - o.t0] - v[j]) * (q === o.b0 || q === o.b1 ? max(w, a - .12) : w); }
      if (this.blink > (this.tempo[0] + this.tempo[1] + this.tempo[2] + 4) * F24) this.blink = -9;
    }
    if (base && this.t >= this.lookT) { this.look = this.look ? null : [(this.rnd() < .5 ? -1 : 1) * (10 + 14 * this.rnd()), -5 + 12 * this.rnd()]; this.lookT = this.t + (this.look ? .7 + .8 * this.rnd() : 2.5 + 3 * this.rnd()); }
    const w = this.aim || (base ? this.look : null) || [0, 0], k = base ? 1 : ['smug', 'fluster', 'hurt', 'sad'].includes(this.name) ? 0 : .5, e = 1 - Math.exp(-dt * 16), s = 1 - Math.exp(-dt * 6);
    this.g[0] += (w[0] * .30 * k - this.g[0]) * e; this.g[1] += (-w[1] * .26 * k - this.g[1]) * e; this.turn += ((this.aim ? w[0] * .22 : w[0] * .14) * k - this.turn) * s;
    for (const q of [o.p0, o.p1]) { v[q] += this.g[0]; v[q + 1] += this.g[1]; } v[o.h + 4] += this.turn; { const b = sin(this.t * 2.3); v[o.h + 1] += .012 * b; v[o.h + 2] += .0022 * b; }
    return v;
  }
  /** 고개·귀·수염: face.js 의 bones 와 같은 모양 { 뼈: [돌림, 옮김, 크기] } */
  bones() {
    const h = D.o.h, v = this.v, [pitch, hz, sz, roll, yaw, hx, eL, eR, eb, wb, wz, wc] = v.subarray(h, h + 12), w = 1 / Math.sqrt(sz), k = LOOK[this.id].ear ?? 1;
    return { Head: [mul(mul(rz(yaw), ry(roll)), rx(pitch)), [hx * K, 0, hz * K], [w, w, sz]], ear_l: [mul(ry(k * eL), rx(-k * eb))], ear_r: [mul(ry(-k * eR), rx(-k * eb))], wb_l: [ry(-wb), [0, 0, wz * K]], wb_r: [ry(wb), [0, 0, wz * K]], wc_l: [ry(-wc)], wc_r: [ry(wc)] };
  }
}
const rx = (a) => { a *= PI / 180; const c = cos(a), s = sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, ry = (a) => { a *= PI / 180; const c = cos(a), s = sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, rz = (a) => { a *= PI / 180; const c = cos(a), s = sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const mul = (A, B) => { const C = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return C; };
/** 시험·사진용: 시간표의 한 프레임. 이름이 없으면 평소 */
export const still = (name, f) => (name && D.C[name] ? frame(name, f, D.base.slice()) : D.base.slice());

// ───────── 그리기 ─────────
const shade = (h, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/** v = 자세 값, L = LOOK 하나, px = 그림판 가로세로. 그림의 왼쪽·위 = 화면의 왼쪽·위 */
export function paint(g, v, L, px, line = L.line ?? .074) {
  const o = D.o, q = px / (2 * BOX), X = (x) => (x + BOX) * q, Z = (z) => (L.cz + BOX - z) * q, s = (i) => v[o.s + i]; g.clearRect(0, 0, px, px); g.lineJoin = g.lineCap = 'round';
  const get = (p, n) => Array.from({ length: n }, (_, i) => [v[p + i * 2], v[p + i * 2 + 1]]), path = (pts, close = true) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); };
  const tube = (pts, w, at) => { const n = pts.length, A = [], B = []; for (let i = 0; i < n; i++) { const a = pts[max(i - 1, 0)], b = pts[min(i + 1, n - 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, h = w(i / (n - 1)) / 2; A.push(at([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h])); B.push(at([pts[i][0] + dy / l * h, pts[i][1] - dx / l * h])); } path([...A, ...B.reverse()]); g.fillStyle = INK; g.fill(); };
  const kk = s(1);
  for (const e of [0, 1]) {
    const sd = e ? 1 : -1, at = ([u, w]) => [X(sd * L.ex + L.k * u * S), Z(L.ez - L.k * w * S)], t = get(o['t' + e], 24), b = get(o['b' + e], 24), E = ring(t, b, kk, e).map(at); let hgt = 0; for (let i = 0; i < 24; i++) hgt = max(hgt, b[i][1] - t[i][1]);
    const cl = max(clip((16 - hgt) / 11), min(kk * 1.2, 1)), w = line * q * L.k * (1 + .15 * cl), solid = cl > .9 && !L.dark[e];
    path(E); g.fillStyle = g.strokeStyle = INK; g.lineWidth = 2 * w * (solid ? .62 : 1); g.stroke(); g.fill(); if (solid) continue; g.fillStyle = WHITE; g.fill();
    if (hgt > 5.3 && kk < .12) {
      let [cx, cy, x0, y0] = v.subarray(o['p' + e], o['p' + e] + 4); const up = .9 * clip((10 - x0) / 5), ps = clip(s(0)), on = (A, x) => { let i = 0; while (i < 22 && A[i + 1][0] < x) i++; return A[i][1] + (A[i + 1][1] - A[i][1]) * clip((x - A[i][0]) / ((A[i + 1][0] - A[i][0]) || 1)); }, rX = x0 + up, rY = y0 + up;
      cy += ((on(t, cx) + on(b, cx)) / 2 - cy) * clip((14 - hgt) / 8); const sf = clip(.55 + .022 * rX), SH = D.SH[e], n = SH.length, loop = (d) => SH.map((r, i) => { const a = -PI + TAU * i / n, k = r * ps + 1 - ps; return at([cx + (rX * k + d) * cos(a), cy + (rY * k + d) * sin(a)]); });
      g.save(); path(E); g.clip(); path(loop(.8)); g.fillStyle = INK; g.fill(); const a = at([cx, cy - rY]), z = at([cx, cy + rY]), gr = g.createLinearGradient(a[0], a[1], z[0], z[1]); for (const [u, c] of L.hue) gr.addColorStop(u * sf, c); path(loop(-.7)); g.fillStyle = gr; g.fill();
      const h = clip((hgt - 12) / 14); if (h > .05) {      // 반사광: 왼쪽 위 둥근 네모 + 가운데 옆 작은 점
        const R = max(rX * .27, 1.7) * h, hx = cx - .30 * rX, h0 = cy - .43 * rY; let hy = h0, top = -1e9; for (const p of t) if (abs(p[0] - hx) < 5) top = max(top, p[1]); if (top > -1e9) hy = max(hy, top + 2.6 + R * .72); const dn = hy - h0;
        const sq = (k) => Array.from({ length: 24 }, (_, i) => { const a = TAU * i / 24, x = sign(cos(a)) * abs(cos(a)) ** .72 * R * .95 * k, y = sign(sin(a)) * abs(sin(a)) ** .72 * R * .72 * k; return at([hx + x * .9872 + y * .1593, hy - x * .1593 + y * .9872]); });
        path(sq(1.17)); g.fillStyle = shade(L.hue[0][1], .6); g.fill(); path(sq(1)); g.fillStyle = '#fff'; g.fill(); const d = max(rX * .085, rX < 8 ? 0 : .9) * h; if (d > 0) { const p = at([cx + .10 * rX + .35 * dn, cy - .02 * rY + .75 * dn]); g.beginPath(); g.arc(p[0], p[1], d * L.k * S * q, 0, TAU); g.fill(); } }
      g.restore();
    }
    const ld = clip(s(5)); if (ld > .03) { const a = t[0], c = t[2], y = t[23], z = t[21], l = hypot(c[0] - a[0], c[1] - a[1]) || 1, m = hypot(y[0] - z[0], y[1] - z[1]) || 1, u = (e ? 4.6 : 1.2) * ld / l, w2 = (e ? 1.2 : 4.6) * ld / m; path([[a[0] - (c[0] - a[0]) * u, a[1] - (c[1] - a[1]) * u], ...t, [y[0] + (y[0] - z[0]) * w2, y[1] + (y[1] - z[1]) * w2]].map(at), false); g.strokeStyle = INK; g.lineWidth = line * q * L.k * (1 + .75 * ld); g.stroke(); }      // 시무룩: 처진 윗선
    for (const [n, a0, wd] of [['c', s(2), 2], ['w', s(3), 2.1]]) { const am = clip((a0 - .45) / .55); if (am > .15) { const p = get(o[n + e], 6), mx = p.reduce((a, x) => a + x[0], 0) / 6, my = p.reduce((a, x) => a + x[1], 0) / 6; tube(p.map((x) => [mx + (x[0] - mx) * am, my + (x[1] - my) * am]), (u) => wd * am * Math.sqrt(clip(1 - abs(2 * u - 1) ** 2.5, .08)), at); } }      // 눈가 주름
    const fa = clip((s(4) - .5) / .5); if (fa > .1) { const p = get(o['f' + e], 6), h = e ? t.slice(0, 12) : t.slice(12); let m = h[0], dm = 1e9; for (const x of h) { const d = hypot(x[0] - p[0][0], x[1] - p[0][1]); if (d < dm) { dm = d; m = x; } } tube(p.map((x) => [m[0] + (x[0] - p[0][0]) * fa, m[1] + (x[1] - p[0][1]) * fa]), (u) => 1.1 + 1.7 * sin(PI * (.12 + .88 * u) ** .8), at); }      // 미간 쪽으로 휘어 올라간 윗선
  }
  const mo = ([u, w]) => [X(L.mk * u * S), Z(L.nz - L.my - 14 * S - L.mk * (w - 14) * S)], no = ([u, w]) => [X(L.nk * u * S), Z(L.nz - L.nk * w * S)], lw = line * q, M = get(o.m, 21), B = get(o.mb, 21), ln = (p, w) => { path(p.map(mo), false); g.lineWidth = w; g.stroke(); }; g.strokeStyle = INK;
  const ph = clip(s(7)); if (ph > .03) { let nb = 0; for (let i = 0; i < 20; i++) nb = max(nb, v[o.n + i * 2 + 1]); const a = no([0, nb - 1]), m = mo(M[10]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + (m[0] - a[0]) * ph, a[1] + (m[1] - a[1]) * ph); g.lineWidth = lw; g.stroke(); }
  let gap = 0; for (let i = 0; i < 21; i++) gap = max(gap, B[i][1] - M[i][1]);
  const J = get(o.j, 15), u0 = s(8), u1 = s(9);
  if (u1 > u0 + 1) {      // 기쁨: 턱이 내려가며 벌어지는 입과 혀
    const on = (u) => { const i = min(19, Math.floor(u)), f = u - i; return [M[i][0] + (M[i + 1][0] - M[i][0]) * f, M[i][1] + (M[i + 1][1] - M[i][1]) * f]; }, a = on(u0), b = on(u1), j0 = J[0], j1 = J[14], W = J.map((p, i) => { const w = i / 14; return [p[0] + (a[0] - j0[0]) * (1 - w) + (b[0] - j1[0]) * w, p[1] + (a[1] - j0[1]) * (1 - w) + (b[1] - j1[1]) * w]; });
    if (W[7][1] - M[10][1] > .8) {
      const up = [a]; for (let i = Math.floor(u0) + 1; i <= min(20, Math.floor(u1)); i++) if (i < u1) up.push(M[i]); up.push(b); path([...up, ...W.slice(1, -1).reverse()].map(mo)); g.fillStyle = MOUTH; g.fill(); g.save(); g.clip(); const T = get(o.tg, 11), yb = max(...W.map((p) => p[1])) + 4; path([...T, [T[10][0] + 3, yb], [T[0][0] - 3, yb]].map(mo)); g.fillStyle = TONGUE; g.fill(); ln(T, lw * .75); g.restore(); ln(W, lw * 1.05);
    }
  } else if (gap > 1.2) { path([...M, ...B.slice(1, -1).reverse()].map(mo)); g.fillStyle = MOUTH; g.fill(); g.lineWidth = lw * 1.2; g.stroke(); }
  if (!(gap > 1.2) || u1 > u0 + 1) ln(M, lw * 1.2);
  const br = s(6); if (br > .4) for (const [i, d] of [[0, 1], [20, -1]]) { const a = min(br / 4.5, 1); ln(Array.from({ length: 9 }, (_, j) => { const u = j / 4 - 1; return [M[i][0] - d * 1.5 * u * u * a + d * .3, M[i][1] + br * u]; }), lw * 1.05); }      // 당황: 다문 입의 양 끝
  path(get(o.n, 20).map(no)); g.fillStyle = L.nose; g.fill(); g.strokeStyle = shade(L.nose, .84); g.lineWidth = lw * .45; g.stroke();
}
/** 눈 윤곽. k 가 1 에 가까우면 바깥쪽부터 갈라져 > < 가 됨 */
function ring(t, b, k, e) {
  if (e) { t = t.slice().reverse(); b = b.slice().reverse(); } const back = b.slice(0, -1).reverse(); if (k < .02) return [...t, ...back];
  const TH = 4.2, um = min(k, 1) * .86, N = 16, up = [], lo = [], I = (p, u) => { const x = u * 23, i = min(22, Math.floor(x)), f = x - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f]; };
  for (let i = 0; i < N; i++) { const u = um * i / (N - 1), a = I(t, u), c = I(b, u), g = max(c[1] - a[1], 0) / 2; let w = min(TH * 1.05, g); w += (g - w) * (u / um) ** 5; up.push([a[0], a[1] + w]); lo.push([c[0], c[1] - w]); }
  const cap = (p, q) => { const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r = hypot(p[0] - q[0], p[1] - q[1]) / 2, s = e ? 1 : -1; return [1, 2, 3, 4, 5].map((i) => { const a = PI * i / 6; return [c[0] + cos(a) * (p[0] - c[0]) + r * sin(a) * s, c[1] + cos(a) * (p[1] - c[1])]; }); };
  return [...t, ...back, ...cap(b[0], lo[0]), ...lo, ...up.slice().reverse(), ...cap(up[0], t[0])];
}
/** 다시 그려야 할 만큼 바뀌었는지(고개·귀·수염 값은 빼고) */
export function moved(a, b) { if (!b) return true; const n = D.o.h; for (let i = 0; i < n; i++) if (abs(a[i] - b[i]) > (i < D.o.s ? .22 : .03)) return true; return false; }
