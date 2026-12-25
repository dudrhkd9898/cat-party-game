// 냥봉섬 장애물 코스 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/course_rules_test.mjs [판 수]   (SET='{"V":1.4}' BOT='{…}' LOG=1)
import { createCourse, courseBot, RUN, COURSE_BOT } from '../../src/game/course-rules.js';
Object.assign(RUN, JSON.parse(process.env.SET || '{}')); Object.assign(COURSE_BOT, JSON.parse(process.env.BOT || '{}'));
const N = +(process.argv[2] || 200), KINDS = ['a', 'b', 'c', 'd']; let errs = 0; const tot = {}, first = [], fin = [], end = [], zt = [[], [], [], []], fz = [0, 0, 0, 0], sz = [0, 0, 0, 0], lead = []; let changed = 0, nogoal = 0;
for (let g = 0; g < N; g++) {
  const G = createCourse(KINDS, { seed: 700 + g }), mem = Object.fromEntries(KINDS.map((k) => [k, {}])), seen = [0, 0, 0, 0]; let half = null, sw = 0, was = null; if (!g) console.log('코스 길이', G.S.C.goal.toFixed(1), 'm · 구간', G.S.C.zones.map((z) => `${z.name} ${z.y0.toFixed(1)}~${z.y1.toFixed(1)}`).join(', '));
  while (!G.S.over) {
    const q = {}; for (const k of KINDS) q[k] = courseBot(G, k, mem[k]); G.step(1 / 60, q); const S = G.S;
    for (const e of S.events) { tot[e.type] = (tot[e.type] || 0) + 1; if (e.type === 'splash' || e.type === 'swept') { const z = S.C.zones.findIndex((v) => e.y < v.y1 + 0.3); if (z >= 0) (e.type === 'splash' ? fz : sz)[z]++; } if (e.type === 'goal' && e.n === 1) first.push(S.t); } S.events.length = 0;
    S.C.zones.forEach((z, i) => { if (!seen[i] && S.players.some((p) => p.st === 'run' && p.on != null && p.y > z.y1)) { seen[i] = 1; zt[i].push(S.t); } }); const L = G.rank()[0]; if (L !== was) { was = L; sw++; } if (half == null && S.t > 30) half = L;
    for (const p of S.players) if (![p.x, p.y, p.z, p.vx, p.vy].every(Number.isFinite)) { errs++; console.log('✗', g, p); process.exit(1); } if (S.t > RUN.DUR + 1) { errs++; break; }
  }
  if (!G.S.done) nogoal++; fin.push(G.S.done); end.push(G.S.t); lead.push(sw); if (half !== G.rank()[0]) changed++;
}
const med = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)] ?? 0, f = (v) => v.toFixed(0);
console.log(`판 ${N} · 오류 ${errs} · 아무도 못 닿은 판 ${nogoal} · 1등 도착 ${f(med(first, 0.1))}/${f(med(first))}/${f(med(first, 0.9))}초 · 판 길이 ${f(med(end))}초 · 도착한 고양이 ${(fin.reduce((a, b) => a + b, 0) / N).toFixed(1)}`);
console.log('맨 앞이 구간을 넘은 때(초):', zt.map((a) => f(med(a))).join(' → '), `· 앞이 바뀐 횟수 ${med(lead)} · 30초의 1등이 바뀐 판 ${f(changed / N * 100)}%`);
console.log('한 판에 빠진 수(구간마다):', fz.map((v) => (v / N).toFixed(1)).join(' '), '· 화면 밖으로 밀려난 수:', sz.map((v) => (v / N).toFixed(1)).join(' '));
console.log('판마다:', Object.entries(tot).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(' · '));
