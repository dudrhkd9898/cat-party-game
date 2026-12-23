import{$n as e,Ct as t,Gn as n,H as r,Hn as i,Rt as a,T as o,W as s,_r as c,d as l,er as u,g as d,gr as f,gt as p,h as m,k as h,nr as g,vr as _,yt as v,zt as y}from"./three.core-DtK0Kusa.js";import{t as b}from"./load-glb-C86Qj8Ka.js";import{t as x}from"./three.module-DHk7Wkzw.js";var S=`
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
`,C=x.shadowmap_pars_fragment.replace(/shadow = \(\s*texture\( shadowMap,[\s\S]*?\) \* 0\.2;/,`float cs = 0.0;
				for ( int ci = 0; ci < 16; ci ++ ) cs += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( ci, 16, phi ) * radius, shadowCoord.z ) );
				shadow = cs / 16.0;`);C===x.shadowmap_pars_fragment&&console.warn(`clay-look: 그림자 코드를 바꾸지 못함(three 버전 확인)`);var w={aoTint:new d(.42,.29,.4),wrap:.18},T={leaf:.5,cloth:.85};function E(e,n){let r=e===`ground`||e===`grass`,i=new t({vertexColors:!0});return i.defines={CLAY:1},r&&(i.defines.CLAY_GROUND=1),i.onBeforeCompile=t=>{Object.assign(t.uniforms,n,{uAoK:{value:T[e]??1}}),t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vClayWp;
varying vec3 vClayWn;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vClayWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
vClayWn = normalize(mat3(modelMatrix) * objectNormal);`),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vClayWp; varying vec3 vClayWn;
uniform sampler2D uAoMap; uniform vec4 uAoBox; uniform vec3 uAoTint; uniform float uWrap; uniform float uAoK;
float clayAO = 1.0;`).replace(`#include <shadowmap_pars_fragment>`,C).replace(`#include <color_fragment>`,`#include <color_fragment>
clayAO = vColor.a; diffuseColor.a = 1.0;
#ifdef CLAY_GROUND
  { vec2 auv = vec2((vClayWp.x - uAoBox.x) / (uAoBox.z - uAoBox.x), (-vClayWp.z - uAoBox.y) / (uAoBox.w - uAoBox.y));
    float am = texture2D(uAoMap, auv).r; float up = smoothstep(0.45, 0.8, vClayWn.y);
    clayAO = mix(clayAO, am, up); }
#endif`).replace(`float dotNL = saturate( dot( geometryNormal, directLight.direction ) );`,`float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + uWrap ) / ( 1.0 + uWrap ) );`).replace(`#include <aomap_fragment>`,`{ float a = clamp(clayAO, 0.0, 1.0); a = mix(1.0, a, uAoK);
  reflectedLight.indirectDiffuse *= mix(uAoTint, vec3(1.0), a);
  reflectedLight.directDiffuse *= mix(0.62, 1.0, a); }`),t.fragmentShader.indexOf(`uWrap ) / ( 1.0`)<0&&(t.fragmentShader=t.fragmentShader.replace(`#include <lights_lambert_pars_fragment>`,x.lights_lambert_pars_fragment.replace(`float dotNL = saturate( dot( geometryNormal, directLight.direction ) );`,`float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + uWrap ) / ( 1.0 + uWrap ) );`)))},i.customProgramCacheKey=()=>`clay-`+e,i}var D=`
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
}`;function O(e){let t=new n({uniforms:e,depthTest:!1,depthWrite:!1,vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`,fragmentShader:`varying vec2 vUv;\n${S}\n${D}\nvoid main(){ gl_FragColor = vec4(skyCol(vUv), 1.0);\n#include <colorspace_fragment>\n}`}),r=new v(new a(2,2),t);return r.frustumCulled=!1,r.renderOrder=-1e3,r}function k(e,t){let r=new n({uniforms:e,vertexShader:`varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,fragmentShader:`
varying vec3 vWp;
uniform sampler2D uShore; uniform vec4 uShoreBox; uniform float uShoreMax; uniform vec2 uRes;
uniform vec3 uSeaNear, uSeaMid, uSeaFar, uFoam; uniform float uOrtho; uniform vec2 uGlitter;
uniform vec4 uRaft;   // 바다 뗏목: 위에서 본 뗏목 네모(x0, y0, x1, y1). 둘레에도 물거품
uniform sampler2D uRaftMask; uniform vec4 uRaftGrid;   // 칸 지도(칸 하나 = 한 점, 둘레 한 칸씩 빈칸), (x0, y0, 칸 크기, 켬)
uniform vec4 uSw1, uSw2; uniform float uSwAmp;           // 출렁임 물결 둘: (방향 x, y, 파수 k, 각속도 w)
${S}
${D}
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
  { vec2 rq = abs(p - (uRaft.xy + uRaft.zw) * 0.5) - (uRaft.zw - uRaft.xy) * 0.5;
    float dr = max(length(max(rq, 0.0)) + min(max(rq.x, rq.y), 0.0), 0.0) * 2.2;   // 뗏목 둘레 물거품은 섬보다 가늘게
    if (uRaftGrid.w > 0.5) {   // 칸이 빠진 자리(구멍·들쭉날쭉한 가장자리)에도
      vec2 g = (p - uRaftGrid.xy) / uRaftGrid.z + 1.0;
      vec2 ms = vec2(textureSize(uRaftMask, 0));
      float m = texture2D(uRaftMask, (g + 0.0) / ms).r;
      dr = max(dr, clamp((0.5 - m) * 0.5, 0.0, 0.25));
    }
    d = min(d, dr); }
  // 바다 출렁임: 물마루는 밝게, 물골은 조금 어둡게(뗏목이 같은 물결에 맞춰 흔들림)
  if (uSwAmp > 0.0) {
    float s1 = sin(dot(p, uSw1.xy) * uSw1.z - uT * uSw1.w), s2 = sin(dot(p, uSw2.xy) * uSw2.z - uT * uSw2.w);
    c *= 1.0 + uSwAmp * (0.75 * s1 + 0.35 * s2);
  }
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
  if (uOrtho > 0.5) {
    float k = smoothstep(uHorizon - 0.035, uHorizon + 0.004, suv.y);
    vec3 haze = mix(uSkyHL, uSkyHR, smoothstep(0.0, 1.0, suv.x));
    c = mix(c, haze, smoothstep(uHorizon - 0.22, uHorizon, suv.y) * 0.75);
    c = mix(c, skyCol(suv), k);
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`}),i=new a(400,400);i.rotateX(-Math.PI/2);let o=new v(i,r);return o.position.y=t,o.renderOrder=-10,o}function A(e,t,r){let i=Math.max(.3,Math.min(2,(t.flame_r||.22)/.22)),a=new n({uniforms:Object.assign({uZ0:{value:t.flame_z0},uZ1:{value:t.flame_z1},uAmp:{value:.15*i},uFreq:{value:1.35/i},uSpeed:{value:1.25*i},uGrow:{value:1},uFBase:{value:new d(`#f6dc9a`)},uFMid:{value:new d(`#f28e4e`)},uFTop:{value:new d(`#e65a43`)},uFRim:{value:new d(`#fbb08e`)},uFFoot:{value:new d(`#8a3a66`)}},r),vertexShader:`
uniform float uT, uZ0, uZ1, uAmp, uFreq, uSpeed, uGrow;
varying float vH; varying vec3 vN; varying vec3 vV;
${S}
void main(){
  vec3 p = position; vec3 n = normalize(normal);
  float h = clamp((p.y - uZ0) / (uZ1 - uZ0), 0.0, 1.0);
  vec4 w0 = modelMatrix * vec4(p, 1.0);
  vec3 q = vec3(w0.x, w0.y - uT * uSpeed, w0.z) * uFreq;
  float nz = cFbm3(q) - 0.5;
  float nz2 = cFbm3(q * 2.3 + 5.0) - 0.5;
  float k = smoothstep(0.0, 0.22, h) * (1.0 - 0.8 * smoothstep(0.72, 1.0, h));     // 밑동과 뾰족한 끝은 덜 밀어 모양을 지킴
  p += n * (nz * uAmp * 2.0 + nz2 * uAmp * 0.5) * k * (0.6 + 0.5 * h);
  p.y += nz * uAmp * 1.1 * smoothstep(0.5, 1.0, h);                                  // 끝은 위아래로 늘었다 줄었다
  p.x += (cNoise(vec2(uT * 0.9, 1.3)) - 0.5) * 0.4 * uAmp * h * h;        // 끝이 좌우로 살짝 흔들림
  p.z += (cNoise(vec2(uT * 0.8, 7.9)) - 0.5) * 0.05 * h * h;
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
}`}),o=new v(e,a);return o.castShadow=!1,o.receiveShadow=!1,o}function j(t,n=`#ffb070`,r=.5){let a=document.createElement(`canvas`);a.width=a.height=128;let o=a.getContext(`2d`),s=o.createRadialGradient(64,64,0,64,64,64);s.addColorStop(0,`rgba(255,255,255,1)`),s.addColorStop(.35,`rgba(255,255,255,0.42)`),s.addColorStop(1,`rgba(255,255,255,0)`),o.fillStyle=s,o.fillRect(0,0,128,128);let c=new l(a);c.colorSpace=i;let d=new e(new u({map:c,color:n,transparent:!0,opacity:r,blending:2,depthWrite:!1}));return d.scale.setScalar(t),d}var M=e=>new d(e),N=p.degToRad(40);function P(){return{uT:{value:0},uRes:{value:new f(1,1)},uHorizon:{value:.75},uOrtho:{value:1},uCamDir:{value:new c(0,-.64,-.77)},uAoMap:{value:null},uAoBox:{value:new _(-1,-1,1,1)},uAoTint:{value:w.aoTint},uWrap:{value:w.wrap},uAoK:{value:1},uSkyTL:{value:M(`#c9a9b8`)},uSkyTR:{value:M(`#f0c0a6`)},uSkyHL:{value:M(`#f2c6ae`)},uSkyHR:{value:M(`#ffdfa8`)},uSunGlow:{value:M(`#5a3a12`)},uSunUV:{value:new f(.95,.8)},uSeaNear:{value:M(`#dc9a78`)},uSeaMid:{value:M(`#e3a58e`)},uSeaFar:{value:M(`#f8d2a0`)},uFoam:{value:M(`#fff3e2`)},uGlitter:{value:new f(.9,.16)},uShore:{value:null},uShoreBox:{value:new _(-1,-1,1,1)},uShoreMax:{value:2},uRaft:{value:new _(900,900,900.1,900.1)},uRaftMask:{value:(()=>{let e=new o(new Uint8Array(4),1,1);return e.needsUpdate=!0,e})()},uRaftGrid:{value:new _(0,0,1,0)},uSw1:{value:new _(0,1,1,1)},uSw2:{value:new _(1,0,1,1)},uSwAmp:{value:0}}}async function F(t,n={}){let a=n.base||window.MAP_BASE||`./maps/`,o=n.name||`potato-camp`,c=n.U||P(),d={sun:2.7,hemi:1.42,fill:.45,fire:1.5,...n.k||{}},f=n.sun||[.8,.5,.33],p=new h(`#fff0a4`,d.sun);p.position.set(...f).normalize().multiplyScalar(14),p.target.position.set(0,0,0),p.castShadow=!0,p.shadow.mapSize.setScalar(n.touch?2048:4096),p.shadow.radius=n.touch?3:5,p.shadow.bias=-5e-4,p.shadow.normalBias=.018,Object.assign(p.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:1,far:30}),t.add(p,p.target);let _=new s(`#f2dcf4`,`#ecbc92`,d.hemi);t.add(_);let x=new h(`#d9c4ee`,d.fill);x.position.set(-3.5,4.5,6),t.add(x);let S=new y(`#ffa257`,0,3,1.8);t.add(S),t.add(O(c));let C=e=>new Promise((t,n)=>new g().load(e,e=>{e.colorSpace=``,e.wrapS=e.wrapT=m,t(e)},void 0,n)),w=await(await fetch(a+o+`.json`)).json(),[T,D,M]=await Promise.all([b(window.MAP_GLB||a+o+`.glb`),C(a+w.ao.file),C(a+w.shore.file)]);c.uAoMap.value=D,c.uAoBox.value.set(...w.ao.box),c.uShore.value=M,c.uShoreBox.value.set(...w.shore.box),c.uShoreMax.value=w.shore.max;let N=new r;t.add(N);let F={},I=null,L=null,R=(e,t,n)=>{e.geometry.translate(-t,0,-n);let i=new r;return i.position.set(t,0,n),i.add(e),i};T.scene.updateMatrixWorld(!0),T.scene.traverse(e=>{if(!e.isMesh)return;let t=(e.name||e.parent?.name||``).replace(/^K_/,``).replace(/_\d+$/,``),n=e.geometry.clone();if(n.applyMatrix4(e.matrixWorld),t===`flame`){let e=A(n,w.fire,c);I=R(e,w.fire.center[0],-w.fire.center[1]),I.userData.mesh=e,N.add(I);return}let r=new v(n,F[t]||(F[t]=E(t===`rack`?`wood`:t,c)));if(r.name=t,r.castShadow=!0,r.receiveShadow=!0,t===`rack`){n.computeBoundingBox();let e=n.boundingBox;L=R(r,(e.min.x+e.max.x)/2,(e.min.z+e.max.z)/2),N.add(L)}else N.add(r)}),t.add(k(c,w.sea_z));let z=null,B=[];if(w.fire){S.position.set(w.fire.center[0],.3,-w.fire.center[1]),z=j(1.3,`#ff9a55`,.26),z.position.set(w.fire.center[0],.34,-w.fire.center[1]),t.add(z);let n=document.createElement(`canvas`);n.width=n.height=64;let r=n.getContext(`2d`),a=r.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,`rgba(255,255,255,0.9)`),a.addColorStop(.6,`rgba(255,255,255,0.35)`),a.addColorStop(1,`rgba(255,255,255,0)`),r.fillStyle=a,r.fillRect(0,0,64,64);let o=new l(n);o.colorSpace=i;for(let n=0;n<7;n++){let n=new e(new u({map:o,color:`#efe0e2`,transparent:!0,opacity:0,depthWrite:!1}));t.add(n),B.push(n)}}let V=1;function H(e){if(c.uT.value=e,!w.fire)return;let t=Math.max(.3,Math.min(2,(w.fire.flame_r||.22)/.22)),n=.9+.1*Math.sin(e*9.1)*Math.sin(e*5.3)+.05*Math.sin(e*23);S.intensity=d.fire*n*(.6+.4*V*V),S.distance=3*V*Math.sqrt(t),z&&(z.material.opacity=.26*n*Math.min(1.6,V),z.scale.setScalar(1.3*V*t),z.position.y=.34*V*t),I&&I.scale.set(V,V*(1+.15*(V-1)),V);let r=w.fire.flame_z1*V;B.forEach((n,i)=>{let a=((e*.16+i/B.length)%1+1)%1;n.position.set(w.fire.center[0]+Math.sin(i*2.4+a*3.1)*.07*(.4+a)*t-a*.12*t,r+.02+a*.95*t,-w.fire.center[1]+Math.cos(i*1.7)*.03),n.scale.setScalar((.12+a*.34)*t*Math.sqrt(V)),n.material.opacity=.5*Math.sin(Math.PI*Math.min(1,a*1.15))**1.2*(1-a*.5)})}return{info:w,U:c,sun:p,hemi:_,fill:x,fireLight:S,flame:I,rack:L,world:N,update:H,setGrow:e=>{V=e}}}function I(e,t,n,{w:r=7.6,cx:i=0,cy:a=.44,shake:o=[0,0]}={}){let s=Math.max(r,r/(16/9)*n),l=s/n;e.left=-s/2,e.right=s/2,e.top=l/2,e.bottom=-l/2,e.updateProjectionMatrix();let u=new c(0,-Math.sin(N),-Math.cos(N)),d=new c(i+o[0],o[1],-a);e.position.copy(d).addScaledVector(u,-30),e.up.set(0,Math.cos(N),-Math.sin(N)),e.lookAt(d),t.uOrtho.value=1,t.uCamDir.value.copy(u),t.uSunUV.value.set(.97,t.uHorizon.value+.06),t.uGlitter.value.set(.93,.13)}export{E as a,I as i,F as n,k as o,P as r,O as s,N as t};