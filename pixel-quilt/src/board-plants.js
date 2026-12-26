// 섬 말판에 심은 나무·덤불·돌·알갱이 풀(2026-12-23). 자리 public/board/land-props.json ← tools/board/make_land.py, 모양 public/props/board.glb ← tools/props/make_board.py
// 판마다 칸 배치가 다르므로, 칸과 길에 닿거나 카메라 앞에서 칸을 가리는 것은 그 판에서만 뺀다.
import * as THREE from 'three';
import { clump } from './thrift.js';
import { loadProps, propMaterial, prop } from './props.js';

const SIZE = { Tree: [0.62, 1.8], Pine: [0.5, 1.95], Bush: [0.32, 0.45], Rock: [0.4, 0.6], Snai: [0.2, 0.28], Fern: [0.26, 0.2], Grai: [0.12, 0.14], Tuft: [0.07, 0.16], Flow: [0.07, 0.16] };   // 반지름, 키(m)
let once = null;
export const loadPlants = () => (once ||= Promise.all([loadProps('board'), fetch('./board/land-props.json').then((r) => r.json()), loadProps('walls')]).then(([G, P, W]) => ({ G, W: Object.fromEntries(Object.entries(W).map(([n, g]) => [n, /^Ledge/.test(n) ? asLand(g) : g])), ...P })).catch((e) => { once = null; throw e; }));
/** 바위 턱을 땅 재질이 읽는 점 값으로: (둘레 가림, 0, 0, 0) */
function asLand(g) { const c = g.attributes.color, o = new Float32Array(c.count * 4); for (let i = 0; i < c.count; i++) o[i * 4] = c.itemSize > 3 ? c.getW(i) : 1; g.setAttribute('color', new THREE.BufferAttribute(o, 4)); return g; }
const WALL = { LedgeA: [0.80, 0.42], LedgeB: [0.60, 0.40], LedgeC: [1.08, 0.46], VineMint: [0.42, 1.05], VineLime: [0.42, 0.8], VineRose: [0.42, 0.9]};      // 반 너비, 아래로 내려온 길이(m)
const GAP = { LedgeC: [0.9, 0.9], LedgeA: [0.55, 0.5], LedgeB: [0.45, 0.35], VineMint: [0.30, 0.1], VineLime: [0.30, 0.1], VineRose: [0.30, 0.1] };      // 서로 비워 두는 거리(옆, 위아래)
/** 턱 위에 올리는 것 [이름, 좌우, 앞뒤, 크기] */
const ON = { LedgeA: [[['BushMint', -0.30, 0.02, 0.62], ['FlowerS1', 0.10, 0.16, 1.2], ['TuftS2', 0.34, 0.08, 1.3]], [['BushLime', 0.24, 0.0, 0.58], ['FlowerS3', -0.18, 0.18, 1.25], ['GrainBlue', -0.38, 0.04, 1.0]], [['TuftS1', -0.30, 0.10, 1.4], ['FlowerS2', 0.0, 0.18, 1.3], ['BushRose', 0.32, 0.0, 0.60]]],
  LedgeB: [[['BushRose', 0.06, 0.0, 0.62], ['TuftS1', -0.26, 0.10, 1.2]], [['GrainPink', -0.12, 0.08, 1.2], ['FlowerS1', 0.16, 0.12, 1.2], ['TuftS2', 0.28, 0.02, 1.1]]],
  LedgeC: [[['BushMint', -0.58, 0.0, 0.80], ['BushLime', -0.22, -0.04, 0.60], ['FlowerS2', 0.08, 0.20, 1.3], ['GrainBlue', 0.42, 0.14, 1.2], ['TuftS1', 0.68, 0.06, 1.4]], [['PineMint', 0.48, -0.06, 0.52], ['BushRose', 0.12, 0.04, 0.60], ['TuftS2', -0.20, 0.18, 1.4], ['FlowerS3', -0.50, 0.14, 1.3]]] };
/** keep = 비워 둘 점들(칸·길·이정표). 반환 {group, throne(자리) → 서는 높이} */
/** land = 땅 재질 {rock, top}(board-land.js mats) */
export function createPlants({ G, W, ears, props, walls = [] }, U, land) {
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
    // 벽: 자리(walls)를 앞에서부터 보며 칸·길 둘레와 이미 붙인 것을 피해 고르고, 턱 위에 덤불과 꽃을 올림
    const put = [];
    walls.forEach(([n, x, by_, y, yaw, s], i) => {
      const z = -by_, [w, h] = WALL[n].map((v) => v * s), vine = n[0] === 'V', [sx, sy] = GAP[n]; for (const q of put) if (Math.abs(q[2] - z) < 2 && Math.abs(q[0] - x) < q[3] + w + sx && q[1] - q[4] < y + 0.45 + sy && y - h < q[1] + 0.45 + sy) return;
      for (const p of keep) if (Math.abs(p.z - z) < 2.6 && Math.abs(p.x - x) < w + (vine ? 0.24 : 0.30) && p.y > y - h - 0.95 && p.y < y + (vine ? 0.05 : 0.55)) return;
      put.push([x, y, z, w, h]);
      const k = M.compose(V(x, y, z), Q.setFromAxisAngle(Y, yaw), V(s, s, s)).clone(), on = ON[n]; if (!on) { (by[n] ||= []).push(k); return; }
      (by[n + '_R'] ||= []).push(k); (by[n + '_L'] ||= []).push(k); for (const [m, a, b, c] of on[i % on.length]) (by[m] ||= []).push(k.clone().multiply(M.compose(V(a, 0.03, b), Q.setFromAxisAngle(Y, i * 1.7 + a * 9), V(c / s, c / s, c / s))));
    });
    sow.count = put.length; for (const n in by) { const m = new THREE.InstancedMesh(G[n] || W[n], /_R$/.test(n) ? land.rock : /_L$/.test(n) ? land.top : mat, by[n].length); by[n].forEach((k, i) => m.setMatrixAt(i, k)); m.castShadow = !/Tuft|Flow/.test(n); m.receiveShadow = true; m.name = n; group.add(clump(m, 3)); }
    return Object.values(by).reduce((a, b) => a + b.length, 0);
  }
  return { group, sow, throne: (p) => { one('Throne', p.x, p.y - 0.03, p.z); return 0.5; } };
}
