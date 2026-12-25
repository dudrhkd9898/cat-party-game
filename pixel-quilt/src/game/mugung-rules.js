// 개인전 미니게임 "생선가게 무궁화꽃" 규칙 (화면과 따로) — 첫 판 2026-12-25 (기획서 9장의 '다시 점검한 결정')
// 좌표: x = 부두를 따라 간 거리 m(0 출발 ~ LEN 생선가게), lane = 줄 번호(0 앞 ~ 3 뒤), ly = 지금 서 있는 줄 자리(옮기는 중이면 소수).
// - 휴대폰을 흔들면 달리고(세게 흔들수록 빠름) 멈추면 섬. 버튼은 위 줄·아래 줄·냥!
// - 주인 고양이가 칼질하는 동안 움직임. 칼질이 멈추고 TURN 초 동안 돌아봄 → 다 돌아본 순간부터 움직이는 고양이는 걸림. 가끔 움찔하는 가짜.
// - 걸리면 주인이 물건을 집어던짐 → 맞고 조금 밀려나며 쓰러짐 → 일어남.
// - 냥!도 움직임: 치는 동안 0.35초. 맞은 고양이는 비틀거리며 0.95초까지(누른 때부터) 움직인 것으로 침. 헛치면 1초 휘청.
// - 빈 생선 상자: 닿으면 뒤집어씀. 주인이 볼 때 움직여도 한 번은 상자만 날아감. 냥!으로 벗길 수 있음.
// - 젖은 판자: 빠르지만 멈출 때 더 미끄러짐. 삐걱 판자: 밟으면 주인이 더 빨리 돌아봄.
// - 레이저 점: 가게 쪽에서 한 줄을 따라 기어 내려옴. 닿은 고양이는 잠깐 점을 쫓느라 조작이 안 먹음(움직이는 것으로 침).
// - 30초쯤 어선이 들어와 주인이 3초 동안 배 쪽을 봄. 상자 자리가 바뀜.
// - 셋이 도착하거나 시간이 다 되면 끝. 등수 = 도착 순서, 그다음 더 간 순서.
import { rng, clamp, clamp01, hyp } from './mini-util.js';

export const MUG = {
  DUR: 60, LEN: 8.6, LANES: 4, GAP: 0.66, BODY: 0.46,
  V: 0.45, GO: 2.6, STOP: 3.6, LANE_V: 4.2, WET_V: 1.35, STOP_WET: 1.2,
  CHOP: [1.4, 3.8], BEAT: [0.19, 0.4], TURN: 0.8, LOOK: [1.1, 1.9], BACK: 0.35, TWITCH: 0.38,
  THROW: 0.4, DOWN: 1.1, RISE: 0.8, OFF: 0.75, PASS: 0.7,
  HIT_AT: 0.15, HIT: 0.35, STAGGER: 0.8, MISS: 1.0, CD: 1.2, REACH: 0.62,
  BOXES: 3, SQUEAKS: 2, WETS: 3, WET_L: 1.5, BOAT_T: 28, AWAY: 3,
  LASER_GAP: [8, 11], LASER_V: 0.7, CHASE: [1.2, 1.9],
};
const M = MUG, STILL = ['run', 'done', 'down', 'shock', 'rise'];

export function createMugung(kinds, { seed = 1, dur = M.DUR } = {}) {
  const rand = rng(seed), S = { t: 0, dur, over: false, events: [], players: [], owner: { mode: 'chop', t0: 0, end: 0, next: 0, beat: 0.3, n: 0, twitch: 0, twT: -9 }, boxes: [], wets: [], squeaks: [], laser: null, thrown: [], boat: 0, arrived: 0 }, O = S.owner;
  const ev = (type, o = {}) => S.events.push({ type, ...o }), lanes = rand.mix([0, 1, 2, 3]); let laserAt = rand.range(7, 9);
  kinds.forEach((kind, i) => S.players.push({ kind, i, x: 0, lane: lanes[i], ly: lanes[i], v: 0, st: 'run', t0: 0, until: 0, cd: 0, deaf: 0, pass: 0, box: false, score: 0, rank: 0, caught: 0, moving: false }));
  // 놓는 것들: 서로 겹치지 않게
  const used = [], spot = (x0, x1, gap, tag) => { for (let n = 0; n < 200; n++) { const x = rand.range(x0, x1), lane = Math.floor(rand() * M.LANES); if (used.every((u) => u.lane !== lane || Math.abs(u.x - x) > (u.gap + gap) / 2)) { const o = { x, lane, gap, tag }; used.push(o); return o; } } return null; };
  for (let i = 0; i < M.WETS; i++) { const q = spot(1.6 + i * 2.2, 2.7 + i * 2.2, M.WET_L + 0.4, 'wet'); if (q) S.wets.push({ x0: q.x - M.WET_L / 2, x1: q.x + M.WET_L / 2, lane: q.lane }); }
  for (let i = 0; i < M.SQUEAKS; i++) { const q = spot(1.9 + i * 3, 4.3 + i * 3, 0.6, 'squeak'); if (q) S.squeaks.push({ x: q.x, lane: q.lane, t: -9 }); }
  const putBoxes = (x0, x1) => { for (let i = used.length - 1; i >= 0; i--) if (used[i].tag === 'box') used.splice(i, 1); S.boxes = []; for (let i = 0; i < M.BOXES; i++) { const q = spot(x0 + (x1 - x0) * i / M.BOXES, x0 + (x1 - x0) * (i + 1) / M.BOXES, 0.6, 'box'); if (q) S.boxes.push({ x: q.x, lane: q.lane, t: S.t }); } };
  putBoxes(1.4, M.LEN - 1.5);

  function chop() {
    const t = S.t; if (!S.boat && t >= M.BOAT_T) { S.boat = t; O.mode = 'away'; O.t0 = t; ev('boat'); const lead = Math.max(...S.players.filter((p) => !p.rank).map((p) => p.x), 1); putBoxes(1.2, Math.max(5, Math.min(M.LEN - 1.4, lead + 2.5))); return; }
    const D = rand.range(...M.CHOP); Object.assign(O, { mode: 'chop', t0: t, end: t + D, beat: rand.range(...M.BEAT), next: t + 0.12, n: 0, twitch: D > 2 && rand() < 0.42 ? t + rand.range(0.7, D - 0.7) : 0 });
  }
  chop(); O.end = Math.max(O.end, 2.4);
  const inWet = (p) => S.wets.some((w) => w.lane === Math.round(p.ly) && p.x > w.x0 && p.x < w.x1);
  const free = (p, lane, x = p.x) => S.players.every((q) => q === p || q.st === 'done' || Math.abs(q.ly - lane) > 0.6 || Math.abs(q.x - x) > M.BODY - 0.04);
  function boxOff(p, by) { p.box = false; ev('boxOff', { who: p.kind, by, x: p.x, lane: p.ly }); }
  function catchCat(p) {
    if (p.box) { boxOff(p, null); p.pass = S.t + M.PASS; return; }
    p.st = 'shock'; p.t0 = S.t; p.v = 0; p.caught++; const wait = S.thrown.length * 0.14; p.until = S.t + wait + M.THROW; S.thrown.push({ who: p.kind, t0: S.t + wait, t1: p.until, kind: Math.floor(rand() * 3) }); ev('caught', { who: p.kind, x: p.x, lane: p.ly });
  }

  function step(dt, inputs = {}) {
    if (S.over) return; S.t += dt; const t = S.t;
    // 주인
    if (O.mode === 'chop') { if (O.twitch && t >= O.twitch) { O.twitch = 0; O.twT = t; O.next = Math.max(O.next, t + M.TWITCH + 0.06); ev('twitch'); } if (t >= O.end) { O.mode = 'turn'; O.t0 = t; ev('turn'); } else if (t >= O.next) { O.next = t + O.beat; O.n++; ev('chop', { n: O.n }); } }
    else if (O.mode === 'turn') { if (t - O.t0 >= M.TURN) { O.mode = 'look'; O.t0 = t; O.end = t + rand.range(...M.LOOK); ev('look'); } }
    else if (O.mode === 'look') { if (t >= O.end && !S.thrown.length) { O.mode = 'back'; O.t0 = t; ev('back'); } }
    else if (O.mode === 'back') { if (t - O.t0 >= M.BACK) chop(); } else if (t - O.t0 >= M.AWAY) chop();
    // 레이저 점
    const Z = S.laser; if (!Z && t >= laserAt) { const live = S.players.filter((p) => !p.rank); if (live.length) { const p = rand() < 0.6 ? [...live].sort((a, b) => b.x - a.x)[0] : rand.pick(live), x = Math.min(M.LEN - 0.4, Math.max(p.x + 3.2, 4)); S.laser = { x, lane: p.lane, born: t }; ev('laser', { x, lane: p.lane }); } laserAt = t + rand.range(...M.LASER_GAP); }
    else if (Z) { if (t - Z.born > 0.6) Z.x -= M.LASER_V * dt; const q = S.players.find((p) => p.st === 'run' && Math.abs(p.ly - Z.lane) < 0.4 && Math.abs(p.x + 0.12 - Z.x) < 0.24); if (q) { q.st = 'chase'; q.t0 = t; q.until = t + rand.range(...M.CHASE); q.v = 0; q.cx = q.x; ev('chase', { who: q.kind }); S.laser = null; } else if (Z.x < 0.2) { S.laser = null; } }
    // 고양이
    for (const p of S.players) {
      const q = inputs[p.kind] || {}; if (p.st === 'done') continue;
      if (p.st === 'shock') { if (t >= p.until) { const back = S.players.filter((o) => o !== p && o.st !== 'done' && Math.abs(o.ly - p.ly) < 0.6 && o.x < p.x).reduce((a, o) => Math.max(a, o.x + M.BODY), 0); p.st = 'down'; p.t0 = t; p.until = t + M.DOWN; p.x0 = p.x; p.x1 = Math.max(back, p.x - M.OFF); p.x1 = Math.min(p.x1, p.x); S.thrown = S.thrown.filter((o) => o.who !== p.kind); ev('hit', { who: p.kind, x: p.x, lane: p.ly }); } continue; }
      if (p.st === 'down') { const u = clamp01((t - p.t0) / 0.5); p.x = p.x0 + (p.x1 - p.x0) * (1 - (1 - u) ** 2); if (t >= p.until) { p.st = 'rise'; p.t0 = t; p.until = t + M.RISE; } continue; }
      if (p.st === 'rise') { if (t >= p.until) p.st = 'run'; continue; }
      if (p.st === 'chase') { const u = t - p.t0, y = p.cx + 0.2 * Math.sin(u * 7); p.x = clamp(y, 0, M.LEN - 0.05); if (t >= p.until) { p.st = 'run'; p.deaf = t + 0.1; } continue; }
      if (p.st === 'stagger') { p.v = Math.max(0, p.v - 2 * dt); p.x = Math.max(0, p.x - 0.16 * dt); if (t >= p.until) p.st = 'run'; continue; }
      if (p.st === 'miss') { if (t >= p.until) p.st = 'run'; continue; }
      if (p.st === 'punch') {
        const u = t - p.t0; if (!p.swung && u >= M.HIT_AT) { p.swung = true; let best = null; for (const o of S.players) { if (o === p || !['run', 'chase', 'miss', 'punch'].includes(o.st)) continue; const dx = o.x - p.x, dl = Math.abs(o.ly - p.ly); if (Math.abs(dx) > M.REACH || dl > 1.3 || (dl < 0.6 && dx < 0)) continue; const c = hyp(dx - 0.1, dl * 0.5); if (!best || c < best.c) best = { o, c }; } if (best) { const o = best.o; p.good = true; if (o.box) boxOff(o, p.kind); else { o.st = 'stagger'; o.t0 = t; o.until = t + M.STAGGER; o.v = 0; } ev('slap', { who: p.kind, to: o.kind, x: o.x, lane: o.ly }); } }
        if (u >= M.HIT) { if (p.good) p.st = 'run'; else { p.st = 'miss'; p.until = p.t0 + M.MISS; ev('miss', { who: p.kind }); } } continue;
      }
      // 달리기와 줄 옮기기
      if (q.act && t >= p.cd) { Object.assign(p, { st: 'punch', t0: t, v: 0, swung: false, good: false, cd: t + M.CD, deaf: t + M.HIT + 0.2 }); ev('punch', { who: p.kind }); continue; }
      const L = (q.up ? 1 : 0) - (q.down ? 1 : 0); if (L && Math.abs(p.ly - p.lane) < 0.3) { const to = p.lane + L; if (to >= 0 && to < M.LANES && free(p, to)) { p.lane = to; ev('lane', { who: p.kind }); } }
      p.ly += clamp(p.lane - p.ly, -M.LANE_V * dt, M.LANE_V * dt); const wet = inWet(p), r = t < p.deaf ? 0 : clamp01(q.run || 0), want = r > 0.05 ? M.V * (wet ? M.WET_V : 1) * (0.4 + 0.6 * r) : 0; p.wet = wet; p.v += clamp(want - p.v, -(wet ? M.STOP_WET : M.STOP) * dt, M.GO * dt); let x = p.x + p.v * dt; for (const o of S.players) if (o !== p && o.st !== 'done' && Math.abs(o.ly - p.ly) < 0.6 && o.x > p.x && x > o.x - M.BODY) { x = Math.max(p.x, o.x - M.BODY); p.v = Math.min(p.v, 0.05); } p.x = x;
      for (const z of S.squeaks) if (z.lane === Math.round(p.ly) && Math.abs(z.x - p.x) < 0.2 && t - z.t > 3) { z.t = t; ev('squeak', { who: p.kind, x: z.x, lane: z.lane }); if (O.mode === 'chop') { O.end = Math.min(O.end, t + rand.range(0.35, 0.75)); O.twitch = 0; } }
      if (!p.box) { const i = S.boxes.findIndex((b) => b.lane === Math.round(p.ly) && Math.abs(b.x - p.x) < 0.28); if (i >= 0) { const b = S.boxes.splice(i, 1)[0]; p.box = true; ev('box', { who: p.kind, x: b.x, lane: b.lane }); } }
      if (p.x >= M.LEN) { p.st = 'done'; p.x = M.LEN; p.v = 0; p.rank = ++S.arrived; p.box = false; ev('goal', { who: p.kind, n: p.rank }); }
    }
    for (const p of S.players) { p.moving = !STILL.includes(p.st) || (p.st === 'run' && (p.v > 0.07 || Math.abs(p.ly - p.lane) > 0.05)); p.score = p.rank ? M.LEN : p.x; if (O.mode === 'look' && p.moving && t > p.pass) catchCat(p); }
    if (S.arrived >= Math.min(3, S.players.length - 1) || t >= S.dur) { S.over = true; ev('end'); }
  }
  const rank = () => [...S.players].sort((a, b) => (a.rank || 9) - (b.rank || 9) || b.x - a.x || a.i - b.i).map((p) => p.kind);
  return { S, step, rank, inWet, free };
}

// ───────── 컴퓨터 고양이 ─────────
export const MUG_BOT = { REACT: [0.28, 0.68], RUN: [0.72, 1], FOOL: 0.5, SLAP: 0.32, SPITE: 0.16, SLIP: 0.07 };
export function mugungBot(G, kind, m) {
  const { S } = G, O = S.owner, p = S.players.find((q) => q.kind === kind), t = S.t, B = MUG_BOT, q = { run: 0, up: false, down: false, act: false }; if (p.st !== 'run') return q;
  m.r ??= rng((p.i + 1) * 7919 + Math.round(O.end * 1e4)); const R = m.r; m.fast ??= R.range(...B.RUN);
  if (O.mode === 'turn' && m.seen !== O.t0) { m.seen = O.t0; m.stop = O.t0 + R.range(...B.REACT) + (R() < B.SLIP ? 0.3 : 0) - (p.wet ? 0.08 : 0); m.spite = R() < B.SPITE ? O.t0 + R.range(0.05, 0.38) : 0; }
  if (O.twT > (m.tw || -9)) { m.tw = O.twT; m.fooled = R() < B.FOOL ? O.twT + R.range(...B.REACT) : 0; }
  const danger = (O.mode === 'turn' && t >= m.stop) || O.mode === 'look' || (m.fooled && t > m.fooled && t < m.fooled + 0.35); if (O.mode === 'back' && m.go !== O.t0) { m.go = O.t0; m.start = t + R.range(0.05, 0.3); }
  if (m.spite && t >= m.spite && t < m.spite + 0.1 && S.players.some((o) => o !== p && o.st === 'run' && Math.abs(o.x - p.x) < M.REACH - 0.08 && Math.abs(o.ly - p.ly) < 1.2)) { q.act = true; m.spite = 0; return q; }
  if (danger || t < (m.start || 0)) return q;
  q.run = m.fast * (O.mode === 'chop' && t - O.t0 > 2.6 ? 0.8 : 1);
  // 줄 옮기기: 상자 줍기, 앞이 막힘, 레이저 피하기
  if (t >= (m.lane || 0) && O.mode !== 'turn') {
    m.lane = t + R.range(0.35, 0.8); const Z = S.laser, cost = (l) => { let c = Math.abs(l - p.lane) * 0.5; if (!G.free(p, l) && l !== p.lane) c += 9; if (Z && Z.lane === l && Z.x > p.x - 0.2 && Z.x - p.x < 2.2) c += 3; for (const o of S.players) if (o !== p && o.st !== 'done' && Math.round(o.ly) === l && o.x > p.x && o.x - p.x < 1) c += 1.2; for (const z of S.squeaks) if (z.lane === l && z.x > p.x && z.x - p.x < 0.9) c += 0.8; if (!p.box) for (const b of S.boxes) if (b.lane === l && b.x > p.x - 0.1 && b.x - p.x < 1.8) c -= 1.6; return c; };
    const best = [p.lane - 1, p.lane, p.lane + 1].filter((l) => l >= 0 && l < M.LANES).sort((a, b) => cost(a) - cost(b))[0]; if (best > p.lane) q.up = true; else if (best < p.lane) q.down = true;
  }
  if (t >= (m.hit ??= t + R.range(2, 6)) && t >= p.cd && O.mode === 'chop' && t - O.t0 > 0.5) { const near = S.players.some((o) => o !== p && o.st === 'run' && Math.abs(o.x - p.x) < M.REACH - 0.1 && Math.abs(o.ly - p.ly) < 1.2 && (Math.abs(o.ly - p.ly) > 0.6 || o.x > p.x)); if (near && R() < B.SLAP) q.act = true; m.hit = t + R.range(1.2, 3); }
  return q;
}
