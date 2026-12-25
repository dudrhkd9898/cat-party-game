import{L as e,Qi as t,U as n,ar as r,ba as i,jr as a,lr as o,ta as s,ya as c}from"./three.core-CVy_Bt7O.js";import{t as l}from"./three.module-jlke-UjC.js";var u=`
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
`,d=l.shadowmap_pars_fragment.replace(/shadow = \(\s*texture\( shadowMap,[\s\S]*?\) \* 0\.2;/,`float cs = 0.0;
				for ( int ci = 0; ci < 16; ci ++ ) cs += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( ci, 16, phi ) * radius, shadowCoord.z ) );
				shadow = cs / 16.0;`);d===l.shadowmap_pars_fragment&&console.warn(`clay-look: 그림자 코드를 바꾸지 못함(three 버전 확인)`);var f={aoTint:new n(.42,.29,.4),wrap:.18},p={leaf:.5,cloth:.85};function m(e,t){let n=e===`ground`||e===`grass`,r=new o({vertexColors:!0});return r.defines={CLAY:1},n&&(r.defines.CLAY_GROUND=1),r.onBeforeCompile=n=>{Object.assign(n.uniforms,t,{uAoK:{value:p[e]??1}}),n.vertexShader=n.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vClayWp;
varying vec3 vClayWn;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vClayWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
vClayWn = normalize(mat3(modelMatrix) * objectNormal);`),n.fragmentShader=n.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vClayWp; varying vec3 vClayWn;
uniform sampler2D uAoMap; uniform vec4 uAoBox; uniform vec3 uAoTint; uniform float uWrap; uniform float uAoK;
float clayAO = 1.0;`).replace(`#include <shadowmap_pars_fragment>`,d).replace(`#include <color_fragment>`,`#include <color_fragment>
clayAO = vColor.a; diffuseColor.a = 1.0; diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0));
#ifdef CLAY_GROUND
  { vec2 auv = vec2((vClayWp.x - uAoBox.x) / (uAoBox.z - uAoBox.x), (-vClayWp.z - uAoBox.y) / (uAoBox.w - uAoBox.y));
    float am = texture2D(uAoMap, auv).r; float up = smoothstep(0.45, 0.8, vClayWn.y);
    clayAO = mix(clayAO, am, up); }
#endif`).replace(`float dotNL = saturate( dot( geometryNormal, directLight.direction ) );`,`float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + uWrap ) / ( 1.0 + uWrap ) );`).replace(`#include <aomap_fragment>`,`{ float a = clamp(clayAO, 0.0, 1.0); a = mix(1.0, a, uAoK);
  reflectedLight.indirectDiffuse *= mix(uAoTint, vec3(1.0), a);
  reflectedLight.directDiffuse *= mix(0.62, 1.0, a); }`),n.fragmentShader.indexOf(`uWrap ) / ( 1.0`)<0&&(n.fragmentShader=n.fragmentShader.replace(`#include <lights_lambert_pars_fragment>`,l.lights_lambert_pars_fragment.replace(`float dotNL = saturate( dot( geometryNormal, directLight.direction ) );`,`float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + uWrap ) / ( 1.0 + uWrap ) );`)))},r.customProgramCacheKey=()=>`clay-`+e,r}var h=`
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
}`,g=(e,t)=>({uniforms:{...Object.fromEntries([`uSkyTL`,`uSkyTR`,`uSkyHL`,`uSkyHR`,`uSunGlow`,`uSunUV`,`uHorizon`,`uT`].map(t=>[t,e[t]])),uSeaY:{value:t}},head:`uniform float uSeaY;\n${u}\n${h}`,body:`{ vec3 lift = vec3(vWorld.x - vFlat.x, vWorld.y - uSeaY, vWorld.z - vFlat.y); float hy = suv.y - (viewMatrix * vec4(lift, 0.0)).y / (2.0 * uProjInv[1][1]);
    if (hy > uHorizon + 0.004) discard; lit = toHorizon(lit, vec2(suv.x, hy)); }`});function _(e){let t=new s({uniforms:e,depthTest:!1,depthWrite:!1,vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`,fragmentShader:`varying vec2 vUv;\n${u}\n${h}\nvoid main(){ gl_FragColor = vec4(skyCol(vUv), 1.0);\n#include <colorspace_fragment>\n}`}),n=new r(new a(2,2),t);return n.frustumCulled=!1,n.renderOrder=-1e3,n}function v(e,t){let n=new s({uniforms:e,vertexShader:`varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,fragmentShader:`
varying vec3 vWp;
uniform sampler2D uShore; uniform vec4 uShoreBox; uniform float uShoreMax; uniform vec2 uRes;
uniform vec3 uSeaNear, uSeaMid, uSeaFar, uFoam; uniform float uOrtho; uniform vec2 uGlitter;
${u}
${h}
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
}`}),i=new a(400,400);i.rotateX(-Math.PI/2);let o=new r(i,n);return o.position.y=t,o.renderOrder=-10,o}function y(e,t,i){let a=Math.max(.3,Math.min(2,(t.flame_r||.22)/.22)),o=new s({uniforms:Object.assign({uZ0:{value:t.flame_z0},uZ1:{value:t.flame_z1},uAmp:{value:.15*a},uFreq:{value:1.35/a},uSpeed:{value:1.25*a},uGrow:{value:1},uFlow:{value:0},uFBase:{value:new n(`#f6dc9a`)},uFMid:{value:new n(`#f28e4e`)},uFTop:{value:new n(`#e65a43`)},uFRim:{value:new n(`#fbb08e`)},uFFoot:{value:new n(`#8a3a66`)}},i),vertexShader:`
uniform float uT, uZ0, uZ1, uAmp, uFreq, uSpeed, uGrow, uFlow;
varying float vH; varying vec3 vN; varying vec3 vV;
${u}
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
}`,fragmentShader:`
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
}`}),c=new r(e,o);c.castShadow=!1,c.receiveShadow=!1;let l=null;return c.userData.rate=1,c.onBeforeRender=()=>{let e=i.uT.value,t=l==null||e<l?0:Math.min(.2,e-l);l??(o.uniforms.uFlow.value=e),l=e,o.uniforms.uFlow.value+=t*c.userData.rate},c}function b(n,r=`#ffb070`,a=.5){let o=document.createElement(`canvas`);o.width=o.height=128;let s=o.getContext(`2d`),l=s.createRadialGradient(64,64,0,64,64,64);l.addColorStop(0,`rgba(255,255,255,1)`),l.addColorStop(.35,`rgba(255,255,255,0.42)`),l.addColorStop(1,`rgba(255,255,255,0)`),s.fillStyle=l,s.fillRect(0,0,128,128);let u=new e(o);u.colorSpace=t;let d=new c(new i({map:u,color:r,transparent:!0,opacity:a,blending:2,depthWrite:!1}));return d.scale.setScalar(n),d}export{b as a,y as i,m as n,v as o,g as r,_ as s,f as t};