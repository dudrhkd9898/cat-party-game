// 군고구마 캠프 맵 장면 (2026-12-19): 맵 시안 화면(map-look.js)과 게임 화면(potato-game.js)이 같이 씀.
// tools/maps/make_camp.py 가 만든 potato-camp.glb·.json·-ao.png·-shore.png 를 읽어
// 빛(해·하늘빛·보조빛·모닥불빛), 하늘, 바다, 불꽃, 불빛 번짐, 연기를 놓는다. 좌표: 마당 (x, y) → three (x, 높이, -y).
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { clayMaterial, makeSky, makeSea, makeFlame, makeGlow, LOOK } from './clay-look.js';

const col = (h) => new THREE.Color(h);
export const PITCH = THREE.MathUtils.degToRad(40);

/** 셰이더들이 같이 쓰는 값 */
export function makeUniforms() {
  return {
    uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uHorizon: { value: 0.75 }, uOrtho: { value: 1 }, uCamDir: { value: new THREE.Vector3(0, -0.64, -0.77) },
    uAoMap: { value: null }, uAoBox: { value: new THREE.Vector4(-1, -1, 1, 1) }, uAoTint: { value: LOOK.aoTint }, uWrap: { value: LOOK.wrap }, uAoK: { value: 1.0 },
    uSkyTL: { value: col('#c9a9b8') }, uSkyTR: { value: col('#f0c0a6') }, uSkyHL: { value: col('#f2c6ae') }, uSkyHR: { value: col('#ffdfa8') }, uSunGlow: { value: col('#5a3a12') }, uSunUV: { value: new THREE.Vector2(0.95, 0.8) },
    uSeaNear: { value: col('#dc9a78') }, uSeaMid: { value: col('#e3a58e') }, uSeaFar: { value: col('#f8d2a0') }, uFoam: { value: col('#fff3e2') }, uGlitter: { value: new THREE.Vector2(0.9, 0.16) },
    uShore: { value: null }, uShoreBox: { value: new THREE.Vector4(-1, -1, 1, 1) }, uShoreMax: { value: 2 },
    uRaft: { value: new THREE.Vector4(900, 900, 900.1, 900.1) },
    // 바다 뗏목: 칸 지도(빠진 칸 둘레에도 물거품)와 바다 출렁임 띠(뗏목이 같은 물결에 맞춰 흔들림). 다른 맵은 꺼 둠
    uRaftMask: { value: (() => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; })() }, uRaftGrid: { value: new THREE.Vector4(0, 0, 1, 0) },
    uSw1: { value: new THREE.Vector4(0, 1, 1, 1) }, uSw2: { value: new THREE.Vector4(1, 0, 1, 1) }, uSwAmp: { value: 0 },
  };
}

/**
 * 장면에 캠프를 놓는다.
 * o.touch: 휴대폰·태블릿이면 그림자 지도를 작게. o.sun: [x,y,z] 해 방향. o.k: 빛 세기 덮어쓰기 {sun, hemi, fill, fire}
 * 돌려주는 것: info(.json), U(셰이더 값), 빛들, flame(불꽃 묶음: 크기를 키울 수 있음), rack(장작 거치대 묶음: 넘어뜨릴 수 있음), update(t)
 */
export async function buildCamp(scene, o = {}) {
  const base = o.base || window.MAP_BASE || './maps/', name = o.name || 'potato-camp';
  const U = o.U || makeUniforms(), K = { sun: 2.7, hemi: 1.42, fill: 0.45, fire: 1.5, ...(o.k || {}) };
  const sunDir = o.sun || [0.8, 0.5, 0.33];
  const sun = new THREE.DirectionalLight('#fff0a4', K.sun);
  sun.position.set(...sunDir).normalize().multiplyScalar(14); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(o.touch ? 2048 : 4096); sun.shadow.radius = o.touch ? 3 : 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.018;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 30 });
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#f2dcf4', '#ecbc92', K.hemi); scene.add(hemi);
  const fill = new THREE.DirectionalLight('#d9c4ee', K.fill); fill.position.set(-3.5, 4.5, 6); scene.add(fill);
  const fireLight = new THREE.PointLight('#ffa257', 0, 3.0, 1.8); scene.add(fireLight);
  scene.add(makeSky(U));

  const tex = (url) => new Promise((res, rej) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; res(t); }, undefined, rej));
  const info = await (await fetch(base + name + '.json')).json();
  const [gltf, aoT, shoreT] = await Promise.all([loadGLB(window.MAP_GLB || base + name + '.glb'), tex(base + info.ao.file), tex(base + info.shore.file)]);
  U.uAoMap.value = aoT; U.uAoBox.value.set(...info.ao.box); U.uShore.value = shoreT; U.uShoreBox.value.set(...info.shore.box); U.uShoreMax.value = info.shore.max;

  const world = new THREE.Group(); scene.add(world);
  const mats = {}; let flame = null, rack = null;
  // 물체를 받침점(바닥 가운데) 둘레로 움직일 수 있게 묶음에 넣음
  const pivoted = (mesh, px, pz) => { mesh.geometry.translate(-px, 0, -pz); const g = new THREE.Group(); g.position.set(px, 0, pz); g.add(mesh); return g; };
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((m) => {
    if (!m.isMesh) return;
    const kind = (m.name || m.parent?.name || '').replace(/^K_/, '').replace(/_\d+$/, '');
    const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld);
    if (kind === 'flame') {
      const fm = makeFlame(g, info.fire, U);
      flame = pivoted(fm, info.fire.center[0], -info.fire.center[1]); flame.userData.mesh = fm; world.add(flame); return;
    }
    const mesh = new THREE.Mesh(g, mats[kind] || (mats[kind] = clayMaterial(kind === 'rack' ? 'wood' : kind, U)));
    mesh.name = kind; mesh.castShadow = true; mesh.receiveShadow = true;
    if (kind === 'rack') {
      g.computeBoundingBox(); const b = g.boundingBox;
      rack = pivoted(mesh, (b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2); world.add(rack); return;
    }
    world.add(mesh);
  });
  scene.add(makeSea(U, info.sea_z));
  // 모닥불빛·번짐·연기
  let glow = null; const smoke = [];
  if (info.fire) {
    fireLight.position.set(info.fire.center[0], 0.3, -info.fire.center[1]);
    glow = makeGlow(1.3, '#ff9a55', 0.26); glow.position.set(info.fire.center[0], 0.34, -info.fire.center[1]); scene.add(glow);
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sx = sc.getContext('2d');
    const sg = sx.createRadialGradient(32, 32, 0, 32, 32, 32); sg.addColorStop(0, 'rgba(255,255,255,0.9)'); sg.addColorStop(0.6, 'rgba(255,255,255,0.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    sx.fillStyle = sg; sx.fillRect(0, 0, 64, 64);
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, color: '#efe0e2', transparent: true, opacity: 0, depthWrite: false })); scene.add(s); smoke.push(s); }
  }
  let grow = 1, sq = 0;   // 불꽃 크기 배율(장작이 무너지면 커짐) · 또잉또잉(+ 납작, - 길쭉)
  /** 매 장면: t = 초 */
  function update(t) {
    U.uT.value = t;
    if (!info.fire) return;
    const fs = Math.max(0.3, Math.min(2, (info.fire.flame_r || 0.22) / 0.22));   // 불 크기 배율(기준 0.22m)
    const fl = 0.9 + 0.1 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + 0.05 * Math.sin(t * 23.0);
    fireLight.intensity = K.fire * fl * (0.6 + 0.4 * Math.min(4.6, grow * grow)); fireLight.distance = 3.0 * grow * Math.sqrt(fs);
    if (glow) { glow.material.opacity = 0.26 * fl * Math.min(1.6, grow); glow.scale.setScalar(1.3 * grow * fs); glow.position.y = 0.34 * grow * fs; }
    if (flame) { flame.scale.set(grow * (1 + 0.55 * sq), grow * (1 + 0.15 * Math.min(0.77, grow - 1)) * (1 - sq), grow * (1 + 0.55 * sq)); flame.userData.mesh.userData.rate = 1 + 1.1 * Math.min(1, (grow - 1) / 1.2); }
    const fz = info.fire.flame_z1 * grow;
    smoke.forEach((s, i) => {
      const q = ((t * 0.16 + i / smoke.length) % 1 + 1) % 1;
      s.position.set(info.fire.center[0] + Math.sin(i * 2.4 + q * 3.1) * 0.07 * (0.4 + q) * fs - q * 0.12 * fs, fz + 0.02 + q * 0.95 * fs, -info.fire.center[1] + Math.cos(i * 1.7) * 0.03);
      s.scale.setScalar((0.12 + q * 0.34) * fs * Math.sqrt(grow)); s.material.opacity = 0.5 * Math.sin(Math.PI * Math.min(1, q * 1.15)) ** 1.2 * (1 - q * 0.5);
    });
  }
  return { info, U, sun, hemi, fill, fireLight, flame, rack, world, update, setGrow: (g, q = 0) => { grow = g; sq = q; } };
}

/** 게임 카메라(40° 내려다봄, 원근 없음). w = 가로로 보이는 m, (cx, cy) = 보는 곳(마당 좌표) */
export function placeGameCam(cam, U, aspect, { w = 7.6, cx = 0, cy = 0.44, shake = [0, 0] } = {}) {
  const W = Math.max(w, (w / (16 / 9)) * aspect), H = W / aspect;
  cam.left = -W / 2; cam.right = W / 2; cam.top = H / 2; cam.bottom = -H / 2; cam.updateProjectionMatrix();
  const dir = new THREE.Vector3(0, -Math.sin(PITCH), -Math.cos(PITCH)), tgt = new THREE.Vector3(cx + shake[0], shake[1], -cy);
  cam.position.copy(tgt).addScaledVector(dir, -30); cam.up.set(0, Math.cos(PITCH), -Math.sin(PITCH)); cam.lookAt(tgt);
  U.uOrtho.value = 1; U.uCamDir.value.copy(dir);
  U.uSunUV.value.set(0.97, U.uHorizon.value + 0.06); U.uGlitter.value.set(0.93, 0.13);
}
