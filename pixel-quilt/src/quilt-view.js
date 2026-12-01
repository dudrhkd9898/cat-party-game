// 퀼트 버전: 같은 퀼트 산을 원본(Patchwork Quilt)처럼 매끈한 3D로 그린다
// 진짜 빛과 그림자 + 원본의 후처리(솔기 그늘, 초점 흐림, 필름 색감)
// 카메라가 자유로워서 C 지도 ↔ A 클로즈업을 카메라 이동으로 보여 줄 수 있다
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createFabrics } from './from-quilt/fabric.js';
import { createPost } from './from-quilt/post.js';
import { buildMountain } from './mountain.js';

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);

const { scene, rests, pathPts } = buildMountain(createFabrics(), { tableDepth: 60 });
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

// ---------- 빛: 탁상 스탠드 같은 따뜻한 주광 + 부드러운 채움빛 ----------
const key = new THREE.DirectionalLight('#ffdcae', 3.5);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
Object.assign(key.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 5, far: 80 });
key.shadow.camera.updateProjectionMatrix();
key.shadow.bias = -0.0003;
key.shadow.normalBias = 0.025;
key.shadow.radius = 4;
scene.add(key, key.target);
const fill = new THREE.HemisphereLight('#cfe0ff', '#7a5a44', 0.6);
scene.add(fill);

const TIMES = {
  day:    { key: '#ffe6c4', keyI: 3.4, sky: '#9cc8e8', fillT: '#cfe0ff', fillB: '#8a6a50', fillI: 0.7, env: 0.45 },
  sunset: { key: '#ffa860', keyI: 3.2, sky: '#e8a88c', fillT: '#c8a8d0', fillB: '#6e4a44', fillI: 0.55, env: 0.32 },
  night:  { key: '#9fb4e8', keyI: 1.1, sky: '#232a50', fillT: '#5a6496', fillB: '#2a2436', fillI: 0.45, env: 0.16 },
};
let time = 'day', sunAngle = 55;
function applyTime() {
  const T = TIMES[time];
  key.color.set(T.key); key.intensity = T.keyI;
  fill.color.set(T.fillT); fill.groundColor.set(T.fillB); fill.intensity = T.fillI;
  scene.environmentIntensity = T.env;
  scene.background = new THREE.Color(T.sky);
  document.querySelectorAll('[data-time]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.time === time));
}
function applySun() {
  const a = THREE.MathUtils.degToRad(sunAngle);
  key.position.set(Math.cos(a), Math.sin(a) * 0.9 + 0.15, 0.6).normalize().multiplyScalar(40);
}
document.querySelectorAll('[data-time]').forEach((b) => b.addEventListener('click', () => { time = b.dataset.time; applyTime(); }));
const slider = document.getElementById('sun');
slider.addEventListener('input', () => { sunAngle = +slider.value; applySun(); });
applyTime(); applySun();

// ---------- 카메라: C 지도 ↔ A 클로즈업 ----------
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.3, 200);
const SHOTS = {
  map: (() => { const t = new THREE.Vector3(0, 3.2, -0.6); return { target: t, pos: t.clone().add(new THREE.Vector3(0, 0.3, 1).normalize().multiplyScalar(32)) }; })(),
  close: (() => { const t = rests[0].clone().add(new THREE.Vector3(0, 0.4, 0)); return { target: t, pos: t.clone().add(new THREE.Vector3(0.25, 0.4, 1).normalize().multiplyScalar(7)) }; })(),
};
const look = { pos: SHOTS.map.pos.clone(), target: SHOTS.map.target.clone() };
let move = null; // { from, to, t }
function goTo(name) {
  move = { from: { pos: look.pos.clone(), target: look.target.clone() }, to: SHOTS[name], t: 0 };
  document.querySelectorAll('[data-shot]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.shot === name));
}
document.querySelectorAll('[data-shot]').forEach((b) => b.addEventListener('click', () => goTo(b.dataset.shot)));

// ---------- 후처리 (원본 그대로) ----------
const post = createPost(renderer);
const q = new URLSearchParams(location.search);
if (q.has('lens')) post.lens = +q.get('lens');
if (q.has('ao')) post.deep = +q.get('ao');
const fxBtn = document.getElementById('fx');
const FX = { lens: post.lens, deep: post.deep };
fxBtn.addEventListener('click', () => {
  const on = post.deep === 0;
  post.lens = on ? FX.lens : 0; post.deep = on ? FX.deep : 0;
  fxBtn.textContent = on ? '효과 끄기' : '효과 켜기';
});

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  post.resize();
});

// 리본 위를 오르내리는 작은 표시 (고양이 자리)
const marker = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: '#f08a3a', roughness: 0.9 }));
marker.castShadow = true;
scene.add(marker);

// ---------- 매 순간 ----------
let last = performance.now(), frame = 0;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
function tick() {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
  last = now; frame++;
  if (move) {
    move.t = Math.min(1, move.t + dt / 1.6);
    const k = ease(move.t);
    look.pos.lerpVectors(move.from.pos, move.to.pos, k);
    look.target.lerpVectors(move.from.target, move.to.target, k);
    if (move.t >= 1) move = null;
  }
  camera.position.copy(look.pos);
  camera.lookAt(look.target);
  const i = Math.floor((Math.sin(now / 2600) * 0.5 + 0.5) * (pathPts.length - 1));
  marker.position.copy(pathPts[i]).add(new THREE.Vector3(0, 0.3, 0));
  post.develop.uTime.value = frame;
  post.render(scene, camera, camera.position.distanceTo(look.target));
}
await renderer.compileAsync(scene, camera);
document.getElementById('loading').remove();
renderer.setAnimationLoop(tick);
window.__ready = true;
