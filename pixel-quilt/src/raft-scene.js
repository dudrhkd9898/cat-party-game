// 바다 뗏목 맵 장면 (2026-12-19 첫 판). tools/maps/make_raft.py 가 만든 raft-sea.glb·.json·-ao.png·-shore.png 를 읽음.
// 군고구마 캠프(camp-scene.js)와 같은 찰흙 그림(clay-look.js)을 쓰되, 맑은 낮 색과 바다 위 뗏목.
// 뗏목 조각(판자 15장·통나무 3개·밧줄)은 따로 두어 게임이 하나씩 줄이고 떨어뜨림. 상어·물고기는 본(복제해서 씀).
// 좌표: 뗏목 (x, y) → three (x, 높이, -y). 판자 윗면 = 높이 0.
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { clayMaterial, makeSky, makeSea } from './clay-look.js';
import { makeUniforms, PITCH } from './camp-scene.js';
import { loadProps } from './props.js';

const col = (h) => new THREE.Color(h);

/** 맑은 낮 하늘·바다 색 */
export function dayColors(U) {
  U.uSkyTL.value = col('#a9cfe8'); U.uSkyTR.value = col('#c7e1f1'); U.uSkyHL.value = col('#f5e9dc'); U.uSkyHR.value = col('#f7ecdc');
  U.uSunGlow.value = col('#2c2412');
  U.uSeaNear.value = col('#4fbac0'); U.uSeaMid.value = col('#6ccbc8'); U.uSeaFar.value = col('#bfe4dc'); U.uFoam.value = col('#f2fbf6');
}

/**
 * o.touch: 휴대폰이면 그림자 지도를 작게
 * 돌려주는 것: info, U, raftG(뗏목과 그 위의 것을 담는 묶음: 기울이고 흔듦), planks[k], logs[i], ropes[{col, log, mesh}],
 *   shark·fishSmall·fishBig(본 Mesh, 복제해서 씀), update(t)
 */
export async function buildRaftScene(scene, o = {}) {
  const base = o.base || window.MAP_BASE || './maps/', name = 'raft-sea';
  const U = makeUniforms(); dayColors(U); U.uHorizon.value = 0.8;
  const sun = new THREE.DirectionalLight('#fff3d2', 2.55);
  sun.position.set(0.75, 0.62, 0.42).normalize().multiplyScalar(12);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(o.touch ? 2048 : 4096); sun.shadow.radius = o.touch ? 3 : 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 30 });
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#e6f1ff', '#f2d9bd', 1.35); scene.add(hemi);
  const fill = new THREE.DirectionalLight('#cfe0f4', 0.42); fill.position.set(-3.5, 4.5, 6); scene.add(fill);
  scene.add(makeSky(U));

  const tex = (url) => new Promise((res, rej) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; res(t); }, undefined, rej));
  const info = await (await fetch(base + name + '.json')).json();
  const [gltf, aoT, shoreT, sharkG] = await Promise.all([loadGLB(window.RAFT_GLB || base + name + '.glb'), tex(base + info.ao.file), tex(base + info.shore.file), loadProps('shark')]);
  U.uAoMap.value = aoT; U.uAoBox.value.set(...info.ao.box); U.uShore.value = shoreT; U.uShoreBox.value.set(...info.shore.box); U.uShoreMax.value = info.shore.max;

  const world = new THREE.Group(); scene.add(world);
  const raftG = new THREE.Group(); scene.add(raftG);
  const mats = {}; const mat = (k) => mats[k] || (mats[k] = clayMaterial(k, U));
  const planks = [], logs = [], ropes = []; let shark = null, fishSmall = null, fishBig = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((m) => {
    if (!m.isMesh) return;
    const nm = m.name || m.parent?.name || '';
    const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld);
    let kind = nm.startsWith('K_') ? nm.slice(2).replace(/_\d+$/, '') : /^(Plank|Log)_/.test(nm) ? 'wood' : /^Rope_/.test(nm) ? 'rope' : /^Shark/.test(nm) ? 'shark' : /^Fish/.test(nm) ? 'fish' : 'wood';
    const mesh = new THREE.Mesh(g, mat(kind)); mesh.name = nm; mesh.castShadow = true; mesh.receiveShadow = true;
    let r;
    if ((r = nm.match(/^Plank_(\d+)/))) { planks[+r[1]] = mesh; raftG.add(mesh); }
    else if ((r = nm.match(/^Log_(\d+)/))) { logs[+r[1]] = mesh; raftG.add(mesh); }
    else if ((r = nm.match(/^Rope_(\d+)_(\d+)/))) { ropes.push({ col: +r[1], log: +r[2], mesh }); raftG.add(mesh); }
    else if (/^Shark/.test(nm)) return;   // 예전 상어(2026-12-23부터 props/shark.glb 를 씀)
    else if (/^Fish_small/.test(nm)) fishSmall = mesh;
    else if (/^Fish_big/.test(nm)) fishBig = mesh;
    else world.add(mesh);
  });
  // 상어(tools/creatures/make_shark.py, 사용자 그림대로): 그림은 앞이 +Z → 게임은 앞이 +X, 길이 1.12m
  shark = new THREE.Mesh(sharkG.Shark.rotateY(Math.PI / 2).scale(1.12, 1.12, 1.12), mat('shark')); shark.castShadow = shark.receiveShadow = true;
  const sea = makeSea(U, info.sea_z); scene.add(sea);
  function update(t) { U.uT.value = t; }
  return { info, U, sun, hemi, fill, world, raftG, planks, logs, ropes, shark, fishSmall, fishBig, sea, update };
}

/** 게임 카메라: 뗏목이 화면 가로의 약 70%, 섬이 수평선에 앉게 수평선 높이를 맞춤 */
export function placeRaftCam(cam, U, aspect, info, { w = 4.4, cx = 0, cy = 0.36, shake = [0, 0] } = {}) {
  const W = Math.max(w, (w / (16 / 9)) * aspect), H = W / aspect;
  cam.left = -W / 2; cam.right = W / 2; cam.top = H / 2; cam.bottom = -H / 2; cam.near = 0.1; cam.far = 80; cam.updateProjectionMatrix();
  const dir = new THREE.Vector3(0, -Math.sin(PITCH), -Math.cos(PITCH)), tgt = new THREE.Vector3(cx + shake[0], shake[1], -cy);
  cam.position.copy(tgt).addScaledVector(dir, -30); cam.up.set(0, Math.cos(PITCH), -Math.sin(PITCH)); cam.lookAt(tgt);
  // 섬이 놓인 바다 줄(섬 가운데 깊이)이 화면에서 어디인지 → 그 높이를 수평선으로
  const yh = info.island ? (info.island.front * 0.35 + info.island.back * 0.65) : 2.6;
  const up = (yh - cy) * Math.sin(PITCH) + info.sea_z * Math.cos(PITCH);
  U.uHorizon.value = Math.min(0.97, 0.5 + up / H);
  U.uOrtho.value = 1; U.uCamDir.value.copy(dir);
  U.uSunUV.value.set(0.9, U.uHorizon.value + 0.08); U.uGlitter.value.set(0.82, 0.16);
}
