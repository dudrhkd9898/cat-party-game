// 손글씨 읽기. 획(점들의 줄)을 받아 어떤 글자인지, 획의 순서와 방향이 맞는지 알려 준다.
// 획순 기준: 국어 1-1 지도서 한글 놀이마당의 자음자·모음자 쓰기 그림
(() => {
  const L = (...a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
  const ring = (x = .5, y = .5, r = .5) => Array.from({ length: 25 }, (_, i) => { const t = -Math.PI / 2 - i / 24 * Math.PI * 2; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
  // 낱자마다 [쓰는 차례대로의 획들]. 첫 번째가 기준, 뒤는 알아볼 때만 쓰는 다른 모양
  const CON = {
    ㄱ: [[L(0, 0, 1, 0, .92, 1)], [L(0, 0, 1, 0, .3, 1)]],
    ㄴ: [[L(0, 0, 0, 1, 1, 1)]],
    ㄷ: [[L(0, 0, 1, 0), L(0, 0, 0, 1, 1, 1)]],
    ㄹ: [[L(0, 0, 1, 0, 1, .5), L(0, .5, 1, .5), L(0, .5, 0, 1, 1, 1)]],
    ㅁ: [[L(0, 0, 0, 1), L(0, 0, 1, 0, 1, 1), L(0, 1, 1, 1)]],
    ㅂ: [[L(0, 0, 0, 1), L(1, 0, 1, 1), L(0, .5, 1, .5), L(0, 1, 1, 1)]],
    ㅅ: [[L(.5, 0, .38, .5, 0, 1), L(.45, .4, .7, .75, 1, 1)], [L(.5, 0, .4, .5, 0, 1), L(.5, 0, .62, .5, 1, 1)]],
    ㅇ: [[ring()]],
    ㅈ: [[L(0, 0, 1, 0, .5, .5, 0, 1), L(.5, .5, 1, 1)], [L(0, 0, 1, 0), L(.5, 0, 0, 1), L(.5, .4, 1, 1)]],
    ㅊ: [[L(.4, 0, .6, .08), L(0, .25, 1, .25, .5, .6, 0, 1), L(.5, .6, 1, 1)], [L(.5, 0, .5, .2), L(0, .25, 1, .25), L(.5, .25, 0, 1), L(.5, .5, 1, 1)]],
    ㅋ: [[L(0, 0, 1, 0, .92, 1), L(0, .5, .95, .5)]],
    ㅌ: [[L(0, 0, 1, 0), L(0, .5, 1, .5), L(0, 0, 0, 1, 1, 1)]],
    ㅍ: [[L(0, 0, 1, 0), L(.28, 0, .32, 1), L(.72, 0, .68, 1), L(0, 1, 1, 1)]],
    ㅎ: [[L(.4, 0, .6, .05), L(0, .25, 1, .25), ring(.5, .7, .3)]],
  };
  const VOW = {
    ㅏ: [[L(0, 0, 0, 1), L(0, .45, .35, .45)], [L(0, 0, 0, 1), L(0, .45, .6, .45)]],
    ㅑ: [[L(0, 0, 0, 1), L(0, .35, .35, .35), L(0, .6, .35, .6)]],
    ㅓ: [[L(0, .45, .35, .45), L(.35, 0, .35, 1)], [L(0, .45, .65, .45), L(.65, 0, .65, 1)]],
    ㅕ: [[L(0, .35, .35, .35), L(0, .6, .35, .6), L(.35, 0, .35, 1)]],
    ㅐ: [[L(0, 0, 0, 1), L(0, .45, .35, .45), L(.35, 0, .35, 1)]],
    ㅔ: [[L(0, .45, .3, .45), L(.3, 0, .3, 1), L(.55, 0, .55, 1)]],
    ㅣ: [[L(0, 0, 0, 1)]],
    ㅗ: [[L(.5, 0, .5, .35), L(0, .35, 1, .35)]],
    ㅛ: [[L(.35, 0, .35, .35), L(.65, 0, .65, .35), L(0, .35, 1, .35)]],
    ㅜ: [[L(0, 0, 1, 0), L(.5, 0, .5, .45)]],
    ㅠ: [[L(0, 0, 1, 0), L(.35, 0, .35, .4), L(.65, 0, .65, .4)]],
    ㅡ: [[L(0, 0, 1, 0)]],
  };
  const ALL = { ...CON, ...VOW }, FLAT = new Set(['ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ']);
  const PAIR = { ㄱㄱ: 'ㄲ', ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ', ㄹㅂ: 'ㄼ', ㄹㅅ: 'ㄽ', ㄹㅌ: 'ㄾ', ㄹㅍ: 'ㄿ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ', ㅅㅅ: 'ㅆ' }, TWIN = { ㄱㄱ: 'ㄲ', ㄷㄷ: 'ㄸ', ㅂㅂ: 'ㅃ', ㅅㅅ: 'ㅆ', ㅈㅈ: 'ㅉ' };
  const I = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], V = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], F = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
  const join = (i, v, f = '') => String.fromCharCode(0xAC00 + (I.indexOf(i) * 21 + V.indexOf(v)) * 28 + F.indexOf(f));

  const len = (s) => { let d = 0; for (let i = 1; i < s.length; i++) d += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); return d; };
  const box = (S) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const s of S) for (const [x, y] of s) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { x: a, y: b, w: c - a, h: d - b, cx: (a + c) / 2, cy: (b + d) / 2 }; };
  function even(s, n) {      // 한 획을 같은 간격의 점 n개로
    const T = len(s); if (T < 1e-6) return Array.from({ length: n }, () => [...s[0]]); const o = [[...s[0]]]; let k = 1, at = 0;
    for (let i = 1; i < n - 1; i++) { const want = T * i / (n - 1); while (k < s.length - 1 && at + Math.hypot(s[k][0] - s[k - 1][0], s[k][1] - s[k - 1][1]) < want) { at += Math.hypot(s[k][0] - s[k - 1][0], s[k][1] - s[k - 1][1]); k++; } const l = Math.hypot(s[k][0] - s[k - 1][0], s[k][1] - s[k - 1][1]) || 1e-6, u = (want - at) / l; o.push([s[k - 1][0] + (s[k][0] - s[k - 1][0]) * u, s[k - 1][1] + (s[k][1] - s[k - 1][1]) * u]); }
    o.push([...s[s.length - 1]]); return o;
  }
  const N = 14, fit = (S) => { const b = box(S), k = Math.max(b.w, b.h, 1e-6); return S.map((s) => even(s, N).map(([x, y]) => [(x - b.cx) / k, (y - b.cy) / k])); };
  const stretch = (S, a) => S.map((s) => s.map(([x, y]) => [x * a, y]));
  const ASP = [.6, .8, 1, 1.35, 1.8], T = {};      // 넓적하거나 길쭉하게 쓴 것까지 견줄 본
  for (const j in ALL) T[j] = ALL[j].flatMap((S, v) => (VOW[j] ? [.75, 1, 1.4] : ASP).map((a) => ({ v, S: fit(stretch(S, a)) })));
  const along = (a, b) => { let d = 0; for (let i = 0; i < N; i++) d += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]); return d / N; }, back = (s) => [...s].reverse();
  const near = (A, B) => { let d = 0; for (const p of A) { let m = 9; for (const q of B) m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1])); d += m; } return d / A.length; };
  const thin = (A) => (A.thin ??= A.flatMap((s) => s.filter((_, i) => i % 2 === 0 || i === N - 1)));
  const cloud = (A, B) => { const a = thin(A), b = thin(B); return (near(a, b) + near(b, a)) * .8; };
  const perms = (n) => n < 2 ? [[0]] : perms(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])), PM = [0, 1, 2, 3, 4].map((n) => n ? perms(n) : []);
  // ㅏ 와 ㅓ 처럼 짧은 획이 긴 획의 어느 쪽에 붙었는지로 갈리는 모음자
  const SIDE = { ㅏ: 1, ㅑ: 1, ㅓ: -1, ㅕ: -1 }, wrong = (S, k) => { if (S.length < 2) return 0; const h = S.map((s) => Math.abs(s[N - 1][1] - s[0][1])), m = h.indexOf(Math.max(...h)), x = (s) => s.reduce((a, p) => a + p[0], 0) / N, r = S.filter((_, i) => i !== m).reduce((a, s) => a + x(s), 0) / (S.length - 1); return (r - x(S[m])) * k > 0 ? 0 : .1; };
  /** 획 묶음 하나와 낱자의 다름(0 = 똑같음). p = 어느 획이 본의 몇 번째 획인지 */
  function match(S, j) {
    let best = { d: 9 }; const lean = SIDE[j] ? wrong(S, SIDE[j]) : 0;
    for (const t of T[j]) {
      let d, p = null; const n = t.S.length;
      if (j === 'ㅇ') { const c = S.length === 1 ? S[0] : null, gap = c ? Math.hypot(c[0][0] - c[N - 1][0], c[0][1] - c[N - 1][1]) : .4; d = cloud(S, t.S) + Math.max(0, gap - .3) * .4 + .05 * (S.length - 1) + corner(S) * .12; }
      else if (n === S.length && n <= 4) { d = 9; const M = S.map((a) => t.S.map((b) => Math.min(along(a, b), along(back(a), b)))); for (const q of PM[n]) { let s = 0; for (let i = 0; i < n; i++) s += M[i][q[i]]; if (s / n < d) { d = s / n; p = q; } } }
      else { d = cloud(S, t.S) + .07 * Math.abs(n - S.length) + .02; }
      d += lean; if (d < best.d) best = { d, p, v: t.v, n };
    }
    return best;
  }
  const corner = (S) => { let m = 0; for (const s of S) for (let i = 3; i < N - 3; i++) { const a = Math.atan2(s[i][1] - s[i - 2][1], s[i][0] - s[i - 2][0]), b = Math.atan2(s[i + 2][1] - s[i][1], s[i + 2][0] - s[i][0]); let d = Math.abs(a - b); if (d > Math.PI) d = 2 * Math.PI - d; m = Math.max(m, d); } return Math.max(0, m - 1.45); };      // 뾰족하게 꺾인 데가 있으면 ㅇ 이 아님

  /** 한 칸에 쓴 획들 → 글자. hint = 쓰려던 글자(아슬아슬할 때만 그쪽으로 읽음). {ch, parts:[{j, S}], d} 또는 null(못 알아봄) */
  function read(raw, size, hint) {
    const S = raw.filter((s) => s.length > 1 && len(s) > size * .035); if (S.length < 2 || S.length > 18) return { ch: null, d: 9, n: S.length };
    let r = seek(S, hint);
    if (r.d > .16) for (let i = 0; i < S.length - 1; i++) { const U = [...S.slice(0, -1)]; U.splice(i, 0, S[S.length - 1]); const q = seek(U, hint); if (q.d < r.d - .03) r = q; }      // 빠뜨린 획을 마지막에 채운 것
    return r.d < (r.ch === hint ? .22 : .175) ? r : { ch: null, near: r.ch, d: r.d, n: S.length };
  }
  function seek(S, hint) {
    const n = S.length, memo = {}, all = box(S), W = Math.max(all.w, 1), H = Math.max(all.h, 1);
    const top = (a, b, set) => { const k = a + ',' + b + (set === CON); return (memo[k] ??= (() => { const G = S.slice(a, b), g = fit(G), o = []; for (const j in set) { const c = set[j][0].length; if (b - a > c + 2) continue; const m = match(g, j); if (m.d < .34) o.push({ j, d: m.d }); } o.sort((x, y) => x.d - y.d); return { b: box(G), c: o.slice(0, 5) }; })()); };
    const ONE = (a, b) => top(a, b, CON).c.map((x) => ({ j: x.j, d: x.d, parts: [{ j: x.j, S: S.slice(a, b) }] })), many = {};
    const cons = (a, b, table) => (many[a + ',' + b + (table === PAIR)] ??= (() => { const o = ONE(a, b); for (let m = a + 1; m < b; m++) { const x = top(a, m, CON), y = top(m, b, CON); if (y.b.cx - x.b.cx < W * .12) continue; for (const p of x.c) for (const q of y.c) { const t = table[p.j + q.j]; if (t) o.push({ j: t, d: (p.d * (m - a) + q.d * (b - m)) / (b - a) + .008, parts: [{ j: p.j, S: S.slice(a, m) }, { j: q.j, S: S.slice(m, b) }] }); } } return o.sort((x, y) => x.d - y.d).slice(0, 6); })());
    let best = { d: 9, ch: null };
    for (let a = 1; a < n; a++) { const A = cons(0, a, TWIN), ab = box(S.slice(0, a)); if (!A.length) continue;
      for (let b = a + 1; b <= n && b <= a + 4; b++) { const B = top(a, b, VOW), C = b < n ? cons(b, n, PAIR) : [{ j: '', d: 0, parts: [] }]; if (!B.c.length || !C.length) continue; const cb = b < n ? box(S.slice(b)) : null;
        for (const v of B.c) { let w = 0; const flat = FLAT.has(v.j);
          if (flat) { if (B.b.cy - ab.cy < H * .12) w += .1; if (B.b.w < W * .5) w += .04; } else { if (B.b.cx - ab.cx < W * .15) w += .12; if (B.b.h < ab.h * .7) w += .05; }
          if (cb) { if (cb.cy - ab.cy < H * .3) w += .14; if (cb.cy - B.b.cy < H * .12) w += .1; } else if (!flat && ab.h < H * .3) w += .03;
          for (const x of A) for (const y of C) { const d = (x.d * a + v.d * (b - a) + y.d * (n - b)) / n * .7 + Math.max(x.d, v.d, y.d) * .3 + w, ch = join(x.j, v.j, y.j), e = ch === hint ? d - .03 : d; if (e < best.d) best = { d: e, ch, parts: [...x.parts, { j: v.j, S: S.slice(a, b) }, ...y.parts] }; } } } }
    return best;
  }
  /** 한 칸에 낱자 하나만 쓴 것이 어느 낱자인지. kind = 'c' 자음자, 'v' 모음자, hint = 쓰려던 낱자(아슬아슬할 때만 그쪽으로) */
  function one(raw, size, kind, hint) {
    const S = raw.filter((s) => s.length > 1 && len(s) > size * .035); if (!S.length || S.length > 6) return { j: null, d: 9 }; const g = fit(S), o = Object.keys(kind === 'c' ? CON : VOW).map((j) => ({ j, d: match(g, j).d })).sort((a, b) => a.d - b.d), h = o.find((x) => x.j === hint);
    if (h && h.d < .21 && h.d < o[0].d + .035) return h; return o[0].d < .2 ? o[0] : { j: null, d: o[0].d, near: o[0].j };
  }
  /** 낱자 하나를 획순대로 썼는지. {ok} 또는 {ok:false, why:'count'|'order'|'dir', at} */
  function order(j, S) {
    const M = ALL[j][0]; if (S.length !== M.length) { return j === 'ㅈ' || j === 'ㅊ' ? { ok: true } : { ok: false, why: 'count', want: M.length, got: S.length }; }
    if (j === 'ㅇ') return turn(S[0]) < 0 ? { ok: true } : { ok: false, why: 'dir', at: 0 };
    const g = fit(S), m = match(g, j); if (!m.p) return { ok: true };
    for (let i = 0; i < m.p.length; i++) if (m.p[i] !== i) return { ok: false, why: 'order', at: i, did: m.p[i] };
    let t = null, d = 9; for (const x of T[j]) if (x.S.length === g.length) { const e = g.reduce((s, a, i) => s + Math.min(along(a, x.S[i]), along(back(a), x.S[i])), 0); if (e < d) { d = e; t = x.S; } }
    for (let i = 0; i < g.length; i++) if (along(back(g[i]), t[i]) < along(g[i], t[i]) - .04) return { ok: false, why: 'dir', at: i };
    return { ok: true };
  }
  const turn = (s) => { let a = 0; for (let i = 0; i < s.length; i++) { const p = s[i], q = s[(i + 1) % s.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; };      // 화면 좌표: 음수 = 시계 반대 방향
  /** 한 획씩 쓰는 동안: 지금까지 쓴 획이 맞는 차례인지 */
  function step(j, S) {
    const M = ALL[j][0], k = S.length - 1; if (k >= M.length) return { ok: false, why: 'more' };
    if (j === 'ㅇ') { const g = fit(S), d = match(g, j).d; return d > .25 ? { ok: false, why: 'shape' } : turn(S[0]) < 0 ? { ok: true } : { ok: false, why: 'dir' }; }
    const g = fit(S), A = VOW[j] ? [.75, 1, 1.4, 1.8] : ASP;
    const far = (idx, rev = false) => Math.min(...A.map((a) => { const t = fit(stretch(idx.map((i) => M[i]), a)); let s = 0; g.forEach((x, i) => { s = Math.max(s, along(rev && i === k ? back(x) : x, t[i])); }); return s; }));
    const base = [...Array(k).keys()], OK = .27, me = far([...base, k]); let alt = 9; for (let i = 0; i < M.length; i++) if (i > k) alt = Math.min(alt, far([...base, i]), far([...base, i], true)); const rv = far([...base, k], true);
    if (me < OK && me <= alt + .02 && me <= rv) return { ok: true }; if (rv < OK && rv < me && rv <= alt) return { ok: false, why: 'dir' }; if (alt < OK) return { ok: false, why: 'order' };
    if (k + 1 < M.length) { const one = cloud(g, fit([...base, k, k + 1].map((i) => M[i]))), all = cloud(g, fit(M)); if (Math.min(one, all) < .12) return { ok: false, why: 'merge' }; }
    return me < OK ? { ok: true } : { ok: false, why: 'shape' };
  }
  const NAME = { ㄱ: '기역', ㄴ: '니은', ㄷ: '디귿', ㄹ: '리을', ㅁ: '미음', ㅂ: '비읍', ㅅ: '시옷', ㅇ: '이응', ㅈ: '지읒', ㅊ: '치읓', ㅋ: '키읔', ㅌ: '티읕', ㅍ: '피읖', ㅎ: '히읗', ㅏ: '아', ㅓ: '어' };
  globalThis.Hangul = { read, one, order, step, join, ALL, FLAT, NAME, box, len };
})();
export const Hangul = globalThis.Hangul;
