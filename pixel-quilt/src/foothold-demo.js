// 발판 비교 화면(2026-12-23): 둥근 캣워커 / 발바닥. 섬 말판의 벽·땅·테라스에 놓고 고양이가 뛰어다님. 주소 ?s=round|paw &v=wall|land|rest &t=초(멈춰 찍기) &far=1 &ui=0
import * as THREE from 'three';
import { loadTerrain } from './board-scene.js';
import { makeUniforms } from './camp-scene.js';
import { makeSky } from './clay-look.js';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createFabrics } from './from-quilt/fabric.js';
import { loadFootholds, createFoothold, pressAt, pullAt, pushAt, lowerAt } from './foothold.js';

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
const hitAt = (x, y, z0 = CZ + 6) => { ray.set(V(x, y, z0), V(0, 0, -1)); return ray.intersectObjects(T.terrain.children)[0]?.point.z ?? CZ; }, down = (x, y, z) => { ray.set(V(x, y, z), V(0, -1, 0)); return ray.intersectObjects(T.terrain.children)[0]?.point.y ?? y; };
const onWall = (o, x, y, z0) => { const zs = [hitAt(x - 0.25, y - 0.1, z0), hitAt(x + 0.25, y - 0.1, z0), hitAt(x, y, z0), hitAt(x, y - 0.2, z0)], p = createFoothold(geo, mat, o); p.group.position.set(x, y, Math.max(...zs) - 0.02); p.group.rotation.y = -Math.atan2(zs[1] - zs[0], 0.5) * 0.7; return p; };
const LAY = [[-0.95, -0.55, 'Wide', 'plain'], [0.0, -0.05, 'Small', 'plain'], [0.98, 0.10, 'Wide', 'crown'], [-0.98, 0.93, 'Wide', 'box'], [0.0, 1.05, 'Wide', 'hive'], [0.98, 1.0, 'Wide', 'lever'], [-0.98, 0.22, 'Wide', 'bell'], [0.47, -0.42, 'Peg', 'plain']];
const glass = new THREE.MeshPhongMaterial({ color: '#e6f6ff', transparent: true, opacity: 0.28, shininess: 120, specular: '#ffffff', side: THREE.DoubleSide, depthWrite: false }), RC = V(-18.95, 0, -10.05); RC.y = down(-18.95, 4, -10.05);
/** 쉼터: v1 과 같은 자리(테라스)에 집·투명 해먹·반달 침대·방석·스크래처 기둥 + 출렁다리 */
function restSet(style) {
  const g = new THREE.Group(), put = (x, y, rz, ...ns) => { const o = new THREE.Group(); for (const n of ns) { const m = new THREE.Mesh(geo[n], n === 'Glass' ? glass : mat('#ffffff')); m.castShadow = m.receiveShadow = n !== 'Glass'; if (n === 'GPaw') m.position.y = 0.17; if (n === 'Glass') m.renderOrder = 5; o.add(m); } o.position.set(x, down(x, 3.2, -y), -y); o.rotation.y = rz * Math.PI / 180; g.add(o); return o; };
  put(-20.25, 10.55, 18, 'House'); put(-19.15, 9.2, -10, 'Hammock', 'Glass'); const bed = put(-18.5, 10.3, 14, 'Bed'), pad = put(-17.75, 9.5, -14, 'PadBase', style === 'paw' ? 'GPaw' : 'PadCushion'), post = put(-19.45, 11.5, 0, 'Scratcher');
  const step = onWall({ style, size: 'Small' }, -18.5, post.position.y + 1.40, -8.4); g.add(step.group);
  const a = post.position.clone().add(V(0.17, 1.41, 0)), b = step.group.localToWorld(V(-0.16, 0, 0.17)), d = b.clone().sub(a), br = new THREE.Mesh(geo.Bridge, mat('#ffffff')); br.castShadow = br.receiveShadow = true; br.position.copy(a).addScaledVector(d, 0.5); br.scale.x = Math.hypot(d.x, d.z); br.rotation.y = -Math.atan2(d.z, d.x); g.add(br);
  const spot = (o, y, soft) => ({ o, y, soft }); return { g, spots: [spot(pad, style === 'paw' ? 0.165 : 0.135, pad.children[1]), spot(bed, 0.13, null)] };
}
const sets = {}; for (const style of ['round', 'paw']) {
  const wall = LAY.filter((l) => style === 'round' || l[2] !== 'Peg').map(([x, y, size, kind]) => onWall({ style, size, kind }, CX + x, CY + y)), land = ['Wide', 'Small', 'Peg', 'Wide'].map((size, i) => { const p = createFoothold(geo, mat, { style, size, kind: ['box', , , 'crown'][i], ground: true }), x = CX + 0.62 + Math.min(i, 2) * (i === 3 ? 0.71 : 0.68), z = CZ - 0.95; p.group.position.set(x, down(x, CY + 5.2, z) + p.ground, z); return p; }), rest = restSet(style);
  const all = new THREE.Group(); all.add(...wall.map((p) => p.group), ...land.map((p) => p.group), rest.g); scene.add(all); sets[style] = { all, wall, land, rest };
}
let style, A, Bp, C, paws, view = Q.get('v') || 'wall', land = false; const LC = sets.round.land[1].group.position.clone().add(V(0, 0.32, 0.1));
const pick = (s, v = view) => { style = s; view = v; land = v === 'land'; paws = sets[s][land ? 'land' : 'wall']; [A, Bp, C] = paws; for (const k in sets) sets[k].all.visible = k === s; const c = v === 'rest' ? RC : mid; sun.target.position.copy(c); sun.position.copy(c).addScaledVector(toSun, 75); }; pick(Q.get('s') === 'paw' ? 'paw' : 'round');
const doll = makeFeltDoll(createFabrics(), rig, 'cheese'), root = new THREE.Group(); doll.poseMix([['Idle_Loop', 0, 1]]); doll.object.updateMatrixWorld(true); const S0 = CAT / new THREE.Box3().setFromObject(doll.object, true).getSize(V()).y;
root.add(doll.object); scene.add(root); doll.object.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshBasicMaterial({ color: '#fffaf0' }), 9), M = new THREE.Matrix4(); puffs.frustumCulled = false; scene.add(puffs);

/** 팔을 위로(k 만큼) */
const v1 = V(), v2 = V(), up = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
function raise(k) {
  root.updateMatrixWorld(true);
  for (const s of ['l', 'r']) { const a = doll.B[`upperarm_${s}`], b = doll.B[`lowerarm_${s}`]; if (!a || !b) continue; v1.setFromMatrixPosition(a.matrixWorld); v2.setFromMatrixPosition(b.matrixWorld).sub(v1).normalize(); up.set(s === 'l' ? 0.25 : -0.25, 1, 0.1).normalize().applyQuaternion(root.quaternion); q0.setFromUnitVectors(v2, up); q1.identity().slerp(q0, k); a.parent.getWorldQuaternion(q0); a.quaternion.premultiply(q0.clone().invert().multiply(q1).multiply(q0)); a.updateMatrixWorld(true); }
}
// 대본(초): A 에 섬 → B 로 뜀(말랑) → C 가 쏙 들어감(땅은 쑥 솟음) → 매달려 기어오름(땅은 타고 내려옴) → A 로 돌아옴
const K = { b: 0.7, pull: 2.2, c: 3.0, grab: 3.5, up: 5.0, push: 5.05, down: 5.75, stand: 5.45, back: 6.7, end: 8.0 }, FLY = 0.52;
const on = (p) => p.group.localToWorld(V(p.x, p.top(p.stand), p.stand));
function arc(a, b, u, high) { const top = Math.max(a.y, b.y) + high, ua = Math.sqrt(top - a.y), ub = Math.sqrt(top - b.y), k = ua / (ua + ub), y = u < k ? top - (top - a.y) * (1 - u / k) ** 2 : top - (top - b.y) * ((u - k) / (1 - k)) ** 2; return V(lerp(a.x, b.x, u), y, lerp(a.z, b.z, u) + 0.22 * Math.sin(Math.PI * u)); }
function show(t0) {
  if (view === 'rest') return showRest(t0);
  const t = ((t0 % K.end) + K.end) % K.end, landB = K.b + FLY, landA = K.back + FLY + 0.12, br = Math.sin(t0 * 2.1), weight = 0.16;
  const stood = (s, off = 1e9) => (s < 0 ? 0 : pressAt(s) * 0.85 + weight * cl(s / 0.1)) * (1 - cl((off) / 0.1));
  if (land) { const odd = Math.floor(t0 / K.end) & 1; C = paws[2 + odd]; paws[2].group.visible = !odd; paws[3].group.visible = !!odd; }      // 땅: 솟는 발판을 그루터기·널로 번갈아 보여 줌
  A.pose({ press: t < K.b ? stood(t + K.end - landA, 0) : t < landA ? pressAt(t - K.b) * -0.5 : stood(t - landA, 0), breathe: br });
  Bp.pose({ press: t < landB ? 0 : t < K.c ? stood(t - landB, 0) : pressAt(t - K.c) * -0.5, breathe: br });
  const pull = land ? (t < K.down ? pullAt(t - K.pull) : lowerAt(t - K.down)) : t < K.push ? pullAt(t - K.pull) : pushAt(t - K.push), heave = t > K.grab && t < K.up ? 0.5 * pressAt(t - K.grab) : 0; C.pose({ take: t < K.back + 0.9 ? t - K.stand : -1, pull, press: t < K.grab ? 0 : t < K.stand ? heave : t < K.back ? stood(t - K.stand, 0) : pressAt(t - K.back) * -0.5, breathe: br });
  if (!land) for (const p of paws.slice(3)) p.pose();
  // 고양이
  let p, q = 0, yaw = 0, tilt = 0, arms = 0, mix = [['Idle_Loop', t0, 1]], dust = null; const squash = (s) => (s > 0 && s < 1 ? 0.3 * Math.exp(-7 * s) * Math.cos(21 * s) : 0);
  const jump = (a, b, s, d, high = 0.32) => { const u = cl(s / d); p = arc(a, b, u, high); q = -0.16 * Math.sin(Math.PI * u); yaw = cl(Math.abs(b.x - a.x)) * Math.sign(b.x - a.x) * 0.8 * (1 - u * 0.7); mix = [['Jump_Loop', u * 0.5, 1]]; arms = 0.6 * Math.sin(Math.PI * u); }, crouch = (s, w = 0.16) => { const u = cl(1 + s / w); q += 0.26 * u; };
  const tip = C.group.localToWorld(V(C.x, C.grab + (land ? C.top(0) : 0), C.edge)), hang = tip.clone().add(V(0, -CAT * 0.71, 0.10));
  if (t < K.b) { p = on(A); q = squash(t + K.end - landA); crouch(t - K.b); }
  else if (t < landB) jump(on(A), on(Bp), t - K.b, FLY);
  else if (t < K.c) { p = on(Bp); q = squash(t - landB); dust = t - landB; const s = t - K.pull - 0.2; if (s > 0) { q -= 0.2 * Math.exp(-6 * s) * Math.cos(s * 18); p.y += 0.09 * Math.max(0, Math.sin(Math.PI * cl(s / 0.24))); yaw = 0.7 * sm(s / 0.15); } crouch(t - K.c); }
  else if (t < K.grab) { jump(on(Bp), hang, t - K.c, K.grab - K.c, 0.3); arms = sm((t - K.c) / 0.3); }
  else if (t < K.up) { const s = t - K.grab, h = (s * 1.75) % 1; p = hang; p.y += 0.13 * Math.sin(Math.PI * h) ** 2 * cl(s / 0.3) - 0.05 * cl(s / 0.1); arms = 1; tilt = 0.2 * Math.exp(-2 * s) * Math.sin(s * 9) + 0.07 * Math.sin(s * 11); q = -0.14 * Math.sin(Math.PI * h) ** 2; mix = [['Swim_Idle_Loop', s * 2.6, 1]]; }
  else if (t < K.stand) { const u = (t - K.up) / (K.stand - K.up); p = arc(hang, on(C), u, 0.16); p.z += 0.1 * Math.sin(Math.PI * u); arms = 1 - u; q = -0.12 * Math.sin(Math.PI * u); mix = [['Jump_Loop', u * 0.5, 1]]; }
  else if (t < K.back) { p = on(C); q = squash(t - K.stand) + (land ? squash(t - K.down - 0.5) * 0.7 : 0); dust = land && t > K.down + 0.45 ? t - K.down - 0.45 : t - K.stand; crouch(t - K.back); }
  else if (t < landA) jump(on(C), on(A), t - K.back, landA - K.back, 0.4);
  else { p = on(A); q = squash(t - landA); dust = t - landA; }
  doll.poseMix(mix); doll.swish(t0, 1); root.position.copy(p); root.rotation.set(0, yaw, tilt); root.scale.set(S0 * (1 + q * 0.5), S0 * (1 - q), S0 * (1 + q * 0.5)); if (arms > 0) raise(arms);
  const pf = t - K.pull - 0.29, src = pf >= 0 && pf < 0.42 ? [pf, land ? C.group.position.clone().add(V(0, -C.ground, 0)) : C.group.position, 0.36] : dust != null && dust < 0.42 ? [dust, p, 0.26] : null;
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3; if (!src) { puffs.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; } const u = src[0] / 0.42, r = src[2] * (0.55 + 0.6 * (1 - (1 - u) ** 3)), s = 0.05 * (1 - u) * (i % 2 ? 1 : 0.7), wall = src[2] > 0.3 && !land; M.makeScale(s, s, s).setPosition(src[1].x + Math.cos(a) * r, src[1].y + (wall ? -0.08 + Math.sin(a) * r * 0.6 : 0.02 + 0.08 * u), src[1].z + (wall ? 0.12 : 0.05 + Math.sin(a) * r * 0.6)); puffs.setMatrixAt(i, M); } puffs.instanceMatrix.needsUpdate = true;
}

const at = mid.clone(); /** 쉼터: 방석과 침대를 오감 */
function showRest(t0) {
  const [a, b] = sets[style].rest.spots, D = 0.62, t = ((t0 % 6) + 6) % 6, at = (s) => s.o.localToWorld(V(0, s.y, 0.02)), go = t < D ? [b, a, t] : t >= 3 && t < 3 + D ? [a, b, t - 3] : null, s = t < 3 ? t - D : t - 3 - D; let p, q = 0, yaw = 0;
  if (a.soft) { const k = t >= D && t < 3 ? pressAt(t - D) * 0.8 + 0.15 : 0; a.soft.scale.set(1 + 0.08 * k, 1 - 0.3 * k, 1 + 0.08 * k); }
  if (go) { const u = go[2] / D; p = arc(at(go[0]), at(go[1]), u, 0.5); q = -0.16 * Math.sin(Math.PI * u); yaw = Math.sign(at(go[1]).x - at(go[0]).x) * 0.9 * (1 - u); doll.poseMix([['Jump_Loop', u * 0.5, 1]]); }
  else { p = at(t < 3 ? a : b); if (t < 3) p.y -= 0.02; q = s < 1 ? 0.3 * Math.exp(-7 * s) * Math.cos(21 * s) : 0; const w = t < 3 ? 3 - t : 6 - t; if (w < 0.16) q += 0.26 * (1 - w / 0.16); doll.poseMix([['Idle_Loop', t0, 1]]); }
  doll.swish(t0, 1); root.position.copy(p); root.rotation.set(0, yaw, 0); root.scale.set(S0 * (1 + q * 0.5), S0 * (1 - q), S0 * (1 + q * 0.5));
  for (let i = 0; i < 9; i++) puffs.setMatrixAt(i, M.makeScale(0, 0, 0)); puffs.instanceMatrix.needsUpdate = true;
}

let far = Q.get('far') === '1', d = 0, base = performance.now(); const fixed = Q.has('t') ? +Q.get('t') : null;
function draw(t) {
  const w = $('#view').clientWidth, h = $('#view').clientHeight, pr = Math.min(2, devicePixelRatio); if (renderer.domElement.width !== Math.round(w * pr) || renderer.domElement.height !== Math.round(h * pr)) { renderer.setPixelRatio(pr); renderer.setSize(w, h); }
  cam.aspect = w / h; cam.updateProjectionMatrix(); const tan = Math.tan(Math.PI / 12), fit = (hh, ww) => Math.max(hh / tan, ww / tan / cam.aspect), goal = far ? fit(3.0, 3.4) : fit(1.45, 1.62), rest = view === 'rest', to = land ? LC : rest ? RC.clone().add(V(0, 0.62, 0)) : V(CX, CY + 0.25, CZ), near = land && !far ? fit(1.12, 1.25) : rest ? fit(1.35, 1.85) * (far ? 1.5 : 1) : goal, p = rest ? 0.42 : 0.3; d = d && fixed == null ? d + (near - d) * 0.09 : near; if (fixed == null) at.lerp(to, 0.09); else at.copy(to);
  if (at.distanceTo(to) > 6) { at.copy(to); d = near; } cam.position.set(at.x, at.y + Math.sin(p) * d, at.z + Math.cos(p) * d); cam.lookAt(at); cam.updateMatrixWorld();
  const hz = V(at.x, cam.position.y, cam.position.z - 390).project(cam); sky.uHorizon.value = hz.y * 0.5 + 0.5; sky.uRes.value.set(w * pr, h * pr); sky.uT.value = look.sea.uIslTime.value = t;
  show(t); renderer.render(scene, cam);
}
const btn = (s, fn) => $(s).addEventListener('click', fn), jumpTo = (s) => { base = performance.now() - s * 1000; };
const mark = () => { for (const k of ['round', 'paw']) $('#' + k).setAttribute('aria-pressed', k === style); for (const k of ['wall', 'land', 'rest']) $('#' + k).setAttribute('aria-pressed', k === view); $('#hide').hidden = view === 'rest'; $('#hide').textContent = land ? '쑥 솟기' : '쏙 들어가기'; }; for (const k of ['round', 'paw']) btn('#' + k, () => { pick(k); mark(); }); for (const k of ['wall', 'land', 'rest']) btn('#' + k, () => { pick(style, k); mark(); jumpTo(0); }); mark(); btn('#hide', () => jumpTo(K.pull - 0.35)); btn('#far', () => { far = !far; $('#far').textContent = far ? '가까이 보기' : '멀리 보기'; }); if (Q.get('ui') === '0') $('#bar').remove();
window.__foot = { pick, K, draw, T, info: renderer.info }; $('#load').remove();
if (fixed != null) draw(fixed); else renderer.setAnimationLoop(() => draw((performance.now() - base) / 1000));
window.__ready = true;
