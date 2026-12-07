// 빛 받은 면 나누기 (2026-12-07, Never's End 영상 '명암도 계단처럼'을 보고 사용자와 정한 방식)
// 광원 자체를 그리는 게 아니라, 빛을 받은 표면을 납작한 색 면 몇 개로 나눈다.
//  - 빛마다 (면 방향 × 거리 감쇠) 값을 따로 계산해서 2단계로 끊는다: 진한 면(1) / 옅은 테두리(0.5) / 안 닿음(0)
//  - 그 빛의 색을 곱해서 더한다 → 빨간 빛 = 분홍 면, 두 빛이 겹치면 섞인 색 면
//  - 빛이 닿지 않는 곳 = 바탕색 × 정해 둔 그늘 빛(AmbientLight) 한 면
//  - 면 가장자리는 아주 살짝 일렁임(살아 있는 생물 빛)
// 점빛(PointLight)은 세기 1, 색의 가장 밝은 성분 1로 두고 distance로 크기를 정한다.
import * as THREE from 'three';

export const POOL = {
  uPoolT: { value: 0 },        // 일렁임 시간
  uPoolCore: { value: 0.42 },  // 이 값보다 세면 진한 면
  uPoolRing: { value: 0.14 },  // 이 값보다 세면 옅은 테두리
  uPoolGain: { value: 1.6 },   // 진한 면 밝기
  uPoolWob: { value: 0.12 },   // 가장자리 일렁임 정도
  uPoolSteps: { value: 2 },    // 면 단계 수(1 = 진한 면만, 2 = + 옅은 테두리, 3 = 사이에 한 단 더)
};

const CHUNK = /* glsl */`
varying vec3 vViewPosition;
uniform float uPoolT, uPoolCore, uPoolRing, uPoolGain, uPoolWob, uPoolSteps;
struct ToonMaterial { vec3 diffuseColor; };
float poolNoise(vec3 p) {
  return 0.55 * sin(p.x * 6.0 + uPoolT * 0.8) * sin(p.y * 5.0 - uPoolT * 0.6) + 0.45 * sin((p.x - p.z) * 11.0 + uPoolT * 1.2);
}
void RE_Direct_Toon(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
  vec3 c = directLight.color;
  float m = max(c.r, max(c.g, c.b));
  if (m <= 0.0001) return;
  float nl = max(dot(geometryNormal, directLight.direction), 0.0);
  float v = m * nl * (1.0 + uPoolWob * poolNoise(geometryPosition));
  float s = 0.0;
  if (v > uPoolCore) s = 1.0;
  else if (uPoolSteps > 2.5 && v > mix(uPoolRing, uPoolCore, 0.5)) s = 0.75;
  else if (uPoolSteps > 1.5 && v > uPoolRing) s = 0.5;
  reflectedLight.directDiffuse += (c / m) * (s * uPoolGain) * BRDF_Lambert(material.diffuseColor) * 3.14159;
}
void RE_IndirectDiffuse_Toon(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`;

/** 원래 재질 → 면 나누기 재질 (색·그림·투명·발광은 그대로 옮김) */
export function poolMaterial(m) {
  const t = new THREE.MeshToonMaterial({
    color: m.color ? m.color.clone() : new THREE.Color(1, 1, 1),
    map: m.map || null, alphaMap: m.alphaMap || null, vertexColors: !!m.vertexColors, alphaTest: m.alphaTest || 0,
    transparent: m.transparent, opacity: m.opacity, side: m.side,
    emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0, 0, 0), emissiveMap: m.emissiveMap || null, emissiveIntensity: m.emissiveIntensity ?? 1,
    depthWrite: m.depthWrite,
  });
  t.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, POOL);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_toon_pars_fragment>', CHUNK);
  };
  t.customProgramCacheKey = () => 'pool-light-2';
  return t;
}

/** 장면 안의 빛 받는 재질을 모두 면 나누기 재질로 바꿈. 이미 바꾼 것은 건너뜀. 원래 재질의 번쩍임(발광)은 따라감 */
export function createPooler() {
  const cache = new Map(), pairs = [];
  const conv = (m) => {
    if (!m || m.userData?.pool || m.isMeshBasicMaterial || m.isShaderMaterial || m.isPointsMaterial || m.isLineBasicMaterial) return m;
    let t = cache.get(m);
    if (!t) { t = poolMaterial(m); t.userData.pool = true; cache.set(m, t); pairs.push([m, t]); }
    return t;
  };
  function apply(root) {
    root.traverse((o) => {
      if (!o.isMesh || o.userData.noPool) return;
      o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
    });
    for (const [m, t] of pairs) if (m.emissive) { t.emissive.copy(m.emissive); t.emissiveIntensity = m.emissiveIntensity; }
  }
  function dispose() { for (const [, t] of pairs) t.dispose(); }
  return { apply, dispose };
}
