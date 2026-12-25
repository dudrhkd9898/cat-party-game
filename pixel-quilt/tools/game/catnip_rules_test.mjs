// 캣닙 밭 물풍선 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/catnip_rules_test.mjs [판 수]   (SET='{"GOAL":20}' BOT='{…}')
import { createCatnip, catnipBot, NIP, NIP_BOT } from '../../src/game/catnip-rules.js';
Object.assign(NIP, JSON.parse(process.env.SET || '{}')); Object.assign(NIP_BOT, JSON.parse(process.env.BOT || '{}'));
const N = +(process.argv[2] || 200), KINDS = ['a', 'b', 'c', 'd']; let errs = 0, king = 0; const tot = {}, all = [], len = [], open = [];
for (let g = 0; g < N; g++) {
  const G = createCatnip(KINDS, { seed: 900 + g }), mem = Object.fromEntries(KINDS.map((k) => [k, {}])), O = createCatnip(KINDS, { seed: 900 + g }), mo = Object.fromEntries(KINDS.map((k) => [k, {}])); O.S.goal = 999;
  const run = (Q, me, log) => { while (!Q.S.over) { const q = {}; for (const k of KINDS) q[k] = catnipBot(Q, k, me[k]); Q.step(1 / 60, q); if (log) for (const e of Q.S.events) tot[e.type] = (tot[e.type] || 0) + 1; Q.S.events.length = 0; for (const p of Q.S.players) if (![p.x, p.y, p.score].every(Number.isFinite) || Math.abs(p.x) > NIP.X + 0.01) { errs++; console.log('✗', g, p); process.exit(1); } if (Q.S.t > NIP.DUR + 1) { errs++; break; } } };
  run(G, mem, true); run(O, mo, false); open.push(O.S.total); all.push(G.S.total); len.push(G.S.t); if (G.result().kingWin) king++;
}
const med = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)] ?? 0;
console.log(`판 ${N} · 오류 ${errs} · 목표 ${NIP.GOAL}개: 왕 승리 ${Math.round(king / N * 100)}% · 판 길이 가운데 ${med(len).toFixed(0)}초`);
console.log(`목표 없이 60초 동안 바구니에 넣은 개수: 가운데 ${med(open)} (${med(open, 0.1)}~${med(open, 0.9)})`);
console.log('판마다:', Object.entries(tot).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(' · '));
