// 어부 옷 염색하기 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/dye_rules_test.mjs [판 수]   (SET='{"FAR":0.3}')
import { createDye, dyeBot, DYE, mixRGB, mixHex, diff, points } from '../../src/game/dye-rules.js';
Object.assign(DYE, JSON.parse(process.env.SET || '{}')); const N = +(process.argv[2] || 200), KINDS = ['a', 'b', 'c', 'd']; let errs = 0; const R = [[], [], []], len = [], doneT = [], tot = {}, first = [], last = [], gap = []; let hurt = [];
for (let g = 0; g < N; g++) {
  const G = createDye(KINDS, { seed: 300 + g }), S = G.S, mem = Object.fromEntries(KINDS.map((k) => [k, {}]));
  while (!S.over) { const q = {}; for (const k of KINDS) q[k] = dyeBot(G, k, mem[k]); G.step(1 / 60, q); for (const e of S.events) { tot[e.type] = (tot[e.type] || 0) + 1; if (e.type === 'dip') doneT.push(S.t - S.t0); if (e.type === 'score') for (const p of S.players) R[S.round].push(p.got[S.round]); } S.events.length = 0; for (const p of S.players) if (!p.a.every(Number.isFinite) || G.sum(p.a) > DYE.FULL + 1e-6) { console.log('✗', g, p); process.exit(1); } if (S.t > 200) { errs++; break; } }
  if (new Set(G.rank()).size !== 4) errs++; len.push(S.t); const s = S.players.map((p) => p.score).sort((a, b) => b - a); first.push(s[0]); last.push(s[3]); gap.push(s[0] - s[1]);
}
const med = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)] ?? 0;
console.log(`판 ${N} · 오류 ${errs} · 판 길이 ${med(len).toFixed(0)}초 (${med(len, 0.1).toFixed(0)}~${med(len, 0.9).toFixed(0)}) · 1등 ${med(first)} 꼴찌 ${med(last)} 1·2등 차이 ${med(gap)}`);
R.forEach((r, i) => console.log(`${i + 1}번째 옷 점수: 가운데 ${med(r)} (${med(r, 0.1)}~${med(r, 0.9)})`)); console.log(`담근 때 가운데 ${med(doneT).toFixed(1)}초 · 판마다 ${Object.entries(tot).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(' · ')}`);
const Y = mixRGB([0, 1, 1, 0]), row = (n, a) => console.log(n, mixHex(a), points(diff(mixRGB(a), Y))); console.log('목표 노랑 1 + 파랑 1 일 때:'); row(' 같음', [0, 1, 1, 0]); row(' 1.2:1', [0, 1.2, 1, 0]); row(' 1.5:1', [0, 1.5, 1, 0]); row(' 2:1', [0, 2, 1, 0]); row(' 3:1', [0, 3, 1, 0]); row(' 노랑만', [0, 1, 0, 0]); row(' 물 조금', [0, 1, 1, 0.5]); row(' 빨강만', [1, 0, 0, 0]); row(' 빈 통', [0, 0, 0, 1]);
