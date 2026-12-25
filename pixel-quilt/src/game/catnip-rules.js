// 왕 사냥(1대3) 미니게임 "캣닙 밭 물풍선" 규칙 (화면과 따로) — 첫 판 2026-12-25 (기획서 9장의 '다시 점검한 결정')
// 좌표: x 오른쪽, y 위쪽(폭포 쪽). 밭 X ±3.3 × Y ±1.5 m, 왕은 폭포 위 바위 턱(y LEDGE)을 좌우로 오감.
// - 왕: 조이스틱으로 과녁을 옮기고 버튼으로 던짐(떨어질 자리에 그림자 먼저, FALL 초). 과녁을 빨리 옮긴 직후에는 과녁이 커져 빗나감. 3개를 다 던지면 폭포 앞에서 채움. 대왕 물풍선은 BIG_T 초에 걸쳐 서서히 차오르고, 다 차면 한 번 던짐(넓지만 느림, 못 받아침). 던지면 다시 차기 시작.
// - 입력: 왕 act 던지기·act2 대왕 물풍선 / 사냥꾼 act 캐기·act2 냥!
// - 사냥꾼: 캣닙 앞에서 캐기 3번. 한 번마다 짧은 게이지가 차는 동안 제자리, 맞으면 그 한 번은 안 침. 누른 횟수는 캣닙에 남아 가로챌 수 있음.
// - 캔 캣닙은 들고 다니다(BAG 개까지) 양쪽 바구니에 넣어야 점수. 바로 맞으면 다 쏟고, 튄 물이나 냥!에 맞으면 하나 떨어뜨림. 떨어진 것은 먼저 주운 고양이 것(2026-12-25 사용자: 잃는 것 만들기).
// - 냥! = 앞 고양이 때리기 또는 떨어지는 물풍선 받아치기. 받아친 풍선은 늘 왕에게 날아감: 맞으면 3초 못 던짐, 왕이 옆으로 피하면 떨어진 자리에 캣닙이 하나 자람.
// - 바로 맞으면 DOWN 초 자빠졌다가 일어나고 SAFE 초는 안 맞음. 튄 물에 닿으면 SLIP 초 미끄러짐. 나무통 뒤는 안 맞음(3번 맞으면 부서짐).
// - 30초에 밭 절반이 얕게 잠김(느려짐) + 그쪽에 캣닙 3포기. 황금 캣닙은 한 번, 3개로 침.
// - 셋이 모아 GOAL 개를 바구니에 넣으면 사냥꾼 승리, 60초를 버티면 왕 승리.
import { rng, clamp, clamp01, hyp, turn, stick, TAU } from './mini-util.js';

export const NIP = {
  DUR: 60, GOAL: 28, X: 3.3, Y: 1.5, LEDGE: 1.96, LX: 2.7, BODY: 0.17,
  AIM_V: 3.3, KING_V: 2.7, SPREAD: 0.34, AMMO: 3, REFILL: 1.1, CD: 0.35, FALL: 0.62, HIT_R: 0.36, SPLASH: 0.7, BIG_R: 1.1, BIG_FALL: 1.7, BACK: 0.55, KING_HIT: 0.3, WET: 3, BIG_T: 18,
  BAG: 5, CAMPS: [[-2.75, -0.95], [2.75, -0.95]], CAMP_R: 0.46, LOOSE: 7, PICK_R: 0.27,
  V: 1.15, WATER: 0.55, PUSH: 0.55, DOWN: 1.5, RISE: 0.5, SAFE: 1, SLIP: 0.5,
  PUNCH: 0.35, PUNCH_AT: 0.15, PCD: 0.7, KNOCK: 1.8, REACH: 0.5, STAG: 0.4, CATCH: 0.3, CATCH_R: 0.55,
  DIG: 0.6, DIG_N: 3, DIG_R: 0.4, PLANTS: 8, GROW: 3.5, FLOOD: 30, GOLD: [22, 38], GOLD_V: 3, BARREL_HP: 3, BARREL_R: 0.24,
};
const N = NIP;

export function createCatnip(kinds, { seed = 1, dur = N.DUR, king = kinds[0] } = {}) {
  const rand = rng(seed), S = { t: 0, dur, over: false, events: [], players: [], king: null, plants: [], balloons: [], barrels: [], loose: [], camps: N.CAMPS.map(([x, y]) => ({ x, y, n: 0 })), grow: [], total: 0, goal: N.GOAL, flood: 0, side: rand() < 0.5 ? -1 : 1, gold: false, nid: 1, win: null }, goldAt = rand.range(...N.GOLD);
  const ev = (type, o = {}) => S.events.push({ type, ...o }), START = [[-1.3, -1.1], [0, -1.25], [1.3, -1.1]]; let h = 0;
  kinds.forEach((kind, i) => { if (kind === king) { S.king = { kind, i, king: true, x: 0, y: N.LEDGE, face: -Math.PI / 2, aim: { x: 0, y: 0, r: 0 }, ammo: N.AMMO, big: 0, cd: 0, st: 'ready', until: 0, score: 0, vx: 0 }; S.players.push(S.king); } else { const [x, y] = START[h++]; S.players.push({ kind, i, x, y, vx: 0, vy: 0, face: Math.PI / 2, st: 'run', t0: 0, until: 0, cd: 0, safe: 0, slip: 0, plant: null, bag: 0, fullT: -9, score: 0 }); } });
  const K = S.king, H = S.players.filter((p) => !p.king), wet = (x) => S.flood > 0 && x * S.side > 0;
  for (const [x, y] of [[-1.35, -0.1], [1.4, 0.1]]) S.barrels.push({ x: x + rand.range(-0.25, 0.25), y: y + rand.range(-0.2, 0.2), hp: N.BARREL_HP, r: 0 });
  const spot = (x0 = -N.X + 0.35, x1 = N.X - 0.35) => { for (let n = 0; n < 60; n++) { const x = rand.range(x0, x1), y = rand.range(-N.Y + 0.3, N.Y - 0.3); if (S.plants.some((p) => hyp(p.x - x, p.y - y) < 0.72) || S.barrels.some((b) => hyp(b.x - x, b.y - y) < 0.5) || S.camps.some((c) => hyp(c.x - x, c.y - y) < 0.72) || H.some((p) => hyp(p.x - x, p.y - y) < 0.4)) continue; return [x, y]; } return null; };
  const plant = (x, y, o = {}) => { const p = { id: S.nid++, x, y, k: 0, born: S.t, gold: false, bonus: false, ...o }; S.plants.push(p); return p; };
  for (let i = 0; i < N.PLANTS; i++) { const q = spot(); if (q) plant(q[0], q[1], { born: -9 }); }
  const drop = (p) => { p.plant = null; };
  /** 들고 있던 캣닙을 n 개 떨어뜨림: 둘레로 튀어 LOOSE 초 동안 남음 */
  function spill(p, n) { n = Math.min(p.bag, n); if (!n) return; p.bag -= n; const a0 = rand() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + rand.range(-0.3, 0.3), r = rand.range(0.42, 0.72); S.loose.push({ id: S.nid++, x: clamp(p.x + Math.cos(a) * r, -N.X + 0.1, N.X - 0.1), y: clamp(p.y + Math.sin(a) * r, -N.Y + 0.1, N.Y - 0.1), ox: p.x, oy: p.y, t: S.t }); } ev('spill', { who: p.kind, n, x: p.x, y: p.y }); }
  function soak(p, x, y) { drop(p); spill(p, 99); p.st = 'down'; p.t0 = S.t; p.until = S.t + N.DOWN; p.dir = hyp(p.x - x, p.y - y) > 0.04 ? Math.atan2(p.y - y, p.x - x) : p.face + Math.PI; p.vx = Math.cos(p.dir) * 0.9; p.vy = Math.sin(p.dir) * 0.9; ev('soak', { who: p.kind, x: p.x, y: p.y }); }

  function step(dt, inputs = {}) {
    if (S.over) return; S.t += dt; const t = S.t;
    // ───── 왕 ─────
    { const q = inputs[K.kind] || {}, [ix, iy, L] = stick(q), A = K.aim; const ax = A.x, ay = A.y; if (L > 0.12) { A.x = clamp(A.x + ix * N.AIM_V * dt, -N.X, N.X); A.y = clamp(A.y + iy * N.AIM_V * dt, -N.Y, N.Y); } const v = hyp(A.x - ax, A.y - ay) / dt; A.r += clamp((v > N.AIM_V * 0.6 ? 1 : 0) - A.r, -3.2 * dt, 5 * dt);
      const fill = K.st === 'refill', tx = fill ? 0 : clamp(A.x, -N.LX, N.LX), dx = clamp(tx - K.x, -N.KING_V * dt, N.KING_V * dt); K.x += K.st === 'wet' ? 0 : dx; K.vx = dx / dt; if (K.big < 1) { K.big = Math.min(1, K.big + dt / N.BIG_T); if (K.big >= 1) ev('bigReady'); } if (K.st === 'wet' && t >= K.until) { K.st = 'ready'; ev('dry'); if (!K.ammo) K.st = 'refill'; }
      if (fill) { if (Math.abs(K.x) < 0.12) { K.fill = (K.fill || 0) + dt; if (K.fill >= N.REFILL) { K.fill = 0; K.ammo = N.AMMO; K.st = 'ready'; ev('filled'); } } } else K.fill = 0;
      const big = q.act2 && K.big >= 1; if (K.st === 'ready' && t >= K.cd && (big || (q.act && K.ammo > 0))) { K.cd = t + N.CD; const a = rand() * TAU, r = big ? 0 : A.r * N.SPREAD * Math.sqrt(rand()), x = clamp(A.x + Math.cos(a) * r, -N.X, N.X), y = clamp(A.y + Math.sin(a) * r, -N.Y, N.Y); S.balloons.push({ id: S.nid++, x, y, x0: K.x, y0: K.y, t0: t, T: big ? N.BIG_FALL : N.FALL, big, back: false }); if (big) K.big = 0; else K.ammo--; ev(big ? 'throwBig' : 'throw', { x, y }); if (!K.ammo) K.st = 'refill'; } }
    // ───── 사냥꾼 ─────
    for (const p of H) {
      const q = inputs[p.kind] || {}, [ix, iy, L] = stick(q);
      if (p.st === 'down') { const k = Math.exp(-dt * 3.5); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; if (t >= p.until) { p.st = 'rise'; p.t0 = t; p.until = t + N.RISE; } continue; }
      if (p.st === 'rise') { if (t >= p.until) { p.st = 'run'; p.safe = t + N.SAFE; } continue; }
      if (p.st === 'stag' || p.st === 'slip') { const k = Math.exp(-dt * (p.st === 'slip' ? 1.6 : 6)); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; if (t >= p.until) p.st = 'run'; continue; }
      if (p.st === 'dig') { p.vx = p.vy = 0; const g = p.plant; if (!g || !S.plants.includes(g)) { p.st = 'run'; p.plant = null; } else if (t - p.t0 >= N.DIG) { g.k++; p.st = 'run'; p.plant = null; if (g.k >= N.DIG_N) { const v = g.gold ? N.GOLD_V : 1; S.plants.splice(S.plants.indexOf(g), 1); p.bag += v; ev('harvest', { who: p.kind, v, x: g.x, y: g.y, gold: g.gold }); if (!g.bonus && !g.gold) S.grow.push(t + N.GROW); } else ev('tug', { who: p.kind, id: g.id, k: g.k, x: g.x, y: g.y }); } else continue; }
      if (p.st === 'punch') {
        const u = t - p.t0; if (!p.swung) { const b = S.balloons.find((o) => !o.back && !o.big && o.T - (t - o.t0) < N.CATCH && hyp(o.x - p.x, o.y - p.y) < N.CATCH_R); if (b) { p.swung = true; Object.assign(b, { back: true, by: p.kind, x0: b.x, y0: b.y, x: K.x, y: K.y, t0: t, T: N.BACK }); ev('reflect', { who: p.kind, x: b.x0, y: b.y0 }); } else if (u >= N.PUNCH_AT) { const o = H.filter((v) => v !== p && v.st !== 'down' && v.st !== 'rise' && v.safe < t && hyp(v.x - p.x, v.y - p.y) < N.REACH && Math.abs(turn(p.face, Math.atan2(v.y - p.y, v.x - p.x))) < 1.2)[0]; if (u >= N.PUNCH_AT + 0.1 || o) { p.swung = true; if (o) { drop(o); spill(o, 1); o.st = 'stag'; o.t0 = t; o.until = t + N.STAG; const a = Math.atan2(o.y - p.y, o.x - p.x); o.vx = Math.cos(a) * N.KNOCK; o.vy = Math.sin(a) * N.KNOCK; ev('slap', { who: p.kind, to: o.kind, x: o.x, y: o.y }); } else ev('miss', { who: p.kind }); } } }
        if (u >= N.PUNCH) p.st = 'run';
      } else if (q.act2 && t >= p.cd) { p.st = 'punch'; p.t0 = t; p.swung = false; p.cd = t + N.PCD; ev('punch', { who: p.kind }); }
      else if (q.act) { const g = S.plants.filter((g) => t - g.born > 0.4 && hyp(g.x - p.x, g.y - p.y) < N.DIG_R).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0]; if (g && p.bag >= N.BAG) { if (t - p.fullT > 0.8) { p.fullT = t; ev('full', { who: p.kind }); } } else if (g) { p.st = 'dig'; p.t0 = t; p.plant = g; p.face = Math.atan2(g.y - p.y, g.x - p.x); p.vx = p.vy = 0; ev('dig', { who: p.kind, id: g.id }); continue; } }
      const sp = N.V * (wet(p.x) ? N.WATER : 1) * (p.st === 'punch' ? 0.4 : 1) * (p.push ? N.PUSH : 1); p.push = false; p.vx += clamp(ix * sp - p.vx, -10 * dt, 10 * dt); p.vy += clamp(iy * sp - p.vy, -10 * dt, 10 * dt); p.x += p.vx * dt; p.y += p.vy * dt; if (L > 0.12) p.face += clamp(turn(p.face, Math.atan2(iy, ix)), -13 * dt, 13 * dt);
    }
    // 나무통: 고양이가 밀면 굴러감
    for (const b of S.barrels) { for (const p of H) { const dx = b.x - p.x, dy = b.y - p.y, d = hyp(dx, dy) || 0.01, m = N.BARREL_R + N.BODY; if (d < m) { const k = m - d; p.push = true; b.x += dx / d * k; b.y += dy / d * k; b.r += k * 4; } } for (const o of S.barrels) if (o !== b) { const dx = b.x - o.x, dy = b.y - o.y, d = hyp(dx, dy) || 0.01, m = N.BARREL_R * 2; if (d < m) { b.x += dx / d * (m - d) / 2; b.y += dy / d * (m - d) / 2; o.x -= dx / d * (m - d) / 2; o.y -= dy / d * (m - d) / 2; } } for (const c of S.camps) { const dx = b.x - c.x, dy = b.y - c.y, d = hyp(dx, dy) || 0.01; if (d < 0.5) { b.x = c.x + dx / d * 0.5; b.y = c.y + dy / d * 0.5; } } b.x = clamp(b.x, -N.X + 0.1, N.X - 0.1); b.y = clamp(b.y, -N.Y + 0.1, N.Y - 0.1); for (const p of H) { const dx = p.x - b.x, dy = p.y - b.y, d = hyp(dx, dy) || 0.01, m = N.BARREL_R + N.BODY; if (d < m - 0.004) { p.x = b.x + dx / d * m; p.y = b.y + dy / d * m; } } }
    for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) { const a = H[i], b = H[j], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 0.001, m = N.BODY * 1.9; if (d >= m) continue; const k = (m - d) / 2, fa = a.st === 'dig' ? 0 : b.st === 'dig' ? 2 : 1, fb = 2 - fa; a.x -= dx / d * k * fa; a.y -= dy / d * k * fa; b.x += dx / d * k * fb; b.y += dy / d * k * fb; }
    for (const p of H) { p.x = clamp(p.x, -N.X, N.X); p.y = clamp(p.y, -N.Y, N.Y); }
    // ───── 바구니에 넣기, 떨어진 캣닙 줍기 ─────
    for (const p of H) { if (p.st !== 'run' && p.st !== 'punch') continue; if (p.bag) { const i = S.camps.findIndex((c) => hyp(c.x - p.x, c.y - p.y) < N.CAMP_R); if (i >= 0) { const v = p.bag; p.bag = 0; p.score += v; S.total += v; S.camps[i].n += v; ev('bank', { who: p.kind, v, i }); } } if (p.bag < N.BAG) { const i = S.loose.findIndex((s) => t - s.t > 0.5 && hyp(s.x - p.x, s.y - p.y) < N.PICK_R); if (i >= 0) { const s = S.loose.splice(i, 1)[0]; p.bag++; ev('pick', { who: p.kind, x: s.x, y: s.y }); } } }
    S.loose = S.loose.filter((s) => t - s.t < N.LOOSE);
    // ───── 물풍선 ─────
    for (let i = S.balloons.length - 1; i >= 0; i--) {
      const b = S.balloons[i]; if (t - b.t0 < b.T) continue; S.balloons.splice(i, 1);
      if (b.back) { if (Math.abs(K.x - b.x) < N.KING_HIT) { if (K.st !== 'wet') { K.st = 'wet'; K.until = t + N.WET; K.fill = 0; } ev('kingWet', { by: b.by, x: K.x }); } else { const y = 1.05; ev('dodge', { x: b.x, y: K.y }); const x = clamp(b.x, -N.X + 0.3, N.X - 0.3); if (!S.plants.some((p) => hyp(p.x - x, p.y - y) < 0.35)) plant(x, y, { bonus: true, born: t }); ev('sprout', { x, y }); } continue; }
      const R = b.big ? N.BIG_R : N.HIT_R, block = !b.big && S.barrels.find((c) => Math.abs(c.x - b.x) < 0.34 && c.y - b.y > -0.16 && c.y - b.y < 0.6);
      if (block) { block.hp--; ev('block', { x: block.x, y: block.y, hp: block.hp }); if (block.hp <= 0) { S.barrels.splice(S.barrels.indexOf(block), 1); ev('break', { x: block.x, y: block.y }); } continue; }
      const hit = []; for (const p of H) { if (p.st === 'down' || p.st === 'rise' || p.safe > t) continue; const d = hyp(p.x - b.x, p.y - b.y); if (d < R) { soak(p, b.x, b.y); hit.push(p.kind); } else if (d < (b.big ? N.BIG_R + 0.3 : N.SPLASH) && p.st !== 'stag') { drop(p); spill(p, 1); p.st = 'slip'; p.t0 = t; p.until = t + N.SLIP; const a = Math.atan2(p.y - b.y, p.x - b.x); p.vx = p.vx * 0.6 + Math.cos(a) * 0.8; p.vy = p.vy * 0.6 + Math.sin(a) * 0.8; ev('slip', { who: p.kind }); } }
      if (b.big) for (const c of [...S.barrels]) if (hyp(c.x - b.x, c.y - b.y) < R) { c.hp = 0; S.barrels.splice(S.barrels.indexOf(c), 1); ev('break', { x: c.x, y: c.y }); }
      ev(b.big ? 'burstBig' : 'burst', { x: b.x, y: b.y, hit });
    }
    // ───── 캣닙 ─────
    for (let i = S.grow.length - 1; i >= 0; i--) if (t >= S.grow[i]) { const q = spot(); if (q) { S.grow.splice(i, 1); plant(q[0], q[1]); ev('sprout', { x: q[0], y: q[1] }); } }
    if (!S.gold && t >= goldAt) { const q = spot(); if (q) { S.gold = true; plant(q[0], q[1], { gold: true, bonus: true }); ev('gold', { x: q[0], y: q[1] }); } }
    if (!S.flood && t >= N.FLOOD) { S.flood = t; ev('flood', { side: S.side }); for (let i = 0; i < 3; i++) { const q = S.side > 0 ? spot(0.35, N.X - 0.3) : spot(-N.X + 0.3, -0.35); if (q) { plant(q[0], q[1], { bonus: true }); ev('sprout', { x: q[0], y: q[1] }); } } }
    if (S.total >= S.goal) { S.over = true; S.win = 'hunters'; ev('end'); } else if (t >= S.dur) { S.over = true; S.win = 'king'; ev('end'); }
  }
  const order = () => [...H].sort((a, b) => b.score - a.score || a.i - b.i).map((p) => p.kind), rank = () => (S.win === 'hunters' ? [...order(), K.kind] : [K.kind, ...order()]);
  return { S, step, rank, wet, result: () => ({ kingWin: S.win === 'king', hunters: order(), total: S.total }) };
}

// ───────── 컴퓨터 고양이 ─────────
export const NIP_BOT = { LEAD: [0.55, 1.05], WAIT: [0.05, 0.5], REFLECT: 0.34, SEE: [0.12, 0.34], DODGE: 0.62, SLAP: 0.12, TAP: [0.05, 0.22], KDODGE: 0.45 };
export function catnipBot(G, kind, m) {
  const { S } = G, p = S.players.find((q) => q.kind === kind), t = S.t, B = NIP_BOT, q = { x: 0, y: 0, act: false, act2: false }; m.r ??= rng((p.i + 5) * 4421 + Math.round(p.x * 1e4) + S.nid); const R = m.r;
  if (p.king) {
    const A = p.aim, H = S.players.filter((o) => !o.king && o.st !== 'down' && o.st !== 'rise' && o.safe < t + 0.4), back = S.balloons.find((b) => b.back);
    if (back) { if (m.bid !== back.id) { m.bid = back.id; m.dod = R() < B.KDODGE ? t + R.range(0.1, 0.25) : 0; m.dir = p.x > 0 ? -1 : 1; } if (m.dod && t > m.dod) { q.x = m.dir; return q; } }
    if (!m.tg || t > m.re || !H.some((o) => o.kind === m.tg)) { const L = H.map((o) => ({ o, u: (o.st === 'dig' ? 1.4 : 0.6) + o.bag * 0.22 - hyp(o.x - A.x, o.y - A.y) * 0.35 + R() * 0.7 })).sort((a, b) => b.u - a.u); m.tg = L[0]?.o.kind; m.re = t + R.range(0.9, 1.8); m.lead = R.range(...B.LEAD); m.fire = 0; }
    const o = S.players.find((v) => v.kind === m.tg); if (!o) return q; const f = o.st === 'dig' ? 0 : m.lead * N.FALL, tx = o.x + o.vx * f, ty = o.y + o.vy * f, dx = tx - A.x, dy = ty - A.y, d = hyp(dx, dy); if (d > 0.07) { const k = Math.min(1, d * 2.6); q.x = dx / d * k; q.y = dy / d * k; }
    if (p.big >= 1) { m.bigT ??= t + R.range(3, 7); const near = S.players.filter((v) => !v.king && hyp(v.x - A.x, v.y - A.y) < 0.95).length; if (near >= 2 && R() < 0.05 || (near && t > m.bigT)) { q.act2 = true; m.bigT = null; } }
    if (p.st === 'ready' && d < 0.24 && A.r < 0.4) { m.fire ||= t + R.range(...B.WAIT); if (t >= m.fire) { q.act = true; m.fire = 0; if (R() < 0.45) m.re = 0; } } return q;
  }
  const go = (x, y) => { let dx = x - p.x, dy = y - p.y; const d = hyp(dx, dy); if (d < 0.04) return; for (const b of S.barrels) { const bx = b.x - p.x, by = b.y - p.y, e = hyp(bx, by); if (e < 0.62 && (bx * dx + by * dy) / d / e > 0.75) { const s = Math.sign(bx * dy - by * dx) || 1; dx += -by * s * -1.6; dy += bx * s * -1.6; } } const L = hyp(dx, dy) || 1; q.x = dx / L; q.y = dy / L; };
  if (['down', 'rise', 'stag', 'slip'].includes(p.st)) return q;
  // 떨어지는 풍선: 받아치거나 피함
  const b = S.balloons.filter((o) => !o.back && hyp(o.x - p.x, o.y - p.y) < (o.big ? N.BIG_R + 0.2 : N.SPLASH)).sort((a, c) => a.t0 + a.T - c.t0 - c.T)[0]; if (b && p.safe < b.t0 + b.T) { if (m.bid !== b.id) { m.bid = b.id; m.see = t + R.range(...B.SEE); m.ref = !b.big && R() < B.REFLECT; m.dg = R() < B.DODGE; m.at = b.t0 + b.T - R.range(0.02, N.CATCH + 0.12); } if (m.ref) { if (t >= m.at && t >= p.cd) q.act2 = true; if (!q.act2 && p.st !== 'dig') return q; } else if (m.dg && t > m.see) { const a = hyp(p.x - b.x, p.y - b.y) < 0.05 ? p.face : Math.atan2(p.y - b.y, p.x - b.x); q.x = Math.cos(a); q.y = Math.sin(a); return q; } }
  if (p.st === 'dig') return q;
  // 바구니에 넣으러 가기 / 떨어진 캣닙 줍기
  m.want ??= Math.round(R.range(2, 5)); if (p.bag) { const c = [...S.camps].sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0], d = hyp(c.x - p.x, c.y - p.y); if (p.bag >= m.want || d < 0.9 || S.dur - t < 2 + d / N.V * 1.4) { m.back = true; go(c.x, c.y); return q; } } else if (m.back) { m.back = false; m.want = null; }
  if (p.bag < N.BAG) { const s = S.loose.filter((s) => hyp(s.x - p.x, s.y - p.y) < 1.5).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0]; if (s) { go(s.x, s.y); return q; } }
  if (!m.job || !S.plants.includes(m.job) || t > m.think) { m.think = t + R.range(0.5, 1.1); let best = null; for (const g of S.plants) { const d = hyp(g.x - p.x, g.y - p.y) * (G.wet(g.x) ? 1.5 : 1), crowd = S.players.filter((o) => !o.king && o !== p && hyp(o.x - g.x, o.y - g.y) < d * 0.7).length, u = ((g.gold ? 2.4 : 1) + g.k * 0.45) / (0.7 + d) * (crowd ? 0.55 : 1) * (g === m.job ? 1.25 : 1) + R() * 0.06; if (!best || u > best.u) best = { g, u }; } m.job = best?.g || null; }
  const g = m.job; if (!g) return q; const d = hyp(g.x - p.x, g.y - p.y); if (d > N.DIG_R - 0.08) go(g.x, g.y); else if (t >= (m.tap || 0)) { q.act = true; m.tap = t + N.DIG + R.range(...B.TAP); }
  if (R() < B.SLAP / 60 && S.players.some((o) => !o.king && o !== p && o.st === 'dig' && hyp(o.x - p.x, o.y - p.y) < N.REACH) && t >= p.cd) { q.act2 = true; q.act = false; }
  return q;
}
