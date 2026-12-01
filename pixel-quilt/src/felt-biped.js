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

let base = null;
/**
 * 뼈대와 동작을 한 번만 불러온다.
 * - 엉덩이 높이 값은 짧아진 다리에 맞춰 줄인다.
 * - 뿌리(root)의 이동은 동작에서 빼고 따로 둔다(motion[name](t) → 그 시점까지 움직인 거리, 고양이 크기로).
 *   그래야 게임이 고양이를 옮기고, 오르기처럼 몸이 올라가는 동작도 우리가 정한 칸 높이에 맞출 수 있다.
 */
// window.CAT_MOVES: 다른 주소에서 불러올 때(artifact 미리보기는 .json 형태)
export async function loadCatRig(onProgress) {
  if (base) return base;
  const gltf = await new GLTFLoader().loadAsync(window.CAT_MOVES || './figure/cat-moves.glb', (e) => e.total && onProgress?.(e.loaded / e.total));
  const clips = {}, motion = {};
  for (const clip of gltf.animations) {
    const root = clip.tracks.find((t) => t.name === 'root.position');
    for (const tr of clip.tracks) if (tr.name === 'pelvis.position') for (let i = 0; i < tr.values.length; i++) tr.values[i] *= K.leg;
    if (root) {
      const r = root.clone();
      for (let i = 0; i < r.values.length; i++) r.values[i] *= K.leg;
      const it = r.createInterpolant(), out = new THREE.Vector3();
      const r0 = new THREE.Vector3().fromArray(r.values, 0);
      // root의 부모(Armature)는 glTF 좌표(y 위, z 앞)라 그대로 고양이 공간
      motion[clip.name] = (t) => out.fromArray(it.evaluate(Math.min(Math.max(t, 0), clip.duration))).sub(r0);
    }
    clips[clip.name] = new THREE.AnimationClip(clip.name, clip.duration, clip.tracks.filter((t) => !t.name.startsWith('root.')));
  }
  base = { object: gltf.scene, clips, motion };
  return base;
}

function shrink(B) {
  const mul = (name, k) => B[name] && B[name].position.multiplyScalar(k);
  for (const s of ['l', 'r']) {
    mul(`calf_${s}`, K.leg); mul(`foot_${s}`, K.leg); mul(`ball_${s}`, K.leg);
    mul(`thigh_${s}`, K.hipWide);
    mul(`clavicle_${s}`, K.spine); mul(`upperarm_${s}`, K.spine);
    mul(`lowerarm_${s}`, K.arm); mul(`hand_${s}`, K.arm);
  }
  mul('pelvis', K.leg);
  for (const n of ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head']) mul(n, K.spine);
}

const plush = (rx, ry, rz, seg = 28) => { const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)); g.scale(rx, ry, rz); return g; };

/** 고양이 인형 하나: 뼈대 복사본에 천 부품을 매달아 돌려준다 */
export function makeBipedCat(fabrics, man, kind = 'cheese') {
  const C = CATS[kind];
  const object = cloneSkeleton(man.object);
  const B = {};
  object.traverse((o) => { if (o.name) B[o.name] = o; });   // 메시 없는 뼈대라 마디는 보통 Object3D
  shrink(B);
  object.updateMatrixWorld(true);
  const at = (n) => new THREE.Vector3().setFromMatrixPosition(B[n].matrixWorld);

  const felt = fabrics.felt(C.body), cream = fabrics.felt(C.cream), pink = fabrics.felt('#F2A3B2');
  const stripe = C.stripe ? fabrics.felt(C.stripe) : null;
  const thread = fabrics.thread();
  const btn = new THREE.MeshPhysicalMaterial({ color: '#1E1714', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
  const mesh = (g, m) => cast(new THREE.Mesh(g, m));
  /** 지금 서 있는 자리 그대로 뼈에 매단다 */
  const hang = (obj, bone) => { object.add(obj); obj.updateMatrixWorld(true); B[bone].attach(obj); return obj; };
  /** 두 점 사이를 잇는 솜 넣은 원통 (팔다리) */
  const limb = (a, b, r0, r1, mat, bone) => {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r1, r0, len, 14, 1);
    const m = mesh(g, mat);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    hang(m, bone);
    const ball = mesh(plush(r0 * 1.02, r0 * 1.02, r0 * 1.02, 14), mat);   // 관절 둥글게
    ball.position.copy(a); hang(ball, bone);
  };

  // ---------- 다리와 발 ----------
  for (const s of ['l', 'r']) {
    limb(at(`thigh_${s}`), at(`calf_${s}`), 0.085, 0.075, felt, `thigh_${s}`);
    limb(at(`calf_${s}`), at(`foot_${s}`), 0.075, 0.068, felt, `calf_${s}`);
    const paw = mesh(plush(0.075, 0.055, 0.11, 16), cream);
    paw.position.copy(at(`foot_${s}`)).add(V(0, -0.015, 0.045));
    hang(paw, `foot_${s}`);
  }

  // ---------- 엉덩이, 몸통, 배 ----------
  const pelvis = at('pelvis'), neck = at('neck_01');
  const hips = mesh(plush(0.19, 0.13, 0.16), felt);
  hips.position.copy(pelvis).add(V(0, 0.02, 0)); hang(hips, 'pelvis');
  const torsoGeo = plush(0.2, neck.y - pelvis.y > 0 ? (neck.y - pelvis.y) * 0.62 : 0.18, 0.17);
  const torso = mesh(torsoGeo, felt);
  torso.position.copy(pelvis).lerp(neck, 0.48); hang(torso, 'spine_02');
  const belly = mesh(plush(0.13, (neck.y - pelvis.y) * 0.45, 0.08), cream);
  belly.position.copy(torso.position).add(V(0, -0.03, 0.12)); hang(belly, 'spine_02');
  if (stripe) for (const k of [0.25, 0.5, 0.75]) {
    const s = mesh(new THREE.TorusGeometry(0.19, 0.016, 6, 24, Math.PI * 0.75), stripe);
    s.position.copy(pelvis).lerp(neck, k); s.rotation.set(Math.PI / 2, 0, Math.PI * 0.62); s.scale.set(1.04, 0.9, 1);
    hang(s, 'spine_02');
  }
  if (kind === 'tux') { const bib = mesh(plush(0.11, 0.12, 0.06), cream); bib.position.copy(neck).add(V(0, -0.06, 0.13)); hang(bib, 'spine_03'); }

  // ---------- 팔과 벙어리장갑 손 ----------
  for (const s of ['l', 'r']) {
    limb(at(`upperarm_${s}`), at(`lowerarm_${s}`), 0.062, 0.058, felt, `upperarm_${s}`);
    limb(at(`lowerarm_${s}`), at(`hand_${s}`), 0.058, 0.055, felt, `lowerarm_${s}`);
    const mitt = mesh(plush(0.07, 0.07, 0.07, 16), cream);
    const dir = at(`hand_${s}`).sub(at(`lowerarm_${s}`)).normalize();
    mitt.position.copy(at(`hand_${s}`)).addScaledVector(dir, 0.04);
    hang(mitt, `hand_${s}`);
  }

  // ---------- 꼬리 (엉덩이 뒤에서 위로 말림, 3마디) ----------
  const tail = [];
  {
    let parent = new THREE.Group();
    parent.position.copy(pelvis).add(V(0, -0.02, -0.15));
    parent.rotation.x = -0.95;                 // 뒤로 뻗었다가 위로 말림
    hang(parent, 'pelvis');
    for (let i = 0; i < 3; i++) {
      const j = i === 0 ? parent : new THREE.Group();
      if (i) { j.position.set(0, 0.17, 0); parent.add(j); }
      const seg = mesh(new THREE.CapsuleGeometry(0.05 - i * 0.007, 0.13, 4, 8), i === 2 && stripe ? stripe : felt);
      seg.position.y = 0.085; j.add(seg);
      tail.push(j); parent = j;
    }
  }

  // ---------- 머리 (2등신: 크게) ----------
  const head = new THREE.Group();
  head.position.copy(at('Head')).add(V(0, HEAD_R * 0.78, 0.03));
  const face = new THREE.Group();             // +x를 보고 만든 뒤 +z(앞)로 돌림
  face.rotation.y = -Math.PI / 2;
  face.scale.setScalar(HEAD_R / 0.27);
  head.add(face);
  const headGeo = plush(0.27, 0.25, 0.29, 32);
  face.add(mesh(headGeo, felt));
  const muzzle = mesh(plush(0.1, 0.075, 0.14), cream); muzzle.position.set(0.21, -0.07, 0); face.add(muzzle);
  if (stripe) for (const z of [-0.07, 0, 0.07]) {
    const s = mesh(new THREE.CapsuleGeometry(0.016, 0.09, 3, 6), stripe);
    s.position.set(0.05, 0.235, z); s.rotation.z = Math.PI / 2 - 0.5; face.add(s);
  }
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(0.0, 0.19, s * 0.14); ear.rotation.set(s * 0.35, 0, -0.1);
    const outer = mesh(new THREE.ConeGeometry(0.1, 0.18, 3, 1), felt);
    const inner = mesh(new THREE.ConeGeometry(0.06, 0.12, 3, 1), pink); inner.position.set(0.03, -0.01, 0);
    for (const m of [outer, inner]) { m.position.y += 0.08; m.rotation.y = Math.PI / 6; ear.add(m); }
    face.add(ear);
  }
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.022, 20), btn);
    e.rotation.z = Math.PI / 2; e.position.set(0.245, 0.02, s * 0.1); e.rotation.y = s * 0.35; face.add(e);
  }
  const st = createStitches(thread, 0.008);
  for (const s of [-1, 1]) { const c = V(0.258, 0.02, s * 0.1); st.add(c, V(0, 1, 1), 0.04, '#e8dcc4'); st.add(c, V(0, 1, -1), 0.04, '#e8dcc4'); }
  for (let k = -2; k <= 2; k++) st.add(V(0.305, -0.04, k * 0.008), V(0, 1, -k * 0.2), 0.035, '#e07a8e', 1.2);
  st.add(V(0.3, -0.085, 0.02), V(0, -0.6, 1), 0.04, '#5a2e28'); st.add(V(0.3, -0.085, -0.02), V(0, -0.6, -1), 0.04, '#5a2e28');
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) st.add(V(0.29, -0.06 + k * 0.02, s * 0.2), V(0.05, k * 0.25, s), 0.2, '#f7eedd', 0.7);
  for (let a = 1.0; a <= 2.9; a += 0.19) st.add(V(Math.cos(a) * 0.262, Math.sin(a) * 0.245, 0), V(-Math.sin(a), Math.cos(a), 0), 0.05, C.stripe || '#8c8a96');
  face.add(st.build());
  face.add(fuzz(headGeo, 900, { long: 0.022, colour: C.body, lean: 0.8, seed: 11 }));
  hang(head, 'Head');
  torso.add(fuzz(torsoGeo, 700, { long: 0.02, colour: C.body, lean: 0.8, seed: 23 }));

  // 몸 솔기: 배 가운데
  const bst = createStitches(thread, 0.008);
  for (let k = 0.15; k <= 0.85; k += 0.12) { const p = pelvis.clone().lerp(neck, k).add(V(0, 0, 0.165)); bst.add(p, V(0, 1, 0), 0.045, C.stripe || '#8c8a96'); }
  const seam = bst.build(); hang(seam, 'spine_02');

  // ---------- 동작 ----------
  const mixer = new THREE.AnimationMixer(object);
  const actions = {};
  for (const [name, clip] of Object.entries(man.clips)) actions[name] = mixer.clipAction(clip);
  const motion = man.motion;
  let current = null;
  /** 클립 name을 t초 시점의 자세로 (하나만 재생, 섞지 않음) */
  function pose(name, t, loop = true) {
    const a = actions[name];
    if (current !== a) { mixer.stopAllAction(); a.reset().play(); current = a; }
    const d = a.getClip().duration;
    a.time = loop ? t % d : Math.min(t, d - 1e-3);
    mixer.update(0);
  }
  /** 꼬리 살랑 */
  function swish(t, amt = 1) {
    // 첫 마디는 엉덩이에 고정, 나머지 마디가 위로 말리고 옆으로 살랑
    tail.forEach((j, i) => { if (!i) return; j.rotation.z = Math.sin(t * 2.4 - i * 0.7) * 0.35 * amt; j.rotation.x = 0.5 + Math.sin(t * 1.3 + i) * 0.08; });
  }
  return { object, B, pose, swish, actions, motion, kind, clips: man.clips };
}
