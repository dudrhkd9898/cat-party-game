// 3D 고양이 만드는 방법 6가지 비교: 같은 암벽, 같은 빛, 고양이만 다르게
import * as THREE from 'three';
import { buildVoxel, buildClay, buildLowPoly, buildFur, buildSprite, buildBlender, buildStage } from './cats.js';

// ---------- 패널 6개 ----------
const LIGHT_DIR = new THREE.Vector3(5, 7.5, 6).normalize();
const builders = [buildVoxel, buildClay, buildLowPoly, () => buildFur(LIGHT_DIR), buildSprite, buildBlender];

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

let RES = [200, 150];
const panels = [...document.querySelectorAll('[data-panel]')].map((el, i) => {
  const scene = new THREE.Scene();
  buildStage(scene);
  const cat = builders[i]();
  // 앞발을 축으로 살짝 흔들리게 할 받침
  const pivot = new THREE.Group();
  pivot.position.set(0, 0.05, 0.8);
  cat.position.set(0, -0.05, -0.8);
  pivot.add(cat);
  scene.add(pivot);
  const camera = new THREE.PerspectiveCamera(34, 4 / 3, 0.1, 60);
  const canvas = el.querySelector('canvas');
  return { el, scene, camera, pivot, cat, canvas, ctx: canvas.getContext('2d'), phase: i * 0.7 };
});

function setRes(w, h) {
  RES = [w, h];
  renderer.setSize(w, h, false);
  for (const p of panels) { p.canvas.width = w; p.canvas.height = h; p.ctx.imageSmoothingEnabled = false; }
}
setRes(200, 150);

const toggle = document.getElementById('pixelToggle');
toggle.addEventListener('click', () => {
  const pixel = RES[0] !== 200;
  setRes(...(pixel ? [200, 150] : [600, 450]));
  toggle.textContent = pixel ? '픽셀 효과 끄기' : '픽셀 효과 켜기';
  document.body.classList.toggle('smooth', !pixel);
});

let orbit = true;
const orbitBtn = document.getElementById('orbitToggle');
orbitBtn.addEventListener('click', () => { orbit = !orbit; orbitBtn.textContent = orbit ? '카메라 멈추기' : '카메라 돌리기'; });

let t = 0, last = performance.now();
function frame() {
  const now = performance.now();
  if (orbit) t += Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const p of panels) {
    const a = Math.sin(t * 0.45 + p.phase) * 0.55;
    p.camera.position.set(Math.sin(a) * 7.4, -0.9 + Math.sin(t * 0.3) * 0.3, Math.cos(a) * 7.4);
    p.camera.lookAt(0.15, -1.45, 0.6);
    p.pivot.rotation.z = Math.sin(t * 1.6 + p.phase) * 0.05;
    const bb = p.cat.userData.billboard;
    if (bb) bb.rotation.y = Math.atan2(p.camera.position.x - 0, p.camera.position.z - 0.95);
    renderer.render(p.scene, p.camera);
    p.ctx.drawImage(renderer.domElement, 0, 0);
  }
  requestAnimationFrame(frame);
}
frame();
window.__ready = true;
window.__panels = panels;
