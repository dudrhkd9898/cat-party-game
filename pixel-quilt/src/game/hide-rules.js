// 1대3 왕 사냥 미니게임 "덤불 숨바꼭질" 규칙 (2판, 2026-12-19: 기획서 9장. 같은 날 손질: 덤불숲 1.12배 + 뒤 가운데 숲 + 한 줄 덤불 길, 랜턴 0.85m, 생쥐 1.7m/s 그대로)
// 화면과 따로 둔 순수 규칙: 진짜 TV+휴대폰, 혼자 시험, 자동 시험이 같이 씀.
// - 마당 6.4×3.6m, 두꺼운 덤불숲 5곳(큰 3 + 중간 2, 사이 길 약 0.5m). 판마다 좌우 뒤집기 + 조금씩 흔들어 배치가 달라짐
// - 덤불숲 = 둥근 덤불(동그라미) 여러 개를 겹친 것. 왕은 덤불 안에 있으면 TV에서 사라짐
// - 사냥꾼은 뿅망치: 냥!을 누르면 잠깐 들었다가 바로 앞 한 곳을 내려침(넓게 뒤지지 않음)
// - 60초 안에 3번 찾으면 사냥꾼 승리. 찾힌 왕은 화들짝 튀어 오르고 둘레 사냥꾼은 어질, 잠깐 안 잡힘
// - 낮 → 첫 번째 찾기 뒤 노을: 바람에 낙엽이 덤불 위에 쌓임(TV에 보임, 늘 덤불의 30%쯤, 5초마다 바람에 자리가 바뀜). 낙엽 덮인 덤불 안에서 왕이 움직이면 그 덤불이 바스락
//   → 두 번째 찾기 뒤 큰 바람이 낙엽을 모두 날리고 밤: 사냥꾼은 제 랜턴 둘레만 보임. 반딧불이 무리 3곳이 덤불 위를 옮겨 다니며
//     둘레를 밝히고, 왕이 그 덤불 안에서 움직이면 반짝 흩어짐(2026-12-19)
// - 10초마다 "찍" 소리: 대략 위치에 원 + 왕이 있는 덤불이 바스락. 사냥꾼 휴대폰은 왕이 가까울수록 세게 진동(near)
export const HIDE = {
  DUR: 60, W: 6.4, H: 3.6, FINDS: 3, HEAD: 3,
  R: 0.12, KING_R: 0.08, SPEED: 1.5, KING_SPEED: 1.5, BUSH_SLOW: 1.0, KING_OPEN_SPEED: 1.0, ACCEL: 10,   // 생쥐는 덤불 안 1.5m/s·밖 1.0m/s, 사냥꾼은 어디서나 1.5m/s
  HAM_REACH: 0.3, HAM_R: 0.21, HAM_WIND: 0.22, HAM_STOP: 0.35,   // 뿅망치: 앞 0.3m 지점, 반지름 0.21m. 들어 올림 0.22초, 한 번 0.35초 멈춤
  // 기력(초 단위, 쉬면 1초에 1씩 참): 망치 한 번 = 휘두르는 시간 × 1.5, 가득 = 5번. 바닥나면 탈진(못 움직이고 못 휘두름)
  HAM_COST: 0.35 * 1.5, HAM_STA: 0.35 * 1.5 * 5, HUNT_EXH: 2,
  STA_REGEN: 1,
  SAFE_T: 3, JUMP_T: 0.6, DAZE_R: 1.0, DAZE_T: 1.6,
  MEOW_EVERY: 10, MEOW_SPREAD: 0.45, MEOW_R: 0.7, NEAR_RANGE: 1.6,
  LEAF_SHARE: 0.3, LEAF_GUST: 5, LEAF_MOVE: 0.5, LEAF_SHAKE: 0.2, RUSTLE_GAP: 0.5, MOVE_RUSTLE: 0.15,
  LANTERN_R: 0.425,   // 2026-12-20 사용자: 절반으로
  GRID_CELL: 0.4, GRID_NX: 12, GRID_NY: 8, GRID_ROCKS: 3, GRID_POTS: 3, GRID_GONE: 12, GRID_RUSTLE: 1,   // 덤불 칸 판(grid): 칸 0.4m 12×8칸(마당 4.8×3.2m) 중 돌 3·화분 3칸, 바람마다 덤불 12칸이 사라짐(2026-12-20: 144칸에 18칸이던 비율 그대로)
  FF_N: 6, FF_MOVE: 7, FF_FLY: 0.8, FF_LIGHT: 0.6, FF_GAP: 0.6,   // 밤 반딧불이 무리: 6곳(2026-12-20 2배, 밝히는 범위 1.5배 → 2026-12-24 사용자: 조금 줄여 0.75 → 0.6m), 7초마다 다른 덤불로(날아가는 속도 m/s), 둘레 빛, 반짝 간격
};

function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** 판마다 배치: 덤불숲 5곳(가운데 x,y·반지름 a,b) + 막는 것(돌·통나무). 좌우 뒤집기 + ±0.12m 흔들기 */
const PATCHES0 = [
  { x: -2.15, y: 0.85, a: 0.95, b: 0.72, big: true },  // 왼쪽 뒤 큰 숲
  { x: 0.0, y: -0.8, a: 0.95, b: 0.72, big: true },    // 가운데 앞 큰 숲
  { x: 2.15, y: 0.85, a: 0.95, b: 0.72, big: true },   // 오른쪽 뒤 큰 숲
  { x: -2.35, y: -1.12, a: 0.62, b: 0.48 },            // 왼쪽 앞 중간 숲
  { x: 2.35, y: -1.12, a: 0.62, b: 0.48 },             // 오른쪽 앞 중간 숲
  { x: 0.0, y: 1.12, a: 0.7, b: 0.5 },                 // 뒤 가운데 중간 숲
  { x: 1.2, y: 0.0, a: 0.45, b: 0.38 },                // 오른쪽 가운데 작은 숲 (2026-12-19 덤불 늘리기 2)
  { x: -1.2, y: 0.0, a: 0.45, b: 0.38 },               // 왼쪽 가운데 작은 숲
  // 덤불 한 개 두께로 이어진 길 3개 (판마다 좌우가 뒤집힘)
  { strip: [[-1.17, 0.98], [-0.9, 1.1], [-0.63, 1.16]], r: 0.24 },              // 왼쪽 뒤 큰 숲 → 뒤 가운데 숲
  { strip: [[-1.75, -0.95], [-1.45, -0.85], [-1.15, -0.78]], r: 0.24 },          // 왼쪽 앞 중간 숲 → 가운데 앞 큰 숲
  { strip: [[0.88, -0.4], [1.08, -0.22]], r: 0.24 },                              // 가운데 앞 큰 숲 → 오른쪽 가운데 작은 숲 (2026-12-19)
];
const BLOCKS0 = [{ x: 1.0, y: -1.45, r: 0.15, kind: 'rock' }, { x: -0.55, y: 0.38, r: 0.14, kind: 'rock' }, { x: 1.05, y: 1.4, r: 0.18, kind: 'log' }];
/** 덤불 칸 판(2026-12-19 시험, 2026-12-20 12×8칸): 마당 전체를 0.4m 네모 덤불 칸으로 덮음.
 *  돌 칸 3개·화분 칸 3개는 덤불 대신 막는 것(판마다 자리가 바뀜: 맨 앞줄·가장자리·가운데·서로 붙은 자리는 피함) */
export function makeGridLayout(rng = Math.random) {
  const c = HIDE.GRID_CELL, nx = HIDE.GRID_NX, ny = HIDE.GRID_NY, W = nx * c, H = ny * c;
  const pos = (i, j) => ({ x: -W / 2 + c * (i + 0.5), y: -H / 2 + c * (j + 0.5) });
  const picks = [];
  for (let tries = 0; picks.length < HIDE.GRID_ROCKS + HIDE.GRID_POTS && tries < 500; tries++) {
    const i = 1 + Math.floor(rng() * (nx - 2)), j = 1 + Math.floor(rng() * (ny - 2));
    if (Math.abs(i - (nx - 1) / 2) < 1.5 && Math.abs(j - (ny - 1) / 2) < 1.5) continue;   // 가운데(생쥐 출발 자리) 비움
    if (picks.some((q) => Math.max(Math.abs(q.i - i), Math.abs(q.j - j)) < 2)) continue;   // 서로 붙지 않게
    picks.push({ i, j });
  }
  const blocks = picks.map((q, n) => ({ ...pos(q.i, q.j), r: c * 0.42, kind: n < HIDE.GRID_ROCKS ? 'rock' : 'pot', cell: true }));
  const mounds = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (picks.some((q) => q.i === i && q.j === j)) continue;
    mounds.push({ ...pos(i, j), h: c / 2, r: c / 2, patch: Math.floor(i / 4) + 3 * Math.floor(j / 3), leaf: 0, gone: false });
  }
  return { patches: [], mounds, blocks, flip: 1, grid: true, nx, ny, W, H };
}
export function makeLayout(rng) {
  const flip = rng() < 0.5 ? -1 : 1, j = () => (rng() - 0.5) * 0.24;
  const patches = PATCHES0.map((p) => p.strip ? p : ({ ...p, x: p.x * flip + j(), y: p.y + j() }));
  const mounds = [];
  patches.forEach((p, pi) => {
    if (p.strip) { for (const [x, y] of p.strip) mounds.push({ x: x * flip + j() * 0.25, y: y + j() * 0.25, r: p.r + rng() * 0.03, patch: pi, leaf: 0 }); return; }
    // 가운데 하나 + 둘레 링: 덤불숲 안이 빈틈없이 덮이게 겹침
    const n = p.big ? 7 : 5, r0 = p.big ? 0.42 : 0.32;
    mounds.push({ x: p.x, y: p.y, r: r0, patch: pi, leaf: 0 });
    const a0 = rng() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const t = a0 + (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.3;
      const r = (p.big ? 0.33 : 0.25) + rng() * 0.06;
      mounds.push({ x: p.x + Math.cos(t) * (p.a - r) * 0.95, y: p.y + Math.sin(t) * (p.b - r) * 0.95 + 0, r, patch: pi, leaf: 0 });
    }
  });
  const blocks = BLOCKS0.map((b) => ({ ...b, x: b.x * flip + j() * 0.5, y: b.y + j() * 0.5 }));
  return { patches, mounds, blocks, flip, W: HIDE.W, H: HIDE.H };
}

export function createHide(king, hunters, { seed = 1, dur = HIDE.DUR, grid = false } = {}) {
  const rng = mulberry(seed);
  const L = grid ? makeGridLayout(rng) : makeLayout(rng);
  const hw = L.W / 2, hh = L.H / 2;
  const players = [king, ...hunters].map((kind, i) => {
    const isK = i === 0;
    return {
      kind, king: isK, r: isK ? HIDE.KING_R : HIDE.R,
      x: isK ? 0 : (i - 2) * 0.5, y: isK ? 0.15 : -hh + 0.3, vx: 0, vy: 0, face: Math.PI / 2,
      hamT: -9, hamAt: -9, sta: isK ? 0 : HIDE.HAM_STA, exh: 0, daze: 0, tags: 0,
      hidden: false, safe: 0, jumpT: -9, mound: -1,
    };
  });
  const S = { t: 0, dur, players, finds: 0, over: false, kingWin: false, events: [], phase: 'day', meowAt: HIDE.MEOW_EVERY, gustAt: 0, rustleAt: L.mounds.map(() => -9), seen: false, L, ff: [] };
  const K = () => players[0];

  /** 점이 들어 있는 덤불 번호(가장 깊이 들어간 것), 없으면 -1. pad = 이만큼 안쪽이어야 함 */
  function moundAt(x, y, pad = 0) {
    let best = -1, bd = 0;
    L.mounds.forEach((m, i) => { if (m.gone) return; // 칸 판은 이웃 칸과 6cm 겹치게 봐서 칸 사이 틈에서 깜빡 보이지 않게
      const d = m.h ? m.h + 0.06 - pad - Math.max(Math.abs(x - m.x), Math.abs(y - m.y)) : m.r - pad - Math.hypot(x - m.x, y - m.y); if (d > bd) { bd = d; best = i; } });
    return best;
  }
  const inBush = (x, y, pad = 0) => moundAt(x, y, pad) >= 0;
  function lit(x, y) { return players.some((p) => !p.king && Math.hypot(p.x - x, p.y - y) < HIDE.LANTERN_R); }
  /** 사냥꾼 kind 휴대폰 진동 세기 0~1 (가까울수록 큼) */
  function near(kind) {
    const p = players.find((q) => q.kind === kind), k = K();
    if (!p || p.king) return 0;
    return Math.max(0, 1 - Math.hypot(p.x - k.x, p.y - k.y) / HIDE.NEAR_RANGE);
  }
  /** TV(=모두)에게 왕이 보이는지 */
  const kingShown = () => S.seen;
  /** 사냥꾼 kind에게 왕이 보이는지(밤에는 제 랜턴 둘레만) */
  function seenBy(kind) {
    if (!S.seen) return false;
    if (S.phase !== 'night') return true;
    const p = players.find((q) => q.kind === kind), k = K();
    return Math.hypot(p.x - k.x, p.y - k.y) < HIDE.LANTERN_R;
  }

  // 노을 바람: 덮인 덤불은 늘 전체의 LEAF_SHARE 쯤. 바람마다 덮인 것의 LEAF_MOVE 만큼 날아가고 다른 덤불에 내려앉음
  function gust(first) {
    if (L.grid) {   // 단풍 든 덤불이 바람에 잎을 잃고 사라짐(사라진 칸 = 맨땅, 왕이 보임)
      const live = L.mounds.map((m, i) => i).filter((i) => !L.mounds[i].gone), gone = [];
      for (let n = HIDE.GRID_GONE; n-- > 0 && live.length;) { const i = live.splice(Math.floor(rng() * live.length), 1)[0]; L.mounds[i].gone = true; gone.push(i); }
      S.events.push({ type: 'gust', clear: false, gone });
      return;
    }
    const want = Math.round(L.mounds.length * HIDE.LEAF_SHARE);
    const covered = L.mounds.map((m, i) => i).filter((i) => L.mounds[i].leaf >= 0.5);
    if (!first) {
      let off = Math.round(covered.length * HIDE.LEAF_MOVE);
      while (off-- > 0 && covered.length) L.mounds[covered.splice(Math.floor(rng() * covered.length), 1)[0]].leaf = 0;
    }
    const bare = L.mounds.map((m, i) => i).filter((i) => L.mounds[i].leaf < 0.5);
    let n = want - (L.mounds.length - bare.length);
    while (n-- > 0 && bare.length) L.mounds[bare.splice(Math.floor(rng() * bare.length), 1)[0]].leaf = 1;
    S.events.push({ type: 'gust', clear: false });
  }
  function setPhase(ph) {
    S.phase = ph;
    S.events.push({ type: 'phase', phase: ph });
    if (ph === 'sunset') { gust(true); S.gustAt = S.t + HIDE.LEAF_GUST; }
    if (ph === 'night') {
      if (!L.grid) { for (const m of L.mounds) m.leaf = 0; S.events.push({ type: 'gust', clear: true }); }
      for (let i = 0; i < HIDE.FF_N; i++) { const mi = freeMound(); const m = L.mounds[mi]; S.ff.push({ x: m.x, y: m.y, mound: mi, next: S.t + HIDE.FF_MOVE * (0.5 + i / HIDE.FF_N), flashAt: -9 }); }
    }
  }

  // 반딧불이가 없는 덤불숲의 덤불 하나(다른 무리와 같은 숲·왕이 있는 덤불은 피함)
  function freeMound(self = null) {
    for (let k = 0; k < 40; k++) { const i = Math.floor(rng() * L.mounds.length); if (!L.mounds[i].gone && !S.ff.some((f) => f !== self && L.mounds[f.mound].patch === L.mounds[i].patch) && i !== K().mound) return i; }
    return Math.floor(rng() * L.mounds.length);
  }
  // 밤에 랜턴·반딧불이 빛이 닿지 않는 곳: 덤불이 꿈틀대도 보이지 않음(2026-12-20)
  const darkAt = (x, y) => S.phase === 'night' && !lit(x, y) && !ffLit(x, y);
  const ffLit = (x, y) => S.ff.some((f) => Math.hypot(f.x - x, f.y - y) < HIDE.FF_LIGHT);
  function collide(p) {
    p.x = Math.max(-hw + p.r, Math.min(hw - p.r, p.x)); p.y = Math.max(-hh + p.r, Math.min(hh - p.r, p.y));
    for (const b of L.blocks) {
      const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy), m = b.r + p.r;
      if (d < m && d > 1e-6) { p.x = b.x + (dx / d) * m; p.y = b.y + (dy / d) * m; }
    }
  }

  function step(dt, inputs) {
    if (S.over) return;
    S.t += dt;
    const head = S.t < HIDE.HEAD, k = K();
    for (const p of players) {
      const inp = inputs[p.kind] || {};
      p.exh = Math.max(0, p.exh - dt); p.daze = Math.max(0, p.daze - dt); if (p.king) p.safe = Math.max(0, p.safe - dt);
      const jumping = p.king && S.t - p.jumpT < HIDE.JUMP_T;
      let ix = inp.x || 0, iy = inp.y || 0; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
      const swinging = !p.king && S.t - p.hamT < HIDE.HAM_STOP;
      if ((head && !p.king) || p.daze > 0 || jumping || swinging || p.exh > 0) { ix = 0; iy = 0; }
      const inB = inBush(p.x, p.y, p.r * 0.3);
      const top = p.king ? (inB ? HIDE.KING_SPEED : HIDE.KING_OPEN_SPEED) : HIDE.SPEED * (inB ? HIDE.BUSH_SLOW : 1);
      const a = Math.min(1, HIDE.ACCEL * dt);
      p.vx += (ix * top - p.vx) * a; p.vy += (iy * top - p.vy) * a;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (Math.hypot(ix, iy) > 0.2) p.face = Math.atan2(iy, ix);
      if (inp.face != null && !swinging) p.face = inp.face;   // 컴퓨터가 방향만 돌릴 때
      collide(p);
      // 기력(사냥꾼만): 휘두르는 동안은 안 참. 바닥나면 탈진
      if (!p.king && !swinging) p.sta = Math.min(HIDE.HAM_STA, p.sta + HIDE.STA_REGEN * dt);
      // 뿅망치: 누르면 들어 올림 → HAM_WIND 뒤 내려침
      if (!p.king && inp.push && swinging) p.queued = S.t;   // 휘두르는 중에 누르면 끝나자마자 이어서(0.3초 안에 누른 것만)
      const want = inp.push || (p.queued > 0 && S.t - p.queued < 0.3 && S.t - p.hamT >= HIDE.HAM_STOP);
      if (!p.king && want && !swinging && p.sta > 0 && p.exh <= 0 && p.daze <= 0 && !head) {
        p.sta -= HIDE.HAM_COST; if (p.sta <= 0.01) { p.sta = 0; p.exh = HIDE.HAM_STOP + HIDE.HUNT_EXH; S.events.push({ type: 'tired', who: p.kind }); }
        p.queued = 0; p.hamT = S.t; p.hamAt = S.t + HIDE.HAM_WIND; S.events.push({ type: 'lift', who: p.kind }); }
      if (!p.king && p.hamAt > 0 && S.t >= p.hamAt) {
        p.hamAt = -9;
        const hx = p.x + Math.cos(p.face) * HIDE.HAM_REACH, hy = p.y + Math.sin(p.face) * HIDE.HAM_REACH;
        const hit = k.safe <= 0 && !(S.t - k.jumpT < HIDE.JUMP_T) && Math.hypot(hx - k.x, hy - k.y) < HIDE.HAM_R + k.r;
        S.events.push({ type: 'bonk', who: p.kind, x: hx, y: hy, hit, bush: moundAt(hx, hy) });
        if (hit) found(p);
      }
    }
    // 사냥꾼끼리, 사냥꾼-왕 몸 밀어내기
    for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j];
      if (a.king && (a.safe > 0 || S.t - a.jumpT < HIDE.JUMP_T)) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
      if (d < m && d > 1e-6) { const o = (m - d) / 2; a.x -= (dx / d) * o; a.y -= (dy / d) * o; b.x += (dx / d) * o; b.y += (dy / d) * o; collide(a); collide(b); }
    }
    // 왕이 숨었는지 / 보이는지
    k.mound = moundAt(k.x, k.y, k.r * 0.5);
    const jumping = S.t - k.jumpT < HIDE.JUMP_T;
    k.hidden = !jumping && (k.mound >= 0 || k.safe > 0);
    const wasSeen = S.seen;
    S.seen = !k.hidden && (S.phase !== 'night' || jumping || lit(k.x, k.y) || ffLit(k.x, k.y));
    if (S.seen !== wasSeen && !head) S.events.push({ type: S.seen ? 'show' : 'hide', x: k.x, y: k.y });
    // 덤불 칸 판: 왕이 덤불 안에서 움직이면 그 칸이 흔들림(1초에 한 번)
    if (L.grid && !head && k.mound >= 0 && Math.hypot(k.vx, k.vy) > HIDE.MOVE_RUSTLE && S.t - (S.gridRustle ?? -9) >= HIDE.GRID_RUSTLE) {
      S.gridRustle = S.t; S.rustleAt[k.mound] = S.t; const mo = L.mounds[k.mound]; if (!darkAt(mo.x, mo.y)) S.events.push({ type: 'rustle', bush: k.mound, x: mo.x, y: mo.y });
    }
    // 노을: 낙엽 덮인 덤불 안에서 움직이면 바스락(낙엽이 조금 떨어짐)
    if (S.phase === 'sunset') {
      if (k.mound >= 0 && Math.hypot(k.vx, k.vy) > HIDE.MOVE_RUSTLE) {
        const mo = L.mounds[k.mound];
        if (mo.leaf > 0.5 && S.t - S.rustleAt[k.mound] > HIDE.RUSTLE_GAP) {
          S.rustleAt[k.mound] = S.t; mo.leaf = Math.max(0, mo.leaf - HIDE.LEAF_SHAKE);
          S.events.push({ type: 'rustle', bush: k.mound, x: mo.x, y: mo.y, leaf: true });
        }
      }
      if (S.t >= S.gustAt) { gust(false); S.gustAt = S.t + HIDE.LEAF_GUST; }
    }
    // 덤불 칸 판: 밤에도 바람이 불어 덤불이 날아감(2026-12-20)
    if (L.grid && S.phase === 'night' && S.t >= S.gustAt) { gust(false); S.gustAt = S.t + HIDE.LEAF_GUST; }
    // 밤 반딧불이: 정해진 덤불 위로 날아감, 때가 되면 다른 덤불로. 왕이 그 덤불 안에서 움직이면 반짝 흩어짐
    if (S.phase === 'night') for (const f of S.ff) {
      const m = L.mounds[f.mound], dx = m.x - f.x, dy = m.y - f.y, d = Math.hypot(dx, dy), st = HIDE.FF_FLY * dt;
      if (d > st) { f.x += (dx / d) * st; f.y += (dy / d) * st; } else { f.x = m.x; f.y = m.y; }
      const moving = Math.hypot(k.vx, k.vy) > HIDE.MOVE_RUSTLE;
      if (k.mound === f.mound && moving && d < 0.15 && S.t - f.flashAt > HIDE.FF_GAP) {
        f.flashAt = S.t; S.events.push({ type: 'flash', x: m.x, y: m.y, bush: f.mound });
        f.mound = freeMound(f); f.next = S.t + HIDE.FF_MOVE;
      } else if (S.t >= f.next) { f.mound = freeMound(f); f.next = S.t + HIDE.FF_MOVE; }
    }
    // 찍 소리(덤불숲 판). 덤불 칸 판은 소리·원 없이 10초마다 있는 칸이 꿈틀댐
    if (S.t >= S.meowAt) {
      S.meowAt += HIDE.MEOW_EVERY;
      const a = rng() * Math.PI * 2, r = rng() * HIDE.MEOW_SPREAD;
      if (!L.grid) S.events.push({ type: 'meow', x: k.x + Math.cos(a) * r, y: k.y + Math.sin(a) * r, r: HIDE.MEOW_R });
      if (k.mound >= 0) { S.rustleAt[k.mound] = S.t; const mo = L.mounds[k.mound]; if (!darkAt(mo.x, mo.y)) S.events.push({ type: 'rustle', bush: k.mound, x: mo.x, y: mo.y, idle: true }); }
    }
    if (S.t >= S.dur) finish(true);
    S.prev = S.events.slice();   // 컴퓨터 고양이가 다음 차례에 읽는 이번 걸음의 사건(화면이 events를 비워도 남음)
  }

  function found(p) {
    const k = K();
    p.tags++; S.finds++;
    k.jumpT = S.t; k.safe = HIDE.JUMP_T + HIDE.SAFE_T;
    S.events.push({ type: 'find', who: p.kind, x: k.x, y: k.y, n: S.finds });
    for (const q of players) if (!q.king && Math.hypot(q.x - k.x, q.y - k.y) < HIDE.DAZE_R) { q.daze = HIDE.DAZE_T; S.events.push({ type: 'daze', who: q.kind }); }
    if (S.finds >= HIDE.FINDS) { finish(false); return; }
    setPhase(S.finds === 1 ? 'sunset' : 'night');
  }
  function finish(kingWin) {
    if (S.over) return;
    S.over = true; S.kingWin = kingWin;
    S.events.push({ type: 'end', kingWin });
  }
  function result() {
    const hs = players.filter((p) => !p.king).sort((a, b) => b.tags - a.tags).map((p) => p.kind);
    return { kingWin: S.kingWin, king: K().kind, hunters: hs, tags: Object.fromEntries(players.filter((p) => !p.king).map((p) => [p.kind, p.tags])), total: S.finds };
  }
  return { S, step, result, rng, near, seenBy, kingShown, moundAt, inBush, lit };
}

// ---------- 컴퓨터 고양이 ----------
export const HIDE_BOT = {
  KING_THREAT: 0.75,      // 사냥꾼이 이만큼 가까우면 왕이 자리를 옮김
  KING_THREAT_LEAF: 0.45, // 낙엽 덮인 덤불에서는 더 붙어야 움직임(바스락 들킴이 무서움)
  KING_REST: [2.5, 6],    // 한 자리에서 버티는 시간
  CELL_MEM: 1.2, CELL_REACH: 0.2, CELL_AIM: 0.35,   // 덤불 칸 판: 흔들린 칸을 기억하는 시간·그 칸에 망치질할 거리·조준 오차
  HUNT_SWING_NEAR: 0.62,  // 진동이 이만큼 세면 망치질
  AIM_ERR: 0.75,          // 진동만으로 방향을 짐작할 때 각도 오차(라디안)
  CLUE_ERR: 0.35,         // 단서 자리 기억 오차(m)
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function steer(p, tx, ty, slow = 0.05) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < slow) return { x: 0, y: 0 };
  return { x: dx / d, y: dy / d };
}

/** 컴퓨터 입력 {x, y, push}. mem = 고양이마다 기억 */
export function hideBot(G, kind, mem) {
  const S = G.S, L = S.L, p = S.players.find((q) => q.kind === kind), k = S.players[0], rng = G.rng;
  const B = HIDE_BOT;
  const hunters = S.players.filter((q) => !q.king);
  if (p.king) {
    // 숨을 자리 고르기: 사냥꾼과 먼 덤불 가운데쪽
    const pick = () => {
      let best = null, bs = -1e9;
      for (let i = 0; i < L.mounds.length; i++) {
        const m = L.mounds[i]; if (m.gone) continue;
        for (let t = 0; t < 2; t++) {
          const a = rng() * 6.28, r = rng() * m.r * 0.5, x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r;
          const far = Math.min(...hunters.map((h) => Math.hypot(h.x - x, h.y - y)));
          const travel = Math.hypot(x - p.x, y - p.y);
          const leafy = (S.phase === 'sunset' && m.leaf > 0.5) || S.ff.some((f) => f.mound === i) ? 0.4 : 0;
          const s = Math.min(far, 2.2) - travel * 0.35 - leafy + rng() * 0.4;
          if (s > bs) { bs = s; best = { x, y }; }
        }
      }
      mem.goal = best || { x: p.x, y: p.y }; mem.until = S.t + B.KING_REST[0] + rng() * (B.KING_REST[1] - B.KING_REST[0]);
    };
    if (!mem.goal) pick();
    const closest = Math.min(...hunters.map((h) => dist(h, p)));
    const leafy = p.mound >= 0 && ((S.phase === 'sunset' && L.mounds[p.mound].leaf > 0.5) || S.ff.some((f) => f.mound === p.mound));
    const threat = closest < (leafy ? B.KING_THREAT_LEAF : B.KING_THREAT);
    const there = Math.hypot(mem.goal.x - p.x, mem.goal.y - p.y) < 0.06;
    if (threat && (there || S.t > (mem.panicAt || 0))) { mem.panicAt = S.t + 0.8; pick(); }
    else if (L.grid) { if (there && (S.prev || []).some((e) => e.type === 'rustle' && e.bush === p.mound && e.idle)) pick(); }   // 칸 판: 움직이면 흔들려서 들키므로 10초 꿈틀로 자리가 알려졌을 때만 옮김
    else if (there && S.t > mem.until && !leafy) pick();
    return steer(p, mem.goal.x, mem.goal.y);
  }
  // 사냥꾼: 보이면 쫓아가 내려침, 안 보이면 단서(찍 소리·바스락·마지막으로 본 곳) → 진동으로 좁힘
  const idx = hunters.indexOf(p);
  for (const e of (S.prev || [])) {
    if (e.type === 'meow' || e.type === 'rustle' || e.type === 'flash') mem.clue = { x: e.x + (rng() - 0.5) * B.CLUE_ERR, y: e.y + (rng() - 0.5) * B.CLUE_ERR, t: S.t };
  }
  if (G.seenBy(kind)) { mem.clue = { x: k.x, y: k.y, t: S.t }; mem.seen = S.t; }
  // 덤불 칸 판: 흔들린 칸은 정확히 보이므로 그 칸을 기억(사람처럼)
  if (L.grid) for (const e of (S.prev || [])) if (e.type === 'rustle') mem.cell = { x: e.x, y: e.y, t: S.t };
  const nv = G.near(kind);
  let tx, ty, push = false, face = null;
  if (G.seenBy(kind)) { tx = k.x; ty = k.y; }
  else if (L.grid && mem.cell && S.t - mem.cell.t < B.CELL_MEM) { tx = mem.cell.x; ty = mem.cell.y; }
  else if (mem.clue && S.t - mem.clue.t < 8) {
    // 셋이 같은 곳으로 몰리지 않게 단서 둘레로 흩어짐
    const a = idx * 2.1 + S.t * 0.4, r = 0.25 + 0.15 * idx;
    tx = mem.clue.x + Math.cos(a) * r; ty = mem.clue.y + Math.sin(a) * r;
  } else {
    if (!mem.wander || S.t > mem.wander.t) { const m = L.mounds[Math.floor(rng() * L.mounds.length)]; mem.wander = { x: m.x, y: m.y, t: S.t + 3 }; }
    tx = mem.wander.x; ty = mem.wander.y;
  }
  const mv = steer(p, tx, ty, 0.1);
  // 내려치기: 보이면 거리로, 안 보이면 진동 세기로(방향은 대충 짐작)
  const swingOk = S.t - p.hamT >= HIDE.HAM_STOP && p.exh <= 0 && p.sta > 0;
  const spare = p.sta >= HIDE.HAM_COST * 2 - 0.01;   // 탈진하지 않을 만큼 남았는지
  if (swingOk && S.t >= HIDE.HEAD) {
    if (G.seenBy(kind) && dist(p, k) < HIDE.HAM_REACH + HIDE.HAM_R + 0.05) { mv.x = 0; mv.y = 0; face = Math.atan2(k.y - p.y, k.x - p.x); push = true; }
    else if (nv > B.HUNT_SWING_NEAR && spare) { const a = Math.atan2(k.y - p.y, k.x - p.x) + (rng() - 0.5) * 2 * B.AIM_ERR; face = a; mv.x = 0; mv.y = 0; push = true; }
    else if (L.grid && spare && mem.cell && S.t - mem.cell.t < B.CELL_MEM && Math.hypot(mem.cell.x - p.x, mem.cell.y - p.y) < HIDE.HAM_REACH + B.CELL_REACH) {
      face = Math.atan2(mem.cell.y - p.y, mem.cell.x - p.x) + (rng() - 0.5) * 2 * B.CELL_AIM; mv.x = 0; mv.y = 0; push = true; mem.cell = null;
    }
    else if (spare && mem.clue && Math.hypot(tx - p.x, ty - p.y) < 0.2 && rng() < 0.03) push = true;
  }
  return { x: mv.x, y: mv.y, push, face };
}
