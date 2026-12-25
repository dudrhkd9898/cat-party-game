// 털실 한 줄 등반 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/yarn_rules_test.mjs [판 수]   (SET='{"ROPE":3}' BOT='{"SLIP":0.3}')
import { createYarn, yarnBot, YARN, YARN_BOT } from '../../src/game/yarn-rules.js';
Object.assign(YARN, JSON.parse(process.env.SET || '{}')); Object.assign(YARN_BOT, JSON.parse(process.env.BOT || '{}')); const N = +(process.argv[2] || 200), KINDS = ['a', 'b', 'c', 'd'], tot = {}, first = [], gap = [], drop = {}; let errs = 0, w0 = 0, late = 0;
for (let n = 0; n < N; n++) {
  const G = createYarn(KINDS, { seed: 500 + n }), S = G.S, mem = Object.fromEntries(KINDS.map((k) => [k, {}])); let i = 0;
  while (!S.over) { const q = {}; for (const k of KINDS) q[k] = yarnBot(G, k, mem[k]); G.step(1 / 60, q); i++; for (const e of S.events) { tot[e.type] = (tot[e.type] || 0) + 1; if (e.type === 'splash') { const p = S.players.find((x) => x.kind === e.who), s = G.C.steps.find((x) => p.x < x.x + x.w / 2) || G.C.steps.at(-1); drop[s.type] = (drop[s.type] || 0) + 1; } } S.events.length = 0;
    for (const p of S.players) if (![p.x, p.h, p.off].every(Number.isFinite) || p.h < -2.3 || p.x < -1 || p.x > G.C.len + 1) { console.log('✗', n, JSON.stringify(p)); process.exit(1); }
    for (const g of S.teams) { const [a, b] = G.pair[g.i]; if (a.down && b.down && !g.wash && Math.max(a.h, b.h) < -0.6) errs++; } if (i > 60 * 200) { errs++; break; } }
  if (S.first == null) late++; else first.push(S.teams[S.first].done); const r = G.result(); if (new Set([...r.win, ...r.lose]).size !== 4) errs++; w0 += r.winnerTeam === 0; gap.push(Math.abs(Math.min(1, G.prog(S.teams[0])) - Math.min(1, G.prog(S.teams[1]))));
}
const med = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)] ?? 0;
console.log(`판 ${N} · 오류 ${errs} · 못 끝낸 판 ${late} · 먼저 도착 ${med(first).toFixed(0)}초 (${med(first, 0.1).toFixed(0)}~${med(first, 0.9).toFixed(0)}) · 그때 차이 ${(med(gap) * 100).toFixed(0)}% · 첫 팀 승 ${(w0 / N * 100).toFixed(0)}%`);
console.log(Object.entries(tot).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(' · ')); console.log('빠진 곳', drop);
