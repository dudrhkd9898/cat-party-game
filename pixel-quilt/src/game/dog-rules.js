// 개인전 미니게임 "잠든 강아지의 간식" 규칙 (화면과 따로) — 첫 판 2026-12-25 (기획서 9장의 '다시 점검 중' 줄)
// 좌표: x 오른쪽, y 위쪽(강아지 쪽). 마당 X 3.0 × Y -1.7~1.6 m, 강아지 얼굴은 위쪽 가운데 HEAD 타원.
// - 간식에 닿으면 꼬리 뒤에 소시지 줄로 이어짐(얼굴에 가까울수록 한 번에 여러 개). 끝날 때 가진 개수가 점수.
// - 소음: 달리기 조금, 줍기 조금, 때리기·부딪히기·던져지기·줄 끊어지기 많이. 풀숲은 조용, 자갈은 시끄러움. 코골이(콧방울이 부푸는 동안)에는 안 쌓임.
// - 차면 눈을 뜨고(WAKE 초) 가장 시끄러운 고양이를 발이 따라다님(HUNT 초) → 멈춤(AIM 0.5초) → 내리침. 맞으면 납작, 가진 것의 3분의 1을 흘림. 마지막 15초는 양발.
// - 냥! = 앞의 고양이를 때림(2026-12-25 사용자: 때리기만 남김. 줄 물기, 잡아 던지기, 뼈다귀는 뺌). 톡 누르면 1개, 꾹 눌렀다 떼면(CHARGE 초) 2개, 끝까지 모으면(FULL 초) 3개를 떨어뜨림.
//   약하게 맞으면 비틀, 세게 맞으면 날아가 쓰러짐(소리도 큼). 떨어진 것은 먼저 주운 고양이 것. 앞에 고양이가 없으면 깡통을 참. 맞고 일어난 뒤 SAFE 초는 안 맞음.
import { rng, clamp, clamp01, hyp, turn, stick, TAU } from './mini-util.js';

export const DOG = {
  DUR: 75, X: 3.0, Y0: -1.7, Y1: 1.62, BODY: 0.17, HEAD: { x: 0, y: 2.18, a: 1.12, b: 0.98 }, PAWS: [[-1.5, 1.46], [1.5, 1.46]], PAW_R: 0.42,
  V: 1.3, SNEAK: 0.62, WIND: 0.6, ACC: 9,
  LINK: 0.16, NODES: 16, PICK: 0.24, SNACKS: 12, POUR: 5, TRICKLE: 3.4,
  HIT_AT: 0.15, HIT: 0.35, CD: 0.6, REACH: 0.52, CHARGE: 0.45, FULL: 0.95, STAG: 0.45, FLY: 0.5, LIE: 0.8, RISE: 1.1, SAFE: 1.5, SAFE1: 0.7, KNOCK: 1.8, FLING: 0.9,
  RUN_N: 0.016, PICK_N: 0.009, HIT_N: 0.11, BUMP_N: 0.025, CAN_N: 0.12, CALM: 0.014, GRASS: 0.25, GRAVEL: 2.6, KEEP: 1 / 3,
  SNORE: 1.8, QUIET: [2.6, 3.8], WAKE: 1.5, HUNT: [1.8, 2.6], AIM: 0.5, STOMP_R: 0.52, BACK: 0.9, FLAT: 2.2, LOSE: 1 / 3, TWO: 15,
};
const D = DOG, ell = (z, x, y) => ((x - z.x) / z.a) ** 2 + ((y - z.y) / z.b) ** 2;

export function createDog(kinds, { seed = 1, dur = D.DUR } = {}) {
  const rand = rng(seed), S = { t: 0, dur, over: false, events: [], players: [], snacks: [], cans: [], grass: [], gravel: [], noise: 0, snore: false, snT: 0, dog: { mode: 'sleep', t0: 0, end: 0, n: 0 }, paws: [], nid: 1 }, G = S.dog;
  const ev = (type, o = {}) => S.events.push({ type, ...o }), side = rand() < 0.5 ? 1 : -1;
  S.grass = [{ x: -2.15 * side, y: 0.35, a: 0.7, b: 0.5 }, { x: 1.75 * side, y: -0.75, a: 0.78, b: 0.45 }, { x: -0.55 * side, y: -1.15, a: 0.62, b: 0.36 }];
  S.gravel = [{ x: 0.05 * side, y: 0.62, a: 0.85, b: 0.34 }, { x: 2.2 * side, y: 0.55, a: 0.55, b: 0.42 }, { x: -1.75 * side, y: -0.85, a: 0.55, b: 0.36 }];
  const START = [[-2.3, -1.3], [-0.8, -1.45], [0.8, -1.45], [2.3, -1.3]], order = rand.mix([0, 1, 2, 3]);
  kinds.forEach((kind, i) => { const [x, y] = START[order[i]]; S.players.push({ kind, i, x, y, vx: 0, vy: 0, face: Math.PI / 2, st: 'run', t0: 0, until: 0, links: 0, rope: [], loud: 0, cd: 0, safe: 0, by: null, ch: null, pw: 1, bump: 0, score: 0 }); });
  const inHead = (x, y, m = 0) => ell({ x: D.HEAD.x, y: D.HEAD.y, a: D.HEAD.a + m, b: D.HEAD.b + m }, x, y) < 1, near = (x, y) => hyp(x, y - 1.2), worth = (x, y) => (near(x, y) < 1.15 ? 2 : 1);
  const spot = (r0, r1) => { for (let n = 0; n < 80; n++) { const x = rand.range(-D.X + 0.25, D.X - 0.25), y = rand.range(D.Y0 + 0.2, D.Y1 - 0.25), q = near(x, y); if (q < r0 || q > r1 || inHead(x, y, 0.2) || D.PAWS.some(([a, b]) => hyp(x - a, y - b) < D.PAW_R + 0.18) || S.snacks.some((s) => hyp(s.x - x, s.y - y) < 0.34)) continue; return [x, y]; } return null; };
  const drop = (x, y, v, ox = x, oy = y, wait = 0) => { S.snacks.push({ id: S.nid++, x: clamp(x, -D.X + 0.15, D.X - 0.15), y: clamp(y, D.Y0 + 0.12, inHead(x, y, 0.12) ? 0.95 : D.Y1 - 0.15), v, ox, oy, t: S.t + wait }); };
  for (let i = 0; i < D.SNACKS; i++) { const q = i < 3 ? spot(0, 0.95) : i < 8 ? spot(0.95, 1.95) : spot(1.95, 9); if (q) drop(q[0], q[1], worth(...q)); }
  for (let i = 0; i < 3; i++) S.cans.push({ x: [-1.4, 0.2, 1.5][i] * side + rand.range(-0.3, 0.3), y: [-0.15, -0.55, 0.05][i] + rand.range(-0.15, 0.15), vx: 0, vy: 0, go: false, who: null, r: rand() * TAU });
  S.snT = rand.range(1.4, 2.4); let trickle = 3;

  const terrain = (x, y) => (S.grass.some((z) => ell(z, x, y) < 1) ? D.GRASS : S.gravel.some((z) => ell(z, x, y) < 1) ? D.GRAVEL : 1);
  /** 소리: 자고 있고 코골이가 아니면 게이지에 쌓임. 누가 시끄러운지는 늘 셈 */
  function sound(p, n) { if (p) p.loud += n; if (G.mode === 'sleep' && !S.snore) S.noise = Math.min(1, S.noise + n); }
  const count = (p) => p.links, power = (sec) => (sec >= D.FULL ? 3 : sec >= D.CHARGE ? 2 : 1);
  /** 날아가 쓰러짐: dir 로 d 만큼 */
  function down(p, dir, d, loud, by) { Object.assign(p, { st: 'fly', ch: null, t0: S.t, until: S.t + D.FLY, x0: p.x, y0: p.y, x1: p.x + Math.cos(dir) * d, y1: p.y + Math.sin(dir) * d, land: loud, vx: 0, vy: 0, by }); }
  /** 맞음: 힘(1~3)만큼 소시지가 하나씩 튀어나감 */
  function smack(p, o) {
    const n = Math.min(o.links, p.pw), big = p.pw > 1; o.links -= n; for (let i = 0; i < n; i++) { const a = p.face + (i - (n - 1) / 2) * 0.9 + rand.range(-0.25, 0.25) + (n === 1 ? (rand() < 0.5 ? 0.8 : -0.8) : 0), d = rand.range(0.55, 0.85); drop(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, 1, o.x, o.y); }
    const loud = D.HIT_N * (big ? 0.8 : 0.4); sound(p, loud); sound(o, loud); ev('slap', { who: p.kind, to: o.kind, x: o.x, y: o.y, pw: p.pw, n });
    if (big) down(o, p.face, D.FLING * (p.pw > 2 ? 1.45 : 1), D.HIT_N * 0.4, p.kind); else { Object.assign(o, { st: 'stag', ch: null, t0: S.t, until: S.t + D.STAG, vx: Math.cos(p.face) * D.KNOCK, vy: Math.sin(p.face) * D.KNOCK, by: p.kind }); }
  }
  function scatter(p, n) { let left = n; for (let i = 0; left > 0; i++) { const v = Math.min(left, left > 6 ? 3 : 2), a = rand() * TAU, r = rand.range(0.45, 0.85); left -= v; drop(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.8, v, p.x, p.y); } p.links -= n; }

  function step(dt, inputs = {}) {
    if (S.over) return; S.t += dt; const t = S.t;
    // 코골이
    if (G.mode === 'sleep') { S.snT -= dt; if (S.snT <= 0) { S.snore = !S.snore; S.snT = S.snore ? D.SNORE : rand.range(...D.QUIET); ev(S.snore ? 'snore' : 'hush'); } if (S.noise >= 1 && t < S.dur - 3) { G.mode = 'wake'; G.t0 = t; S.snore = false; ev('wake'); } else S.noise = Math.max(0, S.noise - D.CALM * dt); }
    const live = S.players.filter((p) => p.st !== 'flat');
    if (G.mode === 'wake' && t - G.t0 >= D.WAKE) {
      G.mode = 'hunt'; G.t0 = t; G.end = t + rand.range(...D.HUNT); G.n++; const two = S.dur - t < D.TWO, L = [...live].sort((a, b) => b.loud - a.loud); S.paws = (two ? [0, 1] : [0]).map((i) => { const who = L[i] || L[0]; const k = two ? (i === 0 ? (who.x < (L[1] || who).x ? 0 : 1) : (L[0].x < who.x ? 1 : 0)) : who.x < 0 ? 0 : 1; return { k, who: who.kind, x: D.PAWS[k][0], y: D.PAWS[k][1], down: 0 }; }); if (two && S.paws[0].k === S.paws[1].k) S.paws[1].k = 1 - S.paws[0].k; ev('hunt', { who: S.paws.map((q) => q.who) });
    }
    if (G.mode === 'hunt') {
      for (const w of S.paws) { const cur = S.players.find((p) => p.kind === w.who), L = live.filter((p) => !S.paws.some((o) => o !== w && o.who === p.kind)).sort((a, b) => b.loud - a.loud); if (L[0] && (!cur || !live.includes(cur) || L[0].loud > cur.loud * 1.25 + 0.01)) { if (L[0].kind !== w.who) { w.who = L[0].kind; ev('target', { who: w.who }); } } const p = S.players.find((q) => q.kind === w.who), dx = p.x - w.x, dy = p.y - w.y, L2 = hyp(dx, dy), far = t - G.t0 < 0.7 ? 3.2 : D.V, m = Math.min(L2, far * dt); if (L2 > 1e-4) { w.x += dx / L2 * m; w.y += dy / L2 * m; } }
      if (t >= G.end) { G.mode = 'aim'; G.t0 = t; ev('aim'); }
    } else if (G.mode === 'aim' && t - G.t0 >= D.AIM) {
      G.mode = 'back'; G.t0 = t; for (const w of S.paws) { const hit = []; for (const p of S.players) if (p.st !== 'flat' && hyp(p.x - w.x, p.y - w.y) < D.STOMP_R) { p.ch = null; const n = Math.min(p.links, Math.max(p.links ? 1 : 0, Math.round(p.links * D.LOSE))); if (n) scatter(p, n); Object.assign(p, { st: 'flat', t0: t, until: t + D.FLAT, vx: 0, vy: 0 }); hit.push(p.kind); ev('flat', { who: p.kind, lost: n }); } ev('stomp', { x: w.x, y: w.y, k: w.k, hit }); }
      for (const c of S.cans) if (S.paws.some((w) => hyp(c.x - w.x, c.y - w.y) < 0.7) && !c.go) { const w = S.paws[0], a = Math.atan2(c.y - w.y, c.x - w.x); c.vx = Math.cos(a) * 1.4; c.vy = Math.sin(a) * 1.4; c.go = true; c.who = null; }
    } else if (G.mode === 'back' && t - G.t0 >= D.BACK) {
      G.mode = 'sleep'; S.noise = D.KEEP; S.paws = []; S.snT = 1.6; let n = 0; for (let i = 0; i < D.POUR; i++) { const q = spot(0.3, i < 4 ? 1.0 : 1.7); if (q) { drop(q[0], q[1], worth(...q), D.HEAD.x + rand.range(-0.5, 0.5), 1.25, i * 0.07); n++; } } ev('pour', { n }); for (const p of S.players) p.loud *= 0.3;
    }
    trickle -= dt; if (trickle <= 0) { trickle = D.TRICKLE; if (S.snacks.length < 9) { const q = spot(rand() < 0.35 ? 0.95 : 1.95, 9); if (q) drop(q[0], q[1], worth(...q)); } }

    for (const p of S.players) {
      const q = inputs[p.kind] || {}, [ix, iy, L] = stick(q); p.loud *= Math.exp(-dt / 1.7);
      if (p.st === 'fly') { const u = clamp01((t - p.t0) / D.FLY); p.x = p.x0 + (p.x1 - p.x0) * u; p.y = p.y0 + (p.y1 - p.y0) * u; if (u >= 1) { p.st = 'lie'; p.t0 = t; p.until = t + D.LIE; sound(p, p.land); ev('land', { who: p.kind, x: p.x, y: p.y, k: p.land }); } }
      else if (p.st === 'lie') { if (t >= p.until) { p.st = 'rise'; p.t0 = t; p.until = t + D.RISE; } }
      else if (p.st === 'rise') { if (t >= p.until) { p.st = 'run'; p.safe = t + D.SAFE; } }
      else if (p.st === 'flat') { if (t >= p.until) { p.st = 'run'; p.safe = t + D.SAFE; ev('pop', { who: p.kind }); } }
      else if (p.st === 'stag') { const k = Math.exp(-dt * 6); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; if (t >= p.until) { p.st = 'run'; p.safe = t + D.SAFE1; }
      } else {
        const punching = p.st === 'punch';
        if (punching) {
          const u = t - p.t0; if (!p.swung && u >= D.HIT_AT) {
            p.swung = true; let best = null; for (const o of S.players) { if (o === p || !['run', 'punch'].includes(o.st) || o.safe > t) continue; const dx = o.x - p.x, dy = o.y - p.y, d = hyp(dx, dy), a = Math.abs(turn(p.face, Math.atan2(dy, dx))); if (d < D.REACH && a < 1.15 && (!best || d < best.d)) best = { o, d }; }
            const can = !best && S.cans.find((c) => hyp(c.x - p.x, c.y - p.y) < 0.5 && Math.abs(turn(p.face, Math.atan2(c.y - p.y, c.x - p.x))) < 1.2);
            if (best) smack(p, best.o);
            else if (can) { can.go = true; can.who = p.kind; can.vx = Math.cos(p.face) * 3.1; can.vy = Math.sin(p.face) * 3.1; ev('kick', { who: p.kind, x: can.x, y: can.y }); } else ev('miss', { who: p.kind });
          } if (u >= D.HIT) p.st = 'run';
        } else if (t >= p.cd) {      // 누르고 있으면 힘을 모으고, 떼는 순간 침
          if (p.ch == null && (q.act || q.hold)) { p.ch = t; p.lv = 1; } if (p.ch != null) { const w = power(t - p.ch); if (w > p.lv) { p.lv = w; ev('charge', { who: p.kind, k: w }); } if (!q.hold) { p.pw = w; p.ch = null; Object.assign(p, { st: 'punch', t0: t, swung: false, cd: t + D.CD }); ev('punch', { who: p.kind, pw: w }); } }
        }
        // 움직이기: 살금살금(스틱 절반까지)은 소리가 안 남
        const g = terrain(p.x, p.y), slow = (p.ch != null ? D.WIND : 1) * (p.st === 'punch' ? 0.35 : 1); let sp = L < 0.12 ? 0 : L < 0.6 ? D.SNEAK * (L / 0.6) : D.V * (0.55 + 0.45 * (L - 0.6) / 0.4); sp *= slow; let tx = L > 0.12 ? ix / L * sp : 0, ty = L > 0.12 ? iy / L * sp : 0;
        p.vx += clamp(tx - p.vx, -D.ACC * dt, D.ACC * dt); p.vy += clamp(ty - p.vy, -D.ACC * dt, D.ACC * dt); const v = hyp(p.vx, p.vy); p.x += p.vx * dt; p.y += p.vy * dt; if (L > 0.12) p.face += clamp(turn(p.face, Math.atan2(iy, ix)), -13 * dt, 13 * dt);
        if (v > D.SNEAK * 1.12 || (g > 1 && v > 0.3)) sound(p, D.RUN_N * g * (v / D.V) * dt); p.v = v;
        // 줍기
        if (p.st === 'run') for (let i = S.snacks.length - 1; i >= 0; i--) { const s = S.snacks[i]; if (t - s.t > 0.35 && hyp(s.x - p.x, s.y - p.y) < D.PICK) { S.snacks.splice(i, 1); p.links += s.v; sound(p, D.PICK_N); ev('pick', { who: p.kind, v: s.v, x: s.x, y: s.y }); } }
      }
    }
    // 서로 밀어내기 → 벽·얼굴
    const solid = (p) => p.st === 'run' || p.st === 'punch' || p.st === 'rise' || p.st === 'stag'; for (let i = 0; i < S.players.length; i++) for (let j = i + 1; j < S.players.length; j++) { const a = S.players[i], b = S.players[j]; if (!solid(a) || !solid(b)) continue; const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 0.001, m = D.BODY * 2; if (d >= m) continue; const k = (m - d) / 2; a.x -= dx / d * k; a.y -= dy / d * k; b.x += dx / d * k; b.y += dy / d * k; const rel = hyp((a.v || 0), (b.v || 0)); if (rel > 1.05 && t - Math.max(a.bump, b.bump) > 0.8) { a.bump = b.bump = t; sound(a, D.BUMP_N * (a.v || 0) / rel); sound(b, D.BUMP_N * (b.v || 0) / rel); ev('bump', { a: a.kind, b: b.kind, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); } }
    for (const p of S.players) { p.x = clamp(p.x, -D.X, D.X); p.y = clamp(p.y, D.Y0, D.Y1); const e = ell({ x: D.HEAD.x, y: D.HEAD.y, a: D.HEAD.a + 0.1, b: D.HEAD.b + 0.1 }, p.x, p.y); if (e < 1) { const k = 1 / Math.sqrt(Math.max(e, 0.01)); p.x = D.HEAD.x + (p.x - D.HEAD.x) * k; p.y = D.HEAD.y + (p.y - D.HEAD.y) * k; if (p.y > D.Y1) p.y = D.Y1; } if (G.mode === 'sleep' || G.mode === 'wake') for (const [a, b] of D.PAWS) { const d = hyp(p.x - a, p.y - b), m = D.PAW_R + D.BODY; if (d < m) { p.x = a + (p.x - a) / (d || 1) * m; p.y = b + (p.y - b) / (d || 1) * m; } } }
    // 깡통: 차면 굴러가 멈춘 자리에서 깡! 가장 가까운 고양이가 낸 소리로 침
    for (const c of S.cans) if (c.go) { c.x += c.vx * dt; c.y += c.vy * dt; const k = Math.exp(-dt * 1.7); c.vx *= k; c.vy *= k; c.r += hyp(c.vx, c.vy) * dt * 9; if (Math.abs(c.x) > D.X || c.y < D.Y0 || c.y > D.Y1 || inHead(c.x, c.y)) { if (Math.abs(c.x) > D.X) c.vx *= -0.5; else c.vy *= -0.5; c.x = clamp(c.x, -D.X, D.X); c.y = clamp(c.y, D.Y0, inHead(c.x, c.y) ? 1.05 : D.Y1); } const who = S.players.find((p) => p.kind !== c.who && solid(p) && hyp(p.x - c.x, p.y - c.y) < 0.26); if (hyp(c.vx, c.vy) < 0.75 || who) { c.go = false; c.vx = c.vy = 0; const n = who || S.players.filter((p) => p.kind !== c.who && hyp(p.x - c.x, p.y - c.y) < 0.9).sort((a, b) => hyp(a.x - c.x, a.y - c.y) - hyp(b.x - c.x, b.y - c.y))[0]; sound(n || null, D.CAN_N); ev('clang', { x: c.x, y: c.y, who: n?.kind || null, by: c.who }); } }
    // 소시지 줄: 앞 마디를 따라오는 줄(관성 조금)
    for (const p of S.players) { const n = Math.min(D.NODES, p.links), R = p.rope; let hx = p.x - Math.cos(p.face) * 0.13, hy = p.y - Math.sin(p.face) * 0.13; while (R.length < n) { const l = R[R.length - 1] || { x: hx, y: hy }; R.push({ x: l.x - Math.cos(p.face) * D.LINK, y: l.y - Math.sin(p.face) * D.LINK, px: null }); } R.length = n; R.forEach((r, i) => { const px = r.px ?? r.x, py = r.py ?? r.y, vx = clamp((r.x - px) * 0.88, -0.05, 0.05), vy = clamp((r.y - py) * 0.88, -0.05, 0.05); r.px = r.x; r.py = r.y; r.x += vx; r.y += vy; }); for (let k = 0; k < 3; k++) { let ax = hx, ay = hy; R.forEach((r, i) => { const dx = r.x - ax, dy = r.y - ay, d = hyp(dx, dy) || 0.001; if (d > D.LINK) { r.x = ax + dx / d * D.LINK; r.y = ay + dy / d * D.LINK; } ax = r.x; ay = r.y; }); } p.score = count(p); }
    if (t >= S.dur) { S.over = true; ev('end'); }
  }
  const rank = () => [...S.players].sort((a, b) => b.score - a.score || a.i - b.i).map((p) => p.kind);
  return { S, step, rank, terrain, worth, inHead, count };
}

// ───────── 컴퓨터 고양이 ─────────
export const DOG_BOT = { CARE: [0.45, 0.95], FIGHT: [0.2, 0.75], REACT: [0.15, 0.45], POWER: [0.35, 0.35] };
export function dogBot(G, kind, m) {
  const { S } = G, p = S.players.find((q) => q.kind === kind), t = S.t, B = DOG_BOT, q = { x: 0, y: 0, act: false, hold: false }; m.r ??= rng((p.i + 3) * 6151 + Math.round(p.x * 1e5)); const R = m.r; m.care ??= R.range(...B.CARE); m.fight ??= R.range(...B.FIGHT);
  if (!['run', 'punch'].includes(p.st)) return q;
  const go = (x, y, fast) => { const dx = x - p.x, dy = y - p.y, d = hyp(dx, dy); if (d < 0.05) return; let a = Math.atan2(dy, dx); if (G.inHead(p.x + dx / d * 0.35, p.y + dy / d * 0.35, 0.12)) a += (p.x < 0 ? 1 : -1) * (y > p.y ? 0.9 : -0.2); const k = fast ? 1 : 0.55; q.x = Math.cos(a) * k; q.y = Math.sin(a) * k; }, others = S.players.filter((o) => o !== p), D_ = S.dog.mode, awake = D_ === 'hunt' || D_ === 'aim';
  if (D_ !== m.mode) { m.mode = D_; m.react = t + R.range(...B.REACT); m.dodge = null; }
  // 발이 쫓아옴: 쫓기는 고양이는 달리고 멈추는 순간 옆으로, 아니면 가만히
  if (awake && t > m.react) { const w = S.paws.slice().sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0], d = w ? hyp(w.x - p.x, w.y - p.y) : 9; if (w && (w.who === kind || d < 0.75)) { m.dodge ??= R() * 0.9 - 0.45; let a = d < 0.08 ? R() * TAU : Math.atan2(p.y - w.y, p.x - w.x); a += m.dodge; const nx = p.x + Math.cos(a) * 0.7, ny = p.y + Math.sin(a) * 0.7; if (Math.abs(nx) > D.X - 0.1 || ny < D.Y0 + 0.1 || ny > 1.3 || G.inHead(nx, ny, 0.2)) a = Math.atan2(-0.45 - p.y, -p.x) + m.dodge; q.x = Math.cos(a); q.y = Math.sin(a); return q; } if (D_ === 'hunt' && R() > 0.02) return q; }
  if (D_ === 'wake' && t > m.react) { if (p.y > 0.6) go(p.x * 1.2, -0.3, false); return q; }
  if (t >= (m.think || 0)) {
    m.think = t + R.range(0.25, 0.5); const tight = S.noise > 0.72 && !S.snore, best = { u: 0.02, k: null }, mine = p.score, put = (u, o) => { if (u > best.u) Object.assign(best, { u, at: null, who: null, ...o }); };
    for (const s of S.snacks) { const d = hyp(s.x - p.x, s.y - p.y), g = G.terrain(s.x, s.y); put(s.v / (0.55 + d) * (tight && s.y > 0.5 ? 1 - 0.7 * m.care : 1) * (others.some((o) => hyp(s.x - o.x, s.y - o.y) < d * 0.6) ? 0.55 : 1) * (g > 1 && !S.snore ? 1 - 0.3 * m.care : 1), { k: 'pick', at: [s.x, s.y] }); }
    for (const o of others) { const d = hyp(o.x - p.x, o.y - p.y); if (['run', 'punch', 'stag'].includes(o.st) && o.links > 0 && d < 1.7 && o.safe < t + 0.5 && t > (m.hit || 4)) put(m.fight * (o.score > mine ? 1.5 + 0.06 * (o.score - mine) : 0.8) / (0.5 + d) * (tight ? 0.5 : 1), { k: 'hit', who: o.kind }); }
    m.job = best.k ? best : null;
  }
  const J = m.job; if (!J) return q; const calm = !S.snore && D_ === 'sleep' && S.noise > 1 - 0.45 * m.care;
  if (J.k === 'pick') go(J.at[0], J.at[1], !calm);
  if (J.k === 'hit') {      // 다가가며 힘을 모으다가 닿으면 뗌
    const o = S.players.find((v) => v.kind === J.who), d = hyp(o.x - p.x, o.y - p.y), a = Math.abs(turn(p.face, Math.atan2(o.y - p.y, o.x - p.x))); go(o.x, o.y, !calm);
    if (p.ch == null && d < 1.1 && p.st === 'run') { const u = R(); m.want = u < B.POWER[0] ? 0 : u < B.POWER[0] + B.POWER[1] ? D.CHARGE : D.FULL; q.act = q.hold = true; } else if (p.ch != null) { q.hold = t - p.ch < 2.2 && !(d < D.REACH - 0.07 && a < 0.9 && t - p.ch >= m.want); if (!q.hold) { m.hit = t + R.range(2, 5); m.think = t + 0.45; } } return q;
  }
  const c = S.cans.find((c) => !c.go && hyp(c.x - p.x, c.y - p.y) < 0.4 && Math.abs(turn(p.face, Math.atan2(c.y - p.y, c.x - p.x))) < 0.8); if (c && t > (m.can || 8) && others.some((o) => o.score > p.score && Math.abs(turn(p.face, Math.atan2(o.y - p.y, o.x - p.x))) < 0.5)) { q.act = true; m.can = t + 9; }
  return q;
}
