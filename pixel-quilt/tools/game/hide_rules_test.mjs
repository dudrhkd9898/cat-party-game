// 덤불 숨바꼭질 규칙 자동 시험: 컴퓨터 고양이끼리 N판. 실행: node tools/game/hide_rules_test.mjs [판 수]
import { createHide, hideBot, HIDE } from '../../src/game/hide-rules.js';
const GAMES = +(process.argv[2] || 400), KINDS = ['cheese', 'mack', 'berry', 'tux'];
let errs = 0, hunterWin = 0; const findT = [[], [], []], ev = {}, seenFrac = [], hiddenFrac = [];
const finds = [0, 0, 0, 0];
for (let g = 0; g < GAMES; g++) {
  const G = createHide(KINDS[0], KINDS.slice(1), { seed: 500 + g, grid: !!process.env.GRID }); const mem = Object.fromEntries(KINDS.map((k) => [k, {}]));
  let seen = 0, hid = 0, n = 0;
  while (!G.S.over) {
    const inputs = {}; for (const k of KINDS) inputs[k] = hideBot(G, k, mem[k]);
    G.step(1 / 60, inputs);
    for (const e of G.S.events) { ev[e.type] = (ev[e.type] || 0) + 1; if (e.type === 'find') findT[e.n - 1].push(G.S.t); }
    G.S.events.length = 0;
    if (G.S.t > HIDE.HEAD) { n++; if (G.kingShown()) seen++; if (G.S.players[0].hidden) hid++; }
    for (const p of G.S.players) if (![p.x, p.y, p.vx, p.vy].every(Number.isFinite) || Math.abs(p.x) > HIDE.W / 2 + 1e-6 || Math.abs(p.y) > HIDE.H / 2 + 1e-6) { errs++; if (errs < 5) console.log('✗', g, p.kind, p.x, p.y); }
    if (G.S.t > 61) { errs++; break; }
  }
  const r = G.result();
  if (!r.kingWin) hunterWin++;
  finds[r.total]++;
  seenFrac.push(seen / n); hiddenFrac.push(hid / n);
}
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
console.log(`판 ${GAMES} · 오류 ${errs} · 사냥꾼 승리 ${Math.round(hunterWin / GAMES * 100)}%`);
console.log(`찾은 횟수 0/1/2/3: ${finds.map((v) => Math.round(v / GAMES * 100) + '%').join(' / ')}`);
console.log(`찾은 시각 가운데: 1번째 ${med(findT[0]).toFixed(0)}초 · 2번째 ${med(findT[1]).toFixed(0)}초 · 3번째 ${med(findT[2]).toFixed(0)}초`);
console.log(`왕이 TV에 보인 시간 ${Math.round(med(seenFrac) * 100)}% · 덤불에 숨은 시간 ${Math.round(med(hiddenFrac) * 100)}%`);
console.log('판마다:', Object.entries(ev).map(([k, v]) => `${k} ${(v / GAMES).toFixed(1)}`).join(' · '));
