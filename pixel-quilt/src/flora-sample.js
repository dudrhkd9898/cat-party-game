// 풀밭·나무 견본 (src/flora.js): 단 하나 + 앞 바닥에 풀 카드, 둥근 나무·침엽수·덤불, 고양이(키 0.2m)로 크기 비교.
// 루트 말판 "4 그림 절벽"과 같은 빛(해는 화면 왼쪽 앞). 주소 ?view=close|map
import * as THREE from 'three';
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createSpriteLook } from './sprite-look.js';
import { grassField, roundTree, pineTree, bush } from './flora.js';

const Q = new URLSearchParams(location.search);
const VIEWS = { close: ['가까이', 0, 0.75, 2.4], mid: ['조금 멀리', 0, 0.9, 5], map: ['지도 크기', 0, 1.2, 15.2] };
const view = VIEWS[Q.get('view')] ? Q.get('view') : 'close';
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#bcd6ec');
const SUN = new THREE.Vector3(-7, 6, 6);

// 땅: 앞 바닥(높이 0) + 뒤 단(높이 0.5, 앞벽은 그림 절벽 색)
const BASE_GRASS = '#8fa94b', WALL = '#a18a8f';
const ground = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 3), new THREE.MeshStandardMaterial({ color: BASE_GRASS, roughness: 1 }));
ground.position.set(0, -0.05, 0.5);
const step = new THREE.Mesh(new THREE.BoxGeometry(8, 0.5, 1.2), [WALL, WALL, BASE_GRASS, WALL, WALL, WALL].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1 })));
step.position.set(0, 0.25, -1.4);
for (const m of [ground, step]) { m.castShadow = m.receiveShadow = true; m.userData.noLine = true; scene.add(m); }

// 나무·덤불 자리 (풀 색을 어둡게 미는 데도 씀)
const PLANTS = [
  { make: () => roundTree({ h: 1.0, seed: 1 }), x: -1.3, y: 0, z: 0.1 },
  { make: () => pineTree({ h: 1.3, seed: 2 }), x: 1.4, y: 0.5, z: -1.3 },
  { make: () => roundTree({ h: 0.8, seed: 4 }), x: -0.2, y: 0.5, z: -1.5 },
  { make: () => bush({ w: 0.5, seed: 3 }), x: 0.55, y: 0, z: 0.35 },
  { make: () => bush({ w: 0.35, seed: 5, flowers: false }), x: -2.2, y: 0, z: 0.7 },
];
for (const p of PLANTS) { const o = p.make(); o.position.set(p.x, p.y, p.z); scene.add(o); }
const darkAt = (x, z) => {
  let d = 0;
  for (const p of PLANTS) d = Math.max(d, 1 - Math.hypot(x - p.x, z - p.z) / 0.6);       // 나무·덤불 둘레
  if (z < -0.75 && z > -0.95) d = Math.max(d, 0.6);                                       // 단 벽 밑
  return Math.max(0, d);
};
const rnd = (i, s) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
scene.add(grassField({ area: 8 * 2.9, sample: (i) => ({ x: -4 + rnd(i, 1) * 8, y: 0, z: -0.85 + rnd(i, 2) * 2.9 }), dark: darkAt, seed: 1 }));
scene.add(grassField({ area: 8 * 1.15, sample: (i) => ({ x: -4 + rnd(i, 3) * 8, y: 0.5, z: -1.95 + rnd(i, 4) * 1.15 }), dark: darkAt, seed: 2 }));

const key = new THREE.DirectionalLight('#fff1de', 2.4);
key.position.copy(SUN); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 5, bottom: -3, near: 1, far: 25 }); key.shadow.camera.updateProjectionMatrix();
key.shadow.bias = -0.0003; key.shadow.normalBias = 0.006;
scene.add(key, new THREE.HemisphereLight('#c8c4dc', '#a89aa0', 1.3));

const fabrics = createFabrics(), rig = await loadDollRig();
const cat = makeFeltDoll(fabrics, rig, 'cheese');
cat.object.userData.spriteId = 9001; cat.poseMix([['Idle_Loop', 0, 1]]);
cat.object.updateMatrixWorld(true);
const ch = new THREE.Box3().setFromObject(cat.object).getSize(new THREE.Vector3()).y;
cat.object.scale.setScalar(0.2 / ch); cat.object.position.set(0.15, 0, 0.7); scene.add(cat.object);

const sprite = createSpriteLook(renderer, scene, { orthoHeight: VIEWS[view][3] });
sprite.prepare(scene); sprite.useToon(true); sprite.setPaint({ on: true, dark: false }); sprite.setInner({ mode: 1 }); sprite.setSun(SUN);
const [label, cx, cy, h] = VIEWS[view];
document.getElementById('tag').textContent = `풀밭·나무 견본 · ${label}`;
const bar = document.getElementById('bar');
for (const [k, [l]] of Object.entries(VIEWS)) {
  const b = document.createElement('button'); b.textContent = l; b.setAttribute('aria-pressed', String(k === view));
  b.onclick = () => { const u = new URL(location.href); u.searchParams.set('view', k); location.href = u; };
  bar.appendChild(b);
}
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); sprite.resize(); });
renderer.setAnimationLoop(() => {
  sprite.setOrthoHeight(h);
  sprite.placeCamera(new THREE.Vector3(cx, cy, 0), new THREE.Vector3(0, -0.21, -1).normalize());
  sprite.render();
});
window.__ready = true;
