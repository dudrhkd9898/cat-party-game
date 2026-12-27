// 둥근 소품(2026-12-23, tools/props/*.py 가 빚음): public/props/<묶음>.glb 를 읽어 이름 → 모양. 색과 구석 그늘은 점 색에 들어 있고, 재질은 찰흙(clay-look.js) + 테두리가 은은하게 밝아지는 빛(참고 영상).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadGLB } from './load-glb.js';
import { clayMaterial } from './clay-look.js';
export async function loadProps(set, base = window.PROPS_BASE || './props/') {
  const g = await loadGLB(window[`PROPS_${set.toUpperCase()}`] || `${base}${set}.glb`), out = {}; g.scene.updateMatrixWorld(true);
  g.scene.traverse((m) => { if (m.isMesh) { const q = m.geometry.clone(), p = q.attributes.position; if (!(p.array instanceof Float32Array)) { const f = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) f.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3); q.setAttribute('position', new THREE.BufferAttribute(f, 3)); } /* 압축한 자리는 ±1 밖을 못 담음 */ q.applyMatrix4(m.matrixWorld); q.computeBoundingBox(); out[(m.name || m.parent.name).replace(/\.\d+$/, '')] = q; } }); return out;
}
/** 소품 재질 하나(모든 소품이 같이 씀). U = camp-scene.js makeUniforms(). rim = 가장자리 밝기 */
export function propMaterial(U, { rim = 0.32, color = '#fff2e4' } = {}) {
  const m = clayMaterial('prop', U), before = m.onBeforeCompile, R = { uRimK: { value: rim }, uRimC: { value: new THREE.Color(color) } }; m.userData.rim = R;
  m.onBeforeCompile = (sh) => { before(sh); Object.assign(sh.uniforms, R); sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vClayWp;', 'varying vec3 vClayWp; uniform float uRimK; uniform vec3 uRimC;').replace('#include <opaque_fragment>', `{ float fr = pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.6); outgoingLight = mix(outgoingLight, max(outgoingLight, diffuseColor.rgb * 0.55 + uRimC * 0.5), fr * uRimK * (0.35 + 0.65 * smoothstep(-0.3, 0.7, vClayWn.y))); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'prop'; return m;
}
export const prop = (G, name, mat) => { const o = new THREE.Mesh(G[name], mat); o.castShadow = o.receiveShadow = true; o.name = name; return o; };
/** 모양에 한 색을 입힘(ao = 구석 그늘) */
export function tinted(g, hex, ao = 1) { const k = new THREE.Color(hex), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([k.r, k.g, k.b, ao], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; }
/** 여러 모양을 하나로 */
export const one = (L) => mergeGeometries(L.map((g) => { const q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); return q; }));
/** 밟으면 튀어 오르는 버섯(장애물 코스와 군고구마가 같이 씀). 원점 = 갓의 꼭대기 조금 아래, 밑동 끝 = -0.45, 갓 반지름 0.36 */
export function shroomShape() {
  const cap = [tinted(new THREE.SphereGeometry(0.36, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, 0.62, 1).translate(0, -0.2, 0), '#f2788f')];
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3, r = 0.22; cap.push(tinted(new THREE.SphereGeometry(0.05, 12, 8).scale(1, 0.4, 1).translate(Math.cos(a) * r, -0.03, Math.sin(a) * r), '#fff6ea')); } cap.push(tinted(new THREE.SphereGeometry(0.065, 12, 8).scale(1, 0.4, 1).translate(0, 0.02, 0), '#fff6ea'));
  return { stem: tinted(new THREE.CylinderGeometry(0.12, 0.17, 0.42, 20).translate(0, -0.24, 0), '#fff1dc'), cap: one(cap) };
}
/** 밟힌 지 u 초 된 버섯 갓의 눌림: 출렁이다 가만히 숨 쉼 */
export const shroomPress = (cap, u, T) => { const k = u < 0.55 ? 1 - 0.5 * Math.exp(-u * 6) * Math.cos(u * 24) : 1 + 0.03 * Math.sin(T * 3); cap.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); };
