// 엔딩에서 쉬는 자세 넷(2026-12-24 사용자가 고름): 1등 기대서 다리 꼬기 · 2등 엎드려 앞발과 꼬리 늘어뜨리기 · 3등 걸터앉아 다리 대롱대롱 · 4등 발라당.
// 동작 파일을 쓰지 않고 몸통·머리의 기울기와 팔다리·꼬리가 가리키는 쪽을 적어 둔다(고양이 앞 = +z, 왼쪽 = +x, 위 = +y). 어느 고양이 모델이든(반반 물리도) 같은 뼈 이름이면 됨.
import * as THREE from 'three';
import { aim, turn } from './limbs.js';
const S = Math.sin, V = (x, y, z) => new THREE.Vector3(x, y, z), E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const NEXT = { upperarm: 'lowerarm', lowerarm: 'hand', thigh: 'calf', calf: 'foot' };
/** hip = 엉덩이 관절 자리(앉는 면에서, 고양이 키 1 기준) · yaw = 몸이 보는 쪽 · body·chest·head = 기울기(차례로 얹음) · 나머지 = 뼈 → 가리키는 쪽 */
const POSE = {
  1: (t) => ({ yaw: 0.42, hip: [0, 0.01, -0.12], body: [-0.50, 0, 0], chest: [0.02 * S(t * 1.7), 0, 0], head: [0.40 + 0.03 * S(t * 1.7 + 1), -0.28 + 0.08 * S(t * 0.6), 0.10 + 0.04 * S(t * 0.6)],
    thigh_l: [0.10, 0.10, 1], calf_l: [0.0, -0.32, 1], thigh_r: [0.35, 0.55, 1], calf_r: [0.95, 0.30 + 0.18 * S(t * 2.6), 0.95], upperarm_l: [0.95, 0.25, -0.25], lowerarm_l: [0.15, 1, -0.35], upperarm_r: [-0.70, -0.70, 0.25], lowerarm_r: [0.55, -0.35, 0.9], tail_01: [-0.9, 0.0, 0.3], tail_02: [-0.7, 0.35 + 0.25 * S(t * 1.3), 0.6] }),
  2: (t) => ({ yaw: 0.45, hip: [-0.22, 0.08, 0.30], body: [1.50, 0, 0], chest: [-0.10 + 0.025 * S(t * 1.5), 0, 0], head: [-1.52 + 0.04 * S(t * 1.5), -0.30, 0.18 + 0.05 * S(t * 0.7)],
    thigh_l: [0.45, -0.05, -0.9], calf_l: [0.25, -0.05, -1], thigh_r: [-0.45, -0.05, -0.9], calf_r: [-0.25, -0.05, -1], upperarm_l: [0.42, -0.20, 1], lowerarm_l: [0.10 + 0.14 * S(t * 1.9), -1, 0.30], upperarm_r: [-0.42, -0.20, 1], lowerarm_r: [-0.10 + 0.14 * S(t * 1.9 + 0.6), -1, 0.30], tail_01: [-0.6, 0.25, -0.8], tail_02: [-0.7, 0.3 + 0.35 * S(t * 1.2), -0.5] }),
  3: (t) => ({ yaw: -0.22, hip: [0.06, 0.09, 0.85], body: [-0.12, 0, 0.05 * S(t * 1.6)], chest: [0.02, 0, 0.05 * S(t * 1.6 - 0.5)], head: [-0.06, 0, 0.13 * S(t * 1.6 - 0.9)],
    thigh_l: [0.30, -0.35 + 0.22 * S(t * 4.2), 1], calf_l: [0.12, -0.85 + 0.40 * S(t * 4.2 - 0.4), 0.9], thigh_r: [-0.30, -0.35 - 0.22 * S(t * 4.2), 1], calf_r: [-0.12, -0.85 - 0.40 * S(t * 4.2 - 0.4), 0.9], upperarm_l: [0.85, -0.8, -0.35], lowerarm_l: [0.35, -1, -0.1], upperarm_r: [-0.85, -0.8, -0.35], lowerarm_r: [-0.35, -1, -0.1], tail_01: [0.3, 0.1, -1], tail_02: [0.5, 0.6 + 0.3 * S(t * 2.1), -0.7] }),
  4: (t) => ({ yaw: -1.25, hip: [0.05, 0.17, 0.24], body: [-1.56, 0, 0], roll: 0.40, chest: [0.03 * S(t * 1.3), 0, 0], head: [-0.22, 0.12 * S(t * 0.5), 0.20],
    thigh_l: [0.85, 0.75, 0.35], calf_l: [0.70, 0.45, 0.8], thigh_r: [-0.75, 0.95, 0.35], calf_r: [-0.55, 0.85 + 0.5 * Math.max(0, S(t * 0.9)) * S(t * 9), 0.9], upperarm_l: [0.95, 0.30, -0.65], lowerarm_l: [0.45, 0.25, -1], upperarm_r: [-0.85, 0.85, -0.25], lowerarm_r: [-0.15, 0.75 + 0.12 * S(t * 1.3), 0.55], tail_01: [0.3, -0.05, 1], tail_02: [0.75 + 0.3 * S(t * 1.1), 0.05, 0.6] }),
};
/** 쉬는 자세 하나를 붙임. root = 고양이 묶음(자리 = 앉는 면), H = 화면에서의 키(m). update(t, k): k 0 → 1 로 자세에 들어감. off() = 원래 뼈로 */
export function restPose(doll, root, n, H) {
  const B = doll.B, keep = doll.half ? null : Object.values(B).filter((b) => b?.isBone || b?.isObject3D).map((b) => [b, b.quaternion.clone(), b.position.clone()]), F = new THREE.Quaternion(), Fi = new THREE.Quaternion(), p = V(), q = new THREE.Quaternion(), d = V();
  const back = () => { if (keep) for (const [b, r, o] of keep) { b.quaternion.copy(r); b.position.copy(o); } };
  const bend = (b, e, k) => { if (b) { q.identity().slerp(E(...e), k).premultiply(F).multiply(Fi); turn(b, q.clone()); } };
  let T = 0, K = 0;
  function apply() {
    const P = POSE[n](T), k = ease(K); root.updateWorldMatrix(true, false); root.getWorldQuaternion(F); Fi.copy(F).invert();
    p.setFromMatrixPosition(B.pelvis.matrixWorld); bend(B.pelvis, P.body, k); if (P.roll) { d.set(0, 0, -1).applyQuaternion(F); turn(B.pelvis, new THREE.Quaternion().setFromAxisAngle(d, P.roll * k)); }
    d.set(...P.hip).multiplyScalar(H).applyQuaternion(F).add(root.position); p.lerp(d, k); B.pelvis.parent.worldToLocal(p); B.pelvis.position.copy(p); B.pelvis.updateMatrixWorld(true);
    bend(B.spine_02, P.chest, k); bend(B.Head, P.head, k);
    for (const [a, b] of Object.entries(NEXT)) for (const s of ['_l', '_r']) if (P[a + s]) aim(B[a + s], B[b + s], d.set(...P[a + s]).normalize().applyQuaternion(F), k);
    for (const [a, b] of [['tail_01', 'tail_02'], ['tail_02', 'tail_03']]) if (P[a]) aim(B[a], B[b], d.set(...P[a]).normalize().applyQuaternion(F), k);
  }
  if (doll.half) doll.object.post = apply;
  return { yaw: POSE[n](0).yaw, update(t, k) { T = t; K = k; if (!doll.half) { back(); root.updateMatrixWorld(true); apply(); } }, off() { back(); if (doll.half) doll.object.post = null; } };
}
