// 2대2 미니게임 "털실 한 줄 등반" 규칙 (화면과 따로) — 2판 2026-12-25 (기획서 9장 🔁 번갈아 점프 · 🔁 고무줄 털실)
// - 두 고양이가 고무줄 같은 털실로 묶여 옆으로 나아감. 머리 위에 화살표가 있는 쪽만 뛰고, 뛰면 화살표가 짝에게 감. 걷기 없음. 두 팀이 같은 길, 먼저 둘 다 도착한 팀이 이김.
// - 점프: 버튼을 누르고 있으면 멀리, 톡 누르면 짧게.
// - 털실(사용자: 영상처럼 탄성이 있어서 떨어진 짝을 끌어 주거나 반대로 끌려 떨어지는 재미): L 보다 멀어진 만큼 당김. 두 몸에 같이 걸리는 진짜 용수철이라
//   멀리 뛰면 공중에서 되당겨지고, 떨어진 고양이는 물속에 대롱대롱 매달려 흔들리고, 짝이 뛰면 딸려 올라와 튕겨 나옴. 떨어지는 힘은 서 있는 짝을 끌어서 가장자리에 있으면 같이 떨어짐.
// - 하나가 매달려 있는 동안은 화살표가 서 있는 쪽에 남음. 둘 다 떨어지면 지난 쉼터에서 다시.
// - 발판: 땅(쉼터) · 바다거북(오래 타면 화내고 잠수) · 돌판(밟으면 부서짐) · 벨트(고양이를 옮김) / 땅 위의 성게(닿으면 튕김)
// - 좌표: x 앞으로, h 위로(물 = 0). 입력 {act 눌렀음, hold 누르고 있음}
import { rng, clamp, clamp01, lerp } from './mini-util.js';

export const YARN = { DUR: 150, G: 12, REACH: [0.7, 2.35], FLY: [0.48, 0.70], CHARGE: 0.62, EDGE: 0.12, GAP: 0.38, WASH: 1.6, FIN: 1.3,
  ROPE: { L: 1.5, K: 36, C: 1.1, JUMP: 0.25, LIFT: 2.6, MAX: 7.5 }, WATER: { G: 3.6, DRAG: 0.7 }, GRIP: 4, SLIDE: 0.85, YANK: [1.5, 3.2],      // ROPE: 길이 · 세기 · 잦아듦 · 뛰는 쪽이 받는 몫 · 매달린 쪽이 받는 몫 · 가장 빠른 몸 / GRIP: 이보다 세게 당겨지면 미끄러짐
 
  TURTLE: { W: 1.12, H: 0.26, MAD: 1.7, DIVE: 3.0, SINK: 0.55, UNDER: 2.0 }, SLAB: { W: 0.98, LIFE: 2.3, BACK: 2.2 }, BELT: { W: 2.3, V: 0.55 }, URCHIN: { R: 0.17, V: 0.32, STUN: 0.55 } };
const D = YARN;

/** 길. steps = [{i, type, x 가운데, w 너비, h 윗면, rest 쉼터, goal, amp·om·ph 떠다니는 거북, v 벨트가 옮기는 빠르기, urchin {a, b 오가는 두 끝, ph}}] */
export function makeCourse(seed) {
  const R = rng(seed * 31 + 7), L = []; let at = 0;
  const add = (type, w, h, o = {}, gap = 0) => { at += gap; const s = { i: L.length, type, x: at + w / 2, w, h, ...o }; at += w; L.push(s); return s; }, gap = () => R.range(0.5, 0.78);
  const land = (w, h, o = {}) => add('land', w, h, { rest: true, ...o }, L.length ? gap() : 0), turtle = (o = {}, g = gap()) => add('turtle', D.TURTLE.W, D.TURTLE.H, o, g), slab = (h, g = gap()) => add('slab', D.SLAB.W, h, {}, g), belt = (h, v) => add('belt', D.BELT.W, h, { v }, gap());
  const thorn = (w, h) => { const s = land(w, h); s.urchin = { a: s.x - w / 2 + 1.35, b: s.x + w / 2 - 1.0, ph: R.range(0, 6) }; return s; };
  const parts = [
    () => { for (let k = 0; k < 4; k++) slab(0.42 + (k % 2 ? 0.30 : 0) + R.range(0, 0.1)); },
    () => { const s = R() < 0.5 ? 1 : -1; belt(0.55, -D.BELT.V); slab(0.7); belt(0.6, s * D.BELT.V); },
    () => { for (let k = 0; k < 3; k++) turtle({ amp: 0.34, om: 1.05 + 0.15 * k, ph: k * 2.2 }, 0.86); },
  ];
  for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [parts[i], parts[j]] = [parts[j], parts[i]]; }
  land(4.0, 0.6, { start: true }); turtle(); turtle(); turtle(); land(2.6, 0.62); parts[0](); thorn(4.4, 0.66); parts[1](); land(2.6, 0.58); parts[2](); thorn(4.4, 0.62); turtle(); slab(0.5); slab(0.82); slab(1.08); belt(0.8, -D.BELT.V); turtle(); land(5.2, 0.66, { goal: true });
  return { steps: L, len: at, goal: L.length - 1 };
}

export function createYarn(kinds, { seed = 1, dur = 0, teams = null } = {}) {
  const C = makeCourse(seed), T = teams || [[kinds[0], kinds[1]], [kinds[2], kinds[3]]], S = { seed, t: 0, dur: dur || D.DUR, over: false, events: [], players: [], teams: [], C, first: null, endAt: 0 }, ev = (type, o = {}) => S.events.push({ type, ...o });
  kinds.forEach((kind, i) => { const team = T.findIndex((q) => q.includes(kind)); S.players.push({ kind, i, team, n: T[team].indexOf(kind), x: 0, h: 0, vx: 0, vh: 0, st: 'stand', on: 0, off: 0, charge: 0, press: false, stun: 0, safe: 0, face: 1, t0: 0, score: 0, jumps: 0, down: false, wet: false, slip: -1 }); });
  T.forEach((m, i) => S.teams.push({ i, kinds: m, turn: 1, cp: 0, wash: 0, hops: 0, done: 0, st: C.steps.map(() => ({ load: 0, mode: 'up', t: 0 })) })); const cats = (g) => S.players.filter((p) => p.team === g.i).sort((a, b) => a.n - b.n), pair = S.teams.map(cats), mate = (p) => pair[p.team][1 - p.n];

  /** i 번째 발판의 지금 자리: {x, h, ok 디딜 수 있는지} */
  function at(g, i, t = S.t) { const s = C.steps[i], q = g.st[i]; let x = s.x, h = s.h, ok = true; if (s.amp) x += s.amp * Math.sin(t * s.om + s.ph); if (s.type === 'turtle') { h += 0.025 * Math.sin(t * 1.7 + i); if (q.mode === 'dive') { const u = clamp01((t - q.t) / D.TURTLE.SINK); h -= 0.75 * u * u; ok = u < 0.6; } else if (q.mode === 'under') { h -= 0.75; ok = false; } } else if (s.type === 'slab' && q.mode === 'gone') ok = false; return { x, h, ok, w: s.w }; }
  const urchin = (s, t = S.t) => { const u = s.urchin, L = u.b - u.a, k = ((t * D.URCHIN.V + u.ph) / L) % 2; return u.a + L * (k < 1 ? k : 2 - k); };
  const spot = (g, i, n) => { const s = C.steps[i]; return s.start || !i ? s.w / 2 - 1.5 + n * 0.6 : (n - 0.5) * 0.6; };
  function place(g, i) { pair[g.i].forEach((p, n) => { const off = i ? (n - 0.5) * 0.6 : -0.5 + n * 0.6, a = at(g, i); Object.assign(p, { st: 'stand', on: i, off, x: a.x + off, h: a.h, vx: 0, vh: 0, charge: 0, press: false, stun: 0.25, safe: 0.8, t0: S.t, down: false, wet: false, slip: -1 }); }); g.turn = 0; g.hops = 0; }
  S.teams.forEach((g) => { place(g, 0); for (const p of pair[g.i]) p.stun = 0; });

  const launch = (c) => { const f = lerp(...D.FLY, c); return { vx: lerp(...D.REACH, c) / f, vh: D.G * f / 2 }; };
  /** 발판에 닿았는지(떨어지는 중). old = 앞 순간의 높이 */
  function touch(g, x, h, old, t) { for (const s of C.steps) { if (Math.abs(s.x - x) > s.w / 2 + 0.7) continue; const a = at(g, s.i, t); if (a.ok && h <= a.h && old >= a.h - 0.10 && Math.abs(x - a.x) <= a.w / 2 + D.EDGE) return s.i; } return -1; }
  /** 털실이 지나는 길: 짝이 발판 옆 아래로 떨어져 있으면 발판 모서리에서 꺾임. [모서리 x, 모서리 h] 또는 null */
  function bend(g, p, m, t = S.t) { if (p.st !== 'stand' || m.st === 'stand') return null; const a = at(g, p.on, t), side = m.x > a.x ? 1 : -1, e = a.x + side * (a.w / 2 + 0.03); return m.h < a.h - 0.12 && (m.x - e) * side > -0.02 ? [e, a.h] : null; }
  /** p 가 m 쪽으로 당겨지는 힘 {x, h, len, over}. 털실이 팽팽하지 않으면 0 */
  function pull(p, m, c, t) { const R = D.ROPE, tx = c ? c[0] : m.x, th = c ? c[1] : m.h, dx = tx - p.x, dh = th - p.h, d = Math.hypot(dx, dh) || 1e-6, len = d + (c ? Math.hypot(m.x - c[0], m.h - c[1]) : 0), over = len - R.L; if (over <= 0) return { x: 0, h: 0, over }; const v = c ? -(p.vx * dx + p.vh * dh) / d : ((m.vx - p.vx) * dx + (m.vh - p.vh) * dh) / d, f = Math.max(0, R.K * over + R.C * v * 2); return { x: f * dx / d, h: f * dh / d, over }; }
  /** 떠 있는 몸 하나를 dt 만큼: 무게, 물, 털실, 땅 옆벽. 부딪힌 벽이 있으면 true */
  function fly(g, p, f, k, dt) {
    const w = clamp01((-0.05 - p.h) / 0.4), gr = lerp(D.G, D.WATER.G, w), drag = Math.exp(-D.WATER.DRAG * w * dt); p.vx = (p.vx + f.x * k * dt) * drag; p.vh = (p.vh + (f.h * k - gr) * dt) * drag; const sp = Math.hypot(p.vx, p.vh); if (sp > D.ROPE.MAX) { p.vx *= D.ROPE.MAX / sp; p.vh *= D.ROPE.MAX / sp; }
    const x0 = p.x; p.x += p.vx * dt; p.h += p.vh * dt; let hit = false; for (const s of C.steps) if (s.type === 'land' && p.h < s.h - 0.10) { const l = s.x - s.w / 2 - 0.17, r = s.x + s.w / 2 + 0.17; if (p.x > l && p.x < r) { p.x = x0 <= (l + r) / 2 ? l : r; if ((p.x === l) === (p.vx > 0)) { hit = Math.abs(p.vx) > 1; p.vx *= -0.15; } } } return hit;
  }
  /** c 만큼 모아 뛰면 어디에 내려앉는지: {x, h, on 발판(-1 = 물), t 걸리는 시간, path [[x, h]…], mate 짝이 그때 어디로 가는지}. wait = 그만큼 뒤에 뛸 때 */
  function predict(p, c, wait = 0) {
    const g = S.teams[p.team], m0 = mate(p), v = launch(c), P = []; let t = S.t + wait; const a = p.st === 'stand' ? at(g, p.on, t) : null, q = { st: 'air', x: a ? a.x + p.off + (C.steps[p.on].v || 0) * wait : p.x, h: a ? a.h : p.h, vx: v.vx, vh: v.vh }, m = { ...m0 }; if (m0.down) { const y = D.YANK[0] + D.YANK[1] * c, d = Math.hypot(q.x - m.x, q.h - m.h) || 1; m.vx += (q.x - m.x) / d * y * 0.8; m.vh = Math.max(m.vh, 0) + (q.h - m.h) / d * y; } const dt = 1 / 60;
    for (let i = 0; i < 120; i++) {
      const old = q.h; t += dt; if (m.st === 'stand') { const b = at(g, m.on, t); m.x = b.x + m.off; m.h = b.h; } const f = pull(q, m, bend(g, m, q, t), t), fm = m.st === 'stand' ? null : pull(m, q, null, t); fly(g, q, f, m0.down ? D.ROPE.JUMP : 1, dt); if (fm) fly(g, m, fm, m0.down ? D.ROPE.LIFT : 1, dt);
      if (i % 5 === 4) P.push([q.x, q.h]); if (q.vh < 0) { const on = touch(g, q.x, q.h, old, t); if (on >= 0) return { x: q.x, h: at(g, on, t).h, on, t: t - S.t, path: P, mate: m }; } if (q.h < -0.05) return { x: q.x, h: 0, on: -1, t: t - S.t, path: P, mate: m };
    }
    return { x: q.x, h: q.h, on: -1, t: 2, path: P, mate: m };
  }
  function land(g, p, i) {
    const a = at(g, i), s = C.steps[i], q = g.st[i], lim = Math.max(0.05, a.w / 2 - 0.10), m = mate(p), was = p.down; Object.assign(p, { st: 'stand', on: i, off: clamp(p.x - a.x, -lim, lim), h: a.h, vx: 0, vh: 0, t0: S.t, down: false, wet: false }); p.x = a.x + p.off; ev('land', { who: p.kind, team: g.i, step: s.type, on: i });
    if (s.type === 'slab' && q.mode === 'up') { q.mode = 'crack'; q.t = S.t; ev('crack', { team: g.i, on: i }); }
    if (s.rest && i > g.cp) { g.cp = i; ev('rest', { team: g.i, on: i, goal: !!s.goal }); }
    if (was) { m.score += 2; g.turn = m.st === 'stand' && !m.down ? p.n : g.turn; ev('saved', { who: p.kind, by: m.kind, team: g.i, hops: g.hops }); g.hops = 0; }
  }
  /** 발판보다 아래로 떨어짐: 그때부터 매달린 쪽(화살표는 짝에게) */
  function fall(g, p, how) { const m = mate(p); p.down = true; p.charge = 0; p.press = false; g.hops = 0; ev('fall', { who: p.kind, team: g.i, how }); if (g.turn === p.n) g.turn = m.n; }
  const bump = (g, p, dir) => { Object.assign(p, { st: 'air', vx: dir * 1.7, vh: 3.3, stun: D.URCHIN.STUN, safe: 1.2, slip: -1, charge: 0, press: false, t0: S.t }); ev('ouch', { who: p.kind, team: g.i, dir }); };

  function step(dt, inputs = {}) {
    if (S.over) return; S.t += dt;
    for (const g of S.teams) {
      const P = pair[g.i], done = g.done > 0;
      if (g.wash > 0) { g.wash -= dt; if (g.wash <= 0) { g.wash = 0; place(g, g.cp); ev('back', { team: g.i }); } } else if (P.every((p) => p.down && p.h < -0.25)) { g.wash = D.WASH; ev('wash', { team: g.i }); }
      // 발판
      for (const s of C.steps) { const q = g.st[s.i], load = P.some((p) => p.st === 'stand' && p.on === s.i);
        if (s.type === 'turtle') { if (q.mode === 'up') { const was = q.load; q.load = clamp(q.load + (load ? dt : -dt * 0.8), 0, 9); if (was < D.TURTLE.MAD && q.load >= D.TURTLE.MAD) ev('mad', { team: g.i, on: s.i }); if (q.load > D.TURTLE.DIVE) { q.mode = 'dive'; q.t = S.t; ev('dive', { team: g.i, on: s.i }); } } else if (q.mode === 'dive') { if (S.t - q.t > D.TURTLE.SINK) { q.mode = 'under'; q.t = S.t; } } else if (S.t - q.t > D.TURTLE.UNDER) { q.mode = 'up'; q.load = 0; q.t = S.t; ev('rise', { team: g.i, on: s.i }); } }
        else if (s.type === 'slab') { if (q.mode === 'crack' && S.t - q.t > D.SLAB.LIFE) { q.mode = 'gone'; q.t = S.t; ev('break', { team: g.i, on: s.i }); } else if (q.mode === 'gone' && S.t - q.t > D.SLAB.BACK) { q.mode = 'up'; q.t = S.t; ev('grow', { team: g.i, on: s.i }); } } }
      // 털실이 당기는 힘은 두 고양이가 같은 순간의 자리로 재서 같이 받음
      const [A, B] = P, cA = bend(g, A, B), cB = bend(g, B, A), F = [pull(A, B, cA || cB), pull(B, A, cB || cA)], tight = F[0].over > 0.18; if (tight && !g.tight) ev('taut', { team: g.i, over: F[0].over }); g.tight = tight ? true : F[0].over > 0 && g.tight; g.over = F[0].over;
      for (const p of P) {
        const q = inputs[p.kind] || {}, m = mate(p), f = F[p.n]; p.stun = Math.max(0, p.stun - dt); p.safe = Math.max(0, p.safe - dt);
        if (p.st === 'stand') {
          const s = C.steps[p.on], a = at(g, p.on); let drag = 0; if (!done && !p.safe && Math.abs(f.x) > D.GRIP) { drag = (Math.abs(f.x) - D.GRIP) * D.SLIDE * Math.sign(f.x); p.off += drag * dt; if (!p.drag) ev('drag', { who: p.kind, team: g.i, dir: Math.sign(f.x) }); } p.drag = drag;
          p.off += (s.v || 0) * dt; p.x = a.x + p.off; p.h = a.h; if (m.st === 'stand' && m.on === p.on && Math.abs(m.off - p.off) < D.GAP) { const lim = a.w / 2 - 0.1, k = p.off === m.off ? (p.n ? 1 : -1) : Math.sign(p.off - m.off); p.off = clamp(p.off + k * dt * 0.9, -lim, lim); }
          if (!a.ok || Math.abs(p.off) > a.w / 2 + 0.06) { Object.assign(p, { st: 'air', vx: (s.v || 0) * 1.4 + drag, vh: 0, slip: p.on, charge: 0, press: false, t0: S.t }); ev('drop', { who: p.kind, team: g.i, pulled: a.ok && !!drag }); continue; }
          if (s.urchin && !p.safe) { const u = urchin(s); if (Math.abs(p.x - u) < D.URCHIN.R + 0.15) { bump(g, p, p.x < u ? -1 : 1); continue; } }
          if (done || g.turn !== p.n || p.stun) { p.charge = 0; p.press = false; continue; }
          if (q.hold) { if (!p.press) { p.press = true; ev('charge', { who: p.kind, team: g.i }); } p.charge = Math.min(1, p.charge + dt / D.CHARGE); }
          if ((q.act && !q.hold) || (p.press && !q.hold)) { const v = launch(p.charge); Object.assign(p, { st: 'air', vx: v.vx, vh: v.vh, slip: -1, press: false, power: p.charge, t0: S.t }); p.charge = 0; p.jumps++; if (m.down) { g.hops++; const y = D.YANK[0] + D.YANK[1] * p.power, d = Math.hypot(p.x - m.x, p.h - m.h) || 1; m.vx += (p.x - m.x) / d * y * 0.8; m.vh = Math.max(m.vh, 0) + (p.h - m.h) / d * y; } else g.turn = m.n; ev('jump', { who: p.kind, team: g.i, k: p.power, lift: m.down }); }
        } else {
          const old = p.h; if (g.wash > 0) { f.x = f.h = 0; } if (fly(g, p, f, p.down ? D.ROPE.LIFT : m.down ? D.ROPE.JUMP : 1, dt)) ev('thud', { who: p.kind, team: g.i }); p.h = Math.max(p.h, -2.2);
          const end = C.steps[C.goal], lim = end.x + end.w / 2 - 0.35; if (p.x > lim) { p.x = lim; p.vx = 0; }
          if (p.wet ? p.h > 0.02 : p.h < -0.12) { p.wet = !p.wet; ev(p.wet ? 'splash' : 'out', { who: p.kind, team: g.i, v: Math.abs(p.vh) }); if (p.wet && !p.down) fall(g, p, 'water'); }
          if (p.vh < 0 && !g.wash) { const i = touch(g, p.x, p.h, old, S.t); if (i >= 0 && i !== p.slip) { const s = C.steps[i]; if (s.urchin && !p.safe && Math.abs(p.x - urchin(s)) < D.URCHIN.R + 0.15) { p.h = at(g, i).h + 0.02; bump(g, p, p.x < urchin(s) ? -1 : 1); } else land(g, p, i); continue; } }
        }
      }
      if (!done && P.every((p) => p.st === 'stand' && p.on === C.goal)) { g.done = S.t; if (S.first == null) S.first = g.i; ev('finish', { team: g.i }); if (!S.endAt) S.endAt = S.t + D.FIN; }
    }
    if ((S.endAt && S.t >= S.endAt) || S.t >= S.dur) { S.over = true; ev('end'); }
  }
  const prog = (g) => (g.done ? 1 + 1 / g.done : clamp01((Math.min(...pair[g.i].map((p) => p.x)) * 0.5 + Math.max(...pair[g.i].map((p) => p.x)) * 0.5) / (C.steps[C.goal].x - 1)) * 0.999);
  function result() { const a = prog(S.teams[0]), b = prog(S.teams[1]), w = S.first ?? (a === b ? seed & 1 : a > b ? 0 : 1), P = (k) => { const p = S.players.find((q) => q.kind === k); return p.score + p.jumps * 0.1; }, win = [...T[w]].sort((x, y) => P(y) - P(x)); return { winnerTeam: w, win, lose: [...T[1 - w]], mvp: win[0] }; }
  return { S, C, step, at, bend, urchin, predict, prog, mate, pair, result, rank: () => { const r = result(); return [...r.win, ...r.lose]; } };
}

// ───────── 컴퓨터 고양이 ─────────
export const YARN_BOT = { THINK: [0.18, 0.62], MISS: 0.10, SLIP: 0.26, BIG: 0.42 };
export function yarnBot(G, kind, m) {
  const { S, C } = G, p = S.players.find((q) => q.kind === kind), g = S.teams[p.team], B = YARN_BOT, q = { act: false, hold: false }; m.r ??= rng((p.i + 3) * 5077 + S.seed * 613); const R = m.r, o = G.mate(p);
  if (p.st !== 'stand' || g.turn !== p.n || p.stun || g.done || g.wash) { m.go = null; m.till = null; m.t1 = null; return q; }
  const hurry = ['belt', 'slab'].includes(C.steps[p.on].type) || o.down; if (m.go == null) m.go = S.t + R.range(...B.THINK) * (hurry ? 0.45 : 1); if (S.t < m.go) return q;
  if (m.till == null) {
    let best = null, bs = -1e9; const long = S.t - m.go > (hurry ? 0.25 : 1.2);
    for (let c = 0; c <= 1.001; c += 0.05) {
      const f = G.predict(p, c, c * YARN.CHARGE), s = C.steps[f.on]; if (f.on < 0) continue; const a = G.at(g, f.on, S.t + f.t), edge = a.w / 2 - Math.abs(f.x - a.x), st = g.st[f.on]; let v = Math.min(edge, 0.4) * 2.2 + (f.x - p.x) * 0.55;
      if (o.down) { const om = f.mate; v += clamp(om.h + 1.2, 0, 2.2) * 1.6; v -= Math.max(0, 0.32 - edge) * 3; } else { const far = Math.hypot(f.x - o.x, f.h - o.h) - YARN.ROPE.L - 0.45; if (far > 0) v -= far * 2.2; } if (s.urchin && Math.abs(f.x - G.urchin(s, S.t + f.t)) < 0.62) v -= 2.5; if (s.type === 'turtle') v -= Math.max(0, st.load + (o.on === f.on ? f.t : 0) - (o.down ? 1.8 : 1.2)) * 1.5; if (s.type === 'slab' && st.mode === 'crack') v -= S.t + f.t - st.t > YARN.SLAB.LIFE - 0.5 ? 4 : 0.8; if (o.on === f.on && s.type !== 'land' && o.st === 'stand') v -= 0.35;
      if (v > bs) { bs = v; best = c; }
    }
    if (best == null || (bs < 0 && !long)) { m.go = S.t + 0.12; if (!m.t1) m.t1 = S.t; if (best == null && S.t - m.t1 < 2.5) return q; best ??= 1; }
    const e = (R() < B.SLIP ? B.BIG : B.MISS) * (R() + R() - 1) * 1.6; m.till = S.t + clamp(best + e, 0, 1) * YARN.CHARGE; m.tap = m.till <= S.t + 1 / 60;
  }
  if (S.t < m.till) q.hold = true; else { q.act = true; m.till = null; m.go = null; } return q;
}
