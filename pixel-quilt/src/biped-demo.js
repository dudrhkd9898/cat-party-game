// 두 발 고양이 동작 시안 (2판): 달리다 점프 → 매달렸다 끌어올라 가기 → 냥펀치 → 반격 맞고 뒤로 떨어지기 → 일어나기
// + 게임 주스: 찌그러짐·늘어남, 히트스톱(맞는 순간 멈칫), 화면 흔들림, 솜뭉치 먼지, 별 터짐, 쿠션 눌림, 머리 출렁, 귀 납작, 하얗게 번쩍
// 모든 효과는 "시각 → 모습" 함수라서 어느 순간이든 똑같이 다시 그릴 수 있다(멈춰 찍기 window.__freezeT).
// 동작 데이터: Quaternius Universal Animation Library 1·2 (CC0)
// 주소 옵션: ?mode=s12|mix|smooth  ?clip=이름&t=초&zoom=3 (한 자세만 보기)  ?shake=0 (흔들림 끄기)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createFabrics } from './from-quilt/fabric.js';
import { createPost } from './from-quilt/post.js';
import { sewQuilt } from './from-quilt/quilt.js';
import { stuffedBox, createStitches, cast, fuzzFrame } from './from-quilt/sew.js';
import { noise } from './from-quilt/noise.js';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createSpriteLook } from './sprite-look.js';
import { buildRockWorld, THEMES } from './rock-world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = new URLSearchParams(location.search);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
const easeIn = (x) => clamp01(x) ** 2;
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);

const fabrics = createFabrics();
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9cc8e8');
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

// ---------- 배경: quilt(퀼트, 이전) | granite(바위 A) | snow(바위 C) ----------
// 고르는 순서: 주소 ?bg= → 주소 끝 #granite 같은 표시(claude.ai 미리보기에서는 이것만 됨) → 페이지가 정한 기본값
const BG_ASK = Q.get('bg') || location.hash.slice(1) || window.DEFAULT_BG;
const BG = ['granite', 'snow', 'quilt'].includes(BG_ASK) ? BG_ASK : 'quilt';
const CZ = 0.15;   // 고양이가 서는 깊이
const LEDGES = [
  { x: -4.2, y: 0.0, w: 4.2, print: ['gingham', ['#c2473d']] },
  { x: 0.2, y: 0.5, w: 2.4, print: ['dots', ['#27405e']] },
  { x: 3.4, y: 1.55, w: 2.4, print: ['plaid', ['#7fa262', '#3f6f4c', '#e7d27a']] },
];
let wall = null, rock = null;
if (BG === 'quilt') {
  // 퀼트 절벽
  wall = sewQuilt(fabrics, { w: 18, d: 8, s: 0.8, nx: 22, nz: 10 }, (x, z) => 0.16 + 0.08 * noise(x / 1.7 + 4, z / 1.7), { uneven: true, seed: 7 });
  wall.group.rotation.x = Math.PI / 2;
  wall.group.traverse((o) => { if (o.isMesh && o.material.color) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.55); } });
  wall.group.position.set(-0.5, 2.6, -1.25);
  scene.add(wall.group);
  // 쿠션 발판 (밟으면 푹 눌림)
  const ledgeSt = createStitches(fabrics.thread(), 0.01);
  for (const L of LEDGES) {
    L.mesh = cast(new THREE.Mesh(stuffedBox(L.w, 0.36, 1.9, 0.08), fabrics.cotton(L.print[0], L.print[1], { size: 0.9 })));
    L.mesh.position.set(L.x, L.y - 0.18, -0.15);
    L.left = L.x - L.w / 2; L.right = L.x + L.w / 2;
    scene.add(L.mesh);
    ledgeSt.run(V(L.left + 0.1, L.y + 0.03, 0.72), V(L.right - 0.1, L.y + 0.03, 0.72), { every: 0.12, long: 0.07, colour: '#efe6d2' });
  }
  scene.add(ledgeSt.build());
} else {
  // 바위 암벽 (발판은 안 눌림)
  rock = buildRockWorld(scene, LEDGES, BG);
}
document.querySelectorAll('[data-bg]').forEach((b) => {
  b.setAttribute('aria-pressed', b.dataset.bg === BG);
  b.addEventListener('click', () => {
    if (Q.get('bg')) { const q = new URLSearchParams(location.search); q.set('bg', b.dataset.bg); q.delete('look'); location.search = q.toString(); return; }
    location.hash = b.dataset.bg; location.reload();
  });
});

// ---------- 빛 ----------
const key = new THREE.DirectionalLight('#ffdcae', 3.4);
key.position.set(6, 9, 8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -9, right: 9, top: 7, bottom: -4, near: 2, far: 30 });
key.shadow.camera.updateProjectionMatrix();
key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02;
const hemi = new THREE.HemisphereLight('#cfe0ff', '#8a6a50', 0.7);
scene.add(key, key.target, hemi);

// ---------- 고양이 ----------
const S = 0.78;
// 니들펠트 인형 (사용자 그림 기준). 이전 부품 조립 고양이는 felt-biped.js의 makeBipedCat
const rig = await loadDollRig(undefined, Q.get('doll') === 'test' ? './figure/cat-doll-blender-test.glb' : undefined);
let hero = null;
function spawnHero(kind) {
  if (hero) scene.remove(hero.object);
  hero = makeFeltDoll(fabrics, rig, kind);
  hero.object.userData.spriteId = 9001;   // 스프라이트 모드: 고양이 한 마리 = 한 물체(바깥 테두리에만 선)
  scene.add(hero.object);
  if (typeof sprite !== 'undefined' && sprite) { sprite.prepare(hero.object); sprite.useToon(look === 'sprite'); }
  document.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === kind));
}
spawnHero(Q.get('cat') || 'cheese');
const buddy = makeFeltDoll(fabrics, rig, 'tux');
buddy.object.userData.spriteId = 9002;
scene.add(buddy.object);

// ---------- 팔 다루기: 방향 맞추기, 두 마디 팔 굽히기(IK) ----------
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qp = new THREE.Quaternion();
const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
const wpos = (o, v = new THREE.Vector3()) => v.setFromMatrixPosition(o.matrixWorld);
/** 뼈 bone이 가리키는 쪽(bone → child)을 세상 기준 방향 dir로 돌린다 (k: 0~1 섞기) */
function aim(bone, child, dir, k = 1) {
  bone.updateWorldMatrix(true, true);
  const now = wpos(child, vb).sub(wpos(bone, va)).normalize();
  qa.setFromUnitVectors(now, vc.copy(dir).normalize());
  if (k < 1) qa.slerp(qb.identity(), 1 - k);
  bone.getWorldQuaternion(qb);
  bone.parent.getWorldQuaternion(qp);
  bone.quaternion.copy(qp.invert().multiply(qa).multiply(qb));
}
const sideOf = (cat, s) => V(s === 'l' ? 1 : -1, 0, 0).applyQuaternion(cat.object.quaternion);
const fwdOf = (cat) => V(0, 0, 1).applyQuaternion(cat.object.quaternion);
/** 두 팔을 머리 양옆으로 비스듬히 위로 뻗기 (매달리기) */
function reachUp(cat, k = 1, sway = 0) {
  const f = fwdOf(cat);
  for (const s of ['l', 'r']) {
    const up = V(0, 1, 0).addScaledVector(f, 0.35 + sway * 0.12).addScaledVector(sideOf(cat, s), 1.0);
    aim(cat.B[`upperarm_${s}`], cat.B[`lowerarm_${s}`], up, k);
    aim(cat.B[`lowerarm_${s}`], cat.B[`hand_${s}`], up, k);
  }
}
/** 손(s)을 target에 닿게 팔꿈치를 굽힌다. pole은 팔꿈치가 향할 쪽 */
function reachTo(cat, s, target, pole) {
  const up = cat.B[`upperarm_${s}`], lo = cat.B[`lowerarm_${s}`], ha = cat.B[`hand_${s}`];
  up.updateWorldMatrix(true, true);
  const P = wpos(up), E0 = wpos(lo), H0 = wpos(ha);
  const a = P.distanceTo(E0), b = E0.distanceTo(H0);
  const toT = target.clone().sub(P), d = Math.min(Math.max(toT.length(), 0.01), (a + b) * 0.999);
  const n = toT.normalize();
  const cosA = (a * a + d * d - b * b) / (2 * a * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize();
  const E = P.clone().addScaledVector(n, a * cosA).addScaledVector(p, a * sinA);
  aim(up, lo, E.clone().sub(P));
  lo.updateWorldMatrix(true, true);
  aim(lo, ha, P.clone().addScaledVector(n, d).sub(wpos(lo)));
}
const handsMid = (cat) => { cat.object.updateMatrixWorld(true); return wpos(cat.B.hand_l).add(wpos(cat.B.hand_r)).multiplyScalar(0.5); };

// ============================================================
// 동작 순서 (이야기 시각, 초). 구간마다 (u: 구간 안 시각) → 상태
// 상태: mix [[동작, 시각, 비율]...], pos(발밑), yaw, tilt(앞뒤로 기울기, +는 뒤로), pivot(기울기 중심),
//       grip(손 잡는 점)·gripW, arms('reach' | 'ik'), ikW, on(서 있는 발판 번호), label
// ============================================================
const R = Math.PI / 2, LFT = -Math.PI / 2;
const L0 = LEDGES[0], L1 = LEDGES[1], L2 = LEDGES[2];
const at = (L, x) => V(x, L.y, CZ);
const arc = (a, b, k, h) => a.clone().lerp(b, k).add(V(0, h * 4 * k * (1 - k), 0));

// 달리기: 속도를 거리로 적분하고, 발이 미끄러지지 않게 동작 시각을 거리로 정한다
const V_JOG = 1.15, V_SPRINT = 2.3, VMAX = 2.4, RAMP = 0.5;
const runStart = -5.8, takeoffX = L0.right - 0.12;
const T_RUN = RAMP + (takeoffX - runStart - VMAX * RAMP / 2) / VMAX;
const runDist = (u) => (u < RAMP ? VMAX * u * u / (2 * RAMP) : VMAX * RAMP / 2 + VMAX * (u - RAMP));
const runSpeed = (u) => (u < RAMP ? VMAX * u / RAMP : VMAX);
/** 속도에 맞춰 서기·조깅·전력질주를 섞는다 */
function gait(v, dist, t) {
  const ws = clamp01((v - 1.1) / 0.9), wi = clamp01(1 - v / 0.5), wj = Math.max(0, 1 - ws - wi);
  return [['Idle_Loop', t, wi], ['Jog_Fwd_Loop', dist / V_JOG * 0.93, wj], ['Sprint_Loop', dist / V_SPRINT * 0.67 * 1.6, ws]];
}
const land1 = L1.left + 0.6;            // 달리기 점프 착지점
const T_SKID = 0.75, skidEnd = land1 + VMAX * T_SKID / 2;
// 매달리기: 높은 발판 왼쪽 끝을 잡는다
const lipX = L2.left, gripPt = V(lipX - 0.02, L2.y + 0.02, CZ);
const standX = L2.left + 0.36, punchX = standX + 0.5, buddyX = punchX + 0.72;
const fallLand = L1.right - 0.55;
const PUNCH_HIT = 0.2, CROSS_HIT = 0.3;

const SEG = [];
const seg = (d, f, ev) => SEG.push({ d, f, ev });
seg(0.9, (u) => ({ mix: [['Idle_Loop', u, 1]], pos: at(L0, runStart), yaw: R, on: 0, label: '준비' }));
seg(T_RUN, (u) => {
  const v = runSpeed(u), dist = runDist(u);
  return { mix: gait(v, dist, u), pos: at(L0, runStart + dist), yaw: R, on: 0, tilt: -0.12 * v / VMAX, label: '달리기' };
}, (t0) => [{ t: t0 + 0.05, kind: 'stretch', who: 'hero', amp: 0.08 },
  ...[0.55, 0.78, 1.0, 1.22, 1.44, 1.66].filter((x) => x < T_RUN).map((x) => ({ t: t0 + x, kind: 'puff', at: () => heroAt(t0 + x).pos, n: 2, size: 0.6, dir: -1 }))]);
seg(0.56, (u) => {
  const k = u / 0.56, d0 = runDist(T_RUN);
  const w = clamp01(u / 0.1);
  return {
    mix: [...gait(VMAX, d0 + u * VMAX, u).map(([n, t, ww]) => [n, t, ww * (1 - w)]), ['Jump_Loop', 0.15 + u * 0.6, w]],
    pos: arc(at(L0, takeoffX), at(L1, land1), k, 0.62), yaw: R, tilt: lerp(-0.25, 0.1, k), label: '달리다 점프!',
  };
}, (t0) => [{ t: t0, kind: 'stretch', who: 'hero', amp: 0.16 }, { t: t0, kind: 'puff', at: () => at(L0, takeoffX), n: 5, size: 0.8, dir: -1 }, { t: t0, kind: 'shake', amp: 0.12 }]);
seg(T_SKID + 0.45, (u) => {
  const k = clamp01(u / T_SKID), v = VMAX * (1 - k);
  const x = land1 + VMAX * T_SKID * (k - k * k / 2);
  const wl = clamp01(1 - u / 0.18);
  const g = gait(v, 3 + (x - land1), u);
  return { mix: [['Jump_Land', 0.05 + u * 0.8, wl], ...g.map(([n, t, w]) => [n, t, w * (1 - wl)])], pos: at(L1, x), yaw: R, on: 1, tilt: -0.1 * v / VMAX + (u < 0.2 ? 0.08 : 0), label: '착지, 계속 달려서 멈추기' };
}, (t0) => [{ t: t0, kind: 'land', who: 'hero', amp: 0.2 }, { t: t0, kind: 'dip', ledge: 1, amp: 0.05 }, { t: t0, kind: 'puff', at: () => at(L1, land1), n: 8, size: 1 }, { t: t0, kind: 'shake', amp: 0.28 },
  { t: t0 + 0.55, kind: 'puff', at: () => at(L1, skidEnd - 0.1), n: 3, size: 0.6, dir: 1 }]);
// 점프해서 매달리기
let HAND_OFF = null;   // 매달린 자세에서 발밑 → 두 손 가운데 (처음 한 번 잼)
seg(0.4, (u) => ({ mix: [['Idle_Loop', u, clamp01(1 - u / 0.12)], ['Jump_Start', 0.25 + u * 0.6, clamp01(u / 0.12)]], pos: at(L1, skidEnd), yaw: R, on: 1, label: '웅크렸다가' }),
  (t0) => [{ t: t0 + 0.05, kind: 'land', who: 'hero', amp: 0.1 }]);
seg(0.42, (u) => {
  const k = u / 0.42, hangPos = gripPt.clone().sub(HAND_OFF);
  return { mix: [['Jump_Loop', u, 1]], pos: arc(at(L1, skidEnd), hangPos, smooth(k), 0.35), yaw: R, arms: 'reach', armW: smooth(k * 1.4), grip: gripPt, gripW: easeIn(k), label: '점프해서 매달리기' };
}, (t0) => [{ t: t0, kind: 'stretch', who: 'hero', amp: 0.14 }, { t: t0, kind: 'puff', at: () => at(L1, skidEnd), n: 4, size: 0.7 }]);
seg(1.35, (u) => {
  const sw = 0.32 * Math.exp(-2.6 * u) * Math.sin(u * 7.5) + 0.035 * Math.sin(u * 2.3);
  return { mix: [['Swim_Idle_Loop', u * 1.1, 1]], pos: gripPt.clone().sub(HAND_OFF), yaw: R, arms: 'reach', armW: 1, sway: sw * 3, grip: gripPt, gripW: 1, tilt: sw, pivot: gripPt, label: '매달리기 (버둥버둥)' };
}, (t0) => [{ t: t0, kind: 'grab', who: 'hero', amp: 0.13 }, { t: t0, kind: 'dip', ledge: 2, amp: 0.025 }, { t: t0, kind: 'puff', at: () => gripPt, n: 3, size: 0.5 }, { t: t0, kind: 'shake', amp: 0.15 }]);
// 끌어올리기: 손은 발판 끝에 붙인 채 몸만 올라간다
const pullTop = () => gripPt.clone().sub(HAND_OFF).add(V(0.05, 0.36, 0));
seg(0.5, (u) => {
  const k = smooth(u / 0.5), base = gripPt.clone().sub(HAND_OFF);
  return { mix: [['Swim_Idle_Loop', 1.5 + u, 1 - k], ['NinjaJump_Idle_Loop', 0.2, k]], pos: base.lerp(pullTop(), k), yaw: R, arms: 'ik', hands: [gripPt, gripPt], tilt: -0.15 * k, label: '끙차, 끌어올리기' };
}, (t0) => [{ t: t0, kind: 'stretch', who: 'hero', amp: 0.1 }]);
// 넘어가기: 웅크린 채 발판 위로, 손은 윗면을 짚는다
seg(0.45, (u) => {
  const k = smooth(u / 0.45);
  const p = pullTop().lerp(at(L2, standX), k).add(V(0, 0.12 * Math.sin(Math.PI * k), 0));
  const hand = V(lipX + 0.12, L2.y + 0.04, CZ);
  return { mix: [['NinjaJump_Idle_Loop', 0.2, 1 - k], ['Crouch_Idle_Loop', 0.4, k]], pos: p, yaw: R, on: k > 0.85 ? 2 : undefined, arms: 'ik', hands: [hand, hand], ikW: 1 - smooth((u / 0.45 - 0.6) / 0.4), tilt: lerp(-0.15, -0.3, k), label: '발판 위로 넘어가기' };
}, (t0) => [{ t: t0 + 0.42, kind: 'land', who: 'hero', amp: 0.16 }, { t: t0 + 0.42, kind: 'dip', ledge: 2, amp: 0.04 }, { t: t0 + 0.42, kind: 'puff', at: () => at(L2, standX), n: 5, size: 0.7 }]);
seg(0.45, (u) => { const k = smooth(u / 0.45); return { mix: [['Crouch_Idle_Loop', 0.4 + u, 1 - k], ['Idle_Loop', u, k]], pos: at(L2, standX), yaw: R, on: 2, tilt: -0.3 * (1 - k), label: '일어서기' }; },
  (t0) => [{ t: t0 + 0.1, kind: 'stretch', who: 'hero', amp: 0.08 }]);
seg(0.62, (u) => ({ mix: [['Walk_Loop', u * 1.4, 1]], pos: at(L2, lerp(standX, punchX, smooth(u / 0.62))), yaw: R, on: 2, label: '다가가서' }));
seg(0.62, (u) => ({ mix: [['Punch_Jab', u, 1]], pos: at(L2, punchX + 0.06 * Math.sin(Math.PI * clamp01(u / 0.4))), yaw: R, on: 2, label: '냥펀치!' }),
  (t0) => [{ t: t0 + PUNCH_HIT, kind: 'hit', who: 'buddy', amp: 0.4, stop: 0.09 }]);
seg(0.62, (u) => ({ mix: [['Punch_Jab', 0.62 + u * 0.4, clamp01(1 - u / 0.25)], ['Idle_Loop', u, clamp01(u / 0.25)]], pos: at(L2, punchX), yaw: R, on: 2, label: '반격을…' }));
// 반격 맞고 뒤로 날아감 → 공중에서 뒤로 넘어가며 떨어짐 → 등으로 쿵, 통 튕김 → 어질어질 → 일어나기
const T_FLY = 0.82;
seg(T_FLY, (u) => {
  const k = u / T_FLY;
  const p = arc(at(L2, punchX), at(L1, fallLand), easeIn(k) * 0.35 + k * 0.65, 0.55);
  return { mix: [['Hit_Knockback', lerp(0.04, 0.3, easeOut(k)), 1]], pos: p, yaw: R, tilt: 0.95 * Math.sin(Math.PI * k) * (1 - k * 0.3), pivot: p.clone().add(V(0, 0.4, 0)), flail: 1 - k, label: '맞았다! 뒤로 날아감' };
}, (t0) => [{ t: t0, kind: 'hit', who: 'hero', amp: 0.8, stop: 0.13, zoom: 1 }]);
seg(0.4, (u) => {
  const k = u / 0.4;
  const bounce = 0.13 * Math.abs(Math.sin(Math.PI * clamp01(k * 1.25))) * (1 - k);
  return { mix: [['Hit_Knockback', lerp(0.3, 0.83, easeOut(k * 1.6)), 1]], pos: at(L1, fallLand - 0.25 * easeOut(k)).add(V(0, bounce, 0)), yaw: R, on: 1, label: '쿵! 철퍼덕' };
}, (t0) => [{ t: t0, kind: 'land', who: 'hero', amp: 0.24 }, { t: t0, kind: 'dip', ledge: 1, amp: 0.08 }, { t: t0, kind: 'puff', at: () => at(L1, fallLand - 0.1), n: 12, size: 1.2 }, { t: t0, kind: 'shake', amp: 0.5 }]);
seg(0.7, () => ({ mix: [['Hit_Knockback', 0.82, 1]], pos: at(L1, fallLand - 0.25), yaw: R, on: 1, dizzy: 1, label: '어질어질' }));
seg(1.53, (u) => ({ mix: [['Hit_Knockback', 0.82, clamp01(1 - u / 0.2)], ['LayToIdle', u, clamp01(u / 0.2)]], pos: at(L1, fallLand - 0.25), yaw: R, on: 1, dizzy: 1 - u / 1.53, label: '일어나기' }));
seg(1.4, (u) => ({ mix: [['LayToIdle', 1.52, clamp01(1 - u / 0.2)], ['Idle_No_Loop', u * 0.8, clamp01(u / 0.2)]], pos: at(L1, fallLand - 0.25), yaw: R, on: 1, label: '도리도리, 다시 도전' }));

let acc = 0;
for (const s of SEG) { s.t0 = acc; acc += s.d; }
const END = acc;
function heroAt(t) {
  let u = ((t % END) + END) % END;
  for (const s of SEG) { if (u < s.d) return s.f(u); u -= s.d; }
  return SEG.at(-1).f(SEG.at(-1).d);
}
const segStart = (label) => SEG.find((s) => s.label === label).t0;

/** 턱시도: 팔짱 끼고 기다리다 → 냥펀치 맞고 → 반격(크로스) → 신나서 춤 */
let T_JAB = 0, T_CROSS = 0;
function buddyAt(t) {
  const u = ((t % END) + END) % END, pos = at(L2, buddyX);
  const hitU = u - (T_JAB + PUNCH_HIT);
  if (hitU < 0) return { mix: [['Idle_FoldArms_Loop', u, 1]], pos, yaw: LFT, on: 2 };
  if (u < T_CROSS) {
    const back = 0.12 * easeOut(hitU / 0.15) * (1 - smooth((hitU - 0.3) / 0.3));
    return { mix: [['Hit_Chest', Math.min(hitU, 0.32), clamp01(1 - (hitU - 0.33) / 0.15)], ['Idle_Loop', u, clamp01((hitU - 0.33) / 0.15)]], pos: pos.clone().add(V(back, 0, 0)), yaw: LFT, on: 2 };
  }
  const cu = u - T_CROSS;
  if (cu < 0.75) return { mix: [['Punch_Cross', cu, 1]], pos: pos.clone().add(V(-0.08 * Math.sin(Math.PI * clamp01(cu / 0.5)), 0, 0)), yaw: LFT, on: 2 };
  return { mix: [['Punch_Cross', 0.75, clamp01(1 - (cu - 0.75) / 0.2)], ['Dance_Loop', cu, clamp01((cu - 0.75) / 0.2)]], pos, yaw: LFT, on: 2 };
}

// ============================================================
// 게임 주스
// ============================================================
let EVENTS = [], FREEZE = [], LOOP = 0;
/** 실제 시각 → 이야기 시각: 히트스톱(맞는 순간 아주 잠깐 멈춤)만큼 이야기가 멈춘다 */
function storyOf(real) {
  let s = ((real % LOOP) + LOOP) % LOOP;
  for (const f of FREEZE) { if (s < f.t) return s; if (s < f.t + f.d) return f.t + 1e-4; s -= f.d; }
  return s;
}
const realOf = (story) => story + FREEZE.filter((f) => f.t < story).reduce((a, f) => a + f.d, 0);
function buildEvents() {
  SEG.forEach((s) => { s.label = s.f(0).label; });
  T_JAB = segStart('냥펀치!');
  T_CROSS = segStart('맞았다! 뒤로 날아감') - CROSS_HIT;
  EVENTS = SEG.flatMap((s) => (s.ev ? s.ev(s.t0) : []));
  FREEZE = EVENTS.filter((e) => e.stop).map((e) => ({ t: e.t, d: e.stop })).sort((a, b) => a.t - b.t);
  LOOP = END + FREEZE.reduce((a, f) => a + f.d, 0);
  for (const e of EVENTS) e.real = realOf(e.t);
}

let shakeOn = Q.get('shake') !== '0';
/** 사건 e 뒤로 지난 실제 시간 (한 바퀴 돌아도 이어지게) */
const since = (e, real) => { let d = (((real % LOOP) + LOOP) % LOOP) - e.real; if (d < -LOOP / 2) d += LOOP; return d; };
/** 흔들림 세기(트라우마): 사건마다 더해지고 시간이 지나면 줄어든다. 실제 시간 기준이라 멈칫하는 동안에도 흔들림 */
function trauma(real) {
  let tr = 0;
  for (const e of EVENTS) {
    const a = e.kind === 'shake' || e.kind === 'hit' ? e.amp : 0;
    if (!a) continue;
    const d = since(e, real);
    if (d >= 0) tr += Math.max(0, a - 1.6 * d);
  }
  return Math.min(1, tr);
}
/** 찌그러짐(+)·늘어남(-) 스프링: 착지는 납작하게, 뛰어오를 때와 매달릴 때는 길쭉하게, 그리고 통통 되돌아옴 */
function squashOf(who, real) {
  let v = 0;
  for (const e of EVENTS) {
    if (e.who !== who || !['land', 'stretch', 'grab', 'hit'].includes(e.kind)) continue;
    const d = since(e, real) - (e.stop || 0);
    if (d < 0 || d > 1) continue;
    const sign = e.kind === 'land' ? 1 : e.kind === 'hit' ? 0.6 : -1;
    v += sign * e.amp * Math.exp(-7 * d) * Math.cos(d * 22);
  }
  return v;
}
/** 맞은 직후 1 → 0 (귀 납작) */
function hitOf(who, real) {
  let k = 0;
  for (const e of EVENTS) if (e.kind === 'hit' && e.who === who) { const d = since(e, real); if (d >= 0 && d < 1.5) k = Math.max(k, Math.exp(-2.5 * d)); }
  return k;
}
function flashOf(who, real) {
  for (const e of EVENTS) if (e.kind === 'hit' && e.who === who) { const d = since(e, real); if (d >= 0 && d < 0.14) return 1 - d / 0.14; }
  return 0;
}
/** 쿠션이 눌린 깊이 */
function dipOf(i, real) {
  if (LEDGES[i].rigid) return 0;
  let v = 0;
  for (const e of EVENTS) if (e.kind === 'dip' && e.ledge === i) { const d = since(e, real); if (d >= 0 && d < 1.2) v += e.amp * Math.exp(-6 * d) * Math.cos(d * 15); }
  return v;
}
function zoomOf(real) {
  for (const e of EVENTS) if (e.zoom) { const d = since(e, real); if (d >= 0 && d < 0.8) return e.zoom * (d < 0.06 ? d / 0.06 : Math.exp(-5 * (d - 0.06))); }
  return 0;
}

// ---------- 솜뭉치 먼지와 별 (미리 만들어 두고 돌려 씀) ----------
const puffMat = (rock ? rock.T.dust : ['#fff4e2', '#f3e3c8', '#ffffff']).map((c) => fabrics.felt(c));
const puffGeo = new THREE.IcosahedronGeometry(0.05, 1);
const PUFFS = Array.from({ length: 90 }, (_, i) => { const m = new THREE.Mesh(puffGeo, puffMat[i % 3]); m.visible = false; scene.add(m); return m; });
const starShape = new THREE.Shape();
for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.035 : 0.085, a = (i / 10) * Math.PI * 2 + Math.PI / 2; if (i) starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 });
starGeo.center();
const starMat = fabrics.felt('#FFD23F', { emissive: new THREE.Color('#ffb300'), emissiveIntensity: 0.25 });
const STARS = Array.from({ length: 40 }, () => { const m = cast(new THREE.Mesh(starGeo, starMat)); m.visible = false; scene.add(m); return m; });
/** 통! 하고 튀어나오는 크기 (살짝 넘쳤다 돌아옴) */
const popIn = (x) => { x = clamp01(x); const c = 1.70158; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };

function drawBursts(real, story) {
  let pi = 0, si = 0;
  for (const m of PUFFS) m.visible = false;
  for (const m of STARS) m.visible = false;
  EVENTS.forEach((e, ei) => {
    const d = since(e, real);
    if (e.kind === 'puff' && d >= 0 && d < 0.7) {
      const o = e.at();
      for (let i = 0; i < e.n && pi < PUFFS.length; i++) {
        const m = PUFFS[pi++], sp = 0.6 + rnd(i, ei + 9) * 0.8;
        const dirx = e.dir ? e.dir * (0.4 + rnd(i, ei + 3)) : Math.cos(rnd(i, ei) * Math.PI);
        const k = easeOut(d / 0.7);
        m.position.set(o.x + dirx * sp * 0.45 * k, o.y + 0.04 + (0.12 + rnd(i, ei + 5) * 0.18) * k, o.z + 0.15 + (rnd(i, ei + 7) - 0.3) * 0.5 * k);
        const sz = e.size * (0.7 + rnd(i, ei + 2) * 0.7) * popIn(d / 0.12) * (1 - smooth((d - 0.3) / 0.4));
        m.scale.setScalar(Math.max(0.001, sz)); m.rotation.set(i, d * 3, ei); m.visible = sz > 0.01;
      }
    }
    if (e.kind === 'hit' && d >= 0 && d < 0.65) {
      const cat = e.who === 'hero' ? hero : buddy;
      const o = wpos(cat.bob).add(V(0, 0.05, 0.25));
      const n = e.amp > 0.6 ? 9 : 6;
      for (let i = 0; i < n && si < STARS.length; i++) {
        const m = STARS[si++], a = (i / n) * Math.PI * 2 + rnd(i, ei), sp = 0.55 + rnd(i, ei + 1) * 0.5;
        const k = easeOut(d / 0.5);
        m.position.set(o.x + Math.cos(a) * sp * 0.55 * k * (e.amp + 0.5), o.y + Math.sin(a) * sp * 0.5 * k * (e.amp + 0.5), o.z + 0.1);
        const sz = (0.75 + e.amp * 0.45) * popIn(d / 0.1) * (1 - smooth((d - 0.35) / 0.3));
        m.scale.setScalar(Math.max(0.001, sz)); m.rotation.set(0.3, 0.2, d * 9 + i); m.visible = sz > 0.01;
      }
    }
  });
  // 어질어질 별: 누워 있는 동안 머리 위를 빙글빙글
  const s = heroAt(story);
  if (s.dizzy > 0) {
    const h = wpos(hero.bob);
    for (let i = 0; i < 3 && si < STARS.length; i++) {
      const m = STARS[si++], a = story * 5 + (i / 3) * Math.PI * 2;
      m.position.set(h.x + Math.cos(a) * 0.28, h.y + 0.32 + Math.sin(a * 2) * 0.03, h.z + Math.sin(a) * 0.28);
      m.scale.setScalar(0.75 * smooth(s.dizzy * 3)); m.rotation.set(0, a, story * 4); m.visible = true;
    }
  }
}

// ============================================================
// 상태를 고양이에 입히기
// ============================================================
const qTilt = new THREE.Quaternion(), qYaw = new THREE.Quaternion(), Z = V(0, 0, 1), Y = V(0, 1, 0);
function apply(cat, s, tPose, real, who) {
  // 위치와 방향 (+ 쿠션 눌림)
  const p = s.pos.clone();
  if (s.on !== undefined) p.y -= dipOf(s.on, real);
  qYaw.setFromAxisAngle(Y, s.yaw);
  qTilt.setFromAxisAngle(Z, s.tilt || 0);
  cat.object.quaternion.copy(qTilt).multiply(qYaw);
  if (s.tilt && s.pivot) p.sub(s.pivot).applyQuaternion(qTilt).add(s.pivot);
  cat.object.position.copy(p);
  // 찌그러짐/늘어남 (부피는 대충 유지)
  const q = squashOf(who, real);
  cat.object.scale.set(S * (1 + q * 0.5), S * (1 - q), S * (1 + q * 0.5));
  // 자세
  cat.poseMix(s.mix);
  if (s.arms === 'reach') reachUp(cat, s.armW ?? 1, s.sway || 0);
  if (s.flail) {
    // 날아가는 동안 팔 허우적
    for (const [i, side] of ['l', 'r'].entries()) {
      const w = Math.sin(tPose * 22 + i * 2.1);
      aim(cat.B[`upperarm_${side}`], cat.B[`lowerarm_${side}`], V(0, 0.7 + 0.5 * w, 0).add(sideOf(cat, side)).addScaledVector(fwdOf(cat), 0.6 - 0.4 * w), s.flail * 0.85);
    }
  }
  if (s.grip && s.gripW) {
    const mid = handsMid(cat);
    cat.object.position.addScaledVector(s.grip.clone().sub(mid), s.gripW);
  }
  if (s.arms === 'ik' && (s.ikW ?? 1) > 0.01) {
    cat.object.updateMatrixWorld(true);
    const w = s.ikW ?? 1;
    for (const [i, side] of ['l', 'r'].entries()) {
      const tgt = s.hands[i].clone().add(V(0, 0, (i ? -1 : 1) * 0.13 * S));
      const pole = sideOf(cat, side).add(V(0, -0.6, 0)).addScaledVector(fwdOf(cat), -0.3);
      const bones = [cat.B[`upperarm_${side}`], cat.B[`lowerarm_${side}`]];
      const before = bones.map((b) => b.quaternion.clone());
      reachTo(cat, side, tgt, pole);
      if (w < 1) bones.forEach((b, j) => b.quaternion.copy(before[j].slerp(b.quaternion, w)));
    }
  }
  // 머리 출렁(몸보다 살짝 늦게), 귀 납작, 번쩍
  const h = hitOf(who, real);
  if (cat.doll) { cat.setHeadSquash(q); cat.earFlick(h); } else {
    cat.bob.position.y = -q * 0.12;
    cat.bob.scale.set(1 + q * 0.12, 1 - q * 0.18, 1 + q * 0.12);
    cat.ears.forEach((e, i) => { e.rotation.z = -0.9 * h; e.rotation.x = (i ? 1 : -1) * 0.5 * h; });
  }
  cat.flash(flashOf(who, real));
  cat.swish(tPose, s.grip ? 1.6 : 1);
}

// 매달린 자세에서 발밑 → 두 손 가운데를 한 번 잰 뒤 사건 목록을 만든다
apply(hero, { pos: V(0, 0, 0), yaw: R, mix: [['Swim_Idle_Loop', 0, 1]], arms: 'reach', armW: 1 }, 0, 0, 'none');
HAND_OFF = handsMid(hero).sub(hero.object.position);
buildEvents();

// ---------- 움직임 방식, 버튼 ----------
const MODES = { s12: { pos: 12, pose: 12 }, mix: { pos: 0, pose: 12 }, smooth: { pos: 0, pose: 0 } };
let mode = Q.get('mode') || 'mix';
const snap = (t, fps) => (fps ? Math.floor(t * fps) / fps : t);
function setMode(m) { mode = m; document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m)); }
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => spawnHero(b.dataset.cat)));
setMode(mode);
let slow = false;
document.getElementById('slow').addEventListener('click', (e) => { slow = !slow; e.currentTarget.setAttribute('aria-pressed', slow); });
const shakeBtn = document.getElementById('shake');
shakeBtn?.addEventListener('click', () => { shakeOn = !shakeOn; shakeBtn.setAttribute('aria-pressed', !shakeOn); });

// ---------- 카메라와 후처리 ----------
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.3, 80);
const post = createPost(renderer);
// ---------- 보는 방식: 펠트·퀼트(원래) ↔ 픽셀 스프라이트 ----------
let look = (Q.get('look') || (BG === 'quilt' ? 'felt' : 'sprite')) === 'sprite' ? 'sprite' : 'felt';
var sprite = createSpriteLook(renderer, scene, { orthoHeight: 2.8 });
sprite.prepare(scene);
// 스프라이트 모드: 배경 퀼트 벽은 한 톤 가라앉혀서 고양이가 떠 보이게
if (wall) {
  const cool = new THREE.Color('#5d6283');
  wall.group.traverse((o) => { const t = o.userData.toonMat; if (t && t.color && !t.userData.dimmed) { t.color.multiplyScalar(0.78).lerp(cool, 0.28); t.userData.dimmed = true; } });
}
const lookBtn = document.getElementById('look');
function setLook(l) {
  look = l;
  sprite.useToon(l === 'sprite');
  // 툰 재질은 주변광(환경맵)을 안 받으니, 그늘이 차가운 보랏빛이 되게 하늘빛을 바꿈
  hemi.color.set(l === 'sprite' ? (rock ? rock.T.hemi[0] : '#c9c2ff') : '#cfe0ff');
  hemi.groundColor.set(l === 'sprite' ? (rock ? rock.T.hemi[1] : '#9a7f9a') : '#8a6a50');
  hemi.intensity = l === 'sprite' ? 1.25 : 0.7;
  key.intensity = l === 'sprite' ? 2.6 : 3.4;
  key.color.set(l === 'sprite' && rock ? rock.T.key : '#ffdcae');
  if (lookBtn) lookBtn.textContent = l === 'sprite' ? '펠트·퀼트로 보기' : '픽셀 스프라이트로 보기';
  document.body.classList.toggle('sprite', l === 'sprite');
}
lookBtn?.addEventListener('click', () => setLook(look === 'sprite' ? 'felt' : 'sprite'));
setLook(look);
post.lens = 45;
const fxBtn = document.getElementById('fx');
const FX = { lens: post.lens, deep: post.deep };
fxBtn.addEventListener('click', () => {
  const on = post.deep === 0;
  post.lens = on ? FX.lens : 0; post.deep = on ? FX.deep : 0;
  fxBtn.textContent = on ? '효과 끄기' : '효과 켜기';
});
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  post.resize?.();
  sprite.resize();
});
/** 카메라는 고양이를 살짝 늦게 따라간다(지난 0.6초 위치의 평균). 화면이 세로로 길면(휴대폰) 더 멀리서 */
function camTarget(story) {
  const c = V(0, 0, 0);
  for (let i = 0; i < 8; i++) c.add(heroAt(story - i * 0.08).pos);
  c.multiplyScalar(1 / 8);
  c.x = Math.min(Math.max(c.x + 0.3, -5.6), 3.6);
  c.y = Math.min(Math.max(c.y, 0.2), 1.45);
  return c;
}

const nowEl = document.getElementById('now');
const fade = document.getElementById('fade');
const still = Q.get('clip');
let frame = 0, clock = 0, last = performance.now();
function tick() {
  const n = performance.now();
  clock += ((n - last) / 1000) * (slow ? 0.35 : 1); last = n;
  const real = window.__freezeT ?? clock;
  const M = MODES[mode];
  frame++;
  const rPos = snap(real, M.pos), rPose = snap(real, M.pose);
  const tPos = storyOf(rPos), tPose = storyOf(rPose);

  if (still || window.__still) {
    const w = window.__still || {};
    apply(hero, { mix: [[w.clip || still, +(w.t ?? Q.get('t') ?? 0), 1]], pos: at(L1, 0), yaw: +(w.yaw ?? Q.get('yaw') ?? R), arms: +(w.hang ?? Q.get('hang') ?? 0) ? 'reach' : null }, 0, -99, 'none');
    buddy.object.visible = false;
  } else {
    // 위치는 tPos, 자세는 tPose 시각으로 (섞기: 위치는 부드럽게, 자세만 1초에 12장)
    const a = heroAt(tPos), b = heroAt(tPose);
    apply(hero, { ...b, pos: a.pos, tilt: a.tilt, pivot: a.pivot }, tPose, rPos, 'hero');
    const c = buddyAt(tPos), d = buddyAt(tPose);
    apply(buddy, { ...d, pos: c.pos }, tPose, rPos, 'buddy');
    if (nowEl.textContent !== b.label) nowEl.textContent = b.label;
    LEDGES.forEach((L, i) => { if (L.rigid) return; const dp = dipOf(i, rPos); L.mesh.scale.y = 1 - dp / 0.36; L.mesh.position.y = L.y - 0.18 - dp / 2; });
    drawBursts(rPos, tPos);
    // 한 바퀴가 끝날 때 살짝 어두워졌다 밝아짐
    const edge = Math.min(tPos, END - tPos);
    if (fade) fade.style.opacity = String(1 - smooth(edge / 0.3));
  }
  fuzzFrame.value = Math.floor(rPose * (M.pose || 12));

  if (Q.get('zoom') || still || window.__still) {
    const h = hero.object.position, z = +(Q.get('zoom') || 3.2);
    camera.position.set(h.x + z * 0.25, h.y + 0.55, h.z + z);
    camera.up.set(0, 1, 0);
    camera.lookAt(h.x, h.y + 0.45, h.z);
  } else {
    const c = camTarget(tPos);
    const tr = shakeOn ? trauma(real) : 0, sh = tr * tr;
    const ox = 0.16 * sh * Math.sin(real * 51), oy = 0.12 * sh * Math.sin(real * 69 + 1);
    const far = Math.max(1, 1.25 / camera.aspect);   // 세로 화면이면 뒤로 물러나기
    camera.position.set(c.x + ox, c.y + 0.85 + oy, 4.7 * far);
    camera.up.set(0.06 * sh * Math.sin(real * 33), 1, 0).normalize();
    camera.lookAt(c.x + ox * 0.5, c.y + 0.5 + oy * 0.5, 0);
    const zf = 30 - 4 * zoomOf(real) * (shakeOn ? 1 : 0.3);
    if (Math.abs(camera.fov - zf) > 0.01) { camera.fov = zf; camera.updateProjectionMatrix(); }
  }
  if (look === 'sprite') {
    // 같은 카메라 방향으로 직교 카메라를 놓고 픽셀 칸에 맞춤 → 고양이·효과도 픽셀 칸에
    const tgt = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(4).add(camera.position);
    sprite.placeCamera(tgt, tgt.clone().sub(camera.position).normalize());
    sprite.snap(hero.object); sprite.snap(buddy.object);
    for (const m of [...PUFFS, ...STARS]) if (m.visible) sprite.snap(m);
    sprite.render();
    return;
  }
  post.develop.uTime.value = frame;
  post.render(scene, camera, camera.position.distanceTo(hero.object.position));
}
await renderer.compileAsync(scene, camera);
document.getElementById('loading').remove();
renderer.setAnimationLoop(tick);
window.__ready = true;
window.__cat = { heroAt, get END() { return END; }, get LOOP() { return LOOP; }, get EVENTS() { return EVENTS; }, storyOf, realOf, SEG, get hero() { return hero; }, buddy };
