// 개인전 미니게임 "뜨거운 군고구마" 규칙 (화면과 따로) — 5판 2026-12-19 (기획서 9장, 2026-12-18 사용자 결정 반영)
// 좌표는 마당 가운데 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽).
// - 새 군고구마는 모닥불에서 펑 튀어나와 무작위 한 마리 머리 위로(0.9초, 그동안 시간 안 감). 8~15초(안 보임) 뒤 펑! 그때 들고 있던 고양이 탈락.
// - 냥!(또는 휘두르기): 들고 있으면 보는 쪽으로 던짐. 앞쪽 가까운 고양이 쪽으로 조금 휨. **벽·물건·고양이에 부딪힐 때까지 날아감**(거리 제한 없음).
//   고양이에 맞으면 그 고양이가 받음. **못 맞히면(벽·물건에 부딪힘) 바닥에 떨어지며 2초 타이머가 켜지고, 무조건 던진 고양이에게
//   돌아가는데 딱 2초에 도착해 도착하자마자 펑**(가는 길에 다른 고양이가 받지 않음, 그동안은 원래 심지가 다 타도 안 터짐).
//   (2026-12-25 사용자) 그때 던진 고양이 바로 옆(BLAST_R 안)에 있던 고양이도 같이 탈락. 등수는 던진 고양이가 가장 아래, 그다음 가까운 순서. 모두 맞으면 가장 멀리 있던 한 마리는 남음. → 던지기는 확실한 순간이나 마지막 발악으로만.
// - 받은 뒤 1.5초는 못 던짐. (터지기 3초 전 달라붙기는 2026-12-19 뺌)
// - 들고 있는 고양이가 조금 더 빠름(1.25 대 1.15 m/s): 쫓아가면 따라잡을 수 있게.
// - 안 들고 있으면 냥! = 앞으로 돌진(부딪힌 고양이는 밀려남). 건네받는 순간 두 고양이가 서로 살짝 튕겨 나감(비비기 방지, 움직임은 바로 됨).
// - 탈락한 고양이는 **유령**: 마당을 떠다니며 냥!으로 앞의 고양이를 1초 붙잡아 느리게(5초에 한 번). 고구마는 못 받음.
// - 텐트 두 개(맵에 있으면): 문 앞에 1초 서 있으면 들어가서 반대쪽 텐트로 튀어나옴.
// - 판 중간 사건: 약 20초에 바람이 불어 장작이 모닥불로 쓰러지고 불길이 커짐(모닥불 둘레 막힘이 넓어짐).
//   그 뒤 몇 초마다 불똥이 튀어 바닥에 떨어지고, 밟으면 불똥은 사라지고 1초 화들짝(못 움직임).
// - (2026-12-19) 던지지 않아도 고구마를 든 채 다른 고양이에게 부딪히면 넘어감(받은 뒤 1.5초가 지나야).
// - (2026-12-19) 판자 2곳(데바데처럼): 고구마를 안 든 고양이가 옆을 지나며 냥! 하면 쓰러져 길을 막음(고구마는 넘어감).
//   쓰러질 때 밑에 있던 고양이는 1.2초 화들짝, 8초 뒤 다시 세워짐.
// - 시간 제한 없음: 마지막 한 마리가 남을 때까지. 등수 = 늦게 탈락할수록 높음.
import { makeRng } from './board-rules.js';
import { defaultPotatoMap, normalizeMap, collidersOf, pushOut, freeSpot, boundNear } from './map-data.js';
import { CAMP } from './camp-layout.js';

export const POTATO = {
  R: 0.12,
  SPEED: 1.15, HOLD_SPEED: 1.25, ACCEL: 10, FRICTION: 6,
  FUSE_MIN: 11, FUSE_MAX: 18, HOLD_MIN: 1.5, LOCK: 0,          // 받은 뒤 못 던지는 시간 (LOCK = 터지기 전 못 던지는 시간, 0 = 없음)
  THROW_V: 2.72, HOME: 2.4, HOME_CONE: 1.0, HOME_RANGE: 2.6, THROWER_SAFE: 0.3,
  CATCH_R: 0.08,
  MISS_T: 2.0, MISS_HOP: 0.35,                                  // 빗나감: 2초 동안 던진 고양이에게 돌아가 도착하자마자 펑 (처음 0.35초는 제자리에서 통 튐)
  BLAST_R: 0.45,                                                // 빗나간 고구마가 던진 고양이에게서 터질 때 같이 맞는 거리(몸 가운데끼리, 고양이 몸 지름 0.24)
  DASH_T: 0.35, DASH_CD: 2.0, DASH_SPEED: 2.7,
  PUSH_V: 2.16, PUSH_STUN: 0.35,          // 돌진에 맞으면 밀림(2026-12-25 사용자: 조금 더, 1.8 → 2.16)
  PASS_V: 2.6, PASS_R: 1.0,                                    // 건네받을 때 튕김: 1m 안이면 서로 밀려남
  GHOST_SPEED: 1.1, GHOST_R: 0.45, GHOST_CONE: 1.2, GHOST_CD: 5.0, GHOST_SLOW_T: 1.0, GHOST_SLOW: 0.35,
  TENT_WAIT: 1.0, TENT_R: 0.25, TENT_GO: 0.35, TENT_OUT: 0.3,
  WIND_T: 19.2, COLLAPSE_T: 20.0, FIRE_GROW_T: 0.35, FIRE_R1: 0.48, FIRE_SIZE: 2.65, RACK_GONE: 0.45,
  SPARK_GAP0: 2.2, SPARK_GAP1: 3.8, SPARK_WIND: 0.8, SPARK_FLY: 0.8, SPARK_LIFE: 9, SPARK_MAX: 5, SPARK_D0: 0.85, SPARK_D1: 2.4, SPARK_R: 0.07, BURN_T: 1.0,
  GAP: 1.6, SPAWN_T: 0.9,
  TAG_R: 0.03,                                                  // 든 채로 부딪혀 넘기기: 몸이 닿을 때(반지름 합 + 이만큼)
  PALLET_R: 0.5, PALLET_HY: 0.07, PALLET_DOWN: 8.0, PALLET_STUN: 1.2, PALLET_FALL: 0.25,
};

/** 바닷가 언덕 캠프 맵(규칙용): tools/maps/make_camp.py 가 쓴 자리 값으로 만듦 */
export function campMap() {
  const [x0, y0, x1, y1] = CAMP.box;
  return normalizeMap({
    v: 1, game: 'potato', name: '바닷가 언덕 캠프', camp: true,
    w: Math.max(Math.abs(x0), Math.abs(x1)) * 2 + 0.2, h: Math.max(Math.abs(y0), Math.abs(y1)) * 2 + 0.2,
    env: { ground: 'd', fence: false, bg: '#e9c2b2', light: 'dusk', grassEdge: false },
    bound: CAMP.bound, extra: { circles: CAMP.circles, boxes: CAMP.boxes }, tents: CAMP.tents,
    pallets: CAMP.pallets || [],
    objects: [{ id: 'fire', def: 'fire', x: CAMP.fire.x, y: CAMP.fire.y, s: (CAMP.fire.r * 2) / 0.52 }],
  });
}

export function createPotato(kinds, { seed = Date.now(), map = null } = {}) {
  const rng = makeRng(seed);
  const M = normalizeMap(map || campMap()), col = collidersOf(M);
  const fo = M.objects.find((o) => o.def === 'fire'), FIRE = fo ? { x: fo.x, y: fo.y } : { x: 0, y: 0 };
  const fireC = col.circles.find((c) => c.def === 'fire'), FIRE_R0 = fireC ? fireC.r : 0;
  const TENTS = M.tents || [];
  // 판자: state 'up'(세워 둠) | 'down'(쓰러져 길을 막음)
  const PALLETS = (map ? map.pallets : campMap().pallets || []) || [];
  const pallets = PALLETS.map((q, i) => ({ i, x: q.x, y: q.y, rot: q.rot, hx: q.len / 2 + 0.04, hy: POTATO.PALLET_HY, state: 'up', at: -9 }));
  /** 쓰러진 판자 밖으로 밀어냄(고양이만. 고구마는 넘어감) */
  function pushPallets(p, r) {
    let hit = null;
    for (const b of pallets) {
      if (b.state !== 'down' || S.t - b.at < POTATO.PALLET_FALL) continue;
      const c = Math.cos(b.rot), s = Math.sin(b.rot), lx = (p.x - b.x) * c + (p.y - b.y) * s, ly = -(p.x - b.x) * s + (p.y - b.y) * c;
      const qx = Math.max(-b.hx, Math.min(b.hx, lx)), qy = Math.max(-b.hy, Math.min(b.hy, ly));
      let dx = lx - qx, dy = ly - qy, d = Math.hypot(dx, dy);
      if (d >= r) continue;
      if (d < 1e-6) { dx = 0; dy = Math.sign(ly) || 1; } else { dx /= d; dy /= d; }
      const nlx = qx + dx * r, nly = qy + dy * r;
      p.x = b.x + nlx * c - nly * s; p.y = b.y + nlx * s + nly * c; hit = [dx * c - dy * s, dx * s + dy * c];
    }
    return hit;
  }
  const start = [];
  for (let i = 0; i < kinds.length; i++) {
    let sp;
    for (let k = 0; k < 60; k++) { sp = freeSpot(M, col, rng, 0.25); if (start.every((q) => Math.hypot(q[0] - sp[0], q[1] - sp[1]) > 0.8) && Math.hypot(sp[0] - FIRE.x, sp[1] - FIRE.y) > 0.9) break; }
    start.push(sp);
  }
  const players = kinds.map((k, i) => ({ kind: k, r: POTATO.R, x: start[i][0], y: start[i][1], vx: 0, vy: 0, kx: 0, ky: 0,
    face: Math.atan2(FIRE.y - start[i][1], FIRE.x - start[i][0]),
    alive: true, ghost: false, out: -1, dashT: -9, dashCd: 0, dashHit: null, stun: 0, burnT: -9, slowUntil: -9, holdT: -9,
    ghostCd: 0, tentWait: 0, tentAt: -1, tent: null, hidden: false, throws: 0, catches: 0, held: 0 }));
  // 고구마: state = 'spawn' | 'held' | 'fly' | 'miss'(빗나가 3초 뒤 던진 고양이에게서 터짐)
  const S = { t: 0, players, events: [], over: false, outOrder: [], pot: null, nextPotAt: 1.0, n: 0, map: M, fire: FIRE, fireR: FIRE_R0, fireR0: FIRE_R0,
    collapsed: false, wind: false, sparks: [], nextSpark: 1e9, tents: TENTS, pallets, rackGone: false };
  const ev = (e) => S.events.push({ t: S.t, ...e });
  const alive = () => players.filter((p) => p.alive);
  const P = (k) => players.find((p) => p.kind === k);
  const potTimeLeft = (pot) => pot.fuse - (S.t - pot.born);

  function newPotato() {
    const a = alive(), h = a[Math.floor(rng() * a.length)];
    S.n++;
    S.pot = { state: 'spawn', holder: null, x: FIRE.x, y: FIRE.y, vx: 0, vy: 0, fuse: POTATO.FUSE_MIN + rng() * (POTATO.FUSE_MAX - POTATO.FUSE_MIN), born: 1e9,
      spawnT: S.t, thrower: null, throwT: -9, missT: -9, mx: 0, my: 0, stuck: false, target: h.kind };
    ev({ type: 'spawn', target: h.kind, n: S.n });
  }
  function grab(p) {
    const pot = S.pot, th = pot.thrower && P(pot.thrower);
    pot.state = 'held'; pot.holder = p.kind; pot.target = null; p.holdT = S.t; p.catches++;
    ev({ type: 'catch', who: p.kind, from: pot.thrower, x: p.x, y: p.y });
    // 건네받는 순간 서로 살짝 튕겨 나감(가까이 붙어 비비며 주고받기 막기)
    if (th && th.alive) {
      const dx = p.x - th.x, dy = p.y - th.y, d = Math.hypot(dx, dy);
      if (d < POTATO.PASS_R && d > 1e-6) {
        const k = POTATO.PASS_V * (1 - d / POTATO.PASS_R * 0.5);
        p.kx += (dx / d) * k; p.ky += (dy / d) * k; th.kx -= (dx / d) * k; th.ky -= (dy / d) * k;
        ev({ type: 'pass', a: p.kind, b: th.kind });
      }
    }
  }
  function die(victim, how) {
    victim.alive = false; victim.ghost = true; victim.out = S.t; victim.stun = 0; victim.hidden = false; victim.tent = null;
    S.outOrder.push(victim.kind);
    ev({ type: 'boom', who: victim.kind, x: S.pot ? S.pot.x : victim.x, y: S.pot ? S.pot.y : victim.y, held: how === 'held', how });
    S.pot = null; S.nextPotAt = S.t + POTATO.GAP;
    if (alive().length <= 1) { S.over = true; ev({ type: 'over', winner: alive()[0]?.kind }); }
  }
  /** 빗나간 고구마: 던진 고양이가 터지고, 바로 옆 고양이도 가까운 순서로 같이 탈락(한 마리는 꼭 남음) */
  function blast(th) {
    const near = th.hidden ? [] : alive().filter((q) => q !== th && !q.hidden).map((q) => [Math.hypot(q.x - th.x, q.y - th.y), q]).filter((a) => a[0] < POTATO.BLAST_R).sort((a, b) => a[0] - b[0]);
    die(th, 'miss');
    for (const [, q] of near) { if (S.over) break; die(q, 'blast'); }
  }
  function sparkSpot() {
    for (let i = 0; i < 40; i++) {
      const a = rng() * Math.PI * 2, d = POTATO.SPARK_D0 + rng() * (POTATO.SPARK_D1 - POTATO.SPARK_D0);
      const x = FIRE.x + Math.cos(a) * d, y = FIRE.y + Math.sin(a) * d, q = { x, y };
      if (!pushOut(M, col, q, 0.1, { water: true })) return [x, y];
    }
    return null;
  }

  /** inputs[kind] = {x, y, act(누른 순간: 던지기·돌진·유령 붙잡기), throw(휘두르기 = 던지기만), aim(보는 방향, 컴퓨터용)} */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    if (!S.pot && S.t >= S.nextPotAt) newPotato();
    // ---- 판 중간 사건: 바람 → 장작이 쓰러져 불길이 커짐 → 불똥 ----
    if (!S.wind && S.t >= POTATO.WIND_T) { S.wind = true; ev({ type: 'wind' }); }
    if (!S.collapsed && S.t >= POTATO.COLLAPSE_T) { S.collapsed = true; S.nextSpark = S.t + 1.5; ev({ type: 'collapse', x: FIRE.x, y: FIRE.y }); }
    if (S.collapsed && !S.rackGone && S.t >= POTATO.COLLAPSE_T + POTATO.RACK_GONE) {
      S.rackGone = true; const i = col.boxes.findIndex((b) => b.id === 'rack'); if (i >= 0) col.boxes.splice(i, 1);
    }
    for (const b of pallets) if (b.state === 'down' && S.t - b.at >= POTATO.PALLET_DOWN) { b.state = 'up'; b.at = S.t; ev({ type: 'palletUp', i: b.i }); }
    if (S.collapsed && fireC) {
      const q = Math.min(1, (S.t - POTATO.COLLAPSE_T) / POTATO.FIRE_GROW_T);
      S.fireR = fireC.r = FIRE_R0 + (POTATO.FIRE_R1 - FIRE_R0) * q * q * (3 - 2 * q);
    }
    if (S.collapsed && S.t >= S.nextSpark) {
      S.nextSpark = S.t + POTATO.SPARK_GAP0 + rng() * (POTATO.SPARK_GAP1 - POTATO.SPARK_GAP0);
      const sp = S.sparks.filter((s) => s.state === 'lie').length < POTATO.SPARK_MAX && sparkSpot();
      if (sp) { S.sparks.push({ id: S.t, x: sp[0], y: sp[1], t0: S.t + POTATO.SPARK_WIND, state: 'wind' }); ev({ type: 'sparkWind', x: sp[0], y: sp[1] }); }   // 불꽃이 또잉또잉 움츠렸다가 퐁
    }
    for (const s of S.sparks) {
      if (s.state === 'wind' && S.t >= s.t0) { s.state = 'fly'; ev({ type: 'sparkUp', x: s.x, y: s.y }); }
      if (s.state === 'fly' && S.t - s.t0 >= POTATO.SPARK_FLY) { s.state = 'lie'; ev({ type: 'sparkLand', x: s.x, y: s.y }); }
      if (s.state === 'lie' && S.t - s.t0 >= POTATO.SPARK_FLY + POTATO.SPARK_LIFE) s.state = 'gone';
    }
    const pot = S.pot;
    // ---- 고양이 ----
    for (const p of players) {
      const inp = inputs[p.kind] || {};
      if (p.ghost) { stepGhost(p, inp, dt); continue; }
      if (!p.alive) continue;
      p.dashCd = Math.max(0, p.dashCd - dt); p.stun = Math.max(0, p.stun - dt);
      // 텐트 안을 지나는 중: 잠깐 안 보이고, 반대쪽 텐트 문 앞으로 튀어나옴
      if (p.tent) {
        if (S.t - p.tent.t0 >= POTATO.TENT_GO) {
          const to = TENTS[p.tent.to], d = [Math.cos(to.face), Math.sin(to.face)];
          p.x = to.door[0] + d[0] * POTATO.TENT_OUT; p.y = to.door[1] + d[1] * POTATO.TENT_OUT; p.face = to.face;
          p.vx = d[0] * 0.6; p.vy = d[1] * 0.6; p.kx = p.ky = 0; p.tent = null; p.hidden = false; p.tentWait = 0;
          ev({ type: 'tentOut', who: p.kind, tent: to.name, x: p.x, y: p.y });
        } else continue;
      }
      const holding = pot && pot.state === 'held' && pot.holder === p.kind;
      const stuckOn = false;
      if (holding) p.held += dt;
      let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
      if (p.stun > 0) ix = iy = 0;
      let sp = holding || stuckOn ? POTATO.HOLD_SPEED : POTATO.SPEED;
      if (S.t < p.slowUntil) sp *= POTATO.GHOST_SLOW;
      const a = Math.min(1, POTATO.ACCEL * dt);
      p.vx += (ix * sp - p.vx) * a; p.vy += (iy * sp - p.vy) * a;
      if (p.stun <= 0 && Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
      if (inp.aim != null && p.stun <= 0) p.face = inp.aim;
      const act = (inp.act || inp.throw) && p.stun <= 0;
      if (act && holding) {
        const left = potTimeLeft(pot);
        if (S.t - p.holdT < POTATO.HOLD_MIN) { if (inp.act) ev({ type: 'tooHot', who: p.kind }); }
        else if (POTATO.LOCK > 0 && left < POTATO.LOCK) { if (inp.act) ev({ type: 'stuck', who: p.kind }); }   // (꺼 둠) 달아올라 손에 달라붙음
        else throwPot(p);
      } else if (inp.act && !holding && p.stun <= 0 && pallets.some((b) => b.state === 'up' && Math.hypot(p.x - b.x, p.y - b.y) < POTATO.PALLET_R)) {
        const b = pallets.filter((q) => q.state === 'up').sort((a, c) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(p.x - c.x, p.y - c.y))[0];
        b.state = 'down'; b.at = S.t; b.by = p.kind;
        ev({ type: 'palletDown', who: p.kind, i: b.i, x: b.x, y: b.y });
        // 밑에 있던 고양이는 화들짝 + 판자 밖으로 (넘어뜨린 고양이는 자기 쪽으로 비켜남)
        for (const q of players) {
          if (!q.alive || q.hidden) continue;
          const c = Math.cos(b.rot), s = Math.sin(b.rot), lx = (q.x - b.x) * c + (q.y - b.y) * s, ly = -(q.x - b.x) * s + (q.y - b.y) * c;
          if (Math.abs(lx) < b.hx + q.r * 0.5 && Math.abs(ly) < b.hy + q.r) {
            const side = q === p ? (ly >= 0 ? 1 : -1) || 1 : (ly >= 0 ? 1 : -1) || 1, nly = side * (b.hy + q.r + 0.01);
            q.x = b.x + lx * c - nly * s; q.y = b.y + lx * s + nly * c;
            if (q !== p) { q.stun = Math.max(q.stun, POTATO.PALLET_STUN); q.dashT = -9; ev({ type: 'palletHit', who: q.kind, x: q.x, y: q.y }); }
          }
        }
      } else if (inp.act && !holding && !stuckOn && p.dashCd <= 0 && p.stun <= 0) {
        p.dashT = S.t; p.dashCd = POTATO.DASH_CD; p.dashHit = new Set();
        ev({ type: 'dash', who: p.kind, x: p.x, y: p.y, face: p.face });
      }
      if (S.t - p.dashT < POTATO.DASH_T && !holding) { p.vx = Math.cos(p.face) * POTATO.DASH_SPEED; p.vy = Math.sin(p.face) * POTATO.DASH_SPEED; }
      const f = Math.exp(-POTATO.FRICTION * dt); p.kx *= f; p.ky *= f;
      p.x += (p.vx + p.kx) * dt; p.y += (p.vy + p.ky) * dt;
      const hit = pushOut(M, col, p, p.r, { water: true }) || pushPallets(p, p.r);
      if (hit) { const kn = p.kx * hit[0] + p.ky * hit[1]; if (kn < 0) { p.kx -= kn * hit[0]; p.ky -= kn * hit[1]; } }
      // 불똥 밟기: 불똥은 사라지고 1초 화들짝
      for (const s of S.sparks) {
        if (s.state === 'lie' && Math.hypot(p.x - s.x, p.y - s.y) < p.r + POTATO.SPARK_R) {
          s.state = 'gone'; p.stun = Math.max(p.stun, POTATO.BURN_T); p.burnT = S.t; p.dashT = -9;
          ev({ type: 'burn', who: p.kind, x: s.x, y: s.y });
        }
      }
      // 텐트 문 앞에 1초 서 있으면 들어감
      let at = -1;
      TENTS.forEach((tn, i) => { if (Math.hypot(p.x - tn.door[0], p.y - tn.door[1]) < POTATO.TENT_R) at = i; });
      if (at >= 0 && TENTS.length > 1 && p.stun <= 0) {
        if (p.tentAt !== at) { p.tentAt = at; p.tentWait = 0; }
        p.tentWait += dt;
        if (p.tentWait >= POTATO.TENT_WAIT) {
          p.tent = { to: (at + 1) % TENTS.length, t0: S.t }; p.hidden = true; p.vx = p.vy = 0;
          ev({ type: 'tentIn', who: p.kind, tent: TENTS[at].name });
        }
      } else { p.tentAt = -1; p.tentWait = 0; }
    }
    // 서로 겹치지 않게 (유령·텐트 안은 빼고)
    const al = alive().filter((p) => !p.hidden);
    for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) {
      const a = al[i], b = al[j], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy), mm = a.r + b.r;
      if (dd < mm && dd > 1e-6) {
        const o = (mm - dd) / 2; a.x -= (dx / dd) * o; a.y -= (dy / dd) * o; b.x += (dx / dd) * o; b.y += (dy / dd) * o;
        for (const [p, q, sgn] of [[a, b, 1], [b, a, -1]]) {
          if (S.t - p.dashT < POTATO.DASH_T && p.dashHit && !p.dashHit.has(q.kind)) {
            p.dashHit.add(q.kind);
            q.kx += (dx / dd) * sgn * POTATO.PUSH_V; q.ky += (dy / dd) * sgn * POTATO.PUSH_V; q.stun = Math.max(q.stun, POTATO.PUSH_STUN);
            p.vx *= 0.3; p.vy *= 0.3; p.dashT = -9;
            ev({ type: 'dashHit', who: p.kind, target: q.kind, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
          }
        }
      }
    }
    // 서로 밀다가 물건 속으로 들어가지 않게 한 번 더 (두 번 돌려 끼인 곳도 풀어 줌)
    for (const p of al) for (let k = 0; k < 2; k++) { pushPallets(p, p.r); pushOut(M, col, p, p.r, { water: true }); }
    // 든 채로 부딪히면 넘어감(던지지 않아도). 받은 뒤 1.5초가 지나야 넘길 수 있음
    if (S.pot && S.pot.state === 'held') {
      const h = P(S.pot.holder);
      if (h.alive && !h.hidden && S.t - h.holdT >= POTATO.HOLD_MIN) {
        for (const q of al) {
          if (q === h) continue;
          if (Math.hypot(q.x - h.x, q.y - h.y) < h.r + q.r + POTATO.TAG_R) { S.pot.thrower = h.kind; grab(q); ev({ type: 'tag', who: h.kind, target: q.kind }); break; }
        }
      }
    }
    // ---- 고구마 ----
    const pt = S.pot;
    if (!pt) return;
    if (pt.state === 'spawn') {
      const h = P(pt.target);
      if (!h.alive) { pt.target = alive()[0].kind; return; }
      const q = Math.min(1, (S.t - pt.spawnT) / POTATO.SPAWN_T);
      pt.x = FIRE.x + (h.x - FIRE.x) * q; pt.y = FIRE.y + (h.y - FIRE.y) * q;
      if (q >= 1) { pt.state = 'held'; pt.holder = h.kind; pt.born = S.t; h.holdT = S.t; ev({ type: 'give', who: h.kind, n: S.n }); }
      return;
    }
    if (pt.state === 'held') {
      const h = P(pt.holder); pt.x = h.x + Math.cos(h.face) * 0.1; pt.y = h.y + Math.sin(h.face) * 0.1;
    } else if (pt.state === 'fly') {
      const tg = pt.target && P(pt.target);
      if (tg && tg.alive && !tg.hidden) {   // 겨냥한 고양이 쪽으로 조금씩 휨
        const want = Math.atan2(tg.y - pt.y, tg.x - pt.x), cur = Math.atan2(pt.vy, pt.vx);
        const d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)), turn = Math.max(-POTATO.HOME * dt, Math.min(POTATO.HOME * dt, d));
        const v = Math.hypot(pt.vx, pt.vy); pt.vx = Math.cos(cur + turn) * v; pt.vy = Math.sin(cur + turn) * v;
      }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      // 고양이에 맞으면 받음
      for (const q of alive()) {
        if (q.hidden || (q.kind === pt.thrower && S.t - pt.throwT < POTATO.THROWER_SAFE)) continue;
        if (Math.hypot(q.x - pt.x, q.y - pt.y) < q.r + POTATO.CATCH_R) { grab(q); break; }
      }
      // 벽·물건·마당 끝에 부딪히면 빗나감
      if (pt.state === 'fly') {
        const hit = pushOut(M, col, pt, POTATO.CATCH_R);
        if (hit) {
          pt.state = 'miss'; pt.missT = S.t; pt.mx = pt.x; pt.my = pt.y;
          const vn = pt.vx * hit[0] + pt.vy * hit[1]; pt.vx = (pt.vx - 1.6 * vn * hit[0]) * 0.25; pt.vy = (pt.vy - 1.6 * vn * hit[1]) * 0.25;
          ev({ type: 'miss', who: pt.thrower, x: pt.x, y: pt.y });
        }
      }
    } else if (pt.state === 'miss') {
      // 던진 고양이에게 딱 2초에 도착: 처음엔 떨어진 자리에서 통 튀었다가 점점 빨라지며 따라감(다른 고양이는 받지 않음)
      const th = P(pt.thrower), q = Math.min(1, (S.t - pt.missT) / POTATO.MISS_T);
      const k = Math.max(0, (q - POTATO.MISS_HOP / POTATO.MISS_T) / (1 - POTATO.MISS_HOP / POTATO.MISS_T)), e = k * k * (3 - 2 * k);
      pt.x = pt.mx + (th.x - pt.mx) * e; pt.y = pt.my + (th.y - pt.my) * e; pt.stuck = q >= 1;
      if (q >= 1) { blast(th); return; }
    }
    // ---- 펑! (심지가 다 탐) ----
    if (S.pot && pt.state !== 'miss' && S.t - pt.born >= pt.fuse) {
      if (pt.state === 'held') die(P(pt.holder), 'held');
      else die(P(pt.thrower) || alive()[0], pt.state);
    }
  }

  function throwPot(p) {
    const pot = S.pot;
    pot.state = 'fly'; pot.thrower = p.kind; pot.throwT = S.t; pot.holder = null;
    pot.x = p.x + Math.cos(p.face) * (p.r + 0.05); pot.y = p.y + Math.sin(p.face) * (p.r + 0.05);
    pot.vx = Math.cos(p.face) * POTATO.THROW_V; pot.vy = Math.sin(p.face) * POTATO.THROW_V;
    let best = null, bd = 1e9;
    for (const q of alive()) {
      if (q === p || q.hidden) continue;
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
      const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - p.face), Math.cos(Math.atan2(dy, dx) - p.face)));
      if (da < POTATO.HOME_CONE && d < POTATO.HOME_RANGE && d < bd) { bd = d; best = q; }
    }
    pot.target = best ? best.kind : null;
    p.throws++;
    ev({ type: 'throw', who: p.kind, target: pot.target, x: pot.x, y: pot.y });
  }

  function stepGhost(p, inp, dt) {
    p.ghostCd = Math.max(0, p.ghostCd - dt);
    let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
    const a = Math.min(1, 6 * dt);
    p.vx += (ix * POTATO.GHOST_SPEED - p.vx) * a; p.vy += (iy * POTATO.GHOST_SPEED - p.vy) * a;
    if (Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
    if (inp.aim != null) p.face = inp.aim;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (M.bound) { const b = boundNear(M, p.x, p.y); if (b.d < 0.05) { p.x = b.qx + b.nx * 0.05; p.y = b.qy + b.ny * 0.05; } }
    else { p.x = Math.max(-M.w / 2, Math.min(M.w / 2, p.x)); p.y = Math.max(-M.h / 2, Math.min(M.h / 2, p.y)); }
    if (inp.act && p.ghostCd <= 0) {
      // 앞의 가장 가까운 고양이를 붙잡아 1초 느리게
      let best = null, bd = 1e9;
      for (const q of alive()) {
        if (q.hidden) continue;
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
        const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - p.face), Math.cos(Math.atan2(dy, dx) - p.face)));
        if (d < POTATO.GHOST_R && (da < POTATO.GHOST_CONE || d < 0.25) && d < bd) { bd = d; best = q; }
      }
      p.ghostCd = best ? POTATO.GHOST_CD : 0.6;
      if (best) { best.slowUntil = S.t + POTATO.GHOST_SLOW_T; ev({ type: 'haunt', who: p.kind, target: best.kind, x: best.x, y: best.y }); }
      else ev({ type: 'hauntMiss', who: p.kind, x: p.x, y: p.y });
    }
  }

  const ranking = () => [...alive().map((p) => p.kind), ...S.outOrder.slice().reverse()];
  return { S, step, ranking, rng, col, potTimeLeft };
}

// ───────────────────────── 컴퓨터 고양이 ─────────────────────────
export const POTATO_BOT = { LAG0: 0.2, LAG1: 0.25, THROW_DIST: 1.3, AIM_NOISE: 0.3, DASH_P: 0.45, PANIC: 0.65, TENT_P: 0.5 };

/** 던진 고구마가 (x,y)에서 (tx,ty)까지 막힘 없이 가는지 대강 봄 */
function clearShot(G, x, y, tx, ty) {
  const M = G.S.map, n = Math.ceil(Math.hypot(tx - x, ty - y) / 0.08);
  for (let i = 1; i < n; i++) { const q = { x: x + ((tx - x) * i) / n, y: y + ((ty - y) * i) / n }; if (pushOut(M, G.col, q, POTATO.CATCH_R)) return false; }
  return true;
}

export function potatoBot(G, kind, mem, B = POTATO_BOT) {
  const S = G.S, p = S.players.find((q) => q.kind === kind), pot = S.pot;
  mem.skill ??= 0.55 + G.rng() * 0.4;
  const out = {};
  const live = S.players.filter((q) => q.alive && !q.hidden);
  if (p.ghost) {
    // 유령: 반은 들고 있는 고양이를 방해, 반은 도망치는 고양이를 붙잡아 줌
    mem.mode ??= G.rng() < 0.5 ? 'hinder' : 'help';
    const holder = pot && pot.state === 'held' ? live.find((q) => q.kind === pot.holder) : null;
    let tg = null;
    if (holder && mem.mode === 'hinder') tg = holder;
    else if (holder) { let bd = 1e9; for (const q of live) { if (q === holder) continue; const d = Math.hypot(q.x - holder.x, q.y - holder.y); if (d < bd) { bd = d; tg = q; } } }
    else tg = live[0];
    if (!tg) return out;
    const dx = tg.x - p.x, dy = tg.y - p.y, d = Math.hypot(dx, dy) || 1;
    out.x = dx / d; out.y = dy / d;
    if (d < POTATO.GHOST_R * 0.9 && p.ghostCd <= 0 && G.rng() < 0.08 + mem.skill * 0.1) { out.act = true; out.aim = Math.atan2(dy, dx); }
    return out;
  }
  if (!p.alive || p.hidden) return out;
  const others = live.filter((q) => q !== p);
  if (pot && pot.state === 'held' && pot.holder === kind) {
    // 들고 있음: 가장 가까운 고양이를 쫓아가, 막힘 없이 가깝고 던질 수 있으면 던짐 (김이 많이 나면 더 멀리서도)
    let tg = null, bd = 1e9; for (const q of others) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; tg = q; } }
    if (!tg) return out;
    const dx = tg.x - p.x, dy = tg.y - p.y, d = Math.hypot(dx, dy) || 1;
    out.x = dx / d; out.y = dy / d;
    const left = G.potTimeLeft(pot), heat = 1 - left / pot.fuse + (G.rng() - 0.5) * 0.2;
    const ready = S.t - p.holdT >= POTATO.HOLD_MIN + (mem.wait ??= G.rng() * 0.4) && left >= POTATO.LOCK;
    const range = B.THROW_DIST * (heat > B.PANIC ? 1.6 : 1) * (0.8 + mem.skill * 0.4);
    if (ready && d < range && G.rng() < 0.12 + mem.skill * 0.25 && clearShot(G, p.x, p.y, tg.x, tg.y)) {
      out.act = true; out.aim = Math.atan2(dy + tg.vy * 0.25, dx + tg.vx * 0.25) + (G.rng() - 0.5) * B.AIM_NOISE * (1.4 - mem.skill);
      mem.wait = null;
    }
    return out;
  }
  // 안 들고 있음: 위협에서 멀어짐 + 테두리·불똥 피하기 + 가끔 텐트로 빠져나가기
  let fx = 0, fy = 0;
  const doom = pot && pot.state === 'miss' ? S.players.find((q) => q.kind === pot.thrower) : null;
  if (doom === p && others.length) {      // 곧 터짐: 혼자 가지 않게 가장 가까운 고양이에게 붙음
    const q = others.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b)), dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
    out.x = dx / d; out.y = dy / d; return out;
  }
  const threat = doom ? (doom !== p && Math.hypot(doom.x - p.x, doom.y - p.y) < 1.2 ? { state: 'doom', x: doom.x, y: doom.y } : null) : pot && (pot.state === 'held' || pot.state === 'fly' || pot.state === 'spawn') ? pot : null;
  if (threat) {
    const tx = threat.x, ty = threat.y, d = Math.hypot(p.x - tx, p.y - ty) || 0.01;
    const w = threat.state === 'fly' ? 1.4 : 1;
    fx += ((p.x - tx) / d) * w / Math.max(0.3, d); fy += ((p.y - ty) / d) * w / Math.max(0.3, d);
    if (threat.state === 'fly' && threat.thrower !== kind) {
      const vx = threat.vx, vy = threat.vy, rel = (p.x - tx) * vx + (p.y - ty) * vy;
      if (rel > 0 && d < 0.7 && p.dashCd <= 0 && !mem.dashed && G.rng() < B.DASH_P * mem.skill) {
        const side = (p.x - tx) * -vy + (p.y - ty) * vx >= 0 ? 1 : -1;
        out.act = true; out.aim = Math.atan2(vx * side, -vy * side); mem.dashed = true;
      }
    } else mem.dashed = false;
    if (threat.state === 'held' && d < 0.45 && p.dashCd <= 0 && G.rng() < 0.05 * mem.skill) { out.act = true; out.aim = Math.atan2(p.y - ty, p.x - tx); }
    // 텐트: 쫓기는데 문이 가까우면 문 앞에 서서 빠져나감
    if (threat.state === 'held' && S.tents.length > 1) {
      if (mem.tent == null && d < 1.1 && G.rng() < 0.02 * B.TENT_P * 10 * mem.skill) {
        let bt = -1, bdd = 0.9; S.tents.forEach((tn, i) => { const dd = Math.hypot(tn.door[0] - p.x, tn.door[1] - p.y); if (dd < bdd) { bdd = dd; bt = i; } });
        if (bt >= 0) mem.tent = bt;
      }
      if (mem.tent != null) {
        const tn = S.tents[mem.tent], dx = tn.door[0] - p.x, dy = tn.door[1] - p.y, dd = Math.hypot(dx, dy);
        if (dd > 0.08) { out.x = dx / dd; out.y = dy / dd; } else { out.x = 0; out.y = 0; }
        if (d < 0.3) mem.tent = null;   // 너무 바짝 붙으면 포기
        return out;
      }
    } else mem.tent = null;
  }
  // 판자: 쫓기는 중에 세워진 판자 옆을 지나면 넘어뜨림
  if (threat && threat.state === 'held' && !out.act) {
    const near = S.pallets.find((b) => b.state === 'up' && Math.hypot(p.x - b.x, p.y - b.y) < POTATO.PALLET_R * 0.9);
    if (near && Math.hypot(p.x - threat.x, p.y - threat.y) < 1.8 && G.rng() < 0.15 * mem.skill) out.act = true;
  }
  // 테두리에서 밀어냄
  const M = S.map;
  if (M.bound) { const b = boundNear(M, p.x, p.y); if (b.d < 0.6) { fx += b.nx * (0.6 - b.d) * 3; fy += b.ny * (0.6 - b.d) * 3; } }
  // 모닥불·불똥 피하기
  { const dx = p.x - S.fire.x, dy = p.y - S.fire.y, d = Math.hypot(dx, dy) || 0.01; if (d < S.fireR + 0.4) { fx += (dx / d) * 0.8; fy += (dy / d) * 0.8; } }
  for (const s of S.sparks) { if (s.state === 'gone' || s.state === 'wind') continue; const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 0.01; if (d < 0.45) { fx += (dx / d) * (0.5 - d) * 2 * mem.skill; fy += (dy / d) * (0.5 - d) * 2 * mem.skill; } }
  for (const q of others) { const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 0.01; if (d < 0.5) { fx += (dx / d) * 0.4; fy += (dy / d) * 0.4; } }
  if (!mem.dir || S.t >= mem.next) { mem.dir = [fx, fy]; mem.next = S.t + B.LAG0 + G.rng() * B.LAG1; }
  const l = Math.hypot(mem.dir[0], mem.dir[1]);
  if (l > 0.15) { out.x = (mem.dir[0] / l) * Math.min(1, l); out.y = (mem.dir[1] / l) * Math.min(1, l); }
  return out;
}

export { defaultPotatoMap };
