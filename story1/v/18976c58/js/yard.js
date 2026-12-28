// 2챕터의 숲 어귀에 놓인 것들: 맷돌, 창고(짓는 차례마다의 모습), 벽 셋, 생선 줄, 벌집, 그루터기, 자국과 발자국. 그리고 새 낱말의 물건
import * as THREE from 'three';
import { tinted } from './look.js';
import { at } from './world.js';
import { G, height, tween, E, wait, shake } from './stage.js';
import { PLACE, MS, TOPY } from './set.js';
import { THING, KNOWN, stars, puff, squash } from './mill.js';
import { sfx } from './sound.js';
import { wallTexture, windowTexture, HOLES } from './shapes.js';
import { fxOf } from '../nb/juice.js';
/** 자리: 창고 가운데, 문 앞, 생선 줄, 강가, 자국, 창문 뒤 */
export const YARD = { house: [-.55, 2.3], door: [.18, 1.02], line: [4.55, 1.35], bank: [.6, -3.2], marks: [-2.75, .75], path: [6.4, -1.9], deep: [-3.5, 3.4], stump: [5.8, -.45] };
const [HX, HY] = YARD.house, FRONT = HY - .83;
export function dressYard() {
  const { W, scene } = G, P = {}, mesh = W.mesh, put = (o, x, y, h = 0, r = 0, s = 1) => { o.position.copy(at(x, y, h)); o.rotation.y = r; o.scale.setScalar(s); scene.add(o); return o; }, solid_ = (x, y, r, more = {}) => { const b = { x, y, r, ...more }; G.blocks.push(b); return b; }; W.ground = height;
  { const [x, y] = PLACE.mill, g = P.mill = new THREE.Group(); P.plat = put(mesh('Plat'), x, y, 0, .3); g.add(mesh('Mill')); const t = P.top = new THREE.Group(); t.add(mesh('MillTop')); t.position.y = .232; g.add(t); put(g, x, y, TOPY, 0, MS); P.millWall = solid_(x, y, 1.0, { id: 'mill' }); }
  P.house = house(); for (const [a, b, c, d] of [[-1.35, -.85, 1.35, -.85], [1.35, -.85, 1.35, .85], [1.35, .85, -1.35, .85], [-1.35, .85, -1.35, -.85]]) solid_(HX, HY, .16, { seg: [HX + a, HY + b, HX + c, HY + d], id: 'house' });
  put(mesh('Stump'), ...YARD.stump, height(...YARD.stump) - .01, .4); solid_(...YARD.stump, .36); put(mesh('Hive'), 4.75, 3.15, 1.62, -.3, 1.1); P.line = fishLine(); P.panels = [0, 1, 2].map(panel); P.steps = decal('#7d5a3c', gullSteps, 1.6, .8); P.prints = decal('#b98d5e', stampPrints, 1.5, .62); for (const [o, x, y, r] of [[P.steps, -2.95, 1.75, .9], [P.prints, ...YARD.marks, 0]]) { o.position.copy(at(x, y, height(x, y) + .012)); o.rotation.y = r; o.visible = false; scene.add(o); } return P;
}
// ───────── 창고 ─────────
function house() {
  const { W, scene } = G, g = new THREE.Group(), part = {}, add = (k, n, x = 0, y = 0, h = 0) => { const o = typeof n === 'string' ? W.mesh(n) : n; o.position.set(x, h, -y); g.add(o); part[k] = o; return o; }; g.position.copy(at(HX, HY, 0)); scene.add(g);
  add('base', 'HBase'); add('frame', 'HFrame'); add('left', 'HSideL'); add('right', 'HSideR'); add('back', 'HBack'); add('roof', 'HRoof'); add('front', 'Panel', -.555, -.83, .12); add('mend', 'Mend', -.555, -.83, .12); const bits = HOLES.map((h, i) => { const o = W.mesh('Bit' + i); o.position.set(-.555 + h[2], .12 + h[3], .83); o.rotation.z = h[4] * Math.PI / 180; g.add(o); return o; }), door = new THREE.Group(); door.add(W.mesh('Door')); door.position.set(.27, .11, .83); g.add(door); part.door = door;
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .98), new THREE.MeshBasicMaterial({ color: '#5a4238' })); dark.position.set(0, .60, -.76); g.add(dark); part.dark = dark; const win = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 1.0), new THREE.MeshLambertMaterial({ map: windowTexture(), transparent: true, alphaTest: .4 })); win.position.set(0, .59, -.875); win.rotation.y = Math.PI; g.add(win); part.win = win;
  const o = { g, part, bits, door, open: 0, tag: null,
    /** step: 0 주춧돌만, 1 다 지음(문 자리는 비어 있음). hole = 뚫린 구멍의 조각들이 있는지 [여섯] 또는 null, door = 문이 있는지 */
    set({ step = 0, hole = null, door: d = false, open = 0 } = {}) { const b = step > 0; for (const k of ['frame', 'left', 'right', 'back', 'roof', 'dark', 'win']) part[k].visible = b; part.front.visible = b && !hole; part.mend.visible = b && !!hole; bits.forEach((q, i) => { q.visible = b && !!hole && !!hole[i]; }); door.visible = b && d; o.swing(open); },
    swing(u) { o.open = u; door.rotation.y = -u * 1.9; }, spot: (i) => [HX - .555 + HOLES[i][2], FRONT, .12 + HOLES[i][3]] }; o.set(); return o;
}
/** 뚝딱뚝딱 창고가 솟아오름 */
export async function raise(P, crew) {
  const H = P.house, p = H.part; H.set({ step: 1 }); const L = [['frame', 0], ['left', .1], ['right', .1], ['back', .1], ['dark', 0], ['win', 0], ['front', .1], ['roof', 1.4]]; for (const [k] of L) p[k].visible = false; for (const [k, up] of L) { const o = p[k], y = o.position.y; o.visible = true; if (k === 'dark' || k === 'win') continue; await tween(k === 'roof' ? .7 : .42, (u) => { o.position.y = y + (up + .5) * (1 - E.in(Math.min(1, u * 1.02))); o.scale.set(1, lerp(.5, 1, E.back(u)), 1); }); o.position.y = y; o.scale.set(1, 1, 1); sfx('hammer-hit', { r: .9 + Math.random() * .2 }); shake(k === 'roof' ? 1.2 : .5); puff(HX - 1 + Math.random() * 2, FRONT - .1, .1, 7, 1, '#e8c593'); for (const c of crew) c.d.hit?.({ k: .2, lines: false }); } squash(H.g, 1, .05); sfx('fanfare', { v: .6 }); stars(HX, FRONT, 1.2, 22);
}
const lerp = (a, b, k) => a + (b - a) * k;
/** 바람에 담이 뚫림: 조각 여섯이 튀어 나감 */
export async function blow(P) { const H = P.house, D = [[-1.6, -1.3], [-.6, -1.9], [.9, -1.6], [-1.9, -.5], [.1, -1.4], [1.5, -.9]]; H.set({ step: 1, hole: [1, 1, 1, 1, 1, 1] }); await Promise.all(H.bits.map((o, i) => { const a = o.position.clone(), r = o.rotation.z; return wait(i * .22).then(() => { sfx('repel', { v: .7, r: .9 + i * .05 }); shake(.6); const [x, y, h] = H.spot(i); puff(x, y - .1, h, 6, .9, '#e8c593'); return tween(1.1, (u) => { o.position.set(a.x + D[i][0] * u, a.y + Math.sin(u * 2.6) * .9 - u * u * .6 * a.y, a.z - D[i][1] * u); o.rotation.z = r + u * 9; o.rotation.x = u * 5; }); }).then(() => { o.visible = false; o.position.copy(a); o.rotation.set(0, 0, r); }); })); }
/** 조각 하나를 끼움 */
export async function plug(P, i, now) { const o = P.house.bits[i]; o.visible = true; if (now) return; const z = .83, [x, y, h] = P.house.spot(i); await tween(.3, (u) => { o.position.z = z + .8 * (1 - E.in(u)); o.scale.setScalar(1 + .25 * (1 - u)); }); o.position.z = z; o.scale.setScalar(1); sfx('hammer-hit'); shake(.5); stars(x, y - .05, h, 9); }
/** 벽 셋: 모양 그림이 그려진 판. 마당에 나란히 서 있다가 창고가 됨 */
function panel(i) { const g = new THREE.Group(), t = wallTexture(i), q = new THREE.Mesh(new THREE.PlaneGeometry(1.36, .887), new THREE.MeshLambertMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); g.add(G.W.mesh('Panel')); q.position.set(0, .46, .037); g.add(q); g.userData.paint = t.userData.paint; g.visible = false; g.scale.setScalar(.92); g.position.copy(at(-2.35 + i * 1.5, .62 - (i === 1 ? .12 : 0), 0)); g.rotation.set(-.16, (1 - i) * .16, 0, 'YXZ'); G.scene.add(g); g.userData.p0 = g.position.clone(); return g; }
// ───────── 생선 줄 ─────────
function fishLine() {
  const [x, y] = YARD.line, g = new THREE.Group(), m = G.W.M.prop, fish = []; for (const s of [-1, 1]) { const p = new THREE.Mesh(tinted(new THREE.CylinderGeometry(.035, .045, 1.12, 10), '#a8744f'), m); p.position.set(s * .95, .56, 0); p.castShadow = true; g.add(p); G.blocks.push({ x: x + s * .95, y, r: .10 }); } const sag = (u) => 1.02 - .13 * (1 - u * u), pts = Array.from({ length: 15 }, (_, i) => { const u = i / 7 - 1; return new THREE.Vector3(u * .95, sag(u), 0); }), rope = new THREE.Mesh(tinted(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, .012, 6), '#e3c793'), m); g.add(rope);
  for (let i = 0; i < 7; i++) { const u = (i - 3) / 3.7, o = new THREE.Group(), f = G.W.mesh('Fish' + i % 3); f.rotation.z = Math.PI / 2; f.position.y = -.22; f.scale.setScalar(1.25); o.add(f); o.position.set(u * .95, sag(u), .02); o.rotation.y = .5; o.userData.ph = i; g.add(o); fish.push(o); } g.position.copy(at(x, y, height(x, y))); G.scene.add(g); G.every.push(() => { for (const o of fish) o.rotation.z = Math.sin(G.t * 1.7 + o.userData.ph) * .09; }); return { g, fish, show(n) { fish.forEach((o, i) => { o.visible = i < n; }); }, at: (i) => [x + (i - 3) / 3.7 * .95, y - .03, .8 + height(x, y)] };
}
// ───────── 바닥의 자국 ─────────
function decal(col, draw, w, h) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; c.height = Math.round(512 * h / w); g.fillStyle = g.strokeStyle = col; draw(g, 512, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.renderOrder = 2; m.receiveShadow = true; return m; }
/** 새 발자국 여섯: 발가락 셋. 둘레에 왕관 가루 */
function gullSteps(g, w, h) { g.lineCap = 'round'; g.lineWidth = 13; for (let i = 0; i < 6; i++) { const x = 45 + i * 84, y = h * (i % 2 ? .66 : .34); for (const a of [-.55, 0, .55]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46); g.stroke(); } } let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 110; i++) { const u = r(), x = 40 + u * 430, y = h * (.5 + (r() - .5) * .9); g.fillStyle = r() < .3 ? '#fff3b0' : r() < .5 ? '#ffd24a' : '#f0b429'; g.beginPath(); g.arc(x, y, 2 + r() * 5, 0, 7); g.fill(); } }
/** 도장처럼 찍힌 ○ □ △ */
function stampPrints(g, w, h) { const r = h * .33; g.globalAlpha = .85; g.lineJoin = 'round'; g.beginPath(); g.arc(w * .18, h / 2, r, 0, 7); g.fill(); g.save(); g.translate(w * .5, h / 2); g.rotate(.14); g.fillRect(-r * .92, -r * .92, r * 1.84, r * 1.84); g.restore(); g.beginPath(); g.moveTo(w * .82 - r * 1.1, h / 2 + r * .85); g.lineTo(w * .82 + r * 1.1, h / 2 + r * .85); g.lineTo(w * .82, h / 2 - r * 1.05); g.closePath(); g.fill(); }
// ───────── 새 낱말의 물건 ─────────
const M = (n, s = 1) => () => { const o = G.W.mesh(n); o.userData.k = s; return o; }, two = (...L) => () => { const g = new THREE.Group(); for (const [n, x, y, z, s = 1] of L) { const o = G.W.mesh(n); o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); } return g; };
export const bee = () => { const g = new THREE.Group(), b = G.W.mesh('Bee'); g.add(b); const W = [1, -1].map((k) => { const p = new THREE.Group(), w = G.W.mesh('BeeWing'); w.scale.x = k; p.position.set(k * .02, .155, -.01); p.add(w); g.add(p); return p; }); const f = () => { if (!g.parent) { const i = G.every.indexOf(f); if (i >= 0) G.every.splice(i, 1); return; } W.forEach((p, i) => { p.rotation.z = (i ? -1 : 1) * (.35 + Math.sin(G.t * 60) * .5); }); }; G.every.push(f); g.userData.k = 1.5; return g; };
Object.assign(THING, { 벽: [M('Panel', .62)], 못: [M('Nail', 1.9)], 톱: [M('Saw', 1.35)], 공: [M('Ball', 1.05)], 묵: [M('Jelly', 1.3)], 문: [M('Door', .75)], 벌: [bee], 솜: [M('Cotton', 1.7)], 통: [M('Tong', 1.15)], 몸: [M('Body', 1.05)], 곱: [two(['Ball', -.2, 0, 0, .8], ['Ball', .2, 0, 0, .8])], 감: [M('Gam', 1.9)], 밤: [M('Bam', 1.9)], 금: [M('Gold', 1.7)], 김: [M('Gim', 1.5)], 불: [M('Fire', 1.7)], 복: [M('Bok', 1.8)], 담: [M('Dam', .85)], 쌈: [M('Ssam', 1.9)], 삼: [M('Sam', 1.7)], 발: [M('Foot', 1.7)], 솔: [M('PineA', .34)], 톨: [M('Bam', 1.2)], 강: [two(['Pool', 0, 0, 0, 1.2], ['Fish0', .02, .07, .02, 1])], 컵: [M('Cup', 1.5)], 꿀: [M('Honey', 1.5)] });
for (const w of '솔 톨 홀 골 꼴 올 놀 졸 콜 몰 롤 폴 잠 참 남 땀 암 함 짬 맘 탐 캄 검 굼 각 간 갑 갈 가 벨 빌 봄 봉 본 봇 보 별 돌 목 몸 못 톱 통 곱 볼 뺨 낮 창고 도둑 발자국'.split(' ')) KNOWN.add(w);
/** 물 튀김, 벌 떼처럼 잠깐 벌어지는 일 */
export const spray = (x, y, h, n = 5, c = ['#6fc4e6', '#ffffff', '#8fd3ea']) => fxOf(G.scene).pop(at(x, y, h), n, .5, { c, k: .9, d: .9, s: .06, up: 4.2, g: 8 });
