// 2대2 미니게임 "종이배 개울 경주" 규칙 2판 (2026-12-21, 기획서 9장 '2판 방향'·'코스 3판'). 화면과 따로 둠.
// - 팀마다 종이배 하나, 고양이 둘: 운전(왼쪽·오른쪽 노) + 사수(뱃머리 펌프 물대포). 역할은 시작할 때 고름.
// - 운전: 왼쪽 노만 저으면 오른쪽으로, 오른쪽 노만 저으면 왼쪽으로 돎. 두 노를 0.22초 안에 같이 저으면 "영차!" 쭉 나감.
// - 사수: 조준점(배 앞쪽 각도 yaw·거리 dist)을 움직이고 누르는 동안 워터볼을 연달아 날림(2026-12-21 2판 손질: 물줄기 → 워터볼).
//   수압 통 가득 = 워터볼 6~7개, 다 쓰면 다시 차야 쏨. 맞은 배는 0.9초 경직(노가 안 먹힘)·크게 느려짐·빙글.
//   쏠 수 있는 것(노란 물방울 표식): 연습 풍선·떠내려오는 통나무·쓰러진 나무 가지·벌집·종유석.
// - 평지 없음: 처음부터 끝까지 물살이 배를 끌고 내려감(래프팅). 노는 방향 잡기 + 조금 더 빠르게.
// - 큰 폭포: 배가 그 속도 그대로 앞으로 날아가며 진짜로 떨어짐(빠를수록 멀리).
//   돌부리·둑·물레방아·곰에는 반응 없음. 조준점이 표적 가까이 가면 살짝 빨려 감(조준 도움).
// - 3판 손질(2026-12-21): 속도 2.5배·코스 2배(약 630m), 방향 전환 3배 + 뱃머리 쪽으로 물살을 타고 감(carve), 조준점은 물길 방향 기준(배가 돌아도 안 움직임),
//   노 끝도 둑·장애물에 닿으면 밀려남, 쓰러진 나무 줄기는 세 토막(부수면 그 바깥쪽이 떠내려감), 동굴 크게·일찍, 종유석은 동굴 뒤쪽, 간헐천 넓고 자주.
// - 코스(약 630m, 일자 직선 없이 C자·S자): 출발 연못(연습 5초) → 긴 내리막 → 물레방아(살 사이로) → S자 급커브 내리막(통나무)
//   → 쓰러지는 나무 3그루 → 비버 댐 → 갈림길(짧은 길: 계단 급류 → 동굴 종유석 / 긴 길: 계단 웅덩이 곰·물고기·오리) → 합류
//   → 큰 폭포 → 소용돌이 웅덩이 → 머리핀 내리막 둘 → 간헐천 → 바다 어귀 결승. 돌부리는 곳곳에(부술 수 없음).
// - 결승선에 먼저 닿는 팀 승리. 시간이 다 되면 더 간 팀. 많이 뒤처진 배는 물살이 더 밀어 줌.
// - 5판 손질(2026-12-21): 울퉁불퉁한 곳 0.7배·최대 8cm, 통통 튐 → 부력 스프링 + 물 감쇠(무게감 체크리스트: 감쇠 늘리고 잠기는 깊이 제한),
//   동굴 커브 완만하게, 폭포 높이 2배(10m), 합류 뒤 폭포 전 길이 2배(40m).
// - 4판 손질(2026-12-21): 잔잔한 곳(출발 연못·웅덩이) 말고는 물 위가 울퉁불퉁(C.surf), 낮은 계단 낙차, 돌부리 → 낮고 넓은 턱(빠르면 타고 넘음),
//   둑은 비스듬해서 살짝 타고 오름. 배는 위아래로 통통 튀며 잠깐 떠오름(hz·hv). 폭포에서 덜 멀리 날아감. 워터볼 더 빠르고 움직이는 배를 앞질러 겨눔.
// 좌표: x 오른쪽, y 앞(처음 방향). 단위 m. 배 방향 h: 0 = +y, 양수 = 왼쪽으로 돈 것. 앞 방향 = (-sin h, cos h).

export const BOAT = {
  DUR: 160, PRE: 5,                 // 경기 최대 길이(초), 출발 전 연습(초)
  BOAT_R: 0.3,
  STROKE_V: 0.85, STROKE_TURN: 3.0, STROKE_CD: 0.24,
  SYNC_WIN: 0.22, SYNC_BONUS: 0.8,
  DRAG: 0.9, TURN_DRAG: 2.4, SIDE_DRAG: 3.0, MAX_U: 5.5,
  CARVE: 0.6, ALIGN: 0.7,            // 뱃머리 쪽으로 물살을 타는 정도, 뱃머리가 물길 방향으로 저절로 돌아오는 빠르기
  OAR: 0.42, OAR_R: 0.07,            // 노 끝: 배 가운데에서 옆으로 떨어진 거리, 닿는 반지름
  CATCHUP_GAP: 30, CATCHUP: 2.0,
  TANK: 3, REFILL: 0.6, REARM: 1.0,  // 수압 통, 1초에 차는 양, 다 쓴 뒤 다시 쏠 수 있는 양
  BALL_COST: 0.45, BALL_GAP: 0.3, BALL_V: 38, BALL_R: 0.12, G: 9.8,   // 워터볼: 한 개에 드는 수압, 연사 간격, 날아가는 빠르기
  STUN: 0.9, STUN_SLOW: 0.35, STUN_PUSH: 3.5,                         // 맞은 배: 경직 시간, 남는 속도, 밀리는 세기
  AIM_MIN: 2.0, AIM_MAX: 20, YAW_MAX: 0.75, AIM_RATE: [2.2, 20],
  RECOIL: 0.2, ASSIST: 1.6,
  WHIRL_R: 0.6, WHIRL_HOLD: 3, WHIRL_BACK: 4,
  TREE_NEAR: 25,                     // 1등 배가 이만큼 앞에 오면 나무가 쓰러지기 시작(m). 2026-12-24 사용자: 조금만 늦게(전 32)
  HITS: { log: 1, trunk: 1, branch: 2, stal: 1 },                     // 부수는 데 드는 워터볼 수: 떠내려오는 통나무, 쓰러진 나무 토막, 가지 뭉치, 종유석. 2026-12-24 사용자: 좀 줄이기(전 2·2·3·2)
  GEY_R: 0.95, AIR: 1.0,
  // 4판: 물 위 울퉁불퉁(최대 높이 m, 물결 길이 둘), 계단 낙차(높이·앞뒤로 펴지는 길이), 둑 비탈(시작 안쪽 거리·기울기), 낮은 턱(높이·타고 넘는 빠르기)
  BUMP: 0.05, BUMP_ON: 0.7, HOP_G: 26, BUOY_K: 60, BUOY_C: 19, SINK_MAX: 0.12, BUMP_L: [4.6, 2.9], STEP_D: 0.32, STEP_L: 8, BANK_IN: 0.3, BANK_K: 1.0, OAR_BANK: -0.25, LEDGE_H: 0.17, LEDGE_V: 6.0, FALL_KEEP: 0.42,
  HOP: 0.05, HIT_UP: 0.05,           // 2026-12-23 사용자: 배에 무게감, 너무 통통 튐 → 턱을 타고 넘거나 부딪힐 때 위로 튀는 정도(전의 절반·3분의 1), 물 감쇠·중력을 키움
};

/** 0~1 무작위(seed) */
export function mulberry(seed) { let s = seed >>> 0; return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------- 코스 ----------
// shape: ['C', 꺾는 각] = 한 방향으로 고르게 휨, ['S', 흔드는 각] = 갔다가 돌아오는 S자(끝 방향 = 처음 방향)
const SEC_A = [   // 3판 손질(2026-12-21): 평지 없이 모두 내리막·물살, 길이 다시 2배·물살 2.5배
  { id: 'pond', len: 12, shape: ['C', 0.2], hw: [3.0, 2.0], flow: 3.0, dz: -0.6 },
  { id: 'down', len: 88, shape: ['S', 0.9], hw: [1.7, 1.7], flow: 9.2, dz: -14, fast: true },
  { id: 'wheel', len: 28, shape: ['C', -0.3], hw: [1.9, 1.9], flow: 6.9, dz: -4 },
  { id: 'slide', len: 88, shape: ['S', -1.5], hw: [1.6, 1.6], flow: 9.8, dz: -14, fast: true, high: true },
  { id: 'trees', len: 64, shape: ['S', 0.7], hw: [2.2, 2.2], flow: 7.5, dz: -6 },
  { id: 'dam', len: 32, shape: ['C', 0.35], hw: [2.3, 2.3], flow: 5.75, dz: -3 },
];
const SEC_B = [
  { id: 'merge', len: 40, shape: ['C', 0.2], hw: [2.1, 2.1], flow: 8.0, dz: -2 },
  { id: 'fall', len: 1, shape: ['C', 0], hw: [2.1, 2.4], flow: 8.6, dz: -10, fall: true },   // 5판: 폭포 높이 2배
  { id: 'whirl', len: 44, shape: ['C', -0.4], hw: [3.0, 2.4], flow: 5.75, dz: -2 },
  { id: 'pin1', len: 48, shape: ['C', 2.0], hw: [1.7, 1.7], flow: 9.8, dz: -8, fast: true, high: true },
  { id: 'pin2', len: 48, shape: ['C', -2.0], hw: [1.7, 1.7], flow: 9.8, dz: -8, fast: true, high: true },
  { id: 'geyser', len: 52, shape: ['S', 0.6], hw: [2.1, 2.1], flow: 7.5, dz: -4 },
  { id: 'mouth', len: 28, shape: ['C', 0.25], hw: [2.3, 4.5], flow: 6.3, dz: -2 },
];
const DS = 0.25;   // 표본 간격(m)
const dirOf = (h) => [-Math.sin(h), Math.cos(h)];

/** 거북이 걸음으로 구간을 이어 그림 → 표본 목록 */
function turtle(secs, x0, y0, h0, z0) {
  const out = []; let x = x0, y = y0, h = h0, z = z0, s = 0;
  for (const sec of secs) {
    const n = Math.round(sec.len / DS), [kind, amt] = sec.shape;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const k = kind === 'C' ? amt / sec.len : (amt * Math.PI / sec.len) * Math.sin(2 * Math.PI * u);
      const [dx, dy] = dirOf(h);
      out.push({ x, y, tx: dx, ty: dy, s, hw: lerp(sec.hw[0], sec.hw[1], i / n), flow: sec.flow, z, sec: sec.id, fast: !!sec.fast, high: !!sec.high, fall: !!sec.fall });
      h += k * DS; x += dx * DS; y += dy * DS; z += sec.dz / n; s += DS;
    }
  }
  const [dx, dy] = dirOf(h);
  out.push({ ...out.at(-1), x, y, tx: dx, ty: dy, s, z });
  return { pts: out, end: { x, y, h, z }, len: s };
}

/** 갈림길 한쪽(3차 베지에): attr(u) = 그 자리의 폭·물살·높이 */
function branch(F, M, h, bulge, attr, hand = 14) {
  const [dx, dy] = dirOf(h), nx = -dy, ny = dx;   // nx,ny = 왼쪽
  const P = [[F.x, F.y], [F.x + dx * hand + nx * bulge, F.y + dy * hand + ny * bulge], [M.x - dx * hand + nx * bulge, M.y - dy * hand + ny * bulge], [M.x, M.y]];
  const bz = (t) => { const a = 1 - t; return [0, 1].map((k) => a * a * a * P[0][k] + 3 * a * a * t * P[1][k] + 3 * a * t * t * P[2][k] + t * t * t * P[3][k]); };
  const fine = []; let acc = 0, prev = bz(0);
  for (let i = 0; i <= 2000; i++) { const p = bz(i / 2000); acc += Math.hypot(p[0] - prev[0], p[1] - prev[1]); fine.push([p[0], p[1], acc]); prev = p; }
  const len = acc, out = [];
  for (let s = 0, j = 0; s <= len; s += DS) {
    while (j < fine.length - 2 && fine[j + 1][2] < s) j++;
    const a = fine[j], b = fine[j + 1], t = (s - a[2]) / Math.max(1e-6, b[2] - a[2]);
    const x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    out.push({ x, y, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l, s, ...attr(s / len, F.z, s, len, x, y) });
  }
  return { pts: out, len };
}

/** 코스 만들기. side = 짧은 길이 왼쪽(+1)/오른쪽(-1) */
export function makeCourse(side = 1) {
  const A = turtle(SEC_A, 0, 0, 0, 0);
  const F = A.end, [dx, dy] = dirOf(F.h);
  const M = { x: F.x + dx * 80, y: F.y + dy * 80 };
  const DROP = 13, CAVE0 = 0.27;   // 짧은 길: 갈라지는 곳 → 계단 급류 → 동굴(처음 27% 뒤부터) → 합쳐지는 곳
  const JF = 9, JM = 9, GRADE = 0.03;   // 갈림길·합류: 두 물길이 겹치는 처음·마지막 몇 m 는 폭이 같고 높이는 자리(x, y)로만 정함(한 장의 완만한 비탈) → 어디서 봐도 이어져 보임. 그 사이에서 나머지 높이를 내려감
  const sstep = (a, b, u) => { const t = clamp((u - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /** 내려간 높이. f(v) = 가운데 구간에서 내려가는 모양(0 → 1) */
  const plane = (x, y, o) => GRADE * ((x - o.x) * dx + (y - o.y) * dy);
  const fallAt = (s, len, f, x, y) => { const a = plane(x, y, F), b = DROP + plane(x, y, M), v = clamp((s - JF) / (len - JF - JM), 0, 1), k = f(v); return a + (b - a) * k; };
  const hw0 = SEC_A.at(-1).hw[1], hw1 = SEC_B[0].hw[0], width = (s, len, w) => lerp(lerp(hw0, w, sstep(0, JF, s)), hw1, sstep(len - JM, len - 1, s));
  const short = branch(F, M, F.h, side * 6, (u, z0, s, len, x, y) => {   // 5판: 동굴 길은 아주 완만하게(덜 휘고 손잡이 길게)
    const rap = u < CAVE0, open = s < JF || s > len - JM - 1;
    // 동굴은 넓게(반폭 2.6m)
    return { hw: width(s, len, 1.5 + 1.1 * sstep(CAVE0 - 0.04, CAVE0 + 0.08, u)), flow: rap ? 10.75 : 8.0, z: z0 - fallAt(s, len, (v) => { const c = (CAVE0 * len - JF) / (len - JF - JM); return v < c ? 0.42 * v / c : 0.42 + 0.58 * (v - c) / (1 - c); }, x, y), sec: open ? 'join' : rap ? 'rapids' : 'cave', fast: rap, high: false, fall: false, join: open };
  }, 30);
  const long = branch(F, M, F.h, -side * 24, (u, z0, s, len, x, y) => {
    const step = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
    // 계단 웅덩이: 비탈 + 턱 둘, 물살은 짧은 길보다 느리지만 멈추지 않음
    return { hw: width(s, len, 2.4), flow: 6.25, z: z0 - fallAt(s, len, (v) => 0.46 * v + 0.27 * step(v, 0.47, 0.54) + 0.27 * step(v, 0.90, 0.97), x, y), sec: u < 0.5 ? 'pool1' : 'pool2', fast: false, high: false, fall: false, join: s < JF || s > len - JM };
  });
  M.z = F.z - DROP;
  const B = turtle(SEC_B, M.x, M.y, F.h, M.z);
  const paths = [A, short, long, B].map((p, id) => ({ id, pts: p.pts, len: p.len }));
  // 높이: 바다(결승) = 0
  const zEnd = B.pts.at(-1).z;
  for (const p of paths) for (const q of p.pts) q.z -= zEnd;
  const LA = A.len, BR = short.len, LB = B.len;
  const C = { paths, side, LA, BR, LB, LEN: LA + BR + LB - 3, FIN: LB - 3, CAVE0, JF, JM };
  // 칸 나누기(2m): 가까운 표본만 찾음
  const G = new Map(), key = (i, j) => i * 100003 + j;
  for (const p of paths) p.pts.forEach((q, i) => { const k = key(Math.floor(q.x / 2), Math.floor(q.y / 2)); if (!G.has(k)) G.set(k, []); G.get(k).push(p.id, i); });
  /** 가장 깊이 안쪽인 표본 → {path, i, q, lat(왼쪽 +), inside(둑까지 남은 거리)} */
  C.locate = (x, y, prefer = -1) => {
    const ci = Math.floor(x / 2), cj = Math.floor(y / 2);
    let best = null, bestIn = -1e9;
    for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) {
      const L = G.get(key(i, j)); if (!L) continue;
      for (let k = 0; k < L.length; k += 2) {
        const q = paths[L[k]].pts[L[k + 1]], ex = x - q.x, ey = y - q.y;
        const along = ex * q.tx + ey * q.ty;
        if (Math.abs(along) > DS * 0.75) continue;
        const lat = -ex * q.ty + ey * q.tx;   // 왼쪽(+)
        // 여러 길 안에 있으면(갈림길·합류 입구) 가운데 선이 가까운 쪽, 밖이면 둑이 가까운 쪽
        const raw = q.hw - Math.abs(lat), inside = (raw > 0 ? 10 - Math.abs(lat) / q.hw : raw) + (L[k] === prefer ? 0.3 : 0);
        if (inside > bestIn) { bestIn = inside; best = { path: L[k], i: L[k + 1], q, lat, inside: q.hw - Math.abs(lat) }; }
      }
    }
    if (best) return best;
    // 아주 멀면 전부 뒤짐
    let bd = 1e9;
    for (const p of paths) p.pts.forEach((q, i) => { const d = Math.hypot(x - q.x, y - q.y); if (d < bd) { bd = d; const lat = -(x - q.x) * q.ty + (y - q.y) * q.tx; best = { path: p.id, i, q, lat, inside: q.hw - Math.abs(lat) }; } });
    return best;
  };
  /** 진행 거리(m, 짧은 길 기준) */
  C.prog = (L) => L.path === 0 ? L.q.s : L.path === 3 ? LA + BR + L.q.s : LA + (L.q.s / paths[L.path].len) * BR;
  /** 경로의 s 자리 표본 */
  C.at = (path, s) => { const P = paths[path].pts; return P[clamp(Math.round(s / DS), 0, P.length - 1)]; };
  /** 경로 위 (s, lat) → 세계 좌표 */
  C.pos = (path, s, lat = 0) => { const q = C.at(path, s); return { x: q.x - q.ty * lat, y: q.y + q.tx * lat, z: q.z, q }; };
  /** 구간의 s 범위 */
  C.secRange = (path, id) => { const P = paths[path].pts.filter((q) => q.sec === id); return [P[0].s, P.at(-1).s]; };
  // ---------- 물 위 울퉁불퉁 + 낮은 계단 낙차(2026-12-21 4판). 화면의 물 띠 모양과 규칙의 통통 튐이 같은 식을 씀 ----------
  for (const p of paths) {
    // 5판: 24m 토막마다 70%만 울퉁불퉁(나머지는 매끈) → 울퉁불퉁한 곳 0.7배
    const zone = (s) => { const k = Math.floor((s + p.id * 11) / 24); const h = Math.sin(k * 127.1 + p.id * 311.7) * 43758.5453; return h - Math.floor(h) < BOAT.BUMP_ON ? 1 : 0; };
    const P = p.pts, a = P.map((q) => (q.sec === 'pond' || q.fall || q.join || (p.id === 0 && q.s > LA - 8) || (p.id === 3 && q.s < 8) ? 0 : clamp((q.flow - 5.5) / 3, 0, 1) * BOAT.BUMP * zone(q.s)));
    P.forEach((q, i) => { let t = 0, n = 0; for (let k = Math.max(0, i - 16); k <= Math.min(P.length - 1, i + 16); k++) { t += a[k]; n++; } q.bump = t / n; });
  }
  const steps = [[], [], [], []];
  for (const [pid, sec, fr] of [[0, 'down', [0.3, 0.55, 0.8]], [0, 'slide', [0.3, 0.62]], [1, 'rapids', [0.25, 0.5, 0.75]], [3, 'pin1', [0.5]], [3, 'pin2', [0.5]]]) {
    const [a, b] = C.secRange(pid, sec); for (const f of fr) steps[pid].push(a + (b - a) * f);
  }
  C.steps = steps;
  const K1 = (2 * Math.PI) / BOAT.BUMP_L[0], K2 = (2 * Math.PI) / BOAT.BUMP_L[1];
  /** 물 위 높이(길 높이 q.z 위 m): 울퉁불퉁 + 계단 */
  C.surf = (path, s, lat) => {
    const P = paths[path].pts, f = clamp(s / DS, 0, P.length - 1), i = Math.floor(f), k = f - i, q0 = P[i], q1 = P[Math.min(P.length - 1, i + 1)];
    const A = q0.bump + (q1.bump - q0.bump) * k;
    let h = A > 0 ? A * (0.62 * Math.sin(s * K1 + lat * 0.9 + path * 1.3) + 0.38 * Math.sin(s * K2 - lat * 1.4 + 1.7 + path * 0.7)) : 0;
    const D = BOAT.STEP_D, SL = BOAT.STEP_L;
    for (const s0 of steps[path]) { const d = s - s0; if (d > -SL && d < 0) h += D * 0.5 * (1 + d / SL); else if (d >= 0 && d < SL) h -= D * 0.5 * (1 - d / SL); }
    return h;
  };
  /** 이어진 길 따라 앞으로 걸어가기(갈림길에서는 branch 쪽) */
  C.walk = (path, s, d, br) => {
    s += d;
    if (path === 0 && s > LA) { const over = s - LA; path = br; s = over; }
    if ((path === 1 || path === 2) && s > paths[path].len) { s -= paths[path].len; path = 3; }
    if (path === 3) s = Math.min(s, LB);
    return { path, s };
  };
  return C;
}

// ---------- 장애물·사건 배치 ----------
function layout(C, rng) {
  /** 낮은 턱: 가운데 w, 반 길이 hl, 가로선에서 돌린 각 a */
  const ledge = (q, w, hl, a, path, s) => { const ex = -q.ty * Math.cos(a) + q.tx * Math.sin(a), ey = q.tx * Math.cos(a) + q.ty * Math.sin(a);
    return { x: w.x, y: w.y, r: hl, hl, ax: w.x - ex * hl, ay: w.y - ey * hl, bx: w.x + ex * hl, by: w.y + ey * hl, path, s }; };
  const L = { rocks: [], targets: [], wheel: null, logs: [], trees: [], dam: null, hive: null, rows: [], bear: null, fish: [], ducks: [], whirls: [], geysers: [], balloons: [] };
  let tid = 0;
  const T = (o) => { const t = { id: tid++, alive: true, hp: o.hp, hpMax: o.hp, hitT: -9, ...o }; L.targets.push(t); return t; };
  const sr = (p, id, f) => { const [a, b] = C.secRange(p, id); return lerp(a, b, f); };
  const keep = [];   // 돌부리를 피할 자리 [path, s0, s1]
  // 연습 풍선 3개(출발 연못)
  for (let i = 0; i < 3; i++) { const p = C.pos(0, 5.2 + i * 0.6, (i - 1) * 1.4); L.balloons.push(T({ kind: 'balloon', x: p.x, y: p.y, r: 0.22, hp: 1, h: 0.6 })); }
  keep.push([0, 0, 10]);
  // 물레방아: 개울 가운데 큰 바퀴(살 6개), 양쪽 받침 기둥
  { const s = sr(0, 'wheel', 0.5), q = C.at(0, s); L.wheel = { s, x: q.x, y: q.y, tx: q.tx, ty: q.ty, R: 1.7, hub: 1.0, n: 4, a: rng() * 6, spin: 0.7, posts: [-1.5, 1.5].map((lat) => ({ ...C.pos(0, s, lat), r: 0.32 })) }; keep.push([0, s - 3, s + 3]); }
  // 떠내려오는 통나무 4개(S자 내리막): 1등이 14m 앞까지 오면 흘러 내려가기 시작
  for (const f of [0.12, 0.3, 0.48, 0.66, 0.84]) { const s = sr(0, 'slide', f), lat = (rng() - 0.5) * 1.2, p = C.pos(0, s, lat); L.logs.push(T({ kind: 'log', x: p.x, y: p.y, r: 0.24, hp: BOAT.HITS.log, path: 0, s, lat, ang: rng() * 3, moving: false })); }
  // 쓰러지는 나무 3그루: 둑에 서 있다가 배가 다가오면 쓰러짐(좌우 무작위)
  // 쓰러지면 줄기 세 토막 + 끝의 가지 뭉치가 개울을 62% 막음. 토막을 부수면 그 토막과 바깥쪽(가지까지)이 떠내려감
  for (const f of [0.2, 0.5, 0.8]) {
    const s = sr(0, 'trees', f), q = C.at(0, s), side = rng() < 0.5 ? 1 : -1;
    const base = C.pos(0, s, side * (q.hw + 0.15)), len = 2 * q.hw * 0.62 + 0.15;
    const at = (d) => C.pos(0, s, side * (q.hw + 0.15) - side * d);   // 밑동에서 d(m) 나간 자리
    const tr = { s, side, base, state: 'stand', t: 0, fallT: 1.0, q, len, at, parts: [] };
    const stem = len - 0.9, NP = 3;
    for (let i = 0; i < NP; i++) { const d0 = 0.15 + ((stem - 0.15) * i) / NP, d1 = 0.15 + ((stem - 0.15) * (i + 1)) / NP, c = at((d0 + d1) / 2), a = at(d0), b = at(d1);
      tr.parts.push(T({ kind: 'trunk', x: c.x, y: c.y, r: (d1 - d0) / 2 + 0.05, hp: BOAT.HITS.trunk, h: 0.1, tree: tr, i, ax: a.x, ay: a.y, bx: b.x, by: b.y, armed: false })); }
    const cp = at(len - 0.5);
    tr.crown = T({ kind: 'branch', x: cp.x, y: cp.y, r: 0.42, hp: BOAT.HITS.branch, h: 0.1, tree: tr, i: NP, armed: false });
    L.trees.push(tr); keep.push([0, s - 2, s + 2]);
  }
  // 비버 댐: 개울을 가로막은 통나무 댐 + 문(비버가 열었다 닫았다)
  { const s = sr(0, 'dam', 0.4), q = C.at(0, s), gate = (rng() - 0.5) * 2 * (q.hw * 0.4); L.dam = { s, q, gate, gw: 1.8, open: 3.0, shut: 1.2, ph: rng() * 4 }; keep.push([0, s - 2.5, s + 2.5]); }
  // 짧은 길: 동굴 입구 벌집 + 종유석 세 줄(동굴 뒤쪽, 한 줄 5칸 중 1칸이 뚫림)
  const sp = C.paths[1].len;
  { const s = sp * (C.CAVE0 + 0.05), lat = (rng() < 0.5 ? 1 : -1) * 1.0, p = C.pos(1, s, lat); L.hive = T({ kind: 'hive', x: p.x, y: p.y, r: 0.3, hp: 1, h: 1.15, path: 1, s, beesT: -99 }); }
  let gapPrev = -1;
  for (const f of [0.48, 0.64, 0.80]) {
    // 뚫린 칸은 앞 줄에서 두 칸 안쪽(빠른 물살에서 옮겨 갈 수 있게)
    const NS = 5, GAP = 0.95, s = sp * f, q = C.at(1, s), gap = gapPrev < 0 ? Math.floor(rng() * NS) : clamp(gapPrev + Math.floor(rng() * 5) - 2, 0, NS - 1), row = { s, q, state: 'idle', t: 0, stals: [] };
    gapPrev = gap;
    for (let k = 0; k < NS; k++) if (k !== gap) { const lat = (k - (NS - 1) / 2) * GAP, p = C.pos(1, s, lat); row.stals.push(T({ kind: 'stal', x: p.x, y: p.y, r: 0.22, hp: BOAT.HITS.stal, row, lat, armed: false })); }
    row.gap = (gap - (NS - 1) / 2) * GAP; L.rows.push(row); keep.push([1, s - 12, s + 3]);
  }
  // 긴 길: 곰(물가, 보기만), 낮게 튀는 물고기 4마리, 오리 가족
  const lp = C.paths[2].len;
  { const s = lp * 0.25, q = C.at(2, s), side = rng() < 0.5 ? 1 : -1; L.bear = { ...C.pos(2, s, side * (q.hw + 0.55)), side }; }
  for (let i = 0; i < 4; i++) { const s = lp * (0.1 + 0.09 * i + rng() * 0.04), q = C.at(2, s); L.fish.push({ s, q, a: q.hw * 0.75, dir: rng() < 0.5 ? 1 : -1, next: 1 + rng() * 2, t: -9, dur: 1.0, x: 0, y: 0, z: -1 }); }
  { const s = lp * (0.66 + rng() * 0.1), q = C.at(2, s); for (let i = 0; i < 4; i++) L.ducks.push({ i, s: s - i * 0.32, q: C.at(2, s - i * 0.32), lat: 0, dir: 1, ph: rng() * 6, flee: -9, fx: 0, fy: 0, x: 0, y: 0, r: i ? 0.12 : 0.16 }); }
  keep.push([2, 0, lp]);
  // 폭포 아래 소용돌이 3개
  { const lats = rng() < 0.5 ? [-0.45, 0.4, -0.1] : [0.45, -0.4, 0.1];
    [0.3, 0.55, 0.8].forEach((f, i) => { const s = sr(3, 'whirl', f), q = C.at(3, s), p = C.pos(3, s, lats[i] * q.hw); L.whirls.push({ x: p.x, y: p.y, s, on: true, cap: null, t: 0 }); keep.push([3, s - 1.6, s + 1.6]); }); }
  // 간헐천 3개: 보글보글(예고) → 솟구침
  for (const f of [0.25, 0.5, 0.75]) { const s = sr(3, 'geyser', f), q = C.at(3, s), p = C.pos(3, s, (rng() - 0.5) * 0.8 * q.hw); L.geysers.push({ x: p.x, y: p.y, s, st: 'idle', t: 0, idle: 0.4 + rng() * 1.0 }); keep.push([3, s - 1.6, s + 1.6]); }
  { const [a] = C.secRange(3, 'fall'); keep.push([3, a - 3, a + 14]); }
  keep.push([3, C.LB - 10, C.LB + 1]);
  keep.push([0, C.LA - 5, C.LA + 1], [1, -1, C.JF], [1, sp - C.JM - 1, sp + 1], [3, -1, 6]);   // 갈라지고 합쳐지는 곳에는 턱을 두지 않음
  // 돌부리(부술 수 없음): 곳곳에 몇 개씩
  for (const p of C.paths) {
    for (let s = 14 + rng() * 4; s < p.len - 3; s += 8 + rng() * 6) {
      if (keep.some(([kp, a, b]) => kp === p.id && s > a && s < b)) continue;
      // 낮고 넓은 턱(2026-12-21 4판): 물길을 비스듬히 가로지르는 납작한 바위. 빠르면 타고 넘음
      const q = C.at(p.id, s), hl = 0.35 + rng() * 0.3, lat = (rng() - 0.5) * 2 * Math.max(0, q.hw - 0.35 - hl), w = C.pos(p.id, s, lat);
      L.rocks.push(ledge(q, w, hl, (rng() - 0.5) * 0.9, p.id, s));
    }
  }
  // 긴 길 웅덩이 가장자리에도 몇 개
  for (const f of [0.15, 0.45, 0.82]) { const s = lp * f, q = C.at(2, s), side = rng() < 0.5 ? 1 : -1, w = C.pos(2, s, side * (q.hw - 0.75)); L.rocks.push(ledge(q, w, 0.4, (rng() - 0.5) * 0.9, 2, s)); }
  return L;
}

/**
 * @param {string[][]} teams [[a,b],[c,d]]
 * @param {object} o seed, roles({고양이: 'drive'|'gun'}, 없으면 팀마다 무작위), dur
 */
export function createBoat(teams, { seed = 1, roles = {}, dur = BOAT.DUR } = {}) {
  const rng = mulberry(seed);
  const C = makeCourse(rng() < 0.5 ? 1 : -1);
  const L = layout(C, rng);
  const S = { t: 0, pre: BOAT.PRE, dur, over: false, winner: -1, events: [], players: [], boats: [], balls: [], C, ...L };
  teams.forEach((tm, ti) => {
    let r0 = roles[tm[0]] ?? (roles[tm[1]] ? (roles[tm[1]] === 'drive' ? 'gun' : 'drive') : rng() < 0.5 ? 'drive' : 'gun');
    tm.forEach((k, i) => S.players.push({ kind: k, team: ti, role: i === 0 ? r0 : r0 === 'drive' ? 'gun' : 'drive',
      strokes: 0, sync: 0, lastL: -9, lastR: -9, aim: { yaw: 0, dist: 9 }, tank: BOAT.TANK, dry: false, lock: -1, firing: false, lastBall: -9, broken: 0, boatHit: 0, pops: 0 }));
    const p = C.pos(0, 2.6, ti === 0 ? 0.7 : -0.7);
    S.boats.push({ team: ti, x: p.x, y: p.y, z: p.z, h: 0, u: 0, w: 0, vx: 0, vy: 0, path: 0, s: 2.6, prog: 2.6, lat: ti === 0 ? 0.7 : -0.7, done: -1, air: -9, whirl: null, beeT: -9, slowT: -9, stunT: -9, fly: false, vz: 0, hz: 0, hv: 0, ah: 0, evT: {}, stk: null, fell: false, sec: 'pond' });
  });
  const ev = (e) => S.events.push(e);
  const evb = (b, e, gap = 0.5) => { const k = e.type; if (S.t - (b.evT[k] ?? -9) > gap) { b.evT[k] = S.t; ev(e); } };
  const crew = (team, role) => S.players.find((p) => p.team === team && p.role === role);

  // ---------- 움직이는 장애물 ----------
  /** 물레방아 살이 물을 가르는 자리(가로 위치 목록) */
  function wheelSpokes() {
    const W = S.wheel, lim = Math.acos(W.hub / W.R), out = [];
    for (let i = 0; i < W.n; i++) {
      const a = wrapA(W.a + (i * Math.PI * 2) / W.n);   // 0 = 바로 아래
      if (Math.abs(a) < lim) { const lat = W.hub * Math.tan(a); out.push({ lat, x: W.x - W.ty * lat, y: W.y + W.tx * lat }); }
    }
    return out;
  }
  S.wheelSpokes = wheelSpokes;
  const damOpen = () => { const D = S.dam, c = D.open + D.shut; return ((S.t + D.ph) % c) < D.open; };
  S.damOpen = damOpen;
  /** 부딪히는 것: 원 {x,y,r,kind,ref} 과 선분 {ax,ay,bx,by,r,kind} */
  function solids() {
    const cs = [], ss = [];
    for (const r of S.rocks) ss.push({ ax: r.ax, ay: r.ay, bx: r.bx, by: r.by, r: 0.14, kind: 'ledge', h: BOAT.LEDGE_H });
    for (const sp of wheelSpokes()) cs.push({ x: sp.x, y: sp.y, r: 0.09, kind: 'spoke' });
    for (const p of S.wheel.posts) cs.push({ x: p.x, y: p.y, r: p.r, kind: 'post' });
    for (const lg of S.logs) if (lg.alive) cs.push({ x: lg.x, y: lg.y, r: lg.r, kind: 'log', ref: lg });
    for (const tr of S.trees) if (tr.state === 'down') {
      const e = tr.at(tr.len), l = Math.hypot(e.x - tr.base.x, e.y - tr.base.y) || 1, sl = [(e.x - tr.base.x) / l, (e.y - tr.base.y) / l];   // 틈(나무 끝) 쪽
      // 줄기 토막과 가지 뭉치를 같은 굵기의 한 줄로 막음(모퉁이에 배가 끼지 않게)
      for (const pt of tr.parts) if (pt.alive) ss.push({ ax: pt.ax, ay: pt.ay, bx: pt.bx, by: pt.by, r: 0.2, kind: 'trunk', slide: sl });
      if (tr.crown.alive) { const a = tr.at(tr.len - 0.9), b = tr.at(tr.len - 0.2); ss.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, r: 0.2, kind: 'crown', slide: sl }); }
    }
    { const D = S.dam, q = D.q, hw = q.hw + 0.3, g0 = D.gate - D.gw / 2, g1 = D.gate + D.gw / 2;
      const nl = [-q.ty, q.tx];   // 왼쪽(가로 위치 +) 방향
      const seg = (l0, l1, sd) => { const a = C.pos(0, D.s, l0), b = C.pos(0, D.s, l1); ss.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, r: 0.13, kind: 'dam', slide: sd ? [nl[0] * sd, nl[1] * sd] : null }); };
      seg(-hw, g0, 1); seg(g1, hw, -1); if (!damOpen()) seg(g0, g1, 0); }
    for (const row of S.rows) if (row.state === 'stuck') { const sd = (l) => Math.sign(row.gap - l) || 1; for (const st of row.stals) if (st.alive) cs.push({ x: st.x, y: st.y, r: st.r, kind: 'stal', slide: [-row.q.ty * sd(st.lat), row.q.tx * sd(st.lat)] }); }
    for (const f of S.fish) if (f.z >= 0 && f.z < 0.3) cs.push({ x: f.x, y: f.y, r: 0.12, kind: 'fish', ref: f });
    for (const d of S.ducks) cs.push({ x: d.x, y: d.y, r: d.r, kind: 'duck', ref: d });
    return { cs, ss };
  }
  S.solids = solids;

  function updateWorld(dt, leadProg) {
    const W = S.wheel; W.a += W.spin * dt;
    // 통나무: 1등이 14m 앞까지 오면 물살 따라 흘러감, 구간 끝에서 가라앉음
    const [, slEnd] = C.secRange(0, 'slide');
    for (const lg of S.logs) {
      if (!lg.alive) continue;
      if (!lg.moving && leadProg > lg.s - 75) lg.moving = true;
      if (lg.moving) { lg.s += C.at(0, lg.s).flow * 0.45 * dt; lg.ang += dt * 0.4; const p = C.pos(0, lg.s, lg.lat); lg.x = p.x; lg.y = p.y; if (lg.s > slEnd + 2) { lg.alive = false; ev({ type: 'sink', id: lg.id }); } }
    }
    // 나무: 1등이 32m 앞까지 오면 쓰러지기 시작(1초), 다 쓰러지면 가까운 배를 물살로 밀어냄
    for (const tr of S.trees) {
      if (tr.state === 'stand' && leadProg > tr.s - BOAT.TREE_NEAR) { tr.state = 'fall'; tr.t = 0; ev({ type: 'treefall', s: tr.s, side: tr.side }); }
      if (tr.state === 'fall') { tr.t += dt; if (tr.t >= tr.fallT) { tr.state = 'down'; tr.crown.armed = true; tr.parts.forEach((pt) => (pt.armed = true)); ev({ type: 'treedown', x: tr.base.x, y: tr.base.y });
        const m = tr.at(tr.len / 2), mx = m.x, my = m.y;
        for (const b of S.boats) { const d = Math.hypot(b.x - mx, b.y - my); if (d < 3.6 && b.done < 0 && !b.fly) { const k = (3.6 - d) / 3.6; b.vx += ((b.x - mx) / (d || 1)) * 4 * k; b.vy += ((b.y - my) / (d || 1)) * 4 * k - 1.5 * k; b.w += (rng() - 0.5) * 3 * k; ev({ type: 'wave', team: b.team }); } } } }
    }
    // 종유석: 짧은 길에서 배가 10m 앞까지 오면 빨갛게 깜빡(1.2초) → 떨어짐(0.45초) → 물에 박힘
    for (const row of S.rows) {
      if (row.state === 'idle' && S.boats.some((b) => b.path === 1 && b.s < row.s && row.s - b.s < Math.max(36, Math.hypot(b.vx, b.vy) * 4.4))) { row.state = 'warn'; row.t = 0; ev({ type: 'stalwarn', s: row.s }); }
      if (row.state === 'warn') { row.t += dt; if (row.t > 1.2) { row.state = 'fall'; row.t = 0; row.stals.forEach((st) => (st.armed = true)); ev({ type: 'stalfall', s: row.s }); } }
      if (row.state === 'fall') { row.t += dt; if (row.t > 0.45) { row.state = 'stuck'; ev({ type: 'stalstuck', s: row.s, x: row.q.x, y: row.q.y }); } }
    }
    // 물고기: 낮은 포물선으로 개울을 가로질러 튐
    for (const f of S.fish) {
      if (S.t >= f.next && f.z < 0) { f.t = S.t; f.dir *= -1; f.next = S.t + f.dur + 1.2 + rng() * 1.8; }
      const u = (S.t - f.t) / f.dur;
      if (u >= 0 && u <= 1) { const lat = f.a * f.dir * (2 * u - 1), p = C.pos(2, f.s, lat); f.x = p.x; f.y = p.y; f.z = 0.4 * 4 * u * (1 - u); } else f.z = -1;
    }
    // 오리 가족: 줄지어 개울을 오감, 부딪히면 꽥 흩어졌다 2.5초 뒤 돌아옴
    for (const d of S.ducks) {
      const q = d.q, lat = Math.sin(S.t * 0.22 + d.ph * 0 - d.i * 0.35) * q.hw * 0.75, p = C.pos(2, d.s, lat);
      const fl = clamp(1 - (S.t - d.flee) / 2.5, 0, 1);
      d.x = p.x + d.fx * fl; d.y = p.y + d.fy * fl; d.lat = lat;
    }
    // 벌집 떨어진 자리의 벌떼
    // 소용돌이: 잡힌 배는 3초 뱅글뱅글, 그 뒤 소용돌이가 사라짐(4초 뒤 다시 생김)
    for (const wh of S.whirls) {
      if (!wh.on) { wh.t += dt; if (wh.t > BOAT.WHIRL_BACK && !S.boats.some((b) => Math.hypot(b.x - wh.x, b.y - wh.y) < 1.2)) { wh.on = true; ev({ type: 'whirlback', x: wh.x, y: wh.y }); } continue; }
      if (wh.cap) { wh.t += dt; if (wh.t > BOAT.WHIRL_HOLD) { const b = wh.cap; b.whirl = null; wh.cap = null; wh.on = false; wh.t = 0;
        const L2 = C.locate(b.x, b.y, 3); b.h = Math.atan2(-L2.q.tx, L2.q.ty); b.u = 0.6; b.w = 0; ev({ type: 'whirlend', team: b.team, x: wh.x, y: wh.y }); } }
    }
    // 간헐천: 쉼 → 보글보글 1.2초 → 솟구침 1초
    for (const g of S.geysers) {
      g.t += dt;
      if (g.st === 'idle' && g.t > g.idle) { g.st = 'bubble'; g.t = 0; }
      else if (g.st === 'bubble' && g.t > 1.2) { g.st = 'blow'; g.t = 0; ev({ type: 'geyser', x: g.x, y: g.y }); }
      else if (g.st === 'blow' && g.t > 1.0) { g.st = 'idle'; g.t = 0; g.idle = 0.6 + rng() * 0.8; }
    }
  }

  // ---------- 배 젓기 ----------
  function stroke(p, b, side, power) {
    const key = side === 'L' ? 'lastL' : 'lastR';
    if (S.t - p[key] < BOAT.STROKE_CD || S.t - b.stunT < BOAT.STUN) return;
    p[key] = S.t; p.strokes++;
    const slow = S.t - b.beeT < 2.5 ? 0.6 : 1;
    b.u += BOAT.STROKE_V * power * slow;
    b.w += (side === 'L' ? -1 : 1) * BOAT.STROKE_TURN * power;
    const other = side === 'L' ? p.lastR : p.lastL;
    let sync = false;
    if (S.t - other < BOAT.SYNC_WIN && S.t - (b.syncT ?? -9) > 0.35) { sync = true; b.syncT = S.t; b.u += BOAT.SYNC_BONUS * slow; b.w *= 0.3; p.sync++; }
    ev({ type: 'stroke', who: p.kind, team: b.team, side, sync });
  }

  // ---------- 물대포 ----------
  /** 쏠 수 있는 것 목록(지금 맞힐 수 있는 것만) */
  function liveTargets() {
    const out = [];
    for (const t of S.targets) {
      if (!t.alive) continue;
      if ((t.kind === 'branch' || t.kind === 'trunk') && !t.armed) continue;
      if (t.kind === 'stal' && !t.armed) continue;
      out.push(t);
    }
    return out;
  }
  S.liveTargets = liveTargets;
  /** 조준선(뱃머리 → 조준점) 위에서 처음 닿는 것: 조준점 반응·조준 도움용 */
  function streamHit(p, b) {
    const [fx, fy] = dirOf(b.h), ox = b.x + fx * 0.42, oy = b.y + fy * 0.42;
    const [ax, ay] = dirOf(b.ah + p.aim.yaw), tx = b.x + ax * p.aim.dist, ty = b.y + ay * p.aim.dist;
    const dx = tx - ox, dy = ty - oy, len = Math.hypot(dx, dy) || 1;
    let best = null, bt = 1e9;
    const test = (x, y, r, ref) => {
      const t = ((x - ox) * dx + (y - oy) * dy) / (len * len);
      const tt = clamp(t, 0, 1), cx = ox + dx * tt, cy = oy + dy * tt;
      if (Math.hypot(x - cx, y - cy) < r + 0.15 && tt < bt) { bt = tt; best = ref; }
    };
    for (const t of liveTargets()) test(t.x, t.y, t.r, t);
    const o = S.boats[1 - b.team];
    if (o.done < 0) test(o.x, o.y, 0.36, o);
    return { hit: best, x: best ? ox + dx * bt : tx, y: best ? oy + dy * bt : ty, ox, oy, tx, ty };
  }
  S.streamHit = streamHit;

  function gun(p, b, inp, dt) {
    const A = p.aim;
    if (inp.center) { A.yaw = 0; A.dist = 9; }
    if (inp.aimSet) { const k = Math.min(1, 14 * dt); A.yaw += (inp.aimSet[0] - A.yaw) * k; A.dist += (inp.aimSet[1] - A.dist) * k; }   // 휴대폰으로 겨눈 곳(떨림만 조금 거름)
    if (inp.aimD) { A.yaw += inp.aimD[0]; A.dist += inp.aimD[1]; }
    if (inp.aimTo) { const [ry, rd] = BOAT.AIM_RATE; A.yaw += clamp(inp.aimTo[0] - A.yaw, -ry * dt, ry * dt); A.dist += clamp(inp.aimTo[1] - A.dist, -rd * dt, rd * dt); }
    A.yaw = clamp(A.yaw, -BOAT.YAW_MAX, BOAT.YAW_MAX); A.dist = clamp(A.dist, BOAT.AIM_MIN, BOAT.AIM_MAX);
    let H = streamHit(p, b);
    // 조준 도움: 표적 가까이면 살짝 빨려 감
    if (!H.hit) {
      let near = null, nd = 1e9;
      for (const t of liveTargets()) {
        const dx = t.x - b.x, dy = t.y - b.y, d = Math.hypot(dx, dy); if (d < 0.8 || d > BOAT.AIM_MAX + 0.5) continue;
        const ya = wrapA(Math.atan2(-dx, dy) - b.ah);
        if (Math.abs(ya) > BOAT.YAW_MAX + 0.1) continue;
        const e = Math.abs(wrapA(ya - A.yaw)) * 3 + Math.abs(d - A.dist) * 0.5;
        if (Math.abs(wrapA(ya - A.yaw)) < 0.14 && Math.abs(d - A.dist) < 3.5 && e < nd) { nd = e; near = { ya, d }; }
      }
      { const o = S.boats[1 - b.team], dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy);
        if (o.done < 0 && !o.fly && d > 1.5 && d < BOAT.AIM_MAX) { const ya = wrapA(Math.atan2(-dx, dy) - b.ah); if (Math.abs(wrapA(ya - A.yaw)) < 0.2 && Math.abs(d - A.dist) < 5) { const e = Math.abs(wrapA(ya - A.yaw)) * 3 + Math.abs(d - A.dist) * 0.5; if (e < nd) { nd = e; near = { ya, d }; } } } }
      if (near) { const k = Math.min(1, BOAT.ASSIST * dt); A.yaw += (near.ya - A.yaw) * k; A.dist += (near.d - A.dist) * k; H = streamHit(p, b); }
    }
    p.lock = H.hit ? (H.hit.id ?? 'boat') : -1;
    const want = !!inp.fire && b.air < S.t && !b.fly;
    p.firing = want && !p.dry;
    // 누르는 동안 0.3초마다 워터볼 하나(수압 0.45씩)
    if (p.firing && S.ck - p.lastBall >= BOAT.BALL_GAP && p.tank >= BOAT.BALL_COST * 0.5) {
      p.lastBall = S.ck; p.tank -= BOAT.BALL_COST;
      if (p.tank <= 0.05) { p.tank = 0; p.dry = true; ev({ type: 'dry', who: p.kind, team: p.team }); }
      throwBall(p, b);
      b.u -= BOAT.RECOIL;
    }
    if (!p.firing) {
      p.tank = Math.min(BOAT.TANK, p.tank + BOAT.REFILL * dt);
      if (p.dry && p.tank >= BOAT.REARM) p.dry = false;
    }
  }
  /** 워터볼: 배의 빠르기 + 조준 방향으로 던짐 → 조준 거리쯤에 떨어짐(포물선) */
  function throwBall(p, b) {
    const [fx, fy] = dirOf(b.h), [ax, ay] = dirOf(b.ah + p.aim.yaw);
    const x = b.x + fx * 0.42, y = b.y + fy * 0.42, z = b.z + b.hz + 0.25;
    // 4판: 조준점 자리의 물 높이에 떨어지게(내리막에서 표적 위로 넘어가지 않게). 상대 배를 겨누면 그 배가 갈 자리를 앞질러 겨눔
    let dxv = ax * BOAT.BALL_V, dyv = ay * BOAT.BALL_V, dist = p.aim.dist;
    const o = S.boats[1 - b.team];
    if (p.lock === 'boat' && o.done < 0 && !o.fly) {
      let T0 = Math.hypot(o.x - x, o.y - y) / BOAT.BALL_V;
      for (let k = 0; k < 3; k++) { const gx = o.x + (o.vx - b.vx) * T0 - x, gy = o.y + (o.vy - b.vy) * T0 - y; dist = Math.hypot(gx, gy); T0 = dist / BOAT.BALL_V; dxv = (gx / (dist || 1)) * BOAT.BALL_V; dyv = (gy / (dist || 1)) * BOAT.BALL_V; }
    }
    const T = Math.max(0.12, dist / BOAT.BALL_V), zEnd = C.locate(x + (dxv / BOAT.BALL_V) * dist, y + (dyv / BOAT.BALL_V) * dist, b.path).q.z + (p.lock === 'boat' ? 0.25 : 0);
    const vz = (zEnd - z + 0.5 * BOAT.G * T * T) / T;
    S.balls.push({ x, y, z, vx: b.vx + dxv, vy: b.vy + dyv, vz, t: 0, team: p.team, who: p.kind, id: (S.ballN = (S.ballN || 0) + 1) });
    ev({ type: 'throw', team: p.team, who: p.kind });
  }
  function breakTarget(hit, p, team) {
    hit.alive = false; p.broken++; if (hit.kind === 'balloon') p.pops++;
    ev({ type: 'break', kind: hit.kind, id: hit.id, x: hit.x, y: hit.y, who: p.kind, team });
    if (hit.kind === 'hive') hit.beesT = S.t;
    // 나무 줄기 토막: 그 바깥쪽 토막과 가지 뭉치는 붙들 데가 없어 떠내려감
    if (hit.kind === 'trunk') for (const o of [...hit.tree.parts, hit.tree.crown]) if (o.alive && o.i > hit.i) { o.alive = false; ev({ type: 'swept', id: o.id, x: o.x, y: o.y, kind: o.kind }); }
  }
  function updateBalls(dt0) {
    const N = 4, dt = dt0 / N;   // 빠른 공이 표적을 건너뛰지 않게 잘게 나눠 움직임
    for (let i = S.balls.length - 1; i >= 0; i--) {
      const w = S.balls[i], o = S.boats[1 - w.team], me = S.boats[w.team], p = S.players.find((q) => q.kind === w.who);
      for (let k = 0; k < N; k++) {
        w.t += dt; w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt; w.vz -= BOAT.G * dt;
        let hit = null;
        for (const t of liveTargets()) { const top = C.locate(t.x, t.y).q.z + (t.h ?? 0) + 0.7; if (Math.hypot(w.x - t.x, w.y - t.y) < t.r + BOAT.BALL_R && w.z < top) { hit = t; break; } }
        if (!hit && o.done < 0 && !o.fly && Math.hypot(w.x - o.x, w.y - o.y) < 0.5 && w.z < o.z + o.hz + 0.8 && w.z > o.z + o.hz - 0.4) hit = o;
        if (hit === o) {
          // 맞은 배: 경직(노 안 먹힘) + 크게 느려짐 + 공이 날아간 쪽으로 밀리고 빙글
          const rx = w.vx - me.vx, ry = w.vy - me.vy, l = Math.hypot(rx, ry) || 1;
          o.stunT = S.t; o.u *= BOAT.STUN_SLOW;
          o.vx = o.vx * BOAT.STUN_SLOW + (rx / l) * BOAT.STUN_PUSH; o.vy = o.vy * BOAT.STUN_SLOW + (ry / l) * BOAT.STUN_PUSH;
          o.w += (rng() < 0.5 ? -1 : 1) * (2.5 + rng() * 1.5);
          p.boatHit += 1; ev({ type: 'soaked', team: o.team, by: w.who, x: w.x, y: w.y, z: w.z });
          S.balls.splice(i, 1); break;
        }
        if (hit) {
          hit.hp -= 1; hit.hitT = S.t; ev({ type: 'ballhit', x: w.x, y: w.y, z: w.z, team: w.team });
          if (hit.hp <= 0) breakTarget(hit, p, w.team);
          S.balls.splice(i, 1); break;
        }
        const wz = C.locate(w.x, w.y).q.z;
        if (w.z <= wz || w.t > 2) { ev({ type: 'plop', x: w.x, y: w.y, z: wz }); S.balls.splice(i, 1); break; }
      }
    }
  }

  // ---------- 한 걸음 ----------
  /** @param {object} inputs {고양이: 운전 {strokeL, strokeR (세기 0~1)} / 사수 {aimD:[dyaw,ddist] | aimTo:[yaw,dist] | aimSet:[yaw,dist], center, fire}} */
  function step(dt, inputs) {
    if (S.over) return;
    const practice = S.pre > 0;
    S.ck = (S.ck || 0) + dt;   // 연습 때도 가는 시계(워터볼 연사 간격용)
    if (practice) S.pre -= dt; else S.t += dt;
    if (!practice && S.pre <= 0 && !S.started) { S.started = true; ev({ type: 'go' }); }
    const lead = Math.max(...S.boats.map((b) => b.prog));
    if (!practice) updateWorld(dt, lead);
    for (const p of S.players) {
      const b = S.boats[p.team], inp = inputs[p.kind] || {};
      if (b.done >= 0) { p.firing = false; p.shot = null; continue; }
      if (p.role === 'gun') gun(p, b, inp, dt);
      else if (!practice && b.air < S.t && !b.whirl && !b.fly) { if (inp.strokeL) stroke(p, b, 'L', inp.strokeL === true ? 0.85 : inp.strokeL); if (inp.strokeR) stroke(p, b, 'R', inp.strokeR === true ? 0.85 : inp.strokeR); }
    }
    updateBalls(dt);
    if (practice) { for (const b of S.boats) { const q = C.locate(b.x, b.y, b.path).q; b.ah += wrapA(Math.atan2(-q.tx, q.ty) - b.ah) * Math.min(1, 6 * dt); } return; }
    const { cs, ss } = solids();
    for (const b of S.boats) {
      if (b.done >= 0) { b.u *= Math.max(0, 1 - 2 * dt); const [fx, fy] = dirOf(b.h); b.x += fx * b.u * dt; b.y += fy * b.u * dt; continue; }
      // 폭포에서 날아가는 중: 그 속도 그대로 앞으로 + 중력. 물에 닿으면 첨벙
      if (b.fly) {
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= BOAT.G * dt; b.h += b.w * dt * 0.3;
        let Lf = C.locate(b.x, b.y, 3);
        if (Lf.inside < BOAT.BOAT_R) {   // 양옆은 절벽: 물길 밖으로는 못 나감
          const sg = Math.sign(Lf.lat) || 1, nx = -Lf.q.ty * sg, ny = Lf.q.tx * sg, pen = BOAT.BOAT_R - Lf.inside;
          b.x -= nx * pen; b.y -= ny * pen; const vn = b.vx * nx + b.vy * ny; if (vn > 0) { b.vx -= vn * nx; b.vy -= vn * ny; }
          Lf = C.locate(b.x, b.y, 3);
        }
        if ((b.z <= Lf.q.z && !Lf.q.fall) || S.t - b.flyT > 3) {
          b.fly = false; const imp = Math.min(1, -b.vz / 9); b.z = Lf.q.z; b.u *= 0.55; b.vx *= 0.7; b.vy *= 0.7; b.w += (rng() - 0.5) * 2 * imp;
          b.path = Lf.path; b.s = Lf.q.s; b.prog = Math.max(b.prog, C.prog(Lf)); b.hz = C.surf(b.path, b.s, Lf.lat); b.hv = 0; b.sfT = -9;
          ev({ type: 'splashdown', team: b.team, x: b.x, y: b.y, z: b.z, k: imp });
        }
        continue;
      }
      // 간헐천에 떠 있는 중
      if (b.air > S.t) continue;
      if (b.air > S.t - dt * 1.5 && !b.landed) { b.landed = true; b.u *= 0.5; ev({ type: 'land', team: b.team, x: b.x, y: b.y }); }
      // 소용돌이에 잡힌 중: 가운데를 빙글빙글
      if (b.whirl) { const wh = b.whirl; b.wa = (b.wa ?? 0) + 4 * dt; b.x = wh.x + Math.cos(b.wa) * 0.35; b.y = wh.y + Math.sin(b.wa) * 0.35; b.h += 5 * dt; b.u = 0; b.vx = b.vy = 0; continue; }
      const Lc = C.locate(b.x, b.y, b.path);
      const q = Lc.q, behind = lead - b.prog > BOAT.CATCHUP_GAP ? BOAT.CATCHUP : 0;
      const flow = q.flow + behind; b.flow = flow;
      if (q.fall && !b.fell) {   // 폭포 끝에 닿음 → 날아감(지금 속도 그대로 + 물살 조금)
        b.fell = true; b.fly = true; b.flyT = S.t; b.vz = 0.6; b.hz = b.hv = 0; b.vx = b.vx * BOAT.FALL_KEEP + q.tx * 0.6; b.vy = b.vy * BOAT.FALL_KEEP + q.ty * 0.6;   // 4판: 덜 멀리
        ev({ type: 'fall', team: b.team, x: b.x, y: b.y, v: Math.hypot(b.vx, b.vy) }); continue;
      }
      const bees = S.t - b.beeT < 2.5;
      b.u *= Math.max(0, 1 - BOAT.DRAG * dt);
      b.u = clamp(b.u, -0.6, BOAT.MAX_U);
      b.w *= Math.max(0, 1 - BOAT.TURN_DRAG * dt);
      if (bees) b.w += Math.sin(S.t * 9 + b.team) * 3 * dt;
      b.h += b.w * dt;
      const ph0 = Math.atan2(-q.tx, q.ty);   // 물길 방향
      b.h += wrapA(ph0 - b.h) * Math.min(1, BOAT.ALIGN * dt);
      b.ah += wrapA(ph0 - b.ah) * Math.min(1, 6 * dt);
      const [fx, fy] = dirOf(b.h);
      // 물살은 물길 방향으로 흐르지만 배는 뱃머리 쪽으로 비스듬히 타고 감(빠를수록 옆으로도 잘 감)
      const cv = BOAT.CARVE * Math.max(0, fx * q.tx + fy * q.ty);
      let cx = q.tx * (1 - cv) + fx * cv, cy = q.ty * (1 - cv) + fy * cv; { const l = Math.hypot(cx, cy) || 1; cx /= l; cy /= l; }
      const gx = fx * b.u + cx * flow, gy = fy * b.u + cy * flow;
      const k = Math.min(1, BOAT.SIDE_DRAG * dt);
      b.vx += (gx - b.vx) * k; b.vy += (gy - b.vy) * k;
      b.x += b.vx * dt; b.y += b.vy * dt;
      // 둑: 안쪽으로 밀어 넣고, 둑을 따라 미끄러지게(멈추지 않음. 1판 '둑에서 못 나감' 버그 고침)
      let L2 = C.locate(b.x, b.y, b.path);
      const room = L2.inside - 0.08;   // 4판: 비스듬한 둑을 조금 타고 오를 수 있게
      if (room < 0) {
        const s = Math.sign(L2.lat) || 1, nx = -L2.q.ty * s, ny = L2.q.tx * s;   // 바깥쪽
        b.x += nx * room; b.y += ny * room;
        const vn = b.vx * nx + b.vy * ny;
        if (vn > 0) { b.vx -= vn * nx * 1.08; b.vy -= vn * ny * 1.08; if (vn > 0.5) { b.hv = Math.max(b.hv, Math.min(0.2, vn * 0.04)); b.u *= 0.8; evb(b, { type: 'bank', team: b.team, x: b.x, y: b.y }); } }
        const ph = Math.atan2(-L2.q.tx, L2.q.ty); b.h += wrapA(ph - b.h) * Math.min(1, 2.5 * dt);
        L2 = C.locate(b.x, b.y, b.path);
      }
      // 출발 연못 뒤쪽 벽
      if (L2.path === 0 && L2.q.s < 0.6) { const back = 0.6 - L2.q.s, vt = b.vx * L2.q.tx + b.vy * L2.q.ty; b.x += L2.q.tx * back; b.y += L2.q.ty * back; if (vt < 0) { b.vx -= vt * L2.q.tx; b.vy -= vt * L2.q.ty; } }
      // 부딪힘
      for (const c of cs) collideCircle(b, c);
      for (const sg of ss) collideSeg(b, sg);
      oars(b, cs, ss);
      // 벌떼
      const hv = S.hive;
      if (!hv.alive && S.t - hv.beesT < 7 && Math.hypot(b.x - hv.x, b.y - hv.y) < 1.6 && S.t - b.beeT > 2.5) { b.beeT = S.t; ev({ type: 'bees', team: b.team }); }
      // 소용돌이
      for (const wh of S.whirls) if (wh.on && !wh.cap && Math.hypot(b.x - wh.x, b.y - wh.y) < BOAT.WHIRL_R) { wh.cap = b; wh.t = 0; b.whirl = wh; b.wa = Math.atan2(b.y - wh.y, b.x - wh.x); ev({ type: 'whirl', team: b.team, x: wh.x, y: wh.y }); break; }
      // 간헐천
      for (const g of S.geysers) if (g.st === 'blow' && g.t < 0.5 && Math.hypot(b.x - g.x, b.y - g.y) < BOAT.GEY_R) { b.air = S.t + BOAT.AIR; b.landed = false; b.vx = b.vy = 0; b.u = 0; ev({ type: 'lift', team: b.team, x: g.x, y: g.y }); }
      // 자리·진행
      const L3 = C.locate(b.x, b.y, b.path);
      const pathWas = b.path;
      b.path = L3.path; b.s = L3.q.s; b.lat = L3.lat; b.z = L3.q.z; b.sec = L3.q.sec;
      // 위아래(4판): 물 위 울퉁불퉁·계단 낙차·비스듬한 둑을 따라가다, 물이 꺼지는 것보다 빨리 떨어지지 못하면 떠오름 → 통통
      { const out = Math.abs(b.lat) - (L3.q.hw - BOAT.BANK_IN), bank = out > 0 ? out * BOAT.BANK_K : 0;
        b.sc = L3.q.s + (b.x - L3.q.x) * L3.q.tx + (b.y - L3.q.y) * L3.q.ty;   // 표본 사이에서도 이어지는 진행 거리(표본마다 높이가 툭툭 바뀌지 않게)
        b.bk = (b.bk ?? 0) + (bank - (b.bk ?? 0)) * Math.min(1, 10 * dt);   // 비스듬한 둑을 타고 오른 높이는 따로(둑에서 튕겨 날지 않게)
        const sf = C.surf(b.path, b.sc, b.lat), fresh = pathWas !== b.path || S.t - (b.sfT ?? -9) > dt * 1.5;
        const rate = fresh ? 0 : clamp((sf - b.sf) / dt, -6, 3);
        b.sf = sf; b.sfT = S.t;
        if (fresh) { b.hz = Math.max(b.hz, sf); b.hv = Math.max(0, b.hv); }
        // 5판: 부력 = 스프링 + 물 감쇠(무게감 체크리스트). 물속에서는 수면으로 끌려 올라오되 감쇠가 커서 덜 튐, 물 밖에서는 중력만
        const wasUp = b.up;
        if (b.hz < sf) b.hv += (BOAT.BUOY_K * (sf - b.hz) - BOAT.BUOY_C * b.hv) * dt;   // 감쇠는 배 자신의 위아래 속도에: 무거운 배는 잔물결을 다 따라가지 않음
        else b.hv -= BOAT.HOP_G * dt;
        b.hz += b.hv * dt;
        if (b.hz < sf - BOAT.SINK_MAX) { b.hz = sf - BOAT.SINK_MAX; if (b.hv < rate * 0.5) b.hv = rate * 0.5; }   // 잠기는 깊이 제한
        b.up = b.hz - sf > 0.04;
        if (wasUp && b.hz <= sf) { const rel = b.hv - rate; if (rel < -1.5) { b.u *= 0.92; evb(b, { type: 'thud', team: b.team, x: b.x, y: b.y, k: Math.min(1, -rel / 5) }, 0.25); } }
        // 비스듬한 둑 위에 있으면 안쪽으로 미끄러져 내려옴
        if (bank > 0 && !b.up) { const sg = Math.sign(b.lat) || 1, nx = -L3.q.ty * sg, ny = L3.q.tx * sg; b.vx -= nx * BOAT.G * BOAT.BANK_K * 0.5 * dt; b.vy -= ny * BOAT.G * BOAT.BANK_K * 0.5 * dt; } }
      b.prog = Math.max(b.prog - 0.5, C.prog(L3));
      // 끼임 방지: 2초 동안 0.3m도 못 나가면 가운데 앞쪽으로 빼 줌
      if (!b.stk || S.t - b.stk.t > 1.3) { if (b.stk && b.prog - b.stk.p < 0.3) { const w = C.walk(b.path, b.s, 0.6, b.path === 2 ? 2 : 1), p = C.pos(w.path, w.s, 0);
        // 막힌 것에 눌려 있었으면 틈 쪽으로 옆으로 비켜 줌, 아니면 물길 가운데 쪽으로
        if (b.sl && S.t - b.sl[2] < 0.6) { b.x += b.sl[0] * 0.55; b.y += b.sl[1] * 0.55; b.vx += b.sl[0] * 2; b.vy += b.sl[1] * 2; } else { b.x = lerp(b.x, p.x, 0.6); b.y = lerp(b.y, p.y, 0.6); } b.h = Math.atan2(-p.q.tx, p.q.ty); b.w = 0; ev({ type: 'unstick', team: b.team }); } b.stk = { t: S.t, p: b.prog }; }
      if (b.path === 3 && b.s >= C.FIN) { b.done = S.t; ev({ type: 'finish', team: b.team }); if (S.winner < 0) S.winner = b.team; }
    }
    // 배끼리 부딪힘
    const [a, c] = S.boats, dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy), m = BOAT.BOAT_R * 2;
    if (d < m && d > 1e-6 && a.air < S.t && c.air < S.t && !a.whirl && !c.whirl && !a.fly && !c.fly) { const k = (m - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * k; a.y -= ny * k; c.x += nx * k; c.y += ny * k; a.vx -= nx * 0.4; a.vy -= ny * 0.4; c.vx += nx * 0.4; c.vy += ny * 0.4; if (!S.bumping) ev({ type: 'bump', x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 }); S.bumping = true; } else S.bumping = false;
    if (S.winner >= 0 && S.boats.every((b) => b.done >= 0 || S.t - S.boats[S.winner].done > 2)) S.over = true;
    if (!S.over && S.t >= S.dur) { S.winner = a.prog >= c.prog ? 0 : 1; S.over = true; }
  }

  function hit(b, nx, ny, pen, kind, ref, x, y, slide) {
    b.x += nx * pen; b.y += ny * pen;
    // 막힌 곳에서는 물이 틈 쪽으로 돌아 흐름: 배를 틈 쪽으로 밀어 줌(물살에 눌려 꼼짝 못 하지 않게)
    if (slide) { b.sl = [slide[0], slide[1], S.t]; const k = 0.06 + 0.02 * (b.flow || 3); b.vx += slide[0] * k; b.vy += slide[1] * k; b.x += slide[0] * 0.012; b.y += slide[1] * 0.012; }
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) { b.vx -= vn * nx * 1.15; b.vy -= vn * ny * 1.15; }
    const hard = -vn > 0.35;
    if (kind === 'fish') { b.vx += -ny * 0.9 * (ref.dir || 1); b.vy += nx * 0.9 * (ref.dir || 1); b.u *= 0.55; evb(b, { type: 'fishhit', team: b.team, x, y }, 1); return; }
    if (kind === 'duck') { b.u *= 0.6; ref.flee = S.t; ref.fx = -nx * 0.8; ref.fy = -ny * 0.8; evb(b, { type: 'duck', team: b.team, x, y }, 1); return; }
    if (kind === 'spoke') { const W = S.wheel; b.vx -= W.tx * 0.9; b.vy -= W.ty * 0.9; b.u *= 0.4; evb(b, { type: 'wheel', team: b.team, x, y }, 0.8); return; }
    if (hard) { b.hv = Math.max(b.hv, Math.min(0.3, -vn * BOAT.HIT_UP)); b.u *= 0.55; b.w += (rng() - 0.5) * 1.6; evb(b, { type: kind === 'rock' || kind === 'post' || kind === 'ledge' ? 'rock' : kind, team: b.team, x, y }, 0.6); }
  }
  /** 노 끝(양옆)도 둑·장애물에 닿으면 배가 밀려남: 노가 벽을 뚫고 지나가지 않게 */
  function oars(b, cs, ss) {
    const rx = Math.cos(b.h), ry = Math.sin(b.h), R0 = BOAT.OAR_R;
    for (const sg of [-1, 1]) {
      const ox = rx * sg * BOAT.OAR, oy = ry * sg * BOAT.OAR;
      const push = (nx, ny, pen) => {   // (nx, ny) = 밀려나는 방향
        b.x += nx * pen; b.y += ny * pen;
        const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= vn * nx; b.vy -= vn * ny; }
        b.w += clamp((ox * ny - oy * nx) * pen * 8, -0.12, 0.12);   // 닿은 노 쪽이 밀리며 배가 돎
      };
      const Lo = C.locate(b.x + ox, b.y + oy, b.path);
      if (Lo.inside < BOAT.OAR_BANK) { const s = Math.sign(Lo.lat) || 1; push(Lo.q.ty * s, -Lo.q.tx * s, BOAT.OAR_BANK - Lo.inside); }   // 4판: 둑이 비스듬해서 노 끝은 비탈 안쪽 조금까지 들어감
      const tx = b.x + ox, ty = b.y + oy;
      for (const c of cs) { if (c.kind === 'fish' || c.kind === 'duck') continue; const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), m = c.r + R0; if (d < m && d > 1e-6) push(dx / d, dy / d, m - d); }
      for (const s of ss) { if (s.h != null) continue; const ex = s.bx - s.ax, ey = s.by - s.ay, l2 = ex * ex + ey * ey || 1, t = clamp(((tx - s.ax) * ex + (ty - s.ay) * ey) / l2, 0, 1), dx = tx - (s.ax + ex * t), dy = ty - (s.ay + ey * t), d = Math.hypot(dx, dy), m = s.r + R0; if (d < m && d > 1e-6) push(dx / d, dy / d, m - d); }
    }
  }
  function collideCircle(b, c) {
    const dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy), m = c.r + BOAT.BOAT_R;
    if (d < m && d > 1e-6) hit(b, dx / d, dy / d, m - d, c.kind, c.ref, c.x, c.y, c.slide);
  }
  function collideSeg(b, s) {
    const ex = s.bx - s.ax, ey = s.by - s.ay, l2 = ex * ex + ey * ey || 1;
    const t = clamp(((b.x - s.ax) * ex + (b.y - s.ay) * ey) / l2, 0, 1), cx = s.ax + ex * t, cy = s.ay + ey * t;
    const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy), m = s.r + BOAT.BOAT_R;
    if (!(d < m && d > 1e-6)) return;
    if (s.h != null) {
      // 낮은 턱: 떠 있으면 위로 지나감, 빠르게 들이받으면 타고 넘어 튀어 오름
      if (b.hz - (b.sf ?? 0) > s.h - 0.04) return;
      const vn = -(b.vx * dx + b.vy * dy) / d;
      if (vn > BOAT.LEDGE_V) { b.hv = Math.max(b.hv, BOAT.HOP * vn); b.hz = (b.sf ?? 0) + s.h; b.u *= 0.92; evb(b, { type: 'hop', team: b.team, x: cx, y: cy, k: Math.min(1, vn / 10) }, 0.3); return; }
    }
    hit(b, dx / d, dy / d, m - d, s.kind, null, cx, cy, s.slide);
  }

  function result() {
    const pts = (p) => p.role === 'drive' ? Math.round(p.strokes / 4) + p.sync : p.broken * 3 + p.boatHit * 2;
    const goals = Object.fromEntries(S.players.map((p) => [p.kind, pts(p)]));
    const by = (team) => S.players.filter((p) => p.team === team).sort((x, y) => goals[y.kind] - goals[x.kind]).map((p) => p.kind);
    const w = Math.max(0, S.winner), win = by(w), lose = by(1 - w);
    const pct = (t) => Math.round(Math.min(1, S.boats[t].prog / C.LEN) * 100);
    return { winnerTeam: w, score: [pct(0), pct(1)], scorePct: true, win, lose, mvp: win[0], goals, stat: '활약', unit: '점',
      role: Object.fromEntries(S.players.map((p) => [p.kind, p.role])), finished: S.boats.map((b) => b.done >= 0), time: S.boats.map((b) => b.done),
      strokes: Object.fromEntries(S.players.map((p) => [p.kind, p.strokes])), sync: Object.fromEntries(S.players.map((p) => [p.kind, p.sync])),
      broken: Object.fromEntries(S.players.map((p) => [p.kind, p.broken])) };
  }
  return { S, C, step, result, rng };
}

// ---------- 컴퓨터 고양이 ----------
export const BOAT_BOT = { PERIOD: 0.36, JITTER: 0.25, LOOK: 2.4, SWERVE: 0.22, TOL: 0.1, SYNC_P: 0.85, MISS: 0.06, FIRE_P: 0.9 };
/** 운전: 앞쪽 길(장애물 피한 가로 자리)을 향해 뱃머리를 맞춤. 사수: 길을 막는 것 → 상대 배 순서로 쏨 */
export function boatBot(B, kind, mem, P = BOAT_BOT) {
  const S = B.S, C = B.C, p = S.players.find((q) => q.kind === kind), b = S.boats[p.team];
  mem.skill ??= 0.82 + B.rng() * 0.18;
  mem.br ??= B.rng() < 0.5 ? 1 : 2;
  const out = {};
  if (b.done >= 0) return out;
  if ((b.path === 1 || b.path === 2) && b.s > 5) mem.br = b.path;
  const br = mem.br;
  const { cs, ss } = S.solids();
  if (p.role === 'drive') {
    if (S.pre > 0 || b.whirl || b.air > S.t) return out;
    mem.next ??= S.t + 0.2 * B.rng();
    const fast = C.at(b.path, b.s).fast, spd = Math.hypot(b.vx, b.vy);
    if (b.fly) return out;
    // 갈림길 입구에서는 겹친 곳이라 다른 길로 읽힐 수 있음 → 내가 고른 길로 봄
    const onWrong = (b.path === 1 || b.path === 2) && b.path !== br;
    const look = P.LOOK + spd * 0.55;
    const W = onWrong ? { path: br, s: Math.min(C.paths[br].len, b.s + look) } : C.walk(b.path, b.s, look * (fast ? 1.15 : 1), br), q = C.at(W.path, W.s);
    // 가로 자리 고르기: 앞 구간의 장애물·소용돌이·간헐천을 피하고 가운데 쪽
    const lim = Math.max(0, q.hw - 0.62), cands = [];
    for (let i = 0; i <= 16; i++) cands.push(-lim + (2 * lim * i) / 16);
    const ahead = (x, y) => { const L = C.locate(x, y, W.path); const pr = C.prog(L) - b.prog; return pr > -0.3 && pr < look * 1.5 + 1.2 ? L : null; };
    const obs = [];
    for (const c of cs) { if (c.kind === 'duck' || c.kind === 'fish') continue; const L = ahead(c.x, c.y); if (L) obs.push([L.lat, c.r + (c.kind === 'stal' ? 0.45 : 0.6)]); }
    for (const sg of ss) { for (let t = 0; t <= 1; t += 0.1) { const L = ahead(lerp(sg.ax, sg.bx, t), lerp(sg.ay, sg.by, t)); if (L) obs.push([L.lat, 0.65]); } }
    for (const wh of S.whirls) if (wh.on) { const L = ahead(wh.x, wh.y); if (L) obs.push([L.lat, 1.0]); }
    for (const g of S.geysers) if (g.st !== 'idle' || g.t > g.idle - 1.5) { const L = ahead(g.x, g.y); if (L) obs.push([L.lat, BOAT.GEY_R + 0.45]); }
    for (const row of S.rows) if (row.state === 'warn' || row.state === 'fall') { const L = ahead(row.q.x, row.q.y); if (L) for (const st of row.stals) obs.push([st.lat, 0.67]); }
    let wantLat = 0;
    // 종유석 줄이 앞에 있으면 뚫린 칸을 노림
    if (b.path === 1) for (const row of S.rows) if (row.state !== 'idle' && row.s > b.s - 0.3 && row.s - b.s < look * 2 + 2 && row.stals.some((st) => st.alive)) { wantLat = row.gap; cands.push(row.gap); break; }
    if (S.dam && Math.abs(C.prog(C.locate(S.dam.q.x, S.dam.q.y, 0)) - b.prog - 6) < 12) wantLat = S.dam.gate;
    const W0 = S.wheel, dW = C.prog(C.locate(W0.x, W0.y, 0)) - b.prog;
    let best = 0, bc = 1e9;
    for (const lat of cands) {
      let c = Math.abs(lat - wantLat) * 0.6 + Math.abs(lat - b.lat) * 0.25;
      for (const [ol, r] of obs) { const d = Math.abs(lat - ol); if (d < r) c += 6 + (r - d) * 8; }
      if (c < bc) { bc = c; best = lat; }
    }
    mem.plan = [best, wantLat, look, obs.length];   // (살펴보기용)
    const T = C.pos(W.path, W.s, best);
    // 빠른 물살에서는 멀리 겨누는 것만으로는 옆으로 못 감 → 옆으로 벗어난 만큼 뱃머리를 더 틂
    // 빠른 물살에서는 멀리 겨누는 것만으로는 옆으로 못 감 → 옆으로 벗어난 만큼 뱃머리를 더 틂
    const want = Math.atan2(-(T.x - b.x), T.y - b.y) + clamp((best - b.lat) * P.SWERVE, -0.55, 0.55);
    const err = wrapA(want - b.h) - b.w * 0.3;   // + = 왼쪽으로 돌아야 함 → 오른쪽 노
    // 기다릴 때: 댐 문이 닫혀 있고 가까움 / 물레방아 살이 바로 앞
    let wait = false;
    const dDam = C.prog(C.locate(S.dam.q.x, S.dam.q.y, 0)) - b.prog;
    if (!S.damOpen() && dDam > 0.3 && dDam < 2.0) wait = true;
    if (dW > 0.2 && dW < 1.4) {   // 물레방아: 0.7초 안에 살이 내 앞을 지나가면 기다림
      const Wh = S.wheel, lim = Math.acos(Wh.hub / Wh.R);
      for (const tau of [0, 0.25, 0.5, 0.75]) for (let i = 0; i < Wh.n; i++) { const a = wrapA(Wh.a + Wh.spin * tau + (i * Math.PI * 2) / Wh.n); if (Math.abs(a) < lim && Math.abs(Wh.hub * Math.tan(a) - b.lat) < 0.5) wait = true; }
    }
    const t = S.t;
    if (t >= mem.next) {
      mem.next = t + P.PERIOD * (1 + (B.rng() - 0.5) * P.JITTER * 2) / mem.skill;
      if (!wait && B.rng() > P.MISS) {
        const pw = 0.7 + 0.3 * mem.skill;
        // 한쪽 노: 돌아야 하는 만큼만 세게(한 번에 최대 1.25rad 돎)
        const tp = clamp(Math.abs(err) / 1.25, 0.2, 1);
        if (err > P.TOL * 2.5) out.strokeR = tp;
        else if (err < -P.TOL * 2.5) out.strokeL = tp;
        else if (B.rng() < P.SYNC_P * mem.skill) { out.strokeL = pw; out.strokeR = pw; if (err > P.TOL) out.strokeL *= 0.85; if (err < -P.TOL) out.strokeR *= 0.85; }
        else out[err > 0 ? 'strokeR' : 'strokeL'] = pw;
      }
    }
    return out;
  }
  // 사수
  const pick = () => {
    let best = null, bs = -1e9;
    const o = S.boats[1 - b.team];
    for (const t of S.liveTargets()) {
      const dx = t.x - b.x, dy = t.y - b.y, d = Math.hypot(dx, dy); if (d < 2.5 || d > 19) continue;
      const ya = wrapA(Math.atan2(-dx, dy) - b.ah); if (Math.abs(ya) > 0.7) continue;
      let sc = -d * 0.12 - Math.abs(ya);
      if (t.kind === 'balloon') sc += S.pre > 0 ? 5 : 1;
      if (t.kind === 'stal' || t.kind === 'branch' || t.kind === 'log' || t.kind === 'trunk') { const L = C.locate(t.x, t.y, b.path); sc += Math.abs(L.lat - b.lat) < 0.9 ? 4 : 1; }
      if (t.kind === 'hive') sc += Math.hypot(o.x - t.x, o.y - t.y) < 6 && o.prog > b.prog ? 6 : -9;
      if (sc > bs) { bs = sc; best = { ya, d, sc }; }
    }
    if (o.done < 0) { const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy), ya = wrapA(Math.atan2(-dx, dy) - b.ah);
      if (d > 2 && d < 16 && Math.abs(ya) < 0.7 && o.prog > b.prog - 0.3) { const sc = 2.5 - d * 0.12; if (sc > bs) { bs = sc; best = { ya, d, sc }; } } }
    return best;
  };
  const clk = S.pre > 0 ? -S.pre : S.t;
  mem.re ??= -99;
  if (clk >= mem.re) { mem.tg = pick(); mem.re = clk + 0.15; }
  const tg = mem.tg;
  if (tg) {
    out.aimTo = [tg.ya, tg.d];
    const ok = Math.abs(wrapA(tg.ya - p.aim.yaw)) < 0.1 && Math.abs(tg.d - p.aim.dist) < 1.5;
    mem.hold ??= false;
    if (p.dry) mem.hold = false;
    else if (ok && (p.tank > 0.8 || mem.hold) && B.rng() < P.FIRE_P) mem.hold = true;
    out.fire = mem.hold && p.lock !== -1;
  } else { out.aimTo = [0, 9]; mem.hold = false; }
  return out;
}
