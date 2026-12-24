// 개인전 미니게임 "바다 뗏목" 화면 (2026-12-19 첫 판 → 같은 날 2판, 동굴 물웅덩이를 바다로 옮김 — 기획서 9장)
// 규칙은 game/raft-rules.js. 여기서는 그리기(찰흙 그림, raft-scene.js) + 조작(화면 조이스틱·점프·냥! / 휴대폰 위로 휘두르기 = 점프 / 키보드) + 컴퓨터 고양이.
// 2판: 판자를 칸 단위로 그림(상어가 줄을 따라 한 칸씩 씹고, 큰 물고기가 떨어진 칸을 부숨), 뗏목이 바다 물결에 맞춰 늘 출렁임,
//      파도 = 말려 오는 물마루 + 물보라 + 뗏목이 들렸다 놓임, 큰 너울 뒤 떠다니는 판자.
// runRaftGame()은 말판(board-game.js) 개인전 룰렛에서도 불러 씀: 끝나면 등수(1등부터) 고양이 이름을 돌려줌.
import { miniSfx, miniLoop, createFlow } from './mini-sfx.js';
import { createScenes, frac } from './mini-scenes.js';
import * as THREE from 'three';
import { createMotion } from './game/motion.js';
import { makeFeltDoll } from './felt-doll.js';
import { createRaft, raftBot, RAFT } from './game/raft-rules.js';
import { buildRaftScene, placeRaftCam } from './raft-scene.js';
import { clayMaterial } from './clay-look.js';
import { createMiniHud } from './mini-hud.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAME0 = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR0 = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const FOAM = '#f2fbf6', WOOD = '#d9a66b';
const W = (x, y, h = 0) => V(x, h, -y);
const SIDE_DIR = { R: [1, 0], L: [-1, 0], B: [0, 1], F: [0, -1] };
const { COLS, ROWS, CELL } = RAFT;

// 바다 출렁임(뗏목·떠다니는 판자가 같이 흔들림, 바다 셰이더의 밝은 띠와 같은 물결): 방향(x, y), 파장 m, 주기 초, 높이 m
const SWELLS = [
  { d: [0.33, -0.94], len: 2.4, T: 3.4, A: 0.016 },
  { d: [0.89, 0.45], len: 1.5, T: 2.5, A: 0.007 },
].map((s) => ({ ...s, k: Math.PI * 2 / s.len, w: Math.PI * 2 / s.T }));
/** 바다 높이와 기울기(x, y 방향) */
function seaAt(x, y, t) {
  let h = 0, gx = 0, gy = 0;
  for (const s of SWELLS) {
    const ph = (s.d[0] * x + s.d[1] * y) * s.k - t * s.w, c = Math.cos(ph) * s.A * s.k;
    h += Math.sin(ph) * s.A; gx += c * s.d[0]; gy += c * s.d[1];
  }
  return [h, gx, gy];
}

/** 파도 물마루 모양: 길이 방향 = 로컬 z(-0.5~0.5, 양끝은 낮게), 나아가는 쪽 = 로컬 +x, 높이 = 로컬 y(바다 높이 기준) */
function makeWaveGeo() {
  const prof = [[-0.6, 0, 0], [-0.42, 0.04, 0], [-0.27, 0.1, 0.25], [-0.14, 0.17, 0.5], [-0.05, 0.215, 0.8], [0.03, 0.235, 1], [0.1, 0.215, 1], [0.135, 0.17, 1], [0.12, 0.125, 0.85], [0.07, 0.09, 0.5], [0.06, 0.04, 0.3], [0.08, -0.02, 0.2]];
  const NZ = 48, pos = [], colr = [], idx = [];
  const alpha = [0, 0.35, 0.7, 0.9, 1, 1, 1, 1, 1, 0.95, 0.75, 0.4];   // 밑동은 바다에 녹아들게
  const cLow = new THREE.Color('#4fbac0'), cMid = new THREE.Color('#8fe0d8'), cTop = new THREE.Color('#f6fdf9'), tmp = new THREE.Color();
  for (let j = 0; j <= NZ; j++) {
    const z = j / NZ - 0.5, taper = Math.min(1, (0.5 - Math.abs(z)) / 0.14), tp = taper * taper * (3 - 2 * taper);
    const wob = 1 + 0.12 * Math.sin(j * 1.7) + 0.08 * Math.sin(j * 0.63 + 1);
    for (let pi = 0; pi < prof.length; pi++) {
      const [x, y, f] = prof[pi];
      pos.push(x * (0.6 + 0.4 * tp), y * tp * wob, z);
      tmp.copy(cLow).lerp(cMid, Math.min(1, f * 1.6)); if (f > 0.6) tmp.lerp(cTop, (f - 0.6) / 0.4);
      colr.push(tmp.r, tmp.g, tmp.b, alpha[pi] * Math.min(1, tp * 1.5));
    }
  }
  const n = prof.length;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 4));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, kinds(고양이 이름들), human(내 고양이, null이면 관전), rig·fabrics, seed
 * @param {object} [o.team] 여러 명이 휴대폰으로 할 때(말판 board-play.js 가 줌, 모양은 potato-game.js 와 같음). read(이름) 의 act = 점프, act2 = 밀치기, swing = 위로 휘두르기(점프)
 * @returns {Promise<string[]>} 등수(1등부터) 고양이 이름
 */
export async function runRaftGame({ host, pad, kinds, human = null, rig, fabrics, seed = Date.now() & 0xffffff, team = null }) {
  const flow = createFlow('raft', !team);
  const LOOK = team?.look, NAMES = LOOK ? Object.fromEntries(kinds.map((k) => [k, LOOK[k].name])) : NAME0, COLOR = LOOK ? Object.fromEntries(kinds.map((k) => [k, LOOK[k].color])) : COLOR0;
  let G = createRaft(kinds, { seed }), rank = null;
  if (team?.demo && !team.scenes) Object.assign(G.S, { nextBite: 0.6, nextWave: 3.6, nextBig: 1.6 });   // 시연에서는 상어와 파도가 일찍 와서 무엇을 피하는 놀이인지 보임
  const P = (k) => G.S.players.find((p) => p.kind === k);
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#bfe4dc;z-index:5';
  host.appendChild(wrap);
  const TOUCH = navigator.maxTouchPoints > 0;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  let U = null;
  const fit = () => {
    let w = wrap.clientWidth, h = wrap.clientHeight, pr = Math.min(window.devicePixelRatio || 1, TOUCH ? 1.5 : 2);
    if (wrap.classList.contains('win')) pr *= 1.6;      // 시연 창은 작고 그림을 확대하므로 더 촘촘히
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false); if (U) U.uRes.value.set(w * pr, h * pr);
  };
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  wrap.appendChild(renderer.domElement);
  const hud = document.createElement('div'); hud.className = 'cave-hud'; wrap.appendChild(hud);
  hud.innerHTML = '<div class="cbig" style="font-size:22px">바다로 나가는 중…</div>';
  const mh = team ? createMiniHud(wrap, team, kinds, { zoom: 1.7 }) : null; if (mh) hud.remove();
  const scene = new THREE.Scene();
  const R = await buildRaftScene(scene, { touch: TOUCH }); U = R.U;
  const { raftG, info } = R, RI = info.raft, SEA_Z = info.sea_z, X0 = RI.x0, Y0 = RI.y0;
  fit();
  // 바다 출렁임 띠
  U.uSw1.value.set(SWELLS[0].d[0], SWELLS[0].d[1], SWELLS[0].k, SWELLS[0].w);
  U.uSw2.value.set(SWELLS[1].d[0], SWELLS[1].d[1], SWELLS[1].k, SWELLS[1].w);
  U.uSwAmp.value = 0.05;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h, n = performance.now();
    const sh = [Math.sin(n / 23) * shake * 0.04, Math.sin(n / 17) * shake * 0.04];
    placeRaftCam(cam, U, asp, info, { w: asp >= 1.6 ? 5.0 : Math.max(4.0, 5.0 * asp / 1.78), cy: 0.45, shake: sh });
  }
  const rng = Math.random;
  // ---------- 뗏목: 칸 단위로 그림 ----------
  const logRow = RI.log_y.map((y) => Math.floor((y - Y0) / CELL));
  const jit = Array.from({ length: COLS * ROWS * 2 }, () => 0.012 + rng() * 0.05);   // 씹힌 끝이 들쭉날쭉하게
  const colObjs = Array.from({ length: COLS }, () => []), logObjs = [];
  /** c번째 통나무의 ya~yb 부분(뗏목 좌표 m)을 그리는 조각 */
  function plankPiece(c, ya, yb) {
    const m = R.logPiece(c, yb - ya); m.position.set(X0 + (c + 0.5) * CELL, 0, -(ya + yb) / 2);
    return m;
  }
  const doomKind = (c, r) => G.S.doomed.get(c * ROWS + r);
  function buildRaft() {
    for (let c = 0; c < COLS; c++) {
      for (const m of colObjs[c]) raftG.remove(m);
      colObjs[c] = [];
      for (let r = 0; r < ROWS;) {
        if (!G.has(c, r)) { r++; continue; }
        const doom = doomKind(c, r);
        let r1 = r;
        if (!doom) while (r1 + 1 < ROWS && G.has(c, r1 + 1) && !doomKind(c, r1 + 1)) r1++;
        let ya = Y0 + r * CELL, yb = Y0 + (r1 + 1) * CELL;
        if (r > 0 && !G.has(c, r - 1)) ya += jit[(c * ROWS + r) * 2];
        if (r1 < ROWS - 1 && !G.has(c, r1 + 1)) yb -= jit[(c * ROWS + r1) * 2 + 1];
        if (doom) { ya += 0.004; yb -= 0.004; }
        const m = plankPiece(c, ya, yb); m.userData = { c, r0: r, r1, doom };
        raftG.add(m); colObjs[c].push(m);
        r = r1 + 1;
      }
    }
    for (const m of logObjs) raftG.remove(m);
    logObjs.length = 0;
    RI.log_y.forEach((y, i) => {
      const lr = logRow[i];
      for (let c = 0; c < COLS;) {
        if (!G.has(c, lr)) { c++; continue; }
        let c1 = c; while (c1 + 1 < COLS && G.has(c1 + 1, lr)) c1++;
        const xa = X0 + c * CELL - (c === 0 ? 0.07 : -0.02), xb = X0 + (c1 + 1) * CELL + (c1 === COLS - 1 ? 0.07 : -0.02);
        const m = R.beamPiece(xb - xa); m.position.set((xa + xb) / 2, 0, -y);
        raftG.add(m); logObjs.push(m);
        c = c1 + 1;
      }
    });
    for (const rp of R.ropes) rp.mesh.visible = rp.cols.every((c) => G.has(c, logRow[rp.log]));
    // 바다: 뗏목 네모 + 칸 지도(빠진 칸 둘레 물거품)
    const b = G.box(); U.uRaft.value.set(b.x0, b.y0, b.x1, b.y1);
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) maskData[((r + 1) * (COLS + 2) + c + 1) * 4] = G.has(c, r) ? 255 : 0;
    maskTex.needsUpdate = true;
  }
  const maskData = new Uint8Array((COLS + 2) * (ROWS + 2) * 4);
  const maskTex = new THREE.DataTexture(maskData, COLS + 2, ROWS + 2);
  maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter; maskTex.colorSpace = THREE.NoColorSpace;
  U.uRaftMask.value = maskTex; U.uRaftGrid.value.set(X0, Y0, CELL, 1);
  buildRaft();
  // 떨어져 나간 조각: 바다로 떠내려가며 가라앉음
  const drift = [];
  function detach(mesh, dx, dy, o = {}) {
    const c = mesh; c.updateMatrix();
    const bb = new THREE.Box3().setFromObject(c), ctr = bb.getCenter(V(0, 0, 0));
    const g = new THREE.Group(); g.position.copy(ctr); c.position.sub(ctr); g.add(c); raftG.add(g);
    drift.push({ o: g, t0: G.S.t, dx, dy, spin: (rng() - 0.5) * 1.4 * (o.spin ?? 1), base: g.position.clone(), sink: o.sink ?? 0.09, life: o.life ?? 4, drop: o.drop ?? 0, tilt: o.tilt ?? 0.2 });
  }
  // 씹히거나 부서질 칸 표시
  const doomMat = { shark: new THREE.MeshBasicMaterial({ color: '#ff5a4a', transparent: true, opacity: 0, depthWrite: false }), fish: new THREE.MeshBasicMaterial({ color: '#ffae3d', transparent: true, opacity: 0, depthWrite: false }) };
  const doomTiles = [];
  function doomTile(i, kind) {
    let m = doomTiles[i];
    if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(CELL * 0.96, CELL * 0.96), doomMat.shark.clone()); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; raftG.add(m); doomTiles[i] = m; }
    m.material.color.copy(doomMat[kind].color); m.visible = true; return m;
  }
  // ---------- 상어 ----------
  const shark = new THREE.Group(); const sharkBody = R.shark.clone(); shark.add(sharkBody); scene.add(shark);
  const sharkShade = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ color: '#1d5a6a', transparent: true, opacity: 0.32, depthWrite: false }));
  sharkShade.geometry.scale(1.12, 0.42, 1); sharkShade.rotation.order = 'XYZ'; sharkShade.rotation.x = -Math.PI / 2; scene.add(sharkShade);
  let shX = 2.4, shY = 0, shHead = Math.PI / 2, shTheta = 0, sharkLunge = -9;
  // ---------- 떠다니는 판자 ----------
  const floatGeo = (() => {
    const g = R.logPiece(7, RAFT.FLOAT_L).geometry.clone(), b = g.boundingBox.clone(), c = b.getCenter(V(0, 0, 0)); g.translate(-c.x, -c.y, -c.z);
    g.scale(RAFT.FLOAT_T / (b.max.x - b.min.x) * 0.95, 1, 1); g.userData.half = (b.max.y - b.min.y) / 2;
    return g;
  })();
  const floatObjs = [];
  const FLOAT_TOP = -0.085;   // 떠다니는 판자 윗면 높이(뗏목 윗면 = 0)
  // ---------- 고양이 ----------
  const cats = {};
  for (const k of kinds) {
    const c = makeFeltDoll(fabrics, rig, LOOK ? LOOK[k].kind : k);
    c.object.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    raftG.add(c.object);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 24), new THREE.MeshBasicMaterial({ color: COLOR[k], transparent: true, opacity: 0.8, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; raftG.add(ring);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; raftG.add(mark); }
    cats[k] = { ...c, ring, mark, ghosted: false };
  }
  let CS = 1;
  { const c = cats[kinds[0]]; c.object.position.set(0, 0, 0); c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y; CS = 0.4 / h; }
  function toGhost(c) {
    c.object.traverse((o) => {
      if (!o.isMesh) return;
      const ms = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
        const n = m.clone(); n.transparent = true; n.opacity = 0.6; n.depthWrite = false;
        if (n.color) n.color.lerp(new THREE.Color('#dff6ff'), 0.55);
        if (n.emissive) n.emissive.set('#2f6f8a');
        return n;
      });
      o.userData.mat0 = o.material; o.material = Array.isArray(o.material) ? ms : ms[0]; o.castShadow = false;
    });
    c.ghosted = true;
  }
  function unGhost(c) { c.object.traverse((o) => { if (o.userData.mat0) { o.material = o.userData.mat0; o.userData.mat0 = null; o.castShadow = true; } }); c.ghosted = false; }
  // ---------- 효과 ----------
  const fx = [];
  const sphereG = new THREE.SphereGeometry(1, 8, 6);
  function burst(x, y, h, color, n = 8, size = 0.025, spread = 0.4, up = 0.8, dur = 0.7) {
    const mat = new THREE.MeshLambertMaterial({ color });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(sphereG, mat); m.scale.setScalar(size); raftG.add(m);
      const a = (i / n) * Math.PI * 2 + Math.random(), v = spread * (0.6 + Math.random() * 0.6), vy = up * (0.8 + Math.random() * 0.8);
      fx.push({ mesh: m, t0: G.S.t, dur, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * v * tt, y + Math.sin(a) * v * tt, h + vy * tt - 2.4 * tt * tt)); m.scale.setScalar(size * (1 - q)); } });
    }
  }
  const sprayMat = new THREE.MeshLambertMaterial({ color: FOAM, emissive: '#5e8f8c' });
  function spray(x, y, h, vx, vy, vz, size = 0.02, dur = 0.55) {
    const m = new THREE.Mesh(sphereG, sprayMat); m.scale.setScalar(size); raftG.add(m);
    fx.push({ mesh: m, t0: G.S.t, dur, update: (q, tt) => { m.position.copy(W(x + vx * tt, y + vy * tt, h + vz * tt - 2.2 * tt * tt)); m.scale.setScalar(size * (1 - q * q)); } });
  }
  function splash(x, y, h = SEA_Z, big = 1) {
    burst(x, y, h, FOAM, Math.round(10 * big), 0.028 * big, 0.45 * big, 1.1 * big);
    ringFx(x, y, 0.05, 0.45 * big, FOAM, 0.6, h + 0.004);
  }
  function ringFx(x, y, r0, r1, color, dur = 0.5, h = 0.016) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, h)); raftG.add(m);
    fx.push({ mesh: m, t0: G.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 0.9 * (1 - q); } });
  }
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#21424c', transparent: true, opacity: 0.32, depthWrite: false });
  const fishObjs = new Map();   // 규칙의 물고기 → {o, sh}
  function fishFor(f, big) {
    let e = fishObjs.get(f);
    if (!e) {
      const o = (big ? R.fishBig : R.fishSmall).clone(); raftG.add(o);
      const sh = new THREE.Mesh(new THREE.CircleGeometry(big ? RAFT.BIG_R : RAFT.SMALL_R, 24), shadowMat); sh.rotation.x = -Math.PI / 2; raftG.add(sh);
      e = { o, sh, big }; fishObjs.set(f, e);
    }
    return e;
  }
  // 파도, 파문
  const waveObjs = new Map(), ripObjs = new Map();
  const waveGeo = makeWaveGeo();
  const waveMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#1b4c4c', transparent: true, opacity: 1, depthWrite: false });
  const arrowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false });
  function arrows(dx, dy, n = 3, color = null) {
    const g = new THREE.Group();
    for (let i = 0; i < n; i++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 3), color ? new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }) : arrowMat); a.rotation.set(0, 0, -Math.PI / 2); g.add(a); a.userData.i = i; }
    g.rotation.order = 'YXZ'; g.rotation.y = Math.atan2(dy, dx);
    raftG.add(g); return g;
  }
  let shakeT = -9, popText = null, swellArrows = null;
  const pop = (text, color = '#fff') => { if (mh) { mh.pop(text); return; } popText = { text, color, at: performance.now() }; };
  // ---------- 조작 ----------
  const input = { jump: false, push: false };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (down) { if (k === ' ') input.jump = true; if (k === 'k' || k === 'j' || k === 'enter') input.push = true; }
    if (down) keys.add(k); else keys.delete(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  };
  const kd = (e) => { if (!e.repeat) onKey(e, true); }, ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const padOld = pad?.innerHTML;
  if (team) { /* 조작은 휴대폰(team.read)에서 */ } else if (human) {
    pad.innerHTML = `<div class="cave-pad"><div class="stick"><div class="knob"></div></div>
      <div class="cbtns"><button class="cjump">점프</button><button class="cpush rpush" style="background:${COLOR[human]}">냥!<i></i></button></div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} · 뗏목에서 끝까지 버티기! 점프(또는 휴대폰 위로 휘두르기)로 파도를 넘고, 냥!으로 앞 고양이를 밀어요. 빨간 칸 = 상어가 씹을 칸, 주황 칸 = 물고기가 부술 칸 · 빠지면 물귀신이 되어 냥!으로 폴짝 = 파문</p></div>`;
  } else pad.innerHTML = '<h3>관전 중</h3><p>컴퓨터 고양이들이 뗏목에서 버텨요</p>';
  const stick = pad?.querySelector('.stick'), knob = pad?.querySelector('.knob'), btn = pad?.querySelector('.rpush'), jbtn = pad?.querySelector('.cjump');
  let stickId = null, sx = 0, sy = 0;
  const stickMove = (e) => {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, Rr = r.width / 2;
    let dx = (e.clientX - cx) / Rr, dy = (e.clientY - cy) / Rr; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    sx = dx; sy = -dy; knob.style.transform = `translate(${dx * Rr * 0.6}px, ${dy * Rr * 0.6}px)`;
  };
  if (stick) {
    stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch {} stickMove(e); e.preventDefault(); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) stickMove(e); });
    const end = (e) => { if (e.pointerId === stickId) { stickId = null; sx = sy = 0; knob.style.transform = ''; } };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    jbtn.addEventListener('pointerdown', (e) => { input.jump = true; e.preventDefault(); });
    btn.addEventListener('pointerdown', (e) => { input.push = true; e.preventDefault(); });
  }
  const mo = createMotion({ onJump: () => { input.jump = true; } });
  const onMotion = (ev) => mo.read(ev);
  if (!team) addEventListener('devicemotion', onMotion);
  /** 휴대폰 버튼 둘이 지금 하는 일(점프, 밀치기). 물귀신은 하나(폴짝) */
  function buttonsOf(k) {
    const p = P(k); if (p.ghost) return [{ mode: 'ghost', left: p.ghostCd, of: RAFT.GHOST_CD }]; if (p.sinkT >= 0) return [{ mode: 'sink', left: RAFT.SINK_T - p.sinkT, of: RAFT.SINK_T }];
    return [{ mode: 'jump', left: 0, of: 1 }, { mode: 'push', left: p.pushCD, of: RAFT.PUSH_CD }];
  }
  // ---------- 진행 ----------
  let mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  /** 시연이 끝나면 처음 상태로 되돌리고 진짜 판을 시작 */
  function restart() {
    G = createRaft(kinds, { seed: seed + 1 }); mem = Object.fromEntries(kinds.map((k) => [k, {}])); acc = 0; shakeT = sharkLunge = -9;
    for (const f of fx) raftG.remove(f.mesh); fx.length = 0; for (const d of drift) raftG.remove(d.o); drift.length = 0;
    for (const e of fishObjs.values()) raftG.remove(e.o, e.sh); fishObjs.clear(); for (const o of waveObjs.values()) raftG.remove(o.g); waveObjs.clear(); for (const o of ripObjs.values()) raftG.remove(o); ripObjs.clear();
    for (const m of floatObjs) if (m) m.visible = false; if (swellArrows) { raftG.remove(swellArrows); swellArrows = null; }
    for (const k of kinds) unGhost(cats[k]); buildRaft(); phase = 'count'; t0 = performance.now(); mh.start();
  }
  const speed = team?.speed || 1; let opened = false;
  let phase = team?.demo ? 'demo' : 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0;
  // 시연 장면. 그 장면에 나올 것만 오게 하고 나머지는 멀리 미룸
  const on = (x, y, h = 0.05) => () => { const v = W(x, y, h); raftG.localToWorld(v); return frac(v.project(cam)); }, onCat = (k) => () => { const c = cats[k].object.getWorldPosition(V(0, 0, 0)); c.y += 0.25; return frac(c.project(cam)); };
  const only = (o) => { const S = G.S, L = { nextBite: 1e9, nextBig: 1e9, nextWave: 1e9, nextSmall: 1e9 }; for (const k in o) L[k] = S.t + o[k]; Object.assign(S, L); };
  const spot = () => { const L = []; for (let c = 2; c < RAFT.COLS - 2; c++) for (const r of [1, RAFT.ROWS - 2]) if (G.S.cells[c * RAFT.ROWS + r] && !G.S.doomed.has(c * RAFT.ROWS + r)) L.push(G.cellXY(c, r)); return L[Math.floor(L.length / 2)]; }; let at = null, wet = null;
  const SC = createScenes(team, [
    { s: '빨간 칸은 상어가 먹어요', set: () => only({ nextBite: 0.5 }), see: (e) => { if (e.type !== 'biteWarn') return; const L = e.cells.map(([c, r]) => G.cellXY(c, r)); return on(L.reduce((s, p) => s + p[0], 0) / L.length, L.reduce((s, p) => s + p[1], 0) / L.length); } },
    { s: '주황 칸은 물고기가 부숴요', set: () => { only({ nextBig: 0.3 }); at = spot(); }, now: () => { const b = G.S.big.at(-1); if (at && b && !b.done) [b.x, b.y] = at; }, see: (e) => e.type === 'big' && on(e.x, e.y) },
    { s: '파도가 오면 점프해요', set: () => { only({ nextWave: 0.3 }); if (!G.S.players.some((p) => p.ghost)) G.S.outOrder.length = 0; }, see: (e) => e.type === 'jump' && onCat(e.who) },
    { s: '빠지면 물귀신이 되어 방해해요', set: () => { only({}); const p = G.S.players.find((q) => !q.ghost && !q.out && q.sinkT < 0), b = G.box(); if (p) { p.x = b.x1 + 0.22; p.y = b.y0 + 0.5; p.z = 0; wet = p.kind; } }, see: (e) => e.type === 'hop' && onCat(e.who), max: 7 },
  ]);
  const hudHTML = () => {
    const nowMs = performance.now();
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((nowMs - t0) / 800))}</div>`
      : phase === 'go' && G.S.t < 0.9 ? '<div class="cbig">버텨라!</div>'
      : popText && nowMs - popText.at < 1300 ? `<div class="cbig" style="font-size:24px;color:${popText.color}">${popText.text}</div>` : '';
    const list = kinds.map((k) => { const p = P(k), out = p.ghost || p.sinkT >= 0; return `<span class="${out ? 'out' : ''}"><i style="background:${COLOR[k]}"></i>${out ? '👻' : ''}${NAMES[k]}</span>`; }).join('');
    let end = '';
    if (phase === 'end') end = `<div class="cend"><div style="color:#7fe3e0">결과</div>${rank.map((k, i) => { const p = P(k), out = p.ghost || p.sinkT >= 0; return `<div>${i + 1}등 <i style="background:${COLOR[k]}"></i>${NAMES[k]} ${out ? '풍덩' : '끝까지 버팀!'}</div>`; }).join('')}</div>`;
    return `<div class="ctop"><b>바다 뗏목</b><span class="ctime">${Math.max(0, Math.ceil(G.S.dur - G.S.t))}초</span></div><div class="ccats">${list}</div>${big}${end}`;
  };
  return new Promise((resolve) => {
    let dirty = false, skipTo = 0;
    function onEvent(e) {
      miniSfx('raft', e, G.S);
      const p = e.who && P(e.who);
      if (team && phase !== 'demo') { const z = { bigHit: [60, 40, 90], smallHit: 50, waveHit: 70, ripHit: 70, splash: 300 }[e.type]; if (z) team.buzz(e.who, z); if (e.type === 'pushHit') team.buzz(e.target, 60); if (e.type === 'bump') { team.buzz(e.a, 25); team.buzz(e.b, 25); } }
      if (e.type === 'biteWarn') { pop('🦈 상어가 노린다!', '#ffb0a0'); dirty = true; }
      if (e.type === 'chew') {
        sharkLunge = G.S.t; shakeT = G.S.t - 0.2;
        const [dx, dy] = SIDE_DIR[e.side];
        // 씹힌 칸 조각: 바깥으로 튕겨 떠내려감
        const m = plankPiece(e.c, Y0 + e.r * CELL + 0.01, Y0 + (e.r + 1) * CELL - 0.01);
        detach(m, dx * 0.3 + (rng() - 0.5) * 0.1, dy * 0.3 + (rng() - 0.5) * 0.1, { spin: 1.6, life: 3.5 });
        burst(e.x, e.y, 0.02, WOOD, 5, 0.018, 0.35, 0.7);
        splash(e.x + dx * 0.15, e.y + dy * 0.15, SEA_Z, 0.8);
        if (e.last) pop('콰직!', '#ffb0a0');
        dirty = true;
      }
      if (e.type === 'biteEnd') dirty = true;
      if (e.type === 'drift') {   // 가운데와 끊긴 조각: 판자 줄마다 하나로 묶어 천천히 떠내려감
        const b = G.box(), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
        const byCol = {}; for (const [c, r] of e.cells) (byCol[c] ||= []).push(r);
        for (const [c, rs] of Object.entries(byCol)) {
          rs.sort((a, b2) => a - b2);
          const x = X0 + (+c + 0.5) * CELL, y = Y0 + ((rs[0] + rs[rs.length - 1] + 1) / 2) * CELL, d = Math.hypot(x - cx, y - cy) || 1;
          detach(plankPiece(+c, Y0 + rs[0] * CELL, Y0 + (rs[rs.length - 1] + 1) * CELL), (x - cx) / d * 0.22, (y - cy) / d * 0.22, { spin: 0.3, sink: 0.04, life: 6, tilt: 0.08 });
        }
        pop('뗏목 조각이 떨어져 나갔다!', '#ffe0b0');
        dirty = true;
      }
      if (e.type === 'big') {
        if (e.onRaft) { burst(e.x, e.y, 0.05, '#ffd6a8', 8, 0.025, 0.35); ringFx(e.x, e.y, 0.1, 0.4, '#ffffff', 0.4); shakeT = G.S.t; }
        else splash(e.x, e.y, SEA_Z, 1);
        if (e.breaks) dirty = true;
      }
      if (e.type === 'fishBreak') {   // 칸이 쩍 갈라져 두 쪽이 바다로
        for (const s of [-1, 1]) {
          const m = plankPiece(e.c, Y0 + e.r * CELL + (s > 0 ? CELL / 2 : 0) + 0.005, Y0 + e.r * CELL + (s > 0 ? CELL : CELL / 2) - 0.005);
          detach(m, (rng() - 0.5) * 0.1, s * 0.08, { spin: 0.6, drop: 0.5, life: 1.6, tilt: 0.9 });
        }
        burst(e.x, e.y, 0.02, WOOD, 8, 0.02, 0.4, 0.9);
        splash(e.x, e.y, SEA_Z, 0.9); shakeT = G.S.t;
        dirty = true;
      }
      if (e.type === 'small' && !e.onRaft) splash(e.x, e.y, SEA_Z, 0.45);
      if (e.type === 'bigHit' && p) { burst(p.x, p.y, 0.3, '#ffe27a', 6, 0.02, 0.2); if (e.who === human) pop('퍽! 큰 물고기!', '#ffd6a8'); }
      if (e.type === 'smallHit' && p) burst(p.x, p.y, 0.3, '#dff2ff', 4, 0.015, 0.15);
      if (e.type === 'waveWarn') { const g = arrows(e.dx, e.dy); const b = G.box(); g.position.copy(W(e.dx ? (e.dx > 0 ? b.x0 - 0.3 : b.x1 + 0.3) : 0, e.dy ? (e.dy > 0 ? b.y0 - 0.3 : b.y1 + 0.3) : 0, 0.12)); fx.push({ mesh: g, t0: G.S.t, dur: RAFT.WAVE_WARN, update: (q) => { g.children.forEach((a, i) => { a.position.x = (i - 1) * 0.2 + q * 0.12; a.visible = Math.floor(q * 9) % 2 === 0 || q > 0.6; }); } }); pop('🌊 파도가 온다! 점프!', '#d8f6f2'); }
      if (e.type === 'waveHit' && p) { for (let i = 0; i < 4; i++) spray(p.x, p.y, 0.1, (rng() - 0.5) * 0.4, (rng() - 0.5) * 0.4, 0.6 + rng() * 0.4, 0.016); }
      if (e.type === 'swellWarn') { pop('🌊 큰 너울! 반대로 버텨!', '#ffffff'); swellArrows = arrows(e.dx, e.dy, 4, '#ffffff'); swellArrows.position.copy(W(0, 0, 0.2)); }
      if (e.type === 'floatSpawn') { const f = G.S.floats[e.i]; splash(f.x, f.y, SEA_Z, 0.7); if (!G.S.floatPop) { G.S.floatPop = true; pop('🪵 판자가 떠올랐다! (밟으면 5초 뒤 가라앉음)', '#ffe9c2'); } }
      if (e.type === 'floatStep') { const f = G.S.floats[e.i]; ringFx(f.x, f.y, 0.1, 0.4, FOAM, 0.5, SEA_Z + 0.004); }
      if (e.type === 'floatGone') { const f = G.S.floats[e.i]; splash(f.x, f.y, SEA_Z, 0.8); }
      if (e.type === 'splash') { splash(e.x, e.y, SEA_Z, 1.1); if (e.who === human) pop('풍덩!', '#bfeeff'); }
      if (e.type === 'ghost') { pop(`👻 ${NAMES[e.who]} 물귀신이 됐다`, '#dff6ff'); }
      if (e.type === 'hop') { splash(e.x, e.y, SEA_Z, 0.8); }
      if (e.type === 'pushHit') { const q = P(e.target); burst(q.x, q.y, 0.25, '#ffffff', 6, 0.02, 0.25); }
      if (e.type === 'bump') burst(e.x, e.y, 0.2, '#ffffff', 3, 0.015, 0.15, 0.4);
    }
    function frame() {
      const nowMs = performance.now(); const dt = Math.min(0.1, (nowMs - last) / 1000) * speed; last = nowMs;
      if (team?.stop) { cleanup(); return; }
      if (phase === 'count' && nowMs - t0 > 2400 / speed) phase = 'go';
      if (phase === 'demo') { const [n, all] = team.ready(); if (n >= all || G.S.over || (SC ? SC.done : nowMs - t0 > team.demo * 1000 / speed)) restart(); }
      if (phase === 'go' || phase === 'demo') {
        acc += phase === 'demo' && SC ? SC.tick(dt) : dt;
        if (skipTo > G.S.t) { acc += skipTo - G.S.t; skipTo = 0; }   // 시험용: 시간 건너뛰기(__raft.skip)
        while (acc >= 1 / 60) {
          if (phase === 'demo' && SC?.hold) { acc = 0; break; }
          acc -= 1 / 60;
          const inputs = {};
          for (const k of kinds) {
            if (k === human) {
              let x = sx, y = sy;
              if (keys.has('arrowleft') || keys.has('a')) x = -1; if (keys.has('arrowright') || keys.has('d')) x = 1;
              if (keys.has('arrowup') || keys.has('w')) y = 1; if (keys.has('arrowdown') || keys.has('s')) y = -1;
              inputs[k] = { x, y, jump: input.jump, push: input.push }; input.jump = input.push = false;
            } else { const r = phase === 'go' && team ? team.read(k) : null; inputs[k] = r ? { x: r.x, y: r.y, jump: r.act || r.swing, push: r.act2 } : raftBot(G, k, mem[k]); if (phase === 'demo' && SC) inputs[k] = SC.input(k, inputs[k]); }
          }
          G.step(1 / 60, inputs);
          for (const e of G.S.events) { onEvent(e); if (phase === 'demo') SC?.on(e); }
          G.S.events.length = 0;
          if (G.S.over && phase === 'demo') break;
          if (G.S.over) { phase = 'end'; endAt = nowMs; rank = G.ranking(); break; }   // 등수는 한 번만 정함(동점은 무작위라 다시 물으면 바뀜)
        }
      }
      if (dirty) { dirty = false; buildRaft(); }
      const St = G.S.t, b = G.box(), tSea = nowMs / 1000;
      const bcx = (b.x0 + b.x1) / 2, bcy = (b.y0 + b.y1) / 2;
      R.update(tSea);
      // ---- 뗏목 출렁임: 바다 물결 + 지나가는 파도 + 큰 너울 ----
      let [heave, gx, gy] = seaAt(bcx, bcy, tSea);
      for (const w of G.S.waves) {
        if (w.done || St < w.go || w.s === undefined) continue;
        const along = w.dx ? bcx * w.dx : bcy * w.dy, half = (w.dx ? b.x1 - b.x0 : b.y1 - b.y0) / 2;
        const u = (w.s - RAFT.WAVE_BAND * 0.5 - along) / (half + 0.25);
        if (Math.abs(u) < 1.2) { const k = Math.cos(u / 1.2 * Math.PI / 2); heave += 0.035 * k; const sl = 0.05 * Math.sin(u / 1.2 * Math.PI) * k; gx += w.dx * sl; gy += w.dy * sl; }
      }
      const sw = G.S.swell;
      if (sw) {
        const q = St < sw.go ? clamp01((St - sw.warn) / (sw.go - sw.warn)) * 0.25 : St < sw.end ? 1 : clamp01(1 - (St - sw.end) / 0.6);
        heave -= 0.018 * q; gx -= sw.dx * 0.06 * q; gy -= sw.dy * 0.06 * q;
      }
      raftG.position.y = heave;
      raftG.rotation.set(gy, 0, gx);
      if (swellArrows) {
        swellArrows.visible = sw && St < sw.end;
        swellArrows.children.forEach((a, i) => { a.position.x = (i - 1.5) * 0.28 + ((nowMs / 600) % 1) * 0.28; a.material.opacity = 0.85; });
      }
      // ---- 씹히거나 부서질 칸 ----
      const bite = G.S.bite;
      let ti = 0;
      const nextKey = bite && bite.k < bite.cells.length ? bite.cells[bite.k][0] * ROWS + bite.cells[bite.k][1] : -1;
      for (const [key, kind] of G.S.doomed) {
        const c = Math.floor(key / ROWS), r = key % ROWS, [x, y] = G.cellXY(c, r);
        const m = doomTile(ti++, kind);
        m.position.copy(W(x, y, 0.016));
        let q, fast;
        if (kind === 'shark') { q = bite ? clamp01((St - bite.t0) / (bite.at - bite.t0)) : 1; fast = key === nextKey && St > bite.at - 0.5; }
        else { const f = G.S.big.find((s) => s.cell && s.cell[0] === c && s.cell[1] === r && !s.broke); q = f ? clamp01((St - f.hit) / RAFT.BIG_FLOP) : 1; fast = q > 0.6; }
        m.material.opacity = (0.2 + 0.3 * q) * (Math.sin(nowMs / (fast ? 55 : 130)) > 0 ? 1 : 0.4);
      }
      for (let i = ti; i < doomTiles.length; i++) doomTiles[i].visible = false;
      // 그 칸 판자 조각이 덜덜
      for (const list of colObjs) for (const m of list) {
        const d = m.userData.doom;
        if (!d) { m.rotation.set(0, 0, 0); m.position.y = 0; continue; }
        const key = m.userData.c * ROWS + m.userData.r0, near = key === nextKey && bite && St > bite.at - 0.6;
        const amp = d === 'fish' ? 0.05 : near ? 0.06 : 0.015;
        m.rotation.set(amp * Math.sin(nowMs / 23 + key) * 0.4, 0, amp * Math.sin(nowMs / 31 + key));
        m.position.y = d === 'fish' ? -0.006 * Math.abs(Math.sin(nowMs / 40)) : 0;
      }
      // ---- 떠내려가는 조각 ----
      for (let i = drift.length - 1; i >= 0; i--) {
        const d = drift[i], tt = St - d.t0;
        if (tt > d.life) { raftG.remove(d.o); drift.splice(i, 1); continue; }
        const fall = d.drop ? Math.min(0.5, d.drop * tt * tt * 2.5) : 0;
        d.o.position.set(d.base.x + d.dx * tt, d.base.y - Math.min(0.22, tt * d.sink) - fall + 0.015 * Math.sin(tt * 4), d.base.z - d.dy * tt);
        d.o.rotation.set(d.tilt * Math.sin(tt * 2) * (d.drop ? Math.min(1, tt * 3) : 1), d.spin * tt, d.tilt * Math.sin(tt * 1.7));
      }
      // ---- 상어 ----
      {
        const hx = (b.x1 - b.x0) / 2 + 0.62, hy = (b.y1 - b.y0) / 2 + 0.45;
        let tx, ty, fast = 1, faceX = null, faceY = null;
        const lungeQ = clamp01((St - sharkLunge) / 0.4);
        if (bite) {
          const [dx, dy] = SIDE_DIR[bite.side];
          const k = Math.min(bite.k, bite.cells.length - 1), [cx, cy] = G.cellXY(...bite.cells[k]);
          const q = clamp01((St - bite.t0) / (bite.at - bite.t0));
          const off = St < bite.at ? 0.85 - 0.4 * q : 0.44;   // 다가와서 칸 바깥 면에 바짝(입이 칸에 닿게)
          tx = cx + dx * off; ty = cy + dy * off; faceX = cx; faceY = cy; fast = 2.4;
          // 뗏목 밑으로 가로지르지 않게(등지느러미가 판자를 뚫고 나옴) 둘레를 돌아서 감
          const want = Math.atan2((ty - bcy) / hy, (tx - bcx) / hx), d = Math.atan2(Math.sin(want - shTheta), Math.cos(want - shTheta)); shTheta += Math.sign(d) * Math.min(Math.abs(d), dt * 3.4);
          if (Math.abs(d) > 0.35) { tx = bcx + Math.cos(shTheta) * hx; ty = bcy + Math.sin(shTheta) * hy; faceX = null; }
        } else {
          shTheta += dt * 0.55;
          tx = bcx + Math.cos(shTheta) * hx; ty = bcy + Math.sin(shTheta) * hy;
        }
        const ddx = tx - shX, ddy = ty - shY, dd = Math.hypot(ddx, ddy), mv = Math.min(dd, dt * 1.6 * fast);
        if (dd > 1e-4) { shX += ddx / dd * mv; shY += ddy / dd * mv; }
        let want = dd > 0.05 ? Math.atan2(ddy, ddx) : shHead;
        if (faceX !== null && dd < 0.3) want = Math.atan2(faceY - shY, faceX - shX);   // 다 오면 씹을 칸을 봄
        const da = Math.atan2(Math.sin(want - shHead), Math.cos(want - shHead)); shHead += da * Math.min(1, dt * 6);
        const chomp = bite && St >= bite.at ? Math.abs(Math.sin((St - bite.at) / RAFT.CHEW_GAP * Math.PI)) : 0;
        const rise = (lungeQ < 1 ? Math.sin(Math.PI * lungeQ) * 0.14 : 0) + chomp * 0.05;
        const [sh] = seaAt(shX, shY, tSea);
        shark.position.set(shX, SEA_Z - 0.17 + rise + sh + 0.01 * Math.sin(nowMs / 400), -shY);
        sharkShade.position.set(shX, SEA_Z + 0.003, -shY); sharkShade.rotation.z = shHead;
        shark.rotation.set(0, shHead, (lungeQ < 1 ? Math.sin(Math.PI * lungeQ) * 0.4 : 0) + chomp * 0.15 * Math.sin(nowMs / 35) + 0.04 * Math.sin(nowMs / 300));
        sharkBody.scale.set(1, 1 + (lungeQ < 1 ? 0.08 * Math.sin(lungeQ * 30) : 0), 1);
        if (Math.random() < dt * (bite && St >= bite.at ? 14 : 6)) ringFx(shX, shY, 0.05, 0.3, FOAM, 0.7, SEA_Z + 0.004);
        if (bite && St >= bite.at && Math.random() < dt * 20) { const [cx, cy] = G.cellXY(...bite.cells[Math.min(bite.k, bite.cells.length - 1)]); spray(cx, cy, SEA_Z + 0.05, (rng() - 0.5) * 0.5, (rng() - 0.5) * 0.5, 0.6 + rng() * 0.5, 0.016, 0.45); }
      }
      // ---- 물고기 ----
      for (const [f, big] of [...G.S.big.map((f) => [f, true]), ...G.S.small.map((f) => [f, false])]) {
        const tt = St - f.t0, dur = f.hit - f.t0, back = 0.55;
        const breaks = big && f.cell;
        const life = breaks ? dur + RAFT.BIG_FLOP + 0.6 : dur + back + 0.5;
        if (tt > life) { const e = fishObjs.get(f); if (e) { raftG.remove(e.o); raftG.remove(e.sh); fishObjs.delete(f); } continue; }
        const e = fishFor(f, big);
        const onR = tt < dur ? G.onFloor(f.x, f.y) : (breaks || G.onFloor(f.x, f.y)), floorH = onR ? 0.03 : SEA_Z;
        let x, y, h, pitch, roll = 0, head = Math.atan2(f.y - f.from[1], f.x - f.from[0]);
        if (tt < dur) {
          const q = tt / dur; x = f.from[0] + (f.x - f.from[0]) * q; y = f.from[1] + (f.y - f.from[1]) * q;
          const H = big ? 1.25 : 0.65; h = SEA_Z + (floorH - SEA_Z) * q + H * 4 * q * (1 - q);
          pitch = Math.atan2(H * 4 * (1 - 2 * q) / dur, Math.hypot(f.x - f.from[0], f.y - f.from[1]) / dur);
          e.sh.visible = onR || q > 0.3; e.sh.position.copy(W(f.x, f.y, onR ? 0.008 : SEA_Z + 0.003)); e.sh.scale.setScalar(0.35 + 0.65 * q); e.sh.material.opacity = 0.32;
        } else if (breaks && tt < dur + RAFT.BIG_FLOP) {   // 그 칸에서 펄떡펄떡(점점 세게) → 칸이 부서짐
          const q = (tt - dur) / RAFT.BIG_FLOP, hop = Math.abs(Math.sin(q * Math.PI * 5));
          x = f.x; y = f.y; h = 0.03 + hop * (0.05 + 0.05 * q); pitch = Math.sin(q * 50) * 0.7; roll = Math.PI / 2 * 0.9 + Math.sin(q * 31) * 0.3; head += Math.sin(q * 13) * 0.6;
          e.sh.visible = false;
        } else if (breaks) {   // 구멍으로 바다에 떨어짐
          const q = clamp01((tt - dur - RAFT.BIG_FLOP) / 0.5);
          x = f.x; y = f.y; h = 0.03 - 0.5 * q * q; pitch = -0.6 * q; roll = Math.PI / 2 * 0.9; e.sh.visible = false;
        } else if (onR && tt < dur + back) {   // 안 부서지는 가운데: 펄떡이다
          const q = (tt - dur) / back; x = f.x; y = f.y; h = 0.03 + Math.abs(Math.sin(q * Math.PI * 3)) * 0.06 * (1 - q); pitch = Math.sin(q * 40) * 0.6; e.sh.visible = false;
        } else {   // 다시 바다로 퐁
          const q = clamp01((tt - dur - (onR ? back : 0)) / 0.5); x = f.x + (f.from[0] - f.x) * q * 0.5; y = f.y + (f.from[1] - f.y) * q * 0.5;
          h = floorH + 0.35 * 4 * q * (1 - q) + (SEA_Z - 0.1 - floorH) * q * q; head += Math.PI; pitch = -0.4; e.sh.visible = false;
        }
        e.o.position.copy(W(x, y, h + (big ? 0.07 : 0.02)));
        e.o.rotation.order = 'YZX'; e.o.rotation.set(roll, head, pitch);
      }
      // ---- 파도: 말려 오는 물마루 ----
      for (const w of G.S.waves) {
        if (w.vGone) continue;
        let o = waveObjs.get(w);
        if (!o && w.done) { w.vGone = true; continue; }
        if (!o) {
          const g = new THREE.Group(), crest = new THREE.Mesh(waveGeo, waveMat.clone()); crest.castShadow = false; g.add(crest);
          g.rotation.y = Math.atan2(w.dy, w.dx); raftG.add(g);
          o = { g, crest, doneAt: -1 }; waveObjs.set(w, o);
        }
        if (w.done && o.doneAt < 0) o.doneAt = St;
        const fade = o.doneAt >= 0 ? clamp01(1 - (St - o.doneAt) / 0.5) : 1;
        if (o.doneAt >= 0 && fade <= 0) { raftG.remove(o.g); waveObjs.delete(w); w.vGone = true; continue; }
        const span = (w.dx ? b.y1 - b.y0 : b.x1 - b.x0) + 0.7, mid = w.dx ? bcy : bcx;
        let s, grow;
        if (St < w.go) { const q = clamp01((St - w.t0) / (w.go - w.t0)); s = w.s0 - (w.dy < 0 ? 0.25 : 1.1) * (1 - q);   // 뒤에서 오는 파도는 섬과 하늘에 겹치지 않게 바로 뒤에서 솟음
          grow = 0.25 + 0.75 * q * q; }
        else { s = (w.s ?? (w.s0 + w.span)) + (o.doneAt >= 0 ? (St - o.doneAt) * RAFT.WAVE_SPEED : 0); grow = 1; }
        const crestS = s - RAFT.WAVE_BAND * 0.4;
        const px = w.dx ? w.dx * crestS : mid, py = w.dy ? w.dy * crestS : mid;
        o.g.position.copy(W(px, py, SEA_Z));
        o.crest.scale.set(1, grow * fade * (1 + 0.05 * Math.sin(nowMs / 90)), span);
        o.crest.material.opacity = Math.min(1, fade * 1.4);
        // 물보라: 물마루 끝에서 앞으로 흩날림
        if (St >= w.go - 0.4 && fade > 0.3) {
          const n = Math.random() < dt * 40 ? 2 : 0;
          for (let i = 0; i < n; i++) {
            const a = (rng() - 0.5) * (span - 0.3), sx2 = w.dx ? w.dx * (crestS + 0.08) : mid + a, sy2 = w.dy ? w.dy * (crestS + 0.08) : mid + a;
            spray(sx2, sy2, SEA_Z + 0.2 * grow, w.dx * (0.5 + rng() * 0.4) + (rng() - 0.5) * 0.2, w.dy * (0.5 + rng() * 0.4) + (rng() - 0.5) * 0.2, 0.4 + rng() * 0.5, 0.014 + rng() * 0.01);
          }
        }
      }
      // ---- 파문 ----
      for (const r of G.S.ripples) {
        let o = ripObjs.get(r);
        if (r.done) { if (o) { raftG.remove(o); ripObjs.delete(r); } continue; }
        if (!o) { o = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 64), new THREE.MeshBasicMaterial({ color: '#e6fbff', transparent: true, depthWrite: false })); o.rotation.x = -Math.PI / 2; raftG.add(o); ripObjs.set(r, o); }
        o.scale.setScalar(Math.max(0.01, r.r)); o.position.copy(W(r.x, r.y, 0.018)); o.material.opacity = 0.85 * (1 - r.r / RAFT.RIP_MAX);
      }
      // ---- 떠다니는 판자 ----
      for (const f of G.S.floats) {
        if (!f) continue;
        let m = floatObjs[f.i];
        if (!m) { m = new THREE.Mesh(floatGeo, clayMaterial('wood', U)); m.castShadow = true; m.receiveShadow = true; raftG.add(m); floatObjs[f.i] = m; }
        if (f.gone) { m.visible = false; continue; }
        m.visible = true;
        const born = clamp01((St - f.born) / 0.5), standQ = f.stepT >= 0 ? clamp01((St - f.stepT) / RAFT.FLOAT_STAND) : 0;
        const sinkQ = St >= f.sinkAt ? clamp01((St - f.sinkAt) / RAFT.FLOAT_SINK) : 0;
        const [fh, fgx, fgy] = seaAt(f.x, f.y, tSea);
        const top = FLOAT_TOP - heave + fh - (1 - born) * 0.15 - standQ * 0.02 - sinkQ * 0.14;
        m.position.copy(W(f.x, f.y, top - floatGeo.userData.half));
        const tremble = standQ > 0.7 ? 0.04 * (standQ - 0.7) / 0.3 * Math.sin(nowMs / 30) : 0;
        m.rotation.set(fgy - gy + tremble, f.side === 'F' || f.side === 'B' ? Math.PI / 2 : 0, fgx - gx + sinkQ * 0.3);
        m.material.color.setScalar(1 - standQ * 0.35);
        f.top = top;
      }
      // ---- 고양이 ----
      for (const p of G.S.players) {
        const c = cats[p.kind], o = c.object, tt = St + kinds.indexOf(p.kind) * 0.3;
        o.scale.setScalar(CS);
        if (p.ghost) {
          if (!c.ghosted) toGhost(c);
          const hop = clamp01((St - p.hopT) / 0.55), hz = hop < 1 ? 0.32 * 4 * hop * (1 - hop) : 0;
          o.position.copy(W(p.x, p.y, SEA_Z - 0.16 + 0.025 * Math.sin(nowMs / 320 + kinds.indexOf(p.kind)) + hz));
          o.rotation.set(0, Math.atan2(Math.cos(p.face), -Math.sin(p.face)), 0);
          c.poseMix([[hz > 0 ? 'Jump_Loop' : 'Swim_Idle_Loop', Math.floor(tt * 10) / 10, 1]]);
          c.ring.visible = false; if (c.mark) c.mark.position.copy(W(p.x, p.y, SEA_Z + 0.42 + hz));
          continue;
        }
        const fl = !G.onRaft(p.x, p.y) && G.floatAt(p.x, p.y), base = fl && fl.top !== undefined ? fl.top : 0;
        const sink = p.sinkT >= 0 ? clamp01(p.sinkT / RAFT.SINK_T) : 0;
        o.position.copy(W(p.x, p.y, p.z + base - sink * 0.42 + (sink > 0 ? SEA_Z * Math.min(1, sink * 3) : 0)));
        o.rotation.set(0, Math.atan2(Math.cos(p.face), -Math.sin(p.face)), 0);
        const sp = Math.hypot(p.vx, p.vy);
        let mix;
        if (sink > 0) mix = [['Swim_Idle_Loop', tt, 1]];
        else if (p.stun > 0.2) mix = [['Hit_Knockback', 0.15 + (1 - p.stun) * 0.3, 1]];
        else if (St - (p.pushT ?? -9) < 0.35) mix = [['Punch_Jab', (St - p.pushT) * 1.6, 1]];
        else if (p.z > 0.01) mix = [['Jump_Loop', tt * 0.8, 1]];
        else if (sp > 0.6) mix = [['Jog_Fwd_Loop', tt * 1.2, 1]];
        else if (sp > 0.08) mix = [['Walk_Loop', tt * 1.3, 1]];
        else mix = [['Idle_Loop', tt, 1]];
        c.poseMix(mix.map(([n, t, w]) => [n, Math.floor(t * 12) / 12, w]));
        c.swish?.(St, 1);
        c.ring.visible = sink === 0; c.ring.position.copy(W(p.x, p.y, base + 0.008)); c.ring.scale.setScalar(1 - Math.min(0.5, p.z * 2));
        if (c.mark) c.mark.position.copy(W(p.x, p.y, base + p.z + 0.55 + 0.02 * Math.sin(nowMs / 150)));
      }
      // ---- 휴대폰 버튼 ----
      const me = human && P(human);
      if (btn && me) {
        let mode, fill;
        if (me.ghost) { mode = 'ghost'; fill = 1 - clamp01(me.ghostCd / RAFT.GHOST_CD); }
        else { mode = 'push'; fill = 1 - clamp01(me.pushCD / RAFT.PUSH_CD); }
        if (btn.dataset.mode !== mode) {
          btn.dataset.mode = mode;
          btn.innerHTML = (mode === 'ghost' ? '👻 폴짝<small style="color:#fff">파문</small>' : '냥!') + '<i></i>';
          btn.style.background = mode === 'ghost' ? '#3f8ea6' : COLOR[human];
          jbtn.style.visibility = mode === 'ghost' ? 'hidden' : '';
        }
        const bar = btn.querySelector('i'); if (bar) bar.style.width = `${Math.round(fill * 100)}%`;
      }
      if (team && (phase === 'count' || phase === 'go')) for (const k of kinds) if (LOOK[k].slot != null) team.button(k, buttonsOf(k));
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (St - f.t0) / f.dur; if (q >= 1) { raftG.remove(f.mesh); if (f.mesh.geometry !== sphereG) f.mesh.traverse?.((m) => { if (m.geometry !== sphereG) m.geometry?.dispose(); }); fx.splice(i, 1); } else if (q >= 0) f.update(q, St - f.t0); }
      placeCam(Math.max(0, 1 - (St - shakeT) / 0.4));
      renderer.render(scene, cam);
      flow(phase, { count: Math.max(1, 3 - Math.floor((nowMs - t0) * (team?.speed || 1) / 800)), left: G.S.dur - G.S.t });
      if (mh) mh.draw({ phase, scene: SC?.view, t: G.S.t, left: G.S.dur - G.S.t, count: Math.max(1, 3 - Math.floor((nowMs - t0) * speed / 800)), players: G.S.players.map((p) => ({ kind: p.kind, alive: !p.out && !p.ghost && p.sinkT < 0 })), holder: null, ranking: rank, at: (p) => { const c = cats[p.kind].object.getWorldPosition(V(0, 0, 0)); c.y += 0.52; return c.project(cam); } }); else hud.innerHTML = hudHTML();
      if (!opened) { opened = true; t0 = performance.now(); team?.open?.(); }
      if (phase === 'end' && nowMs - endAt > (team ? 6500 / speed : 3000)) { cleanup(); resolve(rank); return; }
      raf = requestAnimationFrame(frame);
    }
    let raf = requestAnimationFrame(frame);
    const onResize = () => fit();
    addEventListener('resize', onResize);
    function cleanup() {
      miniLoop('raft', false);
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize); removeEventListener('devicemotion', onMotion);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      if (pad) pad.innerHTML = padOld;
    }
    window.__raft = { get G() { return G; }, get phase() { return phase; }, cats, input, scene, R, cam, skip: (sec) => { skipTo = G.S.t + sec; } };
  });
}

/** 바다 뗏목 전용 모양 (CAVE_CSS 위에 덧붙임) */
export const RAFT_CSS = `
#pad .cave-pad .cbtns .rpush{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center}
#pad .cave-pad .cbtns .rpush i{position:absolute;left:0;bottom:0;height:6px;background:#ffe27a}
#pad .cave-pad .cbtns .rpush small{font-size:11px}
`;
