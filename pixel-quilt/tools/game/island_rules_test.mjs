// 냥봉섬 말판 규칙(src/game/island-rules.js) 자동 시험: 컴퓨터 고양이 4마리로 많이 돌려 보고
// ① 오류·이상한 상태가 없는지 ② 판 길이별 끝나는 라운드·추락·왕관 출처를 셈.
// 실행: node tools/game/island_rules_test.mjs [판 수=1000]
import { makeIslandRoute, createIslandGame, ITEMS, LAYOUTS, BRIDGE, SECT_NAME } from '../../src/game/island-rules.js';

const GAMES = Number(process.argv[2]) || 1000;
const CATS = ['치즈', '턱시도', '삼색', '고등어'];
let errors = 0;
const fail = (msg) => { errors++; if (errors <= 10) console.log('  ✗', msg); };

function describe(route) {
  const { nodes, edges, main } = route;
  const cnt = (f) => nodes.filter(f).length;
  const sp = (s) => cnt((n) => n.special === s);
  const forks = nodes.filter((n) => edges.filter((e) => e.from === n.id && !e.altar).length > 1).length;
  return `왼쪽 ${main.L.length}칸·오른쪽 ${main.R.length}칸, 선반 ${cnt((n) => n.kind === 'shelf')}, 갈림길 ${forks}, 덩굴 ${edges.filter((e) => e.vine).length}, 다리 ${cnt((n) => n.kind === 'bridge')}, 왕관 칸 ${sp('crown')}, 상자 칸 ${sp('box')}, 벌집 ${sp('hive')}·레버 ${sp('lever')}·종 ${sp('bell')}`;
}

/** 컴퓨터 고양이 한 판 */
function play(route, seed, noDuel = false, reload = false) {
  let g = createIslandGame(route, CATS, { seed }), { S, rng } = g;
  /** TV 새로고침: 적어 둔 글로 새 게임을 되살려 이어 감 */
  const refresh = () => { if (!reload) return; const d = JSON.parse(JSON.stringify(g.dump())); g = createIslandGame(route, CATS, { seed }); g.load(d); ({ S, rng } = g); };
  const stat = { falls: 0, boo: 0, hidden: 0, crown: { 칸: 0, 제단앞: 0, 상자: 0, 대결: 0 }, events: {}, vine: 0, bridge: 0, hive: 0, lever: 0, bell: 0, duel: 0 };
  const check = () => {
    for (const p of S.players) {
      if (!S.N[p.pos]) fail(`없는 칸 ${p.pos}`);
      if (p.crowns < 0) fail('왕관이 음수');
      if (p.items.length > 2) fail('가방 넘침');
      if (p.stam < 0) fail(`체력 음수 ${p.stam}`);
      if (S.N[p.pos].kind === "top" && S.winner !== p.kind) fail(`승자가 아닌데 제단 위 ${p.kind} winner=${S.winner} phase=${S.phase} round=${S.round} trail=${p.trail}`);
    }
  };
  const duel = (d) => { if (noDuel) return; stat.duel++; const [w, l] = rng() < 0.5 ? [d.a, d.b] : [d.b, d.a]; const r = g.duelResult(w, l); if (r.stole) stat.crown.대결++; };
  const box = (k) => {
    const before = g.P(k).crowns, r = g.giveBox(k);
    if (g.P(k).crowns > before) stat.crown.상자++;
    if (r.needTarget) { const t = g.targets(k, 'cucumber'); if (t.length) g.placeCucumber(t[Math.floor(rng() * t.length)], k); }
  };
  while (S.phase !== 'over' && S.round <= 200) {
    refresh();      // 미니게임: 무작위 등수
    const ranked = [...CATS].sort(() => rng() - 0.5);
    const r = g.setRanks(ranked);
    if (r.frontCrown) stat.crown.제단앞++;
    if (S.phase === 'over') break;
    box(r.lastBox);
    refresh(); if (r.event && S.phase === "event") {
      const ev = g.rollEvent(); stat.events[ev.type] = (stat.events[ev.type] || 0) + 1;
      g.applyEvent({ dodged: rng() < 0.75 });
    }
    check();
    while (S.phase !== 'rank' && S.phase !== 'over') {
      refresh(); const t = g.startTurn();
      if (t.win) break;
      if (!t.skip) {
        const p = g.cur();
        // 아이템: 반쯤은 씀 (첫 번째 것)
        if (p.items.length && rng() < 0.6) {
          const item = p.items[0], def = ITEMS[item];
          const ts = def.target ? g.targets(p.kind, item) : [null];
          if (ts.length) { const res = g.useItem(0, ts[Math.floor(rng() * ts.length)]); if (res.duel) duel(res.duel); }
        }
        if (S.phase === 'over') break;
        if (g.endItems() === 'roll') {
          const d = g.roll();
          if (S.phase === 'pickDice') g.pickDice(Math.max(...d));
          // 보이는 체력으로 갈 수 있는 가장 먼 길 (왕관·상자 칸이면 거기서 멈춤), 갈림길에서 고를 갈래를 미리 정함
          let best = { k: 0, score: -1, picks: [] };
          const dfs = (tree, k, sum, picks) => {
            for (const c of tree) {
              if (sum + c.cost > p.stam) continue;
              const k2 = k + c.steps, pk = tree.length > 1 ? [...picks, c.i] : picks;
              const score = k2 + (c.crown ? 10 : 0) + (c.special === 'box' ? 1 : 0) + (c.front ? 20 : 0);
              if (score > best.score) best = { k: k2, score, picks: pk };
              if (!c.crown && !c.front) dfs(c.next, k2, sum + c.cost, pk);
            }
          };
          dfs(g.lookahead(), 0, 0, []);
          const picks = best.picks.slice();
          g.choose(Math.max(1, Math.min(best.k || 1, S.dice)));
          for (let guard = 0; guard < 20 && S.phase === 'move'; guard++) {
            const m = g.next();
            if (m.type === 'fork') { const o = m.options; g.pickFork(picks.length ? picks.shift() : o[Math.floor(rng() * o.length)].i); }
            if (m.type === 'fall') { stat.falls++; if (m.cost !== m.shown) stat.hidden++; }
            if (m.type === 'boo') stat.boo++;
            if (m.type === 'hop' && m.vine) stat.vine++;
            if (m.type === 'hop' && m.edge.bridge && m.edge.bridge !== 'in') stat.bridge++;
          }
          if (S.phase === 'arrive') {
            const before = p.crowns, a = g.arrive();
            if (a.crown && p.crowns > before) stat.crown.칸++;
            if (a.box) box(p.kind);
            if (a.hive) stat.hive++;
            if (a.lever) { stat.lever++; g.setLever(BRIDGE[Math.floor(rng() * 3)]); }
            if (a.bell) stat.bell++;
            if (a.duel) duel(a.duel);
          }
        }
      }
      check();
      if (S.phase !== 'over') g.nextTurn();
    }
  }
  if (S.phase !== 'over') fail(`200라운드 안에 안 끝남 (seed ${seed})`);
  return { rounds: S.round, ...stat, end: JSON.stringify(g.dump()) };
}

// 새로고침해도 이어지는지: 라운드·사건·차례마다 되살려 가며 한 판과 그냥 한 판의 끝이 글자 하나까지 같아야 함
{
  let same = 0; const n = Math.min(300, GAMES); for (let i = 0; i < n; i++) { const r = () => makeIslandRoute({ length: i % 2 ? 30 : 20, layout: i % LAYOUTS, luck: i % 4 < 2 ? 'L' : 'R' }), a = play(r(), 5000 + i), b = play(r(), 5000 + i, false, true); if (JSON.stringify(a) === JSON.stringify(b)) same++; else fail(`새로고침 뒤 달라짐 (seed ${5000 + i})`); }
  console.log(`새로고침하며 한 판 = 그냥 한 판: ${same}/${n}`);
}
for (const length of [20, 30]) {
  console.log(`\n== ${length}칸 판 ==`);
  for (let lay = 0; lay < LAYOUTS; lay++) {
    for (const luck of ['L', 'R']) { const r = makeIslandRoute({ length, layout: lay, luck });
    console.log(`배치 ${lay}${luck}: ${describe(r)}`);
    // 말판 모양 검사: 모든 칸이 출발에서 닿고, 제단 앞까지 이어짐
    const reach = new Set([r.start]), q = [r.start];
    while (q.length) { const a = q.shift(); for (const e of r.edges) if (e.from === a && !reach.has(e.to)) { reach.add(e.to); q.push(e.to); } }
    for (const n of r.nodes) if (!reach.has(n.id)) fail(`배치 ${lay}: 닿지 않는 칸 ${n.id} (${n.kind})`);
    for (const n of r.nodes) if ((n.kind === 'step' || n.kind === 'shelf') && n.fall_to == null) fail(`배치 ${lay}: 떨어질 자리 없음 ${n.id}`); }
  }
  const ends = [], tot = { falls: 0, boo: 0, hidden: 0, duel: 0, vine: 0, bridge: 0, hive: 0, lever: 0, bell: 0 }, crown = {}, events = {};
  for (let i = 0; i < GAMES; i++) {
    const s = play(makeIslandRoute({ length, layout: i % LAYOUTS, luck: i % 12 < 6 ? 'L' : 'R' }), 1000 + i, process.env.NODUEL === '1');
    ends.push(s.rounds);
    for (const k in tot) tot[k] += s[k];
    for (const k in s.crown) crown[k] = (crown[k] || 0) + s.crown[k];
    for (const k in s.events) events[k] = (events[k] || 0) + s.events[k];
  }
  ends.sort((a, b) => a - b);
  const pct = (q) => ends[Math.floor(ends.length * q)];
  const per = (x) => (x / GAMES).toFixed(1);
  const csum = Object.values(crown).reduce((a, b) => a + b, 0);
  console.log(`${GAMES}판: 끝 라운드 보통 ${pct(0.5)} (80%가 ${pct(0.1)}~${pct(0.9)}, 가장 느린 1% ${pct(0.99)})`);
  console.log(`판마다: 추락 ${per(tot.falls)}(낮은데 비싼 칸 ${per(tot.hidden)}) · 깜짝/오이 ${per(tot.boo)} · 대결 ${per(tot.duel)} · 덩굴 ${per(tot.vine)} · 다리 ${per(tot.bridge)} · 벌집 ${per(tot.hive)} · 레버 ${per(tot.lever)} · 종 ${per(tot.bell)}`);
  console.log(`왕관 출처: ${Object.entries(crown).map(([k, v]) => `${k} ${Math.round((v / csum) * 100)}%`).join(' · ')} | 사건: ${Object.entries(events).map(([k, v]) => `${k} ${per(v)}`).join(' · ')}`);
}
// 두 길의 성격: 체력 합이 비슷한지, 성격이 갈리는지, 구름·이정표
{
  let far = 0, ratio = [0, 0, 0, 0], n = 0; const avg = { luck: [0, 0], risk: [0, 0] };
  for (let i = 0; i < 600; i++) {
    const rt = makeIslandRoute({ length: 20, layout: i % 6, luck: i % 12 < 6 ? 'L' : 'R' }), g = createIslandGame(rt, CATS, { seed: i }), t = {};
    for (const s of ['L', 'R']) { let a = 0, prev = rt.start; for (const id of [...rt.main[s], rt.front]) { const e = rt.edges.find((q) => q.from === prev && q.to === id && !q.vine && !q.bridge), c = g.S.real[e.i]; a += c; ratio[c - 1]++; n++; prev = id; } t[s] = a; avg[rt.type[s]][0] += a; avg[rt.type[s]][1] += rt.main[s].length; }
    if (Math.abs(t.L - t.R) / ((t.L + t.R) / 2) > 0.1001) far++;
    if (g.S.fog.size !== rt.forks.reduce((a, f) => a + f.ways.reduce((b, w) => b + w.cells.length - 2, 0), 0)) fail('구름 칸 수가 다름');
  }
  console.log(`\n두 길: 안전 ${(avg.luck[1] / 600).toFixed(1)}칸 체력 합 ${(avg.luck[0] / 600).toFixed(1)} · 위험 ${(avg.risk[1] / 600).toFixed(1)}칸 체력 합 ${(avg.risk[0] / 600).toFixed(1)} · 10% 넘게 다른 판 ${far}/600 · 1/2/3/4칸 ${ratio.map((x) => Math.round(x / n * 100)).join('/')}%`); if (far > 12) fail('두 길의 체력 합이 너무 다름');
}
console.log(errors ? `\n오류 ${errors}개` : '\n오류 없음');
process.exit(errors ? 1 : 0);
