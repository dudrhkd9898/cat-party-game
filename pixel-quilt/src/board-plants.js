// 섬 말판에 심은 나무·덤불·돌·알갱이 풀(2026-12-23). 자리 public/board/land-props.json ← tools/board/make_land.py, 모양 public/props/board.glb ← tools/props/make_board.py
// 판마다 칸 배치가 다르므로, 칸과 길에 닿거나 카메라 앞에서 칸을 가리는 것은 그 판에서만 뺀다.
import * as THREE from 'three';
import { loadProps, propMaterial, prop } from './props.js';

const SIZE = { Tree: [0.62, 1.8], Pine: [0.5, 1.95], Bush: [0.32, 0.45], Rock: [0.4, 0.6], Snai: [0.2, 0.28], Fern: [0.26, 0.2], Grai: [0.12, 0.14], Tuft: [0.07, 0.16], Flow: [0.07, 0.16] };   // 반지름, 키(m)
let once = null;
export const loadPlants = () => (once ||= Promise.all([loadProps('board'), fetch('./board/land-props.json').then((r) => r.json())]).then(([G, P]) => ({ G, ...P })).catch((e) => { once = null; throw e; }));
/** keep = 비워 둘 점들(칸·길·이정표). 반환 {group, throne(자리) → 서는 높이} */
export function createPlants({ G, ears, props }, U) {
  const group = new THREE.Group(), mat = propMaterial(U, { rim: 0.4, color: '#fff3ea' }), V = (x, y, z) => new THREE.Vector3(x, y, z), one = (n, x, y, z, s = 1, yaw = 0) => { const m = prop(G, n, mat); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = yaw; group.add(m); return m; };
  one('Gate', ears[0][0], ears[0][2] - 0.08, -ears[0][1], 1.15, 0.12); one('BigTree', ears[1][0], ears[1][2] - 0.1, -ears[1][1], 1.1, 0.4);
  const views = [[0, 0.2], [0.3, 0.2], [-0.3, 0.2], [0, 0.36]].map(([y, p]) => V(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)));
  function sow(keep) {
    const by = {}, q = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0);
    for (const [n, x, by_, y, yaw, s] of props) {
      const z = -by_, [r0, h0] = SIZE[n.slice(0, 4)], r = r0 * s, h = h0 * s; let ok = true;
      for (const p of keep) {
        const dx = p.x - x, dz = p.z - z; if (Math.abs(p.y - y) < Math.max(1.2, h) && dx * dx + dz * dz < (r + 0.42) ** 2) { ok = false; break; }
        if (h > 0.4 && Math.abs(dx) < 4 && dz < 0.5 && dz > -11) for (const v of views) { for (let k = 0.4; k < 11 && ok; k += 0.3) { q.copy(p).addScaledVector(v, k); if (q.y > y - 0.1 && q.y - 0.35 < y + h && (q.x - x) ** 2 + (q.z - z) ** 2 < (r + 0.12) ** 2) ok = false; } if (!ok) break; }
        if (!ok) break;
      }
      if (ok) (by[n] ||= []).push(M.compose(V(x, y - 0.015, z), Q.setFromAxisAngle(Y, yaw), V(s, s, s)).clone());
    }
    for (const n in by) { const m = new THREE.InstancedMesh(G[n], mat, by[n].length); by[n].forEach((k, i) => m.setMatrixAt(i, k)); m.castShadow = !/Tuft|Flow/.test(n); m.receiveShadow = true; m.name = n; m.computeBoundingSphere(); group.add(m); }
    return Object.values(by).reduce((a, b) => a + b.length, 0);
  }
  return { group, sow, throne: (p) => { one('Throne', p.x, p.y - 0.03, p.z); return 0.5; } };
}
