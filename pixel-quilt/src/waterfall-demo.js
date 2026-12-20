// 폭포 부품 시험 화면
// 주소 옵션: ?hash=new|old  ?cam=ref(블렌더 기준 그림과 같은 정면 카메라)|persp  ?agx=0(원본 색 그대로)  ?frame=숫자(멈춘 사진)  ?foam=0  ?ui=0  ?px=520(ref 사진 크기)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createWaterfall } from './water/waterfall.js';

const Q = new URLSearchParams(location.search);
const camMode = Q.get('cam') || 'persp', agx = Q.get('agx') !== '0', still = Q.has('frame'), hash = Q.get('hash') || 'new', px = Number(Q.get('px') || 0);
const view = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: still });
renderer.setPixelRatio(px ? 1 : Math.min(devicePixelRatio, 2));
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();
// 원본 배경: 세계 색 0.0509(선형) → AgX 를 거치면 #383838 쯤
scene.background = agx ? new THREE.Color('#383838') : new THREE.Color().setRGB(0.0509, 0.0509, 0.0509, THREE.LinearSRGBColorSpace);

const fall = createWaterfall({ agx, hash, debug: Number(Q.get('dbg') || 0), foam: Q.get('foam') !== '0' });
scene.add(fall.group);

let camera, controls;
function size() {
  const w = px || view.clientWidth, h = px || Math.max(1, view.clientHeight);
  renderer.setSize(w, h, false);
  if (!px) { renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; }
  if (camMode === 'ref') {
    const H = 5.2 * Math.max(1, h / w), Wd = H * w / h;   // 블렌더 평행 카메라 크기 5.2(긴 쪽)
    if (!camera) camera = new THREE.OrthographicCamera();
    camera.left = -Wd / 2; camera.right = Wd / 2; camera.top = H / 2; camera.bottom = -H / 2; camera.near = 0.1; camera.far = 50;
    camera.position.set(0, -0.3, 10); camera.lookAt(0, -0.3, 0); camera.updateProjectionMatrix();
  } else {
    if (!camera) { camera = new THREE.PerspectiveCamera(40, w / h, 0.05, 100); camera.position.set(2.6, 0.2, 7.5); controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0, -0.4, 0); controls.update(); }
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
}
size(); addEventListener('resize', size);

const ui = document.getElementById('ui');
if (Q.get('ui') === '0' || px) ui.style.display = 'none';
const link = (k, v) => { const q = new URLSearchParams(location.search); q.set(k, v); return '?' + q; };
ui.innerHTML = `
  <div><b>시점</b> <a class="${camMode === 'persp' ? 'on' : ''}" href="${link('cam', 'persp')}">돌려 보기</a><a class="${camMode === 'ref' ? 'on' : ''}" href="${link('cam', 'ref')}">정면(원본과 같게)</a></div>
  <div><b>색 처리</b> <a class="${agx ? 'on' : ''}" href="${link('agx', 1)}">블렌더 화면처럼(AgX)</a><a class="${!agx ? 'on' : ''}" href="${link('agx', 0)}">원본 색 그대로</a></div>
  <div><b>무늬 난수</b> <a class="${hash === 'new' ? 'on' : ''}" href="${link('hash', 'new')}">요즘 블렌더(5.x)</a><a class="${hash === 'old' ? 'on' : ''}" href="${link('hash', 'old')}">예전 블렌더(4.1)</a></div>`;

if (still) { fall.setFrame(Number(Q.get('frame'))); renderer.render(scene, camera); window.__ready = true; }
else {
  let last = performance.now();
  renderer.setAnimationLoop(() => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; controls?.update(); fall.update(dt); renderer.render(scene, camera); });
  window.__ready = true;
}
window.__fall = fall;
