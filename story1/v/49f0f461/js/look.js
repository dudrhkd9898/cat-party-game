// 찰흙 같은 그림: 점 색 + 구석 그늘(점 색의 알파) + 감기는 빛 + 은은한 테두리. 냥봉섬 clay-look.js 와 같은 느낌을 학교 패드에 맞게 가볍게 줄임
import * as THREE from 'three';
export const C = (h) => new THREE.Color(h);
export const U = { uT: { value: 0 }, uAo: { value: C('#8a6a86') }, uWrap: { value: .22 }, uRim: { value: .30 }, uRimC: { value: C('#fff0e2') }, uFog: { value: C('#ffdccf') }, uFogR: { value: new THREE.Vector2(16, 46) }, uFoc: { value: new THREE.Vector3() } };
const STRATA = `
float stH(float i){ return fract(sin(i * 91.7) * 4375.5); }
vec3 strata(vec3 p, vec3 n, vec3 c){ float z = p.y + .10 * sin(p.x * .8 + p.z * .5) + .05 * sin(p.x * 2.1 - p.z * 1.3 + 1.7), k = z / .46, i = floor(k), f = fract(k);
  float side = 1.0 - smoothstep(.62, .9, n.y), a = .30 + .22 * stH(i * 3.1), w = .15 + .12 * stH(i * 5.3 + 9.0), fw = max(fwidth(k), .02);
  float band = smoothstep(a - w - fw, a - w + fw, f) * (1.0 - smoothstep(a + w - fw, a + w + fw, f));
  c *= 1.0 + side * (stH(i * 1.7 + 20.0) * .12 - .06); return mix(c, c * vec3(1.36, 1.30, 1.27) + .02, band * side * .62); }`;
/** 받은 그림의 바위: 두께가 다른 색 띠 넷이 되풀이됨 */
const STRATA2 = `
uniform vec3 uBand[4], uMistC; uniform vec4 uBandH; uniform vec2 uMist; float stH(float i){ return fract(sin(i * 91.7) * 4375.5); }
vec3 strata(vec3 p, vec3 n, vec3 c){ float z = p.y + .075 * sin(p.x * .85 + p.z * .6) + .045 * sin(p.x * 2.3 - p.z * 1.5 + 1.7) + .012 * sin(p.x * 7.1 + p.z * 5.3), H = uBandH.w, i = floor(z / H), f = z - i * H, w = max(fwidth(z), .006), side = 1.0 - smoothstep(.70, .94, n.y);
  vec3 b = mix(uBand[0], uBand[1], smoothstep(uBandH.x - w, uBandH.x + w, f)); b = mix(b, uBand[2], smoothstep(uBandH.y - w, uBandH.y + w, f)); b = mix(b, uBand[3], smoothstep(uBandH.z - w, uBandH.z + w, f)); b = mix(b, uBand[0], smoothstep(H - w, H + w, f)); return c * mix(vec3(1.0), b, side) * (1.0 + side * (stH(i * 1.7 + floor(f * 9.0)) * .05 - .025)); }`;
/** kind: prop 소품 · leaf 바람에 흔들리는 잎 · rock 지층 줄 바위 · sand 땅(테두리 빛 없음) */
export function clay(kind = 'prop', o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide }); if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
  m.userData.tint = { value: C(o.tint || '#ffffff') }; m.userData.glow = { value: o.glow || 0 };
  m.onBeforeCompile = (s) => {
    if (o.strata) { const q = o.strata, b = C(q.base), h = q.h; s.uniforms.uBand = { value: q.c.map((k) => { const e = C(k); return new THREE.Vector3(e.r / b.r, e.g / b.g, e.b / b.b); }) }; s.uniforms.uBandH = { value: new THREE.Vector4(h[0], h[0] + h[1], h[0] + h[1] + h[2], h[0] + h[1] + h[2] + h[3]) }; const w = q.mist || [-98, -99, '#000000']; s.uniforms.uMist = { value: new THREE.Vector2(w[1], w[0]) }; s.uniforms.uMistC = { value: C(w[2]) }; }
    Object.assign(s.uniforms, U, { uTint: m.userData.tint, uGlow: m.userData.glow, uAoK: { value: o.ao ?? { leaf: .55, sand: .9 }[kind] ?? 1 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp, vWn; uniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>${kind === 'leaf' ? `\n{ vec3 o0 = vec3(0.0);\n#ifdef USE_INSTANCING\no0 = instanceMatrix[3].xyz;\n#endif\n o0 += modelMatrix[3].xyz; float h = max(position.y, 0.0); transformed.x += sin(uT * 1.3 + o0.x * 1.7 + o0.z) * .022 * h * h; transformed.z += sin(uT * 1.1 + o0.x + o0.z * 1.9) * .014 * h * h; }` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 w0 = vec4(transformed, 1.0); vec3 n0 = objectNormal;\n#ifdef USE_INSTANCING\n w0 = instanceMatrix * w0; n0 = mat3(instanceMatrix) * n0;\n#endif\n vWp = (modelMatrix * w0).xyz; vWn = normalize(mat3(modelMatrix) * n0); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp, vWn; uniform vec3 uAo, uRimC, uFog, uTint, uFoc; uniform vec2 uFogR; uniform float uWrap, uRim, uAoK, uGlow; float cAO;${kind === 'rock' ? (o.strata ? STRATA2 : STRATA) : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\ncAO = vColor.a; diffuseColor.a = opacity; diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0)) * uTint;${kind === 'rock' ? '\ndiffuseColor.rgb = strata(vWp, normalize(vWn), diffuseColor.rgb);' : ''}`)
      .replace('#include <lights_lambert_pars_fragment>', THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + uWrap ) / ( 1.0 + uWrap ) );'))
      .replace('#include <aomap_fragment>', `{ float a = mix(1.0, clamp(cAO, 0.0, 1.0), uAoK); reflectedLight.indirectDiffuse *= mix(uAo, vec3(1.0), a); reflectedLight.directDiffuse *= mix(.66, 1.0, a); }`)
      .replace('#include <opaque_fragment>', `${kind === 'sand' ? '' : `{ float fr = pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.6); outgoingLight = mix(outgoingLight, max(outgoingLight, diffuseColor.rgb * .55 + uRimC * .5), fr * uRim * (.35 + .65 * smoothstep(-.3, .7, vWn.y))); }\n`}outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.25 + .12, uGlow); { float fd = smoothstep(uFogR.x, uFogR.y, distance(vWp.xz, uFoc.xz)); outgoingLight = mix(outgoingLight, uFog, fd); }${kind === 'rock' && o.strata ? ' outgoingLight = mix(uMistC, outgoingLight, smoothstep(uMist.x, uMist.y, vWp.y));' : ''}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `clay-${kind}${o.strata ? '2' : ''}`; return m;
}
/** 가벼운 모양(tools/lod/lod.mjs 가 넣은 차례 l): 그림자와 나무에 씀. 점은 본디 모양과 함께 쓰고 세모의 차례만 다름. 본디 모양의 차례가 바뀌었으면 없는 것으로 침 */
const LITE = new WeakMap();
export const keepLite = (G, idx) => LITE.set(G, { from: G.index, to: new THREE.BufferAttribute(idx, 1), geo: null });
/** 고양이의 가벼운 모양(data/cat-lite.json): 세모 차례의 지문으로 찾음 */
let CAT = null; const asked = new WeakSet(), sig = (a) => { let h = 2166136261; for (let i = 0; i < a.length; i += 7) h = Math.imul(h ^ a[i], 16777619); return a.length + '_' + (h >>> 0).toString(36); };
export const catLite = (J) => { CAT = J; };
export function lite(G) { if (CAT && !LITE.has(G) && !asked.has(G)) { asked.add(G); const s = G.index?.count > 9000 && CAT[sig(G.index.array)]; if (s) keepLite(G, B64(s, Uint16Array)); } const q = LITE.get(G); if (!q || G.index !== q.from || G.groups.length || G.drawRange.count !== Infinity) return null; const L = q.geo ||= new THREE.BufferGeometry().setIndex(q.to); for (const a in G.attributes) if (L.attributes[a] !== G.attributes[a]) L.setAttribute(a, G.attributes[a]); L.boundingSphere = G.boundingSphere; L.boundingBox = G.boundingBox; return L; }
/** 묶음(JSON) → { 이름: BufferGeometry } */
const B64 = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); };
export function unpack(J) {
  const out = {};
  for (const k in J) { const g = J[k], G = new THREE.BufferGeometry(), p = B64(g.p, Int16Array), n = B64(g.m, Int8Array), c = B64(g.k, Uint8Array), P = new Float32Array(g.n * 3), N = new Float32Array(g.n * 3), K = new Uint16Array(g.n * 4);
    for (let i = 0; i < g.n; i++) { for (let a = 0; a < 3; a++) { P[i * 3 + a] = p[i * 3 + a] / 32767 * g.h[a] + g.c[a]; N[i * 3 + a] = n[i * 3 + a] / 127; K[i * 4 + a] = Math.round((c[i * 4 + a] / 255) ** 2 * 65535); } K[i * 4 + 3] = Math.round((c[i * 4 + 3] / 255) ** 2 * 65535); }
    G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('color', new THREE.BufferAttribute(K, 4, true)); G.setIndex(new THREE.BufferAttribute(B64(g.i, g.w ? Uint32Array : Uint16Array), 1)); if (g.l) keepLite(G, B64(g.l, g.w ? Uint32Array : Uint16Array)); G.computeBoundingBox(); G.computeBoundingSphere(); if (g.bones) G.userData.rig = { ji: g.ji, jw: g.jw, bones: g.bones }; out[k] = G; }
  return out;
}
/** 모양에 한 색을 입힘 */
export function tinted(g, hex, ao = 1) { const k = C(hex), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([k.r, k.g, k.b, ao], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; }
