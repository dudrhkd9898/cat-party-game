// 1대3 왕 사냥 미니게임 "덤불 숨바꼭질" 규칙 (화면과 따로, 2026-12-06 첫 판 — 기획서 9장)
// 좌표는 정원 가운데 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽).
// - 왕 1마리: 작고(생쥐 옷) 빠름. 덤불 안에 들어가면 TV에서 사라짐. 왕 휴대폰에만 모든 위치가 보임. 시작 3초는 왕만 움직임.
// - 단서: 10초마다 "찍~" 소리(대략 위치를 넓은 원으로) + 그때 왕이 있는 덤불이 바스락(사용자 결정: 덤불은 찍 소리 날 때만 흔들림),
//   사냥꾼 휴대폰은 왕과 가까울수록 진동이 세짐(near()).
// - 사냥꾼 3마리: 냥! = 앞 뒤지기. 0.3m 안(앞쪽, 아주 가까우면 어느 쪽이든)에 왕이 있으면 덤불 안이어도 "찾았다!". 2초에 한 번.
// - 찾힌 왕은 화들짝 위로 튀어 오르며 둘레 사냥꾼을 2초 얼리고, 내려오면서 펑! 연막 속에 사라짐(찾힌 뒤 3.5초 안 잡힘) → 다시 숨으러 감. 60초 안에 셋이 합쳐 3번 찾으면 사냥꾼 승리, 아니면 왕 승리.
import { makeRng } from './board-rules.js';

export const HIDE = {
  DUR: 60, W: 5.6, H: 3.2, FINDS: 3, HEAD: 3,
  R: 0.12, KING_R: 0.08, SPEED: 1.1, KING_SPEED: 1.7, BUSH_SLOW: 0.6, KING_BUSH_SLOW: 0.9, ACCEL: 10,
  SEARCH_R: 0.3, SEARCH_CONE: 1.0, SEARCH_NEAR: 0.1, SEARCH_CD: 2.0, SEARCH_T: 0.3,
  SAFE_T: 3.5, POP_V: 2.2, JUMP_T: 0.6, DAZE_R: 1.2, DAZE_T: 2.0,
  MEOW_EVERY: 10, MEOW_SPREAD: 0.45, MEOW_R: 0.7,
  NEAR_RANGE: 1.6,
};

/** 덤불 무리: 동그라미 여러 개가 이어진 것. 무리마다 이름(patch) */
export const BUSHES = [
  // 왼쪽 큰 덤불숲 (ㄱ자)
  { x: -2.25, y: 1.0, r: 0.42, patch: 0 }, { x: -1.75, y: 1.1, r: 0.4, patch: 0 }, { x: -1.25, y: 1.15, r: 0.34, patch: 0 },
  { x: -2.3, y: 0.45, r: 0.4, patch: 0 }, { x: -2.25, y: -0.1, r: 0.38, patch: 0 }, { x: -1.85, y: 0.65, r: 0.32, patch: 0 },
  // 오른쪽 큰 덤불숲 (ㄴ자)
  { x: 2.25, y: -1.0, r: 0.42, patch: 1 }, { x: 1.75, y: -1.1, r: 0.4, patch: 1 }, { x: 1.25, y: -1.15, r: 0.34, patch: 1 },
  { x: 2.3, y: -0.45, r: 0.4, patch: 1 }, { x: 2.25, y: 0.1, r: 0.38, patch: 1 }, { x: 1.85, y: -0.65, r: 0.32, patch: 1 },
  // 가운데 길쭉한 덤불
  { x: -0.75, y: 0.15, r: 0.36, patch: 2 }, { x: -0.25, y: 0.05, r: 0.4, patch: 2 }, { x: 0.25, y: -0.05, r: 0.4, patch: 2 }, { x: 0.75, y: -0.15, r: 0.36, patch: 2 },
  // 위 덤불
  { x: 0.55, y: 1.05, r: 0.36, patch: 3 }, { x: 1.0, y: 1.15, r: 0.32, patch: 3 }, { x: 1.4, y: 1.05, r: 0.28, patch: 3 },
  // 아래 덤불
  { x: -0.55, y: -1.05, r: 0.36, patch: 4 }, { x: -1.0, y: -1.15, r: 0.32, patch: 4 }, { x: -1.4, y: -1.05, r: 0.28, patch: 4 },
];
/** 바위·화분 (모두 막힘) */
export const ROCKS = [
  { x: -0.2, y: 1.05, r: 0.14, kind: 'rock' },
  { x: 0.2, y: -1.05, r: 0.12, kind: 'pot' },
  { x: -1.3, y: 0.55, r: 0.11, kind: 'pot' },
  { x: 1.3, y: -0.55, r: 0.13, kind: 'rock' },
  { x: 1.65, y: 0.6, r: 0.11, kind: 'pot' },
  { x: -1.65, y: -0.6, r: 0.12, kind: 'rock' },
];
export const inBush = (x, y, pad = 0) => BUSHES.findIndex((b) => Math.hypot(x - b.x, y - b.y) < b.r - pad);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createHide(king, hunters, { seed = Date.now(), dur = HIDE.DUR } = {}) {
  const rng = makeRng(seed);
  const hw = HIDE.W / 2, hh = HIDE.H / 2;
  const mk = (kind, isKing, x, y) => ({ kind, king: isKing, x, y, vx: 0, vy: 0, face: 0, r: isKing ? HIDE.KING_R : HIDE.R, cd: 0, searchT: -9, safe: 0, finds: 0, hidden: false, daze: 0, jumpT: -9 });
  const side = rng() < 0.5 ? 1 : -1;
  const players = [mk(king, true, 0.2 * side, -0.55)];
  hunters.forEach((k, i) => players.push(mk(k, false, -side * (1.9 - i * 0.05), 1.0 - i * 0.9)));
  const S = { t: 0, dur, players, finds: 0, events: [], over: false, kingWin: null, king, hunters: hunters.slice(), nextMeow: HIDE.MEOW_EVERY, lastRustle: -9, clues: [] };
  const ev = (e) => S.events.push({ t: S.t, ...e });
  const K = () => players[0];
  const clue = (type, x, y, r) => { S.clues.push({ type, x, y, r, t: S.t }); if (S.clues.length > 12) S.clues.shift(); };

  /** inputs[kind] = {x, y, push(누른 순간 true)} */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    const k = K();
    for (const p of players) {
      const inp = inputs[p.kind] || {};
      p.cd = Math.max(0, p.cd - dt); p.safe = Math.max(0, p.safe - dt); p.daze = Math.max(0, p.daze - dt);
      const frozen = !p.king && (S.t < HIDE.HEAD || p.daze > 0);   // 시작 3초·놀란 동안은 사냥꾼이 못 움직임   // 시작 3초는 왕만 움직임
      const airborne = p.king && S.t - p.jumpT < HIDE.JUMP_T;
      let ix = frozen || airborne ? 0 : inp.x || 0, iy = frozen || airborne ? 0 : inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
      const inB = inBush(p.x, p.y) >= 0;
      const sp = (p.king ? HIDE.KING_SPEED : HIDE.SPEED) * (inB ? (p.king ? HIDE.KING_BUSH_SLOW : HIDE.BUSH_SLOW) : 1);   // 작은 생쥐 왕은 덤불을 잘 빠져나감
      const a = Math.min(1, HIDE.ACCEL * dt);
      if (!airborne) { p.vx += (ix * sp - p.vx) * a; p.vy += (iy * sp - p.vy) * a; }
      if (Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
      // 사냥꾼: 뒤지기
      if (!p.king && !frozen && inp.push && p.cd <= 0) {
        p.cd = HIDE.SEARCH_CD; p.searchT = S.t;
        const b = inBush(p.x + Math.cos(p.face) * 0.3, p.y + Math.sin(p.face) * 0.3);
        ev({ type: 'search', who: p.kind, bush: b });
        const dx = k.x - p.x, dy = k.y - p.y, d = Math.hypot(dx, dy);
        const ahead = Math.abs(wrap(Math.atan2(dy, dx) - p.face)) < HIDE.SEARCH_CONE;
        if (k.safe <= 0 && (d < HIDE.SEARCH_NEAR + k.r + p.r || (d < HIDE.SEARCH_R + k.r && ahead))) {
          p.finds++; S.finds++; k.safe = HIDE.SAFE_T;
          // 왕이 찾은 고양이 반대쪽으로 튀어나옴
          // 화들짝 위로 튀어 오름: 0.6초 공중(거의 제자리, 찾은 고양이 반대쪽으로 조금)
          const ux = d > 1e-6 ? dx / d : Math.cos(p.face), uy = d > 1e-6 ? dy / d : Math.sin(p.face);
          k.jumpT = S.t; k.vx = ux * 0.4; k.vy = uy * 0.4;
          // 찾힌 왕이 "찍!" 하고 놀래켜 둘레 사냥꾼이 잠깐 얼어붙음 → 다시 숨을 틈
          for (const q of players) if (!q.king && Math.hypot(q.x - k.x, q.y - k.y) < HIDE.DAZE_R) { q.daze = HIDE.DAZE_T; q.vx = q.vy = 0; }
          ev({ type: 'find', who: p.kind, n: S.finds, x: k.x, y: k.y });
          clue('find', k.x, k.y, 0.3);
          if (S.finds >= HIDE.FINDS) return finish(false);
        }
      }
      // 찾힌 직후 튀어나오는 동안은 조작보다 튕김이 셈
      if (p.king && p.safe > HIDE.SAFE_T - 0.25) { /* 튕김 유지 */ }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (Math.abs(p.x) > hw - p.r) p.x = Math.sign(p.x) * (hw - p.r);
      if (Math.abs(p.y) > hh - p.r) p.y = Math.sign(p.y) * (hh - p.r);
      for (const o of ROCKS) {
        const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy), mm = o.r + p.r;
        if (d < mm && d > 1e-6) { p.x = o.x + (dx / d) * mm; p.y = o.y + (dy / d) * mm; }
      }
    }
    for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), mm = a.r + b.r;
      if (d < mm && d > 1e-6) { const o = (mm - d) / 2; a.x -= (dx / d) * o; a.y -= (dy / d) * o; b.x += (dx / d) * o; b.y += (dy / d) * o; }
    }
    // 왕 숨음: 덤불 안 + 찾힌 직후가 아님
    const bi = inBush(k.x, k.y, k.r * 0.5);
    const was = k.hidden;
    const up = S.t - k.jumpT < HIDE.JUMP_T;
    if (k.jumpT > 0 && !up && !k.landed) { k.landed = true; ev({ type: 'land', x: k.x, y: k.y }); }
    if (up) k.landed = false;
    k.hidden = !up && (bi >= 0 || k.safe > 0);   // 화들짝 뛰는 동안은 보이고, 내려오면 펑! 연막 속에 숨음
    if (was !== k.hidden) ev({ type: k.hidden ? 'hide' : 'show', x: k.x, y: k.y });
    if (!k.hidden) clue('seen', k.x, k.y, 0.15);
    // 10초마다 울음: 대략 위치
    if (S.t >= S.nextMeow) {
      S.nextMeow += HIDE.MEOW_EVERY;
      const a = rng() * Math.PI * 2, rr = rng() * HIDE.MEOW_SPREAD;
      const mx = Math.max(-hw, Math.min(hw, k.x + Math.cos(a) * rr)), my = Math.max(-hh, Math.min(hh, k.y + Math.sin(a) * rr));
      ev({ type: 'meow', x: mx, y: my, r: HIDE.MEOW_R });
      clue('meow', mx, my, HIDE.MEOW_R);
      // 덤불은 찍 소리 날 때만 흔들림(사용자 결정): 왕이 덤불 안이면 그 덤불이 바스락
      const kb = inBush(k.x, k.y);
      if (kb >= 0) { ev({ type: 'rustle', bush: kb, x: BUSHES[kb].x, y: BUSHES[kb].y }); clue('rustle', BUSHES[kb].x, BUSHES[kb].y, BUSHES[kb].r); }
    }
    if (S.t >= S.dur) finish(true);
  }
  function finish(kingWin) { S.over = true; S.kingWin = kingWin; ev({ type: 'over', kingWin }); }
  /** 사냥꾼 휴대폰 진동 세기 0~1 (왕과 가까울수록 큼) */
  const near = (kind) => { const p = players.find((q) => q.kind === kind), k = K(); return Math.max(0, 1 - Math.hypot(p.x - k.x, p.y - k.y) / HIDE.NEAR_RANGE); };
  /** 결과: 사냥꾼은 많이 찾은 순 (tags = 찾은 횟수, 왕을 잡아라와 같은 모양) */
  function result() {
    const hs = players.filter((p) => !p.king).sort((a, b) => b.finds - a.finds).map((p) => p.kind);
    return { kingWin: S.kingWin, king: S.king, hunters: hs, tags: Object.fromEntries(players.filter((p) => !p.king).map((p) => [p.kind, p.finds])), total: S.finds };
  }
  return { S, step, result, rng, near };
}

/** 컴퓨터 고양이 손맛 값 (시뮬레이션으로 맞춤) */
export const HIDE_BOT = { KING_THINK: 1.0, KING_FLEE: 0.5, HUNT_SEARCH_P: 0.05, HUNT_NEAR: 0.7, WANDER: 0.5, KING_OUT: 0.3, KING_DODGE: 1.0 };

export function hideBot(G, kind, mem) {
  const S = G.S, p = S.players.find((q) => q.kind === kind), k = S.players[0];
  mem.skill ??= 0.6 + G.rng() * 0.3;
  const hunters = S.players.filter((q) => !q.king);
  const out = {};
  const go = (tx, ty, slow = 0.12) => { const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1; const m = Math.min(1, d / slow); out.x = (dx / d) * m; out.y = (dy / d) * m; return d; };
  if (p.king) {
    // 왕: 모든 위치를 앎. 사냥꾼들에게서 먼 덤불 속 자리를 골라 가서 가만히 있기. 가까이 오면 다른 곳으로
    const KO = HIDE_BOT.KING_OUT;
    const near = Math.min(...hunters.map((h) => Math.hypot(h.x - p.x, h.y - p.y)));
    const danger = near < HIDE_BOT.KING_FLEE;
    const myBush = inBush(p.x, p.y);
    const myPatch = myBush >= 0 ? BUSHES[myBush].patch : -1;
    const close = near < HIDE_BOT.KING_DODGE;
    // 잘 숨어 있고 아무도 가까이 없으면 그대로(괜히 덤불 밖으로 나가지 않게)
    const settled = p.hidden && inBush(p.x, p.y) >= 0 && !close;
    if (!mem.tgt || (S.t >= mem.next && !settled) || (danger && !mem.fleeing) || (close && p.hidden && S.t >= (mem.dodgeNext || 0)) || (!p.hidden && inBush(mem.tgt[0], mem.tgt[1]) < 0)) {
      let best = -1e9, bt = null;
      // 숨어 있는데 사냥꾼이 다가오면: 같은 덤불숲 안에서 사냥꾼들과 가장 먼 자리로 살금살금
      const stayIn = p.hidden && close && !danger && myPatch >= 0;
      for (let i = 0; i < 50; i++) {
        const pool = stayIn ? BUSHES.filter((b) => b.patch === myPatch) : BUSHES;
        const b = pool[Math.floor(G.rng() * pool.length)];
        const a = G.rng() * Math.PI * 2, rr = G.rng() * (b.r - 0.1);
        const tx = b.x + Math.cos(a) * rr, ty = b.y + Math.sin(a) * rr;
        const dh = Math.min(...hunters.map((h) => Math.hypot(h.x + h.vx * 0.8 - tx, h.y + h.vy * 0.8 - ty)));
        const travel = Math.hypot(tx - p.x, ty - p.y);
        // 가는 길이 덤불 밖이면 들킬 수 있으니 벌점(가는 길의 덤불 밖 비율)
        let outside = 0; for (let s = 1; s <= 6; s++) { const u = s / 6; if (inBush(p.x + (tx - p.x) * u, p.y + (ty - p.y) * u) < 0) outside++; }
        const sc = Math.min(dh, 2) - travel * (stayIn ? 0.1 : 0.25) - outside * KO * (danger ? 0.5 : 1) + (G.rng() - 0.5) * 0.3;
        if (sc > best) { best = sc; bt = [tx, ty]; }
      }
      mem.tgt = bt; mem.next = S.t + HIDE_BOT.KING_THINK * (2 + G.rng() * 3); mem.fleeing = danger;
      mem.dodgeNext = S.t + 0.5 + (1 - mem.skill) * 0.6;
    }
    if (!danger) mem.fleeing = false;
    const d = go(mem.tgt[0], mem.tgt[1], 0.08);
    if (d < 0.05) { out.x = 0; out.y = 0; }   // 도착하면 가만히(바스락 없음)
    return out;
  }
  if (S.t < HIDE.HEAD) return out;
  // 사냥꾼: 보이면 쫓아가 뒤지기, 안 보이면 가장 최근 단서 근처 덤불을 나눠서 뒤지기 + 진동(가까움)으로 확인
  const idx = hunters.indexOf(p);
  const nearV = G.near(kind);
  if (!k.hidden) {
    mem.plan = null;
    const d = go(k.x + k.vx * 0.3, k.y + k.vy * 0.3);
    if (d < HIDE.SEARCH_R && p.cd <= 0 && G.rng() < 0.35 * mem.skill) { out.push = true; p.face = Math.atan2(k.y - p.y, k.x - p.x); }
    return out;
  }
  // 진동이 세면(아주 가까움) 둘레를 돌며 뒤지기
  if (nearV > HIDE_BOT.HUNT_NEAR) {
    mem.spin = (mem.spin || 0) + 0.08;
    const tx = p.x + Math.cos(mem.spin) * 0.3, ty = p.y + Math.sin(mem.spin) * 0.3;
    go(tx, ty);
    if (p.cd <= 0 && G.rng() < HIDE_BOT.HUNT_SEARCH_P * 2 * mem.skill) { out.push = true; }
    return out;
  }
  // 최근 단서
  const c = S.clues.filter((q) => S.t - q.t < 12).at(-1);
  if (!mem.plan || S.t >= mem.planUntil || (c && c !== mem.clue)) {
    mem.clue = c;
    let cx, cy;
    if (c) { const a = G.rng() * Math.PI * 2, rr = Math.sqrt(G.rng()) * c.r; cx = c.x + Math.cos(a) * rr; cy = c.y + Math.sin(a) * rr; }
    else { cx = (G.rng() * 2 - 1) * 1.8; cy = (G.rng() * 2 - 1) * 1.0; }
    // 단서 둘레 덤불 중 하나(사냥꾼마다 다르게)
    const cand = BUSHES.map((b, i) => ({ b, i, d: Math.hypot(b.x - cx, b.y - cy) })).sort((a, b) => a.d - b.d);
    const pick = cand[Math.min(cand.length - 1, idx + (G.rng() < HIDE_BOT.WANDER ? Math.floor(G.rng() * 3) : 0))].b;
    const a = G.rng() * Math.PI * 2;
    mem.plan = [pick.x + Math.cos(a) * pick.r * 0.5, pick.y + Math.sin(a) * pick.r * 0.5];
    mem.planUntil = S.t + 2.5 + G.rng() * 2;
  }
  const d = go(mem.plan[0], mem.plan[1]);
  if (d < 0.35 && p.cd <= 0 && G.rng() < HIDE_BOT.HUNT_SEARCH_P * mem.skill) out.push = true;
  return out;
}
