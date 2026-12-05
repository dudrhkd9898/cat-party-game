// 오이 피하기 장소 초안 (2026-12-05): 냥봉산 아래 연못 위 통나무 뗏목
// 정한 것: 카메라 40° 내려다보기, 타원 뗏목 3.0 × 2.2m, 화면 높이 = 뗏목 앞뒤 + 위쪽 여유 0.4m, 고양이 0.4m.
// 화면 위쪽 = 냥봉산 절벽 밑동 + 풀 둑 + 절벽에서 드리운 오이 덩굴, 아래 = 연못(연잎, 물결). 한 마리는 물에 빠진 모습(탈락 예시).
import * as THREE from 'three';
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createSpriteLook } from './sprite-look.js';
import { wallTexture } from './route-looks.js';
import { loadUserGrass, userGrassField } from './flora.js';

const Q = new URLSearchParams(location.search);
const DX = 3.0, DZ = 2.2, TOP = Number(Q.get('top')) || 0.4, PITCH = 40 * Math.PI / 180;
const CAT_H = 0.4, V = (x, y, z) => new THREE.Vector3(x, y, z);
const sy = Math.sin(PITCH), cz = Math.cos(PITCH);
const H = DZ * sy + TOP;
const BANK_Z = -Number(Q.get('bank') || (DZ / 2 + 0.3));   // 뗏목 가운데에서 둑 물가까지(뒤쪽)

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#c8c4dc');
scene.add(new THREE.HemisphereLight('#fff4e0', '#8fa3a0', 1.3));
const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
sun.position.set(-3, 6, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0005;
scene.add(sun);
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...o });
const shadowAll = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

// ---------- 연못 ----------
const water = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), M('#5f9ea0', { roughness: 0.4 }));
water.rotation.x = -Math.PI / 2; water.position.set(0, -0.06, BANK_Z + 5); water.receiveShadow = true; water.userData.noLine = true; scene.add(water);
// 물결 고리(밝은 선)
const ringMat = new THREE.MeshBasicMaterial({ color: '#9fd3cf' });
function ring(x, z, r, w = 0.02) { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + w, 40), ringMat); m.rotation.x = -Math.PI / 2; m.scale.set(1, 1, 1); m.position.set(x, -0.055, z); m.userData.noLine = true; scene.add(m); return m; }
// 연잎
const padMat = M('#6f9a3f'), padDark = M('#557a35');
for (const [x, z, r] of [[-1.9, 0.9, 0.22], [1.95, 0.75, 0.18], [2.3, -0.2, 0.15], [-2.4, -0.3, 0.2], [0.9, 1.35, 0.16], [-1.0, 1.4, 0.14]]) {
  const g = new THREE.Mesh(new THREE.CircleGeometry(r, 20, 0.3, Math.PI * 2 - 0.6), x > 0 ? padMat : padDark);
  g.rotation.x = -Math.PI / 2; g.position.set(x, -0.05, z); g.receiveShadow = true; scene.add(g);
}
// 뗏목 둘레 물결
ring(0, 0, 1.58, 0.025).scale.set(1, DZ / DX * 1.03, 1);

// ---------- 둑 + 냥봉산 절벽 밑동 ----------
const bankH = 0.25;
const bank = new THREE.Mesh(new THREE.BoxGeometry(14, bankH, 3), M('#879d3d'));
bank.position.set(0, bankH / 2 - 0.06, BANK_Z - 1.5);   // 둑 폭 3m 중 앞 0.4m만 보이고 바로 뒤가 절벽 bank.receiveShadow = true; scene.add(bank);
const bankEdge = new THREE.Mesh(new THREE.BoxGeometry(14, bankH + 0.02, 0.06), M('#6d5a4a'));   // 흙 물가
bankEdge.position.set(0, bankH / 2 - 0.07, BANK_Z + 0.02); scene.add(bankEdge);
const wt = wallTexture(); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(4, 1);
const cliff = new THREE.Mesh(new THREE.BoxGeometry(14, 4, 0.5), M('#ffffff', { map: wt }));
cliff.position.set(0, 2 - 0.06 + bankH, BANK_Z - 0.4 - 0.25); cliff.receiveShadow = true; cliff.userData.noLine = true; scene.add(cliff);

// ---------- 오이 덩굴: 절벽 위에서 연못 위로 드리움 ----------
const vineMat = M('#4e6b2f'), leafMat = M('#6f9a3f'), leafDark = M('#4f7334');
const cukeMat = M('#4f8a3a', { roughness: 0.7 });
function cucumber(len = 0.2) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, len, 4, 8), cukeMat); b.rotation.z = Math.PI / 2; g.add(b); shadowAll(g); return g; }
const vines = new THREE.Group(); scene.add(vines);
for (let i = 0; i < 5; i++) {
  const x0 = -2.4 + i * 1.2 + (i % 2) * 0.2;
  // 절벽 위 턱에서 나와 연못 쪽으로 드리움(끝에 오이)
  const pts = [V(x0, 1.9, BANK_Z - 0.42), V(x0 + 0.1, 1.75, BANK_Z - 0.05), V(x0 - 0.05, 1.25, BANK_Z + 0.25 + (i % 2) * 0.2)];
  const curve = new THREE.CatmullRomCurve3(pts);
  vines.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.018, 5), vineMat));
  for (let j = 0; j < 7; j++) {
    const p = curve.getPoint(j / 6), lf = new THREE.Mesh(new THREE.CircleGeometry(0.1 + (j % 3) * 0.02, 6), j % 2 ? leafMat : leafDark);
    lf.position.copy(p).add(V((j % 2 ? 0.08 : -0.08), 0, 0.03)); lf.rotation.set(-0.6, (j % 2 ? 0.5 : -0.5), 0); lf.material.side = THREE.DoubleSide; vines.add(lf);
  }
  const end = curve.getPoint(1), c = cucumber(0.16); c.rotation.z = Math.PI / 2; c.position.copy(end).add(V(0, -0.14, 0)); vines.add(c);
}
shadowAll(vines);

// ---------- 뗏목: 통나무를 타원으로 자른 것 + 묶은 밧줄 ----------
const raft = new THREE.Group(); scene.add(raft);
const logMat = M('#b07d4f'), logEnd = M('#d8b07c'), rope = M('#d9c79a');
const NL = 9, logR = DZ / NL / 2;
for (let i = 0; i < NL; i++) {
  const z = -DZ / 2 + logR + i * logR * 2, half = DX / 2 * Math.sqrt(Math.max(0, 1 - (2 * z / DZ) ** 2)) * 0.98 + 0.05;
  const log = new THREE.Mesh(new THREE.CylinderGeometry(logR * 0.97, logR * 0.97, half * 2, 10), [logMat, logEnd, logEnd]);
  log.rotation.z = Math.PI / 2; log.position.set(0, -0.02 + logR * 0.3, z); raft.add(log);
}
for (const x of [-DX * 0.3, DX * 0.3]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, logR * 2 + 0.01, DZ * 0.92), rope); r.position.set(x, -0.02 + logR * 0.3, 0); raft.add(r); }
shadowAll(raft);
const TOPY = -0.02 + logR * 1.3;   // 뗏목 윗면 높이

// ---------- 오이 ----------
const k = 1;
for (const [x, z, h] of [[-0.75, -0.4, 0.95], [0.45, -0.65, 0.5]]) {
  const c = cucumber(); c.position.set(x, TOPY + h, z); c.rotation.y = 0.7; scene.add(c);
  const mark = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.25 }));
  mark.rotation.x = -Math.PI / 2; mark.position.set(x, TOPY + 0.004, z); mark.userData.noLine = true; scene.add(mark);
}
const roll = cucumber(); roll.position.set(-1.1, TOPY + 0.04, 0.5); roll.rotation.y = Math.PI / 2 - 0.3; scene.add(roll);
const floatC = cucumber(); floatC.position.set(-1.75, -0.04, 0.15); floatC.rotation.y = 0.4; scene.add(floatC); ring(-1.75, 0.15, 0.16);

// ---------- 고양이 ----------
const rig = await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true });
const fabrics = createFabrics();
let S = 1;
const spots = { cheese: [-0.15, -0.1, TOPY, 'Idle_Loop'], tux: [0.6, 0.15, TOPY, 'Idle_Loop'], mack: [-0.75, 0.3, TOPY + 0.32, 'Jump_Loop'], berry: [1.75, 0.85, -0.22, 'Jump_Loop'] };
for (const [kind, [x, z, y, clip]] of Object.entries(spots)) {
  const c = makeFeltDoll(fabrics, rig, kind);
  if (S === 1) { c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(c.object); S = CAT_H / (b.max.y - b.min.y); }
  c.object.scale.setScalar(S); c.object.position.set(x, y, z); c.object.rotation.y = x > 0 ? -0.5 : 0.5;
  c.poseMix([[clip, 0.25 + x * 0.1, 1]]);
  shadowAll(c.object); scene.add(c.object);
}
// 물에 빠진 딸기 둘레 물보라
ring(1.75, 0.85, 0.18, 0.03); ring(1.75, 0.85, 0.32, 0.02);
for (let i = 0; i < 8; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: '#d8f0ee' })); const a = i / 8 * Math.PI * 2; d.position.set(1.75 + Math.cos(a) * 0.22, 0.05 + (i % 3) * 0.06, 0.85 + Math.sin(a) * 0.15); d.userData.noLine = true; scene.add(d); }

// ---------- 둑 위 풀 (사용자가 그린 풀) ----------
try {
  const U = await loadUserGrass();
  const top = bankH - 0.06;
  scene.add(userGrassField(U, { area: 14 * 0.35, density: 40, seed: 5, sample: (i) => { const x = -6 + 12 * ((i * 0.618) % 1), z = BANK_Z - 0.06 - 0.3 * ((i * 0.377) % 1); return { x, y: top, z }; }, dark: (x, z) => (z < BANK_Z - 0.25 ? 1 : 0) }));
} catch (e) { console.warn('풀 그림 없음', e); }

const sprite = createSpriteLook(renderer, scene, { orthoHeight: H });
sprite.prepare(scene); sprite.useToon(true);
const dir = V(0, -sy, -cz).normalize(), up = V(0, cz, -sy);
const tgt = V(0, TOPY, 0).addScaledVector(up, H / 2 - (0.12 + DZ * sy / 2));
sprite.placeCamera(tgt, dir);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); sprite.resize(); sprite.placeCamera(tgt, dir); });
(function loop() { sprite.render(); requestAnimationFrame(loop); })();
window.__ready = true;
