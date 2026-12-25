// 1대3 왕 사냥 미니게임 "덤불 숨바꼭질" 화면 (2판, 2026-12-19: 회색 기본 도형으로 규칙 시험용)
// 규칙은 game/hide-rules.js. 그림은 hide-scene.js(덤불 칸 판). 덤불숲 판은 회색 시험판 그대로.
// 덤불 = 납작한 반구, 낙엽 = 덤불 위의 짙은 뚜껑, 고양이 = 캡슐 + 귀, 왕 = 작은 캡슐 + 둥근 귀, 뿅망치 = 막대 + 원통.
// 진짜 TV + 휴대폰에서는 왕 휴대폰에만 왕 위치가 보이고, 사냥꾼 휴대폰은 가까울수록 진동. 혼자 시험(한 화면)에서는
// 내가 왕이면 숨은 내 자리를 반투명 표시로, 내가 사냥꾼이면 가까움 막대 + 진동(되는 기기만)으로 알려 줌.
// runHideGame()은 말판(board-game.js)에서도 불러 씀: 끝나면 결과(왕 승리 여부, 사냥꾼 찾은 순)를 돌려줌.
import { fxOf, juiceLook } from './juice.js';
import { performance, requestAnimationFrame, cancelAnimationFrame } from './pause.js';
import { miniSfx, miniLoop, createFlow } from './mini-sfx.js';
import { icon, row } from './mini-icons.js';
import { createScenes, frac } from './mini-scenes.js';
import * as THREE from 'three';
import { reach } from './limbs.js';
import { createHide, hideBot, HIDE } from './game/hide-rules.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createMiniHud } from './mini-hud.js';
import { miniCat } from './mini-cat.js';
import { buildHideScene } from './hide-scene.js';
import { createPace } from './mini-pace.js';
import { mix as num } from './pad-view.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES0 = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const PITCH = THREE.MathUtils.degToRad(40);
const W = (x, y, h = 0) => V(x, h, -y);
const BUSH_H = 0.35;
const HAM_PIV = 0.27, HAM_L = Math.hypot(HIDE.HAM_REACH, HAM_PIV - 0.05), HAM_HALF = 0.106 * HAM_L / 0.335, HAM_HIT = -0.14, HAM_LOW = HAM_HALF - Math.sin(HAM_HIT) * HAM_L * 0.94;      // 머리 반길이 · 땅을 칠 때의 자루 기울기와 손 높이(머리 면이 땅에 닿게)
const gray = (v) => new THREE.MeshStandardMaterial({ color: new THREE.Color(v, v, v), roughness: 1, flatShading: true });
const PHASE = {
  day: { name: '☀️ 낮', amb: 1.0, sun: 1.6, bg: 0.62 },
  sunset: { name: '🌇 노을', amb: 0.7, sun: 1.0, bg: 0.5 },
  night: { name: '🌙 밤', amb: 0.08, sun: 0.05, bg: 0.12 },
};

function makeCat(isKing, color) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const s = isKing ? 0.55 : 1, m = color ? new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }) : gray(isKing ? 0.92 : 0.78);
  const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.1 * s, 0.18 * s, 4, 10), m); cap.position.y = 0.19 * s; body.add(cap);
  if (isKing) for (const z of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.015, 14), m); e.rotation.x = Math.PI / 2; e.rotation.z = Math.PI / 2; e.position.set(0, 0.33 * s + 0.04, z * 0.06); body.add(e); }
  else for (const z of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 4), m); e.position.set(0, 0.4, z * 0.05); body.add(e); }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.04 * s, 0.03 * s, 0.03 * s), gray(0.4)); nose.position.set(0.1 * s, 0.26 * s, 0); body.add(nose);
  let ham = null;
  if (!isKing) {
    // 손잡이 끝(어깨) 높이 PIV, 머리까지 HL: 내려치면 머리가 바로 앞 HAM_REACH 의 땅에 닿음
    ham = new THREE.Group(); ham.position.set(0, HAM_PIV, 0); body.add(ham);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, HAM_L, 6), gray(0.55)); stick.rotation.z = -Math.PI / 2; stick.position.x = HAM_L / 2; ham.add(stick);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, HAM_HALF * 2, 12), gray(0.95)); head.position.x = HAM_L; ham.add(head);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { g, body, ham, hamHead: ham || g, hamS: 1 };
}

// team = 여러 명이 휴대폰으로 할 때(board-mini.js 가 줌, 덤불 칸 판). 시연 → 모두 준비하면 again 으로 한 번 더 불러 진짜 판
export async function runHideGame(o) {
  const flow = createFlow('hide', !o.team);
  const { host, pad, king, hunters, human = null, seed = Date.now() & 0xffffff, quick = false, team = null, again = false } = o, grid = o.grid ?? !!team, DEMO = team?.demo && !again, LOOK = team?.look;
  const NAMES = LOOK ? Object.fromEntries([king, ...hunters].map((k) => [k, team.who(k)])) : NAMES0;
  const G = createHide(king, hunters, { seed, dur: quick ? 25 : HIDE.DUR, grid });
  const L = G.S.L;
  const kinds = G.S.players.map((p) => p.kind);
  const amKing = human === king;
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#777;z-index:5';
  host.appendChild(wrap);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  const pace = createPace(() => fit());
  const fit = () => { renderer.setPixelRatio(Math.min(2, devicePixelRatio) * pace.k * (wrap.classList.contains('win') ? 1.6 : 1)); renderer.setSize(wrap.clientWidth, wrap.clientHeight); };
  fit();
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  wrap.appendChild(renderer.domElement);
  const hud = document.createElement('div'); hud.className = 'cave-hud'; wrap.appendChild(hud);
  const mh = team ? createMiniHud(wrap, team, kinds, { demo: DEMO, zoom: 1.6 }) : null; if (mh) hud.remove();
  const tags = document.createElement('div'); tags.style.cssText = 'position:absolute;inset:0;pointer-events:none'; wrap.appendChild(tags);
  const scene = new THREE.Scene(); juiceLook(scene, { dust: '#fdeccd' });
  scene.background = new THREE.Color(0.62, 0.62, 0.62);
  // 덤불 칸 판은 둥근 소품으로 꾸민 마당(hide-scene.js), 덤불숲 판은 회색 시험판 그대로
  const LK = L.grid ? await buildHideScene(scene, L, seed) : null; let { rig, fabrics } = o;
  if (LK && !rig) { const [{ createFabrics }, { loadDollRig }] = await Promise.all([import('./from-quilt/fabric.js'), import('./felt-doll.js')]); fabrics = createFabrics(); rig = await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true }); }
  const field = new THREE.Mesh(new THREE.PlaneGeometry(L.W, L.H), gray(0.7));
  field.rotation.x = -Math.PI / 2; field.receiveShadow = true; if (!LK) scene.add(field);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), gray(0.5)); outer.rotation.x = -Math.PI / 2; outer.position.y = -0.01; outer.receiveShadow = true; if (!LK) scene.add(outer);
  // 뒤쪽 숲 벽(낮은 상자)
  if (!LK) { const b = new THREE.Mesh(new THREE.BoxGeometry(L.W + 0.6, 0.5, 0.3), gray(0.45)); b.position.copy(W(0, L.H / 2 + 0.15, 0.25)); b.castShadow = b.receiveShadow = true; scene.add(b); }
  // 덤불(납작한 반구) + 낙엽 뚜껑
  // 덤불 칸 판: 칸마다 둥근 모서리 네모 덤불(칸 사이 가는 틈). 노을이면 단풍 든 덤불 색으로
  const cellGeo = L.grid ? new RoundedBoxGeometry(HIDE.GRID_CELL * 0.94, BUSH_H, HIDE.GRID_CELL * 0.94, 3, 0.07) : null;
  const cellMat = gray(0.58), autumnMat = gray(0.42);
  const bushes = LK ? LK.cells.map((c) => ({ ...c, leaf: new THREE.Object3D() })) : L.mounds.map((m) => {
    const g = new THREE.Group(); g.position.copy(W(m.x, m.y, 0)); scene.add(g);
    if (L.grid) {
      const box = new THREE.Mesh(cellGeo, cellMat); box.position.y = BUSH_H / 2; box.castShadow = box.receiveShadow = true; g.add(box);
      const leaf = new THREE.Group(); leaf.visible = false; g.add(leaf);
      return { g, leaf, box };
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(m.r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), gray(0.58));
    dome.scale.y = BUSH_H / m.r; dome.castShadow = dome.receiveShadow = true; g.add(dome);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(m.r * 0.78, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), gray(0.3));
    leaf.scale.y = 0.05 / (m.r * 0.78); leaf.position.y = BUSH_H * 0.86; leaf.visible = false; g.add(leaf);
    return { g, leaf };
  });
  for (const b of LK ? [] : L.blocks) {
    if (b.kind === 'pot') {   // 화분 칸: 크기가 다른 원통 화분 셋(기본 도형)
      for (const [dx, dy, r, h] of [[-0.07, 0.06, 0.085, 0.3], [0.08, 0.05, 0.07, 0.24], [0.0, -0.09, 0.06, 0.18]]) {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.75, h, 14), gray(0.88));
        pot.position.copy(W(b.x + dx, b.y + dy, h / 2)); pot.castShadow = pot.receiveShadow = true; scene.add(pot);
      }
      continue;
    }
    const mesh = b.kind === 'log' ? new THREE.Mesh(new THREE.CylinderGeometry(b.r * 0.6, b.r * 0.6, b.r * 2.6, 10), gray(0.48)) : new THREE.Mesh(new THREE.DodecahedronGeometry(b.r, 0), gray(0.5));
    if (b.cell && b.kind === 'rock') { mesh.scale.set(1.15, 2.4, 1.15); mesh.material = gray(0.62); mesh.position.copy(W(b.x, b.y, b.r * 1.1)); }   // 돌 칸: 덤불보다 높은 바위
    else if (b.kind === 'log') { mesh.rotation.z = Math.PI / 2; mesh.position.copy(W(b.x, b.y, b.r * 0.6)); } else { mesh.scale.y = 0.7; mesh.position.copy(W(b.x, b.y, b.r * 0.5)); }
    mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
  }
  const hemi = new THREE.HemisphereLight('#ffffff', '#888888', 1.0); if (!LK) scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(-2, 6, 3); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 0.5, far: 15 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.002;
  if (!LK) scene.add(sun);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const dir = V(0, -Math.sin(PITCH), -Math.cos(PITCH));
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h;
    const Hh = LK ? Math.max(L.H * Math.sin(PITCH) + 1.25, (L.W + 1.5) / asp) : Math.max(L.H * Math.sin(PITCH) + 0.9, (L.W + 0.4) / asp);
    cam.left = -Hh * asp / 2; cam.right = Hh * asp / 2; cam.top = Hh / 2; cam.bottom = -Hh / 2; cam.updateProjectionMatrix();
    const n = performance.now();
    const tgt = V(Math.sin(n / 23) * shake * 0.04, 0.1 + Math.sin(n / 17) * shake * 0.04, 0);
    cam.position.copy(tgt).addScaledVector(dir, -15); cam.up.set(0, Math.cos(PITCH), -Math.sin(PITCH)); cam.lookAt(tgt);
  }
  // ---------- 고양이 ----------
  const cats = {};
  for (const p of G.S.players) {
    const c = makeCat(p.king, LOOK?.[p.kind].color); scene.add(c.g);
    if (LK) {      // 게임 고양이 + 장난감 뿅망치. 왕은 작게, 둥근 생쥐 귀(임시: 생쥐 옷은 사용자가 모델링)
      c.cat = miniCat(rig, fabrics, LOOK ? LOOK[p.kind].kind : p.kind, { size: p.king ? 0.24 : 0.4 }); c.body.children.slice().forEach((q) => { if (q !== c.ham) c.body.remove(q); }); c.body.add(c.cat.root);
      if (p.king) for (const z of [-1, 1]) for (const [r, col, dx] of [[0.052, '#b9a7b8', 0], [0.034, '#f5b3bd', 0.008]]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshLambertMaterial({ color: col })); e.scale.x = 0.4; e.position.set(dx, 0.245, z * 0.062); e.castShadow = true; c.body.add(e); }
      else { c.ham.clear(); const h = LK.hammer(); c.hamS = HAM_L / 0.335; h.rotation.x = Math.PI / 2; c.ham.add(h); c.hamHead = h; c.lan = LK.lantern(); c.lan.position.set(0.10, 0.02, 0.17); c.lan.scale.setScalar(0.8); c.lan.visible = false; c.g.add(c.lan); }
    }
    const lamp = p.king ? null : new THREE.PointLight(LK ? '#ffc98a' : '#ffffff', 0, HIDE.LANTERN_R * 1.5, 1.5);
    if (lamp) { lamp.position.y = 0.6; c.g.add(lamp); }
    const tag = document.createElement('div'); tag.className = 'tag'; tag.style.cssText = 'position:absolute;transform:translate(-50%,-100%);font-size:11px';
    tag.textContent = team ? '' : (p.king ? '🐭 ' : '') + NAMES[p.kind] + (p.kind === human ? '(나)' : ''); tags.appendChild(tag);
    // 기력 막대(이름 아래): 줄어들면 보이고, 가득 차면 숨김. 탈진하면 깜빡임
    const sta = document.createElement('div'); sta.style.cssText = team ? 'width:4.2cqw;height:.8cqw;margin:1.5cqw auto 0;border:.18cqw solid #fff;border-radius:9cqw;overflow:hidden;background:#2a3278;box-shadow:0 0 0 .1cqw #12143a,0 .22cqw 0 .1cqw #12143a' : 'width:34px;height:4px;margin:2px auto 0;background:#222;border:1px solid #111';
    const staIn = document.createElement('div'); staIn.style.cssText = `height:100%;width:100%;background:${team ? 'linear-gradient(180deg, #fff0a0, #ffb52e 50%, #f5761a)' : '#eee'}`; sta.appendChild(staIn); tag.appendChild(sta);
    cats[p.kind] = { ...c, lamp, tag, sta, staIn };
  }
  // 밤 반딧불이 무리(규칙 G.S.ff): 작은 빛 점 7개 + 둘레를 밝히는 점빛
  const ffs = Array.from({ length: HIDE.FF_N }, (_, i) => {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const dots = Array.from({ length: 7 }, (_, j) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshBasicMaterial({ color: LK ? '#ffe98f' : '#ffffff' })); g.add(m); return { m, a: j * 0.9 + i, r: 0.08 + (j % 3) * 0.05, h: 0.42 + (j % 4) * 0.05 }; });
    const light = new THREE.PointLight(LK ? '#ffdf8f' : '#ffffff', 0, HIDE.FF_LIGHT * 1.8, 1.5); light.position.y = 0.5; g.add(light);
    return { g, dots, light, boost: 0 };
  });
  // 칠 자리: 망치를 드는 동안 바로 앞 땅에 원
  const aims = {};
  for (const p of G.S.players) if (!p.king) {
    const m = new THREE.Mesh(new THREE.RingGeometry(HIDE.HAM_R * 0.82, HIDE.HAM_R, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthTest: false }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 5; m.visible = false; scene.add(m); aims[p.kind] = m;
  }
  /** 두 손으로 자루를 쥠 */
  const hold = [V(0, 0, 0), V(0, 0, 0)]; function grip(c) { c.g.updateMatrixWorld(true); ['l', 'r'].forEach((s, i) => { hold[i].set(i ? 0.135 : 0.095, 0, 0); c.ham.localToWorld(hold[i]); reach(c.cat.doll.B, s, hold[i]); }); }
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthTest: false }));
  ghost.renderOrder = 6; ghost.visible = false; scene.add(ghost);
  // ---------- 효과 ----------
  const fx = [];
  function ringFx(x, y, r0, r1, dur = 0.5, op = 1, v = 1, h = 0) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, h + 0.01)); m.renderOrder = 5; m.material.depthTest = false; scene.add(m);
    fx.push({ mesh: m, t0: G.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = (1 - q) * op; } });
  }
  function bits(x, y, h, n, v, spread, vx = 0) {
    const mat = gray(v);
    for (let i = 0; i < n; i++) {
      const m = LK ? LK.leaf() : new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.02), mat); scene.add(m);
      const a = Math.random() * 6.28, s = spread * (0.5 + Math.random()), vy = 0.6 + Math.random() * 0.6;
      fx.push({ mesh: m, t0: G.S.t, dur: 0.9, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * s * tt + vx * tt, y + Math.sin(a) * s * tt, h + vy * tt - 1.6 * tt * tt)); m.rotation.set(tt * 9, tt * 7, 0); } });
    }
  }
  let foundT = -9;
  /** 망치가 닿는 높이: 덤불이면 눌린 덤불 위(앞줄 덤불에 가려지지 않게), 돌·화분 칸이면 그 위, 아니면 땅 */
  function topAt(x, y) { if (!L.grid) return 0; const in_ = (m) => Math.abs(m.x - x) < 0.2 && Math.abs(m.y - y) < 0.2, i = L.mounds.findIndex(in_); return i >= 0 && !goneT.has(i) ? 0.17 : L.blocks.some(in_) ? 0.34 : 0; }
  /** 뿅망치가 닿은 순간(♪ 뿅): 고리 하나와 눌린 덤불만. 손맛은 망치 자체가 냄(2026-12-24 사용자: 또잉또잉 + 휘두를 때 살짝 커짐 + 아주 잠깐 멈춤) */
  function bonkFx(e) {
    { const f = fxOf(scene), o = W(e.x, e.y, topAt(e.x, e.y) + 0.06); f.puff(o, 7, 0.4, { k: 1 }); if (e.hit) f.impact(o.setY(o.y + 0.12), 0.45, 1.3); else if (e.bush >= 0) f.pop(o, 6, 0.4, { c: G.S.phase === 'day' ? ['#7fbf72', '#a8d98a'] : ['#f0a050', '#e87850'], s: 0.05 }); }
    ringFx(e.x, e.y, HIDE.HAM_R * 0.6, HIDE.HAM_R * 1.25, 0.35, 1, 1, topAt(e.x, e.y));
    if (e.bush >= 0) { wobble.set(e.bush, G.S.t); slam.set(e.bush, G.S.t); }
  }
  function windSweep(clear) {
    for (let i = 0; i < (clear ? 70 : 35); i++) {
      const m = LK ? LK.leaf() : new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.008, 0.025), gray(0.3)); scene.add(m);
      const y = (Math.random() - 0.5) * L.H, h = 0.2 + Math.random() * 0.5, d = Math.random() * 0.6, sp = 4 + Math.random() * 2;
      fx.push({ mesh: m, t0: G.S.t, dur: 1.8, update: (q, tt) => { const x = -L.W / 2 - 1 + (tt - d) * sp; m.visible = tt > d; m.position.copy(W(x, y + Math.sin(tt * 5 + i) * 0.1, h + Math.sin(tt * 7 + i) * 0.08)); m.rotation.set(tt * 8, tt * 5, i); } });
    }
  }
  const wobble = new Map(), goneT = new Map();   // goneT: 칸 판에서 사라진 덤불이 사라지기 시작한 때
  let shakeT = -9, stop = 0, popText = null; const slam = new Map();   // stop: 맞힌 순간 모두 잠깐 멈춤(초) · slam: 망치에 눌린 덤불
  const pop = (text, ms = 1300) => { if (mh) { mh.pop(text); return; } popText = { text, at: performance.now(), ms }; };
  // ---------- 조작 ----------
  const input = { fire: false };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if ((k === 'k' || k === 'j' || k === ' ' || k === 'enter') && down) { input.fire = true; e.preventDefault(); }
    if (down) keys.add(k); else keys.delete(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => { if (!e.repeat) onKey(e, true); }, ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const padOld = pad?.innerHTML;
  if (team) { /* 조작은 휴대폰(team.read)에서 */ } else if (human) {
    pad.innerHTML = `<div class="cave-pad"><div class="stick"><div class="knob"></div></div>
      <div class="cbtns">${amKing ? '<p class="chint" style="max-width:130px">🐭 덤불에 숨기! 노을에는 낙엽 덮인 덤불에서 움직이면 바스락</p>' : '<button class="cpush" style="background:#888">뿅!<small style="color:#fff">망치</small></button><div class="hcharge" title="가까움"><div></div></div>'}</div>
      <div class="hsta" title="기력" style="${amKing ? 'display:none;' : ''}height:10px;border:3px solid #11131a;background:#11131a;margin:4px 0"><div style="height:100%;width:100%;background:#eee"></div></div>
      <p class="chint">${NAMES[human]} · 기력이 바닥나면 탈진 · <b>${amKing ? '👑 생쥐 왕: 덤불에 숨기' : `사냥꾼: 뿅망치로 왕을 ${HIDE.FINDS}번 찾기 · 막대가 찰수록 가까움`}</b> · 키보드: 방향키${amKing ? '' : ', K'}</p></div>`;
  } else pad.innerHTML = '<h3>관전 중</h3><p>컴퓨터 고양이들이 겨뤄요</p>';
  const stick = pad?.querySelector('.stick'), knob = pad?.querySelector('.knob'), btn = pad?.querySelector('.cpush'), nearBar = pad?.querySelector('.hcharge div'), padSta = pad?.querySelector('.hsta div');
  let stickId = null, sx = 0, sy = 0;
  const stickMove = (e) => {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    sx = dx; sy = -dy; knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  };
  if (stick) {
    stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch {} stickMove(e); e.preventDefault(); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) stickMove(e); });
    const end = (e) => { if (e.pointerId === stickId) { stickId = null; sx = sy = 0; knob.style.transform = ''; } };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  }
  if (btn) btn.addEventListener('pointerdown', (e) => { input.fire = true; e.preventDefault(); });
  let lastBuzz = 0;
  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  const speed = team?.speed || 1, buzzT = {}; let opened = false;
  /** 휴대폰: 사냥꾼은 조이스틱과 뿅망치(지치면 남은 시간), 숨은 왕은 조이스틱과 자기만 보는 지도 */
  function padOf(p) {
    if (!p.king) { team.button(p.kind, [p.exh > 0 ? { mode: 'tired', left: p.exh, of: HIDE.HAM_STOP + HIDE.HUNT_EXH } : { mode: 'ham' }], { role: '사냥꾼' }); return; }
    team.button(p.kind, [], { role: '생쥐 왕' }); const c = Array(L.nx * L.ny).fill('0'), at = (q) => Math.round(q.x / HIDE.GRID_CELL + (L.nx - 1) / 2) + L.nx * Math.round(q.y / HIDE.GRID_CELL + (L.ny - 1) / 2), f = (q) => [+(q.x / L.W + 0.5).toFixed(3), +(q.y / L.H + 0.5).toFixed(3)];
    for (const m of L.mounds) if (!m.gone) c[at(m)] = '1'; for (const b of L.blocks) c[at(b)] = '2';
    team.map(p.kind, { nx: L.nx, ny: L.ny, c: c.join(''), me: f(p), foe: G.S.players.filter((q) => !q.king).map(f) });
  }
  let phase = DEMO ? 'demo' : 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0;
  const light = { amb: 1, sun: 1.6, bg: 0.62 };
  const hudHTML = () => {
    const t = G.S.t, left = Math.max(0, G.S.dur - t);
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((performance.now() - t0) / 800))}</div>`
      : phase === 'go' && t < HIDE.HEAD ? `<div class="cbig" style="font-size:26px">🐭 왕이 숨는 중… ${Math.ceil(HIDE.HEAD - t)}</div>`
      : popText && performance.now() - popText.at < popText.ms ? `<div class="cbig" style="font-size:24px">${popText.text}</div>` : '';
    const marks = Array.from({ length: HIDE.FINDS }, (_, i) => `<span style="opacity:${i < G.S.finds ? 1 : 0.25}">🔨</span>`).join('');
    let end = '';
    if (phase === 'end') {
      const r = G.result();
      end = `<div class="cend"><div>${r.kingWin ? `👑 ${NAMES[king]} 왕 승리! ${r.total}번만 들킴` : `사냥꾼 승리! ${HIDE.FINDS}번 찾음`}</div>${r.hunters.map((k) => `<div>${NAMES[k]} 찾기 ${r.tags[k]}</div>`).join('')}</div>`;
    }
    return `<div class="ctop"><b>덤불 숨바꼭질</b><span>${PHASE[G.S.phase].name}</span><span class="hscore">${marks}</span><span class="ctime">${left.toFixed(0)}초</span></div>${big}${end}`;
  };
  const tmp = V(0, 0, 0);
  // 시연 장면
  const on = (x, y, h = 0.2) => () => frac(W(x, y, h).project(cam)), KG = () => G.S.players[0]; let gone = null, hx = null;
  const SC = createScenes(DEMO ? team : null, [
    { s: '왕이 움직이면 덤불이 꿈틀대요', set: () => { G.S.t = Math.max(G.S.t, HIDE.HEAD); const m = L.mounds.filter((q) => !q.gone).sort((a, b) => Math.hypot(a.x - 0.6, a.y) - Math.hypot(b.x - 0.6, b.y))[0]; Object.assign(KG(), { x: m.x, y: m.y }); }, input: (k, q) => (k === king ? { x: Math.sin(G.S.t * 2.2), y: 0 } : q), see: (e) => e.type === 'rustle' && G.S.t > HIDE.HEAD + 1.2 && on(e.x, e.y), max: 7 },
    { s: '뿅망치로 3번 맞히면 사냥꾼 승리', set: () => { hx = hunters[0]; const p = G.S.players.find((q) => q.kind === hx), k = KG(); Object.assign(p, { x: k.x - HIDE.HAM_REACH, y: k.y, vx: 0, vy: 0, face: 0, sta: HIDE.HAM_STA, exh: 0, daze: 0 }); k.safe = 0; }, input: (k, q) => (k === king ? {} : k === hx ? { x: 0, y: 0, face: Math.atan2(KG().y - G.S.players.find((p) => p.kind === hx).y, KG().x - G.S.players.find((p) => p.kind === hx).x), push: true } : { ...q, push: false }), see: (e) => { if (e.type === 'gust') gone = e.gone; return e.type === 'find' && on(e.x, e.y); } },
    { s: '찾을 때마다 덤불이 줄어요', input: (k, q) => ({ ...q, push: false }), now: (t) => { const m = gone && L.mounds[gone[0]]; return t > 1.4 && (m ? on(m.x, m.y) : true); } },
    { s: '60초를 버티면 왕 승리', input: (k, q) => ({ ...q, push: false }), now: (t) => t > 1.2 && (() => on(KG().x, KG().y)()) },
  ]);
  return new Promise((resolve) => {
    function frame() {
      pace.tick(performance.now());
      const nowMs = performance.now(); const dt = Math.min(0.1, (nowMs - last) / 1000) * speed; last = nowMs;
      if (team?.stop) { cleanup(); return; }
      if (phase === 'count' && nowMs - t0 > 2400 / speed) phase = 'go';
      if (phase === 'demo') { const [n, all] = team.ready(); if (n >= all || ((!SC || SC.done) && nowMs - t0 > team.demo * 1000 / speed)) { team.begin(); runHideGame({ ...o, seed: seed + 1, again: true }).then(resolve); cleanup(); return; } }
      if (team && !DEMO && phase !== 'end') for (const p of G.S.players) if (LOOK[p.kind].slot != null) { padOf(p); if (phase === 'count') team.read(p.kind); }
      if (phase === 'go' || phase === 'demo') {
        const held = Math.min(stop, dt); stop -= held; acc += (SC ? SC.tick(dt) : dt) * (1 - held / Math.max(dt, 1e-6));
        while (acc >= 1 / 60) {
          if (SC?.hold) { acc = 0; break; }
          acc -= 1 / 60;
          const inputs = {};
          for (const k of kinds) {
            const r = phase === 'go' && team ? team.read(k) : null;
            if (r) inputs[k] = { x: r.x, y: r.y, push: r.act || r.swing };
            else if (k === human) {
              let x = sx, y = sy;
              if (keys.has('arrowleft') || keys.has('a')) x = -1; if (keys.has('arrowright') || keys.has('d')) x = 1;
              if (keys.has('arrowup') || keys.has('w')) y = 1; if (keys.has('arrowdown') || keys.has('s')) y = -1;
              inputs[k] = { x, y, push: input.fire }; input.fire = false;
            } else inputs[k] = hideBot(G, k, mem[k]);
            if (SC) inputs[k] = SC.input(k, inputs[k]);
          }
          G.step(1 / 60, inputs);
          for (const e of G.S.events) {
            miniSfx('hide', e, G.S); SC?.on(e);
            if (team && !DEMO) { if (e.type === 'find') { team.buzz(king, [120, 60, 120]); team.buzz(e.who, [40, 30, 80]); } if (e.type === 'tired') team.buzz(e.who, 150); }
            if (e.type === 'tired' && e.who === human) pop('탈진!', 900);
            if (e.type === 'bonk') bonkFx(e);
            if (e.type === 'rustle') { wobble.set(e.bush, G.S.t); if (e.leaf) bits(e.x, e.y, BUSH_H, 4, 0.3, 0.25); }
            if (e.type === 'meow') { ringFx(e.x, e.y, e.r * 0.3, e.r, 1.2, 0.9); pop('🐭 찍~', 1100); }
            if (e.type === 'find') { bits(e.x, e.y, 0.2, 12, 0.95, 0.5); shakeT = G.S.t; stop = 0.07; foundT = G.S.t; if (LK) { cats[G.S.players[0].kind].cat.doll.feel?.('wow', 1.4); cats[e.who]?.cat.doll.feel?.('joy', 1.8); } pop(`🔨 ${NAMES[e.who]} 찾았다! ${e.n}/${HIDE.FINDS}`, 1500); }
            if (e.type === 'phase') mh?.flash(e.phase === 'sunset' ? 'dusk' : 'moon');
            if (e.type === 'phase') pop(e.phase === 'sunset' ? (L.grid ? '🌇 노을: 단풍 든 덤불이 바람에 하나둘 사라져요' : '🌇 노을: 바람에 낙엽이 덤불을 덮어요') : (L.grid ? '🌙 밤: 바람은 계속, 랜턴과 반딧불이로 찾아요' : '🌙 밤: 큰 바람이 낙엽을 날리고 랜턴만 보여요'), 2000);
            if (e.type === 'gust') { windSweep(e.clear); for (const i of e.gone || []) { const m = L.mounds[i]; goneT.set(i, G.S.t); bits(m.x, m.y, BUSH_H, 10, 0.42, 0.35, 1.2); } }
            if (e.type === 'flash') { wobble.set(e.bush, G.S.t); ringFx(e.x, e.y, 0.1, 0.7, 0.6, 1); const f = G.S.ff.findIndex((q) => q.flashAt === G.S.t); if (f >= 0) ffs[f].boost = 1; }
          }
          G.S.events.length = 0;
          if (G.S.over && DEMO) break;
          if (G.S.over) { phase = 'end'; endAt = nowMs; break; }
        }
      }
      // 빛: 낮/노을/밤으로 천천히 바뀜
      const P = PHASE[G.S.phase], f = Math.min(1, dt * 2);
      for (const key of ['amb', 'sun', 'bg']) light[key] += (P[key] - light[key]) * f;
      if (LK) LK.time(G.S.phase, f); else { hemi.intensity = light.amb; sun.intensity = light.sun; scene.background.setScalar(light.bg); }
      // 덤불 흔들림·낙엽
      if (L.grid) {
        for (const [i, t0] of goneT) { const q = clamp01((G.S.t - t0) / 0.8), b = bushes[i]; b.g.scale.set(1 - q * 0.9, Math.max(0.02, 1 - q), 1 - q * 0.9); if (q >= 1) b.g.visible = false; }
        const mat = G.S.phase === 'day' ? cellMat : autumnMat; for (const b of bushes) if (LK) { b.green.visible = G.S.phase === 'day'; b.fall.visible = !b.green.visible; } else b.box.material = mat;
      }
      bushes.forEach((b, i) => { const t = wobble.get(i); const q = t === undefined ? 1 : clamp01((G.S.t - t) / 0.6); b.g.rotation.z = (1 - q) * 0.12 * Math.sin(q * 30); b.g.rotation.x = (1 - q) * 0.08 * Math.cos(q * 26); b.lf = (b.lf || 0) + (L.mounds[i].leaf - (b.lf || 0)) * Math.min(1, dt * 3); const lf = b.lf; b.leaf.visible = lf > 0.05; b.leaf.scale.x = b.leaf.scale.z = 0.2 + 0.8 * lf; });
      // 사냥꾼이 선 덤불은 눌려서 몸이 보임(숨은 왕은 눌리지 않음)
      if (LK) bushes.forEach((b, i) => { if (goneT.has(i)) return; const m = L.mounds[i], on = G.S.players.some((p) => !p.king && Math.abs(p.x - m.x) < 0.27 && Math.abs(p.y - m.y) < 0.27); b.sq = (b.sq ?? 1) + ((on ? 0.45 : 1) - (b.sq ?? 1)) * Math.min(1, dt * 14); const s = G.S.t - (slam.get(i) ?? -9), y = Math.max(0.16, b.sq * (s < 0.7 ? 1 - 0.55 * Math.exp(-7 * s) * Math.cos(s * 24) : 1)); b.g.scale.set(1 + (1 - y) * 0.16, y, 1 + (1 - y) * 0.16); });
      // 반딧불이
      ffs.forEach((o, i) => {
        const f = G.S.ff[i]; o.g.visible = !!f;
        if (!f) return;
        o.boost = Math.max(0, o.boost - dt * 1.5);
        o.g.position.copy(W(f.x, f.y, 0));
        const tt = nowMs / 1000;
        for (const d of o.dots) { const r = d.r * (1 + o.boost * 3); d.m.position.set(Math.cos(tt * 1.3 + d.a) * r, d.h + Math.sin(tt * 2.1 + d.a * 2) * 0.04 + o.boost * 0.2, Math.sin(tt * 1.1 + d.a) * r); d.m.scale.setScalar(0.7 + 0.5 * Math.abs(Math.sin(tt * 3 + d.a)) + o.boost); }
        o.light.intensity = 0.9 + o.boost * 3;
      });
      // 고양이
      const k = G.S.players[0], night = G.S.phase === 'night';
      const rect = wrap.getBoundingClientRect();
      for (const p of G.S.players) {
        const c = cats[p.kind];
        const jq = p.king ? (G.S.t - p.jumpT) / HIDE.JUMP_T : 9;
        const lift = jq >= 0 && jq < 1 ? 4 * 0.5 * jq * (1 - jq) : 0;
        c.g.position.copy(W(p.x, p.y, lift)); c.g.rotation.y = p.face;
        const show = p.king ? G.kingShown() || (amKing && !p.hidden) : true;
        c.g.visible = show;
        if (p.king) { const h = G.S.t - foundT, y = h < 0 || h > 0.8 ? 1 : h < 0.001 || stop > 0 ? 0.28 : 1 - 0.72 * Math.exp(-9 * h) * Math.cos(h * 26); c.body.scale.set(1 + (1 - y) * 0.7, y, 1 + (1 - y) * 0.7); c.body.position.y = h >= 0 && h < 0.12 ? topAt(p.x, p.y) * (1 - h / 0.12) : 0; }
        c.body.rotation.x = p.daze > 0 ? Math.sin(nowMs / 60) * 0.15 : p.exh > 0 ? 0.35 + Math.sin(nowMs / 90) * 0.06 : 0;   // 탈진: 앞으로 숙이고 헐떡임
        if (c.ham) {
          // 뿅망치(2026-12-24 사용자): 세워서 납작한 면으로 침. 번쩍 들며 살짝 커짐 → 규칙이 맞힌 순간(HAM_WIND)에 쾅 → 아주 잠깐 멈춤 STICK → 머리가 또잉또잉(눌렸다 늘었다) → 다시 둘러멤
          if (c.cat && (p.exh > 0 || (G.S.t - p.hamT >= 0 && G.S.t - p.hamT < 0.5)) && !(p.daze > 0) && !(c.cat.doll.object.wish?.name === 'joy')) c.cat.doll.feel?.(p.exh > 0 ? 'fluster' : 'glare', 0.3);      // 지치면 당황, 내리칠 때 노려봄
          const ht = G.S.t - p.hamT, T1 = HIDE.HAM_WIND, SLAM = 0.05, STICK = 0.06, hb = ht - T1, b = Math.max(0, hb - STICK), REST = 0.62, UP = 2.0, BIG = 1.3, sm = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
          if (ht >= 0 && hb < 0) c.base = topAt(p.x + Math.cos(p.face) * HIDE.HAM_REACH, p.y + Math.sin(p.face) * HIDE.HAM_REACH);
          const low = HAM_LOW + HAM_HALF * (BIG - 1) + (c.base || 0); let ang = REST, piv = HAM_PIV, flat = 0, lean = 0, big = 1, sq = 0, fwd = 0;
          if (ht >= 0 && ht < T1 - SLAM) { const u = 1 - (1 - ht / (T1 - SLAM)) ** 2; ang = REST + (UP - REST) * u; piv = HAM_PIV + 0.07 * u; lean = 0.16 * u; big = 1 + (BIG - 1) * u; flat = -0.18 * Math.sin(Math.PI * u); }
          else if (ht >= 0 && hb < 0) { const u = 1 + hb / SLAM; ang = UP + (HAM_HIT - UP) * u * u; piv = HAM_PIV + 0.07 - (HAM_PIV + 0.07 - low) * u; lean = 0.16 - 0.5 * u; fwd = u; big = BIG; flat = -0.22 * u; }      // 내려오는 동안 길쭉
          else if (hb >= 0 && b < 0.62) {
            const u = sm((b - 0.24) / 0.3), w = b * 34; flat = 0.58 * Math.exp(-4.6 * b) * Math.cos(w); big = BIG + (1 - BIG) * u; sq = Math.exp(-9 * b);
            ang = HAM_HIT + 0.16 * Math.exp(-5 * b) * Math.sin(w) + (REST - HAM_HIT) * u; piv = low - HAM_HALF * BIG * flat * (1 - u) + (HAM_PIV - low) * u; lean = -0.34 * (1 - u); fwd = 1 - u;
          }
          // ang·piv 는 화면 세계의 기울기와 손 높이: 몸이 기울어도 머리가 딱 칠 자리(HAM_REACH)에 닿게 되돌려 놓음
          const hx = fwd * (HIDE.HAM_REACH - HAM_L * (1 + (BIG - 1) * 0.45) * Math.cos(HAM_HIT)), cl = Math.cos(lean), sl = Math.sin(lean); c.ham.rotation.z = ang - lean; c.ham.position.set(hx * cl + piv * sl, piv * cl - hx * sl, 0); const wide = 1 + (big - 1) * 0.45; c.hamHead.scale.set(wide, big * (1 + 0.45 * flat), big * (1 - flat)).multiplyScalar(c.hamS); c.body.rotation.z = lean; if (c.cat) c.cat.root.scale.y = 1 - 0.12 * sq;
          if (ht > T1 * 0.4 && hb < 0.02) { const h = c.hamHead; c.g.updateMatrixWorld(true); c.trB ??= new THREE.Object3D(); c.trB.position.copy(new THREE.Box3().setFromObject(h).getCenter(new THREE.Vector3())); c.trB.updateMatrixWorld(); fxOf(scene).trail(c.trB, 0.07, '#ff8f8a', { every: 0.012, a: 0.4, d: 0.2 }); }      // 망치 머리의 잔상
          const aim = aims[p.kind]; aim.visible = ht >= 0 && ht < HIDE.HAM_WIND;
          if (aim.visible) aim.position.copy(W(p.x + Math.cos(p.face) * HIDE.HAM_REACH, p.y + Math.sin(p.face) * HIDE.HAM_REACH, (c.base || 0) + 0.012));
        }
        if (c.cat) { const T = nowMs / 1000 + kinds.indexOf(p.kind) * 0.3, sp = c.px == null ? 0 : Math.hypot(p.x - c.px, p.y - c.py) / Math.max(dt, 1e-3); c.sp = (c.sp || 0) * 0.7 + sp * 0.3; c.px = p.x; c.py = p.y; if (!(c.ham && G.S.t - p.hamT - HIDE.HAM_WIND < 0.06 && G.S.t - p.hamT >= HIDE.HAM_WIND)) c.cat.act(p.daze > 0 ? [['Hit_Knockback', 0.3, 1]] : c.sp > 0.15 ? [['Jog_Fwd_Loop', T * 1.25, 1]] : [['Idle_Loop', T, 1]], T); if (c.lan) c.lan.visible = night; if (c.ham && !c.cat.doll.half) grip(c); }
        if (c.lamp) c.lamp.intensity += ((night ? 1.8 : 0) - c.lamp.intensity) * f;
        c.tag.style.display = show ? '' : 'none';
        const sq = p.king ? 1 : p.sta / HIDE.HAM_STA;
        c.sta.style.visibility = !p.king && (sq < 0.999 || p.exh > 0) ? 'visible' : 'hidden';
        c.staIn.style.width = `${Math.round(sq * 100)}%`;
        c.staIn.style.background = p.exh > 0 ? (Math.floor(nowMs / 150) % 2 ? '#8a3350' : '#ff7a72') : team ? 'linear-gradient(180deg, #fff0a0, #ffb52e 50%, #f5761a)' : '#eee';
        if (p.kind === human && padSta) { padSta.style.width = `${Math.round(sq * 100)}%`; padSta.style.background = p.exh > 0 ? '#666' : '#eee'; }
        if (show) { tmp.copy(W(p.x, p.y, lift + (p.king ? 0.3 : 0.5))).project(cam); c.tag.style.left = `${(tmp.x * 0.5 + 0.5) * rect.width}px`; c.tag.style.top = `${(-tmp.y * 0.5 + 0.5) * rect.height}px`; }
      }
      ghost.visible = !!(amKing && !G.kingShown());
      if (ghost.visible) ghost.position.copy(W(k.x, k.y, 0.45));
      if (human && !amKing && nearBar) {
        const nv = G.near(human);
        nearBar.style.width = `${Math.round(nv * 100)}%`;
        nearBar.style.background = nv > 0.66 ? '#fff' : nv > 0.33 ? '#bbb' : '#777';
        const gap = nv > 0.66 ? 300 : nv > 0.33 ? 600 : nv > 0.05 ? 1100 : 0;
        if (phase === 'go' && gap && nowMs - lastBuzz > gap) { lastBuzz = nowMs; try { navigator.vibrate?.(20 + nv * 60); } catch {} }
      }
      for (let i = fx.length - 1; i >= 0; i--) { const fe = fx[i], q = (G.S.t - fe.t0) / fe.dur; if (q >= 1) { scene.remove(fe.mesh); fx.splice(i, 1); } else fe.update(q, G.S.t - fe.t0); }
      placeCam(Math.max(0, 1 - (G.S.t - shakeT) / 0.4));
      renderer.render(scene, cam);
      if (team && phase === 'go') for (const q of hunters) if (LOOK[q].slot != null) { const nv = G.near(q), gap = nv > 0.66 ? 300 : nv > 0.33 ? 600 : nv > 0.05 ? 1100 : 0; if (gap && nowMs - (buzzT[q] || 0) > gap) { buzzT[q] = nowMs; team.buzz(q, Math.round(20 + nv * 60)); } }
      flow(phase, { count: Math.max(1, 3 - Math.floor((nowMs - t0) * (team?.speed || 1) / 800)), left: G.S.dur - G.S.t });
      if (mh) {
        mh.draw({ phase, scene: SC?.view, t: G.S.t, left: G.S.dur - G.S.t, note: `${icon({ day: 'sun', sunset: 'dusk', night: 'moon' }[G.S.phase])}&nbsp;${row(G.S.finds, HIDE.FINDS, 'hammer')}`, count: Math.max(1, 3 - Math.floor((nowMs - t0) * speed / 800)), players: G.S.players.map((p) => ({ kind: p.kind, alive: true, hidden: p.king && !G.kingShown() })), ranking: phase === 'end' ? G.result() : null,
          at: (p) => { const q = G.S.players.find((r) => r.kind === p.kind); return V(0, 0, 0).copy(W(q.x, q.y, q.king ? 0.34 : 0.56)).project(cam); } });
        if (!opened) { opened = true; t0 = performance.now(); team.open(); }
      } else hud.innerHTML = hudHTML();
      if (phase === 'end' && nowMs - endAt > (team ? 6500 / speed : 3200)) { cleanup(); resolve(G.result()); return; }
      raf = requestAnimationFrame(frame);
    }
    let raf = requestAnimationFrame(frame);
    const onResize = () => fit();
    addEventListener('resize', onResize);
    function cleanup() {
      miniLoop('hide', false);
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      if (pad) pad.innerHTML = padOld;
    }
    window.__hide = { LK, scene, renderer, cam, get phase() { return phase; }, G, cats, input };
  });
}
