// 바위 모델 100가지 보기 (2026-12-02, 3판): tools/rocks/make_rocks.py 가 만든 바위를 말판과 같은 픽셀 스프라이트 방식으로 그린다.
//  모두 = 20개를 한 화면에, 하나씩 = 말판 칸 확대와 같은 크기로 한 개씩.
//  "튀어나옴 밝기" = 모델에 구운 밝기(튀어나온 면·모따기 밝게, 틈·금 어둡게), "한 색" = 굽기 없이 바위 색 하나로 비교
import * as THREE from 'three';
import { createSpriteLook } from './sprite-look.js';
import { loadGLB } from './load-glb.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const URL_ = window.ROCKS_URL || './rocks/rocks-100.glb';
const KO = { Pillar: '기둥', Chunk: '덩어리', Foothold: '발판', BigWall: '넓은 벽', Rubble: '잔돌' };
const state = { group: 'all', show: 'all', angle: 'game', look: 'pixel', paint: 'on', bake: 'on', idx: 0 };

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
// 모아 보기: 종류마다 몇 줄씩(한 줄에 10개, 위에서부터 넓은 벽, 덩어리, 발판, 기둥, 잔돌). 칸 너비는 그 종류에서 가장 큰 모델 크기
const ORDER = ['BigWall', 'Chunk', 'Foothold', 'Pillar', 'Rubble'];
const kindOf = (o) => o.name.split('_')[1];
const boxes = rocks.map((o) => new THREE.Box3().setFromObject(o));
const PER_ROW = 10;
function grid(group) {
  const kinds = group === 'all' ? ORDER : [group];
  const pos = {}; let y = 0, maxW = 0;
  for (const k of [...kinds].reverse()) {
    const ids = rocks.map((o, i) => i).filter((i) => kindOf(rocks[i]) === k);
    if (!ids.length) continue;
    const cw = Math.max(...ids.map((i) => boxes[i].max.x - boxes[i].min.x)) + 0.6;
    const ch = Math.max(...ids.map((i) => boxes[i].max.y - boxes[i].min.y)) + 0.8;
    const rows = Math.ceil(ids.length / PER_ROW);
    ids.forEach((i, n) => {
      const r = rows - 1 - Math.floor(n / PER_ROW), c = n % PER_ROW;
      pos[i] = [(c - (Math.min(ids.length, PER_ROW) - 1) / 2) * cw, y + r * ch];
    });
    maxW = Math.max(maxW, Math.min(ids.length, PER_ROW) * cw);
    y += rows * ch + 0.6;
  }
  return { pos, top: y, width: maxW };
}
let G = grid('all');
function layout() {
  rocks.forEach((o, i) => {
    o.rotation.set(0, 0, 0);
    if (state.show === 'all') { o.visible = i in G.pos; if (o.visible) o.position.set(G.pos[i][0], G.pos[i][1], 0); }
    else { o.visible = i === state.idx; o.position.set(0, 0, 0); }
  });
}
const DIRS = { front: V(0, -0.05, -1).normalize(), game: V(0, -0.35, -1).normalize(), side: V(-0.7, -0.45, -1).normalize() };
function draw() {
  if (state.show === 'all') G = grid(state.group);
  layout();
  ground.visible = state.show !== 'all';
  scene.updateMatrixWorld(true);   // 위치를 바꾼 뒤 상자를 재기 전에
  sprite.prepare(scene);
  for (const o of rocks) sprite.setMaterial(o, state.bake === 'on' ? o.userData.baked : plain);
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  // 보이는 바위 전체가 화면에 들어오게: 상자 모서리 8개를 카메라 방향으로 투영해서 맞춤
  const box = new THREE.Box3();
  rocks.forEach((o) => { if (o.visible) box.expandByObject(o); });
  const f = DIRS[state.angle].clone(), r = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let k = 0; k < 8; k++) {
    const c = V(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z);
    x0 = Math.min(x0, c.dot(r)); x1 = Math.max(x1, c.dot(r)); y0 = Math.min(y0, c.dot(u)); y1 = Math.max(y1, c.dot(u));
  }
  let oh = Math.max((y1 - y0) * 1.3, (x1 - x0) * 1.08 * h / w);
  if (state.show !== 'all') oh = Math.max(oh, 4.6);   // 하나씩: 말판 칸 확대보다 작게 보이지 않게
  // 위쪽 단추 줄에 가리지 않게 그림을 조금 아래로
  const tgt = r.clone().multiplyScalar((x0 + x1) / 2).addScaledVector(u, (y0 + y1) / 2 + oh * 0.07);
  sprite.setOrthoHeight(oh); sprite.resize();
  sprite.placeCamera(tgt, DIRS[state.angle]);
  const sun = V(6, 9, 9).normalize();
  key.position.copy(tgt).addScaledVector(sun, 40); key.target.position.copy(tgt);
  const s = state.show === 'all' ? Math.max(G.top, G.width) * 0.75 : 9;
  Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 100 }); key.shadow.camera.updateProjectionMatrix();
  sprite.setSun(sun);
  sprite.setPaint({ on: state.paint === 'on' });
  if (state.look === 'pixel') { sprite.useToon(true); sprite.render(); renderer.domElement.style.imageRendering = 'pixelated'; }
  else { sprite.useToon(false); renderer.setRenderTarget(null); renderer.render(scene, sprite.camera); renderer.domElement.style.imageRendering = 'auto'; }
  const o = rocks[state.idx];
  const st = o.userData.style_ko;
  document.getElementById('label').textContent = state.show === 'all' ? `바위 ${Object.keys(G.pos).length}가지 (${state.group === 'all' ? '위에서부터 넓은 벽, 덩어리, 발판, 기둥, 잔돌' : KO[state.group]})`
    : `${state.idx + 1}. ${KO[kindOf(o)] || o.name}${st ? ' · ' + st : ''}`;
}
document.querySelectorAll('.bar button[data-group], .bar button[data-show], .bar button[data-angle], .bar button[data-look], .bar button[data-paint], .bar button[data-bake]').forEach((b) => b.addEventListener('click', () => {
  const [prop] = Object.keys(b.dataset);
  state[prop] = b.dataset[prop];
  if (prop === 'group' && state.group !== 'all') { const first = rocks.findIndex((o) => kindOf(o) === state.group); if (first >= 0 && kindOf(rocks[state.idx]) !== state.group) state.idx = first; }
  b.parentElement.querySelectorAll(`button[data-${prop}]`).forEach((x) => x.setAttribute('aria-pressed', x === b));
  draw();
}));
const step = (d) => { state.idx = (state.idx + d + rocks.length) % rocks.length; if (state.show === 'all') document.querySelector('[data-show="one"]').click(); else draw(); };
document.getElementById('prev').onclick = () => step(-1);
document.getElementById('next').onclick = () => step(1);
const q = new URLSearchParams(location.search);
if (q.get('i')) { state.idx = +q.get('i') - 1; state.show = 'one'; }
for (const k of ['angle', 'look', 'paint', 'bake', 'group']) if (q.get(k)) state[k] = q.get(k);
document.querySelectorAll('.bar button').forEach((b) => { const [p] = Object.keys(b.dataset); if (p) b.setAttribute('aria-pressed', state[p] === b.dataset[p]); });
addEventListener('resize', draw);
draw();
document.getElementById('loading').remove();
window.__ready = true;
