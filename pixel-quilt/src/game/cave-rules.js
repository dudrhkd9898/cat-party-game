// 첫 미니게임 "동굴 물웅덩이" 규칙 (화면과 따로, 2026-12-06 초안 — 기획서 9장)
// 고양이들이 빛나는 큰 연잎 위에서 버팀. 좌표는 연잎 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽)
// - 최대 60초, 한 마리만 남으면 바로 끝. 잎 밖 물이나 구멍에 빠지면 탈락(점프 중에는 안 빠짐)
// - 종유석: 떨어질 자리에 1초 전부터 그림자 → 맞으면 튕겨 나감, 잎에 꽂히면 구멍
// - 물방울: 작고 자주, 맞으면 화들짝 펄쩍(살짝 밀림)
// - 물결: 약 15초마다 한쪽에서 밀려옴, 점프로 넘으면 괜찮고 못 넘으면 쭉 밀림
// - 냥! 버튼: 앞에 있는 고양이를 약하게 밀침(1초에 한 번)
// - 시간이 갈수록 종유석·물방울이 잦아지고 물결이 세짐
// 등수: 먼저 빠질수록 뒤. 끝까지 버틴 고양이끼리는 덜 맞은 쪽이 앞(같으면 무작위)
import { makeRng } from './board-rules.js';

export const CAVE = {
  DUR: 60, R: 0.12, SPEED: 1.15, ACCEL: 9, FRICTION: 5,
  JUMP_T: 0.55, JUMP_H: 0.26,
  PUSH_CD: 1.0, PUSH_RANGE: 0.42, PUSH_V: 1.8,
  ST_WARN: 1.0, ST_R: 0.24, ST_HOLE: 0.17, ST_V: 2.2, ST_STUN: 0.55,
  DR_WARN: 0.55, DR_R: 0.1, DR_V: 1.1, DR_STUN: 0.35,
  WAVE_FIRST: 12, WAVE_EVERY: 15, WAVE_WARN: 1.6, WAVE_SPEED: 1.5, WAVE_BAND: 0.32, WAVE_V: 2.0,
  SINK_T: 0.9,
};

/** 점이 다각형 안에 있는지 */
export function inPoly(x, y, P) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** 점에서 다각형 가장자리까지 거리 */
export function edgeDist(x, y, P) {
  let best = Infinity;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[j], [bx, by] = P[i];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
    if (d < best) best = d;
  }
  return best;
}

export function createCave(outline, kinds, { seed = Date.now(), dur = CAVE.DUR } = {}) {
  const rng = makeRng(seed);
  const P = outline;
  let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
  for (const [x, y] of P) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
  // 처음 자리: 가운데 둘레에 고르게
  const players = kinds.map((k, i) => {
    const a = (i / kinds.length) * Math.PI * 2 + 0.6;
    return { kind: k, x: Math.cos(a) * 0.5 - 0.2, y: Math.sin(a) * 0.35, vx: 0, vy: 0, kx: 0, ky: 0, face: -Math.PI / 2, z: 0, jumpT: -1, stun: 0, pushCD: 0, pushT: -1, hits: 0, out: false, sinkT: -1, startle: -1, hitT: -1 };
  });
  const S = { t: 0, dur, players, holes: [], stal: [], drops: [], waves: [], events: [], outOrder: [], over: false, minx, maxx, miny, maxy,
    nextSt: 2.2, nextDr: 1.2, nextWave: CAVE.WAVE_FIRST };
  // 연잎 V자 틈의 안쪽 좁은 부분(고양이 몸보다 좁은 곳)은 걸어서 건널 수 있게 메움:
  // 틈 끝(가운데 쪽, x가 가장 작은 점)부터 틈 폭이 BRIDGE_W가 되는 곳까지를 다리 다각형으로
  const bridge = (() => {
    const BRIDGE_W = 0.12;
    let tip = -1;
    P.forEach(([x, y], i) => { if (x > 0 && Math.abs(y) < 0.12 && (tip < 0 || x < P[tip][0])) tip = i; });
    if (tip < 0) return null;
    const lipAt = (dir) => { const pts = []; for (let k = 0; k < 120; k++) { const q = P[(tip + dir * k + P.length) % P.length]; if (Math.abs(q[1]) > 0.4) break; pts.push(q); } return pts; };
    const a = lipAt(-1), b = lipAt(1);
    const yAt = (pts, x) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if ((x0 - x) * (x1 - x) <= 0 && x1 !== x0) return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return null; };
    let xc = P[tip][0];
    for (let x = P[tip][0] + 0.005; x < 2; x += 0.01) { const ya = yAt(a, x), yb = yAt(b, x); if (ya == null || yb == null) break; if (Math.abs(ya - yb) > BRIDGE_W) break; xc = x; }
    // 실제 틈 가장자리를 따라 (조금 넉넉하게)
    const sa = Math.sign(yAt(a, xc) - yAt(b, xc)) || 1;
    const lipA = a.filter(([x]) => x <= xc).map(([x, y]) => [x, y + sa * 0.015]);
    const lipB = b.filter(([x]) => x <= xc).map(([x, y]) => [x, y - sa * 0.015]);
    return [[P[tip][0] - 0.02, P[tip][1]], ...lipA, [xc, yAt(a, xc) + sa * 0.015], [xc, yAt(b, xc) - sa * 0.015], ...lipB.reverse()];
  })();
  const inLeafPoly = (x, y) => inPoly(x, y, P) || (bridge && inPoly(x, y, bridge));
  const alive = () => players.filter((p) => !p.out && p.sinkT < 0);
  const level = () => Math.min(1, S.t / S.dur);   // 0 → 1 시간이 갈수록 어려워짐
  const onLeaf = (x, y) => inLeafPoly(x, y) && !S.holes.some((h) => Math.hypot(x - h.x, y - h.y) < h.r);
  function randomSpot(margin = 0.15) {
    for (let i = 0; i < 40; i++) {
      const x = minx + rng() * (maxx - minx), y = miny + rng() * (maxy - miny);
      if (inPoly(x, y, P) && edgeDist(x, y, P) > margin && !S.holes.some((h) => Math.hypot(x - h.x, y - h.y) < h.r + margin)) return [x, y];
    }
    return [0, 0];
  }
  const ev = (e) => S.events.push({ t: S.t, ...e });

  /** 한 걸음. inputs[kind] = {x, y (조이스틱 -1~1, y+ = 화면 위쪽), jump, push} (jump·push는 눌린 순간 true) */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    const L = level();
    // ---- 위험물 만들기 ----
    if (S.t >= S.nextSt) {
      let x, y;
      const live = alive();
      if (live.length && rng() < 0.45) { const q = live[Math.floor(rng() * live.length)]; x = q.x + (rng() - 0.5) * 0.3; y = q.y + (rng() - 0.5) * 0.3; }
      else [x, y] = randomSpot(0.05);
      S.stal.push({ x, y, t0: S.t, hit: S.t + CAVE.ST_WARN, done: false });
      S.nextSt = S.t + (3.2 - 2.1 * L) * (0.75 + rng() * 0.5);
    }
    if (S.t >= S.nextDr) {
      const [x, y] = randomSpot(-0.2);
      S.drops.push({ x, y, t0: S.t, hit: S.t + CAVE.DR_WARN, done: false });
      S.nextDr = S.t + (0.75 - 0.4 * L) * (0.6 + rng() * 0.8);
    }
    if (S.t >= S.nextWave) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const [dx, dy] = dirs[Math.floor(rng() * 4)];
      // 물결 띠: 잎 바깥에서 시작해 반대편까지 지나감
      const span = dx ? maxx - minx : maxy - miny, s0 = (dx ? (dx > 0 ? minx : -maxx) : (dy > 0 ? miny : -maxy)) - 0.4;
      S.waves.push({ dx, dy, t0: S.t, go: S.t + CAVE.WAVE_WARN, s0, span: span + 0.8, power: 1 + 0.6 * L });
      ev({ type: 'waveWarn', dx, dy });
      S.nextWave = S.t + CAVE.WAVE_EVERY * (1 - 0.25 * L);
    }
    // ---- 고양이 움직임 ----
    for (const p of players) {
      if (p.out) continue;
      if (p.sinkT >= 0) { p.sinkT += dt; if (p.sinkT >= CAVE.SINK_T) { p.out = true; } continue; }
      const inp = inputs[p.kind] || {};
      p.stun = Math.max(0, p.stun - dt); p.pushCD = Math.max(0, p.pushCD - dt);
      const air = p.jumpT >= 0;
      let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
      if (p.stun > 0) { ix = 0; iy = 0; }
      const k = Math.min(1, CAVE.ACCEL * dt * (air ? 0.5 : 1));
      p.vx += (ix * CAVE.SPEED - p.vx) * k; p.vy += (iy * CAVE.SPEED - p.vy) * k;
      if (Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
      // 밀림 속도(맞음·밀침·물결)는 따로, 마찰로 줄어듦
      const f = Math.exp(-CAVE.FRICTION * dt * (air ? 0.3 : 1)); p.kx *= f; p.ky *= f;
      p.x += (p.vx + p.kx) * dt; p.y += (p.vy + p.ky) * dt;
      // 점프
      if (inp.jump && !air && p.stun <= 0) { p.jumpT = 0; ev({ type: 'jump', who: p.kind }); }
      if (p.jumpT >= 0) { p.jumpT += dt; const q = p.jumpT / CAVE.JUMP_T; p.z = CAVE.JUMP_H * 4 * q * (1 - q); if (q >= 1) { p.jumpT = -1; p.z = 0; ev({ type: 'land', who: p.kind }); } }
      if (p.startle >= 0) { p.startle += dt; const q = p.startle / CAVE.DR_STUN; p.z = Math.max(p.z, 0.14 * 4 * q * (1 - q)); if (q >= 1) { p.startle = -1; if (p.jumpT < 0) p.z = 0; } }
      // 냥! 밀치기
      if (inp.push && p.pushCD <= 0 && p.stun <= 0) {
        p.pushCD = CAVE.PUSH_CD; p.pushT = S.t; ev({ type: 'push', who: p.kind });
        for (const q of players) {
          if (q === p || q.out || q.sinkT >= 0) continue;
          const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
          if (d > CAVE.PUSH_RANGE || d < 1e-6) continue;
          const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - p.face), Math.cos(Math.atan2(dy, dx) - p.face)));
          if (ang > 1.1) continue;
          q.kx += (dx / d) * CAVE.PUSH_V; q.ky += (dy / d) * CAVE.PUSH_V; q.stun = Math.max(q.stun, 0.25); q.hitT = S.t;
          ev({ type: 'pushHit', who: p.kind, target: q.kind, x: q.x, y: q.y });
        }
      }
    }
    // 고양이끼리 겹치지 않게 살짝 밀어냄
    for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j];
      if (a.out || b.out || a.sinkT >= 0 || b.sinkT >= 0 || Math.abs(a.z - b.z) > 0.15) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = CAVE.R * 2;
      if (d < m && d > 1e-6) { const o = (m - d) / 2; a.x -= (dx / d) * o; a.y -= (dy / d) * o; b.x += (dx / d) * o; b.y += (dy / d) * o; }
    }
    // ---- 종유석 ----
    for (const s of S.stal) {
      if (s.done || S.t < s.hit) continue;
      s.done = true;
      for (const p of players) {
        if (p.out || p.sinkT >= 0) continue;
        const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
        if (d < CAVE.ST_R + CAVE.R) {
          const n = d > 1e-4 ? [dx / d, dy / d] : [Math.cos(p.face), Math.sin(p.face)];
          p.kx += n[0] * CAVE.ST_V; p.ky += n[1] * CAVE.ST_V; p.stun = CAVE.ST_STUN; p.hits++; p.hitT = S.t;
          ev({ type: 'stalHit', who: p.kind });
        }
      }
      const inLeaf = inLeafPoly(s.x, s.y);
      if (inLeaf) S.holes.push({ x: s.x, y: s.y, r: CAVE.ST_HOLE, t: S.t });
      ev({ type: 'stal', x: s.x, y: s.y, hole: inLeaf });
    }
    // ---- 물방울 ----
    for (const s of S.drops) {
      if (s.done || S.t < s.hit) continue;
      s.done = true;
      for (const p of players) {
        if (p.out || p.sinkT >= 0) continue;
        const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
        if (d < CAVE.DR_R + CAVE.R) {
          const a = d > 1e-4 ? Math.atan2(dy, dx) : rng() * Math.PI * 2;
          p.kx += Math.cos(a) * CAVE.DR_V; p.ky += Math.sin(a) * CAVE.DR_V; p.stun = Math.max(p.stun, CAVE.DR_STUN); p.startle = 0; p.hits++; p.hitT = S.t;
          ev({ type: 'dropHit', who: p.kind });
        }
      }
      ev({ type: 'drop', x: s.x, y: s.y, onLeaf: onLeaf(s.x, s.y) });
    }
    // ---- 물결 ----
    for (const w of S.waves) {
      if (S.t < w.go || w.done) continue;
      const s = w.s0 + (S.t - w.go) * CAVE.WAVE_SPEED;
      if (s > w.s0 + w.span) { w.done = true; continue; }
      w.s = s;
      for (const p of players) {
        if (p.out || p.sinkT >= 0 || p.z > 0.06) continue;
        const ps = w.dx ? p.x * w.dx : p.y * w.dy;
        if (ps > s - CAVE.WAVE_BAND && ps < s) {
          const v = CAVE.WAVE_V * w.power;
          if ((p.kx * w.dx + p.ky * w.dy) < v * 0.8) { p.kx += w.dx * v * 0.35; p.ky += w.dy * v * 0.35; }
          p.stun = Math.max(p.stun, 0.15);
          if (!p.wetT || S.t - p.wetT > 0.6) { p.wetT = S.t; p.hits += 0.5; ev({ type: 'waveHit', who: p.kind }); }
        }
      }
    }
    // ---- 빠짐 ----
    for (const p of players) {
      if (p.out || p.sinkT >= 0 || p.z > 0.02) continue;
      if (!onLeaf(p.x, p.y)) { p.sinkT = 0; S.outOrder.push(p.kind); ev({ type: 'splash', who: p.kind, x: p.x, y: p.y }); }
    }
    if (S.t >= S.dur || alive().length <= (players.length > 1 ? 1 : 0)) {
      S.over = true;
      ev({ type: 'over' });
    }
  }
  /** 등수(1등부터) */
  function ranking() {
    const live = players.filter((p) => !p.out && p.sinkT < 0).sort((a, b) => a.hits - b.hits || rng() - 0.5).map((p) => p.kind);
    return [...live, ...S.outOrder.slice().reverse()];
  }
  return { S, step, ranking, onLeaf, bridge, rng, inPoly: (x, y) => inPoly(x, y, P), edgeDist: (x, y) => edgeDist(x, y, P), randomSpot };
}

/** 컴퓨터 고양이: 그림자·구멍·가장자리를 피하고, 물결이 오면 점프, 가끔 밀침 */
export function botInput(C, kind, mem) {
  const S = C.S, p = S.players.find((q) => q.kind === kind);
  if (!p || p.out || p.sinkT >= 0) return {};
  mem.wander ||= C.randomSpot(0.5); mem.tNext ||= 0; mem.skill ??= 0.6 + C.rng() * 0.3;
  if (S.t > mem.tNext || Math.hypot(mem.wander[0] - p.x, mem.wander[1] - p.y) < 0.15) { mem.wander = C.randomSpot(0.5); mem.tNext = S.t + 2 + C.rng() * 3; }
  let gx = mem.wander[0] - p.x, gy = mem.wander[1] - p.y;
  const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
  let ax = gx * 0.6, ay = gy * 0.6;
  const away = (x, y, r, w) => { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d < r) { const k = w * (1 - d / r) / Math.max(d, 0.05); ax += dx * k; ay += dy * k; } };
  for (const s of S.stal) if (!s.done && S.t > s.t0 + 0.15 * (1.2 - mem.skill)) away(s.x, s.y, CAVE.ST_R + 0.35, 4);
  for (const s of S.drops) if (!s.done) away(s.x, s.y, CAVE.DR_R + 0.2, 1.2 * mem.skill);
  for (const h of S.holes) away(h.x, h.y, h.r + 0.35, 5);
  for (const q of S.players) if (q !== p && !q.out) away(q.x, q.y, 0.35, 0.6);
  // 가장자리면 안쪽으로
  const ed = C.edgeDist(p.x, p.y);
  if (ed < 0.45) { const k = (0.45 - ed) * 6; ax += -p.x * k; ay += -p.y * k; }
  // 0.35초 뒤 자리가 물이면 반대로 (밀려가는 중이면 거슬러 걸음)
  const fx = p.x + (p.vx + p.kx) * 0.35, fy = p.y + (p.vy + p.ky) * 0.35;
  if (!C.onLeaf(fx, fy)) { ax -= (p.vx + p.kx) * 3 + p.x * 0.5; ay -= (p.vy + p.ky) * 3 + p.y * 0.5; }
  const m = Math.hypot(ax, ay) || 1;
  const out = { x: ax / m, y: ay / m };
  // 물결이 다가오면 점프
  for (const w of S.waves) {
    if (w.done || S.t < w.go || w.s === undefined) continue;
    const ps = w.dx ? p.x * w.dx : p.y * w.dy, gap = w.s - ps;
    if (gap > -0.35 && gap < 0.02 && C.rng() < mem.skill * 0.5) out.jump = true;
  }
  // 앞에 고양이가 있고 그 고양이가 가장자리 가까우면 가끔 밀침
  for (const q of S.players) {
    if (q === p || q.out || q.sinkT >= 0) continue;
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
    if (d < CAVE.PUSH_RANGE * 0.9 && C.edgeDist(q.x, q.y) < 0.5 && C.rng() < 0.006) { out.x = dx / d; out.y = dy / d; out.push = true; }
  }
  return out;
}
