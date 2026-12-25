// 니들펠트 고양이 인형 (사용자 그림 기준, 2026-12-01)
// 몸은 tools/doll/make_cat.py가 한 덩어리로 빚은 cat-doll.glb. 여기서는
//  1) 고양이마다 색을 칠하고(정점 색 = 무늬 정보: R 무늬, G 진한 줄, B 분홍),
//  2) 뼈대(cat-moves.glb, 뼈 길이는 tools/doll/proportions.json)에 입혀 같이 움직이게 하고(스킨),
//  3) 단추 눈, 코, 입, 꼬리를 붙인다.
// 돌려주는 모양은 felt-biped.js의 makeBipedCat과 같아서 동작 시안에서 그대로 바꿔 쓸 수 있다.
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { cast } from './from-quilt/sew.js';
import { loadCatRig, shrink } from './felt-biped.js';
import DOLL_K from '../tools/doll/proportions.json';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 고양이 무늬 색: 바탕(흰), 무늬, 진한 줄, 분홍, 눈 */
export const DOLL_KINDS = {
  cheese: { name: '치즈', base: '#F6F0E6', patch: '#E39446', dark: '#BF6A2A', pink: '#EBA3A0' },
  mack:   { name: '고등어', base: '#F3F1EC', patch: '#8E9BB1', dark: '#55627A', pink: '#E9A7A6' },
  berry:  { name: '딸기', base: '#FBF1F0', patch: '#E9A0B4', dark: '#C46F8C', pink: '#E8909E' },
  tux:    { name: '턱시도', base: '#F4F1EA', patch: '#34333B', dark: '#25242B', pink: '#E7A3A3' },
  // 타이틀 고양이 고르기용 임시 색(2026-12-22). 종류별 고양이 모델이 오면 바꿈
  calico: { name: '삼색', base: '#F8F0E4', patch: '#5A4A48', dark: '#EE9A45', pink: '#EBA3A0' },
  black:  { name: '까망', base: '#4A4752', patch: '#35333C', dark: '#26252C', pink: '#D98F98' },
};

// 주소 ?cat=manul 이면 마눌고양이(2026-12-14, 캐릭터 채팅에서 만든 첫 종류별 고양이)를 '사용자 고양이' 자리에 씀.
// 페이지들이 window.CAT_USER || './figure/cat-user.glb' 를 읽으므로 이 모듈이 먼저 정해 둔다.
// 2026-12-23: 스코티시 폴드(?cat=fold), 모래고양이(?cat=sand)
export const CAT_FILES = { manul: './figure/manul-cat.glb', fold: './figure/scottish-fold.glb', sand: './figure/sand-cat.glb', new: './figure/animals-cat.glb', half: './figure/cats/' };
// 2026-12-25부터 기본(?cat=half 와 같음) = 새 고양이 아홉 마리(텍스처·표정) + 반반 물리(half/doll.js, 모델 목록 half/cats.js), ?cat=old = 예전 펠트 인형, ?cat=new = 얼굴 없는 새 체형에 동작 파일만 튼 것(비교용)
export const CAT_Q = new URLSearchParams(location.search).get('cat') || 'half', HALF_ON = CAT_Q === 'half';
{
  const qc = CAT_Q;
  if (CAT_FILES[qc] && !window.CAT_USER) window.CAT_USER = CAT_FILES[qc];
}
/**
 * 고양이(glb 파일 이름)마다 따로 맞춘 값.
 * soften: 뼈 이름 → 동작 회전을 쉬는 자세 쪽으로 얼마만큼만 쓸지(1 = 그대로). 사람용 동작이 둥근 몸·짧은 다리를 너무 꺾을 때.
 * full: 동작 이름 → 그 동작에서만 줄이지 않을 뼈들.
 * ear: 귀 흔들기 세기 배율.
 */
const HALF = { spine_02: 0.6, spine_03: 0.6, calf_l: 0.6, calf_r: 0.6 }, SIT = { Sitting_Idle_Loop: ['calf_l', 'calf_r'] };   // 앉기는 무릎을 다 굽혀야 발이 바닥에 닿음
const CAT_TUNE = {
  // 마눌고양이 (캐릭터 채팅 메모 2026-12-14): 허리·무릎 60% → 배 띠 주름·다리 접힘 없앰, 귀는 둥근 모서리라 0.35
  'manul-cat.glb': { soften: HALF, ear: 0.35 },
  // 스코티시 폴드·모래고양이 (캐릭터 채팅 메모 2026-12-23)
  'scottish-fold.glb': { soften: HALF, full: SIT, ear: 0.35 },
  'sand-cat.glb': { soften: HALF, full: SIT, ear: 0.35 },
  // 새 체형 (캐릭터 채팅 메모 2026-12-24). 발목은 0 이면 '줄이지 않음'으로 읽혀서 0.01
  'animals-cat.glb': { soften: { spine_02: 0.6, spine_03: 0.6, calf_l: 0.3, calf_r: 0.3, foot_l: 0.01, foot_r: 0.01 }, ear: 0.35 },
};
let dollP = null, userP = null;
/**
 * 뼈대·동작 + 인형 몸을 불러온다.
 * user: Blender에서 다듬어 내보낸 glb 주소(있으면 치즈 고양이는 그걸로 만든다). 없으면 코드로 빚은 몸만.
 * kinds: 이 종류들만 쓸 때(새 고양이는 종류마다 파일이 하나라서, 한 마리만 나오는 휴대폰 화면은 그 파일만 받음)
 */
export async function loadDollRig(onProgress, user = window.CAT_DOLL_USER || null, { all = false, kinds = null } = {}) {
  if (HALF_ON && user) { const half = await import('./half/doll.js'); await half.loadHalf(kinds); return { clips: half.CLIPS, motion: {}, geo: {}, object: null, user: null, userAll: all, userTune: {}, half }; }      // 새 고양이는 예전 몸과 동작 파일(6MB)을 쓰지 않음
  const rig = await loadCatRig(onProgress, DOLL_K);
  dollP ??= loadGLB(window.CAT_DOLL || './figure/cat-doll.glb');
  const doll = await dollP;
  const geo = {};
  doll.scene.traverse((o) => { if (o.isMesh) geo[o.name] = o.geometry; });
  if (user) userP ??= loadGLB(user);
  const tune = (user && CAT_TUNE[String(user).split(/[?#]/)[0].split('/').pop()]) || {};
  return { ...rig, geo, user: user ? await userP : null, userAll: all, userTune: tune };
}

const BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head',
  'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r',
  'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'];

/** 무늬 정보(R,G,B) → 이 고양이의 색 */
function recolor(geo, pal) {
  const src = geo.getAttribute('color');
  const base = new THREE.Color(pal.base), patch = new THREE.Color(pal.patch), dark = new THREE.Color(pal.dark), pink = new THREE.Color(pal.pink);
  const out = new Float32Array(src.count * 3), c = new THREE.Color();
  for (let i = 0; i < src.count; i++) {
    const r = src.getX(i), g = src.getY(i), b = src.getZ(i);
    c.copy(base).lerp(patch, r).lerp(dark, g * 0.85).lerp(pink, b);
    // 아주 약간씩 얼룩져서 양모 느낌
    const n = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.04;
    out[i * 3] = c.r * n; out[i * 3 + 1] = c.g * n; out[i * 3 + 2] = c.b * n;
  }
  const g = geo.clone();
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  // 펠트 결 무늬를 붙이려면 UV가 필요: 면이 향한 쪽에 따라 상자처럼 투영
  const P = g.getAttribute('position'), N = g.getAttribute('normal'), uv = new Float32Array(P.count * 2), k = 4;
  for (let i = 0; i < P.count; i++) {
    const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i));
    const [u, v] = ax > ay && ax > az ? [P.getZ(i), P.getY(i)] : ay > az ? [P.getX(i), P.getZ(i)] : [P.getX(i), P.getY(i)];
    uv[i * 2] = u * k; uv[i * 2 + 1] = v * k;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** 정점 (x, y) 하나가 어느 뼈를 얼마나 따라갈지 (쉬는 자세 기준, 머리·팔·다리·몸통 구역으로 나눔). [[뼈, 무게]] 최대 4개 */
function weightOf(x, y, J) {
  const spine = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01'].map((b) => [b, J[b].y]);
  const sh = J.upperarm_l.x, hx = J.hand_l.x, armY = J.upperarm_l.y;
  const hipY = J.thigh_l.y, calfY = J.calf_l.y, footY = J.foot_l.y;
  const ax = Math.abs(x), s = x > 0 ? 'l' : 'r';
  const w = {};
  const add = (b, v) => { if (v > 1e-4) w[b] = (w[b] || 0) + v; };
  const head = sstep(J.neck_01.y - 0.01, J.Head.y + 0.01, y);
  const arm = (1 - head) * sstep(sh + 0.015, sh + 0.065, ax) * (1 - sstep(0.075, 0.1, Math.abs(y - armY)));
  const leg = (1 - head) * (1 - arm) * (1 - sstep(hipY - 0.1, hipY - 0.01, y)) * sstep(0.015, 0.05, ax);
  const torso = Math.max(0, 1 - head - arm - leg);
  add('Head', head);
  if (arm > 0) {
    const t = (ax - sh) / (hx - sh);
    const lo = sstep(0.4, 0.6, t), ha = sstep(0.88, 1.0, t);
    add(`upperarm_${s}`, arm * (1 - lo)); add(`lowerarm_${s}`, arm * lo * (1 - ha)); add(`hand_${s}`, arm * lo * ha);
  }
  if (leg > 0) {
    const c = 1 - sstep(calfY - 0.03, calfY + 0.04, y), f = 1 - sstep(footY - 0.01, footY + 0.035, y);
    add(`thigh_${s}`, leg * (1 - c)); add(`calf_${s}`, leg * c * (1 - f)); add(`foot_${s}`, leg * c * f);
  }
  if (torso > 0) {
    // 몸통은 높이에 따라 등뼈 마디 사이를 나눠 가짐
    let k = 0;
    while (k < spine.length - 1 && y > spine[k + 1][1]) k++;
    if (k >= spine.length - 1) add(spine.at(-1)[0], torso);
    else { const t = Math.min(1, Math.max(0, (y - spine[k][1]) / (spine[k + 1][1] - spine[k][1]))); add(spine[k][0], torso * (1 - t)); add(spine[k + 1][0], torso * t); }
  }
  const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = top.reduce((a, [, v]) => a + v, 0) || 1;
  return top.map(([b, v]) => [b, v / sum]);
}

/** 몸 전체의 스킨 무게 */
function skinWeights(geo, J) {
  const pos = geo.getAttribute('position'), n = pos.count;
  const idx = new Uint16Array(n * 4), wts = new Float32Array(n * 4);
  const bi = Object.fromEntries(BONES.map((b, i) => [b, i]));
  for (let i = 0; i < n; i++) weightOf(pos.getX(i), pos.getY(i), J).forEach(([b, v], j) => { idx[i * 4 + j] = bi[b]; wts[i * 4 + j] = v; });
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wts, 4));
}

/** 고양이 인형 하나 (Blender 파일이 있으면 치즈는 그걸로) */
export function makeFeltDoll(fabrics, rig, kind = 'cheese') {
  if (rig.half) return rig.half.makeHalfDoll(rig, kind);
  if (rig.user && (kind === 'cheese' || rig.userAll)) return makeFromBlender(fabrics, rig, rig.user, kind);
  const pal = DOLL_KINDS[kind] || DOLL_KINDS.cheese;
  const object = cloneSkeleton(rig.object);
  const B = {};
  object.traverse((o) => { if (o.name) B[o.name] = o; });
  shrink(B, DOLL_K);
  object.updateMatrixWorld(true);
  const J = {};
  for (const b of [...BONES, 'ball_l', 'ball_r', 'clavicle_l', 'clavicle_r']) J[b] = new THREE.Vector3().setFromMatrixPosition(B[b].matrixWorld);

  // 양모 펠트 재질: 정점 색 × 펠트 결, 부드러운 광택(sheen)으로 보송한 테두리
  const wool = (o = {}) => fabrics.felt('#ffffff', { vertexColors: true, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color('#fff3e2').multiplyScalar(0.55), ...o });
  const woolMat = wool();
  const mats = [woolMat];

  // ---------- 몸 (스킨) ----------
  const geo = recolor(rig.geo.doll_body, pal);
  skinWeights(geo, J);
  const body = cast(new THREE.SkinnedMesh(geo, woolMat));
  body.frustumCulled = false;
  object.add(body);
  const skeleton = new THREE.Skeleton(BONES.map((b) => B[b]));
  body.bind(skeleton, body.matrixWorld);

  const hang = (obj, bone) => { object.add(obj); obj.updateMatrixWorld(true); B[bone].attach(obj); return obj; };

  // ---------- 귀 (머리에 매달고, 맞으면 납작) ----------
  const ears = [];
  for (const [name, s] of [['doll_ear_l', 1], ['doll_ear_r', -1]]) {
    const base = V(s * 0.115, 1.115, -0.005);
    const pivot = new THREE.Group(); pivot.position.copy(base);
    const flick = new THREE.Group(); pivot.add(flick);
    const ear = cast(new THREE.Mesh(recolor(rig.geo[name], pal), woolMat));
    ear.position.copy(base).negate(); flick.add(ear);
    hang(pivot, 'Head');
    flick.userData.side = s;
    ears.push(flick);
  }

  // ---------- 얼굴: 겉면에 붙이기 위해 앞에서 광선을 쏴서 닿는 점을 찾음 ----------
  const still = new THREE.Mesh(rig.geo.doll_body);
  still.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const onFace = (x, y) => {
    ray.set(V(x, y, 1), V(0, 0, -1));
    const h = ray.intersectObject(still)[0];
    return h ? { p: h.point, n: h.face.normal.clone() } : { p: V(x, y, 0.18), n: V(0, 0, 1) };
  };
  const face = new THREE.Group();
  const bead = new THREE.MeshPhysicalMaterial({ color: '#15100e', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  const shine = new THREE.MeshBasicMaterial({ color: '#fffaf2' });
  for (const s of [-1, 1]) {
    const { p, n } = onFace(s * 0.074, 0.99);
    const e = cast(new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 14), bead));
    e.scale.set(1, 1.08, 0.62);
    e.position.copy(p).addScaledVector(n, -0.004);
    e.quaternion.setFromUnitVectors(V(0, 0, 1), n);
    face.add(e);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6), shine);
    hl.position.copy(p).addScaledVector(n, 0.014).add(V(-s * 0.008, 0.011, 0));
    face.add(hl);
  }
  {
    const { p, n } = onFace(0, 0.945);
    const nose = cast(new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), fabrics.felt(pal.pink === '#E8909E' ? '#D9707F' : '#E48E92')));
    nose.scale.set(1.25, 0.75, 0.6);
    nose.position.copy(p).addScaledVector(n, 0.002);
    face.add(nose);
    // 입: 코 아래로 짧게 내려와 양쪽으로 갈라지는 실 (ㅅ 모양)
    const thread = new THREE.MeshStandardMaterial({ color: '#6b3b33', roughness: 0.9 });
    const pts = [[-0.032, 0.912], [-0.016, 0.904], [0, 0.915], [0.016, 0.904], [0.032, 0.912]].map(([x, y]) => { const h = onFace(x, y); return h.p.addScaledVector(h.n, 0.003); });
    const top = onFace(0, 0.932); pts.splice(2, 1, onFace(0, 0.915).p.addScaledVector(onFace(0, 0.915).n, 0.003));
    face.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0035, 5), thread));
    face.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(top.p.clone().addScaledVector(top.n, 0.002), pts[2]), 2, 0.0035, 5), thread));
  }
  hang(face, 'Head');

  // ---------- 꼬리 (3마디, 줄무늬) ----------
  const tail = [];
  {
    const patchM = wool({ vertexColors: false, color: new THREE.Color(pal.patch) });
    const darkM = wool({ vertexColors: false, color: new THREE.Color(pal.dark) });
    mats.push(patchM, darkM);
    let parent = new THREE.Group();
    parent.position.set(0, J.pelvis.y + 0.04, -0.13);
    parent.rotation.x = -1.15;
    hang(parent, 'pelvis');
    for (let i = 0; i < 3; i++) {
      const j = i === 0 ? parent : new THREE.Group();
      if (i) { j.position.set(0, 0.1, 0); parent.add(j); }
      const r = 0.034 - i * 0.003;
      const seg = cast(new THREE.Mesh(new THREE.CapsuleGeometry(r, 0.08, 4, 10), patchM));
      seg.position.y = 0.05; j.add(seg);
      const ring = cast(new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.009, 6, 16), darkM));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.07; j.add(ring);
      tail.push(j); parent = j;
    }
  }

  // 별·흔들림 효과가 머리 위치를 쓰도록
  const bob = new THREE.Group();
  bob.position.set(0, 0.99, 0.02);
  hang(bob, 'Head');

  // ---------- 동작 ----------
  const mixer = new THREE.AnimationMixer(object);
  const actions = {};
  for (const [name, clip] of Object.entries(rig.clips)) actions[name] = mixer.clipAction(clip);
  const on = new Set();
  function poseMix(mix) {
    const used = new Set();
    for (const [name, t, w] of mix) {
      const a = actions[name];
      if (!a || w <= 0) continue;
      if (!on.has(a)) { a.reset().play(); on.add(a); }
      a.setEffectiveWeight(w);
      const d = a.getClip().duration;
      a.time = ((t % d) + d) % d;
      used.add(a);
    }
    for (const a of [...on]) if (!used.has(a)) { a.stop(); on.delete(a); }
    mixer.update(0);
  }
  const pose = (name, t) => poseMix([[name, t, 1]]);
  function swish(t, amt = 1) {
    tail.forEach((j, i) => { if (!i) return; j.rotation.z = Math.sin(t * 2.4 - i * 0.7) * 0.3 * amt; j.rotation.x = 0.55 + Math.sin(t * 1.3 + i) * 0.08; });
  }
  function flash(k) { for (const m of mats) { m.emissive.setRGB(1, 0.97, 0.9); m.emissiveIntensity = k * 0.35; } }
  /** 머리 찌그러짐(착지할 때 출렁) */
  function setHeadSquash(q) { B.Head.scale.set(1 + q * 0.1, 1 - q * 0.15, 1 + q * 0.1); }
  /** 귀 납작 (0~1) */
  function earFlick(h) { for (const e of ears) { const s = e.userData.side; e.rotation.z = -s * 0.8 * h; e.rotation.x = -0.4 * h; } }
  return { object, B, pose, poseMix, swish, flash, ears, bob, tail, actions, motion: rig.motion, kind, clips: rig.clips, setHeadSquash, earFlick, doll: true };
}

// ============================================================
// Blender에서 내보낸 인형(glb) 그대로 쓰기
// 규칙(art/blender/README.md): 뼈 이름·자리는 시작 파일 그대로, 쉬는 자세(T자) 그대로.
// - 뼈에 입힌 몸(스킨)은 우리 뼈대에 이름으로 다시 연결한다.
// - 게임 뼈대에 없는 뼈(귀 ear_l/r, 꼬리 tail_01~03 등)는 그 자리에 새로 만들어 붙인다.
// - 뼈에 붙인 부품(눈, 코, 입 등)은 그 뼈에 그대로 매단다.
// - 정점 색(Col)이 있는 부품은 게임의 양모 펠트 재질로, 없는 부품은 Blender 재질 그대로.
// ============================================================
function makeFromBlender(fabrics, rig, gltf, kind) {
  const object = cloneSkeleton(rig.object);
  const B = {};
  object.traverse((o) => { if (o.name) B[o.name] = o; });
  shrink(B, DOLL_K);
  object.updateMatrixWorld(true);
  const src = gltf.scene;
  src.updateMatrixWorld(true);
  const m4 = new THREE.Matrix4();

  // 게임 뼈대에 없는 뼈를 Blender 자리 그대로 만든다 (부모부터)
  const joints = new Map();
  src.traverse((o) => { if (o.isSkinnedMesh) for (const b of o.skeleton.bones) joints.set(b.name, b); });
  const extra = [];
  const depth = (o) => { let d = 0; while (o.parent) { d++; o = o.parent; } return d; };
  for (const j of [...joints.values()].sort((a, b) => depth(a) - depth(b))) {
    if (B[j.name]) continue;
    const parent = B[j.parent?.name] || object;
    const nb = new THREE.Object3D(); nb.name = j.name;
    parent.updateMatrixWorld(true);
    m4.copy(parent.matrixWorld).invert().multiply(j.matrixWorld).decompose(nb.position, nb.quaternion, nb.scale);
    parent.add(nb); nb.updateMatrixWorld(true);
    nb.userData.rest = nb.quaternion.clone();
    B[j.name] = nb; extra.push(nb);
  }
  object.updateMatrixWorld(true);

  // 게임 뼈를 Blender 뼈 자리로 옮긴다(방향은 게임 것 그대로라 동작은 그대로 맞음). 사용자 고양이처럼 비율이 다른 몸도 쓸 수 있게
  const pelvis0 = B.pelvis.position.clone();
  const tmp = new THREE.Vector3();
  for (const b of [...joints.values()].sort((a, b) => depth(a) - depth(b))) {
    const g = B[b.name];
    if (!g || extra.includes(g) || !g.parent) continue;
    g.parent.updateMatrixWorld(true);
    g.position.copy(g.parent.worldToLocal(tmp.setFromMatrixPosition(b.matrixWorld)));
    g.updateMatrixWorld(true);
  }
  object.updateMatrixWorld(true);
  // 엉덩이 높이 동작 값도 새 다리 길이에 맞춤
  const legK = B.pelvis.position.length() / (pelvis0.length() || 1);
  // 이 고양이만의 굽힘 줄이기: q' = slerp(쉬는 자세, q, k)
  const tune = rig.userTune || {};
  const soften = tune.soften || {};
  const qa = new THREE.Quaternion(), qr = new THREE.Quaternion();
  const clips = {};
  for (const [name, clip] of Object.entries(rig.clips)) {
    const soft = clip.tracks.some((tr) => soften[tr.name.replace(/\.quaternion$/, '')] && tr.name.endsWith('.quaternion'));
    if (Math.abs(legK - 1) < 0.01 && !soft) { clips[name] = clip; continue; }
    const c = clip.clone();
    for (const tr of c.tracks) {
      if (tr.name === 'pelvis.position' && Math.abs(legK - 1) >= 0.01) for (let i = 0; i < tr.values.length; i++) tr.values[i] *= legK;
      const bn = tr.name.replace(/\.quaternion$/, ''), k = tune.full?.[name]?.includes(bn) ? 0 : soften[bn];
      if (!tr.name.endsWith('.quaternion') || !k || !B[bn]) continue;
      qr.copy(B[bn].quaternion);   // 게임 뼈대의 쉬는 자세(동작을 틀기 전)
      tr.values = tr.values.slice();
      for (let i = 0; i < tr.values.length; i += 4) {
        qa.fromArray(tr.values, i);
        qr.clone().slerp(qa, k).toArray(tr.values, i);
      }
    }
    clips[name] = c;
  }

  // 무늬 정보로 칠한 몸(cat_codes)이면 고양이마다 색을 다시 칠함
  let codes = false;
  src.traverse((o) => { if (o.userData?.cat_codes) codes = true; });
  const pal = DOLL_KINDS[kind] || DOLL_KINDS.cheese;
  const wool = fabrics.felt('#ffffff', { vertexColors: true, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color('#fff3e2').multiplyScalar(0.55) });
  const mats = [wool];
  const matFor = (m) => {
    if (m.geometry.getAttribute('color')) return wool;
    const c = m.material.clone(); mats.push(c); return c;
  };
  const boneOf = (o) => { while (o) { if (B[o.name] && (joints.has(o.name) || o.isBone)) return o.name; o = o.parent; } return null; };
  const meshes = [];
  src.traverse((m) => { if (m.isMesh) meshes.push(m); });
  for (const m of meshes) {
    if (m.isSkinnedMesh) {
      // 쉬는 자세의 모양으로 바꾼 뒤 우리 뼈에 다시 입힘
      let geo = m.geometry.clone();
      geo.applyMatrix4(m.bindMatrix);
      if (codes && geo.getAttribute('color')) {
        const skin = [geo.getAttribute('skinIndex'), geo.getAttribute('skinWeight')];
        geo = recolor(geo, pal);
        geo.setAttribute('skinIndex', skin[0]); geo.setAttribute('skinWeight', skin[1]);
      }
      if (!geo.getAttribute('uv')) addBoxUV(geo);
      const names = m.skeleton.bones.map((b) => b.name);
      const bones = names.map((n) => B[n]);
      fixLoose(geo, names, bones, B);
      const sk = new THREE.SkinnedMesh(geo, matFor(m));
      sk.frustumCulled = false; sk.castShadow = true; sk.receiveShadow = true;
      object.add(sk);
      sk.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
    } else {
      // 뼈에 붙은 딱딱한 부품
      const c = new THREE.Mesh(m.geometry, matFor(m));
      c.castShadow = true;
      m.matrixWorld.decompose(c.position, c.quaternion, c.scale);
      object.add(c); c.updateMatrixWorld(true);
      const bn = boneOf(m.parent);
      if (bn) B[bn].attach(c);
    }
  }

  // 머리 위 표시(별·핀) 자리: 몸 높이의 80% 쯤
  const hb = new THREE.Box3().setFromObject(src);
  const bob = new THREE.Group(); bob.position.set(0, codes ? hb.max.y * 0.8 : 0.99, 0.02);
  object.add(bob); bob.updateMatrixWorld(true); B.Head.attach(bob);

  /** 뼈에 안 입혀진 점(Blender가 neutral_bone에 붙인 점)은 구역 규칙으로 무게를 다시 정한다. 안 그러면 제자리에 남아 길게 늘어남 */
  function fixLoose(geo, names, bones, B) {
    const loose = new Set(names.map((n, i) => (n === 'neutral_bone' || !B[n] ? i : -1)).filter((i) => i >= 0));
    if (!loose.size) return;
    const J = {};
    for (const b of BONES) J[b] = new THREE.Vector3().setFromMatrixPosition(B[b].matrixWorld);
    const P = geo.getAttribute('position'), SI = geo.getAttribute('skinIndex'), SW = geo.getAttribute('skinWeight');
    const idx = new Uint16Array(SI.count * 4), wts = new Float32Array(SI.count * 4);
    let fixed = 0;
    for (let i = 0; i < SI.count; i++) {
      let bad = false;
      for (let k = 0; k < 4; k++) { idx[i * 4 + k] = SI.getComponent(i, k); wts[i * 4 + k] = SW.getComponent(i, k); if (wts[i * 4 + k] > 0 && loose.has(idx[i * 4 + k])) bad = true; }
      if (!bad) continue;
      fixed++;
      const ww = weightOf(P.getX(i), P.getY(i), J);
      for (let k = 0; k < 4; k++) {
        const e = ww[k];
        if (!e) { wts[i * 4 + k] = 0; continue; }
        let at = names.indexOf(e[0]);
        if (at < 0) { names.push(e[0]); bones.push(B[e[0]]); at = names.length - 1; }
        idx[i * 4 + k] = at; wts[i * 4 + k] = e[1];
      }
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wts, 4));
    if (fixed) console.info(`뼈에 안 입혀진 점 ${fixed}개를 자동으로 입힘`);
  }

  // ---------- 동작 (makeFeltDoll과 같음) ----------
  const mixer = new THREE.AnimationMixer(object);
  const actions = {};
  for (const [name, clip] of Object.entries(clips)) actions[name] = mixer.clipAction(clip);
  const on = new Set();
  function poseMix(mix) {
    const used = new Set();
    for (const [name, t, w] of mix) {
      const a = actions[name];
      if (!a || w <= 0) continue;
      if (!on.has(a)) { a.reset().play(); on.add(a); }
      a.setEffectiveWeight(w);
      const d = a.getClip().duration;
      a.time = ((t % d) + d) % d;
      used.add(a);
    }
    for (const a of [...on]) if (!used.has(a)) { a.stop(); on.delete(a); }
    mixer.update(0);
  }
  const tails = ['tail_01', 'tail_02', 'tail_03'].map((n) => B[n]).filter(Boolean);
  const side = (n) => (n.endsWith('_l') ? 1 : -1);
  function swish(t, amt = 1) {
    // 꼬리 마디를 몸 기준 좌우로 살랑, 위아래로 살짝
    tails.forEach((b, i) => {
      if (!i) return;
      b.quaternion.copy(b.userData.rest)
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 1.3 + i) * 0.08, 0, Math.sin(t * 2.4 - i * 0.7) * 0.3 * amt)));
    });
  }
  function earFlick(h) {
    h *= tune.ear ?? 1;
    for (const n of ['ear_l', 'ear_r']) {
      const b = B[n]; if (!b) continue;
      b.quaternion.copy(b.userData.rest).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.4 * h, 0, -side(n) * 0.8 * h)));
    }
  }
  function flash(k) { for (const m of mats) if (m.emissive) { m.emissive.setRGB(1, 0.97, 0.9); m.emissiveIntensity = k * 0.35; } }
  function setHeadSquash(q) { B.Head.scale.set(1 + q * 0.1, 1 - q * 0.15, 1 + q * 0.1); }
  return { object, B, pose: (n, t) => poseMix([[n, t, 1]]), poseMix, swish, flash, ears: [], bob, tail: tails, actions, motion: rig.motion, kind, clips, setHeadSquash, earFlick, doll: true, blender: true };
}

/** UV가 없는 몸에 펠트 결을 붙이려고 상자 투영 UV를 만든다 */
function addBoxUV(g) {
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const P = g.getAttribute('position'), N = g.getAttribute('normal'), uv = new Float32Array(P.count * 2), k = 4;
  for (let i = 0; i < P.count; i++) {
    const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i));
    const [u, v] = ax > ay && ax > az ? [P.getZ(i), P.getY(i)] : ay > az ? [P.getX(i), P.getZ(i)] : [P.getX(i), P.getY(i)];
    uv[i * 2] = u * k; uv[i * 2 + 1] = v * k;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
