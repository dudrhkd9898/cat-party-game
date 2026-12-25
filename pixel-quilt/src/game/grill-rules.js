// 2대2 미니게임 "생선 꼬치 굽기" 규칙 (화면과 따로) — 첫 판 2026-12-25 (기획서 9장, 사용자 아이디어)
// - 팀마다 돌 화덕 하나. 한 명은 후 불어 불을 키우고, 한 명은 화면을 문질러 꼬치를 돌림. 30초에 자리를 서로 바꿈.
// - 불: 짧게 후 불면 확 커졌다가 천천히 줄어듦. 숨(air)이 있어서 내내 불지는 못함. 너무 세면 불똥이 튀어 생선에 탄 점. 바닷물을 부으면 확 줄어듦.
// - 생선은 몸을 여덟 쪽으로 나눠 불 쪽을 향한 쪽이 익음. cook 0 날것 → 1 노릇 → 1.6 부터 탐.
// - 접시에 올리기: 골고루 노릇 3점 · 덜 익거나 한쪽이 탐 1점 · 새까맣게 탐 0점. 반도 안 익었으면 못 올림(날생선만 자꾸 올리는 것 막기). 황금 참치는 점수 두 배, 익는 데 더 오래.
// - 갈매기 한 마리: 구운 생선이 걸리면 훔치러 옴. 둘 중 아무나 흔들어 쫓으면 상대 팀으로 날아감. 흔드는 동안은 자기 일을 못 함.
// - 입력: 부는 쪽 blow 0~1 · water 물 붓기 / 돌리는 쪽 spin 돌린 각(라디안) · take 올리기 / 둘 다 shakes 흔든 번 수
import { rng, clamp, clamp01, TAU } from './mini-util.js';

export const GRILL = { DUR: 60, SWAP: 30, SWAP_T: 2.2, N: 8, LOW: 0.14, FALL: 0.115, PUFF: 1.35, AIR: 1.1, REST: 0.62, HOT: 1.0, CAP: 1.18, SPARK: 0.42, BURN: 0.55, WATER: 0.5, WATER_CD: 1.1, COOK: 0.62, NEXT: 0.75, GOLD: [0.68, 1.55], KING_AT: [3, 7, 11], KING: 1.7, DRAG: 2.6,
  GULL: { FIRST: 13, GAP: [6, 10], FLY: 1.3, WAIT: 3.2, WAIT_MIN: 1.9, NEED: 6, HOPS: 3, STUN: 0.45 } };
const D = GRILL;

export function createGrill(kinds, { seed = 1, dur = 0, teams = null, roles = null } = {}) {
  const rand = rng(seed), DUR = dur || D.DUR, T = teams || [[kinds[0], kinds[1]], [kinds[2], kinds[3]]];
  const S = { seed, t: 0, dur: DUR, over: false, events: [], swap: 0, swapped: false, players: [], teams: [], gull: { at: 'away', t0: 0, to: null, from: null, next: Math.min(D.GULL.FIRST, DUR * 0.25), shake: 0, hops: 0, fish: null } }, ev = (type, o = {}) => S.events.push({ type, ...o });
  kinds.forEach((kind, i) => { const team = T.findIndex((q) => q.includes(kind)); S.players.push({ kind, i, team, role: roles?.[kind] || (T[team][0] === kind ? 'blow' : 'turn'), stun: 0, score: 0, busyT: -9 }); });
  const fish = (n) => ({ n, king: D.KING_AT.includes(n), a: 0, v: 0, c: Array(D.N).fill(0), spots: [], t0: S.t });
  T.forEach((m, i) => S.teams.push({ i, kinds: m, fire: 0.55, air: 1, blow: 0, hot: 0, waterT: -9, score: 0, n: 0, fish: fish(0), wait: 0, hung: [], puffs: 0 }));
  const who = (g, role) => S.players.find((p) => p.team === g.i && p.role === role);

  /** 다 구워졌는지: {gold 노릇한 쪽 몫, burnt 탄 쪽 몫, ready 올릴 수 있는지, pts 지금 올리면 받을 점수} */
  function grade(f) { let gold = 0, burnt = 0; for (const c of f.c) if (c > D.GOLD[1]) burnt++; else if (c >= D.GOLD[0]) gold++; gold /= D.N; burnt /= D.N; const q = burnt >= 0.6 ? 0 : gold >= 0.85 && !burnt && f.spots.length < 3 ? 3 : 1; return { gold, burnt, ready: gold + burnt >= 0.5, q, pts: q * (f.king ? 2 : 1) }; }
  /** 불 쪽(아래)을 향한 정도. k 번째 쪽의 방향 = 생선이 돈 각 + k/8 바퀴, 0 = 아래 */
  const face = (f, k) => Math.max(0, Math.cos(f.a + k / D.N * TAU)) ** 1.4;

  function step(dt, inputs = {}) {
    if (S.over) return; const old = S.t;
    if (S.swap > 0) { S.swap -= dt; for (const g of S.teams) g.blow = 0; if (S.swap <= 0) { S.swap = 0; ev('swapped'); } return; }      // 자리 바꾸는 동안은 시계도 불도 멈춤
    S.t += dt; if (!S.swapped && old < DUR * D.SWAP / D.DUR && S.t >= DUR * D.SWAP / D.DUR) { S.swapped = true; S.swap = D.SWAP_T; for (const p of S.players) p.role = p.role === 'blow' ? 'turn' : 'blow'; for (const g of S.teams) if (g.fish) g.fish.v = 0; ev('swap'); return; }
    const G = S.gull; let shook = 0;
    for (const p of S.players) { p.stun = Math.max(0, p.stun - dt); const n = inputs[p.kind]?.shakes || 0; if (n && G.to === p.team && (G.at === 'sit' || G.at === 'come')) { p.stun = D.GULL.STUN; p.busyT = S.t; if (G.at === 'sit') shook += n; } }
    for (const g of S.teams) {
      const b = who(g, 'blow'), r = who(g, 'turn'), qb = b.stun ? {} : inputs[b.kind] || {}, qr = r.stun ? {} : inputs[r.kind] || {};
      // 불기: 숨이 남은 동안만
      let bl = clamp01(qb.blow || 0); if (g.gasp) { bl = 0; if (g.air > 0.45) g.gasp = false; } if (bl > 0.05) { if (!g.blow) { g.puffs++; ev('puff', { team: g.i, who: b.kind }); } g.air -= dt / D.AIR * (0.45 + 0.55 * bl); if (g.air <= 0) { g.air = 0; g.gasp = true; ev('gasp', { team: g.i, who: b.kind }); } } else { bl = 0; g.air = Math.min(1, g.air + dt * D.REST); } g.blow = bl;
      if (qb.water && S.t - g.waterT > D.WATER_CD) { g.waterT = S.t; g.fire = Math.max(0.05, g.fire - D.WATER); g.hot = 0; ev('water', { team: g.i, who: b.kind }); }
      g.fire = clamp(g.fire + bl * D.PUFF * (1 - g.fire * 0.55) * dt - (g.fire > D.LOW ? D.FALL * (0.55 + 0.75 * g.fire) * dt : -0.02 * dt), 0, D.CAP);
      const f = g.fish;
      if (!f) { g.wait -= dt; if (g.wait <= 0) { g.n++; g.fish = fish(g.n); ev('next', { team: g.i, king: g.fish.king }); } g.hot = 0; continue; }
      // 돌리기: 문지른 만큼 돌고, 손을 떼도 조금 더 돎
      const s = clamp(qr.spin || 0, -1.2, 1.2); if (s) { f.v += (s / dt - f.v) * Math.min(1, dt * 22); r.busyT = S.t; } else f.v *= Math.exp(-dt * D.DRAG); f.v = clamp(f.v, -14, 14); f.a = (f.a + f.v * dt) % TAU; if (Math.abs(f.v) > 0.6) g.crank = S.t;
      const heat = D.COOK * (0.12 + 1.15 * g.fire ** 1.15) / (f.king ? D.KING : 1); let burnt = false; for (let k = 0; k < D.N; k++) { const was = f.c[k]; f.c[k] = Math.min(2.4, was + face(f, k) * heat * dt); if (was <= D.GOLD[1] && f.c[k] > D.GOLD[1]) burnt = true; } if (burnt) ev('burn', { team: g.i });
      // 불똥
      if (g.fire > D.HOT) { g.hot += dt; if (g.hot > D.SPARK) { g.hot -= D.SPARK; let k = 0, m = -1; for (let j = 0; j < D.N; j++) { const v = face(f, j) + rand() * 0.5; if (v > m) { m = v; k = j; } } f.c[k] += D.BURN * 0.35; f.spots.push([rand.range(-0.6, 0.6), (k + rand.range(-0.4, 0.4)) / D.N]); ev('spark', { team: g.i }); } } else g.hot = Math.max(0, g.hot - dt * 2);
      if (qr.take) { const q = grade(f); if (!q.ready) { if (S.t - (g.nope ?? -9) > 0.4) { g.nope = S.t; ev('raw', { team: g.i, who: r.kind }); } } else { const h = { id: `${g.i}-${f.n}`, q: q.q, pts: q.pts, king: f.king, c: f.c.slice(), a: f.a, spots: f.spots, t: S.t }; g.score += q.pts; r.score += q.pts; b.score += q.pts * 0.8; g.hung.push(h); g.fish = null; g.wait = D.NEXT; ev('take', { team: g.i, who: r.kind, pts: q.pts, q: q.q, king: f.king }); } }
    }
    // 갈매기
    const L = D.GULL, u = S.t - G.t0, good = (i) => S.teams[i].hung.filter((h) => h.pts > 0 && S.t - h.t > 0.9), go = (to, from) => { Object.assign(G, { at: 'come', t0: S.t, to, from, shake: 0, fish: null }); ev('gull', { team: to, hop: G.hops }); }, leave = () => { G.next = S.t + rand.range(...L.GAP); G.from = G.to; G.at = 'leave'; G.t0 = S.t; G.hops = 0; };
    if (G.at === 'leave') { if (u > 1.4) { G.at = 'away'; G.fish = null; } }
    else if (G.at === 'away') { if (S.t > G.next && S.t < DUR - 6) { const c = [0, 1].filter((i) => good(i).length); if (!c.length) G.next = S.t + 1.5; else { const lead = S.teams[0].score === S.teams[1].score ? rand.pick([0, 1]) : S.teams[0].score > S.teams[1].score ? 0 : 1, to = c.length < 2 ? c[0] : rand() < 0.75 ? lead : 1 - lead; G.hops = 0; go(to, null); } } }
    else if (G.at === 'come') { if (u >= L.FLY) { G.at = 'sit'; G.t0 = S.t; G.wait = Math.max(L.WAIT_MIN, L.WAIT - G.hops * 0.3); ev('sit', { team: G.to }); } }
    else if (G.at === 'sit') {
      G.shake += shook; if (shook) ev('shoo', { team: G.to });
      if (G.shake >= L.NEED) { const o = 1 - G.to; ev('flee', { team: G.to }); if (G.hops < L.HOPS && good(o).length) { G.hops++; go(o, G.to); } else leave(); }
      else if (u >= G.wait) { const A = good(G.to).sort((a, b) => b.pts - a.pts || b.t - a.t), h = A[0], g = S.teams[G.to]; if (h) { g.hung.splice(g.hung.indexOf(h), 1); g.score -= h.pts; G.fish = h; ev('steal', { team: G.to, pts: h.pts, king: h.king }); } leave(); }
    }
    if (S.t >= DUR) { S.over = true; ev('end'); }
  }
  function result() { const [a, b] = S.teams, sum = (g) => g.hung.filter((h) => h.q === 3).length, w = a.score !== b.score ? (a.score > b.score ? 0 : 1) : sum(a) !== sum(b) ? (sum(a) > sum(b) ? 0 : 1) : seed & 1, P = (k) => S.players.find((p) => p.kind === k).score, win = [...T[w]].sort((x, y) => P(y) - P(x)); return { winnerTeam: w, win, lose: [...T[1 - w]], mvp: win[0], score: [a.score, b.score] }; }
  return { S, step, grade, face, who, result, rank: () => { const r = result(); return [...r.win, ...r.lose]; } };
}

// ───────── 컴퓨터 고양이 ─────────
export const GRILL_BOT = { LOW: [0.42, 0.58], PUFF: [0.28, 0.62], SPIN: [1.5, 2.6], LAPSE: 0.16, SEE: [0.25, 0.9], SHAKE: [3.6, 5.6], REACT: [0.45, 1.2] };
export function grillBot(G, kind, m) {
  const { S } = G, p = S.players.find((q) => q.kind === kind), g = S.teams[p.team], t = S.t, B = GRILL_BOT, q = { blow: 0, water: false, spin: 0, take: false, shakes: 0 }, dt = 1 / 60; m.r ??= rng((p.i + 5) * 7411 + S.seed * 977); const R = m.r; if (S.swap > 0) { m.spin = null; return q; }
  // 갈매기: 돌리는 쪽이 더 자주 쫓음
  const U = S.gull; if (U.at === 'sit' && U.to === p.team) { if (m.sit !== U.t0) { m.sit = U.t0; m.go = R() < (p.role === 'turn' ? 0.72 : 0.6) ? t + R.range(...B.REACT) : 1e9; m.rate = R.range(...B.SHAKE); m.nx = 0; } if (t > m.go) { if (t > m.nx) { m.nx = t + 1 / m.rate; q.shakes = 1; } return q; } }
  if (p.role === 'blow') {
    if (g.fire > 0.97 && !m.wt) m.wt = t + R.range(0.25, 0.9); if (m.wt && t > m.wt) { m.wt = 0; if (g.fire > 0.9) q.water = true; }
    if (m.till > t) { q.blow = m.pow; return q; } if (g.fire < (m.low ??= R.range(...B.LOW)) && t > (m.next || 0)) { m.till = t + R.range(...B.PUFF); m.pow = R.range(0.7, 1); m.next = m.till + R.range(0.35, 1.0); m.low = R.range(...B.LOW); } return q;
  }
  const f = g.fish; if (!f) { m.see = 0; return q; }
  if (t > (m.till2 || 0)) { m.till2 = t + R.range(0.7, 2.2); m.spin = R() < B.LAPSE ? 0 : R.range(...B.SPIN); }
  // 덜 익은 쪽이 아래로 오면 조금 천천히
  let raw = 0, k0 = 0; f.c.forEach((c, k) => { if (k === 0 || c < raw) { raw = c; k0 = k; } }); const slow = raw < 0.5 ? 1 : 1 - 0.55 * G.face(f, k0); q.spin = m.spin * slow * dt;
  const v = G.grade(f); if (v.q === 3 || v.burnt >= 0.25) { if (!m.see) m.see = t + R.range(...B.SEE); if (t > m.see && v.ready) { q.take = true; m.see = 0; } } else if (m.see && t > m.see + 1) m.see = 0; return q;
}
