// 2대2 미니게임 "털뭉치 미로 쟁반" 규칙 (2026-12-06 첫 판). 화면과 따로 둠(진짜 TV + 휴대폰 연결에도 그대로 쓸 것).
// - 팀마다 쟁반 하나. 한 고양이는 좌우 기울기(x), 다른 고양이는 앞뒤 기울기(y)만 맡음(판마다 무작위).
// - 쟁반을 기울이면 털뭉치가 굴러감. 구멍에 빠지면 마지막 확인 지점에서 다시 시작(확인 지점 2곳).
// - 냥!: 둘이 0.3초 안에 같이 누르면 쟁반을 톡 쳐서 털뭉치가 잠깐 뜸(구멍을 건너뜀). 혼자 누르면 안 뜸.
// - 60초 안에 생선 접시에 먼저 닿는 팀 승리. 시간이 끝나면 길을 따라 더 멀리 간 팀 승리.
// 좌표: 쟁반 가운데가 (0,0), x 오른쪽, y 뒤쪽(화면 위쪽). 단위 m.

export const MAZE = {
  DUR: 60, TW: 1.5, TH: 1.0, BALL_R: 0.045,
  ACC: 1.0,          // 끝까지 기울였을 때 가속(m/s²)
  TILT_RATE: 3.2,    // 쟁반이 따라 기우는 빠르기(1초에 끝→끝의 몇 배)
  FRICTION: 0.7, MAX_V: 0.6, BOUNCE: 0.35,
  HOP_WIN: 0.3, HOP_T: 0.45, HOP_CD: 1.2,
  FALL_T: 1.0, HOLE_IN: 0.5,   // 털뭉치 가운데가 (구멍 반지름 - 털뭉치 반지름×0.5) 안이면 빠짐
  GOAL_R: 0.08,
};

const WT = 0.03;   // 벽 두께
/** 벽: 가운데 x,y + 반폭 hx,hy. 바깥 테두리 + 지그재그 칸막이 두 개 */
export const WALLS = [
  { x: 0, y: -MAZE.TH / 2, hx: MAZE.TW / 2, hy: WT / 2 }, { x: 0, y: MAZE.TH / 2, hx: MAZE.TW / 2, hy: WT / 2 },
  { x: -MAZE.TW / 2, y: 0, hx: WT / 2, hy: MAZE.TH / 2 }, { x: MAZE.TW / 2, y: 0, hx: WT / 2, hy: MAZE.TH / 2 },
  { x: -0.15, y: -0.17, hx: 0.6, hy: WT / 2 },    // 아래 칸막이 (오른쪽이 뚫림)
  { x: 0.15, y: 0.17, hx: 0.6, hy: WT / 2 },      // 위 칸막이 (왼쪽이 뚫림)
  { x: 0.15, y: -0.4325, hx: WT / 2, hy: 0.0525 },  // 아래 줄 작은 턱(위로 돌아가야 함)
  { x: -0.25, y: 0.4375, hx: WT / 2, hy: 0.0475 },  // 위 줄 작은 턱(아래로 돌아가야 함)
];
/** 구멍 (모든 길목은 털뭉치가 지나갈 수 있게 폭을 확인함) */
export const HOLES = [
  { x: -0.25, y: -0.43, r: 0.06 },
  { x: 0.42, y: -0.22, r: 0.055 },
  { x: 0.68, y: -0.06, r: 0.05 },
  { x: 0.05, y: 0.04, r: 0.09 },     // 가운데 줄 큰 구멍: 아래 좁은 길로 돌거나 점프
  { x: -0.4, y: 0.09, r: 0.06 },
  { x: -0.68, y: 0.25, r: 0.05 },
  { x: 0.0, y: 0.42, r: 0.06 },
  { x: 0.38, y: 0.23, r: 0.055 },
];
/** 길(진행도 계산 + 컴퓨터가 따라갈 점). 확인 지점 = 둘째·셋째 줄 들어선 곳 */
export const PATH = [[-0.6, -0.3], [0.6, -0.3], [0.6, 0.0], [0.25, -0.08], [-0.15, -0.08], [-0.6, 0.0], [-0.6, 0.3], [0.6, 0.33]];
export const CHECKS = [{ x: -0.6, y: -0.3, at: 0 }, { x: 0.6, y: 0.0, at: 2 }, { x: -0.6, y: 0.3, at: 6 }];
export const GOAL = { x: 0.6, y: 0.33 };
const SEG = PATH.slice(1).map((b, i) => { const a = PATH[i]; return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
const SEG_START = SEG.reduce((acc, s, i) => (acc.push((acc[i] || 0) + s.len), acc), [0]);
export const PATH_LEN = SEG_START[SEG.length];

function mulberry(seed) { let s = seed >>> 0; return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** 길을 따라 얼마나 왔는지(0~PATH_LEN). from = 이 칸 이후 구간만 봄(확인 지점 뒤로 돌아가 잘못 재지 않게) */
export function progressOf(x, y, from = 0) {
  let best = 1e9, out = 0, seg = 0;
  for (let i = from; i < SEG.length; i++) {
    const { a, b, len } = SEG[i];
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const t = Math.min(len, Math.max(0, (x - a[0]) * ux + (y - a[1]) * uy));
    const px = a[0] + ux * t, py = a[1] + uy * t, d = Math.hypot(x - px, y - py);
    if (d < best - 1e-9) { best = d; out = SEG_START[i] + t; seg = i; }
  }
  return { p: out, seg, d: best };
}
/** 길 위 진행도 p의 점 */
export function pointAt(p) {
  p = Math.max(0, Math.min(PATH_LEN, p));
  for (let i = 0; i < SEG.length; i++) if (p <= SEG_START[i + 1] + 1e-9) { const { a, b, len } = SEG[i], t = (p - SEG_START[i]) / len; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  return PATH[PATH.length - 1];
}

/**
 * @param {string[][]} teams [[a,b],[c,d]] 고양이 이름
 * @returns {{S, step, result, rng}}
 */
export function createMaze(teams, { seed = 1, dur = MAZE.DUR } = {}) {
  const rng = mulberry(seed);
  const S = { t: 0, dur, over: false, winner: -1, events: [], players: [], trays: [] };
  teams.forEach((tm, ti) => {
    const xFirst = rng() < 0.5;
    tm.forEach((k, i) => S.players.push({ kind: k, team: ti, axis: (i === 0) === xFirst ? 'x' : 'y', inp: 0, press: -9, good: 0, total: 0 }));
    S.trays.push({ team: ti, tx: 0, ty: 0, ball: { x: CHECKS[0].x, y: CHECKS[0].y, vx: 0, vy: 0 }, check: 0, best: 0, prog: 0, seg: 0,
      fallT: -9, hopT: -9, hopCd: -9, done: -1 });
  });
  const ev = (e) => S.events.push(e);

  function collide(b) {
    const r = MAZE.BALL_R;
    for (const w of WALLS) {
      const cx = Math.max(w.x - w.hx, Math.min(w.x + w.hx, b.x)), cy = Math.max(w.y - w.hy, Math.min(w.y + w.hy, b.y));
      let dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
      if (d >= r) continue;
      if (d < 1e-6) { // 가운데가 벽 안: 가까운 쪽으로 밀어냄
        const ox = w.hx - Math.abs(b.x - w.x), oy = w.hy - Math.abs(b.y - w.y);
        if (ox < oy) { dx = Math.sign(b.x - w.x) || 1; dy = 0; } else { dx = 0; dy = Math.sign(b.y - w.y) || 1; }
        d = 0;
      } else { dx /= d; dy /= d; }
      b.x += dx * (r - d); b.y += dy * (r - d);
      const vn = b.vx * dx + b.vy * dy;
      if (vn < 0) { b.vx -= (1 + MAZE.BOUNCE) * vn * dx; b.vy -= (1 + MAZE.BOUNCE) * vn * dy; if (vn < -0.35) ev({ type: 'bump', team: b.team, v: -vn }); }
    }
  }

  /** @param {object} inputs {고양이이름: {t: -1~1 내 축 기울기, press: bool}} */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    for (const tr of S.trays) {
      const mates = S.players.filter((p) => p.team === tr.team);
      for (const p of mates) {
        const inp = inputs[p.kind] || {};
        p.inp = Math.max(-1, Math.min(1, inp.t || 0));
        if (inp.press) {
          // 냥!: 팀원이 0.3초 안에 눌렀으면 같이 톡 → 털뭉치가 뜸
          const mate = mates.find((q) => q !== p);
          ev({ type: 'press', who: p.kind, team: tr.team });
          if (mate && S.t - mate.press < MAZE.HOP_WIN && S.t - tr.hopCd > MAZE.HOP_CD && tr.fallT < 0 && tr.done < 0) {
            tr.hopT = S.t; tr.hopCd = S.t; mate.press = -9; p.press = -9; ev({ type: 'hop', team: tr.team });
          } else p.press = S.t;
        }
      }
      if (tr.done >= 0) continue;
      // 쟁반 기울기는 손을 천천히 따라감
      const tgt = { x: 0, y: 0 };
      for (const p of mates) tgt[p.axis] = p.inp;
      const mv = MAZE.TILT_RATE * dt;
      tr.tx += Math.max(-mv, Math.min(mv, tgt.x - tr.tx)); tr.ty += Math.max(-mv, Math.min(mv, tgt.y - tr.ty));
      const b = tr.ball; b.team = tr.team;
      if (tr.fallT >= 0) { // 구멍에 빠진 중 → 시간이 지나면 확인 지점에서 다시
        if (S.t - tr.fallT > MAZE.FALL_T) { const c = CHECKS[tr.check]; Object.assign(b, { x: c.x, y: c.y, vx: 0, vy: 0 }); tr.fallT = -9; ev({ type: 'respawn', team: tr.team, x: c.x, y: c.y }); }
        continue;
      }
      const up = S.t - tr.hopT < MAZE.HOP_T;
      b.vx += MAZE.ACC * tr.tx * dt; b.vy += MAZE.ACC * tr.ty * dt;
      const f = Math.max(0, 1 - MAZE.FRICTION * dt); b.vx *= f; b.vy *= f;
      const sp = Math.hypot(b.vx, b.vy); if (sp > MAZE.MAX_V) { b.vx *= MAZE.MAX_V / sp; b.vy *= MAZE.MAX_V / sp; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      collide(b);
      // 정확도(MVP용): 내 축 기울기가 다음 길 방향과 같은 쪽이면 +1
      const pr = progressOf(b.x, b.y, CHECKS[tr.check].at);
      const [nx, ny] = pointAt(pr.p + 0.18);
      for (const p of mates) { const want = p.axis === 'x' ? nx - b.x : ny - b.y; if (Math.abs(want) > 0.03) { p.total += dt; if (Math.sign(want) === Math.sign(p.inp) && Math.abs(p.inp) > 0.15) p.good += dt; } }
      tr.prog = pr.p; tr.seg = pr.seg; tr.best = Math.max(tr.best, pr.p);
      // 확인 지점 지나감
      while (tr.check + 1 < CHECKS.length && pr.seg >= CHECKS[tr.check + 1].at) { tr.check++; ev({ type: 'check', team: tr.team, n: tr.check }); }
      // 구멍
      if (!up) for (const h of HOLES) if (Math.hypot(b.x - h.x, b.y - h.y) < h.r - MAZE.BALL_R * MAZE.HOLE_IN) {
        tr.fallT = S.t; b.vx = b.vy = 0; b.hx = h.x; b.hy = h.y; ev({ type: 'fall', team: tr.team, x: h.x, y: h.y }); break;
      }
      if (up && S.t - tr.hopT + dt >= MAZE.HOP_T) ev({ type: 'land', team: tr.team, x: b.x, y: b.y });
      // 생선 접시
      if (tr.fallT < 0 && Math.hypot(b.x - GOAL.x, b.y - GOAL.y) < MAZE.GOAL_R) {
        tr.done = S.t; tr.prog = tr.best = PATH_LEN; ev({ type: 'goal', team: tr.team });
        if (S.winner < 0) { S.winner = tr.team; S.over = true; }
      }
    }
    if (!S.over && S.t >= S.dur) {
      const [a, b] = S.trays;
      S.winner = Math.abs(a.prog - b.prog) > 1e-6 ? (a.prog > b.prog ? 0 : 1) : (a.best >= b.best ? 0 : 1);
      S.over = true;
    }
  }

  function result() {
    const acc = (p) => (p.total > 0 ? Math.round((100 * p.good) / p.total) : 0);
    const goals = Object.fromEntries(S.players.map((p) => [p.kind, acc(p)]));
    const byAcc = (team) => S.players.filter((p) => p.team === team).sort((a, b) => acc(b) - acc(a)).map((p) => p.kind);
    const win = byAcc(S.winner), lose = byAcc(1 - S.winner);
    const pct = (t) => Math.round((100 * S.trays[t].prog) / PATH_LEN);
    return { winnerTeam: S.winner, score: [pct(0), pct(1)], scorePct: true, win, lose, mvp: win[0], goals, stat: '정확도', unit: '%',
      axis: Object.fromEntries(S.players.map((p) => [p.kind, p.axis])), finished: S.trays.map((t) => t.done >= 0) };
  }
  return { S, step, result, rng };
}

/**
 * 컴퓨터 고양이: 내 축만 움직여 털뭉치를 길 앞쪽 점으로 보냄(속도까지 생각하는 PD 조종) + 구멍 피하기.
 * 반응이 늦고 가끔 흔들려서 사람처럼 실수함. 동료가 냥!을 누르면 따라 누르고, 구멍 바로 앞이면 먼저 누름.
 */
export const MAZE_BOT = { LAG: 1.0, NOISE: 0.9, LOOK: 0.2, KP: 5.5, KD: 1.6, AVOID: 0.06, HOP_P: 0.5, FOLLOW: 0.8, HAND: 1.5, WOBBLE: 0.5 };
export function mazeBot(M, kind, mem, B = MAZE_BOT) {
  const S = M.S, p = S.players.find((q) => q.kind === kind), tr = S.trays[p.team], b = tr.ball;
  const mate = S.players.find((q) => q.team === p.team && q !== p);
  mem.skill ??= 0.75 + M.rng() * 0.25;
  mem.hist ??= [];
  // 반응 늦게: LAG초 전 털뭉치 자리를 보고 판단
  mem.hist.push([S.t, b.x, b.y, b.vx, b.vy]);
  while (mem.hist.length > 2 && S.t - mem.hist[1][0] > B.LAG) mem.hist.shift();
  const [, x, y, vx, vy] = mem.hist[0];
  const pr = progressOf(x, y, CHECKS[tr.check].at);
  const sp = Math.hypot(vx, vy);
  let [gx, gy] = pointAt(pr.p + B.LOOK + Math.min(0.15, sp * 0.15));
  // 구멍 피하기: 털뭉치가 구멍 가까이면 목표를 구멍 반대쪽으로 비킴
  for (const h of HOLES) {
    const d = Math.hypot(gx - h.x, gy - h.y), lim = h.r + MAZE.BALL_R + B.AVOID;
    if (d < lim) { const k = (lim - d) / Math.max(d, 1e-3); gx += (gx - h.x) * k; gy += (gy - h.y) * k; }
  }
  const pos = p.axis === 'x' ? x : y, vel = p.axis === 'x' ? vx : vy, goal = p.axis === 'x' ? gx : gy;
  mem.n ??= 0; if (M.rng() < 0.03) mem.n = (M.rng() - 0.5) * 2 * B.NOISE * (1.2 - mem.skill);
  let t = B.KP * (goal - pos) - B.KD * vel + mem.n + B.WOBBLE * Math.sin(S.t * (2.3 + mem.skill) + p.team * 3);
  t = Math.max(-1, Math.min(1, t));
  // 손은 바로 움직이지 않음: 1초에 HAND만큼만 기울기를 바꿈
  mem.t ??= 0; const dt = S.t - (mem.lt ?? S.t); mem.lt = S.t;
  mem.t += Math.max(-B.HAND * dt, Math.min(B.HAND * dt, t - mem.t)); t = mem.t;
  const out = { t };
  // 냥!: 동료가 막 눌렀으면 따라 누름(박자가 조금 늦음)
  if (mate.press > 0 && S.t - mate.press < MAZE.HOP_WIN && S.t - mate.press > 0.06 && !mem.followed && M.rng() < B.FOLLOW * 0.25) { out.press = true; mem.followed = true; }
  if (mate.press < 0 || S.t - mate.press >= MAZE.HOP_WIN) mem.followed = false;
  // 구멍 바로 앞에서 빠르게 다가가면 먼저 누름
  if (sp > 0.15 && S.t - tr.hopCd > MAZE.HOP_CD && S.t - p.press > 0.6) {
    const ax = b.x + b.vx * 0.2, ay = b.y + b.vy * 0.2;
    if (HOLES.some((h) => Math.hypot(ax - h.x, ay - h.y) < h.r) && M.rng() < B.HOP_P * 0.3) out.press = true;
  }
  return out;
}
