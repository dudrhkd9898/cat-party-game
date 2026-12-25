// 둥근 소품(2026-12-23, tools/props/*.py 가 빚음): public/props/<묶음>.glb 를 읽어 이름 → 모양. 색과 구석 그늘은 점 색에 들어 있고, 재질은 찰흙(clay-look.js) + 테두리가 은은하게 밝아지는 빛(참고 영상).
import * as THREE from 'three';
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
