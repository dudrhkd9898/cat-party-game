// 개인전 미니게임 "레이저 포인터 쟁탈" 규칙 (화면과 따로, 2026-12-06 첫 판 — 기획서 9장)
// 좌표는 러그 가운데 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽).
// - 60초. 보이지 않는 집사가 빨간 점을 움직임(점점 빨라지고 가끔 휙 옮겨 감).
// - 점 위(가운데에서 DOT_R 안)에 선 고양이 중 **가장 가운데에 가까운 한 마리만** 1초에 10점. 고양이끼리는 몸이 부딪혀 겹치지 않음(사용자 결정).
// - 냥! = 앞 고양이를 약하게 밀침.
// - 생쥐: 15~20초마다 구석에서 나와 도망 다님. 닿은 고양이는 그 자리에 멈춰 흔들기(혼자 시험은 연타) 게이지를 채우고,
//   다 차면 생쥐 쪽으로 덮침: 생쥐가 아직 가까우면 +30점, 멀리 갔으면 빗나감. 게이지 채우는 동안 밀쳐지면 게이지가 사라짐.
import { makeRng } from './board-rules.js';

export const LASER = {
  DUR: 60, W: 3.6, H: 2.2,
  R: 0.12, SPEED: 1.2, ACCEL: 10, FRICTION: 5,
  DOT_R: 0.16, PTS: 10, DOT_V0: 0.45, DOT_V1: 1.3, JUMP_MIN: 6, JUMP_MAX: 10,
  PUSH_RANGE: 0.42, PUSH_V: 2.0, PUSH_CD: 0.8, STUN: 0.35,
  MOUSE_MIN: 15, MOUSE_MAX: 20, MOUSE_FIRST: 9, MOUSE_V: 0.7, MOUSE_LIFE: 11, MOUSE_R: 0.06, MOUSE_STARTLE: 0.3,
  TAP: 0.14, SHAKE_RATE: 1.4, GAUGE_DECAY: 0.15, POUNCE_REACH: 0.6, POUNCE_T: 0.3, MOUSE_PTS: 30,
};

/** 쿠션(동그라미 충돌)과 소파 다리 */
export const OBSTACLES = [
  { x: -1.05, y: 0.45, r: 0.17, kind: 'cushion' },
  { x: 1.1, y: -0.4, r: 0.17, kind: 'cushion' },
  { x: 0.15, y: -0.75, r: 0.14, kind: 'cushion' },
  { x: -0.55, y: 0.95, r: 0.05, kind: 'leg' },
  { x: 0.55, y: 0.95, r: 0.05, kind: 'leg' },
];

export function createLaser(kinds, { seed = Date.now(), dur = LASER.DUR } = {}) {
  const rng = makeRng(seed);
  const hw = LASER.W / 2, hh = LASER.H / 2;
  const start = [[-1.2, -0.6], [1.2, 0.6], [-1.2, 0.6], [1.2, -0.6]].sort(() => rng() - 0.5);   // 시작 자리는 판마다 섞음
  const players = kinds.map((k, i) => ({ kind: k, r: LASER.R, x: start[i][0], y: start[i][1], vx: 0, vy: 0, kx: 0, ky: 0, face: i % 2 ? Math.PI : 0,
    stun: 0, cd: 0, pushT: -9, score: 0, onDot: false, hunt: null, pounceT: -9, catches: 0 }));
  const S = { t: 0, dur, players, events: [], over: false, dot: { x: 0, y: 0, tx: 0, ty: 0, nextJump: 7 }, mouse: null, nextMouse: LASER.MOUSE_FIRST, owner: null };
  const ev = (e) => S.events.push({ t: S.t, ...e });
  const free = (x, y, pad = 0.1) => Math.abs(x) < hw - pad && Math.abs(y) < hh - pad && OBSTACLES.every((o) => Math.hypot(x - o.x, y - o.y) > o.r + pad);
  function randPt(pad = 0.3) { for (let i = 0; i < 40; i++) { const x = (rng() * 2 - 1) * (hw - pad), y = (rng() * 2 - 1) * (hh - pad); if (free(x, y, 0.2)) return [x, y]; } return [0, 0]; }
  [S.dot.tx, S.dot.ty] = randPt();

  /** inputs[kind] = {x, y, push(누른 순간 true), tap(연타 한 번 true), shake 0~1} */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    const prog = Math.min(1, S.t / S.dur);
    // ---- 빨간 점 ----
    const d = S.dot, dv = LASER.DOT_V0 + (LASER.DOT_V1 - LASER.DOT_V0) * prog;
    if (S.t >= d.nextJump) {   // 휙 옮겨 감
      [d.x, d.y] = randPt(); [d.tx, d.ty] = randPt();
      d.nextJump = S.t + LASER.JUMP_MIN + rng() * (LASER.JUMP_MAX - LASER.JUMP_MIN);
      ev({ type: 'jump', x: d.x, y: d.y });
    } else {
      const dx = d.tx - d.x, dy = d.ty - d.y, dl = Math.hypot(dx, dy);
      if (dl < 0.05) [d.tx, d.ty] = randPt();
      else { const s = Math.min(dl, dv * dt); d.x += (dx / dl) * s; d.y += (dy / dl) * s; }
    }
    // ---- 고양이 ----
    for (const p of players) {
      const inp = inputs[p.kind] || {};
      p.stun = Math.max(0, p.stun - dt); p.cd = Math.max(0, p.cd - dt);
      if (p.hunt) {
        // 멈춰서 게이지 채우기 (흔들기 또는 연타)
        p.vx = p.vy = 0;
        p.hunt.g += (inp.tap ? LASER.TAP : 0) + (inp.shake || 0) * LASER.SHAKE_RATE * dt;
        p.hunt.g = Math.max(0, p.hunt.g - LASER.GAUGE_DECAY * dt);
        if (p.hunt.g >= 1) {
          const m = S.mouse;
          p.pounceT = S.t;
          if (m && Math.hypot(m.x - p.x, m.y - p.y) <= LASER.POUNCE_REACH) {
            p.face = Math.atan2(m.y - p.y, m.x - p.x);
            const lx = m.x - Math.cos(p.face) * (p.r + 0.02), ly = m.y - Math.sin(p.face) * (p.r + 0.02);
            p.x = Math.max(-hw + p.r, Math.min(hw - p.r, lx)); p.y = Math.max(-hh + p.r, Math.min(hh - p.r, ly));
            p.score += LASER.MOUSE_PTS; p.catches++;
            ev({ type: 'catch', who: p.kind, x: m.x, y: m.y });
            S.mouse = null; S.nextMouse = S.t + LASER.MOUSE_MIN + rng() * (LASER.MOUSE_MAX - LASER.MOUSE_MIN);
          } else {
            if (m) { p.face = Math.atan2(m.y - p.y, m.x - p.x); m.hunter = null; }
            p.x += Math.cos(p.face) * 0.35; p.y += Math.sin(p.face) * 0.35;
            ev({ type: 'miss', who: p.kind });
          }
          p.hunt = null;
        }
      } else {
        let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
        if (p.stun > 0) ix = iy = 0;
        const a = Math.min(1, LASER.ACCEL * dt);
        p.vx += (ix * LASER.SPEED - p.vx) * a; p.vy += (iy * LASER.SPEED - p.vy) * a;
        if (Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
        if (inp.push && p.cd <= 0 && p.stun <= 0) {
          p.cd = LASER.PUSH_CD; p.pushT = S.t; ev({ type: 'push', who: p.kind });
          for (const q of players) {
            if (q === p) continue;
            const qx = q.x - p.x, qy = q.y - p.y, qd = Math.hypot(qx, qy);
            if (qd > LASER.PUSH_RANGE || qd < 1e-6) continue;
            if (Math.abs(Math.atan2(Math.sin(Math.atan2(qy, qx) - p.face), Math.cos(Math.atan2(qy, qx) - p.face))) > 1.1) continue;
            q.kx += (qx / qd) * LASER.PUSH_V; q.ky += (qy / qd) * LASER.PUSH_V; q.stun = LASER.STUN;
            if (q.hunt) { q.hunt = null; if (S.mouse) S.mouse.hunter = null; ev({ type: 'huntLost', who: q.kind }); }
            ev({ type: 'pushHit', who: p.kind, target: q.kind });
          }
        }
      }
      const f = Math.exp(-LASER.FRICTION * dt); p.kx *= f; p.ky *= f;
      p.x += (p.vx + p.kx) * dt; p.y += (p.vy + p.ky) * dt;
      if (Math.abs(p.x) > hw - p.r) { p.x = Math.sign(p.x) * (hw - p.r); p.kx = 0; }
      if (Math.abs(p.y) > hh - p.r) { p.y = Math.sign(p.y) * (hh - p.r); p.ky = 0; }
      for (const o of OBSTACLES) {
        const dx = p.x - o.x, dy = p.y - o.y, dd = Math.hypot(dx, dy), mm = o.r + p.r;
        if (dd < mm && dd > 1e-6) { p.x = o.x + (dx / dd) * mm; p.y = o.y + (dy / dd) * mm; }
      }
    }
    // 서로 겹치지 않게 (게이지 채우며 멈춘 고양이는 덜 밀림)
    for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy), mm = a.r + b.r;
      if (dd < mm && dd > 1e-6) {
        const o = mm - dd, wa = a.hunt ? 0.2 : b.hunt ? 0.8 : 0.5;
        a.x -= (dx / dd) * o * wa; a.y -= (dy / dd) * o * wa; b.x += (dx / dd) * o * (1 - wa); b.y += (dy / dd) * o * (1 - wa);
      }
    }
    // ---- 점수: 점 안에서 가장 가운데에 가까운 한 마리 ----
    let best = null, bd = LASER.DOT_R;
    for (const p of players) { p.onDot = false; const dd = Math.hypot(p.x - d.x, p.y - d.y); if (dd < bd) { bd = dd; best = p; } }
    if (best) { best.onDot = true; best.score += LASER.PTS * dt; }
    if ((best && best.kind) !== S.owner) { S.owner = best ? best.kind : null; if (best) ev({ type: 'own', who: best.kind }); }
    // ---- 생쥐 ----
    if (!S.mouse && S.t >= S.nextMouse && S.t < S.dur - 4) {
      const cs = [[-hw + 0.15, -hh + 0.15], [hw - 0.15, -hh + 0.15], [-hw + 0.15, hh - 0.15], [hw - 0.15, hh - 0.15]];
      const [mx, my] = cs[Math.floor(rng() * 4)];
      S.mouse = { x: mx, y: my, vx: 0, vy: 0, born: S.t, hunter: null, startle: 0, wander: rng() * 6.28 };
      ev({ type: 'mouse', x: mx, y: my });
    }
    const m = S.mouse;
    if (m) {
      m.startle = Math.max(0, m.startle - dt);
      // 가까운 고양이에게서 도망 + 어슬렁 + 벽 피하기
      let fx = 0, fy = 0;
      for (const p of players) { const dx = m.x - p.x, dy = m.y - p.y, dd = Math.hypot(dx, dy) || 0.01; if (dd < 0.8) { fx += dx / (dd * dd); fy += dy / (dd * dd); } }
      m.wander += (rng() - 0.5) * 3 * dt;
      fx += Math.cos(m.wander) * 0.8; fy += Math.sin(m.wander) * 0.8;
      fx += (m.x < -hw + 0.4 ? 3 : m.x > hw - 0.4 ? -3 : 0); fy += (m.y < -hh + 0.4 ? 3 : m.y > hh - 0.4 ? -3 : 0);
      const fl = Math.hypot(fx, fy) || 1, sp = m.startle > 0 ? 0 : LASER.MOUSE_V;
      m.vx += ((fx / fl) * sp - m.vx) * Math.min(1, 8 * dt); m.vy += ((fy / fl) * sp - m.vy) * Math.min(1, 8 * dt);
      m.x = Math.max(-hw + 0.08, Math.min(hw - 0.08, m.x + m.vx * dt)); m.y = Math.max(-hh + 0.08, Math.min(hh - 0.08, m.y + m.vy * dt));
      for (const o of OBSTACLES) { const dx = m.x - o.x, dy = m.y - o.y, dd = Math.hypot(dx, dy), mm = o.r + LASER.MOUSE_R; if (dd < mm && dd > 1e-6) { m.x = o.x + (dx / dd) * mm; m.y = o.y + (dy / dd) * mm; } }
      // 닿으면 그 고양이가 게이지 시작 (한 번에 한 마리만)
      if (!m.hunter) for (const p of players) {
        if (p.hunt || p.stun > 0 || S.t - p.pounceT < 1) continue;
        if (Math.hypot(m.x - p.x, m.y - p.y) < p.r + LASER.MOUSE_R) {
          p.hunt = { g: 0, t0: S.t }; m.hunter = p.kind; m.startle = LASER.MOUSE_STARTLE;
          p.face = Math.atan2(m.y - p.y, m.x - p.x);
          ev({ type: 'hunt', who: p.kind }); break;
        }
      }
      if (S.mouse && S.t - m.born > LASER.MOUSE_LIFE && !m.hunter) {
        ev({ type: 'mouseGone', x: m.x, y: m.y });
        S.mouse = null; S.nextMouse = S.t + LASER.MOUSE_MIN + rng() * (LASER.MOUSE_MAX - LASER.MOUSE_MIN);
      }
    }
    if (S.t >= S.dur) { S.over = true; for (const p of players) p.hunt = null; ev({ type: 'over' }); }
  }
  /** 등수(점수 높은 순) */
  const ranking = () => [...players].sort((a, b) => b.score - a.score).map((p) => p.kind);
  return { S, step, ranking, rng };
}

/** 컴퓨터 고양이 */
export const LASER_BOT = { LAG0: 0.25, LAG1: 0.3, PUSH_P: 0.02, TAP_HZ: 6, MOUSE_GREED: 1.2 };
export function laserBot(L, kind, mem) {
  const S = L.S, p = S.players.find((q) => q.kind === kind), d = S.dot, m = S.mouse;
  mem.skill ??= 0.6 + L.rng() * 0.35;
  const out = {};
  if (p.hunt) {   // 연타
    mem.tapAcc = (mem.tapAcc || 0) + (1 / 60) * LASER_BOT.TAP_HZ * (0.7 + mem.skill * 0.5);
    if (mem.tapAcc >= 1) { mem.tapAcc -= 1; out.tap = true; }
    return out;
  }
  // 갈 곳: 생쥐가 점보다 많이 가까우면 생쥐, 아니면 점(조금 앞을 내다봄)
  let tx = d.x + (d.tx - d.x) * 0.15, ty = d.y + (d.ty - d.y) * 0.15;
  if (m && !m.hunter) {
    const dm = Math.hypot(m.x - p.x, m.y - p.y), dd = Math.hypot(d.x - p.x, d.y - p.y);
    if (dm < dd * LASER_BOT.MOUSE_GREED + 0.2) { tx = m.x + m.vx * 0.3; ty = m.y + m.vy * 0.3; }
  }
  if (!mem.tgt || S.t >= mem.next) { mem.tgt = [tx, ty]; mem.next = S.t + LASER_BOT.LAG0 + L.rng() * LASER_BOT.LAG1; }
  const dx = mem.tgt[0] - p.x, dy = mem.tgt[1] - p.y, dl = Math.hypot(dx, dy) || 1;
  const mag = Math.min(1, dl / 0.12);
  out.x = (dx / dl) * mag; out.y = (dy / dl) * mag;
  // 점 위(또는 근처)에 다른 고양이가 있고 내 앞이면 밀침
  for (const q of S.players) {
    if (q === p) continue;
    const qd = Math.hypot(q.x - p.x, q.y - p.y);
    if (qd < LASER.PUSH_RANGE * 0.9 && (q.onDot || q.hunt || Math.hypot(q.x - d.x, q.y - d.y) < LASER.DOT_R * 2) && p.cd <= 0 && L.rng() < LASER_BOT.PUSH_P * mem.skill) {
      out.push = true; p.face = Math.atan2(q.y - p.y, q.x - p.x);   // 밀칠 쪽을 봄
      break;
    }
  }
  return out;
}
