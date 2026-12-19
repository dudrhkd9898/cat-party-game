// 미니게임 맵 시안 보기 (2026-12-19 첫 판: 군고구마 캠프)
// tools/maps/make_camp.py 가 만든 모델을 게임과 같은 카메라(40° 내려다봄, 원근 없음)로 보여 준다.
// 주소 옵션: ?view=game|wide  ?ui=0(버튼 숨김)  ?still=1&t=초(멈춘 그림)  ?w=가로 m  ?cx= ?cy=(보는 곳)  ?cats=0  ?sun=x,y,z
import * as THREE from 'three';
import { buildCamp, makeUniforms, placeGameCam } from './camp-scene.js';

const Q = new URLSearchParams(location.search);
const NAME = Q.get('map') || 'potato-camp';
const BASE = window.MAP_BASE || './maps/';
const num = (k, d) => (Q.has(k) ? parseFloat(Q.get(k)) : d);
const view = document.getElementById('view');
if (Q.get('ui') === '0') document.body.classList.add('bare');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();

const U = makeUniforms();
const TOUCH = navigator.maxTouchPoints > 0;
const camp = await buildCamp(scene, { U, name: NAME, touch: TOUCH, sun: Q.get('sun') ? Q.get('sun').split(',').map(Number) : undefined,
  k: { ...(Q.has('sunk') && { sun: num('sunk') }), ...(Q.has('hemik') && { hemi: num('hemik') }), ...(Q.has('fillk') && { fill: num('fillk') }), ...(Q.has('firek') && { fire: num('firek') }) } });
const info = camp.info;
if (Q.has('grow')) camp.setGrow(num('grow'));

// ───────── 카메라 ─────────
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
const persp = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 400);
let VIEW = Q.get('view') || 'game'; let cam = ortho;
const GAME = { w: num('w', 9.8), cx: num('cx', 0.0), cy: num('cy', 0.55) };   // 2026-12-19 맵 2배 → 9.8m
function placeCam() {
  const w = view.clientWidth, h = Math.max(1, view.clientHeight), asp = w / h;
  if (VIEW === 'game') { cam = ortho; U.uHorizon.value = num('hz', 0.75); placeGameCam(ortho, U, asp, GAME); }
  else {
    cam = persp; persp.aspect = asp; persp.fov = num('fov', 21) * (asp < 1.2 ? 1.9 : 1); persp.updateProjectionMatrix();
    const yaw = THREE.MathUtils.degToRad(num('yaw', -13)), pit = THREE.MathUtils.degToRad(num('pit', 31)), dist = num('dist', 17.5);
    const tgt = new THREE.Vector3(num('tx', 0.3), 0.1, num('tz', -0.7));
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pit), -Math.sin(pit), -Math.cos(yaw) * Math.cos(pit));
    persp.position.copy(tgt).addScaledVector(dir, -dist); persp.up.set(0, 1, 0); persp.lookAt(tgt);
    // 멀리서 내려다보면 진짜 수평선은 화면 밖이라, 게임 화면처럼 위쪽을 하늘 그림으로 넘김
    U.uOrtho.value = 1; U.uHorizon.value = num('hz', 0.76); U.uCamDir.value.copy(dir);
    U.uSunUV.value.set(0.9, U.uHorizon.value + 0.08); U.uGlitter.value.set(0.86, 0.12);
  }
}
function fit() {
  const w = view.clientWidth, h = view.clientHeight, pr = Math.min(window.devicePixelRatio || 1, num('pr', 2));
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); U.uRes.value.set(w * pr, h * pr); placeCam();
}
const world = camp.world;

// ───────── 크기 비교용 고양이(지금 쓰는 임시 모델) ─────────
const cats = [];
if (Q.get('cats') !== '0') {
  try {
    const [{ createFabrics }, { loadDollRig, makeFeltDoll }] = await Promise.all([import('./from-quilt/fabric.js'), import('./felt-doll.js')]);
    const fabrics = createFabrics(), rig = await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true });
    const names = Object.keys(rig.clips); const has = (n) => (names.includes(n) ? n : 'Idle_Loop');
    // [고양이, x, y(마당 좌표), 보는 방향(도, 0 = 카메라 쪽), 동작, 동작 시각]
    const SPOTS = (Q.get('catdeg') ? [['cheese', -0.6, -0.7, +Q.get('catdeg'), 'Idle_Loop', 0.2], ['mack', 0.6, -0.7, +Q.get('catdeg'), has('Jog_Fwd_Loop'), 0.2]] : [['cheese', -1.15, -0.62, 62, has('Jog_Fwd_Loop'), 0.18], ['mack', 1.12, -0.8, -70, has('Jog_Fwd_Loop'), 0.42], ['berry', 1.5, 0.62, -130, 'Idle_Loop', 0.3], ['tux', -1.55, 0.3, 100, 'Idle_Loop', 0.9]]);
    let S = 0;
    for (const [kind, x, y, deg, clip, ct] of SPOTS) {
      const c = makeFeltDoll(fabrics, rig, kind);
      c.poseMix([[clip, ct, 1]]); c.object.updateMatrixWorld(true);
      if (!S) { c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); S = 0.4 / new THREE.Box3().setFromObject(c.object).getSize(new THREE.Vector3()).y; c.poseMix([[clip, ct, 1]]); }
      c.object.scale.setScalar(S); c.object.position.set(x, 0, -y); c.object.rotation.y = THREE.MathUtils.degToRad(deg);
      c.object.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(c.object); cats.push({ ...c, clip, ct });
    }
    window.__clips = names;
  } catch (e) { console.warn('고양이를 불러오지 못함', e); }
}
// ───────── 화면 ─────────
const bar = document.getElementById('bar'), note = document.getElementById('note');
const VIEWS = [['game', '게임 화면'], ['wide', '넓게 보기']];
function drawBar() {
  bar.innerHTML = VIEWS.map(([k, t]) => `<button data-v="${k}" class="${VIEW === k ? 'on' : ''}">${t}</button>`).join('');
  note.textContent = VIEW === 'game' ? '게임에서 TV에 나오는 각도예요(40° 내려다봄, 원근 없음).' : '제미나이 초안과 비슷한 구도로 멀리서 본 모습이에요.';
}
bar.onclick = (e) => { const b = e.target.closest('button[data-v]'); if (!b) return; VIEW = b.dataset.v; drawBar(); fit(); };
drawBar(); fit(); addEventListener('resize', fit);
document.getElementById('loading')?.remove();

const STILL = Q.get('still') === '1'; const T0 = num('t', 0); const clock = new THREE.Clock();
function frame() {
  const t = window.__freezeT ?? (STILL ? T0 : clock.getElapsedTime() + T0);
  camp.update(t);
  renderer.render(scene, cam);
  window.__ready = true;
  if (!STILL && window.__freezeT == null) requestAnimationFrame(frame);
}
window.__look = { scene, renderer, U, camp, GAME, frame, placeCam, fit, setView: (v) => { VIEW = v; drawBar(); fit(); frame(); }, world, info };
frame();
