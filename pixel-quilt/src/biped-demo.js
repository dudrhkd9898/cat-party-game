// 두 발 고양이 동작 시안: 원본 인형 방식(보이지 않는 뼈대 + 솜 넣은 천 부품)으로 만든 2등신 펠트 고양이가
// 퀼트 절벽에서 서기 → 점프 → 매달리기 → 오르기 → 냥펀치 → 맞고 추락 → 일어나기를 보여 준다.
// 동작 데이터: Quaternius Universal Animation Library 1·2 (CC0)
// 주소 옵션: ?mode=s12|mix|smooth  ?clip=이름&t=초 (한 자세만 멈춰서 보기, 확인용)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createFabrics } from './from-quilt/fabric.js';
import { createPost } from './from-quilt/post.js';
import { sewQuilt } from './from-quilt/quilt.js';
import { stuffedBox, createStitches, cast, fuzzFrame } from './from-quilt/sew.js';
import { noise } from './from-quilt/noise.js';
import { loadCatRig, makeBipedCat } from './felt-biped.js';
import { CATS } from './felt-cat.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = new URLSearchParams(location.search);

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

// ---------- 퀼트 절벽 (퀼트를 세워서 벽으로) ----------
const wall = sewQuilt(fabrics, { w: 12, d: 8, s: 0.8, nx: 15, nz: 10 }, (x, z) => 0.16 + 0.08 * noise(x / 1.7 + 4, z / 1.7), { uneven: true, seed: 7 });
wall.group.rotation.x = Math.PI / 2;
wall.group.traverse((o) => { if (o.isMesh && o.material.color) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.72); } });
wall.group.position.set(0, 2.2, -1.25);
scene.add(wall.group);

// ---------- 쿠션 발판: 왼쪽 아래 → 가운데 → 오른쪽 위(높아서 매달려 올라야 함) ----------
const LW = 1.55;
const LEDGES = [[-3.0, 0.0], [-1.0, 0.55], [1.15, 1.5]].map(([x, y]) => V(x, y, 0.15));
const prints = [['gingham', ['#c2473d']], ['dots', ['#27405e']], ['plaid', ['#7fa262', '#3f6f4c', '#e7d27a']]];
const ledgeSt = createStitches(fabrics.thread(), 0.01);
LEDGES.forEach((top, i) => {
  const [print, args] = prints[i];
  const box = cast(new THREE.Mesh(stuffedBox(LW, 0.36, 1.9, 0.08), fabrics.cotton(print, args, { size: 0.9 })));
  box.position.set(top.x, top.y - 0.18, -0.15);
  scene.add(box);
  ledgeSt.run(V(top.x - 0.66, top.y + 0.03, 0.72), V(top.x + 0.66, top.y + 0.03, 0.72), { every: 0.12, long: 0.07, colour: '#efe6d2' });
});
scene.add(ledgeSt.build());

// ---------- 빛 ----------
const key = new THREE.DirectionalLight('#ffdcae', 3.4);
key.position.set(6, 9, 8);
key.target.position.set(0, 1.2, 0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -4, near: 2, far: 30 });
key.shadow.camera.updateProjectionMatrix();
key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02;
scene.add(key, key.target, new THREE.HemisphereLight('#cfe0ff', '#8a6a50', 0.7));

// ---------- 고양이 ----------
const S = 0.78;   // 인형 크기 (키 약 1)
const rig = await loadCatRig();
let hero = null;
function spawnHero(kind) {
  if (hero) scene.remove(hero.object);
  hero = makeBipedCat(fabrics, rig, kind);
  hero.object.scale.setScalar(S);
  scene.add(hero.object);
  document.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === kind));
}
spawnHero(Q.get('cat') || 'cheese');
const buddy = makeBipedCat(fabrics, rig, 'tux');
buddy.object.scale.setScalar(S);
scene.add(buddy.object);

// ---------- 매달리기 자세: 원본 묶음에 없어서, 점프 중 자세에서 팔만 머리 위로 뻗게 고친다 ----------
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qp = new THREE.Quaternion();
const va = new THREE.Vector3(), vb = new THREE.Vector3();
/** 뼈 bone이 가리키는 쪽(bone → child)을 세상 기준 방향 dir로 돌린다 */
function aim(bone, child, dir, k = 1) {
  bone.updateWorldMatrix(true, true);
  va.setFromMatrixPosition(bone.matrixWorld); vb.setFromMatrixPosition(child.matrixWorld);
  const now = vb.sub(va).normalize();
  qa.setFromUnitVectors(now, dir.clone().normalize());
  if (k < 1) qa.slerp(qb.identity(), 1 - k);
  bone.getWorldQuaternion(qb);
  bone.parent.getWorldQuaternion(qp);
  bone.quaternion.copy(qp.invert().multiply(qa).multiply(qb));
}
/** 두 팔을 위(조금 앞)로 뻗어 발판 끝을 잡은 자세로 */
function reachUp(cat, k = 1, sway = 0) {
  const f = new THREE.Vector3(0, 0, 1).applyQuaternion(cat.object.quaternion);   // 고양이 앞쪽
  const side = new THREE.Vector3(1, 0, 0).applyQuaternion(cat.object.quaternion);
  for (const s of ['l', 'r']) {
    // 머리가 커서 팔이 머리 위로는 못 간다: 머리 양옆으로 비스듬히 위로
    const up = V(0, 1, 0).addScaledVector(f, 0.35 + sway * 0.12).addScaledVector(side, (s === 'l' ? 1 : -1) * 1.0);
    aim(cat.B[`upperarm_${s}`], cat.B[`lowerarm_${s}`], up, k);
    aim(cat.B[`lowerarm_${s}`], cat.B[`hand_${s}`], up, k);
  }
}

// ---------- 동작 순서 (한 바퀴) ----------
// 각 구간: [길이(초), (u: 구간 안 시각) => { clip, ct(동작 시각), pos(발밑), yaw, hang, sway }]
const R = Math.PI / 2, L = -Math.PI / 2;           // 오른쪽(+x)을 봄 / 왼쪽을 봄
const smooth = (x) => x * x * (3 - 2 * x);
const top = (i, dx = 0) => LEDGES[i].clone().add(V(dx, 0, 0));
const arc = (a, b, k, h) => a.clone().lerp(b, k).add(V(0, h * 4 * k * (1 - k), 0));
const HANG_DROP = 0.9 * S;                          // 매달렸을 때 발밑이 발판 윗면보다 이만큼 아래
const hangAt = top(2, -LW / 2 - 0.28 * S).add(V(0, -HANG_DROP, 0));
const climbEnd = top(2, -0.45);

const HERO = [
  [1.8, (u) => ({ clip: 'Idle_Loop', ct: u, pos: top(0, -0.2), yaw: R, label: '서 있기' })],
  [0.55, (u) => ({ clip: 'Jump_Start', ct: u, pos: top(0, -0.2), yaw: R, label: '점프' })],
  [0.6, (u) => ({ clip: 'Jump_Loop', ct: u, pos: arc(top(0, -0.2), top(1, -0.35), u / 0.6, 0.7), yaw: R, label: '점프' })],
  [0.7, (u) => ({ clip: 'Jump_Land', ct: u * 1.2, pos: top(1, -0.35), yaw: R, label: '착지' })],
  [0.5, (u) => ({ clip: 'Idle_Loop', ct: u, pos: top(1, -0.35), yaw: R, label: '숨 고르기' })],
  [0.5, (u) => ({ clip: 'Jump_Start', ct: u, pos: top(1, -0.35), yaw: R, label: '점프해서 매달리기' })],
  [0.5, (u) => ({ clip: 'Jump_Loop', ct: u, pos: arc(top(1, -0.35), hangAt, smooth(u / 0.5), 0.5), yaw: R, hang: smooth(u / 0.5), label: '점프해서 매달리기' })],
  [1.6, (u) => ({ clip: 'Swim_Idle_Loop', ct: u * 0.9, pos: hangAt, yaw: R, hang: 1, sway: Math.sin(u * 4), label: '매달리기 (버둥버둥)' })],
  [0.95, (u) => {
    // 오르기: 원본 동작(1m 오르기)의 몸 이동을 우리 발판 높이에 맞춰 늘이고 줄인다
    const k = u / 0.95, d = hero.motion.ClimbUp_1m_RM, dur = rig.clips.ClimbUp_1m_RM.duration;
    const m = d(k * dur), end = d(dur);
    const pos = hangAt.clone().add(V((climbEnd.x - hangAt.x) * (m.z / end.z), (climbEnd.y - hangAt.y) * (m.y / end.y), 0));
    return { clip: 'ClimbUp_1m_RM', ct: k * dur, pos, yaw: R, hang: Math.max(0, 1 - k * 3), label: '기어오르기' };
  }],
  [0.6, (u) => ({ clip: 'Idle_Loop', ct: u, pos: climbEnd, yaw: R, label: '도착' })],
  [0.87, (u) => ({ clip: 'Punch_Jab', ct: u, pos: climbEnd, yaw: R, label: '냥펀치!' })],
  [0.9, (u) => ({ clip: 'Idle_Loop', ct: u, pos: climbEnd, yaw: R, label: '반격을…' })],
  [0.6, (u) => ({ clip: 'Hit_Knockback', ct: u * 1.2, pos: arc(climbEnd, top(2, -0.75), u / 0.6, 0.12), yaw: R, label: '맞았다' })],
  [0.9, (u) => {
    const k = u / 0.9;
    return { clip: 'Swim_Idle_Loop', ct: u * 2, pos: arc(top(2, -0.75), top(1, 0.1), k * k, 0.35), yaw: R, hang: 0.6, sway: Math.sin(u * 14), label: '추락!' };
  }],
  [1.05, (u) => ({ clip: 'Death01', ct: 1.35 + u, pos: top(1, 0.1), yaw: R, label: '철퍼덕' })],
  [1.53, (u) => ({ clip: 'LayToIdle', ct: u, pos: top(1, 0.1), yaw: R, label: '일어나기' })],
  [1.4, (u) => ({ clip: 'Idle_Loop', ct: u, pos: top(1, 0.1), yaw: R, label: '다시 도전' })],
];
const END = HERO.reduce((a, [d]) => a + d, 0);
const startOf = (i) => HERO.slice(0, i).reduce((a, [d]) => a + d, 0);
const T_PUNCH = startOf(10), T_HOOK = startOf(11) + 0.35;

function heroAt(t) {
  let u = ((t % END) + END) % END;
  for (const [d, f] of HERO) { if (u < d) return f(u); u -= d; }
  return HERO.at(-1)[1](0);
}
/** 턱시도: 꼭대기에서 기다리다가 냥펀치를 맞고, 반격하고, 춤춘다 */
function buddyAt(t) {
  const u = ((t % END) + END) % END, pos = top(2, 0.55);
  if (u < T_PUNCH + 0.3) return { clip: 'Idle_FoldArms_Loop', ct: u, pos, yaw: L };
  if (u < T_PUNCH + 0.75) return { clip: 'Hit_Chest', ct: (u - T_PUNCH - 0.3) * 0.8, pos, yaw: L };
  if (u < T_HOOK) return { clip: 'Idle_Loop', ct: u, pos, yaw: L };
  if (u < T_HOOK + 0.6) return { clip: 'Melee_Hook', ct: (u - T_HOOK) * 0.8, pos, yaw: L };
  return { clip: 'Dance_Loop', ct: u, pos, yaw: L };
}

function apply(cat, s, tPose) {
  cat.object.position.copy(s.pos);
  cat.object.rotation.y = s.yaw;
  cat.pose(s.clip, s.ct, true);
  if (s.hang) reachUp(cat, s.hang, s.sway || 0);
  cat.swish(tPose, s.hang ? 1.6 : 1);
}

// ---------- 움직임 방식 ----------
const MODES = { s12: { pos: 12, pose: 12 }, mix: { pos: 0, pose: 12 }, smooth: { pos: 0, pose: 0 } };
let mode = Q.get('mode') || 'mix';
const snap = (t, fps) => (fps ? Math.floor(t * fps) / fps : t);
function setMode(m) { mode = m; document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m)); }
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => spawnHero(b.dataset.cat)));
setMode(mode);
let slow = false;
document.getElementById('slow').addEventListener('click', (e) => { slow = !slow; e.currentTarget.setAttribute('aria-pressed', slow); });

// ---------- 카메라와 후처리 ----------
const camera = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 0.3, 80);
const post = createPost(renderer);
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
  post.resize();
});

const nowEl = document.getElementById('now');
const still = Q.get('clip');
let frame = 0, clock = 0, last = performance.now();
function tick() {
  const n = performance.now();
  clock += ((n - last) / 1000) * (slow ? 0.35 : 1); last = n;
  const t = window.__freezeT ?? clock;
  const M = MODES[mode];
  frame++;
  const tPos = snap(t, M.pos), tPose = snap(t, M.pose);

  if (still) {
    // 확인용: 한 동작의 한 순간
    apply(hero, { clip: still, ct: +(Q.get('t') || 0), pos: top(1, 0), yaw: +(Q.get('yaw') ?? R), hang: +(Q.get('hang') || 0) }, 0);
    buddy.object.visible = false;
  } else {
    // 위치는 tPos, 자세는 tPose 시각으로 (섞기: 위치는 부드럽게, 자세만 1초에 12장)
    const a = heroAt(tPos), b = heroAt(tPose);
    apply(hero, { ...b, pos: a.pos }, tPose);
    const c = buddyAt(tPos), d = buddyAt(tPose);
    apply(buddy, { ...d, pos: c.pos }, tPose);
    if (nowEl.textContent !== b.label) nowEl.textContent = b.label;
  }
  fuzzFrame.value = Math.floor(tPose * (M.pose || 12));

  if (Q.get('zoom')) {
    // 확인용: 고양이 가까이
    const h = hero.object.position, z = +Q.get('zoom');
    camera.position.set(h.x + z * 0.25, h.y + 0.55, h.z + z);
    camera.lookAt(h.x, h.y + 0.45, h.z);
  } else {
    camera.position.set(0.0, 2.35, 8.6);
    camera.lookAt(0.0, 1.3, 0);
  }
  post.develop.uTime.value = frame;
  post.render(scene, camera, camera.position.distanceTo(hero.object.position));
}
await renderer.compileAsync(scene, camera);
document.getElementById('loading').remove();
renderer.setAnimationLoop(tick);
window.__ready = true;
window.__cat = { heroAt, END, get hero() { return hero; }, buddy, CATS };
