// 고양이 뼈를 원하는 쪽으로(2026-12-24): 동작(poseMix)을 튼 다음, 팔·다리·목·꼬리 마디가 가리키는 방향만 바꾼다. 뿅망치 쥔 팔(hide-game.js)과 엔딩의 쉬는 자세(rest-poses.js)가 같이 씀.
import * as THREE from 'three';
const a = new THREE.Vector3(), b = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
/** bone 이 child 를 향하는 방향을 dir(화면 세계의 방향, 길이 1)로 k 만큼 돌림. 부르기 전에 고양이의 updateMatrixWorld(true) */
export function aim(bone, child, dir, k = 1) {
  if (!bone || !child || k <= 0) return; a.setFromMatrixPosition(bone.matrixWorld); b.setFromMatrixPosition(child.matrixWorld).sub(a).normalize();
  q0.setFromUnitVectors(b, dir); q1.identity().slerp(q0, k); turn(bone, q1);
}
/** bone 을 세계 회전 q 만큼 더 돌림 */
export function turn(bone, q) { bone.parent.getWorldQuaternion(q0); q2.copy(q0).invert().multiply(q).multiply(q0); bone.quaternion.premultiply(q2); bone.updateMatrixWorld(true); }
/** 두 마디 팔을 세계의 점 p 로 곧게 뻗음 */
export function reach(B, s, p, k = 1) { const u = B[`upperarm_${s}`], l = B[`lowerarm_${s}`], h = B[`hand_${s}`]; for (const [o, c] of [[u, l], [l, h]]) if (o && c) { const d = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); d.subVectors(p, d).normalize(); aim(o, c, d, k); } }
