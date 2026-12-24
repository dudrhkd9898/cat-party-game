import{A as e,Fr as t,L as n,Lt as r,Qi as i,U as a,ar as o,ba as s,j as c,no as l,qi as u,qt as d,ro as f,ta as p,ya as m}from"./three.core-CVy_Bt7O.js";var h=[[`bended plane`,`휜 판`,1],[`stretch UVs`,`UV 늘이기`,1],[`noise 1`,`잡음 1`,1],[`noise 2`,`잡음 2`,1],[`advect`,`밀기`,1],[`repeat with another pattern`,`다른 무늬로 반복`,1],[`blend with noise 1`,`잡음 1 과 섞기`,1],[`gradient`,`그라데이션`,1],[`blend with noise (burn)`,`잡음으로 태우기`,1],[`add`,`더하기`,1],[`mirrored gradient`,`거울 그라데이션`,1],[`blend screen`,`스크린으로 섞기`,1],[`add highlights`,`밝은 줄 더하기`,1],[``,`색 입히기`,0],[`opacity noise`,`덮는 정도 잡음`,1],[`blend dodge`,`닷지로 섞기`,1],[``,`투명하게`,0],[`normal`,`노멀(빛 반짝임)`,1],[`displacement`,`변위(울퉁불퉁)`,1],[`deformed disk`,`일그러진 원판`,1],[`split and add depth`,`반으로 가르고 깊이`,1],[``,`웅덩이 물`,0],[`splashes`,`물보라`,1],[`foam 1`,`거품 1`,1],[`foam 2`,`거품 2`,1],[``,`모두 합치기`,0],[`rainbow!!`,`무지개`,1]],g=16,_=18,v=19,y=20,b=21,x=22,S=23,C=24,w=25,T=26,E=`
vec2 lf_h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0; }
float lf_gn(vec2 p) {   // 기울기 잡음(대략 -0.6 ~ 0.6)
  vec2 i = floor(p), f = fract(p), w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(dot(lf_h2(i), f), dot(lf_h2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), w.x),
             mix(dot(lf_h2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), dot(lf_h2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), w.x), w.y) * 1.5;
}
float lf_f2(vec2 p) { return lf_gn(p) * 0.66 + lf_gn(p * 2.03 + 17.3) * 0.34; }
float lf_f3(vec2 p) { return lf_gn(p) * 0.56 + lf_gn(p * 2.03 + 17.3) * 0.29 + lf_gn(p * 4.07 + 31.7) * 0.15; }
float lf_fs(vec2 p) { return lf_gn(p) * 0.8 + lf_gn(p * 2.03 + 17.3) * 0.2; }
struct LF { float n1, n2, adv, oth, mixed, grad, burn, added, mir, scr, hi, opnA, opn, dodge; };
float lf_n2raw(vec2 uv, float t) { return lf_f3(vec2(uv.x * 20.0 + 3.7, uv.y * 4.6 - t * 3.3 + 11.0)) + 0.3 * lf_gn(vec2(uv.x * 3.5 + 2.0, uv.y * 1.8 - t * 1.3)); }
// 밀기: 잡음 2 로 옆으로 밀면서 흐르는 쪽으로 아주 길게 늘인 부드러운 줄(렌즈 모양으로 두 겹이 번갈아 보임)
float lf_adv(vec2 uv, float t, float f2) {
  vec2 q = vec2(uv.x * 32.0 + f2 * 1.0, uv.y * 0.5 - t * 0.3);
  float ph = smoothstep(-0.1, 0.1, lf_gn(vec2(uv.x * 3.5 + 9.0, uv.y * 2.0 - t * 1.3)));
  return clamp(0.86 + 1.3 * mix(lf_fs(q), lf_fs(q + vec2(7.3, 0.41)), ph), 0.45, 1.0);
}
// 다른 무늬로 반복: 같은 일을 굵은 무늬로 한 번 더(넓고 부드러운 어두운 띠)
float lf_oth(vec2 uv, float t, float f2) { return 0.08 + 0.92 * smoothstep(-0.38, 0.26, lf_f2(vec2(uv.x * 4.2 + f2 * 0.3 + 40.0, uv.y * 1.4 - t * 0.57 + 5.0))); }
float lf_gradient(float g) { return 1.8 * exp(-(g * g) / 0.062); }   // 꼭대기가 1 보다 밝은 그라데이션
LF lf_layers(vec2 uv, float gTop, float gBot, float t) {
  LF L; float u = uv.x, v = uv.y;
  float f1 = lf_f3(vec2(u * 28.0, v * 8.0 - t * 7.2)) + 0.45 * lf_gn(vec2(u * 4.0 + 7.0, v * 2.2 - t * 1.98)), f2 = lf_n2raw(uv, t);
  L.n1 = clamp(0.81 + 1.6 * f1, 0.0, 1.0);                       // 잡음 1: 짧게 끊긴 줄
  L.n2 = clamp(0.72 + 1.5 * f2, 0.0, 1.0);                       // 잡음 2: 더 길게 늘인 줄
  L.adv = lf_adv(uv, t, f2);
  L.oth = lf_oth(uv, t, f2);
  float wisp = smoothstep(0.4, 0.9, L.n1 * L.n2) * smoothstep(0.7, 1.0, L.adv);
  L.mixed = min((0.16 + 0.84 * L.oth) * (0.82 + 0.18 * L.adv * L.adv) + 0.12 * wisp, 1.0);       // 셋이 다 밝은 곳만 흰 실오라기로 남음
  L.grad = min(lf_gradient(gTop), 1.0);
  float G = 1.5 * lf_gradient(gTop * 1.6);                            // 태울 때는 같은 그라데이션을 더 좁혀 씀
  vec2 pb = vec2(u * 8.0 + 13.0, v * 2.6 - t * 2.9);
  float nb = 0.5 + 0.5 * tanh(3.6 * (lf_gn(pb) * 0.55 + lf_gn(pb * vec2(2.4, 1.6) + 17.3) * 0.28 + lf_gn(pb * vec2(5.5, 2.7) + 31.7) * 0.17));
  L.burn = smoothstep(0.05, 0.32, clamp(1.0 - (1.0 - nb) / max(G, 1e-3), 0.0, 1.0)) * smoothstep(0.003, 0.03, G) * mix(0.6, 1.0, smoothstep(0.35, 0.8, L.n1))
    * mix(0.35, 1.0, smoothstep(-0.15, 0.1, lf_gn(vec2(u * 3.2 + 5.0, v * 0.6 - t * 0.5))));   // 컬러 번: 꼭대기는 얼룩진 흰 띠, 아래로 고드름
  L.added = clamp(L.mixed + L.burn, 0.0, 1.0);
  float m = abs(u - 0.5) * 2.0;
  L.mir = clamp(pow(m / 0.82, 4.5) * 0.97 + 0.03, 0.0, 1.0);       // 거울 그라데이션: 양옆이 희고 가운데가 접힌 듯 어두움
  L.scr = 1.0 - (1.0 - L.added) * (1.0 - L.mir);
  float bottom = smoothstep(0.74, 0.98, gBot + (L.adv - 0.8) * 0.5);
  float hl = clamp(1.0 - abs(L.n2 - 0.72) * 9.0, 0.0, 1.0) * smoothstep(0.4, 0.9, L.n1);                 // 얼룩의 테두리를 따라가는 가는 밝은 줄
  L.hi = clamp(1.0 - pow(1.0 - L.scr, 1.35) + hl * 0.15 + bottom * 1.3 + (L.mir + L.burn) * 0.3, 0.0, 1.3);   // 밝은 줄: 밝은 곳을 더 밝게. 1 을 넘는 곳(양옆·꼭대기·바닥)만 새하얗게
  float wob = lf_gn(vec2(u * 2.2 + 3.0, v * 2.6 - t * 1.0));
  L.opnA = clamp(0.33 + 0.8 * lf_fs(vec2(u * 10.0 + wob * 0.8 + 21.0, v * 1.6 - t * 0.8)), 0.0, 1.0);   // 살짝 구불거리는 띠
  L.opn = L.opnA * clamp(0.52 + 0.8 * lf_fs(vec2(u * 17.0 - wob * 1.1 + 55.0, v * 2.6 - t * 1.25)), 0.0, 1.0);
  float cm = 1.0 - smoothstep(0.58, 0.86, m);
  L.dodge = pow(clamp(cm / max(1.0 - L.opn * 2.6 - (L.n2 - 0.5) * 0.2, 0.05), 0.0, 1.0), 3.0);   // 컬러 닷지: 가운데는 꽉 차고 양옆은 잡음 따라 뜯김
  return L;
}
// 색 띠: 0 짙은 색 → 0.3 가운데 색 → 0.85 밝은 색 → 1 아주 밝은 색, 1 을 넘으면 흰색
vec3 lf_color(float h, vec3 deep, vec3 teal, vec3 light, vec3 bright) {
  vec3 c = mix(deep, teal, smoothstep(0.0, 0.3, h)); c = mix(c, light, smoothstep(0.35, 0.85, h)); c = mix(c, bright, smoothstep(0.8, 1.0, h)); return mix(c, vec3(0.92, 1.0, 0.98), smoothstep(1.0, 1.25, h));
}
`,ee=`
uniform float uTime, uDisp;
attribute vec2 aTB;
varying vec2 vUv, vTB; varying vec3 vN, vView;
${E}
void main() {
  vUv = uv; vTB = aTB;
  vec3 p = position;
  if (uDisp > 0.0) {   // 변위: 굵은 띠·가는 줄을 높이로 보고 면 밖으로 밀어냄, 꼭대기 턱은 울퉁불퉁
    float f2 = lf_n2raw(uv, uTime), lip = 1.0 - smoothstep(0.0, 0.24, aTB.x);
    float d = (lf_oth(uv, uTime, f2) - 0.65) * 0.16 + (lf_adv(uv, uTime, f2) - 0.9) * 0.04 + lip * lf_gn(vec2(uv.x * 6.0, uTime * 0.8)) * 0.12;
    p += normal * d * uDisp;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vN = normalize(normalMatrix * normal); vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`,te=`
uniform float uTime, uStep;
uniform vec3 uDeep, uTeal, uLight, uBright, uSun;
varying vec2 vUv, vTB; varying vec3 vN, vView;
${E}
vec3 gray(float g) { return mix(vec3(0.004, 0.006, 0.005), vec3(0.87, 0.96, 0.92), clamp(g, 0.0, 1.0)); }
void main() {
  vec2 uv = vUv; float t = uTime, s = uStep;
  vec3 outc; float outa = 1.0;
  if (s < 0.5) {            // 휜 판: 연보라 면에 가는 그물 선
    vec2 c = uv * vec2(56.0, 96.0), gl = abs(fract(c - 0.5) - 0.5) / fwidth(c);
    outc = mix(vec3(0.06, 0.03, 0.35), vec3(0.38, 0.27, 0.83), min(min(gl.x, gl.y), 1.0));
  } else if (s < 1.5) {     // UV 늘이기: 빨강 = 옆, 초록 = 흐르는 쪽 + 바둑판
    float ch = mod(floor(uv.x * 10.0) + floor(uv.y * 13.0), 2.0);
    outc = vec3((1.0 - uv.x) * 0.8, min(uv.y * 3.0, 1.0) * 0.72, 0.02) * mix(0.72, 1.0, ch);
  } else {
    LF L = lf_layers(uv, vTB.x, vTB.y, t);
    vec3 col = lf_color(L.hi, uDeep, uTeal, uLight, uBright);
    if (s < 2.5) outc = gray(L.n1);
    else if (s < 3.5) outc = gray(L.n2);
    else if (s < 4.5) outc = gray(L.adv);
    else if (s < 5.5) outc = gray(L.oth);
    else if (s < 6.5) outc = gray(L.mixed);
    else if (s < 7.5) outc = gray(L.grad);
    else if (s < 8.5) outc = gray(L.burn);
    else if (s < 9.5) outc = gray(L.added);
    else if (s < 10.5) outc = gray(L.mir);
    else if (s < 11.5) outc = gray(L.scr);
    else if (s < 12.5) outc = gray(L.hi);
    else if (s < 13.5) outc = col;
    else if (s < 14.5) outc = gray(L.opn);
    else if (s < 15.5) outc = gray(L.dodge);
    else {
      outc = col; outa = L.dodge * mix(0.62, 0.96, smoothstep(0.25, 1.0, L.hi));   // 흰 물거품은 꽉 차고 짙은 물은 살짝 비침
      if (s > 16.5) {       // 노멀: 밝기를 높이로 보고 기울기를 구해 가는 반짝임 줄
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        float hgt = L.scr * 0.6 + L.oth * 0.7;
        vec2 g2 = clamp(vec2(dFdx(hgt), dFdy(hgt)) / max(fwidth(uv.y) * 50.0, 1e-4), -1.8, 1.8);
        vec3 pn = normalize(n + vec3(-g2 * 0.7, 0.0)), v = normalize(vView), h = normalize(normalize(uSun) + v);
        float spec = pow(max(dot(pn, h), 0.0), 18.0), lam = mix(0.76 + 0.3 * max(dot(pn, normalize(uSun)), 0.0), 1.0, smoothstep(0.75, 1.0, L.hi));
        outc = col * lam + vec3(0.8, 1.0, 0.95) * (spec * 0.6 + smoothstep(0.5, 1.6, length(g2)) * 0.3);
      }
    }
  }
  gl_FragColor = vec4(outc, outa);
  #include <colorspace_fragment>
}`,D=`
uniform float uDepth; uniform vec2 uC;
attribute float aK, aTh;
varying vec3 vP, vN, vView; varying float vK, vTh;
void main() {
  vK = aK; vTh = aTh; vec3 p = position;
  float r = length(p.xz - uC);
  p.y -= uDepth * 0.4 * exp(-pow(r / 0.75, 1.6));   // 깊이: 떨어지는 자리가 움푹
  vP = p; vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * vec3(0.0, 1.0, 0.0)); vView = -mv.xyz; gl_Position = projectionMatrix * mv;
}`,O=`
uniform float uTime, uWire, uSplit, uRings, uSegs; uniform vec3 uDeep, uTeal, uLight, uBright, uSun; uniform vec2 uC;
varying vec3 vP, vN, vView; varying float vK, vTh;
${E}
void main() {
  if (uSplit > 0.5 && vP.z < uC.y) discard;        // 가르기: 폭포 앞쪽 반만 남김
  vec2 d = vP.xz - uC; float r = length(d), th = atan(d.y, d.x), t = uTime;
  vec3 col;
  if (uWire > 0.5) {          // 일그러진 원판: 회색 면 + 부채꼴 그물 선(가운데가 촘촘)
    vec2 c = vec2(vK * uRings, vTh * uSegs), gl = abs(fract(c - 0.5) - 0.5) / fwidth(c);
    float line = 1.0 - min(min(gl.x, gl.y), 1.0);
    vec3 fn = normalize(cross(dFdx(vP), dFdy(vP))); if (fn.y < 0.0) fn = -fn;
    col = mix(vec3(0.33), vec3(0.22, 0.16, 0.75), clamp(line * 0.85 + 0.5 * exp(-r * 2.6), 0.0, 1.0));
    col *= 0.55 + 0.45 * clamp(dot(fn, normalize(vec3(0.35, 0.9, 0.25))), 0.0, 1.0);
  } else {                    // 웅덩이 물: 떨어진 자리에서 바깥으로 퍼지는 줄기 + 흰 거품 무늬 + 흰 테두리
    float f2 = lf_f2(vec2(th * 2.2 + 3.0, r * 1.3 - t * 0.5));
    float streak = lf_f2(vec2(th * 9.0 + f2 * 1.6, r * 0.7 - t * 0.55));
    float band = lf_f2(vec2(th * 2.6 + 9.0 + f2, r * 0.6 - t * 0.3));
    float cells = lf_f3(vP.xz * 1.9 + vec2(f2, band) * 1.1 + vec2(0.0, t * 0.12));
    float h = clamp(0.5 + 1.5 * band + 0.9 * streak, 0.0, 1.0) * mix(0.25, 1.0, smoothstep(0.1, 1.0, r));   // 떨어지는 자리는 짙게
    float foam = smoothstep(0.3, 1.0, 1.0 - abs(cells) * 3.2) * smoothstep(0.35, 1.1, r) * (0.25 + 0.75 * clamp(0.5 + 2.0 * band, 0.0, 1.0));
    vec2 fp = vP.xz - (uC + vec2(-0.25, 1.15));    // 앞쪽에서 부글거리는 흰 자리
    float froth = smoothstep(0.8, 0.1, length(fp * vec2(1.0, 1.4))) * smoothstep(-0.12, 0.2, lf_f3(vP.xz * 7.0 + vec2(0.0, t * 0.8)));
    float rim = smoothstep(0.96, 0.992, vK + 0.03 * lf_gn(vec2(th * 6.0, 1.0))) + (1.0 - smoothstep(0.015, 0.05, vP.z - uC.y)) * smoothstep(0.75, 1.0, abs(d.x));
    h = clamp(h * 0.3 + foam * 0.5 + froth * 1.3 + rim * 1.3, 0.0, 1.3);
    col = lf_color(h, uDeep, uTeal, uLight, uBright);
    vec3 n = normalize(vN + vec3(dFdx(h), 0.0, dFdy(h)) * 6.0), v = normalize(vView), hh = normalize(normalize(uSun) + v);
    col = col * (0.8 + 0.2 * max(dot(n, normalize(uSun)), 0.0)) + pow(max(dot(n, hh), 0.0), 40.0) * 0.4;
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;function ne(e,t,n,i=72,a=120){let o=n*Math.PI/2,s=o+(t-n),l=[],u=[],d=[],f=[],p=[];for(let r=0;r<=a;r++)for(let c=0;c<=i;c++){let p=c/i,m=r/a*s,h=(p-.5)*e,g,_,v,y;if(m<o){let e=m/n;_=-n+n*Math.sin(e),g=t-n+n*Math.cos(e),v=Math.cos(e),y=Math.sin(e)}else _=0,g=t-n-(m-o),v=0,y=1;l.push(h,g,_),u.push(0,v,y),d.push(p,r/a),f.push(r/a,r/a)}for(let e=0;e<a;e++)for(let t=0;t<i;t++){let n=e*(i+1)+t,r=n+1,a=n+i+1,o=a+1;p.push(n,a,r,r,a,o)}let m=new c;return m.setAttribute(`position`,new r(l,3)),m.setAttribute(`normal`,new r(u,3)),m.setAttribute(`uv`,new r(d,2)),m.setAttribute(`aTB`,new r(f,2)),m.setIndex(p),m}var k=22,A=72;function re(e,t){let n=e=>t*(1+.5*Math.max(0,Math.sin(e))**1.5)*(1+.1*Math.sin(2*e+.7)+.08*Math.sin(3*e+2.1)+.05*Math.sin(5*e+.3)+.03*Math.sin(9*e+1)),i=[],a=[],o=[],s=[];for(let t=0;t<=k;t++)for(let r=0;r<=A;r++){let s=r/A*Math.PI*2,c=(t/k)**1.5*n(s);i.push(e[0]+Math.cos(s)*c,0,e[1]+Math.sin(s)*c),a.push(t/k),o.push(r/A)}for(let e=0;e<k;e++)for(let t=0;t<A;t++){let n=e*73+t,r=n+1,i=n+A+1,a=i+1;s.push(n,i,r,r,i,a)}let l=new c;return l.setAttribute(`position`,new r(i,3)),l.setAttribute(`aK`,new r(a,1)),l.setAttribute(`aTh`,new r(o,1)),l.setIndex(s),l}function j(e,t,r=30){let a=document.createElement(`canvas`);a.width=a.height=128;let o=a.getContext(`2d`),s=t,c=()=>(s=s*16807%2147483647)/2147483647;for(let t=0;t<e;t++){let e=c()*6.283,t=Math.sqrt(c())*r,n=64+Math.cos(e)*t*1.15,i=64+Math.sin(e)*t*.8,a=6+c()*12,s=o.createRadialGradient(n,i,0,n,i,a);s.addColorStop(0,`rgba(255,255,255,0.6)`),s.addColorStop(.55,`rgba(255,255,255,0.4)`),s.addColorStop(.85,`rgba(255,255,255,0.1)`),s.addColorStop(1,`rgba(255,255,255,0)`),o.fillStyle=s,o.fillRect(0,0,128,128)}let l=new n(a);return l.colorSpace=i,l}var M=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)},ie={deep:`#2a7568`,teal:`#4fbfae`,light:`#86ecdc`,bright:`#dafff7`},N={deep:`#3f6a63`,teal:`#5d8e86`,light:`#8ebcb7`,bright:`#b4d9d5`},P=(e,t=N)=>Object.fromEntries([`deep`,`teal`,`light`,`bright`].map(n=>[n,new a(e[n]??t[n])]));function F(n={}){let r=n.width??1.6,i=n.height??2.5,E=n.bend??.45,F=P(n,ie),I=P(n,N),L=F.deep.clone(),R=F.teal.clone(),ae=F.light.clone(),oe=F.bright.clone(),se=new f(.5,.8,.6),z=new d,B={uTime:{value:0},uStep:{value:_},uDisp:{value:1},uDeep:{value:L},uTeal:{value:R},uLight:{value:ae},uBright:{value:oe},uSun:{value:se}},V=new o(ne(r,i,E),new p({vertexShader:ee,fragmentShader:te,uniforms:B,side:2,transparent:!0,depthWrite:!1}));V.position.y=-.22,V.renderOrder=2,z.add(V);let H=[0,-.02],U=1.7,W={uTime:B.uTime,uWire:{value:0},uSplit:{value:1},uDepth:{value:1},uRings:{value:k},uSegs:{value:A},uC:{value:new l(H[0],H[1])},uDeep:{value:new a(`#33625d`)},uTeal:{value:I.teal},uLight:{value:I.light},uBright:{value:I.bright},uSun:B.uSun},G=new o(re(H,U),new p({vertexShader:D,fragmentShader:O,uniforms:W,side:2}));G.renderOrder=1,z.add(G);let K=2600,q=1700,J=new Float32Array(K*3),ce=new Float32Array(K),le=new Float32Array(K),Y=new c;for(let e=0;e<K;e++){let t=e<q;ce[e]=t?.03+M(e,9)*.07:.015+M(e,9)**2*.05,le[e]=t?.55:.9}Y.setAttribute(`position`,new e(J,3)),Y.setAttribute(`aSize`,new e(ce,1)),Y.setAttribute(`aAlpha`,new e(le,1));let X=new t(Y,new p({transparent:!0,depthWrite:!1,uniforms:{uPx:{value:600}},vertexShader:`attribute float aSize, aAlpha; uniform float uPx; varying float vA; void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uPx / -mv.z; }`,fragmentShader:`varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.95, 1.0, 1.0), smoothstep(1.0, 0.3, d) * vA); }`}));X.renderOrder=4,X.frustumCulled=!1,z.add(X);let ue=(e,t,n)=>{let r=new d;for(let i=0;i<e;i++){let e=new m(new s({map:t,transparent:!0,depthWrite:!1,color:`#f2fcff`}));e.renderOrder=n,r.add(e)}return z.add(r),r},de=ue(44,j(40,7,30),5),Z=ue(84,j(46,91,36),6),fe=2.15,Q=new o(new u(fe,2.26,128,1,0,Math.PI),new p({transparent:!0,depthWrite:!1,side:2,uniforms:{uR:{value:new l(fe,.10999999999999988)}},vertexShader:`varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`uniform vec2 uR; varying vec2 vP; void main(){ float r = (length(vP) - uR.x) / uR.y; vec3 c = clamp(abs(mod((1.0 - r) * 4.6 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); float a = smoothstep(0.0, 0.3, r) * smoothstep(1.0, 0.7, r) * smoothstep(1.12, 1.35, vP.y); gl_FragColor = vec4(mix(vec3(1.0), c, 0.8), a * 0.32); }`}));Q.position.set(0,-1.1,-.35),Q.renderOrder=0,z.add(Q);let $=h.length-1;function pe(e){$=Math.max(0,Math.min(h.length-1,e)),B.uStep.value=Math.min($,_),B.uDisp.value=+($>=_);let t=$>=b?I:F;L.copy(t.deep),R.copy(t.teal),ae.copy(t.light),oe.copy(t.bright);let n=$>=g;V.material.transparent!==n&&(V.material.transparent=n,V.material.depthWrite=!n,V.material.needsUpdate=!0);let r=$===v||$===y,i=$>=x&&$<=C,a=$>=w;V.visible=!r&&!i,G.visible=r||$===b||a,W.uWire.value=+!!r,W.uSplit.value=$===v?0:1,W.uDepth.value=$===v?0:1,X.visible=$===x||a,de.visible=$===S||a,Z.visible=$===C||a,Q.visible=$>=T}function me(e,t){B.uTime.value=e,t&&(X.material.uniforms.uPx.value=t*1.9);for(let t=0;t<K;t++){let n=t<q,i=(n?.45:.55)+M(t,1)*(n?.6:.75),a=(e/i+M(t,2))%1*i,o=(M(t,3)+M(t,7)+M(t,8)-1.5)*r*(n?.5:.7),s=M(t,4)*Math.PI-Math.PI/2,c=n?.1+M(t,5)*.7:.3+M(t,5)**2*2.4,l=n?.4+M(t,6)*1.3:.5+M(t,6)**2*2.8;J[t*3]=o+Math.sin(s)*c*a*.9,J[t*3+1]=Math.max(-.05,.03+M(t,11)*.12+l*a-3.4*a*a),J[t*3+2]=H[1]+.12+M(t,10)*.3+Math.cos(s)*c*a*.8}Y.attributes.position.needsUpdate=!0;let n=(t,n,i,a,o,s,c)=>t.children.forEach((t,l)=>{let u=(e/(i*(.8+M(l,n)*.5))+M(l,n+1))%1,d=1-(1-u)*(1-u),f=(M(l,n+2)+M(l,n+8)-1)*r*s,p=H[1]+.15+M(l,n+3)*.5*s;t.position.set(f*(1+d*.3),.12+d*o*(.5+M(l,n+4)*.8),p+d*.3);let m=a*(.6+d*.8)*(.7+M(l,n+5)*.6);t.scale.set(m*1.2,m,1),t.material.opacity=Math.sin(Math.PI*Math.min(1,u*1.1))*c,t.material.rotation=M(l,n+6)*6.28+e*.2*(M(l,n+7)-.5)});n(de,10,1.5,.66,.26,.4,.85),n(Z,30,2.4,1,.5,.75,.58)}return pe($),me(0),{group:z,sheet:V,pool:G,setStep:pe,update:me,get step(){return $},size:{W:r,H:i,pool:U}}}function I(e){let{path:t,len:n,halfWidth:i}=e,a=e.unit??4,s=e.step??.08,l=e.cols??28,u=e.over??1.4,d=e.y??.03,m=e.speed??.7,{deep:h,teal:g,light:v,bright:y}=P(e),b=Math.ceil(n/s)+1,x=[],S=[],C=[],w=[],T=[];for(let r=0;r<b;r++){let o=r/(b-1)*n,s=t(o),c=t(Math.max(0,o-.05)),f=t(Math.min(n,o+.05)),p=f[0]-c[0],m=f[1]-c[1],h=Math.hypot(p,m)||1;p/=h,m/=h;let g=i(o)*u,_=e.t0??0,v=e.tail??0;for(let e=0;e<=l;e++){let t=e/l,r=(t*2-1)*g;x.push(s[0]-m*r,d+(s[2]??0),s[1]+p*r),S.push(0,1,0),C.push(t,(o+_)/a),w.push((o+_)/a,1-(n-o+v)/a)}if(r)for(let e=0;e<l;e++){let t=(r-1)*(l+1)+e,n=t+1,i=t+l+1,a=i+1;T.push(t,n,i,n,a,i)}}let E=new c;E.setAttribute(`position`,new r(x,3)),E.setAttribute(`normal`,new r(S,3)),E.setAttribute(`uv`,new r(C,2)),E.setAttribute(`aTB`,new r(w,2)),E.setIndex(T);let D={uTime:{value:0},uStep:{value:e.stage??_},uDisp:{value:e.disp??.35},uDeep:{value:h},uTeal:{value:g},uLight:{value:v},uBright:{value:y},uSun:{value:new f(...e.sunDir??[.5,.8,.6])}},O=new o(E,new p({vertexShader:ee,fragmentShader:te,uniforms:D,side:2,transparent:!0,depthWrite:!1}));return O.renderOrder=2,O.frustumCulled=!1,{mesh:O,uniforms:D,update(e){D.uTime.value=e*m/(.9*a)}}}export{I as n,F as t};