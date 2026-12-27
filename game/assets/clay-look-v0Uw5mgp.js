import{L as e,Qi as t,U as n,ar as r,ba as i,jr as a,lr as o,ro as s,ta as c,ya as l}from"./three.core-CVy_Bt7O.js";import{t as u}from"./three.module-jlke-UjC.js";var d={top:[[.25,`#f2cdae`,`#f2cdae`,`#fdeccf`],[.95,`#f9d8ae`,`#f6d2a6`,`#fffbea`],[1.45,`#b5da7e`,`#86d09c`,`#fffbd0`],[9,`#a6d98b`,`#7fcfa6`,`#fbfcd6`],[15.5,`#a9d8a0`,`#8ad0b0`,`#fdfdea`],[17.5,`#f3aec2`,`#f0b6d0`,`#fffcff`],[25,`#f6b6c8`,`#f3bcd2`,`#ffffff`]],rock:[[0,`#e2b8b4`,`#b48ca8`],[3.5,`#d3a5bb`,`#a07fae`],[8,`#b796c8`,`#876db0`],[13,`#aa9bd0`,`#7c6eb3`],[18,`#b493cd`,`#8066b0`],[25,`#cc9cc8`,`#9068ac`]],line:`#6d5394`,nose:`#efcbdc`,under:`#8d79b8`,shade:`#7a63a8`,sky:{uSkyTL:`#f7ecad`,uSkyTR:`#fbf0b4`,uSkyHL:`#ffdccb`,uSkyHR:`#ffe4cd`,uSunGlow:`#241a08`,uSeaNear:`#86d3cf`,uSeaMid:`#a6e2d8`,uSeaFar:`#d9ead6`,uFoam:`#fffaf2`}},f=(e,t,n)=>new s(e,t,n),p=e=>f(...[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255)),m=(e,t,n)=>`vec3 ${e}(float h){ vec3 c = ${h(t[0][n])}; ${t.slice(1).map((e,r)=>`c = mix(c, ${h(e[n])}, smoothstep(${t[r][0].toFixed(2)}, ${e[0].toFixed(2)}, h));`).join(` `)} return c; }`,h=e=>{let t=p(e);return`vec3(${t.x.toFixed(4)}, ${t.y.toFixed(4)}, ${t.z.toFixed(4)})`},g=`varying vec3 vLp, vLn; varying vec4 vLc;
float lH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lN(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(lH(i), lH(i + vec2(1, 0)), f.x), mix(lH(i + vec2(0, 1)), lH(i + vec2(1, 1)), f.x), f.y); }
${m(`lIn`,d.top,1)}
${m(`lWet`,d.top,2)}
${m(`lRim`,d.top,3)}
${m(`lRk`,d.rock,1)}
${m(`lRd`,d.rock,2)}
/** 소용돌이 자국: 칸마다 가운데를 흩어 놓고 감겨 들어가는 부드러운 줄 */
float lSwirl(vec2 p){ float o = 0.0; vec2 g = floor(p);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 c = g + vec2(i, j), d = p - c - 0.5 - 0.42 * (vec2(lH(c), lH(c + 7.7)) - 0.5); float r = length(d), R = 0.42 + 0.22 * lH(c + 3.1);
    if (r < R) o = max(o, smoothstep(0.25, 0.95, sin(atan(d.y, d.x) * (lH(c + 1.3) > 0.5 ? 1.0 : -1.0) + r / R * 19.0)) * smoothstep(R, R * 0.6, r) * smoothstep(0.0, 0.12, r)); }
  return o; }
vec3 lTop(){ float n = lN(vLp.xz * 0.9) * 0.6 + lN(vLp.xz * 2.3) * 0.4, h = vLp.y + (n - 0.5) * 0.3, up = vLn.y;
  vec3 c = mix(lIn(h), lWet(h), smoothstep(0.25, 0.75, vLc.b + (n - 0.5) * 0.35)); c *= 1.0 + (lN(vLp.xz * 0.45 + 9.0) - 0.5) * 0.10;
  float s = lSwirl(vLp.xz * 0.62) * 0.075 * smoothstep(1.2, 1.6, vLp.y); c *= vec3(1.0 - s, 1.0 - s * 1.15, 1.0 - s * 0.5);
  float e = smoothstep(0.30, 0.80, vLc.g + (n - 0.5) * 0.34); c = mix(c, lRim(h), max(e, smoothstep(0.82, 0.45, up)));
  c = mix(c, c * vec3(0.86, 0.80, 0.93), smoothstep(0.35, 0.95, vLc.a) * 0.75);
  return mix(c, ${h(d.under)}, smoothstep(0.12, -0.55, up) * 0.55); }
vec3 lRock(){ vec3 p = vLp; float up = vLn.y; vec3 c = mix(lRd(p.y), lRk(p.y), smoothstep(-0.55, 0.5, up + (lN(vec2(p.x + p.z, p.y) * 0.7) - 0.5) * 0.5)); c = mix(c, c * 1.12 + 0.03, smoothstep(0.45, 0.9, up));
  { float w = lN(vec2((p.y + 0.5 * sin(p.x * 0.35 + p.z * 0.3)) * 0.85, 5.0)); c *= mix(vec3(0.94, 0.995, 1.05), vec3(1.07, 0.985, 0.985), smoothstep(0.25, 0.75, w)); }      // 넓은 띠마다 분홍 쪽 / 하늘 쪽으로 조금씩
  // 지층 줄: 물결치는 높이를 0.24m 자리마다 나누고 몇 줄은 뺌. 줄은 가늘고 가운데만 진하며 군데군데 옅어짐, 줄 사이 띠는 밝기가 조금씩 다름
  float a = p.x * 0.55 + p.z * 0.42, z = (p.y + 0.30 * (lN(vec2(a, p.z * 0.35)) - 0.5) * 2.0 + 0.10 * sin(a * 2.7 + p.z) + 0.05 * (lN(vec2(p.x - p.z, p.y) * 3.1) - 0.5)) / 0.24;
  float k = floor(z), side = 1.0 - smoothstep(0.55, 0.85, abs(up)), fw = max(fwidth(z), 1e-4), ln = 0.0, band = 0.0;
  for (int j = 0; j <= 1; j++) { float q = k + float(j); if (lH(vec2(q, 3.0)) < 0.42) continue; float y = q + (lN(vec2(a * 0.8 + q * 5.1, q)) - 0.5) * 0.7, d = abs(z - y); ln = max(ln, (1.0 - smoothstep(0.07, 0.07 + max(0.10, fw), d)) * (0.45 + 0.55 * lH(vec2(q, 8.0))) * smoothstep(0.22, 0.45, lN(vec2(a * 1.3 + q * 3.3, q * 1.7)))); }
  band = lN(vec2(z * 0.34, 2.0)) - 0.5; c *= 1.0 + band * 0.13 * side; return mix(c, ${h(d.line)}, ln * side * 0.42 * min(1.0, 0.25 / fw)); }
`,_=`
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
`,v=u.shadowmap_pars_fragment.replace(/shadow = \(\s*texture\( shadowMap,[\s\S]*?\) \* 0\.2;/,`float cs = 0.0;
				for ( int ci = 0; ci < 16; ci ++ ) cs += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( ci, 16, phi ) * radius, shadowCoord.z ) );
				shadow = cs / 16.0;`);v===u.shadowmap_pars_fragment&&console.warn(`clay-look: 그림자 코드를 바꾸지 못함(three 버전 확인)`);var y={aoTint:new n(.42,.29,.4),wrap:.18},b={leaf:.5,cloth:.85};function x(e,t){let n=e===`ground`||e===`grass`,r=e===`hill`,i=new o({vertexColors:!0});return i.defines={CLAY:1},n&&(i.defines.CLAY_GROUND=1),i.onBeforeCompile=n=>{Object.assign(n.uniforms,t,{uAoK:{value:b[e]??1}}),n.vertexShader=n.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vClayWp;
varying vec3 vClayWn;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vClayWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
vClayWn = normalize(mat3(modelMatrix) * objectNormal);`),n.fragmentShader=n.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vClayWp; varying vec3 vClayWn;
uniform sampler2D uAoMap; uniform vec4 uAoBox; uniform vec3 uAoTint; uniform float uWrap; uniform float uAoK;
float clayAO = 1.0;`).replace(`#include <shadowmap_pars_fragment>`,v).replace(`void main() {`,`${r?g.replace(/varying [^\n]*\n/,`vec3 vLp, vLn; vec4 vLc;
`):``}void main() {`).replace(`#include <color_fragment>`,`#include <color_fragment>
${r?`vLp = vClayWp + vec3(0.0, 3.2 + min(vClayWp.y, 0.0) * 1.6, 0.0); vLn = normalize(vClayWn); vLc = vec4(0.0); diffuseColor.rgb = pow(lRock(), vec3(2.2));`:``}
clayAO = vColor.a; diffuseColor.a = 1.0; diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0));
#ifdef CLAY_GROUND
  { vec2 auv = vec2((vClayWp.x - uAoBox.x) / (uAoBox.z - uAoBox.x), (-vClayWp.z - uAoBox.y) / (uAoBox.w - uAoBox.y));
    float am = texture2D(uAoMap, auv).r; float up = smoothstep(0.45, 0.8, vClayWn.y);
    clayAO = mix(clayAO, am, up); }
#endif`).replace(`float dotNL = saturate( dot( geometryNormal, directLight.direction ) );`,`float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + uWrap ) / ( 1.0 + uWrap ) );`).replace(`#include <aomap_fragment>`,`{ float a = clamp(clayAO, 0.0, 1.0); a = mix(1.0, a, uAoK);
  reflectedLight.indirectDiffuse *= mix(uAoTint, vec3(1.0), a);
  reflectedLight.directDiffuse *= mix(0.62, 1.0, a); }`),n.fragmentShader.indexOf(`uWrap ) / ( 1.0`)<0&&(n.fragmentShader=n.fragmentShader.replace(`#include <lights_lambert_pars_fragment>`,u.lights_lambert_pars_fragment.replace(`float dotNL = saturate( dot( geometryNormal, directLight.direction ) );`,`float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + uWrap ) / ( 1.0 + uWrap ) );`)))},i.customProgramCacheKey=()=>`clay-`+e,i}var S=`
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
}`,C=(e,t)=>({uniforms:{...Object.fromEntries([`uSkyTL`,`uSkyTR`,`uSkyHL`,`uSkyHR`,`uSunGlow`,`uSunUV`,`uHorizon`,`uT`].map(t=>[t,e[t]])),uSeaY:{value:t}},head:`uniform float uSeaY;\n${_}\n${S}`,body:`{ vec3 lift = vec3(vWorld.x - vFlat.x, vWorld.y - uSeaY, vWorld.z - vFlat.y); float hy = suv.y - (viewMatrix * vec4(lift, 0.0)).y / (2.0 * uProjInv[1][1]);
    if (hy > uHorizon + 0.004) discard; lit = toHorizon(lit, vec2(suv.x, hy)); }`});function w(e){let t=new c({uniforms:e,depthTest:!1,depthWrite:!1,vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`,fragmentShader:`varying vec2 vUv;\n${_}\n${S}\nvoid main(){ gl_FragColor = vec4(skyCol(vUv), 1.0);\n#include <colorspace_fragment>\n}`}),n=new r(new a(2,2),t);return n.frustumCulled=!1,n.renderOrder=-1e3,n}function T(e,t){let n=new c({uniforms:e,vertexShader:`varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,fragmentShader:`
varying vec3 vWp;
uniform sampler2D uShore; uniform vec4 uShoreBox; uniform float uShoreMax; uniform vec2 uRes;
uniform vec3 uSeaNear, uSeaMid, uSeaFar, uFoam; uniform float uOrtho; uniform vec2 uGlitter;
${_}
${S}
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
}`}),i=new a(400,400);i.rotateX(-Math.PI/2);let o=new r(i,n);return o.position.y=t,o.renderOrder=-10,o}function E(e,t,i){let a=Math.max(.3,Math.min(2,(t.flame_r||.22)/.22)),o=new c({uniforms:Object.assign({uZ0:{value:t.flame_z0},uZ1:{value:t.flame_z1},uAmp:{value:.15*a},uFreq:{value:1.35/a},uSpeed:{value:1.25*a},uGrow:{value:1},uFlow:{value:0},uFBase:{value:new n(`#f6dc9a`)},uFMid:{value:new n(`#f28e4e`)},uFTop:{value:new n(`#e65a43`)},uFRim:{value:new n(`#fbb08e`)},uFFoot:{value:new n(`#8a3a66`)}},i),vertexShader:`
uniform float uT, uZ0, uZ1, uAmp, uFreq, uSpeed, uGrow, uFlow;
varying float vH; varying vec3 vN; varying vec3 vV;
${_}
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
}`}),s=new r(e,o);s.castShadow=!1,s.receiveShadow=!1;let l=null;return s.userData.rate=1,s.onBeforeRender=()=>{let e=i.uT.value,t=l==null||e<l?0:Math.min(.2,e-l);l??(o.uniforms.uFlow.value=e),l=e,o.uniforms.uFlow.value+=t*s.userData.rate},s}function D(n,r=`#ffb070`,a=.5){let o=document.createElement(`canvas`);o.width=o.height=128;let s=o.getContext(`2d`),c=s.createRadialGradient(64,64,0,64,64,64);c.addColorStop(0,`rgba(255,255,255,1)`),c.addColorStop(.35,`rgba(255,255,255,0.42)`),c.addColorStop(1,`rgba(255,255,255,0)`),s.fillStyle=c,s.fillRect(0,0,128,128);let u=new e(o);u.colorSpace=t;let d=new l(new i({map:u,color:r,transparent:!0,opacity:a,blending:2,depthWrite:!1}));return d.scale.setScalar(n),d}export{D as a,g as c,E as i,d as l,x as n,T as o,C as r,w as s,y as t,h as u};