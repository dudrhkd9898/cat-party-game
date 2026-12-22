// 2대2 미니게임 "안개 미로"(가제) 규칙 — 2판: 넓은 원형 들판 (2026-12-21, 기획서 9장, 회색 기본 도형 시험판)
// 1판(사각 나무 미로)은 git 기록에만 있음. 미로에서는 한 번 들키면 따돌릴 수 없어서 들판으로 바꿈(사용자 아이디어).
// 화면과 따로 둔 순수 규칙: 진짜 TV+휴대폰, 혼자 시험, 자동 시험(tools/game/fog_rules_test.mjs)이 같이 씀.
// - 밤 들판(지름 24m)에 덤불 10개(2026-12-22부터 나무·돌 없음). 탈출 팀 = 탈출 고양이(조이스틱, 미는 만큼 빠르게) + 시점(휴대폰을 돌려 화면·초록 손전등 방향, 켜고 끄기).
//   괴물 팀 = 괴물(움직이기) + 괴물 시점(화면 방향 + 잡기 버튼). 조이스틱 방향은 그 팀의 시점이 보는 쪽 기준.
// - 찾을 물건(노랑·파랑 5개)은 손전등에 비춰져야 보임(lit). 3개를 다 모으면 가장자리 출구가 열림 → 나가면 탈출 팀 승리.
// - 괴물이 고양이를 아는 단서: 손전등 빛(빛줄기가 닿은 곳이 괴물 눈에 보이면, 나무에 가리면 안 보임),
//   3m 안에서 고양이가 움직이면 보임, 1m 안이면 멈춰 있어도 보임. 발소리는 없음.
// - 잡기: 괴물 시점을 고양이 쪽으로 돌려 잡기 표시가 켜졌을 때(가깝고·보이고·그쪽을 봄) 괴물 시점 담당이 누름. 2번 잡으면 괴물 팀 승리, 90초가 지나도 괴물 팀 승리.
// - 손전등은 연달아 5초(다 닳으면 꺼짐), 꺼 두면 2.5초에 가득 참. 괴물이 이쪽을 볼 때 눈을 1초 비추면 2초 동안 초록 섬광(괴물 멈춤·못 봄·못 잡음).
// - 괴물이 4m 안이면 탈출 팀 휴대폰 둘 다 진동(near). 탈출 팀 화면은 고양이가 멈추면 어두워짐(화면 쪽에서 moving 을 읽음).
export const FOG = {
  DUR: 90, R: 12,   // 2026-12-22 사용자: 손질 6(8.4m)에서 다시 12m 로 되돌림. 2026-12-21 8 → 12
  TREES: 0, ROCKS: 0, BUSHES: 10,   // 2026-12-22 사용자: 덤불 10개만 남김(나무·돌 없음)
  TREE_R: 0.48, ROCK_R: [0.525, 1.05], BUSH_R: [0.525, 0.825], GAP: 0.7, BUSH_GAP: 0.3,   // 나무·돌 사이 0.7m(괴물 몸 0.64m가 겨우 지나감)
  CAT_R: 0.075, MON_R: 0.32,
  SPEED: 1.6, MON_SPEED: 2.0,   // 2026-12-22 사용자(손질 8): 처음대로 되돌림(손질 5 의 0.7배 취소)
  BUSH_SLOW: 0.75, ACCEL: 9, TURN: 5.5, MOVE_V: 0.2,
  LIGHT_RANGE: 6, LIGHT_CONE: 0.45, LIGHT_SEEN: 7,   // 2026-12-21 사용자: 시야 좁히기(손전등 8 → 6m, 괴물이 빛을 보는 거리 10 → 7m)
  MON_FOV: 1.1,   // 괴물은 제 화면에 들어온 빛만 봄(시점 담당이 둘러봐야 함)
  MON_SEE: 2.2, MON_NEAR: 1.0,   // 움직이는 고양이를 보는 거리 3 → 2.2m
  NEAR: 4,
  ITEMS: 3, NEED: 3,   // 2026-12-22 사용자(손질 7): 놓는 것 3개, 3개 다 찾기
  BAT: 5, BAT_FILL: 2.5, BAT_MIN: 0.3,   // 2026-12-22 사용자(손질 8): 충전 2.5초. 그 전:   // 2026-12-22 사용자: 손전등은 연달아 5초, 다 쓴 뒤 가득 차는 데 3.5초(꺼져 있을 때). 0.3초어치는 차야 다시 켜짐
  DAZZLE_T: 1, STUN_T: 2, DAZZLE_ANG: 1.1, DAZZLE_FALL: 2,   // 2026-12-22 사용자(손질 8): 1초 비추면 2초 눈멂(괴물은 멈추고 아무것도 못 봄).
  // 눈 = 손전등이 괴물 화면 안에 들어옴(MON_FOV 와 같은 1.1rad, 손질 8-1: 0.7 이면 거의 안 걸려서 넓힘). 빛이 잠깐 빗나가면 처음부터가 아니라 2배 빠르기로 줄어듦
  PICK_D: 0.45, EXIT_HALF: 0.16,
  GRAB_R: 1.3, GRAB_ANG: 0.8, GRAB_MISS: 1.0, CATCHES: 2, SAFE_T: 2.5, MON_PAUSE: 1.0,
  YAW_RATE: 6,
};
export const FOG_ROLE = { run: '탈출 고양이', look: '시점·손전등', mon: '괴물', mlook: '괴물 시점·잡기' };

export function mulberry(seed) { let s = seed >>> 0; return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const dirOf = (yaw) => [-Math.sin(yaw), Math.cos(yaw)];   // yaw 0 = +y(화면 안쪽), + = 왼쪽으로 돎
export const yawOf = (dx, dy) => Math.atan2(-dx, dy);

/** 들판 배치: 나무·돌(막힘), 덤불(지나가면 느려짐, 시야는 가림), 표지물, 출구 방향 */
export function makeField(rng, F = FOG) {
  const obs = [];
  const place = (n, kind, r0, r1) => {
    for (let k = 0, tries = 0; k < n && tries < 8000; tries++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * (F.R - 1.0), x = Math.cos(a) * d, y = Math.sin(a) * d, r = r0 + rng() * (r1 - r0);
      if (d + r > F.R - 0.9) continue;   // 가장자리와 사이에 괴물이 지나갈 틈(끼임 방지)
      const gap = kind === 'bush' ? F.BUSH_GAP : F.GAP;   // 덤불은 지나갈 수 있어서 나무·돌 곁에 더 붙어도 됨
      if (obs.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + gap)) continue;
      obs.push({ x, y, r, kind, solid: kind !== 'bush' }); k++;
    }
  };
  place(F.ROCKS, 'rock', F.ROCK_R[0], F.ROCK_R[1]);
  place(F.TREES, 'tree', F.TREE_R, F.TREE_R);
  place(F.BUSHES, 'bush', F.BUSH_R[0], F.BUSH_R[1]);
  // 표지물(탈출 팀 화면에만 제 색): 가장 큰 바위 하나 + 덤불 셋
  const rocks = obs.filter((o) => o.kind === 'rock').sort((a, b) => b.r - a.r); if (rocks[0]) rocks[0].mark = 'big';   // 돌이 없으면 표지물은 색 덤불 셋뿐
  obs.filter((o) => o.kind === 'bush').slice(0, 3).forEach((o, i) => (o.mark = ['red', 'violet', 'orange'][i]));
  return { obs, exitA: rng() * Math.PI * 2 };
}

export function createFog(teams, { seed = 1, roles = {}, dur = FOG.DUR, F = FOG } = {}) {
  const rng = mulberry(seed);
  const field = makeField(rng, F), obs = field.obs, solids = obs.filter((o) => o.solid), sightBlock = obs;
  // 시작: 탈출 팀은 출구에서 90°쯤 떨어진 가장자리, 괴물은 그 맞은편
  const ca = field.exitA + (rng() < 0.5 ? 1 : -1) * (Math.PI / 2 + (rng() - 0.5) * 0.6), ma = ca + Math.PI;
  const edgePt = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];
  const free = (x, y, r) => !solids.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 0.1);
  const startAt = (a) => { for (let d = F.R - 0.7; d > 2; d -= 0.3) { const [x, y] = edgePt(a, d); if (free(x, y, 0.4)) return [x, y]; } return edgePt(a, F.R - 1); };
  const [cx0, cy0] = startAt(ca), [mx0, my0] = startAt(ma);
  // 물건 5개: 시작점에서 3m 넘게, 서로 3m 넘게, 막는 것과 안 겹치게
  const items = [];
  for (let tries = 0; items.length < F.ITEMS && tries < 3000; tries++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * (F.R - 1.2), x = Math.cos(a) * d, y = Math.sin(a) * d;
    if (!free(x, y, 0.2) || Math.hypot(x - cx0, y - cy0) < 3 || items.some((it) => Math.hypot(it.x - x, it.y - y) < 3)) continue;
    items.push({ id: items.length, color: items.length % 2 ? 'blue' : 'yellow', x, y, taken: false, lit: false, litT: -9, seenT: -9 });
  }

  /** 두 점 사이 시야(나무·돌·덤불이 가림). 끝점에 붙은 물체는 무시. pad < 0 이면 좀 더 너그럽게 */
  function clearLine(ax, ay, bx, by, pad = 0) {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy; if (L2 < 1e-9) return true;
    for (const o of sightBlock) {
      const t = clamp(((o.x - ax) * dx + (o.y - ay) * dy) / L2, 0, 1), px = ax + dx * t - o.x, py = ay + dy * t - o.y;
      const rr = o.r + pad;
      if (rr > 0 && px * px + py * py < rr * rr && Math.hypot(o.x - ax, o.y - ay) > o.r + 0.05 && Math.hypot(o.x - bx, o.y - by) > o.r + 0.05) return false;
    }
    return true;
  }
  /** 손전등 빛줄기가 처음 닿는 곳(나무·돌·덤불 또는 끝) */
  function beamEnd(x, y, yaw) {
    const [fx, fy] = dirOf(yaw); let best = F.LIGHT_RANGE, hit = null;
    for (const o of obs) {
      const ox = o.x - x, oy = o.y - y, t = ox * fx + oy * fy; if (t <= 0) continue;
      const px = ox - fx * t, py = oy - fy * t, d2 = px * px + py * py; if (d2 > o.r * o.r) continue;
      const tt = t - Math.sqrt(o.r * o.r - d2); if (tt > 0 && tt < best) { best = tt; hit = o; }
    }
    return { x: x + fx * best, y: y + fy * best, d: best, hit };
  }
  /** 점이 손전등에 비춰지나 */
  function litAt(px, py) {
    if (!S.light) return false;
    const c = S.cat, dx = px - c.x, dy = py - c.y, d = Math.hypot(dx, dy);
    if (d < 0.05) return true;
    if (d > F.LIGHT_RANGE) return false;
    if (Math.abs(wrapA(yawOf(dx, dy) - S.yaw[0])) > F.LIGHT_CONE) return false;
    return clearLine(c.x, c.y, px, py);
  }
  function collide(b) { for (let it = 0; it < 3; it++) collideOnce(b); }   // 나무와 가장자리 사이에 끼면 서로 밀어 넣지 않게 몇 번
  function collideOnce(b) {
    for (const o of solids) {
      const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy), m = o.r + b.r;
      if (d >= m || d < 1e-6) continue;
      const k = (m - d) / d; b.x += dx * k; b.y += dy * k;
      const vn = (b.vx * dx + b.vy * dy) / d; if (vn < 0) { b.vx -= vn * dx / d; b.vy -= vn * dy / d; }
    }
    // 들판 가장자리(출구가 열리면 고양이는 출구 자리로 통과)
    const r = Math.hypot(b.x, b.y), lim = F.R - b.r;
    const atExit = S.open && b === S.cat && Math.abs(wrapA(Math.atan2(b.y, b.x) - field.exitA)) < F.EXIT_HALF;
    if (r > lim && !atExit) { const k = lim / r; b.x *= k; b.y *= k; const vn = (b.vx * b.x + b.vy * b.y) / lim; if (vn > 0) { b.vx -= vn * b.x / lim; b.vy -= vn * b.y / lim; } }
  }

  const [catTeam, monTeam] = teams;
  const mk = (kind, team, role) => ({ kind, team, role });
  const players = [mk(catTeam[0], 0, 'run'), mk(catTeam[1], 0, 'look'), mk(monTeam[0], 1, 'mon'), mk(monTeam[1], 1, 'mlook')];
  for (const [k, r] of Object.entries(roles)) {
    const p = players.find((q) => q.kind === k); if (!p || p.role === r) continue;
    const other = players.find((q) => q.team === p.team && q.role === r); if (other) { other.role = p.role; p.role = r; }
  }
  const S = {
    t: 0, over: false, winner: -1, why: '', events: [], dur, R: F.R,
    obs, exitA: field.exitA, items, open: false,
    cat: { x: cx0, y: cy0, vx: 0, vy: 0, r: F.CAT_R, face: yawOf(-cx0, -cy0), have: 0, caught: 0, safeT: 0, moving: false, picks: 0 },
    mon: { x: mx0, y: my0, vx: 0, vy: 0, r: F.MON_R, face: yawOf(-mx0, -my0), pauseT: 0, missT: 0, stunT: 0 },
    yaw: [yawOf(-cx0, -cy0), yawOf(-mx0, -my0)], light: true, players,
    beam: null, glow: false, glowAt: null, sees: false, grabOK: false, near: 0,
    bat: F.BAT, dazzle: 0,   // 손전등 남은 초, 괴물 눈을 비춘 초(이어서)
  };
  const ev = (o) => S.events.push(o);
  const playerOf = (team, role) => players.find((p) => p.team === team && p.role === role);
  const inBush = (b) => obs.some((o) => o.kind === 'bush' && Math.hypot(o.x - b.x, o.y - b.y) < o.r);

  function moveBody(b, inp, yaw, max, dt) {
    let sx = clamp(inp?.sx || 0, -1, 1), sy = clamp(inp?.sy || 0, -1, 1);
    const m = Math.min(1, Math.hypot(sx, sy));
    const [fx, fy] = dirOf(yaw), rx = Math.cos(yaw), ry = Math.sin(yaw);
    const wx = rx * sx + fx * sy, wy = ry * sx + fy * sy, n = Math.hypot(wx, wy) || 1;
    const sp = max * m * (inBush(b) ? F.BUSH_SLOW : 1), tvx = m > 0.05 ? wx / n * sp : 0, tvy = m > 0.05 ? wy / n * sp : 0;
    const a = Math.min(1, F.ACCEL * dt); b.vx += (tvx - b.vx) * a; b.vy += (tvy - b.vy) * a;
    b.x += b.vx * dt; b.y += b.vy * dt;
    collide(b);
    const v = Math.hypot(b.vx, b.vy);
    if (v > 0.15) b.face += wrapA(yawOf(b.vx, b.vy) - b.face) * Math.min(1, F.TURN * dt);
    return v;
  }
  /** 괴물이 지금 고양이 몸을 볼 수 있나(손전등 빛 말고) */
  function monSeesCat() {
    const c = S.cat, mo = S.mon, d = Math.hypot(mo.x - c.x, mo.y - c.y);
    if (c.hidden) return false;   // 덤불 안이면 몸이 안 보임(아주 가까워도)
    if (d <= F.MON_NEAR) return true;
    return d <= F.MON_SEE && c.moving && clearLine(mo.x, mo.y, c.x, c.y);
  }

  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt; S.events.length = 0;
    const c = S.cat, mo = S.mon;
    // 시점: 돌리기(yawD = 돌린 만큼, yawTo = 그 방향으로), 가운데(center) = 움직이는 쪽이 보는 쪽으로
    for (const team of [0, 1]) {
      const lp = playerOf(team, team ? 'mlook' : 'look'), inp = inputs[lp.kind] || {}, body = team ? mo : c;
      if (inp.center) S.yaw[team] = wrapA(S.yaw[team] + clamp(wrapA(body.face - S.yaw[team]), -F.YAW_RATE * 3 * dt, F.YAW_RATE * 3 * dt));
      else if (inp.yawTo != null) S.yaw[team] = wrapA(S.yaw[team] + clamp(wrapA(inp.yawTo - S.yaw[team]), -F.YAW_RATE * dt, F.YAW_RATE * dt));
      else if (inp.yawD) S.yaw[team] = wrapA(S.yaw[team] + inp.yawD);
      if (!team && inp.light != null && !!inp.light !== S.light && (!inp.light || S.bat >= F.BAT_MIN)) { S.light = !!inp.light; ev({ type: 'light', on: S.light }); }
    }
    // 탈출 고양이
    c.safeT = Math.max(0, c.safeT - dt);
    const cv = moveBody(c, inputs[playerOf(0, 'run').kind] || {}, S.yaw[0], F.SPEED, dt);
    c.moving = cv > F.MOVE_V;
    c.hidden = inBush(c);   // 2026-12-21 사용자: 덤불에 들어가면 괴물에게 안 보임
    // 손전등 배터리: 켜 있으면 닳고, 꺼져 있으면 참(3초에 가득)
    if (S.light) { S.bat -= dt; if (S.bat <= 0) { S.bat = 0; S.light = false; ev({ type: 'light', on: false, empty: true }); } }
    else S.bat = Math.min(F.BAT, S.bat + dt * F.BAT / F.BAT_FILL);
    // 괴물(눈부시면 멈춤)
    mo.pauseT = Math.max(0, mo.pauseT - dt); mo.missT = Math.max(0, mo.missT - dt); mo.stunT = Math.max(0, mo.stunT - dt);
    moveBody(mo, mo.pauseT > 0 || mo.stunT > 0 ? {} : inputs[playerOf(1, 'mon').kind] || {}, S.yaw[1], F.MON_SPEED, dt);
    // 손전등: 빛줄기 끝, 비춰진 물건, 줍기
    S.beam = S.light ? beamEnd(c.x, c.y, S.yaw[0]) : null;
    for (const it of items) {
      if (it.taken) { it.lit = false; continue; }
      const was = it.lit; it.lit = litAt(it.x, it.y);
      if (it.lit) { if (!was && S.t - it.seenT > 1.5) ev({ type: 'spot', item: it.id }); it.litT = S.t; it.seenT = S.t; }
      if (Math.hypot(it.x - c.x, it.y - c.y) <= F.PICK_D) {
        it.taken = true; it.lit = false; c.have++; c.picks++;
        ev({ type: 'pick', item: it.id, color: it.color, have: c.have });
        if (!S.open && c.have >= F.NEED) { S.open = true; ev({ type: 'open' }); }
      }
    }
    // 눈부심: 손전등이 괴물에게 닿고 괴물이 이쪽을 보고 있으면 쌓임, 끊기면 처음부터. 2초면 3초 섬광
    const dm0 = Math.hypot(mo.x - c.x, mo.y - c.y);
    const eyesOn = mo.stunT <= 0 && S.light && dm0 > 0.05 && litAt(mo.x, mo.y) && Math.abs(wrapA(yawOf(c.x - mo.x, c.y - mo.y) - S.yaw[1])) <= F.DAZZLE_ANG;
    S.dazzle = eyesOn ? S.dazzle + dt : mo.stunT > 0 ? 0 : Math.max(0, S.dazzle - dt * F.DAZZLE_FALL);
    if (S.dazzle >= F.DAZZLE_T) { S.dazzle = 0; mo.stunT = F.STUN_T; mo.vx = mo.vy = 0; ev({ type: 'flash', x: mo.x, y: mo.y }); }
    const blind = mo.stunT > 0;
    // 괴물에게 보이는 것: 손전등 빛(고양이·빛이 닿은 곳·빛줄기 가운데 중 하나가 괴물 눈에 보이면), 고양이 몸
    const dm = Math.hypot(mo.x - c.x, mo.y - c.y);
    S.glow = false; S.glowAt = null;
    if (S.beam && dm <= F.LIGHT_SEEN && !blind) {
      const mx = (c.x + S.beam.x) / 2, my = (c.y + S.beam.y) / 2;
      const inView = (x, y) => Math.abs(wrapA(yawOf(x - mo.x, y - mo.y) - S.yaw[1])) <= F.MON_FOV;
      const pts = [[S.beam.x, S.beam.y, -0.05], [mx, my, 0]]; if (!c.hidden) pts.unshift([c.x, c.y, 0]);   // 덤불 안이면 손전등 든 고양이 자리는 가려짐(빛줄기는 보임)
      for (const [x, y, pad] of pts) {
        if (Math.hypot(x - mo.x, y - mo.y) <= F.LIGHT_SEEN && inView(x, y) && clearLine(mo.x, mo.y, x, y, pad)) { S.glow = true; S.glowAt = [x, y]; break; }
      }
    }
    S.sees = !blind && monSeesCat();
    // 잡기 표시: 가깝고, (몸이 보이거나 손전등을 켠 채 시야에 있고), 괴물 시점이 그쪽을 봄
    const lineOk = clearLine(mo.x, mo.y, c.x, c.y);
    const visible = !c.hidden && (S.sees || (S.light && lineOk));
    S.grabOK = c.safeT <= 0 && mo.pauseT <= 0 && !blind && dm <= F.GRAB_R && visible && lineOk && Math.abs(wrapA(yawOf(c.x - mo.x, c.y - mo.y) - S.yaw[1])) <= F.GRAB_ANG;
    const gi = inputs[playerOf(1, 'mlook').kind] || {};
    if (gi.grab && mo.missT <= 0 && mo.pauseT <= 0 && !blind) {
      if (S.grabOK) {
        c.caught++; mo.pauseT = F.MON_PAUSE;
        let drop = null;
        if (c.have > 0) { const it = items.filter((q) => q.taken).at(-1); it.taken = false; it.x = c.x; it.y = c.y; it.litT = -9; c.have--; drop = it.id; }
        ev({ type: 'catch', n: c.caught, drop, x: c.x, y: c.y });
        if (c.caught >= F.CATCHES) { S.over = true; S.winner = 1; S.why = 'catch'; ev({ type: 'end', winner: 1, why: 'catch' }); return; }
        // 괴물과 먼 가장자리 쪽으로
        const a = Math.atan2(mo.y, mo.x) + Math.PI, [x, y] = startAt(a);
        c.x = x; c.y = y; c.vx = c.vy = 0; c.safeT = F.SAFE_T; c.face = yawOf(-x, -y); S.yaw[0] = c.face;
      } else { mo.missT = F.GRAB_MISS; const [fx, fy] = dirOf(S.yaw[1]); ev({ type: 'miss', x: mo.x + fx * 0.8, y: mo.y + fy * 0.8 }); }
    }
    // 탈출: 열린 출구 자리로 들판 밖에 나가면
    if (S.open && c.have >= F.NEED && Math.hypot(c.x, c.y) > F.R + 0.05) { S.over = true; S.winner = 0; S.why = 'escape'; ev({ type: 'end', winner: 0, why: 'escape' }); return; }
    S.near = dm <= F.NEAR ? 1 - dm / F.NEAR : 0;
    if (S.t >= dur) { S.over = true; S.winner = 1; S.why = 'time'; ev({ type: 'end', winner: 1, why: 'time' }); }
  }

  function result() {
    const win = players.filter((p) => p.team === S.winner).map((p) => p.kind), lose = players.filter((p) => p.team !== S.winner).map((p) => p.kind);
    const role = Object.fromEntries(players.map((p) => [p.kind, p.role]));
    const mvp = players.find((p) => p.team === S.winner && (S.winner === 0 ? p.role === 'run' : p.role === 'mlook')).kind;
    return { winnerTeam: S.winner, why: S.why, win, lose, role, mvp, have: S.cat.have, picks: S.cat.picks, caught: S.cat.caught, time: S.t };
  }

  return { S, F, clearLine, beamEnd, litAt, playerOf, step, result, exitPt: (d = F.R) => [Math.cos(field.exitA) * d, Math.sin(field.exitA) * d] };
}

// ───────────────────────── 컴퓨터 고양이 ─────────────────────────
// 같은 팀 두 고양이는 기억(mem)을 같이 씀. 사람 손맛에 가깝게: 반응이 늦고, 손전등은 좌우로 훑음.
export const FOG_BOT = { LOOK_RATE: 1.6,   // 컴퓨터 시점이 화면을 돌리는 최대 빠르기(1초에 약 90°, 2026-12-22 사용자: 너무 돌려 댐)
  SWEEP: 0.55, SWEEP_HZ: 0.35, FLEE_D: 1.4, HIDE_D: 4, BUSH_D: 2.5, HIDE_T: 2.2, MEM: 5, GRAB_DELAY: 0.25 };

/** 길 찾기: 들판을 0.25m 칸으로 나눠 목표까지 거리 지도(다익스트라)를 만들고, 보이는 가장 먼 칸으로 감.
 *  몸 반지름마다 막힌 칸이 달라서 따로 만듦. 같은 목표 칸이면 0.4초 동안 다시 안 만듦. */
const NAV_C = 0.25;
function navGrid(G, r) {
  const key = 'nav' + r.toFixed(2); if (G[key]) return G[key];
  const { S } = G, N = Math.ceil((S.R * 2 + 2) / NAV_C), o0 = -S.R - 1, block = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = o0 + (i + 0.5) * NAV_C, y = o0 + (j + 0.5) * NAV_C;
    block[j * N + i] = Math.hypot(x, y) > S.R - r - 0.05 || S.obs.some((o) => o.solid && Math.hypot(o.x - x, o.y - y) < o.r + r + 0.08) ? 1 : 0;
  }
  return (G[key] = { N, o0, block });
}
function distField(G, nav, ti, tj) {
  const { N, block } = nav, d = new Float32Array(N * N).fill(1e9), q = [];
  const push = (k, v) => { d[k] = v; q.push(k); };
  push(tj * N + ti, 0);
  // 칸이 작아서 단순한 넓이 우선 + 몇 번 고쳐 쓰기로 충분(대각선 1.41)
  for (let h = 0; h < q.length; h++) {
    const k = q[h], i = k % N, j = (k / N) | 0, dk = d[k];
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const kk = b * N + a; if (block[kk]) continue;
      if (di && dj && (block[j * N + a] || block[b * N + i])) continue;
      const v = dk + (di && dj ? 1.414 : 1); if (v < d[kk] - 1e-4) push(kk, v);
    }
  }
  return d;
}
function navTo(G, b, tx, ty, mem) {
  const nav = navGrid(G, b.r), { N, o0, block } = nav;
  const cell = (x, y) => [Math.max(0, Math.min(N - 1, Math.floor((x - o0) / NAV_C))), Math.max(0, Math.min(N - 1, Math.floor((y - o0) / NAV_C)))];
  let [ti, tj] = cell(tx, ty);
  if (block[tj * N + ti]) {   // 목표가 막힌 칸이면 가까운 빈 칸으로
    let best = null, bd = 1e9; for (let r = 1; r < 8 && !best; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const a = ti + di, c = tj + dj; if (a < 0 || c < 0 || a >= N || c >= N || block[c * N + a]) continue; const dd = di * di + dj * dj; if (dd < bd) { bd = dd; best = [a, c]; } }
    if (best) [ti, tj] = best;
  }
  const key = ti + ',' + tj;
  if (mem.navKey !== key || G.S.t - mem.navT > 0.4) { mem.navKey = key; mem.navT = G.S.t; mem.navD = distField(G, nav, ti, tj); }
  const d = mem.navD;
  let [i, j] = cell(b.x, b.y);
  // 지금 칸에서 거리가 줄어드는 쪽으로 몇 칸 따라가 보고, 몸이 지나갈 수 있게 보이는 가장 먼 칸을 목표로
  const path = [[i, j]];
  for (let s = 0; s < 24; s++) {
    let bi = i, bj = j, bv = d[j * N + i];
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= N || c >= N) continue; const v = d[c * N + a]; if (v < bv) { bv = v; bi = a; bj = c; } }
    if (bi === i && bj === j) break; i = bi; j = bj; path.push([i, j]);
  }
  const ctr = ([a, c]) => [o0 + (a + 0.5) * NAV_C, o0 + (c + 0.5) * NAV_C];
  if (path.length <= 1) return [tx, ty];
  for (let k = path.length - 1; k >= 1; k--) {
    const [px, py] = ctr(path[k]);
    if (G.S.obs.every((o) => !o.solid || segDist(b.x, b.y, px, py, o.x, o.y) > o.r + b.r + 0.02)) return k === path.length - 1 && path.length < 24 ? [tx, ty] : [px, py];
  }
  return ctr(path[1]);
}
function segDist(ax, ay, bx, by, px, py) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
  return Math.hypot(ax + dx * t - px, ay + dy * t - py);
}
/** 막는 것을 피해 가는 방향 = 길 찾기 목표 쪽 */
function steer(G, b, tx, ty, mem) {
  // 출구로 나가는 중이면 들판 밖 목표를 그대로(출구 칸은 막힌 칸으로 잡히므로)
  if (Math.hypot(tx, ty) > G.S.R && Math.hypot(b.x, b.y) > G.S.R - 1.2) return [tx - b.x, ty - b.y];
  const [wx, wy] = navTo(G, b, tx, ty, mem);
  return [wx - b.x, wy - b.y];
}
function stickFor(yaw, wx, wy, mag) {
  const n = Math.hypot(wx, wy) || 1, [fx, fy] = dirOf(yaw), rx = Math.cos(yaw), ry = Math.sin(yaw);
  return { sx: ((wx * rx + wy * ry) / n) * mag, sy: ((wx * fx + wy * fy) / n) * mag };
}

export function fogBot(G, kind, mem, P = FOG_BOT) {
  const { S, F } = G, p = S.players.find((q) => q.kind === kind), c = S.cat, mo = S.mon;
  if (!mem.r) mem.r = mulberry(1234 + p.team * 77);
  // ── 탈출 팀 시점: 가려는 쪽으로 돌리고 손전등을 좌우로 훑음. 숨거나 달아날 때는 끔
  if (p.role === 'look') {
    const o = {};
    let tgt = mem.want && S.t - mem.want.t < 0.5 ? mem.want.yaw : Math.hypot(c.vx, c.vy) > 0.3 ? yawOf(c.vx, c.vy) : S.yaw[0];
    if (!mem.goingOut) tgt += Math.sin(S.t * Math.PI * 2 * P.SWEEP_HZ) * P.SWEEP;
    o.yawD = clamp(wrapA(tgt - S.yaw[0]), -P.LOOK_RATE / 60, P.LOOK_RATE / 60);
    if (mem.hide || mem.flee) mem.darkT = S.t;
    let want = !(mem.darkT != null && S.t - mem.darkT < 1.5);   // 숨거나 달아난 뒤 1.5초는 꺼 둠(깜빡깜빡 안 하게)
    // 배터리: 다 닳으면 2초어치 찰 때까지 기다림
    if (S.bat <= 0.05) mem.wait = true; if (mem.wait && S.bat >= 2) mem.wait = false;
    if (mem.wait) want = false;
    // 눈부시게 하기: 괴물이 가깝고 이쪽을 보고 있고 배터리가 2초 넘게 남았으면 괴물 얼굴로 돌려 비춤
    const dm = Math.hypot(mo.x - c.x, mo.y - c.y), facing = Math.abs(wrapA(yawOf(c.x - mo.x, c.y - mo.y) - S.yaw[1])) <= F.DAZZLE_ANG;
    const canSee = S.near > 0;   // 괴물이 4m 안(휴대폰이 떨림)일 때만: 멀리서 비추면 빛만 들킴
    if (mo.stunT <= 0 && dm < F.LIGHT_RANGE - 0.5 && facing && canSee && (mem.dazzling ? S.bat > 0.05 : S.bat >= F.DAZZLE_T + 0.3)) {   // 한번 비추기 시작하면 배터리가 닳을 때까지 이어감
      o.yawD = clamp(wrapA(yawOf(mo.x - c.x, mo.y - c.y) - S.yaw[0]), -P.LOOK_RATE * 2 / 60, P.LOOK_RATE * 2 / 60); want = true; mem.dazzling = true;
    } else mem.dazzling = false;
    o.light = want;
    return o;
  }
  if (p.role === 'run') {
    const dm = Math.hypot(mo.x - c.x, mo.y - c.y);
    if (S.near > 0 || G.litAt(mo.x, mo.y)) { mem.knowT = S.t; mem.mx = mo.x; mem.my = mo.y; }
    const known = mem.knowT != null && S.t - mem.knowT < 1.5;
    mem.seen = mem.seen || new Set();
    for (const it of S.items) if (it.lit) mem.seen.add(it.id);
    mem.flee = false; mem.goingOut = false;
    let tx = c.x, ty = c.y;
    // 목표: 다 모았으면 출구 밖, 아니면 본 물건 중 가까운 것, 없으면 여기저기 찾기
    let goal;
    if (S.open && c.have >= F.NEED) { goal = G.exitPt(F.R + 1); mem.goingOut = true; }
    else {
      const k2 = S.items.filter((it) => !it.taken && mem.seen.has(it.id)).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
      if (k2) goal = [k2.x, k2.y];
      else {
        if (!mem.wp || Math.hypot(mem.wp[0] - c.x, mem.wp[1] - c.y) < 1.2 || S.t - mem.wpT > 8) { const a = mem.r() * Math.PI * 2, d = Math.sqrt(mem.r()) * (F.R - 1.5); mem.wp = [Math.cos(a) * d, Math.sin(a) * d]; mem.wpT = S.t; }
        goal = mem.wp;
      }
    }
    const away = () => {   // 괴물에서 멀고, 나무·돌 뒤로 가려지고, 목표 쪽으로 조금 기운 자리
      let best = null, bv = -1e9;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2, x = c.x + Math.cos(a) * 2, y = c.y + Math.sin(a) * 2;
        if (Math.hypot(x, y) > F.R - 0.6 && !mem.goingOut) continue;
        const v = Math.hypot(x - mo.x, y - mo.y) + (G.clearLine(mo.x, mo.y, x, y) ? 0 : 1.5) - Math.hypot(x - goal[0], y - goal[1]) * 0.15;
        if (v > bv) { bv = v; best = [x, y]; }
      }
      return best || goal;
    };
    mem.hide = false;
    if (mo.stunT > 0) mem.knowT = null;   // 괴물이 눈부신 동안은 신경 쓰지 않고 할 일
    if (known && mo.stunT <= 0 && c.safeT <= 0 && !(mem.goingOut && Math.hypot(goal[0] - c.x, goal[1] - c.y) < 2.5)) {
      // 덤불 안은 괴물에게 안 보임: 가까운 덤불(괴물 쪽이 아닌)로 숨어 들어가 가만히
      const bush = S.obs.filter((o) => o.kind === 'bush' && Math.hypot(o.x - c.x, o.y - c.y) < P.BUSH_D && Math.hypot(o.x - mo.x, o.y - mo.y) > 1.2)
        .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
      if (c.hidden && dm < P.HIDE_D + 1) { mem.hide = true; mem.want = null; return { sx: 0, sy: 0 }; }
      if (bush && dm < P.HIDE_D + 1) { mem.hide = true; [tx, ty] = [bush.x, bush.y]; }
      else if (dm < P.FLEE_D) { mem.flee = true; [tx, ty] = away(); }                       // 들켰다: 뛰어 달아남
      else if (dm < F.MON_SEE + 0.3) {                                                  // 아주 가까움: 멈춰 숨기(움직이면 보임)
        mem.hide = true; mem.want = null; return { sx: 0, sy: 0 };
      } else if (dm < P.HIDE_D + 1) { mem.hide = true; [tx, ty] = away(); }             // 다가옴: 손전등 끄고 조용히 멀어짐(3m 밖은 움직여도 안 보임)
      else [tx, ty] = goal;
    } else [tx, ty] = goal;
    const [wx, wy] = steer(G, c, tx, ty, mem.navC || (mem.navC = {}));
    mem.want = { yaw: yawOf(tx - c.x, ty - c.y), t: S.t };
    if (Math.hypot(tx - c.x, ty - c.y) < 0.05) return { sx: 0, sy: 0 };
    return stickFor(S.yaw[0], wx, wy, 1);
  }
  // ── 괴물 시점: 쫓는 쪽을 보고, 잡기 표시가 켜지면 조금 뒤에 누름
  if (p.role === 'mlook') {
    const o = {};
    let tgt = mem.want && S.t - mem.want.t < 0.5 ? mem.want.yaw : Math.hypot(mo.vx, mo.vy) > 0.3 ? yawOf(mo.vx, mo.vy) : S.yaw[1];
    if (!(mem.clueT != null && S.t - mem.clueT < 1.5)) tgt += Math.sin(S.t * Math.PI * 2 * 0.25) * 1.0;   // 단서가 없으면 둘러봄
    o.yawD = clamp(wrapA(tgt - S.yaw[1]), -P.LOOK_RATE / 60, P.LOOK_RATE / 60);
    if (S.grabOK) { mem.okT = mem.okT ?? S.t; if (S.t - mem.okT >= P.GRAB_DELAY) { o.grab = true; mem.okT = null; } } else mem.okT = null;
    return o;
  }
  // ── 괴물: 단서(몸이 보임·손전등 빛)로 쫓고, 없으면 물건·출구 둘레를 돎
  if (S.sees) { mem.cx = c.x; mem.cy = c.y; mem.clueT = S.t; }
  else if (S.glow && S.glowAt) { mem.cx = S.glowAt[0]; mem.cy = S.glowAt[1]; mem.clueT = S.t; }
  let tx, ty;
  if (mem.clueT != null && S.t - mem.clueT < P.MEM && Math.hypot(mem.cx - mo.x, mem.cy - mo.y) > 0.5) [tx, ty] = [mem.cx, mem.cy];
  else {
    if (!mem.patrol || Math.hypot(mem.patrol[0] - mo.x, mem.patrol[1] - mo.y) < 1 || S.t - mem.patrolT > 9) {
      // 괴물 팀은 물건 자리를 모름: 들판 아무 데나 돌고, 고양이가 물건을 2개 넘게 모았으면 출구 쪽도 자주 들름
      const a = mem.r() * Math.PI * 2, d = Math.sqrt(mem.r()) * (F.R - 1.5);
      mem.patrol = c.have >= F.NEED - 1 && mem.r() < 0.5 ? G.exitPt(F.R - 1.5) : [Math.cos(a) * d, Math.sin(a) * d];
      mem.patrolT = S.t; mem.clueT = null;
    }
    [tx, ty] = mem.patrol;
  }
  const [wx, wy] = steer(G, mo, tx, ty, mem.navM || (mem.navM = {}));
  mem.want = { yaw: yawOf(tx - mo.x, ty - mo.y), t: S.t };
  if (Math.hypot(tx - mo.x, ty - mo.y) < 0.05) return { sx: 0, sy: 0 };
  return stickFor(S.yaw[1], wx, wy, 1);
}
