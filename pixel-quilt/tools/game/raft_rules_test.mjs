// 바다 뗏목 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/raft_rules_test.mjs [판 수]
import { createRaft, raftBot, RAFT } from '../../src/game/raft-rules.js';
const GAMES = +(process.argv[2] || 300), KINDS = ['cheese', 'mack', 'berry', 'tux'];
let errs = 0; const lens = [], firstOut = [], tot = { bite: 0, bigHit: 0, smallHit: 0, waveHit: 0, ripHit: 0, hop: 0, bump: 0, pushHit: 0, splash: 0 };
const finalSize = []; const wins = Object.fromEntries(KINDS.map((k) => [k, 0])); let survivors = 0;
for (let g = 0; g < GAMES; g++) {
  const G = createRaft(KINDS, { seed: 1000 + g }); const mem = Object.fromEntries(KINDS.map((k) => [k, {}]));
  let first = null;
  while (!G.S.over) {
    const inputs = {}; for (const k of KINDS) inputs[k] = raftBot(G, k, mem[k]);
    G.step(1 / 60, inputs);
    for (const e of G.S.events) { if (tot[e.type] !== undefined) tot[e.type]++; if (e.type === 'splash' && first == null) first = G.S.t; }
    G.S.events.length = 0;
    for (const p of G.S.players) {
      if (![p.x, p.y, p.z, p.kx, p.ky].every(Number.isFinite)) { errs++; console.log('✗ 판', g, p.kind, '숫자 아님'); }
      if (p.ghost) { const b = G.box(), n = RAFT.GHOST_NEAR - 1e-6; const inIn = p.x > b.x0 - n && p.x < b.x1 + n && p.y > b.y0 - n && p.y < b.y1 + n; const out = p.x < b.x0 - RAFT.GHOST_SIDE - 1e-6 || p.x > b.x1 + RAFT.GHOST_SIDE + 1e-6 || p.y < b.y0 - RAFT.GHOST_FRONT - 1e-6 || p.y > b.y1 + RAFT.GHOST_BACK + 1e-6; if (inIn || out) { errs++; if (errs < 10) console.log('✗ 판', g, p.kind, '물귀신 자리', p.x.toFixed(2), p.y.toFixed(2)); } }
    }
    if (G.S.t > 61) { errs++; console.log('✗ 판', g, '안 끝남'); break; }
  }
  const r = G.ranking(); if (r.length !== 4 || new Set(r).size !== 4) { errs++; console.log('✗ 판', g, '등수', r); }
  wins[r[0]]++; lens.push(G.S.t); if (first != null) firstOut.push(first);
  survivors += G.S.players.filter((p) => !p.ghost && !p.out && p.sinkT < 0).length;
  const R = G.S.raft; finalSize.push(`${R.c1 - R.c0 + 1}×${R.r1 - R.r0 + 1}`);
}
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length * q)]; };
console.log(`판 ${GAMES} · 오류 ${errs}`);
console.log(`판 길이 가운데 ${med(lens).toFixed(0)}초 (10% ${pct(lens, 0.1).toFixed(0)} ~ 90% ${pct(lens, 0.9).toFixed(0)}) · 60초까지 간 판 ${lens.filter((t) => t >= 59.9).length}`);
console.log(`첫 탈락 가운데 ${med(firstOut).toFixed(0)}초 · 끝까지 버틴 고양이 판마다 ${(survivors / GAMES).toFixed(2)}`);
console.log('판마다:', Object.entries(tot).map(([k, v]) => `${k} ${(v / GAMES).toFixed(1)}`).join(' · '));
const fs = {}; for (const s of finalSize) fs[s] = (fs[s] || 0) + 1; console.log('끝날 때 뗏목 크기:', Object.entries(fs).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v}`).join(' · '));
console.log('1등:', Object.entries(wins).map(([k, v]) => `${k} ${Math.round(v / GAMES * 100)}%`).join(' · '));
