// 냥봉산 말판 · 혼자 시험 (2026-12-06): 루트 말판 화면(route-board.js의 그림·고양이 동작) + 진짜 규칙(game/board-rules.js)
// 휴대폰 하나로: 위 = TV 화면, 아래 = 차례인 고양이의 휴대폰 화면. 주소 ?v=A|B|C, ?n=2|3|4, ?seed=숫자
// 그림·동작 코드는 route-board.js에서 옮겨 옴(나중에 공통 모듈로 정리)
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createSpriteLook } from './sprite-look.js';
import { loadUserGrass, userGrassField } from './flora.js';
import { createGame, STAM } from './game/board-rules.js';
import { LOOKS, PAL, wallTexture, grassTexture, snowTexture, fringeTexture, leafTexture, worldUV, buildFringe, makeTree } from './route-looks.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const Q = new URLSearchParams(location.search);
const VER = (Q.get('v') || 'A').toUpperCase();
const BASE = (window.ROUTE_BASE || './route/');
/** Blender 좌표(x = 카메라 쪽, y = 화면 오른쪽, z = 위) → 화면 좌표(x 오른쪽, y 위, z 카메라 쪽) */
const B = (p) => V(p[1], p[2], p[0]);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
const VIEW = document.getElementById('view');
renderer.setSize(VIEW.clientWidth, VIEW.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
VIEW.prepend(renderer.domElement);
const scene = new THREE.Scene();

// ---------- 하늘 ----------
{
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#6aa6df'); gr.addColorStop(0.6, '#a9d0ef'); gr.addColorStop(1, '#f2ead2');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}

// ---------- 불러오기 ----------
// artifact 미리보기에서는 glb를 {"glb": base64} .json으로 받음 (window.ROUTE_GLB_EXT = '.json')
const EXT = window.ROUTE_GLB_EXT || '.glb';
const [routesJson, terrainG, routeG] = await Promise.all([
  fetch(BASE + 'routes.json').then((r) => r.json()), loadGLB(BASE + 'terrain' + EXT), loadGLB(BASE + `route_${VER}` + EXT),
]);
const R = routesJson.versions.find((v) => v.name === VER);
const N = R.nodes, E = R.edges;
const OUT = {}, IN = {};
for (const e of E) { (OUT[e.from] ||= []).push(e); (IN[e.to] ||= []).push(e); }

// glTF는 (Bx, Bz, -By) → 묶음을 y축으로 -90° 돌려 (By, Bz, Bx)로
const world = new THREE.Group(); world.rotation.y = -Math.PI / 2; scene.add(world);
world.add(terrainG.scene, routeG.scene);
world.updateMatrixWorld(true);

// ---------- 그림 방식 (?look=skill|video|mix, route-looks.js) ----------
const LOOK_KEY = LOOKS[Q.get('look')] ? Q.get('look') : 'painted';
const LK = LOOKS[LOOK_KEY];
const stoneMat = (base, tex) => new THREE.MeshStandardMaterial(tex ? { map: tex, roughness: 1 } : { color: base, roughness: 1 });
const wallTex = LK.tex ? wallTexture(PAL.wall, 1) : null;
const footTex = LK.tex ? wallTexture(PAL.foot, 7) : null;
const footTopTex = LK.tex ? wallTexture(PAL.footTop, 9) : null;
const terrainMats = [stoneMat(PAL.wall, wallTex), stoneMat(PAL.grass, LK.tex && grassTexture()), stoneMat(PAL.snow, LK.tex && snowTexture())];
const extras = new THREE.Group(); scene.add(extras);   // 세상 좌표로 만드는 것(풀 띠, 나무)
terrainG.scene.traverse((o) => {
  if (!o.isMesh) return;
  if (LK.wallTex) {   // 그림 절벽: 벽은 glb에 든 무늬 그림 그대로, 윗면만 풀 무늬
    const nm = (o.material && o.material.name) || '';
    o.castShadow = o.receiveShadow = true; o.userData.paint = 'rock'; o.userData.noLine = true;
    if (nm.startsWith('벽') && o.material.map) {
      const map = o.material.map; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapNearestFilter; map.colorSpace = THREE.SRGBColorSpace;
      o.material = new THREE.MeshStandardMaterial({ map, roughness: 1 });
    } else if (nm === '윗면') {
      if (LK.fringe) extras.add(buildFringe(o, fringeTexture()));
      o.geometry = worldUV(o); o.material = terrainMats;
    } else o.material = new THREE.MeshStandardMaterial({ color: PAL.wallP, roughness: 1 });
    return;
  }
  if (LK.fringe) extras.add(buildFringe(o, fringeTexture()));
  o.geometry = worldUV(o);
  o.material = terrainMats;
  o.castShadow = o.receiveShadow = true;
  o.userData.paint = 'rock';
  if (LK.noLine) o.userData.noLine = true;
});
routeG.scene.traverse((o) => {
  if (!o.isMesh) return;
  o.castShadow = o.receiveShadow = true;
  const nm = (o.material && o.material.name) || '';
  if (nm.includes('투명')) {
    o.material = new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false });
    o.castShadow = false; o.renderOrder = 5; o.userData.glass = true;   // 고양이를 먼저 그리고 그 위에 비치게
  } else if (nm.includes('합판')) o.material = new THREE.MeshStandardMaterial({ color: '#c49a68', roughness: 1 });
  else if (nm.includes('각목')) o.material = new THREE.MeshStandardMaterial({ color: '#8d5f3a', roughness: 1 });
  else if (nm.includes('못')) o.material = new THREE.MeshStandardMaterial({ color: '#6d6f78', roughness: 0.6 });
  else { // 발판 (붙여 둔 발판은 재질 이름이 비어 있음)
    if (LK.wallTex) { o.geometry = worldUV(o, { snowY: 99 }); o.material = [new THREE.MeshStandardMaterial({ color: PAL.foot, roughness: 1 }), new THREE.MeshStandardMaterial({ color: PAL.footTop, roughness: 1 })]; }
    else if (LK.tex) { o.geometry = worldUV(o, { snowY: 99 }); o.material = [stoneMat(PAL.foot, footTex), stoneMat(PAL.footTop, footTopTex)]; }
    else o.material = new THREE.MeshStandardMaterial({ color: PAL.foot, roughness: 1, flatShading: true });
    o.userData.paint = 'rock';
  }
  if (LK.noLine) o.userData.noLine = true;
});

// ---------- 빛 ----------
const key = new THREE.DirectionalLight('#fff1de', LK.key);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
const hemi = new THREE.HemisphereLight(LK.sky, LK.ground, LK.hemi);
scene.add(key, key.target, hemi);

// ---------- 칸 위치 ----------
/** 고양이가 서 있는 자리 (화면 좌표) */
function standOf(id) {
  const n = N[id];
  if (n.stand) return B(n.stand);                     // 해먹: 반구 안
  return B([n.x, n.y, n.z]);
}
const arcOf = (e) => e.arc.map(B);

// ---------- 나무 (단 윗면, 칸·궤적을 가리지 않는 곳에만) ----------
{
  const leafTex = LK.leafTex ? leafTexture() : null;
  const terr = []; terrainG.scene.traverse((o) => o.isMesh && terr.push(o));
  const bb = new THREE.Box3(); terr.forEach((o) => bb.expandByObject(o));
  const ray = new THREE.Raycaster(); let placed = 0;
  const pts = N.map((n) => standOf(n.id));
  for (const e of E) for (const q of arcOf(e)) pts.push(q);
  const trees = [];
  for (let i = 0; i < 600 && placed < 22; i++) {
    const x = lerp(bb.min.x + 0.3, bb.max.x - 0.3, rnd(i, 21)), z = lerp(bb.min.z + 0.3, bb.max.z - 0.2, rnd(i, 22));
    ray.set(V(x, 30, z), V(0, -1, 0));
    const hit = ray.intersectObjects(terr)[0];
    if (!hit || hit.point.y > 11.5 || hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y < 0.9) continue;
    const r = 0.2 + rnd(i, 23) * 0.2, y = hit.point.y, top = y + r * 2.6;
    // 화면에서 칸·궤적 앞을 가리면 안 됨 (정면에서 보므로 x와 높이로 판단)
    if (pts.some((q) => Math.abs(q.x - x) < r + 0.3 && q.y > y - 0.4 && q.y < top + 0.3)) continue;
    // 뒤쪽 벽 바로 앞(단 안쪽 끝)이 아니라도 앞 가장자리에서 너무 튀어나오지 않게: 앞쪽 0.25m 안이 땅이어야 함
    ray.set(V(x, 30, z + 0.25), V(0, -1, 0));
    const h2 = ray.intersectObjects(terr)[0]; if (!h2 || Math.abs(h2.point.y - y) > 0.02) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < (t.r + r) * 1.3)) continue;
    const t = makeTree(r, i, leafTex); t.position.set(x, y, z);
    if (LK.noLine) t.userData.noLine = true;
    extras.add(t); trees.push({ x, z, r }); placed++;
  }
}

// ---------- 풀밭: 사용자가 그린 풀 카드(4색) + 파란 꽃 (기본 그림 방식, ?grass=0 이면 끔) ----------
if (LOOK_KEY === 'painted' && Q.get('grass') !== '0') {
  const U = await loadUserGrass();
  const terr = []; terrainG.scene.traverse((o) => o.isMesh && terr.push(o));
  const bb = new THREE.Box3(); terr.forEach((o) => bb.expandByObject(o));
  const ray = new THREE.Raycaster();
  const ground = (x, z) => { ray.set(V(x, 30, z), V(0, -1, 0)); const h = ray.intersectObjects(terr)[0]; return h && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.9 ? h.point.y : null; };
  const W = bb.max.x - bb.min.x, D = bb.max.z - bb.min.z;
  const field = userGrassField(U, {
    area: W * D, density: 26, seed: 3,
    sample: (i) => {
      const x = lerp(bb.min.x, bb.max.x, rnd(i, 61)), z = lerp(bb.min.z, bb.max.z, rnd(i, 62));
      const y = ground(x, z); if (y == null || y > 11.4) return null;
      const yf = ground(x, z + 0.12); if (yf == null || Math.abs(yf - y) > 0.02) return null;   // 단 앞 가장자리 밖으로 안 튀어나오게
      return { x, y, z };
    },
    // 벽 밑(바로 뒤가 높은 곳)은 어두운 무리
    dark: (x, z) => { const y = ground(x, z), yb = ground(x, z - 0.35); return y != null && (yb == null || yb > y + 0.2) ? 1 : 0; },
  });
  if (LK.noLine) field.userData.noLine = true;
  extras.add(field);
}

// ---------- 고양이 4마리 ----------
const fabrics = createFabrics();
// 고양이: 기본은 사용자 고양이(cat1204, 임시로 뼈대만 넣음 tools/doll/rig_user_cat.py), ?cat=doll 이면 예전 펠트 인형
const USER_CAT = Q.get('cat') !== 'doll';
const rig = await loadDollRig(undefined, USER_CAT ? (window.CAT_USER || './figure/cat-user.glb') : null, { all: USER_CAT });
const KINDS = ['cheese', 'mack', 'berry', 'tux'];
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const cats = {};
KINDS.forEach((k, i) => {
  const c = makeFeltDoll(fabrics, rig, k);
  c.object.userData.spriteId = 9001 + i;
  scene.add(c.object);
  const pin = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: COLOR[k] }));
  pin.userData.spriteId = 9101 + i; scene.add(pin);
  cats[k] = { ...c, pin, kind: k };
});
// 고양이 키 0.4m. 효과 크기도 같은 비율로
const CAT_H = 0.4;   // 2026-12-05 사용자 결정: 고양이 0.4m, 칸 확대 화면 높이 1.3m
let S, F;
{
  const c = cats.cheese; c.object.scale.setScalar(1); c.object.position.set(0, 0, 0); c.object.updateMatrixWorld(true);
  c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true);
  const h = new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y;
  S = CAT_H / h; F = CAT_H / (0.78 * h) * 0.78 / 0.78;   // F: 예전 말판(고양이 약 0.9m) 대비 크기
  F = CAT_H / 0.9;
}

// ---------- 팔 다루기 (매달리기) ----------
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qp = new THREE.Quaternion();
const va = V(0, 0, 0), vb = V(0, 0, 0), vc = V(0, 0, 0);
const wpos = (o, v = V(0, 0, 0)) => v.setFromMatrixPosition(o.matrixWorld);
function aim(bone, child, dir, k = 1) {
  bone.updateWorldMatrix(true, true);
  const now = wpos(child, vb).sub(wpos(bone, va)).normalize();
  qa.setFromUnitVectors(now, vc.copy(dir).normalize());
  if (k < 1) qa.slerp(qb.identity(), 1 - k);
  bone.getWorldQuaternion(qb); bone.parent.getWorldQuaternion(qp);
  bone.quaternion.copy(qp.invert().multiply(qa).multiply(qb));
}
const sideOf = (cat, s) => V(s === 'l' ? 1 : -1, 0, 0).applyQuaternion(cat.object.quaternion);
const fwdOf = (cat) => V(0, 0, 1).applyQuaternion(cat.object.quaternion);
function reachUp(cat, k = 1, sway = 0) {
  const f = fwdOf(cat);
  for (const s of ['l', 'r']) {
    const up = V(0, 1, 0).addScaledVector(f, -0.25 + sway * 0.12).addScaledVector(sideOf(cat, s), 0.8);
    aim(cat.B[`upperarm_${s}`], cat.B[`lowerarm_${s}`], up, k);
    aim(cat.B[`lowerarm_${s}`], cat.B[`hand_${s}`], up, k);
  }
}
const handsMid = (cat) => { cat.object.updateMatrixWorld(true); return wpos(cat.B.hand_l).add(wpos(cat.B.hand_r)).multiplyScalar(0.5); };
// ============================================================
// 게임 진행 (규칙은 game/board-rules.js, 여기서는 그 결과를 연출로 바꿈)
// 연출은 route-board.js와 같은 "시각 → 모습" 방식: 일이 생기면 지금 시각부터 동작 조각을 이어 붙인다
// ============================================================
const OFF = { cheese: -0.05, mack: 0.05, berry: -0.02, tux: 0.03 };
const isRest = (id) => N[id].kind !== 'step';
const idlePos = (id, k) => standOf(id).add(V(OFF[k] * (isRest(id) && !N[id].stand ? 3 : 1), 0, 0));
const camKeys = [];
const catSegs = Object.fromEntries(KINDS.map((k) => [k, []]));
const EV = [];
const toasts = [];
let T = 0;
const TILT = 0.21;
const CLOSE_H = 1.3;
const camY = (p, up) => p.y + up - p.z * TILT / Math.sqrt(1 + TILT * TILT);
const closeP = (p) => ({ x: p.x, y: camY(p, 0.22), h: CLOSE_H });
// 지도: 지형 전체가 화면에 들어오게 (휴대폰 세로 화면도)
const terrM = []; terrainG.scene.traverse((o) => o.isMesh && terrM.push(o));
const TBB = new THREE.Box3(); terrM.forEach((o) => TBB.expandByObject(o));
function mapView() {
  const asp = VIEW.clientWidth / Math.max(1, VIEW.clientHeight);
  const w = TBB.max.x - TBB.min.x + 0.6, hgt = TBB.max.y - TBB.min.y + 1.2;
  return { x: (TBB.max.x + TBB.min.x) / 2, y: (TBB.max.y + TBB.min.y) / 2 + 0.3, h: Math.max(hgt, w / asp) };
}
let clock = 0;
const now = () => clock;
const at0 = () => { T = Math.max(T, now()); return T; };
const camTo = (dur, v, stepped = false) => { at0(); camKeys.push({ t: T + dur, d: dur, ...v, stepped }); };
const catPos = {};   // 고양이가 지금 서 있는 곳(추락 후 들판 자리 등)
/** 시각 T까지 기다림 */
const waiters = [];
const until = (t) => new Promise((res) => waiters.push({ t, res }));
const wait = (s) => until(Math.max(T, now()) + s);
function toast(text, who, dur = 0.9, big = false, pos = null) { at0(); toasts.push({ t0: T + 0.05, t1: T + dur, text, who, big, pos }); }

/** 한 번 깡총 (저장된 궤적 그대로) */
function hop(k, from, e) {
  at0();
  const to = e.to, path = [];
  const a = catPos[k] ? catPos[k].clone() : idlePos(from, k), arc = arcOf(e), b = idlePos(to, k);
  const join = (p, q, lift = 0.05) => { for (let i = 1; i <= 5; i++) { const t = i / 5; path.push(p.clone().lerp(q, t).add(V(0, lift * Math.sin(Math.PI * t), 0))); } };
  path.push(a.clone());
  if (a.distanceTo(arc[0]) > 0.06) join(a, arc[0], Math.min(0.3, 0.05 + a.distanceTo(arc[0]) * 0.15));
  for (const p of arc.slice(1)) path.push(p);
  if (arc.at(-1).distanceTo(b) > 0.06) join(arc.at(-1), b, 0.04);
  let len = 0; for (let i = 1; i < path.length; i++) len += path[i].distanceTo(path[i - 1]);
  const dur = 0.62 + Math.min(0.6, len * 0.35);
  catSegs[k].push({ t0: T, t1: T + dur, kind: 'hop', path, from, to });
  EV.push({ t: T + 0.14, kind: 'stretch', who: k, amp: 0.14 }, { t: T + 0.14, kind: 'puff', pos: a, n: 3, size: 0.6 });
  EV.push({ t: T + dur - 0.15, kind: 'land', who: k, amp: 0.16 }, { t: T + dur - 0.15, kind: 'puff', pos: b, n: 4, size: 0.7 });
  T += dur;
  catPos[k] = null;
  catSegs[k].push({ t0: T, t1: Infinity, kind: 'idle', node: to });
}
/** 아래 땅 찾기 */
function groundBelow(p, ahead = 0.15) {
  const r = new THREE.Raycaster(V(p.x, p.y - 0.05, p.z + ahead), V(0, -1, 0));
  const h = r.intersectObjects(terrM)[0];
  return h ? V(p.x, h.point.y, p.z + ahead) : null;
}
/** 떨어져 누웠다 일어나서 단의 제자리로 깡총 */
function fallDown(k, fromPos, restId) {
  at0();
  const land = groundBelow(V(fromPos.x, fromPos.y - 0.3, fromPos.z)) || idlePos(restId, k);
  const dur = 0.45 + Math.max(0, fromPos.y - land.y) * 0.16;
  catSegs[k].push({ t0: T, t1: T + dur, kind: 'fall', fromPos, toPos: land, to: restId });
  const c0 = closeP(fromPos), c1 = closeP(land);
  camKeys.push({ t: T + dur * 0.5, d: dur * 0.5, x: (c0.x + c1.x) / 2, y: (c0.y + c1.y) / 2, h: Math.max(CLOSE_H, Math.abs(c0.y - c1.y) + 1.0) });
  camKeys.push({ t: T + dur, d: dur * 0.5, ...c1 });
  T += dur;
  EV.push({ t: T, kind: 'land', who: k, amp: 0.24 }, { t: T, kind: 'puff', pos: land, n: 12, size: 1.2 }, { t: T, kind: 'shake', amp: 0.5 });
  catSegs[k].push({ t0: T, t1: T + 1.0, kind: 'lie', node: restId, pos: land });
  toast('들판으로 추락!', k, 2.2, true, land);
  T += 1.0;
  catSegs[k].push({ t0: T, t1: T + 1.53, kind: 'getup', node: restId, pos: land });
  T += 1.53;
  // 단의 서는 자리로 돌아감
  const b = idlePos(restId, k);
  if (land.distanceTo(b) > 0.08) {
    const path = []; for (let i = 0; i <= 12; i++) { const q = i / 12; path.push(land.clone().lerp(b, q).add(V(0, (0.12 + land.distanceTo(b) * 0.05) * Math.sin(Math.PI * q), 0))); }
    const d2 = 0.6 + Math.min(0.8, land.distanceTo(b) * 0.25);
    catSegs[k].push({ t0: T, t1: T + d2, kind: 'hop', path, from: restId, to: restId });
    camTo(d2, closeP(b));
    T += d2;
  }
  catSegs[k].push({ t0: T, t1: Infinity, kind: 'idle', node: restId });
}

// ---------- 깜짝 물건: 오이 ----------
const CUKES = [];
function cucumber(p, t, kickAt, kickDur) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.11, 4, 8), new THREE.MeshStandardMaterial({ color: '#4f8a3a', roughness: 0.8 }));
  body.rotation.z = Math.PI / 2; g.add(body);
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 4), new THREE.MeshStandardMaterial({ color: '#83b85a' })); b.position.set(-0.05 + i * 0.025, 0.018, 0.012 * (i % 2 ? 1 : -1)); g.add(b); }
  g.visible = false; scene.add(g); sprite.prepare(g);
  CUKES.push({ g, at: p.clone().add(V(0.09, 0.025, 0.04)), t0: t, k0: kickAt, kd: kickDur });
}
function updateCukes(t) {
  for (const c of CUKES) {
    c.g.visible = t >= c.t0 && t < c.k0 + c.kd;
    if (!c.g.visible) continue;
    const q = clamp01((t - c.k0) / c.kd);
    c.g.position.copy(c.at).add(V(0.5 * q, 0.25 * Math.sin(Math.PI * q) - 1.2 * q * q, 0.2 * q));
    c.g.rotation.set(0, 0, q * 9);
    sprite.snap(c.g);
  }
}

// ---------- 안개: 아직 아무도 안 지나간 발판을 구름이 덮음 ----------
const fogMat = [new THREE.MeshStandardMaterial({ color: '#f4f6fa', roughness: 1, flatShading: true }), new THREE.MeshStandardMaterial({ color: '#dfe4ee', roughness: 1, flatShading: true })];
const fogGeo = new THREE.IcosahedronGeometry(1, 0);
const FOG = {};
for (const n of N) {
  if (n.kind !== 'step') continue;
  const g = new THREE.Group(), c = standOf(n.id);
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(fogGeo, fogMat[i % 2]);
    const r = 0.08 + rnd(n.id, i) * 0.06;
    m.scale.setScalar(r);
    m.position.set((rnd(n.id, i + 10) - 0.5) * 0.36, 0.02 + rnd(n.id, i + 20) * 0.16, 0.1 + rnd(n.id, i + 30) * 0.06);
    g.add(m);
  }
  g.position.copy(c); scene.add(g);
  FOG[n.id] = { g, gone: Infinity };
}
function clearFog(id, t) {
  const f = FOG[id]; if (!f || f.gone < Infinity) return;
  f.gone = t; EV.push({ t, kind: 'puff', pos: standOf(id).add(V(0, 0.08, 0.08)), n: 8, size: 1.0 });
}
function updateFog(t) {
  for (const id in FOG) {
    const f = FOG[id], q = clamp01((t - f.gone) / 0.35);
    f.g.visible = q < 1;
    if (q > 0) f.g.scale.setScalar(1 + q * 0.6);
  }
}

// ---------- 규칙과 연결 ----------
const NPLAY = Math.min(4, Math.max(2, Number(Q.get('n')) || 4));
const PLAY = KINDS.slice(0, NPLAY);
for (const k of KINDS) if (!PLAY.includes(k)) { cats[k].object.visible = false; cats[k].pin.visible = false; }
const G = createGame(R, PLAY, { seed: Number(Q.get('seed')) || (Date.now() & 0xffffff) });
const START = N.find((n) => n.kind === 'start').id;
for (const k of KINDS) catSegs[k].push({ t0: 0, t1: Infinity, kind: 'idle', node: START });
for (const id of G.S.seen) clearFog(id, -10);
camKeys.push({ t: 0, ...mapView() });
// ============================================================
// 시각 → 모습
// ============================================================
function camAtTime(t) {
  let a = camKeys[0];
  for (let i = 1; i < camKeys.length; i++) {
    const b = camKeys[i];
    if (t < b.t) {
      const d = Math.max(0.01, b.d || 0.6);
      let k = clamp01((t - (b.t - d)) / d);
      k = b.stepped ? Math.round(smooth(k) * 7) / 7 : smooth(k);
      return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), h: Math.exp(lerp(Math.log(a.h), Math.log(b.h), k)) };
    }
    a = b;
  }
  return a;
}
const segAt = (k, t) => { const L = catSegs[k]; for (let i = L.length - 1; i >= 0; i--) if (t >= L[i].t0) return L[i]; return L[0]; };
let HAND_OFF = null;
/** 매달리는 손 자리: 발판 앞 모서리 */
const hangGrip = (to) => { const n = N[to]; return B([n.xo - 0.01, n.y, n.z - 0.01]); };
function pathAt(path, q) {
  const f = clamp01(q) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f));
  return path[i].clone().lerp(path[i + 1], f - i);
}
function squashOf(who, t) {
  let v = 0;
  for (const e of EV) {
    if (e.who !== who || !['land', 'stretch', 'grab'].includes(e.kind)) continue;
    const d = t - e.t; if (d < 0 || d > 1) continue;
    v += (e.kind === 'land' ? 1 : -1) * e.amp * Math.exp(-7 * d) * Math.cos(d * 22);
  }
  return v;
}
function trauma(t) { let tr = 0; for (const e of EV) if (e.kind === 'shake') { const d = t - e.t; if (d >= 0) tr += Math.max(0, e.amp - 1.6 * d); } return Math.min(1, tr); }

function poseCat(k, t) {
  const cat = cats[k], s = segAt(k, t), u = t - s.t0;
  let pos, yaw = 0, mix, hang = 0, sway = 0, tilt = 0, flail = 0, dizzy = 0;
  if (s.kind === 'idle') { pos = s.pos ? s.pos.clone() : idlePos(s.node, k); mix = [['Idle_Loop', t + KINDS.indexOf(k) * 0.7, 1]]; }
  else if (s.kind === 'hop') {
    const D = s.t1 - s.t0, crouch = 0.14, land = 0.16, air = D - crouch - land;
    const dx = s.path.at(-1).x - s.path[0].x;
    yaw = Math.sign(dx) * 0.75 * Math.sin(Math.PI * clamp01(u / D));
    if (u < crouch) { pos = s.path[0]; mix = [['Idle_Loop', t, clamp01(1 - u / 0.08)], ['Jump_Start', 0.3 + u * 1.6, clamp01(u / 0.08)]]; }
    else if (u < crouch + air) { const q = (u - crouch) / air; pos = pathAt(s.path, q); mix = [['Jump_Loop', q * 0.5, 1]]; }
    else { pos = s.path.at(-1); const w = u - crouch - air; mix = [['Jump_Land', 0.05 + w * 1.4, 1 - clamp01((w - 0.08) / 0.08)], ['Idle_Loop', t, clamp01((w - 0.08) / 0.08)]]; }
  } else if (s.kind === 'leap') {
    const a = idlePos(s.from, k), b = (s.grip || hangGrip(s.to)).clone().sub(HAND_OFF), q = clamp01(u / (s.t1 - s.t0));
    pos = a.clone().lerp(b, q); pos.y += 0.15 * Math.sin(Math.PI * q);
    yaw = Math.sign(b.x - a.x) * 0.5 * Math.sin(Math.PI * q);
    mix = [['Jump_Loop', q * 0.5, 1]]; hang = smooth(q * 1.3);
  } else if (s.kind === 'hang') {
    const g = (s.grip || hangGrip(s.to)).clone();
    sway = 0.3 * Math.exp(-2.2 * u) * Math.sin(u * 7.5) + 0.04 * Math.sin(u * 3.1);
    pos = g.clone().sub(HAND_OFF);
    mix = [['Swim_Idle_Loop', u * (1.1 + u * 0.4), 1]];
    hang = 1; tilt = sway;
    if (u > (s.t1 - s.t0) - 0.25) pos.y -= (u - (s.t1 - s.t0) + 0.25) * 0.12;
  } else if (s.kind === 'boo') {
    // 깜짝 칸: 1박자 굳었다가(털 쭈뼛) 제자리에서 수직으로 펄쩍 솟아 꼭대기에서 허우적 (떨어지는 건 다음 'fall')
    const D = s.t1 - s.t0, freeze = 0.28, q = clamp01((u - freeze) / (D - freeze));
    pos = idlePos(s.node, k).add(V(0, u < freeze ? 0 : 0.62 * Math.sin(Math.PI * 0.5 * q), 0));
    mix = u < freeze ? [['Idle_Loop', 0.4, 1]] : [['Jump_Loop', q * 0.5, 1]];
    flail = u < freeze ? 0 : 1; tilt = u < freeze ? 0 : 0.15 * Math.sin(u * 30);
  } else if (s.kind === 'fall') {
    const q = clamp01(u / (s.t1 - s.t0));
    const a = s.fromPos ? s.fromPos.clone() : hangGrip(s.from).sub(HAND_OFF), b = s.toPos ? s.toPos.clone() : idlePos(s.to, k);
    pos = V(lerp(a.x, b.x, q), lerp(a.y, b.y, q * q), lerp(a.z, b.z, q) + 0.1 * Math.sin(Math.PI * q));
    mix = [['Hit_Knockback', lerp(0.05, 0.3, q), 1]];
    flail = 1 - q; tilt = -Math.sin(Math.PI * q) * 0.6;
  } else if (s.kind === 'lie') {
    const q = clamp01(u / 0.4);
    pos = (s.pos ? s.pos.clone() : idlePos(s.node, k)).add(V(0, 0.03 * Math.abs(Math.sin(Math.PI * clamp01(q * 1.25))) * (1 - q), 0));
    mix = [['Hit_Knockback', lerp(0.3, 0.82, easeOut(q * 1.6)), 1]]; dizzy = 1;
  } else if (s.kind === 'getup') {
    pos = s.pos ? s.pos.clone() : idlePos(s.node, k);
    mix = [['Hit_Knockback', 0.82, clamp01(1 - u / 0.2)], ['LayToIdle', u, clamp01(u / 0.2)]]; dizzy = 1 - u / 1.53;
  }
  const o = cat.object;
  const qY = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), qT = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), tilt);
  o.quaternion.copy(qT).multiply(qY);
  o.position.copy(pos);
  const q = squashOf(k, t);
  o.scale.set(S * (1 + q * 0.5), S * (1 - q), S * (1 + q * 0.5));
  cat.poseMix(mix.map(([nm, tt, w]) => [nm, Math.floor(tt * 12) / 12, w]));
  if (hang) {
    reachUp(cat, hang, sway);
    if (s.kind === 'hang' || (s.kind === 'leap' && hang > 0.95)) { const mid = handsMid(cat); o.position.add((s.grip || hangGrip(s.to)).clone().sub(mid)); }
  }
  if (flail) for (const [i, side] of ['l', 'r'].entries()) {
    const w = Math.sin(t * 22 + i * 2.1);
    aim(cat.B[`upperarm_${side}`], cat.B[`lowerarm_${side}`], V(0, 0.8 + 0.4 * w, 0).add(sideOf(cat, side)), flail * 0.85);
  }
  cat.setHeadSquash(q);
  cat.swish(t, hang ? 1.6 : 1);
  return { dizzy, pos };
}

// ---------- 솜먼지, 별 ----------
const puffMat = ['#e9e3d6', '#cfc6b4', '#ffffff'].map((c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 1 }));
const puffGeo = new THREE.IcosahedronGeometry(0.05 * F, 0);
const PUFFS = Array.from({ length: 60 }, (_, i) => { const m = new THREE.Mesh(puffGeo, puffMat[i % 3]); m.visible = false; scene.add(m); return m; });
const starShape = new THREE.Shape();
for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.035 : 0.085) * F, a = (i / 10) * Math.PI * 2 + Math.PI / 2; if (i) starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.02 * F, bevelEnabled: false }); starGeo.center();
const STARS = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: '#FFD23F' })); m.visible = false; scene.add(m); return m; });
function drawBursts(t, dizzyPos, dizzy) {
  let pi = 0;
  for (const m of PUFFS) m.visible = false;
  EV.forEach((e, ei) => {
    if (e.kind !== 'puff') return;
    const d = t - e.t; if (d < 0 || d > 0.6) return;
    for (let i = 0; i < e.n && pi < PUFFS.length; i++) {
      const m = PUFFS[pi++], k = easeOut(d / 0.6), dir = Math.cos(rnd(i, ei) * Math.PI);
      m.position.set(e.pos.x + dir * 0.4 * F * k, e.pos.y + 0.03 * F + (0.08 + rnd(i, ei + 5) * 0.15) * F * k, e.pos.z + 0.15 * F);
      const sz = e.size * (0.7 + rnd(i, ei + 2) * 0.7) * Math.min(1, d / 0.08) * (1 - smooth((d - 0.25) / 0.35));
      m.scale.setScalar(Math.max(0.001, sz)); m.visible = sz > 0.02;
    }
  });
  STARS.forEach((m, i) => {
    m.visible = dizzy > 0.02;
    if (!m.visible) return;
    const a = t * 5 + (i / 3) * Math.PI * 2;
    m.position.set(dizzyPos.x + Math.cos(a) * 0.28 * F, dizzyPos.y + 1.15 * F, dizzyPos.z + Math.sin(a) * 0.28 * F);
    m.scale.setScalar(smooth(dizzy * 3)); m.rotation.set(0, a, t * 4);
  });
}
// ============================================================
// 화면 글자와 컨트롤러(아래 칸) — 혼자 시험: 차례인 고양이의 휴대폰 화면이 아래에 나옴
// ============================================================
const $ = (id) => document.getElementById(id);
const pad = $('pad');
const hud = $('hud');
let banner = null;     // {text, sub, t0, t1}
let diceShow = null;   // {value, t0, settle}
let labels = [];       // 화면 위 칸 표시 [{node, text, cls}]
function showBanner(text, sub, dur = 1.8) { at0(); banner = { text, sub, t0: T, t1: T + dur }; }
function hudHTML() {
  const S = G.S, br = G.boardRank();
  const turnK = ['roll', 'choose', 'move', 'fork', 'turnEnd'].includes(S.phase) ? S.order[S.turn] : null;
  return `<div class="rd">${S.round} / ${S.rounds} 라운드 · 루트 ${VER}</div>` + PLAY.map((k) => {
    const p = G.P(k), on = k === turnK;
    const pips = p.rank ? Array.from({ length: STAM[p.rank - 1] }, (_, i) => `<s class="${i < p.stam ? '' : 'e'}"></s>`).join('') : '';
    return `<div class="row ${on ? 'on' : ''}"><i style="background:${COLOR[k]}"></i><b>${NAMES[k]}</b><em>${br.indexOf(k) + 1}위 · ${N[p.pos].z.toFixed(1)}m</em><span class="pips">${pips}</span></div>`;
  }).join('');
}
const drawHud = () => { hud.innerHTML = hudHTML(); };
function setPad(html) { pad.innerHTML = html; }
const btn = (label, act, cls = '') => `<button class="${cls}" data-act="${act}">${label}</button>`;
let padResolve = null;
pad.addEventListener('click', (e) => { const b = e.target.closest('button[data-act]'); if (b && padResolve) { const r = padResolve; padResolve = null; r(b.dataset.act); } });
const ask = (html) => { setPad(html); return new Promise((res) => { padResolve = res; }); };
const catTag = (k) => `<i class="dot" style="background:${COLOR[k]}"></i>${NAMES[k]}`;

// 흔들어서 주사위 (센서가 되는 기기에서만, 안 되면 버튼만)
let shakeHook = null, motionOK = false;
addEventListener('devicemotion', (ev) => {
  const a = ev.accelerationIncludingGravity || ev.acceleration; if (!a) return;
  motionOK = true;
  const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
  if (shakeHook && Math.abs(mag - 9.8) > 9) { const h = shakeHook; shakeHook = null; h(); }
});
async function askMotion() {
  try { if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) await DeviceMotionEvent.requestPermission(); } catch (e) { /* 안 되면 버튼만 */ }
}

// ---------- 라운드 시작: 미니게임 등수 (임시) ----------
async function rankPhase() {
  camTo(1.0, mapView(), true);
  showBanner(`${G.S.round}라운드`, '미니게임 대신 등수를 정해요 (임시)', 1.6);
  drawHud();
  const picked = [];
  for (;;) {
    const left = PLAY.filter((k) => !picked.includes(k));
    if (!left.length) break;
    const html = `<h3>미니게임 등수 정하기 <small>(임시)</small></h3>
      <p>${picked.length + 1}등 고양이를 누르세요. 1등부터 체력 ${STAM.slice(0, NPLAY).join('/')}</p>
      <div class="list">${picked.map((k, i) => `<span class="chip">${i + 1}등 ${catTag(k)} · 체력 ${STAM[i]}</span>`).join('')}</div>
      <div class="grid">${left.map((k) => btn(catTag(k), 'pick:' + k, 'cat')).join('')}</div>
      <div class="grid">${btn('무작위로 정하기', 'random', 'sub')}${picked.length ? btn('다시', 'reset', 'sub') : ''}</div>`;
    const a = await ask(html);
    if (a === 'random') { const rest = left.slice().sort(() => G.rng() - 0.5); picked.push(...rest); }
    else if (a === 'reset') picked.length = 0;
    else picked.push(a.slice(5));
  }
  G.setRanks(picked);
  drawHud();
}

// ---------- 한 고양이의 차례 ----------
async function turnPhase() {
  const p = G.cur(), k = p.kind;
  showBanner(`${NAMES[k]} 차례`, `미니게임 ${p.rank}등 · 체력 ${p.stam}`, 1.5);
  camTo(1.0, closeP(idlePos(p.pos, k)), true);
  drawHud();
  await wait(0.2);
  // 주사위
  const rollP = ask(`<h3>${catTag(k)} 차례 · 체력 ${p.stam}</h3>
    <p>${motionOK ? '휴대폰을 흔들거나 ' : ''}버튼을 눌러 주사위를 굴려요</p>
    <div class="grid">${btn('🎲 주사위 굴리기', 'roll', 'big')}</div>`);
  shakeHook = () => { if (padResolve) { const r = padResolve; padResolve = null; r('roll'); } };
  await rollP; shakeHook = null;
  const d = G.roll();
  at0(); diceShow = { value: d, t0: T, settle: T + 0.9 };
  setPad(`<h3>주사위 굴리는 중…</h3>`);
  await wait(1.3);
  // 몇 칸 갈지
  const pv = G.preview(d);
  const steps = pv.filter((c) => !c.fork);
  frame([idlePos(p.pos, k), ...steps.map((c) => standOf(c.to))]);
  labels = steps.map((c, i) => ({ node: c.to, text: c.cost == null ? '?' : String(c.cost), cls: c.cost == null ? 'fog' : '' , n: i + 1 }));
  let sum = 0;
  const cells = [];
  for (let i = 0; i < d; i++) {
    const c = steps[i];
    if (c && c.cost != null) sum += c.cost;
    const known = c && steps.slice(0, i + 1).every((x) => x.cost != null);
    const fork = !c && pv.some((x) => x.fork);
    cells.push(btn(`<b>${i + 1}칸</b><small>${c ? (c.cost == null ? '안개 ?' : `높이 ${c.cost}`) : fork ? '갈림길 너머' : (c === undefined && pv.at(-1)?.top ? '꼭대기' : '')}</small>${known ? `<small class="${sum > p.stam ? 'warn' : 'ok'}">합 ${sum}${sum > p.stam ? ' 추락!' : ''}</small>` : ''}`, 'go:' + (i + 1), 'step'));
  }
  const a = await ask(`<h3>주사위 ${d} · 몇 칸 갈까요? <small>체력 ${p.stam}</small></h3>
    <p>지나간 칸만 높이가 보여요. 안개 칸은 짐작해서!</p>
    <div class="grid steps">${cells.join('')}</div>`);
  labels = [];
  const go = Number(a.slice(3));
  G.choose(go);
  let left = go;
  setPad(`<h3>${catTag(k)} 이동 중… <small>남은 칸 ${left}</small></h3>`);
  diceShow = null;
  camTo(0.5, closeP(idlePos(p.pos, k)));
  // 칸마다
  while (G.S.phase === 'move' || G.S.phase === 'fork') {
    if (G.S.phase === 'fork') { await forkPhase(k); continue; }
    const r = G.next();
    if (r.type === 'fork') continue;
    if (r.type === 'stop' || r.type === 'top') break;
    if (r.type === 'hop') {
      const from = r.from;
      at0(); const tReveal = T + 0.5;
      toast(`-${r.cost}`, k, 1.0);
      hop(k, from, r.edge); clearFog(r.to, tReveal);
      camTo(0.5, closeP(idlePos(r.to, k)));
      left--; await until(T - 0.2);
      setPad(`<h3>${catTag(k)} 이동 중… <small>남은 칸 ${left} · 체력 ${r.stam}</small></h3>`); drawHud();
      if (r.win) { await wait(0.4); break; }
    } else if (r.type === 'boo') {
      toast(`-${r.cost}`, k, 1.0);
      hop(k, r.from, r.edge); clearFog(r.at, T - 0.3);
      camTo(0.5, closeP(idlePos(r.at, k)));
      // 오이를 보고 굳음 → 펄쩍 → 추락
      catSegs[k].pop();
      cucumber(standOf(r.at), T - 0.15, 0, 0);
      T += 0.15;
      { const c = closeP(idlePos(r.at, k)); camTo(0.5, { ...c, y: c.y + 0.25 }); }
      catSegs[k].push({ t0: T, t1: T + 0.75, kind: 'boo', node: r.at });
      toast('오이다!!', k, 1.4, true);
      EV.push({ t: T + 0.28, kind: 'stretch', who: k, amp: 0.3 }, { t: T + 0.28, kind: 'shake', amp: 0.25 });
      T += 0.75;
      const top = idlePos(r.at, k).add(V(0, 0.62, 0));
      const c = CUKES.at(-1); c.k0 = T; c.kd = 0.9;
      fallDown(k, top, r.to);
      setPad(`<h3>${catTag(k)} 깜짝 칸! 오이에 놀라 들판으로…</h3>`);
      await until(T); drawHud();
    } else if (r.type === 'fall') {
      // 체력이 모자람: 뛰어올라 매달렸다가 미끄러져 추락
      clearFog(r.edge.to, now() + 0.4);
      at0();
      const n2 = N[r.edge.to];
      const grip = n2.kind === 'step' ? hangGrip(r.edge.to) : (() => { const arc = arcOf(r.edge); return arc[Math.floor(arc.length * 0.75)].clone().add(V(0, -0.03, 0.06)); })();
      catSegs[k].push({ t0: T, t1: T + 0.5, kind: 'leap', from: r.from, to: r.edge.to, grip });
      camTo(0.5, closeP(grip));
      toast(`높이 ${r.cost} > 체력 ${r.stam}`, k, 1.6, true);
      T += 0.5;
      catSegs[k].push({ t0: T, t1: T + 1.3, kind: 'hang', to: r.edge.to, grip });
      EV.push({ t: T, kind: 'grab', who: k, amp: 0.12 });
      T += 1.3;
      fallDown(k, grip.clone().sub(HAND_OFF), r.to);
      setPad(`<h3>${catTag(k)} 체력이 모자라 추락…</h3>`);
      await until(T); drawHud();
    }
  }
  await until(T);
  drawHud();
}
/** 여러 자리가 한 화면에 들어오게 카메라 맞추기 */
function frame(pts, dur = 0.6) {
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), zs = pts.map((p) => p.z);
  const asp = VIEW.clientWidth / Math.max(1, VIEW.clientHeight);
  camTo(dur, { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: camY(V(0, (Math.max(...ys) + Math.min(...ys)) / 2, (Math.max(...zs) + Math.min(...zs)) / 2), 0.25), h: Math.max(CLOSE_H, Math.max(...ys) - Math.min(...ys) + 1.2, (Math.max(...xs) - Math.min(...xs) + 1.0) / asp) });
}
async function forkPhase(k) {
  const opts = G.forkOptions();
  const names = opts.length === 3 ? ['왼쪽', '가운데', '오른쪽'] : ['왼쪽', '오른쪽'];
  labels = opts.map((o, i) => ({ node: o.to, text: names[i], cls: 'fork' }));
  // 갈림길 전체가 보이게
  frame([idlePos(G.cur().pos, k), ...opts.map((o) => standOf(o.to))]);
  const end = performance.now() + 5000;
  const html = (s) => `<h3>갈림길! <small>${s}초 안에 고르세요</small></h3>
    <p>갈래마다 첫 칸 높이만 보여요</p>
    <div class="grid">${opts.map((o, i) => btn(`<b>${names[i]}</b><small>높이 ${o.peek.join(' → ')}${o.peek.length < 2 ? '' : ' …'}</small>`, 'fork:' + i, 'step')).join('')}</div>`;
  const p = ask(html(5));
  const tick = setInterval(() => { const s = Math.max(0, Math.ceil((end - performance.now()) / 1000)); const h = pad.querySelector('h3 small'); if (h) h.textContent = `${s}초 안에 고르세요`; if (s <= 0 && padResolve) { const r = padResolve; padResolve = null; r('fork:' + Math.floor(G.rng() * opts.length)); } }, 200);
  const a = await p; clearInterval(tick);
  const i = Number(a.slice(5));
  labels = [{ node: opts[i].to, text: names[i] + '!', cls: 'fork pick' }];
  setPad(`<h3>${names[i]} 길로!</h3>`);
  await wait(0.7);
  labels = [];
  G.pickFork(opts[i].i);
}
async function overPhase() {
  const w = G.S.winner;
  camTo(1.2, G.S.endReason === 'top' ? closeP(idlePos(G.P(w).pos, w)) : mapView(), true);
  showBanner(`${NAMES[w]} 승리!`, G.S.endReason === 'top' ? '꼭대기에 먼저 도착' : '10라운드 동안 가장 높이 오름', 999);
  drawHud();
  await ask(`<h3>${catTag(w)} 승리!</h3>
    <p>${G.S.endReason === 'top' ? `${G.S.round}라운드에 꼭대기 도착` : '10라운드가 끝나 가장 높은 고양이가 이겼어요'}</p>
    <div class="list">${G.boardRank().map((k, i) => `<span class="chip">${i + 1}위 ${catTag(k)} ${N[G.P(k).pos].z.toFixed(1)}m · 추락 ${G.P(k).falls}번</span>`).join('')}</div>
    <div class="grid">${btn('새 게임', 'again', 'big')}</div>`);
  location.reload();
}
async function setupPhase() {
  const vs = ['A', 'B', 'C'].map((v) => btn(`루트 ${v}`, 'v:' + v, v === VER ? 'on' : '')).join('');
  const ns = [2, 3, 4].map((n) => btn(`${n}마리`, 'n:' + n, n === NPLAY ? 'on' : '')).join('');
  for (;;) {
    const a = await ask(`<h3>냥봉산 말판 · 혼자 시험</h3>
      <p>고양이 ${NPLAY}마리를 번갈아 조작해요. 아래가 차례인 고양이의 휴대폰 화면이에요.</p>
      <div class="grid">${ns}</div><div class="grid">${vs}</div>
      <div class="grid">${btn('시작', 'start', 'big')}</div>
      <p class="note">아직 없는 것: 상자·아이템, 같은 칸 대결, 왕관 조각, 추락 예측</p>`);
    if (a === 'start') break;
    const u = new URL(location.href);
    if (a.startsWith('v:')) u.searchParams.set('v', a.slice(2));
    if (a.startsWith('n:')) u.searchParams.set('n', a.slice(2));
    location.href = u.toString(); return new Promise(() => {});
  }
  await askMotion();
}
async function main() {
  drawHud();
  await setupPhase();
  for (;;) {
    if (G.S.phase === 'rank') await rankPhase();
    else if (G.S.phase === 'roll') await turnPhase();
    else if (G.S.phase === 'turnEnd') { G.nextTurn(); await wait(0.5); }
    else if (G.S.phase === 'over') { await overPhase(); return; }
    else throw new Error('모르는 단계 ' + G.S.phase);
  }
}

function drawOverlay(t) {
  const bn = $('banner');
  const b = banner && t >= banner.t0 && t < banner.t1 ? banner : null;
  bn.style.opacity = b ? String(Math.min(1, (t - b.t0) / 0.2, (b.t1 - t) / 0.2)) : '0';
  if (b) { bn.querySelector('h2').textContent = b.text; bn.querySelector('p').textContent = b.sub; }
  const die = $('dice');
  if (diceShow && t >= diceShow.t0) {
    die.style.opacity = '1';
    const rolling = t < diceShow.settle;
    die.textContent = rolling ? String(1 + Math.floor(rnd(Math.floor(t * 14), 5) * 6)) : String(diceShow.value);
    const pop = rolling ? 1 : 1 + 0.35 * Math.exp(-8 * (t - diceShow.settle)) * Math.cos((t - diceShow.settle) * 20);
    die.style.transform = `scale(${pop}) rotate(${rolling ? (rnd(Math.floor(t * 14), 9) - 0.5) * 30 : 0}deg)`;
  } else die.style.opacity = '0';
  let html = '';
  for (const x of toasts) {
    if (t < x.t0 || t >= x.t1) continue;
    const q = (t - x.t0) / (x.t1 - x.t0);
    const base = x.pos ? x.pos.clone() : cats[x.who].object.position.clone();
    const p = sprite.toScreen(base.add(V(0, CAT_H + 0.08 + q * 0.1, 0)));
    html += `<div class="toast ${x.big ? 'big' : ''}" style="left:${p[0]}px;top:${p[1]}px;opacity:${Math.min(1, (1 - q) * 4)}">${x.text}</div>`;
  }
  for (const l of labels) {
    const p = sprite.toScreen(standOf(l.node).add(V(0, l.cls.includes('fork') ? 0.3 : 0.2, 0.1)));
    html += `<div class="tag ${l.cls}" style="left:${p[0]}px;top:${p[1]}px">${l.n ? `<u>${l.n}</u>` : ''}${l.text}</div>`;
  }
  $('toasts').innerHTML = html;
}

// ============================================================
// 그리기
// ============================================================
const sprite = createSpriteLook(renderer, scene, { orthoHeight: 10, lowH: Number(Q.get('px')) || 360 });
sprite.prepare(scene);
sprite.useToon(true);
sprite.setPaint({ on: LK.paint, dark: LK.paintDark !== false });
if (LK.sun) sprite.setSun(V(...LK.sun));
if (LK.haze) sprite.setHaze({ color: '#dfe3ea', near: 19, far: 30, max: 0.35 });
sprite.setInner({ mode: LK.inner });
addEventListener('resize', () => { renderer.setSize(VIEW.clientWidth, VIEW.clientHeight); sprite.resize(); });

{ // 매달린 자세에서 발밑 → 두 손 가운데
  const c = cats.tux; c.object.position.set(0, 0, 0); c.object.quaternion.identity(); c.object.scale.setScalar(S);
  c.poseMix([['Swim_Idle_Loop', 0, 1]]); reachUp(c, 1, 0);
  HAND_OFF = handsMid(c).sub(c.object.position);
}

let last = performance.now();
function tick() {
  const n = performance.now(); clock += Math.min(0.1, (n - last) / 1000); last = n;
  const t = window.__freezeT ?? clock;
  for (let i = waiters.length - 1; i >= 0; i--) if (clock >= waiters[i].t) { waiters[i].res(); waiters.splice(i, 1); }
  let dz = { dizzy: 0, pos: V(0, 0, 0) };
  for (const k of PLAY) { const r = poseCat(k, t); if (r.dizzy > dz.dizzy) dz = r; }
  drawBursts(t, dz.pos, dz.dizzy);
  updateFog(t);
  const c = camAtTime(t);
  const tr = trauma(t), sh = tr * tr;
  sprite.setOrthoHeight(c.h);
  const tgt = V(c.x + 0.03 * c.h * sh * Math.sin(t * 51), c.y + 0.025 * c.h * sh * Math.sin(t * 69 + 1), 0);
  sprite.placeCamera(tgt, V(0, -0.21, -1).normalize());
  for (const k of PLAY) {
    const cat = cats[k];
    sprite.snap(cat.object);
    const big = clamp01((c.h - 5) / 5);
    cat.pin.visible = big > 0.05;
    cat.pin.scale.set(c.h * 0.012, c.h * 0.02, c.h * 0.012).multiplyScalar(big);
    cat.pin.position.copy(cat.object.position).add(V(0, CAT_H + c.h * 0.03, 0.05));
  }
  for (const m of PUFFS) if (m.visible) sprite.snap(m);
  updateCukes(t);
  if (LK.sun) key.position.set(tgt.x + LK.sun[0], tgt.y + LK.sun[1], LK.sun[2] * 2); else key.position.set(tgt.x + 6, tgt.y + 9, 12);
  key.target.position.copy(tgt);
  if (LK.haze) sprite.setHaze({ on: c.h > 6 });
  const sc = key.shadow.camera, hh = c.h * 0.75 + 1;
  if (Math.abs(sc.top - hh) > 0.01) { Object.assign(sc, { left: -hh * 1.9, right: hh * 1.9, top: hh, bottom: -hh, near: 1, far: 60 }); sc.updateProjectionMatrix(); }
  sprite.render();
  drawOverlay(t);
}
document.getElementById('loading').remove();
renderer.setAnimationLoop(tick);
window.__ready = true;
window.__game = { G, cats, N, catSegs, camKeys, pad };
main().catch((e) => { console.error(e); pad.innerHTML = `<h3>오류</h3><p>${e.message}</p>`; });
