// 개인전 미니게임 "뜨거운 군고구마" 규칙 (화면과 따로, 2026-12-06 첫 판 — 기획서 9장)
// 좌표는 마당 가운데 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽).
// - 새 군고구마는 모닥불에서 펑 튀어나와 무작위 한 마리 머리 위로 날아감(사용자 결정, 0.9초). 그 고양이가 들게 됨. 8~15초(안 보임) 뒤 펑! 그때 들고 있던 고양이 탈락.
//   김이 점점 많이 나고, 터지기 직전엔 빨갛게 깜빡임(화면). 마지막 한 마리가 남을 때까지 새 고구마로 반복.
// - 냥!(또는 휘두르기): 들고 있으면 보는 쪽으로 던짐(가장 가까운 고양이 쪽으로 조금 휘어 날아감).
//   **받은 뒤 1.5초는 못 던짐**(사용자 결정: 계속 던지기만 하지 않게). 들고 있는 고양이는 조금 빠름.
// - 날아오는 고구마는 몸에 닿으면 자동으로 받음. 안 들고 있으면 냥! = 앞으로 돌진(4판 사용자 결정: 몸 비틀기 대신,
//   돌진 중에도 고구마는 받음). 돌진하다 다른 고양이에게 부딪히면 그 고양이가 밀려남.
// - 던지는 거리는 짧음(1.4m). 빗나가 땅에 떨어지면 0.6초 뒤 **던진 고양이에게** 빠르게 굴러감(3판 사용자 결정: 막판에 던지고 도망가기 막기,
//   가는 길에 다른 고양이가 닿으면 그 고양이가 받음).
// - 아무도 안 받은 채(날아가는 중·떨어짐·굴러가는 중) 터지면 던진 고양이 탈락.
// - 등수: 늦게 탈락할수록 높음. 끝까지 남은 고양이가 1등.
import { makeRng } from './board-rules.js';

export const POTATO = {
  W: 4.4, H: 2.6, R: 0.12,
  SPEED: 1.15, HOLD_SPEED: 1.2, ACCEL: 10, FRICTION: 6,
  FUSE_MIN: 8, FUSE_MAX: 15, HOLD_MIN: 1.5,
  THROW_V: 3.0, THROW_RANGE: 1.4, HOME: 2.6, HOME_CONE: 1.05, THROWER_SAFE: 0.4,
  CATCH_R: 0.08,     // 고구마 반지름(닿음 판정에 더함)
  DASH_T: 0.35, DASH_CD: 2.0, DASH_SPEED: 2.7,   // 돌진: 보는 쪽으로 0.35초 동안 약 2.3배 빠르게, 2초에 한 번
  PUSH_V: 1.8, PUSH_STUN: 0.35,                  // 돌진하다 부딪힌 고양이는 밀려나고 잠깐 휘청
  ROLL_DELAY: 0.6, ROLL_V0: 1.0, ROLL_V1: 2.2, ROLL_ACC: 0.8,
  GAP: 1.6,          // 펑! 뒤 다음 고구마까지
  SPAWN_T: 0.9,      // 새 고구마가 모닥불에서 튀어나와 머리 위로 날아가는 시간(이동 중엔 시간 안 감)
  FIRE: { x: 0, y: 0.15, r: 0.26 },
};

/** 장애물: 가운데 모닥불 + 장작더미 둘 (동그라미 충돌) */
export const OBSTACLES = [
  { ...POTATO.FIRE, kind: 'fire' },
  { x: -1.35, y: -0.55, r: 0.16, kind: 'logs' },
  { x: 1.35, y: 0.75, r: 0.16, kind: 'logs' },
];

export function createPotato(kinds, { seed = Date.now() } = {}) {
  const rng = makeRng(seed);
  const hw = POTATO.W / 2, hh = POTATO.H / 2;
  const start = [[-1.4, 0.6], [1.4, -0.5], [-0.6, -0.8], [0.7, 0.95]].sort(() => rng() - 0.5);
  const players = kinds.map((k, i) => ({ kind: k, r: POTATO.R, x: start[i][0], y: start[i][1], vx: 0, vy: 0, kx: 0, ky: 0, face: i % 2 ? Math.PI : 0,
    alive: true, out: -1, dashT: -9, dashCd: 0, dashHit: null, stun: 0, holdT: -9, throws: 0, catches: 0, held: 0 }));
  // 고구마: state = 'held' | 'fly' | 'ground' | 'roll' | 'none'
  const S = { t: 0, players, events: [], over: false, outOrder: [], pot: null, nextPotAt: 1.0, n: 0 };
  const ev = (e) => S.events.push({ t: S.t, ...e });
  const alive = () => players.filter((p) => p.alive);
  const P = (k) => players.find((p) => p.kind === k);

  function newPotato() {
    // 모닥불에서 튀어나와 무작위 고양이 머리 위로 (날아가는 동안은 시간이 안 감, 내려앉으면 시작)
    const a = alive(), h = a[Math.floor(rng() * a.length)];
    S.n++;
    S.pot = { state: 'spawn', holder: null, x: POTATO.FIRE.x, y: POTATO.FIRE.y, vx: 0, vy: 0, fuse: POTATO.FUSE_MIN + rng() * (POTATO.FUSE_MAX - POTATO.FUSE_MIN), born: 1e9,
      spawnT: S.t, thrower: null, throwT: -9, landT: -9, flown: 0, target: h.kind, rollV: 0 };
    ev({ type: 'spawn', target: h.kind, n: S.n });
  }
  function grab(p) {
    const pot = S.pot;
    pot.state = 'held'; pot.holder = p.kind; pot.target = null; p.holdT = S.t; p.catches++;
    ev({ type: 'catch', who: p.kind, from: pot.thrower, x: p.x, y: p.y });
  }
  function nearestAlive(x, y, except) {
    let best = null, bd = 1e9;
    for (const q of alive()) { if (q.kind === except) continue; const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q; } }
    return best;
  }
  const blocked = (o, x, y, r) => Math.hypot(x - o.x, y - o.y) < o.r + r;

  /** inputs[kind] = {x, y, act(누른 순간 true: 던지기 또는 피하기), throw(휘두르기 = 던지기만)} */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    if (!S.pot && S.t >= S.nextPotAt) newPotato();
    const pot = S.pot;
    // ---- 고양이 ----
    for (const p of players) {
      if (!p.alive) continue;
      const inp = inputs[p.kind] || {};
      p.dashCd = Math.max(0, p.dashCd - dt); p.stun = Math.max(0, p.stun - dt);
      const holding = pot && pot.state === 'held' && pot.holder === p.kind;
      if (holding) p.held += dt;
      let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
      if (p.stun > 0) ix = iy = 0;
      const sp = holding ? POTATO.HOLD_SPEED : POTATO.SPEED, a = Math.min(1, POTATO.ACCEL * dt);
      p.vx += (ix * sp - p.vx) * a; p.vy += (iy * sp - p.vy) * a;
      if (Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
      if (inp.aim != null) p.face = inp.aim;
      const act = inp.act || inp.throw;
      if (act && holding) {
        if (S.t - p.holdT >= POTATO.HOLD_MIN) {
          // 던지기: 보는 쪽으로. 앞쪽 가장 가까운 고양이를 겨냥해 조금씩 휨
          pot.state = 'fly'; pot.thrower = p.kind; pot.throwT = S.t; pot.flown = 0; pot.holder = null;
          pot.x = p.x + Math.cos(p.face) * (p.r + 0.05); pot.y = p.y + Math.sin(p.face) * (p.r + 0.05);
          pot.vx = Math.cos(p.face) * POTATO.THROW_V; pot.vy = Math.sin(p.face) * POTATO.THROW_V;
          let best = null, bd = 1e9;
          for (const q of alive()) {
            if (q === p) continue;
            const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
            const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - p.face), Math.cos(Math.atan2(dy, dx) - p.face)));
            if (da < POTATO.HOME_CONE && d < POTATO.THROW_RANGE + 0.3 && d < bd) { bd = d; best = q; }
          }
          pot.target = best ? best.kind : null;
          p.throws++;
          ev({ type: 'throw', who: p.kind, target: pot.target, x: pot.x, y: pot.y });
        } else if (inp.act) ev({ type: 'tooHot', who: p.kind });   // 아직 못 던짐
      } else if (inp.act && !holding && p.dashCd <= 0 && p.stun <= 0) {
        // 돌진: 보는 쪽으로 휙 (돌진 중에도 고구마는 받음)
        p.dashT = S.t; p.dashCd = POTATO.DASH_CD; p.dashHit = new Set();
        ev({ type: 'dash', who: p.kind, x: p.x, y: p.y, face: p.face });
      }
      if (S.t - p.dashT < POTATO.DASH_T && !holding) { p.vx = Math.cos(p.face) * POTATO.DASH_SPEED; p.vy = Math.sin(p.face) * POTATO.DASH_SPEED; }
      const f = Math.exp(-POTATO.FRICTION * dt); p.kx *= f; p.ky *= f;
      p.x += (p.vx + p.kx) * dt; p.y += (p.vy + p.ky) * dt;
      if (Math.abs(p.x) > hw - p.r) { p.x = Math.sign(p.x) * (hw - p.r); p.kx = 0; }
      if (Math.abs(p.y) > hh - p.r) { p.y = Math.sign(p.y) * (hh - p.r); p.ky = 0; }
      for (const o of OBSTACLES) {
        const dx = p.x - o.x, dy = p.y - o.y, dd = Math.hypot(dx, dy), mm = o.r + p.r;
        if (dd < mm && dd > 1e-6) { p.x = o.x + (dx / dd) * mm; p.y = o.y + (dy / dd) * mm; }
      }
    }
    // 서로 겹치지 않게
    const al = alive();
    for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) {
      const a = al[i], b = al[j], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy), mm = a.r + b.r;
      if (dd < mm && dd > 1e-6) {
        const o = (mm - dd) / 2; a.x -= (dx / dd) * o; a.y -= (dy / dd) * o; b.x += (dx / dd) * o; b.y += (dy / dd) * o;
        // 돌진하던 고양이가 부딪히면 상대가 밀려남(돌진 한 번에 한 마리당 한 번)
        for (const [p, q, sgn] of [[a, b, 1], [b, a, -1]]) {
          if (S.t - p.dashT < POTATO.DASH_T && p.dashHit && !p.dashHit.has(q.kind)) {
            p.dashHit.add(q.kind);
            q.kx += (dx / dd) * sgn * POTATO.PUSH_V; q.ky += (dy / dd) * sgn * POTATO.PUSH_V; q.stun = POTATO.PUSH_STUN;
            p.vx *= 0.3; p.vy *= 0.3; p.dashT = -9;   // 부딪히면 돌진 멈춤
            ev({ type: 'dashHit', who: p.kind, target: q.kind, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
          }
        }
      }
    }
    // ---- 고구마 ----
    if (pot) {
      if (pot.state === 'spawn') {
        const h = P(pot.target), q = Math.min(1, (S.t - pot.spawnT) / POTATO.SPAWN_T);
        pot.x = POTATO.FIRE.x + (h.x - POTATO.FIRE.x) * q; pot.y = POTATO.FIRE.y + (h.y - POTATO.FIRE.y) * q;
        if (q >= 1) { pot.state = 'held'; pot.holder = h.kind; pot.born = S.t; h.holdT = S.t; ev({ type: 'give', who: h.kind, n: S.n }); }
      } else if (pot.state === 'held') { const h = P(pot.holder); pot.x = h.x + Math.cos(h.face) * 0.1; pot.y = h.y + Math.sin(h.face) * 0.1; }
      else {
        if (pot.state === 'fly') {
          const tg = pot.target && P(pot.target);
          if (tg && tg.alive) {   // 겨냥한 고양이 쪽으로 조금씩 휨
            const want = Math.atan2(tg.y - pot.y, tg.x - pot.x), cur = Math.atan2(pot.vy, pot.vx);
            const d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)), turn = Math.max(-POTATO.HOME * dt, Math.min(POTATO.HOME * dt, d));
            const v = Math.hypot(pot.vx, pot.vy); pot.vx = Math.cos(cur + turn) * v; pot.vy = Math.sin(cur + turn) * v;
          }
          pot.flown += Math.hypot(pot.vx, pot.vy) * dt;
          if (pot.flown >= POTATO.THROW_RANGE) { pot.state = 'ground'; pot.landT = S.t; pot.vx *= 0.15; pot.vy *= 0.15; ev({ type: 'land', x: pot.x, y: pot.y }); }
        } else if (pot.state === 'ground') {
          pot.vx *= Math.exp(-6 * dt); pot.vy *= Math.exp(-6 * dt);
          if (S.t - pot.landT >= POTATO.ROLL_DELAY) { pot.state = 'roll'; pot.rollV = POTATO.ROLL_V0; ev({ type: 'roll', x: pot.x, y: pot.y }); }
        } else if (pot.state === 'roll') {
          // 던진 고양이 쪽으로 데굴데굴, 점점 빨라짐 (던진 고양이가 없으면 가장 가까운 고양이)
          const th = pot.thrower && P(pot.thrower), tg = th && th.alive ? th : nearestAlive(pot.x, pot.y);
          pot.rollV = Math.min(POTATO.ROLL_V1, pot.rollV + POTATO.ROLL_ACC * dt);
          if (tg) { const dx = tg.x - pot.x, dy = tg.y - pot.y, d = Math.hypot(dx, dy) || 1; pot.vx += ((dx / d) * pot.rollV - pot.vx) * Math.min(1, 5 * dt); pot.vy += ((dy / d) * pot.rollV - pot.vy) * Math.min(1, 5 * dt); pot.target = tg.kind; }
        }
        pot.x += pot.vx * dt; pot.y += pot.vy * dt;
        // 울타리·장애물에 튕김 (모닥불에 닿으면 튕겨 나옴)
        if (Math.abs(pot.x) > hw - 0.06) { pot.x = Math.sign(pot.x) * (hw - 0.06); pot.vx = -pot.vx * 0.6; }
        if (Math.abs(pot.y) > hh - 0.06) { pot.y = Math.sign(pot.y) * (hh - 0.06); pot.vy = -pot.vy * 0.6; }
        for (const o of OBSTACLES) if (blocked(o, pot.x, pot.y, POTATO.CATCH_R)) {
          const dx = pot.x - o.x, dy = pot.y - o.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
          pot.x = o.x + nx * (o.r + POTATO.CATCH_R); pot.y = o.y + ny * (o.r + POTATO.CATCH_R);
          const vn = pot.vx * nx + pot.vy * ny; if (vn < 0) { pot.vx -= 1.6 * vn * nx; pot.vy -= 1.6 * vn * ny; }
          ev({ type: 'bounce', x: pot.x, y: pot.y });
        }
        // 닿으면 자동으로 받음 (피하는 중이면 안 받음, 던진 고양이는 잠깐 안 받음)
        for (const q of alive()) {
          if (q.kind === pot.thrower && S.t - pot.throwT < POTATO.THROWER_SAFE) continue;
          if (Math.hypot(q.x - pot.x, q.y - pot.y) < q.r + POTATO.CATCH_R) { grab(q); break; }
        }
      }
      // ---- 펑! ----
      if (S.t - pot.born >= pot.fuse) {
        const th = pot.thrower && P(pot.thrower);
        const victim = pot.state === 'held' ? P(pot.holder) : th && th.alive ? th : nearestAlive(pot.x, pot.y);
        victim.alive = false; victim.out = S.t; S.outOrder.push(victim.kind);
        ev({ type: 'boom', who: victim.kind, x: pot.x, y: pot.y, held: pot.state === 'held' });
        S.pot = null; S.nextPotAt = S.t + POTATO.GAP;
        if (alive().length <= 1) { S.over = true; ev({ type: 'over', winner: alive()[0]?.kind }); }
      }
    }
  }
  /** 등수: 남은 고양이 → 늦게 탈락한 순 */
  const ranking = () => [...alive().map((p) => p.kind), ...S.outOrder.slice().reverse()];
  return { S, step, ranking, rng };
}

/** 컴퓨터 고양이: 들고 있으면 가까운 고양이를 쫓아가 던지고, 안 들고 있으면 도망 + 날아오면 가끔 피함 */
export const POTATO_BOT = { LAG0: 0.2, LAG1: 0.25, THROW_DIST: 1.0, AIM_NOISE: 0.35, DASH_P: 0.45, FLEE_W: 1.0, PANIC: 0.7 };
export function potatoBot(G, kind, mem, B = POTATO_BOT) {
  const S = G.S, p = S.players.find((q) => q.kind === kind), pot = S.pot;
  mem.skill ??= 0.6 + G.rng() * 0.35;
  const out = {};
  if (!p.alive) return out;
  const hw = POTATO.W / 2, hh = POTATO.H / 2;
  const others = S.players.filter((q) => q.alive && q !== p);
  if (pot && pot.state === 'held' && pot.holder === kind) {
    // 들고 있음: 가장 가까운 고양이 쪽으로, 던질 수 있으면 던짐 (김이 많이 나면 더 급함)
    let tg = null, bd = 1e9; for (const q of others) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; tg = q; } }
    if (!tg) return out;
    const dx = tg.x - p.x, dy = tg.y - p.y, d = Math.hypot(dx, dy) || 1;
    out.x = dx / d; out.y = dy / d;
    const heat = (S.t - pot.born) / pot.fuse + (G.rng() - 0.5) * 0.2;   // 사람도 김을 보고 짐작함
    const ready = S.t - p.holdT >= POTATO.HOLD_MIN + (mem.wait ??= G.rng() * 0.5);
    if (ready && (d < B.THROW_DIST * (heat > B.PANIC ? 1.5 : 1)) && G.rng() < 0.15 + mem.skill * 0.2) {
      out.act = true; out.aim = Math.atan2(dy + tg.vy * 0.3, dx + tg.vx * 0.3) + (G.rng() - 0.5) * B.AIM_NOISE * (1.4 - mem.skill);
      mem.wait = null;
    }
    return out;
  }
  // 안 들고 있음: 위협(들고 있는 고양이·날아오거나 굴러오는 고구마)에서 멀어짐 + 벽·구석 피하기
  let fx = 0, fy = 0;
  if (pot) {
    const tx = pot.x, ty = pot.y, d = Math.hypot(p.x - tx, p.y - ty) || 0.01;
    const w = pot.state === 'held' ? 1 : pot.state === 'ground' ? 0.6 : 1.4;
    fx += ((p.x - tx) / d) * w / Math.max(0.3, d); fy += ((p.y - ty) / d) * w / Math.max(0.3, d);
    // 날아오는 고구마: 가까우면 옆으로 돌진해 빠져나감 (고구마 길에서 직각으로)
    if (pot.state === 'fly' && pot.thrower !== kind) {
      const vx = pot.vx, vy = pot.vy, rel = (p.x - tx) * vx + (p.y - ty) * vy;
      if (rel > 0 && d < 0.6 && p.dashCd <= 0 && !mem.dashed && G.rng() < B.DASH_P * mem.skill) {
        const side = (p.x - tx) * -vy + (p.y - ty) * vx >= 0 ? 1 : -1;
        out.act = true; out.aim = Math.atan2(vx * side, -vy * side); mem.dashed = true;
      }
    } else mem.dashed = false;
    // 들고 있는 고양이·굴러오는 고구마가 바짝 붙으면 반대쪽으로 돌진
    if ((pot.state === 'held' || pot.state === 'roll' && pot.target === kind) && d < 0.45 && p.dashCd <= 0 && G.rng() < 0.04 * mem.skill) {
      out.act = true; out.aim = Math.atan2(p.y - ty, p.x - tx);
    }
  }
  // 벽에서 밀어냄(구석에 몰리지 않게)
  const wall = 0.6;
  if (p.x < -hw + wall) fx += (-hw + wall - p.x) * 3; if (p.x > hw - wall) fx -= (p.x - (hw - wall)) * 3;
  if (p.y < -hh + wall) fy += (-hh + wall - p.y) * 3; if (p.y > hh - wall) fy -= (p.y - (hh - wall)) * 3;
  // 다른 고양이와 너무 붙지 않게(같이 몰리면 같이 맞음)
  for (const q of others) { const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 0.01; if (d < 0.5) { fx += (dx / d) * 0.4; fy += (dy / d) * 0.4; } }
  if (!mem.dir || S.t >= mem.next) { mem.dir = [fx, fy]; mem.next = S.t + B.LAG0 + G.rng() * B.LAG1; }
  const l = Math.hypot(mem.dir[0], mem.dir[1]);
  if (l > 0.15) { out.x = (mem.dir[0] / l) * Math.min(1, l); out.y = (mem.dir[1] / l) * Math.min(1, l); }
  return out;
}
