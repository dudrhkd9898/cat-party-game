// 고양이 동작 시안: 2등신 펠트 고양이가 퀼트 절벽의 쿠션 발판을 네 발로 뛰어오른다
// 움직임 방식을 바꿔 비교: 초당 12장 / 초당 24장 / 섞기(위치는 부드럽게, 자세만 12장) / 부드럽게
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createFabrics } from './from-quilt/fabric.js';
import { createPost } from './from-quilt/post.js';
import { sewQuilt } from './from-quilt/quilt.js';
import { stuffedBox, createStitches, cast, fuzzFrame } from './from-quilt/sew.js';
import { noise } from './from-quilt/noise.js';
import { makeFeltCat, POSES, lerpPose } from './felt-cat.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);

const fabrics = createFabrics();
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9cc8e8');
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

// ---------- 퀼트 절벽 (퀼트를 세워서 벽으로) ----------
const Q = { w: 12, d: 8, s: 0.8, nx: 15, nz: 10 };
const wall = sewQuilt(fabrics, Q, (x, z) => 0.16 + 0.08 * noise(x / 1.7 + 4, z / 1.7), { uneven: true, seed: 7 });
wall.group.rotation.x = Math.PI / 2;
// 벽은 배경이라 색을 살짝 눌러서 고양이와 발판이 먼저 보이게
wall.group.traverse((o) => { if (o.isMesh && o.material.color) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.72); } });
wall.group.position.set(0, 2.2, -1.25);
scene.add(wall.group);

// ---------- 쿠션 발판 ----------
const LEDGES = [[-3.0, 0.0], [-1.05, 0.6], [0.95, 1.65], [2.95, 2.05]].map(([x, y]) => V(x, y, 0.15));
const prints = [['gingham', ['#c2473d']], ['dots', ['#27405e']], ['ditsy', ['#f0dc9c', ['#f6f1e6', '#d9765f', '#e8a23a']]], ['plaid', ['#7fa262', '#3f6f4c', '#e7d27a']], ['ticking', ['#c2473d']]];
const ledgeSt = createStitches(fabrics.thread(), 0.01);
LEDGES.forEach((top, i) => {
  const [print, args] = prints[i % prints.length];
  const box = cast(new THREE.Mesh(stuffedBox(1.55, 0.36, 1.9, 0.08), fabrics.cotton(print, args, { size: 0.9 })));
  box.position.set(top.x, top.y - 0.18, -0.15);
  scene.add(box);
  ledgeSt.run(V(top.x - 0.66, top.y + 0.03, 0.72), V(top.x + 0.66, top.y + 0.03, 0.72), { every: 0.12, long: 0.07, colour: '#efe6d2' });
});
scene.add(ledgeSt.build());

// ---------- 빛 ----------
const key = new THREE.DirectionalLight('#ffdcae', 3.4);
key.position.set(6, 9, 8);
key.target.position.set(0, 1.2, 0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -4, near: 2, far: 30 });
key.shadow.camera.updateProjectionMatrix();
key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02;
scene.add(key, key.target, new THREE.HemisphereLight('#cfe0ff', '#8a6a50', 0.7));

// ---------- 고양이 ----------
let hero = null, buddy = null;
function spawnHero(kind) {
  if (hero) scene.remove(hero.root);
  hero = makeFeltCat(fabrics, kind);
  hero.root.scale.setScalar(1.5);
  scene.add(hero.root);
  document.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === kind));
}
spawnHero('cheese');
buddy = makeFeltCat(fabrics, 'tux');
buddy.root.scale.setScalar(1.5);
buddy.root.position.copy(LEDGES[3]).add(V(0.35, 0, -0.35));
buddy.root.rotation.y = -2.35;                   // 뛰어오는 쪽과 카메라 쪽을 봄
scene.add(buddy.root);

// ---------- 동작: 앉기 → 웅크리기 → 엉덩이 씰룩 → 점프 → 착지 → 앉기 ----------
const smooth = (x) => x * x * (3 - 2 * x);
const PH = { sit: 0.7, crouch: 0.25, wiggle: 0.8, land: 0.3, settle: 0.3 };
function hopLength(i) { return PH.sit + PH.crouch + PH.wiggle + airTime(i) + PH.land + PH.settle; }
function airTime(i) { const dy = LEDGES[i + 1].y - LEDGES[i].y; return 0.42 + 0.14 * Math.max(0, dy); }
const HOPS = LEDGES.length - 1;
const CYCLE = Array.from({ length: HOPS }, (_, i) => hopLength(i)).reduce((a, b) => a + b, 0) + 0.8;

/** t초 시점의 자세와 발밑 위치. 위치는 tPos, 자세는 tPose 시각으로 따로 계산할 수 있게 */
function heroAt(t) {
  let u = t % CYCLE;
  for (let i = 0; i < HOPS; i++) {
    const len = hopLength(i);
    if (u < len) return hop(i, u);
    u -= len;
  }
  // 한 바퀴 끝: 맨 위에서 잠깐 앉아 있다가 처음으로
  return { pos: LEDGES[HOPS].clone(), pose: breathe(POSES.sit, u), face: 0 };
}
function breathe(p, u) { return { ...p, y: p.y + Math.sin(u * 5) * 0.008, t0: (p.t0 ?? 0.6) + Math.sin(u * 2.2) * 0.15 }; }
function hop(i, u) {
  const A = LEDGES[i], B = LEDGES[i + 1], air = airTime(i);
  const at = (p) => ({ pos: A.clone(), pose: p, face: 0 });
  if (u < PH.sit) return at(breathe(POSES.sit, u));
  u -= PH.sit;
  if (u < PH.crouch) return at(lerpPose(POSES.sit, POSES.crouch, smooth(u / PH.crouch)));
  u -= PH.crouch;
  if (u < PH.wiggle) {
    // 엉덩이 씰룩: 왼쪽 오른쪽을 오가며 점점 빨라짐
    const k = u / PH.wiggle, w = Math.sin(k * k * Math.PI * 7);
    return at(lerpPose(POSES.crouch, w > 0 ? POSES.wiggleL : POSES.wiggleR, Math.abs(w)));
  }
  u -= PH.wiggle;
  if (u < air) {
    const k = u / air;
    const pos = A.clone().lerp(B, k);
    pos.y += (0.45 + 0.55 * Math.max(0, B.y - A.y)) * 4 * k * (1 - k);
    const pose = k < 0.2 ? lerpPose(POSES.crouch, POSES.leap, smooth(k / 0.2))
      : k < 0.7 ? POSES.leap
      : lerpPose(POSES.leap, POSES.fall, smooth((k - 0.7) / 0.3));
    return { pos, pose: { ...pose, y: pose.y }, face: 0 };
  }
  u -= air;
  if (u < PH.land) return { pos: B.clone(), pose: lerpPose(POSES.land, POSES.crouch, smooth(u / PH.land)), face: 0 };
  u -= PH.land;
  return { pos: B.clone(), pose: lerpPose(POSES.crouch, POSES.sit, smooth(u / PH.settle)), face: 0 };
}

// ---------- 움직임 방식 ----------
const MODES = {
  s12: { label: '초당 12장', pos: 12, pose: 12 },
  s24: { label: '초당 24장', pos: 24, pose: 24 },
  mix: { label: '섞기', pos: 0, pose: 12 },
  smooth: { label: '부드럽게', pos: 0, pose: 0 },
};
let mode = new URLSearchParams(location.search).get('mode') || 'mix';
const snap = (t, fps) => (fps ? Math.floor(t * fps) / fps : t);
function setMode(m) {
  mode = m;
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
}
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => spawnHero(b.dataset.cat)));
setMode(mode);

let drift = false;
document.getElementById('drift').addEventListener('click', (e) => {
  drift = !drift;
  e.currentTarget.setAttribute('aria-pressed', drift);
  e.currentTarget.textContent = drift ? '카메라 움직임 켬' : '카메라 고정';
});

// ---------- 카메라와 후처리 ----------
const camera = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 0.3, 80);
const post = createPost(renderer);
post.lens = 45;   // 뒤쪽 벽을 조금 더 흐리게 (미니어처 느낌)
const fxBtn = document.getElementById('fx');
const FX = { lens: post.lens, deep: post.deep };
fxBtn.addEventListener('click', () => {
  const on = post.deep === 0;
  post.lens = on ? FX.lens : 0; post.deep = on ? FX.deep : 0;
  fxBtn.textContent = on ? '효과 끄기' : '효과 켜기';
});
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  post.resize();
});

let frame = 0;
const start = performance.now();
function tick() {
  const t = window.__freezeT ?? (performance.now() - start) / 1000;   // __freezeT: 확인용으로 시각 고정
  const M = MODES[mode];
  frame++;

  // 위치와 자세를 각자의 시각으로
  const tPos = snap(t, M.pos), tPose = snap(t, M.pose);
  const a = heroAt(tPos), b = heroAt(tPose);
  hero.root.position.copy(a.pos);
  hero.setPose(b.pose);

  // 같이 있는 턱시도: 숨 쉬고 꼬리만 살랑
  buddy.setPose(breathe(POSES.sit, tPose));

  // 보풀도 장이 바뀔 때만 흔들림 (스톱모션의 천 떨림)
  fuzzFrame.value = Math.floor(tPose * (M.pose || 12));

  const sway = drift ? Math.sin(t * 0.35) * 0.9 : 0;
  camera.position.set(0.05 + sway, 1.55 + (drift ? Math.sin(t * 0.23) * 0.25 : 0), 10.4);
  camera.lookAt(0 + sway * 0.3, 1.05, 0);
  post.develop.uTime.value = frame;
  post.render(scene, camera, camera.position.distanceTo(hero.root.position));
}
await renderer.compileAsync(scene, camera);
document.getElementById('loading').remove();
renderer.setAnimationLoop(tick);
window.__ready = true;
window.__cat = { heroAt, setMode, get hero() { return hero; } };
