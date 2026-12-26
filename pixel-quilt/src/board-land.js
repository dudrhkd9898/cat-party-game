// 섬 말판의 땅·바다·하늘(2026-12-23, 사용자: 말판 맵도 비주얼 손보자, 그 영상과 어울리게, 우리의 맵과 영상과 그 모든 것이 어우러지게).
// 우리 섬에서 = 섬 모양·높이, 모래와 풀, 청록 바다 / 파스텔 구름 섬 영상에서 = 연보라 바위와 지층 줄, 가장자리가 밝은 두툼한 덮개, 은은한 소용돌이, 보랏빛 그늘, 노랑-복숭아 하늘, 분홍 구름, 빛 번짐.
// 모양 public/board/land.glb ← tools/board/make_land.py (점 색 = 둘레 가림, 가장자리에 가까운 정도, 물길에 가까운 정도, 벽 밑에 가까운 정도). 색은 여기서만 칠함: PAL
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { createIslandLook } from './island-look.js';
import { makeUniforms } from './camp-scene.js';
import { makeSky, makeSea } from './clay-look.js';
import { loadClouds, createClouds } from './cloud.js';

/** 높이마다 윗면 색 [높이 m, 안쪽, 물가 안쪽, 가장자리]와 바위 색 [높이 m, 밝은 쪽, 그늘 쪽] */
export const PAL = {
  top: [[0.25, '#f2cdae', '#f2cdae', '#fdeccf'], [0.95, '#f9d8ae', '#f6d2a6', '#fffbea'], [1.45, '#b5da7e', '#86d09c', '#fffbd0'], [9.0, '#a6d98b', '#7fcfa6', '#fbfcd6'], [15.5, '#a9d8a0', '#8ad0b0', '#fdfdea'], [17.5, '#f3aec2', '#f0b6d0', '#fffcff'], [25.0, '#f6b6c8', '#f3bcd2', '#ffffff']],
  rock: [[0.0, '#e2b8b4', '#b48ca8'], [3.5, '#d3a5bb', '#a07fae'], [8.0, '#b796c8', '#876db0'], [13.0, '#aa9bd0', '#7c6eb3'], [18.0, '#b493cd', '#8066b0'], [25.0, '#cc9cc8', '#9068ac']],      // 2026-12-25: 분홍 → 연보라 → 하늘빛 보라 → 다시 분홍
  line: '#6d5394', nose: '#efcbdc', under: '#8d79b8', shade: '#7a63a8',
  sky: { uSkyTL: '#f7ecad', uSkyTR: '#fbf0b4', uSkyHL: '#ffdccb', uSkyHR: '#ffe4cd', uSunGlow: '#241a08', uSeaNear: '#86d3cf', uSeaMid: '#a6e2d8', uSeaFar: '#d9ead6', uFoam: '#fffaf2' },
};
const V = (x, y, z) => new THREE.Vector3(x, y, z), hex = (h) => V(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
const ramp = (name, stops, k) => `vec3 ${name}(float h){ vec3 c = ${v3(stops[0][k])}; ${stops.slice(1).map((s, i) => `c = mix(c, ${v3(s[k])}, smoothstep(${stops[i][0].toFixed(2)}, ${s[0].toFixed(2)}, h));`).join(' ')} return c; }`;
const v3 = (h) => { const c = hex(h); return `vec3(${c.x.toFixed(4)}, ${c.y.toFixed(4)}, ${c.z.toFixed(4)})`; };
const GL = `varying vec3 vLp, vLn; varying vec4 vLc;
float lH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lN(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(lH(i), lH(i + vec2(1, 0)), f.x), mix(lH(i + vec2(0, 1)), lH(i + vec2(1, 1)), f.x), f.y); }
${ramp('lIn', PAL.top, 1)}
${ramp('lWet', PAL.top, 2)}
${ramp('lRim', PAL.top, 3)}
${ramp('lRk', PAL.rock, 1)}
${ramp('lRd', PAL.rock, 2)}
/** 소용돌이 자국: 칸마다 가운데를 흩어 놓고 감겨 들어가는 부드러운 줄 */
float lSwirl(vec2 p){ float o = 0.0; vec2 g = floor(p);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 c = g + vec2(i, j), d = p - c - 0.5 - 0.42 * (vec2(lH(c), lH(c + 7.7)) - 0.5); float r = length(d), R = 0.42 + 0.22 * lH(c + 3.1);
    if (r < R) o = max(o, smoothstep(0.25, 0.95, sin(atan(d.y, d.x) * (lH(c + 1.3) > 0.5 ? 1.0 : -1.0) + r / R * 19.0)) * smoothstep(R, R * 0.6, r) * smoothstep(0.0, 0.12, r)); }
  return o; }
vec3 lTop(){ float n = lN(vLp.xz * 0.9) * 0.6 + lN(vLp.xz * 2.3) * 0.4, h = vLp.y + (n - 0.5) * 0.3, up = vLn.y;
  vec3 c = mix(lIn(h), lWet(h), smoothstep(0.25, 0.75, vLc.b + (n - 0.5) * 0.35)); c *= 1.0 + (lN(vLp.xz * 0.45 + 9.0) - 0.5) * 0.10;
  float s = lSwirl(vLp.xz * 0.62) * 0.075 * smoothstep(1.2, 1.6, vLp.y); c *= vec3(1.0 - s, 1.0 - s * 1.15, 1.0 - s * 0.5);
  float e = smoothstep(0.30, 0.80, vLc.g + (n - 0.5) * 0.34); c = mix(c, lRim(h), max(e, smoothstep(0.82, 0.45, up)));
  c = mix(c, c * vec3(0.86, 0.80, 0.93), smoothstep(0.35, 0.95, vLc.a) * 0.75);
  return mix(c, ${v3(PAL.under)}, smoothstep(0.12, -0.55, up) * 0.55); }
vec3 lRock(){ vec3 p = vLp; float up = vLn.y; vec3 c = mix(lRd(p.y), lRk(p.y), smoothstep(-0.55, 0.5, up + (lN(vec2(p.x + p.z, p.y) * 0.7) - 0.5) * 0.5)); c = mix(c, c * 1.12 + 0.03, smoothstep(0.45, 0.9, up));
  { float w = lN(vec2((p.y + 0.5 * sin(p.x * 0.35 + p.z * 0.3)) * 0.85, 5.0)); c *= mix(vec3(0.94, 0.995, 1.05), vec3(1.07, 0.985, 0.985), smoothstep(0.25, 0.75, w)); }      // 넓은 띠마다 분홍 쪽 / 하늘 쪽으로 조금씩
  // 지층 줄: 물결치는 높이를 0.24m 자리마다 나누고 몇 줄은 뺌. 줄은 가늘고 가운데만 진하며 군데군데 옅어짐, 줄 사이 띠는 밝기가 조금씩 다름
  float a = p.x * 0.55 + p.z * 0.42, z = (p.y + 0.30 * (lN(vec2(a, p.z * 0.35)) - 0.5) * 2.0 + 0.10 * sin(a * 2.7 + p.z) + 0.05 * (lN(vec2(p.x - p.z, p.y) * 3.1) - 0.5)) / 0.24;
  float k = floor(z), side = 1.0 - smoothstep(0.55, 0.85, abs(up)), fw = max(fwidth(z), 1e-4), ln = 0.0, band = 0.0;
  for (int j = 0; j <= 1; j++) { float q = k + float(j); if (lH(vec2(q, 3.0)) < 0.42) continue; float y = q + (lN(vec2(a * 0.8 + q * 5.1, q)) - 0.5) * 0.7, d = abs(z - y); ln = max(ln, (1.0 - smoothstep(0.07, 0.07 + max(0.10, fw), d)) * (0.45 + 0.55 * lH(vec2(q, 8.0))) * smoothstep(0.22, 0.45, lN(vec2(a * 1.3 + q * 3.3, q * 1.7)))); }
  band = lN(vec2(z * 0.34, 2.0)) - 0.5; c *= 1.0 + band * 0.13 * side; return mix(c, ${v3(PAL.line)}, ln * side * 0.42 * min(1.0, 0.25 / fw)); }
`;
function landMaterial(look, rock) {
  const m = look.plainMaterial('#ffffff', { vertexColors: true }), before = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    before(sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp, vLn; varying vec4 vLc;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { mat4 lM = modelMatrix;
#ifdef USE_INSTANCING
      lM = modelMatrix * instanceMatrix;      // 벽에 붙인 바위 턱(board-plants.js)도 같은 재질: 색과 지층 줄이 벽과 이어짐
#endif
      vLp = (lM * vec4(position, 1.0)).xyz; vLn = normalize(mat3(lM) * normal); vLc = color; }`);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', GL + 'void main() {').replace('#include <color_fragment>', '')
      .replace('material.diffuseColor = islToScreen(diffuseColor.rgb);', `{ vLnFix; } material.diffuseColor = ${rock ? 'lRock()' : 'lTop()'}; { float a = clamp(vLc.r * 1.12, 0.0, 1.0); material.diffuseColor = mix(material.diffuseColor * ${v3(PAL.shade)} * 1.25, material.diffuseColor, a); }`).replace('{ vLnFix; } ', '');
  };
  m.customProgramCacheKey = () => 'board-land-' + (rock ? 'rock' : 'top'); return m;
}

/** 웅덩이(W)와 폭포(F): 잔잔한 물결 / 아래로 길게 늘어진 부드러운 흰 줄기. 그림 없이 계산 */
function waterMaterial(U) {
  const mk = (body) => new THREE.ShaderMaterial({ uniforms: { uT: U.uT }, vertexColors: true, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP, vN; varying vec4 vC; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); vC = color; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }', fragmentShader: `varying vec3 vP, vN; varying vec4 vC; uniform float uT;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main(){ vec3 deep = ${v3('#74c9d8')}, mid = ${v3('#a9e6e6')}, foam = ${v3('#fffdff')}, c; ${body} gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
      #include <colorspace_fragment>
    }` });
  return { W: mk(`float w = n(vP.xz * 2.4 + vec2(uT * 0.22, uT * 0.45)), q = n(vP.xz * 5.2 - vec2(uT * 0.2, -uT * 0.6)); c = mix(deep, mid, 0.35 + 0.6 * w); c = mix(c, foam, smoothstep(0.62, 0.70, w * 0.5 + q * 0.5) * 0.85); c = mix(c, foam, smoothstep(0.92, 0.55, vN.y) * 0.85);`),
    F: mk(`float y = vC.r, a = vP.x * 1.0, s = a + 0.04 * sin(vP.y * 2.1 + uT), w1 = n(vec2(s * 5.0, vP.y * 0.45 + uT * 1.35)), w2 = n(vec2(s * 12.0 + 3.0, vP.y * 0.8 + uT * 2.1)), w = w1 * 0.66 + w2 * 0.34;
      c = mix(deep, mid, smoothstep(0.20, 0.50, w)); c = mix(c, foam, smoothstep(0.52, 0.66, w + 0.10 * y)); c = mix(c, foam, smoothstep(0.80, 0.97, vC.g + (w - 0.5) * 0.25) * 0.9); c = mix(c, foam, smoothstep(0.80, 1.0, y + (w2 - 0.5) * 0.2));`) };
}
let once = null;
/** 땅은 한 번만 만들어 두고 판마다 다시 씀 */
export const loadLand = () => (once ||= make().catch((e) => { once = null; throw e; }));
async function make() {
  const meta = await (await fetch('./island/island-slice.json')).json(), look = createIslandLook(meta, { smooth: true }), L = look.uniforms;
  L.uSmSun.value.set(0.86, 0.80, 0.52); L.uSmSky.value.set(0.52, 0.46, 0.76); L.uSmGnd.value.set(0.54, 0.40, 0.58); L.uSmP.value.set(0.20, 0.55, 0.35, 0.30);      // 해는 따뜻하게, 그늘은 연보라로
  const [glb, shore, cg, { foams }] = await Promise.all([loadGLB(window.LAND_GLB || './board/land.glb'), new THREE.TextureLoader().loadAsync('./island/' + meta.shore.file), loadClouds(), fetch('./board/land-props.json').then((r) => r.json())]);
  const group = new THREE.Group(), rock = new THREE.Group(), top = new THREE.Group(), water = new THREE.Group(), terrain = new THREE.Group(), mr = landMaterial(look, true), mt = landMaterial(look, false); terrain.add(rock, top); group.add(terrain);
  const U = makeUniforms(); for (const k in PAL.sky) U[k].value.set(PAL.sky[k]); const mw = waterMaterial(U); group.add(water);
  glb.scene.updateMatrixWorld(true); const hole = look.plainMaterial('#5d4478'), eye = look.plainMaterial('#2a1e36'), nose = look.plainMaterial('#ffffff', { vertexColors: true }); glb.scene.traverse((o) => { if (!o.isMesh) return; const n = o.name || o.parent.name; if (n.startsWith('Face')) { const m = new THREE.Mesh(o.geometry.clone(), hole); m.applyMatrix4(o.matrixWorld); m.receiveShadow = true; group.add(m); return; } if (/^(Eye|Nose)/.test(n)) { const m = new THREE.Mesh(o.geometry.clone(), n[0] === 'E' ? eye : nose); m.applyMatrix4(o.matrixWorld); m.receiveShadow = true; m.castShadow = n[0] === 'N'; if (n[0] === 'N') { const c = m.geometry.attributes.color, k = new THREE.Color(), D = new THREE.Color('#b48fc0'), N = new THREE.Color(PAL.nose), out = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { k.copy(D).lerp(N, Math.min(1, c.getX(i) * 1.1)); out.set([k.r, k.g, k.b], i * 3); } m.geometry.setAttribute('color', new THREE.BufferAttribute(out, 3)); } group.add(m); return; }
    const r = n.startsWith('Rock'), wet = /^(Water|Fall)/.test(n), m = new THREE.Mesh(o.geometry.clone(), wet ? mw[n[0]] : r ? mr : mt); m.applyMatrix4(o.matrixWorld); m.castShadow = m.receiveShadow = !wet; (wet ? water : r ? rock : top).add(m); });
  U.uOrtho.value = 0; U.uHorizon.value = 0.5; U.uSunUV.value.set(0.86, 0.9); U.uGlitter.value.set(0.8, 0.14);
  shore.colorSpace = THREE.NoColorSpace; U.uShore.value = shore; U.uShoreBox.value.set(meta.shore.x0, meta.shore.y0, meta.shore.x1, meta.shore.y1); U.uShoreMax.value = 3.5;
  const sea = makeSea(U, meta.shore.seaZ); sea.scale.set(3, 1, 3); group.add(sea);
  // 먼바다에 둘러앉은 구름바다
  const R = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(41), far = Array.from({ length: 46 }, (_, i) => { const a = (i / 46) * 4.4 - 2.2 + (R() - 0.5) * 0.12, d = 78 + 70 * R(), r = 7 + d * 0.085 * (0.7 + 0.8 * R()); return { kind: i % 4, x: Math.sin(a) * d, z: -Math.cos(a) * d - 6, y: r * (0.10 + 0.16 * R()) - 1, r, yaw: R() * 6 }; });
  const bank = createClouds(cg, far, { pal: 'far', halo: 0 }); far.forEach((c, i) => bank.set(i, c.x, c.y, c.z, c.r, c.yaw)); bank.flush(); bank.group.traverse((o) => { o.castShadow = false; }); group.add(bank.group);
  // 폭포가 떨어지는 자리의 물보라: 작은 구름 덩어리가 부풀었다 꺼짐
  const spray = foams.flatMap(([x, y, z, w], k) => Array.from({ length: 7 }, (_, i) => ({ kind: (i + k) % 4, x: x + (i / 6 - 0.5) * 2.1 * w, y: z + 0.05, z: -y + 0.10 + 0.16 * (i % 2), r: 0.17 + 0.10 * R(), k: R() * 6.28 }))), ball = new THREE.SphereGeometry(1, 14, 10), fc = createClouds([0, 1, 2, 3].map(() => ball), spray, { pal: 'foam', halo: 0 }); fc.group.traverse((o) => { o.castShadow = false; }); group.add(fc.group);
  ball.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: ball.attributes.position.count }, () => [1, 0, 0]).flat(), 3));
  const update = (t) => { U.uT.value = t; spray.forEach((q, i) => { const a = Math.sin(t * 3.1 + q.k); fc.set(i, q.x + 0.02 * Math.sin(t * 2.3 + q.k * 2), q.y + 0.03 * a, q.z, q.r * (1 + 0.16 * a), q.k); }); fc.flush(); }; update(0);
  group.updateMatrixWorld(true); for (const m of [...rock.children, ...top.children]) m.geometry.computeBoundingSphere();
  return { trim: (cam) => { bank.trim(cam, 0); fc.trim(cam, 0); }, look, meta, U, update, water, group, terrain, rock, top, sea, mats: { rock: mr, top: mt }, high: heightGrid([...rock.children, ...top.children]) };
}
/** 위에서 본 높이 지도(0.25m 칸): 카메라와 칸 사이를 땅이 가리는지 빠르게 봄 */
function heightGrid(meshes) {
  const ST = 0.25, X0 = -41, Z0 = -27, W = 332, D = 224, H = new Float32Array(W * D).fill(-3), a = V(), b = V(), c = V();
  for (const m of meshes) {
    const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count, at = (v, k) => v.fromBufferAttribute(P, I ? I.getX(k) : k).applyMatrix4(m.matrixWorld);
    for (let t = 0; t < n; t += 3) {
      at(a, t); at(b, t + 1); at(c, t + 2); const den = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(den) < 1e-10) continue;
      for (let j = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - Z0) / ST)); j <= Math.min(D - 1, (Math.max(a.z, b.z, c.z) - Z0) / ST); j++) for (let i = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - X0) / ST)); i <= Math.min(W - 1, (Math.max(a.x, b.x, c.x) - X0) / ST); i++) {
        const x = X0 + i * ST, z = Z0 + j * ST, u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / den, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / den;
        if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) { const y = u * a.y + v * b.y + (1 - u - v) * c.y; if (y > H[j * W + i]) H[j * W + i] = y; }
      }
    }
  }
  return (x, z) => { const i = Math.round((x - X0) / ST), j = Math.round((z - Z0) / ST); return i < 0 || j < 0 || i >= W || j >= D ? -3 : H[j * W + i]; };
}
export const landSky = (U) => makeSky(U);

/** 화면 마무리: 먼 곳을 하늘빛으로 녹이고(가까이 볼수록 뒤쪽 절벽이 물러나 보임) 밝은 곳의 빛을 부드럽게 번지게 함 */
export function createFilm(renderer, U) {
  const V2 = new THREE.Vector2(), half = { type: THREE.HalfFloatType, depthBuffer: false }, main = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }); main.depthTexture = new THREE.DepthTexture(1, 1);
  const A = new THREE.WebGLRenderTarget(1, 1, half), Bt = new THREE.WebGLRenderTarget(1, 1, half), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: 'varying vec2 vUv;' + fragmentShader, depthTest: false, depthWrite: false });
  const pick = mat({ t: { value: main.texture }, px: { value: V2.clone() } }, `uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec3 q = min(texture2D(t, vUv + px * (vec2(i & 1, i >> 1) * 2.0 - 1.0)).rgb, vec3(1.0)); float l = dot(q, vec3(0.3, 0.55, 0.15)); c += q * smoothstep(0.52, 0.95, l); } gl_FragColor = vec4(c * 0.25, 1.0); }`);
  const blur = mat({ t: { value: null }, d: { value: V2.clone() } }, 'uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }');
  const last = mat({ t: { value: main.texture }, z: { value: main.depthTexture }, g: { value: A.texture }, nf: { value: V2.clone() }, uD: { value: 7 }, uGlow: { value: 0.26 }, uL: U.uSkyHL, uR: U.uSkyHR }, `uniform sampler2D t, z, g; uniform vec2 nf; uniform float uD, uGlow; uniform vec3 uL, uR;
    void main(){ vec3 c = texture2D(t, vUv).rgb; float d = texture2D(z, vUv).r; if (d < 1.0) { float w = nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); float k = (1.0 - exp(-max(0.0, w - uD * 1.2 - 1.0) / (17.0 + uD * 1.7))) * 0.52; k = max(k, smoothstep(130.0, 420.0, w)); vec3 sky = mix(uL, uR, vUv.x); c = mix(c, mix(sky, vec3(1.0, 0.97, 0.93), 0.45 * (1.0 - smoothstep(130.0, 420.0, w))), k); }
      vec3 b = texture2D(g, vUv).rgb; c = c + b * uGlow * (1.0 - 0.6 * c); gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`);
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); };
  return {
    glow: last.uniforms.uGlow,
    render(scene, cam, focus) {
      renderer.getDrawingBufferSize(V2); if (main.width !== V2.x || main.height !== V2.y) { main.setSize(V2.x, V2.y); const w = Math.max(2, V2.x >> 2), h = Math.max(2, V2.y >> 2); A.setSize(w, h); Bt.setSize(w, h); pick.uniforms.px.value.set(1 / V2.x, 1 / V2.y); }
      renderer.setRenderTarget(main); renderer.render(scene, cam); pass(pick, A);
      for (const s of [1, 2.2, 4]) { blur.uniforms.t.value = A.texture; blur.uniforms.d.value.set(s / A.width, 0); pass(blur, Bt); blur.uniforms.t.value = Bt.texture; blur.uniforms.d.value.set(0, s / A.height); pass(blur, A); }
      last.uniforms.nf.value.set(cam.near, cam.far); last.uniforms.uD.value = focus; pass(last, null);
    },
    dispose() { for (const o of [main.depthTexture, main, A, Bt, pick, blur, last, quad.geometry]) o.dispose(); },
  };
}
