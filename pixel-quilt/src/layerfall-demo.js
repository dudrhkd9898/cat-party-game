// 층으로 쌓는 폭포 시험 화면: 영상처럼 한 단계씩 넘겨 봄
// 주소: ?step=1~27(없으면 완성)  ?t=초(멈춘 사진)  ?ui=0  ?auto=1
import * as THREE from 'three';
import { createLayerFall, STEPS } from './water/layerfall.js';

const Q = new URLSearchParams(location.search), still = Q.has('t');
const view = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); view.appendChild(renderer.domElement);
const FOV = 34, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
const fall = createLayerFall(); scene.add(fall.group);

let step = Q.has('step') ? Number(Q.get('step')) - 1 : STEPS.length - 1, auto = Q.get('auto') === '1', autoT = 0;
const nameEl = document.getElementById('name'), numEl = document.getElementById('num');
// 영상과 같은 자리에서 봄: 판 단계는 오른쪽 앞에서 가까이, 원판 단계는 위에서, 그 뒤는 물러나서 전체
const VIEWS = { sheet: { tgt: [0.1, 1.2, -0.1], yaw: 33, pitch: 23, w: 2.2, h: 3.4 }, disk: { tgt: [0, 0, 0.7], yaw: 10, pitch: 25, w: 4.4, h: 4.2 },
  split: { tgt: [0, -0.1, 1.3], yaw: 62, pitch: 38, w: 5.2, h: 4.6 }, all: { tgt: [-0.12, 0.45, 0.2], yaw: 20, pitch: 30, w: 3.5, h: 5.4 } };
function place() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h); cam.aspect = w / h;
  const v = VIEWS[step <= 18 ? 'sheet' : step === 19 ? 'disk' : step === 20 ? 'split' : 'all'], k = 2 * Math.tan((FOV * Math.PI) / 360);
  const dist = Math.max(v.w / (k * cam.aspect), v.h / k), ya = (v.yaw * Math.PI) / 180, pi = (v.pitch * Math.PI) / 180;
  const tgt = new THREE.Vector3(...v.tgt);
  cam.position.set(tgt.x + dist * Math.sin(ya) * Math.cos(pi), tgt.y + dist * Math.sin(pi), tgt.z + dist * Math.cos(ya) * Math.cos(pi)); cam.lookAt(tgt); cam.updateProjectionMatrix();
}
function setStep(n) {
  step = (n + STEPS.length) % STEPS.length; fall.setStep(step); place();
  const [en, ko, labeled] = STEPS[step];
  nameEl.innerHTML = labeled ? `${en}<small>${ko}</small>` : `<small class="big">${ko}</small><small>영상에서는 글자 없이 지나가는 단계</small>`;
  numEl.textContent = `${step + 1} / ${STEPS.length}`;
  document.getElementById('all').classList.toggle('on', step === STEPS.length - 1);
}
document.getElementById('prev').onclick = () => { auto = false; sync(); setStep(step - 1); };
document.getElementById('next').onclick = () => { auto = false; sync(); setStep(step + 1); };
document.getElementById('all').onclick = () => { auto = false; sync(); setStep(STEPS.length - 1); };
document.getElementById('auto').onclick = () => { auto = !auto; autoT = 0; if (auto) setStep(0); sync(); };
const sync = () => document.getElementById('auto').classList.toggle('on', auto);
if (Q.get('ui') === '0') { document.getElementById('bar').style.display = 'none'; document.getElementById('credit').style.display = 'none'; }
addEventListener('resize', place); setStep(step); sync();

let last = performance.now(), t = Number(Q.get('t') || 0);
const drawNow = () => { fall.update(t, renderer.domElement.height); renderer.render(scene, cam); };
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!still) { t += dt; if (auto) { autoT += dt; if (autoT > 1.1) { autoT = 0; if (step < STEPS.length - 1) setStep(step + 1); else { auto = false; sync(); } } } }
  drawNow();
  if (!still) requestAnimationFrame(frame); else window.__ready = true;
}
window.__lf = { fall, setStep, draw: (tt) => { t = tt; drawNow(); } };
requestAnimationFrame(frame);
