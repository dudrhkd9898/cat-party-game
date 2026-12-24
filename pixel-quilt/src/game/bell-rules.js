// 개인전 미니게임 "방울 훔치기" 규칙 (2026-12-24 첫 판, 기획서 9장). 화면과 따로: 자동 시험 tools/game/bell_rules_test.mjs
// 까만 난파선 안. 소리를 내면 파동(S.waves)이 퍼지고, 파동이 닿은 것만 잠깐 보인다. 눈이 안 보이는 귀신은 제 몸에 닿은 파동만 듣는다.
// 방울을 주워 내 바구니에 넣으면 1점. 들고 걸으면 딸랑거리고 많이 들수록 멀리 들린다. 잡히면 든 것을 다 쏟는다.
// 좌표: x 오른쪽, y 위쪽(화면 안쪽), m. 고양이 0.4m.
export const BELL = {
  DUR: 75, W: 10, H: 5.6, R: 0.13, GR: 0.2, WAVE: 5.2,
  V: 1.65, HEAVY: 0.065, SNEAK: 0.5,                 // 달리기 빠르기, 방울 하나마다 느려지는 몫, 조이스틱을 이만큼보다 살짝 밀면 살금살금(빠르기 0.75)
  STEP: 0.45, STEP_R: 0.5, JING: 0.43,               // 발소리: 이만큼 갈 때마다, 빈손 반지름, 방울 하나마다 더 멀리
  MEOW: 2.3, MEOW_CD: 0.8, VOICE0: 1.3, VOICE1: 3.7, // 냥! 버튼, 마이크(작게 ~ 크게)
  HEAR: 1.25,                                        // 귀신은 파동보다 조금 멀리까지 들음
  BELLS: 10, FLOOR: 8, POUR: 0.17,
  CREAK_R: 3.2, CREAK_CD: 3, NET_N: 12, NET_R: 0.2, HOLE_R: 0.27, HOLE_T: 0.5, HOLE_IN: 1.3, CANNON_CD: 10, CANNON_R: 0.55,
  TILT: 36, TILT_T: 6.5, LAST: 15,
  G_ROAM: 0.8, G_HUNT: 1.5, G_MAX: 2.15, G_CATCH: 0.36, G_HUSH: 0.23, STUN: 1.6, SAFE: 3.8,
};
const B = BELL, HX = B.W / 2, HY = B.H / 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hyp = Math.hypot;
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ───────── 배 안: 선실 7개. 벽 = 네모 [x0, y0, x1, y1] ─────────
const DOOR = 0.36, T = 0.05, X1 = 2.6, Y1 = 1.1;
/** 벽 한 줄을 문 자리마다 끊음 */
const wall = (axis, at, a, b, doors) => { const out = [], cut = [a, ...doors.flatMap((d) => [d - DOOR, d + DOOR]), b]; for (let i = 0; i < cut.length; i += 2) out.push(axis === 'x' ? [at - T, cut[i], at + T, cut[i + 1]] : [cut[i], at - T, cut[i + 1], at + T]); return out; };
export const WALLS = [
  ...wall('x', -X1, -HY, HY, [-1.9, -0.5, 0.5, 1.9]), ...wall('x', X1, -HY, HY, [-1.9, -0.5, 0.5, 1.9]),
  ...wall('y', Y1, -X1, X1, [-1.3, 1.3]), ...wall('y', -Y1, -X1, X1, [-1.3, 1.3]),
  ...wall('y', 0, -HX, -X1, [-3.9]), ...wall('y', 0, X1, HX, [3.9]),
];
export const DOORS = [...[-X1, X1].flatMap((x) => [-1.9, -0.5, 0.5, 1.9].map((y) => ({ x, y, axis: 'x' }))), ...[Y1, -Y1].flatMap((y) => [-1.3, 1.3].map((x) => ({ x, y, axis: 'y' }))), { x: -3.9, y: 0, axis: 'y' }, { x: 3.9, y: 0, axis: 'y' }];
export const ROOMS = [
  { id: 'hold', x: 0, y: 0, w: 5.2, h: 2.2 }, { id: 'galley', x: 0, y: 1.95, w: 5.2, h: 1.7 }, { id: 'guns', x: 0, y: -1.95, w: 5.2, h: 1.7 },
  ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy], i) => ({ id: 'cabin' + i, x: sx * 3.8, y: sy * 1.4, w: 2.4, h: 2.8 })),
];
export const roomOf = (x, y) => { const i = ROOMS.findIndex((r) => Math.abs(x - r.x) <= r.w / 2 + 0.01 && Math.abs(y - r.y) <= r.h / 2 + 0.01); return i < 0 ? 0 : i; };
export const BASKETS = [[-4.55, 2.35], [4.55, 2.35], [-4.55, -2.35], [4.55, -2.35]].map(([x, y]) => ({ x, y, r: 0.3 }));
export const CANNONS = [{ x: 0, y: 2.45, dir: 1 }, { x: 0, y: -2.45, dir: -1 }];
/** 못 지나가는 둥근 것 */
export const POSTS = [{ kind: 'mast', x: 0, y: 0, r: 0.2 }, { kind: 'crate', x: -1.5, y: 0, r: 0.2 }, { kind: 'crate', x: 1.5, y: 0, r: 0.2 }, ...CANNONS.map((c) => ({ kind: 'cannon', x: c.x, y: c.y, r: 0.27 })),
  ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy]) => [{ kind: 'crate', x: sx * 3.1, y: sy * 2.5, r: 0.18 }, { kind: 'chest', x: sx * 4.7, y: sy * 0.4, r: 0.18 }])];

function push(o, r) {      // 벽·둥근 것·배 바깥에서 밀어냄
  for (let k = 0; k < 2; k++) {
    for (const [x0, y0, x1, y1] of WALLS) { const cx = clamp(o.x, x0, x1), cy = clamp(o.y, y0, y1), dx = o.x - cx, dy = o.y - cy, d = hyp(dx, dy); if (d >= r) continue; if (d > 1e-6) { o.x = cx + dx / d * r; o.y = cy + dy / d * r; } else if (x1 - x0 < y1 - y0) o.x = o.x < (x0 + x1) / 2 ? x0 - r : x1 + r; else o.y = o.y < (y0 + y1) / 2 ? y0 - r : y1 + r; }
    for (const p of POSTS) { const dx = o.x - p.x, dy = o.y - p.y, d = hyp(dx, dy) || 1e-6, m = r + p.r; if (d < m) { o.x = p.x + dx / d * m; o.y = p.y + dy / d * m; } }
  }
  o.x = clamp(o.x, -HX + r, HX - r); o.y = clamp(o.y, -HY + r, HY - r);
}
// ───────── 길 찾기: 0.2m 칸 ─────────
const C = 0.2, NX = Math.round(B.W / C), NY = Math.round(B.H / C), cx = (i) => -HX + C * (i % NX + 0.5), cy = (i) => -HY + C * (Math.floor(i / NX) + 0.5), cellOf = (x, y) => clamp(Math.floor((x + HX) / C), 0, NX - 1) + NX * clamp(Math.floor((y + HY) / C), 0, NY - 1);
const hits = (x, y, r) => WALLS.some(([x0, y0, x1, y1]) => hyp(x - clamp(x, x0, x1), y - clamp(y, y0, y1)) < r) || POSTS.some((p) => hyp(x - p.x, y - p.y) < r + p.r) || Math.abs(x) > HX - r || Math.abs(y) > HY - r;
const FREE = Object.fromEntries([['cat', B.R + 0.02], ['ghost', B.GR + 0.02]].map(([k, r]) => [k, Uint8Array.from({ length: NX * NY }, (_, i) => (hits(cx(i), cy(i), r) ? 0 : 1))]));
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function nearFree(i, ok) { if (ok(i)) return i; const x = i % NX, y = Math.floor(i / NX); for (let r = 1; r < 5; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const a = x + dx, b = y + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) === r && a >= 0 && b >= 0 && a < NX && b < NY && ok(a + b * NX)) return a + b * NX; } return i; }
/** 목적지에서 모든 칸까지 거리(칸 수 ×2, 비스듬히 3). avoid = 피할 함정들(지나가면 비쌈) */
export function field(x, y, who = 'cat', avoid = null) {
  const F = FREE[who], D = new Float32Array(NX * NY).fill(1e9), extra = avoid?.length ? new Uint8Array(NX * NY) : null; if (extra) for (const a of avoid) { const R = a.r + 0.13; for (let i = 0; i < D.length; i++) if (hyp(cx(i) - a.x, cy(i) - a.y) < R) extra[i] = 30; }
  const s = nearFree(cellOf(x, y), (i) => F[i]); D[s] = 0; const Q = [[s]]; for (let d = 0; d < Q.length; d++) { for (const i of Q[d] || []) { if (D[i] < d) continue; const ix = i % NX, iy = Math.floor(i / NX); for (let k = 0; k < 8; k++) { const [dx, dy] = NB[k], a = ix + dx, b = iy + dy; if (a < 0 || b < 0 || a >= NX || b >= NY) continue; const j = a + b * NX; if (!F[j] || (k > 3 && (!F[ix + b * NX] || !F[a + iy * NX]))) continue; const n = d + (k > 3 ? 3 : 2) + (extra ? extra[j] : 0); if (n < D[j]) { D[j] = n; (Q[n] ??= []).push(j); } } } }
  D.who = who; return D;
}
const clear = (x0, y0, x1, y1, F) => { const L = hyp(x1 - x0, y1 - y0), n = Math.ceil(L / 0.09); for (let k = 1; k <= n; k++) if (!F[cellOf(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)]) return false; return true; };
/** 거리판을 따라 갈 방향. 똑바로 갈 수 있는 데까지 건너뜀(함정을 피하는 중이면 짧게) */
export function steer(D, x, y, short = false) {
  const F = FREE[D.who]; let i = nearFree(cellOf(x, y), (k) => F[k] && D[k] < 1e8), best = i; for (let n = 0; n < (short ? 3 : 14); n++) { const ix = i % NX, iy = Math.floor(i / NX); let b = i; for (const [dx, dy] of NB) { const a = ix + dx, q = iy + dy; if (a < 0 || q < 0 || a >= NX || q >= NY) continue; const j = a + q * NX; if (D[j] < D[b] && (!(dx && dy) || (F[ix + q * NX] && F[a + iy * NX]))) b = j; } if (b === i) break; i = b; if (n < 1 || clear(x, y, cx(i), cy(i), F)) best = i; else break; }
  const dx = cx(best) - x, dy = cy(best) - y, L = hyp(dx, dy) || 1; return { x: dx / L, y: dy / L, left: D[nearFree(cellOf(x, y), (k) => F[k])] * C / 2 };
}
export const wayLen = (D, x, y) => D[nearFree(cellOf(x, y), (k) => FREE[D.who][k])] * C / 2;

// ───────── 판 ─────────
export function createBell(kinds, { seed = 1, dur = B.DUR } = {}) {
  const rand = rng(seed), S = { t: 0, dur, over: false, events: [], waves: [], bells: [], traps: [], players: [], barrels: [], tilt: 0, L: { WALLS, DOORS, ROOMS, BASKETS, CANNONS, POSTS } };
  const seats = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
  let bid = 0; const ev = (type, o = {}) => S.events.push({ type, t: S.t, ...o });
  for (const [x, y] of [[-1.9, 2.55], [1.9, 2.55], [-1.9, -2.55], [1.9, -2.55], [-2.2, 0.88], [2.2, -0.88]]) S.barrels.push({ x, y, x0: x, vx: 0, r: 0.16, roll: 0, seenT: -99 });
  // 함정: 문 앞·바구니·대포에서 떨어진 자리
  const spare = (x, y, gap) => !hits(x, y, 0.26) && DOORS.every((d) => hyp(d.x - x, d.y - y) > 0.5) && BASKETS.every((b) => hyp(b.x - x, b.y - y) > 0.75) && CANNONS.every((b) => hyp(b.x - x, b.y - y) > 0.65) && S.barrels.every((b) => hyp(b.x - x, b.y - y) > 0.45) && S.traps.every((q) => q.gone > S.t || hyp(q.x - x, q.y - y) > gap);
  const place = (room, gap = 0.75) => { const r = ROOMS[room]; for (let n = 0; n < 200; n++) { const x = r.x + (rand() - 0.5) * (r.w - 0.5), y = r.y + (rand() - 0.5) * (r.h - 0.5); if (spare(x, y, gap)) return { x, y }; } return null; };
  const trap = (kind, room, r) => { const p = place(room); if (p) S.traps.push({ kind, room, ...p, r, seenT: -99, readyT: 0, broken: false, crack: 0, gone: 0, a: rand() < 0.5 ? 0 : Math.PI / 2 }); };
  for (const [kind, r, rooms] of [['hole', B.HOLE_R, [3, 4, 5, 6]], ['net', B.NET_R, [0, 0, 1, 2]], ['creak', 0.24, [0, 0, 1, 1, 2, 2, 3, 4, 5, 6]]]) for (const q of rooms) trap(kind, q, r);
  const addBell = (x, y, vx = 0, vy = 0, by = null) => { const b = { id: bid++, x, y, vx, vy, seenT: -99, freeT: S.t + (vx || vy ? 0.55 : 0), by }; S.bells.push(b); return b; };
  function newBell(room) { const p = (() => { for (let n = 0; n < 60; n++) { const q = place(room ?? (rand() < 0.45 ? 0 : 1 + Math.floor(rand() * 6)), 0.4); if (q && S.bells.every((b) => hyp(b.x - q.x, b.y - q.y) > 0.4) && S.players.every((c) => hyp(c.x - q.x, c.y - q.y) > 0.6)) return q; } return null; })(); if (p) addBell(p.x, p.y); }
  kinds.forEach((kind, i) => { const b = BASKETS[seats[i]]; S.players.push({ kind, i, home: seats[i], x: b.x - Math.sign(b.x) * 0.45, y: b.y - Math.sign(b.y) * 0.35, vx: 0, vy: 0, face: b.x < 0 ? 0 : Math.PI, bells: 0, score: 0, stun: 0, safe: 0, net: null, netN: 0, hole: 0, holeTo: null, walk: 0, meowT: -9, noiseT: -9, pourT: 0, caught: 0, vis: -99, onTrap: null, sneak: false, scoreT: 0 }); });
  for (const room of [0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 4, 5, 6, 0].slice(0, B.BELLS)) newBell(room);
  const cannon = CANNONS.map(() => ({ readyT: 0 })); S.cannon = cannon;
  /** 귀신. eye = 쫓는 중(화면에 빨간 눈이 보임) */
  const g = S.ghost = { x: 0, y: 0.55, vx: 0, vy: 0, face: 0, mode: 'sleep', until: 3.5, tx: 0, ty: 0, int: 0, intT: -9, lock: 0, hx: 0, hy: 0, ht: -9, pvx: 0, pvy: 0, sp: 0, victim: null, victimT: -99, visit: ROOMS.map(() => -20), heat: ROOMS.map(() => 0), pokes: [], D: null, Dk: '', vis: -99, eye: false, humT: 3, catches: 0 };

  /** 소리: 파동 하나. by = 낸 고양이(없으면 배나 귀신) */
  function sound(x, y, R, kind, by = null, v = B.WAVE) { S.waves.push({ x, y, R, kind, by, v, t0: S.t, heard: by === 'ghost' }); if (by && by !== 'ghost') { const p = S.players.find((q) => q.kind === by); if (p) p.noiseT = S.t; } }
  const jing = (n) => B.STEP_R + B.JING * n;
  function spill(p, n, sp = 1.1) { n = Math.min(n, p.bells); p.bells -= n; for (let k = 0; k < n; k++) { const a = rand() * 6.283, v = sp * (0.5 + rand() * 0.7); addBell(p.x, p.y, Math.cos(a) * v, Math.sin(a) * v, p.kind); } if (n) ev('spill', { who: p.kind, n, x: p.x, y: p.y }); return n; }

  // ───────── 귀신의 머리: 듣고 → 멈칫 → 쫓고 → 둘레를 뒤지고 → 돌아다님 ─────────
  function hear(w, d) {
    if (g.mode === 'sleep' || g.mode === 'gloat') return; const loud = (w.R * B.HEAR - d) / 1.6 + 0.4, same = S.t - g.ht < 1.5 && hyp(w.x - g.hx, w.y - g.hy) < 1.35; g.heat[roomOf(w.x, w.y)] += Math.min(1.5, loud * 0.4);
    let it = loud + (same ? 0.7 : 0); if (!same && g.victim && S.t - g.victimT < 7 && S.players.some((p) => p.kind === g.victim && hyp(p.x - w.x, p.y - w.y) < 0.7)) it -= 2.2;      // 방금 잡은 고양이만 계속 쫓지 않게
    const cur = g.int * Math.exp(-(S.t - g.intT) / 2.1); if (it <= 0.15 || (!same && it < cur * 1.2 + 0.1)) return;
    if (same) { const dt = Math.max(0.1, S.t - g.ht), k = 0.55; g.pvx += (clamp((w.x - g.hx) / dt, -1.6, 1.6) - g.pvx) * k; g.pvy += (clamp((w.y - g.hy) / dt, -1.6, 1.6) - g.pvy) * k; g.lock = Math.min(5, g.lock + 1); } else { g.pvx = g.pvy = 0; g.lock = g.mode === 'hunt' ? 1 : 0; }
    g.hx = w.x; g.hy = w.y; g.ht = S.t; g.int = it; g.intT = S.t;
    const lead = clamp(hyp(w.x - g.x, w.y - g.y) / 2.4, 0, 0.7), q = { x: w.x + g.pvx * lead, y: w.y + g.pvy * lead }; push(q, B.GR); g.tx = q.x; g.ty = q.y;      // 달아나는 쪽을 앞질러 감
    if (g.mode === 'roam' || g.mode === 'search') { g.mode = 'alert'; g.until = S.t + (loud > 3 ? 0.28 : 0.42); ev('alert', { x: g.x, y: g.y }); }
  }
  function roamTo() { const w = ROOMS.map((r, i) => (i === roomOf(g.x, g.y) ? 0.1 : Math.max(0.1, 0.6 + g.heat[i] * 0.8 + (S.t - g.visit[i]) / 14 - hyp(r.x - g.x, r.y - g.y) * 0.08))), sum = w.reduce((a, b) => a + b, 0); let k = rand() * sum, i = 0; while ((k -= w[i]) > 0 && i < 6) i++; const r = ROOMS[i], q = { x: r.x + (rand() - 0.5) * (r.w - 0.9), y: r.y + (rand() - 0.5) * (r.h - 0.8) }; push(q, B.GR); g.mode = 'roam'; g.tx = q.x; g.ty = q.y; g.int = 0; g.lock = 0; }
  function goGhost(dt, sp) { const key = `${cellOf(g.tx, g.ty)}`; if (g.Dk !== key) { g.Dk = key; g.D = field(g.tx, g.ty, 'ghost'); } const near = hyp(g.tx - g.x, g.ty - g.y); let s = steer(g.D, g.x, g.y); if (near < 0.35) s = { x: (g.tx - g.x) / (near || 1), y: (g.ty - g.y) / (near || 1) }; g.sp += clamp(sp - g.sp, -4 * dt, 2.6 * dt); const a = Math.min(1, dt * 7); g.vx += (s.x * g.sp - g.vx) * a; g.vy += (s.y * g.sp - g.vy) * a; g.x += g.vx * dt; g.y += g.vy * dt; push(g, B.GR); if (hyp(g.vx, g.vy) > 0.1) g.face = Math.atan2(g.vy, g.vx); return near; }
  function ghostStep(dt) {
    for (let i = 0; i < 7; i++) g.heat[i] *= Math.exp(-dt / 9); g.visit[roomOf(g.x, g.y)] = S.t; const hurry = S.dur - S.t < B.LAST ? 1.12 : 1; g.eye = g.mode === 'hunt' || g.mode === 'alert';
    if (g.mode === 'sleep') { if (S.t > g.until) { ev('wake', { x: g.x, y: g.y }); sound(g.x, g.y, 1.8, 'hum', 'ghost'); roamTo(); } return; }
    if (S.t > g.humT && g.mode !== 'gloat') { g.humT = S.t + 3.4 + rand() * 1.2; sound(g.x, g.y, 0.95, 'hum', 'ghost', 2.2); }
    if (g.mode === 'gloat') { g.vx = g.vy = g.sp = 0; if (S.t > g.until) roamTo(); return; }
    if (g.mode === 'alert') { g.sp = Math.max(0, g.sp - 6 * dt); g.vx *= 0.8; g.vy *= 0.8; const f = Math.atan2(g.ty - g.y, g.tx - g.x); g.face += clamp(Math.atan2(Math.sin(f - g.face), Math.cos(f - g.face)), -9 * dt, 9 * dt); if (S.t > g.until) g.mode = 'hunt'; }
    else if (g.mode === 'hunt') { const n = goGhost(dt, Math.min(B.G_MAX, B.G_HUNT + g.lock * 0.15) * hurry); if (n < 0.14 || (n < 0.45 && S.t - g.ht > 1.1)) { g.mode = 'search'; g.until = S.t + 2.6; const a0 = hyp(g.pvx, g.pvy) > 0.3 ? Math.atan2(g.pvy, g.pvx) : rand() * 6.283; g.pokes = [0, 2.2, -2.2].map((o) => { const q = { x: g.x + Math.cos(a0 + o) * 0.8, y: g.y + Math.sin(a0 + o) * 0.8 }; push(q, B.GR); return q; }); } }
    else if (g.mode === 'search') { if (g.pokes[0]) { g.tx = g.pokes[0].x; g.ty = g.pokes[0].y; } if (goGhost(dt, 1.0 * hurry) < 0.15) g.pokes.shift(); if (!g.pokes.length || S.t > g.until) roamTo(); }
    else if (goGhost(dt, B.G_ROAM * hurry) < 0.15) roamTo();
    for (const p of S.players) if (p.stun <= 0 && p.safe <= 0 && p.hole <= 0) {
      const d = hyp(p.x - g.x, p.y - g.y), quiet = S.t - p.noiseT > 0.5; if (d > (quiet ? B.G_HUSH : B.G_CATCH)) continue;
      p.stun = B.STUN; p.safe = B.SAFE; p.net = null; p.vx = p.vy = 0; p.caught++; g.catches++; ev('catch', { who: p.kind, n: p.bells, x: p.x, y: p.y }); const n = spill(p, 99); sound(p.x, p.y, 1.6 + n * 0.15, 'catch', p.kind); g.mode = 'gloat'; g.until = S.t + 1.5; g.victim = p.kind; g.victimT = S.t; g.heat[roomOf(p.x, p.y)] = -1.5; break;
    }
  }

  // ───────── 고양이 ─────────
  function catStep(p, dt, q) {
    p.safe = Math.max(0, p.safe - dt);
    if (p.hole > 0) { p.hole -= dt; if (p.hole <= 0) { const h = p.holeTo, c = ROOMS[h.room], a = Math.atan2(c.y - h.y, c.x - h.x); h.broken = true; h.seenT = S.t; p.x = h.x + Math.cos(a) * 0.42; p.y = h.y + Math.sin(a) * 0.42; push(p, B.R); p.safe = Math.max(p.safe, 1); p.popT = S.t; ev('pop', { who: p.kind, x: h.x, y: h.y }); sound(h.x, h.y, 1.7, 'thud', p.kind); } return; }
    if (p.stun > 0) { p.stun -= dt; p.vx = p.vy = 0; return; }
    if (p.net) { p.vx = p.vy = 0; const n = Math.min(3, (q.act ? 1 : 0) + (q.shake || 0)); if (n) { p.netN += n; p.netW = (p.netW || 0) + n; ev('wiggle', { who: p.kind }); if (p.netW >= 3) { p.netW = 0; sound(p.x, p.y, 0.8 + B.JING * p.bells, 'jingle', p.kind); } } if (p.netN >= B.NET_N) { const z = p.net; p.net = null; p.safe = Math.max(p.safe, 0.7); z.gone = S.t + 8; ev('free', { who: p.kind, x: p.x, y: p.y }); } return; }
    let L = hyp(q.x || 0, q.y || 0), ix = q.x || 0, iy = q.y || 0; if (L > 1) { ix /= L; iy /= L; L = 1; } if (L < 0.12) { L = ix = iy = 0; } p.sneak = L > 0 && L <= B.SNEAK; const top = B.V * Math.max(0.6, 1 - B.HEAVY * p.bells), v = L === 0 ? 0 : p.sneak ? 0.75 : top, k = 1 - Math.exp(-dt * 13), tl = S.tilt * 0.55;
    p.vx += ((L ? ix / L * v : 0) - p.vx) * k; p.vy += ((L ? iy / L * v : 0) - p.vy) * k; const x0 = p.x, y0 = p.y; p.x += (p.vx + tl) * dt; p.y += p.vy * dt; push(p, B.R); if (L) p.face = Math.atan2(p.vy, p.vx);
    const mv = hyp(p.x - x0, p.y - y0); if (L) { p.walk += mv; if (p.walk > B.STEP) { p.walk = 0; sound(p.x, p.y, jing(p.bells) * (p.sneak ? 0.42 : 1), p.bells ? 'jingle' : 'step', p.kind); } }
    // 소리 내기·대포
    if (q.voice > 0.08 && S.t - p.meowT > 0.45) { p.meowT = S.t; const R = B.VOICE0 + B.VOICE1 * Math.min(1, q.voice); sound(p.x, p.y, R, 'voice', p.kind); ev('meow', { who: p.kind, x: p.x, y: p.y, R }); }
    if (q.act) { const c = CANNONS.findIndex((o, i) => hyp(o.x - p.x, o.y - p.y) < B.CANNON_R + 0.1 && cannon[i].readyT <= S.t); if (c >= 0) { cannon[c].readyT = S.t + B.CANNON_CD; cannon[c].t = S.t; ev('boom', { who: p.kind, x: CANNONS[c].x, y: CANNONS[c].y, c }); sound(CANNONS[c].x, CANNONS[c].y, 14, 'boom', p.kind, 9); } else if (S.t - p.meowT > B.MEOW_CD) { p.meowT = S.t; sound(p.x, p.y, B.MEOW, 'voice', p.kind); ev('meow', { who: p.kind, x: p.x, y: p.y, R: B.MEOW }); } }
    // 방울 줍기·바구니
    for (let i = S.bells.length - 1; i >= 0; i--) { const b = S.bells[i]; if (b.freeT <= S.t && hyp(b.x - p.x, b.y - p.y) < 0.24) { S.bells.splice(i, 1); p.bells++; ev('pick', { who: p.kind, x: b.x, y: b.y }); sound(p.x, p.y, 0.8 + 0.12 * p.bells, 'jingle', p.kind); } }
    const h = BASKETS[p.home]; if (p.bells && hyp(h.x - p.x, h.y - p.y) < 0.42) { p.pourT -= dt; if (p.pourT <= 0) { p.pourT = B.POUR; p.bells--; p.score++; p.scoreT = S.t; ev('score', { who: p.kind, x: h.x, y: h.y }); sound(h.x, h.y, 1.0, 'jingle', p.kind); S.due.push(S.t + 2.5 + rand() * 1.5); } } else p.pourT = 0.12;
    // 함정
    let on = null; for (const z of S.traps) {
      if (z.gone > S.t) continue; const d = hyp(z.x - p.x, z.y - p.y); if (d > z.r) continue; on = z; if (z.kind === 'creak') { if (!p.sneak && L && z.readyT <= S.t) { z.readyT = S.t + B.CREAK_CD; z.seenT = S.t; z.hitT = S.t; ev('creak', { who: p.kind, x: z.x, y: z.y }); sound(z.x, z.y, B.CREAK_R, 'creak', p.kind); } }
      else if (z.kind === 'net') { if (p.safe <= 0 && z.readyT <= S.t) { p.net = z; p.netN = 0; p.netW = 0; p.x = z.x; p.y = z.y; z.readyT = S.t + 1; z.seenT = S.t; ev('net', { who: p.kind, x: z.x, y: z.y }); sound(z.x, z.y, 1.5, 'thud', p.kind); return; } }
      else if (S.t - (p.popT ?? -9) > 0.8) { if (z.broken ? d < z.r - 0.04 : (z.crack += dt) > Math.max(0.16, B.HOLE_T - 0.06 * p.bells)) { const to = S.traps.filter((o) => o.kind === 'hole' && o !== z && hyp(o.x - z.x, o.y - z.y) > 2); if (!to.length) continue; z.broken = true; z.seenT = S.t; z.crack = 0; ev('fall', { who: p.kind, x: z.x, y: z.y }); spill(p, 1, 0.9); sound(z.x, z.y, 1.7, 'thud', p.kind); p.hole = B.HOLE_IN; p.holeTo = to[Math.floor(rand() * to.length)]; p.vx = p.vy = 0; return; } if (!z.broken && !z.said) { z.said = true; ev('crack', { x: z.x, y: z.y }); sound(z.x, z.y, 0.9, 'creak', p.kind); } }
    } p.onTrap = on;
  }
  S.due = [];

  function step(dt, inputs = {}) {
    if (S.over) return; S.t += dt;
    // 배가 기울어짐: 왼쪽·오른쪽·왼쪽으로 세 번. 나무통이 구름
    const u = S.t - Math.min(B.TILT, S.dur * 0.48); S.tilting = u > 0 && u < B.TILT_T; const was = S.tilt; S.tilt = S.tilting ? Math.sin(u / B.TILT_T * Math.PI * 3) * Math.min(1, u / 0.6) * S0 : 0; if (S.tilting && !S.tilted) { S.tilted = true; ev('tilt', { dir: S0 }); }
    for (const b of S.barrels) { if (S.tilting) b.vx += (S.tilt * 3.2 - b.vx) * Math.min(1, dt * 2.2); else b.vx *= Math.exp(-dt * 2.5); if (Math.abs(b.vx) < 0.02) { b.vx = 0; continue; } const x = b.x, y = b.y; b.x += b.vx * dt; push(b, b.r); b.y = y; const hit = Math.abs(b.x - x - b.vx * dt) > 1e-4; b.roll += (b.x - x) / b.r; if (hit) { if (Math.abs(b.vx) > 0.7) sound(b.x, b.y, 1.2, 'thud'); b.vx *= -0.25; b.x = x + Math.sign(b.x - x) * 0; } b.d = (b.d || 0) + Math.abs(b.x - x); if (b.d > 0.7) { b.d = 0; sound(b.x, b.y, 0.8, 'roll'); } }
    for (const p of S.players) if (p.hole <= 0) for (const b of S.barrels) { const dx = p.x - b.x, dy = p.y - b.y, d = hyp(dx, dy) || 1e-6, m = b.r + B.R; if (d < m) { p.x = b.x + dx / d * m; p.y = b.y + dy / d * m; push(p, B.R); if (Math.abs(b.vx) > 0.9 && p.stun <= 0 && p.safe <= 0 && !p.net) { p.stun = 0.5; p.safe = 1.4; ev('bump', { who: p.kind, x: p.x, y: p.y }); spill(p, 1); } } }
    for (const p of S.players) catStep(p, dt, inputs[p.kind] || {});
    for (const a of S.players) for (const b of S.players) if (a.i < b.i && a.hole <= 0 && b.hole <= 0) { const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 1e-6, m = B.R * 2; if (d < m) { const k = (m - d) / 2; if (!a.net) { a.x -= dx / d * k; a.y -= dy / d * k; push(a, B.R); } if (!b.net) { b.x += dx / d * k; b.y += dy / d * k; push(b, B.R); } } }
    ghostStep(dt);
    for (const z of S.traps) { if (z.kind === 'hole' && !z.broken && !S.players.some((p) => p.onTrap === z)) { z.crack = Math.max(0, z.crack - dt * 0.5); if (!z.crack) z.said = false; } if (z.gone && z.gone <= S.t) { const p = place(Math.floor(rand() * 3)); z.gone = 0; if (p) { z.x = p.x; z.y = p.y; z.seenT = -99; } } }
    for (const b of S.bells) if (b.vx || b.vy) { const o = { x: b.x + b.vx * dt, y: b.y + b.vy * dt }, k = Math.exp(-dt * 3.2); push(o, 0.08); b.x = o.x; b.y = o.y; b.vx *= k; b.vy *= k; if (hyp(b.vx, b.vy) < 0.05) b.vx = b.vy = 0; }
    for (const b of S.bells) for (const o of S.barrels) { const dx = b.x - o.x, dy = b.y - o.y, d = hyp(dx, dy) || 1e-6, m = o.r + 0.12; if (d < m) { b.x = o.x + dx / d * m; b.y = o.y + (dy / d || 1) * m; push(b, 0.08); if (hyp(b.x - o.x, b.y - o.y) < m - 0.02) b.y -= Math.sign(o.y) * 0.3; } }
    while (S.due.length && S.due[0] <= S.t) { S.due.shift(); if (S.bells.length < B.FLOOR) newBell(); }
    // 파동: 지나가며 비춤, 귀신에 닿으면 들음
    for (const w of S.waves) { const r1 = (S.t - w.t0) * w.v, r0 = r1 - w.v * dt, lit = (o) => { const d = hyp(o.x - w.x, o.y - w.y); return d >= r0 - 0.01 && d < r1 && d < w.R; }; for (const b of S.bells) if (lit(b)) b.seenT = S.t; for (const z of S.traps) if (z.gone <= S.t && lit(z)) z.seenT = S.t; for (const b of S.barrels) if (lit(b)) b.seenT = S.t; if (lit(g)) g.vis = S.t; for (const p of S.players) if (lit(p)) p.vis = S.t; if (!w.heard) { const d = hyp(g.x - w.x, g.y - w.y); if (d < r1) { w.heard = true; if (d < w.R * B.HEAR) hear(w, d); } } }
    S.waves = S.waves.filter((w) => (S.t - w.t0) * w.v < w.R * B.HEAR + 0.5 + w.v * 1.6);
    if (S.t >= S.dur) { S.over = true; ev('over'); }
  }
  const S0 = rand() < 0.5 ? 1 : -1;
  /** 등수: 넣은 방울 → 들고 있는 방울 → 덜 잡힌 → 먼저 넣은 */
  const rank = () => S.players.slice().sort((a, b) => b.score - a.score || b.bells - a.bells || a.caught - b.caught || a.scoreT - b.scoreT).map((p) => p.kind);
  const near = (kind) => { const p = S.players.find((q) => q.kind === kind); return p ? clamp(1 - (hyp(p.x - g.x, p.y - g.y) - 0.3) / 1.9, 0, 1) : 0; };
  return { S, step, rank, near, rand, sound, result: () => rank() };
}

// ───────── 컴퓨터 고양이: 화면에 비친 것만 앎(방울·함정·귀신을 마지막으로 본 때) ─────────
export const BELL_BOT = { THINK: 0.16, SEE: 2.6 };
export function bellBot(G, kind, M) {
  const S = G.S, t = S.t, p = S.players.find((q) => q.kind === kind), g = S.ghost, R = G.rand;
  if (!M.trait) M.trait = { greed: 2 + R() * 3.4, shout: 0.25 + R() * 0.6, nerve: 0.7 + R() * 0.6, evil: R(), hand: 4.2 + R() * 2 };
  const T = M.trait, out = { x: 0, y: 0, act: false, voice: 0, shake: 0 };
  if (p.stun > 0 || p.hole > 0) { M.goal = null; return out; }
  if (p.net) { M.mash = (M.mash || 0) + T.hand / 60; if (M.mash >= 1) { M.mash -= 1; const close = t - (M.gT ?? -9) < 1.2 && hyp(M.gx - p.x, M.gy - p.y) < 1.3; if (!close || p.netN > 7) out.act = true; } return out; }      // 귀신이 코앞이면 숨죽임
  if (Math.max(g.vis, g.eye ? t : -99) > (M.gT ?? -99) + 0.05) { M.gx = g.x + (R() - 0.5) * 0.15; M.gy = g.y + (R() - 0.5) * 0.15; M.gvx = g.vx; M.gvy = g.vy; M.gT = t; M.gEye = g.eye; }
  const age = t - (M.gT ?? -99), gx = M.gx + (M.gvx || 0) * Math.min(age, 1), gy = M.gy + (M.gvy || 0) * Math.min(age, 1), gd = age < BELL_BOT.SEE ? hyp(gx - p.x, gy - p.y) : 9, toMe = gd < 9 && ((p.x - gx) * (M.gvx || 0) + (p.y - gy) * (M.gvy || 0)) > 0.35 * gd * hyp(M.gvx || 0, M.gvy || 0);
  const home = BASKETS[p.home], left = S.dur - t, known = S.traps.filter((z) => z.seenT > 0 && z.gone <= t && !(z.kind === 'creak' && p.bells === 0 && gd > 4));
  const D = (x, y, tag) => { if (M.Dtag !== tag || t - (M.DT ?? -9) > 1.2) { M.D = field(x, y, 'cat', known); M.Dtag = tag; M.DT = t; } return M.D; };
  if (t >= (M.next ?? 0)) {
    M.next = t + BELL_BOT.THINK * (0.8 + R() * 0.5); M.Dhome ??= field(home.x, home.y, 'cat'); const homeL = wayLen(M.Dhome, p.x, p.y), spd = B.V * Math.max(0.6, 1 - B.HEAVY * p.bells);
    // 도망: 귀신이 나를 향해 가까이 올 때. 먼저 뛰어서 벗어난 뒤 살금살금
    const risk = 1.55 * T.nerve + 0.12 * p.bells; if (gd < risk && (toMe || gd < 0.8) && p.safe <= 0.5 && !(p.bells && homeL < 0.9)) {
      if (!M.flee || t > M.flee.until) { let best = null; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283 + R(), r = 1.3 + R() * 1.4, q = { x: clamp(p.x + Math.cos(a) * r, -HX + 0.3, HX - 0.3), y: clamp(p.y + Math.sin(a) * r, -HY + 0.3, HY - 0.3) }; push(q, B.R); const side = Math.abs((q.x - p.x) * (gy - p.y) - (q.y - p.y) * (gx - p.x)) / (gd * r), away = hyp(q.x - gx, q.y - gy) - gd, f = field(q.x, q.y, 'cat', known), way = wayLen(f, p.x, p.y); const s = away * 1.4 + side * 0.7 - Math.max(0, way - r) * 0.8 - (p.bells ? hyp(q.x - home.x, q.y - home.y) * 0.12 : 0); if (!best || s > best.s) best = { s, f }; } M.flee = { f: best.f, t0: t, until: t + 1.7, run: 0.75 + R() * 0.35 }; }
    } else if (M.flee && t > M.flee.until) M.flee = null;
    if (!M.flee) {
      const cap = Math.round(T.greed + (left < 25 ? -0.5 : 0)), late = p.bells && left < homeL / spd + 2.2 + p.bells * B.POUR; let goal = null;
      if (late || p.bells >= cap || (p.bells && homeL < 1.2)) goal = { kind: 'home', x: home.x, y: home.y };
      else {
        let best = null; for (const b of S.bells) { if (b.seenT < 0 || t - b.seenT > 14) continue; const d = hyp(b.x - p.x, b.y - p.y) * (roomOf(b.x, b.y) === roomOf(p.x, p.y) ? 1 : 1.35), gb = age < 3 ? hyp(b.x - gx, b.y - gy) : 9, rival = S.players.some((q) => q !== p && t - q.vis < 1.5 && hyp(q.x - b.x, q.y - b.y) < d * 0.6), more = S.bells.filter((o) => o !== b && o.seenT > 0 && hyp(o.x - b.x, o.y - b.y) < 1).length; const s = -d - (gb < 1.5 ? 3 * (1.5 - gb) : 0) - (rival ? 1.2 : 0) + more * 0.35 - (hyp(b.x - home.x, b.y - home.y)) * 0.06 * p.bells + (M.goal?.id === b.id ? 0.4 : 0); if (!best || s > best.s) best = { s, b }; }
        if (best && !(p.bells >= 2 && best.s < -3.2 - R())) goal = { kind: 'bell', id: best.b.id, x: best.b.x, y: best.b.y }; else if (p.bells) goal = { kind: 'home', x: home.x, y: home.y };
        else { if (!M.look || hyp(M.look.x - p.x, M.look.y - p.y) < 0.5 || t > M.look.until) { const i = R() < 0.55 ? 0 : Math.floor(R() * 7), r = ROOMS[i], q = { x: r.x + (R() - 0.5) * r.w * 0.6, y: r.y + (R() - 0.5) * r.h * 0.5 }; push(q, B.R); M.look = { ...q, until: t + 5 }; } goal = { kind: 'look', x: M.look.x, y: M.look.y }; if (gd > 2.2 && t - (M.cry ?? -9) > 1.6 + R() * 1.5) { M.cry = t; M.voice = T.shout * (0.7 + R() * 0.5); } }
      }
      M.goal = goal;
      // 대포: 많이 든 상대가 가까이 있고 나는 가벼울 때 떠넘기거나, 보이는 방울이 없을 때 온 배를 밝힘
      const ci = CANNONS.findIndex((c, i) => hyp(c.x - p.x, c.y - p.y) < 1.5 && S.cannon[i].readyT <= t); M.gun = null; if (ci >= 0 && gd > 1.8 && p.bells < 2) { const rich = S.players.some((q) => q !== p && q.bells >= 3 && t - q.vis < 2 && hyp(q.x - CANNONS[ci].x, q.y - CANNONS[ci].y) < 2.4); if ((rich && T.evil > 0.35) || (goal.kind === 'look' && T.evil > 0.6)) M.gun = ci; }
    }
  }
  if (M.voice) { out.voice = M.voice; M.voice = 0; }
  let s, slow = false;
  if (M.flee) { s = steer(M.flee.f, p.x, p.y); slow = t - M.flee.t0 > M.flee.run && gd > 0.55; if (s.left < 0.15) return out; }
  else if (M.gun != null) { const c = CANNONS[M.gun]; if (hyp(c.x - p.x, c.y - p.y) < B.CANNON_R) { out.act = true; M.gun = null; return out; } s = steer(D(c.x, c.y - c.dir * 0.45, 'gun' + M.gun), p.x, p.y); }
  else if (M.goal) { const q = M.goal, d = hyp(q.x - p.x, q.y - p.y); s = d < 0.4 ? { x: (q.x - p.x) / (d || 1), y: (q.y - p.y) / (d || 1) } : steer(D(q.x, q.y, q.kind + (q.id ?? '')), p.x, p.y, known.length > 0 && known.some((z) => hyp(z.x - p.x, z.y - p.y) < 0.9)); if (q.kind === 'home' && d < 0.25) return out; const myR = (B.STEP_R + B.JING * p.bells) * B.HEAR; slow = gd < 9 && gd < myR + 0.5 && gd > 0.5 && left > 6 && !(q.kind === 'home' && hyp(q.x - p.x, q.y - p.y) < 1); }
  else return out;
  // 통이나 다른 고양이에 막혀 있으면 잠깐 옆으로 비킴
  if (!M.sp || hyp(p.x - M.sp.x, p.y - M.sp.y) > 0.25) M.sp = { x: p.x, y: p.y, t }; if (t - M.sp.t > 1.8) { M.side = { a: R() * 6.283, until: t + 0.45 }; M.sp.t = t; } if (M.side && t < M.side.until) s = { x: Math.cos(M.side.a), y: Math.sin(M.side.a) };
  const m = slow ? 0.42 : 1; out.x = s.x * m; out.y = s.y * m; return out;
}
