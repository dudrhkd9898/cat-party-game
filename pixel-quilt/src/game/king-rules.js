// 1대3 미니게임 "왕을 잡아라" 규칙 (화면과 따로, 2026-12-06 2판 — 기획서 9장)
// 좌표는 마당 가운데 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽).
// - 왕 1마리: 몸 1.5배, 빠름. 등에 바구니(생선 3마리). 냥!을 꾹 누르면 멈춰 서서 돌아보며 힘을 모으고(방어 자세), 떼면 돌진.
// - 사냥꾼 3마리: 냥!을 누르면 0.2초 웅크렸다가(방향 고정) 덮침. **왕 등 뒤(좌우 60° 안)에서 덮쳐야** 바구니에서 생선 1마리를 빼 감. 앞·옆이면 툭 튕겨 나감.
// - 60초 안에 생선 3마리를 다 빼 가면 사냥꾼 승리, 하나라도 남으면 왕 승리.
// - 장애물(고리 모양 배치, 막다른 구석 없음):
//   낮은 담 = 왕만 폴짝 넘고 사냥꾼은 돌아가야 함, 왕이 3번 넘으면 부서짐
//   트램폴린 방석 = 밟으면 높이 튀어 약 1.1m 날아감(공중에서는 잡지도 잡히지도 않음)
//   스크래처 기둥 = 옆에서 냥!을 누르면 반대쪽으로 쓰러져 길을 4초 막고, 깔린 고양이는 어질어질
//   고양이 문 터널 = 한쪽 문으로 들어가면 반대편 문으로 나옴
import { makeRng } from './board-rules.js';

export const KING = {
  DUR: 60, W: 4.4, H: 2.6, FISH: 3,
  R: 0.12, KING_R: 0.18, SPEED: 1.2, KING_SPEED: 1.35, ACCEL: 10, FRICTION: 5, KING_TURN: 8,
  GUARD_SPEED: 0.25, BACK_CONE: Math.PI / 3,
  POUNCE_V: 3.6, POUNCE_T: 0.25, POUNCE_CD: 2.0, WIND: 0.2, BLOCK_V: 1.8,
  DASH_V: 2.4, DASH_V_MAX: 4.4, DASH_T: 0.25, DASH_CD: 2.0, DASH_HIT_V: 2.2,
  SAFE_T: 2.0, SHAKE_R: 0.7, SHAKE_V: 2.6,
  WALL_HP: 3, WALL_T: 0.06, HOP_T: 0.3,
  PAD_R: 0.15, AIR_T: 0.6, AIR_V: 1.9, PAD_CD: 1.0,
  PILLAR_R: 0.07, PILLAR_LEN: 0.9, PILLAR_REACH: 0.32, FALL_T: 0.25, DOWN_T: 4, PILLAR_CD: 3, SQUASH_T: 1.2,
  DOOR_R: 0.14, DOOR_CD: 1.5,
};
// 예전 이름 (첫 판 화면과 호환)
KING.NEED = KING.FISH;

/** 상자·화분 (동그라미 충돌) */
export const OBSTACLES = [
  { x: 0.0, y: 0.25, r: 0.17, kind: 'box' },
  { x: -1.55, y: 0.35, r: 0.11, kind: 'pot' },
  { x: 1.55, y: -0.35, r: 0.11, kind: 'pot' },
  { x: 0.0, y: -0.95, r: 0.11, kind: 'pot' },
];
/** 낮은 담 (선분) */
export const WALLS = [
  { ax: -0.95, ay: -0.3, bx: -0.95, by: 0.75 },
  { ax: 0.95, ay: -0.75, bx: 0.95, by: 0.3 },
  { ax: -0.45, ay: -0.55, bx: 0.45, by: -0.55 },
];
/** 스크래처 기둥 */
export const PILLARS = [{ x: -0.45, y: 0.65 }, { x: 0.5, y: 0.75 }, { x: -1.6, y: -0.55 }, { x: 1.6, y: 0.6 }];
/** 트램폴린 방석 */
export const PADS = [{ x: -1.85, y: 0.95 }, { x: 1.85, y: -0.95 }, { x: 0.0, y: 0.95 }];
/** 고양이 문 터널 (두 문이 이어짐) */
export const DOORS = [{ x: -2.05, y: -1.15 }, { x: 2.05, y: 1.15 }];

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** 점과 선분 사이 */
function segPt(px, py, ax, ay, bx, by) {
  const sx = bx - ax, sy = by - ay, l2 = sx * sx + sy * sy || 1e-9;
  const u = Math.max(0, Math.min(1, ((px - ax) * sx + (py - ay) * sy) / l2));
  const cx = ax + sx * u, cy = ay + sy * u;
  return { d: Math.hypot(px - cx, py - cy), cx, cy, u };
}
/** 두 선분이 엇갈리는지 */
export function segCross(ax, ay, bx, by, cx, cy, dx, dy) {
  const o = (px, py, qx, qy, rx, ry) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return o(ax, ay, bx, by, cx, cy) !== o(ax, ay, bx, by, dx, dy) && o(cx, cy, dx, dy, ax, ay) !== o(cx, cy, dx, dy, bx, by);
}

export function createKing(king, hunters, { seed = Date.now(), dur = KING.DUR } = {}) {
  const rng = makeRng(seed);
  const hw = KING.W / 2, hh = KING.H / 2;
  const mk = (kind, isKing, x, y) => ({ kind, king: isKing, x, y, vx: 0, vy: 0, kx: 0, ky: 0, face: isKing ? Math.PI : 0, r: isKing ? KING.KING_R : KING.R,
    stun: 0, cd: 0, actT: -9, act: 0, windT: -1, safe: 0, tags: 0, air: null, padCd: 0, doorCd: 0, hopT: -9, guard: false });
  const players = [mk(king, true, 1.4, 0)];
  hunters.forEach((k, i) => players.push(mk(k, false, -1.6, (i - 1) * 0.6)));
  const walls = WALLS.map((w) => ({ ...w, hp: KING.WALL_HP, broken: false }));
  const pillars = PILLARS.map((p) => ({ ...p, state: 'up', ang: 0, t: -9, ready: 0 }));
  const S = { t: 0, dur, players, tags: 0, fish: KING.FISH, events: [], over: false, kingWin: null, king, hunters: hunters.slice(), walls, pillars, pads: PADS, doors: DOORS };
  const ev = (e) => S.events.push({ t: S.t, ...e });
  const K = () => players[0];
  /** 쓰러진 기둥이 가로막는 선분 */
  const pillarSeg = (q) => ({ ax: q.x, ay: q.y, bx: q.x + Math.cos(q.ang) * KING.PILLAR_LEN, by: q.y + Math.sin(q.ang) * KING.PILLAR_LEN });
  function topple(q, by) {
    q.state = 'falling'; q.t = S.t; q.ang = Math.atan2(q.y - by.y, q.x - by.x);
    ev({ type: 'topple', who: by.kind, x: q.x, y: q.y, ang: q.ang });
  }
  /** 냥!을 눌렀을 때 바로 옆에 선 기둥이 있으면 기둥을 밀어 쓰러뜨림(덮치기·돌진 대신) */
  function tryTopple(p) {
    for (const q of pillars) {
      if (q.state === 'up' && S.t >= q.ready && Math.hypot(p.x - q.x, p.y - q.y) < KING.PILLAR_REACH + p.r) { topple(q, p); p.cd = 0.6; return true; }
    }
    return false;
  }

  /** inputs[kind] = {x, y, push(누른 순간/뗀 순간 true), charge 0~1, aim(선택: 방향 각도), guard(왕: 방어 자세)} */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    const k = K();
    // 기둥 상태
    for (const q of pillars) {
      if (q.state === 'falling' && S.t - q.t >= KING.FALL_T) {
        q.state = 'down'; q.t = S.t;
        const sg = pillarSeg(q);
        for (const p of players) {
          if (p.air) continue;
          if (segPt(p.x, p.y, sg.ax, sg.ay, sg.bx, sg.by).d < p.r + KING.PILLAR_R + 0.02 && Math.hypot(p.x - q.x, p.y - q.y) > 0.15) {
            p.stun = Math.max(p.stun, KING.SQUASH_T); p.windT = -1; ev({ type: 'squash', who: p.kind });
          }
        }
      } else if (q.state === 'down' && S.t - q.t >= KING.DOWN_T) {
        q.state = 'up'; q.ready = S.t + KING.PILLAR_CD; ev({ type: 'rise', x: q.x, y: q.y });
      }
    }
    for (const p of players) {
      const inp = inputs[p.kind] || {};
      p.stun = Math.max(0, p.stun - dt); p.cd = Math.max(0, p.cd - dt); p.safe = Math.max(0, p.safe - dt);
      p.padCd = Math.max(0, p.padCd - dt); p.doorCd = Math.max(0, p.doorCd - dt);
      // 공중(트램폴린): 조작 없이 날아감
      if (p.air) {
        p.x += p.air.vx * dt; p.y += p.air.vy * dt;
        p.x = Math.max(-hw + p.r, Math.min(hw - p.r, p.x)); p.y = Math.max(-hh + p.r, Math.min(hh - p.r, p.y));
        if (S.t - p.air.t0 >= KING.AIR_T) { p.air = null; p.padCd = KING.PAD_CD; p.vx *= 0.3; p.vy *= 0.3; ev({ type: 'land', who: p.kind }); }
        continue;
      }
      let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
      if (p.stun > 0) ix = iy = 0;
      p.guard = !!(p.king && inp.guard && p.stun <= 0);
      const acting = S.t - p.actT < (p.king ? KING.DASH_T : KING.POUNCE_T);
      const sp = (p.king ? KING.KING_SPEED : KING.SPEED) * (p.windT >= 0 ? 0.15 : 1) * (p.guard ? KING.GUARD_SPEED / KING.KING_SPEED : 1);
      if (!acting) {
        const a = Math.min(1, KING.ACCEL * dt);
        p.vx += (ix * sp - p.vx) * a; p.vy += (iy * sp - p.vy) * a;
        if (Math.hypot(ix, iy) > 0.15 && p.windT < 0) {   // 웅크린 동안은 방향 고정
          const want = Math.atan2(iy, ix);
          if (p.king) { const d = wrap(want - p.face), mx = KING.KING_TURN * dt; p.face = wrap(p.face + Math.max(-mx, Math.min(mx, d))); }   // 왕은 천천히 돎(뒤를 지키려면 미리 돌아봐야 함)
          else p.face = want;
        }
      }
      // 사냥꾼 덮치기: 0.35초 웅크렸다가(예고) 튀어나감. 기둥 옆이면 기둥을 쓰러뜨림
      if (!p.king && inp.push && p.cd <= 0 && p.stun <= 0 && p.windT < 0 && !tryTopple(p)) {
        if (inp.aim !== undefined) p.face = inp.aim;
        p.windT = S.t; p.cd = KING.POUNCE_CD + KING.WIND;
        ev({ type: 'crouch', who: p.kind });
      }
      if (!p.king && p.windT >= 0 && S.t - p.windT >= KING.WIND) {
        p.windT = -1;
        if (p.stun <= 0) {
          if (inp.aim !== undefined) p.face = inp.aim;
          p.actT = S.t; p.vx = Math.cos(p.face) * KING.POUNCE_V; p.vy = Math.sin(p.face) * KING.POUNCE_V; p.act = KING.POUNCE_V;
          ev({ type: 'pounce', who: p.kind });
        }
      }
      // 왕 돌진 (기둥 옆이면 기둥을 쓰러뜨림)
      if (p.king && inp.push && p.cd <= 0 && p.stun <= 0 && !tryTopple(p)) {
        if (inp.aim !== undefined) p.face = inp.aim;
        p.actT = S.t; p.cd = KING.DASH_CD;
        const v = KING.DASH_V + (KING.DASH_V_MAX - KING.DASH_V) * Math.min(1, inp.charge || 0);
        p.vx = Math.cos(p.face) * v; p.vy = Math.sin(p.face) * v; p.act = v;
        ev({ type: 'dash', who: p.kind });
      }
      const f = Math.exp(-KING.FRICTION * dt); p.kx *= f; p.ky *= f;
      const ox = p.x, oy = p.y;
      p.x += (p.vx + p.kx) * dt; p.y += (p.vy + p.ky) * dt;
      // 바깥 울타리
      if (Math.abs(p.x) > hw - p.r) { p.x = Math.sign(p.x) * (hw - p.r); p.kx = 0; }
      if (Math.abs(p.y) > hh - p.r) { p.y = Math.sign(p.y) * (hh - p.r); p.ky = 0; }
      // 상자·화분
      for (const o of OBSTACLES) {
        const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy), mm = o.r + p.r;
        if (d < mm && d > 1e-6) { p.x = o.x + (dx / d) * mm; p.y = o.y + (dy / d) * mm; }
      }
      // 낮은 담: 왕은 넘어감(넘을 때마다 금, 3번이면 부서짐), 사냥꾼은 막힘
      for (const w of walls) {
        if (w.broken) continue;
        if (p.king) {
          if (segCross(ox, oy, p.x, p.y, w.ax, w.ay, w.bx, w.by)) {
            w.hp--; p.hopT = S.t;
            ev({ type: 'hop', who: p.kind, hp: w.hp, wall: walls.indexOf(w) });
            if (w.hp <= 0) { w.broken = true; ev({ type: 'break', wall: walls.indexOf(w) }); }
          }
          continue;
        }
        const s = segPt(p.x, p.y, w.ax, w.ay, w.bx, w.by), mm = p.r + KING.WALL_T / 2;
        if (s.d < mm) {
          let nx = p.x - s.cx, ny = p.y - s.cy;
          if (s.d < 1e-6) { nx = ox - s.cx; ny = oy - s.cy; }
          const nl = Math.hypot(nx, ny) || 1;
          p.x = s.cx + (nx / nl) * mm; p.y = s.cy + (ny / nl) * mm;
        }
      }
      // 기둥: 서 있으면 동그라미, 쓰러졌으면 막대
      for (const q of pillars) {
        if (q.state === 'up' || q.state === 'falling') {
          const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy), mm = KING.PILLAR_R + p.r;
          if (d < mm && d > 1e-6) { p.x = q.x + (dx / d) * mm; p.y = q.y + (dy / d) * mm; }
        } else {
          const sg = pillarSeg(q), s = segPt(p.x, p.y, sg.ax, sg.ay, sg.bx, sg.by), mm = p.r + KING.PILLAR_R;
          if (s.d < mm && s.d > 1e-6) { p.x = s.cx + ((p.x - s.cx) / s.d) * mm; p.y = s.cy + ((p.y - s.cy) / s.d) * mm; }
        }
      }
      // 트램폴린
      for (const pd of PADS) {
        if (p.padCd <= 0 && Math.hypot(p.x - pd.x, p.y - pd.y) < KING.PAD_R) {
          const spd = Math.hypot(p.vx, p.vy), a = spd > 0.2 ? Math.atan2(p.vy, p.vx) : p.face;
          p.air = { t0: S.t, vx: Math.cos(a) * KING.AIR_V, vy: Math.sin(a) * KING.AIR_V, x0: p.x, y0: p.y };
          p.windT = -1; p.face = a;
          ev({ type: 'bounce', who: p.kind, x: pd.x, y: pd.y });
          break;
        }
      }
      // 고양이 문 터널
      if (p.doorCd <= 0) {
        for (let i = 0; i < DOORS.length; i++) {
          const d = DOORS[i];
          if (Math.hypot(p.x - d.x, p.y - d.y) < KING.DOOR_R) {
            const o = DOORS[1 - i], ax = -Math.sign(o.x) * 0.18, ay = -Math.sign(o.y) * 0.18;
            p.x = o.x + ax; p.y = o.y + ay; p.doorCd = KING.DOOR_CD;
            ev({ type: 'door', who: p.kind, from: i, to: 1 - i });
            break;
          }
        }
      }
    }
    // 사냥꾼 덮치기 → 등 뒤면 생선, 아니면 튕김 / 왕 돌진 → 튕겨 냄
    const kDash = S.t - k.actT < KING.DASH_T;
    for (const h of players) {
      if (h.king || h.air || k.air) continue;
      const d = Math.hypot(h.x - k.x, h.y - k.y);
      if (S.t - h.actT < KING.POUNCE_T && d < h.r + k.r && h.stun <= 0) {
        const fromBack = Math.abs(wrap(Math.atan2(h.y - k.y, h.x - k.x) - (k.face + Math.PI))) <= KING.BACK_CONE;
        h.actT = -9;
        if (k.safe > 0) { h.vx *= 0.2; h.vy *= 0.2; continue; }
        if (!fromBack) {
          const nx = (h.x - k.x) / (d || 1), ny = (h.y - k.y) / (d || 1);
          h.kx += nx * KING.BLOCK_V; h.ky += ny * KING.BLOCK_V; h.stun = 0.35; h.vx = h.vy = 0;
          ev({ type: 'block', who: h.kind });
          continue;
        }
        h.tags++; S.tags++; S.fish--; k.safe = KING.SAFE_T; h.vx *= 0.2; h.vy *= 0.2;
        ev({ type: 'tag', who: h.kind, n: S.tags, fish: S.fish });
        if (S.fish <= 0) return finish(false);
        // 생선을 뺏긴 왕이 털을 부풀려 둘레 사냥꾼을 밀어냄 → 다시 도망칠 틈
        for (const q of players) {
          if (q.king || q.air) continue;
          const qx = q.x - k.x, qy = q.y - k.y, qd = Math.hypot(qx, qy) || 0.01;
          if (qd < KING.SHAKE_R) { q.kx += (qx / qd) * KING.SHAKE_V; q.ky += (qy / qd) * KING.SHAKE_V; q.stun = 0.8; q.windT = -1; }
        }
      }
      if (kDash && d < h.r + k.r + 0.02 && h.stun <= 0) {
        const nx = (h.x - k.x) / (d || 1), ny = (h.y - k.y) / (d || 1);
        h.kx += nx * KING.DASH_HIT_V; h.ky += ny * KING.DASH_HIT_V; h.stun = 0.5; h.windT = -1;
        ev({ type: 'bonk', who: k.kind, target: h.kind });
      }
    }
    // 서로 겹치지 않게 (공중에 뜬 고양이는 빼고)
    for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j];
      if (a.air || b.air) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), mm = a.r + b.r;
      if (d < mm && d > 1e-6) { const o = (mm - d) / 2; a.x -= (dx / d) * o; a.y -= (dy / d) * o; b.x += (dx / d) * o; b.y += (dy / d) * o; }
    }
    if (S.t >= S.dur) finish(true);
  }
  function finish(kingWin) { S.over = true; S.kingWin = kingWin; ev({ type: 'over', kingWin }); }
  /** 결과: 사냥꾼은 생선 많이 가져간 순 (tags = 가져간 생선 수) */
  function result() {
    const hs = players.filter((p) => !p.king).sort((a, b) => b.tags - a.tags).map((p) => p.kind);
    return { kingWin: S.kingWin, king: S.king, hunters: hs, tags: Object.fromEntries(players.filter((p) => !p.king).map((p) => [p.kind, p.tags])), total: S.tags, fishLeft: S.fish };
  }
  return { S, step, result, rng, pillarSeg };
}

/** 선분 a→b를 가로막는 것(멀쩡한 담, 쓰러진 기둥)이 있으면 그것 */
function blocker(G, ax, ay, bx, by, forKing) {
  if (!forKing) for (const w of G.S.walls) if (!w.broken && segCross(ax, ay, bx, by, w.ax, w.ay, w.bx, w.by)) return w;
  for (const q of G.S.pillars) if (q.state === 'down') { const s = G.pillarSeg(q); if (segCross(ax, ay, bx, by, s.ax, s.ay, s.bx, s.by)) return s; }
  return null;
}

/** 컴퓨터 고양이 손맛 값 (시뮬레이션으로 맞춤) */
export const BOT = { LAG0: 0.25, LAG1: 0.25, CONE_K: 1.0, POUNCE_P: 0.15, GUARD_P: 0.4, AIM_N: 0.5, DODGE_P: 0.15, NEARDASH_P: 0.02 };
/** 컴퓨터 고양이 */
export function kingBot(G, kind, mem) {
  const { LAG0, LAG1, CONE_K, POUNCE_P, GUARD_P, AIM_N, DODGE_P, NEARDASH_P } = BOT;
  const S = G.S, p = S.players.find((q) => q.kind === kind), k = S.players[0];
  mem.skill ??= 0.6 + G.rng() * 0.3;
  const hw = KING.W / 2, hh = KING.H / 2;
  const out = {};
  if (p.air) return out;
  const hunters = S.players.filter((q) => !q.king);
  if (p.king) {
    let near = 9, nearH = null;
    for (const h of hunters) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < near) { near = d; nearH = h; } }
    // 방어 자세: 등 뒤로 다가온(또는 웅크린) 사냥꾼을 돌아봄
    if (nearH && near < 0.6 && !nearH.air && S.t >= (mem.guardRoll || 0)) {
      mem.guardRoll = S.t + 0.6;   // 0.6초마다 한 번만 정함(사람처럼 늘 막지는 못함)
      const toH = Math.atan2(nearH.y - p.y, nearH.x - p.x);
      const behind = Math.abs(wrap(toH - (p.face + Math.PI))) < 1.3;
      if ((behind || nearH.windT >= 0) && G.rng() < GUARD_P * mem.skill) {
        mem.guardUntil = S.t + 0.3 + G.rng() * 0.3; mem.guardAt = nearH.kind;
      }
    }
    if (mem.guardUntil > S.t) {
      const h = S.players.find((q) => q.kind === mem.guardAt);
      const toH = Math.atan2(h.y - p.y, h.x - p.x);
      out.x = Math.cos(toH) * 0.5; out.y = Math.sin(toH) * 0.5; out.guard = true;
      return out;
    }
    // 16방향 중 0.4초 뒤 자리가 가장 안전한 쪽으로
    let best = -1e9, bx = 0, by = 0;
    const look = 0.3 + mem.skill * 0.1;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a);
      const nx = Math.max(-hw + p.r, Math.min(hw - p.r, p.x + cx * KING.KING_SPEED * look));
      const ny = Math.max(-hh + p.r, Math.min(hh - p.r, p.y + cy * KING.KING_SPEED * look));
      const ds = [];
      for (const h of hunters) {
        const hx = h.x + h.vx * look * 0.6, hy = h.y + h.vy * look * 0.6;
        let d = Math.hypot(nx - hx, ny - hy);
        if (blocker(G, hx, hy, nx, ny, false)) d += 0.6;   // 담 너머면 사냥꾼이 돌아와야 함
        ds.push(d);
      }
      ds.sort((a, b) => a - b);
      let sc = ds[0] + 0.3 * (ds[1] ?? ds[0]) + 0.1 * (ds[2] ?? ds[0]);
      const wx = hw - Math.abs(nx), wy = hh - Math.abs(ny);
      sc -= 4 * Math.max(0, 0.45 - wx) + 4 * Math.max(0, 0.45 - wy);
      for (const o of [...OBSTACLES, ...S.pillars.filter((q) => q.state !== 'down').map((q) => ({ x: q.x, y: q.y, r: KING.PILLAR_R }))]) {
        const s = segPt(o.x, o.y, p.x, p.y, nx, ny), od = s.d - o.r - p.r;
        if (od < 0.12) sc -= (0.12 - od) * 8;
      }
      if (blocker(G, p.x, p.y, nx, ny, true)) sc -= 1;
      for (const d of DOORS) if (near < 0.9 && Math.hypot(nx - d.x, ny - d.y) < 0.35 && p.doorCd <= 0) sc += 0.5;   // 몰리면 문으로
      for (const h of hunters) {   // 웅크린 사냥꾼이 덮칠 줄 근처는 피함
        if (h.windT < 0) continue;
        const qx = p.x + cx * KING.KING_SPEED * 0.3, qy = p.y + cy * KING.KING_SPEED * 0.3;
        const ux = Math.cos(h.face), uy = Math.sin(h.face), rx = qx - h.x, ry = qy - h.y;
        const along = Math.max(0, Math.min(0.6, rx * ux + ry * uy)), off = Math.hypot(rx - ux * along, ry - uy * along);
        if (off < 0.45) sc -= (0.45 - off) * 15 * mem.skill;
      }
      sc += (cx * (mem.dx ?? 0) + cy * (mem.dy ?? 0)) * 0.25;
      sc += (G.rng() - 0.5) * (1 - mem.skill) * 0.3;
      if (sc > best) { best = sc; bx = cx; by = cy; }
    }
    mem.dx ??= bx; mem.dy ??= by;
    mem.dx += (bx - mem.dx) * 0.2; mem.dy += (by - mem.dy) * 0.2;
    const ml = Math.hypot(mem.dx, mem.dy) || 1;
    out.x = mem.dx / ml; out.y = mem.dy / ml;
    // 기둥 너머에 사냥꾼이 있으면 기둥을 쓰러뜨림
    for (const q of S.pillars) {
      if (q.state !== 'up' || S.t < q.ready || p.cd > 0 || Math.hypot(p.x - q.x, p.y - q.y) > KING.PILLAR_REACH + p.r) continue;
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      if (hunters.some((h) => Math.hypot(h.x - q.x, h.y - q.y) < KING.PILLAR_LEN && Math.abs(wrap(Math.atan2(h.y - q.y, h.x - q.x) - a)) < 0.5) && G.rng() < 0.3 * mem.skill) { out.push = true; return out; }
    }
    // 웅크린 사냥꾼이 가까우면 옆으로 돌진해 피하기
    const crouch = hunters.find((h) => h.windT >= 0 && Math.hypot(h.x - p.x, h.y - p.y) < 0.75);
    if (crouch && p.cd <= 0 && !mem.dodged?.has(crouch.windT) && G.rng() < DODGE_P * mem.skill) {
      (mem.dodged ??= new Set()).add(crouch.windT);
      out.push = true; out.charge = 0.5; out.aim = Math.atan2(out.y, out.x);
      return out;
    }
    if (near < 0.45 && p.cd <= 0 && G.rng() < NEARDASH_P * mem.skill) { out.push = true; out.charge = 0.7; out.aim = Math.atan2(out.y, out.x); }
    return out;
  }
  // 사냥꾼: 하나는 왕 등 뒤로, 둘은 앞을 막으러(몰아넣기)
  const idx = hunters.indexOf(p);
  const back = k.face + Math.PI;
  let tx, ty;
  const d = Math.hypot(k.x - p.x, k.y - p.y);
  if (idx === 0 || d < 0.7) { tx = k.x + Math.cos(back) * 0.32; ty = k.y + Math.sin(back) * 0.32; }
  else { const a = Math.atan2(k.vy, k.vx) + (idx === 1 ? 0.9 : -0.9); tx = k.x + k.vx * 0.4 + Math.cos(a) * 0.4; ty = k.y + k.vy * 0.4 + Math.sin(a) * 0.4; }
  // 담·쓰러진 기둥이 가로막으면 가까운 끝으로 돌아감
  const bl = blocker(G, p.x, p.y, tx, ty, false);
  if (bl) {
    const ends = [[bl.ax, bl.ay, bl.bx, bl.by], [bl.bx, bl.by, bl.ax, bl.ay]].map(([ex, ey, fx, fy]) => {
      const ux = ex - fx, uy = ey - fy, ul = Math.hypot(ux, uy) || 1, wx = ex + (ux / ul) * 0.25, wy = ey + (uy / ul) * 0.25;
      return { wx, wy, cost: Math.hypot(wx - p.x, wy - p.y) + Math.hypot(tx - wx, ty - wy) };
    }).sort((a, b) => a.cost - b.cost);
    tx = ends[0].wx; ty = ends[0].wy;
  }
  if (!mem.tgt || S.t >= mem.next || bl) { mem.tgt = [tx, ty]; mem.next = S.t + LAG0 + G.rng() * LAG1; }
  const dx = mem.tgt[0] - p.x, dy = mem.tgt[1] - p.y, dl = Math.hypot(dx, dy) || 1;
  const mag = Math.min(1, dl / 0.15) * (0.8 + 0.2 * mem.skill);
  out.x = (dx / dl) * mag; out.y = (dy / dl) * mag;
  // 덮치기: 왕 등 뒤 쪽에 있을 때 노림
  const fromBack = Math.abs(wrap(Math.atan2(p.y - k.y, p.x - k.x) - back)) < KING.BACK_CONE * CONE_K;
  if (d < 0.5 && fromBack && p.cd <= 0 && p.windT < 0 && k.safe <= 0.3 && !k.air && G.rng() < POUNCE_P * mem.skill) {
    out.push = true;
    // 왕 등(바구니) 쪽, 0.4초 뒤 자리를 노림
    const bkx = k.x + k.vx * 0.4 + Math.cos(back) * 0.1, bky = k.y + k.vy * 0.4 + Math.sin(back) * 0.1;
    out.aim = Math.atan2(bky - p.y, bkx - p.x) + (G.rng() - 0.5) * AIM_N * (1.2 - mem.skill);
  }
  // 기둥 너머에 왕이 있으면 쓰러뜨려 가로막기
  for (const q of S.pillars) {
    if (q.state !== 'up' || S.t < q.ready || p.cd > 0 || Math.hypot(p.x - q.x, p.y - q.y) > KING.PILLAR_REACH + p.r) continue;
    const a = Math.atan2(q.y - p.y, q.x - p.x);
    if (Math.hypot(k.x - q.x, k.y - q.y) < KING.PILLAR_LEN && Math.abs(wrap(Math.atan2(k.y - q.y, k.x - q.x) - a)) < 0.4 && G.rng() < 0.2 * mem.skill) out.push = true;
  }
  return out;
}
