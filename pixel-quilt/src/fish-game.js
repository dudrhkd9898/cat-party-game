// 2대2 미니게임 "물고기 선별 기계" 화면 (첫 판, 2026-12-20: 2026-12-23부터 둥근 소품으로 꾸밈)
// 규칙은 game/fish-rules.js. 그림은 fish-scene.js·props.js.
// 기계 = 굵은 기둥 + 둥근 관절 + 쟁반(칸막이·구멍·비탈·톱니 회전문) + 위 깔때기 + 옆 바구니, 레버 둘(옆·앞)과 쇠막대.
// 넣은 물고기는 쟁반 밑에서 구불구불한 관을 따라 굴러 바구니로(2026-12-20). 움직이는 구멍·미닫이 칸막이는 더 짙은 색 + 오가는 홈.
// 철망 덮개는 안이 잘 보이게 테두리만. 조작·휴대폰 화면은 미로 쟁반(maze-game.js)과 같음(MAZE_CSS 그대로 씀).
// runFishGame()은 나중에 말판 2대2 룰렛에서 미로 쟁반 대신 부를 것: 끝나면 결과(이긴 팀·진 팀, 얻은 수, 정확도, MVP)를 돌려줌.
import { fxOf, juiceLook } from './juice.js';
import { performance, requestAnimationFrame, cancelAnimationFrame } from './pause.js';
import { miniSfx, miniLoop, createFlow } from './mini-sfx.js';
import { icon, row } from './mini-icons.js';
import { createScenes, frac } from './mini-scenes.js';
import * as THREE from 'three';
import { thrift } from './thrift.js';
import { createFish, fishBot, FISH, CW, CH, cellCenter, magnetOn, stormTilt } from './game/fish-rules.js';
import { createMiniHud, INFO, tidy } from './mini-hud.js';
import { createPace, dots } from './mini-pace.js';
import { mix } from './pad-view.js';
import { miniCat } from './mini-cat.js';
import { buildFishScene, TINT } from './fish-scene.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES0 = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR0 = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
export const FISH_TEAM = [{ name: '파랑 팀', color: '#4f8fe0' }, { name: '빨강 팀', color: '#e0584f' }];
const FISH_TINT = INFO.fish.tints;
const AXIS = { x: '←→ 좌우', y: '↑↓ 앞뒤' };
const STAGE_MSG = { 2: ' · 구멍이 움직여요', 3: ' · 칸막이도 움직여요', 4: ' · 색깔 구멍! 같은 색에 넣어요', 5: ' · 색깔 3가지!' };
// 4단계부터 색깔 구멍: 0 노랑 동그란 물고기, 1 초록 긴 물고기, 2 보라 넓적한 물고기(한 가지일 때는 흰색 동그란 물고기)
export const KIND_COL = ['#f2c84b', '#5cc27a', '#a47be0'];
export const KIND_NAME = ['노랑 동글이', '초록 길쭉이', '보라 넓적이'];
const PITCH = THREE.MathUtils.degToRad(42), FOV = 21;   // 레일과 바다가 보이게 낮춤(2026-12-23). 틀이 높아서 앞 윗테가 쟁반 뒤쪽으로 넘어가 보임
const W = (x, y, h = 0) => V(x, h, -y);
const TRAY_X = [-1.4, 1.4], TRAY_H = 0.8, MAX_ANG = THREE.MathUtils.degToRad(7);
const gray = (v) => new THREE.MeshStandardMaterial({ color: new THREE.Color(v, v, v), roughness: 1, flatShading: true });
const shadowAll = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

const FRAME_Z = 1.25;   // 쟁반 바닥에서 꼭대기 틀까지
let LK = null;      // 꾸민 장면(fish-scene.js): 아래 만들기 함수들이 회색 도형 대신 둥근 소품을 씀
/** 쟁반 안(칸막이·구멍·비탈·회전문): 물고기를 하나 얻을 때마다 새로 만듦 */
function makeInside(L, team = 0) {
  if (LK) return makeInsideLook(L, team);
  const g = new THREE.Group(), movers = [];
  g.userData.movers = movers;
  const wallM = gray(0.42), rimM = gray(0.35), slideM = gray(0.2), trackM = gray(0.7);
  Object.assign(trackM, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  for (const w of L.walls) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w.hx * 2, w.slide ? 0.12 : 0.1, w.hy * 2), w.rim ? rimM : w.slide ? slideM : wallM); m.position.copy(W(w.x, w.y, 0.05)); g.add(m);
    if (w.slide) movers.push({ o: w, meshes: [m], h: 0.05 });
  }
  // 겹쳐 우글거리지 않게 바닥 위에 높이를 두고 깊이 값도 앞으로 당김(홈 < 구멍 < 테)
  const holeM = new THREE.MeshBasicMaterial({ color: '#141414', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const colored = (L.nK || 1) > 1;
  for (const h of L.holes) {
    // 움직이는 구멍: 오가는 길에 옅은 홈을 먼저 깔아 둠
    if (h.move) {
      const len = h.move.amp * 2 + h.r * 2, tr = new THREE.Mesh(new THREE.PlaneGeometry(h.move.ax === 'x' ? len : h.r * 1.4, h.move.ax === 'x' ? h.r * 1.4 : len), trackM);
      tr.rotation.x = -Math.PI / 2; tr.position.copy(W(h.move.ax === 'x' ? h.move.c : h.x, h.move.ax === 'y' ? h.move.c : h.y, 0.002)); g.add(tr);
    }
    const d = new THREE.Mesh(new THREE.CircleGeometry(h.r, 24), holeM); d.rotation.x = -Math.PI / 2; d.position.copy(W(h.x, h.y, 0.005)); d.renderOrder = 1; g.add(d);
    // 생선 구멍 = 굵고 흰 테, 검은 구멍 = 얇은 짙은 테(움직이는 구멍은 굵은 검은 테)
    const l = new THREE.Mesh(new THREE.TorusGeometry(h.r + (h.gold ? 0.018 : 0.008), h.gold ? 0.016 : h.move ? 0.014 : 0.008, 6, 28), h.gold ? (colored ? new THREE.MeshStandardMaterial({ color: KIND_COL[h.kind], roughness: 1, flatShading: true }) : gray(0.97)) : h.move ? gray(0.12) : gray(0.3));
    l.rotation.x = -Math.PI / 2; l.position.copy(W(h.x, h.y, 0.01)); g.add(l);
    // 색깔 구멍: 구멍 옆에 같은 색·모양의 작은 물고기 표시
    if (h.gold && colored) { const sg = makeFishMesh(h.kind, true); sg.scale.setScalar(0.6); sg.position.copy(W(h.x + h.r + 0.07, h.y + h.r * 0.3, 0)); g.add(sg); }
    if (h.move) movers.push({ o: h, meshes: [d, l], hs: [0.005, 0.01] });
  }
  // 바닥 칸: 얼음 = 아주 밝은 판 + 반짝 금, 해초 = 짙은 판 + 작은 풀 다발, 자석 = 짙은 테 + 가운데 말굽(켜지면 고리가 퍼짐)
  for (const t of L.tiles || []) {
    const tw = CW - FISH.WT - 0.01, th = CH - FISH.WT - 0.01;
    const base = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.004, th), gray(t.kind === 'ice' ? 0.99 : t.kind === 'weed' ? 0.34 : 0.6)); base.position.copy(W(t.x, t.y, 0.002)); g.add(base);
    if (t.kind === 'ice') for (let k = 0; k < 4; k++) { const ln = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.002, 0.008), gray(0.8)); ln.position.copy(W(t.x + (k % 2 ? 0.08 : -0.1), t.y + (k < 2 ? 0.07 : -0.06), 0.005)); ln.rotation.y = 0.6 + k; g.add(ln); }
    if (t.kind === 'weed') for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.045, 4), gray(0.22)); c.position.copy(W(t.x + ((k % 3) - 1) * 0.12 + 0.02 * Math.sin(k * 7), t.y + (Math.floor(k / 3) - 1) * 0.1, 0.025)); g.add(c); }
    if (t.kind === 'mag') {
      const hs = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 16, Math.PI * 1.3), gray(0.15)); hs.rotation.x = -Math.PI / 2; hs.rotation.z = Math.PI * 0.85; hs.position.copy(W(t.x, t.y, 0.02)); g.add(hs);
      const ringM = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32), new THREE.MeshBasicMaterial({ color: '#202020', transparent: true, depthWrite: false })); ringM.rotation.x = -Math.PI / 2; ringM.position.copy(W(t.x, t.y, 0.01)); ringM.visible = false; g.add(ringM);
      g.userData.magnets = (g.userData.magnets || []).concat([{ t, ring: ringM, hs }]);
    }
  }
  // 비탈 칸: 한쪽이 높은 쐐기(낮은 쪽 = 물고기가 쏠리는 쪽) + 화살표 셋
  if (L.ramp) {
    const [cx, cy] = cellCenter(...L.ramp.cell), [dx, dy] = L.ramp.dir;
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1, 0); sh.lineTo(0, 1); sh.lineTo(0, 0);
    const len = dx ? CW - FISH.WT : CH - FISH.WT, wid = dx ? CH - FISH.WT : CW - FISH.WT;
    const geo = new THREE.ExtrudeGeometry(sh, { depth: wid, bevelEnabled: false }); geo.translate(0, 0, -wid / 2); geo.scale(len, 0.03, 1); geo.translate(-len / 2, 0, 0);
    const m = new THREE.Mesh(geo, gray(0.76)); m.position.copy(W(cx, cy, 0)); m.rotation.y = Math.atan2(dy, dx); g.add(m);
    for (let k = -1; k <= 1; k++) {   // 화살표: 쏠리는 쪽을 가리킴
      const a = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 3), gray(0.35)); a.rotation.z = -Math.PI / 2;
      const ar = new THREE.Group(); ar.add(a); ar.position.copy(W(cx + dx * k * 0.1, cy + dy * k * 0.1, 0.035)); ar.rotation.y = Math.atan2(dy, dx); g.add(ar);
    }
  }
  return g;
}
/** 쟁반 안(꾸민 장면): 둥근 칸막이, 도톰한 구멍 테, 얼음·해초·자석 칸, 비탈 */
function makeInsideLook(L, team) {
  const g = new THREE.Group(), movers = g.userData.movers = [], T = TINT[team], at = (m, x, y, h) => { m.position.copy(W(x, y, h)); g.add(m); return m; }, colored = (L.nK || 1) > 1;
  for (const w of L.walls) { if (w.rim) continue; const m = at(LK.box(w.hx * 2 + 0.022, w.slide ? 0.145 : 0.125, w.hy * 2 + 0.022, w.slide ? T.dark : T.mid, 0.02), w.x, w.y, 0.055); if (w.slide) movers.push({ o: w, meshes: [m], h: 0.055 }); }
  for (const h of L.holes) {
    if (h.move) { const len = h.move.amp * 2 + h.r * 2, a = h.move.ax === 'x'; at(LK.box(a ? len : h.r * 1.4, 0.006, a ? h.r * 1.4 : len, '#d9c8ac', 0.003), a ? h.move.c : h.x, a ? h.y : h.move.c, 0.0); }
    const d = at(new THREE.Mesh(new THREE.CircleGeometry(h.r, 28), new THREE.MeshBasicMaterial({ color: '#3a3154', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })), h.x, h.y, 0.006); d.rotation.x = -Math.PI / 2; d.renderOrder = 1;
    const l = at(LK.mesh(new THREE.TorusGeometry(h.r + (h.gold ? 0.014 : 0.006), h.gold ? 0.021 : 0.013, 10, 32), h.gold ? (colored ? KIND_COL[h.kind] : '#fff6e6') : h.move ? '#6b5f8c' : '#8b80a8'), h.x, h.y, 0.012); l.rotation.x = -Math.PI / 2; if (h.move) movers.push({ o: h, meshes: [d, l], hs: [0.006, 0.012] });
    if (h.gold && colored) { const f = LK.fish(h.kind, true); f.scale.setScalar(0.6); at(f, h.x + h.r + 0.07, h.y + h.r * 0.3, 0); }
  }
  for (const t of L.tiles || []) {
    const w = CW - FISH.WT - 0.02, h = CH - FISH.WT - 0.02; at(LK.box(w, 0.012, h, { ice: '#cfeefa', weed: '#9fc08a', mag: '#d9d3ea' }[t.kind], 0.006), t.x, t.y, 0.0);
    if (t.kind === 'ice') for (let k = 0; k < 4; k++) { const s = at(LK.box(0.11 - (k % 2) * 0.04, 0.008, 0.016, '#ffffff', 0.004), t.x + (k % 2 ? 0.08 : -0.1), t.y + (k < 2 ? 0.07 : -0.06), 0.006); s.rotation.y = 0.6; }
    if (t.kind === 'weed') for (let k = 0; k < 7; k++) { const u = LK.tuft(k); u.scale.setScalar(0.42); u.rotation.y = k * 2; at(u, t.x + ((k % 3) - 1) * 0.115 + 0.02 * Math.sin(k * 7), t.y + (Math.floor(k / 3) - 0.8) * 0.09, 0.004); }
    if (t.kind === 'mag') {
      const hs = new THREE.Group(); at(hs, t.x, t.y, 0.03); const arc = LK.mesh(new THREE.TorusGeometry(0.062, 0.024, 10, 24, Math.PI), '#ef6f66'); arc.rotation.x = -Math.PI / 2; hs.add(arc); for (const q of [-1, 1]) { const a = LK.box(0.048, 0.048, 0.05, '#ef6f66', 0.02), b = LK.box(0.048, 0.048, 0.034, '#fff6e6', 0.016); a.position.set(q * 0.062, 0, 0.018); b.position.set(q * 0.062, 0, 0.056); hs.add(a, b); }
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({ color: '#ef6f66', transparent: true, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.visible = false; at(ring, t.x, t.y, 0.014); g.userData.magnets = (g.userData.magnets || []).concat([{ t, ring, hs }]);
    }
  }
  if (L.ramp) { const [cx, cy] = cellCenter(...L.ramp.cell), [dx, dy] = L.ramp.dir, len = (dx ? CW : CH) - FISH.WT, wid = (dx ? CH : CW) - FISH.WT, R0 = new THREE.Group(); at(R0, cx, cy, 0); R0.rotation.y = Math.atan2(dy, dx); const m = LK.box(len, 0.03, wid, T.light, 0.012); m.rotation.z = -0.075; m.position.y = 0.004; R0.add(m); for (let k = -1; k <= 1; k++) for (const q of [-1, 1]) { const a = LK.box(0.055, 0.010, 0.018, T.dark, 0.005); a.position.set(k * 0.095, 0.026 - k * 0.007, q * 0.018); a.rotation.set(0, q * 0.8, -0.075); R0.add(a); } }
  return g;
}
function makeGear(team = 0) {
  if (LK) { const g = new THREE.Group(), m = LK.prop('Gear' + (team ? 'Red' : 'Blue')); m.scale.set(FISH.GEAR_L / 0.195, 1, FISH.GEAR_L / 0.195); g.add(m); return g; }
  const g = new THREE.Group(), m = gray(0.5);
  for (let k = 0; k < 4; k++) { const arm = new THREE.Mesh(new THREE.BoxGeometry(FISH.GEAR_L, 0.07, FISH.GEAR_T * 2), m); arm.position.x = FISH.GEAR_L / 2; const p = new THREE.Group(); p.add(arm); p.rotation.y = (k * Math.PI) / 2; g.add(p); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10), gray(0.35)); hub.position.y = 0.0; g.add(hub);
  g.position.y = 0.035;
  return g;
}

/** 기계 하나: 기둥 + 관절 + 쟁반(돌리는 묶음) + 깔때기 + 바구니 */
function makeMachine(team) {
  const holder = new THREE.Group();
  holder.position.copy(W(TRAY_X[team], 0, 0));
  if (LK) {
    const C = team ? 'Red' : 'Blue', add = (to, n, x = 0, y = 0, h = 0, s = 1) => { const m = LK.prop(n + (n === 'Basket' ? '' : C)); m.position.copy(W(x, y, h)); m.scale.setScalar(s); to.add(m); return m; }, side = team === 0 ? -1 : 1, tray = new THREE.Group(), funnel = new THREE.Group(), basket = new THREE.Group();
    add(holder, 'Stand'); tray.position.y = TRAY_H; holder.add(tray); add(tray, 'Tray'); const cage = add(tray, 'Frame');
    // 꼭대기 레일(앞뒤로 구름) → 수레(좌우로 구름) → 줄에 매달린 깔때기. crane.x·y = 지금 자리, tx·ty = 갈 자리
    const rail = add(tray, 'Rail', 0, 0, FRAME_Z), noShade = [cage, rail], cart = add(rail, 'Cart'); funnel.position.y = -0.015; cart.add(funnel); add(funnel, 'Funnel'); for (let i = 0; i < 4; i++) { const f = LK.fish(i % 3, true); f.position.set(0.09 * Math.cos(i * 1.9), -0.345 + 0.02 * (i % 2), 0.09 * Math.sin(i * 1.9)); f.rotation.set(0.3, i * 2.1, 0.5 - i * 0.3); funnel.add(f); }
    for (const q of noShade) q.castShadow = false;      // 틀 그림자가 쟁반 위에서 칸막이처럼 보이지 않게
    const pipe = add(holder, 'Pipe'); if (side < 0) { pipe.geometry = LK.mirror(pipe.geometry); }
    basket.position.copy(W(side * 0.53, -1.03, 0)); basket.scale.setScalar(1.12); add(basket, 'Basket'); holder.add(basket);
    const path = new THREE.CatmullRomCurve3([W(side * 0.27, -0.10, 0.60), W(side * 0.28, -0.20, 0.47), W(side * 0.32, -0.40, 0.41), W(side * 0.40, -0.66, 0.385), W(side * 0.46, -0.84, 0.33), W(side * 0.52, -1.00, 0.20)]);
    return { holder, tray, funnel, basket, side, path, rail, cart, crane: { x: 0, y: 0.45, tx: 0, ty: 0.45, vx: 0, vy: 0, sx: 0, sy: 0, wx: 0, wy: 0 } };
  }
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, TRAY_H - 0.05, 10), gray(0.42)); post.position.y = (TRAY_H - 0.05) / 2; holder.add(post);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.06, 14), gray(0.4)); foot.position.y = 0.03; holder.add(foot);
  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), gray(0.55)); joint.position.y = TRAY_H - 0.04; holder.add(joint);
  const tray = new THREE.Group(); tray.position.y = TRAY_H; holder.add(tray);
  const base = new THREE.Mesh(new THREE.BoxGeometry(FISH.TW + 0.08, 0.04, FISH.TH + 0.08), gray(0.84)); base.position.y = -0.02; tray.add(base);
  // 철망 덮개: 안이 잘 보이게 테두리 기둥과 윗테만
  const capM = gray(0.38), cy = 0.22;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, cy, 6), capM); p.position.copy(W(sx * FISH.TW / 2, sy * FISH.TH / 2, cy / 2)); tray.add(p); }
  for (const [x, y, lx, ly] of [[0, FISH.TH / 2, FISH.TW, 0], [FISH.TW / 2, 0, 0, FISH.TH], [-FISH.TW / 2, 0, 0, FISH.TH]]) {   // 앞 윗테는 안을 가려서 뺌
    const b = new THREE.Mesh(new THREE.BoxGeometry(lx + 0.02, 0.02, ly + 0.02), capM); b.position.copy(W(x, y, cy)); tray.add(b);
  }
  // 깔때기(떨어지는 칸 위로 옮겨 다님): 거꾸로 선 원뿔 + 관
  const funnel = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.05, 0.16, 16, 1, true), gray(0.6)); cone.material.side = THREE.DoubleSide; cone.position.y = 0.11; funnel.add(cone);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 10, 1, true), gray(0.55)); pipe.position.y = -0.07; funnel.add(pipe);
  funnel.position.y = cy + 0.15; tray.add(funnel);
  // 바구니(기계 앞 바깥쪽 땅 위): 원통 + 쌓이는 물고기
  const side = team === 0 ? -1 : 1;
  const basket = new THREE.Group(); basket.position.copy(W(side * (FISH.TW / 2 - 0.25), -FISH.TH / 2 - 0.55, 0));
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.18, 16, 1, true), gray(0.5)); bk.material.side = THREE.DoubleSide; bk.position.y = 0.09; basket.add(bk);
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16), gray(0.45)); bb.position.y = 0.01; basket.add(bb);
  holder.add(basket);
  // 물고기 길: 쟁반 밑 기둥 옆(쟁반을 크게 기울여도 닿지 않는 곳)에서 시작해 앞으로 나와 구불구불 바구니 위까지 이어진 관(기계 안 좌표) + 받침대
  // 폭풍까지 더해 가장 크게 기울어도(7° × 1.8) 쟁반 바닥과 5cm 떨어짐
  const ox = side * FISH.TW / 2, fy = -FISH.TH / 2;
  const path = new THREE.CatmullRomCurve3([
    W(side * 0.17, -0.12, TRAY_H - 0.18), W(side * 0.4, -0.4, 0.6), W(side * 0.8, fy - 0.15, 0.5),
    W(side * 0.45, fy - 0.32, 0.38), W(ox - side * 0.25, fy - 0.5, 0.26),
  ]);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 64, 0.028, 8, false), gray(0.58)); holder.add(tube);
  for (const u of [0.25, 0.5, 0.75]) { const q = path.getPointAt(u), leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, q.y, 5), gray(0.45)); leg.position.set(q.x, q.y / 2, q.z); holder.add(leg); }
  shadowAll(holder);
  return { holder, tray, funnel, basket, side, path };
}

/** 물고기: kind 0 동그란·1 긴·2 넓적한(colored면 색, 아니면 흰 동그란 물고기). 굴러가기 무늬는 children[0](몸통) */
function makeFishMesh(kind = 0, colored = false) {
  if (LK) return LK.fish(kind, colored);
  const g = new THREE.Group();
  const col = colored ? new THREE.MeshStandardMaterial({ color: KIND_COL[kind], roughness: 1, flatShading: true }) : gray(0.92);
  const tcol = colored ? new THREE.MeshStandardMaterial({ color: new THREE.Color(KIND_COL[kind]).multiplyScalar(0.75), roughness: 1, flatShading: true }) : gray(0.8);
  const k = colored ? kind : 0, R0 = FISH.R;
  const body = new THREE.Mesh(k === 2 ? new THREE.OctahedronGeometry(R0 * 1.1, 0) : new THREE.SphereGeometry(R0, 16, 12), col);
  if (k === 1) body.scale.set(1.75, 0.6, 0.62); else if (k === 2) body.scale.set(1.05, 0.45, 1.25); else body.scale.set(1, 0.8, 1);
  body.position.y = R0 * (k === 2 ? 0.5 : k === 1 ? 0.6 : 0.8); g.add(body);
  const tx = k === 1 ? -R0 * 1.75 - 0.012 : -R0 - 0.015;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.05, 4), tcol); tail.rotation.z = Math.PI / 2; tail.position.set(tx, body.position.y, 0); g.add(tail);
  shadowAll(g);
  return g;
}

/** 회색 고양이(숨바꼭질과 같은 캡슐 + 귀) */
function makeCat(color) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const m = color ? new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }) : gray(0.78);
  const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.18, 4, 10), m); cap.position.y = 0.19; body.add(cap);
  for (const z of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 4), m); e.position.set(0, 0.4, z * 0.05); body.add(e); }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.03), gray(0.4)); nose.position.set(0.1, 0.26, 0); body.add(nose);
  shadowAll(g);
  return { g, body };
}

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, teams([[a,b],[c,d]]), human(내 고양이, null이면 관전), seed
 * @returns {Promise<{winnerTeam, score, win, lose, mvp, goals, stat, unit}>}
 */
// team = 여러 명이 휴대폰으로 할 때(board-mini.js 가 줌). 시연 → 역할을 정하면 again 으로 한 번 더 불러 진짜 판
export async function runFishGame(o) {
  const flow = createFlow('fish', !o.team);
  const { host, pad, teams, human = null, seed = Date.now() & 0xffffff, quick = false, team = null, again = false, roles } = o, DEMO = team?.demo && !again, LOOK = team?.look, K = teams.flat();
  const NAMES = LOOK ? Object.fromEntries(K.map((k) => [k, LOOK[k].name])) : NAMES0, COLOR = LOOK ? Object.fromEntries(K.map((k) => [k, LOOK[k].color])) : COLOR0;
  const M = createFish(teams, { seed, dur: quick ? 30 : FISH.DUR, roles });
  const kinds = M.S.players.map((p) => p.kind);
  const P = Object.fromEntries(M.S.players.map((p) => [p.kind, p]));
  const me = human ? P[human] : null, mate = me ? M.S.players.find((q) => q.team === me.team && q !== me) : null;
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#777;z-index:5';
  host.appendChild(wrap);
  const renderer = new THREE.WebGLRenderer({ antialias: true }); thrift(renderer);
  const pace = createPace(() => fit());
  const fit = () => { renderer.setPixelRatio(dots(wrap.clientHeight) * pace.k * (wrap.classList.contains('win') ? 1.6 : 1)); renderer.setSize(wrap.clientWidth, wrap.clientHeight); };
  fit();
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  wrap.appendChild(renderer.domElement);
  const hud = document.createElement('div'); hud.className = 'cave-hud'; wrap.appendChild(hud);
  const mh = team ? createMiniHud(wrap, team, kinds, { names: false, demo: DEMO, zoom: 1.5 }) : null; if (mh) { hud.className = 'tg'; }
  const scene = new THREE.Scene(); juiceLook(scene, { dust: '#fff2dc' }); const out = (tray, x, y, h) => tray.localToWorld(W(x, y, h));
  scene.background = new THREE.Color(0.62, 0.62, 0.62);
  // 갑판: 바닥·기계·레버·고양이를 한 묶음으로 → 폭풍 때 통째로 기울어짐(빛·카메라는 그대로)
  const deck = new THREE.Group(); scene.add(deck);
  LK = await buildFishScene(scene, deck); let { rig, fabrics } = o;
  if (!rig) { const [{ createFabrics }, { loadDollRig }] = await Promise.all([import('./from-quilt/fabric.js'), import('./felt-doll.js')]); fabrics = createFabrics(); rig = await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true }); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), gray(0.7)); floor.rotation.x = -Math.PI / 2; void floor;
  const machines = [0, 1].map((t) => { const o = makeMachine(t); deck.add(o.holder); return o; });
  const insides = [null, null], gears = [null, null], fishes = [0, 1].map((t) => { const f = makeFishMesh(); machines[t].tray.add(f); f.visible = false; return f; }), fishLook = ['0n', '0n'];
  const basketFish = [[], []], rollers = [];
  let builtL = [null, null];
  function rebuild(t) {
    const tr = M.S.trays[t], mc = machines[t];
    if (insides[t]) mc.tray.remove(insides[t]);
    insides[t] = makeInside(tr.L, t); shadowAll(insides[t]); mc.tray.add(insides[t]);
    if (gears[t]) { mc.tray.remove(gears[t]); gears[t] = null; }
    if (tr.gear) { gears[t] = makeGear(t); shadowAll(gears[t]); mc.tray.add(gears[t]); }
    const [dx, dy] = cellCenter(...tr.L.drop); void dx; void dy;
    builtL[t] = tr.L;
  }
  rebuild(0); rebuild(1);
  const cam = new THREE.PerspectiveCamera(FOV, 1, 1, 60);
  const dir = V(0, -Math.sin(PITCH), -Math.cos(PITCH));
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h;
    const Hh = Math.max(4.5, 7.2 / asp), n = performance.now();   // 좌대·뒤쪽 생선가게·둘레 바다가 다 들어오게(가운데 깊이에서 보이는 세로 m)
    const tgt = V(Math.sin(n / 23) * shake * 0.03, 0.68 + Math.sin(n / 17) * shake * 0.03, -0.24);
    cam.aspect = asp; cam.position.copy(tgt).addScaledVector(dir, -Hh / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))); cam.lookAt(tgt); cam.updateProjectionMatrix(); LK.fit(w * renderer.getPixelRatio(), h * renderer.getPixelRatio(), dir);
  }
  // ---------- 고양이 + 레버: 좌우 담당은 기계 바깥 옆, 앞뒤 담당은 기계 앞 ----------
  // 레버 자리: 좌우 레버는 기계 바깥 옆, 앞뒤 레버는 기계 앞. 30초 레버 바꾸기 때 고양이가 서로 자리를 바꿈
  const spotOf = (team, axis) => { const side = team === 0 ? -1 : 1; return axis === 'x' ? { x: TRAY_X[team] + side * (FISH.TW / 2 + 0.44), y: -0.66, face: side < 0 ? 0 : Math.PI } : { x: TRAY_X[team] - side * 0.42, y: -FISH.TH / 2 - 0.40, face: Math.PI / 2 }; };
  const levers = [0, 1].map((team) => Object.fromEntries(['x', 'y'].map((axis) => {
    const spot = spotOf(team, axis), side = team === 0 ? -1 : 1;
    // 레버: 쟁반 모서리의 이음쇠에 바로 달린 쇠막대 + 고양이가 잡는 공 손잡이(쟁반과 함께 움직임)
    const T = team ? 'Red' : 'Blue', hinge = LK.prop('Hinge' + T), tip = new THREE.Object3D(); if (axis === 'x') { hinge.position.copy(W(side * (FISH.TW / 2 + 0.115), spot.y, 0)); hinge.rotation.y = side * Math.PI / 2; } else hinge.position.copy(W(spot.x - TRAY_X[team], -FISH.TH / 2 - 0.115, -0.03)); tip.position.set(0, 0, 0.044); hinge.add(tip); machines[team].tray.add(hinge);
    const rod = LK.mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 1, 12), '#a9aec4'), knob2 = LK.prop('Knob' + T); deck.add(rod, knob2);
    for (const [r, h, c] of [[0.215, 0.018, TINT[team].mid], [0.180, 0.024, TINT[team].light]]) { const pad1 = LK.mesh(new THREE.CylinderGeometry(r, r + 0.006, h, 40), c); pad1.position.copy(W(spot.x, spot.y, h / 2)); deck.add(pad1); }
    return [axis, { rod, knob: knob2, tip, spot, axis }];
  })));
  const cats = {};
  for (const k of kinds) {
    const p = P[k], c = makeCat(LOOK?.[k].color);
    c.body.clear(); c.cat = miniCat(rig, fabrics, LOOK ? LOOK[k].kind : k); c.body.add(c.cat.root); deck.add(c.g);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.09, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; deck.add(mark); }
    const sp = spotOf(p.team, p.axis);
    cats[k] = { ...c, mark, pos: { x: sp.x, y: sp.y }, face: sp.face };
  }
  // ---------- 효과 ----------
  const fx = [];
  function burst(parent, pos, color, n = 8, size = 0.02, spread = 0.35) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), mat); parent.add(m);
      const a = (i / n) * Math.PI * 2 + Math.random(), v = spread * (0.6 + Math.random() * 0.6), vy = 0.6 + Math.random() * 0.7;
      fx.push({ mesh: m, parent, t0: M.S.t, dur: 0.7, update: (q, tt) => { m.position.set(pos.x + Math.cos(a) * v * tt, pos.y + vy * tt - 2.2 * tt * tt, pos.z + Math.sin(a) * v * tt); m.scale.setScalar(1 - q); } });
    }
  }
  function ringFx(parent, pos, r0, r1, color, dur = 0.5) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(pos); parent.add(m);
    fx.push({ mesh: m, parent, t0: M.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 1 - q; } });
  }
  function steam(t) {   // 고장: 기둥에서 김(흰 공)이 피어오름
    const mc = machines[t];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#f4f4f4', transparent: true, depthWrite: false })); mc.holder.add(m);
      const a = Math.random() * Math.PI * 2, d = i * 0.12;
      fx.push({ mesh: m, parent: mc.holder, t0: M.S.t, dur: 1.4 + d, update: (q, tt) => { const u = Math.max(0, tt - d); m.visible = tt > d; m.position.set(Math.cos(a) * u * 0.4, 0.6 + u * 0.9, Math.sin(a) * u * 0.4); m.scale.setScalar(0.6 + u * 1.6); m.material.opacity = 0.9 * (1 - q); } });
    }
  }
  const toasts = [], marks = [];      // marks = 넣었거나(+) 잃은 물고기 그림
  const toast = (team, text, color = '#fff') => toasts.push({ team, text, color, at: performance.now() });
  let shakeT = -9; const pressFx = {};
  // ---------- 조작 (미로 쟁반과 같음) ----------
  const input = { bar: 0, press: false, tilt: null, beta0: null };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (down && (k === 'k' || k === ' ' || k === 'enter' || k === 'j')) { input.press = true; e.preventDefault(); }
    if (down) keys.add(k); else keys.delete(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => { if (!e.repeat) onKey(e, true); }, ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const padOld = pad?.innerHTML;
  let vert = me?.axis === 'y', bar = null, knob = null, gMe = null, gMt = null, barId = null;
  const barMove = (e) => {
    const r = bar.getBoundingClientRect();
    input.bar = vert ? -(((e.clientY - r.top) / r.height) * 2 - 1) : ((e.clientX - r.left) / r.width) * 2 - 1;
    input.bar = Math.max(-1, Math.min(1, input.bar));
  };
  /** 휴대폰 화면(레버 바꾸기 때 다시 그림) */
  function buildPad(swapped = false) {
    if (team && !human) return;
    if (!human) { pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 둘씩 짝지어 레버를 움직여요</p>`; return; }
    vert = me.axis === 'y';
    input.bar = 0; input.beta0 = null; barId = null;
    const tc = FISH_TEAM[me.team], tiltOn = input.tilt !== null;
    pad.innerHTML = `<div class="maze-pad">
      <div class="mrole" style="border-color:${swapped ? '#ffe27a' : tc.color}"><b>${vert ? '↑↓' : '←→'}</b><span>${swapped ? '🔁 레버 바뀜! ' : ''}너는 <b>${vert ? '앞뒤' : '좌우'}</b> 레버<br><small>${NAMES[mate.kind]}(컴퓨터)가 ${vert ? '좌우' : '앞뒤'} 레버</small></span></div>
      <div class="mbar ${vert ? 'v' : 'h'}"><div class="mknob"></div></div>
      <div class="mside">
        <div class="mgauge"><span>나</span><div><i class="me"></i></div><span>${NAMES[mate.kind]}</span><div><i class="mt"></i></div></div>
        <button class="cpush mpress" style="background:${COLOR[human]}">냥!<small style="color:#fff">같이 누르면 톡!</small></button>
        <button class="sub mtilt${tiltOn ? ' on' : ''}">${tiltOn ? '📱 기울기 켜짐 (끄기)' : '📱 기울기로 하기'}</button>
      </div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} · <b style="color:${tc.color}">${tc.name}</b> · 흰 테 구멍 = 바구니, 검은 구멍 = 바다 · 키보드: ${vert ? '↑↓' : '←→'}, K = 냥!</p></div>`;
    bar = pad.querySelector('.mbar'); knob = pad.querySelector('.mknob');
    gMe = pad.querySelector('.mgauge .me'); gMt = pad.querySelector('.mgauge .mt');
    bar.addEventListener('pointerdown', (e) => { barId = e.pointerId; try { bar.setPointerCapture(e.pointerId); } catch {} barMove(e); e.preventDefault(); });
    bar.addEventListener('pointermove', (e) => { if (e.pointerId === barId) barMove(e); });
    const end = (e) => { if (e.pointerId === barId) { barId = null; input.bar = 0; } };
    bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
    pad.querySelector('.mpress').addEventListener('pointerdown', (e) => { input.press = true; e.preventDefault(); });
    const tb = pad.querySelector('.mtilt');
    tb.addEventListener('click', async () => {
      if (input.tilt !== null) { input.tilt = null; input.beta0 = null; tb.textContent = '📱 기울기로 하기'; tb.classList.remove('on'); return; }
      try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') throw 0; } } catch { tb.textContent = '기울기를 못 켰어요'; return; }
      input.tilt = 0; tb.textContent = '📱 기울기 켜짐 (끄기)'; tb.classList.add('on');
    });
  }
  buildPad();
  const onOrient = (ev) => {
    if (input.tilt === null || ev.beta == null) return;
    if (vert) { if (input.beta0 === null) input.beta0 = ev.beta; input.tilt = Math.max(-1, Math.min(1, -(ev.beta - input.beta0) / 22)); }
    else input.tilt = Math.max(-1, Math.min(1, (ev.gamma || 0) / 25));
  };
  addEventListener('deviceorientation', onOrient);
  const myAxis = () => {
    let v = input.tilt !== null ? input.tilt : input.bar;
    if (!vert) { if (keys.has('arrowleft') || keys.has('a')) v = -1; if (keys.has('arrowright') || keys.has('d')) v = 1; }
    else { if (keys.has('arrowdown') || keys.has('s')) v = -1; if (keys.has('arrowup') || keys.has('w')) v = 1; }
    return v;
  };
  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  let swapAt = -1e9, stormAt = -1e9, phase = DEMO ? 'demo' : 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0, hopFlash = [-9, -9], shuffleAt = [-9, -9];
  // 지금 물고기(색깔 구멍 단계에서만): 색 점 + 이름
  const fishTag = (ti) => { const tr = M.S.trays[ti], b = tr.fish; return b && tr.L.nK > 1 ? ` · <i style="background:${KIND_COL[b.kind]}"></i>${KIND_NAME[b.kind]}` : ''; };
  let opened = false; const speed = team?.speed || 1;
  /** 여러 명이 할 때 TV 글: 기계 위에 팀, 넣은 물고기, 단계 */
  const teamHTML = () => phase === 'demo' || phase === 'end' ? '' : [0, 1].map((ti) => { const v = W(TRAY_X[ti], FISH.TH / 2 + 0.45, TRAY_H).project(cam), tr = M.S.trays[ti]; return `<div class="tteam" style="--c:${FISH_TINT[ti]};left:${((v.x * 0.5 + 0.5) * 100).toFixed(1)}%"><span class="ks">${icon('fish')}${mix(tr.score)}</span></div>`; }).join('') + marks.filter((q) => performance.now() - q.at < 1000).map((q) => { const v = W(TRAY_X[q.team], 0.3, TRAY_H + 0.5).project(cam); return `<div class="plus${q.bad ? ' bad' : ''}" style="--c:${FISH_TINT[q.team]};left:${((v.x * 0.5 + 0.5) * 100).toFixed(1)}%;top:${((0.5 - v.y * 0.5) * 100).toFixed(1)}%">${icon('fish')}</div>`; }).join('');
  const toastHTML = () => { const nowMs = performance.now(); return toasts.filter((q) => nowMs - q.at < 1100).slice(-4).map((q) => { const v = W(TRAY_X[q.team], 0.3, TRAY_H + 0.5).project(cam); return `<div class="mtoast" style="left:${(v.x * 0.5 + 0.5) * 100}%;top:${(0.5 - v.y * 0.5) * 100 - ((nowMs - q.at) / 1100) * 6}%;color:${q.color}">${q.text}</div>`; }).join(''); };
  /** 휴대폰 조작: 지금 맡은 레버(고장 뒤에는 서로 바뀜)와 톡 버튼. 짝이 막 눌렀으면 눌러야 할 때로 보임 */
  const padOf = (k) => { const p = P[k], q = M.S.players.find((r) => r.team === p.team && r !== p), hot = q.press > 0 && M.S.t - q.press < FISH.HOP_WIN; team.button(k, [{ mode: hot ? 'hopnow' : 'hop', hot, left: Math.max(0, M.S.trays[p.team].hopCd + FISH.HOP_CD - M.S.t), of: FISH.HOP_CD }], { ctl: p.axis === 'x' ? 'barh' : 'barv', role: p.axis === 'x' ? '좌우' : '앞뒤' }); };
  const hudHTML = () => {
    const t = M.S.t, left = Math.max(0, M.S.dur - t), nowMs = performance.now();
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((nowMs - t0) / 800))}</div>`
      : phase === 'go' && t < 0.8 ? `<div class="cbig">레버를 잡아!</div>`
      : t >= FISH.BREAK_AT && t < FISH.BREAK_AT + FISH.BREAK_T ? `<div class="cbig" style="font-size:26px">푸슉! 기계가 덜덜…</div>`
      : nowMs - swapAt < 1600 ? `<div class="cbig" style="font-size:28px">🔁 레버 바꿔!</div>`
      : stormTilt(M.S)[0] || stormTilt(M.S)[1] ? `<div class="cbig" style="font-size:26px">🌊 폭풍! 갑판이 <span style="display:inline-block;transform:rotate(${(-Math.atan2(stormTilt(M.S)[1], stormTilt(M.S)[0]) * 180) / Math.PI}deg)">➜</span> 기울어요</div>` : '';
    const sc = [0, 1].map((ti) => `<span class="mprog" style="border-color:${FISH_TEAM[ti].color};width:auto;padding:0 6px;height:auto">🐟 ${M.S.trays[ti].score} · ${M.S.trays[ti].stage + 1}단계${fishTag(ti)}</span>`).join('');
    const list = [0, 1].map((ti) => `<span style="border-color:${FISH_TEAM[ti].color}">${teams[ti].map((k) => `<i style="background:${COLOR[k]}"></i>${NAMES[k]}${k === human ? '(나)' : ''} <b>${P[k].axis === 'x' ? '←→' : '↑↓'}</b>`).join(' ')}</span>`).join('');
    let end = '';
    if (phase === 'end') {
      const r = M.result();
      end = `<div class="cend"><div style="color:${FISH_TEAM[r.winnerTeam].color}">${FISH_TEAM[r.winnerTeam].name} 승리! 🐟 ${r.score[0]} : ${r.score[1]}</div>${[...r.win.map((k) => [k, 1]), ...r.lose.map((k) => [k, 0])].map(([k, w]) => `<div><i style="background:${COLOR[k]}"></i>${NAMES[k]} ${w ? '승' : '패'} · ${AXIS[r.axis[k]]} · 정확도 ${r.goals[k]}%${k === r.mvp ? ' ⭐MVP' : ''}</div>`).join('')}</div>`;
    }
    const tl = toastHTML();
    return `<div class="ctop"><b>물고기 선별 기계</b><span class="mbars">${sc}</span><span class="ctime">${left.toFixed(0)}초</span></div><div class="ccats hteams">${list}</div>${tl}${big}${end}`;
  };
  /** 진동과 TV 가운데 글 */
  function onTeam(e) {
    const T = e.team != null ? teams[e.team] : K, z = { hop: 40, fall: [60, 40, 60], catch: [30, 30, 30], wrong: [60, 40, 60], swap: 200, storm: 200, gust: 60 }[e.type]; if (z) T.forEach((k) => team.buzz(k, z));
    if (e.type === 'steam') mh.flash('wrench'); if (e.type === 'swap') mh.flash('swap'); if (e.type === 'storm') mh.flash('wave');
    if (e.type === 'catch' || e.type === 'wrong') marks.push({ team: e.team, bad: e.type === 'wrong', at: performance.now() });
  }
  // 시연 장면
  const onTray = (ti, x, y, h = 0.04) => () => { const v = W(x, y, h); machines[ti].tray.localToWorld(v); return frac(v.project(cam)); }, fishOf = (ti) => { const tr = M.S.trays[ti], b = tr.fish; return b && tr.fallT < 0 && tr.dropAt < 0 && M.S.t >= b.landAt ? b : null; };
  /** 물고기를 그 구멍 바로 옆에 놓음(한 번) */
  let put = false, pressAt = 9; const beside = (ti, gold) => { const b = fishOf(ti); if (put || !b) return; const L = M.S.trays[ti].L, h = L.holes.find((q) => (gold ? q.gold && q.kind === b.kind : !q.gold)); if (!h) return; put = true; const d = Math.hypot(h.x, h.y) || 1; b.x = h.x - h.x / d * h.r * 0.95; b.y = h.y - h.y / d * h.r * 0.95; b.vx = h.x / d * 0.12; b.vy = h.y / d * 0.12; };
  const pull = (ti, gold) => (k, q) => { const p = P[k], b = fishOf(ti); if (p.team !== ti || !b || !put) return q; const h = M.S.trays[ti].L.holes.find((o) => (gold ? o.gold && o.kind === b.kind : !o.gold)); return { t: Math.max(-1, Math.min(1, (p.axis === 'x' ? h.x - b.x : h.y - b.y) * 12)), press: false }; };
  const SC = createScenes(team && !again ? team : null, [
    { s: '둘이 레버를 하나씩 맡아요', now: (t) => t > 2 && (() => frac(levers[0].x.knob.getWorldPosition(V(0, 0, 0)).project(cam))) },
    { s: '흰 테 구멍에 넣으면 1점', set: () => { put = false; }, now: () => beside(0, true), input: pull(0, true), see: (e) => e.type === 'catch' && e.team === 0 && onTray(0, e.x, e.y) },
    { s: '검은 구멍은 피해요', set: () => { put = false; }, now: () => beside(1, false), input: pull(1, false), see: (e) => e.type === 'fall' && e.team === 1 && onTray(1, e.x, e.y) },
    { s: '같이 톡을 누르면 튀어올라요', set: () => { pressAt = 0; }, now: (t) => { pressAt = t; }, input: (k, q) => (P[k].team === 1 && pressAt > 0.8 && fishOf(1) ? { t: 0, press: true } : { ...q, press: false }), see: (e) => e.type === 'hop' && e.team === 1 && fishOf(1) && onTray(1, fishOf(1).x, fishOf(1).y, 0.12), max: 7 },
  ]);
  return new Promise((resolve) => {
    function frame() {
      pace.tick(performance.now());
      const nowMs = performance.now(); const dt = Math.min(0.1, (nowMs - last) / 1000) * speed; last = nowMs;
      if (team?.stop) { cleanup(); return; }
      if (phase === 'count' && nowMs - t0 > 2400 / speed) phase = 'go';
      if (phase === 'demo') { const [n, all] = team.ready(); if (n >= all || ((!SC || SC.done) && nowMs - t0 > team.demo * 1000 / speed)) { (team.more ? team.more() : runFishGame({ ...o, seed: seed + 1, again: true, roles: team.begin() })).then(resolve); cleanup(); return; } }
      if (team && !DEMO && phase !== 'end') for (const k of kinds) if (LOOK[k].slot != null) { padOf(k); if (phase === 'count') team.read(k); }
      if (phase === 'go' || phase === 'demo') {
        acc += SC ? SC.tick(dt) : dt;
        while (acc >= 1 / 60) {
          if (SC?.hold) { acc = 0; break; }
          acc -= 1 / 60;
          const inputs = {};
          for (const k of kinds) { const r = phase === 'go' && team ? team.read(k) : null; inputs[k] = r ? { t: P[k].axis === 'x' ? r.x : r.y, press: r.act } : k === human ? { t: myAxis(), press: input.press } : fishBot(M, k, mem[k]); if (SC) inputs[k] = SC.input(k, inputs[k]); }
          input.press = false;
          M.step(1 / 60, inputs);
          for (const e of M.S.events) {
            miniSfx('fish', e, M.S); if (team && !DEMO) onTeam(e); SC?.on(e);
            const tray = e.team != null ? machines[e.team].tray : null;
            if (e.type === 'press') pressFx[e.who] = nowMs;
            if (e.type === 'hop') { for (const k of teams[e.team]) cats[k].cat.doll.dash?.({ dir: W(0, 0, 1), air: true, k: 0.5, wind: 0.02, lines: false, dust: false }); const b = M.S.trays[e.team].fish; if (b) ringFx(tray, W(b.x, b.y, 0.01), 0.04, 0.2, '#ffffff', 0.35); toast(e.team, '톡!'); hopFlash[e.team] = nowMs; }
            if (e.type === 'land') burst(tray, W(e.x, e.y, 0.02), '#dddddd', 4, 0.012, 0.15);
            { const n = { catch: 'joy', fall: 'sad', wrong: 'wow' }[e.type]; if (n) for (const k of teams[e.team]) cats[k].cat.doll.feel?.(n, 2.2); }
            if (e.type === 'fall') { fxOf(scene).pop(out(tray, e.x, e.y, 0.05), 10, 0.5, { c: ['#ffffff', '#a9dcf2'], s: 0.035 }); LK.bossSee(e.team, false); burst(tray, W(e.x, e.y, 0.02), '#333333', 8, 0.016, 0.2); toast(e.team, '퐁당… 바다로', '#9ab4ff'); if (me && e.team === me.team) shakeT = M.S.t; }
            if (e.type === 'catch') { LK.bossSee(e.team, true); { const f = fxOf(scene), o = out(tray, e.x, e.y, 0.08); f.impact(o, 0.5, 1); f.pop(o, 14, 0.7, { c: ['#ffe27a', '#ffffff', FISH_TINT[e.team]], s: 0.03, up: 2.6 }); }
              burst(tray, W(e.x, e.y, 0.05), '#ffffff', 14, 0.02, 0.4); toast(e.team, `바구니로! 🐟 ${e.n}`, '#ffe27a'); shakeT = M.S.t;
              // 구멍으로 쏙 → 쟁반 밑 관을 따라 굴러 바구니로
              const rf = makeFishMesh(e.kind, M.S.trays[e.team].L.nK > 1); rf.visible = false; scene.add(rf);
              rollers.push({ team: e.team, mesh: rf, t0: nowMs, kind: e.kind, colored: M.S.trays[e.team].L.nK > 1 });
            }
            if (e.type === 'shuffle') { toast(e.team, `덜컹, 철컥! ${e.stage}단계${STAGE_MSG[e.stage] || ''}`, '#ffffff'); shuffleAt[e.team] = nowMs; }
            if (e.type === 'wrong') {   // 다른 색 구멍: 감점, 바구니에서 한 마리 빠짐
              LK.bossSee(e.team, false);
              burst(tray, W(e.x, e.y, 0.03), KIND_COL[e.hole], 10, 0.018, 0.25); toast(e.team, e.lost ? '색이 달라! 🐟 -1' : '색이 달라!', '#ff9a8a');
              if (me && e.team === me.team) shakeT = M.S.t;
              const bf = e.lost && basketFish[e.team].pop(); if (bf) { machines[e.team].basket.remove(bf); burst(machines[e.team].basket, V(0, 0.2, 0), '#ff9a8a', 6, 0.015, 0.2); }
            }
            if (e.type === 'storm') { stormAt = nowMs; if (!team) { toast(0, '🌊 폭풍!', '#9ad8ff'); toast(1, '🌊 폭풍!', '#9ad8ff'); } }
            if (e.type === 'gust') shakeT = M.S.t;   // 방향이 바뀔 때 화면이 한 번 덜컹
            if (e.type === 'drop') ringFx(tray, W(e.x, e.y, 0.01), 0.03, 0.12, '#ffffff', 0.4);
            if (e.type === 'bump' && e.v > 0.9) { const b = M.S.trays[e.team].fish; if (b) fxOf(scene).impact(out(tray, b.x, b.y, 0.05), 0.2, 0.7); }
            if (e.type === 'bump') { const b = M.S.trays[e.team].fish; if (b) burst(tray, W(b.x, b.y, 0.04), '#ffffff', 3, 0.01, 0.12); }
            if (e.type === 'steam') { steam(0); steam(1); }
            if (e.type === 'swap') { if (!team) { toast(0, '🔁 레버 바꿔!', '#ffe27a'); toast(1, '🔁 레버 바꿔!', '#ffe27a'); } swapAt = nowMs; buildPad(true); }
          }
          M.S.events.length = 0;
          if (M.S.over) { if (DEMO) break; phase = 'end'; endAt = nowMs; break; }
        }
      }
      const breaking = M.S.t >= FISH.BREAK_AT && M.S.t < FISH.BREAK_AT + FISH.BREAK_T;
      { const [stx, sty] = stormTilt(M.S); const [sy, srx, srz] = LK.sway; deck.rotation.set(-sty * MAX_ANG + srx, 0, -stx * MAX_ANG + srz); deck.position.y = sy; LK.storm(-sty * MAX_ANG); }   // 폭풍: 갑판째 기울어짐(규칙의 기울기와 같은 양)
      for (const tr of M.S.trays) {
        const t = tr.team, mc = machines[t]; let f = fishes[t];
        if (builtL[t] !== tr.L) rebuild(t);
        const jit = breaking ? 0.012 : 0;
        mc.tray.rotation.set(-tr.ty * MAX_ANG + (Math.random() - 0.5) * jit, 0, -tr.tx * MAX_ANG + (Math.random() - 0.5) * jit);   // 폭풍 기울기는 갑판(deck)이 맡음
        const sq = (nowMs - shuffleAt[t]) / 300; mc.tray.position.y = TRAY_H + (sq >= 0 && sq < 1 ? 0.04 * Math.sin(sq * Math.PI) : 0) + (breaking ? (Math.random() - 0.5) * 0.01 : 0);
        {   // 수레: 물고기를 떨어뜨릴 때 그 칸 위로 굴러 가고, 떨어뜨린 뒤에는 안을 가리지 않게 레일 맨 뒤로 물러남. 깔때기는 줄에 매달려 흔들림
          const K = mc.crane, [dx, dy] = cellCenter(...tr.L.drop), wait = !tr.fish || M.S.t < tr.fish.landAt; K.tx = dx * 0.86; K.ty = wait ? dy * 0.86 : 0.56; const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n;
          for (let i = 0; i < n; i++) { const ax = (K.tx - K.x) * 90 - K.vx * 17, ay = (K.ty - K.y) * 90 - K.vy * 17; K.vx += ax * h; K.vy += ay * h; K.x += K.vx * h; K.y += K.vy * h; K.wx += (-60 * K.sx - 2.6 * K.wx - ax * 0.55) * h; K.sx += K.wx * h; K.wy += (-60 * K.sy - 2.6 * K.wy - ay * 0.55) * h; K.sy += K.wy * h; }
          K.sx = Math.max(-0.35, Math.min(0.35, K.sx)); K.sy = Math.max(-0.35, Math.min(0.35, K.sy)); mc.rail.position.z = -K.y; mc.cart.position.x = K.x; mc.funnel.rotation.set(-K.sy + tr.ty * MAX_ANG, 0, K.sx + tr.tx * MAX_ANG);
        }
        const hf = (nowMs - hopFlash[t]) / 250; mc.holder.position.y = hf >= 0 && hf < 1 ? 0.03 * Math.sin(hf * Math.PI) : 0;
        for (const mg of insides[t]?.userData.magnets || []) {   // 켜진 자석: 고리가 안으로 줄어들며 끌어당김을 보여 줌
          const on = magnetOn(mg.t, M.S.t); mg.ring.visible = on;
          if (on) { const q = (M.S.t * 2.5) % 1; mg.ring.scale.setScalar(FISH.MAG_R * (1 - q) + 0.05); mg.ring.material.opacity = 0.25 + 0.6 * q; }
          mg.hs.position.y = 0.02 + (on ? 0.01 * Math.sin(M.S.t * 40) : 0);
        }
        for (const mv of insides[t]?.userData.movers || []) mv.meshes.forEach((m, i) => m.position.copy(W(mv.o.x, mv.o.y, mv.hs ? mv.hs[i] : mv.h)));
        if (gears[t] && tr.gear) { gears[t].position.x = tr.gear.x; gears[t].position.z = -tr.gear.y; gears[t].rotation.y = tr.gear.a; }
        const b = tr.fish;
        if (!b) { f.visible = false; continue; }
        // 물고기 종류(색·모양)가 바뀌면 새로 만듦
        const look = `${b.kind}${tr.L.nK > 1 ? 'c' : 'n'}`;
        if (fishLook[t] !== look) { mc.tray.remove(f); f = fishes[t] = makeFishMesh(b.kind, tr.L.nK > 1); mc.tray.add(f); fishLook[t] = look; }
        f.visible = true;
        if (tr.fallT >= 0 && b.gold) { const q = clamp01((M.S.t - tr.fallT) / 0.12); f.position.copy(W(b.hx, b.hy, -q * 0.08)); f.visible = q < 1; }
        else if (tr.fallT >= 0) {
          const q = clamp01((M.S.t - tr.fallT) / 0.45);
          f.position.copy(W(b.hx, b.hy, -q * 0.12)); f.scale.setScalar(1 - q * 0.7); f.visible = q < 1;
        } else if (M.S.t < b.landAt) {
          const q = clamp01(1 - (b.landAt - M.S.t) / FISH.DROP_T);
          f.position.copy(W(b.x, b.y, 0.4 * (1 - q * q))); f.scale.setScalar(1);
        } else {
          const hq = (M.S.t - tr.hopT) / FISH.HOP_T, lift = hq >= 0 && hq < 1 ? 4 * 0.1 * hq * (1 - hq) : 0;
          f.scale.setScalar(1); f.position.copy(W(b.x, b.y, lift));
          if (Math.hypot(b.vx, b.vy) > 0.03) f.rotation.y = Math.atan2(b.vy, b.vx);
        }
      }
      // 넣은 물고기 굴러가기: 0.25초 = 쟁반 밑으로 안 보이게 지나감, 1.1초 = 쟁반 밑 관 입구에서 나와 구르며 내려감, 끝나면 바구니에 쌓임
      for (let i = rollers.length - 1; i >= 0; i--) {
        const r = rollers[i], mc = machines[r.team], u = (nowMs - r.t0) / 1000;
        if (u < 0.25) { r.mesh.visible = false; }
        else if (u < 1.35) {
          r.mesh.visible = true;
          const q = (u - 0.25) / 1.1, k = q * q * 0.35 + q * 0.65;   // 내려갈수록 조금 빨라짐
          const p = mc.holder.localToWorld(mc.path.getPointAt(k).clone()), ahead = mc.holder.localToWorld(mc.path.getPointAt(Math.min(1, k + 0.02)).clone());
          r.mesh.position.copy(p).add(V(0, 0.03, 0)); r.mesh.rotation.y = Math.atan2(-(ahead.z - p.z), ahead.x - p.x); r.mesh.children[0].rotation.z = -k * 40;
        } else {
          scene.remove(r.mesh); rollers.splice(i, 1);
          const bf = makeFishMesh(r.kind, r.colored); const k = basketFish[r.team].length; bf.position.set((k % 3 - 1) * 0.09, 0.04 + Math.floor(k / 3) * 0.07, ((k * 7) % 3 - 1) * 0.05); bf.rotation.y = k * 1.7; mc.basket.add(bf); basketFish[r.team].push(bf);
          ringFx(mc.basket, V(0, 0.2, 0), 0.1, 0.3, '#ffffff', 0.35);
        }
      }
      // 고양이: 맡은 레버를 기울이는 쪽으로 몸도 기울임
      for (const p of M.S.players) {
        const c = cats[p.kind], sp = spotOf(p.team, p.axis);
        // 레버 바꾸기 때 다음 자리로 달려감
        const dx = sp.x - c.pos.x, dy = sp.y - c.pos.y, d = Math.hypot(dx, dy), run = d > 0.01;
        if (run) { const st = Math.min(d, 2.2 * dt); c.pos.x += (dx / d) * st; c.pos.y += (dy / d) * st; c.face = Math.atan2(dy, dx); } else c.face = sp.face;
        c.g.position.copy(W(c.pos.x, c.pos.y, run ? Math.abs(Math.sin(nowMs / 60)) * 0.04 : 0));
        c.g.rotation.set(0, c.face, 0);
        const pt = (nowMs - (pressFx[p.kind] ?? -1e9)) / 1000, tt = nowMs / 1000 + kinds.indexOf(p.kind) * 0.3; c.cat.act(run ? [['Jog_Fwd_Loop', tt * 1.3, 1]] : pt < 0.35 ? [['Punch_Jab', pt * 1.6, 1]] : [['Push_Loop', 0.35 + p.inp * 0.12, 0.85], ['Idle_Loop', tt, 0.15]], tt);
        const inp = run ? 0 : p.inp;
        c.body.rotation.set(-inp * 0.15 * (p.axis === 'x' ? 0 : 1), 0, (p.axis === 'x' ? -inp * Math.sign(Math.cos(sp.face)) : 0) * 0.15);
        c.body.position.y = pt < 0.25 ? 0.05 * Math.sin((pt / 0.25) * Math.PI) : 0;
        {   // 손잡이 = 이음쇠에서 고양이 두 손까지. 기울이는 쪽으로 밀고 당김
          const lv = levers[p.team][p.axis], cx = Math.cos(sp.face), cy = Math.sin(sp.face), A = deck.worldToLocal(lv.tip.getWorldPosition(V(0, 0, 0))), push = p.axis === 'x' ? inp * Math.sign(cx) : inp, K2 = W(sp.x + cx * (0.165 + push * 0.045), sp.y + cy * (0.165 + push * 0.045), 0.235 + (A.y - TRAY_H) * 0.8);
          lv.knob.position.copy(K2); const dv = A.clone().sub(K2), L = dv.length(); lv.rod.position.copy(K2).addScaledVector(dv, 0.5); lv.rod.scale.y = L; dv.divideScalar(L); lv.rod.quaternion.setFromUnitVectors(V(0, 1, 0), dv); lv.knob.quaternion.copy(lv.rod.quaternion);
        }
        if (c.mark) c.mark.position.copy(W(c.pos.x, c.pos.y, 0.62 + 0.02 * Math.sin(nowMs / 150)));
      }
      if (knob) { const v = myAxis(); knob.style[vert ? 'top' : 'left'] = `${(vert ? (1 - v) : (1 + v)) * 50}%`; }
      if (gMe) { const w = (v) => `left:${50 + Math.min(0, v) * 50}%;width:${Math.abs(v) * 50}%`; gMe.style.cssText = w(me.inp); gMt.style.cssText = w(mate.inp); }
      if (me && mate.press > 0 && M.S.t - mate.press < FISH.HOP_WIN) pad.querySelector('.mpress')?.classList.add('flash'); else pad?.querySelector('.mpress')?.classList.remove('flash');
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (M.S.t - f.t0) / f.dur; if (q >= 1) { f.parent.remove(f.mesh); fx.splice(i, 1); } else f.update(q, M.S.t - f.t0); }
      placeCam(Math.max(0, 1 - (M.S.t - shakeT) / 0.35) + (breaking ? 0.5 : 0) + (stormTilt(M.S)[0] || stormTilt(M.S)[1] ? 0.35 : 0));
      LK.update(nowMs / 1000, dt, cam); LK.render(renderer, cam);
      flow(phase, { count: Math.max(1, 3 - Math.floor((nowMs - t0) * (team?.speed || 1) / 800)), left: M.S.dur - M.S.t });
      if (mh) {
        const h = teamHTML(); if (h !== hud._h) hud.innerHTML = hud._h = h;
        mh.draw({ phase, scene: SC?.view, t: M.S.t, left: M.S.dur - M.S.t, count: Math.max(1, 3 - Math.floor((nowMs - t0) * speed / 800)), players: M.S.players.map((p) => ({ kind: p.kind, alive: true })), ranking: phase === 'end' ? M.result() : null, at: (p) => { const c = cats[p.kind].g.getWorldPosition(V(0, 0, 0)); c.y += 0.52; return c.project(cam); } });
        if (!opened) { opened = true; t0 = performance.now(); team.open(); }
      } else hud.innerHTML = hudHTML();
      if (phase === 'end' && nowMs - endAt > (team ? 6500 / speed : 3200)) { cleanup(); resolve(M.result()); return; }
      raf = requestAnimationFrame(frame);
    }
    let raf = requestAnimationFrame(frame);
    const onResize = () => fit();
    addEventListener('resize', onResize);
    function cleanup() {
      miniLoop('fish', false);
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize); removeEventListener('deviceorientation', onOrient);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      if (pad) pad.innerHTML = padOld;
    }
    window.__fish = { scene, cam, renderer, machines, LK, deck, M, cats, input, get phase() { return phase; } };
  });
}
