// 밀당 낚시터 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/pull_rules_test.mjs [판 수]   (SET='{"PUSH":12}' 로 값 바꿔 보기)
import { createPull, pullBot, PULL } from '../../src/game/pull-rules.js';
Object.assign(PULL, JSON.parse(process.env.SET || '{}'));
const N = +(process.argv[2] || 300), KINDS = ['a', 'b', 'c', 'd']; let errs = 0; const tot = {}, first = [], last = [], fallAt = [], byZone = {}, alone = []; let kingGot = 0, turned = 0, crabFall = 0;
for (let g = 0; g < N; g++) {
  const G = createPull(KINDS, { seed: 100 + g }), mem = Object.fromEntries(KINDS.map((k) => [k, {}])); let lead50 = null, nearT = 0, T = 0;
  while (!G.S.over) {
    const q = {}; for (const k of KINDS) q[k] = pullBot(G, k, mem[k]); G.step(1 / 60, q); T++;
    for (const e of G.S.events) { tot[e.type] = (tot[e.type] || 0) + 1; if (e.type === 'catch') byZone[e.v] = (byZone[e.v] || 0) + e.v; if (e.type === 'fall') { fallAt.push(G.S.t); if (!e.by) crabFall++; } if (e.type === 'kingGot') kingGot++; } G.S.events.length = 0;
    const L = G.S.players.filter((p) => p.off <= 0); for (const p of L) { if (![p.x, p.y, p.ex, p.ey, p.score].every(Number.isFinite)) { errs++; console.log('✗ 숫자 아님', g, p); process.exit(1); } if (L.some((o) => o !== p && Math.hypot(o.x - p.x, o.y - p.y) < 1)) nearT++; }
    if (lead50 == null && G.S.t > 50) lead50 = [...G.S.players].sort((a, b) => b.score - a.score)[0].kind; if (G.S.t > PULL.DUR + 1) { errs++; break; }
  }
  const r = G.rank(), s = G.S.players.map((p) => p.score).sort((a, b) => b - a); if (new Set(r).size !== 4) { errs++; console.log('✗ 등수', r); } first.push(s[0]); last.push(s[3]); if (r[0] !== lead50) turned++; alone.push(nearT / T / 4);
}
const med = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];
console.log(`판 ${N} · 오류 ${errs}`);
console.log(`점수: 1등 가운데 ${med(first)} (${med(first, 0.1)}~${med(first, 0.9)}) · 꼴찌 가운데 ${med(last)}`);
console.log('판마다:', Object.entries(tot).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(' · '));
const z = Object.values(byZone).reduce((a, b) => a + b, 0); console.log('낚은 점수가 나온 곳:', Object.entries(byZone).map(([k, v]) => `${k}점 자리 ${Math.round(v / z * 100)}%`).join(' · '));
console.log(`1m 안에 다른 고양이가 있던 시간 ${(100 * alone.reduce((a, b) => a + b, 0) / N).toFixed(0)}% · 50초 뒤 1등이 바뀐 판 ${Math.round(turned / N * 100)}% · 대왕 물고기를 낚은 판 ${Math.round(kingGot / N * 100)}% · 아무도 안 밀었는데 빠짐 ${(crabFall / N).toFixed(2)}`);
