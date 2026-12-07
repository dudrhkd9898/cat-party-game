// 빛 번짐 (2026-12-07): 밝은 픽셀 주변을 밝혀 빛나는 느낌을 낸다. 세 가지 방식을 비교하려고 만듦.
//  - pixel: 밝은 픽셀을 1~2칸 넓혀 계단처럼 더함(흐림 없음, 픽셀 느낌 그대로)
//  - soft : 밝은 부분을 흐려서 더함(은은하지만 픽셀 경계가 뭉개짐)
//  - mix  : pixel + 가장 밝은 곳에만 soft를 약하게
//  - none : 번짐 없음
// 낮은 해상도 화면 그대로 처리한다(렌더러의 그리기 크기 = 픽셀 화면).
import * as THREE from 'three';

/** 번짐 세기(동굴 빛 조절 패널에서 바꿈). 섞기의 부드러운 번짐 = soft × 0.625 */
export const BLOOM_K = { pixel: 1, soft: 1.6 };
export const BLOOM_MODES = { none: '없음', pixel: '픽셀 번짐', soft: '부드럽게', mix: '섞기' };

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export function createBloom(renderer) {
  const opt = { type: THREE.HalfFloatType, depthBuffer: true };
  const rtScene = new THREE.WebGLRenderTarget(1, 1, { ...opt, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const rtA = new THREE.WebGLRenderTarget(1, 1, { ...opt, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const rtB = rtA.clone();
  const rtGlow = new THREE.WebGLRenderTarget(1, 1, { ...opt, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const quadScene = new THREE.Scene(), quadCam = new THREE.Camera();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadScene.add(quad);
  const px = new THREE.Vector2(1, 1);

  // 밝은 부분만 남기기 (선형 색 밝기 기준)
  const bright = new THREE.ShaderMaterial({
    uniforms: { tex: { value: null }, th: { value: 0.75 } }, vertexShader: VERT,
    fragmentShader: `uniform sampler2D tex; uniform float th; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tex, vUv).rgb; float l = dot(c, vec3(0.2126,0.7152,0.0722));
        gl_FragColor = vec4(c * clamp((l - th) / max(0.0001, 1.0 - th), 0.0, 1.0), 1.0); }`,
  });
  // 흐리기 (가로/세로 한 번씩)
  const blur = new THREE.ShaderMaterial({
    uniforms: { tex: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: VERT,
    fragmentShader: `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
      void main(){ vec3 s = texture2D(tex, vUv).rgb * 0.2;
        float w[4]; w[0]=0.18; w[1]=0.12; w[2]=0.07; w[3]=0.03;
        for (int i = 0; i < 4; i++) { vec2 o = dir * (float(i) * 1.6 + 1.2); s += (texture2D(tex, vUv + o).rgb + texture2D(tex, vUv - o).rgb) * w[i]; }
        gl_FragColor = vec4(s, 1.0); }`,
  });
  // 합치기: 원래 그림 + 픽셀 번짐(밝은 이웃 중 가장 밝은 것을 거리 단계별로) + 부드러운 번짐
  const comp = new THREE.ShaderMaterial({
    uniforms: { base: { value: null }, glow: { value: null }, soft: { value: null }, px: { value: px }, kp: { value: 0 }, ks: { value: 0 }, th: { value: 0.75 } }, vertexShader: VERT,
    fragmentShader: `uniform sampler2D base; uniform sampler2D glow; uniform sampler2D soft; uniform vec2 px; uniform float kp; uniform float ks; uniform float th; varying vec2 vUv;
      // 번짐은 광원 그림(빛나는 생물·반딧불이)에서만: 빛을 받아 밝아진 표면(고양이 이마 등)은 번지지 않음
      vec3 br(vec2 uv){ return texture2D(glow, uv).rgb; }
      void main(){
        vec3 c = texture2D(base, vUv).rgb;
        vec3 g = vec3(0.0);
        if (kp > 0.0) {
          vec3 r1 = vec3(0.0), r2 = vec3(0.0);
          for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
            float d = abs(float(x)) + abs(float(y));
            if (d < 0.5 || d > 3.0) continue;
            vec3 b = br(vUv + vec2(float(x), float(y)) * px);
            if (d <= 1.5) r1 = max(r1, b); else r2 = max(r2, b);
          }
          g += kp * max(r1 * 0.35, r2 * 0.15);   // 1칸 거리는 진하게, 2칸은 옅게 (계단)
        }
        if (ks > 0.0) g += ks * texture2D(soft, vUv).rgb;
        gl_FragColor = linearToOutputTexel(vec4(c + g, 1.0)); }`,
  });

  function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }
  function size() {
    const v = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (rtScene.width !== v.x || rtScene.height !== v.y) {
      rtScene.setSize(v.x, v.y); rtA.setSize(v.x, v.y); rtB.setSize(v.x, v.y); rtGlow.setSize(v.x, v.y);
      px.set(1 / v.x, 1 / v.y);
    }
  }
  /** 장면 그리기. mode = none|pixel|soft|mix */
  function render(scene, cam, mode = 'pixel') {
    renderWith((t) => { renderer.setRenderTarget(t); renderer.render(scene, cam); }, mode);
  }
  /** draw(target) 가 그린 그림에 번짐을 얹음 (선 긋기 같은 다른 단계 뒤에 쓰려고).
   *  drawGlow(target) = 광원만 그린 그림(나머지는 검정). 번짐은 이 그림에서만 나옴 */
  function renderWith(draw, mode = 'pixel', drawGlow = null) {
    if (mode === 'none' || !BLOOM_MODES[mode]) { draw(null); return; }
    size();
    draw(rtScene);
    if (drawGlow) drawGlow(rtGlow);
    const src = drawGlow ? rtGlow.texture : rtScene.texture;
    const useSoft = mode === 'soft' || mode === 'mix';
    if (useSoft) {
      bright.uniforms.tex.value = src; bright.uniforms.th.value = drawGlow ? 0.0 : (mode === 'mix' ? 0.9 : 0.7); pass(bright, rtA);
      for (let i = 0; i < 4; i++) {   // 부드러운 번짐: 4번, 갈수록 넓게(약 15픽셀)
        blur.uniforms.tex.value = rtA.texture; blur.uniforms.dir.value.set(px.x * (1 + i * 1.5), 0); pass(blur, rtB);
        blur.uniforms.tex.value = rtB.texture; blur.uniforms.dir.value.set(0, px.y * (1 + i * 1.5)); pass(blur, rtA);
      }
    }
    comp.uniforms.base.value = rtScene.texture; comp.uniforms.glow.value = src; comp.uniforms.soft.value = rtA.texture;
    comp.uniforms.kp.value = mode === 'pixel' || mode === 'mix' ? BLOOM_K.pixel : 0;
    comp.uniforms.ks.value = mode === 'soft' ? BLOOM_K.soft : mode === 'mix' ? BLOOM_K.soft * 0.625 : 0;   // 부드럽게 = 처음 세기(1.6), 넓이는 넓힌 그대로
    comp.uniforms.th.value = 0.7;
    pass(comp, null);
  }
  function dispose() { for (const o of [rtScene, rtA, rtB, rtGlow, bright, blur, comp, quad.geometry]) o.dispose(); }
  return { render, renderWith, dispose };
}
