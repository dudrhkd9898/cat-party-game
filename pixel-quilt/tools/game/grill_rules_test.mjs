// 생선 꼬치 굽기 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/grill_rules_test.mjs [판 수]   (SET='{"COOK":0.5}')
import { createGrill, grillBot, GRILL } from '../../src/game/grill-rules.js';
Object.assign(GRILL, JSON.parse(process.env.SET || '{}')); const N = +(process.argv[2] || 200), KINDS = ['a', 'b', 'c', 'd'], tot = {}, sc = [], gap = [], len = [], q3 = [], cook = [], fire = []; let errs = 0, w0 = 0;
for (let g = 0; g < N; g++) {
  const G = createGrill(KINDS, { seed: 300 + g }), S = G.S, mem = Object.fromEntries(KINDS.map((k) => [k, {}])); let n = 0;
  while (!S.over) { const q = {}; for (const k of KINDS) q[k] = grillBot(G, k, mem[k]); const before = S.teams.map((x) => x.fish?.t0); G.step(1 / 60, q); n++; for (const e of S.events) { tot[e.type] = (tot[e.type] || 0) + 1; if (e.type === 'take') { cook.push(S.t - before[e.team]); q3.push(e.q); } } S.events.length = 0; if (n % 30 === 0) fire.push(S.teams[0].fire); if (!S.teams.every((x) => Number.isFinite(x.fire) && Number.isFinite(x.score) && x.score >= 0 && (!x.fish || x.fish.c.every(Number.isFinite)))) { console.log('✗', g, JSON.stringify(S.teams)); process.exit(1); } if (n > 60 * 90) { errs++; break; } }
  const r = G.result(); if (new Set([...r.win, ...r.lose]).size !== 4) errs++; for (const x of S.teams) if (x.score !== x.hung.reduce((a, h) => a + h.pts, 0)) errs++; if (!S.players.every((p) => p.role === (['a', 'c'].includes(p.kind) ? 'turn' : 'blow'))) errs++; w0 += r.winnerTeam === 0; sc.push(...r.score); gap.push(Math.abs(r.score[0] - r.score[1])); len.push(n / 60);
}
const med = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)] ?? 0, f = (x) => x.toFixed(1);
console.log(`판 ${N} · 오류 ${errs} · ${f(med(len))}초 · 팀 점수 ${med(sc)} (${med(sc, 0.1)}~${med(sc, 0.9)}) · 차이 ${med(gap)} · 첫 팀 승 ${(w0 / N * 100).toFixed(0)}% · 한 마리 ${f(med(cook))}초 (${f(med(cook, 0.1))}~${f(med(cook, 0.9))}) · 3점 ${(q3.filter((x) => x === 3).length / q3.length * 100).toFixed(0)}% 0점 ${(q3.filter((x) => !x).length / q3.length * 100).toFixed(0)}% · 불 ${f(med(fire, 0.1))}~${f(med(fire, 0.9))}`);
console.log(Object.entries(tot).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(' · '));
