// "소리로 보는" 그리기(2026-12-24, 참고 영상 Echo Mates): 빛이 없다. 먼저 장면의 색·면 방향·자리를 그림 석 장으로 그리고(G),
// 그다음 화면 점마다 소리 파동이 지나간 지 얼마나 됐는지 계산해 물건의 테두리 선만 밝힌다. 선 굵기·잔상은 LOOK.
import * as THREE from 'three';
export const MAXW = 26;
export const LOOK = { bg: '#05060c', line: '#dfe8ff', fade: 1.05, lw: 1.35, fill: 0.11 };

const VERT = `
#include <common>
#include <skinning_pars_vertex>
out vec3 vN; out vec3 vW; out vec3 vC;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vN = mat3(modelMatrix) * objectNormal; vec4 w = modelMatrix * vec4(transformed, 1.); vW = w.xyz; vC = vec3(1.);
  #if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
  vC = color.rgb;
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `
layout(location=0) out vec4 oC; layout(location=1) out vec4 oN; layout(location=2) out vec4 oP;
in vec3 vN; in vec3 vW; in vec3 vC; uniform vec3 uC; uniform float uGlow, uId, uFill;
void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; oC = vec4(uC, uGlow); float l = dot(vC, vec3(.33)); oN = vec4(n, uFill * mix(.05, 1., smoothstep(.12, .3, l))); oP = vec4(vW, uId); }`;
let ID = 1;
/** 선으로 보일 물건의 재질. glow = 소리가 없어도 보이는 정도(0~1), fill = 면을 채우는 정도, id = 같은 번호끼리는 사이에 선을 긋지 않음 */
export function echoMat(color, { glow = 0, fill = 1, id = null, side = THREE.DoubleSide, vc = false } = {}) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, side, vertexColors: vc, uniforms: { uC: { value: new THREE.Color(color) }, uGlow: { value: glow }, uId: { value: id ?? ID++ }, uFill: { value: fill } } });
}
export function createEcho(renderer) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { count: 3, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const U = { tC: { value: rt.textures[0] }, tN: { value: rt.textures[1] }, tP: { value: rt.textures[2] }, uPx: { value: new THREE.Vector2() }, uLw: { value: 1 }, uView: { value: new THREE.Vector3(0, 1, 0) }, uNW: { value: 0 }, uA: { value: Array.from({ length: MAXW }, () => new THREE.Vector4()) }, uB: { value: Array.from({ length: MAXW }, () => new THREE.Vector4()) },
    uBg: { value: new THREE.Color(LOOK.bg) }, uLine: { value: new THREE.Color(LOOK.line) }, uFade: { value: LOOK.fade }, uFillK: { value: LOOK.fill }, uAll: { value: 0 }, uCenter: { value: new THREE.Vector2() } };
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: U, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
    precision highp float; out vec4 o; uniform sampler2D tC, tN, tP; uniform vec2 uPx; uniform float uLw, uFade, uFillK, uAll; uniform vec3 uView, uBg, uLine; uniform int uNW; uniform vec4 uA[${MAXW}], uB[${MAXW}];
    // uA = 자리 x, z, 끝 반지름, 난 뒤 흐른 초 · uB = 색, 빠르기
    float edge(vec4 n0, vec4 p0, vec2 uv, out bool mine){ vec4 p1 = texture(tP, uv), n1 = texture(tN, uv); if(p1.w < .5 && p0.w < .5){ mine = true; return 0.; } float d0 = dot(p0.xyz, uView), d1 = dot(p1.xyz, uView); mine = p1.w < .5 || (p0.w > .5 && d0 >= d1 - .004);
      float e = abs(p0.w - p1.w) > .5 ? 1. : 0.; if(p0.w > .5 && p1.w > .5){ if(abs(p0.w - p1.w) < .5) e = max(e, smoothstep(.3, .6, abs(n0.w - n1.w))); e = max(e, smoothstep(.30, .55, 1. - dot(n0.xyz, n1.xyz))); vec3 g = p1.xyz - p0.xyz; e = max(e, smoothstep(.035, .06, min(abs(dot(n0.xyz, g)), abs(dot(n1.xyz, g))))); } return e; }
    vec3 light(vec3 p, out float ring){ vec3 s = vec3(0.); ring = 0.; vec3 rc = vec3(0.);
      for(int i = 0; i < uNW; i++){ vec4 a = uA[i], b = uB[i]; float d = length(vec3(p.x - a.x, p.y * .25, p.z - a.y)), r = a.w * b.w, k = 1. - smoothstep(a.z * .72, a.z, d); if(k <= 0.) continue; float t = a.w - d / b.w; if(t > 0.) s += mix(vec3(1.), b.rgb, .5) * k * exp(-t / uFade) * smoothstep(0., .05, t);
        float q = (d - min(r, a.z)) / .022; float al = 1. - clamp(r / a.z, 0., 1.); rc += b.rgb * exp(-q * q) * (.25 + .75 * al) * (r < a.z ? 1. : max(0., 1. - (r - a.z) * 2.)); }
      ring = 1.; return min(s, vec3(1.35)) + rc * 0.; }
    vec3 rings(vec3 p){ vec3 rc = vec3(0.); for(int i = 0; i < uNW; i++){ vec4 a = uA[i], b = uB[i]; float d = distance(p.xz, a.xy), r = a.w * b.w, big = smoothstep(.7, 2.4, a.z); if(r > a.z + .5) continue; float q = (d - min(r, a.z)) / mix(.012, .024, big), al = 1. - clamp(r / a.z, 0., 1.), end = r < a.z ? 1. : max(0., 1. - (r - a.z) * 2.); rc += mix(b.rgb, vec3(1.), .25) * exp(-q * q) * (.18 + .8 * al) * end * mix(.45, 1., big); float r2 = r - .22; if(r2 > 0.) { q = (d - min(r2, a.z)) / .014; rc += b.rgb * exp(-q * q) * .22 * al * end * big; } } return rc; }
    float h1(float x){ return fract(sin(x * 91.7) * 4375.3); }
    void main(){
      vec2 uv = gl_FragCoord.xy * uPx; vec4 c = texture(tC, uv), n = texture(tN, uv), p = texture(tP, uv); vec2 q = uPx * uLw; float e = 0.; bool m; vec4 bc = c, bp = p;
      vec2 O[8] = vec2[8](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1),vec2(.7,.7),vec2(-.7,.7),vec2(.7,-.7),vec2(-.7,-.7)); float best = 0.;
      for(int i = 0; i < 8; i++){ vec2 u2 = uv + O[i] * q; float k = edge(n, p, u2, m); e += k; if(k > best && !m){ best = k; bc = texture(tC, u2); bp = texture(tP, u2); } }
      e = clamp(e / 2.6, 0., 1.); vec3 col = uBg;
      if(bp.w > .5 || p.w > .5){ float rg; vec3 pl = bp.w > .5 ? bp.xyz : p.xyz; vec3 L = light(pl, rg) + uAll; vec3 base = bc.rgb; float gl = bc.a; float up = p.w > .5 ? .55 + .45 * max(0., n.y) : 0.;
        vec3 lc = mix(uLine, base, step(.001, distance(base, vec3(1.)))); vec3 body = p.w > .5 ? c.rgb : vec3(0.);
        col += body * n.w * uFillK * up * (L * 1.1 + max(0., c.a - .05) * .8); col += lc * e * (L * .95 + gl);
        if(p.w > .5 && p.y < .012 && n.y > .9 && n.w < .9){ // 바닥 널빤지 이음매
          float row = floor(p.z / .35), fz = abs(fract(p.z / .35) - .5) * .35, x = p.x + h1(row) * 1.9, fx = abs(fract(x / 1.9) - .5) * 1.9; float w = .006; float pl2 = max(smoothstep(w * 1.6, w * .4, .175 - fz), smoothstep(w * 1.6, w * .4, .95 - fx)); col += uLine * pl2 * L * .16; }
        if(p.w > .5) col += rings(p.xyz) * (p.y < .02 ? 1. : .55); }
      vec2 v = uv - .5; col *= 1. - dot(v, v) * .45; o = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), 1.); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad); const size = new THREE.Vector2();
  return { U, resize() { renderer.getDrawingBufferSize(size); rt.setSize(size.x, size.y); U.uPx.value.set(1 / size.x, 1 / size.y); U.uLw.value = Math.max(1, size.y / 720 * LOOK.lw); },
    /** waves = [{x, y(규칙 좌표), R, v, t0, color}] */
    render(scene, cam, waves, t) { const n = Math.min(MAXW, waves.length), W = waves.slice(-n); for (let i = 0; i < n; i++) { const w = W[i]; U.uA.value[i].set(w.x, -w.y, w.R, t - w.t0); U.uB.value[i].set(w.color.r, w.color.g, w.color.b, w.v); } U.uNW.value = n; cam.getWorldDirection(U.uView.value).negate(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(qs, qc); },
    dispose() { rt.dispose(); mat.dispose(); quad.geometry.dispose(); } };
}
