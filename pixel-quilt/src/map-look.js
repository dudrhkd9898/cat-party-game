// 미니게임 맵 시안 보기 (2026-12-19 첫 판: 군고구마 캠프)
// tools/maps/make_camp.py 가 만든 모델을 게임과 같은 카메라(40° 내려다봄, 원근 없음)로 보여 준다.
// 주소 옵션: ?view=game|wide  ?ui=0(버튼 숨김)  ?still=1&t=초(멈춘 그림)  ?w=가로 m  ?cx= ?cy=(보는 곳)  ?cats=0  ?sun=x,y,z
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { clayMaterial, makeSky, makeSea, makeFlame, makeGlow, LOOK } from './clay-look.js';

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

const col = (h) => new THREE.Color(h);
const U = {
  uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uHorizon: { value: 0.74 }, uOrtho: { value: 1 }, uCamDir: { value: new THREE.Vector3(0, -0.64, -0.77) },
  uAoMap: { value: null }, uAoBox: { value: new THREE.Vector4(-1, -1, 1, 1) }, uAoTint: { value: LOOK.aoTint }, uWrap: { value: LOOK.wrap }, uAoK: { value: 1.0 },
  uSkyTL: { value: col('#c9a9b8') }, uSkyTR: { value: col('#f0c0a6') }, uSkyHL: { value: col('#f2c6ae') }, uSkyHR: { value: col('#ffdfa8') }, uSunGlow: { value: col('#5a3a12') }, uSunUV: { value: new THREE.Vector2(0.95, 0.8) },
  uSeaNear: { value: col('#dc9a78') }, uSeaMid: { value: col('#e3a58e') }, uSeaFar: { value: col('#f8d2a0') }, uFoam: { value: col('#fff3e2') }, uGlitter: { value: new THREE.Vector2(0.9, 0.16) },
  uShore: { value: null }, uShoreBox: { value: new THREE.Vector4(-1, -1, 1, 1) }, uShoreMax: { value: 2 },
};

// ───────── 빛: 해(오른쪽 뒤, 낮게) + 하늘빛 + 카메라 쪽 보조빛 + 모닥불 ─────────
const sunDir = (Q.get('sun') || '0.80,0.50,0.33').split(',').map(Number);            // 장면에서 해를 보는 방향 (오른쪽, 위, 앞 = +z)
const sun = new THREE.DirectionalLight(Q.get('sunc') ? '#' + Q.get('sunc') : '#fff0a4', num('sunk', 2.7));
sun.position.set(sunDir[0], sunDir[1], sunDir[2]).normalize().multiplyScalar(14); sun.target.position.set(0, 0, 0);
const TOUCH = navigator.maxTouchPoints > 0;                              // 휴대폰·태블릿은 그림자 지도를 작게
sun.castShadow = true; sun.shadow.mapSize.setScalar(num('sm', TOUCH ? 2048 : 4096)); sun.shadow.radius = num('sr', TOUCH ? 3 : 5); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.018;
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 30 });
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(Q.get('skyc') ? '#' + Q.get('skyc') : '#f2dcf4', '#ecbc92', num('hemik', 1.42)); scene.add(hemi);
const fill = new THREE.DirectionalLight('#d9c4ee', num('fillk', 0.45)); fill.position.set(-3.5, 4.5, 6); scene.add(fill);
const fireLight = new THREE.PointLight('#ffa257', 0, 3.0, 1.8); fireLight.position.set(0, 0.34, 0); scene.add(fireLight);

scene.add(makeSky(U));

// ───────── 카메라 ─────────
const PITCH = THREE.MathUtils.degToRad(40);
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
const persp = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 400);
let VIEW = Q.get('view') || 'game'; let cam = ortho;
const GAME = { w: num('w', 7.6), cx: num('cx', 0.0), cy: num('cy', 0.44) };            // 가로로 보이는 m, 보는 곳(마당 좌표)
function placeCam() {
  const w = view.clientWidth, h = Math.max(1, view.clientHeight), asp = w / h;
  if (VIEW === 'game') {
    cam = ortho; const W = Math.max(GAME.w, GAME.w / (16 / 9) * asp), H = W / asp;
    ortho.left = -W / 2; ortho.right = W / 2; ortho.top = H / 2; ortho.bottom = -H / 2; ortho.updateProjectionMatrix();
    const dir = new THREE.Vector3(0, -Math.sin(PITCH), -Math.cos(PITCH)), tgt = new THREE.Vector3(GAME.cx, 0, -GAME.cy);
    ortho.position.copy(tgt).addScaledVector(dir, -30); ortho.up.set(0, Math.cos(PITCH), -Math.sin(PITCH)); ortho.lookAt(tgt);
    U.uOrtho.value = 1; U.uHorizon.value = num('hz', 0.75); U.uCamDir.value.copy(dir);
    U.uSunUV.value.set(0.97, U.uHorizon.value + 0.06); U.uGlitter.value.set(0.93, 0.13);
  } else {
    cam = persp; persp.aspect = asp; persp.fov = num('fov', 21) * (asp < 1.2 ? 1.9 : 1); persp.updateProjectionMatrix();
    const yaw = THREE.MathUtils.degToRad(num('yaw', -13)), pit = THREE.MathUtils.degToRad(num('pit', 31)), dist = num('dist', 17.5);
    const tgt = new THREE.Vector3(num('tx', 0.3), 0.1, num('tz', -0.7));
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pit), -Math.sin(pit), -Math.cos(yaw) * Math.cos(pit));
    persp.position.copy(tgt).addScaledVector(dir, -dist); persp.up.set(0, 1, 0); persp.lookAt(tgt);
    persp.updateMatrixWorld(); const hp = new THREE.Vector3(dir.x, 0, dir.z).normalize().multiplyScalar(1e5).add(persp.position).project(persp);
    // 멀리서 내려다보면 진짜 수평선은 화면 밖이라, 게임 화면처럼 위쪽을 하늘 그림으로 넘김
    U.uOrtho.value = 1; U.uHorizon.value = num('hz', 0.76); U.uCamDir.value.copy(dir);
    U.uSunUV.value.set(0.9, U.uHorizon.value + 0.08); U.uGlitter.value.set(0.86, 0.12);
  }
}
function fit() {
  const w = view.clientWidth, h = view.clientHeight, pr = Math.min(window.devicePixelRatio || 1, num('pr', 2));
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); U.uRes.value.set(w * pr, h * pr); placeCam();
}

// ───────── 불러오기 ─────────
const tex = (url, srgb = false) => new Promise((res, rej) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; res(t); }, undefined, rej));
const info = await (await fetch(BASE + NAME + '.json')).json();
const [gltf, aoT, shoreT] = await Promise.all([
  loadGLB(window.MAP_GLB || BASE + NAME + '.glb'), tex(BASE + info.ao.file), tex(BASE + info.shore.file)]);
U.uAoMap.value = aoT; U.uAoBox.value.set(...info.ao.box); U.uShore.value = shoreT; U.uShoreBox.value.set(...info.shore.box); U.uShoreMax.value = info.shore.max;
const mats = {}; let flame = null;
const world = new THREE.Group(); scene.add(world);
gltf.scene.updateMatrixWorld(true);
gltf.scene.traverse((o) => {
  if (!o.isMesh) return;
  const kind = (o.name || o.parent?.name || '').replace(/^K_/, '').replace(/_\d+$/, '');
  const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
  if (kind === 'flame') { flame = makeFlame(g, info.fire, U); world.add(flame); return; }
  const m = new THREE.Mesh(g, mats[kind] || (mats[kind] = clayMaterial(kind, U)));
  m.name = kind; m.castShadow = true; m.receiveShadow = true; world.add(m);
});
scene.add(makeSea(U, info.sea_z));
let glow = null;
if (info.fire) {
  fireLight.position.set(info.fire.center[0], 0.3, -info.fire.center[1]);
  glow = makeGlow(1.3, '#ff9a55', 0.26); glow.position.set(info.fire.center[0], 0.34, -info.fire.center[1]); scene.add(glow);
}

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
// 모닥불 연기: 옅은 뭉게 몇 개가 위로 올라가며 커지고 사라짐
const smoke = [];
if (info.fire) {
  const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sx = sc.getContext('2d');
  const sg = sx.createRadialGradient(32, 32, 0, 32, 32, 32); sg.addColorStop(0, 'rgba(255,255,255,0.9)'); sg.addColorStop(0.6, 'rgba(255,255,255,0.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
  sx.fillStyle = sg; sx.fillRect(0, 0, 64, 64);
  const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, color: '#efe0e2', transparent: true, opacity: 0, depthWrite: false }));
    scene.add(s); smoke.push(s);
  }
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
  U.uT.value = t;
  if (info.fire) {
    const fl = 0.9 + 0.1 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + 0.05 * Math.sin(t * 23.0);
    fireLight.intensity = num('firek', 1.5) * fl; if (glow) glow.material.opacity = 0.26 * fl;
    const fz = info.fire.flame_z1;
    smoke.forEach((s, i) => {
      const q = ((t * 0.16 + i / smoke.length) % 1 + 1) % 1;
      s.position.set(info.fire.center[0] + Math.sin(i * 2.4 + q * 3.1) * 0.07 * (0.4 + q) - q * 0.12, fz + 0.02 + q * 0.95, -info.fire.center[1] + Math.cos(i * 1.7) * 0.03);
      s.scale.setScalar(0.12 + q * 0.34); s.material.opacity = 0.5 * Math.sin(Math.PI * Math.min(1, q * 1.15)) ** 1.2 * (1 - q * 0.5);
    });
  }
  renderer.render(scene, cam);
  window.__ready = true;
  if (!STILL && window.__freezeT == null) requestAnimationFrame(frame);
}
window.__look = { scene, renderer, U, sun, hemi, fill, fireLight, GAME, frame, placeCam, fit, setView: (v) => { VIEW = v; drawBar(); fit(); frame(); }, world, info };
frame();
