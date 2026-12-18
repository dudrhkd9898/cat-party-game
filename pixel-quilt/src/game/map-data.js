// 미니게임 맵 데이터 (2026-12-06, 맵 편집기와 게임 규칙이 같이 씀). 화면과 따로 둠.
// 좌표: 마당 가운데 (0,0), x 오른쪽, y 뒤쪽(화면 위쪽). 단위 m.
//
// 맵 = {
//   v: 1, game: 'potato', name,
//   w, h,                         마당 크기(바깥 울타리 안쪽)
//   env: { ground, fence, bg, light },   바탕 바닥 종류, 울타리 보이기, 바깥 배경 색, 빛('day'|'dusk'|'night')
//   tiles: 문자열(칸마다 한 글자, CELL m 칸, 가로 줄부터. '.' = 바탕 그대로),  바닥 칠하기
//   walls: [{ x1, y1, x2, y2, t, h, mat }],   벽(선분, 두께 t, 높이 h, 재질 mat)
//   defs: [{ id, name, shape, color, w, d, h, solid }],   사용자가 만든 새 물건(기본 물건 BUILTIN에 더해짐)
//   objects: [{ id, def, x, y, rot, s }],   배치한 물건(def = 물건 종류 id, s = 크기 배율)
//   bound: [[x, y], …]  (있으면) 네모 울타리 대신 이 다각형 안만 다닐 수 있음(2026-12-19 군고구마 캠프 맵)
//   extra: { circles, boxes }  (있으면) 물건 목록에 없는 막힌 곳(바위·텐트 같은 3D 맵 물체)
// }
// 고양이·고구마 충돌: 바깥 울타리, 벽, '부딪힘' 물건(상자 = 돌린 네모, 나머지 = 동그라미), 물 칸(고양이만 못 들어감).

export const CELL = 0.1;

/** 바닥 종류 (tiles 글자 → 이름·색). water는 고양이가 못 들어감 */
export const GROUNDS = {
  d: { name: '흙', color: '#b48a5a', dots: ['#8f6a40', '#cfae80', '#a97f50'] },
  g: { name: '풀', color: '#7fae4f', dots: ['#6f9d45', '#93c25e', '#a3cc68'] },
  s: { name: '모래', color: '#e2cf98', dots: ['#d4bf86', '#efe0b0', '#c9b27a'] },
  p: { name: '돌길', color: '#a7a39a', dots: ['#8d8a84', '#bcb8ae', '#7d7a74'] },
  w: { name: '물', color: '#5fb7d3', dots: ['#6cc3dc', '#4fa5c4', '#bfeaf4'], block: true },
  m: { name: '진흙', color: '#7a5a3a', dots: ['#6a4c30', '#8a6a48', '#5a4028'] },
};
export const WALL_MATS = { wood: { name: '나무 울타리', color: '#8a5d38' }, stone: { name: '돌담', color: '#9a968e' }, hedge: { name: '산울타리', color: '#4f8a3a' }, brick: { name: '벽돌', color: '#b0603e' } };
export const LIGHTS = { day: '낮', dusk: '노을', night: '밤' };

/** 기본 물건(게임마다 공통). special = 화면에서 따로 만든 모양 */
export const BUILTIN = [
  { id: 'fire', name: '모닥불', shape: 'special', color: '#ff9a3b', w: 0.52, d: 0.52, h: 0.3, solid: true, unique: true, games: ['potato'] },
  { id: 'logs', name: '장작더미', shape: 'special', color: '#7a5029', w: 0.32, d: 0.32, h: 0.14, solid: true },
  { id: 'rock', name: '바위', shape: 'ball', color: '#8d8a84', w: 0.3, d: 0.26, h: 0.18, solid: true },
  { id: 'bush', name: '덤불', shape: 'ball', color: '#4f8a3a', w: 0.4, d: 0.36, h: 0.3, solid: true },
  { id: 'crate', name: '나무 상자', shape: 'box', color: '#a97f50', w: 0.3, d: 0.3, h: 0.3, solid: true },
  { id: 'barrel', name: '물통', shape: 'cyl', color: '#6a8fb3', w: 0.26, d: 0.26, h: 0.32, solid: true },
  { id: 'tree', name: '나무', shape: 'special', color: '#4f8a3a', w: 0.5, d: 0.5, h: 0.9, solid: true },
  { id: 'flower', name: '꽃밭', shape: 'special', color: '#f2a6c6', w: 0.4, d: 0.3, h: 0.08, solid: false },
];

/**
 * 군고구마 기본 맵 = 냥봉산 중턱 캠프 (2026-12-09, 사용자와 정한 제미나이 기준 그림 art/reference/potato-camp-gemini-2026-12-09-v4.png를 옮김)
 * 그림 → 좌표: 그림의 마당(가로 약 150~1150px, 세로 약 260~620px)을 4.4×2.6m에 맞춤. 지금은 단순한 모양(상자·원기둥·원뿔)으로 자리만.
 * 왼쪽 = 암벽 + 낮은 돌 테두리, 그 앞(왼쪽 아래)으로 흙 샛길 / 오른쪽 = 절벽 끝(벽 없음, 돌 몇 개) / 뒤 = 암벽 + 랜턴 기둥 / 앞 = 흩어진 돌
 */
export function defaultPotatoMap() {
  const m = normalizeMap({
    v: 1, game: 'potato', name: '냥봉산 중턱 캠프',
    w: 4.4, h: 2.6,
    env: { ground: 'g', fence: false, bg: '#7d6a4e', light: 'dusk', grassEdge: true },
    tiles: '', defs: [
      { id: 'bench', name: '통나무 의자', shape: 'box', color: '#7a5029', w: 0.5, d: 0.15, h: 0.14, solid: true },
      { id: 'tent', name: '고양이 귀 텐트', shape: 'cone', color: '#e2cf98', w: 0.62, d: 0.5, h: 0.5, solid: true },
      { id: 'fishrack', name: '생선 건조대', shape: 'box', color: '#8a5d38', w: 0.42, d: 0.1, h: 0.34, solid: false },
      { id: 'pole', name: '랜턴 기둥', shape: 'cyl', color: '#6e4a2a', w: 0.05, d: 0.05, h: 0.62, solid: true },
    ],
    walls: [
      { x1: -2.2, y1: 1.34, x2: 2.2, y2: 1.34, t: 0.14, h: 0.7, mat: 'stone' },       // 뒤 암벽
      { x1: -2.27, y1: 1.3, x2: -2.27, y2: 0.0, t: 0.14, h: 0.6, mat: 'stone' },      // 왼쪽 암벽
      { x1: -2.12, y1: 0.0, x2: -1.85, y2: -0.85, t: 0.1, h: 0.14, mat: 'stone' },     // 왼쪽 낮은 돌 테두리(샛길 위쪽)
    ],
    objects: [
      { id: 'fire', def: 'fire', x: 0.1, y: 0.1 },
      { id: 'bench1', def: 'bench', x: 0.1, y: 0.55 },
      { id: 'bench2', def: 'bench', x: -0.25, y: -0.36, rot: -0.35 },
      { id: 'rockL', def: 'rock', x: -1.4, y: -0.22, s: 1.6 },
      { id: 'rockR', def: 'rock', x: 1.47, y: 0.6, s: 1.6 },
      { id: 'tent', def: 'tent', x: -0.9, y: 1.02 },
      { id: 'rack', def: 'fishrack', x: 1.8, y: 0.85 },
      ...[-1.45, -0.55, 0.4, 1.1].map((x, i) => ({ id: 'pole' + i, def: 'pole', x, y: 1.2 })),
      // 앞쪽 흩어진 돌(크기 제각각), 오른쪽 절벽 끝 돌 몇 개
      { id: 'f1', def: 'rock', x: -0.95, y: -1.18, s: 0.8 }, { id: 'f2', def: 'rock', x: -0.62, y: -1.22, s: 0.6 }, { id: 'f3', def: 'rock', x: -0.35, y: -1.16, s: 0.7 },
      { id: 'f4', def: 'rock', x: 0.55, y: -1.2, s: 0.75 }, { id: 'f5', def: 'rock', x: 0.82, y: -1.14, s: 0.55 },
      { id: 'c1', def: 'rock', x: 2.02, y: 0.15, s: 0.7 }, { id: 'c2', def: 'rock', x: 1.92, y: -0.72, s: 0.85 },
      { id: 'b1', def: 'bush', x: -2.0, y: -1.15, s: 0.8 },
    ],
  });
  // 바닥: 모닥불 둘레 흙(타원) + 왼쪽 아래 흙 샛길
  paintEllipse(m, 0.1, 0.1, 1.0, 0.55, 'd');
  for (let t = 0; t <= 1; t += 0.05) paintTiles(m, -2.2 + 1.15 * t, -1.05 + 0.5 * t, 0.17, 'd');
  return m;
}
function paintEllipse(m, x0, y0, rx, ry, ch) {
  const C = cols(m), arr = m.tiles.split('');
  for (let r = 0; r < rows(m); r++) for (let c = 0; c < C; c++) {
    const x = -m.w / 2 + (c + 0.5) * CELL, y = m.h / 2 - (r + 0.5) * CELL;
    const e = ((x - x0) / rx) ** 2 + ((y - y0) / ry) ** 2 + 0.25 * Math.sin(x * 9 + y * 7);   // 가장자리 들쭉날쭉
    if (e <= 1) arr[r * C + c] = ch;
  }
  m.tiles = arr.join('');
}
export const DEFAULT_MAPS = { potato: defaultPotatoMap };

/** 빠진 칸 채우기 + tiles 길이 맞추기 (편집기·게임 모두 이걸 거쳐서 씀) */
export function normalizeMap(m) {
  const out = { v: 1, game: 'potato', name: '맵', w: 4.4, h: 2.6, tiles: '', walls: [], defs: [], objects: [], ...m };
  out.env = { ground: 'd', fence: true, bg: '#5e7f3c', light: 'day', grassEdge: true, ...(m.env || {}) };
  out.w = Math.max(2, Math.min(8, +out.w || 4.4)); out.h = Math.max(1.6, Math.min(5, +out.h || 2.6));
  const n = cols(out) * rows(out);
  out.tiles = (out.tiles || '').padEnd(n, '.').slice(0, n);
  out.walls = (out.walls || []).map((w) => ({ t: 0.06, h: 0.25, mat: 'wood', ...w }));
  if (m.bound) out.bound = m.bound.map((q) => [q[0], q[1]]);
  if (m.extra) out.extra = { circles: (m.extra.circles || []).map((c) => ({ ...c })), boxes: (m.extra.boxes || []).map((b) => ({ ...b })) };
  out.objects = (out.objects || []).map((o, i) => ({ id: o.id || 'o' + (i + 1) + '_' + Math.random().toString(36).slice(2, 6), rot: 0, s: 1, ...o }));
  return out;
}
export const cols = (m) => Math.round(m.w / CELL);
export const rows = (m) => Math.round(m.h / CELL);
/** 칸 번호 ↔ 좌표 */
export function cellAt(m, x, y) { const c = Math.floor((x + m.w / 2) / CELL), r = Math.floor((m.h / 2 - y) / CELL); return c >= 0 && r >= 0 && c < cols(m) && r < rows(m) ? r * cols(m) + c : -1; }
export function tileAt(m, x, y) { const i = cellAt(m, x, y); if (i < 0) return null; const t = m.tiles[i]; return t === '.' ? m.env.ground : t; }
/** 바닥 칠하기: (x,y) 둘레 반지름 rad 안 칸을 글자 ch로 */
export function paintTiles(m, x, y, rad, ch) {
  const C = cols(m), arr = m.tiles.split('');
  for (let r = 0; r < rows(m); r++) for (let c = 0; c < C; c++) {
    const cx = -m.w / 2 + (c + 0.5) * CELL, cy = m.h / 2 - (r + 0.5) * CELL;
    if (Math.hypot(cx - x, cy - y) <= rad) arr[r * C + c] = ch === m.env.ground ? '.' : ch;
  }
  m.tiles = arr.join('');
}
/** 크기를 바꿀 때 바닥 칸을 가운데 기준으로 옮김 */
export function resizeMap(m, w, h) {
  const old = { ...m }, oc = cols(old), or = rows(old);
  m.w = w; m.h = h;
  const C = cols(m), R = rows(m), arr = new Array(C * R).fill('.');
  const dc = Math.round((oc - C) / 2), dr = Math.round((or - R) / 2);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const sr = r + dr, sc = c + dc; if (sr >= 0 && sc >= 0 && sr < or && sc < oc) arr[r * C + c] = old.tiles[sr * oc + sc]; }
  m.tiles = arr.join('');
}

export function allDefs(m) { return [...BUILTIN.filter((d) => !d.games || d.games.includes(m.game)), ...(m.defs || [])]; }
export function defOf(m, id) { return allDefs(m).find((d) => d.id === id) || BUILTIN[2]; }

/** 충돌용 모양 목록: 부딪히는 물건 → 동그라미 또는 돌린 네모, 벽 → 두께 있는 선분 */
export function collidersOf(m) {
  const circles = [], boxes = [], segs = [];
  for (const o of m.objects) {
    const d = defOf(m, o.def); if (!d.solid) continue;
    const s = o.s || 1;
    if (d.shape === 'box') boxes.push({ x: o.x, y: o.y, hx: (d.w * s) / 2, hy: (d.d * s) / 2, rot: o.rot || 0, def: d.id, id: o.id });
    else circles.push({ x: o.x, y: o.y, r: (Math.max(d.w, d.d) * s) / 2 * (d.id === 'tree' ? 0.35 : 1), def: d.id, id: o.id });
  }
  for (const w of m.walls) segs.push({ ...w });
  if (m.extra) { for (const c of m.extra.circles || []) circles.push({ ...c }); for (const b of m.extra.boxes || []) boxes.push({ ...b }); }
  return { circles, boxes, segs };
}

/**
 * 동그라미(고양이·고구마)를 막힌 곳 밖으로 밀어냄. 맞닿은 면의 바깥 방향(nx,ny)을 돌려줌(튕기기용), 안 닿았으면 null.
 * opt.water: 물 칸도 막힘으로 볼지(고양이 true, 고구마 false)
 */
export function pushOut(m, col, p, r, opt = {}) {
  let hit = null;
  const hw = m.w / 2, hh = m.h / 2;
  if (m.bound) {
    const b = boundNear(m, p.x, p.y);
    if (b.d < r) { p.x = b.qx + b.nx * r; p.y = b.qy + b.ny * r; hit = [b.nx, b.ny]; }
  } else {
    if (p.x < -hw + r) { p.x = -hw + r; hit = [1, 0]; } else if (p.x > hw - r) { p.x = hw - r; hit = [-1, 0]; }
    if (p.y < -hh + r) { p.y = -hh + r; hit = [0, 1]; } else if (p.y > hh - r) { p.y = hh - r; hit = [0, -1]; }
  }
  for (const o of col.circles) {
    const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy), mm = o.r + r;
    if (d < mm) { const nx = d > 1e-6 ? dx / d : 1, ny = d > 1e-6 ? dy / d : 0; p.x = o.x + nx * mm; p.y = o.y + ny * mm; hit = [nx, ny]; }
  }
  for (const b of col.boxes) {
    const c = Math.cos(b.rot), s = Math.sin(b.rot), lx = (p.x - b.x) * c + (p.y - b.y) * s, ly = -(p.x - b.x) * s + (p.y - b.y) * c;
    const qx = Math.max(-b.hx, Math.min(b.hx, lx)), qy = Math.max(-b.hy, Math.min(b.hy, ly));
    let dx = lx - qx, dy = ly - qy, d = Math.hypot(dx, dy);
    if (d >= r) continue;
    if (d < 1e-6) { const ox = b.hx - Math.abs(lx), oy = b.hy - Math.abs(ly); if (ox < oy) { dx = Math.sign(lx) || 1; dy = 0; } else { dx = 0; dy = Math.sign(ly) || 1; } d = 0; } else { dx /= d; dy /= d; }
    const nlx = qx + dx * r, nly = qy + dy * r;
    p.x = b.x + nlx * c - nly * s; p.y = b.y + nlx * s + nly * c;
    hit = [dx * c - dy * s, dx * s + dy * c];
  }
  for (const w of col.segs) {
    const ax = w.x2 - w.x1, ay = w.y2 - w.y1, L2 = ax * ax + ay * ay || 1e-9;
    const t = Math.max(0, Math.min(1, ((p.x - w.x1) * ax + (p.y - w.y1) * ay) / L2));
    const qx = w.x1 + ax * t, qy = w.y1 + ay * t, dx = p.x - qx, dy = p.y - qy, d = Math.hypot(dx, dy), mm = w.t / 2 + r;
    if (d < mm) { const nx = d > 1e-6 ? dx / d : -ay / Math.sqrt(L2), ny = d > 1e-6 ? dy / d : ax / Math.sqrt(L2); p.x = qx + nx * mm; p.y = qy + ny * mm; hit = [nx, ny]; }
  }
  if (opt.water) {
    // 물 칸: 둘레 칸 중 물인 칸(네모) 밖으로 밀어냄
    const C = cols(m), R = rows(m), c0 = Math.floor((p.x - r + hw) / CELL), c1 = Math.floor((p.x + r + hw) / CELL), r0 = Math.floor((hh - p.y - r) / CELL), r1 = Math.floor((hh - p.y + r) / CELL);
    for (let rr = Math.max(0, r0); rr <= Math.min(R - 1, r1); rr++) for (let cc = Math.max(0, c0); cc <= Math.min(C - 1, c1); cc++) {
      const t = m.tiles[rr * C + cc], g = GROUNDS[t === '.' ? m.env.ground : t];
      if (!g || !g.block) continue;
      const x0 = -hw + cc * CELL, x1 = x0 + CELL, y1 = hh - rr * CELL, y0 = y1 - CELL;
      const qx = Math.max(x0, Math.min(x1, p.x)), qy = Math.max(y0, Math.min(y1, p.y));
      let dx = p.x - qx, dy = p.y - qy, d = Math.hypot(dx, dy);
      if (d >= r) continue;
      if (d < 1e-6) { dx = 0; dy = 1; d = 0; } else { dx /= d; dy /= d; }
      p.x = qx + dx * r; p.y = qy + dy * r; hit = [dx, dy];
    }
  }
  return hit;
}

/**
 * 다각형 테두리(m.bound)에서 가장 가까운 점. d = 안쪽이면 +거리, 바깥이면 -거리. (nx, ny) = 그 자리에서 안쪽을 보는 방향
 */
export function boundNear(m, x, y) {
  const B = m.bound, n = B.length;
  let best = 1e9, qx = 0, qy = 0, inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [x1, y1] = B[j], [x2, y2] = B[i];
    if ((y2 > y) !== (y1 > y) && x < ((x1 - x2) * (y - y2)) / (y1 - y2) + x2) inside = !inside;
    const ax = x2 - x1, ay = y2 - y1, L2 = ax * ax + ay * ay || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - x1) * ax + (y - y1) * ay) / L2)), px = x1 + ax * t, py = y1 + ay * t, d = Math.hypot(x - px, y - py);
    if (d < best) { best = d; qx = px; qy = py; }
  }
  let nx = x - qx, ny = y - qy; const l = Math.hypot(nx, ny);
  if (l > 1e-9) { nx /= l; ny /= l; if (!inside) { nx = -nx; ny = -ny; } }
  else { let cx = 0, cy = 0; for (const [a, b] of B) { cx += a; cy += b; } cx /= n; cy /= n; nx = cx - x; ny = cy - y; const k = Math.hypot(nx, ny) || 1; nx /= k; ny /= k; }
  return { d: inside ? best : -best, qx, qy, nx, ny };
}

/** 빈 자리 찾기(시작 자리 등): 막힌 곳·물에서 pad 이상 떨어진 곳 */
export function isFree(m, col, x, y, pad = 0.15) {
  const q = { x, y }; const hit = pushOut(m, col, q, pad, { water: true });
  return !hit && Math.abs(q.x - x) < 1e-6 && Math.abs(q.y - y) < 1e-6;
}
export function freeSpot(m, col, rng, pad = 0.18, near = null) {
  for (let i = 0; i < 200; i++) {
    const x = near ? near[0] + (rng() - 0.5) * 1.2 : (rng() - 0.5) * (m.w - 0.4), y = near ? near[1] + (rng() - 0.5) * 1.2 : (rng() - 0.5) * (m.h - 0.4);
    if ((m.bound || (Math.abs(x) < m.w / 2 - pad && Math.abs(y) < m.h / 2 - pad)) && isFree(m, col, x, y, pad)) return [x, y];
  }
  return [0, -m.h / 2 + 0.3];
}

/** 저장 문자열(설정 복사용) ↔ 맵 */
export const mapToText = (m) => JSON.stringify(m);
export function mapFromText(s) { const o = JSON.parse(s); if (!o || typeof o !== 'object' || !o.w) throw new Error('맵 형식이 아니에요'); return normalizeMap(o); }
