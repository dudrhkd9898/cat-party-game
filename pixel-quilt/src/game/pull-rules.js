// 개인전 미니게임 "밀당 낚시터" 규칙 (화면과 따로) — 첫 판 2026-12-25 (기획서 9장 「밀당 낚시터」의 '다시 점검한 결정')
// 좌표는 바위섬 가운데 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽).
// - 고양이마다 극이 하나(N 빨강 / S 파랑). 버튼으로 뒤집고, 뒤집은 뒤 1초는 못 뒤집음. 시작은 무작위로 N 둘·S 둘.
// - 같은 극은 세게 밀어냄(가까이에서 뒤집으면 확 튕김), 다른 극은 약하게 끌어당김(걸으면 떼어 낼 수 있음). 둘 다 가까울수록 셈.
// - 그 자리에 있기만 하면 1초마다 낚음. 걷거나 밀리는 동안에도 됨(2026-12-25 사용자: 멈추면 얻는 것이 아니라 그 영역에 있으면).
//   가운데 웅덩이 1점 / 그 바깥 2점 / 바깥 둘레에서 물고기 떼 앞 4점(떼가 없으면 2점) / 곶 끝 6점.
// - 물고기 떼 둘: 8초쯤마다 다른 자리로 헤엄쳐 감.
// - 바다에 빠지는 것은 밀릴 때만(제 발로는 안 빠짐). 빠지면 가진 점수의 절반이 섬 가장자리에 쏟아지고 먼저 닿은 고양이가 가짐. 2초 뒤 가운데로 돌아오고 2초 동안 안 밀림.
// - 자석 게: 옆으로 기어 다니며 제멋대로 극을 바꾸고 가까운 고양이를 밀거나 당김. 게는 안 밀림.
// - 37초에 밀물: 바깥 둘레가 잠기고 점수 구역이 안쪽으로 한 칸씩 당겨짐. 곶은 높은 바위라 남아서 더 긴 외길이 됨. 4초 전부터 물이 넘실대며 알림.
// - 55초에 대왕 물고기: 한 자리에 나타나고, 그 자리에 혼자 서 있던 시간을 모아 3초가 되면 10점. 둘 이상이면 시간이 안 감.
import { rng, clamp, clamp01, lerp, hyp, turn, TAU, stick } from './mini-util.js';

export const PULL = {
  DUR: 75, BODY: 0.17, SPEED: 1.3, ACC: 11,
  R: 2.5, IN: 0.9, MID: 1.72, R2: 1.85, IN2: 0.62, MID2: 1.18,          // 섬 반지름, 안쪽, 가운데 (밀물 전 → 뒤)
  CAPE: 3.45, CAPE_W: 0.27, CAPE_TIP: 0.6,                              // 곶 끝까지의 거리, 반폭, 끝에서 이만큼이 6점
  RANGE: 1.6, PUSH: 32, PUSH_E: 1.3, DRAW: 7, BURST: 4.2, REST: 2.0, DRY: 3.0, DRAG: 2.2,      // 자석: 미치는 거리, 미는 힘, 당기는 힘, 뒤집는 순간의 튕김, 이만큼은 버팀, 마찰
  FLIP_CD: 1.0, STILL_V: 0.14, FISH_T: 1.0,
  SHOAL_T: 8, SHOAL_GO: 1.4, SHOAL_ARC: 0.40,
  FALL_T: 2.0, SAFE_T: 2.0, SPILL_LIFE: 8, SPILL_R: 0.3,
  CRAB_T: 9, CRAB_V: 0.34, CRAB_R: 0.17, CRAB_RANGE: 1.15,
  TIDE_WARN: 33, TIDE_T: 37, TIDE_LEN: 3.2,
  KING_T: 55, KING_R: 0.52, KING_HOLD: 3, KING_V: 10,
};
const P = PULL;

export function createPull(kinds, { seed = 1, dur = P.DUR } = {}) {
  const rand = rng(seed), capeA = [rand.range(-0.32, 0.32), Math.PI + rand.range(-0.32, 0.32)], poles = rand.mix([1, 1, -1, -1]);
  const S = { t: 0, dur, over: false, events: [], R: P.R, IN: P.IN, MID: P.MID, tide: 0, capes: capeA, players: [], shoals: [], spills: [], crab: null, king: null, tideWarn: false };
  const ev = (type, o = {}) => S.events.push({ type, ...o });
  kinds.forEach((kind, i) => { const a = Math.PI / 4 + i * Math.PI / 2 + 0.2; S.players.push({ kind, i, x: Math.cos(a) * 1.2, y: Math.sin(a) * 1.2, wx: 0, wy: 0, ex: 0, ey: 0, face: a + Math.PI, pole: poles[i], flipT: -9, score: 0, still: 0, fish: 0, off: 0, safe: 0, zone: 0, falls: 0, shove: 0 }); });
  // ── 땅 ──
  /** 곶 위인지: 끝까지 남은 거리(m). 곶이 아니면 -1 */
  function onCape(x, y) { for (const a of S.capes) { const u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a); if (u < 0.5) continue; const e = P.CAPE - P.CAPE_W; if (Math.abs(v) < P.CAPE_W && u <= e) return P.CAPE - u; if (u > e && hyp(u - e, v) < P.CAPE_W) return P.CAPE - u; } return -1; }
  const land = (x, y, m = 0) => hyp(x, y) < S.R + m || onCape(x, y) >= 0;
  const shoalAt = (x, y) => { const a = Math.atan2(y, x); return S.shoals.find((s) => s.go <= 0 && Math.abs(turn(a, s.a)) < P.SHOAL_ARC); };
  /** 그 자리에서 1초에 낚는 점수 */
  function worth(x, y) { const c = onCape(x, y), r = hyp(x, y); if (c >= 0 && c < P.CAPE_TIP) return 6; if (r >= S.R && c < 0) return 0; if (r < S.IN) return 1; if (r < S.MID || !shoalAt(x, y)) return 2; return 4; }
  const newShoal = (old, other) => { for (let n = 0; n < 60; n++) { const a = rand() * TAU; if (S.capes.some((c) => Math.abs(turn(a, c)) < 0.52)) continue; if (old != null && Math.abs(turn(a, old)) < 0.9) continue; if (other != null && Math.abs(turn(a, other)) < 1.2) continue; return a; } return rand() * TAU; };
  { const a = newShoal(), b = newShoal(null, a); S.shoals.push({ a, from: a, to: a, go: 0, next: P.SHOAL_T + 1 }, { a: b, from: b, to: b, go: 0, next: P.SHOAL_T / 2 + 3 }); }
  const alive = (p) => p.off <= 0;
  const magnet = (p) => p.off <= 0 && p.safe <= 0;
  /** 거리 d 에서 받는 빠르기 변화(+ = 밀려남) */
  const force = (d, same, range = P.RANGE) => { const u = clamp01(1 - d / range); return same ? P.PUSH * u ** P.PUSH_E : -P.DRAW * u; };

  function flip(p) {
    if (S.t - p.flipT < P.FLIP_CD || !alive(p)) return; p.flipT = S.t; p.pole = -p.pole; ev('flip', { who: p.kind, pole: p.pole });
    if (!magnet(p)) return; for (const q of S.players) { if (q === p || !magnet(q)) continue; const d = hyp(q.x - p.x, q.y - p.y) || 0.01; if (d > P.RANGE || q.pole !== p.pole) continue; const v = P.BURST * (1 - d / P.RANGE), ux = (q.x - p.x) / d, uy = (q.y - p.y) / d; q.ex += ux * v; q.ey += uy * v; p.ex -= ux * v; p.ey -= uy * v; q.by = p.kind; q.byT = S.t; if (d < 0.9) ev('burst', { a: p.kind, b: q.kind, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, k: v / P.BURST }); }
  }
  function fall(p) {
    const lost = Math.floor(p.score / 2); p.score -= lost; p.off = P.FALL_T; p.still = p.fish = 0; p.falls++; const a = Math.atan2(p.y, p.x), n = Math.min(6, lost), items = [];
    for (let i = 0; i < n; i++) { const v = Math.floor(lost / n) + (i < lost % n ? 1 : 0), b = a + (i - (n - 1) / 2) * 0.17 + rand.range(-0.05, 0.05), r = Math.min(S.R - 0.18, S.R * 0.86 + rand.range(-0.1, 0.1)); const s = { x: Math.cos(b) * r, y: Math.sin(b) * r, v, t: S.t, ox: p.x, oy: p.y }; S.spills.push(s); items.push(s); }
    ev('fall', { who: p.kind, x: p.x, y: p.y, lost, items, by: S.t - (p.byT ?? -9) < 2.5 ? p.by : null }); p.wx = p.wy = p.ex = p.ey = 0;
  }

  function step(dt, inputs = {}) {
    if (S.over) return; S.t += dt; const t = S.t;
    // 밀물
    if (!S.tideWarn && t >= P.TIDE_WARN) { S.tideWarn = true; ev('tideWarn'); }
    if (t >= P.TIDE_T && S.tide < 1) { if (!S.tide) ev('tide'); S.tide = clamp01((t - P.TIDE_T) / P.TIDE_LEN); S.R = lerp(P.R, P.R2, S.tide); S.IN = lerp(P.IN, P.IN2, S.tide); S.MID = lerp(P.MID, P.MID2, S.tide); }
    // 물고기 떼
    S.shoals.forEach((s, i) => { if (s.go > 0) { s.go -= dt; const u = 1 - clamp01(s.go / P.SHOAL_GO); s.a = s.from + turn(s.from, s.to) * u * u * (3 - 2 * u); if (s.go <= 0) { s.a = s.to; ev('shoal', { i, a: s.a }); } } else if (t >= s.next) { s.from = s.a; s.to = newShoal(s.a, S.shoals[1 - i].to); s.go = P.SHOAL_GO; s.next = t + P.SHOAL_T + rand.range(-0.8, 0.8); ev('shoalGo', { i }); } });
    // 자석 게
    if (!S.crab && t >= P.CRAB_T) { const a = rand() * TAU; S.crab = { a, r: 1.35, dir: rand() < 0.5 ? 1 : -1, pole: rand() < 0.5 ? 1 : -1, next: t + 3, turnT: t + 4, born: t, x: Math.cos(a) * 1.35, y: Math.sin(a) * 1.35 }; ev('crab', { x: S.crab.x, y: S.crab.y }); }
    const c = S.crab; if (c) { if (t >= c.turnT) { c.dir = -c.dir; c.turnT = t + rand.range(2.5, 6); } c.r = lerp(c.r, S.tide > 0.5 ? 1.0 : 1.35, dt); const idle = c.next - t < 0.5; if (!idle) c.a += c.dir * P.CRAB_V / c.r * dt; c.x = Math.cos(c.a) * c.r; c.y = Math.sin(c.a) * c.r; if (t >= c.next) { c.pole = -c.pole; c.next = t + rand.range(2.2, 4.2); ev('crabFlip', { pole: c.pole, x: c.x, y: c.y }); } }
    // 고양이: 버튼 → 자석 힘 → 걷기 → 부딪힘
    for (const p of S.players) { if (p.safe > 0 && p.off <= 0) p.safe -= dt; if (p.off > 0) { p.off -= dt; if (p.off <= 0) { const a = rand() * TAU; p.x = Math.cos(a) * 0.35; p.y = Math.sin(a) * 0.35; p.face = -Math.PI / 2; p.safe = P.SAFE_T; p.off = 0; ev('back', { who: p.kind, x: p.x, y: p.y }); } continue; } if (inputs[p.kind]?.act) flip(p); }
    for (const p of S.players) {
      if (!alive(p)) continue; let ax = 0, ay = 0;
      if (magnet(p)) { for (const q of S.players) { if (q === p || !magnet(q)) continue; const d = hyp(p.x - q.x, p.y - q.y) || 0.01, f = force(d, p.pole === q.pole); if (!f) continue; ax += (p.x - q.x) / d * f; ay += (p.y - q.y) / d * f; if (f > 3) { p.by = q.kind; p.byT = t; } } if (c) { const d = hyp(p.x - c.x, p.y - c.y) || 0.01, f = force(d, p.pole === c.pole, P.CRAB_RANGE) * 0.9; ax += (p.x - c.x) / d * f; ay += (p.y - c.y) / d * f; } }
      const A = hyp(ax, ay), V = hyp(p.ex, p.ey); p.pull = A;
      if (V < 0.03 && A < P.REST) p.ex = p.ey = 0; else { p.ex += ax * dt; p.ey += ay * dt; const v = hyp(p.ex, p.ey), k = Math.max(0, 1 - (P.DRY * dt) / Math.max(v, 1e-4)) * Math.exp(-P.DRAG * dt); p.ex *= k; p.ey *= k; }
      const [sx, sy, sl] = stick(inputs[p.kind]), k = 1 - Math.exp(-P.ACC * dt); p.wx += (sx * P.SPEED - p.wx) * k; p.wy += (sy * P.SPEED - p.wy) * k; if (sl > 0.12) p.face = Math.atan2(sy, sx); p.shove = hyp(p.ex, p.ey);
      const inside = land(p.x, p.y), nx = p.x + p.wx * dt, ny = p.y + p.wy * dt;
      // 제 발로는 바다에 안 빠짐: 가장자리에서는 둘레를 따라 미끄러짐
      if (land(nx, ny, -0.04) || !inside) { p.x = nx; p.y = ny; } else if (land(nx, p.y, -0.04)) p.x = nx; else if (land(p.x, ny, -0.04)) p.y = ny; else { const r = hyp(p.x, p.y), tx = -p.y / r, ty = p.x / r, w = (p.wx * tx + p.wy * ty) * dt, qx = p.x + tx * w, qy = p.y + ty * w, r2 = hyp(qx, qy), m = Math.min(r2, S.R - 0.04) / r2; if (onCape(p.x, p.y) < 0) { p.x = qx * m; p.y = qy * m; } }
      p.x += p.ex * dt; p.y += p.ey * dt; p.still = sl < 0.15 && p.shove < P.STILL_V ? p.still + dt : 0;
    }
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < S.players.length; j++) { const a = S.players[i], b = S.players[j]; if (!alive(a) || !alive(b)) continue; const d = hyp(a.x - b.x, a.y - b.y) || 0.01, o = P.BODY * 2 - d; if (o > 0) { const ux = (a.x - b.x) / d, uy = (a.y - b.y) / d; a.x += ux * o / 2; a.y += uy * o / 2; b.x -= ux * o / 2; b.y -= uy * o / 2; } }
    if (c) for (const p of S.players) if (alive(p)) { const d = hyp(p.x - c.x, p.y - c.y) || 0.01, o = P.BODY + P.CRAB_R - d; if (o > 0) { p.x += (p.x - c.x) / d * o; p.y += (p.y - c.y) / d * o; } }
    for (const p of S.players) if (alive(p)) { if (!land(p.x, p.y, 0.05)) { p.edge = (p.edge || 0) + dt; if (p.edge > 0.07) { p.edge = 0; fall(p); continue; } } else p.edge = 0; }
    // 낚기
    for (const p of S.players) { if (!alive(p)) continue; p.zone = worth(p.x, p.y); p.fish = p.zone ? p.fish + dt : 0; if (p.fish >= P.FISH_T) { p.fish -= P.FISH_T; p.score += p.zone; ev('catch', { who: p.kind, v: p.zone, x: p.x, y: p.y }); } }
    // 쏟아진 물고기
    for (let i = S.spills.length - 1; i >= 0; i--) { const s = S.spills[i]; if (t - s.t > P.SPILL_LIFE || hyp(s.x, s.y) > S.R) { S.spills.splice(i, 1); ev('gone', { x: s.x, y: s.y }); continue; } if (t - s.t < 0.45) continue; const q = S.players.find((p) => alive(p) && hyp(p.x - s.x, p.y - s.y) < P.SPILL_R); if (q) { q.score += s.v; S.spills.splice(i, 1); ev('pick', { who: q.kind, v: s.v, x: s.x, y: s.y }); } }
    // 대왕 물고기
    if (!S.king && t >= P.KING_T) { let a = 0; for (let n = 0; n < 60; n++) { a = rand() * TAU; if (S.capes.every((k) => Math.abs(turn(a, k)) > 0.55)) break; } const r = S.R - 0.5; S.king = { a, x: Math.cos(a) * r, y: Math.sin(a) * r, who: null, hold: 0, got: {}, done: false }; ev('king', { x: S.king.x, y: S.king.y }); }
    const K = S.king; if (K && !K.done) { const L = S.players.filter((p) => alive(p) && hyp(p.x - K.x, p.y - K.y) < P.KING_R); K.n = L.length; if (L.length === 1) { const k = L[0].kind; K.who = k; K.hold = K.got[k] = (K.got[k] || 0) + dt; if (K.hold >= P.KING_HOLD) { K.done = true; L[0].score += P.KING_V; ev('kingGot', { who: k, x: K.x, y: K.y, v: P.KING_V }); } } }
    if (t >= S.dur) { S.over = true; ev('end'); }
  }
  const rank = () => { const tie = new Map(S.players.map((p) => [p.kind, rand()])); return [...S.players].sort((a, b) => b.score - a.score || tie.get(a.kind) - tie.get(b.kind)).map((p) => p.kind); };
  return { S, step, rank, land, worth, onCape, shoalAt, force, flip, magnet };
}

// ───────── 컴퓨터 고양이 ─────────
export const PULL_BOT = { THINK: [0.25, 0.5], REACT: [0.18, 0.5], BRAVE: [0.4, 1], MISS: 0.08 };
export function pullBot(G, kind, m) {
  const { S } = G, p = S.players.find((q) => q.kind === kind), t = S.t, B = PULL_BOT, q = { x: 0, y: 0, act: false }; if (p.off > 0) { m.goal = null; return q; }
  m.r ??= rng((p.i + 1) * 7919 + Math.round(p.x * 1e4)); const R = m.r; m.brave ??= R.range(...B.BRAVE);
  // 3.5초 동안 하나도 못 낚았으면(서로 밀며 버티는 중) 하던 것을 그만두고 다른 데로
  if (m.had !== p.score || !m.hadT) { m.had = p.score; m.hadT = t; } if (t - m.hadT > 3.5 && m.goal) { m.ban = m.goal.tag; m.banT = t + 5; m.goal = null; m.hadT = t; }
  // 어디로 갈까
  if (!m.goal || t >= (m.next || 0)) {
    m.next = t + R.range(...B.THINK); const L = [], add = (x, y, v, tag) => { if (m.ban === tag && t < m.banT) return; const d = hyp(x - p.x, y - p.y); let near = 0; for (const o of S.players) if (o !== p && o.off <= 0 && hyp(o.x - x, o.y - y) < 0.7) near++; L.push({ x, y, tag, u: v - d * 1.0 - near * 0.5 + (m.goal?.tag === tag ? 0.7 : 0) + R() * 0.4 }); };
    for (const [i, s] of S.shoals.entries()) { const a = s.go > 0 ? s.to : s.a, r = S.R - 0.32; add(Math.cos(a) * r, Math.sin(a) * r, 4 * m.brave, 'shoal' + i); add(Math.cos(a + 0.26) * r, Math.sin(a + 0.26) * r, 3.9 * m.brave, 'shoalb' + i); }
    S.capes.forEach((a, i) => { const r = P.CAPE - 0.3; add(Math.cos(a) * r, Math.sin(a) * r, 5.0 * m.brave ** 1.5, 'cape' + i); });
    const lead = S.players.every((o) => o === p || o.score < p.score - 6); add(0, 0, 1.2 + (lead && t > S.dur - 14 ? 5 : 0), 'in');      // 막판에 앞서고 있으면 안전한 가운데로
    { const r = (S.IN + S.MID) / 2, a = Math.atan2(p.y, p.x); add(Math.cos(a) * r, Math.sin(a) * r, 2, 'mid'); }
    for (const [i, s] of S.spills.entries()) add(s.x, s.y, 2.4 + s.v * 0.35, 'spill' + i);
    const K = S.king; if (K && !K.done) add(K.x, K.y, 6.5, 'king');
    // 가장자리에 있는 고양이를 밀러 가기: 많이 가진 고양이일수록(절반이 쏟아지니까). 그 고양이보다 안쪽에 섬
    for (const o of S.players) if (o !== p && o.off <= 0 && o.safe <= 0 && (hyp(o.x, o.y) > S.R - 0.65 || G.onCape(o.x, o.y) >= 0) && o.score > 6) { const d = hyp(o.x, o.y) || 1, k = Math.max(0.3, d - 0.55) / d; add(o.x * k, o.y * k, 2.4 + Math.min(4.2, o.score * 0.055) * (0.6 + 0.4 * m.brave), 'hunt' + o.i); }
    L.sort((a, b) => b.u - a.u); m.goal = L[0];
  }
  const g = m.goal, dx = g.x - p.x, dy = g.y - p.y, d = hyp(dx, dy); if (d > 0.1) { let ux = dx / d, uy = dy / d; const s = Math.min(1, d * 4); // 바다를 가로지르지 않게: 섬 밖을 지나는 길이면 안쪽으로 돌아감
    if (!G.land(p.x + ux * Math.min(0.5, d), p.y + uy * Math.min(0.5, d))) { const r = hyp(p.x, p.y) || 1; ux = ux * 0.4 - p.x / r * 0.9; uy = uy * 0.4 - p.y / r * 0.9; const l = hyp(ux, uy); ux /= l; uy /= l; } q.x = ux * s; q.y = uy * s; }
  // 극을 뒤집을까: 상대를 떨어뜨릴 수 있으면 같은 극으로, 내가 밀려날 자리면 다른 극으로
  if (p.safe <= 0 && t - p.flipT >= P.FLIP_CD) {
    let best = null; for (const o of S.players) { if (o === p || !G.magnet(o)) continue; const e = hyp(o.x - p.x, o.y - p.y); if (e < 1.15 && (!best || e < best.e)) best = { o, e }; }
    if (best) { const { o, e } = best, ux = (o.x - p.x) / e, uy = (o.y - p.y) / e, reach = 0.35 + 0.75 * (1 - e / P.RANGE), him = !G.land(o.x + ux * reach, o.y + uy * reach), me = !G.land(p.x - ux * reach, p.y - uy * reach), same = o.pole === p.pole; let want = null; if (him && !me) want = true; else if (me && !him) want = false; else if (me && him) want = o.score > p.score; if (want === true && same && t - m.hadT > 1.6 && e < 0.95) want = false;      // 밀어도 안 떨어지면 당겼다가 다시 튕김
      if (want != null && want !== same) { const key = `${o.i}${want}`; if (m.key !== key) { m.key = key; m.at = t + R.range(...B.REACT) * (want ? 1.1 : 1); m.skip = R() < B.MISS; } if (t >= m.at && !m.skip) { q.act = true; m.key = null; } } else m.key = null; } else m.key = null;
  }
  return q;
}
