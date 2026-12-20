// 물고기 선별 기계 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/fish_rules_test.mjs [판 수]
import { createFish, fishBot, FISH, makeLayout } from '../../src/game/fish-rules.js';
const GAMES = +(process.argv[2] || 300), KINDS = ['cheese', 'mack', 'berry', 'tux'];
let errs = 0; const scores = [], stages = [], ev = {}, catchT = [], diff = [];
// 칸막이가 늘 이어져 있는지(떨어지는 칸 → 생선 구멍 칸)
for (let s = 0; s < 2000; s++) { const L = makeLayout(s, s % 6); for (const g of L.golds) if (!L.bfs(L.drop).has(g.join())) { errs++; console.log('✗ 막힌 칸막이', s); } if (L.golds.length !== (s % 6 >= 4 ? 3 : s % 6 >= 3 ? 2 : 1)) { errs++; console.log('✗ 구멍 수', s); } }
for (let g = 0; g < GAMES; g++) {
  const M = createFish([[KINDS[0], KINDS[1]], [KINDS[2], KINDS[3]]], { seed: 900 + g }); const mem = Object.fromEntries(KINDS.map((k) => [k, {}]));
  let lastCatch = [0, 0];
  while (!M.S.over) {
    const inputs = {}; for (const k of KINDS) inputs[k] = fishBot(M, k, mem[k]);
    M.step(1 / 60, inputs);
    for (const e of M.S.events) { ev[e.type] = (ev[e.type] || 0) + 1; if (e.type === 'catch') { catchT.push(M.S.t - lastCatch[e.team]); lastCatch[e.team] = M.S.t; } }
    M.S.events.length = 0;
    for (const tr of M.S.trays) { const b = tr.fish; if (b && (![b.x, b.y, b.vx, b.vy].every(Number.isFinite) || Math.abs(b.x) > FISH.TW / 2 || Math.abs(b.y) > FISH.TH / 2)) { errs++; if (errs < 5) console.log('✗', g, b.x, b.y); } }
    if (M.S.t > FISH.DUR + 1) { errs++; break; }
  }
  const r = M.result(); scores.push(...r.score); diff.push(Math.abs(r.score[0] - r.score[1])); stages.push(...M.S.trays.map((t) => t.stage + 1));
}
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
console.log(`판 ${GAMES} · 오류 ${errs} · 팀당 얻은 물고기 평균 ${avg(scores).toFixed(1)} (가운데 ${med(scores)}, 최소 ${Math.min(...scores)}, 최대 ${Math.max(...scores)}) · 점수 차 가운데 ${med(diff)} · 비김 ${Math.round(diff.filter((d) => d === 0).length / GAMES * 100)}%`);
console.log(`도달 단계 평균 ${avg(stages).toFixed(1)} · 4단계 이상 ${Math.round(stages.filter((x) => x >= 4).length / stages.length * 100)}% · 5단계 이상 ${Math.round(stages.filter((x) => x >= 5).length / stages.length * 100)}%`);
console.log(`한 마리 얻는 데 가운데 ${med(catchT).toFixed(1)}초`);
console.log('판마다:', Object.entries(ev).map(([k, v]) => `${k} ${(v / GAMES).toFixed(1)}`).join(' · '));
