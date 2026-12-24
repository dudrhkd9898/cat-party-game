// 생선가게 무궁화꽃 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/mugung_rules_test.mjs [판 수]   (SET='{"V":0.8}' BOT='{"SPITE":0.4}' 로 값 바꿔 보기)
import { createMugung, mugungBot, MUG, MUG_BOT } from '../../src/game/mugung-rules.js';
Object.assign(MUG, JSON.parse(process.env.SET || '{}')); Object.assign(MUG_BOT, JSON.parse(process.env.BOT || '{}'));
const N = +(process.argv[2] || 300), KINDS = ['a', 'b', 'c', 'd']; let errs = 0; const tot = {}, len = [], first = [], caught = [], lastX = []; let only = 0, both = 0, turned = 0;
for (let g = 0; g < N; g++) {
  const G = createMugung(KINDS, { seed: 100 + g }), mem = Object.fromEntries(KINDS.map((k) => [k, {}])); let half = null;
  while (!G.S.over) {
    const q = {}; for (const k of KINDS) q[k] = mugungBot(G, k, mem[k]); G.step(1 / 60, q); const E = G.S.events, C = E.filter((e) => e.type === 'caught').map((e) => e.who);
    for (const e of E) { tot[e.type] = (tot[e.type] || 0) + 1; if (e.type === 'slap') { G.S.players.find((p) => p.kind === e.to).by = { k: e.who, t: G.S.t }; } if (e.type === 'goal' && e.n === 1) first.push(G.S.t); }
    for (const k of C) { const p = G.S.players.find((o) => o.kind === k); if (p.by && G.S.t - p.by.t < 1) { if (C.includes(p.by.k)) both++; else only++; } } E.length = 0;
    for (const p of G.S.players) if (![p.x, p.ly, p.v].every(Number.isFinite) || p.x < -0.01 || p.x > MUG.LEN + 0.01) { errs++; console.log('✗', g, p); process.exit(1); }
    if (half == null && G.S.t > 25) half = G.rank()[0]; if (G.S.t > MUG.DUR + 1) { errs++; break; }
  }
  const r = G.rank(); if (new Set(r).size !== 4) errs++; len.push(G.S.t); caught.push(G.S.players.reduce((a, p) => a + p.caught, 0)); lastX.push(Math.min(...G.S.players.map((p) => p.x))); if (r[0] !== half) turned++;
}
const med = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)] ?? 0;
console.log(`판 ${N} · 오류 ${errs}`);
console.log(`판 길이 가운데 ${med(len).toFixed(0)}초 (${med(len, 0.1).toFixed(0)}~${med(len, 0.9).toFixed(0)}) · 1등 도착 가운데 ${med(first).toFixed(0)}초 (도착한 판 ${Math.round(first.length / N * 100)}%) · 꼴찌가 간 거리 ${med(lastX).toFixed(1)}m / ${MUG.LEN}`);
console.log(`걸린 횟수 판마다 ${med(caught)} (${med(caught, 0.1)}~${med(caught, 0.9)}) · 25초의 1등이 바뀐 판 ${Math.round(turned / N * 100)}% · 맞아서 걸림: 상대만 ${(only / N).toFixed(2)} · 둘 다 ${(both / N).toFixed(2)}`);
console.log('판마다:', Object.entries(tot).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(' · '));
