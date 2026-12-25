// 미니게임 속 고양이(2026-12-23): 회색 임시 고양이 자리에 게임 고양이를 세움. front = 묶음 안에서 앞쪽 방향(라디안, +X 가 0). 반환 {root, act([[동작, 시각, 무게]…])}
import * as THREE from 'three';
import { makeFeltDoll } from './felt-doll.js';
let CS = 0;
/** 새 고양이(half)에만 있는 동작 → 예전 고양이가 대신 할 동작 */
const OLD = { Scoop: 'Push_Loop', Wobble: 'Swim_Idle_Loop', Blow: 'Idle_Loop', Crank: 'Push_Loop' };
export function miniCat(rig, fabrics, kind, { front = 0, size = 0.4 } = {}) {
  const c = makeFeltDoll(fabrics, rig, kind), o = c.object, root = new THREE.Group(); root.add(o);
  if (!CS) { c.poseMix([['Idle_Loop', 0, 1]]); o.updateMatrixWorld(true); CS = 1 / (c.tall || new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y); }
  o.scale.setScalar(CS * size); o.rotation.y = Math.PI / 2 + front; o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  return { root, doll: c, act(mix, t = 0) { c.poseMix(mix.map(([n, q, w]) => [c.half ? n : OLD[n] || n, Math.floor(q * 12) / 12, w])); c.swish?.(t, 1); } };
}
