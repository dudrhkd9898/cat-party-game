// 떨어지는 물: 턱을 넘어 휘어 내리는 물판(세로 결이 아래로 흐름)과 아래의 둥근 물거품. 표 한 줄 = [x, y, 윗높이, 아랫높이, 너비, 도는 각(0 = 앞을 봄), 앞으로 나오는 거리, 반짝임]
import * as THREE from 'three'; import { clay, U, C } from './look.js';
const N2 = `float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`;
let mat = null; const water = () => mat ||= new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...U, uA: { value: C('#dff7f6') }, uB: { value: C('#a5dde0') }, uD: { value: C('#74c1cb') } },
  vertexShader: 'attribute vec3 info; varying vec3 w, q, n; void main(){ q = info; n = normalize(mat3(modelMatrix) * normal); w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
  fragmentShader: `varying vec3 w, q, n; uniform float uT; uniform vec3 uA, uB, uD, uFog, uFoc; uniform vec2 uFogR; ${N2}
void main(){ float x = q.x, v = q.y, e = q.z; vec2 p = vec2(x * 5.2 + n2(vec2(x * 2.0, v * .5)) * .8, v * .85 - uT * 1.15); float a = n2(p), b = n2(vec2(x * 13.0, v * 1.7 - uT * 2.0)), c = n2(vec2(x * 2.6 + 7.0, v * .45 - uT * .7)); vec3 col = mix(uD, uB, smoothstep(.15, .75, c)); col = mix(col, uA, smoothstep(.40, .68, a) * .85); col = mix(col, vec3(1.0), smoothstep(.52, .78, b * .55 + a * .5) * .85); col = mix(col, vec3(1.0), smoothstep(.66, .80, n2(vec2(x * 24.0, v * .8 - uT * 2.2))) * .5);
  float k = abs(e); col = mix(col, vec3(1.0), smoothstep(.80, .99, k) * .75); col *= .90 + .16 * clamp(n.y + .35, 0.0, 1.0); float al = mix(.97, .0, smoothstep(.965, 1.0, k + (b - .5) * .10));
  float fd = smoothstep(uFogR.x, uFogR.y, distance(w.xz, uFoc.xz)); gl_FragColor = vec4(mix(col, uFog, fd), max(al, fd * step(.01, al)));
  #include <colorspace_fragment>
}` });
export function cascade(scene, L, layer) {
  const foam = [];
  for (const [x, y, top, low, w, r = 0, out = .3] of L) {
    const nx = 14, ny = 26, P = [], I = [], X = [], H = top - low, path = []; for (let j = 0; j <= ny; j++) { const t = j / ny; let z, h; if (t < .16) { const u = t / .16; z = -out * 1.5 + u * out * 1.7; h = top + .03 - .015 * u; } else { const u = (t - .16) / .84; z = out * .2 + out * .8 * Math.sqrt(Math.min(1, u * 1.35)) * (1 - .0 * u); h = top + .015 - H * (u < .10 ? u * u * 5 : .05 + (u - .10) * 1.0556); } path.push([z, h]); } let s = 0;
    for (let j = 0; j <= ny; j++) { if (j) s += Math.hypot(path[j][0] - path[j - 1][0], path[j][1] - path[j - 1][1]); const wd = w * (1 + .10 * j / ny); for (let i = 0; i <= nx; i++) { const e = i / nx * 2 - 1; P.push(e * wd / 2, path[j][1], path[j][0] - e * e * .10 * w * Math.min(1, j / 6)); X.push(e * wd / 2 + x * 3.1, s, e); if (i < nx && j < ny) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(X, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, water()); m.position.set(x, 0, -y); m.rotation.y = r; m.renderOrder = 2; if (layer != null) m.layers.set(layer); scene.add(m);
    const n = Math.round(6 + w * 7), c = Math.cos(r), d = Math.sin(r); let q = 7 + Math.abs(Math.round(x * 13)); const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const e = (i + .5) / n * 2 - 1, u = e * w * .60, v = out + .04 + (1 - e * e) * .16 + (rnd() - .5) * .22; foam.push([x + u * c + v * d, -y - u * d + v * c, low + .015, (.075 + rnd() * .085) * Math.min(1.25, .55 + w * .5), rnd() * 6.28]); }
  }
  const o = new THREE.Object3D(), im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), clay('prop', { tint: '#ffffff' }), foam.length); { const G = im.geometry, k = new Float32Array(G.attributes.position.count * 4).fill(1); G.setAttribute('color', new THREE.BufferAttribute(k, 4)); } im.receiveShadow = true; im.frustumCulled = false; if (layer != null) im.layers.set(layer); scene.add(im);
  const tick = (t) => { foam.forEach(([x, z, h, s, p], i) => { const k = s * (1 + .16 * Math.sin(t * 2.6 + p)); o.position.set(x, h + .02 * Math.sin(t * 3.1 + p * 2), z); o.scale.set(k * 1.12, k * .86, k * 1.12); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; }; tick(0); return tick;
}
