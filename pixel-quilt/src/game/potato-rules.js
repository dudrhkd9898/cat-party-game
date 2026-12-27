// 개인전 미니게임 "뜨거운 군고구마" 규칙 (화면과 따로) — 5판 2026-12-19 (기획서 9장, 2026-12-18 사용자 결정 반영)
// 좌표는 마당 가운데 기준 m (x 오른쪽, y 뒤쪽 = 화면 위쪽).
// - 새 군고구마는 모닥불에서 펑 튀어나와 무작위 한 마리 머리 위로(0.9초, 그동안 시간 안 감). 8~15초(안 보임) 뒤 펑! 그때 들고 있던 고양이 탈락.
// - (2026-12-27 사용자) **던지기도 돌진도 없음.** 고구마는 몸이 닿으면 넘어간다(받자마자 바로 넘길 수 있음: 같은 날 10:13 사용자. 방금 준 고양이에게만 BUMP_CD 동안 안 돌아감). 들고 있는 고양이가 조금 더 빠름.
// - 닿으면 두 고양이가 서로 튕겨 나감(BUMP_V, 넘길 때는 더 세게 PASS_V). 움직임은 바로 됨.
// - (2026-12-27 사용자) **언덕 두 단과 점프.** 단(맵 tiers)의 앞 벽은 막히고, 점프하면 한 단씩 올라섬. 내려올 때는 그냥 걸어 떨어짐. 그루터기·바위·통나무 의자·쓰러진 판자(top 이 있는 물건)도 점프로 올라서거나 넘음.
//   높이가 TOUCH_Z 넘게 다르면 닿지 않음: 점프로 술래를 뛰어넘을 수 있음.
// - (2026-12-27 사용자) **방방 버섯**: 밟으면 가장 높은 바위 위까지 튀어 오름. **털실 뭉치**: 높은 바위 위에 있다가 고양이가 밀면 마당으로 굴러 내려가, 맞은 고양이를 크게 튕김(들고 있던 고구마는 그대로).
//   바위와 통나무에 부딪히면 튕겨 다니고, 마당에서 YARN_LIFE 초 뒤 사라졌다가 YARN_BACK 초 뒤 제자리에 다시 생김.
// - (2026-12-27 10:46 사용자) **막힌 곳 없음, 바다에 빠지면 탈락.** 캠프 맵은 섬 끝까지 다 다닐 수 있고, 끝(맵 bound)을 넘으면 떨어짐. 들고 있던 고구마도 같이 빠지고 새 고구마가 나옴. 털실도 빠짐.
// - 탈락한 고양이는 **유령**: 마당을 떠다니며 냥!으로 앞의 고양이를 1초 붙잡아 느리게(5초에 한 번). 고구마는 못 받음.
// - 텐트 두 개(맵에 있으면): 문 앞에 1초 서 있으면 들어가서 반대쪽 텐트로 튀어나옴.
// - 판 중간 사건: 약 20초에 바람이 불어 장작이 모닥불로 쓰러지고 불길이 커짐(모닥불 둘레 막힘이 넓어짐).
//   그 뒤 몇 초마다 불똥이 튀어 바닥에 떨어지고, 밟으면 불똥은 사라지고 1초 화들짝(못 움직임).
// - (2026-12-19) 판자 2곳(데바데처럼): 고구마를 안 든 고양이가 옆에서 누르면(점프 버튼이 그 자리에서만 바뀜) 쓰러져 길을 막음.
//   쓰러질 때 밑에 있던 고양이는 1.2초 화들짝, 8초 뒤 다시 세워짐.
// - 시간 제한 없음: 마지막 한 마리가 남을 때까지. 등수 = 늦게 탈락할수록 높음.
import { makeRng } from './board-rules.js';
import { defaultPotatoMap, normalizeMap, collidersOf, pushOut, freeSpot, boundNear } from './map-data.js';
import { CAMP } from './camp-layout.js';

export const POTATO = {
  R: 0.18,                                                     // 2026-12-27 사용자: 고양이와 물건 크기를 같은 비율로 1.5배. 아래 거리들도 함께 1.5배
  SPEED: 2.3, HOLD_SPEED: 2.5, ACCEL: 10, FRICTION: 4.25,                      // FRICTION = 튕긴 속도가 줄어드는 빠르기. 튕기는 거리 = 속도 ÷ FRICTION
  FUSE_MIN: 11, FUSE_MAX: 18,
  JUMP_V: 5.55, GRAV: 17.9, STEP: 0.09, TOUCH_Z: 0.36,          // 점프 꼭대기 0.86m · 떠 있는 시간 0.62초. STEP = 걸어서 올라가는 턱, TOUCH_Z = 서로 닿는 높이 차이
  BUMP_V: 8.5, PASS_V: 13, BUMP_CD: 0.25,                       // 닿으면 서로 튕김(2m), 고구마가 넘어갈 때는 더 세게(3m). 2026-12-27 사용자: 2배, 다시 2배, 또 2배. BUMP_CD = 같은 둘이 다시 튕기기까지
  GHOST_SPEED: 2.2, GHOST_R: 0.67, GHOST_CONE: 1.2, GHOST_CD: 5.0, GHOST_SLOW_T: 1.0, GHOST_SLOW: 0.35,
  TENT_WAIT: 1.0, TENT_R: 0.37, TENT_GO: 0.35, TENT_OUT: 0.45,
  WIND_T: 19.2, COLLAPSE_T: 20.0, FIRE_GROW_T: 0.35, FIRE_R1: 0.72, FIRE_SIZE: 2.65, RACK_GONE: 0.45,
  SPARK_GAP0: 2.2, SPARK_GAP1: 3.8, SPARK_WIND: 0.8, SPARK_FLY: 0.8, SPARK_LIFE: 9, SPARK_MAX: 5, SPARK_D0: 1.1, SPARK_D1: 2.6, SPARK_R: 0.1, BURN_T: 1.0,
  GAP: 1.6, SPAWN_T: 0.9,
  TAG_R: 0.045,                                                 // 닿았다고 보는 거리: 반지름 합 + 이만큼
  MUSH: [-0.6, 1.95], MUSH_R: 0.32, MUSH_H: 0.3, MUSH_V: 7.2,   // 버섯 자리·밟히는 거리·갓 높이·튀어 오르는 속도(꼭대기 1.75m)
  YARN: [0.25, 2.92], YARN_R: 0.34, YARN_GO: 2.6, YARN_ROLL: 3.8, YARN_HIT: 12.75, YARN_HOP: 3.2, YARN_STUN: 0.35, YARN_LIFE: 4.5, YARN_BACK: 7,      // 털실: 자리·반지름·밀린 속도·마당에 떨어진 뒤의 속도·맞은 고양이가 튕기는 세기와 뛰어오름
  PALLET_R: 0.75, PALLET_HY: 0.1, PALLET_DOWN: 8.0, PALLET_STUN: 1.2, PALLET_FALL: 0.25,
  SEA: CAMP.sea,                                                 // 바다 높이: 여기까지 떨어지면 탈락
};

/** 바닷가 언덕 캠프 맵(규칙용): tools/maps/make_camp.py 가 쓴 자리 값으로 만듦 */
export function campMap() {
  const [x0, y0, x1, y1] = CAMP.box;
  return normalizeMap({
    v: 1, game: 'potato', name: '바닷가 언덕 캠프', camp: true,
    w: Math.max(Math.abs(x0), Math.abs(x1)) * 2 + 0.2, h: Math.max(Math.abs(y0), Math.abs(y1)) * 2 + 0.2,
    env: { ground: 'd', fence: false, bg: '#e9c2b2', light: 'dusk', grassEdge: false },
    bound: CAMP.bound, extra: { circles: CAMP.circles, boxes: CAMP.boxes }, tents: CAMP.tents,
    pallets: CAMP.pallets || [], tiers: CAMP.tiers || [],
    objects: [{ id: 'fire', def: 'fire', x: CAMP.fire.x, y: CAMP.fire.y, s: (CAMP.fire.r * 2) / 0.52 }],
  });
}

export function createPotato(kinds, { seed = Date.now(), map = null } = {}) {
  const rng = makeRng(seed);
  const M = normalizeMap(map || campMap()), col = collidersOf(M);
  const fo = M.objects.find((o) => o.def === 'fire'), FIRE = fo ? { x: fo.x, y: fo.y } : { x: 0, y: 0 };
  const fireC = col.circles.find((c) => c.def === 'fire'), FIRE_R0 = fireC ? fireC.r : 0;
  const TENTS = M.tents || [];
  // 언덕: 그 자리의 땅 높이. solid(z) = 높이 z 에 있는 고양이를 막는 물건만, 단의 벽은 pushTiers
  const OPEN = !!M.camp, VOID = -9;      // OPEN = 둘레가 막히지 않고 바다인 맵. 섬 자체도 높이 0 의 단(떨어진 뒤에는 섬 옆 바위에 막힘). VOID = 땅이 없는 곳의 높이
  const TIERS = [...(OPEN ? [{ h: 0, bound: M.bound }] : []), ...(M.tiers || []).map((t) => ({ h: t.h, bound: t.poly }))], level = (x, y) => TIERS.reduce((h, t) => (t.h > h && boundNear(t, x, y).d >= 0 ? t.h : h), OPEN ? VOID : 0);
  const low = (o, z) => o.top != null && o.top <= z + POTATO.STEP, solid = (z, soft) => ({ circles: col.circles.filter((o) => (o.top != null) === soft && !low(o, z)), boxes: col.boxes.filter((o) => (o.top != null) === soft && !low(o, z)), segs: soft ? [] : col.segs });      // soft = 점프로 올라설 수 있는 것
  const inBox = (b, x, y, m = 0) => { const c = Math.cos(b.rot), s = Math.sin(b.rot); return Math.abs((x - b.x) * c + (y - b.y) * s) < b.hx + m && Math.abs(-(x - b.x) * s + (y - b.y) * c) < b.hy + m; };
  /** 높이 z 에서 발이 닿는 바닥: 땅이나, 그 위에 올라선 물건 */
  function floor(x, y, z) {
    let h = level(x, y); for (const o of col.circles) if (low(o, z) && Math.hypot(x - o.x, y - o.y) < o.r + 0.05) h = Math.max(h, o.top); for (const b of col.boxes) if (low(b, z) && inBox(b, x, y, 0.05)) h = Math.max(h, b.top);
    for (const b of pallets) if (b.state === 'down' && b.top <= z + POTATO.STEP && inBox(b, x, y, 0.05)) h = Math.max(h, b.top); return h;
  }
  /** 단의 벽: 아직 그 높이가 아니면 앞 모서리 밖에 머묾 */
  function pushTiers(p, r) { let hit = null; for (const t of TIERS) { if (t.h <= p.z + POTATO.STEP) continue; const b = boundNear(t, p.x, p.y); if (b.d > -r) { p.x = b.qx - b.nx * r; p.y = b.qy - b.ny * r; hit = [-b.nx, -b.ny]; } } return hit; }
  const FREE = M.bound ? { ...M, bound: null, w: 99, h: 99 } : M;      // 물건만 볼 때: 마당 끝에 닿은 것은 점프로 넘을 것이 아님
  /** 벽과 물건 밖으로. 막혔으면 막은 면의 방향. p.wall = 점프로 넘을 수 있는 것에 막힌 때(컴퓨터 고양이가 봄) */
  function collide(p) { const t = pushTiers(p, p.r), a = pushOut(FREE, solid(p.z, true), p, p.r) || pushPallets(p, p.r), h = pushOut(OPEN ? FREE : M, solid(p.z, false), p, p.r, { water: true }); if (t && (a || h)) pushTiers(p, p.r); if (t || a) p.wall = S.t; return h || a || t; }
  // 판자: state 'up'(세워 둠) | 'down'(쓰러져 길을 막음)
  const PALLETS = (map ? map.pallets : campMap().pallets || []) || [];
  const pallets = PALLETS.map((q, i) => ({ i, x: q.x, y: q.y, rot: q.rot, hx: q.len / 2 + 0.06, hy: POTATO.PALLET_HY, top: level(q.x, q.y) + 0.4, state: 'up', at: -9 }));
  /** 쓰러진 판자 밖으로 밀어냄 */
  function pushPallets(p, r) {
    let hit = null;
    for (const b of pallets) {
      if (b.state !== 'down' || S.t - b.at < POTATO.PALLET_FALL || b.top <= p.z + POTATO.STEP) continue;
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
  const mush = TIERS.length ? { x: POTATO.MUSH[0], y: POTATO.MUSH[1], hit: -9 } : null, home = () => ({ state: 'rest', x: POTATO.YARN[0], y: POTATO.YARN[1], z: level(...POTATO.YARN), r: POTATO.YARN_R, vx: 0, vy: 0, vz: 0, at: S.t, down: 0, by: null, wall: -9, hits: {} });
  const clear = (x, y) => !TIERS.length || Math.hypot(x - mush.x, y - mush.y) > 0.6 && level(x, y) === 0 && !pushTiers({ x, y, z: 0 }, 0.25) && (!OPEN || boundNear(M, x, y).d > 0.8), start = [];
  for (let i = 0; i < kinds.length; i++) {
    let sp;
    for (let k = 0; k < 60; k++) { sp = freeSpot(M, col, rng, 0.25); if (start.every((q) => Math.hypot(q[0] - sp[0], q[1] - sp[1]) > 1.2) && Math.hypot(sp[0] - FIRE.x, sp[1] - FIRE.y) > 1.2 && clear(...sp)) break; }
    start.push(sp);
  }
  const players = kinds.map((k, i) => ({ kind: k, r: POTATO.R, x: start[i][0], y: start[i][1], vx: 0, vy: 0, kx: 0, ky: 0,
    face: Math.atan2(FIRE.y - start[i][1], FIRE.x - start[i][0]),
    z: 0, vz: 0, air: false, wall: -9,
    alive: true, ghost: false, out: -1, stun: 0, burnT: -9, slowUntil: -9, holdT: -9,
    ghostCd: 0, tentWait: 0, tentAt: -1, tent: null, hidden: false, gives: 0, catches: 0, held: 0 }));
  // 고구마: state = 'spawn' | 'held'
  const S = { t: 0, players, events: [], over: false, outOrder: [], pot: null, nextPotAt: 1.0, n: 0, map: M, fire: FIRE, fireR: FIRE_R0, fireR0: FIRE_R0,
    collapsed: false, wind: false, sparks: [], nextSpark: 1e9, tents: TENTS, pallets, rackGone: false, mush, yarn: null };
  if (mush) S.yarn = home();
  const ev = (e) => S.events.push({ t: S.t, ...e });
  const alive = () => players.filter((p) => p.alive);
  const P = (k) => players.find((p) => p.kind === k);

  function newPotato() {
    const a = alive(), h = a[Math.floor(rng() * a.length)];
    S.n++;
    S.pot = { state: 'spawn', holder: null, x: FIRE.x, y: FIRE.y, fuse: POTATO.FUSE_MIN + rng() * (POTATO.FUSE_MAX - POTATO.FUSE_MIN), born: 1e9,
      spawnT: S.t, target: h.kind };
    ev({ type: 'spawn', target: h.kind, n: S.n });
  }
  /** from 이 들고 있던 고구마가 p 에게 넘어감 */
  function pass(from, p) {
    S.pot.holder = p.kind; S.pot.from = from.kind; p.holdT = S.t; p.catches++; from.gives++;
    ev({ type: 'tag', who: from.kind, target: p.kind, x: (p.x + from.x) / 2, y: (p.y + from.y) / 2, z: (p.z + from.z) / 2 });
  }
  const bumped = new Map();
  /** 닿은 두 고양이를 서로 반대쪽으로 튕김. 서로 다가오던 속도는 지움. 방금 튕긴 둘이면 false */
  function bounce(a, b, v) {
    const key = a.kind + b.kind; if (S.t - (bumped.get(key) ?? -9) < POTATO.BUMP_CD) return false; bumped.set(key, S.t);
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
    for (const [p, s] of [[a, -1], [b, 1]]) { const w = Math.min(0, (p.vx * nx + p.vy * ny) * s); p.vx -= w * nx * s; p.vy -= w * ny * s; p.kx += nx * s * v; p.ky += ny * s * v; }
    return true;
  }
  /** 탈락. why = 'boom' 고구마가 터짐 | 'sea' 바다에 빠짐 */
  function die(victim, why = 'boom') {
    victim.alive = false; victim.ghost = true; victim.out = S.t; victim.stun = 0; victim.hidden = false; victim.tent = null; victim.kx = victim.ky = 0;
    S.outOrder.push(victim.kind); const at = why === 'boom' && S.pot || victim;
    ev({ type: why, who: victim.kind, x: at.x, y: at.y, z: victim.z });
    if (why === 'boom' || S.pot?.holder === victim.kind) { S.pot = null; S.nextPotAt = S.t + POTATO.GAP; }
    if (alive().length <= 1) { S.over = true; ev({ type: 'over', winner: alive()[0]?.kind }); }
  }
  function sparkSpot() {
    for (let i = 0; i < 40; i++) {
      const a = rng() * Math.PI * 2, d = POTATO.SPARK_D0 + rng() * (POTATO.SPARK_D1 - POTATO.SPARK_D0);
      const x = FIRE.x + Math.cos(a) * d, y = FIRE.y + Math.sin(a) * d, q = { x, y };
      if (!pushOut(M, col, q, 0.1, { water: true }) && clear(x, y)) return [x, y];
    }
    return null;
  }

  /** 털실 뭉치: 밀면 구르고, 부딪히면 튕기고, 맞은 고양이를 날림 */
  function stepYarn(dt) {
    const b = S.yarn; if (!b) return;
    if (b.state === 'gone') { if (S.t - b.at >= POTATO.YARN_BACK) { S.yarn = home(); ev({ type: 'yarnBack', x: S.yarn.x, y: S.yarn.y, z: S.yarn.z }); } return; }
    if (b.state === 'roll') {
      b.x += b.vx * dt; b.y += b.vy * dt; const f = Math.exp(-0.35 * dt); b.vx *= f; b.vy *= f;
      { const l = Math.hypot(b.x, b.y) || 1; if (b.down && Math.hypot(b.x / 3, b.y / 1.4) > 1) { b.vx -= b.x / l * 5 * dt; b.vy -= b.y / l * 5 * dt; } }      // 마당 가장자리는 안쪽으로 비탈: 구석에 끼지 않고 가운데로 돌아옴
      const n = collide(b), vn = n ? b.vx * n[0] + b.vy * n[1] : 0; if (vn < 0) { b.vx -= 1.8 * vn * n[0]; b.vy -= 1.8 * vn * n[1]; if (vn < -1) ev({ type: 'yarnWall', x: b.x, y: b.y, z: b.z, v: -vn }); }
      const h = floor(b.x, b.y, b.z); if (b.z < POTATO.SEA) { b.state = 'gone'; b.at = S.t; ev({ type: 'yarnSea', x: b.x, y: b.y, z: POTATO.SEA }); return; } b.vz -= POTATO.GRAV * dt; b.z += b.vz * dt;
      if (b.z <= h) {
        if (b.vz < -1.5) { ev({ type: 'yarnLand', x: b.x, y: b.y, z: h, v: -b.vz }); const s = Math.hypot(b.vx, b.vy) || 1, k = Math.max(1, POTATO.YARN_ROLL / s); b.vx *= k; b.vy *= k; }      // 떨어진 힘으로 더 빨리 구름
        b.z = h; b.vz = b.vz < -1.5 ? -b.vz * 0.35 : 0;
      }
      if (!b.down && b.z < 0.3) b.down = S.t;
      if (b.down ? S.t - b.down > POTATO.YARN_LIFE : S.t - b.at > 6) { b.state = 'gone'; b.at = S.t; ev({ type: 'yarnGone', x: b.x, y: b.y, z: b.z }); return; }
    }
    for (const p of alive()) {
      const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1e-6, mm = p.r + b.r, nx = dx / d, ny = dy / d; if (p.hidden || d >= mm || Math.abs(p.z - b.z) > 0.55) continue;
      if (b.state === 'rest') {      // 민 쪽의 반대로, 늘 마당 쪽으로 기울어 굴러감
        const l = Math.hypot(-nx, -ny - 0.9) || 1; b.state = 'roll'; b.at = S.t; b.by = p.kind; b.hits[p.kind] = S.t; b.vx = -nx / l * POTATO.YARN_GO; b.vy = (-ny - 0.9) / l * POTATO.YARN_GO; ev({ type: 'yarnPush', who: p.kind, x: b.x, y: b.y, z: b.z });
      } else if (b.vx * nx + b.vy * ny > 0.4 && S.t - (b.hits[p.kind] ?? -9) > 0.6) {
        b.hits[p.kind] = S.t; const s = Math.hypot(b.vx, b.vy), hx = b.vx / s + nx * 0.8, hy = b.vy / s + ny * 0.8, l = Math.hypot(hx, hy) || 1;
        p.kx = hx / l * POTATO.YARN_HIT; p.ky = hy / l * POTATO.YARN_HIT; p.vx = p.vy = 0; p.vz = POTATO.YARN_HOP; p.air = true; p.stun = Math.max(p.stun, POTATO.YARN_STUN);
        ev({ type: 'yarnHit', who: p.kind, by: b.by, x: (p.x + b.x) / 2, y: (p.y + b.y) / 2, z: p.z });
      }
      p.x = b.x + nx * mm; p.y = b.y + ny * mm; collide(p);
    }
  }

  /** inputs[kind] = {x, y, act(누른 순간: 점프·판자·유령 붙잡기), aim(보는 방향, 컴퓨터용)} */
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
      if (!p.alive || S.over) continue;
      p.stun = Math.max(0, p.stun - dt);
      // 텐트 안을 지나는 중: 잠깐 안 보이고, 반대쪽 텐트 문 앞으로 튀어나옴
      if (p.tent) {
        if (S.t - p.tent.t0 >= POTATO.TENT_GO) {
          const to = TENTS[p.tent.to], d = [Math.cos(to.face), Math.sin(to.face)];
          p.x = to.door[0] + d[0] * POTATO.TENT_OUT; p.y = to.door[1] + d[1] * POTATO.TENT_OUT; p.z = level(p.x, p.y); p.vz = 0; p.air = false; p.face = to.face;
          p.vx = d[0] * 0.6; p.vy = d[1] * 0.6; p.kx = p.ky = 0; p.tent = null; p.hidden = false; p.tentWait = 0;
          ev({ type: 'tentOut', who: p.kind, tent: to.name, x: p.x, y: p.y, z: p.z });
        } else continue;
      }
      const holding = pot && pot.state === 'held' && pot.holder === p.kind;
      if (holding) p.held += dt;
      let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
      if (p.stun > 0 || p.z < -POTATO.STEP) ix = iy = 0;
      let sp = holding ? POTATO.HOLD_SPEED : POTATO.SPEED;
      if (S.t < p.slowUntil) sp *= POTATO.GHOST_SLOW;
      const a = Math.min(1, POTATO.ACCEL * dt);
      p.vx += (ix * sp - p.vx) * a; p.vy += (iy * sp - p.vy) * a;
      if (p.stun <= 0 && Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
      if (inp.aim != null && p.stun <= 0) p.face = inp.aim;
      if (inp.act && p.stun <= 0 && !p.air && !holding && nearPallet(p)) {
        const b = nearPallet(p);
        b.state = 'down'; b.at = S.t; b.by = p.kind;
        ev({ type: 'palletDown', who: p.kind, i: b.i, x: b.x, y: b.y });
        // 밑에 있던 고양이는 화들짝 + 판자 밖으로 (넘어뜨린 고양이는 자기 쪽으로 비켜남)
        for (const q of players) {
          if (!q.alive || q.hidden || q.z > b.top - 0.1) continue;
          const c = Math.cos(b.rot), s = Math.sin(b.rot), lx = (q.x - b.x) * c + (q.y - b.y) * s, ly = -(q.x - b.x) * s + (q.y - b.y) * c;
          if (Math.abs(lx) < b.hx + q.r * 0.5 && Math.abs(ly) < b.hy + q.r) {
            const side = q === p ? (ly >= 0 ? 1 : -1) || 1 : (ly >= 0 ? 1 : -1) || 1, nly = side * (b.hy + q.r + 0.01);
            q.x = b.x + lx * c - nly * s; q.y = b.y + lx * s + nly * c;
            if (q !== p) { q.stun = Math.max(q.stun, POTATO.PALLET_STUN); ev({ type: 'palletHit', who: q.kind, x: q.x, y: q.y }); }
          }
        }
      } else if (inp.act && p.stun <= 0 && !p.air) { p.vz = POTATO.JUMP_V; p.air = true; ev({ type: 'jump', who: p.kind, x: p.x, y: p.y, z: p.z }); }
      const f = Math.exp(-POTATO.FRICTION * dt); p.kx *= f; p.ky *= f;
      let hit = null; for (let i = 0, dx = (p.vx + p.kx) * dt, dy = (p.vy + p.ky) * dt, n = Math.ceil(Math.hypot(dx, dy) / 0.1) || 1; i < n; i++) { p.x += dx / n; p.y += dy / n; hit = collide(p) || hit; }      // 세게 튕겨도 얇은 판자를 뚫지 않게 조금씩. 옆으로 막는 것은 떨어지기 전의 높이로(빠르게 떨어질 때 바위 속으로 들어갔다 밀려나지 않게)
      { const h = floor(p.x, p.y, p.z); if (p.air) { p.vz -= POTATO.GRAV * dt; p.z += p.vz * dt; if (p.vz <= 0 && p.z <= h) { if (p.vz < -1) ev({ type: 'land', who: p.kind, x: p.x, y: p.y, z: h }); p.z = h; p.vz = 0; p.air = false; } } else if (p.z > h + POTATO.STEP) p.air = true; else p.z = h; }
      if (p.z < -POTATO.STEP) { if (!p.slip) { p.slip = true; ev({ type: 'slip', who: p.kind, x: p.x, y: p.y, z: p.z }); } if (p.z < POTATO.SEA + 0.1) { die(p, 'sea'); continue; } }
      if (hit) { const kn = p.kx * hit[0] + p.ky * hit[1]; if (kn < 0) { p.kx -= kn * hit[0]; p.ky -= kn * hit[1]; } }
      // 방방 버섯: 갓을 밟으면 높이 튀어 오름
      if (mush && p.vz <= 0 && p.z <= POTATO.MUSH_H && Math.hypot(p.x - mush.x, p.y - mush.y) < POTATO.MUSH_R) { p.z = POTATO.MUSH_H; p.vz = POTATO.MUSH_V; p.air = true; mush.hit = S.t; ev({ type: 'mush', who: p.kind, x: mush.x, y: mush.y, z: p.z }); }
      // 불똥 밟기: 불똥은 사라지고 1초 화들짝
      for (const s of S.sparks) {
        if (s.state === 'lie' && p.z < 0.15 && Math.hypot(p.x - s.x, p.y - s.y) < p.r + POTATO.SPARK_R) {
          s.state = 'gone'; p.stun = Math.max(p.stun, POTATO.BURN_T); p.burnT = S.t;
          ev({ type: 'burn', who: p.kind, x: s.x, y: s.y });
        }
      }
      // 텐트 문 앞에 1초 서 있으면 들어감
      let at = -1;
      if (!p.air) TENTS.forEach((tn, i) => { if (Math.hypot(p.x - tn.door[0], p.y - tn.door[1]) < POTATO.TENT_R) at = i; });
      if (at >= 0 && TENTS.length > 1 && p.stun <= 0) {
        if (p.tentAt !== at) { p.tentAt = at; p.tentWait = 0; }
        p.tentWait += dt;
        if (p.tentWait >= POTATO.TENT_WAIT) {
          p.tent = { to: (at + 1) % TENTS.length, t0: S.t }; p.hidden = true; p.vx = p.vy = 0;
          ev({ type: 'tentIn', who: p.kind, tent: TENTS[at].name });
        }
      } else { p.tentAt = -1; p.tentWait = 0; }
    }
    // 닿으면 서로 튕김(유령·텐트 안은 빼고). 한쪽이 고구마를 들고 있으면 넘어감
    const al = alive().filter((p) => !p.hidden), h = pot && pot.state === 'held' && P(pot.holder);
    for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) {
      const a = al[i], b = al[j], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy), mm = a.r + b.r;
      if (dd >= mm + POTATO.TAG_R || dd < 1e-6 || Math.abs(a.z - b.z) > POTATO.TOUCH_Z) continue;
      if (dd < mm) { const o = (mm - dd) / 2; a.x -= (dx / dd) * o; a.y -= (dy / dd) * o; b.x += (dx / dd) * o; b.y += (dy / dd) * o; }
      const from = h && pot.holder === h.kind && (h === a || h === b) && !((h === a ? b : a).kind === pot.from && S.t - h.holdT < POTATO.BUMP_CD) ? h : null;
      if (from) { bumped.delete(a.kind + b.kind); bounce(a, b, POTATO.PASS_V); pass(from, from === a ? b : a); }
      else if (bounce(a, b, POTATO.BUMP_V)) ev({ type: 'bump', a: a.kind, b: b.kind, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
    }
    stepYarn(dt);
    // 서로 밀다가 물건 속으로 들어가지 않게 한 번 더 (두 번 돌려 끼인 곳도 풀어 줌)
    for (const p of al) for (let k = 0; k < 2; k++) collide(p);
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
    }
    // ---- 펑! (심지가 다 탐) ----
    if (pt.state === 'held' && S.t - pt.born >= pt.fuse) die(P(pt.holder));
  }

  // 컴퓨터 고양이가 도망쳐 올라갈 자리: 마당에서 한 번에 오를 수 있는 바위마다 가운데쯤
  const steps = TIERS.filter((t) => t.h > 0 && t.h < 0.85).map((t) => { const q = []; for (let x = -4; x <= 4; x += 0.15) for (let y = 0; y <= 4; y += 0.15) if (level(x, y) === t.h && boundNear(M, x, y).d > 0.25) q.push([x, y]); return q.reduce((a, b) => [a[0] + b[0] / q.length, a[1] + b[1] / q.length], [0, 0]); });
  const nearPallet = (p) => pallets.filter((b) => b.state === 'up' && Math.abs(level(b.x, b.y) - p.z) < 0.2 && Math.hypot(p.x - b.x, p.y - b.y) < POTATO.PALLET_R).sort((a, c) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(p.x - c.x, p.y - c.y))[0];

  function stepGhost(p, inp, dt) {
    p.ghostCd = Math.max(0, p.ghostCd - dt);
    let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
    const a = Math.min(1, 6 * dt);
    p.vx += (ix * POTATO.GHOST_SPEED - p.vx) * a; p.vy += (iy * POTATO.GHOST_SPEED - p.vy) * a;
    if (Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
    if (inp.aim != null) p.face = inp.aim;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (OPEN) { p.x = Math.max(-4.8, Math.min(4.8, p.x)); p.y = Math.max(-2.4, Math.min(3.7, p.y)); }      // 유령은 바다 위도 떠다님
    else if (M.bound) { const b = boundNear(M, p.x, p.y); if (b.d < 0.05) { p.x = b.qx + b.nx * 0.05; p.y = b.qy + b.ny * 0.05; } }
    else { p.x = Math.max(-M.w / 2, Math.min(M.w / 2, p.x)); p.y = Math.max(-M.h / 2, Math.min(M.h / 2, p.y)); }
    p.z += (Math.max(0, level(p.x, p.y)) - p.z) * Math.min(1, 8 * dt); p.air = false;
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
  return { S, step, ranking, rng, col, level, nearPallet, steps, edge: OPEN ? (x, y) => boundNear(M, x, y) : null };
}

// ───────────────────────── 컴퓨터 고양이 ─────────────────────────
export const POTATO_BOT = { LAG0: 0.2, LAG1: 0.25, JUMP_P: 0.2, DODGE_P: 0.05, TENT_P: 0.5, HILL_P: 0.02, YARN_P: 0.003, EDGE: 2.6, EDGE_K: 3 };      // EDGE = 바다에서 이만큼 안쪽으로 떨어져 다니려 함

export function potatoBot(G, kind, mem, B = POTATO_BOT) {
  const out = think(G, kind, mem, B), p = G.S.players.find((q) => q.kind === kind);
  return G.edge && p.alive && !p.hidden ? dry(G, p, out) : out;
}
/** 바다에 스스로 걸어 들어가지 않게: 가려는 쪽 앞에 땅이 없으면 옆으로 돌고, 튕겨서 밀려나는 중에 끝이 가까우면 안쪽으로 버팀 */
function dry(G, p, out) {
  const land = (x, y) => G.level(x, y) > -1, F = POTATO.FRICTION, gx = p.x + p.kx / F, gy = p.y + p.ky / F, e = G.edge(p.x, p.y);
  if (!land(gx, gy) || !land(p.x, p.y)) return { ...out, x: e.nx, y: e.ny, act: false };
  const m = Math.hypot(out.x || 0, out.y || 0); if (m < 0.1) return e.d < 0.4 && p.z < 0.1 ? { ...out, x: e.nx * 0.6, y: e.ny * 0.6 } : out;
  const go = Math.atan2(out.y, out.x), far = p.air ? 0.8 : 0.5;
  for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const x = Math.cos(go + a), y = Math.sin(go + a); if (land(gx + x * far, gy + y * far) && land(gx + x * 0.25, gy + y * 0.25)) return a ? { ...out, x: x * m, y: y * m, act: false } : out; }
  return { ...out, x: e.nx, y: e.ny, act: false };
}
function think(G, kind, mem, B) {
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
  const others = live.filter((q) => q !== p), blocked = () => !p.air && S.t - p.wall < 0.05;
  if (pot && pot.state === 'held' && pot.holder === kind) {
    // 들고 있음: 가장 가까운 고양이를 쫓아가 닿음. 넘길 수 있고 가까우면 돌진
    let tg = null, bd = 1e9; for (const q of others) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; tg = q; } }
    if (!tg) return out;
    const dx = tg.x - p.x, dy = tg.y - p.y, d = Math.hypot(dx, dy) || 1;
    out.x = dx / d; out.y = dy / d;
if (blocked()) out.act = G.rng() < B.JUMP_P * (0.5 + mem.skill);      // 단이나 물건에 막히면 점프
    return out;
  }
  // 장난: 술래가 멀면 버섯을 밟고 올라가 털실을 밂
  { const Y = S.yarn, far = pot?.state !== 'held' || Math.hypot(pot.x - p.x, pot.y - p.y) > 1.6;
    if (Y?.state !== 'rest' || (mem.play && (S.t > mem.play || (!far && !p.air && p.z < 0.5)))) mem.play = 0; else if (!mem.play && far && G.rng() < B.YARN_P * mem.skill) mem.play = S.t + 7;
    if (mem.play) { const to = p.z > (p.air ? 0.5 : 0.9) ? Y : S.mush, dx = to.x - p.x, dy = to.y - p.y, d = Math.hypot(dx, dy) || 1; out.x = dx / d; out.y = dy / d; if (blocked() && p.z < 0.9) out.act = G.rng() < B.JUMP_P; return out; } }
  // 안 들고 있음: 위협에서 멀어짐 + 테두리·불똥 피하기 + 가끔 텐트로 빠져나가기
  let fx = 0, fy = 0;
  const threat = pot;      // 들고 있는 고양이 또는 날아오는 새 고구마
  if (threat) {
    const tx = threat.x, ty = threat.y, d = Math.hypot(p.x - tx, p.y - ty) || 0.01;
    
    fx += ((p.x - tx) / d) / Math.max(0.3, d); fy += ((p.y - ty) / d) / Math.max(0.3, d);
    if (threat.state === 'held' && d < 0.8 && !p.air && G.rng() < B.DODGE_P * mem.skill) out.act = true;      // 바짝 붙으면 뛰어넘어 보기
    // 언덕: 쫓기는데 바위가 가까우면 점프로 올라감
    if (threat.state === 'held' && G.steps.length) {
      if (!mem.climb && d < 2.2 && d > 0.7 && G.level(p.x, p.y) <= 0 && G.rng() < B.HILL_P * (0.5 + mem.skill)) mem.climb = G.steps.filter((q) => Math.hypot(q[0] - p.x, q[1] - p.y) < 2.6).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(b[0] - p.x, b[1] - p.y))[0];
      if (mem.climb) { const dx = mem.climb[0] - p.x, dy = mem.climb[1] - p.y, dd = Math.hypot(dx, dy); if (dd < 0.2 || d < 0.45) mem.climb = null; else { out.x = dx / dd; out.y = dy / dd; if (blocked()) out.act = G.rng() < B.JUMP_P * 1.5; return out; } }
    } else mem.climb = null;
    // 텐트: 쫓기는데 문이 가까우면 문 앞에 서서 빠져나감
    if (threat.state === 'held' && S.tents.length > 1) {
      if (mem.tent == null && d < 1.6 && G.rng() < 0.02 * B.TENT_P * 10 * mem.skill) {
        let bt = -1, bdd = 1.4; S.tents.forEach((tn, i) => { const dd = Math.hypot(tn.door[0] - p.x, tn.door[1] - p.y); if (dd < bdd) { bdd = dd; bt = i; } });
        if (bt >= 0) mem.tent = bt;
      }
      if (mem.tent != null) {
        const tn = S.tents[mem.tent], dx = tn.door[0] - p.x, dy = tn.door[1] - p.y, dd = Math.hypot(dx, dy);
        if (dd > 0.12) { out.x = dx / dd; out.y = dy / dd; } else { out.x = 0; out.y = 0; }
        if (d < 0.45) mem.tent = null;   // 너무 바짝 붙으면 포기
        return out;
      }
    } else mem.tent = null;
  }
  // 판자: 쫓기는 중에 세워진 판자 옆을 지나면 넘어뜨림
  if (threat && threat.state === 'held' && !out.act) {
    const near = S.pallets.find((b) => b.state === 'up' && Math.hypot(p.x - b.x, p.y - b.y) < POTATO.PALLET_R * 0.9);
    if (near && Math.hypot(p.x - threat.x, p.y - threat.y) < 2.4 && G.rng() < 0.15 * mem.skill) out.act = true;
  }
  // 테두리에서 밀어냄
  const M = S.map;
  if (M.bound) { const b = boundNear(M, p.x, p.y); const w = G.edge ? B.EDGE : 0.8, k = G.edge ? B.EDGE_K : 3; if (b.d < w) { fx += b.nx * (w - b.d) * k; fy += b.ny * (w - b.d) * k; } }
  // 모닥불·불똥 피하기
  { const dx = p.x - S.fire.x, dy = p.y - S.fire.y, d = Math.hypot(dx, dy) || 0.01; if (d < S.fireR + 0.5) { fx += (dx / d) * 0.8; fy += (dy / d) * 0.8; } }
  for (const s of S.sparks) { if (s.state === 'gone' || s.state === 'wind') continue; const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 0.01; if (d < 0.6) { fx += (dx / d) * (0.65 - d) * 2 * mem.skill; fy += (dy / d) * (0.65 - d) * 2 * mem.skill; } }
  if (S.yarn?.state === 'roll') { const Y = S.yarn, dx = p.x - Y.x, dy = p.y - Y.y, d = Math.hypot(dx, dy) || 0.01; if (d < 1.1 && Y.vx * dx + Y.vy * dy > 0) { fx += (dx / d) * mem.skill; fy += (dy / d) * mem.skill; } }      // 굴러오는 털실
  for (const q of others) { const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 0.01; if (d < 0.7) { fx += (dx / d) * 0.4; fy += (dy / d) * 0.4; } }
  if (!mem.dir || S.t >= mem.next) { mem.dir = [fx, fy]; mem.next = S.t + B.LAG0 + G.rng() * B.LAG1; }
  const l = Math.hypot(mem.dir[0], mem.dir[1]);
  if (blocked() && G.rng() < B.JUMP_P * (0.4 + mem.skill)) out.act = true;
  if (l > 0.15) { out.x = (mem.dir[0] / l) * Math.min(1, l); out.y = (mem.dir[1] / l) * Math.min(1, l); }
  return out;
}

export { defaultPotatoMap };
