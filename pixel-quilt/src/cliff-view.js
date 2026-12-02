// 절벽 조각 A 보기 (2026-12-02): tools/cliff/make_cliff.py(Blender)로 만든 public/cliff/cliff-a.glb 를
// 말판과 같은 빛, 같은 픽셀 스프라이트 방식(손그림 선 포함)으로 그린다. 원본(Gemini 그림)과 나란히 비교용.
import * as THREE from 'three';
import { createSpriteLook } from './sprite-look.js';
import { loadGLB } from './load-glb.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const state = { angle: 'game', zoom: 'all', look: 'pixel', paint: 'on', ref: 'off' };

// ---------- 렌더러와 장면 (말판과 같은 빛) ----------
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#bcd3e0');
const key = new THREE.DirectionalLight('#fff1de', 2.6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 60 });
const hemi = new THREE.HemisphereLight('#c9c2ff', '#8f8a70', 1.25);
scene.add(key, key.target, hemi);
const sprite = createSpriteLook(renderer, scene, { orthoHeight: 8 });

// ---------- 절벽 불러오기 ----------
const url = window.CLIFF_URL || './cliff/cliff-a.glb';
const gltf = await loadGLB(url);
const cliff = gltf.scene;
cliff.userData.paint = 'rock';   // 손그림 선: 틈 = 어두운 선, 해 받는 모서리 = 밝은 선
cliff.traverse((o) => {
  if (!o.isMesh) return;
  o.castShadow = o.receiveShadow = true;
  for (const m of [o.material].flat()) if (/Grass/.test(m.name)) m.side = THREE.DoubleSide;   // 풀잎은 한 장짜리 면
});
scene.add(cliff);
document.getElementById('loading').remove();
document.getElementById('ref').src = window.CLIFF_REF || './cliff/ref.png';

// ---------- 그리기 ----------
const DIR = { game: V(0, -0.12, -1).normalize(), ref: V(0, -0.82, -0.57).normalize() };   // 게임 말판 / 그림처럼 내려다보기
const H = { all: 8.2, close: 4.6 };   // 화면 높이에 담는 세계 크기 (칸 확대 = 말판 클로즈업과 같은 크기)
function draw() {
  const w = innerWidth, h = innerHeight;
  if (state.look === 'pixel') renderer.setSize(w, h, false);
  else renderer.setSize(w, h, false);
  sprite.setOrthoHeight(H[state.zoom]);
  sprite.resize();
  const tgt = V(0, state.zoom === 'all' ? 3.4 : 3.0, 0);
  sprite.placeCamera(tgt, DIR[state.angle]);
  key.position.copy(tgt).add(V(6, 9, 9)); key.target.position.copy(tgt);
  sprite.setPaint({ on: state.paint === 'on' });
  sprite.prepare(cliff);
  if (state.look === 'pixel') { sprite.useToon(true); sprite.render(); renderer.domElement.style.imageRendering = 'pixelated'; }
  else { sprite.useToon(false); renderer.setRenderTarget(null); renderer.render(scene, sprite.camera); renderer.domElement.style.imageRendering = 'auto'; }
  document.getElementById('ref').classList.toggle('on', state.ref === 'on');
}
document.querySelectorAll('.bar button').forEach((b) => b.addEventListener('click', () => {
  const [prop] = Object.keys(b.dataset);
  state[prop] = b.dataset[prop];
  b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  draw();
}));
addEventListener('resize', draw);
draw();
window.__ready = true;
