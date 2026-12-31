// 텐트와 가구: 이름, 값, 차지하는 칸, 놓는 규칙. 모양은 data/gear.json(tools/make_camp.py 가 빚음), 그림은 img/g-<이름표>.webp
//  · 가구 자리는 지워지지 않는 저장(vault 의 tent)에 {x, y, r} 로 적힘: x, y = 왼쪽 앞 칸(0 부터), r = 오른쪽으로 90도씩 돌린 횟수
//  · 깔개(rug) 위에는 다른 가구를 놓을 수 있고, 랜턴은 탁자(top) 위에 올라감
import { V } from './vault.js';
export const CELL = .42;
/** 텐트 열하나(그림 그대로 늘어놓은 차례가 안의 방 Room1~11 의 번호). w × d = 안의 칸 수
 *  door 텐트 가운데에서 문 앞에 서는 자리까지 · dx 문이 옆으로 치우친 만큼 · wall 못 지나가는 둥근 자리 [옆, 뒤, 반지름] · big 울타리를 넓힘 · pack 나중에 부르는 묶음(tools/fine/room8.py, 받은 그림 40·41) · sky 방 밖의 색 [위, 가운데, 아래] · light 방 안의 빛 [해, 위, 아래]. 없으면 캠핑장의 노을 */
export const TENT = [
  { id: 'tent1', n: '좁은 천막', v: 0, w: 3, d: 3, mesh: 'Tarp', door: .98, wall: [[-.30, .1, .36], [.30, .1, .36]] },
  { id: 'tent2', n: '세모 텐트', v: 120, w: 5, d: 4, mesh: 'Tent2', door: 1.04, wall: [[-.30, .1, .52], [.30, .1, .52]] },
  { id: 'tent3', n: '커다란 텐트', v: 300, w: 7, d: 5, mesh: 'Bell', door: 1.42, wall: [[0, .02, .86]], big: 1 },
  { id: 'tent4', n: '버섯 텐트', v: 160, w: 5, d: 4, pack: 'fine_t4', door: 1.02, wall: [[0, .04, .80]], sky: ['#4f6a58', '#8a9a68', '#6b5a48'], light: ['#ffe8c8', '#fff5ec', '#dcc4aa'] },
  { id: 'tent5', n: '수박 텐트', v: 200, w: 5, d: 5, pack: 'fine_t5', door: 1.06, wall: [[-.22, .03, .72], [.22, .03, .72]], sky: ['#4c7a5a', '#8fb878', '#5f8f5a'], light: ['#fff0dc', '#fff6f2', '#e6cabf'] },
  { id: 'tent6', n: '눈집 텐트', v: 240, w: 6, d: 5, pack: 'fine_t6', door: 1.44, wall: [[0, .04, .96], [-.42, -1.0, .13], [.42, -1.0, .13]], sky: ['#5f86b8', '#a9cbe6', '#8fb0d0'], light: ['#f0f6ff', '#e4f1ff', '#a6c4e4'] },
  { id: 'tent7', n: '고양이 텐트', v: 340, w: 7, d: 5, pack: 'fine_t7', door: 1.10, wall: [[-.20, .0, .76], [.20, .0, .76]], sky: ['#8a5a5e', '#d99a72', '#a8705c'], light: ['#ffe9cc', '#fff3e8', '#e2c2a6'] },
  { id: 'tent8', n: '꽃밭 텐트', v: 420, w: 7, d: 6, pack: 'fine_t8', door: 1.16, wall: [[0, .0, .98]], sky: ['#8fb0e0', '#f3c6b8', '#8fae74'], light: ['#ffecd0', '#f4f5ff', '#cdd4a8'] },
  { id: 'tent9', n: '해적선 텐트', v: 480, w: 8, d: 5, pack: 'fine_t9', door: 1.02, dx: .27, wall: [[-.62, .14, .42], [0, .0, .50], [.62, -.14, .40]], sky: ['#3f78a8', '#8cc4dc', '#3f86a8'], light: ['#fff0d4', '#eef6ff', '#ceb89c'] },
  { id: 'tent10', n: '로켓 텐트', v: 560, w: 8, d: 6, pack: 'fine_t10', door: 1.00, wall: [[0, .0, .78]], sky: ['#15183c', '#2c2f6a', '#1c1f4a'], light: ['#fff9f0', '#f3f5ff', '#c9c8d0'] },
  { id: 'tent11', n: '별빛 성 텐트', v: 700, w: 9, d: 6, pack: 'fine_t11', door: 1.00, wall: [[0, .02, .72], [-.78, .0, .25], [.78, .0, .25]], sky: ['#2c2a62', '#6a569e', '#4a3f7c'], light: ['#fff0f8', '#efeaff', '#c2b2dc'] },
].map((t, i) => ({ slot: 'tent', mesh: 'Tent' + (i + 1), room: 'Room' + (i + 1), ...t, big: !!(t.big || t.pack) }));
const L = (kind, T) => T.map(([m, n, v, a, b, o = {}]) => ({ id: 'x' + m, mesh: m, n, v, a, b, kind, ...o }));
/** 나중에 부르는 묶음(tools/fine/gear28~30.py, 받은 그림 37~39) */
const P2 = { pack: 'fine_gear2' }, P3 = { pack: 'fine_gear3' }, P4 = { pack: 'fine_gear4' }, PG = { pack: 'fine_gift' };
/** use: sit 앉기(앉는 높이) · lie 눕기(눕는 높이) · fun 갖고 놀기(fun.js) · part 따로 움직이는 부분 [이름, x, 높이, z] · wall 막는 모양(back 뒷줄, 수 반지름, 0 없음) · at 앉는 자리가 가운데에서 앞으로 나온 거리 */
export const GEAR = [
  ...L('lamp', [['l1', '촛불 랜턴', 0, 1, 1], ['l2', '초록 랜턴', 60, 1, 1], ['l6', '종이 등', 50, 1, 1], ['l3', '별 랜턴', 55, 1, 1], ['l4', '버섯 램프', 45, 1, 1], ['l5', '달 램프', 90, 1, 1], ['l7', '물고기 랜턴', 130, 1, 1], ['l8', '알전구 줄', 110, 3, 1, { tall: 1 }], ['l9', '등대 랜턴', 70, 1, 1, P2], ['l10', '호박 랜턴', 85, 1, 1, P2], ['l11', '해파리 램프', 120, 1, 1, P2], ['l12', '무지개 램프', 140, 1, 1, P2], ['l13', '별밤 램프', 999, 1, 1, { ...PG, gift: 'sky', fun: 'sky' }]]),
  ...L('rug', [['r7', '단추 방석', 15, 1, 1], ['r6', '발바닥 방석', 30, 1, 1], ['r8', '물고기 방석', 35, 1, 1], ['r1', '줄무늬 깔개', 50, 2, 2], ['r2', '동그란 깔개', 35, 2, 2], ['r5', '조각보 깔개', 85, 2, 2], ['r3', '물고기 깔개', 110, 3, 2], ['r4', '구름 깔개', 45, 3, 2], ['r12', '풀밭 깔개', 60, 2, 2, P2], ['r10', '무지개 깔개', 70, 2, 2, P2], ['r9', '수박 깔개', 80, 3, 2, P2], ['r11', '바다 깔개', 95, 3, 2, P2]]),
  ...L('seat', [['c1', '그루터기 의자', 0, 1, 1, { sit: .20 }], ['t1', '통나무 탁자', 35, 1, 1, { top: .205 }], ['c2', '캠핑 의자', 60, 1, 1, { sit: .17 }], ['t4', '소풍 바구니', 95, 1, 1], ['t2', '접는 탁자', 40, 2, 1, { top: .252 }], ['t3', '찻상', 160, 1, 1], ['c3', '흔들의자', 130, 1, 1, { sit: .19 }], ['c4', '푹신한 소파', 200, 2, 1, { sit: .23 }], ['c6', '버섯 의자', 70, 1, 1, { ...P2, sit: .235 }], ['c5', '조개 의자', 150, 1, 1, { ...P2, sit: .225 }], ['c7', '흔들흔들 그네', 180, 2, 1, { ...P2, sit: .245, fun: 'swing', part: [['c7s', 0, .640, 0]] }], ['c8', '고양이 피아노', 350, 2, 2, { ...P2, sit: .185, fun: 'piano', at: .215, wall: 'back' }]]),
  ...L('bed', [['b1', '풀빛 침낭', 0, 1, 2, { lie: .11 }], ['b2', '줄무늬 침낭', 40, 1, 2, { lie: .11 }], ['b3', '당근 침낭', 150, 1, 2, { lie: .14 }], ['b4', '흔들흔들 해먹', 120, 2, 1, { lie: .18, across: 1 }], ['b5', '나무 침대', 170, 2, 2, { lie: .24 }], ['b6', '도넛 침대', 90, 2, 2, { lie: .11 }], ['b7', '구름 침대', 280, 2, 2, { lie: .22 }], ['b8', '커튼 침대', 400, 2, 2, { lie: .24 }], ['b9', '돛단배 침대', 300, 2, 2, { ...P3, lie: .205, across: 1 }], ['b10', '조개 침대', 320, 2, 2, { ...P3, lie: .20 }], ['b11', '로켓 침대', 380, 2, 2, { ...P3, lie: .262, across: 1 }], ['b12', '호박 마차 침대', 450, 2, 2, { ...P3, lie: .262 }]]),
  ...L('deco', [['d1', '동글잎 화분', 50, 1, 1], ['d3', '곰 인형', 140, 1, 1], ['d2', '책장', 120, 2, 1, { top: .475 }], ['d5', '기타', 160, 1, 1], ['d7', '꼬마 난로', 190, 1, 1], ['d8', '금붕어 어항', 230, 1, 1], ['d6', '망원경', 210, 1, 1], ['d4', '캣타워', 130, 1, 1], ['d9', '황금 왕좌', 600, 1, 1, { sit: .22 }], ['d10', '눈사람', 90, 1, 1, P4], ['d17', '빙글빙글 지구본', 110, 1, 1, { ...P4, fun: 'globe', part: [['d17m', 0, .265, 0]] }], ['d16', '아기 공룡 인형', 130, 1, 1, P4], ['d11', '반짝 나무', 150, 1, 1, { ...P4, glow: 1 }], ['d12', '노래하는 오르골', 220, 1, 1, { ...P4, fun: 'music', part: [['d12m', 0, .083, 0]] }], ['d13', '팝콘 수레', 260, 1, 1, { ...P4, fun: 'corn' }], ['d14', '물고기 분수', 280, 2, 2, { ...P4, fun: 'fount', wall: .36 }], ['d15', '꼬마 기차', 300, 2, 2, { ...P4, fun: 'train', wall: 0, part: [['d15a', 0, .031, 0], ['d15b', 0, .031, 0], ['d15c', 0, .031, 0]] }], ['d18', '황금 고양이 동상', 999, 1, 1, { ...PG, gift: 'gem', glow: 1 }]]),
];
/** 꼬마 기차의 길(tools/fine/gear30.py 의 ov 와 같음): t 0~1 → [x, z, 나아가는 각]. RAIL 은 한 바퀴의 길이 */
const RH = .13, RR = .17; export const RAIL = 4 * RH + 2 * Math.PI * RR; export function rail(t) { let s = (((t % 1) + 1) % 1) * RAIL; if (s < 2 * RH) return [-RH + s, RR, 0]; s -= 2 * RH; if (s < Math.PI * RR) { const a = s / RR; return [RH + RR * Math.sin(a), RR * Math.cos(a), a]; } s -= Math.PI * RR; if (s < 2 * RH) return [RH - s, -RR, Math.PI]; const a = (s - 2 * RH) / RR; return [-RH - RR * Math.sin(a), -RR * Math.cos(a), Math.PI + a]; }
export const KINDS = { lamp: '랜턴', rug: '깔개', seat: '의자와 탁자', bed: '침대', deco: '꾸미기' };
export const gearOf = (id) => GEAR.find((q) => q.id === id), tentOf = (k) => TENT.find((t) => t.id === V.wear[k]?.tent?.v) || TENT[0];
export const has = (id, k) => !!V.own[k]?.[id] || (gearOf(id) || TENT.find((t) => t.id === id))?.v === 0;
/** 아직 한 번도 만지지 않은 처음 가구의 자리 */
const FIRST = { xb1: { x: 0, y: 1, r: 0 }, xl1: { x: 1, y: 2, r: 0 }, xc1: { x: 2, y: 1, r: 0 } };
/** 돌린 뒤 차지하는 칸 [가로, 세로] */
export const foot = (g, r) => (r % 2 ? [g.b, g.a] : [g.a, g.b]), layer = (g) => (g.kind === 'rug' ? 'rug' : g.kind === 'lamp' && !g.tall ? 'lamp' : 'body');
const hit = (g, p, h, q) => { const [a, b] = foot(g, p.r), [c, d] = foot(h, q.r); return p.x < q.x + c && q.x < p.x + a && p.y < q.y + d && q.y < p.y + b; };
/** 거기에 놓을 수 있는지: 참이면 높이(탁자 위면 그 높이)를, 아니면 -1 */
export function fits(g, p, T, laid, k = null) {
  const [a, b] = foot(g, p.r); if (p.x < 0 || p.y < 0 || p.x + a > T.w || p.y + b > T.d) return -1; const l = layer(g); let h = 0;
  for (const o of laid) { if (o.g === g || !hit(g, p, o.g, o)) continue; const m = layer(o.g); if (l === 'rug' || m === 'rug') { if (l === m) return -1; continue; } if (l === 'lamp' && o.g.top) { h = o.g.top; continue; } if (m === 'lamp' && g.top) continue; return -1; } void k; return h;
}
/** 그 아이의 텐트에 놓인 가구들 [{g, x, y, r, h}]. 텐트가 작아져서 자리가 없는 것은 넣어 둔 것으로 봄 */
export function laid(k) {
  const T = tentOf(k), S = V.tent[k] || {}, A = GEAR.filter((g) => has(g.id, k)).map((g) => ({ g, p: g.id in S ? S[g.id].v : FIRST[g.id], t: S[g.id]?.t || 0 })).filter((q) => q.p).sort((a, b) => { const o = { rug: 0, body: 1, lamp: 2 }; return o[layer(a.g)] - o[layer(b.g)] || a.t - b.t; }), out = [];
  for (const { g, p } of A) { const h = fits(g, p, T, out); if (h >= 0) out.push({ g, x: p.x, y: p.y, r: p.r || 0, h }); } return out;
}
/** 빈자리 찾기(가운데에서 가까운 곳부터). 없으면 null */
export function vacant(g, T, L_, r0 = 0) { let best = null, bd = 1e9; for (const r of [r0, (r0 + 1) % 4]) { const [a, b] = foot(g, r); for (let y = 0; y + b <= T.d; y++) for (let x = 0; x + a <= T.w; x++) { const h = fits(g, { x, y, r }, T, L_); if (h < 0) continue; const d = Math.hypot(x + a / 2 - T.w / 2, y + b / 2 - T.d / 2) + (h ? .3 : 0) + (r !== r0 ? 9 : 0); if (d < bd) { bd = d; best = { x, y, r, h }; } } } return best; }
