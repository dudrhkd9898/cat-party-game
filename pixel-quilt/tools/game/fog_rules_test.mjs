// 안개 미로 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/fog_rules_test.mjs [판 수]
import { createFog, fogBot, FOG } from '../../src/game/fog-rules.js';
const SET = process.env.SET ? { ...FOG, ...JSON.parse(process.env.SET) } : FOG;   // 값 바꿔 보기: SET='{"NX":10}'
const GAMES = +(process.argv[2] || 200), KINDS = ['cheese', 'mack', 'berry', 'tux'];
let errs = 0, catWin = 0; const why = {}, ev = {}, lens = [], picks = [0, 0, 0, 0, 0, 0], caught = [0, 0, 0], runShare = [], lightShare = [];
for (let g = 0; g < GAMES; g++) {
  const G = createFog([[KINDS[0], KINDS[1]], [KINDS[2], KINDS[3]]], { seed: 900 + g, F: SET, dur: SET.DUR });
  const tm = [{}, {}], mem = { [KINDS[0]]: tm[0], [KINDS[1]]: tm[0], [KINDS[2]]: tm[1], [KINDS[3]]: tm[1] };
  let run = 0, lit = 0, n = 0;
  while (!G.S.over) {
    const inputs = {}; for (const k of KINDS) inputs[k] = fogBot(G, k, mem[k]);
    G.step(1 / 60, inputs);
    for (const e of G.S.events) ev[e.type] = (ev[e.type] || 0) + 1;
    n++; if (G.S.cat.running) run++; if (G.S.light) lit++;
    for (const b of [G.S.cat, G.S.mon]) if (![b.x, b.y, b.vx, b.vy].every(Number.isFinite) || Math.abs(b.x) > G.S.W / 2 + 1e-6 || G.solidAt(b.x, b.y, -0.02)) { errs++; if (errs < 5) console.log('✗', g, b.x.toFixed(2), b.y.toFixed(2)); }
    if (G.S.t > SET.DUR + 1) { errs++; break; }
  }
  const r = G.result();
  if (r.winnerTeam === 0) catWin++;
  why[r.why] = (why[r.why] || 0) + 1; lens.push(r.time); picks[Math.min(5, r.picks)]++; caught[Math.min(2, r.caught)]++;
  runShare.push(run / n); lightShare.push(lit / n);
}
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const pc = (v) => Math.round(v / GAMES * 100) + '%';
console.log(`판 ${GAMES} · 오류 ${errs} · 탈출 팀 승리 ${pc(catWin)} (${Object.entries(why).map(([k, v]) => `${{ escape: '탈출', catch: '두 번 잡힘', time: '시간 끝' }[k]} ${pc(v)}`).join(' · ')})`);
console.log(`판 길이 가운데 ${med(lens).toFixed(0)}초 · 주운 물건 0~5: ${picks.map(pc).join(' / ')} · 잡힌 횟수 0/1/2: ${caught.map(pc).join(' / ')}`);
console.log(`달린 시간 ${Math.round(med(runShare) * 100)}% · 손전등 켠 시간 ${Math.round(med(lightShare) * 100)}%`);
console.log('판마다:', Object.entries(ev).map(([k, v]) => `${k} ${(v / GAMES).toFixed(1)}`).join(' · '));
