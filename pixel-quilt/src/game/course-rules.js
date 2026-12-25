// 개인전 미니게임 "냥봉섬 장애물 코스" 규칙 (화면과 따로) — 첫 판 2026-12-25 (기획서 9장의 🔁 줄)
// 좌표: x 오른쪽(±X), y 앞(화면 위쪽), z 높이. 넷이 같은 코스를 달리고 한 화면에서 봄.
// - 구간: ① 기울어지는 뗏목 ② 돌아가는 바위판 ③ 줄마다 반대로 떠내려가는 통나무 ④ 폭포 거슬러 오르기. 구간마다 나란히 붙은 두 길(넓은 길 / 좁고 곧은 길), 사이에 쉬는 바위 턱.
// - 화면: 카메라(S.top)가 앞선 고양이를 따라 올라감. 화면에서 SPAN 넘게 뒤처지거나 물에 빠지면 통나무 투석기로 날아 돌아옴(WAIT 초 뒤 발사, FLY 초 날아감).
//   내려앉는 자리 = 화면 안에서 맨 뒤에 있는 고양이 옆(너무 끝이면 안쪽의 단단한 발판). 조이스틱으로 AIM 만큼 고름. 발판을 비켜 가면 또 빠짐.
// - 입력: act 점프, act2 때리기. 통통 버섯(높이 튐, 옆 고양이도 같이), 캣닙(NIP 초 동안 빠르고 높이 뛰지만 조이스틱이 반대), 절반이 지나면 소나기(미끄럽고 폭포 물이 자주 쏟아짐).
// - 1등이 꼭대기에 닿으면 LAST 초 뒤에 끝. 못 닿은 고양이는 그때 앞에 있는 순서.
import { rng, clamp, clamp01, lerp, hyp, turn, stick, TAU } from './mini-util.js';

export const RUN = {
  DUR: 90, X: 3.05, V: 1.5, ACC: 13, AIR: 6, WET_ACC: 5.5, G: 9.5, JUMP: 3.5, COYOTE: 0.11, BUFFER: 0.14, STEP: 0.13, LEDGE: 0.2, BODY: 0.17,
  PITCH: 40, SPAN: 3.45, AHEAD: 1.5, OUT_T: 0.12, WAIT: 2.0, FLY: 1.1, AIM: 0.8, AIM_V: 1.3, EDGE: 0.95, LAST: 10,
  PUNCH: 0.32, PUNCH_AT: 0.1, PCD: 1.1, REACH: 0.52, KNOCK: 1.9, POP: 1.5, STAG: 0.42, SAFE: 1.0,
  TILT: 0.15, TILT_MAX: 0.34, SLIDE: 3.4, SPIN: 0.85, OUTWARD: 0.42, BOUNCE: 5.5, BOUNCE_V: 1.75, BOUNCE_R: 0.62, NIP: 5, NIP_V: 1.35, NIP_J: 1.17, NIP_BACK: 11,
  FALL_EVERY: 6, FALL_RAIN: 3.8, FALL_WARN: 0.95, FALL_T: 1.25, FALL_W: 0.4, FALL_WET: 0.52, FALL_PUSH: 1.7,
  RAFTS: 4, LOGS: [4, 4], CLIMB: [6, 5],
};
const N = RUN, SIN = Math.sin(N.PITCH / 180 * Math.PI), COS = Math.cos(N.PITCH / 180 * Math.PI);
/** 화면에서의 위아래 자리(m). 높은 곳은 화면에서도 위 */
export const up = (y, z) => y * SIN + z * COS;

/** 코스: 발판 목록. 발판 = {id, kind, zone, x, y, z 윗면, w·d 또는 r, move(t) → [dx, dy, vx, vy], sink(t) 물에 잠긴 깊이} */
export function makeCourse(rand) {
  const L = [], items = [], shrooms = [], zones = [], falls = [], logs = []; let y = 0, z = 0; const flip = [0, 1, 2, 3].map(() => (rand() < 0.5 ? -1 : 1));      // 판마다 좁은 길의 좌우가 바뀜
  const add = (o) => { const s = { id: L.length, zone: zones.length, tx: 0, ty: 0, vx: 0, vy: 0, turn: 0, ...o }; L.push(s); return s; }, rest = (len, dz = 0) => { z += dz; const s = add({ kind: 'rest', x: 0, y: y + len / 2, z, w: N.X * 2 + 0.6, d: len, solid: true }); y += len; return s; }, item = (s, dx = 0, dy = 0) => items.push({ id: items.length, on: s.id, dx, dy, gone: 0 });
  // 물 높이: [y 부터, 높이] (사이는 이어짐)
  const water = [[-9, -0.36]];
  y = -1.7; rest(2.6); const start = y;
  // ① 뗏목: 넓은 길 = 큰 뗏목(몰린 쪽으로 기울어 미끄러짐), 좁은 길 = 곧은 통나무 다리
  { const f = flip[0], y0 = y + 0.42; let q = y0; for (let i = 0; i < N.RAFTS; i++) { const s = add({ kind: 'raft', x: -f * (i % 2 ? 0.75 : 1.2), y: q + 0.85, z: 0, w: 2.35, d: 1.7 }); q += 1.7 + 0.46; if (i === 1) item(s, f * 0.8, 0); }
    const end = q - 0.46, n = N.RAFTS - 1, len = (end - y0 - 0.55 * (n - 1)) / n; for (let i = 0; i < n; i++) { const s = add({ kind: 'beam', x: f * (i % 2 ? 2.05 : 1.7), y: y0 + len / 2 + i * (len + 0.55), z: 0.04, w: 0.4, d: len }); if (i === 1) item(s); } y = end + 0.42; }
  zones.push({ name: 'raft', y0: start, y1: y }); rest(1.5, 0.28);
  // ② 회전판
  { const f = flip[1], y0 = y, disc = (x, yy, r, w, dz) => add({ kind: 'disc', x, y: y0 + yy, z: z + dz, r, spin: w * N.SPIN }); const s = rand() < 0.5 ? 1 : -1;
    disc(0, 1.78, 1.36, s, 0.02); disc(-f * 1.22, 4.42, 1.1, -s, 0.06); const c = disc(f * 1.15, 3.92, 0.62, s * 1.9, 0.08), d = disc(f * 1.5, 5.52, 0.62, -s * 2.1, 0.1); item(c); disc(-f * 0.1, 7.2, 1.32, s, 0.12); disc(f * 1.25, 9.72, 0.98, -s * 1.3, 0.16); const e = disc(-f * 1.3, 9.3, 0.64, s * 2.1, 0.16), g = disc(-f * 1.45, 10.95, 0.62, -s * 1.9, 0.2); item(e); disc(f * 0.25, 12.1, 1.15, s, 0.24);
    shrooms.push(add({ kind: 'shroom', x: f * 2.3, y: y0 + 0.95, z: z + 0.06, r: 0.3 })); y = y0 + 13.67; }
  zones.push({ name: 'disc', y0: zones.at(-1).y1 + 1.5, y1: y }); water.push([y - 0.02, -0.36], [y, z + 0.1]); rest(1.5, 0.3);
  // ③ 개울 통나무: 줄마다 반대로. 끝에서 물속으로 잠김. 좁은 길 = 작은 징검돌
  { const f = flip[2], y0 = y, edge = [3.3, 1.05]; let q = y + 0.56; water.push([y, z - 0.2]);
    N.LOGS.forEach((n, g) => { for (let i = 0; i < n; i++) { const dir = (i + g) % 2 ? 1 : -1, v = dir * rand.range(0.32, 0.62), cnt = 2, span = edge[0] + edge[1], off = rand() * span; for (let k = 0; k < cnt; k++) { const len = rand.range(1.2, 1.6); const s = add({ kind: 'log', y: q, x: 0, z: z - 0.05, w: len, d: 0.5, v, f, off: off + k * span / cnt, span, e0: edge[0], row: logs.length }); s.move = (t) => { const a = ((s.off + s.v * t) % span + span) % span; return [f * (a - edge[0]), 0, f * s.v, 0]; }; s.sink = (t) => { const a = ((s.off + s.v * t) % span + span) % span, m = Math.min(a, span - a); return m < 0.5 ? (0.5 - m) * 1.1 : 0; }; } logs.push(q); q += 0.7; } if (g < N.LOGS.length - 1) { q += 0.16; const s = add({ kind: 'isle', x: -f * 1.25, y: q, z: z + 0.02, w: 1.9, d: 0.74 }); item(s, -f * 0.6, 0); q += 0.82; } });
    const end = q - 0.7 + 0.25, m = Math.round((end - y0) / 0.9); for (let i = 0; i < m; i++) { const s = add({ kind: 'stone', x: f * (2.15 + (i % 2 ? 0.2 : -0.16)), y: y0 + 0.5 + i * (end - y0 - 0.75) / (m - 1), z: z + 0.02, r: i === Math.floor(m / 2) ? 0.36 : 0.28 }); if (i === Math.floor(m / 2)) item(s); } y = end + 0.4; }
  zones.push({ name: 'creek', y0: zones.at(-1).y1 + 1.5, y1: y }); water.push([y, z - 0.2]); rest(1.6, 0.15); water.push([y, z - 0.3], [y + 0.3, z - 0.45]);
  // ④ 폭포: 층층 발판. 넓은 길 = 좌우로 움직이는 넓은 발판, 좁은 길 = 가만히 있는 작은 바위(물이 자주 쏟아짐)
  { const f = flip[3], y0 = y; shrooms.push(add({ kind: 'shroom', x: -f * 0.35, y: y - 0.42, z: z + 0.05, r: 0.3 })); let q = y + 0.36;
    N.CLIMB.forEach((n, g) => { for (let i = 0; i < n; i++) { z += 0.38; const a = rand.range(0.45, 0.85), w = rand.range(0.8, 1.25) * (rand() < 0.5 ? 1 : -1), h = rand() * TAU, s = add({ kind: 'shelf', x: -f * 1.1, y: q, z, w: 1.45, d: 0.54 }); s.move = (t) => [a * Math.sin(w * t + h), 0, a * w * Math.cos(w * t + h), 0]; const p = add({ kind: 'crag', x: f * (1.75 + (i % 2 ? 0.28 : -0.24)), y: q, z, w: 0.68, d: 0.54 }); if (g === 0 && i === 3 || g === 1 && i === 2) item(p); q += 0.66; } z += 0.3; if (g < N.CLIMB.length - 1) { add({ kind: 'ledge', x: 0, y: q + 0.2, z, w: N.X * 2 + 0.4, d: 0.86, solid: true }); q += 0.2 + 0.43 + 0.36; } });
    y = q - 0.36 + 0.1; [-f * 1.9, -f * 0.55, f * 1.75].forEach((x, i) => falls.push({ x, i, t0: 1.5 + i * 1.5, narrow: i === 2 })); falls.y0 = y0; falls.y1 = y; }
  water.push([y, z - 0.75]); zones.push({ name: 'fall', y0: zones.at(-1).y1 + 1.6, y1: y }); const top = rest(3.2); const goal = top.y - 1.6 + 0.75;
  /** 그 y 의 물 높이 */
  const wl = (yy) => { if (yy <= water[0][0]) return water[0][1]; for (let i = 1; i < water.length; i++) if (yy <= water[i][0]) { const [a, h0] = water[i - 1], [b, h1] = water[i]; return lerp(h0, h1, b > a ? (yy - a) / (b - a) : 1); } return water.at(-1)[1]; };
  return { L, items, shrooms, zones, falls, goal, top, water: wl, waterPts: water, flip, logs };
}

export function createCourse(kinds, { seed = 1, dur = N.DUR } = {}) {
  const rand = rng(seed), C = makeCourse(rand), S = { seed, t: 0, dur, over: false, events: [], players: [], C, top: 0, rain: 0, endAt: dur, done: 0, surges: [], items: C.items.map((i) => ({ ...i })) }, ev = (type, o = {}) => S.events.push({ type, ...o });
  kinds.forEach((kind, i) => S.players.push({ kind, i, x: (i - 1.5) * 0.95, y: -0.55, z: 0, vx: 0, vy: 0, vz: 0, face: Math.PI / 2, on: 0, st: 'run', t0: 0, air: 0, jumpT: -9, off: 0, cd: 0, stag: 0, safe: 0, nip: 0, bounce: 0, outT: 0, rank: 0, falls: 0, aim: null }));
  S.top = up(-0.55, 0) + 0.3; const place = {};
  /** 발판의 지금 자리(움직임을 더한 것) */
  const at = (s, t = S.t) => { const m = s.move ? s.move(t) : null; place.x = s.x + (m ? m[0] : 0); place.y = s.y + (m ? m[1] : 0); place.vx = m ? m[2] : 0; place.vy = m ? m[3] : 0; place.z = s.z - (s.sink ? s.sink(t) : 0); return place; };
  /** 발판 위 그 점의 윗면 높이. 밖이면 null. m = 가장자리에서 더 봐주는 폭 */
  const topAt = (s, x, y, m = 0, t = S.t) => { const q = at(s, t), dx = x - q.x, dy = y - q.y; if (s.r ? hyp(dx, dy) > s.r + m : Math.abs(dx) > s.w / 2 + m || Math.abs(dy) > s.d / 2 + m) return null; return q.z + s.tx * dx + s.ty * dy; };
  const near = (y) => C.L.filter((s) => Math.abs(s.y - y) < (s.d ?? s.r * 2) / 2 + 0.6), live = (p) => p.st === 'run';
  /** (x, y) 바로 아래의 가장 높은 발판 */
  const under = (x, y, z, m = 0) => { let best = null; for (const s of near(y)) { const h = topAt(s, x, y, m); if (h != null && h <= z && (!best || h > best.h)) best = { s, h }; } return best; };

  function knock(o, ang, k, stag = N.STAG, pop = N.POP) { o.vx = Math.cos(ang) * k; o.vy = Math.sin(ang) * k; o.vz = pop; o.on = null; o.st = 'run'; o.stag = S.t + stag; o.air = S.t; o.jumpT = -9; o.bounce = 0; }
  function out(p, how) { if (p.st !== 'run') return; p.st = 'out'; p.t0 = S.t; p.how = how; p.falls++; p.nip = 0; p.bounce = 0; p.ox = p.x; p.oy = p.y; p.aim = { dx: 0, dy: 0, s: null }; ev(how === 'splash' ? 'splash' : 'swept', { who: p.kind, x: p.x, y: p.y, z: p.z }); }
  /** 투석기가 노리는 자리: 화면 안 맨 뒤 고양이 옆. 너무 끝이면 안쪽의 가장 가까운 단단한 발판 */
  function target(p, t1) {
    const bot = S.top - N.SPAN + N.EDGE, others = S.players.filter((o) => o !== p && live(o) && up(o.y, o.z) > S.top - N.SPAN + 0.1), last = others.sort((a, b) => a.y - b.y)[0], ref = last ? { x: last.x, y: last.y } : { x: p.ox, y: p.oy }; let best = null;
    for (const s of C.L) { if (s.kind === 'shroom') continue; const q = at(s, t1), hw = s.r ? s.r * 0.62 : Math.max(0.02, s.w / 2 - 0.2), hd = s.r ? s.r * 0.62 : Math.max(0.02, s.d / 2 - 0.18); if (s.sink && s.sink(t1) > 0) continue;
      const sx = q.x, sy = q.y, sz = q.z; for (const [ox, oy] of [[0.5, -0.1], [-0.5, -0.1], [0, -0.55], [0.3, 0.3]]) { const x = clamp(ref.x + ox, sx - hw, sx + hw), y = clamp(ref.y + oy, sy - hd, sy + hd), u = up(y, sz); if (u < bot || Math.abs(x) > N.X - 0.1) continue; const busy = others.some((o) => hyp(o.x - x, o.y - y) < 0.34) ? 0.6 : 0, size = s.r ? s.r * 2 : Math.min(s.w, s.d * 2.4), c = hyp(x - ref.x, (y - ref.y) * (y > ref.y + 0.1 ? 1.7 : 1)) + busy + (size < 0.7 ? 0.7 : 0) + (s.move ? 0.25 : 0); if (!best || c < best.c) best = { c, s, lx: x - sx, ly: y - sy }; } }
    return best;
  }
  const aimAt = (p, t) => { const A = p.aim, s = C.L[A.s], q = at(s, t); return { x: clamp(q.x + A.lx + A.dx, -N.X, N.X), y: q.y + A.ly + A.dy, z: q.z }; };

  function step(dt, inputs = {}) {
    if (S.over) return; S.t += dt; const t = S.t, P = S.players;
    if (!S.rain && t >= S.dur / 2) { S.rain = t; ev('rain'); }
    // ───── 뗏목 기울기(몰린 쪽으로) ─────
    for (const s of C.L) if (s.kind === 'raft') { let gx = 0, gy = 0; for (const p of P) if (live(p) && p.on === s.id) { gx += p.x - s.x; gy += p.y - s.y; } const sw = 0.035 * Math.sin(t * 1.3 + s.id), hx = clamp(-gx * N.TILT, -N.TILT_MAX, N.TILT_MAX) + sw, hy = clamp(-gy * N.TILT * 0.7, -0.2, 0.2) + sw * 0.5; s.vx += ((hx - s.tx) * 26 - s.vx * 5.5) * dt; s.vy += ((hy - s.ty) * 26 - s.vy * 5.5) * dt; s.tx += s.vx * dt; s.ty += s.vy * dt; } else if (s.spin) s.turn += s.spin * dt;
    // ───── 폭포에서 쏟아지는 물 ─────
    for (const f of C.falls) { if (t >= f.t0) { const wet = !!S.rain; S.surges.push({ x: f.x, i: f.i, t0: t, w: wet ? N.FALL_WET : N.FALL_W, hit: {} }); f.t0 = t + (wet ? N.FALL_RAIN : N.FALL_EVERY) * (f.narrow ? 0.72 : 1) * rand.range(0.85, 1.2); if (P.some((p) => live(p) && p.y > C.falls.y0 - 2)) ev('warn', { x: f.x, i: f.i }); } }
    for (let i = S.surges.length - 1; i >= 0; i--) { const g = S.surges[i], u = (t - g.t0 - N.FALL_WARN) / N.FALL_T; g.u = u; g.y = lerp(C.falls.y1, C.falls.y0, clamp01(u)); if (u > 1.25) { S.surges.splice(i, 1); continue; } if (u < 0 || u > 1) continue; for (const p of P) if (live(p) && !g.hit[p.kind] && Math.abs(p.x - g.x) < g.w + 0.06 && Math.abs(p.y - g.y) < 0.3 && p.y > C.falls.y0 && p.y < C.falls.y1 && t > p.safe) { g.hit[p.kind] = 1; knock(p, -Math.PI / 2 + clamp(p.x - g.x, -0.4, 0.4), N.FALL_PUSH, 0.5, 1.3); ev('drench', { who: p.kind, x: p.x, y: p.y, z: p.z }); } }
    // ───── 고양이 ─────
    for (const p of P) {
      const q = inputs[p.kind] || {}; let [ix, iy, L] = stick(q); if (p.nip > t) { ix = -ix; iy = -iy; } if (p.st === 'done') continue;
      if (p.st === 'out') {      // 투석기에 앉아 기다림: 노리는 자리가 보이고 조이스틱으로 고름
        const t1 = p.t0 + N.WAIT + N.FLY, A = p.aim, g = target(p, t1); if (g && (A.s == null || t < p.t0 + N.WAIT - 0.45)) { A.s = g.s.id; A.lx = g.lx; A.ly = g.ly; } A.dx = clamp(A.dx + ix * N.AIM_V * dt, -N.AIM, N.AIM); A.dy = clamp(A.dy + iy * N.AIM_V * dt, -N.AIM, N.AIM);
        if (t >= p.t0 + N.WAIT && A.s != null) { p.st = 'fly'; p.t0 = t; ev('launch', { who: p.kind }); } continue; }
      if (p.st === 'fly') { const A = p.aim, u = (t - p.t0) / N.FLY; A.dx = clamp(A.dx + ix * N.AIM_V * 0.6 * dt, -N.AIM, N.AIM); A.dy = clamp(A.dy + iy * N.AIM_V * 0.6 * dt, -N.AIM, N.AIM); if (u >= 1) { const w = aimAt(p, t); Object.assign(p, { st: 'run', x: w.x, y: w.y, z: w.z + 0.35, vx: 0, vy: 0, vz: -2.2, on: null, air: t, jumpT: -9, safe: t + N.SAFE, stag: 0, outT: 0 }); ev('drop', { who: p.kind, x: p.x, y: p.y, z: p.z }); } continue; }
      const stag = t < p.stag, nip = p.nip > t, wet = !!S.rain, V = N.V * (nip ? N.NIP_V : 1) * (p.bounce ? N.BOUNCE_V : 1); if (stag) { ix = iy = L = 0; }
      if (q.act) p.want = t; const s = p.on != null ? C.L[p.on] : null;
      if (s) { const acc = (wet ? N.WET_ACC : N.ACC) * dt, tx = ix * V, ty = iy * V, dx = tx - p.vx, dy = ty - p.vy, d = hyp(dx, dy); if (d > 1e-6) { const k = Math.min(1, acc / d); p.vx += dx * k; p.vy += dy * k; } }
      else { const k = 1 - Math.exp(-N.AIR * dt); if (!stag && (L > 0.12 || !p.bounce)) { p.vx += (ix * V + (p.cx || 0) - p.vx) * k * (L > 0.12 ? 1 : 0.35); p.vy += (iy * V + (p.cy || 0) - p.vy) * k * (L > 0.12 ? 1 : 0.35); } }
      if (L > 0.12) p.face += clamp(turn(p.face, Math.atan2(iy, ix)), -14 * dt, 14 * dt);
      // 발판이 실어 나르는 빠르기
      let bx = 0, by = 0; if (s) { const a = at(s); bx = a.vx; by = a.vy; const rx = p.x - a.x, ry = p.y - a.y; if (s.spin) { bx += -s.spin * ry; by += s.spin * rx; const o = Math.abs(s.spin) * N.OUTWARD * (wet ? 1.5 : 1); bx += rx * o; by += ry * o; p.face += s.spin * dt; } if (s.kind === 'raft') { const k = -N.SLIDE * (wet ? 1.5 : 1); bx += s.tx * k; by += s.ty * k; } }
      // 점프
      if (!stag && t - (p.want ?? -9) < N.BUFFER && (s || t - p.air < N.COYOTE) && t - p.jumpT > 0.25) { p.jumpT = t; p.want = -9; p.vz = N.JUMP * (nip ? N.NIP_J : 1); p.cx = bx * 0.8; p.cy = by * 0.8; p.vx += bx; p.vy += by; p.on = null; p.air = -9; p.bounce = 0; ev('jump', { who: p.kind }); bx = by = 0; }
      const ox = p.x, oy = p.y; let nx = p.x + (p.vx + bx) * dt, ny = p.y + (p.vy + by) * dt; nx = clamp(nx, -N.X - 0.1, N.X + 0.1);
      // 옆에서 부딪히는 턱: 발이 조금 모자라면 올려 주고, 아니면 막음
      for (const o of near(ny)) { if (o.id === p.on || o.kind === 'shroom') continue; const h = topAt(o, nx, ny); if (h == null || h <= p.z + 0.02 || h - p.z > 0.9) continue; if (topAt(o, ox, oy) != null && h - p.z > N.LEDGE) continue; if (h - p.z <= (p.on != null ? N.STEP : N.LEDGE) && (p.on != null || p.vz < 1.6)) { p.z = h; if (p.on == null) p.vz = Math.min(p.vz, 0); } else if (topAt(o, ox, ny) == null) { nx = ox; } else if (topAt(o, nx, oy) == null) { ny = oy; } else { nx = ox; ny = oy; } }
      p.x = nx; p.y = ny;
      if (p.on != null) { const h = topAt(C.L[p.on], p.x, p.y, 0.05); if (h == null) { const u = under(p.x, p.y, p.z + N.STEP, 0.05); if (u && u.h > p.z - N.STEP) { p.on = u.s.id; p.z = u.h; } else { p.on = null; p.air = t; p.vz = 0; p.vx += bx; p.vy += by; p.cx = bx * 0.8; p.cy = by * 0.8; } } else p.z = h; }
      else { const z0 = p.z; p.vz -= N.G * dt; p.z += p.vz * dt; if (p.vz <= 0) { const u = under(p.x, p.y, z0 + 0.03, 0.05); if (u && p.z <= u.h) land(p, u.s, u.h, -p.vz); } }
      if (p.z < C.water(p.y) - 0.06) { out(p, 'splash'); continue; }
      { const low = up(p.y, p.z) < S.top - N.SPAN; p.outT = low ? p.outT + dt : 0; if (p.outT > N.OUT_T && (p.on != null || p.vz < 0)) { out(p, 'swept'); continue; } }
      // 때리기
      if (q.act2 && !stag && t >= p.cd) { p.cd = t + N.PCD; p.punch = t; p.swung = false; ev('punch', { who: p.kind }); }
      if (p.punch != null && !p.swung && t - p.punch >= N.PUNCH_AT) { const o = P.filter((v) => v !== p && live(v) && t > v.safe && Math.abs(v.z - p.z) < 0.5 && hyp(v.x - p.x, v.y - p.y) < N.REACH && Math.abs(turn(p.face, Math.atan2(v.y - p.y, v.x - p.x))) < 1.25).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0]; if (o || t - p.punch > N.PUNCH_AT + 0.12) { p.swung = true; if (o) { const a = Math.atan2(o.y - p.y, o.x - p.x); knock(o, a, N.KNOCK); o.safe = t + 0.7; ev('slap', { who: p.kind, to: o.kind, x: o.x, y: o.y, z: o.z, dir: a }); } } }
      // 캣닙
      for (const m of S.items) if (t >= m.gone) { const s = C.L[m.on], a = at(s), h = a.z; if (hyp(a.x + m.dx - p.x, a.y + m.dy - p.y) < 0.33 && Math.abs(p.z - h) < 0.5) { m.gone = t + N.NIP_BACK; p.nip = t + N.NIP; ev('nip', { who: p.kind, x: p.x, y: p.y, z: p.z }); } }
      if (p.on != null && C.L[p.on] === C.top && p.y >= C.goal) { p.st = 'done'; p.rank = ++S.done; p.t0 = t; if (p.rank === 1) S.endAt = Math.min(S.dur, t + N.LAST); ev('goal', { who: p.kind, n: p.rank, x: p.x, y: p.y, z: p.z }); }
    }
    // 몸끼리 밀기
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; if (!live(a) || !live(b) || Math.abs(a.z - b.z) > 0.42) continue; const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 0.001, m = N.BODY * 1.9; if (d < m) { const k = (m - d) / 2; a.x -= dx / d * k; a.y -= dy / d * k; b.x += dx / d * k; b.y += dy / d * k; } }
    // 카메라: 앞선 고양이를 따라감(떨어지면 다음 고양이에게 천천히 돌아감)
    { const L = P.filter(live).map((p) => up(p.y, p.on != null ? p.z : Math.min(p.z, S.gz?.[p.kind] ?? p.z))); S.gz ??= {}; for (const p of P) if (p.on != null) S.gz[p.kind] = p.z; if (L.length) { const g = Math.max(...L), d = g - S.top; S.top += d * (1 - Math.exp(-dt * (d > 0 ? 3.2 : 1.1))); } }
    if (t >= S.endAt || S.done >= P.length - (P.length > 1 ? 1 : 0)) { S.over = true; ev('end'); }
  }
  function land(p, s, h, v) {
    if (s.kind === 'shroom') { ev('boing', { who: p.kind, id: s.id, x: s.x, y: s.y, z: s.z }); const go = (o, k) => { o.z = Math.max(o.z, h + 0.02); o.vz = N.BOUNCE * k; o.on = null; o.bounce = 1; o.air = -9; o.jumpT = S.t; o.stag = 0; o.cx = o.cy = 0; }; go(p, 1); s.hit = S.t; for (const o of S.players) if (o !== p && live(o) && hyp(o.x - s.x, o.y - s.y) < N.BOUNCE_R && Math.abs(o.z - p.z) < 0.6) { go(o, 0.92); ev('boinged', { who: o.kind }); } return; }
    const a = at(s); p.z = h; p.vz = 0; p.on = s.id; p.bounce = 0; p.vx -= a.vx; p.vy -= a.vy; if (s.spin) { p.vx += s.spin * (p.y - a.y); p.vy -= s.spin * (p.x - a.x); } p.cx = p.cy = 0; p.air = -9; if (s.kind === 'raft') s.vx -= (p.x - s.x) * 0.22 * Math.min(2, v / 3); s.hit = S.t; ev('land', { who: p.kind, v, kind: s.kind, id: s.id, x: p.x, y: p.y, z: h });
  }
  const pos = (p) => (p.st === 'done' ? 1e4 - p.rank : live(p) ? p.y : -50 + (p.oy ?? 0) * 0.01), rank = () => [...S.players].sort((a, b) => pos(b) - pos(a)).map((p) => p.kind);
  return { S, step, rank, at: (s, t) => ({ ...at(s, t) }), topAt, aimAt, up };
}

// ───────── 컴퓨터 고양이 ─────────
export const COURSE_BOT = { THINK: [0.15, 0.6], MISS: 0.13, NARROW: 0.3, SLAP: 0.1, SPEED: [0.9, 1], NIP_ERR: 0.3 };
export function courseBot(G, kind, m) {
  const { S } = G, C = S.C, p = S.players.find((q) => q.kind === kind), t = S.t, B = COURSE_BOT, q = { x: 0, y: 0, act: false, act2: false }; if (!m.r) { m.r = rng((p.i + 3) * 7919 + S.seed * 131); m.narrow = m.r() < B.NARROW + 0.2; m.sp = m.r.range(...B.SPEED); } const R = m.r;
  if (p.st !== 'run') { m.next = null; m.on = null; return q; } const nip = p.nip > t, V = N.V * (nip ? N.NIP_V : 1) * m.sp, J = N.JUMP * (nip ? N.NIP_J : 1);
  const say = (x, y) => { const L = hyp(x, y), k = L > 1 ? 1 / L : 1; q.x = x * k; q.y = y * k; if (nip) { const e = Math.sin(t * 2.3 + p.i) * B.NIP_ERR; const c = Math.cos(e), s = Math.sin(e); [q.x, q.y] = [-(q.x * c - q.y * s), -(q.x * s + q.y * c)]; } return q; };
  /** 발판 s 에서 (x, y)에 가장 가까운 안쪽 점(t1 때) */
  const spot = (s, x, y, t1, inset) => { const a = G.at(s, t1); if (s.r) { const dx = x - a.x, dy = y - a.y, d = hyp(dx, dy) || 1, r = Math.max(0.02, s.r - Math.min(inset, s.r * 0.7)), k = Math.min(1, r / d); return [a.x + dx * k, a.y + dy * k, a.z]; } const hw = Math.max(0.02, s.w / 2 - Math.min(inset, s.w * 0.35)), hd = Math.max(0.02, s.d / 2 - Math.min(inset, s.d * 0.4)); return [clamp(x, a.x - hw, a.x + hw), clamp(y, a.y - hd, a.y + hd), a.z]; };
  const air = (dz, vz) => { const D = vz * vz - 2 * N.G * dz; return D < 0 ? null : (vz + Math.sqrt(D)) / N.G; };
  const on = p.on != null ? C.L[p.on] : null;
  if (on) {
    if (m.on !== on.id) { m.on = on.id; m.next = null; m.go = t + R.range(...B.THINK); m.re = 0; m.ex = R.range(-1, 1) * B.MISS; m.ey = R.range(-1, 1) * B.MISS; m.zone = on.zone; if (on.solid) m.narrow = R() < B.NARROW + (p.i % 2 ? 0.15 : 0); }
    if (on === C.top) return say(clamp(-p.x * 0.2, -0.3, 0.3), 1);
    const foe = S.players.find((o) => o !== p && o.st === 'run' && t > o.safe && Math.abs(o.z - p.z) < 0.4 && hyp(o.x - p.x, o.y - p.y) < N.REACH - 0.03 && Math.abs(turn(p.face, Math.atan2(o.y - p.y, o.x - p.x))) < 1.1); if (foe && t >= p.cd && R() < B.SLAP / 60 * 4) q.act2 = true;
    if (!m.next || t > m.re) { m.re = t + R.range(0.35, 0.7); let best = null; const front = on.r ? on.y : on.y + (on.d - 0.9) / 2 * (on.solid ? 1 : 0); for (const s of C.L) { if (s.id === on.id || s.y < on.y + 0.25 && !(s.kind === 'log') || s.y > p.y + 4.2 || s.kind === 'log' && s.y <= on.y + 0.1) continue; const T = air(G.at(s, t).z - p.z, J); if (T == null) continue; const e = spot(on, s.x, s.y, t, 0.1), a = spot(s, e[0], e[1], t + T, 0.12), d = hyp(a[0] - e[0], a[1] - e[1]); if (d > N.V * T * 0.86 + (s.move ? 1.4 : 0) || Math.abs(a[1] - e[1]) > N.V * T * 0.84) continue; const size = s.r ? s.r * 2 : Math.min(s.w, s.d * 1.6), small = size < 0.75 || s.kind === 'beam', c = s.y - p.y - Math.abs(a[0] - p.x) * 0.4 - d * 0.3 + (small ? (m.narrow ? 0.5 : -0.9) : 0) + (s.kind === 'shroom' ? (R() < 0.4 ? 1.6 : -3) : 0) + (s === m.next ? 0.35 : 0) + R() * 0.25; void front; if (!best || c > best.c) best = { s, c }; } m.next = best?.s || null; }
    const n = m.next; if (!n) { const a = G.at(on, t); return say((a.x - p.x) * 0.5, 0.6); }
    const T0 = air(G.at(n, t).z - p.z, J) ?? 0.6, a = spot(n, p.x, p.y, t + T0, 0.17), dx = a[0] + m.ex - p.x, dy = a[1] + m.ey - p.y, d = hyp(dx, dy), wade = n.sink && n.sink(t + T0) > 0;
    const flat = n.solid && Math.abs(n.z - p.z) < 0.02 && 0; if (!flat && t >= m.go && !wade && d < V * T0 * 0.9) { const surge = S.surges.some((g) => g.u > -0.9 && g.u < 0.9 && Math.abs(g.x - a[0]) < g.w + 0.15 && Math.abs(lerp(C.falls.y1, C.falls.y0, clamp01(g.u + T0 / N.FALL_T)) - a[1]) < 0.7); if (!(surge && R() < 0.96)) { q.act = true; m.fly = n.id; return say(dx / (V * T0) * 1.1, dy / (V * T0) * 1.1); } }
    const e = spot(on, a[0], a[1], t + 0.1, on.r ? 0.14 : 0.1), k = 3.2;
    if (p.y > C.falls.y0) { const g = S.surges.find((g) => g.u < 1 && g.u > (m.dodge ??= R.range(-0.75, -0.2)) && Math.abs(g.x - p.x) < g.w + 0.2 && lerp(C.falls.y1, C.falls.y0, clamp01(g.u)) > p.y - 0.3); if (g) { const s1 = spot(on, g.x + g.w + 0.28, p.y, t + 0.2, 0.08), s2 = spot(on, g.x - g.w - 0.28, p.y, t + 0.2, 0.08), far = (v) => Math.abs(v[0] - g.x) - Math.abs(v[0] - p.x) * 0.2, v = far(s1) > far(s2) ? s1 : s2; return say((v[0] - p.x) * 6, (v[1] - p.y) * 3); } }
    const b = G.at(on, t), cx = on.spin ? on.spin * (p.y - b.y) - (p.x - b.x) * Math.abs(on.spin) * N.OUTWARD : on.kind === 'raft' ? on.tx * N.SLIDE : 0, cy = on.spin ? -on.spin * (p.x - b.x) - (p.y - b.y) * Math.abs(on.spin) * N.OUTWARD : on.kind === 'raft' ? on.ty * N.SLIDE : 0; return say((e[0] - p.x) * k + cx / V, (e[1] - p.y) * k + cy / V);
  }
  // 떠 있는 동안: 내려앉을 때의 자리로 맞춰 감
  m.on = null; let n = m.fly != null ? C.L[m.fly] : null; if (p.bounce || !n || n.kind === 'shroom') { if (m.bt !== p.jumpT) { m.bt = p.jumpT; let best = null; for (const s of C.L) { if (s.kind === 'shroom' || s.y < p.y + 0.3) continue; const T = air(s.z - p.z, p.vz); if (T == null) continue; const a = spot(s, p.x, p.y, t + T, 0.2), d = hyp(a[0] - p.x, a[1] - p.y); if (d > N.V * (p.bounce ? N.BOUNCE_V : 1) * T * 0.85 || s.sink && s.sink(t + T) > 0) continue; const c = s.y + (s.r ? s.r : Math.min(s.w, 1.5)) * 0.9; if (!best || c > best.c) best = { s, c }; } m.fly = best?.s.id ?? null; } n = m.fly != null ? C.L[m.fly] : null; }
  if (!n) { const u = C.L.filter((s) => Math.abs(s.y - p.y) < 2 && s.z < p.z + 0.1).map((s) => ({ s, a: spot(s, p.x, p.y, t + 0.3, 0.15) })).sort((a, b) => hyp(a.a[0] - p.x, a.a[1] - p.y) - hyp(b.a[0] - p.x, b.a[1] - p.y))[0]; if (!u) return q; return say((u.a[0] - p.x) * 3, (u.a[1] - p.y) * 3); }
  const T = Math.max(0.08, air(G.at(n, t + 0.2).z - p.z, p.vz) ?? 0.15), a = spot(n, p.x, p.y, t + T, 0.17), W = V * (p.bounce ? N.BOUNCE_V : 1); return say((a[0] + m.ex - p.x) / T / W, (a[1] + m.ey - p.y) / T / W);
}
