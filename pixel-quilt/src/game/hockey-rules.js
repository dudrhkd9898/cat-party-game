// 2대2 미니게임 "털뭉치 하키" 규칙 (화면과 따로, 2026-12-06 첫 판 — 기획서 9장)
// 좌표는 경기장 가운데 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽). 팀 0은 왼쪽 골대를 지키고 오른쪽으로 넣음, 팀 1은 반대
// - 60초, 골 많은 팀 승리. 동점이면 다음 골 먼저(연장 최대 20초), 그래도 동점이면 털뭉치를 오래 가진 팀
// - 털뭉치에 닿으면 몸으로 굴려 몰고 감. 냥! = 털뭉치가 가까우면 보는 방향으로 슛(모은 힘만큼 세게), 아니면 앞 고양이 약하게 밀침
// - 힘 모으기: 휴대폰 흔들기(진짜 연결) 또는 냥!을 꾹 누르기(혼자 시험) → charge 0~1
import { makeRng } from './board-rules.js';

export const HOCKEY = {
  DUR: 60, OT: 20, W: 3.2, H: 2.0, GOAL_W: 0.8, R: 0.12, BALL_R: 0.08,
  SPEED: 1.2, ACCEL: 9, FRICTION: 5, BALL_FRICTION: 1.1, BALL_BOUNCE: 0.75,
  SHOT_RANGE: 0.32, SHOT_V: 2.4, SHOT_V_MAX: 5.2, PUSH_RANGE: 0.42, PUSH_V: 1.8, CD: 0.6,
  RESET_T: 1.6,
};

export function createHockey(teams, { seed = Date.now(), dur = HOCKEY.DUR } = {}) {
  const rng = makeRng(seed);
  const hw = HOCKEY.W / 2, hh = HOCKEY.H / 2;
  const players = [];
  teams.forEach((tm, ti) => tm.forEach((k, j) => players.push({ kind: k, team: ti, slot: j, x: 0, y: 0, vx: 0, vy: 0, kx: 0, ky: 0, face: 0, stun: 0, cd: 0, kickT: -9, goals: 0, touches: 0 })));
  const S = { t: 0, dur, ot: false, players, ball: { x: 0, y: 0, vx: 0, vy: 0, last: null, lastBy: [null, null] }, score: [0, 0], hold: [0, 0], events: [], over: false, winner: -1, pauseUntil: 0, teams };
  function kickoff() {
    for (const p of players) {
      const side = p.team === 0 ? -1 : 1;
      p.x = side * (p.slot === 0 ? 0.45 : 1.05); p.y = p.slot === 0 ? 0.15 * (p.team ? -1 : 1) : 0;
      p.vx = p.vy = p.kx = p.ky = 0; p.face = p.team === 0 ? 0 : Math.PI; p.stun = 0;
    }
    Object.assign(S.ball, { x: 0, y: 0, vx: 0, vy: 0, last: null, lastBy: [null, null] });
  }
  kickoff();
  const ev = (e) => S.events.push({ t: S.t, ...e });
  const goalX = (team) => (team === 0 ? hw : -hw);   // 그 팀이 넣는 골대 x

  /** inputs[kind] = {x, y, push(눌린 순간 true), charge 0~1} */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    const paused = S.t < S.pauseUntil;
    for (const p of players) {
      const inp = paused ? {} : inputs[p.kind] || {};
      p.stun = Math.max(0, p.stun - dt); p.cd = Math.max(0, p.cd - dt);
      let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
      if (p.stun > 0) ix = iy = 0;
      const k = Math.min(1, HOCKEY.ACCEL * dt);
      p.vx += (ix * HOCKEY.SPEED - p.vx) * k; p.vy += (iy * HOCKEY.SPEED - p.vy) * k;
      if (Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
      const f = Math.exp(-HOCKEY.FRICTION * dt); p.kx *= f; p.ky *= f;
      p.x += (p.vx + p.kx) * dt; p.y += (p.vy + p.ky) * dt;
      // 울타리
      p.x = Math.max(-hw + HOCKEY.R, Math.min(hw - HOCKEY.R, p.x)); p.y = Math.max(-hh + HOCKEY.R, Math.min(hh - HOCKEY.R, p.y));
      if (inp.push && p.cd <= 0 && p.stun <= 0) {
        p.cd = HOCKEY.CD; p.kickT = S.t;
        if (inp.aim !== undefined) p.face = inp.aim;
        const b = S.ball, dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
        const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - p.face), Math.cos(Math.atan2(dy, dx) - p.face)));
        if (d < HOCKEY.SHOT_RANGE && ang < 1.0) {
          const v = HOCKEY.SHOT_V + (HOCKEY.SHOT_V_MAX - HOCKEY.SHOT_V) * Math.min(1, inp.charge || 0);
          b.vx = Math.cos(p.face) * v; b.vy = Math.sin(p.face) * v; b.last = p.kind; b.lastBy[p.team] = p.kind; p.touches++;
          ev({ type: 'shot', who: p.kind, power: inp.charge || 0 });
        } else {
          ev({ type: 'push', who: p.kind });
          for (const q of players) {
            if (q === p) continue;
            const qx = q.x - p.x, qy = q.y - p.y, qd = Math.hypot(qx, qy);
            if (qd > HOCKEY.PUSH_RANGE || qd < 1e-6) continue;
            const a2 = Math.abs(Math.atan2(Math.sin(Math.atan2(qy, qx) - p.face), Math.cos(Math.atan2(qy, qx) - p.face)));
            if (a2 > 1.1) continue;
            q.kx += (qx / qd) * HOCKEY.PUSH_V; q.ky += (qy / qd) * HOCKEY.PUSH_V; q.stun = 0.3;
            ev({ type: 'pushHit', who: p.kind, target: q.kind });
          }
        }
      }
    }
    // 고양이끼리 겹치지 않게
    for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), mm = HOCKEY.R * 2;
      if (d < mm && d > 1e-6) { const o = (mm - d) / 2; a.x -= (dx / d) * o; a.y -= (dy / d) * o; b.x += (dx / d) * o; b.y += (dy / d) * o; }
    }
    // 털뭉치
    const b = S.ball;
    if (!paused) {
      const touchTeams = new Set();
      for (const p of players) {   // 몸으로 굴리기
        const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy), mm = HOCKEY.R + HOCKEY.BALL_R;
        if (d < mm && d > 1e-6) {
          const nx = dx / d, ny = dy / d;
          b.x = p.x + nx * mm; b.y = p.y + ny * mm;
          const pv = (p.vx + p.kx) * nx + (p.vy + p.ky) * ny, bv = b.vx * nx + b.vy * ny;
          if (bv < pv * 1.15) { b.vx += (pv * 1.15 - bv) * nx; b.vy += (pv * 1.15 - bv) * ny; }
          if (b.last !== p.kind) { b.last = p.kind; p.touches++; }
          b.lastBy[p.team] = p.kind;
          touchTeams.add(p.team);
        }
      }
      // 두 팀이 동시에 털뭉치를 누르면(벽에 끼거나 맞붙음) 털뭉치가 옆으로 튀어나감 — 끼여서 멈추지 않게
      const nearWall = Math.abs(b.y) > hh - HOCKEY.BALL_R - 0.03 || Math.abs(b.x) > hw - HOCKEY.BALL_R - 0.03;
      if ((touchTeams.size > 1 || (touchTeams.size && nearWall && Math.hypot(b.vx, b.vy) < 0.3)) && S.t > (S.scrambleT || 0)) {
        S.scrambleT = S.t + 0.35;
        let a = rng() * Math.PI * 2;
        const cx = -b.x, cy = -b.y;   // 가운데 쪽으로 기울게
        a = Math.atan2(Math.sin(a) + cy * 0.8, Math.cos(a) + cx * 0.8);
        b.vx = Math.cos(a) * 1.5; b.vy = Math.sin(a) * 1.5;
        ev({ type: 'scramble' });
      }
      const f = Math.exp(-HOCKEY.BALL_FRICTION * dt); b.vx *= f; b.vy *= f;
      b.x += b.vx * dt; b.y += b.vy * dt;
      // 골
      const inMouth = Math.abs(b.y) < HOCKEY.GOAL_W / 2;
      if (inMouth && Math.abs(b.x) > hw) {
        const team = b.x > 0 ? 0 : 1;   // 오른쪽 골대에 들어가면 팀 0 득점
        S.score[team]++;
        // 골은 넣은 팀에서 마지막으로 건드린 고양이 몫(상대가 마지막에 스쳐도). 넣은 팀이 한 번도 안 건드렸으면 자책골
        const scorer = S.players.find((q) => q.kind === b.lastBy[team]);
        if (scorer) scorer.goals++;
        ev({ type: 'goal', team, who: scorer ? scorer.kind : null, own: !scorer });
        kickoff(); S.pauseUntil = S.t + HOCKEY.RESET_T;
        if (S.ot) return finish(team);
      } else {
        if (Math.abs(b.x) > hw - HOCKEY.BALL_R && !inMouth) { b.x = Math.sign(b.x) * (hw - HOCKEY.BALL_R); b.vx = -b.vx * HOCKEY.BALL_BOUNCE; ev({ type: 'bounce' }); }
        if (Math.abs(b.y) > hh - HOCKEY.BALL_R) { b.y = Math.sign(b.y) * (hh - HOCKEY.BALL_R); b.vy = -b.vy * HOCKEY.BALL_BOUNCE; ev({ type: 'bounce' }); }
      }
      // 털뭉치가 끼여서 1.2초 넘게 거의 안 움직이면 가운데 쪽으로 툭 튀어나옴(구석에 박혀 멈추지 않게)
      if (!S.anchor || Math.hypot(b.x - S.anchor.x, b.y - S.anchor.y) > 0.1) { S.anchor = { x: b.x, y: b.y }; S.stillT = 0; }
      S.stillT += dt;
      if (S.stillT > 1.2) {
        S.stillT = 0;
        // 고양이들 사이를 빠져나가도록 위치도 조금 옮김
        b.x = b.x * 0.8; b.y = b.y * 0.7;
        const nx = b.x * 0.55, ny = b.y * 0.3;
        b.vx = (nx - b.x) * 2.2; b.vy = (ny - b.y) * 2.2;
        ev({ type: 'unstick' });
      }
      const owner = S.players.find((q) => q.kind === b.last);
      if (owner) S.hold[owner.team] += dt;
    }
    // 시간
    if (!S.ot && S.t >= S.dur) {
      if (S.score[0] !== S.score[1]) return finish(S.score[0] > S.score[1] ? 0 : 1);
      S.ot = true; S.otEnd = S.t + HOCKEY.OT; ev({ type: 'overtime' });
    } else if (S.ot && S.t >= S.otEnd) {
      return finish(S.hold[0] === S.hold[1] ? (rng() < 0.5 ? 0 : 1) : S.hold[0] > S.hold[1] ? 0 : 1);
    }
  }
  function finish(team) { S.over = true; S.winner = team; ev({ type: 'over', team }); }
  /** 결과: 팀별 고양이(골·건드린 횟수 순), 팀 MVP */
  function result() {
    const order = (ti) => players.filter((p) => p.team === ti).sort((a, b) => b.goals - a.goals || b.touches - a.touches);
    const win = order(S.winner), lose = order(1 - S.winner);
    return { winnerTeam: S.winner, score: S.score.slice(), win: win.map((p) => p.kind), lose: lose.map((p) => p.kind), mvp: win[0].kind, goals: Object.fromEntries(players.map((p) => [p.kind, p.goals])) };
  }
  return { S, step, result, rng, goalX };
}

/** 컴퓨터 고양이: 털뭉치에 더 가까운 쪽이 공격(털뭉치 뒤로 돌아가 골대 쪽으로 슛), 다른 쪽은 우리 골대 앞 수비 */
export function hockeyBot(H, kind, mem) {
  const S = H.S, p = S.players.find((q) => q.kind === kind), b = S.ball;
  mem.skill ??= 0.6 + H.rng() * 0.3;
  const mate = S.players.find((q) => q.team === p.team && q !== p);
  const dMe = Math.hypot(b.x - p.x, b.y - p.y), dMate = mate ? Math.hypot(b.x - mate.x, b.y - mate.y) : 9;
  const gx = H.goalX(p.team), ownX = -gx;
  let tx, ty, out = {};
  if (dMe <= dMate + 0.05) {
    // 털뭉치 뒤(골대 반대쪽) 자리로 간 뒤 밀고 감
    let ax = gx - b.x, ay = 0 - b.y;
    // 벽에 붙은 털뭉치: 벽을 따라 밀어냄 (옆벽이면 가운데 쪽으로, 위아래 벽이면 골대 쪽으로)
    const hw = HOCKEY.W / 2, hh = HOCKEY.H / 2;
    if (Math.abs(b.x) > hw - 0.25) { ax = -Math.sign(b.x) * 0.3; ay = -Math.sign(b.y || 1) * 1; }
    else if (Math.abs(b.y) > hh - 0.2) { ay = -Math.sign(b.y) * 0.25; }
    const al = Math.hypot(ax, ay) || 1;
    const bx = b.x - (ax / al) * 0.2, by = b.y - (ay / al) * 0.2;
    const behind = Math.hypot(p.x - bx, p.y - by) < 0.12;
    tx = behind ? b.x + (ax / al) * 0.3 : bx; ty = behind ? b.y + (ay / al) * 0.3 : by;
    if (dMe < HOCKEY.SHOT_RANGE * 0.9 && H.rng() < 0.3 * mem.skill) {
      // 앞을 막는 상대가 있으면 비스듬히
      const block = S.players.some((q) => q.team !== p.team && Math.abs(Math.atan2(q.y - b.y, q.x - b.x) - Math.atan2(ay, ax)) < 0.5 && Math.hypot(q.x - b.x, q.y - b.y) < 0.8);
      out.push = true; out.charge = Math.abs(gx - b.x) > 0.8 ? 0.9 : 0.4;
      out.aim = Math.atan2(ay, ax) + (block ? (H.rng() < 0.5 ? -0.6 : 0.6) : (H.rng() - 0.5) * 0.25);
      // 공이 내 앞에 있도록 공 쪽을 보며 차기
      const toBall = Math.atan2(b.y - p.y, b.x - p.x);
      if (Math.abs(Math.atan2(Math.sin(out.aim - toBall), Math.cos(out.aim - toBall))) > 0.95) out.aim = toBall;
    }
    // 털뭉치를 두고 상대와 맞붙으면 밀쳐 냄
    const rival = S.players.find((q) => q.team !== p.team && Math.hypot(q.x - p.x, q.y - p.y) < HOCKEY.PUSH_RANGE * 0.9 && Math.hypot(q.x - b.x, q.y - b.y) < 0.4);
    if (rival && !out.push && H.rng() < 0.05) { out.push = true; out.aim = Math.atan2(rival.y - p.y, rival.x - p.x); }
  } else {
    // 수비: 우리 골대 앞을 지키되 느리게 따라감(완벽하게 막지 않게). 털뭉치가 우리 쪽 가까이 오면 걷어 내러 감
    mem.dy ??= 0; mem.dy += (b.y * 0.4 - mem.dy) * 0.03;
    tx = ownX * 0.7 + (b.x - ownX) * 0.12; ty = mem.dy;
    if (Math.abs(b.x - ownX) < 1.0 && dMe < 0.6) { tx = b.x; ty = b.y; if (dMe < HOCKEY.SHOT_RANGE * 0.9 && H.rng() < 0.08) { out.push = true; out.charge = 0.6; out.aim = Math.atan2(b.y - p.y, b.x - p.x); } }
    // 상대가 털뭉치를 몰고 오면 가끔 밀침
    const opp = S.players.find((q) => q.team !== p.team && Math.hypot(q.x - p.x, q.y - p.y) < HOCKEY.PUSH_RANGE * 0.9);
    if (opp && H.rng() < 0.01) { out.push = true; out.aim = Math.atan2(opp.y - p.y, opp.x - p.x); }
  }
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  const sp = dMe <= dMate + 0.05 ? 1 : 0.75;   // 수비는 조금 느리게
  if (d > 0.04) { out.x = sp * dx / Math.max(d, 0.25); out.y = sp * dy / Math.max(d, 0.25); }
  return out;
}
