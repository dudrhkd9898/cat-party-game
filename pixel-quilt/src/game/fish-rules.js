// 2대2 미니게임 "물고기 선별 기계" 규칙 (2026-12-20 첫 판, 회색 기본 도형 시험판). 기획서 9장.
// 화면과 따로 둠(진짜 TV + 휴대폰 연결에도 그대로 쓸 것). 털뭉치 미로 쟁반(maze-rules.js)을 바꾼 게임.
// - 팀마다 기계 하나: 관절 위 쟁반을 고양이 둘이 레버로 기울임(한 명 좌우 x, 한 명 앞뒤 y, 판마다 무작위).
// - 위 깔때기에서 둥근 물고기가 하나씩 떨어짐. 생선 구멍(바구니로 이어짐)에 넣으면 1마리 얻고,
//   기계가 "덜컹 철컥!" 하며 안의 칸막이·구멍 자리가 바뀐 뒤 다음 물고기가 떨어짐.
//   검은 구멍에 빠지면 바다로 퐁당(놓침) → 같은 칸막이에서 새 물고기.
// - 칸막이는 미로(칸 5×4), 작은 비탈 칸 1개(물고기가 한쪽으로 쏠림), 톱니 회전문 1개(밀면 빙글).
// - 톱니 회전문은 모터로 저절로 돎(2026-12-20): 물고기를 밀어 보내기도, 밀어내기도 함. 단계가 오를수록 빨라짐.
// - 단계(= 지금까지 넣은 수 + 1, 2026-12-20): 1단계 = 다 멈춤, 2단계 = 검은 구멍 1개가 좌우·앞뒤로 오감,
//   3단계 = 구멍 2개 + 미닫이 칸막이 1개, 4단계부터 = 검은 구멍 모두 + 미닫이 칸막이 2개.
// - 30초에 기계가 더 고장남: 3초 동안 덜덜 떨림(두 팀 동시) → 떨림이 끝나면 팀마다 두 고양이의 좌우/앞뒤 레버가 서로 바뀜(2026-12-20).
// - 바닥 칸(2026-12-20): 2단계부터 얼음 칸(미끄러움)·해초 칸(끈적, 느려짐), 3단계부터 자석 칸(4초마다 1초 동안 끌어당김).
// - 냥!: 둘이 0.3초 안에 같이 누르면 쟁반을 톡 쳐서 물고기가 잠깐 뜸(구멍을 건너뜀).
// - 4단계부터 색깔 구멍(2026-12-20): 생선 구멍이 색깔별로 여럿(4단계 2가지, 5단계부터 3가지), 물고기도 색·모양이 다름.
//   같은 색 구멍에 넣어야 1마리, 다른 색 생선 구멍에 넣으면 1마리 감점(0 아래로는 안 내려감). 단계는 맞게 넣은 수로만 오름.
// - 20초 남았을 때 폭풍(2026-12-20): 무작위 방향으로 2~5초 동안 갑판이 기울어짐(두 팀 같은 방향·같은 시간).
// - 90초(2026-12-20, 60초에서 늘림) 동안 많이 얻은 팀 승리. 두 팀 모두 n번째 물고기는 같은 칸막이(공평하게).
// 좌표: 쟁반 가운데가 (0,0), x 오른쪽, y 뒤쪽(화면 위쪽). 단위 m.

export const FISH = {
  DUR: 90, TW: 2.2, TH: 1.5, NX: 5, NY: 4, R: 0.06,   // 쟁반 2.2×1.5m, 칸 5×4, 둥근 물고기 반지름
  ACC: 1.3, TILT_RATE: 3.2, FRICTION: 0.7, MAX_V: 0.8, BOUNCE: 0.35,
  HOP_WIN: 0.3, HOP_T: 0.45, HOP_CD: 1.2,
  DROP_T: 0.5,         // 깔때기에서 떨어져 쟁반에 닿기까지
  LOST_T: 1.0,         // 퐁당 뒤 새 물고기까지
  CATCH_T: 0.8,        // 얻은 뒤 칸막이가 바뀌고 다음 물고기까지
  HOLE_IN: 0.5, GOLD_R: 0.1, BLACK_R: 0.075, BLACKS: 4,
  EXTRA_OPEN: 0.5,    // 미로에서 더 뚫는 칸막이 몫(길이 여러 갈래가 되게)
  RAMP_A: 0.5,         // 비탈 칸에서 쏠리는 가속(m/s²), 끝까지 기울인 ACC의 약 0.4배
  ICE_FRICTION: 0.12, ICE_ACC: 1.3,   // 얼음 칸: 거의 안 멈춤, 기울기에 더 민감
  WEED_FRICTION: 4.5, WEED_V: 0.3,    // 해초 칸: 빨리 멈춤, 최고 빠르기 제한
  MAG_EVERY: 4, MAG_ON: 1, MAG_A: 1.8, MAG_R: 0.6,   // 자석 칸: 4초마다 1초 동안, 0.6m 안의 물고기를 칸 가운데로 끌어당김
  GEAR_L: 0.16, GEAR_T: 0.012, GEAR_W: 1.1, GEAR_W_UP: 0.25, GEAR_NEAR: 0.45,   // 톱니 회전문: 팔 길이·두께·저절로 도는 빠르기(rad/s)·단계마다 더함(4단계까지)
  HOLE_W: 0.9, MOVE_W_UP: 0.15, SLIDE_W: 0.8,   // 움직이는 구멍·미닫이 칸막이 빠르기(rad/s), 단계마다 더함
  BREAK_AT: 30, BREAK_T: 3, SHAKE_A: 1.1,   // 30초에 3초 동안 덜덜(물고기에 무작위로 가해지는 가속)
  STORM_LEFT: 20, STORM_MIN: 2, STORM_MAX: 5, STORM_TILT: 0.8,   // 남은 20초 동안 폭풍: 무작위 방향으로 2~5초씩 방향을 바꿔 가며 끝까지, 끝까지 기울인 것의 0.8배만큼 갑판이 기울어짐
  COLOR_AT: 3, COLOR3_AT: 4,   // 색깔 구멍: stage(맞게 넣은 수) 3 = 4단계부터 2가지, 4 = 5단계부터 3가지
  WT: 0.03,            // 칸막이 두께
};
export const CW = FISH.TW / FISH.NX, CH = FISH.TH / FISH.NY;
export const cellCenter = (i, j) => [-FISH.TW / 2 + CW * (i + 0.5), -FISH.TH / 2 + CH * (j + 0.5)];
export const cellOf = (x, y) => [Math.max(0, Math.min(FISH.NX - 1, Math.floor((x + FISH.TW / 2) / CW))), Math.max(0, Math.min(FISH.NY - 1, Math.floor((y + FISH.TH / 2) / CH)))];

function mulberry(seed) { let s = seed >>> 0; return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/**
 * 칸막이 한 판: 미로 + 구멍 + 비탈 + 회전문.
 * v[i][j] = (i,j)와 (i+1,j) 사이 칸막이, h[i][j] = (i,j)와 (i,j+1) 사이 칸막이.
 */
export function makeLayout(seed, stage = 0) {
  const rng = mulberry(seed), { NX, NY } = FISH;
  const v = Array.from({ length: NX - 1 }, () => Array(NY).fill(true));
  const h = Array.from({ length: NX }, () => Array(NY - 1).fill(true));
  // 미로(되돌아가며 파기) → 모든 칸이 이어짐
  const seen = new Set(), stack = [[Math.floor(rng() * NX), Math.floor(rng() * NY)]];
  seen.add(stack[0].join());
  while (stack.length) {
    const [i, j] = stack[stack.length - 1];
    const nb = [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < NX && b < NY && !seen.has(`${a},${b}`));
    if (!nb.length) { stack.pop(); continue; }
    const [a, b] = nb[Math.floor(rng() * nb.length)];
    if (a !== i) v[Math.min(a, i)][j] = false; else h[i][Math.min(b, j)] = false;
    seen.add(`${a},${b}`); stack.push([a, b]);
  }
  // 남은 칸막이 몇 개를 더 뚫어서 길을 여러 갈래로
  for (const row of v) for (let j = 0; j < NY; j++) if (row[j] && rng() < FISH.EXTRA_OPEN) row[j] = false;
  for (const row of h) for (let j = 0; j < NY - 1; j++) if (row[j] && rng() < FISH.EXTRA_OPEN) row[j] = false;
  const open = (i, j, a, b) => (a !== i ? !v[Math.min(a, i)][j] : !h[i][Math.min(b, j)]);
  const nbrs = (i, j) => [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < NX && b < NY && open(i, j, a, b));
  const bfs = (from) => { const d = new Map([[from.join(), 0]]), q = [from]; while (q.length) { const c = q.shift(); for (const n of nbrs(...c)) if (!d.has(n.join())) { d.set(n.join(), d.get(c.join()) + 1); q.push(n); } } return d; };
  // 생선 구멍(금 테) 칸, 물고기가 떨어지는 칸(멀리)
  // 4단계부터 색깔별 생선 구멍 여럿: 서로 두 칸 넘게 떨어지게
  const nK = stage >= FISH.COLOR3_AT ? 3 : stage >= FISH.COLOR_AT ? 2 : 1;
  const golds = [[Math.floor(rng() * NX), Math.floor(rng() * NY)]];
  const dgs = [bfs(golds[0])];
  const cells = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) cells.push([i, j]);
  const minD = (c) => Math.min(...dgs.map((d) => d.get(c.join()) ?? 0));
  while (golds.length < nK) {
    const cand = cells.filter((c) => minD(c) >= 3), pool2 = cand.length ? cand : cells.filter((c) => minD(c) >= 2);
    const c = pool2[Math.floor(rng() * pool2.length)]; golds.push(c); dgs.push(bfs(c));
  }
  const gold = golds[0];
  const need = nK > 1 ? 3 : 4;
  const far = cells.filter((c) => minD(c) >= need);
  const pool = far.length ? far : [...cells].sort((a, b) => minD(b) - minD(a)).slice(0, 3);
  const drop = pool[Math.floor(rng() * pool.length)];
  const used = new Set([...golds.map((c) => c.join()), drop.join()]);
  const freeCell = () => { for (let k = 0; k < 200; k++) { const c = [Math.floor(rng() * NX), Math.floor(rng() * NY)]; if (!used.has(c.join())) { used.add(c.join()); return c; } } return null; };
  // 검은 구멍: 칸 가운데가 아니라 한쪽 귀퉁이 쪽(옆으로 돌아갈 틈이 있게)
  const holes = golds.map((c, k) => ({ ...xy(c), r: FISH.GOLD_R, gold: true, kind: k, cell: c }));
  for (let n = 0; n < FISH.BLACKS; n++) {
    const c = freeCell(); if (!c) break;
    const [cx, cy] = cellCenter(...c), sx = rng() < 0.5 ? -1 : 1, sy = rng() < 0.5 ? -1 : 1;
    holes.push({ x: cx + sx * (CW / 2 - FISH.BLACK_R - 0.05), y: cy + sy * (CH / 2 - FISH.BLACK_R - 0.05), r: FISH.BLACK_R, cell: c });
  }
  // 비탈 칸: 물고기가 한쪽으로 쏠림
  // 바닥 칸: 2단계(stage 1)부터 얼음·해초, 3단계부터 자석
  const tiles = [];
  for (const kind of [stage >= 1 && 'ice', stage >= 1 && 'weed', stage >= 2 && 'mag'].filter(Boolean)) { const c = freeCell(); if (c) tiles.push({ cell: c, kind, x: cellCenter(...c)[0], y: cellCenter(...c)[1], ph: rng() * FISH.MAG_EVERY }); }
  const rc = freeCell(), dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const ramp = rc ? { cell: rc, dir: dirs[Math.floor(rng() * 4)] } : null;
  // 톱니 회전문: 뚫린 칸막이 자리 중 하나(떨어지는 칸·생선 구멍 칸 둘레는 피함)
  const gaps = [];
  for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NY; j++) if (!v[i][j]) gaps.push({ i, j, a: [i, j], b: [i + 1, j], vert: true });
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY - 1; j++) if (!h[i][j]) gaps.push({ i, j, a: [i, j], b: [i, j + 1], vert: false });
  const okGap = gaps.filter((g) => ![g.a, g.b].some((c) => golds.some((q) => q.join() === c.join()) || c.join() === drop.join()));
  const gg = okGap.length ? okGap[Math.floor(rng() * okGap.length)] : null;
  const st = Math.min(stage, 3);
  const gear = gg ? { x: gg.vert ? -FISH.TW / 2 + CW * (gg.i + 1) : cellCenter(gg.i, gg.j)[0], y: gg.vert ? cellCenter(gg.i, gg.j)[1] : -FISH.TH / 2 + CH * (gg.j + 1), a: rng() * Math.PI / 2, w: (rng() < 0.5 ? -1 : 1) * (FISH.GEAR_W + FISH.GEAR_W_UP * st), gap: gg } : null;
  // 단계가 오를수록 움직이는 검은 구멍: 칸 안에서 같은 변을 따라 이쪽 귀퉁이 ↔ 저쪽 귀퉁이
  const blacks = holes.filter((hh) => !hh.gold), nMove = stage >= 3 ? blacks.length : Math.min(stage, blacks.length);
  for (const hh of blacks.slice(0, nMove)) {
    const [cx, cy] = cellCenter(...hh.cell), ax = rng() < 0.5 ? 'x' : 'y';
    hh.move = { ax, c: ax === 'x' ? cx : cy, amp: (ax === 'x' ? CW : CH) / 2 - FISH.BLACK_R - 0.05, w: FISH.HOLE_W + FISH.MOVE_W_UP * st, ph: rng() * Math.PI * 2 };
  }
  // 회전문 바로 옆에 빠지는 구멍이 있으면 그쪽으로 물고기를 쓸어 넣지 않게 도는 방향을 정함(화면 기준)
  // 왼쪽 아래 → 시계 방향, 오른쪽 아래 → 반시계, 왼쪽 위 → 반시계, 오른쪽 위 → 시계. w > 0 = 반시계(위에서 볼 때)
  if (gear) {
    let near = null, nd = FISH.GEAR_NEAR;
    for (const hh of holes) if (!hh.gold) {
      // 움직이는 구멍은 오가는 길에서 회전문에 가장 가까운 자리로 봄
      let px = hh.x, py = hh.y;
      if (hh.move) { const lo = hh.move.c - hh.move.amp, hi = hh.move.c + hh.move.amp; if (hh.move.ax === 'x') px = Math.max(lo, Math.min(hi, gear.x)); else py = Math.max(lo, Math.min(hi, gear.y)); }
      const d = Math.hypot(px - gear.x, py - gear.y); if (d < nd) { nd = d; near = { x: px, y: py }; }
    }
    if (near) { const s = (near.x - gear.x) * (near.y - gear.y); if (Math.abs(s) > 1e-6) gear.w = -Math.sign(s) * Math.abs(gear.w); }
  }
  // 칸막이 상자(가운데 + 반폭)
  const WT = FISH.WT, walls = [
    { x: 0, y: -FISH.TH / 2, hx: FISH.TW / 2, hy: WT / 2, rim: true }, { x: 0, y: FISH.TH / 2, hx: FISH.TW / 2, hy: WT / 2, rim: true },
    { x: -FISH.TW / 2, y: 0, hx: WT / 2, hy: FISH.TH / 2, rim: true }, { x: FISH.TW / 2, y: 0, hx: WT / 2, hy: FISH.TH / 2, rim: true },
  ];
  for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NY; j++) if (v[i][j]) walls.push({ x: -FISH.TW / 2 + CW * (i + 1), y: cellCenter(i, j)[1], hx: WT / 2, hy: CH / 2 + WT / 2 });
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY - 1; j++) if (h[i][j]) walls.push({ x: cellCenter(i, j)[0], y: -FISH.TH / 2 + CH * (j + 1), hx: CW / 2 + WT / 2, hy: WT / 2 });
  // 미닫이 칸막이: 뚫린 길 위에서 변의 절반 길이 칸막이가 이쪽 끝 ↔ 저쪽 끝으로 미끄러짐(늘 절반은 열림)
  const nSlide = stage >= 3 ? 2 : stage >= 2 ? 1 : 0;
  const slideGaps = okGap.filter((g) => g !== gg).sort(() => rng() - 0.5).slice(0, nSlide);
  for (const g of slideGaps) {
    const len = (g.vert ? CH : CW) / 2;
    const x = g.vert ? -FISH.TW / 2 + CW * (g.i + 1) : cellCenter(g.i, g.j)[0], y = g.vert ? cellCenter(g.i, g.j)[1] : -FISH.TH / 2 + CH * (g.j + 1);
    walls.push({ x, y, hx: g.vert ? WT / 2 : len / 2, hy: g.vert ? len / 2 : WT / 2, slide: { ax: g.vert ? 'y' : 'x', c: g.vert ? y : x, amp: len / 2, w: FISH.SLIDE_W + FISH.MOVE_W_UP * st, ph: rng() * Math.PI * 2 } });
  }
  return { v, h, walls, holes, gold, golds, nK, drop, ramp, gear, tiles, nbrs, bfs, seed, stage };
  function xy(c) { const [x, y] = cellCenter(...c); return { x, y }; }
}

/** 물고기가 있는 칸에서 생선 구멍 칸까지 갈 다음 칸(검은 구멍·비탈 칸은 조금 돌아가더라도 피함) */
export function nextCell(L, from, kind = 0) {
  const tgt = (L.golds || [L.gold])[kind] || L.gold;
  const key = (c) => c.join(), goal = key(tgt);
  const cost = (c) => 1 + (L.holes.some((hh) => (!hh.gold || hh.kind !== kind) && hh.cell && key(hh.cell) === key(c)) ? 1.5 : 0) + (L.ramp && key(L.ramp.cell) === key(c) ? 0.8 : 0) + ((L.tiles || []).some((t) => key(t.cell) === key(c)) ? 0.6 : 0);
  const dist = new Map([[key(from), 0]]), prev = new Map(), open = [from];
  while (open.length) {
    open.sort((a, b) => dist.get(key(a)) - dist.get(key(b)));
    const c = open.shift(); if (key(c) === goal) break;
    for (const n of L.nbrs(...c)) { const nd = dist.get(key(c)) + cost(n); if (nd < (dist.get(key(n)) ?? 1e9)) { dist.set(key(n), nd); prev.set(key(n), c); open.push(n); } }
  }
  if (!dist.has(goal)) return null;
  let c = tgt; const path = [c];
  while (key(c) !== key(from)) { c = prev.get(key(c)); path.unshift(c); }
  return path;
}

/** 움직이는 구멍·미닫이 칸막이를 시각 t의 자리로(같은 칸막이를 두 팀이 같이 써도 시각만으로 정해지므로 같음) */
/** 자석이 켜져 있는가(칸마다 시작 시각이 조금씩 다름) */
/** 이 물고기가 들어가야 할 생선 구멍 */
export const targetHole = (L, kind = 0) => L.holes.find((hh) => hh.gold && hh.kind === kind) || L.holes[0];
/** 구멍이 이 물고기에게 나쁜 구멍인가(검은 구멍 또는 다른 색 생선 구멍) */
export const badHole = (hh, kind = 0) => !hh.gold || hh.kind !== kind;
/** 폭풍 기울기 [x, y](끝까지 기울인 것 = 1). 남은 20초 동안 무작위 방향의 기울임이 2~5초씩 이어지고,
 *  방향이 바뀔 때는 0.5초 동안 앞 방향에서 새 방향으로 서서히 넘어감(첫 기울임은 0에서) */
export function stormTilt(S) {
  const st = S.storm; if (!st || S.t < st.at) return [0, 0];
  let k = st.gusts.length - 1; while (k > 0 && st.gusts[k].t0 > S.t) k--;
  const g = st.gusts[k], p = k > 0 ? st.gusts[k - 1] : { dx: 0, dy: 0 };
  const u = Math.min(1, (S.t - g.t0) / 0.5), e = u * u * (3 - 2 * u);
  return [(p.dx + (g.dx - p.dx) * e) * FISH.STORM_TILT, (p.dy + (g.dy - p.dy) * e) * FISH.STORM_TILT];
}
export const magnetOn = (tile, t) => ((t + tile.ph) % FISH.MAG_EVERY) >= FISH.MAG_EVERY - FISH.MAG_ON;

export function moveParts(L, t) {
  for (const hh of L.holes) if (hh.move) hh[hh.move.ax] = hh.move.c + hh.move.amp * Math.sin(hh.move.w * t + hh.move.ph);
  for (const w of L.walls) if (w.slide) w[w.slide.ax] = w.slide.c + w.slide.amp * Math.sin(w.slide.w * t + w.slide.ph);
}

/**
 * @param {string[][]} teams [[a,b],[c,d]] 고양이 이름
 */
/** roles({고양이: 'x'|'y'}): 서로 정한 레버. 없으면 팀마다 무작위 */
export function createFish(teams, { seed = 1, dur = FISH.DUR, roles = {} } = {}) {
  const rng = mulberry(seed);
  const layouts = [];
  const layoutAt = (n) => (layouts[n] ??= makeLayout(seed * 31 + n * 7919 + 3, n));   // n번째 물고기 칸막이(두 팀 같음, n = 단계 - 1)
  const S = { t: 0, dur, over: false, winner: -1, events: [], players: [], trays: [], broken: false };
  const kindOf = (st, n, nK) => (nK > 1 ? Math.floor(mulberry(seed * 53 + st * 977 + n * 131 + 7)() * nK) : 0);   // 두 팀 같은 순서
  teams.forEach((tm, ti) => {
    let xFirst = rng() < 0.5; if (roles[tm[0]]) xFirst = roles[tm[0]] === 'x';
    tm.forEach((k, i) => S.players.push({ kind: k, team: ti, axis: (i === 0) === xFirst ? 'x' : 'y', inp: 0, press: -9, good: 0, total: 0, caught: 0 }));
    const L = layoutAt(0);
    S.trays.push({ team: ti, tx: 0, ty: 0, score: 0, stage: 0, spawns: 0, wrong: 0, L, gear: L.gear && { ...L.gear }, fish: null, dropAt: 0.3, fallT: -9, hopT: -9, hopCd: -9, shake: [0, 0] });
  });
  { // 폭풍: 끝날 때까지 기울임을 줄줄이 미리 정함(두 팀 같음). 새 방향은 앞 방향과 60° 넘게 다르게
    const at = dur - FISH.STORM_LEFT, gusts = []; let t = at, a = rng() * Math.PI * 2;
    while (t < dur) { gusts.push({ t0: t, len: 0, dx: Math.cos(a), dy: Math.sin(a) }); const len = FISH.STORM_MIN + rng() * (FISH.STORM_MAX - FISH.STORM_MIN); gusts[gusts.length - 1].len = len; t += len; a += Math.PI / 3 + rng() * (Math.PI * 4 / 3); }
    S.storm = { at, gusts, next: 0 };
  }
  const ev = (e) => S.events.push(e);
  const spawn = (tr) => { const [x, y] = cellCenter(...tr.L.drop), kind = kindOf(tr.stage, tr.spawns++, tr.L.nK); tr.fish = { x, y, vx: 0, vy: 0, kind, landAt: S.t + FISH.DROP_T }; tr.dropAt = -1; ev({ type: 'drop', team: tr.team, x, y, kind }); };

  function collideWalls(b, L, team) {
    const r = FISH.R;
    for (const w of L.walls) {
      const cx = Math.max(w.x - w.hx, Math.min(w.x + w.hx, b.x)), cy = Math.max(w.y - w.hy, Math.min(w.y + w.hy, b.y));
      let dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
      if (d >= r) continue;
      if (d < 1e-6) { const ox = w.hx - Math.abs(b.x - w.x), oy = w.hy - Math.abs(b.y - w.y); if (ox < oy) { dx = Math.sign(b.x - w.x) || 1; dy = 0; } else { dx = 0; dy = Math.sign(b.y - w.y) || 1; } d = 0; } else { dx /= d; dy /= d; }
      b.x += dx * (r - d); b.y += dy * (r - d);
      const vn = b.vx * dx + b.vy * dy;
      if (vn < 0) { b.vx -= (1 + FISH.BOUNCE) * vn * dx; b.vy -= (1 + FISH.BOUNCE) * vn * dy; if (vn < -0.4) ev({ type: 'bump', team, v: -vn }); }
    }
  }
  /** 톱니 회전문: 팔 넷(십자). 물고기가 밀면 돌고, 돌면서 물고기를 밀어냄 */
  function collideGear(b, g, team) {
    if (!g) return;
    const r = FISH.R + FISH.GEAR_T;
    for (let k = 0; k < 4; k++) {
      const a = g.a + (k * Math.PI) / 2, ux = Math.cos(a), uy = Math.sin(a);
      const t = Math.max(0, Math.min(FISH.GEAR_L, (b.x - g.x) * ux + (b.y - g.y) * uy));
      const px = g.x + ux * t, py = g.y + uy * t;
      let nx = b.x - px, ny = b.y - py; const d = Math.hypot(nx, ny);
      if (d >= r || d < 1e-6) continue;
      nx /= d; ny /= d;
      b.x += nx * (r - d); b.y += ny * (r - d);
      const rx = px - g.x, ry = py - g.y;
      // 모터로 도는 팔(무게 무한): 팔이 움직이는 빠르기를 기준으로 튕겨 냄 → 물고기를 밀어 보내거나 밀어냄
      const vgx = -g.w * ry, vgy = g.w * rx, vn = (b.vx - vgx) * nx + (b.vy - vgy) * ny;
      if (vn < 0) {
        b.vx -= (1 + 0.3) * vn * nx; b.vy -= (1 + 0.3) * vn * ny;
        if ((g.clickT ?? -9) < S.t - 0.4) { g.clickT = S.t; ev({ type: 'gear', team }); }
      }
    }
  }

  /** @param {object} inputs {고양이이름: {t: -1~1 내 축 기울기, press: bool}} */
  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    const breaking = S.t >= FISH.BREAK_AT && S.t < FISH.BREAK_AT + FISH.BREAK_T;
    if (breaking && !S.broken) { S.broken = true; ev({ type: 'steam' }); }
    // 레버 바꾸기: 덜덜이 끝나는 순간 팀마다 두 고양이의 축이 서로 바뀜
    if (S.broken && !S.swapped && S.t >= FISH.BREAK_AT + FISH.BREAK_T) { S.swapped = true; for (const p of S.players) p.axis = p.axis === 'x' ? 'y' : 'x'; ev({ type: 'swap' }); }
    const [sx, sy] = stormTilt(S);
    if (S.storm) while (S.storm.next < S.storm.gusts.length && S.t >= S.storm.gusts[S.storm.next].t0) {   // 첫 기울임 = 폭풍 시작, 그 뒤는 방향 바뀜
      const g = S.storm.gusts[S.storm.next]; ev({ type: S.storm.next ? 'gust' : 'storm', dx: g.dx, dy: g.dy, len: g.len }); S.storm.next++;
    }
    for (const tr of S.trays) {
      const mates = S.players.filter((p) => p.team === tr.team);
      for (const p of mates) {
        const inp = inputs[p.kind] || {};
        p.inp = Math.max(-1, Math.min(1, inp.t || 0));
        if (inp.press) {
          const mate = mates.find((q) => q !== p);
          ev({ type: 'press', who: p.kind, team: tr.team });
          if (mate && S.t - mate.press < FISH.HOP_WIN && S.t - tr.hopCd > FISH.HOP_CD && tr.fish && S.t >= tr.fish.landAt) {
            tr.hopT = S.t; tr.hopCd = S.t; mate.press = -9; p.press = -9; ev({ type: 'hop', team: tr.team });
          } else p.press = S.t;
        }
      }
      const tgt = { x: 0, y: 0 };
      for (const p of mates) tgt[p.axis] = p.inp;
      const mv = FISH.TILT_RATE * dt;
      tr.tx += Math.max(-mv, Math.min(mv, tgt.x - tr.tx)); tr.ty += Math.max(-mv, Math.min(mv, tgt.y - tr.ty));
      // 고장 떨림: 0.1초마다 바뀌는 무작위 쏠림
      if (breaking) { if (Math.floor(S.t * 10) !== tr.shakeN) { tr.shakeN = Math.floor(S.t * 10); tr.shake = [(rng() * 2 - 1) * FISH.SHAKE_A, (rng() * 2 - 1) * FISH.SHAKE_A]; } } else tr.shake = [0, 0];
      // 회전문은 저절로 돎, 움직이는 구멍·미닫이 칸막이는 시간에 따라 오감
      if (tr.gear) tr.gear.a += tr.gear.w * dt;
      moveParts(tr.L, S.t);
      if (tr.dropAt >= 0) { if (S.t >= tr.dropAt) spawn(tr); continue; }
      const b = tr.fish;
      if (tr.fallT >= 0) continue;
      if (S.t < b.landAt) continue;   // 깔때기에서 떨어지는 중
      const up = S.t - tr.hopT < FISH.HOP_T;
      let ax = FISH.ACC * (tr.tx + sx) + tr.shake[0], ay = FISH.ACC * (tr.ty + sy) + tr.shake[1];
      const [ci, cj] = cellOf(b.x, b.y), L = tr.L;
      if (L.ramp && ci === L.ramp.cell[0] && cj === L.ramp.cell[1] && !up) { ax += FISH.RAMP_A * L.ramp.dir[0]; ay += FISH.RAMP_A * L.ramp.dir[1]; }
      // 바닥 칸: 지금 칸의 종류 + 켜진 자석
      const tile = up ? null : (L.tiles || []).find((t) => t.cell[0] === ci && t.cell[1] === cj);
      let fric = FISH.FRICTION, vmax = FISH.MAX_V;
      if (tile?.kind === 'ice') { fric = FISH.ICE_FRICTION; ax *= FISH.ICE_ACC; ay *= FISH.ICE_ACC; }
      if (tile?.kind === 'weed') { fric = FISH.WEED_FRICTION; vmax = FISH.WEED_V; }
      if (!up) for (const t of L.tiles || []) if (t.kind === 'mag' && magnetOn(t, S.t)) { const dx = t.x - b.x, dy = t.y - b.y, d = Math.hypot(dx, dy); if (d < FISH.MAG_R && d > 0.01) { const k = FISH.MAG_A * (1 - d / FISH.MAG_R * 0.5); ax += (dx / d) * k; ay += (dy / d) * k; } }
      b.vx += ax * dt; b.vy += ay * dt;
      const f = Math.max(0, 1 - fric * dt); b.vx *= f; b.vy *= f;
      const sp = Math.hypot(b.vx, b.vy); if (sp > vmax) { b.vx *= vmax / sp; b.vy *= vmax / sp; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      collideWalls(b, L, tr.team); collideGear(b, tr.gear, tr.team); collideWalls(b, L, tr.team);
      // 정확도(MVP용): 내 축 기울기가 다음 칸 방향과 같은 쪽이면 +
      const path = nextCell(L, [ci, cj], b.kind);
      if (path) {
        const th = targetHole(L, b.kind), [nx, ny] = path.length > 1 ? cellCenter(...path[1]) : [th.x, th.y];
        for (const p of mates) { const want = p.axis === 'x' ? nx - b.x : ny - b.y; if (Math.abs(want) > 0.05) { p.total += dt; if (Math.sign(want) === Math.sign(p.inp) && Math.abs(p.inp) > 0.15) p.good += dt; } }
      }
      if (up && S.t - tr.hopT + dt >= FISH.HOP_T) ev({ type: 'land', team: tr.team, x: b.x, y: b.y });
      if (up) continue;
      for (const hh of L.holes) if (Math.hypot(b.x - hh.x, b.y - hh.y) < hh.r - FISH.R * FISH.HOLE_IN) {
        tr.fallT = S.t; b.vx = b.vy = 0; b.hx = hh.x; b.hy = hh.y; b.gold = !!hh.gold;
        if (hh.gold && hh.kind === b.kind) {   // 맞는 생선 구멍: 바구니로! 칸막이가 바뀌고 다음 물고기
          tr.score++; tr.stage++; for (const p of mates) p.caught++;
          ev({ type: 'catch', team: tr.team, x: hh.x, y: hh.y, n: tr.score, kind: b.kind });
          setTimeout0(tr, FISH.CATCH_T, () => { tr.L = layoutAt(tr.stage); tr.spawns = 0; tr.gear = tr.L.gear && { ...tr.L.gear }; ev({ type: 'shuffle', team: tr.team, stage: tr.stage + 1 }); });
        } else if (hh.gold) {   // 다른 색 생선 구멍: 감점, 같은 칸막이에서 새 물고기
          const lost = tr.score > 0; if (lost) tr.score--; tr.wrong++;
          ev({ type: 'wrong', team: tr.team, x: hh.x, y: hh.y, n: tr.score, lost, kind: b.kind, hole: hh.kind });
          setTimeout0(tr, FISH.LOST_T, () => {});
        } else { ev({ type: 'fall', team: tr.team, x: hh.x, y: hh.y }); setTimeout0(tr, FISH.LOST_T, () => {}); }
        break;
      }
    }
    // 정해 둔 때가 된 일(칸막이 바꾸기·다음 물고기)
    for (const tr of S.trays) if (tr.after && S.t >= tr.after.at) { const fn = tr.after.fn; tr.after = null; fn(); tr.fish = null; tr.fallT = -9; tr.dropAt = S.t + 0.15; }
    if (!S.over && S.t >= S.dur) {
      const [a, b] = S.trays;
      // 같으면 지금 물고기가 생선 구멍에 더 가까운 팀(칸 수)
      const near = (tr) => { if (!tr.fish || tr.fallT >= 0) return 99; const p = nextCell(tr.L, cellOf(tr.fish.x, tr.fish.y), tr.fish.kind); return p ? p.length : 99; };
      S.winner = a.score !== b.score ? (a.score > b.score ? 0 : 1) : near(a) <= near(b) ? 0 : 1;
      S.over = true;
    }
  }
  function setTimeout0(tr, wait, fn) { tr.after = { at: S.t + wait, fn }; }

  function result() {
    const acc = (p) => (p.total > 0 ? Math.round((100 * p.good) / p.total) : 0);
    const goals = Object.fromEntries(S.players.map((p) => [p.kind, acc(p)]));
    const byAcc = (team) => S.players.filter((p) => p.team === team).sort((a, b) => acc(b) - acc(a)).map((p) => p.kind);
    const win = byAcc(S.winner), lose = byAcc(1 - S.winner);
    return { winnerTeam: S.winner, score: [S.trays[0].score, S.trays[1].score], win, lose, mvp: win[0], goals, stat: '정확도', unit: '%',
      axis: Object.fromEntries(S.players.map((p) => [p.kind, p.axis])) };
  }
  return { S, step, result, rng, layoutAt };
}

/**
 * 컴퓨터 고양이: 내 축만 움직여 물고기를 다음 칸(마지막이면 생선 구멍)으로 보냄(PD 조종) + 검은 구멍 피하기.
 * 반응이 늦고 가끔 흔들려서 사람처럼 실수함. 동료가 냥!을 누르면 따라 누르고, 검은 구멍 바로 앞이면 먼저 누름.
 */
export const FISH_BOT = { LAG: 0.5, NOISE: 0.8, KP: 4.5, KD: 1.5, AVOID: 0.05, HOP_P: 0.5, FOLLOW: 0.8, HAND: 1.8, WOBBLE: 0.35 };
export function fishBot(M, kind, mem, B = FISH_BOT) {
  const S = M.S, p = S.players.find((q) => q.kind === kind), tr = S.trays[p.team], b = tr.fish;
  const mate = S.players.find((q) => q.team === p.team && q !== p);
  mem.skill ??= 0.75 + M.rng() * 0.25;
  mem.hist ??= [];
  if (!b || tr.fallT >= 0) { mem.hist = []; mem.t = (mem.t ?? 0) * 0.9; return { t: mem.t }; }
  mem.hist.push([S.t, b.x, b.y, b.vx, b.vy]);
  while (mem.hist.length > 2 && S.t - mem.hist[1][0] > B.LAG) mem.hist.shift();
  const [, x, y, vx, vy] = mem.hist[0];
  const L = tr.L, path = nextCell(L, cellOf(x, y), b.kind), th = targetHole(L, b.kind);
  let gx = x, gy = y;
  if (path) {
    if (path.length > 1) {
      // 다음 칸 가운데로. 다음 칸으로 넘어가는 문턱을 똑바로 지나가게 문턱 점을 먼저 겨눔
      const [cx, cy] = cellCenter(...path[0]), [nx, ny] = cellCenter(...path[1]);
      const mx = (cx + nx) / 2, my = (cy + ny) / 2, horiz = path[1][0] !== path[0][0];
      const off = horiz ? Math.abs(y - my) : Math.abs(x - mx);
      if (off > 0.07) { gx = horiz ? cx : mx; gy = horiz ? my : cy; } else { gx = nx; gy = ny; }
    } else { gx = th.x; gy = th.y; }
  }
  for (const h of L.holes) {
    if (!badHole(h, b.kind)) continue;
    const d = Math.hypot(gx - h.x, gy - h.y), lim = h.r + FISH.R + B.AVOID;
    if (d < lim) { const k = (lim - d) / Math.max(d, 1e-3); gx += (gx - h.x) * k; gy += (gy - h.y) * k; }
  }
  const pos = p.axis === 'x' ? x : y, vel = p.axis === 'x' ? vx : vy, goal = p.axis === 'x' ? gx : gy;
  mem.n ??= 0; if (M.rng() < 0.03) mem.n = (M.rng() - 0.5) * 2 * B.NOISE * (1.2 - mem.skill);
  let t = B.KP * (goal - pos) - B.KD * vel + mem.n + B.WOBBLE * Math.sin(S.t * (2.3 + mem.skill) + p.team * 3);
  // 비탈 칸이면 미끄러지는 쪽 반대로 버팀
  const [ci, cj] = cellOf(x, y);
  if (L.ramp && ci === L.ramp.cell[0] && cj === L.ramp.cell[1]) t -= (FISH.RAMP_A / FISH.ACC) * L.ramp.dir[p.axis === 'x' ? 0 : 1] * 0.8;
  t = Math.max(-1, Math.min(1, t));
  mem.t ??= 0; const dt = S.t - (mem.lt ?? S.t); mem.lt = S.t;
  mem.t += Math.max(-B.HAND * dt, Math.min(B.HAND * dt, t - mem.t)); t = mem.t;
  const out = { t };
  if (mate.press > 0 && S.t - mate.press < FISH.HOP_WIN && S.t - mate.press > 0.06 && !mem.followed && M.rng() < B.FOLLOW * 0.25) { out.press = true; mem.followed = true; }
  if (mate.press < 0 || S.t - mate.press >= FISH.HOP_WIN) mem.followed = false;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > 0.15 && S.t - tr.hopCd > FISH.HOP_CD && S.t - p.press > 0.6) {
    const ax = b.x + b.vx * 0.2, ay = b.y + b.vy * 0.2;
    if (L.holes.some((h) => badHole(h, b.kind) && Math.hypot(ax - h.x, ay - h.y) < h.r) && M.rng() < B.HOP_P * 0.3) out.press = true;
  }
  return out;
}
