// 기둥 절벽 견본 보기 (tools/terrain/wall_sample.py → public/sample/wall-sample.glb)
// 좁게 / 추천 / 넓게 세 가지를 루트 말판 "섞기" 방식(툰 빛 + 손그림 선, 지형 외곽선 없음)으로 그림. 고양이(키 0.2m)로 크기 비교.
// 주소: ?view=narrow|mid|wide|all  (all = 지도 크기로 셋 다)
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createSpriteLook } from './sprite-look.js';

const Q = new URLSearchParams(location.search);
// ?sample=painted : 그림 기둥 절벽 견본 (tools/terrain/painted_sample.py) — 왼쪽 모양만 / 오른쪽 모양 + 그림
const PAINTED = Q.get('sample') === 'painted';
const VIEWS = PAINTED
  ? { painted: ['그림 벽', 1.5, 2.4], all: ['지도 크기', 1.5, 15.2] }
  : { narrow: ['좁게', -2.9, 2.4], mid: ['추천', 0, 2.4], wide: ['넓게', 2.9, 2.4], all: ['지도 크기 (셋 다)', 0, 15.2] };
const view = VIEWS[Q.get('view')] ? Q.get('view') : PAINTED ? 'painted' : 'mid';
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#bcd6ec');

const g = await loadGLB(PAINTED ? (window.PAINTED_SAMPLE || './sample/painted-sample.glb') : (window.WALL_SAMPLE || './sample/wall-sample.glb'));
g.scene.traverse((o) => {
  if (!o.isMesh) return;
  if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();   // 면마다 꼭짓점이 따로라 평평한 면 방향이 됨
  const top = o.name.endsWith('_top'), ground = o.name.startsWith('ground');
  const map = !top && !ground && o.material.map;
  if (map) { map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapNearestFilter; map.colorSpace = THREE.SRGBColorSpace; }
  o.material = new THREE.MeshStandardMaterial(map ? { map, roughness: 1, flatShading: true } : { color: top || ground ? '#9cb256' : '#a39597', roughness: 1, flatShading: true });
  o.castShadow = o.receiveShadow = true;
  o.userData.paint = 'rock'; o.userData.noLine = true;
});
scene.add(g.scene);

const key = new THREE.DirectionalLight('#fff1de', 2.4);
key.position.set(-7, 5, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);   // 해를 옆에서 비추게 해서 꺾인 면마다 밝기 차이가 나게
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 4, bottom: -2, near: 1, far: 20 }); key.shadow.camera.updateProjectionMatrix();   // far를 줄여야 bias가 cm 단위로 작아짐
key.shadow.bias = -0.0003; key.shadow.normalBias = 0.006;   // 작은 턱(5~10cm)의 그림자도 남게
scene.add(key, new THREE.HemisphereLight('#c4dcdc', '#a8949c', 1.3));

const fabrics = createFabrics(), rig = await loadDollRig();
(PAINTED ? [1.5] : [-2.9, 0, 2.9]).forEach((x, i) => {
  const c = makeFeltDoll(fabrics, rig, ['cheese', 'mack', 'tux'][i]);
  c.object.userData.spriteId = 9001 + i;
  c.object.position.set(x + 0.5, 0, 0.25); c.poseMix([['Idle_Loop', 0, 1]]);
  c.object.scale.setScalar(1); c.object.updateMatrixWorld(true);
  const h = new THREE.Box3().setFromObject(c.object).getSize(new THREE.Vector3()).y;
  c.object.scale.setScalar(0.2 / h);
  scene.add(c.object);
});

const sprite = createSpriteLook(renderer, scene, { orthoHeight: view === 'all' ? 15.2 : 2.4 });
sprite.prepare(scene); sprite.useToon(true); sprite.setPaint({ on: true, dark: !PAINTED }); sprite.setInner({ mode: 1 });
sprite.setSun(new THREE.Vector3(-7, 5, 4));
const [label, cx, h] = VIEWS[view];
document.getElementById('tag').textContent = `기둥 절벽 견본 · ${label}`;
const bar = document.getElementById('bar');
for (const [k, [l]] of Object.entries(VIEWS)) {
  const b = document.createElement('button'); b.textContent = l; b.setAttribute('aria-pressed', String(k === view));
  b.onclick = () => { const u = new URL(location.href); u.searchParams.set('view', k); location.href = u; };
  bar.appendChild(b);
}
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); sprite.resize(); });
renderer.setAnimationLoop(() => {
  sprite.setOrthoHeight(h);
  sprite.placeCamera(new THREE.Vector3(cx, view === 'all' ? 1.1 : 1.05, 0), new THREE.Vector3(0, -0.21, -1).normalize());
  if (Q.get('raw')) { sprite.useToon(false); renderer.setRenderTarget(null); renderer.render(scene, sprite.camera); } else sprite.render();
});
window.__ready = true;
