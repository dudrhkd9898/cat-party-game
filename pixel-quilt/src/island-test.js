// 냥봉산 섬 느낌 시험 화면 (2026-12-02): 지도(섬 전체) / 칸 확대 / 휴식 공간을 픽셀 스프라이트 방식으로 본다
import * as THREE from 'three';
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createSpriteLook } from './sprite-look.js';
import { loadGLB } from './load-glb.js';
import { buildIsland, skyTexture } from './island-world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = new URLSearchParams(location.search);
const state = { view: Q.get('view') || 'map', look: Q.get('look') || 'pixel', paint: Q.get('paint') || 'on', ver: Q.get('ver') || 'v3' };

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();

const key = new THREE.DirectionalLight('#fff1de', 2.6);
key.castShadow = true; key.shadow.mapSize.set(4096, 4096);
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
const hemi = new THREE.HemisphereLight('#c9dcff', '#8f8a70', 1.3);
scene.add(key, key.target, hemi);

// 풀포기·나무 (Quaternius CC0)
const pg = await loadGLB(window.PLANTS_URL || './board/plants.glb');
const plants = {};
for (const o of pg.scene.children) plants[o.name] = o;   // 재질이 여럿인 모델은 묶음(Group)으로 옴
// 나무·덤불 잎 색을 섬 풀색 쪽으로 (원래 팩의 잎은 칙칙한 올리브색). 줄기·열매 색은 그대로
{
  const hsl = {}, leaf = new THREE.Color('#5fae3e');
  pg.scene.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!m.color || m.userData.fixed) continue;
      m.color.getHSL(hsl);
      if (hsl.h > 0.14 && hsl.h < 0.45 && hsl.s > 0.2) { const l = hsl.l; m.color.copy(leaf).offsetHSL(0, 0, (l - 0.3) * 0.6); }
      m.userData.fixed = true;
    }
  });
}
// 1판(처음 시험)과 2판(색·모양·공기 손질)을 둘 다 만들어 두고 버튼으로 바꿔 봄
const builds = { v1: buildIsland(plants, 'v1'), v2: buildIsland(plants, 'v2'), v3: buildIsland(plants, 'v3') };
for (const b of Object.values(builds)) scene.add(b.group);
const sky = { v1: skyTexture('v1'), v2: skyTexture('v2'), v3: skyTexture('v2') };
const { nodes, rest, shelf } = builds.v3;
// 빛: 1판 = 흰 빛 + 회색 그늘, 2판 = 따뜻한 빛 + 보랏빛 그늘
const LIGHT = { v3: null, v1: { key: '#fff1de', ki: 2.6, sky: '#c9dcff', gnd: '#8f8a70', hi: 1.3 }, v2: { key: '#ffe4bd', ki: 2.9, sky: '#8ea6ff', gnd: '#7a5878', hi: 1.15 } };
LIGHT.v3 = LIGHT.v2;

// 고양이 셋: 두 마리는 칸 돌, 한 마리는 휴식 공간
const fabrics = createFabrics();
const rig = await loadDollRig();
const restNode = nodes.find((n) => n.type === 'rest');
const spots = [
  ['cheese', nodes[restNode.id + 2]], ['mack', nodes[restNode.id + 4]], ['tux', restNode],
];
const cats = spots.map(([k, n], i) => {
  const c = makeFeltDoll(fabrics, rig, k);
  c.object.userData.spriteId = 9001 + i;
  c.object.scale.setScalar(0.78);
  c.object.position.set(n.x + (n.type === 'rest' ? -0.3 : 0), n.y, n.z);
  c.object.rotation.y = (i - 1) * 0.25;
  c.pose('Idle_Loop', 0.4 + i * 0.7);
  scene.add(c.object);
  return c;
});

const sprite = createSpriteLook(renderer, scene, { orthoHeight: 40 });
sprite.prepare(scene);

const VIEWS = {
  map: { tgt: V(0, 10.5, 9), h: 36, dir: V(0, -0.42, -1), label: '지도: 섬 전체 (위 바위산·설산은 자리만 잡은 임시 모양)' },
  path: { tgt: V(nodes[restNode.id + 3].x * 0.6, nodes[restNode.id + 3].y + 0.6, 0), h: 4.6, dir: V(0, -0.3, -1), label: '칸 확대: 주상절리 계단 단 + 홀로 선 기둥 칸 (이끼 윗면)' },
  rest: { tgt: V(rest.x, shelf.top + 1.0, shelf.z), h: 6.2, dir: V(0, -0.32, -1), label: '휴식 공간: 풀밭 + 도리이, 상자, 털실, 생선 말리는 대, 스크래처, 고양이 돌등, 나무' },
};

function draw() {
  const v = VIEWS[state.view];
  for (const [k, b] of Object.entries(builds)) b.group.visible = k === state.ver;
  scene.background = sky[state.ver];
  const L = LIGHT[state.ver];
  key.color.set(L.key); key.intensity = L.ki; hemi.color.set(L.sky); hemi.groundColor.set(L.gnd); hemi.intensity = L.hi;
  sprite.setHaze({ on: state.ver !== 'v1' && state.view === 'map', color: '#a9d3f3', near: 24, far: 62, max: 0.75 });
  // 칸 확대 화면 깊이: 고양이가 선 곳 앞쪽으로 카메라 기준점을 맞춤
  const tgt = v.tgt.clone();
  if (state.view === 'path') tgt.z = nodes[restNode.id + 3].z;
  renderer.setSize(innerWidth, innerHeight);
  sprite.setOrthoHeight(v.h); sprite.resize();
  sprite.placeCamera(tgt, v.dir.clone().normalize());
  const sun = V(-0.55, 1, 0.75).normalize();
  key.position.copy(tgt).addScaledVector(sun, 45); key.target.position.copy(tgt);
  const s = Math.max(v.h, 8) * 0.9;
  Object.assign(key.shadow.camera, { left: -s * 1.3, right: s * 1.3, top: s, bottom: -s, near: 1, far: 120 }); key.shadow.camera.updateProjectionMatrix();
  sprite.setSun(sun);
  sprite.setPaint({ on: state.paint === 'on' });
  if (state.look === 'pixel') { sprite.useToon(true); sprite.render(); renderer.domElement.style.imageRendering = 'pixelated'; }
  else { sprite.useToon(false); renderer.setRenderTarget(null); renderer.render(scene, sprite.camera); renderer.domElement.style.imageRendering = 'auto'; }
  document.getElementById('label').textContent = v.label;
}
document.querySelectorAll('.bar button').forEach((b) => {
  const [p] = Object.keys(b.dataset);
  b.setAttribute('aria-pressed', state[p] === b.dataset[p]);
  b.addEventListener('click', () => {
    state[p] = b.dataset[p];
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    draw();
  });
});
addEventListener('resize', draw);
draw();
document.getElementById('loading').remove();
window.__ready = true;
