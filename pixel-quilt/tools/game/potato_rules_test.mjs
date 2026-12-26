// 뜨거운 군고구마 규칙(src/game/potato-rules.js) 자동 시험: 컴퓨터 고양이 4마리로 많이 돌려
// ① 오류·이상한 상태가 없는지(숫자가 깨짐, 마당 밖, 물건 속, 끝나지 않음) ② 판 길이·넘기기·튕기기·돌진·텐트·불똥·유령을 셈 ③ 던지지 않고 닿아서 넘기는 규칙.
// 실행: node tools/game/potato_rules_test.mjs [판 수=300]
import { createPotato, potatoBot } from '../../src/game/potato-rules.js';
import { boundNear } from '../../src/game/map-data.js';

const GAMES = Number(process.argv[2]) || 300, KINDS = ['cheese', 'mack', 'berry', 'tux'], DT = 1 / 30;
let errors = 0; const fail = (m) => { errors++; if (errors <= 10) console.log('  ✗', m); };
const tot = { len: [], pots: 0, tentIn: 0, burn: 0, tag: 0, bump: 0, dash: 0, dashHit: 0, palletDown: 0, palletHit: 0, haunt: 0, wins: {}, lenMax: 0 };
for (let g = 0; g < GAMES; g++) {
  const G = createPotato(KINDS, { seed: 1000 + g }), S = G.S, mem = {};
  KINDS.forEach((k) => (mem[k] = {}));
  let seen = 0;
  while (!S.over && S.t < 600) {
    const inp = {}; for (const k of KINDS) inp[k] = potatoBot(G, k, mem[k]);
    G.step(DT, inp);
    for (const p of S.players) {
      if (![p.x, p.y, p.vx, p.vy].every(Number.isFinite)) fail(`판 ${g}: ${p.kind} 숫자 깨짐`);
      if (p.alive && !p.hidden) {
        const b = boundNear(S.map, p.x, p.y); if (b.d < p.r - 0.03) fail(`판 ${g}: ${p.kind} 마당 밖 ${b.d.toFixed(3)} (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
        for (const c of G.col.circles) { const dep = c.r + p.r - Math.hypot(p.x - c.x, p.y - c.y); if (dep > 0.03) fail(`판 ${g}: ${p.kind} ${c.def || c.id} 속에 ${dep.toFixed(3)}m 들어감 (${p.x.toFixed(2)}, ${p.y.toFixed(2)}) t=${S.t.toFixed(1)}`); }
      }
    }
    if (S.pot && ![S.pot.x, S.pot.y].every(Number.isFinite)) fail(`판 ${g}: 고구마 숫자 깨짐`);
    for (; seen < S.events.length; seen++) {
      const e = S.events[seen];
      if (e.type === 'spawn') tot.pots++;
      else if (e.type in tot) tot[e.type]++;
    }
  }
  if (!S.over) fail(`판 ${g}: 600초 안에 안 끝남`);
  tot.len.push(S.t); tot.lenMax = Math.max(tot.lenMax, S.t);
  const w = G.ranking()[0]; tot.wins[w] = (tot.wins[w] || 0) + 1;
  if (S.players.filter((p) => p.alive).length !== 1) fail(`판 ${g}: 남은 고양이가 한 마리가 아님`);
  if (G.ranking().length !== 4) fail(`판 ${g}: 등수 수가 이상함`);
}
// 닿으면 넘어가고 튕김: 받은 지 1.5초 전에는 튕기기만, 뒤에는 넘어감. 든 고양이도 돌진함
for (const [held, want] of [[0.5, false], [2, true]]) {
  const G = createPotato(KINDS, { seed: 7 }), S = G.S, inp = Object.fromEntries(KINDS.map((k) => [k, {}]));
  while (S.pot?.state !== 'held') G.step(DT, inp);
  const h = S.players.find((p) => p.kind === S.pot.holder), q = S.players.find((p) => p !== h); S.players.forEach((p, i) => { p.x = -1.5 + i; p.y = -1.2; }); S.events.length = 0;
  h.holdT = S.t - held; q.x = h.x; q.y = h.y + 0.3; G.step(DT, { ...inp, [h.kind]: { act: true, aim: Math.PI / 2 } });
  if (!S.events.some((e) => e.type === 'dash' && e.who === h.kind)) fail('든 고양이가 돌진하지 않음');
  for (let i = 0; i < 15; i++) G.step(DT, inp);
  if ((S.pot.holder === q.kind) !== want) fail(`받은 지 ${held}초: 넘어감 ${S.pot.holder === q.kind} (바람 ${want})`);
  if (Math.hypot(q.x - h.x, q.y - h.y) < 0.5) fail(`튕기지 않음 ${Math.hypot(q.x - h.x, q.y - h.y).toFixed(2)}m`);
}
const L = tot.len.sort((a, b) => a - b), med = L[L.length >> 1];
const pct = (a) => ((a / GAMES) * 100).toFixed(0) + '%';
console.log(`판 ${GAMES} · 오류 ${errors}`);
console.log(`판 길이: 가운데 ${med.toFixed(0)}초 (10% ${L[Math.floor(L.length * 0.1)].toFixed(0)} ~ 90% ${L[Math.floor(L.length * 0.9)].toFixed(0)}, 가장 긺 ${tot.lenMax.toFixed(0)})`);
const per = (n) => (tot[n] / GAMES).toFixed(1);
console.log(`고구마 ${tot.pots}개 · 고구마 하나당 넘기기 ${(tot.tag / tot.pots).toFixed(1)}번`);
console.log(`판마다: 돌진 ${per('dash')}번 · 돌진 맞음 ${per('dashHit')} · 그냥 닿아 튕김 ${per('bump')} · 텐트 ${per('tentIn')} · 불똥 밟음 ${per('burn')} · 유령 붙잡기 ${per('haunt')} · 판자 넘어뜨림 ${per('palletDown')} (깔림 ${per('palletHit')})`);
console.log('1등:', Object.entries(tot.wins).map(([k, v]) => `${k} ${pct(v)}`).join(' · '));
process.exit(errors ? 1 : 0);
