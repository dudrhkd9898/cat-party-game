// 방울 훔치기의 장면: 난파선 안(2026-12-24). 테두리만 보이므로 알아보기 쉬운 모양으로만 만든다. 무늬·나무 홈은 넣지 않음.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { echoMat } from './bell-look.js';
import { loadProps } from './props.js';
import { WALLS, POSTS, BASKETS, CANNONS, BELL } from './game/bell-rules.js';
export const W = (x, y, h = 0) => new THREE.Vector3(x, h, -y);
const PI = Math.PI, M4 = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1);
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => (g.index ? g.toNonIndexed() : g).applyMatrix4(M4.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S1));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), tor = (r, t, n = 28) => new THREE.TorusGeometry(r, t, 6, n), ball = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b), lathe = (p, n = 24) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
const join = (...a) => { const g = mergeGeometries(a.flat().map((q) => { const o = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k); return o; })); g.computeBoundingSphere(); return g; };

const SHAPES = {
  barrel: () => join(at(lathe([[0, 0], [0.12, 0], [0.16, 0.1], [0.165, 0.18], [0.16, 0.26], [0.12, 0.36], [0.105, 0.345], [0, 0.345]]), 0, 0, 0), at(tor(0.155, 0.012), 0, 0.09, 0, PI / 2), at(tor(0.155, 0.012), 0, 0.27, 0, PI / 2)),
  crate: () => { const a = 0.32, t = 0.03, o = [at(box(a - 0.03, a - 0.03, a - 0.03), 0, a / 2, 0)]; for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.push(at(box(t, a, t), sx * (a - t) / 2, a / 2, sz * (a - t) / 2)); for (const y of [t / 2, a - t / 2]) for (const s of [-1, 1]) o.push(at(box(a, t, t), 0, y, s * (a - t) / 2), at(box(t, t, a), s * (a - t) / 2, y, 0)); o.push(at(box(a * 1.2, t, t), 0, a / 2, a / 2 - t / 2, 0, 0, 0.78), at(box(t, t, a * 1.2), 0, a - t / 2, 0, 0, 0.78, 0)); return join(o); },
  chest: () => join(at(box(0.36, 0.15, 0.24), 0, 0.075, 0), at(new THREE.CylinderGeometry(0.12, 0.12, 0.36, 18, 1, false, 0, PI), 0, 0.155, 0, 0, 0, PI / 2), at(box(0.05, 0.08, 0.02), 0, 0.15, 0.125), at(box(0.03, 0.17, 0.25), -0.12, 0.085, 0), at(box(0.03, 0.17, 0.25), 0.12, 0.085, 0)),
  mast: () => join(at(cyl(0.13, 0.17, 1.0, 22), 0, 0.5, 0), at(tor(0.165, 0.022), 0, 0.22, 0, PI / 2), at(tor(0.163, 0.022), 0, 0.265, 0, PI / 2), at(tor(0.16, 0.022), 0, 0.31, 0, PI / 2), at(cyl(0.2, 0.22, 0.05, 22), 0, 0.025, 0)),
  cannon: () => join(at(lathe([[0, -0.2], [0.05, -0.2], [0.06, -0.14], [0.11, -0.12], [0.1, 0.1], [0.075, 0.3], [0.095, 0.32], [0.095, 0.37], [0.06, 0.37], [0.055, 0.25], [0, 0.25]], 22), 0, 0.23, 0, PI / 2 - 0.12), at(box(0.2, 0.08, 0.36), 0, 0.11, -0.05), ...[[-1, 0.09], [1, 0.09], [-1, -0.17], [1, -0.17]].map(([s, z]) => at(cyl(0.065, 0.065, 0.04, 16), s * 0.13, 0.065, z, 0, 0, PI / 2))),
  hammock: () => { const n = 14, o = []; const pos = [], idx = []; for (let i = 0; i <= n; i++) { const u = i / n, w = 0.05 + 0.13 * Math.sin(u * PI), y = 0.42 - 0.22 * Math.sin(u * PI); for (const s of [-1, 0, 1]) pos.push((u - 0.5) * 1.0, y + (s ? 0.045 * Math.sin(u * PI) : 0), s * w); if (i < n) for (const k of [0, 1]) { const a = i * 3 + k; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); o.push(g); for (const s of [-1, 1]) o.push(at(cyl(0.028, 0.035, 0.52, 12), s * 0.55, 0.26, 0)); return join(o); },
  ladder: () => join(...[-1, 1].map((s) => at(box(0.035, 0.95, 0.035), s * 0.12, 0.45, 0, -0.32)), ...[0, 1, 2, 3, 4].map((i) => at(box(0.24, 0.028, 0.028), 0, 0.1 + i * 0.18, 0.11 - i * 0.06))),
  porthole: () => join(at(tor(0.13, 0.024), 0, 0, 0), at(cyl(0.12, 0.12, 0.01, 24), 0, 0, 0, PI / 2), ...[0, 1, 2, 3].map((i) => at(ball(0.017, 8, 6), Math.cos(i * PI / 2 + 0.78) * 0.13, Math.sin(i * PI / 2 + 0.78) * 0.13, 0.02))),
  wheel: () => join(at(tor(0.17, 0.02), 0, 0.34, 0), at(cyl(0.04, 0.04, 0.05, 14), 0, 0.34, 0, PI / 2), ...[0, 1, 2, 3].map((i) => at(box(0.48, 0.022, 0.022), 0, 0.34, 0, 0, 0, i * PI / 4)), at(cyl(0.035, 0.06, 0.32, 12), 0, 0.16, -0.05)),
  basket: () => join(at(lathe([[0, 0.02], [0.2, 0.02], [0.27, 0.17], [0.285, 0.17], [0.285, 0.2], [0.25, 0.2], [0.185, 0.05], [0, 0.05]], 28), 0, 0, 0), at(tor(0.235, 0.012), 0, 0.09, 0, PI / 2), at(tor(0.265, 0.012), 0, 0.15, 0, PI / 2), ...Array.from({ length: 12 }, (_, i) => at(box(0.014, 0.17, 0.014), Math.cos(i * PI / 6) * 0.243, 0.1, Math.sin(i * PI / 6) * 0.243, Math.sin(i * PI / 6) * 0.42, 0, -Math.cos(i * PI / 6) * 0.42)), ...[-1, 1].map((q) => at(new THREE.TorusGeometry(0.05, 0.011, 6, 14, PI), q * 0.29, 0.2, 0, 0, PI / 2))),
  bell: () => join(at(ball(0.075), 0, 0.08, 0), at(tor(0.076, 0.008), 0, 0.08, 0, PI / 2), at(tor(0.022, 0.008, 14), 0, 0.165, 0), at(box(0.008, 0.05, 0.05), 0, 0.03, 0.05), at(ball(0.016, 8, 6), 0, 0.05, 0.068)),
  creak: () => join(at(box(0.44, 0.03, 0.14), 0, 0.035, 0, 0, 0, 0.09), at(ball(0.014, 8, 6), -0.17, 0.05, 0.035), at(ball(0.014, 8, 6), -0.17, 0.05, -0.035), at(ball(0.014, 8, 6), 0.17, 0.075, 0.035), at(ball(0.014, 8, 6), 0.17, 0.075, -0.035)),
  net: () => { const o = [at(tor(0.23, 0.01), 0, 0.02, 0, PI / 2)]; for (const s of [-1, 1]) for (const i of [-1, 0, 1]) { const x = i * 0.115, L = 2 * Math.sqrt(0.23 * 0.23 - x * x); o.push(at(box(0.012, 0.012, L), x * 0.707, 0.02, s * x * 0.707, 0, -s * PI / 4)); } for (let i = 0; i < 4; i++) o.push(at(ball(0.026, 10, 8), Math.cos(i * PI / 2 + 0.78) * 0.23, 0.025, Math.sin(i * PI / 2 + 0.78) * 0.23)); return join(o); },
  cage: () => { const o = [at(cyl(0.006, 0.006, 1.6, 6), 0, 1.35, 0)]; for (let i = 0; i < 3; i++) o.push(at(tor(0.26, 0.005), 0, 0.3, 0, 0, i * PI / 3)); for (const y of [-0.1, 0.1]) o.push(at(tor(Math.sqrt(0.26 * 0.26 - y * y), 0.005), 0, 0.3 + y, 0, PI / 2)); return join(o); },
  crack: () => { const o = []; for (let k = 0; k < 5; k++) { let a = k * 1.257 + 0.3, x = 0, z = 0; for (let i = 0; i < 4; i++) { const L = 0.075, b = a + (i % 2 ? 0.6 : -0.5); const nx = x + Math.cos(b) * L, nz = z + Math.sin(b) * L; o.push(at(box(L, 0.012, 0.014), (x + nx) / 2, 0.012, (z + nz) / 2, 0, -b, 0)); x = nx; z = nz; } } return join(o); },
  hole: () => { const o = []; for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283, L = 0.1 + (k * 7 % 5) * 0.022; o.push(at(box(L, 0.03, 0.075), Math.cos(a) * (0.31 - L / 2 + 0.03), 0.02, Math.sin(a) * (0.31 - L / 2 + 0.03), 0, -a + (k % 3 - 1) * 0.12, -0.12)); } return join(o); },
};
export const shape = (() => { const c = {}; return (n) => (c[n] ??= SHAPES[n]()); })();
export const mesh = (n, m) => new THREE.Mesh(typeof n === 'string' ? shape(n) : n, m);
const HULL = (() => { const s = new THREE.Shape(), a = BELL.W / 2 + 0.16, b = BELL.H / 2 + 0.16; s.moveTo(-a + 0.2, -b); s.lineTo(a - 0.5, -b); s.bezierCurveTo(a + 0.25, -b, a + 0.75, -0.9, a + 0.8, 0); s.bezierCurveTo(a + 0.75, 0.9, a + 0.25, b, a - 0.5, b); s.lineTo(-a + 0.2, b); s.quadraticCurveTo(-a - 0.25, b, -a - 0.28, b - 0.5); s.lineTo(-a - 0.28, -b + 0.5); s.quadraticCurveTo(-a - 0.25, -b, -a + 0.2, -b); return s; })();

export async function buildShip(scene, S, colors) {
  const echoShip = (c, o = {}) => echoMat(c, { glow: 0.014, ...o });      // 배의 뼈대는 소리가 없어도 아주 희미하게(길을 잃지 않게). 방울·함정·귀신은 소리가 닿아야만 보임
  const ship = new THREE.Group(); scene.add(ship); const wood = echoShip('#ffffff'), add = (n, x, y, ry = 0, m = echoShip('#ffffff'), h = 0) => { const o = mesh(n, m); o.position.copy(W(x, y, h)); o.rotation.y = ry; ship.add(o); return o; };
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(HULL, 24).rotateX(-PI / 2), echoShip('#ffffff', { fill: 0.5 })); ship.add(floor);
  const pts = HULL.getPoints(24).map((p) => W(p.x, p.y, 0)); pts.pop(); const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.1);
  const rail = echoShip('#ffffff'); for (const [h, r] of [[0.05, 0.05], [0.24, 0.035]]) { const o = new THREE.Mesh(new THREE.TubeGeometry(curve, 220, r, 8, true), rail); o.position.y = h; ship.add(o); }
  const WH = 0.27; ship.add(new THREE.Mesh(join(WALLS.map(([a, b, c, d]) => at(box(c - a, WH, d - b), (a + c) / 2, WH / 2, -(b + d) / 2))), wood));
  // 바깥 벽(안쪽 네모)
  { const a = BELL.W / 2 + 0.04, b = BELL.H / 2 + 0.04; ship.add(new THREE.Mesh(join(at(box(a * 2, 0.42, 0.08), 0, 0.21, -b), at(box(a * 2, 0.1, 0.08), 0, 0.05, b), at(box(0.08, 0.2, b * 2), -a, 0.1, 0), at(box(0.08, 0.2, b * 2), a, 0.1, 0)), echoMat('#ffffff'))); }
  for (const p of POSTS) { const q = add(p.kind, p.x, p.y, p.kind === 'cannon' ? (p.y > 0 ? PI : 0) : p.kind === 'chest' ? (p.x > 0 ? -PI / 2 : PI / 2) : p.x * 0.7 + p.y); if (p.kind === 'cannon') q.name = 'cannon' + CANNONS.findIndex((c) => c.y === p.y); }
  for (const x of [-4.1, -3.4, 3.4, 4.1, -1.05, 1.05]) add('porthole', x, BELL.H / 2 - 0.01, 0, undefined, 0.24);
  add('hammock', -3.75, 2.52); add('hammock', 3.75, -1.0, 0.0); add('ladder', 2.35, 2.62); add('ladder', -2.35, 2.62); add('wheel', -5.32, 0, PI / 2);
  { const o = new THREE.Mesh(join(at(cyl(0.05, 0.075, 0.9, 14), 0.45, 0.24, 0, 0, 0, -PI / 2 + 0.12)), echoMat('#ffffff')); o.position.copy(W(5.55, 0)); ship.add(o); }
  // 바구니 넷: 고양이 색, 늘 은은하게 보임
  const baskets = S.players.map((p) => { const b = BASKETS[p.home], o = add('basket', b.x, b.y, 0, echoMat(colors[p.kind], { glow: 0.42 })); return o; });
  // 유령: 사용자 그림으로 만든 모델 그대로, 빨간 선. 눈은 쫓을 때만 켜짐
  const G = await loadProps('ghost'), ghost = new THREE.Group(), red = echoMat('#ff3b46', { fill: 2.6, vc: true }), eyeM = echoMat('#ff4438', { fill: 7, glow: 0 }), bb = new THREE.Box3(); const parts = Object.entries(G); for (const [, g] of parts) bb.union(g.boundingBox); const k = 0.78 / (bb.max.y - bb.min.y), inner = new THREE.Group(); inner.scale.setScalar(k); inner.position.y = -bb.min.y * k; for (const [n, g] of parts) { inner.add(new THREE.Mesh(g.clone().rotateY(PI), red)); } const turn = new THREE.Group(); turn.add(inner); ghost.add(turn); scene.add(ghost);
  return { ship, baskets, ghost: { g: ghost, turn, red, eyeM, names: parts.map((p) => p[0]), bb } };
}
