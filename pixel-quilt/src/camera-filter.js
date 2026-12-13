// 카메라 필터(2026-12-13, 사용자: dobudob 'Don't touch my cameras' 영상의 셰이딩 → 해보자. 대신 색 띠 색을 배경에 어울리게).
// 매끈한 방식으로 그린 그림 위에 마지막에 한 겹만 얹는다(빛 계산·재질·지형은 그대로).
//   ① 저해상도: 그리는 틀의 크기 = 화면의 칸 수(island-slice.js 가 TV 세로 N줄로 정함). 화면에는 CSS 가 칸 그대로 키움
//   ② 두 색 띠: 칸마다 카메라까지 거리를 옆 칸(1·2칸)과 견줘서 옆 칸이 훨씬 멀면 = 물체 윤곽 → 그 칸에 띠 색을 반쯤 섞음.
//      영상은 화면 왼쪽·위 = 청록, 오른쪽·아래 = 분홍(카메라마다 고정). 여기서는 해가 화면에서 있는 쪽(오른쪽 조금 위)의 윤곽 = 따뜻한 띠, 반대쪽 = 차가운 띠
//      (조명이 아니라 화면에서 거리를 견주는 것이라, 평평한 면에도 굵기가 일정한 띠가 생기고 팔이 몸통 앞을 지나는 안쪽 경계에도 생김: 영상과 같음)
//   ③ 점 격자 디더: 4×4 바이어(Bayer) 문턱으로 색을 채널마다 N단계로 줄임(sRGB 에서). 무늬는 땅에 붙임(카메라가 칸 단위로 움직일 때 무늬도 같이 움직여 기어 다니지 않게)
import * as THREE from 'three';

// 띠 색(sRGB 0~255): warm = 해 쪽 윤곽, cool = 반대쪽, a = 섞는 정도. bg = 띠 너머(배경) 색을 밝혀서 씀
export const BANDS = {
  sunsky: { warm: [255, 212, 76], cool: [82, 166, 240], a: 0.85 },   // 햇빛·하늘: 노랑 / 파랑(2026-12-13 사용자: 좀 더 노랗고 파란색으로. 1판 = 크림·금빛 #FAD896 / 하늘 #96D6EC, 80%)
  dusk: { warm: [247, 178, 150], cool: [174, 162, 224], a: 0.8 },     // 노을빛: 살구 / 연보라(영상의 분홍·청록을 섬 색에 맞춰 부드럽게)
  bg: { warm: [0, 0, 0], cool: [0, 0, 0], a: 0.85, adapt: 1 },        // 배경 색 따라: 띠 너머 색을 밝혀서 해 쪽은 조금 따뜻하게·반대쪽은 조금 차갑게
  video: { warm: [182, 86, 158], cool: [158, 213, 213], a: 0.9 },     // 영상: 분홍 / 청록(영상에서 잰 색)
  off: null,
};
export const LEVELS = 10;      // 채널마다 몇 단계로 줄일지(영상: 점 무늬 밝기 차가 25 안팎 → 10단계쯤)

const FRAG = /* glsl */ `
uniform sampler2D tCol, tDep;
uniform vec2 uRes, uCell, uSunS;
uniform float uNear, uFar, uOrtho, uThr, uLevels, uDither, uBand, uAdapt, uBandA, uBand2;
uniform vec3 uWarm, uCool;
varying vec2 vUv;
#include <packing>
float vd(vec2 uv) {      // 카메라까지 거리(m)
  float d = texture2D(tDep, uv).x;
  return uOrtho > 0.5 ? -orthographicDepthToViewZ(d, uNear, uFar) : -perspectiveDepthToViewZ(d, uNear, uFar);
}
vec3 toS(vec3 c) { return sRGBTransferOETF(vec4(c, 1.0)).rgb; }
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }      // 0, 1/16, … 15/16
// 옆 칸 o 가 이 칸보다 uThr 넘게 멀면(윤곽) 세기 g 를 e 에 넣고, 그 칸 색을 fc 에 적음
void probe(vec2 o, float g, float z, inout float e, inout vec3 fc) {
  float hit = step(uThr, vd(vUv + o) - z) * g;
  if (hit > e) { e = hit; fc = texture2D(tCol, vUv + o).rgb; }
}
void main() {
  vec4 c0 = texture2D(tCol, vUv);
  vec3 c = toS(c0.rgb);
  if (uBand > 0.5 && c0.a > 0.5) {                         // 알파 0 = 3D 풀포기(island-look.js 의 uIslTuftA): 띠를 넣지 않음(풀밭이 반짝이처럼 어수선해지지 않게)
    vec2 px = 1.0 / uRes;
    float z = vd(vUv), w = 0.0, k = 0.0;
    vec3 fw = vec3(0.0), fk = vec3(0.0);
    for (int i = 1; i <= 2; i++) {
      float s = float(i), g = i == 1 ? 1.0 : uBand2;
      vec2 ox = vec2(uSunS.x * s * px.x, 0.0), oy = vec2(0.0, uSunS.y * s * px.y);
      probe(ox, g, z, w, fw); probe(oy, g, z, w, fw);        // 해 쪽 옆 칸이 멀다 = 해를 향한 윤곽
      probe(-ox, g, z, k, fk); probe(-oy, g, z, k, fk);      // 반대쪽
    }
    vec3 bw = uWarm, bc = uCool;
    if (uAdapt > 0.5) {
      vec3 lw = mix(toS(fw), vec3(1.0), 0.38), lc = mix(toS(fk), vec3(1.0), 0.32);
      bw = lw * vec3(1.05, 0.98, 0.84); bc = lc * vec3(0.86, 0.97, 1.06);
    }
    c = mix(c, bw, uBandA * w);
    c = mix(c, bc, uBandA * k * (1.0 - w));                // 양쪽이 다 멀면(아주 가는 것) 해 쪽 색
  }
  if (uDither > 0.5) {
    float n = uLevels - 1.0, t = bayer4(floor(gl_FragCoord.xy) + uCell) + 0.5 / 16.0;
    c = floor(clamp(c, 0.0, 1.0) * n + t) / n;
  }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);           // 이미 sRGB(화면에 그대로)
}`;

/** renderer: 캔버스 크기 = 칸 수로 맞춰 둔 렌더러(island-slice.js 가 정함). sunScreen = 해가 화면에서 있는 쪽 [x, y] */
export function createCameraFilter(renderer, sunScreen) {
  const rt = new THREE.WebGLRenderTarget(2, 2, { depthTexture: new THREE.DepthTexture(2, 2), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  rt.texture.colorSpace = THREE.SRGBColorSpace;          // 8비트에 sRGB 로 담음(어두운 곳 단계가 덜 거칠게). 읽을 때는 선형으로 풀림
  const u = {
    tCol: { value: rt.texture }, tDep: { value: rt.depthTexture }, uRes: { value: new THREE.Vector2(2, 2) }, uCell: { value: new THREE.Vector2() },
    uSunS: { value: new THREE.Vector2(Math.sign(sunScreen[0]) || 1, Math.sign(sunScreen[1]) || 1) },
    uNear: { value: 0.1 }, uFar: { value: 400 }, uOrtho: { value: 1 }, uThr: { value: 0.1 }, uLevels: { value: LEVELS }, uDither: { value: 1 },
    uBand: { value: 1 }, uAdapt: { value: 0 }, uBandA: { value: 0.8 }, uBand2: { value: 1 }, uWarm: { value: new THREE.Color() }, uCool: { value: new THREE.Color() },
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG }));
  quad.frustumCulled = false;
  const qScene = new THREE.Scene(), qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qScene.add(quad);
  const setBand = (name) => {
    const b = BANDS[name];
    u.uBand.value = b ? 1 : 0;
    if (!b) return;
    u.uWarm.value.setRGB(b.warm[0] / 255, b.warm[1] / 255, b.warm[2] / 255, THREE.LinearSRGBColorSpace);      // 그대로(0~1) 넘김: 셰이더가 sRGB 값으로 씀
    u.uCool.value.setRGB(b.cool[0] / 255, b.cool[1] / 255, b.cool[2] / 255, THREE.LinearSRGBColorSpace);
    u.uBandA.value = b.a; u.uAdapt.value = b.adapt ? 1 : 0;
  };
  setBand('sunsky');
  return {
    uniforms: u, target: rt,
    resize(w, h) { if (rt.width !== w || rt.height !== h) rt.setSize(w, h); u.uRes.value.set(w, h); },
    setBand,
    /** 카메라가 땅에서 몇 번째 칸에 있는지(디더 무늬를 땅에 붙임) */
    setCell(a, b) { u.uCell.value.set(((a % 4) + 4) % 4, ((b % 4) + 4) % 4); },
    /** ppm = 1m 칸 수: 윤곽으로 볼 거리 차 = 8cm + 3칸(멀리서 볼수록 조금 크게) */
    render(scene, camera, ppm) {
      u.uNear.value = camera.near; u.uFar.value = camera.far; u.uOrtho.value = camera.isOrthographicCamera ? 1 : 0;
      u.uThr.value = 0.08 + 3 / ppm;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
      renderer.setRenderTarget(null); renderer.render(qScene, qCam);
    },
  };
}
