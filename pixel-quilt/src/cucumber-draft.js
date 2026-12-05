// 오이 피하기 구도 초안 (2026-12-05): 카메라 ?pitch=40(도), 쟁반 지름 ?d=2.4 (m) 또는 타원 ?dx=3.0&dz=2.2,
// 화면 높이 = 쟁반 앞뒤로 보이는 길이 + 위쪽 여유 ?top=0.8(m, 오이 떨어질 자리·고양이 키). 고양이 0.4m.
import * as THREE from 'three';
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createSpriteLook } from './sprite-look.js';

const Q = new URLSearchParams(location.search);
const D = Number(Q.get('d')) || 3.0, DX = Number(Q.get('dx')) || D, DZ = Number(Q.get('dz')) || D, TOP = Number(Q.get('top')) || 0.8, PITCH = (Number(Q.get('pitch')) || 50) * Math.PI / 180;
const CAT_H = 0.4, V = (x, y, z) => new THREE.Vector3(x, y, z);
const sy = Math.sin(PITCH), cz = Math.cos(PITCH);
const H = DZ * sy + TOP;

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#c8c4dc');
scene.add(new THREE.HemisphereLight('#fff4e0', '#a89aa0', 1.3));
const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
sun.position.set(-3, 6, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0005;
scene.add(sun);

// 쟁반: 나무 원판 + 테두리 + 판자 금
const wood = new THREE.MeshStandardMaterial({ color: '#c49a68', roughness: 0.9 });
const woodDark = new THREE.MeshStandardMaterial({ color: '#8d5f3a', roughness: 0.9 });
const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5 * 0.97, 0.08, 64), [woodDark, wood, woodDark]);
tray.scale.set(DX, 1, DZ); tray.position.y = -0.04; tray.receiveShadow = true; scene.add(tray);
const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03 / Math.min(DX, DZ), 8, 64), woodDark); rim.rotation.x = Math.PI / 2; rim.scale.set(DX - 0.04, DZ - 0.04, 1); rim.position.y = 0.005; rim.receiveShadow = true; scene.add(rim);
for (let i = -3; i <= 3; i++) {
  const x = i * DX / 7, half = DZ / 2 * Math.sqrt(Math.max(0, 1 - (2 * x / DX) ** 2)) - 0.04;
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.002, half * 2), woodDark); line.position.set(x, 0.001, 0); scene.add(line);
}
// 아주 아래 들판(높이 떠 있는 느낌)
const field = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#9cb256' }));
field.rotation.x = -Math.PI / 2; field.position.y = -7; scene.add(field);

// 오이
const cukeMat = new THREE.MeshStandardMaterial({ color: '#4f8a3a', roughness: 0.8 });
function cucumber() { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.2, 4, 8), cukeMat); b.rotation.z = Math.PI / 2; b.castShadow = true; g.add(b); return g; }
const k = Math.min(DX, DZ) / 3.0, kx = DX / 3.0, kz = DZ / 3.0;
const drop = [[-0.55 * k, -0.45 * k, 0.9], [0.35 * k, -0.75 * k, 0.45]];
for (const [x, z, h] of drop) {
  const c = cucumber(); c.position.set(x * kx / k, h, z * kz / k); c.rotation.y = 0.7; scene.add(c);
  // 떨어질 자리 표시(그림자보다 진한 동그라미)
  const mark = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.25 }));
  mark.rotation.x = -Math.PI / 2; mark.position.set(x * kx / k, 0.004, z * kz / k); scene.add(mark);
}
const roll = cucumber(); roll.position.set(-0.9 * kx, 0.04, 0.55 * kz); roll.rotation.y = Math.PI / 2 - 0.3; scene.add(roll);

// 고양이 4마리
const rig = await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true });
const fabrics = createFabrics();
const spots = { cheese: [-0.1, -0.1, 0], tux: [0.45, 0.2, 0], mack: [-0.6, 0.25, 0], berry: [0.6, -0.35, 0.35] };
let S = 1;
for (const [kind, [x, z, jump]] of Object.entries(spots)) {
  const c = makeFeltDoll(fabrics, rig, kind);
  if (S === 1) { c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(c.object); S = CAT_H / (b.max.y - b.min.y); }
  c.object.scale.setScalar(S); c.object.position.set(x * kx, jump, z * kz); c.object.rotation.y = (x > 0 ? -0.5 : 0.5);
  c.poseMix(jump ? [['Jump_Loop', 0.2, 1]] : [['Idle_Loop', 0.3 + x, 1]]);
  c.object.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(c.object);
}

const sprite = createSpriteLook(renderer, scene, { orthoHeight: H });
sprite.prepare(scene); sprite.useToon(true);
const dir = V(0, -sy, -cz).normalize(), up = V(0, cz, -sy);
const tgt = V(0, 0, 0).addScaledVector(up, H / 2 - (0.12 + DZ * sy / 2));
sprite.placeCamera(tgt, dir);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); sprite.resize(); sprite.placeCamera(tgt, dir); });
(function loop() { sprite.render(); requestAnimationFrame(loop); })();
window.__ready = true;
