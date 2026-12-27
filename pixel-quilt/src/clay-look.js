// 미니게임 맵 "둥글고 매끈한" 그리기 방식 (2026-12-19 첫 판, 군고구마 캠프 시안)
// 모델은 tools/maps/clay.py 가 빚은 것: 무늬 그림 없이 점 색(COLOR_0) + 둘레 가림(알파)만 가짐.
// 여기서는 빛(해·하늘빛·보조빛), 부드러운 그림자, 구석 그늘, 바다·하늘, 불꽃을 맡는다.
import * as THREE from 'three';
import { GL } from './board-rock.js';

const NOISE = /* glsl */`
float cHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float cHash3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float cNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cHash(i), cHash(i + vec2(1, 0)), f.x), mix(cHash(i + vec2(0, 1)), cHash(i + vec2(1, 1)), f.x), f.y); }
float cNoise3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(cHash3(i), cHash3(i + vec3(1,0,0)), f.x), mix(cHash3(i + vec3(0,1,0)), cHash3(i + vec3(1,1,0)), f.x), f.y);
  float b = mix(mix(cHash3(i + vec3(0,0,1)), cHash3(i + vec3(1,0,1)), f.x), mix(cHash3(i + vec3(0,1,1)), cHash3(i + vec3(1,1,1)), f.x), f.y);
  return mix(a, b, f.z); }
float cFbm(vec2 p){ return (cNoise(p) + 0.5 * cNoise(p * 2.03 + 11.7) + 0.25 * cNoise(p * 4.01 + 3.1)) / 1.75; }
float cFbm3(vec3 p){ return (cNoise3(p) + 0.5 * cNoise3(p * 2.0 + 7.3) + 0.25 * cNoise3(p * 4.0 + 1.7)) / 1.75; }
`;

// 그림자를 더 부드럽게: three 기본(5번 읽기)을 16번으로
const SOFT_SHADOW = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /shadow = \(\s*texture\( shadowMap,[\s\S]*?\) \* 0\.2;/,
  `float cs = 0.0;
				for ( int ci = 0; ci < 16; ci ++ ) cs += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( ci, 16, phi ) * radius, shadowCoord.z ) );
				shadow = cs / 16.0;`);
if (SOFT_SHADOW === THREE.ShaderChunk.shadowmap_pars_fragment) console.warn('clay-look: 그림자 코드를 바꾸지 못함(three 버전 확인)');

export const LOOK = {
  aoTint: new THREE.Color(0.42, 0.29, 0.40),      // 구석 그늘이 물드는 색(따뜻한 보라)
  wrap: 0.18,                                      // 빛이 면을 돌아 감기는 정도(찰흙 같은 부드러움)
};

/** 찰흙 재질. kind: 'ground'|'grass' 면 땅의 구석 그늘 지도를 읽음 */
const AO_K = { leaf: 0.5, cloth: 0.85 };
export function clayMaterial(kind, shared) {
  const ground = kind === 'ground' || kind === 'grass', hill = kind === 'hill';      // hill = 말판과 같은 연보라 바위 + 지층 줄(점 색은 안 씀)
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.defines = { CLAY: 1 }; if (ground) m.defines.CLAY_GROUND = 1;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, { uAoK: { value: AO_K[kind] ?? 1.0 } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vClayWp;\nvarying vec3 vClayWn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvClayWp = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvClayWn = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vClayWp; varying vec3 vClayWn;
uniform sampler2D uAoMap; uniform vec4 uAoBox; uniform vec3 uAoTint; uniform float uWrap; uniform float uAoK;
float clayAO = 1.0;`)
      .replace('#include <shadowmap_pars_fragment>', SOFT_SHADOW)
      .replace('void main() {', `${hill ? GL.replace(/varying [^\n]*\n/, 'vec3 vLp, vLn; vec4 vLc;\n') : ''}void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${hill ? 'vLp = vClayWp + vec3(0.0, 3.2 + min(vClayWp.y, 0.0) * 1.6, 0.0); vLn = normalize(vClayWn); vLc = vec4(0.0); diffuseColor.rgb = pow(lRock(), vec3(2.2));' : ''}
clayAO = vColor.a; diffuseColor.a = 1.0; diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0));
#ifdef CLAY_GROUND
  { vec2 auv = vec2((vClayWp.x - uAoBox.x) / (uAoBox.z - uAoBox.x), (-vClayWp.z - uAoBox.y) / (uAoBox.w - uAoBox.y));
    float am = texture2D(uAoMap, auv).r; float up = smoothstep(0.45, 0.8, vClayWn.y);
    clayAO = mix(clayAO, am, up); }
#endif`)
      .replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + uWrap ) / ( 1.0 + uWrap ) );')
      .replace('#include <aomap_fragment>', `{ float a = clamp(clayAO, 0.0, 1.0); a = mix(1.0, a, uAoK);
  reflectedLight.indirectDiffuse *= mix(uAoTint, vec3(1.0), a);
  reflectedLight.directDiffuse *= mix(0.62, 1.0, a); }`);
    if (sh.fragmentShader.indexOf('uWrap ) / ( 1.0') < 0) {
      // 램버트 빛 계산이 조각 안에 있으면(버전에 따라) 조각째로 바꿈
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_lambert_pars_fragment>',
        THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + uWrap ) / ( 1.0 + uWrap ) );'));
    }
  };
  m.customProgramCacheKey = () => 'clay-' + kind;
  return m;
}

// ───────────── 하늘(화면에 붙은 그림) + 바다 ─────────────
const SKY_FN = /* glsl */`
uniform vec3 uSkyTL, uSkyTR, uSkyHL, uSkyHR, uSunGlow; uniform vec2 uSunUV; uniform float uHorizon; uniform float uT;
vec3 skyCol(vec2 uv){
  float h = clamp((uv.y - uHorizon) / max(1.0 - uHorizon, 1e-3), 0.0, 1.0);
  float x = smoothstep(0.0, 1.0, uv.x);
  vec3 c = mix(mix(uSkyHL, uSkyHR, x), mix(uSkyTL, uSkyTR, x), pow(h, 0.75));
  // 길고 옅은 구름 띠
  float cl = cFbm(vec2(uv.x * 2.2 + uT * 0.004, uv.y * 11.0 + 3.0));
  c = mix(c, c * vec3(1.06, 1.03, 1.02) + 0.03, smoothstep(0.52, 0.75, cl) * 0.5 * smoothstep(0.0, 0.25, h));
  float g = exp(-length((uv - uSunUV) * vec2(1.0, 1.9)) * 2.6);
  return c + uSunGlow * g;
}
vec3 toHorizon(vec3 c, vec2 suv){
  vec3 haze = mix(uSkyHL, uSkyHR, smoothstep(0.0, 1.0, suv.x));
  c = mix(c, haze, smoothstep(uHorizon - 0.22, uHorizon, suv.y) * 0.75);
  return mix(c, skyCol(suv), smoothstep(uHorizon - 0.035, uHorizon + 0.004, suv.y));
}`;
/** 바다 부품(water/ocean.js)의 finish: 평행 카메라에서 바다가 화면 위쪽의 하늘로 넘어가게 */
export const horizonFinish = (shared, seaY) => ({
  uniforms: { ...Object.fromEntries(['uSkyTL', 'uSkyTR', 'uSkyHL', 'uSkyHR', 'uSunGlow', 'uSunUV', 'uHorizon', 'uT'].map((k) => [k, shared[k]])), uSeaY: { value: seaY } },
  head: `uniform float uSeaY;\n${NOISE}\n${SKY_FN}`,
  // 물결에 들린 만큼 되돌려, 잔잔할 때의 화면 높이로 잼: 멀리서 솟은 파도가 하늘색으로 잘리지 않음
  body: `{ vec3 lift = vec3(vWorld.x - vFlat.x, vWorld.y - uSeaY, vWorld.z - vFlat.y); float hy = suv.y - (viewMatrix * vec4(lift, 0.0)).y / (2.0 * uProjInv[1][1]);
    if (hy > uHorizon + 0.004) discard; lit = toHorizon(lit, vec2(suv.x, hy)); }`,
});

export function makeSky(shared) {
  const mat = new THREE.ShaderMaterial({
    uniforms: shared, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: `varying vec2 vUv;\n${NOISE}\n${SKY_FN}\nvoid main(){ gl_FragColor = vec4(skyCol(vUv), 1.0);\n#include <colorspace_fragment>\n}`,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; q.renderOrder = -1000;
  return q;
}

export function makeSea(shared, seaY) {
  const mat = new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: 'varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`
varying vec3 vWp;
uniform sampler2D uShore; uniform vec4 uShoreBox; uniform float uShoreMax; uniform vec2 uRes;
uniform vec3 uSeaNear, uSeaMid, uSeaFar, uFoam; uniform float uOrtho; uniform vec2 uGlitter;
${NOISE}
${SKY_FN}
void main(){
  vec2 suv = gl_FragCoord.xy / uRes;
  vec2 p = vec2(vWp.x, -vWp.z);                         // 위에서 본 자리(x 오른쪽, y 뒤)
  // 바탕색: 가까운 곳 → 먼 곳(수평선 쪽으로 밝아짐)
  float far = smoothstep(0.05, uHorizon, suv.y);
  vec3 c = mix(uSeaNear, uSeaMid, smoothstep(0.0, 0.55, far));
  c = mix(c, uSeaFar, smoothstep(0.5, 1.0, far));
  c *= 0.97 + 0.06 * cFbm(p * 0.35 + uT * 0.01);
  // 물가까지 거리
  vec2 huv = vec2((p.x - uShoreBox.x) / (uShoreBox.z - uShoreBox.x), (p.y - uShoreBox.y) / (uShoreBox.w - uShoreBox.y));
  float d = texture2D(uShore, huv).r * uShoreMax;
  if (huv.x < 0.0 || huv.x > 1.0 || huv.y < 0.0 || huv.y > 1.0) d = uShoreMax;
  // 얕은 물은 조금 밝고 맑게
  c = mix(c, c * vec3(1.05, 1.04, 1.0) + vec3(0.03, 0.02, 0.01), smoothstep(0.9, 0.0, d) * 0.6);
  // 끊어진 물결 선(가로로 긴 띠를 얼룩으로 끊음)
  float wv = p.y * 2.3 + (cNoise(p * vec2(0.55, 1.1) + uT * 0.03) - 0.5) * 2.2 + uT * 0.05;
  float line = smoothstep(0.045, 0.0, abs(fract(wv) - 0.5));
  float lmask = smoothstep(0.55, 0.7, cNoise(vec2(p.x * 0.45 + uT * 0.02, p.y * 1.7)));
  c = mix(c, uFoam, line * lmask * 0.5 * (1.0 - far * 0.7));
  // 물가 물거품: 절벽 밑에 붙은 구불구불한 띠 + 바깥으로 퍼지는 가는 띠들
  float wob = (cFbm(p * 2.6 + uT * 0.06) - 0.5) * 0.16;
  float f0 = smoothstep(0.11, 0.03, d + wob);
  float ph = d * 3.1 - uT * 0.22 + wob * 3.0;
  float ring = smoothstep(0.09, 0.0, abs(fract(ph) - 0.5)) * smoothstep(0.75, 0.12, d) * smoothstep(0.3, 0.6, cNoise(p * 1.6 + floor(ph) * 7.1));
  c = mix(c, uFoam, clamp(f0 + ring * 0.75, 0.0, 1.0) * 0.92);
  // 해 쪽 반짝임 띠
  float gx = exp(-pow((suv.x - uGlitter.x) / uGlitter.y, 2.0));
  float sp = cNoise(p * 9.0 + vec2(uT * 0.35, -uT * 0.2)) * cNoise(p * 17.0 - vec2(uT * 0.3, uT * 0.45));
  float tw = smoothstep(0.5, 0.62, sp) * gx * smoothstep(0.1, 0.5, far);
  c += uSunGlow * 2.0 * tw + vec3(1.0, 0.92, 0.75) * tw * 0.42;
  // 평행 카메라에서는 수평선이 없으므로 화면 위쪽에서 하늘 그림으로 넘어감
  if (uOrtho > 0.5) c = toHorizon(c, suv);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const g = new THREE.PlaneGeometry(400, 400); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.y = seaY; m.renderOrder = -10;
  return m;
}

// ───────────── 불꽃 ─────────────
// 사용자 모닥불의 원리 그대로: 위로 흐르는 구름 무늬로 표면을 안팎으로 밀어 일렁이게 하고, 높이에 따라 색을 바꿈
export function makeFlame(geometry, info, shared) {
  // 불꽃이 작아지면 흔들림 크기·무늬도 같이 작게(기준 = 불꽃 반지름 0.22m)
  const fs = Math.max(0.3, Math.min(2, (info.flame_r || 0.22) / 0.22));
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uZ0: { value: info.flame_z0 }, uZ1: { value: info.flame_z1 }, uAmp: { value: 0.15 * fs }, uFreq: { value: 1.35 / fs }, uSpeed: { value: 1.25 * fs }, uGrow: { value: 1.0 }, uFlow: { value: 0 },
      uFBase: { value: new THREE.Color('#f6dc9a') }, uFMid: { value: new THREE.Color('#f28e4e') }, uFTop: { value: new THREE.Color('#e65a43') }, uFRim: { value: new THREE.Color('#fbb08e') }, uFFoot: { value: new THREE.Color('#8a3a66') } }, shared),
    vertexShader: /* glsl */`
uniform float uT, uZ0, uZ1, uAmp, uFreq, uSpeed, uGrow, uFlow;
varying float vH; varying vec3 vN; varying vec3 vV;
${NOISE}
void main(){
  vec3 p = position; vec3 n = normalize(normal);
  float h = clamp((p.y - uZ0) / (uZ1 - uZ0), 0.0, 1.0);
  vec4 w0 = modelMatrix * vec4(p, 1.0);
  vec3 q = vec3(w0.x, w0.y - uFlow * uSpeed, w0.z) * uFreq;
  float nz = cFbm3(q) - 0.5;
  float nz2 = cFbm3(q * 2.3 + 5.0) - 0.5;
  float k = smoothstep(0.0, 0.22, h) * (1.0 - 0.8 * smoothstep(0.72, 1.0, h));     // 밑동과 뾰족한 끝은 덜 밀어 모양을 지킴
  p += n * (nz * uAmp * 2.0 + nz2 * uAmp * 0.5) * k * (0.6 + 0.5 * h);
  p.y += nz * uAmp * 1.1 * smoothstep(0.5, 1.0, h);                                  // 끝은 위아래로 늘었다 줄었다
  p.x += (cNoise(vec2(uFlow * 0.9, 1.3)) - 0.5) * 0.4 * uAmp * h * h;        // 끝이 좌우로 살짝 흔들림
  p.z += (cNoise(vec2(uFlow * 0.8, 7.9)) - 0.5) * 0.05 * h * h;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vH = h; vN = normalize(mat3(modelMatrix) * n); vV = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: /* glsl */`
uniform float uT; uniform vec3 uCamDir; uniform vec3 uFBase, uFMid, uFTop, uFRim, uFFoot;
varying float vH; varying vec3 vN; varying vec3 vV;
void main(){
  vec3 c = mix(uFBase, uFMid, smoothstep(0.12, 0.45, vH));
  vec3 cTop = uFTop, cRim = uFRim, cFoot = uFFoot;
  c = mix(c, cTop, smoothstep(0.42, 0.8, vH));
  float f = 1.0 - abs(dot(normalize(vN), normalize(-uCamDir)));
  c = mix(c, cRim, smoothstep(0.35, 0.95, f) * 0.75);
  c = mix(cFoot, c, smoothstep(0.0, 0.07, vH));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const m = new THREE.Mesh(geometry, mat); m.castShadow = false; m.receiveShadow = false;
  // 타오르는 빠르기 userData.rate(1 = 그대로): 흐른 만큼을 쌓아서, 빠르기가 바뀌어도 무늬가 튀지 않음
  let last = null; m.userData.rate = 1; m.onBeforeRender = () => { const t = shared.uT.value, d = last == null || t < last ? 0 : Math.min(0.2, t - last); if (last == null) mat.uniforms.uFlow.value = t; last = t; mat.uniforms.uFlow.value += d * m.userData.rate; };
  return m;
}

/** 불빛 번짐: 카메라를 보는 둥근 빛 한 장(더하기) */
export function makeGlow(size, color = '#ffb070', opacity = 0.5) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); return s;
}
