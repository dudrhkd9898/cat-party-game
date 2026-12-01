// 두 발로 서는 2등신 펠트 고양이 인형
// 원본(Patchwork Quilt)의 헝겊 인형처럼, 보이지 않는 사람 뼈대(Patch starter man, CC0) 위에 솜 넣은 천 부품을 매단다.
// 뼈 길이를 줄여 2등신으로 만들고(다리 0.42배, 몸통 0.5배, 팔 0.72배: 머리가 커서 팔이 너무 짧으면 매달릴 때 안 보임), 큰 고양이 머리를 얹는다.
// 뼈대와 동작은 Quaternius Universal Animation Library 1·2 (Standard, CC0)에서 고른 것(public/figure/cat-moves.glb,
// 만드는 법은 tools/README.md). Patch starter man도 같은 뼈대라 원본 인형 만드는 방식을 그대로 쓸 수 있다.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { createStitches, fuzz, cast } from './from-quilt/sew.js';
import { CATS } from './felt-cat.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const K = { leg: 0.42, spine: 0.5, arm: 0.72, hipWide: 0.8 };
export const HEAD_R = 0.33;

const bases = new Map();
/**
 * 뼈대와 동작을 한 번만 불러온다.
 * - 엉덩이 높이 값은 짧아진 다리에 맞춰 줄인다.
 * - 뿌리(root)의 이동은 동작에서 빼고 따로 둔다(motion[name](t) → 그 시점까지 움직인 거리, 고양이 크기로).
 *   그래야 게임이 고양이를 옮기고, 오르기처럼 몸이 올라가는 동작도 우리가 정한 칸 높이에 맞출 수 있다.
 */
// window.CAT_MOVES: 다른 주소에서 불러올 때(artifact 미리보기는 .json 형태)
export async function loadCatRig(onProgress, k = K) {
  const id = JSON.stringify(k);
  if (bases.has(id)) return bases.get(id);
  gltfP ??= new GLTFLoader().loadAsync(window.CAT_MOVES || './figure/cat-moves.glb', (e) => e.total && onProgress?.(e.loaded / e.total));
  const gltf = await gltfP;
  const clips = {}, motion = {};
  for (const clip of gltf.animations) {
    const root = clip.tracks.find((t) => t.name === 'root.position');
    const tracks = clip.tracks.map((tr) => {
      if (tr.name !== 'pelvis.position') return tr;
      const c = tr.clone();
      for (let i = 0; i < c.values.length; i++) c.values[i] *= k.leg;
      return c;
    });
    if (root) {
      const r = root.clone();
      for (let i = 0; i < r.values.length; i++) r.values[i] *= k.leg;
      const it = r.createInterpolant(), out = new THREE.Vector3();
      const r0 = new THREE.Vector3().fromArray(r.values, 0);
      // root의 부모(Armature)는 glTF 좌표(y 위, z 앞)라 그대로 고양이 공간
      motion[clip.name] = (t) => out.fromArray(it.evaluate(Math.min(Math.max(t, 0), clip.duration))).sub(r0);
    }
    clips[clip.name] = new THREE.AnimationClip(clip.name, clip.duration, tracks.filter((t) => !t.name.startsWith('root.')));
  }
  const base = { object: gltf.scene, clips, motion, K: k };
  bases.set(id, base);
  return base;
}
let gltfP = null;

/** 뼈 길이 줄이기 (tools/doll/joints.py의 scale_of와 같은 규칙) */
export function shrink(B, k = K) {
  const mul = (name, f) => B[name] && B[name].position.multiplyScalar(f);
  for (const s of ['l', 'r']) {
    mul(`calf_${s}`, k.leg); mul(`foot_${s}`, k.leg); mul(`ball_${s}`, k.leg);
    mul(`thigh_${s}`, k.hipWide);
    mul(`clavicle_${s}`, k.shoulder ?? k.spine); mul(`upperarm_${s}`, k.shoulder ?? k.spine);
    mul(`lowerarm_${s}`, k.arm); mul(`hand_${s}`, k.arm);
  }
  mul('pelvis', k.leg);
  for (const n of ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head']) mul(n, k.spine);
}

const plush = (rx, ry, rz, seg = 28) => { const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)); g.scale(rx, ry, rz); return g; };

/**
 * 고양이 모양 조절값. 꾸미기 화면(tune.html)의 슬라이더가 이 목록으로 만들어진다.
 * [키, 이름, 최소, 최대, 간격, 기본값]
 */
export const LOOK_SPEC = [
  ['머리', [
    ['head', '머리 크기', 0.75, 1.3, 0.01, 1],
    ['cheek', '볼 통통', 0.85, 1.3, 0.01, 1],
    ['headH', '머리 높이(납작↔길쭉)', 0.8, 1.15, 0.01, 1],
  ]],
  ['귀', [
    ['ear', '귀 크기', 0.5, 1.8, 0.01, 1],
    ['earPoint', '귀 뾰족함', 0.5, 1.8, 0.01, 1],
    ['earGap', '귀 사이', 0.08, 0.2, 0.005, 0.14],
    ['earTilt', '귀 바깥으로 기울기', 0, 0.9, 0.01, 0.35],
  ]],
  ['얼굴', [
    ['eye', '눈 크기', 0.5, 1.9, 0.01, 1],
    ['eyeGap', '눈 사이', 0.06, 0.15, 0.002, 0.1],
    ['eyeY', '눈 높이', -0.06, 0.08, 0.002, 0.02],
    ['shine', '눈 반짝이', 0, 1, 1, 0],
    ['muzzle', '주둥이 크기', 0, 1.6, 0.01, 1],
    ['nose', '코 크기', 0.5, 2, 0.01, 1],
    ['whisker', '수염 길이', 0, 1.8, 0.01, 1],
    ['blush', '볼 터치', 0, 1, 0.01, 0],
  ]],
  ['몸', [
    ['body', '몸 통통', 0.75, 1.35, 0.01, 1],
    ['belly', '배 무늬', 0, 1.4, 0.01, 1],
    ['limb', '팔다리 굵기', 0.7, 1.5, 0.01, 1],
    ['paw', '손발 크기', 0.7, 1.6, 0.01, 1],
    ['stripes', '줄무늬', 0, 1, 1, 1],
    ['fur', '보풀 털', 0, 2, 0.01, 1],
  ]],
  ['꼬리', [
    ['tail', '꼬리 길이', 0.4, 1.8, 0.01, 1],
    ['tailThick', '꼬리 굵기', 0.6, 1.8, 0.01, 1],
    ['tailCurl', '꼬리 말림', 0, 1.2, 0.01, 0.5],
  ]],
];
export const LOOK_COLORS = [['body', '몸 색'], ['cream', '배·손발 색'], ['stripe', '줄무늬 색'], ['earIn', '귀 안쪽 색'], ['eyeCol', '단추 눈 색']];
export function defaultLook(kind = 'cheese') {
  const C = CATS[kind], L = {};
  for (const [, items] of LOOK_SPEC) for (const [k, , , , , d] of items) L[k] = d;
  return { ...L, body_c: C.body, cream_c: C.cream, stripe_c: C.stripe || '#2c2b33', earIn_c: '#F2A3B2', eyeCol_c: '#1E1714', stripes: C.stripe ? 1 : 0 };
}

/** 고양이 인형 하나: 뼈대 복사본에 천 부품을 매달아 돌려준다. look은 모양 조절값(빠진 값은 기본) */
export function makeBipedCat(fabrics, man, kind = 'cheese', look = {}) {
  const L = { ...defaultLook(kind), ...look };
  const object = cloneSkeleton(man.object);
  const B = {};
  object.traverse((o) => { if (o.name) B[o.name] = o; });   // 메시 없는 뼈대라 마디는 보통 Object3D
  shrink(B);
  object.updateMatrixWorld(true);
  const at = (n) => new THREE.Vector3().setFromMatrixPosition(B[n].matrixWorld);

  const felt = fabrics.felt(L.body_c), cream = fabrics.felt(L.cream_c), pink = fabrics.felt(L.earIn_c);
  const stripe = L.stripes ? fabrics.felt(L.stripe_c) : null;
  const blushM = fabrics.felt('#F4A0A8');
  const thread = fabrics.thread();
  const btn = new THREE.MeshPhysicalMaterial({ color: L.eyeCol_c, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
  const mats = [felt, cream, pink, stripe, blushM].filter(Boolean);   // 맞았을 때 하얗게 번쩍이기용
  const mesh = (g, m) => cast(new THREE.Mesh(g, m));
  /** 지금 서 있는 자리 그대로 뼈에 매단다 */
  const hang = (obj, bone) => { object.add(obj); obj.updateMatrixWorld(true); B[bone].attach(obj); return obj; };
  const lt = L.limb, pw = L.paw;
  /** 두 점 사이를 잇는 솜 넣은 원통 (팔다리) */
  const limb = (a, b, r0, r1, mat, bone) => {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r1 * lt, r0 * lt, len, 14, 1);
    const m = mesh(g, mat);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    hang(m, bone);
    const ball = mesh(plush(r0 * lt * 1.02, r0 * lt * 1.02, r0 * lt * 1.02, 14), mat);   // 관절 둥글게
    ball.position.copy(a); hang(ball, bone);
  };

  // ---------- 다리와 발 ----------
  for (const s of ['l', 'r']) {
    limb(at(`thigh_${s}`), at(`calf_${s}`), 0.085, 0.075, felt, `thigh_${s}`);
    limb(at(`calf_${s}`), at(`foot_${s}`), 0.075, 0.068, felt, `calf_${s}`);
    const paw = mesh(plush(0.075 * pw, 0.055 * pw, 0.11 * pw, 16), cream);
    paw.position.copy(at(`foot_${s}`)).add(V(0, -0.015 + (pw - 1) * 0.03, 0.045 * pw));
    hang(paw, `foot_${s}`);
  }

  // ---------- 엉덩이, 몸통, 배 ----------
  const pelvis = at('pelvis'), neck = at('neck_01');
  const bw = L.body, tall = neck.y - pelvis.y;
  const hips = mesh(plush(0.19 * bw, 0.13, 0.16 * bw), felt);
  hips.position.copy(pelvis).add(V(0, 0.02, 0)); hang(hips, 'pelvis');
  const torsoGeo = plush(0.2 * bw, tall * 0.62, 0.17 * bw);
  const torso = mesh(torsoGeo, felt);
  const tpos = pelvis.clone().lerp(neck, 0.48);   // hang() 뒤에는 position이 뼈 기준으로 바뀌므로 미리 기억
  torso.position.copy(tpos); hang(torso, 'spine_02');
  if (L.belly > 0.02) {
    const belly = mesh(plush(0.13 * L.belly * bw, tall * 0.45 * Math.min(1.2, L.belly), 0.08), cream);
    belly.position.copy(tpos).add(V(0, -0.03, 0.12 * bw)); hang(belly, 'spine_02');
  }
  if (stripe && kind !== 'tux') for (const k of [0.25, 0.5, 0.75]) {
    const s = mesh(new THREE.TorusGeometry(0.19 * bw, 0.016, 6, 24, Math.PI * 0.75), stripe);
    s.position.copy(pelvis).lerp(neck, k); s.rotation.set(Math.PI / 2, 0, Math.PI * 0.62); s.scale.set(1.04, 0.9, 1);
    hang(s, 'spine_02');
  }
  if (kind === 'tux') { const bib = mesh(plush(0.11 * bw, 0.12, 0.06), cream); bib.position.copy(neck).add(V(0, -0.06, 0.13 * bw)); hang(bib, 'spine_03'); }

  // ---------- 팔과 벙어리장갑 손 ----------
  for (const s of ['l', 'r']) {
    limb(at(`upperarm_${s}`), at(`lowerarm_${s}`), 0.062, 0.058, felt, `upperarm_${s}`);
    limb(at(`lowerarm_${s}`), at(`hand_${s}`), 0.058, 0.055, felt, `lowerarm_${s}`);
    const mitt = mesh(plush(0.07 * pw, 0.07 * pw, 0.07 * pw, 16), cream);
    const dir = at(`hand_${s}`).sub(at(`lowerarm_${s}`)).normalize();
    mitt.position.copy(at(`hand_${s}`)).addScaledVector(dir, 0.04 * pw);
    hang(mitt, `hand_${s}`);
  }

  // ---------- 꼬리 (엉덩이 뒤에서 위로 말림, 3마디) ----------
  const tail = [];
  {
    let parent = new THREE.Group();
    parent.position.copy(pelvis).add(V(0, -0.02, -0.15 * bw));
    parent.rotation.x = -0.95;                 // 뒤로 뻗었다가 위로 말림
    hang(parent, 'pelvis');
    const sl = 0.13 * L.tail, gap = 0.17 * L.tail;
    for (let i = 0; i < 3; i++) {
      const j = i === 0 ? parent : new THREE.Group();
      if (i) { j.position.set(0, gap, 0); parent.add(j); }
      const seg = mesh(new THREE.CapsuleGeometry((0.05 - i * 0.007) * L.tailThick, sl, 4, 8), i === 2 && stripe ? stripe : felt);
      seg.position.y = gap / 2; j.add(seg);
      tail.push(j); parent = j;
    }
  }

  // ---------- 머리 (2등신: 크게) ----------
  const HR = HEAD_R * L.head;
  const head = new THREE.Group();
  head.position.copy(at('Head')).add(V(0, HR * 0.78 * L.headH, 0.03));
  const bob = new THREE.Group();              // 착지할 때 머리만 출렁(쫀득함)
  head.add(bob);
  const face = new THREE.Group();             // +x를 보고 만든 뒤 +z(앞)로 돌림
  face.rotation.y = -Math.PI / 2;
  face.scale.setScalar(HR / 0.27);
  bob.add(face);
  const cw = L.cheek, hh = L.headH;
  const headGeo = plush(0.27, 0.25 * hh, 0.29 * cw, 32);
  face.add(mesh(headGeo, felt));
  const top = 0.25 * hh;
  if (L.muzzle > 0.02) {
    const m = L.muzzle;
    const muzzle = mesh(plush(0.1 * m, 0.075 * m, 0.14 * m), cream); muzzle.position.set(0.27 - 0.06 * m, -0.07, 0); face.add(muzzle);
  }
  if (stripe) for (const z of [-0.07, 0, 0.07]) {
    const s = mesh(new THREE.CapsuleGeometry(0.016, 0.09, 3, 6), stripe);
    s.position.set(0.05, top - 0.015, z); s.rotation.z = Math.PI / 2 - 0.5; face.add(s);
  }
  const ears = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(0.0, top - 0.06, s * L.earGap * cw); ear.rotation.set(s * L.earTilt, 0, -0.1);
    const flick = new THREE.Group(); ear.add(flick);   // 맞으면 귀가 납작
    const er = 0.1 * L.ear, eh = 0.18 * L.ear * L.earPoint;
    const outer = mesh(new THREE.ConeGeometry(er, eh, 3, 1), felt);
    const inner = mesh(new THREE.ConeGeometry(er * 0.6, eh * 0.66, 3, 1), pink); inner.position.set(er * 0.3, -eh * 0.05, 0);
    for (const m of [outer, inner]) { m.position.y += eh * 0.45; m.rotation.y = Math.PI / 6; flick.add(m); }
    face.add(ear); ears.push(flick);
  }
  const er = 0.045 * L.eye;
  const eyeX = (z) => Math.sqrt(Math.max(0, 1 - (z / (0.29 * cw)) ** 2 - (L.eyeY / (0.25 * hh)) ** 2)) * 0.27 - 0.022;
  for (const s of [-1, 1]) {
    const z = s * L.eyeGap * cw;
    const e = mesh(new THREE.CylinderGeometry(er, er, 0.022, 20), btn);
    e.rotation.z = Math.PI / 2; e.position.set(eyeX(z), L.eyeY, z); e.rotation.y = s * 0.35; face.add(e);
    if (L.shine) { const sh = new THREE.Mesh(new THREE.SphereGeometry(er * 0.28, 8, 6), new THREE.MeshBasicMaterial({ color: '#fffaf0' })); sh.position.set(eyeX(z) + 0.014, L.eyeY + er * 0.4, z - s * er * 0.2); face.add(sh); }
    if (L.blush > 0.02) {
      const b = mesh(new THREE.CylinderGeometry(0.035 * L.blush + 0.01, 0.035 * L.blush + 0.01, 0.01, 16), blushM);
      const bz = s * (L.eyeGap * cw + 0.06);
      b.rotation.z = Math.PI / 2; b.position.set(eyeX(bz) + 0.004, L.eyeY - 0.07, bz); b.rotation.y = s * 0.6; face.add(b);
    }
  }
  const st = createStitches(thread, 0.008);
  for (const s of [-1, 1]) { const z = s * L.eyeGap * cw, c = V(eyeX(z) + 0.013, L.eyeY, z); st.add(c, V(0, 1, 1), er * 0.9, '#e8dcc4'); st.add(c, V(0, 1, -1), er * 0.9, '#e8dcc4'); }
  const nx = L.muzzle > 0.02 ? 0.27 + 0.035 * L.muzzle : 0.27, n = L.nose;
  for (let k = -2; k <= 2; k++) st.add(V(nx, -0.04, k * 0.008 * n), V(0, 1, -k * 0.2), 0.035 * n, '#e07a8e', 1.2);
  st.add(V(nx - 0.005, -0.085, 0.02), V(0, -0.6, 1), 0.04, '#5a2e28'); st.add(V(nx - 0.005, -0.085, -0.02), V(0, -0.6, -1), 0.04, '#5a2e28');
  if (L.whisker > 0.02) for (const s of [-1, 1]) for (const k of [-1, 0, 1]) st.add(V(nx - 0.01, -0.06 + k * 0.02, s * (0.2 + 0.05 * (L.whisker - 1))), V(0.05, k * 0.25, s), 0.2 * L.whisker, '#f7eedd', 0.7);
  for (let a = 1.0; a <= 2.9; a += 0.19) st.add(V(Math.cos(a) * 0.262, Math.sin(a) * 0.245 * hh, 0), V(-Math.sin(a), Math.cos(a), 0), 0.05, L.stripes ? L.stripe_c : '#8c8a96');
  face.add(st.build());
  if (L.fur > 0.02) {
    face.add(fuzz(headGeo, Math.round(900 * L.fur), { long: 0.012 + 0.01 * L.fur, colour: L.body_c, lean: 0.8, seed: 11 }));
    torso.add(fuzz(torsoGeo, Math.round(700 * L.fur), { long: 0.011 + 0.009 * L.fur, colour: L.body_c, lean: 0.8, seed: 23 }));
  }
  hang(head, 'Head');

  // 몸 솔기: 배 가운데
  const bst = createStitches(thread, 0.008);
  for (let k = 0.15; k <= 0.85; k += 0.12) { const p = pelvis.clone().lerp(neck, k).add(V(0, 0, 0.165 * bw)); bst.add(p, V(0, 1, 0), 0.045, L.stripes ? L.stripe_c : '#8c8a96'); }
  const seam = bst.build(); hang(seam, 'spine_02');

  // ---------- 동작 ----------
  const mixer = new THREE.AnimationMixer(object);
  const actions = {};
  for (const [name, clip] of Object.entries(man.clips)) actions[name] = mixer.clipAction(clip);
  const motion = man.motion;
  const on = new Set();
  /**
   * 여러 동작을 비율대로 섞은 자세: mix = [[이름, 시각, 비율], ...] (비율 합 1)
   * 동작이 바뀔 때 툭 끊기지 않게 잠깐 섞어 넘어가는 데 쓴다.
   */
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
  /** 꼬리 살랑 */
  function swish(t, amt = 1) {
    // 첫 마디는 엉덩이에 고정, 나머지 마디가 위로 말리고 옆으로 살랑
    tail.forEach((j, i) => { if (!i) return; j.rotation.z = Math.sin(t * 2.4 - i * 0.7) * 0.35 * amt; j.rotation.x = L.tailCurl + Math.sin(t * 1.3 + i) * 0.08; });
  }
  /** 하얗게 번쩍 (0~1) */
  function flash(k) { for (const m of mats) { m.emissive.setRGB(1, 0.97, 0.9); m.emissiveIntensity = k * 0.38; } }
  return { object, B, pose, poseMix, swish, flash, ears, bob, tail, actions, motion, kind, look: L, clips: man.clips };
}
