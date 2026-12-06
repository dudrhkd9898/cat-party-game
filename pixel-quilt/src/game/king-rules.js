// 1대3 미니게임 "왕을 잡아라" 규칙 (화면과 따로, 2026-12-06 첫 판 — 기획서 9장)
// 좌표는 마당 가운데 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽).
// - 왕 1마리: 몸 1.5배, 사냥꾼보다 1.2배 빠름. 냥! 꾹(또는 흔들기)으로 힘을 모았다 떼면 짧게 돌진(2초에 한 번), 부딪힌 사냥꾼은 튕겨 나감.
//   터치당하면 1.5초 동안 깜빡이며 안 잡힘.
// - 사냥꾼 3마리: 냥!을 누르면 앞으로 살짝 덮침(1초에 한 번). 덮치는 동안 왕에게 닿아야 터치.
// - 60초 안에 셋이 합쳐 3번 터치하면 사냥꾼 승리, 아니면 왕 승리.
import { makeRng } from './board-rules.js';

export const KING = {
  DUR: 60, W: 3.2, H: 2.0, NEED: 3,
  R: 0.12, KING_R: 0.18, SPEED: 1.0, KING_SPEED: 1.5, ACCEL: 10, FRICTION: 5,
  POUNCE_V: 1.9, POUNCE_T: 0.18, POUNCE_CD: 2.0, TAG_REACH: 0.0, WIND: 0.35,
  DASH_V: 2.4, DASH_V_MAX: 4.4, DASH_T: 0.25, DASH_CD: 2.0, DASH_HIT_V: 2.2,
  SAFE_T: 2.0, SHAKE_R: 0.7, SHAKE_V: 2.6,
};

/** 장애물: 상자(네모)와 화분(동그라미). 충돌은 모두 동그라미로 계산 */
export const OBSTACLES = [
  { x: -0.85, y: 0.38, r: 0.17, kind: 'box' },
  { x: 0.85, y: -0.38, r: 0.17, kind: 'box' },
  { x: 0.0, y: 0.0, r: 0.14, kind: 'pot' },
  { x: -0.7, y: -0.5, r: 0.11, kind: 'pot' },
  { x: 0.7, y: 0.5, r: 0.11, kind: 'pot' },
];

export function createKing(king, hunters, { seed = Date.now(), dur = KING.DUR } = {}) {
  const rng = makeRng(seed);
  const hw = KING.W / 2, hh = KING.H / 2;
  const mk = (kind, isKing, x, y) => ({ kind, king: isKing, x, y, vx: 0, vy: 0, kx: 0, ky: 0, face: isKing ? Math.PI : 0, r: isKing ? KING.KING_R : KING.R, stun: 0, cd: 0, actT: -9, act: 0, windT: -1, safe: 0, tags: 0 });
  const players = [mk(king, true, 1.1, 0)];
  hunters.forEach((k, i) => players.push(mk(k, false, -1.2, (i - 1) * 0.6)));
  const S = { t: 0, dur, players, tags: 0, events: [], over: false, kingWin: null, king, hunters: hunters.slice() };
  const ev = (e) => S.events.push({ t: S.t, ...e });
  const K = () => players[0];

  /** inputs[kind] = {x, y, push(누른 순간/뗀 순간 true), charge 0~1, aim(선택: 방향 각도)} */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    const k = K();
    for (const p of players) {
      const inp = inputs[p.kind] || {};
      p.stun = Math.max(0, p.stun - dt); p.cd = Math.max(0, p.cd - dt); p.safe = Math.max(0, p.safe - dt);
      let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
      if (p.stun > 0) ix = iy = 0;
      const acting = S.t - p.actT < (p.king ? KING.DASH_T : KING.POUNCE_T);
      const sp = p.king ? KING.KING_SPEED : KING.SPEED;
      if (!acting) {
        const a = Math.min(1, KING.ACCEL * dt);
        p.vx += (ix * sp * (p.windT >= 0 ? 0.15 : 1) - p.vx) * a; p.vy += (iy * sp * (p.windT >= 0 ? 0.15 : 1) - p.vy) * a;
        if (Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
      }
      // 사냥꾼 덮치기는 0.2초 웅크렸다가(예고) 튀어나감 → 왕이 보고 피할 틈
      if (!p.king && inp.push && p.cd <= 0 && p.stun <= 0 && p.windT < 0) {
        if (inp.aim !== undefined) p.face = inp.aim;
        p.windT = S.t; p.cd = KING.POUNCE_CD + KING.WIND;
        ev({ type: 'crouch', who: p.kind });
      }
      if (!p.king && p.windT >= 0 && S.t - p.windT >= KING.WIND) {
        p.windT = -1;
        if (p.stun <= 0) {
          if (inp.aim !== undefined) p.face = inp.aim;   // 웅크린 동안 방향을 조금 고칠 수 있음
          p.actT = S.t; p.vx = Math.cos(p.face) * KING.POUNCE_V; p.vy = Math.sin(p.face) * KING.POUNCE_V; p.act = KING.POUNCE_V;
          ev({ type: 'pounce', who: p.kind });
        }
      }
      if (p.king && inp.push && p.cd <= 0 && p.stun <= 0) {
        if (inp.aim !== undefined) p.face = inp.aim;
        p.actT = S.t; p.cd = KING.DASH_CD;
        const v = KING.DASH_V + (KING.DASH_V_MAX - KING.DASH_V) * Math.min(1, inp.charge || 0);
        p.vx = Math.cos(p.face) * v; p.vy = Math.sin(p.face) * v; p.act = v;
        ev({ type: 'dash', who: p.kind });
      }
      const f = Math.exp(-KING.FRICTION * dt); p.kx *= f; p.ky *= f;
      p.x += (p.vx + p.kx) * dt; p.y += (p.vy + p.ky) * dt;
      // 울타리
      if (Math.abs(p.x) > hw - p.r) { p.x = Math.sign(p.x) * (hw - p.r); p.kx = 0; }
      if (Math.abs(p.y) > hh - p.r) { p.y = Math.sign(p.y) * (hh - p.r); p.ky = 0; }
      // 장애물
      for (const o of OBSTACLES) {
        const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy), mm = o.r + p.r;
        if (d < mm && d > 1e-6) { p.x = o.x + (dx / d) * mm; p.y = o.y + (dy / d) * mm; }
      }
    }
    // 사냥꾼의 덮치기 → 터치 / 왕의 돌진 → 튕겨 냄
    const kDash = S.t - k.actT < KING.DASH_T;
    for (const h of players) {
      if (h.king) continue;
      const d = Math.hypot(h.x - k.x, h.y - k.y);
      if (S.t - h.actT < KING.POUNCE_T && d < h.r + k.r + KING.TAG_REACH && k.safe <= 0 && h.stun <= 0) {
        h.tags++; S.tags++; k.safe = KING.SAFE_T; h.actT = -9; h.vx *= 0.2; h.vy *= 0.2;
        ev({ type: 'tag', who: h.kind, n: S.tags });
        if (S.tags >= KING.NEED) return finish(false);
        // 잡힌 왕이 털을 부풀려 둘레 사냥꾼을 밀어냄 → 다시 도망칠 틈
        for (const q of players) {
          if (q.king) continue;
          const qx = q.x - k.x, qy = q.y - k.y, qd = Math.hypot(qx, qy) || 0.01;
          if (qd < KING.SHAKE_R) { q.kx += (qx / qd) * KING.SHAKE_V; q.ky += (qy / qd) * KING.SHAKE_V; q.stun = 0.8; }
        }
      }
      if (kDash && d < h.r + k.r + 0.02 && h.stun <= 0) {
        const nx = (h.x - k.x) / (d || 1), ny = (h.y - k.y) / (d || 1);
        h.kx += nx * KING.DASH_HIT_V; h.ky += ny * KING.DASH_HIT_V; h.stun = 0.5;
        ev({ type: 'bonk', who: k.kind, target: h.kind });
      }
    }
    // 서로 겹치지 않게
    for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), mm = a.r + b.r;
      if (d < mm && d > 1e-6) { const o = (mm - d) / 2; a.x -= (dx / d) * o; a.y -= (dy / d) * o; b.x += (dx / d) * o; b.y += (dy / d) * o; }
    }
    if (S.t >= S.dur) finish(true);
  }
  function finish(kingWin) { S.over = true; S.kingWin = kingWin; ev({ type: 'over', kingWin }); }
  /** 결과: 이긴 쪽·진 쪽, 사냥꾼은 터치 많은 순 */
  function result() {
    const hs = players.filter((p) => !p.king).sort((a, b) => b.tags - a.tags).map((p) => p.kind);
    return { kingWin: S.kingWin, king: S.king, hunters: hs, tags: Object.fromEntries(players.filter((p) => !p.king).map((p) => [p.kind, p.tags])), total: S.tags };
  }
  return { S, step, result, rng };
}

/** 컴퓨터 고양이 */
export function kingBot(G, kind, mem) {
  const S = G.S, p = S.players.find((q) => q.kind === kind), k = S.players[0];
  mem.skill ??= 0.6 + G.rng() * 0.3;
  const hw = KING.W / 2, hh = KING.H / 2;
  const out = {};
  if (p.king) {
    // 16방향 중 0.5초 뒤 자리가 가장 안전한 쪽으로: 사냥꾼과의 거리(가까운 사냥꾼일수록 크게) - 벽·구석 벌점
    let near = 9;
    for (const h of S.players) if (!h.king) near = Math.min(near, Math.hypot(p.x - h.x, p.y - h.y));
    let best = -1e9, bx = 0, by = 0;
    const look = 0.3 + mem.skill * 0.1;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a);
      const nx = Math.max(-hw + p.r, Math.min(hw - p.r, p.x + cx * KING.KING_SPEED * look));
      const ny = Math.max(-hh + p.r, Math.min(hh - p.r, p.y + cy * KING.KING_SPEED * look));
      const ds = [];
      for (const h of S.players) {
        if (h.king) continue;
        const hx = h.x + h.vx * look * 0.6, hy = h.y + h.vy * look * 0.6;
        ds.push(Math.hypot(nx - hx, ny - hy));
      }
      ds.sort((a, b) => a - b);
      let sc = ds[0] + 0.3 * (ds[1] ?? ds[0]) + 0.1 * (ds[2] ?? ds[0]);
      const wx = hw - Math.abs(nx), wy = hh - Math.abs(ny);
      sc -= 4 * Math.max(0, 0.5 - wx) + 4 * Math.max(0, 0.5 - wy);
      for (const o of OBSTACLES) {   // 가는 길에 장애물이 있으면 벌점(부딪혀 멈추지 않게)
        const sx = nx - p.x, sy = ny - p.y, sl2 = sx * sx + sy * sy || 1e-6;
        const u = Math.max(0, Math.min(1, ((o.x - p.x) * sx + (o.y - p.y) * sy) / sl2));
        const od = Math.hypot(p.x + sx * u - o.x, p.y + sy * u - o.y) - o.r - p.r;
        if (od < 0.12) sc -= (0.12 - od) * 8;
      }
      // 웅크린 사냥꾼이 덮칠 줄(앞 0.6m) 근처는 피함
      for (const h of S.players) {
        if (h.king || h.windT < 0) continue;
        const qx = p.x + cx * KING.KING_SPEED * 0.3, qy = p.y + cy * KING.KING_SPEED * 0.3;
        const ux = Math.cos(h.face), uy = Math.sin(h.face), rx = qx - h.x, ry = qy - h.y;
        const along = Math.max(0, Math.min(0.6, rx * ux + ry * uy)), off = Math.hypot(rx - ux * along, ry - uy * along);
        if (off < 0.45) sc -= (0.45 - off) * 15 * mem.skill;
      }
      sc += (cx * (mem.dx ?? 0) + cy * (mem.dy ?? 0)) * 0.25;   // 방향을 너무 자주 바꾸지 않게
      sc += (G.rng() - 0.5) * (1 - mem.skill) * 0.3;
      if (sc > best) { best = sc; bx = cx; by = cy; mem.cand = a; }
    }
    mem.lastA = mem.cand;
    // 방향은 부드럽게 바꿈(이리저리 떨지 않게)
    mem.dx ??= bx; mem.dy ??= by;
    mem.dx += (bx - mem.dx) * 0.2; mem.dy += (by - mem.dy) * 0.2;
    const ml = Math.hypot(mem.dx, mem.dy) || 1;
    out.x = mem.dx / ml; out.y = mem.dy / ml;
    // 웅크린 사냥꾼이 가까우면 옆으로 돌진해 피하기
    const crouch = S.players.find((h) => !h.king && h.windT >= 0 && Math.hypot(h.x - p.x, h.y - p.y) < 0.75);
    if (crouch && p.cd <= 0 && !mem.dodged?.has(crouch.windT) && G.rng() < 0.35 * mem.skill) {
      (mem.dodged ??= new Set()).add(crouch.windT);
      out.push = true; out.charge = 0.5; out.aim = Math.atan2(out.y, out.x);
      return out;
    }
    // 아주 가까우면 돌진으로 빠져나가기
    if (near < 0.45 && p.cd <= 0 && G.rng() < 0.08 * mem.skill) { out.push = true; out.charge = 0.7; out.aim = Math.atan2(out.y, out.x); }
    return out;
  }
  // 사냥꾼: 셋이 각자 다른 방향에서 몰아넣기(왕의 앞·옆을 노림)
  const idx = S.players.indexOf(p) - 1;
  const lead = 0.25 + idx * 0.1;
  const ang = Math.atan2(k.vy, k.vx) + (idx - 1) * 1.0;
  let tx = k.x + k.vx * lead, ty = k.y + k.vy * lead;
  const d = Math.hypot(k.x - p.x, k.y - p.y);
  if (d > 0.6 && Math.hypot(k.vx, k.vy) > 0.2) { tx += Math.cos(ang) * 0.35; ty += Math.sin(ang) * 0.35; }
  // 사람처럼 반응이 조금 늦음: 노리는 자리를 0.3초쯤마다 다시 정함, 조이스틱도 끝까지 안 밀 때가 있음
  if (!mem.tgt || S.t >= mem.next) { mem.tgt = [tx, ty]; mem.next = S.t + 0.5 + G.rng() * 0.4; }
  const dx = mem.tgt[0] - p.x, dy = mem.tgt[1] - p.y, dl = Math.hypot(dx, dy) || 1;
  const mag = Math.min(1, dl / 0.15) * (0.8 + 0.2 * mem.skill);
  out.x = (dx / dl) * mag; out.y = (dy / dl) * mag;
  // 덮치기: 가까우면 왕 쪽(조금 앞)을 향해
  if (d < 0.45 && p.cd <= 0 && p.windT < 0 && k.safe <= 0.3 && G.rng() < 0.04 * mem.skill) {
    out.push = true;
    out.aim = Math.atan2(k.y + k.vy * 0.3 - p.y, k.x + k.vx * 0.3 - p.x) + (G.rng() - 0.5) * 1.2 * (1.2 - mem.skill);
  }
  return out;
}
