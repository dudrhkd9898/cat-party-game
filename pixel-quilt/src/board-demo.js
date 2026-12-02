// 말판 시안 (2026-12-02): 산 모양 지도 → 확대 → 주사위 → 칸마다 깡총 점프 → 갈림길 고르기 → 체력 바닥나면 매달렸다 추락
// 횡스크롤이 아니라 "말판 위 말이 칸을 따라 움직이는" 느낌. 걷거나 뛰지 않고 점프로만 이동한다.
// 그리기: 픽셀 스프라이트(sprite-look.js). 모든 모습은 "시각 → 모습"이라 window.__freezeT로 멈춰 찍을 수 있다.
import * as THREE from 'three';
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig, makeFeltDoll, DOLL_KINDS } from './felt-doll.js';
import { createSpriteLook } from './sprite-look.js';
import { makeBoard, buildBoardWorld, costOf, STONE_Z, rnd } from './rock-board.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const Q = new URLSearchParams(location.search);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('view').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const fabrics = createFabrics();
const board = makeBoard(3);
const N = board.nodes;
const world = await buildBoardWorld(scene, board);

// ---------- 빛 (그늘은 차가운 보랏빛) ----------
const key = new THREE.DirectionalLight('#fff1de', 2.6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
const hemi = new THREE.HemisphereLight('#c9c2ff', '#8f8a70', 1.25);
scene.add(key, key.target, hemi);

// ---------- 고양이 4마리 ----------
const S = 0.78;
const rig = await loadDollRig();
const KINDS = ['cheese', 'mack', 'berry', 'tux'];
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const OFF = { cheese: -0.12, mack: 0.14, berry: -0.04, tux: 0.06 };
const cats = {};
KINDS.forEach((k, i) => {
  const c = makeFeltDoll(fabrics, rig, k);
  c.object.userData.spriteId = 9001 + i;
  scene.add(c.object);
  // 지도에서 보이는 표시 핀 (플레이어 색)
  const pin = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: COLOR[k] }));
  pin.userData.spriteId = 9101 + i;
  scene.add(pin);
  cats[k] = { ...c, pin, kind: k };
});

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
// 연출 대본 만들기 (시간 순서대로 쌓기)
// ============================================================
const nodePos = (id, k) => V(N[id].x + OFF[k], N[id].y, STONE_Z);
const camKeys = [];            // {t, x, y, h, stepped}
const catSegs = Object.fromEntries(KINDS.map((k) => [k, []]));
const ui = { banner: [], dice: [], fork: [], toast: [], stam: [], turn: [] };
const EV = [];                 // 효과: {t, kind, who, amp, pos}
const revealAt = new Array(N.length).fill(Infinity);
let T = 0;
const MAP = { x: 0, y: board.top * 0.5 + 0.6, h: board.top + 5.5 };
const close = (id) => ({ x: N[id].x * 0.7, y: N[id].y + 1.1, h: 4.6 });
const camTo = (dur, v, stepped = false) => { camKeys.push({ t: T + dur, d: dur, ...v, stepped }); };
const camAt = (v) => camKeys.push({ t: T, ...v });

// 시작 자리
const forkId = N.find((n) => n.fork).id;
const cheeseStart = N[forkId].prev[0];
const rests = N.filter((n) => n.type === 'rest').map((n) => n.id);
const tuxRest = rests[2];
const tuxStart = N[tuxRest].next[0];
const pos0 = { cheese: cheeseStart, mack: N[cheeseStart].prev[0], berry: N[N[N[cheeseStart].prev[0]].prev[0]].prev[0], tux: tuxStart };
for (const k of KINDS) catSegs[k].push({ t0: 0, t1: Infinity, kind: 'idle', node: pos0[k] });
// 처음 보이는 칸: 턱시도가 지나온 길(갈림길 왼쪽) + 각자 위로 2칸
function walkUp(id, n, pick = 0) { const out = []; for (let i = 0; i < n && N[id].next.length; i++) { id = N[id].next[Math.min(pick, N[id].next.length - 1)]; out.push(id); } return out; }
const rightBranch = walkUp(N[forkId].next[1], 2).concat([N[forkId].next[1]]);
for (const n of N) if (n.y <= N[tuxStart].y + 0.01 && !rightBranch.includes(n.id)) revealAt[n.id] = 0;
for (const k of KINDS) for (const id of walkUp(pos0[k], 2)) revealAt[id] = 0;
const reveal = (ids, t) => { for (const id of ids) revealAt[id] = Math.min(revealAt[id], t); };
const stamTL = Object.fromEntries(KINDS.map((k) => [k, [{ t: 0, v: 0 }]]));
const setStam = (k, v, t = T) => stamTL[k].push({ t, v });

/** 한 칸 깡총 */
const HOP = 0.74;
function hop(k, from, to) {
  catSegs[k].push({ t0: T, t1: T + HOP, kind: 'hop', from, to });
  EV.push({ t: T + 0.16, kind: 'stretch', who: k, amp: 0.14 }, { t: T + 0.16, kind: 'puff', pos: nodePos(from, k), n: 3, size: 0.6 });
  EV.push({ t: T + HOP - 0.17, kind: 'land', who: k, amp: 0.16 }, { t: T + HOP - 0.17, kind: 'puff', pos: nodePos(to, k), n: 4, size: 0.7 });
  T += HOP;
  catSegs[k].push({ t0: T, t1: Infinity, kind: 'idle', node: to });
  reveal(walkUp(to, 2), T - 0.3);
  reveal([to], T - 0.4);
}

// ---------- 차례 1: 치즈 (주사위 3, 갈림길에서 오른쪽, 상자 칸 도착) ----------
camAt(MAP);
ui.banner.push({ t0: 0.2, t1: 2.2, text: '3라운드 · 치즈 차례', sub: '미니게임 1등 · 체력 7' });
T = 2.0;
camTo(1.0, close(cheeseStart), true); T += 1.0;
setStam('cheese', 7, T - 0.6);
ui.turn.push({ t0: T - 0.6, t1: Infinity, who: 'cheese' });
ui.dice.push({ t0: T + 0.1, t1: T + 1.9, value: 3, settle: T + 1.0, who: 'cheese' });
T += 1.6;
let stam = 7, at = cheeseStart;
ui.dice.push({ t0: T, t1: Infinity, value: 3, left: [3, 2, 1, 0], who: 'cheese', counter: true, start: T });
const hopsDone = [];
// 1칸: 갈림길 칸으로
{ const to = forkId; const c = costOf(N[at], N[to]); ui.toast.push({ t0: T + 0.1, t1: T + 0.9, text: `-${c}`, node: at, who: 'cheese' }); hop('cheese', at, to); stam -= c; setStam('cheese', stam, T - 0.5); at = to; hopsDone.push(T); camTo(0.6, close(at)); }
// 갈림길: 갈래마다 첫 칸이 보이고, 휴대폰에서 5초 안에 고름
reveal(N[forkId].next, T);
ui.fork.push({ t0: T + 0.15, t1: T + 2.3, node: forkId, choice: 1, decide: T + 1.85 });
T += 2.4;
for (const pick of [1, 0]) {
  const to = N[at].next[Math.min(pick, N[at].next.length - 1)];
  const c = costOf(N[at], N[to]);
  ui.toast.push({ t0: T + 0.1, t1: T + 0.9, text: `-${c}`, node: at, who: 'cheese' });
  hop('cheese', at, to); stam -= c; setStam('cheese', stam, T - 0.5); at = to; hopsDone.push(T);
  camTo(0.5, close(at));
}
ui.dice[1].hops = hopsDone.slice();
// 상자 칸 도착
if (N[at].type === 'box') ui.toast.push({ t0: T + 0.1, t1: T + 1.6, text: '골판지 상자!', node: at, who: 'cheese', big: true });
EV.push({ t: T + 0.12, kind: 'shake', amp: 0.18 });
T += 1.6;
ui.turn.push({ t0: T, t1: Infinity, who: null });
camTo(1.0, MAP, true); T += 1.0;

// ---------- 차례 2: 턱시도 (주사위 5, 체력 부족 → 매달렸다 휴식 바위로 추락) ----------
ui.banner.push({ t0: T, t1: T + 1.9, text: '턱시도 차례', sub: '미니게임 4등 · 체력 3' });
T += 1.7;
camTo(1.0, close(tuxStart), true); T += 1.0;
ui.turn.push({ t0: T - 0.6, t1: Infinity, who: 'tux' });
stam = 3; at = tuxStart; setStam('tux', stam, T - 0.6);
ui.dice.push({ t0: T + 0.1, t1: T + 1.9, value: 5, settle: T + 1.0, who: 'tux' });
T += 1.6;
const tuxHops = [];
ui.dice.push({ t0: T, t1: Infinity, value: 5, who: 'tux', counter: true, start: T });
let fellAt = null;
for (let i = 0; i < 5; i++) {
  const to = N[at].next[0];
  const c = costOf(N[at], N[to]);
  if (c > stam) {
    // 체력이 모자람: 뛰어오르지만 돌 끝에 겨우 매달림 → 버티다 → 휴식 바위로 추락
    ui.toast.push({ t0: T, t1: T + 1.2, text: '체력이 없어!', node: at, who: 'tux', big: true });
    catSegs.tux.push({ t0: T, t1: T + 0.5, kind: 'leap', from: at, to });
    EV.push({ t: T + 0.12, kind: 'stretch', who: 'tux', amp: 0.14 });
    T += 0.5;
    catSegs.tux.push({ t0: T, t1: T + 1.9, kind: 'hang', to });
    EV.push({ t: T, kind: 'grab', who: 'tux', amp: 0.12 }, { t: T, kind: 'shake', amp: 0.12 });
    camTo(0.4, { ...close(to), y: N[to].y + 0.4 });
    ui.toast.push({ t0: T + 0.7, t1: T + 1.8, text: '으으…', node: to, who: 'tux' });
    T += 1.9;
    const dur = 0.35 + (N[to].y - N[tuxRest].y) * 0.07;
    catSegs.tux.push({ t0: T, t1: T + dur, kind: 'fall', from: to, to: tuxRest });
    camTo(dur, close(tuxRest));
    T += dur;
    fellAt = T;
    EV.push({ t: T, kind: 'land', who: 'tux', amp: 0.24 }, { t: T, kind: 'puff', pos: nodePos(tuxRest, 'tux'), n: 12, size: 1.2 }, { t: T, kind: 'shake', amp: 0.5 });
    catSegs.tux.push({ t0: T, t1: T + 1.0, kind: 'lie', node: tuxRest });
    ui.toast.push({ t0: T + 0.2, t1: T + 2.4, text: '휴식 바위로 추락!', node: tuxRest, who: 'tux', big: true });
    T += 1.0;
    catSegs.tux.push({ t0: T, t1: T + 1.53, kind: 'getup', node: tuxRest });
    T += 1.53;
    catSegs.tux.push({ t0: T, t1: Infinity, kind: 'idle', node: tuxRest });
    break;
  }
  ui.toast.push({ t0: T + 0.1, t1: T + 0.9, text: `-${c}`, node: at, who: 'tux' });
  hop('tux', at, to); stam -= c; setStam('tux', stam, T - 0.5); at = to; tuxHops.push(T);
  camTo(0.5, close(at));
}
ui.dice[3].hops = tuxHops;
T += 0.6;
ui.turn.push({ t0: T, t1: Infinity, who: null });
camTo(1.0, MAP, true); T += 1.0;
T += 1.2;
const LOOP = T;
camKeys.sort((a, b) => a.t - b.t);

// ============================================================
// 시각 → 모습
// ============================================================
function camAtTime(t) {
  let a = camKeys[0];
  for (let i = 1; i < camKeys.length; i++) {
    const b = camKeys[i];
    if (t < b.t) {
      // 열쇠 b의 시각 b.t에 도착하도록 b.d초 동안 이동 (그 전엔 a에 머묾). 확대·축소는 계단식
      const d = Math.max(0.01, b.d || 0.6);
      let k = clamp01((t - (b.t - d)) / d);
      if (b.stepped) k = Math.round(smooth(k) * 7) / 7;     // 계단식 확대·축소 (7단계)
      else k = smooth(k);
      // 높이는 배율이라 로그로 섞어야 고르게 느껴짐
      return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), h: Math.exp(lerp(Math.log(a.h), Math.log(b.h), k)) };
    }
    a = b;
  }
  return a;
}
const segAt = (k, t) => { const L = catSegs[k]; for (let i = L.length - 1; i >= 0; i--) if (t >= L[i].t0) return L[i]; return L[0]; };
let HAND_OFF = null;
const hangGrip = (to) => V(N[to].x, N[to].y - 0.06, STONE_Z + 0.36);

/** 효과 스프링: 착지 납작, 뛸 때 길쭉 */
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
  if (s.kind === 'idle') { pos = nodePos(s.node, k); mix = [['Idle_Loop', t + KINDS.indexOf(k) * 0.7, 1]]; }
  else if (s.kind === 'hop' || s.kind === 'leap') {
    const a = nodePos(s.from, k), b = s.kind === 'leap' ? hangGrip(s.to).sub(HAND_OFF) : nodePos(s.to, k);
    const dx = b.x - a.x;
    yaw = Math.sign(dx) * 0.75 * Math.sin(Math.PI * clamp01(u / (s.t1 - s.t0)));
    const crouch = 0.17, air = s.kind === 'leap' ? 0.33 : 0.4;
    if (u < crouch) { pos = a; mix = [['Idle_Loop', t, clamp01(1 - u / 0.08)], ['Jump_Start', 0.3 + u * 1.6, clamp01(u / 0.08)]]; }
    else if (u < crouch + air) {
      const q = (u - crouch) / air;
      const h = Math.max(0.35, b.y - a.y + 0.35);
      pos = a.clone().lerp(b, q);
      pos.y = lerp(a.y, b.y, q) + h * 4 * q * (1 - q) * 0.55;
      mix = [['Jump_Loop', q * 0.5, 1]];
      if (s.kind === 'leap') { hang = smooth(q * 1.3); }
    } else { pos = b; mix = [['Jump_Land', 0.05 + (u - crouch - air) * 1.4, 1 - clamp01((u - crouch - air - 0.12) / 0.1)], ['Idle_Loop', t, clamp01((u - crouch - air - 0.12) / 0.1)]]; if (s.kind === 'leap') hang = 1; }
  } else if (s.kind === 'hang') {
    const g = hangGrip(s.to);
    sway = 0.3 * Math.exp(-2.2 * u) * Math.sin(u * 7.5) + 0.04 * Math.sin(u * 3.1);
    pos = g.clone().sub(HAND_OFF);
    mix = [['Swim_Idle_Loop', u * (1.1 + u * 0.4), 1]];
    hang = 1; tilt = sway;
    // 마지막엔 손이 미끄러짐
    if (u > (s.t1 - s.t0) - 0.25) pos.y -= (u - (s.t1 - s.t0) + 0.25) * 0.5;
  } else if (s.kind === 'fall') {
    const q = clamp01(u / (s.t1 - s.t0));
    const a = hangGrip(s.from).sub(HAND_OFF), b = nodePos(s.to, k);
    pos = V(lerp(a.x, b.x, q), lerp(a.y, b.y, q * q), lerp(a.z, b.z, q));
    mix = [['Hit_Knockback', lerp(0.05, 0.3, q), 1]];
    flail = 1 - q; tilt = -Math.sin(Math.PI * q) * 0.6;
  } else if (s.kind === 'lie') {
    const q = clamp01(u / 0.4);
    pos = nodePos(s.node, k).add(V(0, 0.12 * Math.abs(Math.sin(Math.PI * clamp01(q * 1.25))) * (1 - q), 0));
    mix = [['Hit_Knockback', lerp(0.3, 0.82, easeOut(q * 1.6)), 1]]; dizzy = 1;
  } else if (s.kind === 'getup') {
    pos = nodePos(s.node, k);
    mix = [['Hit_Knockback', 0.82, clamp01(1 - u / 0.2)], ['LayToIdle', u, clamp01(u / 0.2)]]; dizzy = 1 - u / 1.53;
  }
  // 적용
  const o = cat.object;
  const qY = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), qT = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), tilt);
  o.quaternion.copy(qT).multiply(qY);
  o.position.copy(pos);
  const q = squashOf(k, t);
  o.scale.set(S * (1 + q * 0.5), S * (1 - q), S * (1 + q * 0.5));
  cat.poseMix(mix.map(([nm, tt, w]) => [nm, Math.floor(tt * 12) / 12, w]));   // 자세만 1초에 12장 (스톱모션 맛)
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
const puffGeo = new THREE.IcosahedronGeometry(0.05, 0);
const PUFFS = Array.from({ length: 60 }, (_, i) => { const m = new THREE.Mesh(puffGeo, puffMat[i % 3]); m.visible = false; scene.add(m); return m; });
const starShape = new THREE.Shape();
for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.035 : 0.085, a = (i / 10) * Math.PI * 2 + Math.PI / 2; if (i) starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.02, bevelEnabled: false }); starGeo.center();
const STARS = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: '#FFD23F' })); m.visible = false; scene.add(m); return m; });
function drawBursts(t, dizzyPos, dizzy) {
  let pi = 0;
  for (const m of PUFFS) m.visible = false;
  EV.forEach((e, ei) => {
    if (e.kind !== 'puff') return;
    const d = t - e.t; if (d < 0 || d > 0.6) return;
    for (let i = 0; i < e.n && pi < PUFFS.length; i++) {
      const m = PUFFS[pi++], k = easeOut(d / 0.6), dir = Math.cos(rnd(i, ei) * Math.PI);
      m.position.set(e.pos.x + dir * 0.4 * k, e.pos.y + 0.03 + (0.08 + rnd(i, ei + 5) * 0.15) * k, e.pos.z + 0.15);
      const sz = e.size * (0.7 + rnd(i, ei + 2) * 0.7) * Math.min(1, d / 0.08) * (1 - smooth((d - 0.25) / 0.35));
      m.scale.setScalar(Math.max(0.001, sz)); m.visible = sz > 0.02;
    }
  });
  STARS.forEach((m, i) => {
    m.visible = dizzy > 0.02;
    if (!m.visible) return;
    const a = t * 5 + (i / 3) * Math.PI * 2;
    m.position.set(dizzyPos.x + Math.cos(a) * 0.28, dizzyPos.y + 1.15, dizzyPos.z + Math.sin(a) * 0.28);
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
  // 차례 표시와 체력
  let turn = null; for (const x of ui.turn) if (t >= x.t0) turn = x.who;
  panel.querySelectorAll('.row').forEach((r) => {
    const k = r.dataset.k, v = stamAt(k, t), on = k === turn;
    r.classList.toggle('on', on);
    r.querySelector('.pips').innerHTML = on ? Array.from({ length: Math.max(v, 0) }, () => '<s></s>').join('') + Array.from({ length: Math.max(0, (k === 'tux' ? 3 : 7) - v) }, () => '<s class="e"></s>').join('') : '';
  });
  // 주사위
  const d = [...ui.dice].reverse().find((x) => t >= x.t0 && t < x.t1 && (x.counter ? turn === x.who : true));
  const die = $('dice');
  if (d && !d.counter) {
    die.style.opacity = '1';
    const rolling = t < d.settle;
    die.textContent = rolling ? String(1 + Math.floor(rnd(Math.floor(t * 14), 5) * 6)) : String(d.value);
    const pop = rolling ? 1 : 1 + 0.35 * Math.exp(-8 * (t - d.settle)) * Math.cos((t - d.settle) * 20);
    die.style.transform = `translateX(-50%) scale(${pop}) rotate(${rolling ? (rnd(Math.floor(t * 14), 9) - 0.5) * 30 : 0}deg)`;
    die.className = rolling ? 'roll' : '';
    $('left').style.opacity = '0';
  } else if (d && d.counter) {
    die.style.opacity = '0';
    const done = (d.hops || []).filter((h) => t >= h).length;
    const left = d.value - done;
    $('left').style.opacity = left > 0 && t < (d.hops?.at(-1) ?? Infinity) + 0.6 ? '1' : '0';
    $('left').textContent = `남은 칸 ${left}`;
  } else { die.style.opacity = '0'; $('left').style.opacity = '0'; }
  // 갈림길 화살표
  const f = ui.fork.find((x) => t >= x.t0 && t < x.t1);
  const fk = $('fork');
  fk.style.display = f ? 'block' : 'none';
  if (f) {
    const opts = N[f.node].next;
    fk.querySelectorAll('.arrow').forEach((el, i) => {
      const p = sprite.toScreen(V(N[opts[i]].x, N[opts[i]].y + 0.95, STONE_Z));
      el.style.left = `${p[0]}px`; el.style.top = `${p[1]}px`;
      const chosen = t >= f.decide;
      el.classList.toggle('pick', chosen && i === f.choice);
      el.style.opacity = chosen && i !== f.choice ? '0.25' : '1';
    });
    const secs = Math.max(0, 5 - Math.floor((t - f.t0) / (f.decide - f.t0) * 4));
    fk.querySelector('.ask').textContent = t >= f.decide ? '오른쪽 길로!' : `갈림길! 휴대폰에서 고르는 중… ${secs}`;
  }
  // 떠오르는 글자 (-2, 골판지 상자!, 추락!)
  const tl = $('toasts'); let html = '';
  for (const x of ui.toast) {
    if (t < x.t0 || t >= x.t1) continue;
    const q = (t - x.t0) / (x.t1 - x.t0);
    const base = x.who && segAt(x.who, t).kind !== 'idle' ? cats[x.who].object.position : V(N[x.node].x, N[x.node].y, STONE_Z);
    const p = sprite.toScreen(V(base.x, base.y + 1.25 + q * 0.4, STONE_Z));
    html += `<div class="toast ${x.big ? 'big' : ''}" style="left:${p[0]}px;top:${p[1]}px;opacity:${Math.min(1, (1 - q) * 4)}">${x.text}</div>`;
  }
  tl.innerHTML = html;
}

// ============================================================
// 그리기
// ============================================================
const sprite = createSpriteLook(renderer, scene, { orthoHeight: MAP.h });
sprite.prepare(scene);
sprite.useToon(true);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); sprite.resize(); });

// 매달린 자세에서 발밑 → 두 손 가운데 (정면을 보고)
{
  const c = cats.tux; c.object.position.set(0, 0, 0); c.object.quaternion.identity(); c.object.scale.setScalar(S);
  c.poseMix([['Swim_Idle_Loop', 0, 1]]); reachUp(c, 1, 0);
  HAND_OFF = handsMid(c).sub(c.object.position);
}

let clock = 0, last = performance.now(), slow = false;
$('slow')?.addEventListener('click', (e) => { slow = !slow; e.currentTarget.setAttribute('aria-pressed', slow); });
function tick() {
  const n = performance.now(); clock += ((n - last) / 1000) * (slow ? 0.35 : 1); last = n;
  const real = window.__freezeT ?? clock;
  const t = ((real % LOOP) + LOOP) % LOOP;

  // 안개: 걷힌 칸
  let frontier = 0;
  for (const nd of N) {
    const k = smooth((t - revealAt[nd.id]) / 0.6);
    world.fog.setReveal(nd, k);
    if (k > 0.5) frontier = Math.max(frontier, nd.y);
    // 분필 점은 양쪽 칸이 다 보일 때만
    if (nd.dotsTo) for (const [to, dots] of Object.entries(nd.dotsTo)) { const vis = t >= revealAt[nd.id] && t >= revealAt[+to]; for (const d of dots) d.visible = vis; }
  }
  world.fog.setFrontier(frontier);

  // 고양이
  let dz = { dizzy: 0, pos: V(0, 0, 0) };
  for (const k of KINDS) {
    const r = poseCat(k, t);
    if (r.dizzy > dz.dizzy) dz = r;
  }
  drawBursts(t, dz.pos, dz.dizzy);

  // 카메라 (계단식 확대·축소 + 흔들림)
  const c = camAtTime(t);
  const tr = trauma(t), sh = tr * tr;
  sprite.setOrthoHeight(c.h);
  const tgt = V(c.x + 0.12 * sh * Math.sin(t * 51), c.y + 0.1 * sh * Math.sin(t * 69 + 1), 0);
  sprite.placeCamera(tgt, V(0, -0.12, -1).normalize());
  for (const k of KINDS) {
    const cat = cats[k];
    sprite.snap(cat.object);
    // 지도에서만 보이는 표시 핀 (화면에서 늘 같은 크기)
    const big = clamp01((c.h - 7) / 6);
    cat.pin.visible = big > 0.05;
    cat.pin.scale.set(c.h * 0.012, c.h * 0.02, c.h * 0.012).multiplyScalar(big);
    cat.pin.position.copy(cat.object.position).add(V(0, 1.0 + c.h * 0.025, 0.3));
  }
  for (const m of PUFFS) if (m.visible) sprite.snap(m);
  // 그림자 범위를 보이는 곳에 맞춤
  key.position.set(tgt.x + 6, tgt.y + 9, 9); key.target.position.copy(tgt);
  const sc = key.shadow.camera, hh = c.h * 0.75 + 1;
  if (Math.abs(sc.top - hh) > 0.01) { Object.assign(sc, { left: -hh * 1.9, right: hh * 1.9, top: hh, bottom: -hh, near: 1, far: 40 }); sc.updateProjectionMatrix(); }
  sprite.render();
  drawUI(t);
}
document.getElementById('loading').remove();
renderer.setAnimationLoop(tick);
window.__ready = true;
window.__board = { LOOP, N, catSegs, camKeys, ui };
