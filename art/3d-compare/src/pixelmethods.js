// 픽셀이 생기는 위치 비교: 화면 전체 픽셀 / 무늬만 픽셀(Pixel Village 방식) / 둘 섞기
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildClay, buildStage } from './cats.js';
import { buildTexturedStage, catForTextured } from './rockpaint.js';

// ---------- 화면 세 개 ----------
// 매끈한 화면(B)은 가장자리 다듬기를 켜고, 픽셀 화면(A, C)은 끈다
function makeRenderer(aa) {
  const r = new THREE.WebGLRenderer({ antialias: aa });
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMappingExposure = 1.15;
  return r;
}
const rSmooth = makeRenderer(true), rPixel = makeRenderer(false);

function makeScene(kind) {
  const scene = new THREE.Scene();
  let cat;
  if (kind === 'screen') { buildStage(scene); cat = buildClay(); }
  else { buildTexturedStage(scene); cat = catForTextured(); }
  const pivot = new THREE.Group();
  pivot.position.set(0, 0.05, 0.8);
  cat.position.set(0, -0.05, -0.8);
  pivot.add(cat); scene.add(pivot);
  return { scene, pivot };
}

const SPECS = [
  { kind: 'screen', w: 200, h: 150, bloom: false, pixel: true },   // 화면 전체 픽셀
  { kind: 'texture', w: 960, h: 720, bloom: true, pixel: false },  // 무늬만 픽셀
  { kind: 'texture', w: 320, h: 240, bloom: true, pixel: true },   // 섞기
];

const panels = [...document.querySelectorAll('[data-panel]')].map((el, i) => {
  const spec = SPECS[i];
  const { scene, pivot } = makeScene(spec.kind);
  const camera = new THREE.PerspectiveCamera(34, 4 / 3, 0.1, 60);
  const canvas = el.querySelector('canvas');
  canvas.width = spec.w; canvas.height = spec.h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const renderer = spec.pixel ? rPixel : rSmooth;
  let composer = null;
  if (spec.bloom) {
    const rt = new THREE.WebGLRenderTarget(spec.w, spec.h, { type: THREE.HalfFloatType, samples: spec.pixel ? 0 : 4 });
    composer = new EffectComposer(renderer, rt);
    composer.setSize(spec.w, spec.h);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(spec.w, spec.h), 0.45, 0.6, 0.82));
    composer.addPass(new OutputPass());
  }
  return { el, spec, scene, pivot, camera, canvas, ctx, composer, renderer };
});

let orbit = true;
document.getElementById('orbitToggle').addEventListener('click', (e) => {
  orbit = !orbit; e.currentTarget.textContent = orbit ? '카메라 멈추기' : '카메라 돌리기';
});

let t = 0, last = performance.now();
function frame() {
  const now = performance.now();
  if (orbit) t += Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const p of panels) {
    const a = Math.sin(t * 0.45) * 0.55;
    p.camera.position.set(Math.sin(a) * 7.4, -0.9 + Math.sin(t * 0.3) * 0.3, Math.cos(a) * 7.4);
    p.camera.lookAt(0.15, -1.45, 0.6);
    p.pivot.rotation.z = Math.sin(t * 1.6) * 0.05;
    const d = p.scene.userData.dust;
    if (d) d.rotation.y = t * 0.05;
    const r = p.renderer;
    if (r.domElement.width !== p.spec.w) r.setSize(p.spec.w, p.spec.h, false);
    r.toneMapping = p.spec.kind === 'texture' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    if (p.composer) p.composer.render(); else r.render(p.scene, p.camera);
    p.ctx.drawImage(r.domElement, 0, 0);
  }
  requestAnimationFrame(frame);
}
frame();
window.__ready = true;
