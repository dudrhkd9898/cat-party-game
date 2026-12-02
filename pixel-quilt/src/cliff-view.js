// 절벽 보기 (2026-12-02): 사용자 Gemini 그림을 그대로 옮긴 절벽 부조(넓은 벽, 바위 근경)와 지난 시안(절벽 조각 A)을
// 말판과 같은 픽셀 스프라이트 방식(손그림 선 포함)으로 그린다. "정면 맞춤"에서는 원본 그림을 반투명하게 겹쳐 비교할 수 있다.
//  부조 = tools/cliff/relief_analyze.py + relief_build.py (음영으로 깊이 추론), 조각 A = tools/cliff/make_cliff.py
import * as THREE from 'three';
import { createSpriteLook } from './sprite-look.js';
import { loadGLB } from './load-glb.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const U = window.CLIFF_URLS || {};
// 모델마다: 파일, 원본 그림, 세계 크기(가로·세로 m), 그림의 빛 방향(그림 분석에서 잰 값: 위·왼쪽에서 옴)
const MODELS = {
  wall: { url: U.wall || './cliff/cliff-wall.glb', ref: U.refWall || './cliff/ref-wall.png', w: 12, h: 12 * 1376 / 768, relief: true, tau: -150 },
  detail: { url: U.detail || './cliff/cliff-detail.glb', ref: U.refDetail || './cliff/ref.png', w: 10, h: 10 * 848 / 1264, relief: true, tau: -140 },
  // 바위 덩어리 (tools/cliff/relief_rocks.py): 그림에서 나눈 바위 하나하나를 떨어진 덩어리로, 뒤에 그림을 입힌 바탕판
  rocks: { url: U.rocks || './cliff/cliff-rocks-detail.glb', ref: U.refDetail || './cliff/ref.png', w: 10, h: 10 * 848 / 1264, relief: true, tau: -140 },
  a: { url: U.a || './cliff/cliff-a.glb', ref: U.refDetail || './cliff/ref.png', w: 10, h: 7, relief: false },
};
const state = { model: new URLSearchParams(location.search).get('model') || window.CLIFF_MODEL || 'wall', angle: 'match', zoom: 'all', shade: 'image', look: 'pixel', paint: 'on', ref: 'off' };

// ---------- 렌더러와 장면 ----------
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
const hemi = new THREE.HemisphereLight('#c9c2ff', '#8f8a70', 1.25);
scene.add(key, key.target, hemi);
const sprite = createSpriteLook(renderer, scene, { orthoHeight: 8 });

// ---------- 모델 불러오기 ----------
const loaded = {};
async function getModel(k) {
  if (loaded[k]) return loaded[k];
  const M = MODELS[k];
  const gltf = await loadGLB(M.url);
  const root = gltf.scene;
  root.userData.paint = 'rock';   // 손그림 선
  const parts = [];
  const mats = {};   // 바위 덩어리는 모든 바위가 같은 재질을 씀
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (M.relief) {
      // 부조: 30°보다 많이 꺾인 곳만 각지게, 나머지는 매끈하게 (줄여 만든 삼각형 경계마다 선이 생기지 않게)
      const g = toCreasedNormals(o.geometry, THREE.MathUtils.degToRad(30));
      o.geometry = g;
      // 그림 음영 = 원본 해상도의 평평한 색 그림(앞에서 비춘 무늬), 빛으로 음영 = 점마다 저장한 바탕색(바위 회색/이끼 초록)
      // 바위 덩어리는 옆면 밝기(_shade)를 그림 색에 곱함
      const map = o.material.map;
      const shade = g.getAttribute('_shade');
      const lit = mats.lit || (mats.lit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
      const uk = map ? map.uuid : '-';
      const unlit = mats[uk] || (mats[uk] = new THREE.MeshBasicMaterial({ map, vertexColors: !!shade }));
      parts.push({ mesh: o, lit, unlit, albedo: g.getAttribute('_albedo'), shade });
    } else {
      for (const m of [o.material].flat()) if (/Grass/.test(m.name)) m.side = THREE.DoubleSide;
    }
  });
  // 바닥 가운데로
  const box = new THREE.Box3().setFromObject(root);
  root.position.x -= (box.min.x + box.max.x) / 2;
  root.position.y -= box.min.y;
  loaded[k] = { root, parts };
  return loaded[k];
}

// 그림 음영 = 그림의 면 색을 그대로(빛 계산 없이), 빛으로 음영 = 바탕색에 해를 비춤
function applyShade(m) {
  for (const p of m.parts) {
    const img = state.shade === 'image';
    const col = img ? p.shade : p.albedo;
    if (col) p.mesh.geometry.setAttribute('color', col); else p.mesh.geometry.deleteAttribute('color');
    sprite.setMaterial(p.mesh, img ? p.unlit : p.lit);
  }
}

// ---------- 그리기 ----------
const DIRS = { match: V(0, 0, -1), game: V(0, -0.12, -1).normalize(), side: V(-0.55, -0.3, -1).normalize() };
let current = null;
async function draw() {
  const M = MODELS[state.model];
  const m = await getModel(state.model);
  if (current !== m.root) { if (current) scene.remove(current); scene.add(m.root); current = m.root; }
  sprite.prepare(m.root);
  applyShade(m);
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  const full = Math.max(M.h, M.w * h / w) * (state.angle === 'match' ? 1 : 1.08);
  sprite.setOrthoHeight(state.zoom === 'all' ? full : 4.6);
  sprite.resize();
  const tgt = V(0, state.zoom === 'all' ? M.h / 2 : M.h * 0.45, 0);
  sprite.placeCamera(tgt, DIRS[state.angle]);
  // 해: 부조는 그림과 같은 방향(위·왼쪽 앞), 지난 시안(A)은 말판의 해(위·오른쪽 앞)
  const t = THREE.MathUtils.degToRad(M.tau ?? 0);
  const sun = M.relief ? V(Math.cos(t), -Math.sin(t), 1.1).normalize() : V(6, 9, 9).normalize();
  key.position.copy(tgt).addScaledVector(sun, 30); key.target.position.copy(tgt);
  const s = Math.max(M.w, M.h) * 0.75;
  Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 80 }); key.shadow.camera.updateProjectionMatrix();
  sprite.setSun(sun);
  sprite.setPaint({ on: state.paint === 'on' });
  if (state.look === 'pixel') { sprite.useToon(true); sprite.render(); renderer.domElement.style.imageRendering = 'pixelated'; }
  else { sprite.useToon(false); renderer.setRenderTarget(null); renderer.render(scene, sprite.camera); renderer.domElement.style.imageRendering = 'auto'; }
  // 원본 겹쳐 보기: 정면 맞춤 + 전체일 때 화면에 같은 크기로 겹침
  const ref = document.getElementById('ref');
  if (ref.dataset.src !== M.ref) { ref.src = M.ref; ref.dataset.src = M.ref; }
  ref.classList.toggle('on', state.ref === 'on');
  if (state.ref === 'on' && state.angle === 'match' && state.zoom === 'all') {
    const ph = h * M.h / full, pw = ph * M.w / M.h;
    Object.assign(ref.style, { left: `${(w - pw) / 2}px`, top: `${(h - ph) / 2}px`, width: `${pw}px`, height: `${ph}px`, right: 'auto', bottom: 'auto', opacity: 0.5, border: 'none', pointerEvents: 'none' });
  } else {
    Object.assign(ref.style, { left: 'auto', top: 'auto', right: '8px', bottom: '8px', width: 'min(38vw, 420px)', height: 'auto', opacity: 1, border: '2px solid #fff' });
  }
}
document.querySelectorAll('.bar button').forEach((b) => b.addEventListener('click', async () => {
  const [prop] = Object.keys(b.dataset);
  state[prop] = b.dataset[prop];
  b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  await draw();
}));
// 처음 고른 모델 버튼 표시
document.querySelectorAll('[data-model]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.model === state.model));
addEventListener('resize', draw);
await draw();
document.getElementById('loading').remove();
window.__ready = true;
