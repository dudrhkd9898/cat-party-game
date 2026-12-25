// 뜨거운 군고구마 규칙(src/game/potato-rules.js) 자동 시험: 컴퓨터 고양이 4마리로 많이 돌려
// ① 오류·이상한 상태가 없는지(숫자가 깨짐, 마당 밖, 물건 속, 끝나지 않음) ② 판 길이·던지기·빗나감·탈락 이유·텐트·불똥·유령을 셈.
// 실행: node tools/game/potato_rules_test.mjs [판 수=300]
import { createPotato, potatoBot } from '../../src/game/potato-rules.js';
import { boundNear } from '../../src/game/map-data.js';

const GAMES = Number(process.argv[2]) || 300, KINDS = ['cheese', 'mack', 'berry', 'tux'], DT = 1 / 30;
let errors = 0; const fail = (m) => { errors++; if (errors <= 10) console.log('  ✗', m); };
const tot = { len: [], pots: 0, throws: 0, catch: 0, miss: 0, held: 0, missDie: 0, blast: 0, fly: 0, tentIn: 0, burn: 0, tag: 0, palletDown: 0, palletHit: 0, haunt: 0, dashHit: 0, pass: 0, stuck: 0, wins: {}, lenMax: 0 };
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
      if (e.type === 'spawn') tot.pots++; else if (e.type === 'throw') tot.throws++; else if (e.type === 'catch') tot.catch++; else if (e.type === 'miss') tot.miss++;
      else if (e.type === 'boom') { if (e.how === 'held') tot.held++; else if (e.how === 'miss') tot.missDie++; else if (e.how === 'blast') tot.blast++; else tot.fly++; }
      else if (e.type in tot) tot[e.type]++;
    }
  }
  if (!S.over) fail(`판 ${g}: 600초 안에 안 끝남`);
  tot.len.push(S.t); tot.lenMax = Math.max(tot.lenMax, S.t);
  const w = G.ranking()[0]; tot.wins[w] = (tot.wins[w] || 0) + 1;
  if (S.players.filter((p) => p.alive).length !== 1) fail(`판 ${g}: 남은 고양이가 한 마리가 아님`);
  if (G.ranking().length !== 4) fail(`판 ${g}: 등수 수가 이상함`);
}
// 같이 맞는 규칙: 가까운 고양이만, 모두 가까우면 한 마리는 남음
for (const [near, want] of [[[0.3, 0.6, 0.9], 2], [[0.3, 0.35, 0.4], 3], [[0.5, 0.6, 0.7], 1]]) {
  const G = createPotato(KINDS, { seed: 7 }), S = G.S, inp = Object.fromEntries(KINDS.map((k) => [k, {}]));
  while (S.pot?.state !== 'held') G.step(DT, inp);
  const h = S.players.find((p) => p.kind === S.pot.holder), o = S.players.filter((p) => p !== h); S.events.length = 0;
  Object.assign(S.pot, { state: 'miss', thrower: h.kind, holder: null, missT: S.t - 1.999, mx: h.x, my: h.y }); o.forEach((q, i) => { q.x = h.x + Math.cos(i * 2.1) * near[i]; q.y = h.y + Math.sin(i * 2.1) * near[i]; });
  G.step(0.002, inp); const out = S.events.filter((e) => e.type === 'boom');
  if (out.length !== want || out[0].who !== h.kind || S.over !== (want === 3)) fail(`같이 맞기 ${near}: ${out.length}마리 (바람 ${want})`);
}
const L = tot.len.sort((a, b) => a - b), med = L[L.length >> 1];
const pct = (a) => ((a / GAMES) * 100).toFixed(0) + '%';
console.log(`판 ${GAMES} · 오류 ${errors}`);
console.log(`판 길이: 가운데 ${med.toFixed(0)}초 (10% ${L[Math.floor(L.length * 0.1)].toFixed(0)} ~ 90% ${L[Math.floor(L.length * 0.9)].toFixed(0)}, 가장 긺 ${tot.lenMax.toFixed(0)})`);
console.log(`고구마 ${tot.pots}개 · 고구마 하나당 던지기 ${(tot.throws / tot.pots).toFixed(1)}번 · 맞힘 ${((tot.catch / Math.max(1, tot.throws)) * 100).toFixed(0)}% · 빗나감 ${((tot.miss / Math.max(1, tot.throws)) * 100).toFixed(0)}%`);
const outs = tot.held + tot.missDie + tot.blast + tot.fly;
console.log(`탈락 이유: 들고 있다 ${((tot.held / outs) * 100).toFixed(0)}% · 빗나가서 ${((tot.missDie / outs) * 100).toFixed(0)}% · 옆에 있다 같이 ${((tot.blast / outs) * 100).toFixed(0)}% · 날아가는 중 ${((tot.fly / outs) * 100).toFixed(0)}%`);
console.log(`판마다: 텐트 ${(tot.tentIn / GAMES).toFixed(1)}번 · 불똥 밟음 ${(tot.burn / GAMES).toFixed(1)} · 유령 붙잡기 ${(tot.haunt / GAMES).toFixed(1)} · 돌진 부딪힘 ${(tot.dashHit / GAMES).toFixed(1)} · 건넬 때 튕김 ${(tot.pass / GAMES).toFixed(1)} · 부딪혀 넘김 ${(tot.tag / GAMES).toFixed(1)} · 판자 넘어뜨림 ${(tot.palletDown / GAMES).toFixed(1)} (깔림 ${(tot.palletHit / GAMES).toFixed(1)})`);
console.log('1등:', Object.entries(tot.wins).map(([k, v]) => `${k} ${pct(v)}`).join(' · '));
process.exit(errors ? 1 : 0);
