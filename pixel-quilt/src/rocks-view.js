// 바위 모델 20가지 보기 (2026-12-02): tools/rocks/make_rocks.py 가 만든 바위를 말판과 같은 픽셀 스프라이트 방식으로 그린다.
//  모두 = 20개를 한 화면에, 하나씩 = 말판 칸 확대와 같은 크기로 한 개씩.
//  "튀어나옴 밝기" = 모델에 구운 밝기(튀어나온 면·모따기 밝게, 틈·금 어둡게), "한 색" = 굽기 없이 바위 색 하나로 비교
import * as THREE from 'three';
import { createSpriteLook } from './sprite-look.js';
import { loadGLB } from './load-glb.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const URL_ = window.ROCKS_URL || './rocks/rocks-20.glb';
const KO = { Pillar: '기둥', Chunk: '덩어리', BigWall: '넓은 벽', Rubble: '잔돌' };
const STYLE = ['위가 넓음', '아래가 넓음', '가운데 불룩', '기울어짐', '두 덩어리', '가늘고 높음', '', '', '', '', '', '발판', '발판', '', '', '', '무더기', '납작한 돌', '섞인 줄', '무더기'];
const state = { show: 'all', angle: 'game', look: 'pixel', paint: 'on', bake: 'on', idx: 0 };

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#bcd3e0');
const key = new THREE.DirectionalLight('#fff1de', 2.6);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
const hemi = new THREE.HemisphereLight('#c9c2ff', '#8f8a70', 1.25);
scene.add(key, key.target, hemi);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#7d8a5c', roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.spriteId = 1;
scene.add(ground);
const sprite = createSpriteLook(renderer, scene, { orthoHeight: 8 });

const gltf = await loadGLB(URL_);
const rocks = [];
gltf.scene.traverse((o) => { if (o.isMesh) rocks.push(o); });
rocks.sort((a, b) => a.name.localeCompare(b.name));
const plain = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(0.55, 0.57, 0.6, THREE.SRGBColorSpace), roughness: 1, flatShading: true });
for (const o of rocks) {
  o.castShadow = o.receiveShadow = true;
  o.userData.paint = 'rock';
  o.userData.baked = o.material;
  o.material.flatShading = true;   // 면은 평평하게(색은 점마다)
  scene.add(o);
}
// 모두 보기: 5칸 × 4줄 (칸 4.6m)
// 모두 보기: 종류마다 한 줄 (위에서부터 넓은 벽, 덩어리, 기둥, 잔돌). 칸 너비는 모델 크기대로
const KIND_ROW = { BigWall: 0, Chunk: 1, Pillar: 2, Rubble: 3 };
const boxes = rocks.map((o) => new THREE.Box3().setFromObject(o));
const ROWS = (() => {
  const rows = [[], [], [], []];
  rocks.forEach((o, i) => rows[KIND_ROW[o.name.split('_')[1]] ?? 3].push(i));
  const pos = []; let y = 0;
  for (let r = 3; r >= 0; r--) {
    const ids = rows[r]; const gap = 0.8;
    const ws = ids.map((i) => boxes[i].max.x - boxes[i].min.x);
    let x = -(ws.reduce((a, b) => a + b, 0) + gap * (ids.length - 1)) / 2;
    const hmax = Math.max(...ids.map((i) => boxes[i].max.y - boxes[i].min.y), 0.5);
    ids.forEach((i, k) => { pos[i] = [x + ws[k] / 2, y]; x += ws[k] + gap; });
    y += hmax + 1.0;
  }
  return { pos, top: y };
})();
function layout() {
  rocks.forEach((o, i) => {
    o.rotation.set(0, 0, 0);
    if (state.show === 'all') { o.visible = true; o.position.set(ROWS.pos[i][0], ROWS.pos[i][1], 0); }
    else { o.visible = i === state.idx; o.position.set(0, 0, 0); }
  });
}
const DIRS = { front: V(0, -0.05, -1).normalize(), game: V(0, -0.35, -1).normalize(), side: V(-0.7, -0.45, -1).normalize() };
function draw() {
  layout();
  sprite.prepare(scene);
  for (const o of rocks) sprite.setMaterial(o, state.bake === 'on' ? o.userData.baked : plain);
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  let tgt, oh;
  ground.visible = state.show !== 'all';
  if (state.show === 'all') { tgt = V(0, ROWS.top / 2 - 0.5, 0); const wid = Math.max(...ROWS.pos.map((p) => Math.abs(p[0]))) * 2 + 7; oh = Math.max(ROWS.top + 1.5, wid * h / w); }
  else { const o = rocks[state.idx]; const b = new THREE.Box3().setFromObject(o); tgt = V(0, (b.max.y) / 2, 0); oh = Math.max(4.6, b.max.y * 1.25); }
  sprite.setOrthoHeight(oh); sprite.resize();
  sprite.placeCamera(tgt, DIRS[state.angle]);
  const sun = V(6, 9, 9).normalize();
  key.position.copy(tgt).addScaledVector(sun, 40); key.target.position.copy(tgt);
  const s = state.show === 'all' ? 30 : 9;
  Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 100 }); key.shadow.camera.updateProjectionMatrix();
  sprite.setSun(sun);
  sprite.setPaint({ on: state.paint === 'on' });
  if (state.look === 'pixel') { sprite.useToon(true); sprite.render(); renderer.domElement.style.imageRendering = 'pixelated'; }
  else { sprite.useToon(false); renderer.setRenderTarget(null); renderer.render(scene, sprite.camera); renderer.domElement.style.imageRendering = 'auto'; }
  const o = rocks[state.idx];
  document.getElementById('label').textContent = state.show === 'all' ? '바위 20가지 (위에서부터 넓은 벽 14~16, 덩어리 7~13, 기둥 1~6, 잔돌 17~20)'
    : `${state.idx + 1}. ${KO[o.name.split('_')[1]] || o.name}${STYLE[state.idx] ? ' · ' + STYLE[state.idx] : ''}`;
}
document.querySelectorAll('.bar button[data-show], .bar button[data-angle], .bar button[data-look], .bar button[data-paint], .bar button[data-bake]').forEach((b) => b.addEventListener('click', () => {
  const [prop] = Object.keys(b.dataset);
  state[prop] = b.dataset[prop];
  b.parentElement.querySelectorAll(`button[data-${prop}]`).forEach((x) => x.setAttribute('aria-pressed', x === b));
  draw();
}));
const step = (d) => { state.idx = (state.idx + d + rocks.length) % rocks.length; if (state.show === 'all') document.querySelector('[data-show="one"]').click(); else draw(); };
document.getElementById('prev').onclick = () => step(-1);
document.getElementById('next').onclick = () => step(1);
const q = new URLSearchParams(location.search);
if (q.get('i')) { state.idx = +q.get('i') - 1; state.show = 'one'; }
for (const k of ['angle', 'look', 'paint', 'bake']) if (q.get(k)) state[k] = q.get(k);
document.querySelectorAll('.bar button').forEach((b) => { const [p] = Object.keys(b.dataset); if (p) b.setAttribute('aria-pressed', state[p] === b.dataset[p]); });
addEventListener('resize', draw);
draw();
document.getElementById('loading').remove();
window.__ready = true;
