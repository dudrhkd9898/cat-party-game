// 뜨거운 군고구마 규칙(src/game/potato-rules.js) 자동 시험: 컴퓨터 고양이 4마리로 많이 돌려
// ① 오류·이상한 상태가 없는지(숫자가 깨짐, 마당 밖, 물건 속, 끝나지 않음) ② 판 길이·넘기기·튕기기·점프·언덕·텐트·불똥·유령을 셈 ③ 닿아서 넘기기, 걸리는 곳 찾기, 언덕 오르내리기, 뛰어넘기.
// 실행: node tools/game/potato_rules_test.mjs [판 수=300]
import { createPotato, potatoBot, POTATO } from '../../src/game/potato-rules.js';
import { boundNear } from '../../src/game/map-data.js';

const GAMES = Number(process.argv[2]) || 300, KINDS = ['cheese', 'mack', 'berry', 'tux'], DT = 1 / 30;
let errors = 0; const fail = (m) => { errors++; if (errors <= 10 || !m.startsWith('판')) console.log('  ✗', m); };
const tot = { len: [], pots: 0, tentIn: 0, burn: 0, tag: 0, bump: 0, jump: 0, hill: [0, 0, 0], up: 0, palletDown: 0, palletHit: 0, haunt: 0, mush: 0, yarnPush: 0, yarnHit: 0, wins: {}, lenMax: 0, sea: 0, boom: 0, yarnSea: 0 };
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
        if (!p.air && G.level(p.x, p.y) < 0 && p.z > -0.05) fail(`판 ${g}: ${p.kind} 바다 위에 서 있음 (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`); if (p.z < POTATO.SEA) fail(`판 ${g}: ${p.kind} 바다 밑에서 살아 있음`);
        const lv = Math.max(p.z < 0 ? -9 : 0, G.level(p.x, p.y)); if (p.z < lv - 0.1) fail(`판 ${g}: ${p.kind} 언덕 속 (${p.x.toFixed(2)}, ${p.y.toFixed(2)}) z=${p.z.toFixed(2)} 땅=${lv} t=${S.t.toFixed(1)}`); tot.hill[lv > 0 ? (lv > 0.9 ? 2 : 1) : 0]++; tot.up++;
        for (const c of G.col.circles) { if (c.top != null && p.z > c.top - 0.1) continue; const dep = c.r + p.r - Math.hypot(p.x - c.x, p.y - c.y); if (dep > 0.06) fail(`판 ${g}: ${p.kind} ${c.def || c.id} 속에 ${dep.toFixed(3)}m 들어감 (${p.x.toFixed(2)}, ${p.y.toFixed(2)}) t=${S.t.toFixed(1)}`); }
      }
    }
    { const b = S.yarn; if (b.state === 'roll') { if (![b.x, b.y, b.z, b.vx, b.vy].every(Number.isFinite)) fail(`판 ${g}: 털실 숫자 깨짐`); if (b.z > 0 && b.z < G.level(b.x, b.y) - 0.1) fail(`판 ${g}: 털실이 언덕 속`); } }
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
const fresh = () => { const G = createPotato(KINDS, { seed: 7 }), S = G.S, inp = Object.fromEntries(KINDS.map((k) => [k, {}])); while (S.pot?.state !== 'held') G.step(DT, inp); S.pot.fuse = 999; S.players.forEach((p, i) => { p.x = -3.4 + i * 2.2; p.y = i > 1 ? -2 : 0.9; p.z = 0; }); const h = S.players.find((p) => p.kind === S.pot.holder), q = S.players.find((p) => p !== h); S.events.length = 0; return { G, S, inp, h, q }; };
// 닿으면 받자마자 넘어가고 세게 튕김. 방금 준 고양이에게는 BUMP_CD 동안 안 돌아감
for (const [first, want] of [[false, true], [true, false]]) {
  const { G, S, inp, h, q } = fresh(); h.x = q.x = 1.9; h.y = -1.2; q.y = -0.82; h.z = q.z = 0; h.holdT = S.t; S.pot.from = first ? q.kind : null;
  G.step(DT, { ...inp, [h.kind]: { x: 0, y: 1 } }); if ((S.pot.holder === q.kind) !== want) fail(`받자마자 닿음(${first ? '방금 준' : '다른'} 고양이): 넘어감 ${S.pot.holder === q.kind} (바람 ${want})`);
  for (let i = 0; i < 40; i++) G.step(DT, inp); const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < 3) fail(`덜 튕김 ${d.toFixed(2)}m`);
}
// 바다: 섬 끝을 걸어서 넘으면 떨어져 탈락(고구마도 사라지고 새로 나옴), 떨어진 뒤에는 다시 못 올라옴. 튕겨서 밀려나도 마찬가지. 네 쪽과 언덕 뒤
for (const [x, y, z, ax, ay] of [[4, 0, 0, 1, 0], [-4, 0, 0, -1, 0], [0, -1.9, 0, 0, -1], [2.2, 3.2, 0, 0, 1], [-0.6, 3.1, 1.31, 0, 1], [-2.2, 3.4, 1.04, 0, 1], [-3.9, 3.2, 0.76, -1, 0], [3.6, -1.6, 0, 0.7, -0.7]]) {
  const { G, S, inp, h } = fresh(); Object.assign(h, { x, y, z }); let seen = []; for (let i = 0; i < 70 && h.alive; i++) { G.step(DT, { ...inp, [h.kind]: { x: h.z < 0 ? -ax : ax, y: h.z < 0 ? -ay : ay, act: h.wall > S.t - 0.05 } }); seen.push(...S.events.splice(0).map((e) => e.type)); }
  if (h.alive || !seen.includes('sea') || S.pot) fail(`바다에 안 빠짐 (${x}, ${y}) → (${h.x.toFixed(2)}, ${h.y.toFixed(2)}, ${h.z.toFixed(2)})`); for (let i = 0; i < 100 && S.pot?.state !== 'held'; i++) G.step(DT, inp); if (S.pot?.state !== 'held' || S.pot.holder === h.kind) fail('빠진 뒤 새 고구마가 안 나옴');
}
// 세게 튕겨도 쓰러진 판자를 뚫지 않음
{ const { G, S, inp, q } = fresh(), b = S.pallets[0]; b.state = 'down'; b.at = S.t - 1; q.x = b.x; q.y = b.y - 0.6; q.z = 0; q.ky = 18; for (let i = 0; i < 20; i++) G.step(DT, inp); if (q.y > b.y) fail('튕겨서 판자를 뚫음'); }
// 걸리는 곳: 마당과 언덕 곳곳에서 여러 방향으로 밀어 보고, 멈춘 자리에서 170° 넘게 막혀 있으면(두 벽 사이가 65°보다 좁은 틈) 잘못. 장작이 무너진 뒤에도
for (const late of [false, true]) {
  const G = createPotato(['cheese'], { seed: 3 }), S = G.S, p = S.players[0], seen = new Set(); S.nextPotAt = 1e9; S.yarn = null; S.tents.length = 0; S.mush.x = 99; if (late) { S.t = 19; for (let i = 0; i < 200; i++) G.step(1 / 60, {}); S.t = 40; } S.nextSpark = 1e9;
  const run = (x, y, z, a, n) => { Object.assign(p, { x, y, z, vx: 0, vy: 0, kx: 0, ky: 0, air: false, vz: 0, stun: 0 }); let was; for (let i = 0; i < n; i++) { if (i === n - 5) was = [p.x, p.y]; G.step(DT, { cheese: { x: Math.cos(a), y: Math.sin(a) } }); S.events.length = 0; if (p.z < -0.2) { S.t -= i * DT; return 9; } } S.t -= n * DT; return Math.hypot(p.x - was[0], p.y - was[1]); };
  for (let x = -4.8; x <= 4; x += 0.3) for (let y = -2.4; y <= 3.4; y += 0.3) { if (boundNear(S.map, x, y).d < p.r) continue;
    for (let k = 0; k < 12; k++) { if (run(x, y, G.level(x, y), k * Math.PI / 6 + 0.05, 30) > 0.05) continue; const at = [p.x, p.y, p.z], key = at.map((v) => Math.round(v / 0.12)).join(); if (seen.has(key)) continue; seen.add(key);
      let n = 0; for (let j = 0; j < 36; j++) { const free = run(...at, j * Math.PI / 18, 12) === 9; if (!free && Math.hypot(p.x - at[0], p.y - at[1]) < 0.15) n++; } if (n >= 17) fail(`걸리는 곳 (${at.map((v) => v.toFixed(2)).join(', ')}) ${n * 10}° 막힘`); } }
}
// 술래 위로 뛰어넘으면 안 넘어감
{ const { G, S, inp, h, q } = fresh(); h.x = 1.9; h.y = 0; q.x = 1.15; q.y = 0; q.vx = POTATO.SPEED; h.z = q.z = 0; h.holdT = S.t - 5; for (let i = 0; i < 17; i++) G.step(DT, { ...inp, [q.kind]: { x: 1, y: 0, act: i === 0 } }); if (S.pot.holder !== h.kind || q.x < 2.1) fail(`뛰어넘기 실패 x=${q.x.toFixed(2)} 든 고양이 ${S.pot.holder}`); }
// 언덕: 그냥 걸으면 막히고, 점프하면 바위(0.66) → 그 뒤의 높은 바위(1.04)까지, 다시 걸어 내려오면 마당
{ const { G, S, inp, q } = fresh(), go = (n, f) => { for (let i = 0; i < n; i++) G.step(DT, { ...inp, [q.kind]: f(i) }); }, on = (h) => Math.abs(G.level(q.x, q.y) - h) < 0.01 && Math.abs(q.z - h) < 0.01; S.tents.length = 0; q.x = -2.3; q.y = 1.95; q.z = 0;
  go(40, () => ({ x: 0, y: 1 })); if (q.z > 0.01 || G.level(q.x, q.y)) fail('걸어서 언덕에 올라감'); go(22, (i) => ({ x: 0, y: i < 14 ? 1 : 0, act: i === 0 })); if (!on(0.66)) fail(`바위에 못 오름 z=${q.z.toFixed(2)}`); for (let i = 0; i < 50 && !on(1.04); i++) go(1, () => ({ x: 0, y: 1, act: S.t - q.wall < 0.05 })); if (!on(1.04)) fail(`높은 바위에 못 오름 z=${q.z.toFixed(2)}`); go(80, () => ({ x: 0, y: -1 })); if (q.z > 0.4) fail(`마당으로 못 내려옴 z=${q.z.toFixed(2)}`); }
// 방방 버섯: 걸어서 밟고 앞으로만 가면 가장 높은 바위 위. 털실: 밀면 마당까지 굴러 내려가 맞은 고양이가 1.2m 넘게 튕기고, 다시 제자리에 생김
{ const { G, S, inp, h, q } = fresh(); q.x = -0.6; q.y = 1.5; q.z = 0; for (let i = 0; i < 55; i++) G.step(DT, { ...inp, [q.kind]: { x: 0, y: i < 30 && q.y < 3 ? 1 : 0 } }); if (Math.abs(q.z - 1.31) > 0.01) fail(`버섯으로 못 올라감 z=${q.z.toFixed(2)}`);
  let far = 0, from = null; const seen = new Set(), v = S.players.find((p) => p !== q && p !== h); S.events.length = 0;
  for (let i = 0; i < 400 && !seen.has('yarnBack'); i++) { const b = S.yarn; if (b.state === 'roll' && b.down && !from) { const s = Math.hypot(b.vx, b.vy); v.x = b.x + b.vx / s * 0.5; v.y = b.y + b.vy / s * 0.5; v.z = 0; v.air = false; from = [v.x, v.y]; } G.step(DT, { ...inp, [q.kind]: { x: 1, y: 0 } }); if (from) far = Math.max(far, Math.hypot(v.x - from[0], v.y - from[1])); for (const e of S.events.splice(0)) seen.add(e.type); }
  if (!['yarnPush', 'yarnLand', 'yarnHit', 'yarnGone', 'yarnBack'].every((t) => seen.has(t))) fail(`털실 일이 빠짐: ${[...seen]}`); if (far < 1.2) fail(`털실에 덜 튕김 ${far.toFixed(2)}m`); }
const L = tot.len.sort((a, b) => a - b), med = L[L.length >> 1];
const pct = (a) => ((a / GAMES) * 100).toFixed(0) + '%';
console.log(`판 ${GAMES} · 오류 ${errors}`);
console.log(`판 길이: 가운데 ${med.toFixed(0)}초 (10% ${L[Math.floor(L.length * 0.1)].toFixed(0)} ~ 90% ${L[Math.floor(L.length * 0.9)].toFixed(0)}, 가장 긺 ${tot.lenMax.toFixed(0)})`);
const per = (n) => (tot[n] / GAMES).toFixed(1);
console.log(`탈락: 바다 ${tot.sea} (${(tot.sea / (tot.sea + tot.boom) * 100).toFixed(0)}%) · 고구마 ${tot.boom} · 털실이 바다로 ${per('yarnSea')}`);
console.log(`고구마 ${tot.pots}개 · 고구마 하나당 넘기기 ${(tot.tag / tot.pots).toFixed(1)}번`);
console.log(`판마다: 점프 ${per('jump')}번 · 마당 ${(tot.hill[0] / tot.up * 100).toFixed(0)}% 첫 단 ${(tot.hill[1] / tot.up * 100).toFixed(0)}% 높은 바위 ${(tot.hill[2] / tot.up * 100).toFixed(0)}% · 그냥 닿아 튕김 ${per('bump')} · 텐트 ${per('tentIn')} · 불똥 밟음 ${per('burn')} · 유령 붙잡기 ${per('haunt')} · 판자 넘어뜨림 ${per('palletDown')} (깔림 ${per('palletHit')}) · 버섯 ${per('mush')} · 털실 밀기 ${per('yarnPush')} (맞음 ${per('yarnHit')})`);
console.log('1등:', Object.entries(tot.wins).map(([k, v]) => `${k} ${pct(v)}`).join(' · '));
process.exit(errors ? 1 : 0);
