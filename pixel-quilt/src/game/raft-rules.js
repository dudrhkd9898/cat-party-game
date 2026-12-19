// 개인전 미니게임 "바다 뗏목" 규칙 (2026-12-19 첫 판, 기획서 9장 '바다 뗏목으로 바꿈' — 동굴 물웅덩이를 바다로 옮김)
// 화면과 따로. 좌표는 뗏목 한가운데 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽). 뗏목 = 판자 15장 × 칸 11줄(한 칸 0.2m)
// - 최대 60초, 한 마리만 남으면 바로 끝. 뗏목 밖 바다에 빠지면 탈락(점프 중에는 안 빠짐)
// - 상어: 약 4~5초마다 네 둘레를 돌아가며(오른쪽 → 뒤 → 왼쪽 → 앞) 바깥 줄 하나를 갉아먹음. 2초 전부터 그 줄이 흔들려 예고
//         (왼쪽·오른쪽은 판자 한 장이 통째로 떨어져 나가고, 앞·뒤는 판자 끝이 한 칸씩 잘림)
// - 큰 물고기: 바다에서 높이 튀어 올라 1초 전부터 그림자 → 맞으면 튕겨 나감
// - 멸치: 작고 자주, 0.55초 전 작은 그림자 → 맞으면 화들짝 펄쩍(살짝 밀림)
// - 파도: 아직 아무도 안 빠졌을 때만, 약 14초마다 한쪽에서 밀려옴(점프로 넘음). 첫 물귀신이 생기면 멈춤
// - 큰 너울: 30초에(1.5초 예고) 2초 동안 뗏목이 한쪽으로 기울어 모두 그쪽으로 미끄러짐
// - 물귀신: 빠진 고양이는 뗏목 둘레 바다를 헤엄치다 냥!으로 폴짝 → 그 자리에서 파문이 뗏목 쪽으로 퍼져 고양이를 밀어냄(4초에 한 번)
// - 냥! 버튼(뗏목 위): 앞에 있는 고양이를 약하게 밀침(1초에 한 번). 고양이끼리 부딪히면 살짝 튕겨 나감
// 등수: 먼저 빠질수록 뒤. 끝까지 버틴 고양이끼리는 덜 맞은 쪽이 앞(같으면 무작위)
import { makeRng } from './board-rules.js';

export const RAFT = {
  DUR: 60, R: 0.12, SPEED: 1.15, ACCEL: 9, FRICTION: 5,
  JUMP_T: 0.55, JUMP_H: 0.26,
  PUSH_CD: 1.0, PUSH_RANGE: 0.42, PUSH_V: 1.8,
  BUMP_V: 0.9, BUMP_MIN: 1.0,                                   // 부딪혀 튕김: 서로 다가오는 속도가 이보다 빠르면
  COLS: 15, ROWS: 11, CELL: 0.2, MIN_COLS: 4, MIN_ROWS: 3,
  BITE_FIRST: 7, BITE_EVERY0: 4.4, BITE_EVERY1: 2.2, BITE_WARN: 2.0,
  BIG_WARN: 1.0, BIG_R: 0.24, BIG_V: 2.2, BIG_STUN: 0.55,
  SMALL_WARN: 0.55, SMALL_R: 0.1, SMALL_V: 1.1, SMALL_STUN: 0.35,
  WAVE_FIRST: 12, WAVE_EVERY: 14, WAVE_WARN: 1.6, WAVE_SPEED: 1.5, WAVE_BAND: 0.32, WAVE_V: 2.0,
  SWELL_T: 30, SWELL_WARN: 1.5, SWELL_DUR: 2.0, SWELL_A: 2.4,
  GHOST_SPEED: 1.3, GHOST_CD: 4, GHOST_NEAR: 0.16, GHOST_SIDE: 0.85, GHOST_FRONT: 0.5, GHOST_BACK: 0.4,   // 물귀신이 헤엄치는 폭(옆·앞·뒤): 뒤쪽은 멀리 섬이 보이는 자리라 좁게
  RIP_SPEED: 1.5, RIP_BAND: 0.3, RIP_V: 2.0, RIP_MAX: 4.0,
  SINK_T: 0.9,
};
const SIDES = ['R', 'B', 'L', 'F'];
const SIDE_DIR = { R: [1, 0], L: [-1, 0], B: [0, 1], F: [0, -1] };

export function createRaft(kinds, { seed = Date.now(), dur = RAFT.DUR } = {}) {
  const rng = makeRng(seed);
  const X0 = -RAFT.COLS * RAFT.CELL / 2, Y0 = -RAFT.ROWS * RAFT.CELL / 2;
  // 남은 뗏목 = 판자 c0..c1, 칸 줄 r0..r1 (끝 포함)
  const raft = { c0: 0, c1: RAFT.COLS - 1, r0: 0, r1: RAFT.ROWS - 1 };
  const box = () => ({ x0: X0 + raft.c0 * RAFT.CELL, x1: X0 + (raft.c1 + 1) * RAFT.CELL, y0: Y0 + raft.r0 * RAFT.CELL, y1: Y0 + (raft.r1 + 1) * RAFT.CELL });
  const onRaft = (x, y) => { const b = box(); return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1; };
  /** 뗏목 가장자리까지 거리(안이면 +, 밖이면 -) */
  const edgeDist = (x, y) => { const b = box(); return Math.min(x - b.x0, b.x1 - x, y - b.y0, b.y1 - y); };
  const players = kinds.map((k, i) => {
    const a = (i / kinds.length) * Math.PI * 2 + 0.6;
    return { kind: k, x: Math.cos(a) * 0.55, y: Math.sin(a) * 0.38, vx: 0, vy: 0, kx: 0, ky: 0, face: -Math.PI / 2, z: 0, jumpT: -1, stun: 0, pushCD: 0, pushT: -1,
      hits: 0, out: false, sinkT: -1, startle: -1, hitT: -1, ghost: false, ghostCd: 0, hopT: -9, bumpT: -9 };
  });
  let side0 = Math.floor(rng() * 4);
  const S = { t: 0, dur, players, raft, big: [], small: [], waves: [], ripples: [], events: [], outOrder: [], over: false,
    bite: null, bites: 0, nextBite: RAFT.BITE_FIRST, nextBig: 2.2, nextSmall: 1.2, nextWave: RAFT.WAVE_FIRST,
    swell: null, sharkSide: SIDES[side0], X0, Y0 };
  const alive = () => players.filter((p) => !p.out && p.sinkT < 0);
  const level = () => Math.min(1, S.t / S.dur);
  const ev = (e) => S.events.push({ t: S.t, ...e });
  function randomSpot(margin = 0.15) {
    const b = box();
    return [b.x0 + margin + rng() * Math.max(0.01, b.x1 - b.x0 - 2 * margin), b.y0 + margin + rng() * Math.max(0.01, b.y1 - b.y0 - 2 * margin)];
  }
  /** 다음에 갉아먹을 쪽: 돌아가며, 더 줄일 수 없는 쪽은 건너뜀 */
  function nextSide() {
    for (let k = 0; k < 4; k++) {
      const s = SIDES[(side0 + k) % 4];
      const cols = raft.c1 - raft.c0 + 1, rows = raft.r1 - raft.r0 + 1;
      if ((s === 'R' || s === 'L') ? cols > RAFT.MIN_COLS : rows > RAFT.MIN_ROWS) { side0 = (side0 + k + 1) % 4; return s; }
    }
    return null;
  }
  /** 고양이를 밀어 줌(맞음·밀침·물결) */
  const knock = (p, nx, ny, v, stun) => { p.kx += nx * v; p.ky += ny * v; if (stun) p.stun = Math.max(p.stun, stun); };

  /** 한 걸음. inputs[kind] = {x, y (-1~1, y+ = 화면 위쪽), jump, push} (jump·push는 눌린 순간 true) */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    const L = level(), b = box();
    // ---- 상어 ----
    if (!S.bite && S.t >= S.nextBite) {
      const s = nextSide();
      const every = RAFT.BITE_EVERY0 - (RAFT.BITE_EVERY0 - RAFT.BITE_EVERY1) * L;
      if (s) { S.bite = { side: s, t0: S.t, at: S.t + Math.min(RAFT.BITE_WARN, every * 0.75) }; S.sharkSide = s; ev({ type: 'biteWarn', side: s }); }
      S.nextBite = S.t + every;   // 예고 시작부터 다음 예고 시작까지
    }
    if (S.bite && S.t >= S.bite.at) {
      const s = S.bite.side, old = { ...raft };
      if (s === 'R') raft.c1--; else if (s === 'L') raft.c0++; else if (s === 'B') raft.r1--; else raft.r0++;
      S.bites++;
      ev({ type: 'bite', side: s, col: s === 'R' ? old.c1 : s === 'L' ? old.c0 : -1, row: s === 'B' ? old.r1 : s === 'F' ? old.r0 : -1, raft: { ...raft } });
      S.bite = null;
    }
    // ---- 물고기 ----
    if (S.t >= S.nextBig) {
      let x, y; const live = alive();
      if (live.length && rng() < 0.45) { const q = live[Math.floor(rng() * live.length)]; x = q.x + (rng() - 0.5) * 0.3; y = q.y + (rng() - 0.5) * 0.3; }
      else [x, y] = randomSpot(0.05);
      // 튀어 오르는 자리: 뗏목 밖 바다(가장 가까운 쪽)
      const ang = rng() * Math.PI * 2, from = [x + Math.cos(ang) * 1.6, y + Math.sin(ang) * 1.6];
      S.big.push({ x, y, from, t0: S.t, hit: S.t + RAFT.BIG_WARN, done: false });
      S.nextBig = S.t + (2.8 - 1.7 * L) * (0.75 + rng() * 0.5);
    }
    if (S.t >= S.nextSmall) {
      const [x, y] = randomSpot(-0.15);
      const ang = rng() * Math.PI * 2;
      S.small.push({ x, y, from: [x + Math.cos(ang) * 0.9, y + Math.sin(ang) * 0.9], t0: S.t, hit: S.t + RAFT.SMALL_WARN, done: false });
      S.nextSmall = S.t + (0.8 - 0.4 * L) * (0.6 + rng() * 0.8);
    }
    // ---- 파도(아직 물귀신이 없을 때만) ----
    if (S.t >= S.nextWave) {
      if (!S.outOrder.length) {
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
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
      if (s.done || S.t < s.hit) continue;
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
      ev({ type: 'big', x: s.x, y: s.y, onRaft: onRaft(s.x, s.y) });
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
      ev({ type: 'small', x: s.x, y: s.y, onRaft: onRaft(s.x, s.y) });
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
      if (!onRaft(p.x, p.y)) { p.sinkT = 0; S.outOrder.push(p.kind); ev({ type: 'splash', who: p.kind, x: p.x, y: p.y }); }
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
    const b = box(), n = RAFT.GHOST_NEAR;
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
  return { S, step, ranking, onRaft, edgeDist, box, rng, randomSpot };
}

/** 컴퓨터 고양이: 그림자·갉아먹힐 가장자리·바다를 피하고, 파도·파문이 오면 점프, 너울은 거슬러 걷고, 가끔 밀침. 물귀신이면 파문으로 괴롭힘 */
export function raftBot(G, kind, mem) {
  const S = G.S, p = S.players.find((q) => q.kind === kind);
  if (!p) return {};
  mem.skill ??= 0.6 + G.rng() * 0.3;
  if (p.ghost) return ghostBot(G, p, mem);
  if (p.out || p.sinkT >= 0) return {};
  const b = G.box(), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  mem.tNext ||= 0;
  if (!mem.wander || S.t > mem.tNext || Math.hypot(mem.wander[0] - p.x, mem.wander[1] - p.y) < 0.15 || !G.onRaft(...mem.wander) || G.edgeDist(...mem.wander) < 0.4) {
    mem.wander = G.randomSpot(Math.min(0.45, (Math.min(b.x1 - b.x0, b.y1 - b.y0)) * 0.35)); mem.tNext = S.t + 2 + G.rng() * 3;
  }
  let gx = mem.wander[0] - p.x, gy = mem.wander[1] - p.y;
  const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
  let ax = gx * 0.6, ay = gy * 0.6;
  const away = (x, y, r, w) => { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d < r) { const k = w * (1 - d / r) / Math.max(d, 0.05); ax += dx * k; ay += dy * k; } };
  for (const s of S.big) if (!s.done && S.t > s.t0 + 0.15 * (1.2 - mem.skill)) away(s.x, s.y, RAFT.BIG_R + 0.35, 4);
  for (const s of S.small) if (!s.done) away(s.x, s.y, RAFT.SMALL_R + 0.2, 1.2 * mem.skill);
  for (const q of S.players) if (q !== p && !q.out && !q.ghost) away(q.x, q.y, 0.35, 0.6);
  // 가장자리면 안쪽으로(갉아먹힐 쪽은 더 멀리)
  const bite = S.bite ? S.bite.side : null;
  const edges = [['L', p.x - b.x0, 1, 0], ['R', b.x1 - p.x, -1, 0], ['F', p.y - b.y0, 0, 1], ['B', b.y1 - p.y, 0, -1]];
  for (const [s, d, nx, ny] of edges) {
    const safe = s === bite ? RAFT.CELL + 0.35 : 0.4;
    if (d < safe) { const k = (safe - d) * 7; ax += nx * k; ay += ny * k; }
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
