// 층으로 쌓는 폭포 시험 화면: 영상처럼 한 단계씩 넘겨 봄
// 주소: ?step=1~24(없으면 완성)  ?t=초(멈춘 사진)  ?ui=0  ?auto=1
import * as THREE from 'three';
import { createLayerFall, STEPS } from './water/layerfall.js';

const Q = new URLSearchParams(location.search), still = Q.has('t');
const view = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); view.appendChild(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
const fall = createLayerFall(); scene.add(fall.group);

let step = Q.has('step') ? Number(Q.get('step')) - 1 : STEPS.length - 1, auto = Q.get('auto') === '1', autoT = 0;
const nameEl = document.getElementById('name'), numEl = document.getElementById('num');
function place() {
  const w = innerWidth, h = innerHeight, tall = h > w; renderer.setSize(w, h); cam.aspect = w / h;
  const wide = step >= 19;                       // 웅덩이부터는 물러나서 전체를 봄
  const tgt = wide ? new THREE.Vector3(0, 0.75, 0.5) : new THREE.Vector3(0, 1.25, 0);
  const dist = (wide ? 8.6 : 6.4) * (tall ? 1.35 : 1);
  cam.position.set(tgt.x + dist * 0.42, tgt.y + dist * (wide ? 0.4 : 0.22), tgt.z + dist * 0.86); cam.lookAt(tgt); cam.updateProjectionMatrix();
}
function setStep(n) {
  step = (n + STEPS.length) % STEPS.length; fall.setStep(step); place();
  nameEl.innerHTML = `${STEPS[step][0]}<small>${STEPS[step][1]}</small>`; numEl.textContent = `${step + 1} / ${STEPS.length}`;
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
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!still) { t += dt; if (auto) { autoT += dt; if (autoT > 1.1) { autoT = 0; if (step < STEPS.length - 1) setStep(step + 1); else { auto = false; sync(); } } } }
  fall.update(t); renderer.render(scene, cam);
  if (!still) requestAnimationFrame(frame); else window.__ready = true;
}
window.__lf = { fall, setStep, draw: (tt) => { t = tt; fall.update(t); renderer.render(scene, cam); } };
requestAnimationFrame(frame);
