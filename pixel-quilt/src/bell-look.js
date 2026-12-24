// "소리로 보는" 그리기(2026-12-24, 참고 영상 Echo Mates): 빛이 없다. 먼저 장면의 색·면 방향·자리를 그림 석 장으로 그리고(G),
// 그다음 화면 점마다 소리 파동이 지나간 지 얼마나 됐는지 계산해 물건의 테두리 선만 밝힌다. 선 굵기·잔상은 LOOK.
import * as THREE from 'three';
export const MAXW = 26;
/** 2026-12-24 2판(사용자: 참고 영상이랑 많이 다름 → 영상 장면을 다시 재서 맞춤): 조용하면 완전히 까맣다. 소리는 공처럼 퍼지고, 안쪽은 어두운 회청색 면 + 가는 회백색 선으로 드러났다가 금방 꺼진다. 값은 빛의 세기(선형) */
export const LOOK = { cool: '.52, .64, 1.', line: '.74, .80, .92', lw: 1.0, fill: '.05', obj: '.42', edge: '.66', front: '.34', flash: ['.9', '.30'], tail: ['.42', '1.05'] };
/** 소리의 색: 고양이 = 회청색, 물건 = 누런 갈색, 유령 = 검붉은색 */
export const SOUND = { cat: '#bfd2ff', thing: '#ffe6b8', ghost: '#ff5a55' };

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
  const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType }, rt = new THREE.WebGLRenderTarget(4, 4, { count: 3, ...near }), pic = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const vert = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', v4 = () => Array.from({ length: MAXW }, () => new THREE.Vector4());
  const U = { tC: { value: rt.textures[0] }, tN: { value: rt.textures[1] }, tP: { value: rt.textures[2] }, uPx: { value: new THREE.Vector2() }, uLw: { value: 1 }, uView: { value: new THREE.Vector3(0, 1, 0) }, uNW: { value: 0 }, uA: { value: v4() }, uB: { value: v4() }, uAll: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: U, vertexShader: vert, fragmentShader: `
    precision highp float; out vec4 o; uniform sampler2D tC, tN, tP; uniform vec2 uPx; uniform float uLw, uAll; uniform vec3 uView; uniform int uNW; uniform vec4 uA[${MAXW}], uB[${MAXW}];
    // uA = 자리 x, z, 끝 반지름, 난 뒤 흐른 초 · uB = 소리의 색, 빠르기
    const vec3 COOL = vec3(${LOOK.cool}), INK = vec3(${LOOK.line});
    float edge(vec4 n0, vec4 p0, vec2 uv, out bool mine){ vec4 p1 = texture(tP, uv), n1 = texture(tN, uv); if(p1.w < .5 && p0.w < .5){ mine = true; return 0.; } float d0 = dot(p0.xyz, uView), d1 = dot(p1.xyz, uView); mine = p1.w < .5 || (p0.w > .5 && d0 >= d1 - .004);
      float e = abs(p0.w - p1.w) > .5 ? 1. : 0.; if(p0.w > .5 && p1.w > .5){ e = max(e, smoothstep(.30, .55, 1. - dot(n0.xyz, n1.xyz))); vec3 g = p1.xyz - p0.xyz; e = max(e, smoothstep(.035, .06, min(abs(dot(n0.xyz, g)), abs(dot(n1.xyz, g))))); } return e; }
    // 소리는 공처럼 퍼진다: 바닥에는 동그라미, 벽과 물건에는 그 공이 잘라 낸 곡선. lit = 지나간 자리가 밝아졌다 꺼지는 정도(색), ln = 퍼지는 공의 가장자리 선
    vec3 heard(vec3 p, out vec3 ln){ vec3 s = vec3(0.); ln = vec3(0.);
      for(int i = 0; i < uNW; i++){ vec4 a = uA[i], b = uB[i]; float d = length(vec3(p.x - a.x, p.y - .1, p.z - a.y)), R = a.z, r = a.w * b.w; if(d > R) continue;
        float far = d / R, k = (1. - far * far) * .75 + .25, late = max(0., a.w - R / b.w), t = a.w - d / b.w; k *= mix(1., smoothstep(1., .8, far), smoothstep(0., .3, late));
        if(t > 0.) s += b.rgb * k * (${LOOK.flash[0]} * exp(-t / ${LOOK.flash[1]}) + ${LOOK.tail[0]} * exp(-t / ${LOOK.tail[1]}));
        float q = r - d; if(r < R + .4) { float w = .006 + .004 * smoothstep(1., 4., R), g = q > 0. ? exp(-q / w) + .16 * exp(-q / (w * 9.)) : exp(-q * q / (w * w * .3)); ln += b.rgb * g * (1. - .55 * clamp(r / R, 0., 1.)) * (r < R ? 1. : max(0., 1. - (r - R) / .4)); } }
      return min(s, vec3(1.6)); }
    void main(){
      vec2 uv = gl_FragCoord.xy * uPx; vec4 c = texture(tC, uv), n = texture(tN, uv), p = texture(tP, uv); bool m; vec4 bc = c, bp = p; float e = 0., soft = 0., best = 0., crease = 0.;
      vec2 O[8] = vec2[8](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1),vec2(.7,.7),vec2(-.7,.7),vec2(.7,-.7),vec2(-.7,-.7));
      for(int i = 0; i < 8; i++){ vec2 u2 = uv + O[i] * uPx * uLw; float k = edge(n, p, u2, m); e += k; if(k > best && !m){ best = k; bc = texture(tC, u2); bp = texture(tP, u2); } bool m2; vec2 u3 = uv + O[i].yx * uPx * uLw * 3.2; soft += edge(n, p, u3, m2) * (m2 ? 1. : 0.); if(p.w > .5 && abs(texture(tP, u3).w - p.w) < .5) crease += 1. - dot(n.xyz, texture(tN, u3).xyz); }      // 굵은 선 하나 + 안쪽으로 번지는 옅은 띠
      e = clamp(e / 2.8, 0., 1.); soft = clamp(soft / 3.5, 0., 1.); vec3 col = vec3(0.);
      if(bp.w > .5 || p.w > .5){ vec3 ln; vec3 q = bp.w > .5 ? bp.xyz : p.xyz; vec3 L = heard(q, ln) + uAll * COOL; float lum = max(L.r, max(L.g, L.b)), dim = min(1.25, .35 + lum * .75);
        float tb = step(.02, distance(bc.rgb, vec3(1.))), tc = step(.02, distance(c.rgb, vec3(1.))); vec3 lc = mix(mix(INK, vec3(1.), .3) * mix(vec3(lum), L, .45), mix(bc.rgb, vec3(1.), .28) * lum * 1.15, tb);
        if(p.w > .5){ float rim = pow(1. - abs(dot(normalize(n.xyz), uView)), 2.5), top = .72 + .28 * (1. - max(0., n.y)); vec3 white = L * ${LOOK.fill} * top * (1. + rim * 3.4 + min(crease, 1.) * 1.6), tint = c.rgb * lum * ${LOOK.obj} * min(n.w, 3.) / 3. * (.34 + rim * 2.2 + min(crease, 1.) * .7);
          col += mix(white, tint, tc) + ln * mix(vec3(1.), c.rgb + .15, tc) * ${LOOK.front} + c.rgb * c.a * .35 * (.5 + rim); }
        col += lc * dim * (e * ${LOOK.edge} + soft * ${LOOK.edge} * .13) + bc.rgb * e * bc.a; }
      o = vec4(col, 1.); }` });
  // 마지막: 선 둘레의 옅은 번짐, 화면 가장자리에서 빨강·파랑이 살짝 어긋남, 구석은 어둡게(영상의 카메라 느낌)
  const U2 = { t: { value: pic.texture }, uPx: U.uPx, uLw: U.uLw }, fin = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: U2, vertexShader: vert, fragmentShader: `
    precision highp float; out vec4 o; uniform sampler2D t; uniform vec2 uPx; uniform float uLw;
    void main(){ vec2 uv = gl_FragCoord.xy * uPx, v = uv - .5; float r2 = dot(v, v); vec2 s = v * r2 * .0065; vec3 c = vec3(texture(t, uv + s).r, texture(t, uv).g, texture(t, uv - s).b), g = vec3(0.);
      for(int i = 0; i < 18; i++){ float a = float(i) * 2.4, k = (float(i) + .5) / 18.; g += texture(t, uv + vec2(cos(a), sin(a)) * sqrt(k) * uPx * uLw * 7.).rgb * (1. - k * .6); }
      c += g / 12.6 * .2; c *= 1. - smoothstep(.12, .62, r2) * .6; c = clamp(c, 0., 1.); o = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad); const size = new THREE.Vector2();
  return { U, resize() { renderer.getDrawingBufferSize(size); rt.setSize(size.x, size.y); pic.setSize(size.x, size.y); U.uPx.value.set(1 / size.x, 1 / size.y); U.uLw.value = Math.max(1, size.y / 720 * LOOK.lw); },
    /** waves = [{x, y(규칙 좌표), R, v, t0, color}] */
    render(scene, cam, waves, t) { const n = Math.min(MAXW, waves.length), W = waves.slice(-n); for (let i = 0; i < n; i++) { const w = W[i]; U.uA.value[i].set(w.x, -w.y, w.R, t - w.t0); U.uB.value[i].set(w.color.r, w.color.g, w.color.b, w.v); } U.uNW.value = n; cam.getWorldDirection(U.uView.value).negate(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(pic); quad.material = mat; renderer.render(qs, qc); renderer.setRenderTarget(null); quad.material = fin; renderer.render(qs, qc); },
    dispose() { rt.dispose(); pic.dispose(); mat.dispose(); fin.dispose(); quad.geometry.dispose(); } };
}
