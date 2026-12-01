// 고양이 꾸미기: 슬라이더로 모양을 바꾸고, 저장하면 동작 시안(biped.html)의 "내 고양이"로 나온다.
// "설정 복사"로 나온 글을 Claude에게 붙여 주면 그 모양을 기본값으로 고정한다.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createFabrics } from './from-quilt/fabric.js';
import { createPost } from './from-quilt/post.js';
import { stuffedBox, cast, fuzzFrame } from './from-quilt/sew.js';
import { loadCatRig, makeBipedCat, LOOK_SPEC, LOOK_COLORS, defaultLook } from './felt-biped.js';

const KEY = 'nyang.catLook';
const view = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
view.appendChild(renderer.domElement);

const fabrics = createFabrics();
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9d6b8');
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
const key = new THREE.DirectionalLight('#ffdcae', 3.2);
key.position.set(3, 6, 5);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 15 });
scene.add(key, new THREE.HemisphereLight('#fff2dc', '#8a6a50', 0.8));
// 받침 쿠션
const stand = cast(new THREE.Mesh(stuffedBox(1.6, 0.25, 1.6, 0.08), fabrics.cotton('gingham', ['#c2473d'], { size: 0.7 })));
stand.position.y = -0.125;
scene.add(stand);

const rig = await loadCatRig();
let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* 저장 못 하는 곳 */ }
let kind = saved?.kind || 'cheese';
let look = { ...defaultLook(kind), ...(saved?.look || {}) };
let cat = null;
let yaw = 0.5, pose = 'Idle_Loop', close = false;

function dispose(o) { o.traverse((m) => { if (m.isMesh || m.isInstancedMesh || m.isLineSegments) m.geometry?.dispose(); }); }
function rebuild() {
  if (cat) { scene.remove(cat.object); dispose(cat.object); }
  cat = makeBipedCat(fabrics, rig, kind, look);
  cat.object.scale.setScalar(1);
  scene.add(cat.object);
  try { localStorage.setItem(KEY, JSON.stringify({ kind, look })); } catch { /* 무시 */ }
}

// ---------- 슬라이더 만들기 ----------
const box = document.getElementById('sliders');
const inputs = {};
LOOK_SPEC.forEach(([group, items], gi) => {
  const d = document.createElement('details');
  if (gi < 3) d.open = true;
  d.innerHTML = `<summary>${group}</summary>`;
  for (const [k, name, min, max, step] of items) {
    const l = document.createElement('label');
    l.innerHTML = `<span>${name}</span><output></output><input type="range" min="${min}" max="${max}" step="${step}">`;
    const inp = l.querySelector('input'), out = l.querySelector('output');
    inputs[k] = { inp, out };
    inp.addEventListener('input', () => { look[k] = +inp.value; out.textContent = (+inp.value).toFixed(step >= 1 ? 0 : 2); later(); });
    d.appendChild(l);
  }
  box.appendChild(d);
});
{
  const d = document.createElement('details');
  d.open = true;
  d.innerHTML = '<summary>색</summary>';
  for (const [k, name] of LOOK_COLORS) {
    const l = document.createElement('label');
    l.className = 'color';
    l.innerHTML = `<span>${name}</span><input type="color">`;
    const inp = l.querySelector('input');
    inputs[`${k}_c`] = { inp };
    inp.addEventListener('input', () => { look[`${k}_c`] = inp.value; later(); });
    d.appendChild(l);
  }
  box.appendChild(d);
}
function fill() {
  for (const [k, { inp, out }] of Object.entries(inputs)) {
    inp.value = look[k];
    if (out) out.textContent = (+look[k]).toFixed(+inp.step >= 1 ? 0 : 2);
  }
  document.querySelectorAll('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === kind));
}
let timer = 0;
const later = () => { clearTimeout(timer); timer = setTimeout(rebuild, 90); };

document.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => {
  // 무늬(종류)를 바꾸면 색은 그 고양이 기본색으로, 모양 조절값은 그대로
  kind = b.dataset.kind;
  const d = defaultLook(kind);
  for (const [k] of LOOK_COLORS) look[`${k}_c`] = d[`${k}_c`];
  look.stripes = d.stripes;
  fill(); rebuild();
}));
document.querySelectorAll('[data-pose]').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.pose === 'close') { close = !close; b.setAttribute('aria-pressed', close); return; }
  pose = b.dataset.pose;
  document.querySelectorAll('[data-pose]').forEach((x) => x.dataset.pose !== 'close' && x.setAttribute('aria-pressed', x === b));
}));
document.querySelector('[data-pose="Idle_Loop"]').setAttribute('aria-pressed', true);

const toast = (msg) => { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 1400); };
document.getElementById('reset').addEventListener('click', () => { look = defaultLook(kind); fill(); rebuild(); toast('처음 모양으로'); });
document.getElementById('copy').addEventListener('click', async () => {
  // 기본값과 다른 것만 짧게
  const d = defaultLook(kind), diff = {};
  for (const [k, v] of Object.entries(look)) if (v !== d[k]) diff[k] = v;
  const text = `고양이 모양 설정: ${JSON.stringify({ kind, look: diff })}`;
  try { await navigator.clipboard.writeText(text); toast('복사했어요! Claude에게 붙여 주세요'); } catch {
    const ta = document.getElementById('copybox'); ta.style.display = 'block'; ta.value = text; ta.select(); toast('아래 글을 길게 눌러 복사해 주세요');
  }
});
document.getElementById('go').addEventListener('click', () => { location.href = './biped.html?cat=mine'; });

// ---------- 끌어서 돌리기 ----------
let drag = null;
view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, yaw }; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', (e) => { if (drag) yaw = drag.yaw + (e.clientX - drag.x) * 0.012; });
view.addEventListener('pointerup', () => { drag = null; });

// ---------- 매달리기 자세 (biped-demo와 같은 방식: 팔을 머리 양옆 위로) ----------
const va = new THREE.Vector3(), vb = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qp = new THREE.Quaternion();
function aim(bone, child, dir) {
  bone.updateWorldMatrix(true, true);
  const now = vb.setFromMatrixPosition(child.matrixWorld).sub(va.setFromMatrixPosition(bone.matrixWorld)).normalize();
  qa.setFromUnitVectors(now, dir.clone().normalize());
  bone.getWorldQuaternion(qb); bone.parent.getWorldQuaternion(qp);
  bone.quaternion.copy(qp.invert().multiply(qa).multiply(qb));
}

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
const post = createPost(renderer);
post.lens = 0;
function fit() {
  const w = view.clientWidth, h = view.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  post.resize?.(w, h);
}
new ResizeObserver(fit).observe(view);

fill();
rebuild();
fit();
let frame = 0;
const t0 = performance.now();
let camY = 0.6, camD = 3.6;
renderer.setAnimationLoop(() => {
  const t = (performance.now() - t0) / 1000;
  frame++;
  if (!drag) yaw += 0.004;
  cat.object.rotation.y = yaw;
  cat.object.position.y = pose === 'hang' ? 0.25 : 0;
  cat.pose(pose === 'hang' ? 'Swim_Idle_Loop' : pose, Math.floor(t * 12) / 12);
  if (pose === 'hang') {
    const f = new THREE.Vector3(0, 0, 1).applyQuaternion(cat.object.quaternion);
    for (const s of ['l', 'r']) {
      const side = new THREE.Vector3(s === 'l' ? 1 : -1, 0, 0).applyQuaternion(cat.object.quaternion);
      const up = new THREE.Vector3(0, 1, 0).addScaledVector(f, 0.35).add(side);
      aim(cat.B[`upperarm_${s}`], cat.B[`lowerarm_${s}`], up);
      aim(cat.B[`lowerarm_${s}`], cat.B[`hand_${s}`], up);
    }
  }
  cat.swish(t);
  fuzzFrame.value = Math.floor(t * 12);
  // 세로 화면이면 조금 더 멀리
  const tgtY = close ? 1.0 : 0.62, tgtD = (close ? 1.9 : 3.4) * Math.max(1, 0.9 / camera.aspect);
  camY += (tgtY - camY) * 0.12; camD += (tgtD - camD) * 0.12;
  camera.position.set(0, camY + 0.25, camD);
  camera.lookAt(0, camY, 0);
  post.develop.uTime.value = frame;
  post.render(scene, camera, camD);
});
document.getElementById('loading').remove();
window.__ready = true;
window.__tune = { get look() { return look; }, set: (k, v) => { look[k] = v; fill(); rebuild(); } };
