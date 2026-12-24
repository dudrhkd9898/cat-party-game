// 어질어질 별(2026-12-24 사용자: "종이배 별표시 말판"): 고양이 머리 둘레를 도는 통통한 노란 별 셋. 말판(떨어진 뒤)과 종이배(워터볼에 맞은 뒤)가 같은 것을 씀
import * as THREE from 'three';
const shape = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.5 : 1, a = i / 10 * Math.PI * 2; return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r); }));
const puff = (d, b) => { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b * 0.9, bevelSegments: 3 }); g.translate(0, 0, -d / 2); return g; };
const up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), q = new THREE.Quaternion();
/** scene, n = 한꺼번에 어지러울 수 있는 고양이 수 */
export function createDizzy(scene, n) {
  const star = puff(0.2, 0.26), rim = puff(0.02, 0.46), gold = new THREE.MeshLambertMaterial({ color: '#ffd44c', emissive: '#a86a10', emissiveIntensity: 0.55 }), ink = new THREE.MeshBasicMaterial({ color: '#7a4526', side: THREE.BackSide });
  const G = Array.from({ length: n }, () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(star, gold); m.add(new THREE.Mesh(rim, ink)); g.add(m); } g.visible = false; scene.add(g); return g; });
  return {
    /** i번째 고양이: at = 머리 꼭대기(세계), k = 어지러운 정도 0~1(0 이면 숨김), t 초, cam = 보는 카메라, r = 도는 반지름 m, s = 별 크기 m */
    set(i, at, k, t, cam, r = 0.2, s = 0.035) {
      const g = G[i]; g.visible = k > 0.02; if (!g.visible) return; const z = Math.min(1, k * 3);
      g.children.forEach((m, j) => { const a = t * 5.2 + j * 2.094; m.position.copy(at).add(p.set(Math.cos(a) * r, 0.02 * Math.sin(t * 7 + j * 2), Math.sin(a) * r)); m.quaternion.copy(cam.quaternion).multiply(q.setFromAxisAngle(p.set(0, 0, 1), 0.35 * Math.sin(t * 6 + j * 2))); m.scale.setScalar(s * z); });
    },
    dispose() { for (const g of G) scene.remove(g); star.dispose(); rim.dispose(); gold.dispose(); ink.dispose(); },
  };
}
/** 고양이(makeFeltDoll 이 돌려준 것)의 머리 뼈 */
export function headOf(doll) { let h = doll.B?.Head; if (!h) doll.object.traverse((x) => { if (!h && /^head$/i.test(x.name)) h = x; }); return h || doll.object; }
/** 머리 뼈의 세계 자리에서 lift 만큼 위(머리 꼭대기) */
export const headTop = (h, lift, out) => out.setFromMatrixPosition(h.matrixWorld).addScaledVector(up, lift);
