// 종이배 개울 경주 2판 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/boat_rules_test.mjs [판 수]
import { createBoat, boatBot, BOAT, makeCourse } from '../../src/game/boat-rules.js';
const GAMES = +(process.argv[2] || 100), KINDS = ['cheese', 'mack', 'berry', 'tux'];
let errs = 0;
// 코스가 스스로 겹치지 않는지(서로 먼 자리끼리 개울이 닿으면 안 됨, 갈림길·합류 근처는 뺌)
for (const side of [1, -1]) {
  const C = makeCourse(side), all = [];
  for (const p of C.paths) for (const q of p.pts) all.push({ ...q, pid: p.id, pr: C.prog({ path: p.id, q }) });
  let worst = 1e9;
  for (let i = 0; i < all.length; i += 4) for (let j = i + 4; j < all.length; j += 4) {
    const a = all[i], b = all[j]; if (Math.abs(a.pr - b.pr) < 12) continue;
    const d = Math.hypot(a.x - b.x, a.y - b.y) - a.hw - b.hw; if (d < worst) worst = d;
  }
  if (worst < 0.6) { errs++; console.log('✗ 코스 겹침', side, worst.toFixed(2)); }
  console.log(`코스(짧은 길 ${side > 0 ? '왼쪽' : '오른쪽'}): 큰길 ${C.LA.toFixed(0)}m + 갈림길 짧은 ${C.paths[1].len.toFixed(0)}·긴 ${C.paths[2].len.toFixed(0)}m + ${C.LB.toFixed(0)}m = ${C.LEN.toFixed(0)}m · 높이 ${C.paths[0].pts[0].z.toFixed(1)}m · 서로 가장 가까운 개울 사이 ${worst.toFixed(1)}m`);
}
const first = [], second = [], ev = {}, br = { 1: 0, 2: 0 }, brT = { 1: [], 2: [] }, timeout = [], gap = [], wins = [0, 0];
for (let g = 0; g < GAMES; g++) {
  const B = createBoat([[KINDS[0], KINDS[1]], [KINDS[2], KINDS[3]]], { seed: 700 + g });
  const mem = Object.fromEntries(KINDS.map((k) => [k, {}]));
  const took = [0, 0], fr = [{ 1: 0, 2: 0 }, { 1: 0, 2: 0 }];
  while (!B.S.over) {
    const inputs = {}; for (const k of KINDS) inputs[k] = boatBot(B, k, mem[k]);
    B.step(1 / 60, inputs);
    for (const e of B.S.events) ev[e.type] = (ev[e.type] || 0) + 1;
    B.S.events.length = 0;
    for (const b of B.S.boats) {
      if (![b.x, b.y, b.vx, b.vy, b.h].every(Number.isFinite)) { errs++; if (errs < 5) console.log('✗ 숫자', g); B.S.over = true; }
      if (b.path === 1 || b.path === 2) { fr[b.team][b.path]++; took[b.team] = fr[b.team][1] > fr[b.team][2] ? 1 : 2; }
      const L = B.C.locate(b.x, b.y, b.path); if (L.inside < -0.2 && b.air < B.S.t && !b.fly) { errs++; if (errs < 8) console.log('✗ 둑 밖', g, b.team, L.inside.toFixed(2), L.q.sec); }
    }
    if (B.S.t > BOAT.DUR + 1) { errs++; break; }
  }
  const r = B.result(); wins[r.winnerTeam]++;
  const ts = B.S.boats.map((b) => b.done).filter((t) => t >= 0).sort((a, b) => a - b);
  if (ts.length) first.push(ts[0]); { const L = B.S.boats.find((b) => b.done < 0 || b.done > ts[0]); if (L) gap.push(B.C.LEN - L.prog); }
  if (!r.finished.every(Boolean)) timeout.push(g);
  B.S.boats.forEach((b, i) => { if (took[i]) { br[took[i]]++; if (b.done >= 0) brT[took[i]].push(b.done); } });
}
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
console.log(`판 ${GAMES} · 오류 ${errs} · 1등 도착 가운데 ${med(first).toFixed(0)}초 (${Math.min(...first).toFixed(0)}~${Math.max(...first).toFixed(0)}) · 1등 도착 때 2등이 남은 거리 가운데 ${med(gap).toFixed(1)}m · 팀 승리 ${wins.join(':')}`);
console.log(`갈림길: 짧은 길 ${br[1]}번(도착 가운데 ${med(brT[1]).toFixed(0)}초) · 긴 길 ${br[2]}번(${med(brT[2]).toFixed(0)}초)`);
console.log('판마다:', Object.entries(ev).map(([k, v]) => `${k} ${(v / GAMES).toFixed(1)}`).join(' · '));
