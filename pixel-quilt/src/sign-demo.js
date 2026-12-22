// 이정표 보는 화면(2026-12-23): 지금 섬 말판의 땅·빛 위에 이정표와 고양이를 세워 봄. 주소 ?at=beach|grass &far=1 &t=초(멈춰 찍기) &ui=0
import * as THREE from 'three';
import { loadTerrain } from './board-scene.js';
import { makeUniforms } from './camp-scene.js';
import { makeSky } from './clay-look.js';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createFabrics } from './from-quilt/fabric.js';
import { loadSign, createSign } from './sign-post.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), B = (x, y, z) => new THREE.Vector3(x, z, -y), V = (x, y, z) => new THREE.Vector3(x, y, z);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: Q.has('t') }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; $('#view').append(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.3, 600), sky = makeUniforms();
for (const [k, h] of [['uSkyTL', '#b4d8ea'], ['uSkyTR', '#c3dfec'], ['uSkyHL', '#f3efe0'], ['uSkyHR', '#fbf0dc'], ['uSunGlow', '#1c160c']]) sky[k].value.set(h); sky.uOrtho.value = 0;
const [T, geo, rig] = await Promise.all([loadTerrain(renderer), loadSign(), loadDollRig(undefined, null)]), { look, meta } = T;
const [px, pz] = { beach: [-6, -1.6], grass: [-3.4, -3.6] }[Q.get('at')] || (Q.get('p') || '-3.4,-3.6').split(',').map(Number);
const ground = (x, z) => { const r = new THREE.Raycaster(V(x, 60, z), V(0, -1, 0)); return r.intersectObjects(T.terrain.children)[0]?.point.y ?? 0; }, at = V(px, ground(px, pz), pz);
const toSun = B(...meta.toSun).normalize(), sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.radius = 2.5; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 150 }); sun.target.position.copy(at); sun.position.copy(at).addScaledVector(toSun, 75);
scene.add(sun, sun.target, makeSky(sky), T.group, new THREE.HemisphereLight('#ffffff', '#e9cfa0', 2.2));
const sign = createSign(geo, look.plainMaterial('#ffffff', { vertexColors: true })); sign.group.position.copy(at).y -= 0.02; scene.add(sign.group);
const doll = makeFeltDoll(createFabrics(), rig, 'cheese'); doll.poseMix([['Idle_Loop', 0, 1]]); doll.object.updateMatrixWorld(true); doll.object.scale.setScalar(0.55 / new THREE.Box3().setFromObject(doll.object, true).getSize(V(0, 0, 0)).y); doll.object.position.set(px - 0.75, ground(px - 0.75, pz + 0.55), pz + 0.55); doll.object.rotation.y = 0.35; doll.object.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(doll.object);

let far = Q.get('far') === '1', d = 0;
const t0 = performance.now(), fixed = Q.has('t') ? +Q.get('t') : null; let now = fixed ?? 0;
function draw(t) {
  const w = $('#view').clientWidth, h = $('#view').clientHeight, pr = Math.min(2, devicePixelRatio); if (renderer.domElement.width !== Math.round(w * pr) || renderer.domElement.height !== Math.round(h * pr)) { renderer.setPixelRatio(pr); renderer.setSize(w, h); }
  cam.aspect = w / h; cam.updateProjectionMatrix(); const tan = Math.tan(Math.PI / 12), fit = (hh, ww) => Math.max(hh / tan, ww / tan / cam.aspect), goal = far ? fit(3.1, 3.4) : fit(1.3, 1.2); d = d && fixed == null ? d + (goal - d) * 0.09 : goal;
  const p = 0.2; cam.position.set(px, at.y + 1.0 + Math.sin(p) * d, pz + Math.cos(p) * d); cam.lookAt(px, at.y + 1.0, pz); cam.updateMatrixWorld();
  const hz = V(px, cam.position.y, cam.position.z - 390).project(cam); sky.uHorizon.value = hz.y * 0.5 + 0.5; sky.uRes.value.set(w * pr, h * pr); sky.uT.value = look.sea.uIslTime.value = t;
  sign.update(t); doll.poseMix([['Idle_Loop', t, 1]]); doll.swish(t, 1); renderer.render(scene, cam);
}
const btn = (sel, fn) => $(sel).addEventListener('click', fn), mark = () => { $('#pass').textContent = sign.shown ? '다시 모르게 하기' : '고양이가 지나감'; $('#far').textContent = far ? '가까이 보기' : '멀리 보기'; };
let side = 0; btn('#pass', () => { sign.shown ? sign.hide() : sign.reveal('LR'[side++ % 2], now); mark(); }); btn('#far', () => { far = !far; mark(); }); mark(); if (Q.get('ui') === '0') $('#bar').remove();
if (Q.get('show')) sign.reveal(Q.get('show'), +(Q.get('from') || 0));
window.__sign = { sign, draw, info: renderer.info }; $('#load').remove();
if (fixed != null) draw(fixed); else renderer.setAnimationLoop(() => { now = (performance.now() - t0) / 1000; draw(now); });
window.__ready = true;
