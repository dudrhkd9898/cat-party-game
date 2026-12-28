// 돌아다니는 곳 하나(해변 또는 place 로 받은 곳): 땅·바다·하늘·빛·나무. 좌표는 규칙 (x 오른쪽, y 뒤) → three (x, 높이, -y)
import * as THREE from 'three';
import { clay, unpack, U, C } from './look.js';
export const at = (x, y, h = 0) => new THREE.Vector3(x, h, -y);
const NOISE = `float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float cell(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 1.0; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 g = vec2(a, b), o = vec2(h2(i + g), h2(i + g + 17.3)); d = min(d, length(g + .15 + .7 * o - f)); } return d; }`;
function sea(info, tex, y) {
  const [x0, x1, y0, y1] = info.box, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uShore: { value: tex }, uBox: { value: new THREE.Vector4(x0, y0, x1, y1) }, uA: { value: C('#b4e2d4') }, uB: { value: C('#7cc6c6') }, uD: { value: C('#66b3c0') }, uW: { value: C('#fffaf0') }, uMark: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, -99)) } },
    vertexShader: 'varying vec3 p; void main(){ p = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: `varying vec3 p; uniform float uT; uniform sampler2D uShore; uniform vec4 uBox; uniform vec3 uA, uB, uD, uW, uFog, uFoc; uniform vec2 uFogR; uniform vec4 uMark[6]; ${NOISE}
void main(){ vec2 q = vec2(p.x, -p.z), uv = (q - uBox.xy) / (uBox.zw - uBox.xy); float d = texture2D(uShore, uv).r * 3.0; if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0) d = 3.0; if (uv.y > 1.0) d = 0.0;
  float n = n2(q * 1.3 + uT * .05), big = n2(q * .35 + uT * .03); vec3 c = mix(uA, uB, smoothstep(.05, .9, d + (n - .5) * .25)); c = mix(c, uD, smoothstep(.7, 2.6, d + (big - .5) * .8)); float a = mix(.30, 1.0, smoothstep(.0, .85, d));
  float sw = sin(uT * .75 + n2(q * .5) * 5.0) * .5 + .5, front = .10 + .20 * sw;                          // 밀려왔다 물러나는 물거품
  if (d < 1.1) { float ce = cell(q * 3.1 + vec2(uT * .05, uT * .09)), lace = smoothstep(.30, .42, ce); float band = smoothstep(front + .24, front + .02, d + (n - .5) * .16), edge = smoothstep(.085, .03, abs(d - front - .19 + (n - .5) * .16)); float f = max(edge, band * lace * .85) ; f = max(f, smoothstep(.07, .02, d)); c = mix(c, uW, f * .95); a = max(a, f * .95) * smoothstep(.0, .07, d); }
  float wv = q.y * 1.9 + (n2(q * vec2(.6, 1.2) + uT * .04) - .5) * 2.4 + uT * .10, ln = smoothstep(.05, .0, abs(fract(wv) - .5)) * smoothstep(.56, .70, n2(vec2(q.x * .55 + uT * .03, q.y * 1.7))); c = mix(c, uW, ln * .55 * smoothstep(.5, 1.0, d));
  float gl = n2(q * 7.0 + vec2(uT * .5, -uT * .3)) * n2(q * 13.0 - vec2(uT * .4, uT * .6)); c += vec3(.35, .28, .2) * smoothstep(.55, .70, gl) * smoothstep(.6, 1.4, d);
  for (int i = 0; i < 6; i++) { vec4 m = uMark[i]; float t = uT - m.w; if (t < 0.0 || t > 2.4) continue; float r = distance(q, m.xy), k = m.z * (.18 + t * .55); float ring = smoothstep(.055, .0, abs(r - k)) * (1.0 - t / 2.4); c = mix(c, uW, ring * .8); a = max(a, ring * .8); }
  float fd = smoothstep(uFogR.x, uFogR.y, distance(p.xz, uFoc.xz)); c = mix(c, uFog, fd); gl_FragColor = vec4(c, max(a, fd));
  #include <colorspace_fragment>
}` });
  const g = new THREE.PlaneGeometry(160, 130); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set(0, y, 0); o.renderOrder = 1; let k = 0; o.userData.ring = (x, yy, s = 1) => { m.uniforms.uMark.value[k++ % 6].set(x, yy, s, U.uT.value); }; return o;
}
const png = (b64, linear = true) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; ok(t); }; i.onerror = no; i.src = 'data:image/png;base64,' + b64; });
/** 그림의 밝기를 숫자 칸으로 */
function pixels(t) { const c = document.createElement('canvas'), w = c.width = t.image.width, h = c.height = t.image.height, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(t.image, 0, 0); const d = x.getImageData(0, 0, w, h).data, o = new Float32Array(w * h); for (let i = 0; i < w * h; i++) o[i] = (d[i * 4] - 128) / 100; return { o, w, h }; }

// 심은 것 [종류, x, y, 크기, 도는 각]
const TREES = [['PineA', -7.3, 3.4, .95], ['PineB', -8.3, 3.9, 1.1], ['TreeCoral', -6.35, 3.95, .8], ['PineB', -6.75, 1.15, .85], ['TreeOrange', -6.5, .35, .62], ['PineA', -8.0, .9, 1], ['TreeCoral', -9, 2.7, .9], ['PineB', -7.6, -1.35, .8], ['TreeOrange', -6.75, -1.2, .75], ['PineA', -8.9, -1.0, 1], ['TreeCream', -10.2, -.9, .9], ['TreeOrange', -3.9, 5.2, .85], ['PineA', -3.0, 5.0, .95], ['PineB', -4.7, 5.6, .9], ['TreeCoral', .55, 5.1, .8], ['PineB', 1.45, 5.3, .9], ['PineA', .1, 6.0, 1.05], ['TreeCream', 1.1, 6.4, .9],
  ['TreeCream', 2.35, 4.75, .72], ['TreeCoral', 3.0, 4.25, .78], ['TreeOrange', 2.35, 5.9, .85], ['PineA', 1.95 + .5, 6.9, 1], ['PineB', 3.05, 5.6, .85], ['TreeCoral', 6.25, 2.45, .86], ['PineA', 6.9, 1.35, .95], ['TreeOrange', 7.9, 2.35, .9], ['PineB', 7.3, 2.85, .82], ['TreeCream', 6.35, 4.0, .85], ['PineA', 6.15, 5.0, 1], ['TreeCoral', 5.85, 6.1, .9], ['TreeOrange', 7.6, 4.6, .95], ['PineB', 8.5, 4.2, 1], ['PineA', 8.6, 1.3, 1.05], ['TreeCoral', 9.5, 2.0, .95], ['PineB', 9.9, 3.0, 1], ['TreeCream', 9.3, 4.8, 1], ['PineA', 7.0, 6.2, 1.1], ['TreeOrange', 5.55, 7.4, .9], ['PineB', 3.0, 7.7, 1], ['TreeCoral', 8.4, 6.0, 1], ['PineA', 10.6, 1.5, 1.1], ['PineB', 5.9, 8.3, 1.1], ['TreeCream', 2.6, 8.5, .9]];
const PALMS = [['PalmA', -5.55, -1.25, 1.02, 2.6], ['PalmA', -1.25, 3.42, .95, .2], ['PalmB', -.72, 3.2, .92, -1.0], ['PalmA', 5.35, .28, 1.0, .9], ['PalmB', -5.7, 1.5, .85, 2.2]];
const BUSH = [['BushB', -5.3, -1.75, .8], ['BushB', -1.95, 3.45, .85], ['BushRed', -5.75, .95, .75], ['BushB', 5.75, -.05, .85], ['BushA', 5.0, .9, .75], ['BushC', 6.2, .95, .7], ['BushRed', 2.0, 3.7 + .3, .7], ['BushA', -4.9, 3.6, .8], ['BushRed', -7.1, 2.4, .7], ['BushA', 7.4, .9, .9], ['BushC', -.2, 4.6, .8], ['BushA', 5.95, 3.2, .8], ['BushRed', 7.7, 3.9, .7], ['BushA', 3.35, 4.7, .6]];
const ROCK = [['RockA', -6.15, -2.35, 1.15, .4], ['RockC', -6.75, -2.85, 1.0, 1], ['RockA', .1, 3.5, .95, 1.4], ['RockC', .12, 2.75, 1.25, 2], ['RockA', 1.95, 2.85, .95, .2], ['RockC', .95, 3.72, 1.5, .8], ['RockC', 1.55, 3.6, 1.3, 2.7], ['RockC', .45, 2.22, 1.0, 0], ['RockC', 1.5, 2.2, .9, 1.1], ['RockA', -2.5, 3.6, 1.1, 2.2], ['RockA', -4.75, 3.35, 1.05, 1.0], ['RockC', -5.2, 3.0, 1.0, .5], ['RockA', 6.75, -.65, 1.2, .3], ['RockC', 7.45, -1.0, 1.4, 2], ['RockC', 5.05, 1.45, 1.0, 1], ['RockA', 5.0, 2.6, .9, 2], ['RockC', 7.0, 3.3, 1.1, .4], ['RockC', 2.75, 3.75, 1.0, 1], ['RockC', 8.05, -5.3, 1.3, .4], ['RockC', 10.6, -4.2, 1.6, 1.9], ['RockC', 10.3, -5.75, 1.0, .3]];
const TUFT = [];
{ let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const [cx, cy, w, h, n] of [[-5.3, 1.6, .5, .9, 9], [-3.3, .85, 1.5, .18, 8], [-1.0, 2.5, .5, .7, 8], [-3.3, 3.75, 1.9, .2, 9], [2.6, 2.9, .5, .7, 9], [5.5, .5, .7, .7, 9], [-6.9, -1.2, .6, .5, 7], [-6.8, 1.0, .5, .7, 7], [-6.2, 3.2, .5, 1.2, 8], [-3.6, 4.7, 1.2, .5, 9], [.6, 4.7, 1.3, .5, 10], [2.7, 4.6, .6, .9, 8], [6.4, 1.8, 1.0, 1.1, 14], [8.3, 2.2, 1.2, 1.4, 12], [6.0, 4.4, .4, 1.2, 9], [8.2, 4.6, 1.4, 1.0, 12]]) for (let i = 0; i < n; i++) TUFT.push([r() < .72 ? (r() < .5 ? 'TuftS1' : 'TuftS2') : ['FlowerS1', 'FlowerS2', 'FlowerS3'][Math.floor(r() * 3)], cx + (r() * 2 - 1) * w, cy + (r() * 2 - 1) * h, .85 + r() * .5, r() * 6.28]); }

/** 1챕터의 곳: 해변. 다른 챕터는 이것과 같은 모양의 표를 줌(glade.js) */
export const BEACH = { data: 'beach', packs: ['have', 'new', 'more'], TREES, PALMS, BUSH, ROCK, TUFT, pool: true, sky: [[0, '#c9c3e6'], [.30, '#f3cfd6'], [.47, '#ffdccf'], [.5, '#ffe6cf'], [1, '#ffdccf']], fog: '#ffdccf', sun: '#ffeacb', hemi: ['#f3ecff', '#f2c7b4'], bound: [-4.6, 8.2, -4.4, 2.6] };
export async function buildWorld(scene, load, { shadow = 2048, place = BEACH } = {}) {
  const { TREES, PALMS, BUSH, ROCK, TUFT } = place, info = await load(place.data), G = unpack(info.geo); for (const p of await Promise.all(place.packs.map(load))) Object.assign(G, unpack(p)); U.uFog.value.set(place.fog);
  const [shoreT, walkT] = await Promise.all([png(info.shore), png(info.walk)]), W = pixels(walkT), [x0, x1, y0, y1] = info.box;
  const M = { prop: clay('prop'), leaf: clay('leaf'), rock: clay('rock'), sand: clay('sand') };
  // 땅 높이
  const hb = atob(info.h), HA = new Int16Array(hb.length / 2); for (let i = 0; i < HA.length; i++) { const v = hb.charCodeAt(i * 2) | hb.charCodeAt(i * 2 + 1) << 8; HA[i] = v > 32767 ? v - 65536 : v; } const [hw, hh] = info.hn;
  const hAt = (x, y) => { const fx = Math.min(hw - 1.001, Math.max(0, (x - x0) / .1 - .5)), fy = Math.min(hh - 1.001, Math.max(0, (y - y0) / .1 - .5)), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, q = (a, b) => HA[b * hw + a]; return ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v) / 1000; };
  /** 막힌 곳까지 거리(m, 음수 = 막힌 곳) */
  const free = (x, y) => { const fx = Math.min(W.w - 1.001, Math.max(0, (x - x0) / (x1 - x0) * W.w - .5)), fy = Math.min(W.h - 1.001, Math.max(0, (y1 - y) / (y1 - y0) * W.h - .5)), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, q = (a, b) => W.o[b * W.w + a]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  const mesh = (n, k = 'prop', cast = true) => { const m = new THREE.Mesh(G[n], typeof k === 'string' ? M[k] : k); m.castShadow = cast; m.receiveShadow = true; m.name = n; return m; };
  scene.add(mesh('Land_sand', 'sand', false), mesh('Land_rock', 'rock'), mesh('Land_cap', 'sand'));
  const plant = (list, kind, cast = true) => { const by = {}; for (const q of list) (by[q[0] + '|' + Math.floor((q[1] + 13) / 6.5)] ??= []).push(q); const o = new THREE.Object3D(); for (const key in by) { const L = by[key], n = key.split('|')[0], im = new THREE.InstancedMesh(G[n], M[kind], L.length); L.forEach(([, x, y, s = 1, r = x * 7.3 + y * 3.1], i) => { o.position.copy(at(x, y, hAt(x, y) - .03)); o.rotation.set(0, r, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); } };
  plant(TREES, 'leaf'); plant(PALMS, 'leaf'); plant(BUSH, 'leaf'); plant(ROCK, 'prop'); plant(TUFT, 'leaf', false);
  const blocks = [...PALMS.map(([, x, y]) => [x, y, .16]), ...BUSH.map(([, x, y, s]) => [x, y, .27 * s]), ...ROCK.map(([n, x, y, s]) => [x, y, (n === 'RockA' ? .3 : .16) * s])];
  const water = sea(info, shoreT, info.sea); scene.add(water);
  if (place.pool) { const g = new THREE.CircleGeometry(1, 40); g.rotateX(-Math.PI / 2); const pool = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#8fd0c6', transparent: true, opacity: .72, depthWrite: false })); pool.scale.set(.98, 1, .68); pool.position.copy(at(.95, 2.85, -.075)); pool.renderOrder = 1; scene.add(pool); }
  // 하늘: 지평선 쪽이 밝은 새벽
  { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 256); for (const [k, c] of place.sky) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); s.renderOrder = -10; scene.add(s); }
  const sun = new THREE.DirectionalLight(place.sun, 2.35), hemi = new THREE.HemisphereLight(...place.hemi, 1.62); sun.castShadow = true; sun.shadow.mapSize.setScalar(shadow); sun.shadow.radius = 3; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; const R = 5.2; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 34 }); scene.add(sun, sun.target, hemi);
  const DIR = new THREE.Vector3(-6.2, 7.6, 4.2).normalize();
  const world = { place, G, M, mesh, hAt, free, blocks, water, sun, hemi, box: info.box, sea: info.sea,
    /** 해와 그림자를 보는 곳에 맞춤 */
    focus(p, r = 5.2) { U.uFoc.value.copy(p); const q = r * 2 / shadow * 8, x = Math.round(p.x / q) * q, z = Math.round(p.z / q) * q; sun.target.position.set(x, 0, z); sun.position.copy(sun.target.position).addScaledVector(DIR, 16); if (sun.shadow.camera.right !== r) { Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r }); sun.shadow.camera.updateProjectionMatrix(); } },
    tick(t) { U.uT.value = t; } };
  return world;
}
