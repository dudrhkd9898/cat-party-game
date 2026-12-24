// 잠든 강아지의 간식 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/dog_rules_test.mjs [판 수]   (SET='{"RUN_N":0.02}' BOT='{…}')
import { createDog, dogBot, DOG, DOG_BOT } from '../../src/game/dog-rules.js';
Object.assign(DOG, JSON.parse(process.env.SET || '{}')); Object.assign(DOG_BOT, JSON.parse(process.env.BOT || '{}'));
const N = +(process.argv[2] || 200), KINDS = ['a', 'b', 'c', 'd']; let errs = 0; const tot = {}, first = [], last = [], wakes = [], gap = [], stolen = [], flat = []; let turned = 0, bone = 0, late = 0;
for (let g = 0; g < N; g++) {
  const G = createDog(KINDS, { seed: 500 + g }), mem = Object.fromEntries(KINDS.map((k) => [k, {}])); let half = null, w = [], st = 0, fl = 0, at60 = null;
  while (!G.S.over) {
    const q = {}; for (const k of KINDS) q[k] = dogBot(G, k, mem[k]); G.step(1 / 60, q); for (const e of G.S.events) { tot[e.type] = (tot[e.type] || 0) + 1; if (e.type === 'wake') w.push(G.S.t); if (e.type === 'snap') st += e.n; if (e.type === 'flat') fl++; } G.S.events.length = 0;
    for (const p of G.S.players) if (![p.x, p.y, p.links, p.loud].every(Number.isFinite) || Math.abs(p.x) > DOG.X + 0.3 || p.links < 0 || p.rope.some((r) => !Number.isFinite(r.x + r.y) || Math.abs(r.x) > 6)) { errs++; console.log('✗', g, G.S.t, JSON.stringify(p).slice(0, 400)); process.exit(1); }
    if (half == null && G.S.t > 40) half = G.rank()[0]; if (at60 == null && G.S.t > 60) at60 = G.rank()[0]; if (G.S.t > DOG.DUR + 1) { errs++; break; }
  }
  const r = G.rank(), sc = G.S.players.map((p) => p.score).sort((a, b) => b - a); first.push(sc[0]); last.push(sc[3]); wakes.push(w.length); w.forEach((x, i) => gap.push(i ? x - w[i - 1] : x)); stolen.push(st); flat.push(fl); if (r[0] !== half) turned++; if (r[0] !== at60) late++; if (!G.S.bone.on) bone++;
}
const med = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)] ?? 0;
console.log(`판 ${N} · 오류 ${errs}`); console.log(`1등 ${med(first)} (${med(first, 0.1)}~${med(first, 0.9)}) · 꼴찌 ${med(last)} (${med(last, 0.1)}~${med(last, 0.9)}) · 깬 횟수 ${med(wakes)} (${med(wakes, 0.1)}~${med(wakes, 0.9)}) · 깨는 간격 ${med(gap).toFixed(1)}초 · 납작 ${med(flat)} (${med(flat, 0.1)}~${med(flat, 0.9)})`);
console.log(`40초의 1등이 바뀐 판 ${Math.round(turned / N * 100)}% · 60초의 1등이 바뀐 판 ${Math.round(late / N * 100)}% · 줄로 빼앗은 개수 ${med(stolen)} · 뼈다귀를 뽑은 판 ${Math.round(bone / N * 100)}%`);
console.log('판마다:', Object.entries(tot).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(' · '));
