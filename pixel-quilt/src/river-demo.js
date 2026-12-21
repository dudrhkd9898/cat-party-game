// 개울 시험 화면 (2026-12-21): 바다 부품(출렁임·물가 거품·배 뒤 자국) + 우리가 새로 짠 흐름 무늬 + 좌우 분할 · 배 뒤 낮은 카메라.
// 종이배 개울 경주 2판에 쓸 물과 시점을 미리 보고, 그리는 속도를 잼. 배는 지금 규칙(boat-rules.js)의 컴퓨터 고양이가 몲.
// 주소 옵션: ?water=fall(폭포 무늬, 기본)|layer(층 폭포: 폭포 분해 영상의 층을 물길에 그대로)|creek(개울 부품)|paint(칠한 무늬)|ocean(바다만)  ?lsp=층 폭포 무늬 빠르기(m/s)  ?layer=1~8(칠한 무늬의 층 확인)  ?fa= ?fs= ?hard= ?warp= ?border= ?soft=  ?split=1|0  ?pr=화면 점 배율  ?t=초(멈춘 사진용)  ?ui=0  ?seed=
import * as THREE from 'three';
import { createOcean, riverGeometry, WaterTrail, floatOn } from './water/ocean.js';
import { createCreek } from './water/creek.js';
import { createLayerStream } from './water/layerfall.js';
import { createBoat, boatBot, BOAT, creekX, creekHW, creekAng } from './game/boat-rules-v1.js';
import { makePaperBoat } from './boat-game-v1.js';

const Q = new URLSearchParams(location.search);
const water = Q.get('water') || 'fall', split = Q.get('split') !== '0', still = Q.has('t'), T0 = Number(Q.get('t') || 0);
const LEN = BOAT.LEN, Y0 = -5, Y1 = LEN + 9, SC = 0.125;
const W = (x, y, h = 0) => new THREE.Vector3(x, h, -y);
const rapid = (y) => (y > 13.5 && y < 18.5 ? 1 : 0);   // 좁아지는 곳 = 급류

const view = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Number(Q.get('pr')) || Math.min(devicePixelRatio, 1.5));
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();
{ const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#8fc4ea'); gr.addColorStop(0.5, '#d3e9f4'); gr.addColorStop(1, '#eef5f7'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
const sunDir = new THREE.Vector3(-0.45, 0.75, 0.35).normalize();
scene.add(new THREE.HemisphereLight('#dcefff', '#6f8a55', 1.25));
const sun = new THREE.DirectionalLight('#fff3da', 2.0); sun.position.copy(sunDir).multiplyScalar(30); scene.add(sun);

// ---------- 땅: 개울 바닥(자갈) → 모래 둑 → 풀밭. 물가가 얕아야 물가 거품이 생김 ----------
{ const pos = [], col = [], idx = [];
  const bed = new THREE.Color('#8f8a6c'), sand = new THREE.Color('#d9c58f'), grass = new THREE.Color('#7fb04e'), grass2 = new THREE.Color('#6a9c44'), c = new THREE.Color();
  const D = [-9, -4, -1.2, -0.45, -0.16, -0.05, 0.08, 0.3, 0.6];   // 물가에서의 거리(+ = 물 안쪽)
  const hOf = (d) => (d < -0.16 ? 0.07 : d < 0.08 ? 0.07 - ((d + 0.16) / 0.24) * 0.1 : d < 0.6 ? -0.03 - ((d - 0.08) / 0.52) * 0.22 : -0.25);
  const rows = Math.ceil((Y1 - Y0) / 0.2), cols = D.length * 2 + 1;
  for (let i = 0; i <= rows; i++) {
    const y = Y0 + ((Y1 - Y0) * i) / rows, cx = creekX(y), hw = creekHW(y);
    const as = [...D.map((d) => [-(hw - d), d]), [0, hw], ...D.slice().reverse().map((d) => [hw - d, d])];
    as.forEach(([a, d], j) => {
      const n = Math.sin(a * 3.1 + y * 1.7) * 0.5 + 0.5;
      pos.push(cx + a, hOf(d) + (d < -0.3 ? n * 0.05 : 0), -y);
      if (d > 0.12) c.copy(bed).multiplyScalar(0.85 + n * 0.25); else if (d > -0.3) c.copy(sand); else c.copy(grass).lerp(grass2, n);
      col.push(c.r, c.g, c.b);
      if (i && j) { const k = i * cols + j; idx.push(k - cols - 1, k - 1, k - cols, k - cols, k - 1, k); }
    });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  // 둑 꾸밈(회색 기본 도형): 나무·덤불
  const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const leaf = new THREE.MeshLambertMaterial({ color: '#4f8a3a', flatShading: true }), trunk = new THREE.MeshLambertMaterial({ color: '#7c5229' });
  for (let y = Y0; y < Y1; y += 0.9 + rnd() * 1.2) for (const s of [-1, 1]) {
    const x = creekX(y) + s * (creekHW(y) + 0.5 + rnd() * 3), k = rnd();
    if (k < 0.45) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.28 + rnd() * 0.15, 0.9 + rnd() * 0.5, 6), leaf); m.position.copy(W(x, y, 0.75)); scene.add(m); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.4, 5), trunk); t.position.copy(W(x, y, 0.2)); scene.add(t); }
    else if (k < 0.8) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + rnd() * 0.14, 0), leaf); m.position.copy(W(x, y, 0.15)); m.scale.y = 0.7; scene.add(m); }
  }
}

// ---------- 물 ----------
const CREEK = water === 'creek', LAYER = water === 'layer';
// 개울 부품(Water.blend 무늬) + 어두운 바닥(블렌더 원본을 그대로 찍은 모습처럼 바닥이 비치지 않는 짙은 초록 물)
const creek = CREEK ? createCreek({ path: (t) => [creekX(Y0 + t), -(Y0 + t)], len: Y1 - Y0, halfWidth: (t) => creekHW(Y0 + t),
  speed: (t) => 0.4 + 0.5 * rapid(Y0 + t), rough: (t) => rapid(Y0 + t) * 0.6, refract: false, water: Q.get('bed') || '#21423d', waterAlpha: 1, y: 0 }) : null;
if (creek) { scene.add(creek.mesh); const c = document.getElementById('credit'); if (c) c.textContent = '개울 물: Water.blend(CC0) 재질을 코드로 옮김'; }
// 개울 부품의 어두운 물색(#21423d 바탕 + 옅은 청록 무늬)을 바다 부품 쪽 모든 버전에 같이 씀(2026-12-21)
const DARK = {
  albedo: [0.13, 0.26, 0.24], deep: [0.09, 0.2, 0.19], shore: [0.2, 0.36, 0.34], shallowTint: [0.17, 0.32, 0.3],
  sss: [0.1, 0.26, 0.24], sky: [0.5, 0.62, 0.62], shallowGlow: 0.12, colorPatches: 0.2, darkStrength: 0.4, skyReflection: 0.15, sparkle: 0.15, glint: 0.03,
};
let OV = {}; try { OV = JSON.parse(Q.get('ov') || '{}'); } catch (e) { /* 시험용 값 덮어쓰기 ?ov={"glint":0} */ }
// 층 폭포(2026-12-21): 폭포 분해 영상의 층(잡음 → 밀기 → 태우기 → 스크린 → 색 → 닷지 → 노멀 → 변위)을 그대로 쓴 폭포 판을 물길을 따라 길게 눕힌 것.
// 바다 부품과 섞지 않음: 자기 띠 그물과 자기 셰이더. 판 높이에 해당하는 길이(unit)는 물길 폭 × 판의 세로/가로 비율
let avgHW = 0; for (let i = 0; i <= 40; i++) avgHW += creekHW((LEN * i) / 40) / 41;
const stream = LAYER ? createLayerStream({ path: (t) => [creekX(Y0 + t), -(Y0 + t)], len: Y1 - Y0, halfWidth: (t) => creekHW(Y0 + t), unit: avgHW * 2 * (2.5 / 1.6),
  speed: Number(Q.get('lsp') || 0.7), sunDir: sunDir.toArray() }) : null;
if (stream) { scene.add(stream.mesh); const c = document.getElementById('credit'); if (c) c.textContent = '층 폭포: jangafx 폭포 분해 영상(vfx_therapy 소개)의 층 순서를 따라 만듦'; }
const ocean = CREEK || LAYER ? null : createOcean({
  ...DARK, ...OV,
  scale: SC, y: 0,
  geometry: riverGeometry({ t0: Y0, len: Y1 - Y0, center: creekX, halfWidth: creekHW, step: 0.07, over: 0.25 }),
  sea: [[25, 6.5, 0.13, 0.14], [110, 3.4, 0.08, 0.12], [-35, 1.9, 0.045, 0.1], [70, 1.1, 0.02, 0.08]],
  waveFade: [30, 60], scattered: 0.02, shoreFoam: 0.3, shoreWash: 0.05, contactSize: 0.12, depthFadeDist: 5, depthColorDist: 4, shallowOpacity: 0.18,
  sunDir: sunDir.toArray(),
  flow: water === 'fall' ? { style: 'fall', top: [0.075, 0.145, 0.14], bottom: [0.04, 0.085, 0.08], t0: Y0, len: Y1 - Y0, center: creekX, halfWidth: creekHW, unit: 2.2, speedRef: 0.55,
    speed: 0.55, strength: (t) => rapid(t) * 0.6, amount: Number(Q.get('amount') ?? 1), fallSpeed: Number(Q.get('fsp') || 0.3) }
  : water === 'paint' ? { style: 'paint', ramp: ['#102522', '#1a3834', '#26504a', '#3c6d66', '#8fbab0'], t0: Y0, len: Y1 - Y0, center: creekX, halfWidth: creekHW, unit: 2.2, speedRef: 0.55,
    speed: (t) => 0.55 + 0.6 * rapid(t), strength: (t) => rapid(t) * 0.6, amount: Number(Q.get('amount') ?? 1), debug: Number(Q.get('layer') || 0),
    across: Number(Q.get('fa') || 15), along: Number(Q.get('fs') || 1.1), warp: Number(Q.get('warp') || 1.1), hard: Number(Q.get('hard') || 0.7), border: Number(Q.get('border') || 0.6), soft: Number(Q.get('soft') || 0.08) }
  : null,
});
if (ocean) { scene.add(ocean.mesh); const c = document.getElementById('credit'); if (c && water !== 'fall') c.textContent = '바다: BuldiDev "Water for Godot" (CC BY 4.0)을 옮겨 고침'; }

// ---------- 배(지금 규칙의 컴퓨터 고양이가 몲) ----------
const KINDS = ['cheese', 'mack', 'berry', 'tux'];
let seed = Number(Q.get('seed') || 5), B, mem, rocks = new THREE.Group(); scene.add(rocks);
const rockM = new THREE.MeshLambertMaterial({ color: '#8e8a83', flatShading: true });
const boats = [0, 1].map((t) => { const g = makePaperBoat(t); scene.add(g);
  if (CREEK) { creek.addRing({ follow: g, r: 0.22, R: 0.5, k: 0.6 }); return { g, camH: 0 }; }
  if (LAYER) return { g, camH: 0 };
  return { g, float: floatOn(ocean, g, { radius: 0.2, follow: 9, sink: -0.06 }), trail: water === 'fall' ? null : ocean.addTrail(new WaterTrail(g, { scale: SC, width: 0.9, lifetime: 2.4, spread: 2.0, spacing: 0.6, fullSpeed: 9, slowWidth: 0.5 })), camH: 0 }; });
function newRace() {
  B = createBoat([[KINDS[0], KINDS[1]], [KINDS[2], KINDS[3]]], { seed: seed++ }); mem = Object.fromEntries(KINDS.map((k) => [k, {}]));
  rocks.clear();
  for (const r of B.S.rocks) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r.r, 0), rockM); m.position.copy(W(r.x, r.y, r.r * 0.15)); m.scale.y = 0.8; m.rotation.y = r.x * 5; rocks.add(m); }
  boats.forEach((o) => { if (o.trail) { o.trail.points.length = 0; o.trail.last = null; } });
  if (creek) for (const r of B.S.rocks) creek.addRing({ x: r.x, z: -r.y, r: r.r * 0.9, R: r.r * 1.9 + 0.12, k: 0.8 });
}
newRace();
let acc = 0;
function sim(dt) {
  acc += dt;
  while (acc >= 1 / 60) {
    acc -= 1 / 60;
    const inputs = {}; for (const k of KINDS) inputs[k] = boatBot(B, k, mem[k]);
    B.step(1 / 60, inputs); B.S.events.length = 0;
    if (B.S.over) { newRace(); break; }
  }
  for (const b of B.S.boats) {
    const o = boats[b.team]; o.g.position.x = b.x; o.g.position.z = -b.y; o.g.userData.yaw = b.h;
    if (o.float) o.float.update(dt);
    else { o.bob = (o.bob || b.team * 2) + dt; o.g.position.y = 0.035 + Math.sin(o.bob * 2.3) * 0.008; o.g.rotation.set(Math.sin(o.bob * 1.7) * 0.03, b.h, Math.sin(o.bob * 2.1) * 0.03, 'YXZ'); }
  }
}

// ---------- 카메라: 배 뒤 낮은 곳에서 물 흐르는 쪽을 봄 ----------
const cams = [0, 1].map(() => new THREE.PerspectiveCamera(58, 1, 0.05, 80));
function placeCam(cam, x, y, h, back, up, ahead) {
  const f = new THREE.Vector3(-Math.sin(h), 0, -Math.cos(h));
  cam.position.copy(W(x, y, up)).addScaledVector(f, -back);
  cam.lookAt(W(x, y, 0.12).addScaledVector(f, ahead));
}
function follow(dt) {
  for (const b of B.S.boats) { const o = boats[b.team], want = creekAng(b.y + 1.4) * 0.7 + b.h * 0.3; o.camH += (want - o.camH) * Math.min(1, dt * 2.5); placeCam(cams[b.team], b.x, b.y, o.camH, 1.9, 1.0, 1.6); }
  if (!split) { const [a, c] = B.S.boats, y = (a.y + c.y) / 2, sep = Math.abs(a.y - c.y); if (Q.get('cam') === 'top') placeCam(cams[0], creekX(y), y, 0, 0.01, 5.5, 0.01); else placeCam(cams[0], creekX(y), y, creekAng(y + 1.5), 2.0 + sep * 0.6, 1.5 + sep * 0.35, 1.5); }
}

// ---------- 화면 ----------
const ui = document.getElementById('ui');
const link = (k, v, label) => { const p = new URLSearchParams(Q); p.set(k, v); return `<a class="${(Q.get(k) || (k === 'water' ? 'fall' : '1')) === v ? 'on' : ''}" href="?${p}">${label}</a>`; };
if (Q.get('ui') !== '0') ui.innerHTML = `<div>물 ${link('water', 'fall', '폭포 무늬')}${link('water', 'layer', '층 폭포')}${link('water', 'creek', '개울 부품')}${link('water', 'paint', '칠한 무늬')}${link('water', 'ocean', '바다만')}</div><div>화면 ${link('split', '1', '좌우 분할')}${link('split', '0', '하나')}</div><div id="fps">재는 중…</div>`;
if (split) { document.getElementById('split').style.display = 'block'; for (const i of [0, 1]) document.getElementById('tag' + i).style.display = 'block'; }
const fpsEl = document.getElementById('fps');
function fit() { renderer.setSize(innerWidth, innerHeight); }
addEventListener('resize', fit); fit();
let wt = 0;
function water_update(dt) { wt += dt; if (creek) creek.update(dt); else if (stream) stream.update(wt); else ocean.update(dt, cams[0]); }
function drawOne(cam, rect) {
  if (ocean) return ocean.render(renderer, scene, cam, rect);
  if (rect) { renderer.setViewport(rect.x, rect.y, rect.w, rect.h); renderer.setScissor(rect.x, rect.y, rect.w, rect.h); renderer.setScissorTest(true); }
  if (creek) creek.render(renderer, scene, cam); else renderer.render(scene, cam);
  if (rect) { renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); }
}
function draw() {
  const w = innerWidth, h = innerHeight;
  if (split) for (const i of [0, 1]) {
    const cam = cams[i]; cam.aspect = (w / 2) / h; cam.updateProjectionMatrix();
    if (ocean) ocean.uniforms.uEye.value.set(boats[i].g.position.x, boats[i].g.position.z);
    drawOne(cam, { x: i * w / 2, y: 0, w: w / 2, h });
  } else { const cam = cams[0]; cam.aspect = w / h; cam.updateProjectionMatrix(); drawOne(cam); }
}
let last = performance.now(), frames = 0, sum = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  sim(dt); follow(dt); water_update(dt);
  const t0 = performance.now(); draw();
  if (fpsEl) { sum += performance.now() - t0; frames++; if (frames === 40) { const ms = sum / frames; fpsEl.textContent = `그리는 데 ${ms.toFixed(1)}ms (1초에 ${Math.min(999, 1000 / Math.max(ms, 0.1)).toFixed(0)}장까지) · ${renderer.domElement.width}×${renderer.domElement.height}점`; frames = 0; sum = 0; } }
  requestAnimationFrame(frame);
}
if (still) {
  for (let t = 0; t < T0; t += 1 / 30) { sim(1 / 30); follow(1 / 30); water_update(1 / 30); }
  draw(); window.__ready = true;
  window.__time = (n = 5) => { const gl = renderer.getContext(), px = new Uint8Array(4); const one = () => { draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; one(); const t0 = performance.now(); for (let i = 0; i < n; i++) one(); return (performance.now() - t0) / n; };
} else requestAnimationFrame(frame);
window.__river = { ocean, creek, stream, boats, cams, renderer };
