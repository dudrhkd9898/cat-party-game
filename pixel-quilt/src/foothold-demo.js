// 발판 두 가지 비교 화면(2026-12-23): 섬 말판의 벽·땅에 발판을 놓고 고양이가 뛰어다님. 주소 ?s=wood|mush &t=초(멈춰 찍기) &far=1 &ui=0
import * as THREE from 'three';
import { loadTerrain } from './board-scene.js';
import { makeUniforms } from './camp-scene.js';
import { makeSky } from './clay-look.js';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createFabrics } from './from-quilt/fabric.js';
import { loadFootholds, createFoothold, pressAt, pullAt, pushAt, FOOT } from './foothold.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), B = (x, y, z) => new THREE.Vector3(x, z, -y), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CAT = 0.55;
const cl = (x) => Math.min(1, Math.max(0, x)), sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: Q.has('t') }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; $('#view').append(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.3, 600), sky = makeUniforms();
for (const [k, h] of [['uSkyTL', '#b4d8ea'], ['uSkyTR', '#c3dfec'], ['uSkyHL', '#f3efe0'], ['uSkyHR', '#fbf0dc'], ['uSunGlow', '#1c160c']]) sky[k].value.set(h); sky.uOrtho.value = 0;
const [T, geo, rig] = await Promise.all([loadTerrain(renderer), loadFootholds(), loadDollRig(undefined, null)]), { look, meta } = T;
const [CX, CY, CZ] = (Q.get('p') || '-7.15,4.5,-6.6').split(',').map(Number), mid = V(CX, CY, CZ);
const toSun = B(...meta.toSun).normalize(), sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.radius = 2.5; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 150 }); sun.target.position.copy(mid); sun.position.copy(mid).addScaledVector(toSun, 75);
scene.add(sun, sun.target, makeSky(sky), T.group, new THREE.HemisphereLight('#ffffff', '#e9cfa0', 2.2));

// 발판: [가로, 높이(가운데에서), 크기, 종류]. 벽은 앞에서 광선을 쏘아 찾음
const mats = {}, mat = (c) => (mats[c] ||= look.plainMaterial(c, { vertexColors: true })), ray = new THREE.Raycaster();
const hitAt = (x, y) => { ray.set(V(x, y, CZ + 6), V(0, 0, -1)); return ray.intersectObjects(T.terrain.children)[0]?.point.z ?? CZ; }, LAY = [[-0.95, -0.55, 'Wide', 'plain'], [0.0, -0.05, 'Small', 'plain'], [0.98, 0.15, 'Wide', 'plain'], [-0.95, 0.85, 'Small', 'box'], [0.1, 1.0, 'Wide', 'crown']];
const LAND = [[0.62, 'plain'], [1.3, 'box'], [1.98, 'plain']].map(([x, kind]) => { ray.set(V(CX + x, CY + 5.2, CZ - 0.95), V(0, -1, 0)); return [V(CX + x, (ray.intersectObjects(T.terrain.children)[0]?.point.y ?? CY) + FOOT.ground, CZ - 0.95), kind]; });      // 땅 발판 셋: 위쪽 풀밭
const sets = {}; for (const style of ['wood', 'mush']) {
  const all = new THREE.Group(), list = LAY.map(([x, y, size, kind]) => { const zs = [hitAt(CX + x - 0.25, CY + y - 0.1), hitAt(CX + x + 0.25, CY + y - 0.1), hitAt(CX + x, CY + y), hitAt(CX + x, CY + y - 0.2)], p = createFoothold(geo, mat, { style, size, kind }); p.group.position.set(CX + x, CY + y, Math.max(...zs) - 0.02); p.group.rotation.y = -Math.atan2(zs[1] - zs[0], 0.5) * 0.7; all.add(p.group); return p; });
  const land = LAND.map(([p, kind]) => { const g = createFoothold(geo, mat, { style, kind, ground: true }); g.group.position.copy(p); all.add(g.group); return g; }); scene.add(all); sets[style] = { all, wall: list, land };
}
let style, A, Bp, C, paws, land = Q.get('land') === '1'; const pick = (s, l = land) => { style = s; land = l; paws = sets[s][l ? 'land' : 'wall']; [A, Bp, C] = paws; for (const k in sets) sets[k].all.visible = k === s; }; pick(Q.get('s') === 'mush' ? 'mush' : 'wood');
const doll = makeFeltDoll(createFabrics(), rig, 'cheese'), root = new THREE.Group(); doll.poseMix([['Idle_Loop', 0, 1]]); doll.object.updateMatrixWorld(true); const S0 = CAT / new THREE.Box3().setFromObject(doll.object, true).getSize(V()).y;
root.add(doll.object); scene.add(root); doll.object.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshBasicMaterial({ color: '#fffaf0' }), 9), M = new THREE.Matrix4(); puffs.frustumCulled = false; scene.add(puffs);

/** 팔을 위로(k 만큼) */
const v1 = V(), v2 = V(), up = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
function raise(k) {
  root.updateMatrixWorld(true);
  for (const s of ['l', 'r']) { const a = doll.B[`upperarm_${s}`], b = doll.B[`lowerarm_${s}`]; if (!a || !b) continue; v1.setFromMatrixPosition(a.matrixWorld); v2.setFromMatrixPosition(b.matrixWorld).sub(v1).normalize(); up.set(s === 'l' ? 0.25 : -0.25, 1, 0.1).normalize().applyQuaternion(root.quaternion); q0.setFromUnitVectors(v2, up); q1.identity().slerp(q0, k); a.parent.getWorldQuaternion(q0); a.quaternion.premultiply(q0.clone().invert().multiply(q1).multiply(q0)); a.updateMatrixWorld(true); }
}
// 대본(초): A 에 섬 → B 로 뜀(말랑) → C 가 쏙 들어감 → 매달려 기어오름 → A 로 돌아옴
const K = { b: 0.7, pull: 2.2, c: 3.0, grab: 3.5, up: 5.0, push: 5.05, stand: 5.45, back: 6.7, end: 8.0 }, FLY = 0.52;
const on = (p, z = 0.24) => p.group.localToWorld(V(0, p.top(z), p.ground ? 0.02 : p.size === 'Small' ? 0.2 : z));
function arc(a, b, u, high) { const top = Math.max(a.y, b.y) + high, ua = Math.sqrt(top - a.y), ub = Math.sqrt(top - b.y), k = ua / (ua + ub), y = u < k ? top - (top - a.y) * (1 - u / k) ** 2 : top - (top - b.y) * ((u - k) / (1 - k)) ** 2; return V(lerp(a.x, b.x, u), y, lerp(a.z, b.z, u) + 0.22 * Math.sin(Math.PI * u)); }
function show(t0) {
  const t = ((t0 % K.end) + K.end) % K.end, landB = K.b + FLY, landA = K.back + FLY + 0.12, br = Math.sin(t0 * 2.1), weight = 0.16;
  const stood = (s, off = 1e9) => (s < 0 ? 0 : pressAt(s) * 0.85 + weight * cl(s / 0.1)) * (1 - cl((off) / 0.1));
  A.pose({ press: t < K.b ? stood(t + K.end - landA, 0) : t < landA ? pressAt(t - K.b) * -0.5 : stood(t - landA, 0), breathe: br });
  Bp.pose({ press: t < landB ? 0 : t < K.c ? stood(t - landB, 0) : pressAt(t - K.c) * -0.5, breathe: br });
  const pull = t < K.push ? pullAt(t - K.pull) : pushAt(t - K.push), heave = t > K.grab && t < K.up ? 0.5 * pressAt(t - K.grab) : 0; C.pose({ pull, press: t < K.grab ? 0 : land ? (t < K.back ? stood(t - K.grab, 0) : pressAt(t - K.back) * -0.5) : t < K.stand ? heave : t < K.back ? stood(t - K.stand, 0) : pressAt(t - K.back) * -0.5, breathe: br });
  if (!land) for (const i of [3, 4]) paws[i].pose({ breathe: Math.sin(t0 * 2.1 + i) });
  // 고양이
  let p, q = 0, yaw = 0, tilt = 0, arms = 0, mix = [['Idle_Loop', t0, 1]], dust = null; const squash = (s) => (s > 0 && s < 1 ? 0.3 * Math.exp(-7 * s) * Math.cos(21 * s) : 0);
  const jump = (a, b, s, d, high = 0.32) => { const u = cl(s / d); p = arc(a, b, u, high); q = -0.16 * Math.sin(Math.PI * u); yaw = cl(Math.abs(b.x - a.x)) * Math.sign(b.x - a.x) * 0.8 * (1 - u * 0.7); mix = [['Jump_Loop', u * 0.5, 1]]; arms = 0.6 * Math.sin(Math.PI * u); }, crouch = (s, w = 0.16) => { const u = cl(1 + s / w); q += 0.26 * u; };
  const tip = C.group.localToWorld(V(0, C.grab, 0.12)), hang = tip.clone().add(V(0, -CAT * 0.80, 0.12));
  if (t < K.b) { p = on(A); q = squash(t + K.end - landA); crouch(t - K.b); }
  else if (t < landB) jump(on(A), on(Bp), t - K.b, FLY);
  else if (t < K.c) { p = on(Bp); q = squash(t - landB); dust = t - landB; const s = t - K.pull - 0.2; if (s > 0) { q -= 0.2 * Math.exp(-6 * s) * Math.cos(s * 18); p.y += 0.09 * Math.max(0, Math.sin(Math.PI * cl(s / 0.24))); yaw = 0.7 * sm(s / 0.15); } crouch(t - K.c); }
  else if (land && t < K.grab) jump(on(Bp), on(C), t - K.c, K.grab - K.c, 0.3);
  else if (land && t < K.back) { p = on(C); dust = t - K.grab; q = squash(t - K.grab) + squash(t - K.push - 0.24); crouch(t - K.back); }      // 땅: 내려앉은 발판을 타고 올라옴
  else if (t < K.grab) { jump(on(Bp), hang, t - K.c, K.grab - K.c, 0.3); arms = sm((t - K.c) / 0.3); }
  else if (t < K.up) { const s = t - K.grab, h = (s * 1.75) % 1; p = hang; p.y += 0.13 * Math.sin(Math.PI * h) ** 2 * cl(s / 0.3) - 0.05 * cl(s / 0.1); arms = 1; tilt = 0.2 * Math.exp(-2 * s) * Math.sin(s * 9) + 0.07 * Math.sin(s * 11); q = -0.14 * Math.sin(Math.PI * h) ** 2; mix = [['Swim_Idle_Loop', s * 2.6, 1]]; }
  else if (t < K.stand) { const u = (t - K.up) / (K.stand - K.up); p = arc(hang, on(C), u, 0.16); p.z += 0.1 * Math.sin(Math.PI * u); arms = 1 - u; q = -0.12 * Math.sin(Math.PI * u); mix = [['Jump_Loop', u * 0.5, 1]]; }
  else if (t < K.back) { p = on(C); q = squash(t - K.stand); dust = t - K.stand; crouch(t - K.back); }
  else if (t < landA) jump(on(C), on(A), t - K.back, landA - K.back, 0.4);
  else { p = on(A); q = squash(t - landA); dust = t - landA; }
  doll.poseMix(mix); doll.swish(t0, 1); root.position.copy(p); root.rotation.set(0, yaw, tilt); root.scale.set(S0 * (1 + q * 0.5), S0 * (1 - q), S0 * (1 + q * 0.5)); if (arms > 0) raise(arms);
  const pf = t - K.pull - 0.29, src = pf >= 0 && pf < 0.42 ? [pf, C.group.position, 0.36] : dust != null && dust < 0.42 ? [dust, p, 0.26] : null;
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3; if (!src) { puffs.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; } const u = src[0] / 0.42, r = src[2] * (0.55 + 0.6 * (1 - (1 - u) ** 3)), s = 0.05 * (1 - u) * (i % 2 ? 1 : 0.7), wall = src[2] > 0.3; M.makeScale(s, s, s).setPosition(src[1].x + Math.cos(a) * r, src[1].y + (wall ? -0.08 + Math.sin(a) * r * 0.6 : 0.02 + 0.08 * u), src[1].z + (wall ? 0.12 : 0.05 + Math.sin(a) * r * 0.6)); puffs.setMatrixAt(i, M); } puffs.instanceMatrix.needsUpdate = true;
}

const at = mid.clone(); let far = Q.get('far') === '1', d = 0, base = performance.now(); const fixed = Q.has('t') ? +Q.get('t') : null;
function draw(t) {
  const w = $('#view').clientWidth, h = $('#view').clientHeight, pr = Math.min(2, devicePixelRatio); if (renderer.domElement.width !== Math.round(w * pr) || renderer.domElement.height !== Math.round(h * pr)) { renderer.setPixelRatio(pr); renderer.setSize(w, h); }
  cam.aspect = w / h; cam.updateProjectionMatrix(); const tan = Math.tan(Math.PI / 12), fit = (hh, ww) => Math.max(hh / tan, ww / tan / cam.aspect), goal = far ? fit(3.0, 3.4) : fit(1.45, 1.62), to = land ? LAND[1][0].clone().add(V(0, -0.15, 0.1)) : V(CX, CY + 0.25, CZ), near = land && !far ? fit(0.95, 1.22) : goal; d = d && fixed == null ? d + (near - d) * 0.09 : near; if (fixed == null) at.lerp(to, 0.09); else at.copy(to);
  const p = 0.3; cam.position.set(at.x, at.y + Math.sin(p) * d, at.z + Math.cos(p) * d); cam.lookAt(at); cam.updateMatrixWorld();
  const hz = V(at.x, cam.position.y, cam.position.z - 390).project(cam); sky.uHorizon.value = hz.y * 0.5 + 0.5; sky.uRes.value.set(w * pr, h * pr); sky.uT.value = look.sea.uIslTime.value = t;
  show(t); renderer.render(scene, cam);
}
const btn = (s, fn) => $(s).addEventListener('click', fn), jumpTo = (s) => { base = performance.now() - s * 1000; };
const mark = () => { for (const k of ['wood', 'mush']) $('#' + k).setAttribute('aria-pressed', k === style); }; for (const k of ['wood', 'mush']) btn('#' + k, () => { pick(k); mark(); }); mark(); btn('#land', () => { pick(style, !land); $('#land').textContent = land ? '벽 발판' : '땅 발판'; jumpTo(0); }); btn('#hide', () => jumpTo(K.pull - 0.35)); btn('#far', () => { far = !far; $('#far').textContent = far ? '가까이 보기' : '멀리 보기'; }); if (Q.get('ui') === '0') $('#bar').remove();
window.__foot = { pick, K, draw, T, info: renderer.info }; $('#load').remove();
if (fixed != null) draw(fixed); else renderer.setAnimationLoop(() => draw((performance.now() - base) / 1000));
window.__ready = true;
