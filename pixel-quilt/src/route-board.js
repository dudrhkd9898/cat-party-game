// 루트 말판 초안 (2026-12-05): 다듬은 지형(terrain-3) + 루트 A/B/C(routes.json) 위에서 말판 연출
// 지도 → 확대 → 주사위 → 칸마다 깡총(routes.json에 저장된 궤적 그대로) → 갈림길 고르기 → 체력 바닥나면 매달렸다 휴식 자리로 추락 → 지도
// 바위·윗면 그림(무늬)은 초안을 보고 정하기로 함(사용자 2026-12-05) → 지금은 높이에 따른 단순 색만.
// 모든 모습은 "시각 → 모습"이라 window.__freezeT로 멈춰 찍을 수 있다. 주소 ?v=A|B|C
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createSpriteLook } from './sprite-look.js';
import { loadUserGrass, userGrassField } from './flora.js';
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
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);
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

// 상자·왕관 표시(초안: 칸 위에 작은 모형만)
for (const n of N) {
  if (n.kind !== 'step' || !n.special) continue;
  const m = n.special === 'box'
    ? new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.07), new THREE.MeshStandardMaterial({ color: '#b07a45' }))
    : new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.06, 5), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#6a4a00' }));
  m.position.copy(standOf(n.id)).add(V(0.07, 0.035, -0.03));
  scene.add(m);
}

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
// 이야기 고르기 (루트마다 자동으로): 치즈 = 갈림길 지나기, 턱시도 = 안개 속 깜짝 칸(오이) → 들판으로 추락
// ============================================================
const isRest = (id) => N[id].kind !== 'step';
const firstOut = (id) => (OUT[id] || [])[0];
// 갈림길(갈래가 2개 이상인 휴식 자리) 중 바로 앞에 발판이 있는 곳
const forks = N.filter((n) => (OUT[n.id] || []).length >= 2 && (IN[n.id] || []).some((e) => !isRest(e.from)));
const fork = forks[Math.min(1, forks.length - 1)];
const cheeseStart = (IN[fork.id].find((e) => !isRest(e.from))).from;
// 오른쪽 갈래(화면 오른쪽 = Blender y가 큰 쪽)를 고름
const forkOuts = [...OUT[fork.id]].sort((a, b) => N[a.to].y - N[b.to].y);
const pickIdx = forkOuts.length - 1;
// 턱시도(말판 1등, 미니게임 4등 체력 7): 안개 속으로 3칸 가기로 했다가 3번째 칸에서 오이를 보고 화들짝 → 아래 단(들판)으로 추락
// 고르는 자리: 높은 벽의 발판 중, 다음 세 칸이 모두 발판이고 앞 두 칸 체력이 7 안에 드는 곳
const TUX_STAM = 7, TUX_DICE = 5, TUX_GO = 3;
let tuxStart = null;
for (const n of [...N].sort((a, b) => b.z - a.z)) {
  if (n.kind !== 'step' || n.z < 5.5) continue;
  let id = n.id, s = TUX_STAM, ok = true;
  for (let i = 0; i < TUX_GO; i++) { const e = firstOut(id); if (!e || isRest(e.to) || (i < TUX_GO - 1 && (s -= e.cost) < 0)) { ok = false; break; } id = e.to; }
  if (ok && N[n.fall_to].rest === 'terrace' && n.z - N[n.fall_to].z > 1.5) { tuxStart = n.id; break; }
}
if (tuxStart === null) tuxStart = N.find((n) => n.kind === 'step' && n.z > 6).id;
const prevStep = (id) => { const e = (IN[id] || []).find((x) => !isRest(x.from)); return e ? e.from : id; };
const pos0 = { cheese: cheeseStart, mack: prevStep(cheeseStart), berry: prevStep(prevStep(cheeseStart)), tux: tuxStart };

// ---------- 깜짝 물건: 오이 (안개 속 발판에 숨어 있다가 처음 밟은 고양이를 놀라게 함) ----------
const CUKE = (() => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.11, 4, 8), new THREE.MeshStandardMaterial({ color: '#4f8a3a', roughness: 0.8 }));
  body.rotation.z = Math.PI / 2; g.add(body);
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 4), new THREE.MeshStandardMaterial({ color: '#83b85a' })); b.position.set(-0.05 + i * 0.025, 0.018, 0.012 * (i % 2 ? 1 : -1)); g.add(b); }
  g.visible = false; scene.add(g);
  let at = null, t0 = Infinity, k0 = Infinity, kd = 1;
  return {
    place(p, t) { at = p.clone().add(V(0.09, 0.025, 0.04)); t0 = t; },
    kick(t, d) { k0 = t; kd = d; },
    update(t) {
      g.visible = !!at && t >= t0 && t < k0 + kd;
      if (!g.visible) return;
      const q = clamp01((t - k0) / kd);
      g.position.copy(at).add(V(0.5 * q, 0.25 * Math.sin(Math.PI * q) - 1.2 * q * q, 0.2 * q));
      g.rotation.set(0, 0, q * 9);
      sprite.snap(g);
    },
  };
})();

// ============================================================
// 연출 대본
// ============================================================
const OFF = { cheese: -0.05, mack: 0.05, berry: -0.02, tux: 0.03 };
const idlePos = (id, k) => standOf(id).add(V(isRest(id) && !N[id].stand ? OFF[k] * 3 : 0, 0, 0));
const camKeys = [];
const catSegs = Object.fromEntries(KINDS.map((k) => [k, []]));
const ui = { banner: [], dice: [], fork: [], toast: [], turn: [] };
const EV = [];
let T = 0;
const MAP = { x: 0, y: 6.3, h: 15.2 };
// 카메라는 살짝 내려다봐서(기울기 0.21) 앞으로 나온 물체일수록 화면에서 위로 보임 → 깊이만큼 겨냥 높이를 내려 고양이를 가운데에
const TILT = 0.21;
const camY = (p, up) => p.y + up - p.z * TILT / Math.sqrt(1 + TILT * TILT);
const closeP = (p) => ({ x: p.x, y: camY(p, 0.22), h: CLOSE_H });
const close = (id) => closeP(standOf(id));
const CLOSE_H = 1.3;
const camTo = (dur, v, stepped = false) => { camKeys.push({ t: T + dur, d: dur, ...v, stepped }); };
const camAt = (v) => camKeys.push({ t: T, ...v });
const stamTL = Object.fromEntries(KINDS.map((k) => [k, [{ t: 0, v: 0 }]]));
const setStam = (k, v, t = T) => stamTL[k].push({ t, v });
for (const k of KINDS) catSegs[k].push({ t0: 0, t1: Infinity, kind: 'idle', node: pos0[k] });

/** 한 번 깡총: 저장된 궤적을 따라감. 휴식 자리면 앞뒤로 작은 깡총을 이어 붙임 */
function hop(k, from, e) {
  const to = e.to;
  const path = [];
  const a = idlePos(from, k), arc = arcOf(e), b = idlePos(to, k);
  const join = (p, q, lift = 0.05) => { for (let i = 1; i <= 5; i++) { const t = i / 5; path.push(p.clone().lerp(q, t).add(V(0, lift * Math.sin(Math.PI * t), 0))); } };
  path.push(a.clone());
  if (a.distanceTo(arc[0]) > 0.06) join(a, arc[0]);
  for (const p of arc.slice(1)) path.push(p);
  if (arc.at(-1).distanceTo(b) > 0.06) join(arc.at(-1), b, 0.04);
  let len = 0; for (let i = 1; i < path.length; i++) len += path[i].distanceTo(path[i - 1]);
  const dur = 0.62 + Math.min(0.5, len * 0.35);
  catSegs[k].push({ t0: T, t1: T + dur, kind: 'hop', path, from, to });
  EV.push({ t: T + 0.14, kind: 'stretch', who: k, amp: 0.14 }, { t: T + 0.14, kind: 'puff', pos: a, n: 3, size: 0.6 });
  EV.push({ t: T + dur - 0.15, kind: 'land', who: k, amp: 0.16 }, { t: T + dur - 0.15, kind: 'puff', pos: b, n: 4, size: 0.7 });
  T += dur;
  catSegs[k].push({ t0: T, t1: Infinity, kind: 'idle', node: to });
}

// ---------- 차례 1: 치즈 (주사위 3, 갈림길에서 오른쪽) ----------
camAt(MAP);
ui.banner.push({ t0: 0.2, t1: 2.2, text: `3라운드 · 치즈 차례`, sub: `루트 ${VER} · 미니게임 1등 · 체력 10` });
T = 2.0;
camTo(1.0, close(cheeseStart), true); T += 1.0;
let stam = 10, at = cheeseStart;
setStam('cheese', stam, T - 0.6);
ui.turn.push({ t0: T - 0.6, t1: Infinity, who: 'cheese', max: 10 });
ui.dice.push({ t0: T + 0.1, t1: T + 1.9, value: 3, settle: T + 1.0, who: 'cheese' });
T += 1.6;
const cheeseDie = { t0: T, t1: Infinity, value: 3, who: 'cheese', counter: true, hops: [] };
ui.dice.push(cheeseDie);
const step = (k, e) => { ui.toast.push({ t0: T + 0.1, t1: T + 0.9, text: `-${e.cost}`, node: at, who: k }); hop(k, at, e); stam -= e.cost; setStam(k, stam, T - 0.4); at = e.to; camTo(0.5, close(at)); };
step('cheese', IN[fork.id].find((e) => e.from === cheeseStart)); cheeseDie.hops.push(T);
{ const pts = [standOf(fork.id), ...forkOuts.map((e) => standOf(e.to))];
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs), hgt = Math.max(...ys) - Math.min(...ys);
  const zs = pts.map((p) => p.z), zc = (Math.max(...zs) + Math.min(...zs)) / 2;
  camTo(0.6, { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: camY(V(0, (Math.max(...ys) + Math.min(...ys)) / 2, zc), 0.25), h: Math.max(CLOSE_H, hgt + 1.2, (w + 1.0) * 9 / 16) }); }
ui.fork.push({ t0: T + 0.15, t1: T + 2.3, node: fork.id, opts: forkOuts.map((e) => e.to), choice: pickIdx, decide: T + 1.85 });
T += 2.4;
step('cheese', forkOuts[pickIdx]); cheeseDie.hops.push(T);
step('cheese', firstOut(at)); cheeseDie.hops.push(T);
if (N[at].special === 'box') ui.toast.push({ t0: T + 0.1, t1: T + 1.6, text: '골판지 상자!', node: at, who: 'cheese', big: true });
if (N[at].special === 'crown') ui.toast.push({ t0: T + 0.1, t1: T + 1.6, text: '왕관 조각!', node: at, who: 'cheese', big: true });
EV.push({ t: T + 0.12, kind: 'shake', amp: 0.18 });
T += 1.6;
ui.turn.push({ t0: T, t1: Infinity, who: null });
camTo(1.0, MAP, true); T += 1.0;

// ---------- 차례 2: 턱시도 (말판 1등 · 주사위 5 → 3칸만 가기로, 안개 속 3번째 칸에 오이!) ----------
ui.banner.push({ t0: T, t1: T + 1.9, text: '턱시도 차례', sub: `말판 1등 · 미니게임 4등 · 체력 ${TUX_STAM}` });
T += 1.7;
camTo(1.0, close(tuxStart), true); T += 1.0;
ui.turn.push({ t0: T - 0.6, t1: Infinity, who: 'tux', max: TUX_STAM });
stam = TUX_STAM; at = tuxStart; setStam('tux', stam, T - 0.6);
ui.dice.push({ t0: T + 0.1, t1: T + 1.9, value: TUX_DICE, settle: T + 1.0, who: 'tux' });
T += 1.6;
ui.toast.push({ t0: T, t1: T + 1.3, text: `${TUX_GO}칸만 갈래!`, node: at, who: 'tux', big: true });
T += 1.0;
const tuxDie = { t0: T, t1: Infinity, value: TUX_GO, who: 'tux', counter: true, hops: [] };
ui.dice.push(tuxDie);
for (let i = 0; i < TUX_GO; i++) {
  const e = firstOut(at);
  ui.toast.push({ t0: T + 0.1, t1: T + 0.9, text: `-${e.cost}`, node: at, who: 'tux' });
  hop('tux', at, e); stam -= e.cost; setStam('tux', stam, T - 0.4); at = e.to; tuxDie.hops.push(T);
  camTo(0.5, close(at));
}
{
  // 깜짝 칸: 내려앉자 오이가 보임 → 굳음 → 펄쩍 → 들판으로
  const rest = N[at].fall_to, boo = at;
  catSegs.tux.pop();
  CUKE.place(standOf(boo), T - 0.15);
  T += 0.15;
  { const c = close(boo); camTo(0.5, { ...c, y: c.y + 0.25 }); }   // 펄쩍 뛰는 높이까지 보이게
  catSegs.tux.push({ t0: T, t1: T + 0.75, kind: 'boo', node: boo });
  ui.toast.push({ t0: T + 0.25, t1: T + 1.6, text: '오이다!!', node: boo, who: 'tux', big: true });
  EV.push({ t: T + 0.28, kind: 'stretch', who: 'tux', amp: 0.3 }, { t: T + 0.28, kind: 'shake', amp: 0.25 });
  T += 0.75;
  const top = standOf(boo).add(V(0, 0.62, 0));
  // 바로 아래 단(들판)으로: 발판 아래 땅을 찾음
  const terrM = []; terrainG.scene.traverse((o) => o.isMesh && terrM.push(o));
  const land = (() => { const r = new THREE.Raycaster(V(top.x, top.y - 0.7, top.z + 0.15), V(0, -1, 0)); const h = r.intersectObjects(terrM)[0]; return h ? V(top.x, h.point.y, top.z + 0.15) : standOf(rest); })();
  const dur = 0.45 + (top.y - land.y) * 0.18;
  catSegs.tux.push({ t0: T, t1: T + dur, kind: 'fall', fromPos: top, toPos: land, to: rest });
  CUKE.kick(T, dur);
  { // 떨어지는 동안은 잠깐 넓게 봐서 고양이가 화면 밖으로 안 나가게
    const c0 = close(boo), c1 = closeP(land);
    camKeys.push({ t: T + dur * 0.5, d: dur * 0.5, x: (c0.x + c1.x) / 2, y: (c0.y + c1.y) / 2, h: Math.max(CLOSE_H, Math.abs(c0.y - c1.y) + 1.0) });
    camKeys.push({ t: T + dur, d: dur * 0.5, ...c1 });
  }
  T += dur;
  EV.push({ t: T, kind: 'land', who: 'tux', amp: 0.24 }, { t: T, kind: 'puff', pos: land, n: 12, size: 1.2 }, { t: T, kind: 'shake', amp: 0.5 });
  catSegs.tux.push({ t0: T, t1: T + 1.0, kind: 'lie', node: rest, pos: land });
  ui.toast.push({ t0: T + 0.2, t1: T + 2.4, text: '들판으로 추락!', node: rest, who: 'tux', big: true, pos: land });
  T += 1.0;
  catSegs.tux.push({ t0: T, t1: T + 1.53, kind: 'getup', node: rest, pos: land });
  T += 1.53;
  catSegs.tux.push({ t0: T, t1: Infinity, kind: 'idle', node: rest, pos: land });
}
T += 0.6;
ui.turn.push({ t0: T, t1: Infinity, who: null });
camTo(1.0, MAP, true); T += 1.0;
T += 1.2;
const LOOP = T;
const CAM_FIX = Q.get('cam') ? (([x, y, h]) => ({ x, y, h }))(Q.get('cam').split(',').map(Number)) : null;   // 사진 찍기용
camKeys.sort((a, b) => a.t - b.t);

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
    const a = idlePos(s.from, k), b = hangGrip(s.to).sub(HAND_OFF), q = clamp01(u / (s.t1 - s.t0));
    pos = a.clone().lerp(b, q); pos.y += 0.15 * Math.sin(Math.PI * q);
    yaw = Math.sign(b.x - a.x) * 0.5 * Math.sin(Math.PI * q);
    mix = [['Jump_Loop', q * 0.5, 1]]; hang = smooth(q * 1.3);
  } else if (s.kind === 'hang') {
    const g = hangGrip(s.to);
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
    if (s.kind === 'hang' || (s.kind === 'leap' && hang > 0.95)) { const mid = handsMid(cat); o.position.add(hangGrip(s.to).sub(mid)); }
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

// ---------- 화면 글자(HTML) ----------
const $ = (id) => document.getElementById(id);
const panel = $('panel');
panel.innerHTML = KINDS.map((k) => `<div class="row" data-k="${k}"><i style="background:${COLOR[k]}"></i><b>${NAMES[k]}</b><span class="pips"></span></div>`).join('');
const stamAt = (k, t) => { let v = 0; for (const e of stamTL[k]) if (t >= e.t) v = e.v; return v; };
function drawUI(t) {
  const b = ui.banner.find((x) => t >= x.t0 && t < x.t1);
  $('banner').style.opacity = b ? String(Math.min(1, (t - b.t0) / 0.2, (b.t1 - t) / 0.2)) : '0';
  if (b) { $('banner').querySelector('h2').textContent = b.text; $('banner').querySelector('p').textContent = b.sub; }
  let turn = null, max = 0; for (const x of ui.turn) if (t >= x.t0) { turn = x.who; max = x.max || 0; }
  panel.querySelectorAll('.row').forEach((r) => {
    const k = r.dataset.k, v = stamAt(k, t), on = k === turn;
    r.classList.toggle('on', on);
    r.querySelector('.pips').innerHTML = on ? Array.from({ length: Math.max(v, 0) }, () => '<s></s>').join('') + Array.from({ length: Math.max(0, max - v) }, () => '<s class="e"></s>').join('') : '';
  });
  const d = [...ui.dice].reverse().find((x) => t >= x.t0 && t < x.t1 && (x.counter ? turn === x.who : true));
  const die = $('dice');
  if (d && !d.counter) {
    die.style.opacity = '1';
    const rolling = t < d.settle;
    die.textContent = rolling ? String(1 + Math.floor(rnd(Math.floor(t * 14), 5) * 6)) : String(d.value);
    const pop = rolling ? 1 : 1 + 0.35 * Math.exp(-8 * (t - d.settle)) * Math.cos((t - d.settle) * 20);
    die.style.transform = `translateX(-50%) scale(${pop}) rotate(${rolling ? (rnd(Math.floor(t * 14), 9) - 0.5) * 30 : 0}deg)`;
    $('left').style.opacity = '0';
  } else if (d && d.counter) {
    die.style.opacity = '0';
    const done = d.hops.filter((h) => t >= h).length;
    const left = d.value - done;
    $('left').style.opacity = left > 0 && t < (d.hops.at(-1) ?? Infinity) + 0.6 ? '1' : '0';
    $('left').textContent = `남은 칸 ${left}`;
  } else { die.style.opacity = '0'; $('left').style.opacity = '0'; }
  const f = ui.fork.find((x) => t >= x.t0 && t < x.t1);
  const fk = $('fork');
  fk.style.display = f ? 'block' : 'none';
  if (f) {
    const arrows = fk.querySelectorAll('.arrow');
    arrows.forEach((el, i) => {
      if (i >= f.opts.length) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.textContent = f.opts.length === 3 ? ['왼쪽', '가운데', '오른쪽'][i] : ['왼쪽', '오른쪽'][i];
      const p = sprite.toScreen(standOf(f.opts[i]).add(V(0, 0.28, 0)));
      el.style.left = `${p[0]}px`; el.style.top = `${p[1]}px`;
      const chosen = t >= f.decide;
      el.classList.toggle('pick', chosen && i === f.choice);
      el.style.opacity = chosen && i !== f.choice ? '0.25' : '1';
    });
    const secs = Math.max(0, 5 - Math.floor((t - f.t0) / (f.decide - f.t0) * 4));
    fk.querySelector('.ask').textContent = t >= f.decide ? '오른쪽 길로!' : `갈림길! 휴대폰에서 고르는 중… ${secs}`;
  }
  const tl = $('toasts'); let html = '';
  for (const x of ui.toast) {
    if (t < x.t0 || t >= x.t1) continue;
    const q = (t - x.t0) / (x.t1 - x.t0);
    const base = x.who ? cats[x.who].object.position.clone() : standOf(x.node);
    const p = sprite.toScreen(base.add(V(0, CAT_H + 0.08 + q * 0.1, 0)));
    html += `<div class="toast ${x.big ? 'big' : ''}" style="left:${p[0]}px;top:${p[1]}px;opacity:${Math.min(1, (1 - q) * 4)}">${x.text}</div>`;
  }
  tl.innerHTML = html;
}
// 세 번째 화살표 칸(세 갈래용)
{ const fk = $('fork'); if (fk.querySelectorAll('.arrow').length < 3) { const a = document.createElement('div'); a.className = 'arrow'; fk.insertBefore(a, fk.querySelector('.ask')); } }

// ============================================================
// 그리기
// ============================================================
const sprite = createSpriteLook(renderer, scene, { orthoHeight: MAP.h, lowH: Number(Q.get('px')) || 360 });   // ?px=240 처럼 화면 높이 픽셀 수 비교
sprite.prepare(scene);
sprite.useToon(true);
sprite.setPaint({ on: LK.paint, dark: LK.paintDark !== false });
if (LK.sun) sprite.setSun(V(...LK.sun));
if (LK.haze) sprite.setHaze({ color: '#dfe3ea', near: 19, far: 30, max: 0.35 });
sprite.setInner({ mode: LK.inner });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); sprite.resize(); });

{ // 매달린 자세에서 발밑 → 두 손 가운데
  const c = cats.tux; c.object.position.set(0, 0, 0); c.object.quaternion.identity(); c.object.scale.setScalar(S);
  c.poseMix([['Swim_Idle_Loop', 0, 1]]); reachUp(c, 1, 0);
  HAND_OFF = handsMid(c).sub(c.object.position);
}

document.querySelectorAll('#bar [data-look]').forEach((b) => {
  b.setAttribute('aria-pressed', String(b.dataset.look === LOOK_KEY));
  b.addEventListener('click', () => { const u = new URL(location.href); u.searchParams.set('look', b.dataset.look); location.href = u.toString(); });
});
document.querySelectorAll('#bar [data-v]').forEach((b) => {
  b.setAttribute('aria-pressed', String(b.dataset.v === VER));
  b.addEventListener('click', () => { const u = new URL(location.href); u.searchParams.set('v', b.dataset.v); location.href = u.toString(); });
});
let clock = 0, last = performance.now(), slow = false;
$('slow')?.addEventListener('click', (e) => { slow = !slow; e.currentTarget.setAttribute('aria-pressed', slow); });
function tick() {
  const n = performance.now(); clock += ((n - last) / 1000) * (slow ? 0.35 : 1); last = n;
  const real = window.__freezeT ?? clock;
  const t = ((real % LOOP) + LOOP) % LOOP;
  let dz = { dizzy: 0, pos: V(0, 0, 0) };
  for (const k of KINDS) { const r = poseCat(k, t); if (r.dizzy > dz.dizzy) dz = r; }
  drawBursts(t, dz.pos, dz.dizzy);
  const c = CAM_FIX || camAtTime(t);
  const tr = trauma(t), sh = tr * tr;
  sprite.setOrthoHeight(c.h);
  const tgt = V(c.x + 0.03 * c.h * sh * Math.sin(t * 51), c.y + 0.025 * c.h * sh * Math.sin(t * 69 + 1), 0);
  sprite.placeCamera(tgt, V(0, -0.21, -1).normalize());
  for (const k of KINDS) {
    const cat = cats[k];
    sprite.snap(cat.object);
    const big = clamp01((c.h - 5) / 5);
    cat.pin.visible = big > 0.05;
    cat.pin.scale.set(c.h * 0.012, c.h * 0.02, c.h * 0.012).multiplyScalar(big);
    cat.pin.position.copy(cat.object.position).add(V(0, CAT_H + c.h * 0.03, 0.05));
  }
  for (const m of PUFFS) if (m.visible) sprite.snap(m);
  CUKE.update(t);
  if (LK.sun) key.position.set(tgt.x + LK.sun[0], tgt.y + LK.sun[1], LK.sun[2] * 2); else key.position.set(tgt.x + 6, tgt.y + 9, 12);
  key.target.position.copy(tgt);
  if (LK.haze) sprite.setHaze({ on: c.h > 6 });   // 지도 화면에서만 공기
  const sc = key.shadow.camera, hh = c.h * 0.75 + 1;
  if (Math.abs(sc.top - hh) > 0.01) { Object.assign(sc, { left: -hh * 1.9, right: hh * 1.9, top: hh, bottom: -hh, near: 1, far: 60 }); sc.updateProjectionMatrix(); }
  sprite.render();
  drawUI(t);
}
document.getElementById('loading').remove();
renderer.setAnimationLoop(tick);
window.__ready = true;
window.__board = { scene, cats, THREE, LOOP, N, E, catSegs, camKeys, ui, pos0, fork: fork.id, tuxStart };
