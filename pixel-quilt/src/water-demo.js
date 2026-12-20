// 바다 부품 시험 화면: 원본(BuldiDev 고도 데모)처럼 모래섬 + 떠 있는 통 + 도는 배 + 떨어뜨리는 상자
// 주소 옵션: ?sea=calm|lively|rough  ?scale=1|0.125(게임 크기)  ?cam=persp|top|game  ?ui=0  ?t=초(멈춘 사진용)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createOcean, WaterTrail, floatOn } from './water/ocean.js';
import { createSplasher } from './water/splash.js';

const Q = new URLSearchParams(location.search);
const S = Number(Q.get('scale') || 1), sea = Q.get('sea') || 'lively', camMode = Q.get('cam') || 'persp';
const still = Q.has('t'), T0 = Number(Q.get('t') || 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.getElementById('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
// 하늘: 화면에 붙은 그라디언트(깊이 = 가장 멀리 → 물은 '바닥 없음 = 깊은 바다'로 봄)
{ const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#9fcbe8'); gr.addColorStop(0.55, '#d6eaf3'); gr.addColorStop(1, '#eef5f7'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }

const sunDir = new THREE.Vector3(0.4, 0.6, 0.7).normalize();
scene.add(new THREE.HemisphereLight('#cfe6f2', '#7d8a86', 1.2));
const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.copy(sunDir).multiplyScalar(50 * S); scene.add(sun);

const ocean = createOcean({ size: 260 * S, step: 0.5 * S, scale: S, sea });
ocean.setSun(sunDir);
scene.add(ocean.mesh);
ocean.addCalm({ x: 0, z: 0, rx: 15 * S, rz: 15 * S, calm: 0.7, softness: 0.6 });

// 모래섬: 위는 평평, 둘레는 완만한 모래밭(얕은 물), 그 너머 가파르게 깊어짐
const sand = new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(0.86, 0.78, 0.6, THREE.SRGBColorSpace) });
const prof = [[17, -9], [13.5, -6], [10.5, -1.8], [8.5, -0.9], [5.3, 0.3], [4.6, 0.55], [0, 0.55]].map(([r, y]) => new THREE.Vector2(r * S, y * S));
const island = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), sand); scene.add(island);
const bed = new THREE.Mesh(new THREE.PlaneGeometry(600 * S, 600 * S), sand); bed.rotation.x = -Math.PI / 2; bed.position.y = -9 * S; scene.add(bed);

// 떠 있는 통 둘
const dark = new THREE.MeshLambertMaterial({ color: '#3c4148' });
const floaters = [];
for (const [x, z] of [[2.5, 11], [7, 10]]) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * S, 0.45 * S, 1.3 * S, 20), dark); m.position.set(x * S, 0, z * S); scene.add(m);
  floaters.push(floatOn(ocean, m, { sink: 0.35 * S, radius: 0.5 * S }));
}
// 배: 섬 둘레를 돌며 물결 자국을 남김
const boat = new THREE.Group();
{ const hull = new THREE.Mesh(new THREE.BoxGeometry(1.3 * S, 0.7 * S, 3.4 * S), new THREE.MeshLambertMaterial({ color: '#b9573f' })); hull.position.y = 0.15 * S; boat.add(hull);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9 * S, 0.6 * S, 1.0 * S), new THREE.MeshLambertMaterial({ color: '#f1ece2' })); cab.position.set(0, 0.75 * S, 0.3 * S); boat.add(cab); }
scene.add(boat);
const boatFloat = floatOn(ocean, boat, { sink: 0.1 * S, radius: 1.2 * S });
ocean.addTrail(new WaterTrail(boat, { scale: S }));
let boatAng = 0;
const R = 22 * S, V = 5 * S;   // 배도 크기에 맞춰 같은 비율로 느리게

const splasher = createSplasher(ocean, scene);
// 떨어뜨리는 상자
const crates = [];
function dropCrate(x, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.9 * S, 0.9 * S, 0.9 * S), new THREE.MeshLambertMaterial({ color: '#c99a5a' }));
  m.position.set(x, 6 * S, z); m.rotation.y = Math.random() * 3; m.userData.yaw = m.rotation.y; scene.add(m);
  const c = { m, vy: 0, inWater: false, float: floatOn(ocean, m, { sink: 0.25 * S, radius: 0.45 * S }), watch: splasher.watch(m) };
  crates.push(c); if (crates.length > 6) { const o = crates.shift(); scene.remove(o.m); splasher.unwatch(o.watch); }
}

// 카메라
let camera, controls;
function makeCam() {
  const w = innerWidth, h = Math.max(1, document.getElementById('view').clientHeight), asp = w / h;
  if (camMode === 'game') {
    const W = 60 * S, H = W / asp; camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.1 * S, 400 * S);
    const pitch = THREE.MathUtils.degToRad(40); camera.position.set(0, Math.sin(pitch) * 100 * S, Math.cos(pitch) * 100 * S + 6 * S);
  } else {
    camera = new THREE.PerspectiveCamera(50, asp, 0.05 * S, 2000 * S);
    if (camMode === 'top') camera.position.set(2 * S, 45 * S, 6 * S); else camera.position.set(-4 * S, 7 * S, 30 * S);
  }
  controls?.dispose(); controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0, 0, camMode === 'game' ? 6 * S : 6 * S); controls.update();
}
function resize() {
  const v = document.getElementById('view'), w = v.clientWidth, h = Math.max(1, v.clientHeight);
  renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
  if (camera?.isPerspectiveCamera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
  else if (camera) { const W = camera.right - camera.left, H = W / (w / h); camera.top = H / 2; camera.bottom = -H / 2; camera.updateProjectionMatrix(); }
}
makeCam(); resize(); addEventListener('resize', resize);

// 물을 누르면 그 자리에 물보라(끌기와 구별: 조금만 움직였을 때만)
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, p)) splasher.splash(p.x, p.z, 0.8);
});

// 화면 버튼
const ui = document.getElementById('ui');
if (Q.get('ui') === '0') ui.style.display = 'none';
const link = (k, v) => { const q = new URLSearchParams(location.search); q.set(k, v); return '?' + q; };
ui.innerHTML = `
  <div><b>바다</b> ${[['calm', '잔잔'], ['lively', '보통'], ['rough', '거침']].map(([k, n]) => `<a class="${sea === k ? 'on' : ''}" href="${link('sea', k)}">${n}</a>`).join('')}</div>
  <div><b>크기</b> <a class="${S === 1 ? 'on' : ''}" href="${link('scale', 1)}">원본</a><a class="${S !== 1 ? 'on' : ''}" href="${link('scale', 0.125)}">게임(1/8)</a></div>
  <div><b>시점</b> ${[['persp', '비스듬히'], ['top', '위에서'], ['game', '게임 각도']].map(([k, n]) => `<a class="${camMode === k ? 'on' : ''}" href="${link('cam', k)}">${n}</a>`).join('')}</div>
  <div><button id="drop">📦 상자 떨어뜨리기</button> <small>물을 누르면 물보라</small></div>`;
document.getElementById('drop').onclick = () => { const a = Math.random() * Math.PI * 2, r = (6 + Math.random() * 6) * S; dropCrate(Math.cos(a) * r + controls.target.x, Math.sin(a) * r + controls.target.z); };

// 한 걸음
function step(dt) {
  ocean.update(dt, camera, new THREE.Vector2(controls.target.x, controls.target.z));
  boatAng += (V / R) * dt;
  boat.position.x = Math.cos(boatAng) * R; boat.position.z = Math.sin(boatAng) * R;
  boat.userData.yaw = -boatAng; boatFloat.update(dt);
  for (const f of floaters) f.update(dt);
  for (const c of crates) {
    const wy = ocean.getHeight(c.m.position.x, c.m.position.z, 2);
    if (!c.inWater) { c.vy -= 9.8 * S * dt; c.m.position.y += c.vy * dt; if (c.m.position.y < wy - 0.2 * S) c.inWater = true; }
    else c.float.update(dt);
  }
  splasher.update(dt);
}
let last = performance.now();
if (still) {   // 멈춘 사진: T0 초까지 1/30초 걸음으로 돌려 둠
  dropCrate(4 * S, 14 * S);
  for (let t = 0; t < T0; t += 1 / 30) step(1 / 30);
  controls.update(); ocean.render(renderer, scene, camera); window.__ready = true;
} else {
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    controls.update(); step(dt); ocean.render(renderer, scene, camera);
  });
  window.__ready = true;
}
window.__water = { ocean, splasher, dropCrate, scene, camera: () => camera };
