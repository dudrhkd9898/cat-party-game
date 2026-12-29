// 고양이 얼굴 벽(10~12챕터): 벽의 커다란 얼굴, 시계탑, 등불 책방
import { prop, solid, mesh, G, THREE, sheet, group, signpost, slab } from './tale.js';
import { tinted, clay } from './look.js';
export const SPOT = [-.6, 2.45];
/** 바위에 새겨진 얼굴: 눈꺼풀이 돌아 올라가며 노란 눈이 드러남. eyes(열린 만큼 0~1) */
export function wallFace(P) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1024; c.height = 512; g.fillStyle = '#ffd061'; g.fillRect(0, 0, 1024, 512); const q = g.createRadialGradient(256, 262, 30, 256, 256, 150); q.addColorStop(0, '#fff0a8'); q.addColorStop(.6, '#ffd061'); q.addColorStop(1, '#e79a3a'); g.fillStyle = q; g.fillRect(56, 56, 400, 400); g.fillStyle = '#4a2b30'; g.beginPath(); g.ellipse(256, 262, 26, 96, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(292, 214, 17, 22, .5, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const L = (G.W.info.eyes || []).map(([x, y, h, r], i) => { const o = new THREE.Group(), n = 'Lid' + (i ? 'R' : 'L'), m = new THREE.Mesh(G.W.G[n], G.W.M.sand), b = new THREE.Mesh(new THREE.SphereGeometry(r - .085, 32, 20).scale(1.2, 1, 1), new THREE.MeshBasicMaterial({ map: t })); o.position.set(x, h, -y); m.position.set(-x, -h, y); m.receiveShadow = m.castShadow = true; o.add(m); G.scene.add(o); b.position.copy(o.position); G.scene.add(b); return { o, b }; }), dark = new THREE.Color('#3a2a2d'), lit = new THREE.Color('#ffffff');
  { const [x, y] = G.W.info.door, a = prop('ArchD', x, y + .06); a.position.y = 0; } for (const [x, y] of [[-1.54, -3.02], [1.74, -3.02]]) { prop('GateP', x, y, { r: x * .1 }); solid(x, y, .2); prop('GateB', x, y - .62, { h: -.42, r: x * .2 }); }
  P.face = { v: 0, eyes(v) { P.face.v = v; for (const e of L) { e.o.rotation.x = -v * .98; e.b.material.color.copy(dark).lerp(lit, Math.min(1, v * 2.4)); } } }; P.face.eyes(0); return P.face;
}
/** 시계탑. P.clock(시, 분) 으로 바늘을 돌림(시는 4.5 처럼) */
export function tower(P, SPOT = [-2.5, 2.3]) {
  const [x, y] = SPOT, t = P.tower = prop('Tower', x, y, { s: 1.45 }); solid(x, y, .95); const d = sheet(.74, 1, (g, w) => { g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(w / 2, w / 2, w * .48, 0, 7); g.fill(); g.fillStyle = '#5a3624'; g.font = '64px Jua, sans-serif'; for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; g.fillText(i, w / 2 + Math.sin(a) * w * .37, w / 2 - Math.cos(a) * w * .37 + 4); } }, { two: false }); d.position.set(0, 1.42, .566); t.add(d); const hand = (l, w, c, z) => { const o = new THREE.Group(), m = slab(c, w, l, .02); m.position.y = -.03; o.add(m); o.position.set(0, 1.42, z); t.add(o); return o; }, H = hand(.20, .045, '#5a3624', .575), M = hand(.30, .032, '#e0605a', .60); P.clock = (h, m) => { H.rotation.z = -h * Math.PI / 6; M.rotation.z = -m * Math.PI / 30; }; P.clock(12, 0); return t;
}
const HL = {}, halo = (c) => HL[c] ||= (() => { const q = document.createElement('canvas'), z = q.getContext('2d') ; q.width = q.height = 128; const g = z.createRadialGradient(64, 64, 16, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); z.fillStyle = g; z.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(q); return new THREE.SpriteMaterial({ map: t, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); })();
const LC = { 빨: '#ef6f68', 노: '#ffc83d', 파: '#5a9fe0', 초: '#6fbf6a', 보: '#a98ad0' };
/** 색 등불 하나 */
export const lamp = (k, s = 1, floor = false) => { const g = new THREE.Group(), b = G.W.mesh('LampR' + ('빨노파초보'.indexOf(k || '-') + 1)); g.add(b); if (floor) b.position.y = .125; else if (k) { const h = new THREE.Sprite(halo(LC[k])); h.scale.setScalar(.62); h.position.z = .02; g.add(h); } g.scale.setScalar(s); g.userData.k = 1.3 * s; g.userData.top = .62; return g; };
/** 등불 줄: 점 a → b 사이에 등불 여덟 개가 늘어짐. [[ax, ay, ah, bx, by, bh, 처짐], …] → P.light(줄, [색…]) */
export function strings(P, T, sc = .9) {
  const S = P.strings = T.map(([ax, ay, ah, bx, by, bh, dip = .3]) => { const g = new THREE.Group(), L = [], pt = (t) => new THREE.Vector3(ax + (bx - ax) * t, ah + (bh - ah) * t - Math.sin(t * Math.PI) * dip, -(ay + (by - ay) * t)); for (let k = 0; k < 8; k++) { const o = lamp(null, sc); o.position.copy(pt((k + .75) / 8.5)).y -= .15 * sc; g.add(o); L.push(o); } const t = new THREE.Mesh(tinted(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => pt(i / 12))), 36, .019, 7), '#e6cfa6'), clay('prop')); g.add(t); G.scene.add(g); return { g, L }; });
  P.light = (i, C) => S[i].L.forEach((o, k) => { const n = lamp(C[k] || null, sc); n.position.copy(o.position); S[i].g.remove(o); S[i].g.add(n); S[i].L[k] = n; }); return P;
}
/** 12챕터: 바위 앞마당에 등불 줄 셋과 책방 팻말 */
export function outside(P) { for (const [x, y] of [[-4.2, 1.0], [-1.45, 2.42], [1.62, 2.42], [4.1, .15]]) { prop('LPole', x, y); solid(x, y, .13); } signpost('등불 책방', 1.62, 1.95, { s: 1.7, r: -.12 }); return strings(P, [[-4.2, 1.0, 2.15, -1.45, 2.42, 2.15, .28], [-1.45, 2.42, 2.15, 1.62, 2.42, 2.15, .34], [1.62, 2.42, 2.15, 4.1, .15, 2.15, .28]]); }
/** 11챕터: 책방 안(받은 그림 24). 방 가운데와 반지름은 tools/make_book.py 와 같아야 함 */
export const ROOM = [0, -1.0], TBL = [.05, .92];
export function bookshop(P) {
  const [cx, cy] = ROOM, D = Math.PI / 180, on = (a, r) => [cx + r * Math.sin(a * D), cy + r * Math.cos(a * D)]; for (const [n, a] of [['ShelfA', 5.5], ['ShelfB', 35.5], ['ShelfC', 65.5]]) P[n] = prop(n, cx, cy, { r: -a * D, h: -.01 });
  { const [x, y] = on(63, 2.98); prop('LadderB', x, y, { r: -63 * D }); solid(x, y, .24); } { const [x, y] = [P.plat.position.x, -P.plat.position.z]; P.plat.visible = false; prop('Dais', x, y); } P.table = prop('TableR', ...TBL, { r: .2 }); solid(...TBL, .80); P.big = prop('BookB', TBL[0] - .03, TBL[1] + .02, { h: .365, r: .16 });
  [[-152, 2], [152, 3], [-104, 1], [104, 4], [-52, 0], [52, 5]].forEach(([a, i]) => { const x = TBL[0] + 1.10 * Math.sin(a * D), y = TBL[1] + 1.02 * Math.cos(a * D); prop('Cush' + (i + 1), x, y, { r: a * D * .8 + i, s: 1.04 }); });
  for (const [n, a, r, t, s] of [['StackA', -17.5, 3.34, .5, 1.1], ['StackB', 92, 3.30, -.4, 1.15], ['StackC', 99, 2.86, .5, 1.1]]) { const [x, y] = on(a, r); prop(n, x, y, { r: t, s }); solid(x, y, .28); }
  { const [x, y] = on(-54, 3.71); prop('WinR', x, y, { h: 1.52, r: 54 * D }); const l = new THREE.PointLight('#ffd9a8', 9, 5.5, 1.5); const [u, v] = on(-54, 3.0); l.position.set(u, 1.55, -v); G.scene.add(l); }
  const K = (a, h) => { const [x, y] = on(a, 3.86), k = prop('Knot', x, y, { h, r: -a * D, s: 1.1 }); void k; const [u, v] = on(a, 3.80); return [u, v, h]; }; return strings(P, [[...K(-84, 2.12), ...K(84, 2.18), .42], [...K(-66, 2.46), ...K(66, 2.52), .34], [...K(-40, 2.62), ...K(47, 2.66), .22]], 1.0);
}
void signpost; void mesh;
