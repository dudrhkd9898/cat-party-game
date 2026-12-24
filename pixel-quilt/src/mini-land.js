// 새 미니게임 첫 판들이 같이 쓰는 둥근 바위(2026-12-25): 보랏빛 바위에 풀 덮개가 두툼하게 흘러내린 모양. 꾸미기 단계에서 블렌더 모델로 바꿀 것
import * as THREE from 'three';
import { tinted } from './fish-scene.js';
const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** 네모난 듯 둥근 바위 하나의 그물. (x, y, z) = 바닥 가운데(세계), w·h·d 크기. p 가 클수록 네모남 */
export function softRock({ x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, p = 5, top = '#b7d27e', side = '#bfa0c8', low = '#957fbd', lid = 0.2, wob = 0.05, seed = 1 }) {
  const g = new THREE.SphereGeometry(1, 72, 44), q = g.attributes.position, v = new THREE.Vector3(), H = [];
  for (let i = 0; i < q.count; i++) {
    v.fromBufferAttribute(q, i); const s = (Math.abs(v.x) ** p + Math.abs(v.y) ** p + Math.abs(v.z) ** p) ** (-1 / p), a = Math.atan2(v.z, v.x), n = 1 + wob * (Math.sin(a * 3 + seed * 2.1) * 0.6 + Math.sin(a * 7 + seed) * 0.4 + 0.5 * Math.sin(v.y * 4 + a * 2 + seed)); v.multiplyScalar(s); const Y = (v.y + 1) / 2 * h, edge = h - lid - 0.09 * Math.sin(a * 6 + seed * 3) - 0.05 * Math.sin(a * 13 + seed), k = sm((Y - edge) / 0.05); H.push([Y, k]); const out = 1 + 0.045 * k * (1 - sm((v.y - 0.97) / 0.03) * 0.5);
    q.setXYZ(i, x + v.x * n * w / 2 * out, y + Y + (v.y > 0.6 ? 0.03 * Math.sin(v.x * 5 * w + seed) * sm((v.y - 0.6) / 0.4) : 0), z + v.z * n * d / 2 * out);
  }
  g.computeVertexNormals(); const G = tinted(g, side), C = G.attributes.color, T = new THREE.Color(top), S = new THREE.Color(side), L = new THREE.Color(low), k = new THREE.Color();
  H.forEach(([Y, a], i) => { const band = 0.5 + 0.5 * Math.sin(Y * 9 + seed * 2 + Math.sin(i * 0.02) * 0.2); k.copy(L).lerp(S, sm(Y / (h * 0.75))).multiplyScalar(0.95 + 0.08 * band).lerp(T, a); C.setXYZ(i, k.r, k.g, k.b); }); return G;
}
