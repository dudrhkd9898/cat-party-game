// 부푼 구름(2026-12-23, 파스텔 구름 섬 영상 기준): 넓적한 윗덩어리 + 밑에 들어간 작은 덩어리, 또렷하게 갈리는 그늘, 하얗게 빛나는 가장자리.
// 모양 public/cloud/cloud.glb ← tools/cloud/make_cloud.py (점 색 R = 해가 닿는 정도, G = 아랫부분). 색은 여기서만 칠함
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';

/** 색: 가운데, 가장자리 쪽(밝게 번짐), 윗덩어리의 그늘, 아랫덩어리, 아랫덩어리 가장자리 쪽, 빛나는 테 (모두 영상에서 잰 색) */
export const CLOUD_PAL = {
  night: ['#8f7cc9', '#b9a2e0', '#6a5aa8', '#574a97', '#7566b4', '#b39cdc'],      // 밤(안개 미로): 분홍 구름을 달빛 아래로
  pink: ['#f9d6e5', '#fff3ee', '#e3bfe0', '#c8b3ec', '#dccbf7', '#fffdf3'],      // 뒤쪽 큰 구름(분홍빛 흰색) + 연보라 아래
  far: ['#ffd9d2', '#ffeedd', '#f6c2c4', '#e9b9d2', '#f3cbd8', '#fff6e4'],       // 먼바다 구름바다(복숭아빛)
  foam: ['#f4fdff', '#ffffff', '#cdeef4', '#bfe3f0', '#dcf5f8', '#ffffff'],      // 폭포 물보라
  mint: ['#8be3d5', '#c1ebf2', '#a3b4e0', '#c8b3ec', '#d6c6f6', '#fffdf0'],      // 발 딛는 작은 구름(청록) + 연보라 아래
};
const VERT = (halo) => `attribute vec3 color; varying vec3 vN, vV, vC; void main(){
  vec3 n = normalize(mat3(instanceMatrix) * normal), p = position; ${halo ? 'p += normal * 0.045;' : ''}
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vN = n; vV = cameraPosition - w.xyz; vC = color; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `varying vec3 vN, vV, vC; uniform vec3 uC[6], uSun;
void main(){
  vec3 n = normalize(vN), v = normalize(vV); float nv = clamp(dot(n, v), 0.0, 1.0), f = 1.0 - nv, w = 0.02 + fwidth(vC.r) * 0.7, l = dot(n, uSun);
  float lit = smoothstep(-0.10, 0.02, l) * smoothstep(0.42 - w, 0.42 + w, vC.r), low = smoothstep(0.35, 0.65, vC.g);
  vec3 top = mix(uC[0], uC[1], smoothstep(0.25, 0.95, f) * 0.9 + 0.25 * smoothstep(0.2, -0.6, n.y)), dark = mix(uC[2], mix(uC[3], uC[4], smoothstep(0.3, 0.9, f)), max(low, smoothstep(0.1, -0.7, n.y)));
  vec3 c = mix(dark, top, lit); c = mix(c, uC[5], smoothstep(0.54, 0.92, f) * 0.95);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
const HALO = `varying vec3 vN, vV, vC; uniform vec3 uC[6]; uniform float uHalo; void main(){ float nv = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC[5], uHalo * smoothstep(0.0, 0.42, nv)); 
  #include <colorspace_fragment>
}`;
let once = null;
export const loadClouds = (url = window.CLOUD_GLB || './cloud/cloud.glb') => (once ||= loadGLB(url).then((g) => [0, 1, 2, 3].map((i) => g.scene.getObjectByName('Cloud' + i).geometry)).catch((e) => { once = null; throw e; }));

/** units = [{kind 0~3, …}]. 반환 {group, set(i, x, y, z, r, yaw, 납작 0~1)} 다 놓은 뒤 flush() */
export function createClouds(geos, units, { pal = 'pink', halo = 0.55, sun = new THREE.Vector3(-0.3, 0.86, 0.42) } = {}) {
  const group = new THREE.Group(), uC = { value: CLOUD_PAL[pal].map((c) => new THREE.Color(c)) }, uSun = { value: sun.clone().normalize() }, slot = [], count = geos.map(() => 0);
  for (const u of units) slot.push([u.kind, count[u.kind]++]);
  const body = new THREE.ShaderMaterial({ vertexShader: VERT(false), fragmentShader: FRAG, uniforms: { uC, uSun } }), glow = new THREE.ShaderMaterial({ vertexShader: VERT(true), fragmentShader: HALO, uniforms: { uC, uHalo: { value: halo } }, side: THREE.BackSide, transparent: true, depthWrite: false });
  const M = geos.map((g, k) => (halo > 0 ? [body, glow] : [body]).map((m, h) => { const o = new THREE.InstancedMesh(g, m, Math.max(1, count[k])); o.count = count[k]; o.frustumCulled = false; o.castShadow = !h; o.renderOrder = h ? 3 : 0; group.add(o); return o; }));
  const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const F = new THREE.Frustum(), VP = new THREE.Matrix4(), sp = new THREE.Sphere(), all = M.map(([o]) => new Float32Array(o.instanceMatrix.array.length));
  return { group,
    /** 그리기 직전: 화면(과 그림자가 들어올 만한 둘레 pad m) 밖의 덩어리를 이번 그림에서 뺌 */
    trim(cam, pad = 1.5) {
      group.updateWorldMatrix(true, false); F.setFromProjectionMatrix(VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      M.forEach((L, k) => { let n = 0; for (let j = 0; j < count[k]; j++) { const a = j * 16, e = all[k]; mat.fromArray(e, a); const g = geos[k]; if (!g.boundingSphere) g.computeBoundingSphere(); sp.copy(g.boundingSphere).applyMatrix4(mat).applyMatrix4(group.matrixWorld); sp.radius += pad; if (!F.intersectsSphere(sp)) continue; for (const o of L) o.instanceMatrix.array.set(e.subarray(a, a + 16), n * 16); n++; } for (const o of L) { o.count = n; o.instanceMatrix.needsUpdate = true; } });
    },
    set(i, x, y, z, r, yaw = 0, flat = 0) { const [k, j] = slot[i]; mat.compose(p.set(x, y, z), q.setFromAxisAngle(Y, yaw), s.set(r * (1 + flat * 0.4), r * (1 - flat), r * (1 + flat * 0.4))); mat.toArray(all[k], j * 16); for (const o of M[k]) { o.count = count[k]; o.setMatrixAt(j, mat); } }, flush() { for (const m of M) for (const o of m) o.instanceMatrix.needsUpdate = true; } };
}
