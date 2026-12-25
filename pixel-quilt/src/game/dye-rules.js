// 개인전 미니게임 "어부 옷 염색하기" 규칙 (화면과 따로) — 첫 판 2026-12-25 (사용자 아이디어, 기획서 9장)
// - 화면을 넷으로 나눠 각자 통 하나. 가운데에 어부가 원하는 색이 옷 모양으로 나옴. 눈으로 보고 맞춤.
// - 물감 빨강·노랑·파랑과 물: 누르고 있는 동안 쏟아짐. 넣은 것은 못 빼고 다른 것을 더 넣어 고침. 통에는 FULL 만큼까지.
// - 쏟은 물감은 얼룩덜룩하게 떠 있음. 저어야(흔들기 또는 버튼) 진짜 색이 보임. 점수는 섞은 뒤의 색으로 셈.
// - 다 됐으면 옷을 담금 → 그 옷은 끝. 먼저 끝낸 고양이는 아직 섞는 고양이의 통에 물감 한 방울을 한 번 던질 수 있음.
// - 옷 세 벌: 모자(두 색) → 조끼(두 색 + 물) → 앞치마(세 색 + 물). 한 벌 25초. 한 벌에 0~100점, 숫자는 담근 뒤에 다 같이 보여 줌.
// - 입력: pour 0~3(누르는 동안) · stir 저은 번 수 · done 담그기 · fling 고양이 이름
import { rng, clamp01, lerp } from './mini-util.js';

export const DYE = { ROUNDS: 3, SHOW: 1.8, MIX: 25, DIP: 1.7, SCORE: 3.6, RATE: 1.05, FULL: 8, STIR: 0.2, MIN: 0.8, DROP: 0.55, FLY: 0.75, NEAR: 0.012, FAR: 0.22 };
const D = DYE;
/** 물감: 빨강, 노랑, 파랑, 물 */
export const PAINT = ['#ea4a45', '#fbcf33', '#3f86df', '#eef8fb'], CLOTH = ['hat', 'vest', 'apron'];

// ───────── 색 섞기: 물감 셋의 비율을 모서리 여덟 색 사이에서 섞음(노랑 + 파랑 = 초록) ─────────
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), toHex = (c) => '#' + c.map((v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, '0')).join('');
//            물(색 없음)   빨강        노랑        주황        파랑        보라        초록        셋 다
const CORNER = ['#f3fafb', PAINT[0], PAINT[1], '#f58a33', PAINT[2], '#8d52bd', '#3cb062', '#74503f'].map(hexRGB);
/** 넣은 양 [빨강, 노랑, 파랑, 물] → 다 섞은 색 [r, g, b] 0~1. 물이 많을수록 연함 */
export function mixRGB(a) {
  const paint = a[0] + a[1] + a[2]; if (paint < 1e-4) return CORNER[0].slice(); const m = Math.max(a[0], a[1], a[2]), w = [a[0] / m, a[1] / m, a[2] / m], s = paint / (paint + a[3] * 1.15), out = [0, 0, 0];
  for (let i = 1; i < 8; i++) { const k = (i & 1 ? w[0] : 1 - w[0]) * (i & 2 ? w[1] : 1 - w[1]) * (i & 4 ? w[2] : 1 - w[2]); for (let j = 0; j < 3; j++) out[j] += CORNER[i][j] * k; }
  return out.map((v, j) => lerp(CORNER[0][j], v, s ** 0.9));
}
export const mixHex = (a) => toHex(mixRGB(a));
/** 눈에 보이는 색 차이(OKLab 거리) */
function lab([r, g, b]) { r = lin(r); g = lin(g); b = lin(b); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; }
export const diff = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
/** 색 차이 → 0~100점 */
export const points = (d) => Math.round(100 * clamp01(1 - (d - D.NEAR) / (D.FAR - D.NEAR)));

const sum = (a) => a[0] + a[1] + a[2] + a[3];
export function createDye(kinds, { seed = 1, dur = 0 } = {}) {
  const rand = rng(seed), S = { t: 0, dur: D.ROUNDS * (D.SHOW + D.MIX + D.DIP + D.SCORE), over: false, events: [], players: [], round: -1, phase: '', t0: 0, left: null, want: null, wantHex: '#ffffff', drops: [] }, MIX = dur ? Math.max(5, dur / 3) : D.MIX;
  const ev = (type, o = {}) => S.events.push({ type, ...o }); kinds.forEach((kind, i) => S.players.push({ kind, i, a: [0, 0, 0, 0], m: 1, pour: -1, stirT: -9, done: false, doneT: 0, flung: false, score: 0, got: [], hex: [] }));
  // 이번 판의 색 셋: 같은 두 색이 잇달아 나오지 않게
  const pairs = rand.mix([[0, 1], [1, 2], [0, 2]]), two = (pr) => { const a = [0, 0, 0, 0], k = rand.pick([1, 2, 2, 3]), f = rand() < 0.5; a[pr[0]] = f ? k : 1; a[pr[1]] = f ? 1 : k; return a; };
  const recipes = [two(pairs[0]), (() => { const a = two(pairs[1]); a[3] = (a[0] + a[1] + a[2]) * rand.range(0.7, 1.3); return a; })(), (() => { const o = rand.mix([0, 1, 2]), a = [0, 0, 0, 0]; a[o[0]] = 3; a[o[1]] = rand.range(1, 2); a[o[2]] = rand.range(0.5, 0.8); a[3] = (a[0] + a[1] + a[2]) * rand.range(0.35, 0.8); return a; })()];
  function start() { S.round++; S.phase = 'show'; S.t0 = S.t; S.recipe = recipes[S.round]; S.want = mixRGB(S.recipe); S.wantHex = toHex(S.want); S.drops = []; for (const p of S.players) Object.assign(p, { a: [0, 0, 0, 0], m: 1, pour: -1, done: false, flung: false }); ev('want', { round: S.round, hex: S.wantHex }); }
  start();
  const add = (p, i, v) => { const T = sum(p.a), n = Math.min(v, D.FULL - T); if (n <= 0) return 0; p.a[i] += n; p.m *= T / (T + n) || 0; if (Math.max(...p.a) > T + n - 1e-6) p.m = 1; return n; };
  function finish(p) { p.done = true; p.doneT = S.t; p.pour = -1; p.m = 1; const c = mixRGB(p.a); p.hex[S.round] = toHex(c); p.got[S.round] = sum(p.a) < D.MIN / 2 ? 0 : points(diff(c, S.want)); ev('dip', { who: p.kind }); }

  function step(dt, inputs = {}) {
    if (S.over) return; S.t += dt; const u = S.t - S.t0; S.left = S.phase === 'mix' ? MIX - u : null;
    if (S.phase === 'show') { if (u >= D.SHOW) { S.phase = 'mix'; S.t0 = S.t; } return; }
    if (S.phase === 'mix') {
      for (const p of S.players) {
        const q = inputs[p.kind] || {};
        if (p.done) { const o = q.fling && S.players.find((v) => v.kind === q.fling); if (o && o !== p && !p.flung && !o.done && S.t - p.doneT > 0.6) { p.flung = true; const i = Math.floor(rand() * 3); S.drops.push({ from: p.kind, to: o.kind, i, t0: S.t }); ev('fling', { who: p.kind, to: o.kind, i }); } continue; }
        const i = q.pour ?? -1, was = p.pour; p.pour = -1; if (i >= 0 && i < 4 && sum(p.a) < D.FULL - 1e-6) { p.pour = i; add(p, i, D.RATE * dt); if (was !== i) { p.drip = S.t; ev('pour', { who: p.kind, i }); } else if (S.t - p.drip > 0.3) { p.drip = S.t; ev('drip', { who: p.kind, i }); } if (sum(p.a) >= D.FULL - 1e-6) ev('full', { who: p.kind }); }
        if (q.stir && p.a.some((v) => v)) { p.m = Math.min(1, p.m + D.STIR * q.stir); if (p.m > 0.97) p.m = 1; if (S.t - p.stirT > 0.16) ev('stir', { who: p.kind }); p.stirT = S.t; }
        if (q.done && sum(p.a) >= D.MIN) finish(p);
      }
      for (let k = S.drops.length - 1; k >= 0; k--) { const d = S.drops[k]; if (S.t - d.t0 < D.FLY) continue; S.drops.splice(k, 1); const o = S.players.find((v) => v.kind === d.to), hit = !o.done; if (hit) add(o, d.i, D.DROP); ev('plop', { from: d.from, to: d.to, i: d.i, hit }); }
      if (S.t - S.t0 >= MIX || S.players.every((p) => p.done)) { for (const p of S.players) if (!p.done) finish(p); S.phase = 'dip'; S.t0 = S.t; S.left = null; S.drops = []; } return;
    }
    if (S.phase === 'dip') { if (u >= D.DIP) { S.phase = 'score'; S.t0 = S.t; const best = Math.max(...S.players.map((p) => p.got[S.round])); for (const p of S.players) p.score += p.got[S.round]; ev('score', { best, round: S.round }); } return; }
    if (u >= D.SCORE) { if (S.round + 1 < D.ROUNDS) start(); else { S.over = true; ev('end'); } }
  }
  const near = (p) => p.got.length ? Math.max(...p.got) : 0;
  return { S, step, sum, MIX, rank: () => [...S.players].sort((a, b) => b.score - a.score || near(b) - near(a) || a.i - b.i).map((p) => p.kind) };
}

// ───────── 컴퓨터 고양이: 색을 보고 어림해서 붓고, 저어 보고, 한두 번 고침 ─────────
export const DYE_BOT = { ERR: [0.35, 0.95], EYE: [0.03, 0.12], GIVE: [0.03, 0.11], WAIT: [1.2, 3.2], FLING: 0.7 };
export function dyeBot(G, kind, m) {
  const { S } = G, p = S.players.find((q) => q.kind === kind), t = S.t, B = DYE_BOT, q = { pour: -1, stir: 0, done: false, fling: null }; m.r ??= rng((p.i + 3) * 6151 + Math.round(S.want[0] * 1e6)); const R = m.r; if (S.phase !== 'mix') return q;
  if (m.round !== S.round) { m.round = S.round; const e = R.range(...B.ERR), T = R.range(2.6, 3.8), s = sum(S.recipe); m.plan = S.recipe.map((v, i) => [i, v / s * T * Math.max(0.1, 1 + (R() * 2 - 1) * e * 1.6)]).filter((v) => v[1] > 0.12); R.mix(m.plan); m.eye = R.range(...B.EYE); m.give = R.range(...B.GIVE); m.fix = 0; m.tries = Math.floor(R.range(1, 5)); m.at = t + R.range(...B.WAIT); m.tgt = null; m.flingAt = 0; }
  if (p.done) { if (!p.flung && !m.flingAt) m.flingAt = R() < B.FLING ? t + R.range(1.2, 4) : 1e9; if (t > m.flingAt && !p.flung) { const L = S.players.filter((o) => !o.done && o !== p).sort((a, b) => b.score - a.score || R() - 0.5); if (L.length) q.fling = L[0].kind; } return q; }
  if (t < m.at) return q; const left = G.MIX - (t - S.t0);
  if (m.plan.length) { const [i, v] = m.plan[0]; m.goal ??= p.a[i] + v; if (p.a[i] < m.goal && sum(p.a) < D.FULL - 0.01) { q.pour = i; return q; } m.plan.shift(); m.goal = null; m.at = t + R.range(0.7, 2.0); return q; }
  if (p.m < 1) { if (t > (m.st || 0)) { m.st = t + R.range(0.2, 0.4); q.stir = 1; } return q; }
  // 지금 색을 보고: 하나를 조금 더 넣어 나아지면 넣음
  const d0 = diff(mixRGB(p.a), S.want); if (d0 < m.give || m.fix >= m.tries || left < 1.5 || sum(p.a) > D.FULL - 0.3) { q.done = true; return q; }
  let best = null; for (let i = 0; i < 4; i++) for (const v of [0.2, 0.45, 0.9]) { const a = p.a.slice(); a[i] += v; const d = diff(mixRGB(a), S.want) + (R() - 0.5) * m.eye * 2; if (!best || d < best.d) best = { d, i, v }; }
  m.fix++; m.at = t + R.range(1.5, 3.4); if (best.d < d0 - 0.004) m.plan = [[best.i, best.v]]; else if (m.fix > 2) q.done = true; return q;
}
