// 방울 훔치기 규칙 자동 시험: node tools/game/bell_rules_test.mjs [판 수]. SET='{"G_MAX":1.8}' 로 값 바꿔 보기, TRAIT='{"greed":6}' = 첫째 고양이만 그 성격
import { createBell, bellBot, BELL, WALLS, POSTS } from '../../src/game/bell-rules.js';
Object.assign(BELL, JSON.parse(process.env.SET || '{}')); const TR = process.env.TRAIT && JSON.parse(process.env.TRAIT);
const N = +(process.argv[2] || 200), K = ['cheese', 'mack', 'berry', 'tux']; let errs = 0, ms = 0, steps = 0, stuck = 0, lead = 0, flip = 0; const ev = {}, win = {}, seat = [0, 0, 0, 0], sc = [], top = [], gap = [], mode = {}, carry = [], first = [], seatSc = [0, 0, 0, 0], big = {}, dropped = [];
for (let n = 0; n < N; n++) {
  const G = createBell(K, { seed: 100 + n }), M = Object.fromEntries(K.map((k) => [k, {}])), S = G.S, last = {}; let ld = null, half = null;
  if (S.traps.length !== 18) errs++;
  while (!S.over) {
    const q = {}; const t0 = performance.now(); for (const k of K) { q[k] = bellBot(G, k, M[k]); if (TR && k === 'cheese') Object.assign(M[k].trait, TR); } G.step(1 / 60, q); ms += performance.now() - t0; steps++;
    for (const e of S.events) { ev[e.type] = (ev[e.type] || 0) + 1; if (e.type === 'catch') { dropped.push(e.n); if (e.n >= 4) big.c = (big.c || 0) + 1; } } S.events.length = 0; mode[S.ghost.mode] = (mode[S.ghost.mode] || 0) + 1;
    for (const o of [...S.players, S.ghost]) { if (![o.x, o.y, o.vx, o.vy].every(Number.isFinite) || Math.abs(o.x) > 5 || Math.abs(o.y) > 2.8 || WALLS.some(([a, b, c, d]) => o.x > a + .01 && o.x < c - .01 && o.y > b + .01 && o.y < d - .01)) { errs++; if (errs < 5) console.log('✗', n, S.t, o.kind || 'ghost', o.x, o.y); } }
    for (const p of S.players) { const l = last[p.kind] ??= { x: p.x, y: p.y, t: S.t }; if (Math.hypot(p.x - l.x, p.y - l.y) > 0.3 || p.net || p.stun > 0) { l.x = p.x; l.y = p.y; l.t = S.t; } else if (S.t - l.t > 6) { stuck++; if (stuck < 4) console.log('막힘', n, S.t.toFixed(1), p.kind, p.x.toFixed(2), p.y.toFixed(2), JSON.stringify(M[p.kind].goal), !!M[p.kind].flee); l.t = S.t; } }
    if (steps % 60 === 0) { const r = G.rank()[0]; if (S.players.find((p) => p.kind === r).score && r !== ld) { if (ld) lead++; ld = r; } } if (half === null && S.t > 37) half = G.rank()[0];
  }
  const r = G.rank(); win[r[0]] = (win[r[0]] || 0) + 1; if (r[0] !== half) flip++; const P = S.players.slice().sort((a, b) => b.score - a.score); seat[S.players.find((p) => p.kind === r[0]).home]++; S.players.forEach((p) => { seatSc[p.home] += p.score; }); top.push(P[0].score); gap.push(P[0].score - P[3].score); sc.push(...P.map((p) => p.score)); if (TR) first.push(S.players[0].score);
}
const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), pc = (v) => Math.round(v * 100) + '%';
console.log(`판 ${N} · 오류 ${errs} · 막힘 ${stuck} · 한 걸음 ${(ms / steps).toFixed(3)}ms`);
console.log(`점수 평균 ${avg(sc)} · 1등 ${avg(top)} · 1등과 꼴찌 차 ${avg(gap)} · 1등 바뀜 ${(lead / N).toFixed(1)}번 · 중간 1등이 끝에 못 이김 ${pc(flip / N)}${TR ? ' · 시험 성격 점수 ' + avg(first) + ' 이김 ' + pc((win.cheese || 0) / N) : ''}`);
console.log('자리마다 이김', seat.map((v) => pc(v / N)).join(' '), '· 자리마다 점수', seatSc.map((v) => (v / N).toFixed(1)).join(' '));
console.log('귀신:', Object.entries(mode).map(([k, v]) => `${k} ${pc(v / steps)}`).join(' · '), `· 잡을 때 쏟은 방울 ${avg(dropped)} · 네 개 넘게 ${((big.c || 0) / N).toFixed(1)}`);
console.log('판마다:', Object.entries(ev).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(' · '));
