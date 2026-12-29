// 텐트와 가구: 이름, 값, 차지하는 칸, 놓는 규칙. 모양은 data/gear.json(tools/make_camp.py 가 빚음), 그림은 img/g-<이름표>.webp
//  · 가구 자리는 지워지지 않는 저장(vault 의 tent)에 {x, y, r} 로 적힘: x, y = 왼쪽 앞 칸(0 부터), r = 오른쪽으로 90도씩 돌린 횟수
//  · 깔개(rug) 위에는 다른 가구를 놓을 수 있고, 랜턴은 탁자(top) 위에 올라감
import { V } from './vault.js';
export const CELL = .42;
/** 텐트 셋. w × d = 안의 칸 수 */
export const TENT = [
  { id: 'tent1', n: '좁은 천막', v: 0, w: 3, d: 3, mesh: 'Tarp', slot: 'tent' },
  { id: 'tent2', n: '세모 텐트', v: 200, w: 5, d: 4, mesh: 'Tent2', slot: 'tent' },
  { id: 'tent3', n: '커다란 텐트', v: 600, w: 7, d: 5, mesh: 'Bell', slot: 'tent' },
];
const L = (kind, T) => T.map(([m, n, v, a, b, o = {}]) => ({ id: 'x' + m, mesh: m, n, v, a, b, kind, ...o }));
/** use: sit 앉기(앉는 높이) · lie 눕기(눕는 높이) */
export const GEAR = [
  ...L('lamp', [['l1', '촛불 랜턴', 0, 1, 1], ['l2', '초록 랜턴', 40, 1, 1], ['l6', '종이 등', 50, 1, 1], ['l3', '별 랜턴', 60, 1, 1], ['l4', '버섯 램프', 70, 1, 1], ['l5', '달 램프', 90, 1, 1], ['l7', '물고기 랜턴', 110, 1, 1], ['l8', '알전구 줄', 180, 3, 1, { tall: 1 }]]),
  ...L('rug', [['r7', '단추 방석', 25, 1, 1], ['r6', '발바닥 방석', 30, 1, 1], ['r8', '물고기 방석', 35, 1, 1], ['r1', '줄무늬 깔개', 60, 2, 2], ['r2', '동그란 깔개', 70, 2, 2], ['r5', '조각보 깔개', 90, 2, 2], ['r3', '물고기 깔개', 130, 3, 2], ['r4', '구름 깔개', 140, 3, 2]]),
  ...L('seat', [['c1', '그루터기 의자', 0, 1, 1, { sit: .20 }], ['t1', '통나무 탁자', 40, 1, 1, { top: .205 }], ['c2', '캠핑 의자', 50, 1, 1, { sit: .17 }], ['t4', '소풍 바구니', 70, 1, 1], ['t2', '접는 탁자', 80, 2, 1, { top: .252 }], ['t3', '찻상', 110, 1, 1], ['c3', '흔들의자', 120, 1, 1, { sit: .19 }], ['c4', '푹신한 소파', 260, 2, 1, { sit: .23 }]]),
  ...L('bed', [['b1', '풀빛 침낭', 0, 1, 2, { lie: .11 }], ['b2', '줄무늬 침낭', 60, 1, 2, { lie: .11 }], ['b3', '당근 침낭', 120, 1, 2, { lie: .14 }], ['b4', '흔들흔들 해먹', 220, 2, 1, { lie: .18, across: 1 }], ['b5', '나무 침대', 240, 2, 2, { lie: .24 }], ['b6', '도넛 침대', 300, 2, 2, { lie: .11 }], ['b7', '구름 침대', 420, 2, 2, { lie: .22 }], ['b8', '커튼 침대', 550, 2, 2, { lie: .24 }]]),
  ...L('deco', [['d1', '동글잎 화분', 45, 1, 1], ['d3', '곰 인형', 130, 1, 1], ['d2', '책장', 160, 2, 1, { top: .475 }], ['d5', '기타', 190, 1, 1], ['d7', '꼬마 난로', 230, 1, 1], ['d8', '금붕어 어항', 260, 1, 1], ['d6', '망원경', 280, 1, 1], ['d4', '캣타워', 340, 1, 1], ['d9', '황금 왕좌', 900, 1, 1, { mesh: 'Throne', s: .56, sit: .22 }]]),
];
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
