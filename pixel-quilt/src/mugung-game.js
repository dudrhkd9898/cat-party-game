// 개인전 미니게임 "생선가게 무궁화꽃" 화면(2026-12-25 첫 판). 규칙 game/mugung-rules.js, 뼈대 mini-kit.js.
// 부두의 널·젖은 칸·칼·어선은 단순한 모양(꾸미기는 재미를 본 뒤). 가게·상자·물고기 = props/shop·fish.glb, 주인 = boss.js(칼질·돌아보기·던지기는 여기서 뼈를 움직임)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { runMini, W } from './mini-kit.js';
import { only } from './mini-scenes.js';
import { sfx } from './sfx.js';
import { createBoatSky, HAZE } from './boat-sky.js';
import { softRock } from './mini-land.js';
import { createMugung, mugungBot, MUG as M } from './game/mugung-rules.js';
import { loadProps, prop } from './props.js';
import { loadBoss, BOSS_TALL } from './boss.js';
import { reach } from './limbs.js';
import { headTop } from './dizzy.js';
import { tinted } from './fish-scene.js';
import { clamp01, lerp, smooth, turn, hyp } from './game/mini-util.js';

const SMALL = 0.67, SIZE = 0.8, SEA = -0.5, V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h), LY = (l) => (l - 1.5) * M.GAP, BX = M.LEN + 1.18, TALL = 1.5, WOOD = ['#dcb68a', '#d2a77a', '#e2c096', '#cda074'];
const one = (L) => mergeGeometries(L.map((g) => (g.index ? g.toNonIndexed() : g)));

async function build(K) {
  const { S, scene, cats } = K, O = S.owner, [F, H, boss, sky] = await Promise.all([loadProps('fish'), loadProps('shop'), loadBoss(K.U), createBoatSky(-Math.PI / 2, 0.45, 2.0)]); scene.add(sky.group);      // 하늘은 종이배의 것(냥봉섬 그림은 카메라 뒤쪽 = 부두가 뻗어 나온 섬)
  K.light({ at: [-4.5, 8.5, 5], area: 7.6, sun: 2.45, sky: 1.4 }); K.lamp = scene.children.find((o) => o.isDirectionalLight && o.castShadow); K.lamp.position.set(M.LEN / 2 - 4.5, 8.5, 5); K.lamp.target.position.set(M.LEN / 2 + 1, 0, 0);
  K.sea({ y: SEA, size: [40, 34], center: [M.LEN / 2 + 1, 0], step: 0.13, sun: [-4.5, 8.5, 5], far: HAZE });
  // 부두가 시작되는 섬(카메라 뒤쪽): 출발선 뒤의 모래톱
  { const g = new THREE.PlaneGeometry(9, 26, 90, 200).rotateX(-Math.PI / 2).translate(-4.2, 0, 0), q = g.attributes.position, col = new Float32Array(q.count * 4), SAND = C('#f6dfb4'), WETS = C('#dcbf98'), GRASS = C('#c4de88'), k = new THREE.Color();
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = -q.getZ(i), e = 1.05 + 0.16 * Math.sin(y * 1.5 + 0.8) + 0.07 * Math.sin(y * 3.7) + 0.05 * y * y - x, h = smooth(clamp01((e + 0.5) / 1.3)); q.setY(i, SEA - 0.35 + 0.73 * h + 0.012 * Math.sin(x * 6 + y * 4)); k.copy(WETS).lerp(SAND, smooth(clamp01((e - 0.12) / 0.22))).lerp(GRASS, smooth(clamp01((e - 0.95 + 0.08 * Math.sin(y * 5)) / 0.1))); col.set([k.r, k.g, k.b, 1], i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.computeVertexNormals(); const m = new THREE.Mesh(g, K.mat); m.receiveShadow = true; scene.add(m); }
  // 먼바다의 다른 섬 둘: 낮은 바위 언덕과 나무. 멀어서 하늘 색이 조금 섞임
  const B = await loadProps('board'), PL = await loadProps('plants'), pale = (g, u) => { const q = g.clone(), c = q.attributes.color, k = new THREE.Color(), hz = C(HAZE); for (let i = 0; i < c.count; i++) { k.setRGB(c.getX(i), c.getY(i), c.getZ(i)).lerp(hz, u); c.setXYZ(i, k.r, k.g, k.b); } const m = new THREE.Mesh(q, K.mat); m.castShadow = true; return m; };
  for (const [ix, iy, z, u, rocks, trees] of [[27, -10, 1.0, 0.22, [[0, 0, 8, 1.7, 6, 3], [1.6, -1.2, 4.2, 3.4, 3.6, 7], [-1.9, -2.2, 2.6, 2.4, 2.6, 5]], [['PalmA', 2.8, 0.6, 1.7, 1.7], ['PalmB', -2.4, 1.3, 1.7, 1.5], ['TreeMint', 0.8, -1.4, 3.3, 1.2], ['TreeLemon', -1.9, -2.2, 2.3, 1.0], ['BushRose', 0.2, 1.6, 1.65, 1.6]]], [40, 17, 1.2, 0.42, [[0, 0, 9, 1.5, 6, 9], [-1.2, -1, 4.5, 3.0, 3.6, 11]], [['TreeMint', -1.4, -1, 2.9, 1.3], ['PalmA', 2.6, 0.8, 1.4, 1.8], ['TreeRose', 1.2, -1, 1.4, 1.3]]]]) {
    const g = new THREE.Group(); for (const [x, y, w, h, d, seed] of rocks) g.add(pale(softRock({ x, z: -y, w, h: h + 0.6, d, p: 4, lid: 0.35, wob: 0.1, seed }), u)); for (const [n, x, y, h, s] of trees) { const m = pale(prop(n.startsWith('Palm') ? PL : B, n, K.mat).geometry, u); m.position.set(x, h + 0.45, -y); m.scale.setScalar(s); g.add(m); } g.position.copy(W(ix, iy, SEA - 0.6)); g.rotation.y = 1.35; g.scale.setScalar(z); scene.add(g); }
  for (const [n, x, y, r, s] of [['RockCream', 0.75, 2.35, 1, 0.42], ['TuftS1', 0.0, 1.95, 0, 1.4], ['TuftS2', 0.05, -1.95, 2, 1.4], ['FlowerS1', -0.2, -2.2, 1, 1.3], ['BushMint', -0.2, -2.75, 0, 0.6], ['RockSmall', 0.8, -2.2, 0, 0.7]]) K.put(B, n, x, y, { h: SEA + 0.33, r, s });
  for (const [n, x, y, r, s] of [['IsleA', 11.5, 7.6, 0.3, 1.0], ['IsleB', 25, 12, -0.4, 1.1]]) K.put(F, n, x, y, { h: SEA, r, s });
  // ───────── 부두: 줄마다 긴 널 한 줄(널 사이의 틈이 곧 줄의 경계) ─────────
  { const L = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const board = (x0, x1, y, w) => { const g = new RoundedBoxGeometry(x1 - x0 - 0.03, 0.1, w, 2, 0.025); g.translate((x0 + x1) / 2, -0.05 + (r() - 0.5) * 0.008, -y); L.push(tinted(g, WOOD[Math.floor(r() * 4)])); };
    for (let l = 0; l < M.LANES; l++) for (let x = -1.25; x < M.LEN + 0.3;) { const n = Math.min(M.LEN + 0.3, x + 1.1 + r() * 0.7); board(x, n < M.LEN + 0.3 && M.LEN + 0.3 - n < 0.5 ? (x = M.LEN + 0.3) : n, LY(l), M.GAP - 0.055); x = Math.max(n, x); }
    for (let i = 0; i < 9; i++) { const w = 3.9 / 9, y = -1.95 + w * (i + 0.5); board(M.LEN + 0.33, M.LEN + 3.1, y, w - 0.03); }
    for (const x of [-1, 1.1, 3.2, 5.3, 7.4, 9.5]) { L.push(tinted(new RoundedBoxGeometry(0.14, 0.12, 2.86, 2, 0.03).translate(x, -0.16, 0), '#a87653', 0.85)); for (const z of [-1.28, 1.28]) L.push(tinted(new THREE.CylinderGeometry(0.075, 0.085, 1.0, 12).translate(x, -0.62, z), '#a87653', 0.8)); } for (const [x, z] of [[M.LEN + 0.6, 1.8], [M.LEN + 2.9, 1.8], [M.LEN + 0.6, -1.8], [M.LEN + 2.9, -1.8]]) L.push(tinted(new THREE.CylinderGeometry(0.09, 0.1, 1.0, 12).translate(x, -0.6, z), '#a87653', 0.8));
    const m = new THREE.Mesh(one(L), K.mat); m.castShadow = m.receiveShadow = true; scene.add(m); }
  for (const [x, y] of [[-1.12, 1.24], [-1.12, -1.24], [M.LEN + 0.45, 1.8], [M.LEN + 3, 1.8], [M.LEN + 3, -1.8]]) K.put(F, 'Mast', x, y, { r: x });
  // 출발선: 흰 줄
  { const g = new RoundedBoxGeometry(0.1, 0.012, 2.6, 2, 0.005); g.translate(0.36, 0.006, 0); scene.add(K.mesh(g, '#fff8e8')); }
  // ───────── 젖은 칸·삐걱 널 ─────────
  for (const w of S.wets) { const L = w.x1 - w.x0, m = K.decal(L, M.GAP - 0.07, (c, a, b) => { c.fillStyle = '#4fb9f2'; c.beginPath(); c.roundRect(2, 2, a - 4, b - 4, b * 0.28); c.fill(); c.lineWidth = b * 0.07; c.strokeStyle = '#d8f5ff'; c.beginPath(); c.roundRect(b * 0.07, b * 0.07, a - b * 0.14, b - b * 0.14, b * 0.24); c.stroke(); for (let i = 0; i < 3; i++) { c.save(); c.translate(a * (0.2 + i * 0.3), b * 0.5); c.scale(1, 1.7); K.drawIcon(c, 'drop', 0, 0, b * 0.44, '#ffffff'); c.restore(); } }, 200); m.position.copy(W((w.x0 + w.x1) / 2, LY(w.lane), 0.012)); }
  const squeaks = S.squeaks.map((z) => { const g = new THREE.Group(), b = K.mesh(new RoundedBoxGeometry(0.5, 0.06, M.GAP - 0.1, 2, 0.02), '#a5684a'); b.position.y = 0.02; g.add(b); for (const s of [-1, 1]) for (const e of [-1, 1]) { const n = K.mesh(new THREE.SphereGeometry(0.028, 10, 8), '#ffd76b'); n.position.set(s * 0.19, 0.055, e * 0.2); g.add(n); } g.position.copy(W(z.x, LY(z.lane), 0)); g.rotation.z = 0.05; scene.add(g); return { z, g }; });
  // ───────── 가게: 주인은 도마를 보고(고양이에게 등을 보이고) 섬 ─────────
  const shop = new THREE.Group(); shop.position.set(M.LEN + 2.12, 0, 0); shop.rotation.y = -Math.PI / 2; shop.scale.setScalar(1.24); scene.add(shop); const sh = (n, x, z, h = 0, r = 0, s = 1) => { const m = prop(H, n, K.mat); m.position.set(x, h, z); m.rotation.y = r; m.scale.setScalar(s); shop.add(m); return m; };
  sh('Frame', 0, 0); sh('Awning', 0, 0); sh('Center', 0, 0); sh('Sign', 0, -0.62, 1.36, 0, 0.92); for (const s of [-1, 1]) { sh('Case', s * 0.82, 0); sh('Lantern', s * 1.16, -0.45, 1.12); } sh('Tub', -1.5, 0.35); sh('Tray2', 1.55, 0.2, 0, 0.3); for (let i = 0; i < 10; i++) { const m = prop(F, ['Fish0', 'Fish1', 'Fish2'][i % 3], K.mat), s = i < 5 ? -1 : 1, k = i % 5; m.position.set(s * 0.82 - 0.33 + k * 0.165, 0.60, -0.16 + (k % 2) * 0.1); m.rotation.set(1.2, -1.2, 0); shop.add(m); }
  const fishOn = prop(F, 'Fish1', K.mat); fishOn.scale.setScalar(2.1); fishOn.position.set(BX + 0.8, 0.60, -0.05); fishOn.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.2); scene.add(fishOn);
  const man = new THREE.Group(); man.add(boss.group); man.scale.setScalar(TALL / BOSS_TALL); man.position.set(BX, 0, 0); scene.add(man); const Bn = {}; man.traverse((o) => { if (o.isBone) Bn[o.name] = o; }); boss.mixer.setTime(0.02); const rest = Object.values(Bn).map((b) => [b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]), ears = ['ear_l', 'ear_r'].map((n) => ({ b: Bn[n], s: Bn[n].scale.clone() }));      // 가만히 서서 앞을 보는 자세에서 시작해 매번 뼈를 새로 놓음
  const knife = new THREE.Group(); { const b = K.mesh(new RoundedBoxGeometry(0.34, 0.17, 0.022, 2, 0.01), '#eef4f7'); b.position.set(0.25, 0.02, 0); const h = K.mesh(new THREE.CapsuleGeometry(0.03, 0.12, 4, 10).rotateZ(Math.PI / 2), '#8a4a35'); knife.add(b, h); knife.scale.setScalar(1.12); } scene.add(knife);
  // 주인의 두 손이 갈 자리(주인 눈으로 앞·오른쪽·위 m)
  const hand = { r: [0.5, 0.17, 0.75], l: [0.46, -0.2, 0.66] }, A = { yaw: Math.PI / 2, head: 0, ear: 0, from: Math.PI / 2, lean: 0, thr: -9 }, tmp = V(0, 0, 0), q = new THREE.Quaternion(), ax = V(0, 1, 0);
  const at = (f, r, h, out) => { const c = Math.cos(A.yaw), s = Math.sin(A.yaw); return out.set(man.position.x + s * f - c * r, h, man.position.z + c * f + s * r); };
  function owner(dt) {
    const t = S.t, u = t - O.t0, B = Math.PI / 2; let goal = B, head = 0, R = [0.5, 0.17, 0.75], Lh = [0.46, -0.2, 0.67], ear = 0.12, lean = 0.12, k = 14;
    if (O.mode === 'chop') { const next = O.next - t, w = clamp01(1 - next / O.beat), up = t < O.t0 + 0.12 ? 0.3 : w < 0.12 ? w / 0.12 * 0.1 : w < 0.72 ? 0.34 * smooth((w - 0.12) / 0.4) : 0.34 * (1 - ((w - 0.72) / 0.28) ** 2); R = [0.52, 0.12, 0.73 + up]; k = 60; const tw = t - O.twT; if (tw < M.TWITCH) { head = -0.95 * Math.sin(clamp01(tw / M.TWITCH) * Math.PI); ear = 1; R = [0.5, 0.14, 0.95]; } }
    if (O.mode === 'turn') { const w = clamp01(u / M.TURN); goal = B - Math.PI * (w < 0.3 ? 0.12 * smooth(w / 0.3) : 0.12 + 0.88 * smooth((w - 0.3) / 0.62)); head = -0.75 * Math.sin(clamp01(w * 1.15) * Math.PI); ear = 1; R = [0.34, 0.42, 0.95]; Lh = [0.2, -0.46, 0.7]; lean = 0; A.yaw = goal; }
    if (O.mode === 'look') { goal = -B; ear = 1; R = [0.26, 0.5, 1.02 + 0.03 * Math.sin(K.t * 5)]; Lh = [0.1, -0.44, 0.66]; lean = 0.2; head = 0.42 * Math.sin(u * 3.1); const e = S.thrown.length ? S.players.find((p) => p.kind === S.thrown[0].who) : null; if (e) head = turn(-B, Math.atan2(-(man.position.x - e.x), 0 - (-LY(e.ly)))) * 0; A.yaw = -B; }
    if (O.mode === 'back') { A.yaw = -B + Math.PI * smooth(u / M.BACK); R = [0.42, 0.3, 0.9]; }
    if (O.mode === 'away') { const w = clamp01(u / 0.45), z = clamp01((u - M.AWAY + 0.4) / 0.4); A.yaw = lerp(lerp(B, Math.PI * 0.92, smooth(w)), B, smooth(z)); R = [0.4, 0.34, 0.8]; Lh = [0.35, -0.2, 1.22 + 0.06 * Math.sin(u * 9)]; ear = 0.6; lean = 0; }
    if (S.over) { goal = -2.3; head = 0; R = [0.2, 0.5, 1.25 + 0.16 * Math.sin(K.t * 13)]; Lh = [0.2, -0.5, 1.25 - 0.16 * Math.sin(K.t * 13)]; ear = 1; lean = 0.15; k = 40; A.yaw += turn(A.yaw, goal) * (1 - Math.exp(-dt * 9)); }      // 끝: 달아나는 고양이들을 보고 팔을 휘두름
    if (O.mode === 'chop' && !S.over) A.yaw = B; const th = K.t - A.thr; if (th < 0.62) { const w = th / 0.62; Lh = w < 0.4 ? [-0.18, -0.4, 1.35] : [0.62, -0.05, 1.15 - 0.6 * (w - 0.4)]; k = 26; lean = w < 0.4 ? -0.15 : 0.4; }
    const e = 1 - Math.exp(-dt * k); for (let i = 0; i < 3; i++) { hand.r[i] += (R[i] - hand.r[i]) * e; hand.l[i] += (Lh[i] - hand.l[i]) * e; } A.head += (head - A.head) * (1 - Math.exp(-dt * 22)); A.ear += (ear - A.ear) * (1 - Math.exp(-dt * 16)); A.lean += (lean - A.lean) * (1 - Math.exp(-dt * 12));
    for (const [b, p, r, s] of rest) { b.position.copy(p); b.quaternion.copy(r); b.scale.copy(s); } man.rotation.set(0, A.yaw, 0); man.updateMatrixWorld(true); for (const n of ['spine_01', 'spine_02', 'spine_03']) { q.setFromAxisAngle(tmp.set(1, 0, 0), A.lean / 3); Bn[n].quaternion.multiply(q); } q.setFromAxisAngle(ax, A.head); Bn.Head.quaternion.premultiply(q); ears.forEach((o) => { o.b.scale.copy(o.s).multiplyScalar(1 + 0.22 * A.ear); }); man.updateMatrixWorld(true);
    reach(Bn, 'r', at(...hand.r, tmp)); reach(Bn, 'l', at(...hand.l, tmp)); const hp = V(0, 0, 0).setFromMatrixPosition(Bn.hand_r.matrixWorld); knife.position.copy(hp); const tilt = O.mode === 'chop' ? 0.5 * clamp01((hand.r[2] - 0.75) / 0.34) : O.mode === 'look' ? 0.9 : 0.6; knife.rotation.set(0, A.yaw - Math.PI / 2, 0); knife.rotateZ(tilt);
    fishOn.position.y = 0.60 + 0.03 * Math.max(0, 1 - (t - (A.cut ?? -9)) / 0.12);
  }
  // ───────── 상자·던진 것·레이저·어선 ─────────
  const box = () => { const g = new THREE.Group(), m = prop(F, 'Crate', K.mat); m.scale.setScalar(1.42); m.rotation.x = Math.PI; m.position.y = 0.46; g.add(m); scene.add(g); return g; }, ground = [], worn = Object.fromEntries(S.players.map((p) => { const g = box(); g.visible = false; return [p.kind, g]; })), fly = [];
  const things = [() => { const m = prop(F, 'Fish1', K.mat); m.scale.setScalar(1.9); return m; }, () => { const m = prop(H, 'Tub', K.mat); m.scale.setScalar(1.05); return m; }, () => { const m = prop(F, 'BuoyRed', K.mat); m.scale.setScalar(1.05); return m; }], shots = [];
  const dot = K.decal(0.42, 0.42, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.16, '#ff5a4a'); g.addColorStop(0.42, '#ff2418'); g.addColorStop(0.5, '#ff24187a'); g.addColorStop(1, '#ff241800'); c.fillStyle = g; c.fillRect(0, 0, w, w); }, 260); dot.renderOrder = 9;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 1, 6, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.34, depthWrite: false })); beam.renderOrder = 8; scene.add(beam); const LAMP = V(M.LEN + 2.4, 2.15, 0.9);
  const ship = new THREE.Group(); { const h = prop(F, 'Dinghy', K.mat); h.scale.set(3.4, 2.6, 3.2); ship.add(h); const c = K.mesh(new RoundedBoxGeometry(0.75, 0.62, 0.85, 3, 0.1), '#f6e6c8'); c.position.set(0.55, 0.98, 0); const r = K.mesh(new RoundedBoxGeometry(0.95, 0.12, 1.05, 3, 0.05), '#ef7f6d'); r.position.set(0.55, 1.33, 0); const p = K.mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 10), '#a87653'); p.position.set(-0.35, 1.3, 0); ship.add(c, r, p); for (const [x, z, y] of [[-0.75, 0.15, 0.62], [-0.8, -0.25, 0.62], [-0.72, -0.05, 1.0]]) { const b = prop(F, 'Crate', K.mat); b.scale.setScalar(1.15); b.position.set(x, y, z); ship.add(b); } } ship.visible = false; scene.add(ship);
  // ───────── 도착: 매대에서 생선을 집어(등수가 높을수록 큼) 튜브를 타고 바다로 달아남(2026-12-25 사용자) ─────────
  const PRIZE = [[4.3, 1.02], [2.9, -1.02], [1.8, 0.62]].map(([k, z]) => { const m = prop(F, 'Fish1', K.mat); m.scale.setScalar(k); m.position.set(M.LEN + 1.72, 0.80, z); m.rotation.set(1.15, 0.5, 0.35); scene.add(m); return { m, k, a: m.position.clone(), q: m.quaternion.clone() }; });
  const TUBE = [[0.5, '#ff8f7a'], [1.32, '#ffd35c'], [-0.34, '#7fc8ef']].map(([dx, hex]) => { const g = new THREE.Group(), L = []; for (let i = 0; i < 8; i++) L.push(tinted(new THREE.TorusGeometry(0.33, 0.125, 14, 7, Math.PI / 4).rotateZ(i * Math.PI / 4).rotateX(Math.PI / 2), i % 2 ? '#fffaf0' : hex)); const m = new THREE.Mesh(one(L), K.mat); m.castShadow = m.receiveShadow = true; g.add(m); g.position.set(M.LEN + dx, SEA + 0.05, -2.5); scene.add(g); return { g, x: M.LEN + dx, y: 2.5 }; });
  /** 도착한 뒤 u 초의 모습: 매대로 → 집기 → 부두 끝 → 폴짝 → 튜브로 떠나감 */
  function escape(p, u) {
    const z = PRIZE[p.rank - 1], tb = TUBE[p.rank - 1], y0 = LY(p.ly), gx = M.LEN + 0.98, gy = p.rank === 1 ? -1.1 : p.rank === 2 ? 1.1 : -0.85, ex = Math.max(tb.x, M.LEN + 0.45), ey = 1.8, a = 0.75, b = a + 0.45, c = b + (p.rank === 2 ? 0.6 : 1.1), d = c + 0.5, go = (x0, y0, x1, y1, w) => ({ x: lerp(x0, x1, w), y: lerp(y0, y1, w), f: Math.atan2(y1 - y0, x1 - x0) });
    if (u < a) return { ...go(p.x, y0, gx, gy, smooth(u / a)), h: 0, mix: null, has: 0 };
    if (u < b) return { x: gx, y: gy, f: 0, h: 0, mix: [['Scoop', (u - a) / 0.45, 1]], has: clamp01((u - a) / 0.4) };
    if (u < c) return { ...go(gx, gy, ex, ey, (u - b) / (c - b)), h: 0, mix: null, has: 1 };
    if (u < d) { const w = (u - c) / (d - c); return { ...go(ex, ey, tb.x, tb.y, w), h: lerp(0, SEA - 0.1, w) + 0.55 * Math.sin(w * Math.PI), mix: [['Jump_Loop', 0.4, 1]], has: 1 }; }
    const w = u - d, s = 1.25 * w - 0.75 * (1 - Math.exp(-w / 0.6)), bob = 0.03 * Math.sin(K.t * 3 + p.i); return { x: tb.x - s, y: tb.y + 0.42 * s, f: 2.74 + 0.12 * Math.sin(K.t * 5), top: SEA + 0.05 + bob, h: SEA - 0.1 + bob - 0.1 * Math.exp(-w * 5) * Math.cos(w * 14), mix: [['Sitting_Idle_Loop', K.t, 1]], has: 1, tube: true };
  }
  // 고양이마다 발밑 고리(누구인지)
  const rings = Object.fromEntries(S.players.map((p) => [p.kind, K.ring(0.2, 0.25, K.LOOK[p.kind].color, 0.95)])), face = Object.fromEntries(S.players.map((p) => [p.kind, 0])), hitAt = {}, carry = {}, view = { l: 0, u: 0, k: 0 }; let looked = null;
  /** 뒤에서 보는 한 화면(2026-12-25 사용자): 카메라가 늘 꼴찌 바로 뒤를 따라가고, 앞뒤로 벌어질수록 물러나며 올라감. 도착한 고양이는 셈하지 않음 */
  function camera(dt) {
    const L = S.players.filter((p) => p.st !== 'done').map((p) => p.x), l = L.length ? Math.min(...L) : view.l, u = L.length ? clamp01((Math.max(...L) - l - 1) / 5) : 0, e = view.k ? 1 - Math.exp(-dt * 1.6) : 1; view.k = 1; view.l += (l - view.l) * e; view.u += (u - view.u) * e;
    const back = K.cover ? 1.0 : 0; K.chase({ eye: [view.l - 3.2 - 0.95 * view.u - back, 2.15 + 0.95 * view.u + back * 0.3, 0], at: [view.l + 3.2 + 0.6 * view.u, 0.3, 0], fov: 46 }); sky.follow(K.cam); sky.put(K.t);
  }

  function draw(dt) {
    const t = S.t, T = K.t; camera(dt); owner(dt);
    // 땅에 놓인 상자
    while (ground.length < S.boxes.length) ground.push(box()); ground.forEach((g, i) => { const b = S.boxes[i]; g.visible = !!b; if (!b) return; const u = clamp01((t - b.t) / 0.5), h = b.t > 1 ? (1 - u) * (1 - u) * 2.2 : 0; g.position.copy(W(b.x, LY(b.lane), h + 0.015 * Math.max(0, Math.sin(T * 5 + i * 2)))); g.rotation.set(0, i * 0.7 + b.x, 0); g.scale.setScalar(SMALL); });
    for (const s of squeaks) { const u = t - s.z.t; s.g.rotation.z = 0.05 + (u < 0.5 ? 0.22 * Math.sin(u * 28) * (1 - u / 0.5) : 0); s.g.position.y = u < 0.5 ? 0.02 * Math.sin(u * 40) : 0; }
    // 고양이
    for (const p of S.players) {
      let x = p.x, y = LY(p.ly), h = 0, mix = null, f = 0, fast = 0.34; const c = cats[p.kind], u = t - p.t0, cr = (p.ly % 1 + 1) % 1; if (cr > 0.02 && cr < 0.98) h = 0.1 * Math.sin(cr * Math.PI);
      if (p.st === 'punch' || p.st === 'miss') f = face[p.kind]; if (p.st === 'punch') mix = [['Punch_Cross', Math.min(u, 0.34), 1]]; if (p.st === 'miss' || p.st === 'stagger') { mix = [['Wobble', u, 1]]; h = 0; }
      if (p.st === 'shock') { mix = [['Idle_Loop', 0, 1]]; h = 0.16 * Math.sin(clamp01(u / 0.22) * Math.PI); c.doll.arms?.(clamp01(u / 0.1)); } else c.doll.arms?.(carry[p.kind] ? 1 : 0);
      if (p.st === 'down') { mix = [['Hit_Knockback', Math.min(u, 0.5), 1]]; h = 0.42 * Math.sin(clamp01(u / 0.5) * Math.PI); } if (p.st === 'rise') mix = [['LayToIdle', u, 1]];
      if (p.st === 'chase') { h = 0.09 * Math.abs(Math.sin(u * 11)); f = 0.5 * Math.sin(u * 7); mix = [['Jog_Fwd_Loop', T * 1.4, 1]]; }
      const run = p.st === 'done' && p.rank <= 3 ? escape(p, T - hitAt[p.kind]) : null; if (run) { ({ x, y, h, f, mix } = run); fast = 1; }
      if (p.st === 'run' && O.mode === 'look' && p.v < 0.05) mix = [['Idle_Loop', 0, 1]];
      const F0 = c.yaw ?? 0; K.pose(p.kind, x, y, h, F0 + turn(F0, f) * Math.min(1, dt * 14), dt, mix, fast); if (p.st === 'miss' || p.st === 'stagger') K.dizzy(p.kind, 0.25); else K.dizzy(p.kind, p.st === 'rise' ? 1 - u / M.RISE : p.st === 'down' && u > 0.55 ? 0.8 : 0);
      if (run) {      // 생선을 머리 위로 치켜들고, 튜브가 같이 떠감
        const z = PRIZE[p.rank - 1], tb = TUBE[p.rank - 1]; carry[p.kind] = run.has > 0.5; if (run.has > 0) { headTop(c.head, SIZE * 0.42, tmp); tmp.y += 0.05 + z.k * 0.018; z.m.position.lerpVectors(z.a, tmp, smooth(run.has)); z.m.position.y += 0.25 * Math.sin(run.has * Math.PI); z.m.quaternion.copy(z.q).slerp(q.setFromEuler(new THREE.Euler(0, Math.PI / 2, 0.1 * Math.sin(T * 9))), smooth(run.has)); }
        if (run.tube) { tb.g.position.set(x, run.top, -y); tb.g.rotation.set(0.05 * Math.sin(T * 3), T * 0.5, 0.06 * Math.sin(T * 2.4)); if (!tb.wet) { tb.wet = true; if (!K.o.attract) sfx('splash', { v: 0.7 }); K.splash(x, y, 0.6); K.bits.add(W(x, y, SEA), 12, { v: 1, up: 1.7, s: 0.04, d: 0.6 }); K.buzz(p.kind, 60); } if (dt && Math.random() < dt * 9) K.bits.add(W(x + 0.4, y, SEA + 0.05), 1, { v: 0.4, up: 0.7, s: 0.03, d: 0.4 }); } c.g.userData.wet = !!run.tube;
      }
      const r = rings[p.kind]; r.position.copy(W(x, y, 0.016)); r.visible = p.st !== 'down' && !(run && h !== 0); const g = worn[p.kind]; g.visible = p.box; if (p.box) { headTop(c.head, SIZE * 0.42, tmp); g.position.set(tmp.x, tmp.y - 0.33 + 0.012 * Math.abs(Math.sin(T * 9)) * (p.v > 0.05 ? 1 : 0), tmp.z); g.rotation.set(0, c.yaw + 0.12 * Math.sin(T * 9) * (p.v > 0.05 ? 1 : 0), 0); }
      if (p.st === 'run' && p.wet && p.v > 0.15) K.tip('wet', 'drop', '젖은 판자는 빠르지만 잘 안 멈춰요', '#4fb3e8');
      if (dt && p.st === 'run' && p.wet && p.v > 0.15 && Math.random() < dt * 14) K.bits.add(W(x - 0.1, y, 0.04), 1, { c: '#dff6ff', v: 0.35, up: 0.8, s: 0.022, d: 0.35 });
    }
    // 던진 것: 주인 손 → 고양이. 맞으면 튕겨 나감
    for (const o of S.thrown) if (!o.m && t >= o.t1 - 0.3) { o.m = things[o.kind](); scene.add(o.m); shots.push({ o, m: o.m, t0: o.t1 - 0.3, a: V(0, 0, 0).setFromMatrixPosition(Bn.hand_l.matrixWorld), who: o.who }); } for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i], p = S.players.find((v) => v.kind === s.who), u = (t - s.t0) / 0.3; if (u < 1) { tmp.copy(W(s.x ?? p.x, LY(p.ly), SIZE * 0.6)); s.b = tmp.clone(); s.m.position.lerpVectors(s.a, tmp, u); s.m.position.y += 0.35 * Math.sin(u * Math.PI); s.m.rotation.set(u * 5, 0, u * 11); } else { fly.push({ m: s.m, p: s.b || s.m.position.clone(), v: V(-0.5, 2.3, (Math.random() - 0.5) * 2.4), w: 9, t: 0 }); shots.splice(i, 1); } }
    for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; f.t += dt; f.v.y -= 7 * dt; f.p.addScaledVector(f.v, dt); const on = f.p.x > -1.2 && Math.abs(f.p.z) < 1.35; if (on && f.p.y < 0.06 && f.v.y < 0) { f.p.y = 0.06; f.v.y *= -0.35; f.v.x *= 0.6; f.v.z *= 0.75; f.w *= 0.5; } else if (!on && f.p.y < SEA && !f.wet) { f.wet = true; K.splash(f.p.x, -f.p.z, 0.4); } f.m.position.copy(f.p); f.m.rotation.x += f.w * dt; f.m.rotation.z += f.w * 0.6 * dt; if (f.t > 1.5) f.m.scale.multiplyScalar(Math.exp(-dt * 7)); if (f.t > 2.1 || f.p.y < SEA - 0.4) { scene.remove(f.m); fly.splice(i, 1); } }
    // 레이저 점: 닿은 고양이 앞에서 춤을 춤
    const Z = S.laser, c = S.players.find((p) => p.st === 'chase'); dot.visible = beam.visible = !!(Z || c); if (Z) dot.position.copy(W(Z.x + 0.05 * Math.sin(T * 9), LY(Z.lane) + 0.09 * Math.sin(T * 6), 0.02)); else if (c) { const u = t - c.t0; dot.position.copy(W(c.x + 0.3 + 0.13 * Math.sin(u * 9), LY(c.ly) + 0.2 * Math.sin(u * 7), 0.02)); K.look(c.kind, dot.position); looked = c.kind; } if (looked && looked !== c?.kind) { K.look(looked, null); looked = null; } if (dot.visible) { const s = Z && t - Z.born < 0.6 ? 1 + 0.7 * Math.abs(Math.sin(T * 14)) : 1 + 0.12 * Math.sin(T * 20); dot.scale.setScalar(s); beam.position.copy(dot.position); beam.scale.set(1, beam.position.distanceTo(LAMP), 1); beam.quaternion.setFromUnitVectors(ax, tmp.subVectors(LAMP, beam.position).normalize()); }
    // 어선
    ship.visible = S.boat > 0 && t - S.boat < 9; if (ship.visible) { const u = t - S.boat, w = u < 1.4 ? smooth(u / 1.4) : u < 4.6 ? 1 : 1 + smooth((u - 4.6) / 3.6), x = w <= 1 ? lerp(M.LEN + 5, M.LEN - 0.9, w) : lerp(M.LEN - 0.9, M.LEN - 9, w - 1); ship.position.set(x, SEA - 0.05 + 0.04 * Math.sin(T * 2.2), -4.1); ship.rotation.set(0.03 * Math.sin(T * 1.7), Math.PI, 0.03 * Math.sin(T * 2.3)); }
    K.dry([sky.group, ...squeaks.map((s) => s.g), dot, beam, ...Object.values(rings), shop, man, knife, ...PRIZE.map((z) => z.m), ...ground, ...Object.values(worn)]);
  }
  // 말판의 시연 장면(mini-scenes.js)
  const me = S.players[0], foe = S.players[1], put = (p, x, lane) => Object.assign(p, { x, lane, ly: lane, v: 0, st: 'run', cd: 0, deaf: 0, pass: 0, box: false, rank: 0 }), top = (p) => () => W(p.x, LY(p.ly), 0.5), bossAt = V(BX + 0.2, 1.05, 0); let t0 = 0;
  const stage = (mode, sec) => { put(me, 3.2, 1); put(foe, 2.9, 2); put(S.players[2], 2.2, 0); put(S.players[3], 2.4, 3); S.laser = null; S.thrown.length = 0; S.arrived = 0; view.k = 0; S.t = 3; Object.assign(O, { mode, t0: S.t, end: S.t + sec, next: S.t + 0.1, beat: 0.3, twitch: 0 }); t0 = S.t; }, run = (f) => () => ({ run: f() ? 0.9 : 0 });
  const scenes = (on) => [
    { s: '휴대폰을 흔들면 달려요', set: () => stage('chop', 9), now: (t) => t > 1.7 && on(top(me)), input: only(me.kind, run(() => true)) },
    { s: '칼질이 멈추면 주인이 돌아봐요. 멈춰요', set: () => stage('chop', 1.1), now: () => O.mode === 'look' && S.t - O.t0 > 0.2 && on(bossAt), input: only(me.kind, run(() => O.mode === 'chop')) },
    { s: '돌아볼 때 움직이면 물건이 날아와요', set: () => stage('chop', 0.7), see: (e) => e.type === 'hit' && on(top(me)), input: only(me.kind, run(() => true)) },
    { s: '상자를 쓰면 한 번은 안 걸려요', set: () => { stage('chop', 0.7); me.box = true; }, see: (e) => e.type === 'boxOff' && on(top(me)), input: only(me.kind, run(() => O.mode !== 'back')) },
    { s: '때리면 옆 고양이가 휘청여요', set: () => stage('chop', 9), see: (e) => e.type === 'slap' && on(top(foe)), input: only(me.kind, () => ({ act: S.t - t0 > 0.8 && S.t - t0 < 0.9 })) },
    { s: '생선가게에 가장 먼저 닿으면 이겨요', set: () => { stage('chop', 9); put(me, M.LEN - 0.75, 1); put(foe, M.LEN - 1.6, 2); put(S.players[2], M.LEN - 2.2, 0); put(S.players[3], M.LEN - 2.5, 3); }, see: (e) => e.type === 'goal' && on(top(me)), input: only(me.kind, run(() => true)) },
  ];
  return {
    scenes, draw, hud: () => ({ num: null }), over: (k) => (carry[k] ? 0.42 : S.players.find((p) => p.kind === k).box ? 0.12 : 0),
    on(e) {
      const p = e.who && S.players.find((v) => v.kind === e.who), P3 = p && W(p.x, LY(p.ly), SIZE);
      if (e.type === 'laser') K.tip('laser', 'dot', '빨간 점에 닿으면 저절로 쫓아가요', '#ff4a3a'); if (e.type === 'squeak') K.tip('squeak', 'note', '삐걱 판자를 밟으면 주인이 빨리 돌아봐요', '#b9794a'); if (e.type === 'boat') K.tip('boat', 'ship', '주인이 배를 보는 동안에는 안 걸려요', '#3f8fc4');
      if (e.type === 'chop') { A.cut = S.t; K.bits.add(V(BX + 0.62, 0.68, 0.04), 2, { c: '#ffd9d0', v: 0.5, up: 0.9, s: 0.02, d: 0.35 }); }
      if (e.type === 'look') { K.shake(0.35); for (const o of S.players) if (o.st === 'run') K.feel(o.kind, 'fluster', 0.7); }
      if (e.type === 'punch') { K.dash(e.who, { k: 0.55, wind: 0.04 }); const o = S.players.filter((v) => v !== p && v.st !== 'done' && Math.abs(v.x - p.x) < M.REACH + 0.2 && Math.abs(v.ly - p.ly) < 1.3).sort((a, b) => hyp(a.x - p.x, a.ly - p.ly) - hyp(b.x - p.x, b.ly - p.ly))[0]; face[e.who] = o ? Math.atan2(LY(o.ly) - LY(p.ly), o.x - p.x) : 0; }
      if (e.type === 'slap') { { const o = S.players.find((v) => v.kind === e.to); K.impact('mid', { to: e.to, by: e.who, dir: Math.atan2(LY(o.ly) - LY(p.ly), o.x - p.x) }); } K.bits.add(W(e.x, LY(e.lane), 0.4), 8, { c: '#fff3b0', v: 1.3, up: 1, s: 0.045, d: 0.42, star: true }); K.feel(e.to, 'wow', 0.9); K.feel(e.who, 'smug', 1.4); }
      if (e.type === 'lane') K.dash(e.who, { k: 0.5, wind: 0, lines: false });
      if (e.type === 'caught') { K.hit(e.who, { k: 0.5 }); A.thr = K.t; K.feel(e.who, 'wow', 0.9, true); K.pop(P3.clone().setY(1.05), K.icon('eye'), '#ffb3a8'); K.buzz(e.who, 120); }
      if (e.type === 'hit') { K.impact('strong', { to: e.who, down: true }); K.bits.add(W(e.x, LY(e.lane), 0.45), 9, { c: '#ffffff', v: 1.3, up: 1.2, s: 0.045, star: true }); }
      if (e.type === 'box') { K.bits.add(W(e.x, LY(e.lane), 0.3), 6, { c: '#e6c79a', v: 0.6, up: 0.8, s: 0.03 }); K.feel(e.who, 'smug', 1.2); K.buzz(e.who, 25); }
      if (e.type === 'boxOff') { const g = box(); g.position.copy(P3); fly.push({ m: g, p: P3.clone(), v: V(-0.8, 3.1, 1.1), w: 8, t: 0 }); K.bits.add(P3, 7, { c: '#e6c79a', v: 0.9, up: 1.1, s: 0.035 }); K.feel(e.who, 'wow', 0.9); K.buzz(e.who, 70); }
      if (e.type === 'chase') { K.dash(e.who, { k: 1, wind: 0.1 }); K.feel(e.who, 'joy', 1.6); K.buzz(e.who, 40); } if (e.type === 'squeak') { K.pop(W(e.x, LY(e.lane), 0.35), K.icon('note'), '#ffd76b'); K.buzz(e.who, 30); }
      if (e.type === 'goal') { K.fx.pop(P3.clone().setY(0.6), 16, 0.8, { c: ['#ffd23f', '#ff8f7a', '#7fd0e8', '#ffffff'], s: 0.035, up: 3 }); hitAt[e.who] = K.t; K.pop(P3.clone().setY(1.2), `${K.num(e.n)}${K.icon('fish')}`, '#ffe27a'); K.bits.add(P3, 16, { c: '#ffd23f', v: 1.3, up: 2, s: 0.05, d: 0.8, star: true }); K.feel(e.who, 'joy', 9, true); K.buzz(e.who, 100); }
    },
  };
}
export const runMugungGame = (o) => runMini(o, { game: 'mugung', size: SIZE, rules: createMugung, bot: mugungBot, build, own: { name: 'lanes', state: (p, S) => [{ mode: 'hit', i: 'paw', t: '때리기', left: +Math.max(0, p.cd - S.t).toFixed(1), of: M.CD }, { mode: 'run', i: 'run', t: '달리기' }] } });
