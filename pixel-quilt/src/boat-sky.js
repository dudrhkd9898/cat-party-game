// 종이배의 하늘(2026-12-25 사용자: 하늘이 한 가지 색이라 심심함): 위는 파랑, 아래는 복숭아빛 + 옅은 새털구름 + 뭉게구름 + 가는 쪽 끝에 냥봉섬.
// 섬 그림 public/boat/isle.webp ← tools/boat/shot_island.py(타이틀 섬 모형을 찍은 것). 하늘은 맨 먼저 그리고 깊이를 지워서 늘 모든 것 뒤에 있음. 카메라를 따라다님: follow(카메라)
import * as THREE from 'three';
import { loadClouds, createClouds, CLOUD_PAL } from './cloud.js';
export const HAZE = '#f1e2da';      // 먼 곳이 녹아드는 색 = 지평선 색
CLOUD_PAL.dusk = ['#ffc9b4', '#ffe6c8', '#e79ab4', '#b98ac6', '#d6a3cf', '#ffe9b8'];      // 노을(생선 꼬치 굽기)
CLOUD_PAL.day = ['#fff6f1', '#ffffff', '#f7dfe0', '#d9d3f2', '#eae4fa', '#fffef8'];
/** az = 냥봉섬이 있는 쪽, size = 섬 그림의 크기 배수, low = 하늘을 이만큼(m) 내려 가까운 수평선에 맞춤. pal = 하늘 색 {low, mid, top, peach, cloud 구름 색 이름}, isle false = 섬 그림 없이 */
export async function createBoatSky(az = 0.10, size = 1, low = 0, { pal = {}, isle: withIsle = true } = {}) {
  const group = new THREE.Group(), [geos, isle] = await Promise.all([loadClouds(), new THREE.TextureLoader().loadAsync(window.BOAT_ISLE || './boat/isle.webp')]); isle.colorSpace = THREE.SRGBColorSpace; isle.anisotropy = 4;
  const C = (h) => ({ value: new THREE.Color(h) }), dome = new THREE.Mesh(new THREE.SphereGeometry(40, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uIsle: { value: isle }, uAz: { value: withIsle ? az : 99 }, uSize: { value: size }, uLow: C(pal.low || HAZE), uMid: C(pal.mid || '#cfe6f3'), uTop: C(pal.top || '#7fb9ee'), uPeach: C(pal.peach || '#ffd3b8') },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform sampler2D uIsle; uniform float uAz, uSize; uniform vec3 uLow, uMid, uTop, uPeach;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){ vec3 d = normalize(vD); float y = d.y, a = atan(d.x, -d.z); vec3 c = mix(uLow, mix(uLow, uPeach, 0.55), smoothstep(0.0, 0.05, y) * smoothstep(0.18, 0.06, y)); c = mix(c, uMid, smoothstep(0.05, 0.17, y)); c = mix(c, uTop, smoothstep(0.14, 0.58, y));
  vec2 q = d.xz / (0.30 + max(y, 0.0)); float w = n(q * vec2(1.3, 3.6)) * 0.6 + n(q * vec2(3.1, 8.0) + 4.0) * 0.4; c = mix(c, vec3(1.0, 0.97, 0.95), smoothstep(0.52, 0.80, w) * smoothstep(0.10, 0.35, y) * 0.45);
  vec2 uv = vec2((a - uAz) / (0.62 * uSize) + 0.5, (asin(clamp(y, -1.0, 1.0)) + 0.035 * uSize) / (0.39 * uSize)); if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) { vec4 t = texture2D(uIsle, uv); vec3 far = mix(t.rgb, uLow, 0.30 + 0.45 * smoothstep(0.42, 0.05, uv.y)); c = mix(c, far, t.a * smoothstep(0.05, 0.30, uv.y)); }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` })); dome.frustumCulled = false; dome.renderOrder = -1000; group.add(dome);
  // 뭉게구름: 가는 쪽(앞)에 많이, 섬 앞은 비움
  const L = [[-0.62, 9, 5.6], [-0.86, 6, 4.2], [-0.42, 15, 3.4], [0.60, 8, 5.2], [0.84, 11, 6.4], [0.47, 17, 3.0], [1.25, 7, 6.0], [-1.30, 9, 6.6], [1.75, 10, 6.0], [-1.85, 7, 5.4], [2.5, 9, 7.0], [-2.6, 8, 6.4], [3.1, 11, 6.0], [-0.10, 25, 3.2], [0.20, 3.0, 3.6], [-0.20, 2.6, 4.0], [0.02, 1.6, 3.2]].map(([a, e, r], i) => ({ kind: i % 4, a: a + az, e: e * Math.PI / 180, r })), cl = createClouds(geos, L, { pal: pal.cloud || 'day', halo: 0, sun: new THREE.Vector3(-0.42, 0.75, 0.5) });
  const put = (t) => { L.forEach((q, i) => { const a = q.a + Math.sin(t * 0.02 + i) * 0.02, R = 56; cl.set(i, Math.sin(a) * Math.cos(q.e) * R, Math.sin(q.e) * R, -Math.cos(a) * Math.cos(q.e) * R, q.r, i * 1.7, 0.2); }); cl.flush(); }; put(0);
  cl.group.children.forEach((m, i, A) => { m.castShadow = false; m.renderOrder = -900 + i; if (i === A.length - 1) m.onAfterRender = (r) => r.clearDepth(); }); group.add(cl.group);
  return { group, put, follow(cam) { group.position.copy(cam.position); group.position.y -= low; group.updateMatrixWorld(true); cam.updateMatrixWorld(); cl.trim(cam, 0); } };
}
