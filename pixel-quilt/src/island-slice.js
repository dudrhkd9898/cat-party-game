// 냥봉섬 · 벽 한 구간 시험 화면 (2026-12-10)
// 전체를 만들기 전에 한 구간을 게임 화면 방식(픽셀 스프라이트)으로 끝까지 뽑아 보는 화면.
//   지형: tools/island/export_slice.py 가 art/island/groove_fold_v8.blend 에서 내보낸 public/island/island-slice.glb (섬 모양은 그대로)
//   색: src/island-look.js (영상 방식) · 선·픽셀 맞춤: src/sprite-look.js
// 화면 크기와 상관없이 1m = 같은 칸 수(넓게 32칸, 가까이 64칸, 아주 가까이 128칸)로 그린다 → TV(640×360)에서 보이는 것과 같은 촘촘함. 화면이 작으면 보이는 범위만 좁아진다.
// 주소 옵션: ?x=&y=&z=(볼 곳, Blender 좌표) &zoom=wide|close|near &ppm=(1m 칸 수 직접) &px=1|2|3 &mode=video|plain &crev=on|off &line=paint|none|all &tag=on|off &ui=0 &debug=1|2|3
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { createSpriteLook } from './sprite-look.js';
import { createIslandLook, prepareTerrainGeometry, splitTerrain } from './island-look.js';

const Q = new URLSearchParams(location.search);
const GLB = window.ISLAND_GLB || './island/island-slice.glb';
const META = window.ISLAND_META || './island/island-slice.json';
const PPM = { wide: 32, close: 64, near: 128 };            // 1m 를 몇 칸(픽셀)으로 그릴지. 넓게 = 해변 클로즈업(TV 가로 20m)과 같음. 고양이(0.4m) 키 = 13 / 26 / 51칸
const B = (x, y, z) => new THREE.Vector3(x, z, -y);        // Blender 좌표(x 오른쪽, y 안쪽, z 위) → 화면 좌표
const num = (k, d) => (Q.get(k) === null || Number.isNaN(Number(Q.get(k))) ? d : Number(Q.get(k)));

const state = {
  mode: Q.get('mode') || 'video',     // video = 영상 방식(단계마다 색조가 바뀜) · plain = 밝기만
  crev: Q.get('crev') || 'on',        // 틈 그늘
  line: Q.get('line') || 'paint',     // paint = 틈 선 + 밝은 테 · none · all = 윤곽선도
  zoom: Q.get('zoom') || 'wide',
  px: num('px', 0),                   // 한 칸을 화면 몇 점으로 키울지(0 = 화면 높이에 약 360칸이 들어가게 자동)
  tag: Q.get('tag') || 'off',
  cat: Q.get('cat') || 'on',          // 크기 비교용 임시 고양이(키 0.4m)
};

const ppm = () => num('ppm', 0) || PPM[state.zoom];        // ?ppm=106.7 처럼 직접 줄 수도 있음(Blender 미리보기와 같은 구도로 찍을 때)
const view = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();

const meta = await (await fetch(META)).json();
const look = createIslandLook(meta);
look.uniforms.uIslDebug.value = num('debug', 0);
const toSun = B(...meta.toSun).normalize();                // 해가 있는 쪽(Blender 미리보기와 같은 방향: 앞 오른쪽 위)
const DIR = B(0, Math.sin(Math.PI / 3), -Math.cos(Math.PI / 3)).normalize();   // 게임 각도: 30° 내려다봄

// ---------- 해와 그림자 ----------
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const sR = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), toSun).normalize(), sU = new THREE.Vector3().crossVectors(toSun, sR).normalize();
/** 그림자 지도를 지금 보이는 곳에 맞춤(지도 칸에 맞춰 자리 잡아서 움직일 때 그림자 가장자리가 떨리지 않게) */
function fitShadow(center, viewW, viewH) {
  const half = Math.max(viewW, viewH * 2) / 2 + 4, cam = sun.shadow.camera;
  if (cam.right !== half) { cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half; cam.near = 1; cam.far = 130; cam.updateProjectionMatrix(); }
  const texel = 2 * half / sun.shadow.mapSize.x;
  const a = Math.round(center.dot(sR) / texel) * texel, b = Math.round(center.dot(sU) / texel) * texel, c = center.dot(toSun);
  sun.target.position.set(0, 0, 0).addScaledVector(sR, a).addScaledVector(sU, b).addScaledVector(toSun, c);
  sun.position.copy(sun.target.position).addScaledVector(toSun, 60);
  sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
}

// ---------- 지형 ----------
const gltf = await loadGLB(GLB);
const src = gltf.scene.getObjectByName('Island');
const parts = splitTerrain(src.geometry, meta.P.STEEP, [num('crease', 26), num('creaseg', 40)]), terrainMat = look.terrainMaterial();
const terrain = new THREE.Group(); terrain.name = 'Terrain';
terrain.userData.spriteId = 500;        // 바위 면과 땅 면은 같은 물체(둘 사이에 외곽선 없음)
terrain.userData.noLine = true;         // 지형에는 외곽선 없음
const rock = new THREE.Mesh(parts.rock, terrainMat), ground = new THREE.Mesh(parts.ground, terrainMat);
rock.userData.paint = 'rock';           // 손그림 선은 바위 면에만(오목한 틈 = 어두운 1픽셀 선, 해를 받는 볼록 모서리 = 밝은 1픽셀 선)
for (const o of [rock, ground]) { o.castShadow = o.receiveShadow = true; terrain.add(o); }
src.parent.remove(src); src.geometry.dispose();
gltf.scene.add(terrain);
for (const [name, color] of [['Waterfall', null], ['FaceHoles', '#3A2C3C'], ['Stone', '#A8949C']]) {
  const o = gltf.scene.getObjectByName(name);
  if (!o) continue;
  o.geometry = prepareTerrainGeometry(o.geometry);
  o.material = color ? look.plainMaterial(color) : look.fallMaterial();      // 물길·폭포는 빛을 받지 않는 물 재질
  o.castShadow = !!color; o.receiveShadow = !!color; o.userData.noLine = true;
}
// 바다: 물가까지 거리 지도로 물거품 줄·얕은 물 띠를 나눔
const shoreMap = await new THREE.TextureLoader().loadAsync(window.ISLAND_SHORE || './island/' + meta.shore.file);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), look.seaMaterial('#8FD1E6', shoreMap, meta.shore));
sea.position.y = meta.shore.seaZ; sea.receiveShadow = true; sea.userData.noLine = true;
scene.add(gltf.scene, sea);

// ---------- 크기 비교용 임시 고양이(키 0.4m, 해변 클로즈업에서 쓰던 덩어리 모양) ----------
const CAT_H = 0.4;
const CATS = [['#E39446', -5.0, 1.3, 0.5], ['#7F90AD', -3.4, 3.4, -0.4], ['#3A3942', 4.4, 2.0, 2.6], ['#E58FA8', 5.6, 3.1, -0.9]];   // 색, x, y(Blender), 돌린 각: 벽 앞·벽 위에 둘씩
const cats = new THREE.Group(); scene.add(cats);
{
  const prop = gltf.scene.getObjectByName('CatProp');
  if (prop) {
    prop.parent.remove(prop);
    const g = prepareTerrainGeometry(prop.geometry); g.computeBoundingBox();
    const sc = CAT_H / (g.boundingBox.max.y - g.boundingBox.min.y), ray = new THREE.Raycaster();
    for (const [color, x, y, rot] of CATS) {
      ray.set(new THREE.Vector3(x, 60, -y), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObjects([rock, ground])[0];
      if (!hit) continue;
      const c = new THREE.Mesh(g, look.plainMaterial(color));
      c.position.copy(hit.point); c.scale.setScalar(sc); c.rotation.y = rot; c.castShadow = c.receiveShadow = true;
      cats.add(c);
    }
  }
}
scene.background = new THREE.Color('#8FD1E6');

// ---------- 픽셀 스프라이트 ----------
const sprite = createSpriteLook(renderer, scene, { orthoHeight: 10, lowH: 1e6 });   // lowH 를 아주 크게: 그리는 크기 = 캔버스 크기 그대로(확대는 CSS 로)
sprite.camera.far = 400;
sprite.prepare(scene);
scene.traverse((o) => { if (o.isMesh) o.userData.toonMat = o.userData.feltMat = o.material; });   // 색은 island-look 재질 그대로 씀
sprite.setSun(toSun);
sprite.setPaint({ on: true, edge: num('edge', 34), lit: num('lit', 0.5), gain: num('gain', 1.22), dark: true });
sprite.setInner({ mode: 1 });

// ---------- 보는 곳 ----------
const target = B(num('x', -4), num('y', 2.3), num('z', 1.4));
const right = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3();
let k = 1, bufW = 1, bufH = 1, dirty = true;
function layout() {
  const W = view.clientWidth, H = view.clientHeight;
  k = state.px || Math.max(1, Math.round(H / 360));
  bufW = Math.max(2, Math.ceil(W / k)); bufH = Math.max(2, Math.ceil(H / k));
  renderer.setSize(bufW, bufH, false);
  const c = renderer.domElement; c.style.width = bufW * k + 'px'; c.style.height = bufH * k + 'px';
  sprite.resize();
  sprite.setOrthoHeight(bufH / ppm());
  dirty = true;
}
const U0 = target.clone();
function pan(dx, dy) {
  sprite.camera.matrixWorld.extractBasis(right, up, fwd);
  target.addScaledVector(right, dx).addScaledVector(up, dy);
  const x = THREE.MathUtils.clamp(target.dot(right), -22, 22), u = THREE.MathUtils.clamp(target.dot(up), U0.dot(up) - 8, U0.dot(up) + 14);
  target.addScaledVector(right, x - target.dot(right)).addScaledVector(up, u - target.dot(up));
  dirty = true;
}

// ---------- 이름표 ----------
const TAGS = [['직접 만드신 벽', -4.3, 2.5, 2.5], ['폭포', 0.0, 3.2, 3.6], ['스크립트로 만든 벽', 4.9, 2.8, 2.7], ['스크립트로 만든 벽(왼쪽)', -10.6, 4.6, 2.6]];
const tagBox = document.getElementById('tags');
const tagEls = TAGS.map(([t]) => { const s = document.createElement('span'); s.textContent = t; tagBox.appendChild(s); return s; });
function placeTags() {
  tagBox.style.display = state.tag === 'on' ? '' : 'none';
  if (state.tag !== 'on') return;
  TAGS.forEach(([, x, y, z], i) => { const [sx, sy] = sprite.toScreen(B(x, y, z)); tagEls[i].style.left = sx * k + 'px'; tagEls[i].style.top = sy * k + 'px'; });
}

function draw() {
  dirty = false;
  sprite.placeCamera(target, DIR);
  sprite.camera.position.addScaledVector(DIR, -100);      // 직교 카메라라 뒤로 물러나도 그림은 같음(큰 화면에서 앞쪽이 잘리지 않게)
  sprite.camera.updateMatrixWorld();
  fitShadow(target, bufW / ppm(), bufH / ppm());
  sprite.render();
  placeTags();
}

// ---------- 버튼 ----------
const KEYS = ['mode', 'crev', 'line', 'zoom', 'px', 'tag', 'cat'];
function apply() {
  look.uniforms.uIslMode.value = state.mode === 'plain' ? 1 : 0;
  look.uniforms.uIslCrev.value.x = state.crev === 'on' ? 1 : 0;
  sprite.setPaint({ on: state.line !== 'none' });
  rock.userData.noLineKind = ground.userData.noLineKind = state.line !== 'all';
  cats.visible = state.cat === 'on';
  layout();
  for (const b of document.querySelectorAll('.bar button')) {
    for (const key of KEYS) if (b.dataset[key] !== undefined) b.setAttribute('aria-pressed', String(key === 'px' ? Number(b.dataset.px) === k : b.dataset[key] === state[key]));
  }
}
const bar = document.getElementById('bar'), menu = document.getElementById('menu'), hint = document.getElementById('hint');
bar.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  for (const key of KEYS) if (b.dataset[key] !== undefined) state[key] = key === 'px' ? Number(b.dataset.px) : b.dataset[key];
  apply();
});
menu.addEventListener('click', () => { const on = bar.classList.toggle('off'); menu.setAttribute('aria-pressed', String(!on)); });
if (innerHeight < 480) menu.click();     // 가로로 눕힌 휴대폰: 설정을 접은 채로 시작
if (Q.get('ui') === '0') for (const id of ['bar', 'top', 'hint']) document.getElementById(id).style.display = 'none';

let drag = null;
view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; view.setPointerCapture(e.pointerId); view.style.cursor = 'grabbing'; hint.classList.add('off'); });
view.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const s = 1 / k / ppm();
  pan(-(e.clientX - drag.x) * s, (e.clientY - drag.y) * s);
  drag.x = e.clientX; drag.y = e.clientY;
});
const end = () => { drag = null; view.style.cursor = 'grab'; };
view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
addEventListener('keydown', (e) => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (d) { pan(d[0] * 0.5, d[1] * 0.5); e.preventDefault(); }
});
addEventListener('resize', layout);
setTimeout(() => hint.classList.add('off'), 6000);

apply();
// 물(물거품·폭포)은 1초에 6장으로 끊어서 움직임. ?still=1 이면 멈춤(사진용: ?t=초 로 시각 고정)
const STILL = Q.get('still') === '1'; let step = -1;
look.sea.uIslTime.value = num('t', 0);
(function loop(now) {
  if (!STILL) { const s6 = Math.floor((now || 0) / 1000 * 6); if (s6 !== step) { step = s6; look.sea.uIslTime.value = s6 / 6; dirty = true; } }
  if (dirty) draw();
  requestAnimationFrame(loop);
})();
document.getElementById('loading').remove();
/** 시험·사진용: __slice.set({mode:'plain'}), __slice.go(x, y, z), __slice.look.uniforms…, __slice.redraw() */
window.__slice = {
  state, look, sprite, target, terrain, sun,
  set(o) { Object.assign(state, o); apply(); },
  go(x, y, z) { target.copy(B(x, y, z)); dirty = true; },
  redraw() { dirty = true; },
  get size() { return [bufW, bufH, k]; },
  ready: true,
};
