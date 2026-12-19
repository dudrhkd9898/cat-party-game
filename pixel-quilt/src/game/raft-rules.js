// 개인전 미니게임 "바다 뗏목" 규칙 (2026-12-19 첫 판 → 같은 날 2판, 기획서 9장 '바다 뗏목으로 바꿈' — 동굴 물웅덩이를 바다로 옮김)
// 화면과 따로. 좌표는 뗏목 한가운데 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽). 뗏목 = 판자 15장 × 칸 11줄(한 칸 0.2m), 칸마다 있음/없음
// - 최대 60초, 한 마리만 남으면 바로 끝. 발밑이 바다(칸이 없거나 뗏목 밖)면 빠짐(점프 중에는 안 빠짐)
// - 가운데 5×3칸(CORE)은 절대 안 부서짐. 가운데와 이어지지 않게 된 칸은 떨어져 떠내려감
// - 상어(2판): 약 9초 → 4.5초마다 무작위 쪽의 무작위 줄 하나를 골라(앞·뒤 = 판자 한 장의 끝, 왼쪽·오른쪽 = 가로 한 줄의 끝)
//         바깥 칸부터 안쪽으로 3~6칸을 0.45초 간격으로 하나씩 씹어 먹음. 2초 전부터 씹힐 칸이 빨갛게 깜빡임
// - 큰 물고기(2판): 바다에서 튀어 올라 1초 전부터 그림자 → 맞으면 튕겨 나감. 뗏목에 떨어지면 1.3초 펄떡이다 그 칸이 부서지며 바다로
// - 멸치: 작고 자주, 0.55초 전 작은 그림자 → 맞으면 화들짝 펄쩍(살짝 밀림)
// - 파도: 아직 아무도 안 빠졌을 때만, 약 14초마다 한쪽에서 밀려옴(점프로 넘음). 첫 물귀신이 생기면 멈춤
// - 큰 너울: 30초에(1.5초 예고) 2초 동안 뗏목이 한쪽으로 기울어 모두 그쪽으로 미끄러짐
// - 떠다니는 판자(2판): 큰 너울이 지나가면 뗏목 네 둘레에 작은 판자가 하나씩 떠오름(점프로 건너감). 밟으면 5초 뒤 가라앉음, 4초 뒤 다시 떠오름
// - 물귀신: 빠진 고양이는 뗏목 둘레 바다를 헤엄치다 냥!으로 폴짝 → 그 자리에서 파문이 뗏목 쪽으로 퍼져 고양이를 밀어냄(4초에 한 번)
// - 냥! 버튼(뗏목 위): 앞에 있는 고양이를 약하게 밀침(1초에 한 번). 고양이끼리 부딪히면 살짝 튕겨 나감
// 등수: 먼저 빠질수록 뒤. 끝까지 버틴 고양이끼리는 덜 맞은 쪽이 앞(같으면 무작위)
import { makeRng } from './board-rules.js';

export const RAFT = {
  DUR: 60, R: 0.12, SPEED: 1.15, ACCEL: 9, FRICTION: 5,
  JUMP_T: 0.55, JUMP_H: 0.26,
  PUSH_CD: 1.0, PUSH_RANGE: 0.42, PUSH_V: 1.8,
  BUMP_V: 0.9, BUMP_MIN: 1.0,                                   // 부딪혀 튕김: 서로 다가오는 속도가 이보다 빠르면
  COLS: 15, ROWS: 11, CELL: 0.2,
  CORE_C0: 5, CORE_C1: 9, CORE_R0: 4, CORE_R1: 6,             // 가운데 안 부서지는 칸
  BITE_FIRST: 8, BITE_EVERY0: 8.8, BITE_EVERY1: 4.4, BITE_WARN: 2.0, CHEW_GAP: 0.45,
  BIG_WARN: 1.0, BIG_R: 0.24, BIG_V: 2.2, BIG_STUN: 0.55, BIG_FLOP: 1.3, BIG_EVERY0: 4.0, BIG_EVERY1: 2.6,
  SMALL_WARN: 0.55, SMALL_R: 0.1, SMALL_V: 1.1, SMALL_STUN: 0.35,
  WAVE_FIRST: 12, WAVE_EVERY: 14, WAVE_WARN: 1.6, WAVE_SPEED: 1.5, WAVE_BAND: 0.32, WAVE_V: 2.0,
  SWELL_T: 30, SWELL_WARN: 1.5, SWELL_DUR: 2.0, SWELL_A: 2.4,
  FLOAT_L: 0.38, FLOAT_T: 0.2, FLOAT_STAND: 5, FLOAT_SINK: 0.6, FLOAT_RESPAWN: 4, FLOAT_SPEED: 0.07,
  FLOAT_GAP: { R: 0.24, L: 0.24, F: 0.26, B: 0.2 },               // 뗏목 가장자리와 판자 사이 물(뛰어서 건넘)
  GHOST_SPEED: 1.3, GHOST_CD: 4, GHOST_NEAR: 0.16, GHOST_SIDE: 0.85, GHOST_FRONT: 0.5, GHOST_BACK: 0.4,   // 물귀신이 헤엄치는 폭(옆·앞·뒤): 뒤쪽은 멀리 섬이 보이는 자리라 좁게
  RIP_SPEED: 1.5, RIP_BAND: 0.3, RIP_V: 2.0, RIP_MAX: 4.0,
  SINK_T: 0.9,
};
const SIDES = ['R', 'B', 'L', 'F'];

export function createRaft(kinds, { seed = Date.now(), dur = RAFT.DUR } = {}) {
  const rng = makeRng(seed);
  const { COLS, ROWS, CELL } = RAFT;
  const X0 = -COLS * CELL / 2, Y0 = -ROWS * CELL / 2;
  // ---- 칸 ----
  const cells = new Uint8Array(COLS * ROWS).fill(1);
  const has = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS && cells[c * ROWS + r] === 1;
  const isCore = (c, r) => c >= RAFT.CORE_C0 && c <= RAFT.CORE_C1 && r >= RAFT.CORE_R0 && r <= RAFT.CORE_R1;
  const cellOf = (x, y) => [Math.floor((x - X0) / CELL), Math.floor((y - Y0) / CELL)];
  const cellXY = (c, r) => [X0 + (c + 0.5) * CELL, Y0 + (r + 0.5) * CELL];
  let bb = null;
  function recalc() {
    let c0 = COLS, c1 = -1, r0 = ROWS, r1 = -1;
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (cells[c * ROWS + r]) { c0 = Math.min(c0, c); c1 = Math.max(c1, c); r0 = Math.min(r0, r); r1 = Math.max(r1, r); }
    S.raft = { c0, c1, r0, r1 };
    bb = { x0: X0 + c0 * CELL, x1: X0 + (c1 + 1) * CELL, y0: Y0 + r0 * CELL, y1: Y0 + (r1 + 1) * CELL };
  }
  const box = () => bb;
  const onRaft = (x, y) => { const [c, r] = cellOf(x, y); return has(c, r); };
  /** 가장 가까운 물(빠진 칸·뗏목 밖)까지 거리(뗏목 위면 +, 물이면 -). 0.6m 넘게 떨어지면 ±0.7 */
  function edgeDist(x, y) {
    const [c, r] = cellOf(x, y), inside = has(c, r);
    let best = 0.7;
    for (let dc = -3; dc <= 3; dc++) for (let dr = -3; dr <= 3; dr++) {
      const cc = c + dc, rr = r + dr;
      if (has(cc, rr) === inside) continue;
      const ax = X0 + cc * CELL, ay = Y0 + rr * CELL;
      const dx = Math.max(ax - x, 0, x - ax - CELL), dy = Math.max(ay - y, 0, y - ay - CELL);
      best = Math.min(best, Math.hypot(dx, dy));
    }
    return inside ? best : -best;
  }
  const players = kinds.map((k, i) => {
    const a = (i / kinds.length) * Math.PI * 2 + 0.6;
    return { kind: k, x: Math.cos(a) * 0.55, y: Math.sin(a) * 0.38, vx: 0, vy: 0, kx: 0, ky: 0, face: -Math.PI / 2, z: 0, jumpT: -1, stun: 0, pushCD: 0, pushT: -1,
      hits: 0, out: false, sinkT: -1, startle: -1, hitT: -1, ghost: false, ghostCd: 0, hopT: -9, bumpT: -9 };
  });
  const S = { t: 0, dur, players, cells, raft: null, big: [], small: [], waves: [], ripples: [], events: [], outOrder: [], over: false,
    bite: null, bites: 0, chews: 0, nextBite: RAFT.BITE_FIRST, nextBig: 2.2, nextSmall: 1.2, nextWave: RAFT.WAVE_FIRST,
    swell: null, floats: [], sharkSide: 'R', X0, Y0, doomed: new Map() };
  recalc();
  const alive = () => players.filter((p) => !p.out && p.sinkT < 0);
  const level = () => Math.min(1, S.t / S.dur);
  const ev = (e) => S.events.push({ t: S.t, ...e });
  /** 뗏목 위 무작위 자리: 가장자리에서 margin 넘게 안쪽(못 찾으면 가운데) */
  function randomSpot(margin = 0.15) {
    for (let k = 0; k < 40; k++) {
      const c = Math.floor(rng() * COLS), r = Math.floor(rng() * ROWS);
      if (!has(c, r)) continue;
      const x = X0 + (c + rng()) * CELL, y = Y0 + (r + rng()) * CELL;
      if (edgeDist(x, y) >= Math.min(margin, 0.3) || k > 30) return [x, y];
    }
    return [(RAFT.CORE_C0 + RAFT.CORE_C1 + 1) / 2 * CELL + X0, (RAFT.CORE_R0 + RAFT.CORE_R1 + 1) / 2 * CELL + Y0];
  }
  /** 뗏목 네모(+margin) 안 무작위 자리 — 바다일 수도 있음 */
  function boxSpot(margin) {
    const b = bb;
    return [b.x0 - margin + rng() * (b.x1 - b.x0 + 2 * margin), b.y0 - margin + rng() * (b.y1 - b.y0 + 2 * margin)];
  }
  /** 칸 하나 없앰 → 가운데와 끊긴 칸도 떠내려 보냄 */
  function removeCell(c, r) {
    if (!has(c, r) || isCore(c, r)) return false;
    cells[c * ROWS + r] = 0; S.doomed.delete(c * ROWS + r);
    // 가운데에서 이어진 칸만 남김
    const seen = new Uint8Array(COLS * ROWS), st = [[RAFT.CORE_C0, RAFT.CORE_R0]];
    seen[RAFT.CORE_C0 * ROWS + RAFT.CORE_R0] = 1;
    while (st.length) {
      const [a, b] = st.pop();
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const cc = a + dc, rr = b + dr;
        if (has(cc, rr) && !seen[cc * ROWS + rr]) { seen[cc * ROWS + rr] = 1; st.push([cc, rr]); }
      }
    }
    const lost = [];
    for (let i = 0; i < cells.length; i++) if (cells[i] && !seen[i]) { cells[i] = 0; S.doomed.delete(i); lost.push([Math.floor(i / ROWS), i % ROWS]); }
    recalc();
    if (lost.length) ev({ type: 'drift', cells: lost });
    return true;
  }
  /** 상어가 노릴 줄: 무작위 쪽·무작위 줄의 바깥 칸부터 안쪽으로 n칸 */
  function pickLine(n) {
    const cands = [];
    for (const side of SIDES) {
      const across = side === 'R' || side === 'L';   // 가로 한 줄(r 고정)을 옆에서
      const lines = across ? ROWS : COLS;
      for (let k = 0; k < lines; k++) {
        const list = [];
        if (across) {
          const dir = side === 'R' ? -1 : 1; let c = side === 'R' ? COLS - 1 : 0;
          while (c >= 0 && c < COLS && !has(c, k)) c += dir;
          while (c >= 0 && c < COLS && has(c, k) && !isCore(c, k) && list.length < n) { list.push([c, k]); c += dir; }
        } else {
          const dir = side === 'B' ? -1 : 1; let r = side === 'B' ? ROWS - 1 : 0;
          while (r >= 0 && r < ROWS && !has(k, r)) r += dir;
          while (r >= 0 && r < ROWS && has(k, r) && !isCore(k, r) && list.length < n) { list.push([k, r]); r += dir; }
        }
        if (list.length) cands.push({ side, cells: list });
      }
    }
    return cands.length ? cands[Math.floor(rng() * cands.length)] : null;
  }
  /** 고양이를 밀어 줌(맞음·밀침·물결) */
  const knock = (p, nx, ny, v, stun) => { p.kx += nx * v; p.ky += ny * v; if (stun) p.stun = Math.max(p.stun, stun); };

  // ---- 떠다니는 판자 ----
  /** 판자 자리: 그 쪽 뗏목 가장자리 밖에서 가장자리를 따라 오감 */
  function floatPos(f) {
    const b = bb, g = RAFT.FLOAT_GAP[f.side], half = RAFT.FLOAT_T / 2;
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    if (f.side === 'R' || f.side === 'L') {
      const span = Math.max(0, (b.y1 - b.y0) / 2 - 0.3);
      return [f.side === 'R' ? b.x1 + g + half : b.x0 - g - half, cy + Math.sin(f.u) * span];
    }
    const span = Math.max(0, (b.x1 - b.x0) / 2 - 0.35);
    return [cx + Math.sin(f.u) * span, f.side === 'B' ? b.y1 + g + half : b.y0 - g - half];
  }
  const floatSize = (f) => (f.side === 'R' || f.side === 'L') ? [RAFT.FLOAT_T, RAFT.FLOAT_L] : [RAFT.FLOAT_L, RAFT.FLOAT_T];
  function floatAt(x, y) {
    for (const f of S.floats) {
      if (f.gone) continue;
      const [w, h] = floatSize(f);
      if (Math.abs(x - f.x) <= w / 2 && Math.abs(y - f.y) <= h / 2) return f;
    }
    return null;
  }
  const onFloor = (x, y) => onRaft(x, y) || !!floatAt(x, y);
  function spawnFloat(side, i) {
    const f = { i, side, u: rng() * Math.PI * 2, x: 0, y: 0, born: S.t, stepT: -1, sinkAt: Infinity, gone: false, goneT: -1 };
    [f.x, f.y] = floatPos(f);
    S.floats[i] = f; ev({ type: 'floatSpawn', i, side });
  }

  /** 한 걸음. inputs[kind] = {x, y (-1~1, y+ = 화면 위쪽), jump, push} (jump·push는 눌린 순간 true) */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    const L = level();
    // ---- 상어 ----
    if (!S.bite && S.t >= S.nextBite) {
      const every = RAFT.BITE_EVERY0 - (RAFT.BITE_EVERY0 - RAFT.BITE_EVERY1) * L;
      const n = 3 + Math.floor(rng() * 3) + (L > 0.5 ? 1 : 0);
      const line = pickLine(n);
      if (line) {
        S.bite = { side: line.side, cells: line.cells, k: 0, t0: S.t, at: S.t + RAFT.BITE_WARN };
        S.sharkSide = line.side;
        for (const [c, r] of line.cells) S.doomed.set(c * ROWS + r, 'shark');
        ev({ type: 'biteWarn', side: line.side, cells: line.cells });
      }
      S.nextBite = S.t + every;
    }
    if (S.bite && S.t >= S.bite.at + S.bite.k * RAFT.CHEW_GAP) {
      const B = S.bite, [c, r] = B.cells[B.k];
      if (has(c, r)) { const [x, y] = cellXY(c, r); removeCell(c, r); S.chews++; ev({ type: 'chew', side: B.side, c, r, x, y, last: B.k === B.cells.length - 1 }); }
      B.k++;
      if (B.k >= B.cells.length) { for (const [a, b] of B.cells) if (S.doomed.get(a * ROWS + b) === 'shark') S.doomed.delete(a * ROWS + b); S.bite = null; S.bites++; ev({ type: 'biteEnd' }); }
    }
    // ---- 물고기 ----
    if (S.t >= S.nextBig) {
      let x, y; const live = alive();
      if (live.length && rng() < 0.45) { const q = live[Math.floor(rng() * live.length)]; x = q.x + (rng() - 0.5) * 0.3; y = q.y + (rng() - 0.5) * 0.3; }
      else [x, y] = boxSpot(-0.05);
      const ang = rng() * Math.PI * 2, from = [x + Math.cos(ang) * 1.6, y + Math.sin(ang) * 1.6];
      S.big.push({ x, y, from, t0: S.t, hit: S.t + RAFT.BIG_WARN, done: false, cell: null, breakAt: Infinity });
      S.nextBig = S.t + (RAFT.BIG_EVERY0 - (RAFT.BIG_EVERY0 - RAFT.BIG_EVERY1) * L) * (0.75 + rng() * 0.5);
    }
    if (S.t >= S.nextSmall) {
      const [x, y] = boxSpot(0.15);
      const ang = rng() * Math.PI * 2;
      S.small.push({ x, y, from: [x + Math.cos(ang) * 0.9, y + Math.sin(ang) * 0.9], t0: S.t, hit: S.t + RAFT.SMALL_WARN, done: false });
      S.nextSmall = S.t + (0.8 - 0.4 * L) * (0.6 + rng() * 0.8);
    }
    // ---- 파도(아직 물귀신이 없을 때만) ----
    if (S.t >= S.nextWave) {
      if (!S.outOrder.length) {
        const b = bb, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        const [dx, dy] = dirs[Math.floor(rng() * 4)];
        const span = dx ? b.x1 - b.x0 : b.y1 - b.y0;
        const s0 = (dx ? (dx > 0 ? b.x0 : -b.x1) : (dy > 0 ? b.y0 : -b.y1)) - 0.4;
        S.waves.push({ dx, dy, t0: S.t, go: S.t + RAFT.WAVE_WARN, s0, span: span + 0.8, power: 1 + 0.6 * L });
        ev({ type: 'waveWarn', dx, dy });
      }
      S.nextWave = S.t + RAFT.WAVE_EVERY * (1 - 0.25 * L);
    }
    // ---- 큰 너울 ----
    if (!S.swell && S.t >= RAFT.SWELL_T - RAFT.SWELL_WARN) {
      const a = Math.floor(rng() * 4) * Math.PI / 2 + Math.PI / 4 * (rng() < 0.5 ? 0 : 1);
      S.swell = { dx: Math.cos(a), dy: Math.sin(a), warn: S.t, go: RAFT.SWELL_T, end: RAFT.SWELL_T + RAFT.SWELL_DUR };
      ev({ type: 'swellWarn', dx: S.swell.dx, dy: S.swell.dy });
    }
    const swelling = S.swell && S.t >= S.swell.go && S.t < S.swell.end;
    if (S.swell && !S.swell.started && S.t >= S.swell.go) { S.swell.started = true; ev({ type: 'swell' }); }
    // ---- 떠다니는 판자: 너울이 지나가면 네 둘레에 ----
    if (S.swell && S.t >= S.swell.end && !S.floatsOn) { S.floatsOn = true; SIDES.forEach((s, i) => spawnFloat(s, i)); }
    const fdelta = new Map();
    for (const f of S.floats) {
      if (!f) continue;
      if (f.gone) { if (S.t - f.goneT >= RAFT.FLOAT_RESPAWN) spawnFloat(f.side, f.i); continue; }
      const ox = f.x, oy = f.y;
      f.u += dt * RAFT.FLOAT_SPEED / 0.5;
      [f.x, f.y] = floatPos(f);
      fdelta.set(f, [f.x - ox, f.y - oy]);
      if (S.t >= f.sinkAt + RAFT.FLOAT_SINK) { f.gone = true; f.goneT = S.t; ev({ type: 'floatGone', i: f.i }); }
    }
    // ---- 고양이 움직임 ----
    for (const p of players) {
      const inp = inputs[p.kind] || {};
      if (p.ghost) { stepGhost(p, inp, dt); continue; }
      if (p.out) continue;
      if (p.sinkT >= 0) {
        p.sinkT += dt;
        if (p.sinkT >= RAFT.SINK_T) { p.out = true; toGhost(p); }
        continue;
      }
      p.stun = Math.max(0, p.stun - dt); p.pushCD = Math.max(0, p.pushCD - dt);
      const air = p.jumpT >= 0;
      // 떠다니는 판자 위면 판자를 따라 움직임
      if (!air && p.z < 0.02 && !onRaft(p.x, p.y)) {
        const f = floatAt(p.x, p.y), d = f && fdelta.get(f);
        if (d) { p.x += d[0]; p.y += d[1]; }
        if (f && f.stepT < 0) { f.stepT = S.t; f.sinkAt = S.t + RAFT.FLOAT_STAND; ev({ type: 'floatStep', i: f.i, who: p.kind }); }
        if (f && S.t >= f.sinkAt && !f.sinkEv) { f.sinkEv = true; ev({ type: 'floatSink', i: f.i }); }
      }
      let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
      if (p.stun > 0) { ix = 0; iy = 0; }
      const k = Math.min(1, RAFT.ACCEL * dt * (air ? 0.5 : 1));
      p.vx += (ix * RAFT.SPEED - p.vx) * k; p.vy += (iy * RAFT.SPEED - p.vy) * k;
      if (Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
      const f = Math.exp(-RAFT.FRICTION * dt * (air ? 0.3 : 1)); p.kx *= f; p.ky *= f;
      if (swelling && !air) { p.kx += S.swell.dx * RAFT.SWELL_A * dt; p.ky += S.swell.dy * RAFT.SWELL_A * dt; }
      p.x += (p.vx + p.kx) * dt; p.y += (p.vy + p.ky) * dt;
      if (inp.jump && !air && p.stun <= 0) { p.jumpT = 0; ev({ type: 'jump', who: p.kind }); }
      if (p.jumpT >= 0) { p.jumpT += dt; const q = p.jumpT / RAFT.JUMP_T; p.z = RAFT.JUMP_H * 4 * q * (1 - q); if (q >= 1) { p.jumpT = -1; p.z = 0; ev({ type: 'land', who: p.kind }); } }
      if (p.startle >= 0) { p.startle += dt; const q = p.startle / RAFT.SMALL_STUN; p.z = Math.max(p.z, 0.14 * 4 * q * (1 - q)); if (q >= 1) { p.startle = -1; if (p.jumpT < 0) p.z = 0; } }
      if (inp.push && p.pushCD <= 0 && p.stun <= 0) {
        p.pushCD = RAFT.PUSH_CD; p.pushT = S.t; ev({ type: 'push', who: p.kind });
        for (const q of players) {
          if (q === p || q.out || q.ghost || q.sinkT >= 0) continue;
          const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
          if (d > RAFT.PUSH_RANGE || d < 1e-6) continue;
          const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - p.face), Math.cos(Math.atan2(dy, dx) - p.face)));
          if (ang > 1.1) continue;
          knock(q, dx / d, dy / d, RAFT.PUSH_V, 0.25); q.hitT = S.t;
          ev({ type: 'pushHit', who: p.kind, target: q.kind, x: q.x, y: q.y });
        }
      }
    }
    // 고양이끼리: 겹치지 않게 + 빠르게 부딪히면 살짝 튕겨 나감
    for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
      const a = players[i], c = players[j];
      if (a.out || c.out || a.ghost || c.ghost || a.sinkT >= 0 || c.sinkT >= 0 || Math.abs(a.z - c.z) > 0.15) continue;
      const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy), m = RAFT.R * 2;
      if (d < m && d > 1e-6) {
        const nx = dx / d, ny = dy / d, o = (m - d) / 2;
        a.x -= nx * o; a.y -= ny * o; c.x += nx * o; c.y += ny * o;
        const close = ((a.vx + a.kx) - (c.vx + c.kx)) * nx + ((a.vy + a.ky) - (c.vy + c.ky)) * ny;
        if (close > RAFT.BUMP_MIN && S.t - Math.max(a.bumpT, c.bumpT) > 0.35) {
          a.bumpT = c.bumpT = S.t;
          const v = RAFT.BUMP_V * Math.min(1.6, close / 1.1);
          knock(a, -nx, -ny, v, 0.12); knock(c, nx, ny, v, 0.12);
          ev({ type: 'bump', a: a.kind, b: c.kind, x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 });
        }
      }
    }
    // ---- 큰 물고기 ----
    for (const s of S.big) {
      if (!s.done && S.t >= s.hit) {
        s.done = true;
        for (const p of players) {
          if (p.out || p.ghost || p.sinkT >= 0) continue;
          const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
          if (d < RAFT.BIG_R + RAFT.R) {
            const n = d > 1e-4 ? [dx / d, dy / d] : [Math.cos(p.face), Math.sin(p.face)];
            knock(p, n[0], n[1], RAFT.BIG_V, RAFT.BIG_STUN); p.stun = RAFT.BIG_STUN; p.hits++; p.hitT = S.t;
            ev({ type: 'bigHit', who: p.kind });
          }
        }
        const [c, r] = cellOf(s.x, s.y), on = has(c, r);
        if (on && !isCore(c, r)) { s.cell = [c, r]; s.breakAt = S.t + RAFT.BIG_FLOP; S.doomed.set(c * ROWS + r, 'fish'); }
        ev({ type: 'big', x: s.x, y: s.y, onRaft: on, breaks: !!s.cell });
      }
      if (s.cell && !s.broke && S.t >= s.breakAt) {
        s.broke = true;
        const [c, r] = s.cell;
        if (removeCell(c, r)) { const [x, y] = cellXY(c, r); ev({ type: 'fishBreak', c, r, x, y }); }
      }
    }
    // ---- 멸치 ----
    for (const s of S.small) {
      if (s.done || S.t < s.hit) continue;
      s.done = true;
      for (const p of players) {
        if (p.out || p.ghost || p.sinkT >= 0) continue;
        const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
        if (d < RAFT.SMALL_R + RAFT.R) {
          const a = d > 1e-4 ? Math.atan2(dy, dx) : rng() * Math.PI * 2;
          knock(p, Math.cos(a), Math.sin(a), RAFT.SMALL_V, RAFT.SMALL_STUN); p.startle = 0; p.hits++; p.hitT = S.t;
          ev({ type: 'smallHit', who: p.kind });
        }
      }
      ev({ type: 'small', x: s.x, y: s.y, onRaft: onFloor(s.x, s.y) });
    }
    // ---- 파도 ----
    for (const w of S.waves) {
      if (S.t < w.go || w.done) continue;
      const s = w.s0 + (S.t - w.go) * RAFT.WAVE_SPEED;
      if (s > w.s0 + w.span) { w.done = true; continue; }
      w.s = s;
      for (const p of players) {
        if (p.out || p.ghost || p.sinkT >= 0 || p.z > 0.06) continue;
        const ps = w.dx ? p.x * w.dx : p.y * w.dy;
        if (ps > s - RAFT.WAVE_BAND && ps < s) {
          const v = RAFT.WAVE_V * w.power;
          if ((p.kx * w.dx + p.ky * w.dy) < v * 0.8) { p.kx += w.dx * v * 0.35; p.ky += w.dy * v * 0.35; }
          p.stun = Math.max(p.stun, 0.15);
          if (!p.wetT || S.t - p.wetT > 0.6) { p.wetT = S.t; p.hits += 0.5; ev({ type: 'waveHit', who: p.kind }); }
        }
      }
    }
    // ---- 물귀신 파문 ----
    for (const r of S.ripples) {
      if (r.done) continue;
      r.r = (S.t - r.t0) * RAFT.RIP_SPEED;
      if (r.r > RAFT.RIP_MAX) { r.done = true; continue; }
      for (const p of players) {
        if (p.out || p.ghost || p.sinkT >= 0 || p.z > 0.06 || r.hitBy.has(p.kind)) continue;
        const dx = p.x - r.x, dy = p.y - r.y, d = Math.hypot(dx, dy);
        if (d > r.r - RAFT.RIP_BAND && d < r.r) {
          r.hitBy.add(p.kind);
          const v = RAFT.RIP_V * (1 - 0.35 * r.r / RAFT.RIP_MAX);
          knock(p, dx / d, dy / d, v * 0.6, 0.15); p.hits += 0.5; p.wetT = S.t;
          ev({ type: 'ripHit', who: p.kind, by: r.by });
        }
      }
    }
    // ---- 빠짐 ----
    for (const p of players) {
      if (p.out || p.ghost || p.sinkT >= 0 || p.z > 0.02) continue;
      if (!onFloor(p.x, p.y)) { p.sinkT = 0; S.outOrder.push(p.kind); ev({ type: 'splash', who: p.kind, x: p.x, y: p.y }); }
    }
    if (S.t >= S.dur || alive().length <= (players.length > 1 ? 1 : 0)) { S.over = true; ev({ type: 'over' }); }
  }
  /** 빠진 고양이 → 물귀신: 빠진 자리에서 뗏목 바깥으로 조금 떨어진 바다에 */
  function toGhost(p) {
    p.ghost = true; p.ghostCd = 1.5; p.vx = p.vy = p.kx = p.ky = 0; p.z = 0;
    keepInWater(p);
    ev({ type: 'ghost', who: p.kind, x: p.x, y: p.y });
  }
  /** 물귀신은 뗏목 둘레 바다에서만: 뗏목에서 GHOST_NEAR 밖, 옆 GHOST_SIDE·앞 GHOST_FRONT·뒤 GHOST_BACK 안 */
  function keepInWater(p) {
    const b = bb, n = RAFT.GHOST_NEAR;
    p.x = Math.max(b.x0 - RAFT.GHOST_SIDE, Math.min(b.x1 + RAFT.GHOST_SIDE, p.x));
    p.y = Math.max(b.y0 - RAFT.GHOST_FRONT, Math.min(b.y1 + RAFT.GHOST_BACK, p.y));
    const e = [[p.x - (b.x0 - n), -1, 0], [(b.x1 + n) - p.x, 1, 0], [p.y - (b.y0 - n), 0, -1], [(b.y1 + n) - p.y, 0, 1]];
    if (e.every((q) => q[0] > 0)) { const m = e.sort((u, v) => u[0] - v[0])[0]; p.x += m[1] * m[0]; p.y += m[2] * m[0]; }
  }
  function stepGhost(p, inp, dt) {
    p.ghostCd = Math.max(0, p.ghostCd - dt);
    let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
    const k = Math.min(1, 6 * dt);
    p.vx += (ix * RAFT.GHOST_SPEED - p.vx) * k; p.vy += (iy * RAFT.GHOST_SPEED - p.vy) * k;
    if (m > 0.2) p.face = Math.atan2(iy, ix);
    p.x += p.vx * dt; p.y += p.vy * dt;
    keepInWater(p);
    if ((inp.push || inp.jump) && p.ghostCd <= 0) {
      p.ghostCd = RAFT.GHOST_CD; p.hopT = S.t;
      S.ripples.push({ x: p.x, y: p.y, t0: S.t, r: 0, by: p.kind, hitBy: new Set() });
      ev({ type: 'hop', who: p.kind, x: p.x, y: p.y });
    }
  }
  function ranking() {
    const live = players.filter((p) => !p.out && p.sinkT < 0 && !p.ghost).sort((a, b) => a.hits - b.hits || rng() - 0.5).map((p) => p.kind);
    return [...live, ...S.outOrder.slice().reverse()];
  }
  return { S, step, ranking, onRaft, onFloor, floatAt, edgeDist, box, rng, randomSpot, has, isCore, cellXY, cellOf };
}

/** 컴퓨터 고양이: 그림자·씹힐 칸·부서질 칸·바다를 피하고, 파도·파문이 오면 점프, 너울은 거슬러 걷고, 가끔 밀침. 물귀신이면 파문으로 괴롭힘 */
export function raftBot(G, kind, mem) {
  const S = G.S, p = S.players.find((q) => q.kind === kind);
  if (!p) return {};
  mem.skill ??= 0.6 + G.rng() * 0.3;
  if (p.ghost) return ghostBot(G, p, mem);
  if (p.out || p.sinkT >= 0) return {};
  const b = G.box(), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  // 떠다니는 판자에 올라와 있으면 뗏목 가운데로 뛰어 돌아감
  if (!G.onRaft(p.x, p.y) && p.z < 0.02) {
    const dx = cx - p.x, dy = cy - p.y, d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d, jump: p.jumpT < 0 && G.rng() < 0.2 };
  }
  mem.tNext ||= 0;
  if (!mem.wander || S.t > mem.tNext || Math.hypot(mem.wander[0] - p.x, mem.wander[1] - p.y) < 0.15 || !G.onRaft(...mem.wander) || G.edgeDist(...mem.wander) < 0.3) {
    mem.wander = G.randomSpot(0.4); mem.tNext = S.t + 2 + G.rng() * 3;
  }
  let gx = mem.wander[0] - p.x, gy = mem.wander[1] - p.y;
  const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
  let ax = gx * 0.6, ay = gy * 0.6;
  const away = (x, y, r, w) => { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d < r) { const k = w * (1 - d / r) / Math.max(d, 0.05); ax += dx * k; ay += dy * k; } };
  for (const s of S.big) if (!s.done && S.t > s.t0 + 0.15 * (1.2 - mem.skill)) away(s.x, s.y, RAFT.BIG_R + 0.35, 4);
  for (const s of S.small) if (!s.done) away(s.x, s.y, RAFT.SMALL_R + 0.2, 1.2 * mem.skill);
  for (const q of S.players) if (q !== p && !q.out && !q.ghost) away(q.x, q.y, 0.35, 0.6);
  // 씹히거나 부서질 칸에서 멀리
  for (const key of S.doomed.keys()) { const [x, y] = G.cellXY(Math.floor(key / RAFT.ROWS), key % RAFT.ROWS); away(x, y, 0.36, 3 * mem.skill + 0.8); }
  // 물(가장자리·구멍)에 가까우면 물에서 먼 쪽으로
  const ed = G.edgeDist(p.x, p.y);
  if (ed < 0.35) {
    const e = 0.06, gxx = G.edgeDist(p.x + e, p.y) - G.edgeDist(p.x - e, p.y), gyy = G.edgeDist(p.x, p.y + e) - G.edgeDist(p.x, p.y - e), gm = Math.hypot(gxx, gyy);
    const k = (0.35 - ed) * 7;
    if (gm > 1e-4) { ax += gxx / gm * k; ay += gyy / gm * k; } else { ax += (cx - p.x) * k; ay += (cy - p.y) * k; }
  }
  // 너울: 미끄러지는 반대로
  if (S.swell && S.t >= S.swell.warn + 0.3 && S.t < S.swell.end) { ax -= S.swell.dx * 2.2 * mem.skill; ay -= S.swell.dy * 2.2 * mem.skill; }
  // 0.35초 뒤 자리가 바다면 거슬러 걸음
  const fx = p.x + (p.vx + p.kx) * 0.35, fy = p.y + (p.vy + p.ky) * 0.35;
  if (!G.onRaft(fx, fy)) { ax -= (p.vx + p.kx) * 3 + (p.x - cx) * 0.5; ay -= (p.vy + p.ky) * 3 + (p.y - cy) * 0.5; }
  const m = Math.hypot(ax, ay) || 1;
  const out = { x: ax / m, y: ay / m };
  for (const w of S.waves) {
    if (w.done || S.t < w.go || w.s === undefined) continue;
    const ps = w.dx ? p.x * w.dx : p.y * w.dy, gap = w.s - ps;
    if (gap > -0.35 && gap < 0.02 && G.rng() < mem.skill * 0.5) out.jump = true;
  }
  for (const r of S.ripples) {
    if (r.done) continue;
    const gap = r.r - Math.hypot(p.x - r.x, p.y - r.y);
    if (gap > -0.35 && gap < 0.02 && G.rng() < mem.skill * 0.45) out.jump = true;
  }
  for (const q of S.players) {
    if (q === p || q.out || q.ghost || q.sinkT >= 0) continue;
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
    if (d < RAFT.PUSH_RANGE * 0.9 && G.edgeDist(q.x, q.y) < 0.45 && G.rng() < 0.006) { out.x = dx / d; out.y = dy / d; out.push = true; }
  }
  return out;
}

/** 물귀신 컴퓨터: 가장자리에 가까운 고양이의 맞은편 바다로 가서 폴짝(파문이 뗏목을 가로질러 그 고양이를 밖으로 밀게) */
function ghostBot(G, p, mem) {
  const S = G.S, b = G.box(), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const live = S.players.filter((q) => !q.out && !q.ghost && q.sinkT < 0);
  if (!live.length) return {};
  if (!mem.target || !live.includes(mem.target) || S.t > (mem.tTarget || 0)) {
    mem.target = live.slice().sort((a, c) => G.edgeDist(a.x, a.y) - G.edgeDist(c.x, c.y))[G.rng() < 0.7 ? 0 : Math.floor(G.rng() * live.length)];
    mem.tTarget = S.t + 3 + G.rng() * 2;
  }
  const q = mem.target;
  let dx = q.x - cx, dy = q.y - cy; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
  const hx = (b.x1 - b.x0) / 2 + 0.35, hy = (b.y1 - b.y0) / 2 + 0.35;
  const sc = 1 / Math.max(Math.abs(dx) / hx, Math.abs(dy) / hy);
  const tx = cx - dx * sc, ty = cy - dy * sc;               // 맞은편 바다
  let ax = tx - p.x, ay = ty - p.y; const l = Math.hypot(ax, ay);
  const out = l > 0.08 ? { x: ax / l, y: ay / l } : { x: 0, y: 0 };
  if (p.ghostCd <= 0 && l < 0.3 && G.rng() < 0.08 * mem.skill) out.push = true;
  return out;
}
