import{A as e,At as t,C as n,Dt as r,E as i,F as a,G as o,Gn as s,Kn as c,L as l,Lt as u,M as d,Mn as f,Ot as p,Qt as m,R as h,U as g,W as _,Wn as v,Wt as y,Y as b,Zn as ee,_ as x,_r as S,bt as C,c as w,d as T,g as E,gr as D,j as te,k as ne,lt as O,nr as re,nt as k,o as ie,p as ae,s as oe,vr as A,wt as se,xr as j,xt as ce,yt as M,zt as N}from"./three.core-8ItSAnhF.js";import{n as P,r as le,t as ue}from"./props-DMpex2WL.js";import{r as de,t as F}from"./load-glb-DF-b9e6e.js";import{o as fe,r as I,s as pe}from"./camp-scene-DzGqTBRM.js";import{n as me,t as he}from"./cloud-Cw-Ypvnu.js";import{t as ge}from"./en-glyph-DeKUliMk.js";var _e={Tree:[.62,1.8],Pine:[.5,1.95],Bush:[.32,.45],Rock:[.4,.6],Snai:[.2,.28],Fern:[.26,.2],Grai:[.12,.14],Tuft:[.07,.16],Flow:[.07,.16]},ve=null,ye=()=>ve||=Promise.all([ue(`board`),fetch(`./board/land-props.json`).then(e=>e.json())]).then(([e,t])=>({G:e,...t})).catch(e=>{throw ve=null,e});function be({G:e,ears:t,props:n},r){let i=new g,a=le(r,{rim:.4,color:`#fff3ea`}),o=(e,t,n)=>new S(e,t,n),s=(t,n,r,o,s=1,c=0)=>{let l=P(e,t,a);return l.position.set(n,r,o),l.scale.setScalar(s),l.rotation.y=c,i.add(l),l};s(`Gate`,t[0][0],t[0][2]-.08,-t[0][1],1.15,.12),s(`BigTree`,t[1][0],t[1][2]-.1,-t[1][1],1.1,.4);let c=[[0,.2],[.3,.2],[-.3,.2],[0,.36]].map(([e,t])=>o(Math.sin(e)*Math.cos(t),Math.sin(t),Math.cos(e)*Math.cos(t)));function l(t){let r={},s=o(),l=new M,u=new y,d=o(0,1,0);for(let[e,i,a,f,p,m]of n){let n=-a,[h,g]=_e[e.slice(0,4)],_=h*m,v=g*m,y=!0;for(let e of t){let t=e.x-i,r=e.z-n;if(Math.abs(e.y-f)<Math.max(1.2,v)&&t*t+r*r<(_+.42)**2){y=!1;break}if(v>.4&&Math.abs(t)<4&&r<.5&&r>-11)for(let t of c){for(let r=.4;r<11&&y;r+=.3)s.copy(e).addScaledVector(t,r),s.y>f-.1&&s.y-.35<f+v&&(s.x-i)**2+(s.z-n)**2<(_+.12)**2&&(y=!1);if(!y)break}if(!y)break}y&&(r[e]||=[]).push(l.compose(o(i,f-.015,n),u.setFromAxisAngle(d,p),o(m,m,m)).clone())}for(let t in r){let n=new b(e[t],a,r[t].length);r[t].forEach((e,t)=>n.setMatrixAt(t,e)),n.castShadow=!/Tuft|Flow/.test(t),n.receiveShadow=!0,n.name=t,n.computeBoundingSphere(),i.add(n)}return Object.values(r).reduce((e,t)=>e+t.length,0)}return{group:i,sow:l,throne:e=>(s(`Throne`,e.x,e.y-.03,e.z),.5)}}var L=e=>new S(parseInt(e.slice(1,3),16)/255,parseInt(e.slice(3,5),16)/255,parseInt(e.slice(5,7),16)/255),xe={rock:`#DEAEA2`,cliff:`#A27E8A`},R={video:{rock:`#E8CB96`,cliff:`#B09969`,warm:`#F3D7A4`,cool:`#98976D`,deep:`#9B9A90`,ink:`#322D57`,k:[.24,.2,.32,.45],sat:[1,1,1,1],cast:[.6,.62,.87],pebble:`#BFAE90`},bright:{rock:`#CBB3BD`,cliff:`#9A8485`,warm:`#FFF0EA`,cool:`#6A6270`,deep:`#4E4A66`,ink:`#2E2A3E`,k:[.24,.2,.32,.45],sat:[1,1,1.05,1]},before:{rock:`#DEAEA2`,cliff:`#A27E8A`,warm:`#FFE9B0`,cool:`#7068B0`,deep:`#40387A`,ink:`#33214D`,k:[.24,.2,.32,.45],sat:[1,1.15,1.2,1.1]}},Se={video:{zone:[`#8F8A3D`,`#7B8536`,`#64732E`,`#52632B`],cast:[.62,.66,.84]},before:null};function Ce(e,n={}){let r=e.P,a=e.COL,o=!!n.smooth,c=new Set,l={uIslMode:{value:0},uIslSunMax:{value:1},uIslT:{value:new S(.86,.3,.02)},uIslGain:{value:new A(1.05,.8,.62,.45)},uIslK:{value:new A(.24,.2,.32,.45)},uIslSat:{value:new A(1,1.15,1.2,1.1)},uIslWarm:{value:L(`#FFE9B0`)},uIslCool:{value:L(`#7068B0`)},uIslDeep:{value:L(`#40387A`)},uIslInk:{value:L(`#33214D`)},uIslRWarm:{value:L(`#FFE9B0`)},uIslRCool:{value:L(`#7068B0`)},uIslRDeep:{value:L(`#40387A`)},uIslRInk:{value:L(`#33214D`)},uIslRK:{value:new A(.24,.2,.32,.45)},uIslRSat:{value:new A(1,1.15,1.2,1.1)},uIslRCast:{value:new A(1,1,1,0)},uRimMap:{value:null},uRimOn:{value:0},uRimBox:{value:new A(0,0,1,1)},uRimP:{value:new A(.25,0,4,.5)},uRimPx:{value:.03},uRimMap2:{value:null},uRimDetail:{value:0},uRimMoss:{value:new A(.04,.3,.46,.64)},uRimJoin:{value:new A(.1,.32,.15,.05)},uRimGroove:{value:new A(.035,.04,.11,1.1)},uIslSunXY:{value:new D(e.toSun[0],e.toSun[1]).normalize()},uIslGrassOn:{value:0},uIslGrass:{value:[0,1,2,3].map(()=>new S(.45,.68,.27))},uIslGZone:{value:new A(.8,.4,.53,.1)},uIslGCast:{value:new A(1,1,1,0)},uIslCrev:{value:new S(1,.3,.62)},uIslStoneCrev:{value:.5},uIslAo:{value:new D(0,.34)},uIslFreshMax:{value:e.freshMax},uIslP:{value:[r.STEEP,r.CLIFF,r.BANK,r.LUSH_DARK,r.LUSH,r.WOBBLE,r.SAND_Z,r.WET_Z,r.PEBBLE]},uIslC:{value:[...[a.dry,a.pebble,a.lush,a.lush_dark,a.bank,a.sand,a.wet].map(e=>new S(e[0],e[1],e[2])),L(xe.rock),L(xe.cliff)]},uIslDebug:{value:0},uIslTuftA:{value:1},uSmSun:{value:new S(.88,.82,.7)},uSmSky:{value:new S(.44,.51,.66)},uSmGnd:{value:new S(.36,.31,.3)},uSmP:{value:new A(.12,.55,.35,.3)},uRockProp:{value:new A(.15,.74,1,.35)},uRkH:{value:null},uRkBox:{value:new A(0,0,1,1)},uRkAo:{value:new S(.2,.3,1)},uSmRock:{value:new D(.15,.74)}},u={uSeaMap:{value:null},uSeaBox:{value:new A(0,0,1,1)},uSeaRange:{value:new D(-.5,3.5)},uSeaC:{value:[L(`#FAFFFF`),L(`#C2EEEE`),L(`#A8E0EC`)]},uSeaD:{value:new S(.11,.62,1.7)},uIslTime:{value:0}};function d(e,t,n=!1,r=!1){return o&&(e.defines={...e.defines||{},ISL_SMOOTH:``}),c.add(e),e.addEventListener(`dispose`,()=>c.delete(e)),e.onBeforeCompile=i=>{Object.assign(i.uniforms,l);let a=!!e.userData.islRockProp;i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_pars_fragment>`,`
varying vec3 vViewPosition;
struct ToonMaterial { vec3 diffuseColor; };          // 여기서는 화면 색(sRGB) 그대로의 바탕색
uniform float uIslMode, uIslSunMax, uIslFreshMax, uIslDebug, uIslStoneCrev;
uniform vec3 uIslT, uIslWarm, uIslCool, uIslDeep, uIslInk, uIslCrev;
uniform vec3 uIslRWarm, uIslRCool, uIslRDeep, uIslRInk;
uniform vec4 uIslGain, uIslK, uIslSat, uIslRK, uIslRSat, uIslRCast, uIslGCast;
uniform vec2 uIslAo;
uniform float uIslP[9];
uniform vec3 uIslC[9];
float gIslCrev = 0.0, gIslAo = 0.0, gIslRock = 0.0, gIslGround = 0.0, gIslCap = 0.0;
float gIslCapLv = 2.0, gIslLvAdd = 0.0, gIslGrass = 0.0;       // 칠한 윗면의 단계(보통 2 = 빛, 홈 옆 그늘 띠는 1·0) · 벽 앞면 위쪽의 밝은 띠(+1) · 풀 바탕(그늘 = 곱하기)
#if defined(ISL_SMOOTH) || defined(ISL_TUFT)
uniform vec3 uSmSun, uSmSky, uSmGnd;
uniform vec4 uSmP;
uniform vec2 uSmRock;
#endif

vec3 islSat(vec3 c, float k) { float l = dot(c, vec3(0.299, 0.587, 0.114)); return clamp(vec3(l) + (c - vec3(l)) * k, 0.0, 1.0); }
/** 단계 색: lv 3 하이라이트 · 2 빛 · 1 반그늘 · 0 그늘 · -1 틈 */
vec3 islRamp(vec3 b, float lv) {
  if (uIslMode > 0.5) {
    float k = lv > 2.5 ? uIslGain.x : lv > 1.5 ? 1.0 : lv > 0.5 ? uIslGain.y : lv > -0.5 ? uIslGain.z : uIslGain.w;
    return min(b * k, vec3(1.0));
  }
  bool r = gIslRock > 0.5;                                       // 바위는 바위 전용 색조로(밝기 비율 uIslGain 은 함께 씀)
  vec4 k = r ? uIslRK : uIslK, st = r ? uIslRSat : uIslSat;
  if (lv > 2.5) return islSat(min(mix(b, r ? uIslRWarm : uIslWarm, k.x) * uIslGain.x, vec3(1.0)), st.x);
  if (lv > 1.5) return b;
  if (lv > 0.5) return islSat(mix(b * uIslGain.y, r ? uIslRCool : uIslCool, k.y), st.y);
  if (lv > -0.5) return islSat(mix(b * uIslGain.z, r ? uIslRDeep : uIslDeep, k.z), st.z);
  return islSat(mix(b * uIslGain.w, r ? uIslRInk : uIslInk, k.w), st.w);
}
vec3 islToLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
vec3 islToScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }

void RE_Direct_Toon(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
#ifdef ISL_SMOOTH
  // 매끈한 방식: 같은 바탕색에 부드러운 햇빛 + 부드러운 그림자 + 하늘·땅에서 오는 둘레 빛. 틈과 구석은 서서히 어둡게
  float smS = clamp(max(directLight.color.r, max(directLight.color.g, directLight.color.b)) / uIslSunMax, 0.0, 1.0);
  float smD = clamp(dot(geometryNormal, directLight.direction) * (1.0 - uSmP.x) + uSmP.x, 0.0, 1.0);
  float smUp = inverseTransformDirection(geometryNormal, viewMatrix).y * 0.5 + 0.5;
  float smAo = (1.0 - uSmP.y * smoothstep(0.12, 0.75, gIslCrev)) * (1.0 - uSmP.z * smoothstep(0.15, 0.60, gIslAo));
  vec3 smC = islToLinear(material.diffuseColor) * (mix(uSmGnd, uSmSky, smUp) * smAo + uSmSun * (smD * smS * mix(1.0, smAo, 0.6)));
  smC /= max(1.0, max(smC.r, max(smC.g, smC.b)));            // 가장 밝은 면이 하얗게 날아가지 않게(색조는 그대로)
  if (uIslDebug > 2.5) smC = islToLinear(material.diffuseColor);
  reflectedLight.directDiffuse += smC;
  return;
#endif
  float s = max(directLight.color.r, max(directLight.color.g, directLight.color.b)) / uIslSunMax;   // 1 = 해가 닿음, 0 = 드리운 그림자
  float nl = dot(geometryNormal, directLight.direction);
  float lv = nl >= uIslT.x ? 3.0 : nl >= uIslT.y ? 2.0 : nl >= uIslT.z ? 1.0 : 0.0;
  if (gIslGround > 0.5) lv = nl >= uIslT.z ? 2.0 : 0.0;          // 땅(풀·모래)은 빛/그늘 두 단계만: 넓은 면이 삼각형 조각으로 얼룩지지 않게
  if (gIslCap > 0.5) lv = gIslCapLv;                             // 칠한 덩어리 윗면은 면 방향과 상관없이 정해 둔 단계(윗면의 삼각형 조각이 얼룩으로 드러나지 않게)
  else if (gIslRock > 0.5) lv = clamp(lv + gIslLvAdd, 0.0, 3.0); // 벽 앞면 위쪽의 밝은 띠
  bool grassMul = gIslGrass > 0.5 && uIslGCast.w > 0.5;          // 풀 바탕: 그늘(드리운 그림자·해를 등진 면) = 햇빛 색 × 그늘 빛
  bool castMul = s < 0.5 && gIslRock > 0.5 && uIslRCast.w > 0.5;   // 바위의 드리운 그림자를 '햇빛 색 × 그늘 빛'으로(영상의 어두운 곳)
  if (grassMul) lv = (s < 0.5 || lv < 1.0) ? 0.0 : 2.0;
  else if (s < 0.5) lv = castMul ? min(lv, 2.0) : 0.0;           // 그 밖에는 드리운 그림자 = 항상 그늘 단계
  if (uIslCrev.x > 0.5 && gIslRock > 0.5) {                      // 틈은 항상 그늘, 깊은 곳은 짙은 보라
    if (gIslCrev > uIslCrev.z) lv = -1.0;
    else if (gIslCrev > uIslCrev.y) lv = min(lv, 0.0);
  }
  if (uIslAo.x > 0.5 && gIslAo > uIslAo.y) lv = min(lv, 0.0);    // 벽 밑·구석
  vec3 c = grassMul ? (lv < 1.0 ? material.diffuseColor * uIslGCast.rgb : material.diffuseColor) : islRamp(material.diffuseColor, lv);
  if (castMul) c *= uIslRCast.rgb;
  if (uIslDebug > 2.5) c = material.diffuseColor;
  else if (uIslDebug > 1.5) c = vec3(gIslCrev);
  else if (uIslDebug > 0.5) c = vec3((lv + 1.0) / 4.0);
  reflectedLight.directDiffuse += islToLinear(c);
}
void RE_IndirectDiffuse_Toon(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
  // 둘레 빛은 따로 더하지 않는다: 그늘 색이 단계 색 안에 이미 들어 있음
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`+(t||r?`
varying vec3 vIslWp;
uint islHash(ivec3 p) {
  uint h = uint(p.x) * 0x8da6b343u ^ uint(p.y) * 0xd8163841u ^ uint(p.z) * 0xcb1ab31fu;
  h ^= h >> 15; h *= 0x2c1b3c6du; h ^= h >> 12; h *= 0x297a2d39u; h ^= h >> 15;
  return h;
}
float islGrad(uint h, vec3 p) {
  h &= 15u;
  float u = h < 8u ? p.x : p.y;
  float v = h < 4u ? p.y : ((h == 12u || h == 14u) ? p.x : p.z);
  return ((h & 1u) == 0u ? u : -u) + ((h & 2u) == 0u ? v : -v);
}
float islPerlin(vec3 p) {
  vec3 pf = floor(p); ivec3 i = ivec3(pf); vec3 f = p - pf;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = mix(mix(islGrad(islHash(i), f), islGrad(islHash(i + ivec3(1, 0, 0)), f - vec3(1, 0, 0)), u.x),
                mix(islGrad(islHash(i + ivec3(0, 1, 0)), f - vec3(0, 1, 0)), islGrad(islHash(i + ivec3(1, 1, 0)), f - vec3(1, 1, 0)), u.x), u.y);
  float b = mix(mix(islGrad(islHash(i + ivec3(0, 0, 1)), f - vec3(0, 0, 1)), islGrad(islHash(i + ivec3(1, 0, 1)), f - vec3(1, 0, 1)), u.x),
                mix(islGrad(islHash(i + ivec3(0, 1, 1)), f - vec3(0, 1, 1)), islGrad(islHash(i + ivec3(1, 1, 1)), f - vec3(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z);
}
float islFbm(vec3 p, int oct) {
  float s = 0.0, a = 1.0, m = 0.0;
  for (int i = 0; i < oct; i++) { s += islPerlin(p) * a; m += a; a *= 0.5; p *= 2.0; }
  return 0.5 * s / m + 0.5;
}

varying float vIslUp;
varying vec4 vIslData;
uniform sampler2D uRimMap, uRimMap2;
uniform float uRimOn, uRimPx, uRimDetail, uIslGrassOn;
uniform vec4 uRimBox, uRimP, uRimMoss, uRimJoin, uRimGroove, uIslGZone;      // 지도가 덮는 곳(x0, y0, 1/가로, 1/세로) · (거리 범위 m, 높이 z0, z1, 높이 허용 폭)
uniform vec3 uIslGrass[4];
uniform vec2 uIslSunXY;
float gRimCap = 1.0, gRimBand = 1.0, gRimZ = 0.0, gRimT = 0.0, gRimSeed = 0.0, gIslKind = 0.0, gIslMoss = 0.0, gIslWet = 0.0;
#ifdef ISL_SMOOTH
varying float vIslTone;
float gIslTone = 1.0;
#endif
vec2 gRimDir = vec2(1.0, 0.0);
float gIslJz = 0.0, gIslJd = 0.0, gIslJn = 0.0;      // 경계 섞기(ISL_TEX): 알갱이 값으로 높이·민물 거리·풀 구역 무늬를 조금 밀어 경계가 알갱이를 따라가게. 평소에는 0
/** 바위 테 지도 읽기(p = Blender 좌표): 덩어리 윗면까지·테 전체까지 거리(m, 안쪽이 -), 그 자리 벽 윗모서리의 높이. 지도 밖이면 false */
bool islRimRead(vec3 p) {
  vec2 uv = (p.xy - uRimBox.xy) * uRimBox.zw;
  if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return false;
  vec3 m = texture2D(uRimMap, uv).rgb;
  gRimCap = (m.r - 0.5) * 2.0 * uRimP.x; gRimBand = (m.g - 0.5) * 2.0 * uRimP.x; gRimZ = mix(uRimP.y, uRimP.z, m.b);
  return true;
}
/** 둘째 지도: 덩어리 안 가로 자리(0 왼쪽 홈 ~ 1 오른쪽 홈, 밖에서 볼 때), 벽이 오른쪽으로 뻗은 방향, 덩어리마다 다른 값 */
void islRimRead2(vec3 p) {
  vec3 m = texture2D(uRimMap2, (p.xy - uRimBox.xy) * uRimBox.zw).rgb;
  float a = (m.g - 0.5) * 6.2831853;
  gRimT = m.r; gRimDir = vec2(cos(a), sin(a)); gRimSeed = m.b;
}
/** 윗면 가장자리의 바위 테: 0 = 아님, 1 = 덩어리 윗면, 2 = 덩어리 사이 틈, 3 = 테 바로 바깥(24cm 안). islRimRead 뒤에 부름 */
float islRimKind() {
  if (gRimBand >= 0.0) return gRimBand < 0.24 ? 3.0 : 0.0;
  // 틈은 그림 한 칸보다 가늘면 점선처럼 끊기므로 한 칸 남짓이 되게 윗면을 조금 줄인다. 뒤쪽 가장자리(테의 경계 가까이)는 줄이지 않는다
  float grow = max(0.0, 0.55 * uRimPx - 0.025);
  bool cap = gRimCap < 0.0 && (gRimCap < -grow || gRimBand > -(grow + 0.02));
  return cap ? 1.0 : 2.0;
}
/** 풀 바탕 구역 번호: 큼직한 구역 셋(0 = 밝은 올리브 / 1 = 초록 / 2 = 짙은 초록) + 3 = 가장 짙은 초록(바위 위 이끼). wet = 물에 가까운 정도 0~1(가까울수록 짙은 구역이 늘어남). 바위 위 이끼(gIslMoss)는 둘레 풀보다 늘 짙게 */
float islGrassZone(vec3 p, float wet) {
  float n = islFbm(p * uIslGZone.x + vec3(7.3, 2.1, 0.0), 2);
  n += (islFbm(p * uIslGZone.x * 2.7 + vec3(1.7, 9.2, 4.4), 1) - 0.5) * 0.10;      // 경계가 너무 매끈하지 않게
  n -= wet * uIslGZone.w;
  n += gIslJn;
  float z = n < uIslGZone.y ? 2.0 : n < uIslGZone.z ? 1.0 : 0.0;
  if (gIslMoss > 0.5) z = max(z, 1.0) + 1.0;                  // 바위 위 이끼: 둘레 풀보다 늘 짙게(짙은 초록 둘 중 하나)
  return min(z, 3.0);
}
/** 풀 바탕색 = 구역 번호의 색 */
vec3 islGrassCol(vec3 p, float wet) {
  float z = islGrassZone(p, wet);
  return z < 0.5 ? uIslGrass[0] : z < 1.5 ? uIslGrass[1] : z < 2.5 ? uIslGrass[2] : uIslGrass[3];
}
#ifdef ISL_TEX
uniform sampler2D uTxC[4], uTxN[4];
uniform vec4 uTxS;           // 텍스처 한 장이 덮는 m 의 역수(바위, 풀, 흙, 모래)
uniform vec2 uTxK;           // (결의 세기: 그림 밝기 무늬를 곱하는 정도, 울퉁불퉁한 결 세기)
uniform vec4 uTxB;           // 경계 섞기: (경계선을 흔드는 폭 m, 알갱이를 따라 번지는 폭 m, 흔드는 무늬의 잦기 1/m, 가장자리 부드러움 m)
uniform vec3 uTxJ;           // 땅 종류끼리의 경계를 알갱이로 미는 양: (높이 m, 민물 거리 m, 풀 구역 무늬)
uniform float uTxMix;        // 1 = 경계 섞기 켬
varying float vIslEdge;      // 바위/땅 경계까지의 거리(m): 바위 쪽 +, 땅 쪽 -
uniform float uTxLine;       // 바위/땅 경계선(경계 섞기를 켰을 때): 0 = 물결(흔들기 + 알갱이), 1 = 부드러운 선, 2 = 각진 선
uniform float uTxLineDbg;    // 확인용(0 = 끔)
varying vec4 vIslSegA, vIslSegB;   // 이 삼각형에서 다시 잴 선 토막(부드러운 선, 각진 선): (시작, 토막 수, 둘째 묶음 시작, 토막 수). 토막 수 0 = 선에서 멂(점마다 잰 값을 씀)
varying vec3 vIslQ;          // 이 자리를 게임 카메라 화면에 놓은 자리(m): 가로, 세로, 깊이
uniform highp sampler2D uTxSeg;   // 다듬은 선의 점들: (화면 가로, 세로, 깊이, 그 점에서 시작하는 토막의 바위 쪽: +1 왼쪽 / -1 오른쪽 / 0 안 보이는 토막). 한 줄 1024 칸
uniform vec3 uTxLineK;       // (처음 경계에서 벗어나도 되는 거리 m, 깊이 확인: 화면 거리 × 이 값 + 다음 값 m 보다 깊이 차가 크면 앞에 있는 다른 면)
vec4 islSegAt(int k) { return texelFetch(uTxSeg, ivec2(k % 1024, k / 1024), 0); }
vec2 islSegN(vec4 a, vec4 b) { vec2 d = b.xy - a.xy; float l = length(d); return l > 1e-6 ? a.w * vec2(-d.y, d.x) / l : vec2(0.0); }
// 다듬은 선까지 화면에서 잰 거리(바위 쪽 +): st 번째 점부터 n 토막 가운데 가장 가까운 토막. 안 보이는 토막·깊이가 크게 다른 자리는 건너뜀(잴 수 없으면 1e4)
// 꺾인 곳(토막 끝)은 다음 토막과 법선을 합쳐 바위 쪽을 정함
float islLineDist(float st, float n, vec3 q) {
  int s0 = int(st + 0.5), nn = int(n + 0.5), bi = -1;
  float bd = 1e9, bt = 0.0; vec2 bq = vec2(0.0), bn = vec2(0.0);
  vec4 a = islSegAt(s0);
  for (int i = 0; i < 32; i++) {
    if (i >= nn) break;
    vec4 b = islSegAt(s0 + i + 1);
    vec2 ab = b.xy - a.xy; float l2 = dot(ab, ab);
    if (a.w != 0.0 && l2 > 1e-12) {
      float t = clamp(dot(q.xy - a.xy, ab) / l2, 0.0, 1.0);
      vec2 dq = q.xy - (a.xy + t * ab); float d = length(dq);
      if (d < bd && abs(q.z - mix(a.z, b.z, t)) <= uTxLineK.y * d + uTxLineK.z) { bd = d; bi = s0 + i; bt = t; bq = dq; bn = islSegN(a, b); }
    }
    a = b;
  }
  if (bi < 0) return 1e4;
  if (bt >= 1.0) bn += islSegN(islSegAt(bi + 1), islSegAt(bi + 2));
  float sd = dot(bq, bn);
  return (bt > 0.0 && bt < 1.0) ? sd : (sd >= 0.0 ? bd : -bd);
}
varying vec3 vIslLine;       // 경계선 다듬기(island-edge.js): 선까지 거리(m 쯤, 바위 쪽 +) — x = 부드러운 선, y = 각진 선 · z = 바위 바탕색 값(땅 면도 바위와 맞닿은 점은 그 바위 값)
varying vec4 vIslRim;        // 바위 면: 그 삼각형의 볼록한 모서리 셋까지의 거리(÷ 테 폭. 모서리가 아니면 9) · 판마다 다른 값(-1~1)
uniform vec4 uTxP;           // 바위 채색 규칙: (판마다 밝기 차 ±, 모서리 밝기 +, 판 가운데 어둡기 -, 얼룩 세기 배수)
uniform vec4 uTxQ;           // (큰 얼룩의 잦기 1/m, 어두운 부분의 잦기 1/m, 어두운 부분의 문턱, 어두운 정도)
uniform float uTxPaint;      // 1 = 바위 채색 규칙 켬
uniform vec4 uTxSt;          // 지층 줄: (줄 자리 간격 m, 줄 어둡기, 줄 굵기(반쯤 진한 폭) m, 띠마다 밝기 ±)
uniform vec4 uTxSt2;         // (큰 물결 m, 잔 물결 m, 아주 큰 기울기 m, 줄이 빠지는 몫(가장 적을 때))
uniform vec4 uTxSt3;         // (줄 자리 흔들기(간격 배), 더 휘는 줄의 몫, 모든 줄이 휘는 정도, -): 휘는 정도 = 둘레보다 튀어나온(+)·들어간(-) m 에 곱함
uniform vec4 uTxSt4;         // (경계 우글우글 m, 우글우글 잦기 1/m, 줄마다 큰 흐름(간격 배), 줄마다 잔 흔들림(간격 배)): 줄을 따라 자리가 바뀜 → 한 띠 안에서도 두께가 바뀜
uniform vec4 uTxSt5;         // (큰 흐름 잦기 1/m, 잔 흔들림 잦기 1/m, 줄 가장자리 부드러움 0~1, -)
uniform vec4 uTxSt6;         // (빠지는 몫의 폭, 더 휘는 줄이 휘는 정도(튀어나온 m 에 곱함), 이웃 줄에 닿을 때 부드러움(간격 배), -)
uniform float uTxStrataOn;   // 1 = 지층 줄 켬
varying float vIslRelief;    // 바위 면이 둘레(0.7m 안)보다 튀어나온(+)·들어간(-) m
float islH1(float k) { return fract(sin(k * 127.1 + 31.7) * 43758.5453); }
float islH2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float islVN1(float x) { float i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); return mix(islH1(i + 0.37), islH1(i + 1.37), f); }      // 값 잡음(0~1, 가벼움)
float islVN2(vec2 p) {
  vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  return mix(mix(islH2(i), islH2(i + vec2(1.0, 0.0)), f.x), mix(islH2(i + vec2(0.0, 1.0)), islH2(i + vec2(1.0, 1.0)), f.x), f.y);
}
/** 지층 줄 k 가 빠질 몫: 천천히 바뀌어서 빠지는 줄이 몰린 곳(두꺼운 띠)과 촘촘한 곳(얇은 띠)이 생김 */
float islStSkip(float k) { return uTxSt2.w + uTxSt6.x * smoothstep(0.3, 0.7, islVN1(k * 0.29 + 11.0)); }
/** 지층 줄 k 의 자리(줄 자리 간격 단위) = 줄 번호 + 줄마다 흔들기 + 줄을 따라 천천히 바뀌는 큰 흐름 + 잔 흔들림(줄마다 따로) */
float islStZ(float k, vec2 xy) {
  return k + (islH1(k) - 0.5) * uTxSt3.x
       + (islVN2(xy * uTxSt5.x + vec2(k * 7.13, k * 3.71)) - 0.5) * 2.0 * uTxSt4.z
       + (islVN2(xy * uTxSt5.y + vec2(k * 5.31 + 0.3, k * 2.17)) - 0.5) * 2.0 * uTxSt4.w;
}
vec3 gTxDx = vec3(0.0), gTxDy = vec3(0.0);      // 화면 한 점이 땅에서 얼마를 덮는지(그림을 읽을 때 씀)
/** 세 방향에서 비춰 입히기(옆·위·앞 평면에 그림을 깔고 면 방향 무게로 섞음): 절벽에서도 그림이 늘어나지 않게 */
vec3 islTri(sampler2D t, vec3 p, vec3 bw, float s) {
  return textureGrad(t, p.zy * s, gTxDx.zy * s, gTxDy.zy * s).rgb * bw.x + textureGrad(t, p.xz * s, gTxDx.xz * s, gTxDy.xz * s).rgb * bw.y + textureGrad(t, p.xy * s, gTxDx.xy * s, gTxDy.xy * s).rgb * bw.z;
}
/** 울퉁불퉁한 결을 세 방향에서(평면마다 그림의 결을 면 방향에 얹어 섞음) → 세계 좌표 면 방향 */
vec3 islTriN(sampler2D t, vec3 p, vec3 bw, vec3 n, float s, float k) {
  vec3 a = textureGrad(t, p.zy * s, gTxDx.zy * s, gTxDy.zy * s).xyz * 2.0 - 1.0, b = textureGrad(t, p.xz * s, gTxDx.xz * s, gTxDy.xz * s).xyz * 2.0 - 1.0, c = textureGrad(t, p.xy * s, gTxDx.xy * s, gTxDy.xy * s).xyz * 2.0 - 1.0;
  a.xy *= k; b.xy *= k; c.xy *= k;
  a = vec3(a.xy + n.zy, abs(a.z) * n.x); b = vec3(b.xy + n.xz, abs(b.z) * n.y); c = vec3(c.xy + n.xy, abs(c.z) * n.z);
  return normalize(a.zyx * bw.x + b.xzy * bw.y + c.xyz * bw.z);
}
#endif
/** p = Blender 좌표(x 오른쪽, y 안쪽, z 위), nz = 면이 위를 향한 정도, fresh = 민물까지 거리(m). gIslKind 에 표면 종류를 남김(2·3 = 풀) */
vec3 islSurface(vec3 p, float nz, float fresh) {
  // 겹치는 횟수는 Blender 보다 줄임: 작은 화면에서 경계가 자잘한 점으로 흩어지지 않고 큼직한 덩어리로 나뉘게.
  // 덜 겹치면 흔들림 폭이 커지므로 Blender 와 같은 폭이 되게 줄여 줌(× 0.655, × 0.825)
  float z = p.z + (islFbm(p * 0.9, 1) - 0.5) * 0.35 * 0.655 + gIslJz;
  float dw = fresh + (islFbm(p * 0.55, 2) - 0.5) * uIslP[5] * 0.825 + gIslJd;
  float kind = islFbm(p * 0.16, 2) > uIslP[8] ? 1.0 : 0.0;         // 마른 땅 / 자갈
  if (dw < uIslP[4]) kind = 2.0;                                   // 물 가까운 곳 = 풀
  if (dw < uIslP[3]) kind = 3.0;                                   // 물 바로 옆 = 짙은 풀
  if (z < uIslP[6]) kind = 5.0;                                    // 낮은 곳 = 모래
  if (p.z + gIslJz < uIslP[7]) kind = 6.0;                                  // 물가 = 젖은 모래
  if (fresh < uIslP[2]) kind = 4.0;                                // 물길 둑
  if (nz < uIslP[0]) kind = 7.0;                                   // 가파른 면 = 바위
  if (nz < uIslP[1]) kind = 8.0;                                   // 절벽
  gIslKind = kind;
#ifdef ISL_SMOOTH
  if (kind > 6.5) return mix(uIslC[8], uIslC[7], smoothstep(uSmRock.x, uSmRock.y, gIslTone));      // 매끈한 방식: 바위는 한 가지 돌(앞면 색 ~ 윗면 색을 서서히). 면마다 문턱으로 딱 가르면 꺾이는 곳마다 삼각형 조각이 드러남
#endif
  if (kind > 1.5 && kind < 3.5) {                                  // 풀: 바탕 구역을 나눠 칠함(끄면 처음 색 두 가지)
    gIslWet = 1.0 - smoothstep(0.0, uIslP[3] * 2.2, dw);
    if (uIslGrassOn > 0.5) return islGrassCol(p, gIslWet);
    return (kind > 2.5 || gIslMoss > 0.5) ? uIslC[3] : uIslC[2];
  }
  return uIslC[int(kind + 0.5)];
}
`:n?`
varying vec3 vIslWp;
uint islHash(ivec3 p) {
  uint h = uint(p.x) * 0x8da6b343u ^ uint(p.y) * 0xd8163841u ^ uint(p.z) * 0xcb1ab31fu;
  h ^= h >> 15; h *= 0x2c1b3c6du; h ^= h >> 12; h *= 0x297a2d39u; h ^= h >> 15;
  return h;
}
float islGrad(uint h, vec3 p) {
  h &= 15u;
  float u = h < 8u ? p.x : p.y;
  float v = h < 4u ? p.y : ((h == 12u || h == 14u) ? p.x : p.z);
  return ((h & 1u) == 0u ? u : -u) + ((h & 2u) == 0u ? v : -v);
}
float islPerlin(vec3 p) {
  vec3 pf = floor(p); ivec3 i = ivec3(pf); vec3 f = p - pf;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = mix(mix(islGrad(islHash(i), f), islGrad(islHash(i + ivec3(1, 0, 0)), f - vec3(1, 0, 0)), u.x),
                mix(islGrad(islHash(i + ivec3(0, 1, 0)), f - vec3(0, 1, 0)), islGrad(islHash(i + ivec3(1, 1, 0)), f - vec3(1, 1, 0)), u.x), u.y);
  float b = mix(mix(islGrad(islHash(i + ivec3(0, 0, 1)), f - vec3(0, 0, 1)), islGrad(islHash(i + ivec3(1, 0, 1)), f - vec3(1, 0, 1)), u.x),
                mix(islGrad(islHash(i + ivec3(0, 1, 1)), f - vec3(0, 1, 1)), islGrad(islHash(i + ivec3(1, 1, 1)), f - vec3(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z);
}
float islFbm(vec3 p, int oct) {
  float s = 0.0, a = 1.0, m = 0.0;
  for (int i = 0; i < oct; i++) { s += islPerlin(p) * a; m += a; a *= 0.5; p *= 2.0; }
  return 0.5 * s / m + 0.5;
}

uniform sampler2D uSeaMap;
uniform vec4 uSeaBox;       // 지도가 덮는 곳: x0, y0, 1/가로, 1/세로 (Blender 좌표)
uniform vec2 uSeaRange;     // 밝기 0 → 이 거리(m), 밝기 1 → 이 거리
uniform vec3 uSeaC[3];      // 물거품, 얕은 물, 중간 (깊은 물 = 재질 색)
uniform vec3 uSeaD;         // 띠 경계 거리(m): 물거품, 얕은 물, 중간
uniform float uIslTime;
vec3 islSea(vec3 deep, vec3 p) {
  vec2 uv = (p.xy - uSeaBox.xy) * uSeaBox.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return deep;
  float d = mix(uSeaRange.x, uSeaRange.y, texture2D(uSeaMap, uv).r);
  float w = islPerlin(vec3(p.xy * 0.9, uIslTime * 0.35)) ;             // 경계 일렁임(-1~1)
  float breath = sin(uIslTime * 1.1 + p.x * 0.7 + p.y * 0.4) * 0.035;   // 물거품이 들락날락
#ifdef ISL_SMOOTH
  {                                                                    // 매끈한 방식: 띠를 끊지 않고 서서히(물거품 줄만 또렷하게)
    float e1 = uSeaD.x + w * 0.05 + breath, e2 = uSeaD.y + w * 0.28, e3 = uSeaD.z + w * 0.55;
    vec3 c = mix(uSeaC[1], uSeaC[2], smoothstep(e1, e2, d));
    c = mix(c, deep, smoothstep(e2 * 0.7, e3 * 1.3, d));
    return mix(uSeaC[0], c, smoothstep(e1 - 0.015, e1 + 0.03, d));
  }
#endif
  if (d < uSeaD.x + w * 0.05 + breath) return uSeaC[0];
  if (d < uSeaD.y + w * 0.28) return uSeaC[1];
  if (d < uSeaD.z + w * 0.55) return uSeaC[2];
  return deep;
}
`:a?`varying float vRkTone;
varying float vRkCav;
varying vec3 vRkWp;
uniform vec4 uRockProp, uRkBox;
uniform vec3 uRkAo;
uniform sampler2D uRkH;
`:``)),e.defines&&`ISL_TUFT`in e.defines&&(i.fragmentShader=i.fragmentShader.replace(`varying vec4 vIslData;`,`varying vec4 vIslData;
varying float vTuftH;
uniform float uIslTuftA;`).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
gl_FragColor.a = uIslTuftA;`)),n?(Object.assign(i.uniforms,u),i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vIslWp;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vIslWp = (modelMatrix * vec4(transformed, 1.0)).xyz;`),i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_fragment>`,`
ToonMaterial material;
material.diffuseColor = islSea(islToScreen(diffuseColor.rgb), vec3(vIslWp.x, -vIslWp.z, vIslWp.y));
`)):t?(i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec2 aIslData;
attribute vec2 aIslData2;
attribute float aIslUp;
varying vec3 vIslWp;
varying float vIslUp;
varying vec4 vIslData;
#ifdef ISL_SMOOTH
attribute float aIslTone;
varying float vIslTone;
#endif
#ifdef ISL_TEX
attribute float aIslEdge;
varying float vIslEdge;
attribute vec3 aIslLine;
varying vec3 vIslLine;
attribute vec4 aIslSegA, aIslSegB;
varying vec4 vIslSegA, vIslSegB;
varying vec3 vIslQ;
uniform vec3 uTxAx, uTxBx, uTxVw;
attribute vec4 aIslRim;
varying vec4 vIslRim;
attribute float aIslRelief;
varying float vIslRelief;
#endif`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vIslWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
vIslUp = aIslUp;
vIslData = vec4(aIslData, aIslData2);
#ifdef ISL_SMOOTH
vIslTone = aIslTone;
#endif
#ifdef ISL_TEX
vIslEdge = aIslEdge;
vIslLine = aIslLine;
vIslSegA = aIslSegA;
vIslSegB = aIslSegB;
vIslQ = vec3(dot(transformed, uTxAx), dot(transformed, uTxBx), dot(transformed, uTxVw));
vIslRim = aIslRim;
vIslRelief = aIslRelief;
#endif`),i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_fragment>`,`
ToonMaterial material;
bool islStone = vIslData.w > 1.5 && vIslData.w < 2.5;      // 다시 빚은 돌의 면(표시 2)
bool islNotch = vIslData.w > 2.5;                           // 홈이 윗면을 파고든 자리의 면(표시 3)
float islUp = islStone ? min(vIslUp, uIslP[0] - 0.01) : vIslUp;      // 다시 빚은 돌의 면은 누워 있어도 바위로 침 → 풀·모래 색이 아니라 밝은 바위 윗면
vec3 islPos = vec3(vIslWp.x, -vIslWp.z, vIslWp.y);
float islFresh = vIslData.x * uIslFreshMax;
gIslAo = vIslData.z;
// 윗면 가장자리의 바위 테: 땅 면과, 홈이 윗면을 파고든 자리의 면에 칠한다(다시 빚은 돌의 면은 그대로)
bool islTop = islNotch || (!islStone && vIslUp >= uIslP[0]);
float rim = 0.0;
if (uRimOn > 0.5 && islRimRead(islPos)) {
  float below = gRimZ - islPos.z;                             // 그 자리 벽 윗모서리에서 얼마나 내려왔나(m)
  if (islTop) { if (abs(below) <= uRimP.w) rim = islRimKind(); }      // 같은 자리 아래쪽의 해변 같은 다른 높이는 빼고
  else if (uRimDetail > 0.5 && !islStone && gRimBand < 0.0 && below > -0.04 && below < 0.8) {
    // 벽 앞면의 위쪽(윗면과 이어지는 곳): 윗면 색이 모서리를 넘어 조금 내려오고, 그 아래는 한 단계 밝은 띠.
    // 덩어리의 해 쪽 끝으로 갈수록 깊게 → 경계가 비스듬한 계단이 됨(둥근 덩어리가 위·해 쪽에서 빛을 받은 모양)
    islRimRead2(islPos);
    float tl = dot(uIslSunXY, gRimDir) >= 0.0 ? gRimT : 1.0 - gRimT;        // 0 = 해 반대쪽 끝, 1 = 해 쪽 끝
    float w1 = islFbm(vec3(islPos.xy * 2.3, 3.7), 2), w2 = islFbm(vec3(islPos.xy * 1.4, 8.1), 2);
    float spill = uRimJoin.x * mix(uRimJoin.z, 1.0, tl) * (0.4 + 1.2 * w1);
    float light = spill + uRimJoin.y * mix(uRimJoin.w, 1.0, tl) * (0.5 + 1.0 * w2);
    if (below < spill) { islUp = uIslP[0] - 0.01; gIslCap = 1.0; }
    else if (below < light) gIslLvAdd = 1.0;
  }
}
if (rim > 0.5 && rim < 2.5) {                                 // 덩어리 윗면·틈 = 바위
  islUp = uIslP[0] - 0.01; gIslCap = 1.0;
  if (rim < 1.5 && uRimDetail > 0.5) {
    islRimRead2(islPos);
    float back = -gRimBand, side = -gRimCap;                  // 테의 뒤쪽 선에서 들어온 거리 · 가장 가까운 윗면 가장자리까지
    float tl = dot(uIslSunXY, gRimDir) >= 0.0 ? gRimT : 1.0 - gRimT;
    // ① 이끼: 뒤쪽(풀 쪽)에서 들쭉날쭉 넘어옴. 덩어리마다 양이 다름. 뒤가 풀일 때만
    islSurface(islPos, 1.0, islFresh);
    if (gIslKind > 1.5 && gIslKind < 3.5) {
      float m1 = islFbm(vec3(islPos.xy * 1.15, 5.0), 2), m2 = islFbm(vec3(islPos.xy * 4.5, 9.0), 1);
      float amt = smoothstep(uRimMoss.z, uRimMoss.w, m1) * (0.3 + 1.0 * gRimSeed);
      // 이끼가 있는 곳은 화면에서 한 칸 남짓은 되게(더 가늘면 점선처럼 끊김: 누운 면이라 한 칸 = 땅에서 약 1.6칸 거리), 없는 곳은 아예 없이
      float mossD = amt > 0.03 ? max((uRimMoss.x + uRimMoss.y * amt) * (0.7 + 0.6 * m2), 1.6 * uRimPx) : 0.0;
      if (back < mossD) gIslMoss = 1.0;
    }
    // ③ 홈: 틈이 앞으로 갈수록 벌어지고(V 모양의 짙은 곳), 해 반대쪽 가장자리는 그늘 → 반그늘 띠(앞으로 갈수록 넓게, 화면에서 한 칸은 되게)
    if (back - side > 0.03) {
      float fr = clamp(back / 0.4, 0.0, 1.0);
      if (side < uRimGroove.x * fr) rim = 2.0;
      else if (gIslMoss < 0.5 && tl < 0.5) {
        float w = uRimGroove.x * fr + max(mix(uRimGroove.y, uRimGroove.z, fr), uRimGroove.w * uRimPx);
        if (side < w) gIslCapLv = side < uRimGroove.x * fr + (w - uRimGroove.x * fr) * 0.4 ? 0.0 : 1.0;
      }
    }
  }
  if (rim > 1.5) gIslMoss = 0.0;                              // 벌어진 틈은 이끼로 덮지 않음
  if (gIslMoss > 0.5) islUp = 1.0;                            // 이끼 = 풀 색(둘레 풀보다 짙게), 밝기는 윗면처럼 한 가지
} else if (rim > 2.5 && islNotch) { islUp = 1.0; gIslCap = 1.0; }      // 테 뒤로 삐져나온 홈 자리 = 둘레 땅과 같은 색으로 덮음(풀밭에 어두운 쐐기가 남지 않게)
#ifdef ISL_SMOOTH
gIslTone = (gIslCap > 0.5 || islStone) ? 1.0 : vIslTone;      // 칠한 덩어리 윗면·다시 빚은 돌 = 윗면 색
#endif
material.diffuseColor = islSurface(islPos, islUp, islFresh);
#ifdef ISL_TEX
if (uIslDebug < 3.5) {      // 지형 텍스처(2026-12-13 시험): 바탕색(지금 팔레트)에 그림의 밝기 무늬를 곱하고, 면 방향에 울퉁불퉁한 결을 얹음. 풀포기를 심을 자리 지도(debug 4)를 찍을 때는 건너뜀 → 풀포기 자리는 그대로
  gTxDx = dFdx(vIslWp) + vec3(1e-5, 2e-5, 3e-5); gTxDy = dFdy(vIslWp) + vec3(3e-5, 1e-5, 2e-5);      // 아주 작은 값을 더함: 한 평면에서 기울기가 딱 0 이면 그림 읽기가 깨지는 그래픽 장치가 있음(면이 통째로 하얗게 나옴)
  vec3 txN = normalize(inverseTransformDirection(normal, viewMatrix));
  vec2 txQd = fwidth(vIslQ.xy);      // 화면 점 한 칸의 크기(m): 경계선 다듬기에서 선 가장자리를 부드럽게 할 폭
  vec3 txB = pow(abs(txN), vec3(4.0)); txB /= txB.x + txB.y + txB.z;
  float txR = gIslKind > 6.5 ? 1.0 : 0.0, txKg = gIslKind;      // 바위인 정도(0 땅 ~ 1 바위) · 땅 쪽의 종류
  if (uTxLineDbg > 2.5) { gl_FragColor = vec4(txR, 1.0 - txR, uTxLineDbg > 3.5 ? clamp(abs(vIslEdge) * 2.0, 0.0, 1.0) : 0.0, 1.0); return; }      // 확인용: 3 = 바위/땅 나누기 그대로, 4 = + 경계까지 면을 따라 잰 거리(파랑)
  vec3 txCr = material.diffuseColor, txCg = material.diffuseColor;
  if (uTxMix > 0.5) {
    // 경계 섞기(2026-12-13 사용자: 경계가 섞이게, 2 + 3 만): ③ 바위/땅 경계선을 큰 무늬로 흔들고 ② 그 가장자리는 알갱이가 튀어나온 곳부터 번지게.
    // 면이 아니라 그리는 점마다 정함: 경계까지의 거리(vIslEdge) + 흔들기 + 알갱이 → 삼각형 모서리 모양이 사라짐
    float txG = clamp((islTri(uTxC[1], vIslWp, txB, uTxS.y).g - 0.502) * 14.0, -1.0, 1.0);
    if (uTxLine > 0.5) {
      // 경계선 다듬기(2026-12-13 사용자: 선을 깔끔하게 — 암벽 곡선을 따라 부드러운 선 / 암벽이 끝나는 선까지 꽉 채워 각지게):
      // 점마다 잰 '다듬은 선까지 거리'의 0 이 경계. 흔들기·알갱이 번짐 없이 화면 점 한 칸 폭으로만 부드럽게
      // 선 가까이의 삼각형은 그리는 점마다 다듬은 선을 그대로 잼(부드러운 선은 매끄럽게, 각진 선은 곧고 꺾인 곳은 또렷하게), 먼 삼각형은 점마다 잰 값
      float txL = uTxLine > 1.5 ? vIslLine.y : vIslLine.x;
      vec4 txS = uTxLine > 1.5 ? vIslSegB : vIslSegA;
      float txE = vIslEdge + (txR > 0.5 ? 0.002 : -0.002);      // 처음 경계까지 면을 따라 잰 거리(세 꼭짓점이 모두 경계 위인 삼각형은 그 삼각형 쪽으로)
      if (txS.y > 0.5) {
        float d1 = islLineDist(txS.x, txS.y, vIslQ);
        if (txS.w > 0.5) { float d2 = islLineDist(txS.z, txS.w, vIslQ); if (abs(d2) < abs(d1)) d1 = d2; }      // 경계의 두 갈래가 걸친 삼각형: 더 가까운 갈래
        txL = d1 < 1e3 ? d1 : txE;      // 잴 수 없으면(안 보이는 경계·앞에 다른 면) 처음 경계 그대로
      }
      txL = clamp(txL, txE - uTxLineK.x, txE + uTxLineK.x);      // 처음 경계에서 멀리 벗어나지 않게(화면에서 겹쳐 보이는 다른 곳의 선 때문에 생기는 얼룩 막기)
      float txA = 0.7 * max(max(txQd.x, txQd.y), 1e-5);      // 화면 점 한 칸만큼만 부드럽게
      txR = smoothstep(-txA, txA, txL);
      if (uTxLineDbg > 0.5) { float pv = uTxLine > 1.5 ? vIslLine.y : vIslLine.x; gl_FragColor = vec4(txR, uTxLineDbg > 1.5 ? step(0.0, pv) : 1.0 - txR, txS.y > 0.5 ? 0.8 : 0.0, 1.0); return; }      // 확인용: 빨강 = 바위, 초록 = 땅(2 = 점마다 잰 값), 파랑 = 그리는 점마다 잰 삼각형
      if (gIslCap < 0.5 && !islStone) gIslTone = vIslLine.z;      // 선이 땅 면으로 들어간 곳의 바위색 = 맞닿은 벽의 색(윗면 크림색 띠가 생기지 않게)
    } else {
      float txW = (islFbm(islPos * uTxB.z + vec3(3.1, 7.7, 1.3), 2) - 0.5) * 2.0;
      txR = smoothstep(-uTxB.w, uTxB.w, vIslEdge + txW * uTxB.x + txG * uTxB.y);
    }
    gIslJz = txG * uTxJ.x; gIslJd = txG * uTxJ.y; gIslJn = txG * uTxJ.z;      // 풀·흙·모래·풀 구역끼리의 경계도 알갱이를 따라
    if (txR < 1.0) { txCg = islSurface(islPos, 1.0, islFresh); txKg = gIslKind; }
    if (txR > 0.0) txCr = islSurface(islPos, uIslP[0] - 0.01, islFresh);
    gIslJz = 0.0; gIslJd = 0.0; gIslJn = 0.0;
  }
  if (uTxPaint > 0.5 && txR > 0.0) {
    // 바위 채색 규칙(2026-12-02 두 바위 팩의 그림에서 잰 것을 2026-12-13 에 옮김). 그림이 아니라 자리마다 계산 → 같은 무늬가 되풀이되지 않음. 색조는 그대로, 밝기만
    //  ③ 얼룩은 클수록 진하게(큰 얼룩 ±6%, 중간은 그 3분의 1) ④ 어두운 부분 = 면의 4분의 1쯤·10~15% 어둡게·들쭉날쭉 ⑤ 경계는 모두 번지게(또렷한 얼룩 없음)
    float pBig = islFbm(islPos * uTxQ.x, 2) - 0.5, pMid = islFbm(islPos * uTxQ.x * 2.7 + vec3(11.3, 4.1, 7.9), 1) - 0.5;
    float pK = 1.0 + (pBig * 0.24 + pMid * 0.06) * uTxP.w;
    float pDk = islFbm(islPos * uTxQ.y + vec3(5.7, 1.9, 8.3), 2) + pBig * 0.5;
    pK *= 1.0 - uTxQ.w * uTxP.w * (1.0 - smoothstep(uTxQ.z - 0.07, uTxQ.z + 0.07, pDk));      // 경계를 넓게 번지게(좁으면 색종이를 붙인 것처럼 보임: 2026-12-02 에 겪은 것)
    if (vIslUp < uIslP[0]) {      // 바위 면에서만: ① 판마다 기본 밝기가 다름 ② 모서리는 밝고(그라데이션) 판 가운데는 살짝 어두움
      pK *= 1.0 + vIslRim.w * uTxP.x;
      pK *= 1.0 + mix(uTxP.y, -uTxP.z, smoothstep(0.0, 1.0, min(vIslRim.x, min(vIslRim.y, vIslRim.z))));
    }
    txCr = clamp(txCr * pK, 0.0, 1.0);
  }
  if (uTxStrataOn > 0.5 && txR > 0.0) {
    // 지층 줄(2026-12-13, 사용자: 파스텔 구름 섬 무늬 따와봐도 좋을 듯 → 바위 옆면의 지층 줄부터). 그 영상에서 잰 것(그림은 쓰지 않고 그리는 법만):
    //  줄은 둘레보다 어둡고 가늚 · 줄 사이 띠마다 밝기 ± · 물결치며 이어지다 군데군데 끊김 · 위를 향한 면에는 없음
    // 2판: 줄이 빠지는 몫이 높이 따라 천천히 바뀜(두꺼운 띠·얇은 띠), 경계 우글우글, 튀어나온 곳은 아래로·들어간 곳은 위로 휘는 줄
    // 3판: 진하기 1.5배, 가운데만 진하고 양옆으로 서서히 옅어지는 굵은 줄, 줄마다 자리가 줄을 따라 바뀜(islStZ → 한 띠 안에서도 두께 차이)
    // 4판(같은 날 사용자: 휘는 줄 5줄 중 하나 훨씬 더 크게, 얇은 띠 수를 줄이고, 영상처럼 깔끔하면서 선은 불규칙하게,
    //   곡선이 이웃과 닿아도 되지만 넘어가지 않게, 닿으면 어느 정도 닿은 채 이어지다 떨어지게):
    //  · 줄 자리 간격을 넓히고(빠지는 몫은 줄임) 흔들기를 키움 → 얇은 띠가 드물고 띠 두께는 고르게 다름
    //  · 줄을 따라 바뀌는 자리를 키움(선이 더 불규칙)
    //  · 다섯 줄에 하나는 줄마다 따로 훨씬 크게 휨: 이웃 줄(휘기 전 자리)까지만 가고 거기서 멈춤 → 닿은 채 이어지다 떨어짐, 넘어가지 않음
    //    (이웃 줄이 같은 쪽으로 더 휘더라도 휘기 전 자리까지만 가므로 줄끼리 엇갈리지 않음)
    //  · 닿은 두 줄은 한 줄로 그리고, 띠 밝기는 '그 자리 아래에 있는 가장 위 줄'로 정함(닿은 곳에서 띠 색이 틀리지 않게)
    //  자리마다 계산(되풀이 없음), 멀어서 줄이 한 점보다 가늘면 그만큼 옅게(반짝임 막기)
    float sS = uTxSt.x;
    float sZ = islPos.z + (islFbm(vec3(islPos.xy * 0.55, 1.7), 2) - 0.5) * uTxSt2.x + (islFbm(vec3(islPos.xy * 2.1, 4.3), 1) - 0.5) * uTxSt2.y
             + (islFbm(vec3(islPos.xy * 0.12, 7.0), 1) - 0.5) * uTxSt2.z + vIslRelief * uTxSt3.z
             + (islFbm(vec3(islPos.xy * uTxSt4.y, islPos.z * 3.0 + 2.2), 1) - 0.5) * 2.0 * uTxSt4.x;
    float sU = sZ / sS, sK0 = floor(sU), sBd = 1e3;
    // 1) 보이는 줄을 기본 자리(줄마다 흔들기만)로 모으고, 가장 가까운 줄을 찾음
    float sVk[15];
    for (int i = 0; i < 15; i++) sVk[i] = 0.0;
    int sN = 0, sNi = 0;
    for (int j = -7; j <= 7; j++) {
      float k = sK0 + float(j);
      if (islH1(k + 17.3) < islStSkip(k)) continue;
      float dd = abs(sU - (k + (islH1(k) - 0.5) * uTxSt3.x));
      if (dd < sBd) { sBd = dd; sNi = sN; }
      sVk[sN] = k; sN++;
    }
    // 2) 그 둘레 보이는 줄 일곱(아래 셋·가까운 줄·위 셋)의 진짜 자리(줄을 따라 바뀌는 흐름 포함, 더 휘기 전)
    float sL[7], sZu[7], sZf[7];
    for (int i = 0; i < 7; i++) {
      int ix = sNi - 3 + i;
      bool ok = ix >= 0 && ix < sN;
      float k = ok ? sVk[clamp(ix, 0, 14)] : sK0 + (ix < 0 ? -30.0 : 30.0) + float(ix);
      sL[i] = k; sZu[i] = ok ? islStZ(k, islPos.xy) : k;
    }
    // 3) 다섯 줄에 하나는 훨씬 더 휨(튀어나온 곳은 아래로·들어간 곳은 위로). 이웃 줄의 휘기 전 자리에 닿으면 거기 머묾(부드럽게 닿고 떨어짐)
    float sDb = -vIslRelief * uTxSt6.y / sS, sKs = uTxSt6.z;
    sZf[0] = sZu[0]; sZf[6] = sZu[6];
    for (int i = 1; i <= 5; i++) {
      float z = sZu[i];
      if (islH1(sL[i] + 71.3) < uTxSt3.y) {
        float room = max(sDb < 0.0 ? z - sZu[i - 1] : sZu[i + 1] - z, 0.0), am = abs(sDb);
        float h = max(sKs - abs(am - room), 0.0) / sKs;
        z += sign(sDb) * max(min(am, room) - h * h * sKs * 0.25, 0.0);
      }
      sZf[i] = z;
    }
    // 4) 가장 가까운 줄 자리, 그 위 띠·아래 띠(닿은 줄은 같은 자리 → 그 가운데 가장 위 줄이 위 띠)
    float zN = sZf[1], sD = abs(sU - sZf[1]);
    for (int i = 2; i <= 5; i++) { float d = abs(sU - sZf[i]); if (d < sD) { sD = d; zN = sZf[i]; } }
    float kA = sL[0] - 1.0, kB = sL[0] - 1.0;
    for (int i = 0; i <= 6; i++) { if (sZf[i] <= zN + 1e-3) kA = sL[i]; if (sZf[i] < zN - 1e-3) kB = sL[i]; }
    // 5) 줄 그리기: 가까이 있는 줄마다(닿은 줄은 겹쳐 하나로 보임). 가운데만 진하고 양옆으로 서서히 옅어짐
    float sFw = max(fwidth(sZ), 1e-5), sH = uTxSt.z * 0.5, sF = max(2.0 * uTxSt5.z * sH, sFw), sC = max(sH - 0.5 * sF, 0.0), sLine = 0.0;
    for (int i = 1; i <= 5; i++) {
      float d = abs(sU - sZf[i]) * sS;
      if (d < sC + sF) {
        float l = (1.0 - smoothstep(sC, sC + sF, d)) * (0.6 + 0.8 * islH1(sL[i] + 5.1))       // 줄마다 진하기 다름
                * smoothstep(0.30, 0.42, islFbm(vec3(islPos.xy * 0.9 + vec2(sL[i] * 3.1, sL[i] * 1.7), 2.9), 2));   // 군데군데 끊김
        sLine = max(sLine, l);
      }
    }
    sLine *= min(1.0, uTxSt.z / sFw);
    float sBw = max(fwidth(sU), sH / sS);
    float sB = mix(islH1(kB + 41.0), islH1(kA + 41.0), smoothstep(-sBw, sBw, sU - zN)) - 0.5;            // 줄 아래·위 띠의 밝기(줄 폭에 걸쳐 서서히 바뀜)
    float sK = 1.0 + sB * 2.0 * uTxSt.w - uTxSt.y * sLine;
    txCr = clamp(txCr * mix(1.0, sK, 1.0 - smoothstep(0.45, 0.75, txN.y)), 0.0, 1.0);                       // 위를 향한 면에서는 사라짐
  }
  vec3 txC = vec3(0.0), txW3 = vec3(0.0);
  if (txR > 0.0) { txC += txR * txCr * mix(vec3(1.0), islTri(uTxC[0], vIslWp, txB, uTxS.x) * (255.0 / 128.0), uTxK.x); txW3 += txR * islTriN(uTxN[0], vIslWp, txB, txN, uTxS.x, uTxK.y); }
  if (txR < 1.0) {
    vec3 c, w;
    if (txKg > 1.5 && txKg < 3.5 || gIslMoss > 0.5) { c = islTri(uTxC[1], vIslWp, txB, uTxS.y); w = islTriN(uTxN[1], vIslWp, txB, txN, uTxS.y, uTxK.y); }
    else if (txKg > 4.5 && txKg < 6.5) { c = islTri(uTxC[3], vIslWp, txB, uTxS.w); w = islTriN(uTxN[3], vIslWp, txB, txN, uTxS.w, uTxK.y); }
    else { c = islTri(uTxC[2], vIslWp, txB, uTxS.z); w = islTriN(uTxN[2], vIslWp, txB, txN, uTxS.z, uTxK.y); }
    txC += (1.0 - txR) * txCg * mix(vec3(1.0), c * (255.0 / 128.0), uTxK.x); txW3 += (1.0 - txR) * w;
  }
  material.diffuseColor = clamp(txC, 0.0, 1.0);
  normal = normalize((viewMatrix * vec4(normalize(txW3), 0.0)).xyz);
  if (uTxMix > 0.5) { islUp = txR > 0.5 ? min(islUp, uIslP[0] - 0.01) : max(islUp, uIslP[0]); gIslKind = txR > 0.5 ? 7.0 : txKg; }
}
#endif
gIslRock = islUp < uIslP[0] ? 1.0 : 0.0; gIslGround = 1.0 - gIslRock;
gIslGrass = (gIslGround > 0.5 && gIslKind > 1.5 && gIslKind < 3.5 && uIslGrassOn > 0.5) ? 1.0 : 0.0;
#ifdef ISL_SMOOTH
gIslCrev = (rim > 1.5 && rim < 2.5) ? 1.0 : rim > 0.5 ? 0.0 : vIslData.y;      // 세로 틈 정도(점마다 미리 잰 값) · 윗면 덩어리 사이 틈 = 가장 깊게
#ifdef ISL_TEX
gIslCrev = 0.0;      // 원래 지형 + 텍스처(2026-12-13 사용자: 풀과 만나는 부분의 듬성듬성 이상한 그림자 없애기): 홈이 없는 지형이라 이 값이 벽 윗모서리 둘레(풀밭·바위 어깨)에 짙은 얼룩으로만 나왔음 → 쓰지 않음
#endif
if (islStone) gIslCrev = clamp((gIslCrev - uIslStoneCrev) / (1.0 - uIslStoneCrev), 0.0, 1.0);
#endif
// 풀결(세운 풀 그림)을 심을 자리 지도(island-turf.js 가 위에서 내려다보고 찍어 감): 빨강 = 풀 면(바위 테의 돌 윗면은 빼고, 돌 위로 넘어온 이끼 자리는 넣음), 초록 = 높이, 파랑 = 이끼 자리, 투명도 자리 = 풀 바탕 구역 번호((번호 + 0.5) / 4)
if (uIslDebug > 3.5) { gl_FragColor = vec4(gIslGrass > 0.5 && (gIslCap < 0.5 || gIslMoss > 0.5) ? 1.0 : 0.0, clamp(vIslWp.y / 16.0 + 0.25, 0.0, 1.0), gIslMoss > 0.5 ? 1.0 : 0.0, gIslGrass > 0.5 ? (islGrassZone(islPos, gIslWet) + 0.5) / 4.0 : 1.0); return; }
`)):r?(i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec4 aTurf;
attribute vec2 aTurfFoot;
varying vec3 vIslWp;
varying float vIslUp;
varying vec4 vIslData;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vIslWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
vIslUp = 1.0;
vIslData = aTurf;`).replace(`#include <worldpos_vertex>`,`#include <worldpos_vertex>
#ifdef USE_SHADOWMAP
#ifdef ISL_TUFT
worldPosition.xyz = vec3(aTurf.x, aTurf.z + 0.02, -aTurf.y);
#else
worldPosition.yz = aTurfFoot;
#endif
#endif`),e.defines&&`ISL_TUFT`in e.defines&&(i.vertexShader=i.vertexShader.replace(`varying vec4 vIslData;`,`varying vec4 vIslData;
varying float vTuftH;`).replace(`vIslData = aTurf;`,`vIslData = aTurf;
vTuftH = uv.y;`)),i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_fragment>`,`
ToonMaterial material;
float islTw = vIslData.w;
if (islTw > 1.5) { gIslMoss = 1.0; islTw -= 2.0; }             // 돌 위로 넘어온 이끼 자리에 선 조각(island-turf 가 2 를 더해 둠): 그 자리에 칠한 색(둘레 풀보다 짙은 초록)을 띰
islSurface(vIslData.xyz, 1.0, islTw * uIslFreshMax);          // 물 가까운 정도(gIslWet)를 얻으려고 부름
material.diffuseColor = islGrassCol(vIslData.xyz, gIslWet);
#ifdef TURF_TONE
material.diffuseColor *= diffuseColor.rgb * (255.0 / 128.0);   // 밝기 단계가 있는 풀 그림: 그림의 색 자리에 적힌 값(128 = 1배)을 바탕색에 곱함
#endif
#ifdef ISL_TUFT
material.diffuseColor = min(material.diffuseColor * mix(0.86, 1.0 + uSmP.w, vTuftH) + vec3(0.05, 0.045, 0.0) * vTuftH, vec3(1.0));   // 3D 풀포기: 밑동은 땅보다 조금 어둡게, 끝은 밝고 노랗게
#endif
gIslGround = 1.0; gIslGrass = 1.0;                              // 그늘 = 풀 바탕과 같은 규칙(색 × 그늘 빛)
`)):a?(i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
attribute float aRkTone;
attribute float aRkCav;
varying float vRkTone;
varying float vRkCav;
varying vec3 vRkWp;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vRkTone = aRkTone;
vRkCav = aRkCav;
vRkWp = (modelMatrix * vec4(transformed, 1.0)).xyz;`),i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_fragment>`,`
ToonMaterial material;
material.diffuseColor = mix(uIslC[8], uIslC[7], smoothstep(uRockProp.x, uRockProp.y, vRkTone));
// 맞닿는 곳 그늘: 이 자리 아래 땅까지의 높이가 낮을수록, 그리고 둘레의 지형이 이 자리보다 높으면(= 벽이 가까이 있음) 가까울수록 어둡게.
// 벽 쪽은 여덟 방향으로 세 거리씩 재서 방향마다 가장 가까이 막힌 정도를 평균 → 띠가 지지 않고 서서히, 오목한 구석은 더 어둡게
vec2 rkUv = (vRkWp.xz - uRkBox.xy) * uRkBox.zw;
float rkG = 1.0 - smoothstep(0.0, uRkAo.x, vRkWp.y - texture2D(uRkH, rkUv).r), rkW = 0.0;
for (int i = 0; i < 8; i++) {
  float an = float(i) * 0.7853982 + 0.3; vec2 d = vec2(cos(an), sin(an)) * uRkBox.zw; float m = 0.0;
  for (int k = 1; k <= 3; k++) {
    float fr = float(k) / 3.0;
    m = max(m, smoothstep(0.02, 0.16, texture2D(uRkH, rkUv + d * (uRkAo.y * fr)).r - vRkWp.y) * (1.0 - 0.75 * fr * fr));
  }
  rkW += m;
}
float rkA = max(rkG, min(rkW / 3.2, 1.0));
// 바위의 틈·금: 바탕색부터 어둡게(빛을 받아도 밝아지지 않게)
float rkC = smoothstep(0.22, 0.62, vRkCav) * uRkAo.z;
material.diffuseColor = mix(material.diffuseColor, uIslC[8] * vec3(0.46, 0.42, 0.50), rkC);
gIslRock = 1.0; gIslAo = rkA * uRockProp.z; gIslCrev = max(rkC, rkA * uRockProp.w);
`)):i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_fragment>`,`
ToonMaterial material;
material.diffuseColor = islToScreen(diffuseColor.rgb);
`)},e.customProgramCacheKey=()=>`island-look-14`+(t?`-terrain`:n?`-sea`:r?`-turf`:``)+(e.defines&&e.defines.TURF_TONE?`-tone`:``)+(o?`-smooth`:``)+(e.defines&&`ISL_TUFT`in e.defines?`-tuft`:``)+(e.userData.islRockProp?`-rockprop`:``)+(e.defines&&`ISL_TEX`in e.defines?`-tex`:``),e.userData.islandLook=!0,e}let f=()=>d(new p({color:`#ffffff`}),!0),g=()=>{let e=new p({color:`#ffffff`});return e.defines={ISL_TEX:``},d(e,!0)};function _(e,t){if(l.uTxC={value:e.c},l.uTxN={value:e.n},l.uTxS={value:new A(...t.map(e=>1/e))},l.uTxK=l.uTxK||{value:new D(1,1)},l.uTxB=l.uTxB||{value:new A(.12,.02,2.2,.012)},l.uTxJ=l.uTxJ||{value:new S(.03,.3,.035)},l.uTxMix=l.uTxMix||{value:1},l.uTxLine=l.uTxLine||{value:1},l.uTxLineDbg=l.uTxLineDbg||{value:0},!l.uTxSeg){let e=new i(new Float32Array(4096),1024,1,m,h);e.needsUpdate=!0,l.uTxSeg={value:e}}l.uTxAx=l.uTxAx||{value:new S(1,0,0)},l.uTxBx=l.uTxBx||{value:new S(0,1,0)},l.uTxVw=l.uTxVw||{value:new S(0,0,1)},l.uTxLineK=l.uTxLineK||{value:new S(.4,2.5,.05)},l.uTxP=l.uTxP||{value:new A(.04,.04,.02,.3)},l.uTxQ=l.uTxQ||{value:new A(5.5,1.7,.43,.12)},l.uTxPaint=l.uTxPaint||{value:1},l.uTxSt=l.uTxSt||{value:new A(.17,.0675,.0255,.0525)},l.uTxSt2=l.uTxSt2||{value:new A(.5,.06,1,.05)},l.uTxSt3=l.uTxSt3||{value:new A(.45,.2,.25,0)},l.uTxSt4=l.uTxSt4||{value:new A(.008,9,.17,.05)},l.uTxSt5=l.uTxSt5||{value:new A(.35,2.5,.75,0)},l.uTxSt6=l.uTxSt6||{value:new A(.25,3.5,.15,0)},l.uTxStrataOn=l.uTxStrataOn||{value:1}}function v(e){if(!e)return;let n=new i(e.data,e.width,e.height,m,h);n.minFilter=n.magFilter=t,n.generateMipmaps=!1,n.needsUpdate=!0,l.uTxSeg.value&&l.uTxSeg.value.dispose(),l.uTxSeg.value=n,l.uTxAx.value.set(...e.axes.slice(0,3)),l.uTxBx.value.set(...e.axes.slice(3,6)),l.uTxVw.value.set(...e.axes.slice(6,9)),l.uTxLineK.value.set(...e.hold)}let y=(e,t={})=>d(new p({color:e,...t}),!1),b=(e,t=!1)=>{let n=new p({color:`#ffffff`,map:e,alphaTest:.5,side:2});return t&&(n.defines={...n.defines||{},TURF_TONE:``}),d(n,!1,!1,!0)},ee=(e,t,n)=>{l.uRkH.value=e,l.uRkBox.value.set(...t),l.uRkAo.value.set(n.ground,n.wall,n.cav)},C=()=>{let e=new p({color:`#ffffff`});return e.userData.islRockProp=!0,d(e,!1)},w=()=>{let e=new p({color:`#ffffff`});return e.defines={ISL_TUFT:``},d(e,!1,!1,!0)},T=(e,t,n)=>(t.minFilter=t.magFilter=O,t.generateMipmaps=!1,t.colorSpace=``,u.uSeaMap.value=t,u.uSeaBox.value.set(n.x0,n.y0,1/(n.x1-n.x0),1/(n.y1-n.y0)),u.uSeaRange.value.set(n.min,n.max),d(new p({color:e}),!1,!0)),te=(e=`#B8E6F5`,t=`#F2FDFF`)=>ne(new s({defines:o?{ISL_SMOOTH:``}:{},uniforms:{uIslTime:u.uIslTime,uC:{value:new x(e)},uS:{value:new x(t)}},vertexShader:`
      varying vec3 vWp; varying float vUp;
      void main() { vWp = (modelMatrix * vec4(position, 1.0)).xyz; vUp = normalize(mat3(modelMatrix) * normal).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
      uniform float uIslTime; uniform vec3 uC, uS; varying vec3 vWp; varying float vUp;
      float h1(float x) { return fract(sin(x * 91.7) * 43758.5453); }
      void main() {
        vec3 c = uC;
        if (abs(vUp) < 0.6) {                                   // 떨어지는 물: 세로 줄마다 다른 박자로 흰 토막이 내려감
          float col = floor(vWp.x * 9.0 + vWp.z * 9.0);
          float t = fract(vWp.y * (0.55 + 0.3 * h1(col)) + uIslTime * (0.9 + 0.5 * h1(col + 7.0)) + h1(col + 3.0));
          #ifdef ISL_SMOOTH
          float f = fract(vWp.x * 9.0 + vWp.z * 9.0);           // 매끈한 방식: 흰 토막의 가장자리를 부드럽게
          c = mix(uC, uS, smoothstep(0.0, 0.05, t) * smoothstep(0.42, 0.34, t) * smoothstep(0.0, 0.22, f) * smoothstep(1.0, 0.78, f));
          #else
          if (t < 0.42) c = uS;
          #endif
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`}));function ne(e){return c.add(e),e.addEventListener(`dispose`,()=>c.delete(e)),e}return{uniforms:l,sea:u,get smooth(){return o},setSmooth:e=>{o=!!e;for(let e of c)e.defines={...e.defines||{}},o?e.defines.ISL_SMOOTH=``:delete e.defines.ISL_SMOOTH,e.needsUpdate=!0},terrainMaterial:f,texMaterial:g,setTerrainTex:_,setLineTex:v,plainMaterial:y,turfMaterial:b,tuftMaterial:w,rockMaterial:C,setRockHeight:ee,seaMaterial:T,fallMaterial:te,setRockTone:e=>{let t=R[e]||R.video;l.uIslC.value[7].copy(L(t.rock)),l.uIslC.value[8].copy(L(t.cliff)),l.uIslRWarm.value.copy(L(t.warm)),l.uIslRCool.value.copy(L(t.cool)),l.uIslRDeep.value.copy(L(t.deep)),l.uIslRInk.value.copy(L(t.ink)),l.uIslRK.value.set(...t.k),l.uIslRSat.value.set(...t.sat),l.uIslRCast.value.set(...t.cast||[1,1,1],+!!t.cast),t.pebble?l.uIslC.value[1].copy(L(t.pebble)):l.uIslC.value[1].set(a.pebble[0],a.pebble[1],a.pebble[2])},setRim:(e,t,n=null)=>{for(let t of[e,n])t&&(t.minFilter=t.magFilter=O,t.generateMipmaps=!1,t.colorSpace=``,t.wrapS=t.wrapT=E);return l.uRimMap.value=e,l.uRimMap2.value=n||e,l.uRimBox.value.set(t.x0,t.y0,1/(t.x1-t.x0),1/(t.y1-t.y0)),l.uRimP.value.set(t.range,t.z0,t.z1,t.ztol),!!n},setGrassTone:e=>{let t=Se[e];l.uIslGrassOn.value=+!!t,t?(t.zone.forEach((e,t)=>l.uIslGrass.value[t].copy(L(e))),l.uIslGCast.value.set(...t.cast,1)):l.uIslGCast.value.set(1,1,1,0)}}}var z={top:[[.25,`#f2cdae`,`#f2cdae`,`#fdeccf`],[.95,`#f9d8ae`,`#f6d2a6`,`#fffbea`],[1.45,`#b5da7e`,`#86d09c`,`#fffbd0`],[9,`#a6d98b`,`#7fcfa6`,`#fbfcd6`],[15.5,`#a9d8a0`,`#8ad0b0`,`#fdfdea`],[17.5,`#f3aec2`,`#f0b6d0`,`#fffcff`],[25,`#f6b6c8`,`#f3bcd2`,`#ffffff`]],rock:[[0,`#d8b3b6`,`#ad8ba8`],[3.5,`#c4a2bc`,`#9c80ac`],[10,`#b495c1`,`#886eac`],[18,`#ab8dc5`,`#7c63a8`],[25,`#b090ca`,`#7f66ae`]],line:`#6d5394`,under:`#8d79b8`,shade:`#7a63a8`,sky:{uSkyTL:`#f7ecad`,uSkyTR:`#fbf0b4`,uSkyHL:`#ffdccb`,uSkyHR:`#ffe4cd`,uSunGlow:`#241a08`,uSeaNear:`#86d3cf`,uSeaMid:`#a6e2d8`,uSeaFar:`#d9ead6`,uFoam:`#fffaf2`}},we=(e,t,n)=>new S(e,t,n),Te=e=>we(...[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255)),Ee=(e,t,n)=>`vec3 ${e}(float h){ vec3 c = ${B(t[0][n])}; ${t.slice(1).map((e,r)=>`c = mix(c, ${B(e[n])}, smoothstep(${t[r][0].toFixed(2)}, ${e[0].toFixed(2)}, h));`).join(` `)} return c; }`,B=e=>{let t=Te(e);return`vec3(${t.x.toFixed(4)}, ${t.y.toFixed(4)}, ${t.z.toFixed(4)})`},De=`varying vec3 vLp, vLn; varying vec4 vLc;
float lH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lN(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(lH(i), lH(i + vec2(1, 0)), f.x), mix(lH(i + vec2(0, 1)), lH(i + vec2(1, 1)), f.x), f.y); }
${Ee(`lIn`,z.top,1)}
${Ee(`lWet`,z.top,2)}
${Ee(`lRim`,z.top,3)}
${Ee(`lRk`,z.rock,1)}
${Ee(`lRd`,z.rock,2)}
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
  return mix(c, ${B(z.under)}, smoothstep(0.12, -0.55, up) * 0.55); }
vec3 lRock(){ vec3 p = vLp; float up = vLn.y; vec3 c = mix(lRd(p.y), lRk(p.y), smoothstep(-0.55, 0.5, up + (lN(vec2(p.x + p.z, p.y) * 0.7) - 0.5) * 0.5)); c = mix(c, c * 1.12 + 0.03, smoothstep(0.45, 0.9, up));
  // 지층 줄: 물결치는 높이를 0.24m 자리마다 나누고 몇 줄은 뺌. 줄은 가늘고 가운데만 진하며 군데군데 옅어짐, 줄 사이 띠는 밝기가 조금씩 다름
  float a = p.x * 0.55 + p.z * 0.42, z = (p.y + 0.30 * (lN(vec2(a, p.z * 0.35)) - 0.5) * 2.0 + 0.10 * sin(a * 2.7 + p.z) + 0.05 * (lN(vec2(p.x - p.z, p.y) * 3.1) - 0.5)) / 0.24;
  float k = floor(z), side = 1.0 - smoothstep(0.55, 0.85, abs(up)), fw = max(fwidth(z), 1e-4), ln = 0.0, band = 0.0;
  for (int j = 0; j <= 1; j++) { float q = k + float(j); if (lH(vec2(q, 3.0)) < 0.42) continue; float y = q + (lN(vec2(a * 0.8 + q * 5.1, q)) - 0.5) * 0.7, d = abs(z - y); ln = max(ln, (1.0 - smoothstep(0.07, 0.07 + max(0.10, fw), d)) * (0.45 + 0.55 * lH(vec2(q, 8.0))) * smoothstep(0.22, 0.45, lN(vec2(a * 1.3 + q * 3.3, q * 1.7)))); }
  band = lN(vec2(z * 0.34, 2.0)) - 0.5; c *= 1.0 + band * 0.13 * side; return mix(c, ${B(z.line)}, ln * side * 0.42 * min(1.0, 0.25 / fw)); }
`;function Oe(e,t){let n=e.plainMaterial(`#ffffff`,{vertexColors:!0}),r=n.onBeforeCompile;return n.onBeforeCompile=(e,n)=>{r(e,n),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vLp, vLn; varying vec4 vLc;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vLp = (modelMatrix * vec4(position, 1.0)).xyz; vLn = normalize(mat3(modelMatrix) * normal); vLc = color;`),e.fragmentShader=e.fragmentShader.replace(`void main() {`,De+`void main() {`).replace(`#include <color_fragment>`,``).replace(`material.diffuseColor = islToScreen(diffuseColor.rgb);`,`{ vLnFix; } material.diffuseColor = ${t?`lRock()`:`lTop()`}; { float a = clamp(vLc.r * 1.12, 0.0, 1.0); material.diffuseColor = mix(material.diffuseColor * ${B(z.shade)} * 1.25, material.diffuseColor, a); }`).replace(`{ vLnFix; } `,``)},n.customProgramCacheKey=()=>`board-land-`+(t?`rock`:`top`),n}function ke(e){let t=t=>new s({uniforms:{uT:e.uT},vertexColors:!0,side:2,vertexShader:`varying vec3 vP, vN; varying vec4 vC; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); vC = color; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,fragmentShader:`varying vec3 vP, vN; varying vec4 vC; uniform float uT;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main(){ vec3 deep = ${B(`#74c9d8`)}, mid = ${B(`#a9e6e6`)}, foam = ${B(`#fffdff`)}, c; ${t} gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
      #include <colorspace_fragment>
    }`});return{W:t(`float w = n(vP.xz * 2.4 + vec2(uT * 0.22, uT * 0.45)), q = n(vP.xz * 5.2 - vec2(uT * 0.2, -uT * 0.6)); c = mix(deep, mid, 0.35 + 0.6 * w); c = mix(c, foam, smoothstep(0.62, 0.70, w * 0.5 + q * 0.5) * 0.85); c = mix(c, foam, smoothstep(0.92, 0.55, vN.y) * 0.85);`),F:t(`float y = vC.r, a = vP.x * 1.0, s = a + 0.04 * sin(vP.y * 2.1 + uT), w1 = n(vec2(s * 5.0, vP.y * 0.45 + uT * 1.35)), w2 = n(vec2(s * 12.0 + 3.0, vP.y * 0.8 + uT * 2.1)), w = w1 * 0.66 + w2 * 0.34;
      c = mix(deep, mid, smoothstep(0.20, 0.50, w)); c = mix(c, foam, smoothstep(0.52, 0.66, w + 0.10 * y)); c = mix(c, foam, smoothstep(0.80, 0.97, vC.g + (w - 0.5) * 0.25) * 0.9); c = mix(c, foam, smoothstep(0.80, 1.0, y + (w2 - 0.5) * 0.2));`)}}var Ae=null,je=()=>Ae||=Me().catch(e=>{throw Ae=null,e});async function Me(){let e=await(await fetch(`./island/island-slice.json`)).json(),t=Ce(e,{smooth:!0}),n=t.uniforms;n.uSmSun.value.set(.86,.8,.52),n.uSmSky.value.set(.52,.46,.76),n.uSmGnd.value.set(.54,.4,.58),n.uSmP.value.set(.2,.55,.35,.3);let[r,i,a,{foams:o}]=await Promise.all([F(window.LAND_GLB||`./board/land.glb`),new re().loadAsync(`./island/`+e.shore.file),me(),fetch(`./board/land-props.json`).then(e=>e.json())]),s=new g,c=new g,u=new g,d=new g,f=new g,p=Oe(t,!0),m=Oe(t,!1);f.add(c,u),s.add(f);let h=I();for(let e in z.sky)h[e].value.set(z.sky[e]);let _=ke(h);s.add(d),r.scene.updateMatrixWorld(!0);let v=t.plainMaterial(`#5d4478`);r.scene.traverse(e=>{if(!e.isMesh)return;let t=e.name||e.parent.name;if(t.startsWith(`Face`)){let t=new C(e.geometry.clone(),v);t.applyMatrix4(e.matrixWorld),t.receiveShadow=!0,s.add(t);return}let n=t.startsWith(`Rock`),r=/^(Water|Fall)/.test(t),i=new C(e.geometry.clone(),r?_[t[0]]:n?p:m);i.applyMatrix4(e.matrixWorld),i.castShadow=i.receiveShadow=!r,(r?d:n?c:u).add(i)}),h.uOrtho.value=0,h.uHorizon.value=.5,h.uSunUV.value.set(.86,.9),h.uGlitter.value.set(.8,.14),i.colorSpace=``,h.uShore.value=i,h.uShoreBox.value.set(e.shore.x0,e.shore.y0,e.shore.x1,e.shore.y1),h.uShoreMax.value=3.5;let y=fe(h,e.shore.seaZ);y.scale.set(3,1,3),s.add(y);let b=(e=>()=>(e=e*16807%2147483647)/2147483647)(41),x=Array.from({length:46},(e,t)=>{let n=t/46*4.4-2.2+(b()-.5)*.12,r=78+70*b(),i=7+r*.085*(.7+.8*b());return{kind:t%4,x:Math.sin(n)*r,z:-Math.cos(n)*r-6,y:i*(.1+.16*b())-1,r:i,yaw:b()*6}}),S=he(a,x,{pal:`far`,halo:0});x.forEach((e,t)=>S.set(t,e.x,e.y,e.z,e.r,e.yaw)),S.flush(),S.group.traverse(e=>{e.castShadow=!1}),s.add(S.group);let w=o.flatMap(([e,t,n,r],i)=>Array.from({length:7},(a,o)=>({kind:(o+i)%4,x:e+(o/6-.5)*2.1*r,y:n+.05,z:-t+.1+o%2*.16,r:.17+.1*b(),k:b()*6.28}))),T=new ee(1,14,10),E=he([0,1,2,3].map(()=>T),w,{pal:`foam`,halo:0});E.group.traverse(e=>{e.castShadow=!1}),s.add(E.group),T.setAttribute(`color`,new l(Array.from({length:T.attributes.position.count},()=>[1,0,0]).flat(),3));let D=e=>{h.uT.value=e,w.forEach((t,n)=>{let r=Math.sin(e*3.1+t.k);E.set(n,t.x+.02*Math.sin(e*2.3+t.k*2),t.y+.03*r,t.z,t.r*(1+.16*r),t.k)}),E.flush()};D(0),s.updateMatrixWorld(!0);for(let e of[...c.children,...u.children])e.geometry.computeBoundingSphere();return{look:t,meta:e,U:h,update:D,water:d,group:s,terrain:f,rock:c,top:u,sea:y,high:Ne([...c.children,...u.children])}}function Ne(e){let t=.25,n=new Float32Array(74368).fill(-3),r=we(),i=we(),a=we();for(let o of e){let e=o.geometry.attributes.position,s=o.geometry.index,c=s?s.count:e.count,l=(t,n)=>t.fromBufferAttribute(e,s?s.getX(n):n).applyMatrix4(o.matrixWorld);for(let e=0;e<c;e+=3){l(r,e),l(i,e+1),l(a,e+2);let o=(i.z-a.z)*(r.x-a.x)+(a.x-i.x)*(r.z-a.z);if(!(Math.abs(o)<1e-10))for(let e=Math.max(0,Math.ceil((Math.min(r.z,i.z,a.z)- -27)/t));e<=Math.min(223,(Math.max(r.z,i.z,a.z)- -27)/t);e++)for(let s=Math.max(0,Math.ceil((Math.min(r.x,i.x,a.x)- -41)/t));s<=Math.min(331,(Math.max(r.x,i.x,a.x)- -41)/t);s++){let c=-41+s*t,l=-27+e*t,u=((i.z-a.z)*(c-a.x)+(a.x-i.x)*(l-a.z))/o,d=((a.z-r.z)*(c-a.x)+(r.x-a.x)*(l-a.z))/o;if(u>=-1e-6&&d>=-1e-6&&u+d<=1+1e-6){let t=u*r.y+d*i.y+(1-u-d)*a.y;t>n[e*332+s]&&(n[e*332+s]=t)}}}}return(e,r)=>{let i=Math.round((e- -41)/t),a=Math.round((r- -27)/t);return i<0||a<0||i>=332||a>=224?-3:n[a*332+i]}}var Pe=e=>pe(e);function Fe(e,t){let n=new D,r={type:_,depthBuffer:!1},i=new j(1,1,{type:_,samples:4});i.depthTexture=new ne(1,1);let a=new j(1,1,r),o=new j(1,1,r),c=new C(new N(2,2)),l=new v,u=new T;c.frustumCulled=!1,l.add(c);let d=(e,t)=>new s({uniforms:e,vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`varying vec2 vUv;`+t,depthTest:!1,depthWrite:!1}),f=d({t:{value:i.texture},px:{value:n.clone()}},`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec3 q = min(texture2D(t, vUv + px * (vec2(i & 1, i >> 1) * 2.0 - 1.0)).rgb, vec3(1.0)); float l = dot(q, vec3(0.3, 0.55, 0.15)); c += q * smoothstep(0.52, 0.95, l); } gl_FragColor = vec4(c * 0.25, 1.0); }`),p=d({t:{value:null},d:{value:n.clone()}},`uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }`),m=d({t:{value:i.texture},z:{value:i.depthTexture},g:{value:a.texture},nf:{value:n.clone()},uD:{value:7},uGlow:{value:.26},uL:t.uSkyHL,uR:t.uSkyHR},`uniform sampler2D t, z, g; uniform vec2 nf; uniform float uD, uGlow; uniform vec3 uL, uR;
    void main(){ vec3 c = texture2D(t, vUv).rgb; float d = texture2D(z, vUv).r; if (d < 1.0) { float w = nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); float k = (1.0 - exp(-max(0.0, w - uD * 1.2 - 1.0) / (17.0 + uD * 1.7))) * 0.52; k = max(k, smoothstep(130.0, 420.0, w)); vec3 sky = mix(uL, uR, vUv.x); c = mix(c, mix(sky, vec3(1.0, 0.97, 0.93), 0.45 * (1.0 - smoothstep(130.0, 420.0, w))), k); }
      vec3 b = texture2D(g, vUv).rgb; c = c + b * uGlow * (1.0 - 0.6 * c); gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`),h=(t,n)=>{c.material=t,e.setRenderTarget(n),e.render(l,u)};return{glow:m.uniforms.uGlow,render(t,r,s){if(e.getDrawingBufferSize(n),i.width!==n.x||i.height!==n.y){i.setSize(n.x,n.y);let e=Math.max(2,n.x>>2),t=Math.max(2,n.y>>2);a.setSize(e,t),o.setSize(e,t),f.uniforms.px.value.set(1/n.x,1/n.y)}e.setRenderTarget(i),e.render(t,r),h(f,a);for(let e of[1,2.2,4])p.uniforms.t.value=a.texture,p.uniforms.d.value.set(e/a.width,0),h(p,o),p.uniforms.t.value=o.texture,p.uniforms.d.value.set(0,e/a.height),h(p,a);m.uniforms.nf.value.set(r.near,r.far),m.uniforms.uD.value=s,h(m,null)},dispose(){for(let e of[i.depthTexture,i,a,o,f,p,m,c.geometry])e.dispose()}}}var V=(e,t,n)=>new S(e,n,-t),H=[`#8A7558`,`#7E6C55`,`#93805F`,`#857A68`,`#76664F`],Ie=`#5E4C3A`,Le=`#54412F`,Re=`#B49A72`,ze=[`#C2A77A`,`#AE9367`],Be=`#3B3632`,Ve={crown:`#C9A23E`,box:`#C9733F`,gear:`#5784A8`,luck:`#7FA06A`,risk:`#B45A4A`};function U(e){let t=e>>>0||1;return()=>(t=t*1664525+1013904223>>>0)/4294967296}function W(e,t,{end:n=null,side:r=null}={}){e=e.index?e.toNonIndexed():e,e.computeVertexNormals();let i=e.attributes.normal,a=new Float32Array(i.count*3),o=new x(t),s=n&&new x(n),c=r&&new x(r),l=new x;for(let e=0;e<i.count;e+=3){let t=Math.abs(i.getX(e)),n=Math.abs(i.getZ(e));l.copy(c?n<.5?c:o:s&&t>.7?s:o);for(let t=0;t<3;t++)l.toArray(a,(e+t)*3)}return e.setAttribute(`color`,new w(a,3)),e}function G(e,t,n,r,{color:i,seg:a=4,warp:o=.012,chip:s=.35}={}){let c=new oe(e,t,n,a,1,1),l=c.attributes.position,u=(r()-.5)*2*o,d=(r()-.5)*.02,f=Math.min(e,n)*.025,p=new Map;for(let i=0;i<l.count;i++){let a=l.getX(i),o=l.getY(i),c=l.getZ(i),m=a/e,h=`${Math.round(a*1e4)},${Math.round(o*1e4)},${Math.round(c*1e4)}`;if(!p.has(h)){let i=()=>(r()-.5)*2,o=i()*f,l=i()*t*.12,u=i()*f;Math.abs(m)>.49&&r()<s&&(u-=Math.sign(c)*n*.12*r(),o-=Math.sign(a)*e*.03*r()),p.set(h,[o,l,u])}let[g,_,v]=p.get(h);o+=_+u*(1-4*m*m)+d*m*Math.sign(c),l.setXYZ(i,a+g,o,c+v)}return W(c,i||H[Math.floor(r()*H.length)],{end:Ie})}function K(e,t,r,i,{side:a=Le,top:o=Re,jit:s=.08}={}){let c=new n(e,e,t,r,1).toNonIndexed(),l=c.attributes.position,u=[];for(let e=0;e<r;e++)u.push(1+(i()-.5)*s);for(let e=0;e<l.count;e++){let t=l.getX(e),n=l.getZ(e),i=(Math.round(Math.atan2(n,t)/(2*Math.PI/r))%r+r)%r;Math.hypot(t,n)>1e-6&&l.setXYZ(e,t*u[i],l.getY(e),n*u[i])}c.computeVertexNormals();let d=c.attributes.normal,f=new Float32Array(l.count*3),p=new x(a),m=new x(o);for(let e=0;e<l.count;e+=3){let t=Math.abs(d.getY(e))>.7?m:p;for(let n=0;n<3;n++)t.toArray(f,(e+n)*3)}return c.setAttribute(`color`,new w(f,3)),c}function He(e,t,r,i,a=5){let o=new S().subVectors(t,e),s=o.length(),c=W(new n(r,r,s,a,1),i),l=new y().setFromUnitVectors(new S(0,1,0),o.clone().normalize());return c.applyMatrix4(new M().compose(e.clone().addScaledVector(o,.5),l,new S(1,1,1))),c}var q=(e,t,n,r,i=0,a=0,o=0)=>e.applyMatrix4(new M().compose(new S(t,n,r),new y().setFromEuler(new d(a,i,o)),new S(1,1,1)));function Ue(e,t,n,r,i){return e.applyMatrix4(new M().makeBasis(n,r,i).setPosition(t))}var J=(e,t,n)=>new S(e,t,n),We=(e,t,n)=>q(W(new oe(.018,.018,.012),Be),e,t,n);function Ge(e,t,n,r){return[Ue(G(t,.035,e,n,{color:r||void 0,seg:2,warp:.004}),J(0,-t/2+.02,.018),J(0,1,0),J(0,0,1),J(1,0,0)),We(-e*.33,-t+.07,.04),We(e*.33,-t+.07,.04),We(-e*.33,-.05,.04),We(e*.33,-.05,.04)]}function Ke(e,t,n,r){let i=J(e,-.045-n,.045),a=J(e,-.045,.035+t).clone().sub(i),o=a.length(),s=a.clone().normalize(),c=J(1,0,0),l=c.clone().cross(s).normalize();return Ue(G(o,.03,.045,r,{seg:2,warp:.003,chip:0}),i.clone().addScaledVector(a,.5),s,l,c)}var qe={wide(e,t){let n=[...Ge(.56,.3,e,t)];for(let t of[.12,.285])n.push(q(G(.58,.045,.16,e),(e()-.5)*.02,-.0225,t));return n.push(Ke(-.19,.24,.22,e),Ke(.19,.24,.22,e)),n},small(e,t){let n=[...Ge(.36,.26,e,t)];for(let t of[.1,.225])n.push(q(G(.38,.04,.12,e),(e()-.5)*.015,-.02,t));return n.push(Ke(0,.18,.18,e)),n},peg(e,t){let n=[...Ge(.18,.2,e,t)],r=K(.07,.32,9,e,{side:`#7A654D`,top:Re});return n.push(Ue(r,J(0,-.07,.195),J(1,0,0),J(0,0,1),J(0,-1,0))),n},log(e,t){let n=[...Ge(.16,.24,e,t)];return n.push(q(K(.14,.07,9,e),0,-.035,.185)),n.push(Ke(0,.14,.17,e)),n}};function Je(e,t,n,r){let i=new oe(e,.05,t,3,1,3),a=i.attributes.position;for(let n=0;n<a.count;n++)if(a.getY(n)>0){let r=a.getX(n)/e,i=a.getZ(n)/t;a.setY(n,a.getY(n)+.02*(1-4*r*r)*(1-4*i*i))}return W(i,r)}function Ye(e,t,n){let r=new S().subVectors(t,e),i=r.length(),a=Math.max(4,Math.round(i/.12)),o=new S(-r.z,0,r.x).normalize(),s=.07*i+.04,c=t=>e.clone().addScaledVector(r,t).add(new S(0,-s*4*t*(1-t),0)),l=[],u=Math.atan2(-r.z,r.x);for(let e=0;e<a;e++){let t=(e+.5)/a,r=c(t),o=c(Math.min(1,t+.01)),s=G(.07,.022,.28,n,{seg:1,chip:.1});q(s,0,0,0,0,0,Math.atan2(o.y-r.y,.01*i)),l.push(q(s,r.x,r.y-.011,r.z,u))}let d=.15;for(let e of[-1,1])for(let t of[0]){let n=null;for(let r=0;r<=10;r++){let i=r/10,a=c(i).addScaledVector(o,e*d).add(new S(0,t-.02+(t?.12*i*(1-i):0),0));n&&l.push(He(n,a,.009,ze[1],4)),n=a}if(t)for(let t=1;t<6;t++){let n=t/6,r=c(n).addScaledVector(o,e*d);l.push(He(r.clone().add(new S(0,-.02,0)),r.clone().add(new S(0,.18000000000000002+.12*n*(1-n),0)),.006,ze[0],3))}}return l}var Xe={1(e,t){let n=[];for(let r of[-.09,.09])n.push(q(G(.56,.045,.16,e,{color:t||void 0}),0,.03,r));return n},2(e,t){let n=[q(G(.38,.04,.3,e,{color:t||void 0}),0,.2,0)];for(let t of[-1,1])n.push(q(G(.05,.18,.05,e,{seg:1,chip:0}),t*.14,.09,0));return n},3(e,t){return[q(K(.13,.42,9,e,{side:`#7A654D`,top:t||Re}),0,.21,0)]}};function Ze(e){let t=[];for(let n=0;n<5;n++)t.push(q(G(1.2,.04,.14,e,{seg:4}),(e()-.5)*.04,.1,-.3+n*.15));for(let n of[-.5,.5])for(let r of[-.3,.3])t.push(q(G(.06,.1,.06,e,{seg:1,chip:0}),n,.04,r));return t.push(q(Je(.3,.3,e,`#6F7F94`),.3,.15,.05)),t}function Qe(e,t,n){let r=[],i=new S().subVectors(t,e),a=new S(-i.z,0,i.x).normalize(),o=e.clone();for(let t=1;t<=12;t++){let s=t/12,c=e.clone().addScaledVector(i,s).addScaledVector(a,Math.sin(s*Math.PI*3)*.06).add(new S(0,-.15*Math.sin(s*Math.PI),0));r.push(He(o,c,.022,`#4F7D35`,5)),t%2&&r.push(q(W(new ee(.06,5,3).scale(1.4,.35,.9),`#6A9B45`),c.x,c.y,c.z,n()*6)),o=c}return r}function $e(e,t,n,{seed:r=11,glassMat:i=null,paths:a=0,step:o=null,shelf:s=null,rock:c=t,altar:l=null}={}){let u=U(r),d=new f,p=new g,m={},h={};p.name=`Board`,p.userData.spots=h;let _=(t,n,r,i)=>{let a=de(t.map(e=>e.index?e.toNonIndexed():e),!1);a.applyMatrix4(new M().compose(n,new y().setFromAxisAngle(new S(0,1,0),r),new S(1,1,1)));let o=new C(a,e);return o.castShadow=o.receiveShadow=!0,o.userData.noLine=!0,o.name=i,p.add(o),o},v=(e,n)=>{d.set(V(e,n,60),new S(0,-1,0)),d.far=80;let r=d.intersectObjects(t,!0)[0];return r?r.point.y:null},b=(e,t,n)=>{let r=null;for(let i=0;i<8;i++){let a=Math.PI/2+i*Math.PI/4,o=V(Math.cos(a),Math.sin(a),0).normalize();d.set(V(e,t,n-.15).addScaledVector(o,-1.2),o),d.far=2.6;let s=d.intersectObjects(c,!0)[0];if(!s)continue;let l=s.face.normal.clone().transformDirection(s.object.matrixWorld);if(l.y=0,l.lengthSq()<.05)continue;l.normalize(),l.dot(o)>0&&l.negate();let u=s.distance-1.2;(!r||Math.abs(u)<Math.abs(r.dd))&&(r={p:new S(s.point.x,n,s.point.z),n:l,dd:u})}return r},ee={crown:Ve.crown,box:Ve.box,hive:Ve.gear,lever:Ve.gear,bell:Ve.gear};for(let e of n.nodes){let[t,n,r]=e.pos,i=ee[e.special]||null;if(e.kind===`step`){let a=e.at===`wall`?b(t,n,r):null;if(o)m[e.id]=o(e,a,v(t,n)??r);else if(a){let t=Math.atan2(a.n.x,a.n.z),n=a.p.clone().addScaledVector(a.n,-.01);_(qe[{1:`wide`,2:`small`,3:`peg`}[e.cost]||`small`](u,i),n,t,`칸 ${e.id} · 체력 ${e.cost}`),m[e.id]=n.clone().addScaledVector(a.n,e.cost===1?.21:.17)}else{let a=V(t,n,(v(t,n)??r)-.01);_(Xe[e.cost]?Xe[e.cost](u,i):Xe[2](u,i),a,u()*.6-.3,`칸 ${e.id} · 체력 ${e.cost} · 건너기`),m[e.id]=a.clone().add(new S(0,{1:.06,2:.22,3:.43}[e.cost]||.2,0))}}else if(e.kind===`shelf`){let i=v(t,n),a=i!==null&&i>r-.4?null:b(t,n,r),o=a?a.p.clone().addScaledVector(a.n,.45).add(new S(0,-.12,0)):V(t,n,(i??r)-.02),c=a?Math.atan2(a.n.x,a.n.z):0;s?s(o,c):_(Ze(u),o,c,`쉼터 선반 ${e.id}`),m[e.id]=o.clone().add(new S(0,.13,0)),h[e.id]={pos:o,yaw:c}}else if(e.kind===`front`||e.kind===`top`){let i=v(t,n)??r;if(e.kind===`top`&&l){let r=V(t,n,i);m[e.id]=r.clone().add(new S(0,l(r),0));continue}e.kind===`top`&&_([q(K(.45,.5,12,u,{side:`#8E8A80`,top:`#C9A23E`}),0,.25,0)],V(t,n,i),0,`제단`),m[e.id]=V(t,n,i+(e.kind===`top`?.52:.02))}else if(e.kind===`start`){let i=v(t,n)??r;m[e.id]=V(t,n,i+.1)}}for(let[e,t]of n.vines)m[e]&&m[t]&&_(Qe(m[e],m[t],u),new S,0,`덩굴`);if(a){let e=Object.fromEntries(n.nodes.map(e=>[e.id,e.side])),t={L:[],R:[]};for(let[r,i]of n.links||[]){if(!m[r]||!m[i])continue;let n=e[i]||e[r]||`L`,o=m[r].clone().add(new S(0,.08,0)),s=m[i].clone().add(new S(0,.08,0));t[n].push(He(o,s,a,n===`L`?`#F76707`:`#1C7ED6`,4))}for(let e of[`L`,`R`])t[e].length&&(_(t[e],new S,0,`길 표시 ${e}`).castShadow=!1)}for(let e of n.bridges){let[t,n]=e.ins.map(e=>m[e]);t&&n&&_(Ye(t.clone(),n.clone(),u),new S,0,`돌다리(임시: 출렁다리 모양)`)}return p.userData.stands=m,p}var et=e=>Math.min(1,Math.max(0,e)),tt=(e,t,n)=>(n=et((n-e)/(t-e)),n*n*(3-2*n)),nt=.1,rt=.2,it=`#ffffff`,at={crown:[[`Crown`,0,0]],box:[[`Box`,0,0]],hive:[[`Hive`,0,0]],lever:[[`LeverBase`,0,0],[`LeverStick`,.03,.5]],bell:[[`BellFrame`,0,0],[`BellBody`,.068,0]]},ot=.165,st=-.1,ct=.85,lt={round:{Wide:{len:.37,stand:.2},Small:{len:.3,stand:.17},Peg:{len:.38,stand:.24}},paw:{Wide:{len:.45,stand:.24,th:.133},Small:{len:.34,stand:.18,th:.099}}},ut={round:{Wide:[`GWideBoard`,.15],Small:[`GSmallBoard`,.22],Peg:[`GStump`,.36]},paw:{Wide:[`GPawStump`,.35]}},dt=e=>e<0?0:e<.07?tt(0,.07,e):Math.exp(-5.5*(e-.07))*Math.cos(19*(e-.07)),ft=e=>e<=0?0:e<.16?-.16*tt(0,.16,e):e<.29?-.16+1.24*((e-.16)/.13)**2:1+.08*Math.exp(-14*(e-.29))*Math.cos(38*(e-.29)),pt=e=>e<=0?1:e<.24?1-1.1*tt(0,.24,e):-.1*Math.exp(-7*(e-.24))*Math.cos(20*(e-.24)),mt=null,ht=(e=window.FOOTHOLD_GLB||`./foothold/foothold.glb`)=>mt||=F(e).then(e=>{let t={};return e.scene.traverse(e=>{e.isMesh&&(t[e.name]=e.geometry)}),t}).catch(e=>{throw mt=null,e}),gt=e=>e<.5?1-tt(0,.5,e):-.05*Math.exp(-7*(e-.5))*Math.sin(17*(e-.5));function _t(e,t,{style:n=`round`,size:r=`Wide`,kind:i=`plain`,ground:a=!1}={}){let o=n===`paw`,s=lt[n][r],[c,l]=a?ut[n][r]||ut[n].Wide:[null,0],u=new g,d=new g,f=new g,p=o?a?.133:s.th:0,m=(n,r,i=`#ffffff`,a=0)=>{let o=new C(e[r],t(i));return o.castShadow=o.receiveShadow=!0,o.position.y=a,n.add(o),o};u.add(d),d.add(f);let h=null;if(a){let e=m(d,c,`#ffffff`,-l),t=(e.geometry=e.geometry.clone()).attributes.position,n=Float32Array.from({length:t.count},(e,n)=>t.getY(n));e.frustumCulled=!1;let r=0;h=e=>{if(e!==r){r=e;for(let r=0;r<n.length;r++)n[r]<.06&&t.setY(r,n[r]-e);t.needsUpdate=!0}},o&&m(f,`GPaw`)}else m(u,r+`Plate`,it),o?(m(d,r+`Brace`,`#ffffff`,-.045),m(f,r+`Paw`)):m(d,r+`Board`);let _=at[i]?new g:null,v=_?rt:nt,y=a?.02:.205;if(_){for(let[e,t,n]of at[i]){let r=m(_,e,`#ffffff`,t);r.rotation.z=-n,e===`LeverStick`&&(r.geometry=r.geometry.clone().translate(0,-.03,0))}u.add(_)}let b=o?.34:0,ee=o?.006:.016,x=a?0:.055,S=0,w=0,T=e=>w-(p*b+ee)*S-Math.sin(x*S)*e;function E({pull:e=0,press:t=0,take:n=-1}={}){S=t,w=a?Math.max(-.05,(ct-l)*e):0,h?.(w);let r=1-b*t;f.scale.set(1+.08*t*!!o,r,1+.06*t*!!o),f.position.y=-p*(1-r);let i=a?1:1-et(e)*(1-(v+.1)/s.len);if(d.scale.z=i,d.position.set(0,w-ee*t,a?0:s.len-e*(s.len-v)-i*s.len),d.rotation.x=x*t,_){let t=a?y:Math.max(.135,y-Math.max(0,e)*(s.len-v)),r=et(n/.9),i=.66*Math.sin(Math.min(1,r*1.9)*Math.PI/2);_.position.set(ot+-.265*tt(.12,.6,r),T(t)+i,t),_.rotation.y=r*11,_.scale.setScalar(1-tt(.72,1,r))}}return E(),{group:u,pose:E,size:r,ground:l,stand:a?.02:s.stand,grab:-.03,reach:a?.17:s.len+.01,edge:a?o?.17:r===`Peg`?.15:.17:v+.02,top:T,item:_,x:_?st:0}}var vt=e=>Math.min(1,Math.max(0,e)),yt=(e,t,n)=>(n=vt((n-e)/(t-e)),n*n*(3-2*n)),Y={every:2,wind:.17,turn:.46,turns:2.5},bt=.55;function xt(e,t,n){if(e<=0)return 0;if(e<Y.wind)return-.55*yt(0,1,e/Y.wind);let r=(e-Y.wind)/n;if(r<1)return-.55+(t+2*bt)*(r<.35?r*r/.35:1-(1-r)**2/.65);let i=e-Y.wind-n;return t+bt*Math.exp(-6.5*i)*Math.cos(15*i)}var St=`varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,Ct=`
varying vec3 vP; uniform vec3 uC, uW; uniform float uA, uDir, uM, uRows, uH, uFill, uThin;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  float g = fract((atan(-vP.z, vP.x) - uA) * -uDir / 6.2831853);               // 0 = 화살 끝, 뒤로 갈수록 1
  float r = (uFill > 0.5 ? length(vP.xz) / 0.74 : vP.y / uH * 0.5 + 0.5) * uRows, i = floor(r), y = abs(fract(r) - 0.5) * 2.0;
  float two = uFill > 0.5 ? fract(g * 2.0 + h1(i) * 0.25) : fract(g + h1(i + 3.0) * 0.8), len = mix(0.35, 0.98, h1(i + 9.0)) * uM;
  float line = step(y, uThin * (1.0 - two / max(len, 0.01)));
  if (uFill > 0.5) { if (uM < 0.12 || g > uM * 1.25) discard; gl_FragColor = vec4(mix(uC, uW, line * 0.85), 1.0); }
  else { if (line < 0.5 || uM < 0.05) discard; gl_FragColor = vec4(uW, 1.0); }
  #include <colorspace_fragment>
}`,wt=e=>new s({vertexShader:St,fragmentShader:Ct,side:2,uniforms:{uC:{value:new x(e.c||`#fff`)},uW:{value:new x(e.w||`#fffdf4`)},uA:{value:0},uDir:{value:e.dir},uM:{value:0},uRows:{value:e.rows},uH:{value:e.h||1},uFill:{value:+!!e.fill},uThin:{value:e.thin||.7}}}),Tt=new k([[.06,-.15],[.23,-.17],[.27,-.27],[.36,-.25],[.7,-.03],[.735,0],[.7,.03],[.36,.25],[.27,.27],[.23,.17],[.06,.15]].map(e=>new D(...e)),56),Et=null,Dt=(e=window.SIGN_GLB||`./sign/sign.glb`)=>Et||=F(e).then(e=>{let t={};for(let n of[`Base`,`Safe`,`Risk`])t[n]=e.scene.getObjectByName(n).geometry;return t}).catch(e=>{throw Et=null,e});function Ot(e,t,{phase:r=0}={}){let i=new g,a=new g,o=e=>{let n=new C(e,t);return n.castShadow=n.receiveShadow=!0,n};i.add(o(e.Base),a);let s=[[`Safe`,1.505,1,0,`#4fe0bb`,`#e9fff6`],[`Risk`,.915,-1,Math.PI,`#ff7a9b`,`#fff0ee`]].map(([t,r,i,s,c,l])=>{let u=new g,d=o(e[t]),f=new C(Tt,wt({c,w:l,dir:i,rows:7,fill:!0,thin:.62})),p=new C(new n(.86,.8,.5,72,1,!0),wt({dir:i,rows:5,h:.25,thin:.3}));return f.castShadow=!0,f.frustumCulled=p.frustumCulled=!1,u.position.y=r,u.add(d,f,p),a.add(u),{mesh:d,sweep:f,wind:p,dir:i,a0:s}}),c=new b(new ee(1,12,9),new ce({color:`#fffaf0`}),10),l=new M;c.frustumCulled=!1,i.add(c);let u=null,d=(e,t)=>{t+=r;let n=Math.floor(t/Y.every),i=Y.turns*2*Math.PI,a=Y.every-Y.wind-Y.turn,o=e=>xt(t-e*Y.every-a,i,Y.turn);return e.a0+e.dir*((n-1)*i+o(n-1)+o(n))},f=(e,t,n)=>{if(!u||t<u.t)return d(e,t);let r=u.from[n],i=(((u.side===`L`==(n===0)?Math.PI:0)-r)*e.dir%(2*Math.PI)+2*Math.PI)%(2*Math.PI);return r+e.dir*xt(t-u.t,8*Math.PI+i,.95)};function p(e){let t=0;s.forEach((n,r)=>{let i=f(n,e,r),a=(f(n,e+.004,r)-f(n,e-.004,r))/.008,o=yt(9,26,Math.abs(a));n.mesh.rotation.y=i;let s=Math.min(.12,Math.abs(a)*.006);n.mesh.scale.set(1+s,1-s,1+s),n.mesh.visible=o<.75;for(let e of[n.sweep,n.wind]){e.visible=o>.05;let t=e.material.uniforms;t.uA.value=i,t.uM.value=o}t+=Math.sin(i)*Math.min(1,Math.abs(a)/20)*.02}),a.rotation.z=t;let n=u?e-u.t-Y.wind-.95:-1;if(c.visible=n>0&&n<.5,c.visible){let e=n/.5,t=1-(1-e)**3;for(let n=0;n<10;n++){let r=n*2.4,i=n%2?1.505:.915,a=(n%4<2?1:-1)*(.62+.42*t*(.6+.4*Math.sin(r*3))),o=.06*(1-e)*(.7+.5*Math.abs(Math.sin(r)));l.makeScale(o,o,o).setPosition(a,i+Math.sin(r)*(.12+.34*t),.12+.2*t*Math.cos(r)),c.setMatrixAt(n,l)}c.instanceMatrix.needsUpdate=!0}}return{group:i,update:p,reveal:(e,t)=>{u={side:e,t,from:s.map((e,n)=>f(e,t,n))}},hide:()=>{u=null},get shown(){return u?.side??null}}}var X=(e=0,t=0,n=0)=>new S(e,t,n),kt=e=>Math.min(1,Math.max(0,e)),At=e=>(e=kt(e),e*e*(3-2*e)),jt=e=>1+2.2*(e-1)**3+1.2*(e-1)**2,Mt=e=>{let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}},Nt={1:`Wide`,2:`Small`,3:`Peg`},Pt=.2,Ft=.34,It=.6,Lt=.75,Rt=.45;function zt({scene:e,look:t,terrain:n,rock:r=n,water:i=[],high:a,geo:o,signGeo:s,cloudGeo:c,pal:l,data:u,route:d}){let p={},m=e=>p[e]||=t.plainMaterial(e,{vertexColors:!0}),h=new f,_={},v={},y=Mt(77+u.layout*13+(u.luck===`R`?7:0)),x=new M,S=X(),w=X(),T=(e,t=m(`#ffffff`))=>{let n=new C(e,t);return n.castShadow=n.receiveShadow=!0,n},E=0;function D(t,n,a){let s=t.special||`plain`,c=_t(o,m,{size:t.special?`Wide`:Nt[t.cost]||`Small`,kind:s,ground:!n}),l=c.group;if(n){let e=X(n.n.z,0,-n.n.x),t=0,i=[0,0];[-.22,.22].forEach((t,a)=>{h.set(n.p.clone().addScaledVector(e,t).addScaledVector(n.n,.8).add(X(0,-.08,0)),n.n.clone().negate()),h.far=1.6;let o=h.intersectObjects(r,!0)[0];i[a]=o?.8-o.distance:0}),t=Math.min(.25,Math.max(0,...i)),l.position.copy(n.p).addScaledVector(n.n,t-.02),l.rotation.y=Math.atan2(n.n.x,n.n.z)-Math.atan2(kt((i[1]-i[0])/2+.5)-.5,.44)*.5}else{let e=0;if(t.lift){h.set(X(t.pos[0],a+3,-t.pos[1]),X(0,-1,0)),h.far=4;let n=h.intersectObjects(i,!0)[0];e=n?Math.max(0,n.point.y+.12-a-c.ground):0}l.position.set(t.pos[0],a+c.ground-.01+e,-t.pos[1]),l.rotation.y=y()*.5-.25}return l.updateMatrixWorld(!0),e.add(l),_[t.id]={f:c,wall:!!n,cost:t.cost,pull0:-99,push0:-98,press0:-99,off0:-99,load:0,busy:0,take0:-99,taken:!1,kind:s},v[t.id]=l.localToWorld(X(c.x,0,c.stand))}function te(t,n){let r=new g,i=T(o.PadBase),a=T(o.GPaw);i.scale.set(2.2,1.5,1.62),i.position.y=.04,a.scale.set(.8,.55,.8),a.position.set(.36,.20315,.02),r.add(i,a);for(let e of[-.42,.42]){let t=T(o.GPawStump);t.scale.set(.5,.8,.5),t.position.set(e,-.13,0),r.add(t)}r.position.copy(t),r.rotation.y=n,e.add(r)}let ne=(e,t)=>{e.busy=Math.max(e.busy,E+t)};function O(e){let t=E-e.press0,n=e.push0<e.pull0?ft(E-e.pull0):e.wall?pt(E-e.push0):gt(E-e.push0),r=e.load?.16*kt(t/.1)+dt(t)*.85:dt(E-e.off0)*-.5;e.f.pose({pull:e.push0<-90&&e.pull0<-90?0:n,press:r,take:e.taken?Math.min(2,E-e.take0):-1}),e.taken&&e.f.item&&E-e.take0>.95&&(e.f.item.visible=!1)}function re(e,t){let n=_[e];n&&(t?(n.load++,n.press0=E):n.load&&(n.load--,n.load||(n.off0=E)),ne(n,1.4))}let k=e=>{let t=_[e];t.pull0=E,ne(t,1e6)},ie=e=>{let t=_[e];t.push0=E,t.busy=E+2},oe=e=>{let t=_[e];return t?t.f.top(t.f.stand):0},A=(e,t)=>{let{f:n,wall:r}=_[e];return n.group.localToWorld(X(n.x,n.grab+(r?0:n.top(0)),t||!r?n.edge:n.reach))},j=e=>{let{f:t}=_[e];return t.group.localToWorld(X(t.x,t.top(t.stand),t.stand))},N={};function P(e,t){if(N[e])return N[e];let n=_[e],r=v[t],i=v[e];return!n||!r?null:N[e]=n.wall&&i.y-r.y>.8?le(n,i.y-r.y):ue(r,i)}function le(t,r){let{f:i}=t,a=i.group.localToWorld(X(i.x+.12,.02,i.reach+.015));h.set(a.clone().add(X(0,-.1,0)),X(0,-1,0)),h.far=r+.4;let s=h.intersectObjects(n,!0)[0],c=Math.max(.6,Math.min(r+.05,s?s.distance+.05:9)),l=Math.max(3,Math.round(c/Pt)),u=c/(l*Pt),d=new g,f=Array.from({length:l},()=>{let e=T(o.RopeSeg);return e.scale.y=u,d.add(e),e}),p=X(0,0,1).transformDirection(i.group.matrixWorld);e.add(d);let m={type:`rope`,t0:E,busy:E+2.6,tip:a,len:c,hold:null,at:e=>{let t=kt((E-m.t0)/It),n=Math.exp(-2.4*Math.max(0,E-m.t0-It*.8))*Math.sin((E-m.t0)*9)*.22*t,r=e/c;return S.copy(a).add(w.set(n*r*r,-e,0)).addScaledVector(p,.05+.1*r*r*Math.sin(t*3.14)).clone()},draw(){let e=kt((E-m.t0)/It),t=e<.75?(e/.75)**1.7:1+.05*Math.sin((e-.75)/.25*Math.PI),n=m.at(0);f.forEach((e,r)=>{let i=m.at(Math.min(t,1)*(r+1)*u*Pt);e.position.copy(n),e.quaternion.setFromUnitVectors(w.set(0,-1,0),S.copy(i).sub(n).normalize()),e.scale.y=Math.max(.05,i.distanceTo(n)/Pt),n=i})}};return m}function ue(t,n){let r=t.clone().add(X(0,.01,0)),i=n.clone().add(X(0,.01,0)).clone().sub(r),s=Math.hypot(i.x,i.z)||.1,c=Array.from({length:33},(e,t)=>{let n=t/32,o=a(r.x+i.x*n,r.z+i.z*n);return t===0||t===32||o<-2?0:Math.max(.02*Math.sin(Math.PI*n),Math.min(2,o+.09-(r.y+i.y*n)))}),l=[0];for(let e=1;e<=32;e++){for(;l.length>1;){let[t,n]=l.slice(-2);if((c[n]-c[t])*(e-t)<=(c[e]-c[t])*(n-t))l.pop();else break}l.push(e)}let u=c.map((e,t)=>{let n=Math.max(1,l.findIndex(e=>e>=t)),r=l[n-1],i=l[n];return c[r]+(c[i]-c[r])*(t-r)/(i-r)});for(let e=0;e<5;e++)u=u.map((e,t)=>t===0||t===32?0:(u[t-1]+e*2+u[t+1])/4);let d=e=>{let t=Math.min(31.999999,Math.max(0,e*32)),n=Math.floor(t);return X(r.x+i.x*e,r.y+i.y*e+u[n]+(u[n+1]-u[n])*(t-n),r.z+i.z*e)},f=Math.max(3,Math.round(Math.hypot(s,i.y)/Ft)),p=new g,m=Math.atan2(-i.z,i.x),h=Array.from({length:f},()=>{let e=T(o.Fold);return p.add(e),e});e.add(p);let _={type:`span`,t0:E,busy:E+1.6,at:d,len:s,draw(){let e=kt((E-_.t0)/Lt),t=Math.max(.04,e<1?jt(e):1),n=.5*Ft*Math.sqrt(Math.max(0,1-Math.min(1,t)**2)),r=e=>{let r=d(1-e/f*Math.min(t,1));return r.y+=(e%2?-n:n)-n,r},i=r(0);h.forEach((e,t)=>{let n=r(t+1);S.copy(n).sub(i);let a=S.length();e.position.copy(i).addScaledVector(S,.5),e.rotation.set(0,m,Math.atan2(-S.y*1,Math.hypot(S.x,S.z)),`YXZ`),e.scale.set(a/Ft,1,1),i=n})}};return _}let de=[];function F(t){let n=m(`#ffffff`);de=d.forks.map(r=>{let i=Ot(s,n,{phase:r.i*.63}),o=r.ways.map(e=>v[e.cells[0]].x),c=r.i===0,l=t[r.at];if(i.group.scale.setScalar(c?.95:.6),c){let e=v[r.at].clone().add(X(.15,0,-.95));e.y=a(e.x,e.z),i.group.position.copy(e)}else{let e=[-.52,.52].map(e=>X(e,.1,.02).applyAxisAngle(X(0,1,0),l.yaw).add(l.pos)),t=e=>Math.min(...r.ways.map(t=>e.distanceTo(v[t.cells[0]])));i.group.position.copy(t(e[0])>t(e[1])?e[0]:e[1])}e.add(i.group);let u=r.ways.findIndex(e=>e.type===`luck`);return{s:i,i:r.i,side:o[u]<o[1-u]?`L`:`R`}})}let fe=e=>{for(let t of de)e.has(t.i)&&!t.s.shown&&t.s.reveal(t.side,E)},I=[],pe={},me=new Set,ge=null;function _e(t){for(let e of t)me.add(e);let n=u.nodes.filter(e=>v[e.id]&&!t.has(e.id)).map(e=>v[e.id].clone().add(X(0,.2,0))).concat(u.links.filter(([e,n])=>!t.has(e)&&!t.has(n)&&v[e]&&v[n]).map(([e,t])=>v[e].clone().lerp(v[t],.5)),de.flatMap(e=>[.4,1].map(t=>e.s.group.position.clone().add(X(0,1.75*t*e.s.group.scale.y,0))))),r=(e,t)=>{for(let t=0;t<24&&a(e.x,e.z)>e.y-.1;t++)e.z+=.08;return e.z+=.22*t,e},i=e=>Math.min(...n.map(t=>e.z>t.z?Math.min(...[0,.35,.75].map(n=>Math.hypot(e.x-t.x,e.y-t.y-n*(e.z-t.z)))):t.distanceTo(e)));for(let e of d.forks)e.ways.forEach((n,a)=>{let o=n.cells.filter(e=>t.has(e));if(!o.length)return;let s=`${e.i}-${a}`,c=[v[n.cells[n.cells.indexOf(o[0])-1]],...o.map(e=>v[e])],l=e.rejoin??d.main[n.side]?.[4];v[l]&&c.push(v[l]);let u=X();o.forEach(e=>{u.add(v[e]),pe[e]=s}),pe[s]=u.divideScalar(o.length);let f=e=>o.reduce((t,n)=>v[n].distanceTo(e)<v[t].distanceTo(e)?n:t),p=(e,t,n)=>I.push({p:e,r:t,r1:t,from:t,id:f(e),must:n,kind:Math.floor(y()*4),yaw:(y()-.5)*.9,k:y()*6.28,t0:-1,to:X()});for(let e of o)p(v[e].clone().add(X((y()-.5)*.1,.1,.14)),Math.min(1.15,Math.max(.66,i(v[e])-.15)),!0);let m=[];for(let e=0;e<260;e++){let e=1+Math.floor(y()*(c.length-1)),t=r(c[e-1].clone().lerp(c[e],y()).add(X((y()-.5)*3,(y()-.42)*1.9,(y()-.35)*.4)),1),n=Math.min(1.2+y()*.55,(i(t)-.32)/.95);n>=.6&&m.push([t,n])}for(let[e,t]of m.sort((e,t)=>t[1]-e[1]))I.some(n=>n.p.distanceTo(e)<(n.r+t)*.47)||p(e,t,!1)});ge=he(c,I,{pal:l,halo:0}),e.add(ge.group)}function ve(e){let t=!1;for(let n of[...me])if(!e.has(n)){me.delete(n),t=!0;let e=v[n];for(let t of I){if(t.gone)continue;let r=t.must&&me.has(t.id),i=t.p.distanceTo(e),a=t.r1*.95+.35;if(t.id!==n&&i>=a)continue;let o=S.copy(t.p).sub(e).setZ(0);if(o.lengthSq()<.02&&o.set(y()-.5,.5,0),o.normalize(),t.from=t.r1,t.t0=E+i*.12,t.id===n)t.gone=!0,t.r1=0,t.to.copy(o).multiplyScalar(.8).setZ(.35);else if(r)t.r1=Math.max(.6,Math.min(t.r1,(i-.2)/.95));else{let e=Math.min(.5,a-i);t.to.copy(o).multiplyScalar(e),t.r1=Math.min(t.r1,(i+e-.35)/.95),t.r1<.5&&(t.gone=!0,t.r1=0)}}}return t&&xe(),t}let ye=e=>pe[pe[e]]?.clone().add(X(0,.1,.9)),be=null,L=[];function xe(){if(!be){for(let[e,t]of u.links){let n=v[e],r=v[t];if(!n||!r)continue;let i=n.distanceTo(r),a=Math.max(2,Math.round(i/.3));for(let o=1;o<a;o++){let s=o/a;s*i<.4||(1-s)*i<.25||L.push({a:e,b:t,p:n.clone().lerp(r,s).add(X(0,.06,.12+.25*Math.sin(Math.PI*s)))})}}be=new b(new ee(.045,8,6),new ce({color:`#fff4da`}),L.length),be.frustumCulled=!1,e.add(be)}L.forEach((e,t)=>{let n=me.has(e.a)||me.has(e.b)?0:1;be.setMatrixAt(t,x.makeScale(n,n,n).setPosition(e.p))}),be.instanceMatrix.needsUpdate=!0}let R={},Se=t=>{let n=_[t];if(R[t]||n?.kind===`crown`&&!n.taken)return;let r=T(o.Crown);r.scale.setScalar(1.15),e.add(r),R[t]=r},Ce=t=>{R[t]?(e.remove(R[t]),delete R[t]):_[t]?.kind===`crown`&&(_[t].taken=!0,_[t].take0=E,ne(_[t],1.3))},z=T(new ae(.05,.24,6,14).rotateZ(Math.PI/2),new se({color:`#4f8a3a`}));z.visible=!1,e.add(z);let we=-9,Te=null,Ee=e=>{we=E,Te=v[e].clone().add(X(.05,.05,.12))};function B(e,t=null,n=[]){let r=Math.min(.1,Math.max(0,e-E));E=e;for(let e in _){let t=_[e];E<=t.busy?O(t):t.still||=(O(t),!0),E<=t.busy&&(t.still=!1)}for(let e in N){let t=N[e];t&&E<=t.busy&&t.draw()}for(let e of de)e.s.update(E);ge&&(I.forEach((e,i)=>{let a=1;if(t&&!e.gone&&!(e.must&&me.has(e.id)))for(let r of n){S.copy(r).sub(t);let n=S.length(),i=w.copy(e.p).sub(t).dot(S)/(n*n);if(i>0&&i<1.02&&w.copy(t).addScaledVector(S,i).distanceTo(e.p)<e.r1*.9+.3){a=0;break}}e.see=(e.see??1)+(a-(e.see??1))*(1-Math.exp(-r*7));let o=e.t0<0?0:kt((E-e.t0)/.75),s=At(o),c=e.t0<0?e.r1:e.from+(e.r1-e.from)*(e.gone?kt((o-.18)/.82)**1.6:s),l=.16*Math.sin(Math.PI*kt(o*2.2))+.025*Math.sin(E*1.1+e.k);ge.set(i,e.p.x+e.to.x*s,e.p.y+e.to.y*s+.03*Math.sin(E*.7+e.k*2),e.p.z+e.to.z*s,Math.max(1e-4,c*e.see),e.yaw,l)}),ge.flush());for(let e in R)R[e].position.copy(v[e]).add(S.set(.02,.2+.03*Math.sin(E*2.2+ +e),.05)),R[e].rotation.y=E*1.6;let i=E-we;if(z.visible=i>=0&&i<1.5,z.visible){let e=jt(kt(i/.16)),t=Math.max(0,i-.45);z.scale.setScalar(Math.max(.01,e)),z.position.copy(Te).add(S.set(.9*t,1.6*t-5.5*t*t,.9*t)),z.rotation.set(t*9,.4+Math.sin(i*30)*.2*(i<.45),t*5)}}return{step:D,shelf:te,F:_,stands:v,load:re,sink:k,out:ie,lift:oe,edge:A,top:j,gift:P,plant:F,setSigns:fe,get signs(){return de},brew:_e,setFog:ve,cloudAt:ye,hidden:me,dots:xe,addCrown:Se,takeCrown:Ce,scare:Ee,update:B,puffs:I,gifts:N}}var Bt=(e,t,n)=>new S(e,n,-t),Z=(e,t,n)=>new S(e,t,n),Q=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),Vt=e=>(e=Q(e),e*e*(3-2*e)),$=(e,t,n)=>e+(t-e)*n,Ht=.55,Ut=()=>je(),Wt=2.2,Gt=.72,Kt=.74,qt=(()=>{let e=new c;e.moveTo(-40,-6);for(let[t,n]of[[-47,40],[-22,21],[0,53],[22,21],[47,40],[40,-6]])e.lineTo(t,n);return e.quadraticCurveTo(0,-16,-40,-6),e})(),Jt=new a(qt,{depth:16,bevelEnabled:!0,bevelSize:4,bevelThickness:4,bevelSegments:2,curveSegments:6}).translate(0,0,-8).scale(.0036,.0036,.0036);async function Yt(t,n,i,a,s){let[c,l,d,f,p]=await Promise.all([Ut(),ht(),Dt(`./sign/sign-low.glb`),me(),ye()]),{look:m,meta:h,U:_}=c,b=new v,x=new u(30,16/9,.3,600),S=Bt(...h.toSun).normalize(),w=new e(`#fff4dc`,Wt);w.castShadow=!0,w.shadow.mapSize.setScalar(navigator.maxTouchPoints>0?2048:4096),w.shadow.radius=2.5,w.shadow.bias=-3e-4,w.shadow.normalBias=.03,b.add(w,w.target,Pe(_),c.group,new o(`#f4f0ff`,`#f6cdc6`,2.05)),m.uniforms.uIslSunMax.value=Wt;let T=be(p,_);b.add(T.group);let E=await(await fetch(`./board/board-${i.length}-${i.layout}-${i.luck}.json`)).json(),D=zt({scene:b,look:m,terrain:[c.terrain],rock:[c.rock],water:[c.water],high:c.high,geo:l,signGeo:d,cloudGeo:f,pal:new URLSearchParams(location.search).get(`cloud`)||`pink`,data:E,route:i}),ne=$e(m.plainMaterial(`#ffffff`,{vertexColors:!0}),[c.terrain],E,{rock:[c.rock],step:D.step,shelf:D.shelf,altar:T.throne});b.add(ne);let O=Object.assign(D.stands,ne.userData.stands),re=i.nodes;for(let e of E.bridges){let[t,n]=e.ins.map(e=>O[e]);O[e.node]=t.clone().add(n).multiplyScalar(.5).add(Z(0,-.07*t.distanceTo(n)-.02,0))}let k=e=>O[e].clone();D.dots(),D.plant(ne.userData.spots),T.sow([...Object.values(O).map(e=>e.clone().add(Z(0,.15,0))),...E.links.flatMap(([e,t])=>O[e]&&O[t]?[.25,.5,.75].map(n=>O[e].clone().lerp(O[t],n).add(Z(0,.1,0))):[]),...D.signs.map(e=>e.s.group.position.clone().add(Z(0,.5,0)))]);let ae=new r({color:`#ffcf33`,emissive:`#8a5200`,emissiveIntensity:.5,roughness:.45}),oe=e=>new se({color:e}),A=new C(new te(.24),oe(`#8d8378`));A.castShadow=!0,A.visible=!1,b.add(A);let j=new C(new ee(.13,14,10),oe(`#d9534f`));j.visible=!1,b.add(j);let ce=new Set,M=s(),N=(e,t)=>new Promise(n=>ce.add({t0:M,d:e,fn:t,ok:n})),P=e=>N(e,()=>{}),le=(()=>{let e=a[0].doll.object;return a[0].doll.poseMix([[`Idle_Loop`,0,1]]),e.position.set(0,0,0),e.scale.setScalar(1),e.rotation.set(0,0,0),e.updateMatrixWorld(!0),Ht/new ie().setFromObject(e,!0).getSize(Z()).y})(),ue=new ee(1,10,8),de=new se({color:`#fff3dc`,emissive:`#b9a68a`,emissiveIntensity:.4}),F=a.map(({doll:e,slot:t,color:r},i)=>{let a=document.createElement(`div`);a.className=`bpin`,a.style.background=r,a.innerHTML=ge(`${t+1}P`),n.querySelector(`#bpins`).append(a);let o=new g;return o.add(e.object),e.object.position.set(0,0,0),e.object.rotation.set(0,0,0),e.object.scale.setScalar(1),b.add(o),{i,slot:t,doll:e,root:o,pin:a,pos:Z(),node:null,yaw:0,tilt:0,q:0,qT:-9,amp:0,mix:null,arms:0,dizzy:0,foot:null}}),fe=(e,t)=>{e.foot!==t&&(e.foot!=null&&D.load(e.foot,!1),e.foot=t!=null&&D.F[t]?t:null,e.foot!=null&&D.load(e.foot,!0))},I=(e,t)=>{let n=F.filter(n=>n===e||n.node===t),r=n.indexOf(e),i={shelf:.3,start:.42,front:.42,top:0}[re[t].kind]??.24;return k(t).add(Z((r-(n.length-1)/2)*i,0,0))},pe=()=>{for(let e of F)if(e.node!=null&&!e.busy){let t=I(e,e.node);if(t.distanceTo(e.pos)>.01){let n=e.pos.clone();N(.25,r=>{e.busy||e.pos.lerpVectors(n,t,Vt(r))})}}},he=(e,t)=>{let n=F[e];n.node=t,fe(n,t),F.forEach(e=>{e.node===t&&e.pos.copy(I(e,t))})};function _e(e,t=7,n=.34){for(let r=0;r<t;r++){let i=new C(ue,de),a=r/t*6.283;b.add(i),N(.45,t=>{let r=1-(1-t)**3;i.position.set(e.x+Math.cos(a)*n*r,e.y+.05+.1*t,e.z+Math.sin(a)*n*.7*r+.04),i.scale.setScalar(.075*(1-t)+.001)}).then(()=>b.remove(i))}}let ve=(e,t=.32)=>{e.qT=M,e.amp=t};async function L(e,t,{high:n=.35,how:r=null}={}){if(r===`trap`&&D.F[t])return Ee(e,t);if(r===`gift`&&D.F[t]){let n=D.gift(t,F[e].node);if(n)return n.type===`rope`?B(e,t,n):De(e,t,n)}let i=F[e],a=i.pos.clone();i.busy=!0,i.node=t,await R(i,a,I(i,t),n),await Se(i,t)}async function xe(e,t=0){await N(.13,n=>{e.q=.28*n,e.mix=[[`Jump_Start`,.3+n*.2,n],[`Idle_Loop`,M,1-n]],e.yaw=t*n}),fe(e,null)}async function R(e,t,n,r,{arms:i=.7,fast:a=1,up:o=!1}={}){let s=n.y-t.y,c=t.distanceTo(n),l=Math.max(t.y,n.y)+r,u=Math.sqrt(l-t.y),d=u/(u+Math.sqrt(l-n.y)),f=Q((n.x-t.x)*1.2,-.9,.9);await xe(e,f),await N((.34+.11*c+Math.max(0,s)*.05)*a,r=>{let a=r<d?l-(l-t.y)*(1-r/d)**2:l-(l-n.y)*((r-d)/(1-d))**2;e.pos.set($(t.x,n.x,Vt(r)*.4+r*.6),a,$(t.z,n.z,r)+.3*Math.sin(Math.PI*r)*Q(c)),e.q=-.16*Math.sin(Math.PI*r),e.mix=[[`Jump_Loop`,r*.5,1]],e.yaw=f*(1-r*.6),e.arms=o?Vt(r*1.6):i*Math.sin(Math.PI*r)}),e.q=0}async function Se(e,t){let n=e.yaw;e.q=e.arms=e.tilt=0,fe(e,t),ve(e),_e(e.pos),pe(),await N(.17,t=>{e.mix=[[`Jump_Land`,.05+t*.24,1-t],[`Idle_Loop`,M,t]],e.yaw=n*(1-t)}),e.mix=null,e.yaw=0,e.busy=!1}let Ce=(e,t)=>D.edge(e,t).add(Z(0,-.3905,.1)),z=e=>N(Rt,(t,n)=>{let r=Q(n/.24);e.pos.y=e.y0+.09*Math.sin(Math.PI*r),e.q=-.2*Math.exp(-6*n)*Math.cos(n*18)}),we=(e,t,n)=>{let r=n*1.75%1;e.pos.copy(t).y+=.13*Math.sin(Math.PI*r)**2*Q(n/.3)-.05*Q(n/.1),e.arms=1,e.tilt=.2*Math.exp(-2*n)*Math.sin(n*9)+.07*Math.sin(n*11),e.q=-.14*Math.sin(Math.PI*r)**2,e.mix=[[`Swim_Idle_Loop`,n*2.6,1]]};async function Te(e,t,n=.45){let r=e.pos.clone();await N(n,n=>{let i=D.top(t);e.pos.set($(r.x,i.x,n),$(r.y,i.y,n)+.32*Math.sin(Math.PI*n)*(1-n*.4),$(r.z,i.z,n)+.1*Math.sin(Math.PI*n)),e.arms=1-n,e.tilt=0,e.q=-.12*Math.sin(Math.PI*n),e.mix=[[`Jump_Loop`,n*.5,1]]})}async function Ee(e,t){let n=F[e],r=D.F[t];n.busy=!0,n.y0=n.pos.y,D.sink(t),_e(r.wall?D.stands[t]:D.stands[t].clone().add(H.set(0,-.2,0)),8,.4),await z(n),await N(.12,()=>{}),n.node=t,await R(n,n.pos.clone(),Ce(t,!0),.3,{up:!0,fast:.8}),ve(n,.15);let i=n.pos.clone();await N(1.35,(e,t)=>we(n,i,t)),r.wall&&P(.05).then(()=>D.out(t)),await Te(n,t),n.pos.copy(k(t)),await Se(n,t),r.wall||(await P(.12),D.out(t),n.busy=!0,await P(.5),ve(n,.22),_e(n.pos),await P(.25),n.busy=!1)}async function B(e,t,n){let r=F[e];r.busy=!0,r.y0=r.pos.y,M-n.t0<.1&&await N(It+.25,e=>{r.q=e>.6?-.06*Math.sin((e-.6)/.4*Math.PI):0}),r.node=t;let i=Q(n.tip.y-r.pos.y-.45,.45,n.len-.12),a=e=>n.at(e).add(Ie.set(0,-.55*.74,.12));await R(r,r.pos.clone(),a(i),.12,{up:!0,fast:.8});let o=Math.max(.5,(i-.1)*.62);await N(o,(e,t)=>{let n=Math.max(2,Math.round((i-.1)/.3)),o=e*n,s=Math.floor(o),c=Math.min(1,s/n+Vt((o-s)*1.5)/n);r.pos.copy(a($(i,.1,c))),r.arms=1,r.yaw=Math.PI,r.tilt=.12*Math.sin(o*Math.PI),r.q=-.1*Math.sin(Math.PI*Q((o-s)*1.5)),r.mix=[[`Swim_Idle_Loop`,t*2.6,1]]}),await Te(r,t,.4),r.yaw=0,r.pos.copy(k(t)),await Se(r,t)}async function De(e,t,n){let r=F[e];r.busy=!0,r.y0=r.pos.y,M-n.t0<.1&&await P(Lt+.2);let i=n.at(0),a=n.at(1),o=Math.atan2(a.x-i.x,a.z-i.z),s=r.pos.clone();fe(r,null),r.node=t,await N(Math.max(.7,n.len*.42),(e,t)=>{r.pos.copy(n.at(e)),r.pos.lerp(s,Math.max(0,1-t/.15)),r.pos.y+=.035*Math.abs(Math.sin(t*11)),r.yaw=o*Q(t/.15)*Q((1-e)/.12),r.mix=[[`Walk_Loop`,t*1.5,1]]}),r.mix=null,r.pos.copy(k(t)),await Se(r,t)}async function Oe(e,t,n,{hang:r=1.1,how:i=null}={}){let a=F[e],o=D.F[t],s=i===`trap`&&o,c=o?null:k(t).add(Z(0,-.5225,.16));if(a.busy=!0,r){s&&(a.y0=a.pos.y,D.sink(t),await z(a),await P(.12));let e=c||Ce(t,!!s);await R(a,a.pos.clone(),e,.25,{up:!0,fast:.85}),await N(r,(t,n)=>{we(a,e,n),a.pos.y-=.1*Vt((t-.75)*4)}),s&&P(.35).then(()=>D.out(t))}else if(r===0){let e=a.pos.clone();await N(.5,t=>{t>=.4&&fe(a,null),a.pos.copy(e).y+=t<.4?0:.5*Math.sin((t-.4)/.6*Math.PI/2),a.mix=t<.4?[[`Idle_Loop`,.4,1]]:[[`Jump_Loop`,t*.5,1]],a.arms=t<.4?0:1})}fe(a,null),a.tilt=0,a.node=n;let l=a.pos.clone(),u=I(a,n);await N(.4+.09*l.distanceTo(u),e=>{a.pos.set($(l.x,u.x,e),$(l.y,u.y,e*e),$(l.z,u.z,e)+.5*Math.sin(Math.PI*e)),a.mix=[[`Hit_Knockback`,$(.05,.3,e),1]],a.arms=1-e,a.tilt=-.7*Math.sin(Math.PI*e)}),a.arms=a.tilt=0,ve(a,.5),_e(a.pos,10,.5),Be=M,fe(a,n),pe(),await N(1,e=>{a.dizzy=1,a.mix=[[`Hit_Knockback`,$(.3,.82,Vt(e*2.5)),1]]}),await N(1.2,(e,t)=>{a.dizzy=1-e,a.mix=[[`Hit_Knockback`,.82,Q(1-t/.2)],[`LayToIdle`,t*1.25,Q(t/.2)]]}),a.dizzy=0,a.mix=null,a.q=0,a.busy=!1}async function ke(e,t){let n=F[e].pos.clone().add(Z(0,.4,0)),r=F[t];j.visible=!0,await N(.5+n.distanceTo(r.pos)*.05,e=>{j.position.lerpVectors(n,H.copy(r.pos).add(Ie.set(0,.3,0)),e),j.position.y+=Math.sin(Math.PI*e)*1.2,j.rotation.x=e*12}),j.visible=!1,ve(r,.4),_e(r.pos)}async function Ae(e,t,n){let r=F[e],i=r.pos.clone(),a=null;A.visible=!0,r.busy=!0;let o=e=>{if(a==null)return;let t=Q((e-a)/.22);r.pos.copy(i).add(H.set(.42*Vt(t),.22*Math.sin(Math.PI*t),0))};if(await N(t,(e,t)=>{a==null&&n()&&(a=t),o(t),A.position.copy(i).add(Ie.set(0,.4+6*(1-e*e),.05)),A.rotation.set(e*5,e*3,0)}),a==null&&n()&&(a=t),Be=M,_e(i,9,.5),await N(.7,(e,n)=>{o(t+n),A.position.copy(i).add(Ie.set(-.7*e,.4+1.2*e-7*e*e,.05+1.6*e)),A.rotation.x+=.1,a==null&&n>.05&&(A.visible=e<1)}),A.visible=!1,a!=null){let e=r.pos.clone();await N(.25,t=>{r.pos.lerpVectors(e,i,Vt(t))})}return r.busy=!1,pe(),a!=null}function je(e,t,n){let r=[F[e],F[t]],i=k(n),a=!0;return r.forEach(e=>{e.busy=!0}),(async()=>{for(;a;)await N(.16,e=>{a&&r.forEach((t,n)=>{let r=n?1:-1;t.pos.copy(i).add(H.set(r*(.2-.05*Math.sin(e*6.28+n*3)),0,0)),t.yaw=-r*1.3,t.mix=[[n?`Punch_Cross`:`Punch_Jab`,M*1.6,1]]})}).then(()=>{a&&_e(i.clone().add(Z((Math.random()-.5)*.4,.15+Math.random()*.25,.15)),4,.42)})})(),()=>{a=!1,r.forEach(e=>{e.busy=!1,e.mix=null,e.yaw=0})}}let Me=(e,t=!0)=>{F[e].dance=t},Ne=Array.from({length:3},()=>{let e=new C(Jt,ae);return e.scale.setScalar(.28),e.visible=!1,b.add(e),e}),V=Z(),H=Z(),Ie=Z(),Le=new y,Re=new y;function ze(e,t){let n=e.doll.B;e.root.updateMatrixWorld(!0);for(let r of[`l`,`r`]){let i=n[`upperarm_${r}`],a=n[`lowerarm_${r}`];i&&a&&(H.setFromMatrixPosition(i.matrixWorld),Ie.setFromMatrixPosition(a.matrixWorld).sub(H).normalize(),V.set(r===`l`?.25:-.25,1,.1).normalize().applyQuaternion(e.root.quaternion),Le.setFromUnitVectors(Ie,V),Re.identity().slerp(Le,t),i.parent.getWorldQuaternion(Le),i.quaternion.premultiply(Le.clone().invert().multiply(Re).multiply(Le)),i.updateMatrixWorld(!0))}}let Be=-9;function Ve(e){let t=M-e.qT,r=e.q+(t<1.2?e.amp*Math.exp(-7*t)*Math.cos(t*21):0);e.doll.poseMix(e.mix||[[e.dance?`Dance_Loop`:`Idle_Loop`,M+e.i*.7,1]]),e.doll.swish(M,1),e.root.position.copy(e.pos),e.foot!=null&&(e.root.position.y+=D.lift(e.foot)),e.root.rotation.set(0,e.yaw,e.tilt),e.root.scale.set(le*(1+r*.5),le*(1-r),le*(1+r*.5)),e.arms>0&&ze(e,e.arms),H.copy(e.pos).add(Ie.set(0,Ht*(1-r)+.1,0)).project(x),e.pin.style.transform=`translate(${((H.x*.5+.5)*n.clientWidth).toFixed(1)}px, ${((.5-H.y*.5)*n.clientHeight).toFixed(1)}px) translate(-50%, -100%)`,e.pin.classList.toggle(`on`,H.z<1)}let U={p:Z(0,9,0),d:46,yaw:0,pit:.2},W={p:Z(0,9,0),d:46,yaw:0,pit:.2},G=3.2,K=null,He=[],q=(e,t)=>Z(Math.sin(e)*Math.cos(t),Math.sin(t),Math.cos(e)*Math.cos(t)),Ue=(e,t,n)=>{for(let r=.5;r<n;r+=.22)if(c.high(e.x+t.x*r,e.z+t.z*r)>e.y+.25+t.y*r)return!1;return!0};function J(e,{min:t=6,pad:n=1.35,side:r=0,cut:i=!1}={}){t*=Gt,n*=.88;let a=new ie().setFromPoints(e).getCenter(Z()),o=Math.tan(x.fov*Math.PI/360),s=null;He=e.map(e=>e.clone());for(let r of[0,.3,-.3,.6,-.6,.9,-.9])for(let i of[.2,.36,.08,.55,.75]){let l=q(r,i),u=Z(Math.cos(r),0,-Math.sin(r)),d=Z().crossVectors(l,u),f=0,p=0,m=0;for(let t of e)H.copy(t).sub(a),f=Math.max(f,Math.abs(H.dot(u))),p=Math.max(p,Math.abs(H.dot(d))),m=Math.max(m,H.dot(l));let h=Math.max(t,m+n*Math.max((p+.45)/o,(f+.5)/o/x.aspect/Kt)),g=e.filter(e=>!Ue(e,Ie.copy(a).addScaledVector(l,h).sub(e).normalize().clone(),h)).length,_=g*3+Math.abs(r)*.9+Math.abs(i-.2)*.9+Math.abs(r-W.yaw)*.25+(c.high(a.x+l.x*h,a.z+l.z*h)>a.y+l.y*h-.5?9:0);(!s||_<s.cost)&&(s={cost:_,yaw:r,pit:i,d:h,hid:g})}return W.p.copy(a),W.d=s.d,W.yaw=s.yaw,W.pit=s.pit,W.side=r,G=3.2,i&&Ge(),s}function We(e){W.p.set(-.5,10.4,-9),W.d=50,W.yaw=0,W.pit=.2,G=2.2,e&&Ge()}let Ge=()=>{U.p.copy(W.p),U.d=W.d,U.yaw=W.yaw,U.pit=W.pit};function Ke(e,t=4.9){K=e==null?null:{c:F[e],d:t}}let qe=[];function Je(e){let t=n.querySelector(`#bmarks`);t.innerHTML=``,qe=e.map(e=>{let n=document.createElement(`div`);return n.className=`bmark`+(e.on?` on`:``)+(e.big?` big`:``)+(e.end?` end`:``),n.dataset.id=e.id,n.innerHTML=`<i>${e.text===`?`?`?`:ge(String(e.text))}</i>${e.end?`<em>${String(e.end).replace(/[0-9]+/g,e=>ge(e))}</em>`:``}`,t.append(n),{e:n,p:e.at||k(e.id).add(Z(0,e.big?.62:e.text===`?`?.5:.02,.2))}})}let Ye=Z().crossVectors(Z(0,1,0),S).normalize(),Xe=Z().crossVectors(S,Ye).normalize();function Ze(e,t){let n=w.shadow.camera;Math.abs(n.right-t)>.01&&(n.left=n.bottom=-t,n.right=n.top=t,n.near=1,n.far=150,n.updateProjectionMatrix());let r=2*t/w.shadow.mapSize.x;w.target.position.set(0,0,0).addScaledVector(Ye,Math.round(e.dot(Ye)/r)*r).addScaledVector(Xe,Math.round(e.dot(Xe)/r)*r).addScaledVector(S,e.dot(S)),w.position.copy(w.target.position).addScaledVector(S,75)}let Qe=s();function et(){let e=s(),t=Math.min(.1,e-Qe);Qe=e,M=e;for(let e of[...ce]){let t=M-e.t0,n=e.d>0?Q(t/e.d):1;e.fn(n,t),n>=1&&(ce.delete(e),e.ok())}if(D.update(M,x.position,U.d>26?[]:K?[H.copy(K.c.pos).add(Ie.set(0,.3,0)).clone()]:He.filter(e=>![...D.hidden].some(t=>O[t].distanceTo(e)<.3))),K){W.p.copy(K.c.pos).add(H.set(0,.5,0)),W.d=K.d,G=5;let e=q(W.yaw,W.pit);if(!Ue(K.c.pos,e,W.d)){for(let[e,t]of[[0,.36],[.5,.3],[-.5,.3],[0,.7],[.9,.5],[-.9,.5],[0,1]])if(Ue(K.c.pos,q(e,t),W.d)){W.yaw=e,W.pit=t;break}}}let r=1-Math.exp(-G*t);U.p.lerp(W.p,r),U.d=Math.exp($(Math.log(U.d),Math.log(W.d),r)),U.yaw=$(U.yaw,W.yaw,r),U.pit=$(U.pit,W.pit,r),x.position.copy(U.p).addScaledVector(q(U.yaw,U.pit),U.d),x.lookAt(U.p);let i=M-Be;if(i<.5){let e=.05*(1-i*2)**2;x.position.x+=e*Math.sin(i*60),x.position.y+=e*Math.sin(i*47)}x.updateMatrixWorld(),c.update(M),H.set(x.position.x-Math.sin(U.yaw)*390,x.position.y,x.position.z-Math.cos(U.yaw)*390).project(x),_.uHorizon.value=H.y*.5+.5,Ze(U.p,Q(U.d*.62,7,34));let a=0;for(let e of F)if(Ve(e),e.dizzy>0)for(let t=0;t<3&&a<3;t++){let n=Ne[a++],r=M*5+t*2.09;n.visible=!0,n.position.copy(e.pos).add(H.set(Math.cos(r)*.22,Ht*.75,Math.sin(r)*.22+.1)),n.rotation.y=r}for(;a<3;a++)Ne[a].visible=!1;for(let e of qe)H.copy(e.p).project(x),e.e.style.transform=`translate(${((H.x*.5+.5)*n.clientWidth).toFixed(1)}px, ${((.5-H.y*.5)*n.clientHeight).toFixed(1)}px) translate(-50%, -50%)`;tt.render(b,x,U.d)}let tt=Fe(t,_);function nt(e,t,n){x.aspect=e/t,x.setViewOffset(e,t,-.075*e,0,e,t),_.uRes.value.set(e*n,t*n)}function rt(){b.remove(c.group),tt.dispose(),T.group.traverse(e=>{e.isInstancedMesh&&e.dispose()}),ne.traverse(e=>e.geometry?.dispose()),w.shadow.map?.dispose(),F.forEach(e=>{e.pin.remove(),e.root.remove(e.doll.object)}),Je([])}return{scene:b,cam:x,C:F,stand:k,links:E.links,high:c.high,run:N,wait:P,hop:L,fall:Oe,place:he,cheer:Me,frame:J,overview:We,follow:Ke,showMarks:Je,mark:e=>n.querySelector(`#bmarks [data-id="${e}"]`),addCrown:D.addCrown,takeCrown:D.takeCrown,scare:D.scare,brew:D.brew,setFog:D.setFog,setSigns:D.setSigns,cloudAt:D.cloudAt,set:D,throwYarn:ke,rock:Ae,brawl:je,draw:et,resize:nt,dispose:rt,now:U,goal:W,seen:e=>{let t=k(e);return Ue(t,q(0,.2),12)},puff:_e}}export{Dt as a,gt as c,pt as d,Ot as i,dt as l,Yt as n,_t as o,Ut as r,ht as s,Ht as t,ft as u};