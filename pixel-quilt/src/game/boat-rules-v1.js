// 2대2 미니게임 "종이배 개울 경주" 규칙 (2026-12-06 첫 판). 화면과 따로 둠(진짜 TV + 휴대폰 연결에도 그대로 쓸 것).
// - 팀마다 종이배 하나. 한 고양이는 왼쪽 노, 다른 고양이는 오른쪽 노(판마다 무작위).
// - 휴대폰을 앞으로 기울였다가 뒤로 당기면 노를 한 번 저음(화면 버튼 한 번 = 한 번 젓기). 크게 저을수록 세게.
// - 한쪽만 저으면 배가 반대쪽으로 돎(왼쪽 노 → 오른쪽으로). 둘이 0.25초 안에 같이 저으면 "영차!" 쭉 나감.
// - 냥!: 노로 앞쪽에 물을 튀김. 맞은 배는 1초 동안 느려짐(3초에 한 번).
// - 개울은 아래로 흐름(물살이 조금 밀어 줌). 바위·연잎 무리(느려짐)·소용돌이(빙글), 떠 있는 생선을 건지면 잠깐 빨라짐.
// - 결승선에 먼저 닿는 팀 승리. 시간이 끝나면 더 멀리 간 팀. 많이 뒤처진 배는 물살이 더 밀어 줌.
// 좌표: x 오른쪽, y 앞(하류, 결승 쪽). 단위 m. 배 방향 h: 0 = 앞(+y), 양수 = 왼쪽으로 돈 것.

export const BOAT = {
  DUR: 75, LEN: 40, START: 1.0,
  BOAT_R: 0.3,            // 부딪힘 반지름
  STROKE_V: 0.42,         // 한 번 저을 때 빨라지는 정도(m/s)
  STROKE_TURN: 0.9,       // 한쪽만 저을 때 도는 정도(rad/s)
  SYNC_WIN: 0.25, SYNC_BONUS: 0.55,
  STROKE_CD: 0.22,        // 너무 빨리 연타 못 하게
  DRAG: 0.55, TURN_DRAG: 2.2, SIDE_DRAG: 3.0, MAX_V: 2.0,
  FLOW: 0.25, CATCHUP_GAP: 4.0, CATCHUP: 0.35,
  SPLASH_CD: 3.0, SPLASH_R: 1.1, SPLASH_CONE: 0.7, SLOW_T: 1.0,
  FISH_BOOST: 0.7, FISH_T: 1.2, FISH_R: 0.28,
  TILT_FWD: 0.45, TILT_BACK: -0.25,
};

/** 개울 가운데 x와 반폭 (y에 따라 굽이침) */
export const creekX = (y) => 0.85 * Math.sin(y / 4.3) + 0.45 * Math.sin(y / 2.0 + 1.0);
export const creekHW = (y) => 1.1 + 0.25 * Math.sin(y / 3.1 + 0.5) - (y > 14 && y < 18 ? 0.2 : 0);
/** 개울 방향(앞 기준 기울기 각도, 왼쪽이 양수) */
export const creekAng = (y) => -Math.atan((creekX(y + 0.05) - creekX(y - 0.05)) / 0.1);

function mulberry(seed) { let s = seed >>> 0; return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** 장애물 배치: 판마다 조금씩 다름(seed). 출발·결승 근처는 비움 */
function layout(rng) {
  const rocks = [], pads = [], whirls = [], fish = [];
  for (let y = 4; y < BOAT.LEN - 2; y += 1.6 + rng() * 1.4) {
    const r = rng();
    const side = rng() < 0.5 ? -1 : 1, hw = creekHW(y);
    // 바위: 둑에 붙여 한쪽을 막거나(둑과의 틈 없음), 넓은 곳에서는 가운데 섬(양쪽 틈 0.75m 이상). 배가 끼는 좁은 틈은 안 만듦
    const rr = 0.14 + rng() * 0.12;
    if (r < 0.3) rocks.push({ x: creekX(y) + side * (hw - rr * 0.5), y, r: rr });
    else if (r < 0.5 && hw >= 1.15) rocks.push({ x: creekX(y) + side * Math.min(0.15, hw - rr - 0.8), y, r: rr });
    else if (r < 0.5) rocks.push({ x: creekX(y) + side * (hw - rr * 0.5), y, r: rr });
    else if (r < 0.75) pads.push({ x: creekX(y) + side * hw * (0.3 + rng() * 0.4), y, r: 0.35 + rng() * 0.2 });
    else whirls.push({ x: creekX(y) + side * hw * rng() * 0.4, y, r: 0.32 });
    if (rng() < 0.55) { const fy = y + 0.8; fish.push({ x: creekX(fy) + (rng() - 0.5) * creekHW(fy) * 1.2, y: fy, got: -1 }); }
  }
  return { rocks, pads, whirls, fish };
}

/**
 * @param {string[][]} teams [[a,b],[c,d]]
 */
export function createBoat(teams, { seed = 1, dur = BOAT.DUR } = {}) {
  const rng = mulberry(seed);
  const L = layout(rng);
  const S = { t: 0, dur, over: false, winner: -1, events: [], players: [], boats: [], ...L };
  teams.forEach((tm, ti) => {
    const leftFirst = rng() < 0.5;
    tm.forEach((k, i) => S.players.push({ kind: k, team: ti, side: (i === 0) === leftFirst ? 'L' : 'R', t: 0, armed: false, peak: 0, last: -9, strokes: 0, sync: 0, splashT: -9 }));
    const x = creekX(BOAT.START) + (ti === 0 ? -0.4 : 0.4);
    S.boats.push({ team: ti, x, y: BOAT.START, h: 0, u: 0, w: 0, vx: 0, vy: 0, slowT: -9, boostT: -9, done: -1, lastL: -9, lastR: -9, syncT: -9 });
  });
  const ev = (e) => S.events.push(e);
  // 같은 배의 부딪힘·소용돌이 효과는 0.5초에 한 번만 알림(그리기용)
  const evb = (b, e) => { b.evT ??= {}; if (S.t - (b.evT[e.type] ?? -9) > 0.5) { b.evT[e.type] = S.t; ev(e); } };

  function stroke(p, b, power) {
    if (S.t - p.last < BOAT.STROKE_CD) return;
    p.last = S.t; p.strokes++;
    const slow = S.t - b.slowT < BOAT.SLOW_T ? 0.5 : 1;
    b.u += BOAT.STROKE_V * power * slow;
    b.w += (p.side === 'L' ? -1 : 1) * BOAT.STROKE_TURN * power;   // 왼쪽 노 → 오른쪽(시계 방향)으로
    const other = p.side === 'L' ? b.lastR : b.lastL;
    if (p.side === 'L') b.lastL = S.t; else b.lastR = S.t;
    let sync = false;
    if (S.t - other < BOAT.SYNC_WIN && S.t - b.syncT > 0.4) {
      // 영차! 둘이 같이 저음 → 도는 힘은 서로 지우고 쭉 나감
      sync = true; b.syncT = S.t; b.u += BOAT.SYNC_BONUS * slow; b.w *= 0.4;
      S.players.filter((q) => q.team === b.team).forEach((q) => q.sync++);
    }
    ev({ type: 'stroke', who: p.kind, team: b.team, side: p.side, sync });
  }

  /** @param {object} inputs {고양이: {t: -1~1 앞뒤 기울기(있으면), stroke: bool(버튼), splash: bool}} */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    for (const p of S.players) {
      const b = S.boats[p.team], inp = inputs[p.kind] || {};
      if (b.done >= 0) continue;
      // 기울기로 젓기: 앞으로(+) 넘겼다가 뒤로(-) 당기면 한 번
      if (typeof inp.t === 'number') {
        p.t = inp.t;
        if (p.t > BOAT.TILT_FWD) { p.armed = true; p.peak = Math.max(p.peak, p.t); }
        if (p.armed && p.t < BOAT.TILT_BACK) { p.armed = false; stroke(p, b, Math.min(1, 0.65 + 0.35 * (p.peak - p.t) / 1.6)); p.peak = 0; }
      }
      if (inp.stroke) stroke(p, b, inp.power ?? 0.85);
      if (inp.splash && S.t - p.splashT > BOAT.SPLASH_CD) {
        p.splashT = S.t; ev({ type: 'splash', who: p.kind, team: p.team, x: b.x, y: b.y, h: b.h });
        const o = S.boats[1 - p.team], dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy);
        const ang = Math.atan2(-dx, dy) - b.h, da = Math.atan2(Math.sin(ang), Math.cos(ang));
        if (d < BOAT.SPLASH_R && Math.abs(da) < BOAT.SPLASH_CONE && o.done < 0) { o.slowT = S.t; o.u *= 0.5; ev({ type: 'soaked', team: o.team, by: p.kind }); }
      }
    }
    const lead = Math.max(...S.boats.map((b) => b.y));
    for (const b of S.boats) {
      if (b.done >= 0) { b.u *= Math.max(0, 1 - 2 * dt); b.y += b.u * dt; continue; }
      // 물살: 개울 방향으로 밀어 줌. 많이 뒤처지면 더
      const ca = creekAng(b.y);
      const flow = BOAT.FLOW + (lead - b.y > BOAT.CATCHUP_GAP ? BOAT.CATCHUP : 0);
      let inPad = false;
      for (const pd of S.pads) if (Math.hypot(b.x - pd.x, b.y - pd.y) < pd.r) inPad = true;
      for (const wh of S.whirls) { const d = Math.hypot(b.x - wh.x, b.y - wh.y); if (d < wh.r + 0.1) { b.w += 3.2 * dt; evb(b, { type: 'whirl', team: b.team, x: wh.x, y: wh.y }); } }
      const boost = S.t - b.boostT < BOAT.FISH_T ? BOAT.FISH_BOOST : 0;
      b.u *= Math.max(0, 1 - (BOAT.DRAG + (inPad ? 2.2 : 0)) * dt);
      b.w *= Math.max(0, 1 - BOAT.TURN_DRAG * dt);
      b.u = Math.min(BOAT.MAX_V, b.u);
      b.h += b.w * dt;
      const fx = -Math.sin(b.h) * (b.u + boost), fy = Math.cos(b.h) * (b.u + boost);
      // 옆으로 미끄러지는 건 빨리 줄어듦(배는 앞으로만 잘 감)
      b.vx += (fx - flow * Math.sin(ca) - b.vx) * Math.min(1, BOAT.SIDE_DRAG * dt);
      b.vy += (fy + flow * Math.cos(ca) - b.vy) * Math.min(1, BOAT.SIDE_DRAG * dt);
      b.x += b.vx * dt; b.y += b.vy * dt;
      // 개울 둑: 밀려나고 느려짐, 뱃머리가 개울 쪽으로 조금 돌아감
      const cx = creekX(b.y), hw = creekHW(b.y) - BOAT.BOAT_R * 0.8;
      if (Math.abs(b.x - cx) > hw) {
        const s = Math.sign(b.x - cx); b.x = cx + s * hw; b.vx *= -0.3; b.u *= 0.7; b.h += (ca - b.h) * 0.15;
        evb(b, { type: 'bank', team: b.team, x: b.x, y: b.y });
      }
      if (b.y < 0.3) { b.y = 0.3; b.vy = Math.max(0, b.vy); }
      // 바위
      for (const r of S.rocks) {
        const dx = b.x - r.x, dy = b.y - r.y, d = Math.hypot(dx, dy), m = r.r + BOAT.BOAT_R;
        if (d < m && d > 1e-6) { b.x = r.x + (dx / d) * m; b.y = r.y + (dy / d) * m; b.u *= 0.45; b.vx += (dx / d) * 0.5; b.vy += (dy / d) * 0.5; b.w += (rng() - 0.5) * 2; evb(b, { type: 'rock', team: b.team, x: r.x, y: r.y }); }
      }
      // 생선 건지기
      for (const f of S.fish) if (f.got < 0 && Math.hypot(b.x - f.x, b.y - f.y) < BOAT.FISH_R) { f.got = b.team; b.boostT = S.t; ev({ type: 'fish', team: b.team, x: f.x, y: f.y }); }
      // 끼임 방지: 1.5초 동안 거의 안 움직였으면 물살이 개울 가운데로 빼 줌
      if (!b.stk || S.t - b.stk.t > 1.5) { if (b.stk && Math.hypot(b.x - b.stk.x, b.y - b.stk.y) < 0.12) { b.x += (creekX(b.y) - b.x) * 0.25; b.y += 0.15; b.h *= 0.5; ev({ type: 'unstick', team: b.team }); } b.stk = { t: S.t, x: b.x, y: b.y }; }
      if (b.y >= BOAT.LEN) { b.done = S.t; ev({ type: 'finish', team: b.team }); if (S.winner < 0) S.winner = b.team; }
    }
    // 배끼리 부딪힘
    const [a, c] = S.boats, dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy), m = BOAT.BOAT_R * 2;
    if (d < m && d > 1e-6) { const k = (m - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * k; a.y -= ny * k; c.x += nx * k; c.y += ny * k; a.vx -= nx * 0.3; c.vx += nx * 0.3; if (!S.bumping) ev({ type: 'bump', x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 }); S.bumping = true; } else S.bumping = false;
    // 끝: 먼저 도착한 팀이 생기면 1.5초 뒤 끝(뒤따라오는 모습), 시간이 다 되면 더 간 팀
    if (S.winner >= 0 && S.boats.every((b) => b.done >= 0 || S.t - S.boats[S.winner].done > 1.5)) S.over = true;
    if (!S.over && S.t >= S.dur) { S.winner = a.y >= c.y ? 0 : 1; S.over = true; }
  }

  function result() {
    const goals = Object.fromEntries(S.players.map((p) => [p.kind, p.strokes]));
    const by = (team) => S.players.filter((p) => p.team === team).sort((x, y) => y.strokes - x.strokes).map((p) => p.kind);
    const w = Math.max(0, S.winner), win = by(w), lose = by(1 - w);
    const pct = (t) => Math.round(Math.min(1, S.boats[t].y / BOAT.LEN) * 100);
    return { winnerTeam: w, score: [pct(0), pct(1)], scorePct: true, win, lose, mvp: win[0], goals, stat: '젓기', unit: '번',
      side: Object.fromEntries(S.players.map((p) => [p.kind, p.side])), finished: S.boats.map((b) => b.done >= 0),
      sync: Object.fromEntries(S.players.map((p) => [p.kind, p.sync])) };
  }
  return { S, step, result, rng };
}

/**
 * 컴퓨터 고양이: 앞쪽 개울 점(바위·소용돌이 피함, 생선 쪽으로 조금)을 향해 뱃머리를 맞춤.
 * 돌아야 하는 쪽 반대 노만 젓고, 똑바르면 박자대로 저음. 동료가 막 저었으면 맞춰 저으려 함(가끔 늦음).
 */
export const BOAT_BOT = { PERIOD: 0.62, JITTER: 0.18, LOOK: 1.6, TURN_TOL: 0.12, SYNC_P: 0.7, SPLASH_P: 0.02, MISS: 0.08 };
export function boatBot(B, kind, mem, P = BOAT_BOT) {
  const S = B.S, p = S.players.find((q) => q.kind === kind), b = S.boats[p.team];
  const mate = S.players.find((q) => q.team === p.team && q !== p);
  mem.next ??= S.t + 0.2 + B.rng() * 0.3;
  mem.skill ??= 0.8 + B.rng() * 0.2;
  const out = {};
  if (b.done >= 0) return out;
  // 갈 곳: 앞쪽 개울 가운데 + 바위·소용돌이 반대쪽으로 비킴 + 가까운 생선 쪽
  const ty = b.y + P.LOOK;
  let tx = creekX(ty);
  for (const o of [...S.rocks, ...S.whirls]) {
    if (o.y > b.y - 0.2 && o.y < ty + 0.5) {
      const dx = tx - o.x;
      if (Math.abs(dx) < o.r + 0.5) {
        const cx = creekX(o.y), hw = creekHW(o.y), roomL = (o.x - o.r) - (cx - hw), roomR = (cx + hw) - (o.x + o.r);
        tx = roomR > roomL ? (o.x + o.r + cx + hw) / 2 : (o.x - o.r + cx - hw) / 2;
      }
    }
  }
  const fish = S.fish.find((f) => f.got < 0 && f.y > b.y + 0.3 && f.y < ty + 0.3 && Math.abs(f.x - creekX(f.y)) < creekHW(f.y) * 0.7);
  if (fish) tx = tx * 0.5 + fish.x * 0.5;
  const want = Math.atan2(-(tx - b.x), ty - b.y);
  let err = Math.atan2(Math.sin(want - b.h), Math.cos(want - b.h)) - b.w * 0.25;   // + = 왼쪽으로 돌아야 함
  // 왼쪽으로 돌려면 오른쪽 노, 오른쪽으로 돌려면 왼쪽 노
  const mine = p.side === 'R' ? err : -err;
  const t = S.t;
  // 동료가 막 저었으면 맞춰서(사람 동료와 박자 맞추기)
  const mateJust = t - mate.last < 0.12 && t - mate.last > 0.04 && t - p.last > BOAT.STROKE_CD;
  if (mateJust && mine > -P.TURN_TOL * 2 && B.rng() < P.SYNC_P * 0.35 * mem.skill) { out.stroke = true; mem.next = t + P.PERIOD * (0.9 + B.rng() * P.JITTER * 2); }
  else if (t >= mem.next) {
    if (mine > -P.TURN_TOL && B.rng() > P.MISS) out.stroke = true;   // 반대로 돌려야 하면 이번 박자는 쉼
    mem.next = t + P.PERIOD * (1 + (B.rng() - 0.5) * P.JITTER * 2) / mem.skill;
  }
  out.power = 0.75 + 0.25 * mem.skill;
  // 물 튀기기: 상대가 바로 앞이면 가끔
  const o = S.boats[1 - p.team], dx = o.x - b.x, dy = o.y - b.y;
  if (Math.hypot(dx, dy) < BOAT.SPLASH_R * 0.9 && dy > 0 && t - p.splashT > BOAT.SPLASH_CD && B.rng() < P.SPLASH_P) out.splash = true;
  return out;
}
