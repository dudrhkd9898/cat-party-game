// 개울 부품 시험 화면: 굽은 개울 + 돌판 바닥 + 둥근 돌(물결 고리) + 연잎 + 급류 구간 + 떠내려가는 종이배
// 주소 옵션: ?cam=game|persp|top  ?refract=0(바닥 비침 끔)  ?layer=all|glass|streak|speck|lines|edge|ring  ?ui=0  ?t=초(멈춘 사진)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createCreek } from './water/creek.js';

const Q = new URLSearchParams(location.search);
if (Q.get('ref')) { const { runCreekRef } = await import('./creek-ref.js'); await runCreekRef(Q); throw new Error('ref'); }
const camMode = Q.get('cam') || 'game', refract = Q.get('refract') !== '0', layer = Q.get('layer') || 'all';
const still = Q.has('t'), T0 = Number(Q.get('t') || 0);

// ---- 물길 ----
const LEN = 32;
const cx = (t) => 0.85 * Math.sin(t / 4.3) + 0.45 * Math.sin(t / 2.0 + 1.0);
const hwF = (t) => 1.1 + 0.25 * Math.sin(t / 3.1 + 0.5) - 0.3 * bump(t, 15, 21);
function bump(t, a, b) { const k = 1.5; return Math.min(smooth((t - a) / k), smooth((b - t) / k)); }
function smooth(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
const roughF = (t) => bump(t, 15, 21);                 // 급류 구간
const speedF = (t) => 0.3 + 0.55 * roughF(t);         // m/s
const path = (t) => [cx(t), -t];

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#bfe3f2');

const SUN = new THREE.Vector3(-0.35, 0.8, 0.45).normalize();
scene.add(new THREE.HemisphereLight('#e8f6ff', '#5d7a46', 1.1));
const sun = new THREE.DirectionalLight('#fff4dc', 1.9); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 }); sun.shadow.bias = -0.0015;
scene.add(sun, sun.target);

// ---- 개울 ----
const creek = createCreek({ path, len: LEN, halfWidth: hwF, speed: speedF, rough: roughF, refract, y: 0, hash: Q.get('hash') || 'new' });
scene.add(creek.mesh);
{ // 층만 따로 보기
  const U = creek.uniforms, only = { streak: 'uStreak', speck: 'uSpeck', lines: 'uLines', edge: 'uEdge', ring: 'uRingK' };
  if (layer !== 'all') { for (const k of Object.values(only)) U[k].value = 0; U.uGlint.value = 0; U.uFoam.value = 0; if (only[layer]) U[only[layer]].value = 1; if (layer === 'glint') U.uGlint.value = 1; }
}

// ---- 땅: 물길에서 떨어진 거리로 바닥(돌판)과 둑(풀) ----
function nearest(x, z) {   // 가운데 선에서의 가로 거리와 t (z = -t 이므로 t 를 z 로 시작해 몇 번 고침)
  let t = -z;
  for (let k = 0; k < 4; k++) { const tx = (cx(t + 0.01) - cx(t - 0.01)) / 0.02; t += ((x - cx(t)) * tx - (z + t)) / (1 + tx * tx); }
  const tx = (cx(t + 0.01) - cx(t - 0.01)) / 0.02;
  return { t, a: (x - cx(t)) / Math.sqrt(1 + tx * tx) };
}
const ground = (() => {
  const X0 = -6, X1 = 6, Z0 = 2, Z1 = -LEN - 2, D = 0.08;
  const nx = Math.round((X1 - X0) / D) + 1, nz = Math.round((Z0 - Z1) / D) + 1;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), wet = new Float32Array(nx * nz);
  const grassA = new THREE.Color('#7fb24e'), grassB = new THREE.Color('#5f9a3c'), mud = new THREE.Color('#8c8466');
  const c = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = X0 + i * D, z = Z0 - j * D, { t, a } = nearest(x, z), hw = hwF(Math.min(LEN, Math.max(0, t)));
    const d = Math.abs(a), u = d / hw;
    let y;
    if (d < hw) y = -0.32 * (1 - u * u) * (0.75 + 0.25 * Math.sin(t * 0.9)) - 0.02;
    else y = -0.02 + 0.2 * smooth((d - hw) / 0.22) + 0.03 * Math.sin(x * 2.1 + z * 1.3);
    if (t < -0.5 || t > LEN + 0.5) y = Math.max(y, 0.18);
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = x / 2.2; uv[k * 2 + 1] = z / 2.2;
    wet[k] = t > -0.5 && t < LEN + 0.5 ? 1 - smooth((d - hw - 0.02) / 0.1) : 0;
    { c.copy(grassA).lerp(grassB, 0.5 + 0.5 * Math.sin(x * 3.1 + z * 2.3) * Math.sin(z * 1.7 - x)); if (d < hw + 0.25) c.lerp(mud, 1 - smooth((d - hw - 0.12) / 0.13)); c.lerp(new THREE.Color('#ffffff'), wet[k]); }
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  const idx = [[], []];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1, g = wet[a] + wet[b] + wet[cc] + wet[d] >= 2 ? 0 : 1;
    idx[g].push(a, b, cc, b, d, cc);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aWet', new THREE.BufferAttribute(wet, 1));
  geo.setIndex([...idx[0], ...idx[1]]);
  geo.computeVertexNormals();
  // 돌판 그림은 물 아래(aWet)에만: 둑과의 경계가 계단 없이 섞이게
  const mat = new THREE.MeshLambertMaterial({ map: slabTexture(), vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aWet; varying float vWet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWet = aWet;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWet;')
      .replace('#include <map_fragment>', 'vec4 sampledDiffuseColor = texture2D( map, vMapUv ); diffuseColor.rgb *= mix(vec3(1.0), sampledDiffuseColor.rgb, vWet);');
  };
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; return m;
})();
scene.add(ground);

// 바닥 돌판 무늬(영상처럼 넓적한 돌판 + 틈 + 군데군데 이끼). 한 장을 이어 붙임
function slabTexture() {
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), img = g.createImageData(N, N), P = [];
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) P.push([rnd() * N, rnd() * N, rnd()]);
  const tones = ['#c0dcf6', '#aecdee', '#cce3f9', '#b6d3f2', '#d3e7fb'].map((h) => new THREE.Color(h));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let d1 = 1e9, d2 = 1e9, id = 0;
    for (let i = 0; i < P.length; i++) for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const dx = x - (P[i][0] + ox * N), dy = y - (P[i][1] + oy * N), d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; id = i; } else if (d < d2) d2 = d;
    }
    const edge = Math.sqrt(d2) - Math.sqrt(d1), c = tones[id % tones.length].clone();
    const moss = P[id][2] > 0.72 ? Math.max(0, 1 - edge / 40) * 0.55 : 0;
    c.lerp(new THREE.Color('#5f8a4a'), moss);
    const crack = edge < 3 ? 0.55 : edge < 6 ? 0.8 : 1;
    const o = (y * N + x) * 4;
    img.data[o] = c.r * 255 * crack; img.data[o + 1] = c.g * 255 * crack; img.data[o + 2] = c.b * 255 * crack; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---- 둥근 돌(물 위로 반쯤) + 물결 고리 ----
const rockMat = new THREE.MeshLambertMaterial({ color: '#ddd6c6', flatShading: true });
for (const [t, side, r] of [[3.2, 0.55, 0.26], [7.5, -0.45, 0.32], [11, 0.2, 0.22], [17.5, -0.35, 0.2], [18.6, 0.4, 0.18], [25, 0.5, 0.3], [28.5, -0.3, 0.24]]) {
  const x = cx(t) + side * hwF(t), z = -t;
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), rockMat);
  m.scale.set(1, 0.7, 0.9); m.rotation.set(0.3, t, 0.2); m.position.set(x, -0.04, z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  creek.addRing({ x, z, r: r * 0.92, R: r * 1.9 + 0.12 });
}
// ---- 연잎 ----
const padMat = new THREE.MeshLambertMaterial({ color: '#6aa84f', side: THREE.DoubleSide });
for (const [t, side] of [[5.2, -0.55], [9.3, 0.5], [23, -0.5]]) {
  const x = cx(t) + side * hwF(t), z = -t;
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18, 0.35, Math.PI * 2 - 0.5), padMat);
  m.rotation.x = -Math.PI / 2; m.rotation.z = t; m.position.set(x, 0.006, z); m.receiveShadow = true; scene.add(m);
  creek.addRing({ x, z, r: 0.2, R: 0.42, k: 0.7 });
}
// ---- 종이배: 물살 따라 떠내려감 ----
const boat = new THREE.Group();
{
  const L1 = 0.42, L0 = 0.25, X1 = 0.2, X0 = 0.13, H = 0.13, v = (x, y, z) => [x, y, z];
  const T = [
    [v(-X0, 0, -L0), v(X0, 0, -L0), v(X0, 0, L0)], [v(-X0, 0, -L0), v(X0, 0, L0), v(-X0, 0, L0)],
    [v(-X0, 0, -L0), v(-X0, 0, L0), v(-X1, H, L1 * 0.8)], [v(-X0, 0, -L0), v(-X1, H, L1 * 0.8), v(-X1, H, -L1 * 0.8)],
    [v(X0, 0, L0), v(X0, 0, -L0), v(X1, H, -L1 * 0.8)], [v(X0, 0, L0), v(X1, H, -L1 * 0.8), v(X1, H, L1 * 0.8)],
    [v(X0, 0, -L0), v(-X0, 0, -L0), v(0, H * 1.25, -L1)], [v(-X0, 0, -L0), v(-X1, H, -L1 * 0.8), v(0, H * 1.25, -L1)], [v(X1, H, -L1 * 0.8), v(X0, 0, -L0), v(0, H * 1.25, -L1)],
    [v(-X0, 0, L0), v(X0, 0, L0), v(0, H * 1.25, L1)], [v(-X1, H, L1 * 0.8), v(-X0, 0, L0), v(0, H * 1.25, L1)], [v(X0, 0, L0), v(X1, H, L1 * 0.8), v(0, H * 1.25, L1)],
  ];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(T.flat(2), 3)); geo.computeVertexNormals();
  const hull = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#f4efe4', flatShading: true, side: THREE.DoubleSide }));
  hull.position.y = 0.0; hull.castShadow = true; boat.add(hull);
}
scene.add(boat);
const boatRing = creek.addRing({ follow: boat, r: 0.2, R: 0.55, k: 0.8 });
let boatT = 1.5, splashCd = 0;

// ---- 카메라 ----
const PITCH = THREE.MathUtils.degToRad(40);
let camera, controls;
const view = document.getElementById('view');
function makeCam() {
  const w = view.clientWidth, h = Math.max(1, view.clientHeight), asp = w / h;
  if (camMode === 'game') camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  else {
    camera = new THREE.PerspectiveCamera(45, asp, 0.05, 200);
    if (camMode === 'top') camera.position.set(cx(6), 9, -6.01); else camera.position.set(cx(2) + 3, 2.6, 1.5);
    controls = new OrbitControls(camera, renderer.domElement); controls.target.set(cx(6), 0, -6); controls.update();
  }
}
function placeGameCam() {
  if (camMode !== 'game') return;
  const w = view.clientWidth, h = Math.max(1, view.clientHeight), asp = w / h, Hh = Math.max(3.2, 3.6 / asp);
  camera.left = -Hh * asp / 2; camera.right = Hh * asp / 2; camera.top = Hh / 2; camera.bottom = -Hh / 2; camera.updateProjectionMatrix();
  const ty = boatT + 0.6, tgt = new THREE.Vector3(cx(ty), 0, -ty), dir = new THREE.Vector3(0, -Math.sin(PITCH), -Math.cos(PITCH));
  camera.position.copy(tgt).addScaledVector(dir, -20); camera.up.set(0, Math.cos(PITCH), -Math.sin(PITCH)); camera.lookAt(tgt);
}
function resize() {
  const w = view.clientWidth, h = Math.max(1, view.clientHeight);
  renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
  if (camera?.isPerspectiveCamera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
}
makeCam(); resize(); addEventListener('resize', resize);

// 물을 누르면 물 튀김 고리
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, p)) creek.splash(p.x, p.z, 0.45);
});

// ---- 화면 버튼 ----
const ui = document.getElementById('ui');
if (Q.get('ui') === '0') ui.style.display = 'none';
const link = (k, v) => { const q = new URLSearchParams(location.search); q.set(k, v); return '?' + q; };
const LAYERS = [['all', '모두'], ['glass', '바탕만'], ['streak', '흐름 줄기'], ['speck', '흰 점'], ['lines', '반짝이 띠'], ['edge', '물가 띠'], ['ring', '물결 고리'], ['glint', '반사']];
ui.innerHTML = `
  <div><b>시점</b> ${[['game', '게임 각도'], ['persp', '비스듬히'], ['top', '위에서']].map(([k, n]) => `<a class="${camMode === k ? 'on' : ''}" href="${link('cam', k)}">${n}</a>`).join('')}</div>
  <div><b>바닥 비침</b> <a class="${refract ? 'on' : ''}" href="${link('refract', 1)}">켬</a><a class="${!refract ? 'on' : ''}" href="${link('refract', 0)}">끔(가벼움)</a></div>
  <div><b>층</b> ${LAYERS.map(([k, n]) => `<a class="${layer === k ? 'on' : ''}" href="${link('layer', k)}">${n}</a>`).join('')}</div>
  <div><small>물을 누르면 물 튀김 · 가운데쯤 급류 구간</small></div>`;

// ---- 한 걸음 ----
let simT = 0;
function step(dt) {
  simT += dt;
  boatT += speedF(boatT) * dt * 1.3; if (boatT > LEN - 1) boatT = 1.5;
  const sway = 0.25 * Math.sin(simT * 0.6), bx = cx(boatT) + sway, bz = -boatT;
  const yaw = Math.atan2(-(cx(boatT + 0.3) - cx(boatT - 0.3)), 0.6);
  boat.position.set(bx, 0.004 + 0.008 * Math.sin(simT * 2.3) + 0.02 * roughF(boatT) * Math.sin(simT * 9), bz);
  boat.rotation.set(0.03 * Math.sin(simT * 1.7), yaw, 0.05 * Math.sin(simT * 2.1) + 0.08 * roughF(boatT) * Math.sin(simT * 7));
  splashCd -= dt; if (splashCd <= 0) { splashCd = 1.1; for (const s of [-1, 1]) creek.splash(bx + s * 0.28 * Math.cos(yaw), bz - s * 0.28 * Math.sin(yaw), 0.3, 0.8); }
  creek.update(dt);
  placeGameCam();
  const tgt = camera.isOrthographicCamera ? new THREE.Vector3(cx(boatT), 0, -boatT) : controls.target;
  sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(SUN, 12);
}
if (still) {
  for (let t = 0; t < T0; t += 1 / 30) step(1 / 30);
  controls?.update(); creek.render(renderer, scene, camera); window.__ready = true;
} else {
  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    controls?.update(); step(dt); creek.render(renderer, scene, camera);
  });
  window.__ready = true;
}
window.__creek = { creek, scene, camera: () => camera };
