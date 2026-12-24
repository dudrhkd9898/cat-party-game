// 바다 뗏목 맵 장면 (2026-12-19 첫 판). tools/maps/make_raft.py 가 만든 raft-sea.glb·.json·-ao.png·-shore.png 를 읽음.
// 군고구마 캠프(camp-scene.js)와 같은 찰흙 그림(clay-look.js)을 쓰되, 맑은 낮 색과 바다 위 뗏목.
// 뗏목 조각(통나무 15개·받침목 3개·밧줄)은 따로 두어 게임이 하나씩 줄이고 떨어뜨림. 상어·물고기는 본(복제해서 씀).
// 좌표: 뗏목 (x, y) → three (x, 높이, -y). 판자 윗면 = 높이 0.
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { clayMaterial, makeSky, horizonFinish } from './clay-look.js';
import { createOcean } from './water/ocean.js';
import { makeUniforms, PITCH } from './camp-scene.js';
import { loadProps } from './props.js';
import { loadShark } from './shark.js';

const col = (h) => new THREE.Color(h);

/** 바다 부품(water/ocean.js)의 맑은 낮 색. 바다 뗏목과 물고기 선별 기계가 같은 바다 */
export const SEA_LOOK = { albedo: [0.42, 0.75, 0.73], deep: [0.24, 0.57, 0.60], shore: [0.74, 0.93, 0.87], shallowTint: [0.66, 0.90, 0.85], sss: [0.45, 0.78, 0.73], sky: [0.86, 0.94, 0.95], glint: 0.25, sparkle: 0.5, scattered: 0.05 };

/** 맑은 낮 하늘·바다 색 */
export function dayColors(U) {
  U.uSkyTL.value = col('#a9cfe8'); U.uSkyTR.value = col('#c7e1f1'); U.uSkyHL.value = col('#f5e9dc'); U.uSkyHR.value = col('#f7ecdc');
  U.uSunGlow.value = col('#2c2412');
  U.uSeaNear.value = col('#4fbac0'); U.uSeaMid.value = col('#6ccbc8'); U.uSeaFar.value = col('#bfe4dc'); U.uFoam.value = col('#f2fbf6');
}

/**
 * o.touch: 휴대폰이면 그림자 지도를 작게
 * 돌려주는 것: info, U, raftG(뗏목과 그 위의 것을 담는 묶음: 기울이고 흔듦), logPiece(칸, 길이), beamPiece(길이), ropes[{cols, log, mesh}],
 *   shark(shark.js: group·update), fishSmall·fishBig(본 Mesh, 복제해서 씀), ocean(바다 부품), update(t, dt, cam), render(renderer, cam)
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
  const sky = makeSky(U), unseen = [sky]; scene.add(sky);      // unseen = 물속을 비추는 그림에서 뺄 것(하늘, 그리고 물에 안 닿은 고양이는 게임이 매 장면 넣음: 두 번 그리지 않게)

  const tex = (url) => new Promise((res, rej) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; res(t); }, undefined, rej));
  const info = await (await fetch(base + name + '.json')).json();
  const [gltf, aoT, shoreT, shark, RL] = await Promise.all([loadGLB(window.RAFT_GLB || base + name + '.glb'), tex(base + info.ao.file), tex(base + info.shore.file), loadShark(clayMaterial('shark', U)), loadProps('raftlogs')]);
  info.sea_z -= 0.015;      // 통나무 아랫부분이 물에 잠겨, 물결이 통나무 사이를 드나들며 물거품이 생기는 높이
  U.uAoMap.value = aoT; U.uAoBox.value.set(...info.ao.box); U.uShore.value = shoreT; U.uShoreBox.value.set(...info.shore.box); U.uShoreMax.value = info.shore.max;

  const world = new THREE.Group(); world.position.y = -0.05; scene.add(world);
  const raftG = new THREE.Group(); scene.add(raftG);
  const mats = {}; const mat = (k) => mats[k] || (mats[k] = clayMaterial(k, U));
  const ropes = []; let fishSmall = null, fishBig = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((m) => {
    if (!m.isMesh) return;
    const nm = m.name || m.parent?.name || '';
    const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld);
    let kind = nm.startsWith('K_') ? nm.slice(2).replace(/_\d+$/, '') : /^(Plank|Log)_/.test(nm) ? 'wood' : /^Rope_/.test(nm) ? 'rope' : /^Shark/.test(nm) ? 'shark' : /^Fish/.test(nm) ? 'fish' : 'wood';
    const mesh = new THREE.Mesh(g, mat(kind)); mesh.name = nm; mesh.castShadow = true; mesh.receiveShadow = true;
    if (/^(Plank|Log|Rope)_/.test(nm)) return;   // 예전 판자 뗏목(2026-12-24부터 사용자가 만든 통나무·밧줄 props/raftlogs.glb 을 씀)
    if (/^Shark/.test(nm)) return;   // 예전 상어(지금은 shark.js)
    else if (/^Fish_small/.test(nm)) fishSmall = mesh;
    else if (/^Fish_big/.test(nm)) fishBig = mesh;
    else world.add(mesh);
  });
  // 뗏목: 사용자가 만든 통나무 둘을 번갈아 깔고 밧줄이 하나씩 넘어감(tools/maps/make_raft_logs.py, 타이틀 뗏목과 같은 방식). 통나무는 칸마다 씹히므로 길이대로 조각을 만듦: 끝 모양은 그대로, 가운데만 늘리고 줄임
  const RI = info.raft, WOOD = ['#b58560', '#c4966f', '#aa7955', '#bc8c66', '#b07f5b', '#c89b75', '#ad7c58'].map((c) => new THREE.Color(c)), END = new THREE.Color('#ecd0a4'), made = new Map();
  const stretched = (src, len, turn, col) => {
    const g = src.clone(), P = g.attributes.position; src.boundingBox || src.computeBoundingBox(); const h = Math.max(src.boundingBox.max.x, -src.boundingBox.min.x), e = 0.012, k = (len / 2 - e) / (h - e);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), a = Math.abs(x); P.setX(i, a > h - e ? x + Math.sign(x) * (len / 2 - h) : x * k); }
    if (col) { const C = g.attributes.color; for (let i = 0; i < C.count; i++) { const q = C.getZ(i) < 0.9 ? END : col; C.setXYZ(i, q.r, q.g, q.b); } }
    if (turn) g.rotateY(turn); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  };
  const cached = (key, f) => made.get(key) || (made.set(key, f()), made.get(key)), lum = (m) => { m.castShadow = m.receiveShadow = true; return m; };
  /** c번째 통나무의 길이 len 조각(앞뒤로 누움, 가운데가 원점) */
  const logPiece = (c, len) => lum(new THREE.Mesh(cached(`${c}:${Math.round(len * 1000)}`, () => stretched(c % 2 ? RL.LogB : RL.LogA, len, c % 4 < 2 ? Math.PI / 2 : -Math.PI / 2, WOOD[(c * 3) % 7])), mat('wood')));
  const beamPiece = (len) => lum(new THREE.Mesh(cached(`b${Math.round(len * 1000)}`, () => stretched(RL.Beam, len, 0)), mat('wood')));
  // 밧줄: 칸마다 통나무를 넘는 토막 + 틈마다 받침목을 감은 고리(양옆 통나무가 다 있을 때만)
  RI.log_y.forEach((y, j) => { for (let c = 0; c < RI.cols; c++) { const x = RI.x0 + (c + 0.5) * RI.cell, m = lum(new THREE.Mesh(c % 2 ? RL.RopeB : RL.RopeA, mat('rope'))); m.position.set(x, 0, -y); raftG.add(m); ropes.push({ cols: [c], log: j, mesh: m }); if (c < RI.cols - 1) { const q = lum(new THREE.Mesh(RL.RopeGap, mat('rope'))); q.position.set(x + RI.cell / 2, 0, -y); raftG.add(q); ropes.push({ cols: [c, c + 1], log: j, mesh: q }); } } });
  // 바다 = 바다 부품(2026-12-24 사용자: 뗏목게임에 바다부품 넣기). 고양이 0.4m 세계라 8분의 1 크기. 평행 카메라는 30m 떨어져 있어서, 멀어지면 무늬가 흐려지고 어두워지는 거리는 끔
  const sheet = new THREE.PlaneGeometry(12, 12.5, 240, 250), FAR = [1e4, 2e4]; sheet.rotateX(-Math.PI / 2);
  const ocean = createOcean({ geometry: sheet, center: [0, 1.2], y: info.sea_z, scale: 0.125, sea: [[30, 20, 0.36, 0.3], [75, 12, 0.2, 0.28], [-15, 7, 0.11, 0.24], [125, 4.5, 0.06, 0.18], [50, 3, 0.03, 0.12]], ...SEA_LOOK, scattered: 0, softFoam: 13, waveShading: 1, contactSize: 0.22, contactFlat: 0.2, shoreFoam: 0.35, shoreWash: 0.05, shoreColorDepth: 0.02, shallowGlow: 0, under: { color: new THREE.Color('#58c0c4'), hide: unseen }, detailFade: FAR, dark: FAR, scatterFade: FAR, sparkleDist: 1e4, marks: 16, ridges: 3, finish: horizonFinish(U, info.sea_z) });
  ocean.setSun(sun.position, sun.color.clone().multiplyScalar(1.45)); scene.add(ocean.mesh); ocean.addCalm({ x: 0, z: -2.15, rx: 2.6, rz: 0.95, calm: 0.9, softness: 0.45 });      // 섬 둘레는 잔잔하게(물가가 출렁여 잠기지 않게). 해가 낮아 어두워지는 만큼 밝게: 물고기 기계의 바다와 같은 밝기
  const eye = new THREE.Vector2(0, 0);
  function update(t, dt, cam) { U.uT.value = t; ocean.update(dt, cam, eye); }
  /** 물을 뺀 장면을 먼저 그려 두고 물까지 그림(그림자는 한 번만) */
  function render(renderer, cam) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; ocean.render(renderer, scene, cam); }
  return { info, U, sun, hemi, fill, world, raftG, logPiece, beamPiece, ropes, shark, fishSmall, fishBig, ocean, unseen, update, render };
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
