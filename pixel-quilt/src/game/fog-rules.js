// 2대2 미니게임 "안개 미로"(가제) 규칙 — 첫 판 (2026-12-21, 기획서 9장, 회색 기본 도형 시험판)
// 화면과 따로 둔 순수 규칙: 진짜 TV+휴대폰, 혼자 시험, 자동 시험(tools/game/fog_rules_test.mjs)이 같이 씀.
// - 밤 안개 속 사각 나무 미로(판마다 새로 짬, 막다른 길의 3분의 2를 뚫어 고리 길 + 빈터 2곳 + 표지물).
// - 탈출 팀 = 탈출 고양이(움직이기: 조이스틱, 살짝 = 살금살금·끝까지 = 달리기) + 시점(휴대폰을 돌려 화면·손전등 방향, 손전등 켜고 끄기).
//   괴물 팀 = 괴물(움직이기) + 괴물 시점. 조이스틱 방향은 그 팀의 시점이 보는 쪽 기준.
// - 탈출 팀: 물건 5개 중 3개를 모으면 위·아래 출구 2곳이 열림 → 나가면 승리.
//   괴물 팀: 0.5m 안에 닿으면 잡음. 2번 잡거나 90초가 지나면 승리. 잡힌 고양이는 물건 하나를 떨어뜨리고 출발 쪽으로(2초 안 잡힘).
// - 괴물이 찾는 단서: 둘레 3m 밤눈, 켜진 손전등 빛(10m, 벽 너머로 번짐), 달리기 발소리(6m 파문), 물건 줍는 소리(10m).
// - 괴물이 4m 안이면 탈출 팀 휴대폰이 떨림(near).
export const FOG = {
  DUR: 90, NX: 12, NY: 8, PITCH: 1.5, WALL_T: 0.3, WALL_H: 2.0,   // 칸 1.5m = 길 1.2m + 나무 벽 0.3m
  BRAID: 2 / 3, CLEARINGS: 2,
  CAT_R: 0.15, MON_R: 0.32,
  SNEAK: 0.6, RUN: 1.6, RUN_AT: 0.75, MON_SPEED: 1.8, ACCEL: 9, TURN: 5.5,
  LIGHT_ON: 8, LIGHT_OFF: 1.5, LIGHT_CONE: 0.6, LIGHT_SEEN: 10,
  MON_SEE: 3, STEP_R: 6, STEP_GAP: 0.35, PICK_R: 10, NEAR: 4,
  ITEMS: 5, NEED: 3, PICK_D: 0.45,
  CATCH_D: 0.5, CATCHES: 2, SAFE_T: 2, MON_PAUSE: 0.8,
  YAW_RATE: 6,   // 시점 돌리는 최대 빠르기(라디안/초, 사람 손목 정도)
};
export const FOG_ROLE = { run: '탈출 고양이', look: '시점·손전등', mon: '괴물', mlook: '괴물 시점' };

export function mulberry(seed) { let s = seed >>> 0; return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const dirOf = (yaw) => [-Math.sin(yaw), Math.cos(yaw)];   // yaw 0 = +y(화면 안쪽), + = 왼쪽으로 돎
export const yawOf = (dx, dy) => Math.atan2(-dx, dy);

/** 미로 짜기: vW[i][j] = 세로 선 i의 j번째 칸 벽, hW[i][j] = 가로 선 j의 i번째 칸 벽 */
export function makeMaze(rng, F = FOG) {
  const { NX, NY } = F;
  const vW = Array.from({ length: NX + 1 }, () => Array(NY).fill(true));
  const hW = Array.from({ length: NX }, () => Array(NY + 1).fill(true));
  const open = (i, j, di, dj) => { if (di === 1) vW[i + 1][j] = false; else if (di === -1) vW[i][j] = false; else if (dj === 1) hW[i][j + 1] = false; else hW[i][j] = false; };
  const wallTo = (i, j, di, dj) => (di === 1 ? vW[i + 1][j] : di === -1 ? vW[i][j] : dj === 1 ? hW[i][j + 1] : hW[i][j]);
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // 1) 한 붓 미로(뒤로 물러나며 파기)
  const seen = Array.from({ length: NX }, () => Array(NY).fill(false));
  const stack = [[Math.floor(rng() * NX), Math.floor(rng() * NY)]]; seen[stack[0][0]][stack[0][1]] = true;
  while (stack.length) {
    const [i, j] = stack.at(-1);
    const nb = D4.filter(([di, dj]) => { const a = i + di, b = j + dj; return a >= 0 && b >= 0 && a < NX && b < NY && !seen[a][b]; });
    if (!nb.length) { stack.pop(); continue; }
    const [di, dj] = nb[Math.floor(rng() * nb.length)]; open(i, j, di, dj); seen[i + di][j + dj] = true; stack.push([i + di, j + dj]);
  }
  // 2) 막다른 길의 3분의 2를 뚫어 고리 길
  const walls = (i, j) => D4.filter(([di, dj]) => wallTo(i, j, di, dj)).length;
  const cells = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) cells.push([i, j]);
  for (let k = cells.length - 1; k > 0; k--) { const r = Math.floor(rng() * (k + 1)); [cells[k], cells[r]] = [cells[r], cells[k]]; }
  for (const [i, j] of cells) {
    if (walls(i, j) < 3 || rng() > F.BRAID) continue;
    const nb = D4.filter(([di, dj]) => { const a = i + di, b = j + dj; return a >= 0 && b >= 0 && a < NX && b < NY && wallTo(i, j, di, dj); });
    nb.sort((p, q) => walls(i + q[0], j + q[1]) - walls(i + p[0], j + p[1]));   // 이웃도 막다른 길이면 먼저
    if (nb.length) open(i, j, ...nb[0]);
  }
  // 3) 빈터 2곳(2×2칸, 가운데 쪽) + 표지물
  const clear = [];
  for (let tries = 0; clear.length < F.CLEARINGS && tries < 200; tries++) {
    const i = 2 + Math.floor(rng() * (NX - 5)), j = 1 + Math.floor(rng() * (NY - 3));
    if (clear.some((c) => Math.abs(c.i - i) < 4 && Math.abs(c.j - j) < 3)) continue;
    vW[i + 1][j] = vW[i + 1][j + 1] = hW[i][j + 1] = hW[i + 1][j + 1] = false;
    clear.push({ i, j, kind: clear.length ? 'lamp' : 'statue' });
  }
  return { vW, hW, clear };
}

export function createFog(teams, { seed = 1, roles = {}, dur = FOG.DUR, F = FOG } = {}) {
  const rng = mulberry(seed);
  const { NX, NY, PITCH: P, WALL_T: T } = F;
  const W = NX * P, H = NY * P;
  const M = makeMaze(rng, F);
  const { vW, hW } = M;
  const cx = (i) => -W / 2 + P * (i + 0.5), cy = (j) => -H / 2 + P * (j + 0.5);
  const cellOf = (x, y) => [clamp(Math.floor((x + W / 2) / P), 0, NX - 1), clamp(Math.floor((y + H / 2) / P), 0, NY - 1)];
  // 출구: 아래(가로 선 0, i = NX/2-1)와 위(가로 선 NY, i = NX/2)
  const exits = [{ i: NX / 2 - 1, j: 0, line: 0, side: -1 }, { i: NX / 2, j: NY - 1, line: NY, side: 1 }];
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const wallTo = (i, j, di, dj) => (di === 1 ? vW[i + 1][j] : di === -1 ? vW[i][j] : dj === 1 ? hW[i][j + 1] : hW[i][j]);
  const nbrs = (i, j) => D4.filter(([di, dj]) => { const a = i + di, b = j + dj; return a >= 0 && b >= 0 && a < NX && b < NY && !wallTo(i, j, di, dj); }).map(([di, dj]) => [i + di, j + dj]);
  /** 칸 사이 거리(걸음 수) 지도 */
  function bfs(i0, j0) {
    const d = Array.from({ length: NX }, () => Array(NY).fill(1e9)); d[i0][j0] = 0; const q = [[i0, j0]];
    for (let h = 0; h < q.length; h++) { const [i, j] = q[h]; for (const [a, b] of nbrs(i, j)) if (d[a][b] > d[i][j] + 1) { d[a][b] = d[i][j] + 1; q.push([a, b]); } }
    return d;
  }
  // 벽 직사각형(충돌·보이기 공용)
  function buildRects() {
    const R = [], gx = (k) => -W / 2 + k * P, gy = (l) => -H / 2 + l * P;
    for (let i = 0; i <= NX; i++) for (let j = 0; j < NY; j++) if (vW[i][j]) R.push({ x0: gx(i) - T / 2, x1: gx(i) + T / 2, y0: gy(j), y1: gy(j + 1), v: true, i, j });
    for (let i = 0; i < NX; i++) for (let j = 0; j <= NY; j++) if (hW[i][j]) R.push({ x0: gx(i), x1: gx(i + 1), y0: gy(j) - T / 2, y1: gy(j) + T / 2, v: false, i, j, gate: exits.find((e) => e.i === i && e.line === j) || null });
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) {
      const touch = (i > 0 && hW[i - 1][j]) || (i < NX && hW[i][j]) || (j > 0 && vW[i][j - 1]) || (j < NY && vW[i][j]);
      if (touch) R.push({ x0: gx(i) - T / 2, x1: gx(i) + T / 2, y0: gy(j) - T / 2, y1: gy(j) + T / 2, post: true, i, j });
    }
    return R;
  }
  // 칸마다 가까운 벽 목록(빠르게 찾기)
  let rects, buckets;
  const bucketOf = (x, y) => buckets[clamp(Math.floor((x + W / 2) / P), 0, NX - 1) * NY + clamp(Math.floor((y + H / 2) / P), 0, NY - 1)];
  function rebuild() {
    rects = buildRects(); buckets = Array.from({ length: NX * NY }, () => []);
    for (const r of rects) {
      const i0 = clamp(Math.floor((r.x0 - 0.6 + W / 2) / P), 0, NX - 1), i1 = clamp(Math.floor((r.x1 + 0.6 + W / 2) / P), 0, NX - 1);
      const j0 = clamp(Math.floor((r.y0 - 0.6 + H / 2) / P), 0, NY - 1), j1 = clamp(Math.floor((r.y1 + 0.6 + H / 2) / P), 0, NY - 1);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) buckets[i * NY + j].push(r);
    }
  }
  rebuild();
  const solidAt = (x, y, pad = 0) => bucketOf(x, y).some((r) => x > r.x0 - pad && x < r.x1 + pad && y > r.y0 - pad && y < r.y1 + pad);
  /** 두 점 사이가 벽에 안 막혔는지(굵기 pad) */
  function clearLine(ax, ay, bx, by, pad = 0) {
    const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 0.15));
    for (let k = 1; k < n; k++) { const f = k / n; if (solidAt(ax + (bx - ax) * f, ay + (by - ay) * f, pad)) return false; }
    return true;
  }
  function collide(p) {
    for (let it = 0; it < 2; it++) for (const r of bucketOf(p.x, p.y)) {
      if (p.x < r.x0 - p.r - 0.01 || p.x > r.x1 + p.r + 0.01 || p.y < r.y0 - p.r - 0.01 || p.y > r.y1 + p.r + 0.01) continue;
      const nx = clamp(p.x, r.x0, r.x1), ny = clamp(p.y, r.y0, r.y1);
      let dx = p.x - nx, dy = p.y - ny, d = Math.hypot(dx, dy);
      if (d >= p.r) continue;
      if (d < 1e-6) { const pushes = [[r.x0 - p.r - p.x, 0], [r.x1 + p.r - p.x, 0], [0, r.y0 - p.r - p.y], [0, r.y1 + p.r - p.y]]; pushes.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); p.x += pushes[0][0]; p.y += pushes[0][1]; continue; }
      const k = (p.r - d) / d; p.x += dx * k; p.y += dy * k;
      const vn = (p.vx * dx + p.vy * dy) / d; if (vn < 0) { p.vx -= vn * dx / d; p.vy -= vn * dy / d; }
    }
  }

  // 시작 자리: 탈출 팀 왼쪽 끝 가운데, 괴물 팀 오른쪽 끝 가운데
  const catStart = [0, Math.floor(NY / 2)], monStart = [NX - 1, Math.floor(NY / 2) - 1];
  // 물건 5개: 출발 칸에서 3걸음 넘게, 서로 3걸음 넘게, 출구·괴물 출발 칸은 피함
  const dCat = bfs(...catStart), items = [];
  const cand = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) cand.push([i, j]);
  for (let k = cand.length - 1; k > 0; k--) { const r = Math.floor(rng() * (k + 1)); [cand[k], cand[r]] = [cand[r], cand[k]]; }
  for (const [i, j] of cand) {
    if (items.length >= F.ITEMS) break;
    if (dCat[i][j] < 4 || (i === monStart[0] && j === monStart[1]) || exits.some((e) => e.i === i && e.j === j)) continue;
    if (items.some((it) => bfs(it.i, it.j)[i][j] < 3)) continue;
    items.push({ id: items.length, kind: ['cap', 'box', 'band', 'cap', 'box'][items.length], i, j, x: cx(i) + (rng() - 0.5) * 0.3, y: cy(j) + (rng() - 0.5) * 0.3, taken: false });
  }

  const [catTeam, monTeam] = teams;
  const mk = (kind, team, role) => ({ kind, team, role });
  const players = [mk(catTeam[0], 0, 'run'), mk(catTeam[1], 0, 'look'), mk(monTeam[0], 1, 'mon'), mk(monTeam[1], 1, 'mlook')];
  // 사람이 맡은 역할로 바꿈(같은 팀 안에서 자리 바꾸기)
  for (const [k, r] of Object.entries(roles)) {
    const p = players.find((q) => q.kind === k); if (!p || p.role === r) continue;
    const other = players.find((q) => q.team === p.team && q.role === r); if (other) { other.role = p.role; p.role = r; }
  }
  const S = {
    t: 0, over: false, winner: -1, why: '', events: [], dur,
    W, H, P, maze: M, rects, exits, items, open: false,
    cat: { x: cx(catStart[0]), y: cy(catStart[1]), vx: 0, vy: 0, r: F.CAT_R, face: yawOf(1, 0), have: 0, caught: 0, safeT: 0, running: false, stepT: 0, picks: 0 },
    mon: { x: cx(monStart[0]), y: cy(monStart[1]), vx: 0, vy: 0, r: F.MON_R, face: yawOf(-1, 0), pauseT: 0 },
    yaw: [yawOf(1, 0), yawOf(-1, 0)], light: true, players,
    noise: [],   // 괴물에게 들린 소리 {x, y, t, big}
    near: 0, glow: false, sees: false,
  };
  const ev = (o) => S.events.push(o);
  const playerOf = (team, role) => players.find((p) => p.team === team && p.role === role);

  function moveBody(b, inp, yaw, max, dt) {
    let sx = clamp(inp?.sx || 0, -1, 1), sy = clamp(inp?.sy || 0, -1, 1);
    const m = Math.min(1, Math.hypot(sx, sy)); if (m > 1e-3) { const k = m / Math.hypot(sx, sy); sx *= k; sy *= k; }
    const [fx, fy] = dirOf(yaw), rx = Math.cos(yaw), ry = Math.sin(yaw);
    const wx = rx * sx + fx * sy, wy = ry * sx + fy * sy;
    const sp = max(m), tvx = m > 0.05 ? wx / m * sp : 0, tvy = m > 0.05 ? wy / m * sp : 0;
    const a = Math.min(1, F.ACCEL * dt); b.vx += (tvx - b.vx) * a; b.vy += (tvy - b.vy) * a;
    b.x += b.vx * dt; b.y += b.vy * dt;
    collide(b);
    b.x = clamp(b.x, -W / 2 + b.r, W / 2 - b.r); b.y = clamp(b.y, -H / 2 - 0.6, H / 2 + 0.6);
    const v = Math.hypot(b.vx, b.vy);
    if (v > 0.15) b.face += wrapA(yawOf(b.vx, b.vy) - b.face) * Math.min(1, F.TURN * dt);
    return m;
  }

  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt; S.events.length = 0;
    const c = S.cat, mo = S.mon;
    // 시점: 돌리기(yawD = 돌린 만큼, yawTo = 그 방향으로), 가운데(center) = 움직이는 쪽이 보는 쪽으로
    for (const team of [0, 1]) {
      const lp = playerOf(team, team ? 'mlook' : 'look'), inp = inputs[lp.kind] || {}, body = team ? mo : c;
      let d = 0;
      if (inp.center) d = wrapA(body.face - S.yaw[team]);
      else if (inp.yawTo != null) d = wrapA(inp.yawTo - S.yaw[team]);
      else if (inp.yawD) d = inp.yawD;
      const lim = F.YAW_RATE * dt * (inp.center ? 3 : 1); S.yaw[team] = wrapA(S.yaw[team] + (inp.yawD && inp.yawTo == null && !inp.center ? d : clamp(d, -lim, lim)));
      if (!team && inp.light != null && inp.light !== S.light) { S.light = !!inp.light; ev({ type: 'light', on: S.light }); }
    }
    // 탈출 고양이
    const ci = inputs[playerOf(0, 'run').kind] || {};
    c.safeT = Math.max(0, c.safeT - dt);
    const m = moveBody(c, ci, S.yaw[0], (mm) => (mm >= F.RUN_AT ? F.RUN : F.SNEAK * Math.min(1, mm / 0.5)), dt);
    c.running = m >= F.RUN_AT && Math.hypot(c.vx, c.vy) > F.SNEAK + 0.15;
    c.stepT -= dt;
    if (c.running && c.stepT <= 0) { c.stepT = F.STEP_GAP; if (Math.hypot(mo.x - c.x, mo.y - c.y) <= F.STEP_R) { S.noise.push({ x: c.x, y: c.y, t: S.t, big: false }); ev({ type: 'step', x: c.x, y: c.y }); } }
    // 괴물
    const mi = inputs[playerOf(1, 'mon').kind] || {};
    mo.pauseT = Math.max(0, mo.pauseT - dt);
    moveBody(mo, mo.pauseT > 0 ? {} : mi, S.yaw[1], () => F.MON_SPEED, dt);
    // 물건 줍기
    for (const it of items) {
      if (it.taken || Math.hypot(it.x - c.x, it.y - c.y) > F.PICK_D) continue;
      it.taken = true; c.have++; c.picks++;
      ev({ type: 'pick', item: it.id, kind: it.kind, have: c.have });
      if (Math.hypot(mo.x - c.x, mo.y - c.y) <= F.PICK_R) S.noise.push({ x: c.x, y: c.y, t: S.t, big: true });
      if (!S.open && c.have >= F.NEED) { S.open = true; for (const e of exits) hW[e.i][e.line] = false; rebuild(); S.rects = rects; ev({ type: 'open' }); }
    }
    // 잡기
    const dm = Math.hypot(mo.x - c.x, mo.y - c.y);
    if (dm < F.CATCH_D && c.safeT <= 0 && mo.pauseT <= 0) {
      c.caught++; mo.pauseT = F.MON_PAUSE;
      let drop = null;
      if (c.have > 0) { const it = items.filter((q) => q.taken).at(-1); it.taken = false; const [ii, jj] = cellOf(c.x, c.y); it.i = ii; it.j = jj; it.x = cx(ii); it.y = cy(jj); c.have--; drop = it.id; }
      ev({ type: 'catch', n: c.caught, drop, x: c.x, y: c.y });
      if (c.caught >= F.CATCHES) { S.over = true; S.winner = 1; S.why = 'catch'; ev({ type: 'end', winner: 1, why: 'catch' }); return; }
      // 왼쪽 끝 줄에서 괴물과 가장 먼 칸으로
      const [mi0, mj0] = cellOf(mo.x, mo.y), dM = bfs(mi0, mj0); let best = catStart, bd = -1;
      for (let j = 0; j < NY; j++) for (let i = 0; i < 2; i++) if (dM[i][j] > bd) { bd = dM[i][j]; best = [i, j]; }
      c.x = cx(best[0]); c.y = cy(best[1]); c.vx = c.vy = 0; c.safeT = F.SAFE_T;
      if (c.have < F.NEED && S.open) { /* 한 번 열린 출구는 그대로 */ }
    }
    // 탈출
    if (S.open && c.have >= F.NEED) for (const e of exits) {
      const ey = e.side < 0 ? -H / 2 : H / 2;
      if (Math.abs(c.x - cx(e.i)) < P / 2 && (e.side < 0 ? c.y < ey - 0.05 : c.y > ey + 0.05)) { S.over = true; S.winner = 0; S.why = 'escape'; ev({ type: 'end', winner: 0, why: 'escape' }); return; }
    }
    // 단서·진동
    S.near = dm <= F.NEAR ? 1 - dm / F.NEAR : 0;
    S.glow = S.light && dm <= F.LIGHT_SEEN;
    S.sees = dm <= F.MON_SEE && clearLine(mo.x, mo.y, c.x, c.y);
    S.noise = S.noise.filter((n) => S.t - n.t < 1.6);
    if (S.t >= dur) { S.over = true; S.winner = 1; S.why = 'time'; ev({ type: 'end', winner: 1, why: 'time' }); }
  }

  function result() {
    const win = players.filter((p) => p.team === S.winner).map((p) => p.kind), lose = players.filter((p) => p.team !== S.winner).map((p) => p.kind);
    const role = Object.fromEntries(players.map((p) => [p.kind, p.role]));
    // MVP: 이긴 팀에서 움직이는 쪽(탈출 고양이 또는 괴물)
    const mvp = players.find((p) => p.team === S.winner && (p.role === 'run' || p.role === 'mon')).kind;
    return { winnerTeam: S.winner, why: S.why, win, lose, role, mvp, have: S.cat.have, picks: S.cat.picks, caught: S.cat.caught, time: S.t };
  }

  return { S, F, cx, cy, cellOf, nbrs, bfs, clearLine, solidAt, playerOf, step, result, get rects() { return rects; } };
}

// ───────────────────────── 컴퓨터 고양이 ─────────────────────────
export const FOG_BOT = { LAG: 0.25, LOOK_RATE: 4, MEM: 6, SNEAK_NEAR: 6, LIGHT_OFF_NEAR: 4, FLEE_D: 3.5, FLEE_GOAL: 0.6 };

/** 길을 따라 다음 목표 점: 칸 길(BFS) 위에서 보이는 가장 먼 칸 가운데 */
function pathPoint(G, body, ti, tj) {
  const [i, j] = G.cellOf(body.x, body.y), d = G.bfs(ti, tj);
  const path = [[i, j]];
  for (let k = 0; k < 40; k++) { const [a, b] = path.at(-1); if (a === ti && b === tj) break; const nb = G.nbrs(a, b).sort((p, q) => d[p[0]][p[1]] - d[q[0]][q[1]])[0]; if (!nb || d[nb[0]][nb[1]] >= d[a][b]) break; path.push(nb); }
  // 보이는 가장 먼 칸 가운데로. 다음 칸도 안 보이면(모퉁이 기둥에 걸림) 지금 칸 가운데로 먼저
  let pt = [G.cx(i), G.cy(j)];
  for (let k = Math.min(path.length - 1, 4); k >= 1; k--) { const q = [G.cx(path[k][0]), G.cy(path[k][1])]; if (G.clearLine(body.x, body.y, q[0], q[1], body.r + 0.04)) { pt = q; break; } }
  if (path.length === 1) pt = [G.cx(ti), G.cy(tj)];
  return { pt, steps: path.length - 1 };
}
/** 세계 방향 → 그 팀 시점 기준 조이스틱 */
function stickFor(yaw, wx, wy, mag) {
  const n = Math.hypot(wx, wy) || 1, [fx, fy] = dirOf(yaw), rx = Math.cos(yaw), ry = Math.sin(yaw);
  return { sx: ((wx * rx + wy * ry) / n) * mag, sy: ((wx * fx + wy * fy) / n) * mag };
}

/** mem: 같은 팀 두 고양이가 같이 쓰는 기억(팀마다 하나) */
export function fogBot(G, kind, mem, P = FOG_BOT) {
  const { S, F } = G, p = S.players.find((q) => q.kind === kind), c = S.cat, mo = S.mon;
  if (p.role === 'look' || p.role === 'mlook') {
    const team = p.team, want = mem.want, body = team ? mo : c;
    // 움직이는 짝이 가려는 쪽(컴퓨터 짝) 또는 실제로 가는 쪽(사람 짝)을 조금 늦게 따라 봄
    let tgt = null;
    if (want && S.t - want.t < 0.5) tgt = want.yaw;
    else if (Math.hypot(body.vx, body.vy) > 0.3) tgt = yawOf(body.vx, body.vy);
    const o = {};
    if (tgt != null) { mem.lookT = (mem.lookT ?? 0); o.yawD = clamp(wrapA(tgt - S.yaw[team]), -P.LOOK_RATE / 60, P.LOOK_RATE / 60); }
    if (team === 0) {
      const hide = mem.knowT != null && S.t - mem.knowT < 1 && Math.hypot(mem.mx - c.x, mem.my - c.y) < P.LIGHT_OFF_NEAR && !mem.flee;
      if (hide) mem.offT = S.t;
      o.light = !(hide || (mem.offT != null && S.t - mem.offT < 2));
    }
    return o;
  }
  if (p.role === 'run') {
    // 괴물을 아는가: 진동(4m) 또는 손전등에 보임
    const dm = Math.hypot(mo.x - c.x, mo.y - c.y);
    const lit = S.light ? F.LIGHT_ON : F.LIGHT_OFF;
    const inCone = Math.abs(wrapA(yawOf(mo.x - c.x, mo.y - c.y) - S.yaw[0])) < F.LIGHT_CONE || dm < F.LIGHT_OFF;
    if ((dm <= F.NEAR) || (dm <= lit && inCone && G.clearLine(c.x, c.y, mo.x, mo.y))) { mem.knowT = S.t; mem.mx = mo.x; mem.my = mo.y; }
    const known = mem.knowT != null && S.t - mem.knowT < 2.5;
    let tx, ty, mag = 1;
    mem.flee = false;
    // 목표: 다 모았으면 출구(괴물이 아는 자리에서 먼 쪽), 아니면 고른 물건(주울 때까지 그대로)
    let goal = null;
    if (S.open && c.have >= F.NEED) {
      const score = (e) => Math.hypot(G.cx(e.i) - c.x, G.cy(e.j) - c.y) - (known ? Math.hypot(G.cx(e.i) - mem.mx, G.cy(e.j) - mem.my) : 0);
      goal = S.exits.slice().sort((a, b) => score(a) - score(b))[0]; goal = { i: goal.i, j: goal.j, out: goal.side };
    } else {
      // 고른 물건은 주울 때까지 바꾸지 않음(칸 경계에서 두 물건 사이를 오락가락하지 않게)
      let it = S.items.find((q) => q.id === mem.goal && !q.taken);
      if (!it) { const [i, j] = G.cellOf(c.x, c.y), d = G.bfs(i, j); it = S.items.filter((q) => !q.taken).sort((a, b) => d[a.i][a.j] - d[b.i][b.j])[0]; mem.goal = it?.id; }
      goal = it || null;
    }
    const atExit = goal?.out && G.cellOf(c.x, c.y).join() === [goal.i, goal.j].join();   // 출구 칸이면 쫓겨도 그냥 나감
    if (known && !atExit && Math.hypot(mem.mx - c.x, mem.my - c.y) < P.FLEE_D && c.safeT <= 0) {
      // 달아나기: 괴물에서 멀어지면서 목표 쪽으로 가는 이웃 칸
      mem.flee = true;
      const [mi, mj] = G.cellOf(mem.mx, mem.my), dM = G.bfs(mi, mj), [i, j] = G.cellOf(c.x, c.y), dG = goal ? G.bfs(goal.i, goal.j) : null;
      const opts = [[i, j], ...G.nbrs(i, j)].map(([a, b]) => ({ a, b, v: dM[a][b] - (dG ? dG[a][b] * P.FLEE_GOAL : 0) + G.nbrs(a, b).length * 0.3 })).sort((x, y) => y.v - x.v);
      const best = opts[0]; [tx, ty] = [G.cx(best.a), G.cy(best.b)];
      if (best.a === i && best.b === j) { tx = c.x + (c.x - mem.mx); ty = c.y + (c.y - mem.my); }
    } else {
      if (!goal) { tx = c.x; ty = c.y; mag = 0; }
      else {
        const pp = pathPoint(G, c, goal.i, goal.j); [tx, ty] = pp.pt;
        if (pp.steps === 0) { if (goal.out) { tx = G.cx(goal.i); ty = c.y + goal.out * 2; } else if (goal.x != null) { tx = goal.x; ty = goal.y; } }
      }
      if (known && Math.hypot(mem.mx - c.x, mem.my - c.y) < P.SNEAK_NEAR) mag = 0.6;   // 괴물이 가까운 걸 알면 살금살금
    }
    mem.want = { yaw: yawOf(tx - c.x, ty - c.y), t: S.t };
    if (Math.hypot(tx - c.x, ty - c.y) < 0.05) return { sx: 0, sy: 0 };
    return stickFor(S.yaw[0], tx - c.x, ty - c.y, mag);
  }
  // 괴물: 단서(밤눈·손전등 빛·소리)로 쫓기, 없으면 물건·출구 둘레 돌기
  const dm = Math.hypot(mo.x - c.x, mo.y - c.y);
  if (S.sees) { mem.cx = c.x; mem.cy = c.y; mem.clueT = S.t; mem.exact = true; }
  else if (S.glow && (mem.glowT == null || S.t - mem.glowT > 0.5)) { mem.glowT = S.t; mem.cx = c.x + (mem.rng?.() ?? 0.5) - 0.5; mem.cy = c.y; mem.clueT = S.t; mem.exact = false; }
  for (const n of S.noise) if (n.t > (mem.noiseT ?? -1)) { mem.noiseT = n.t; mem.cx = n.x; mem.cy = n.y; mem.clueT = S.t; mem.exact = false; }
  let tx, ty;
  if (S.sees && G.clearLine(mo.x, mo.y, c.x, c.y, mo.r)) { tx = c.x; ty = c.y; }
  else if (mem.clueT != null && S.t - mem.clueT < P.MEM && Math.hypot(mem.cx - mo.x, mem.cy - mo.y) > 0.4) {
    const [gi, gj] = G.cellOf(mem.cx, mem.cy); [tx, ty] = pathPoint(G, mo, gi, gj).pt;
    if (G.cellOf(mo.x, mo.y).join() === [gi, gj].join()) { tx = mem.cx; ty = mem.cy; }
  } else {
    // 돌기: 남은 물건·(물건 2개 이상이면) 출구 중 하나를 골라 가고, 도착하면 다음
    if (!mem.patrol || Math.hypot(G.cx(mem.patrol[0]) - mo.x, G.cy(mem.patrol[1]) - mo.y) < 0.6) {
      const spots = S.items.filter((it) => !it.taken).map((it) => [it.i, it.j]);
      if (c.have >= F.NEED - 1) for (const e of S.exits) spots.push([e.i, e.j], [e.i, e.j]);
      if (!mem.r) mem.r = mulberry(7 + S.t * 1000);
      mem.patrol = spots.length ? spots[Math.floor(mem.r() * spots.length)] : G.cellOf(0, 0);
      mem.clueT = null;
    }
    [tx, ty] = pathPoint(G, mo, mem.patrol[0], mem.patrol[1]).pt;
  }
  mem.want = { yaw: yawOf(tx - mo.x, ty - mo.y), t: S.t };
  if (Math.hypot(tx - mo.x, ty - mo.y) < 0.05) return { sx: 0, sy: 0 };
  return stickFor(S.yaw[1], tx - mo.x, ty - mo.y, 1);
}
