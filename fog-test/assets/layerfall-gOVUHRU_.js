import*as e from"three";var t=[[`bended plane`,`휜 판`,1],[`stretch UVs`,`UV 늘이기`,1],[`noise 1`,`잡음 1`,1],[`noise 2`,`잡음 2`,1],[`advect`,`밀기`,1],[`repeat with another pattern`,`다른 무늬로 반복`,1],[`blend with noise 1`,`잡음 1 과 섞기`,1],[`gradient`,`그라데이션`,1],[`blend with noise (burn)`,`잡음으로 태우기`,1],[`add`,`더하기`,1],[`mirrored gradient`,`거울 그라데이션`,1],[`blend screen`,`스크린으로 섞기`,1],[`add highlights`,`밝은 줄 더하기`,1],[``,`색 입히기`,0],[`opacity noise`,`덮는 정도 잡음`,1],[`blend dodge`,`닷지로 섞기`,1],[``,`투명하게`,0],[`normal`,`노멀(빛 반짝임)`,1],[`displacement`,`변위(울퉁불퉁)`,1],[`deformed disk`,`일그러진 원판`,1],[`split and add depth`,`반으로 가르고 깊이`,1],[``,`웅덩이 물`,0],[`splashes`,`물보라`,1],[`foam 1`,`거품 1`,1],[`foam 2`,`거품 2`,1],[``,`모두 합치기`,0],[`rainbow!!`,`무지개`,1]],n=16,r=18,i=19,a=20,o=21,s=22,c=23,l=24,u=25,d=26,f=`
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
`,p=`
uniform float uTime, uDisp;
attribute vec2 aTB;
varying vec2 vUv, vTB; varying vec3 vN, vView;
${f}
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
}`,m=`
uniform float uTime, uStep;
uniform vec3 uDeep, uTeal, uLight, uBright, uSun;
varying vec2 vUv, vTB; varying vec3 vN, vView;
${f}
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
}`,h=`
uniform float uDepth; uniform vec2 uC;
attribute float aK, aTh;
varying vec3 vP, vN, vView; varying float vK, vTh;
void main() {
  vK = aK; vTh = aTh; vec3 p = position;
  float r = length(p.xz - uC);
  p.y -= uDepth * 0.4 * exp(-pow(r / 0.75, 1.6));   // 깊이: 떨어지는 자리가 움푹
  vP = p; vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * vec3(0.0, 1.0, 0.0)); vView = -mv.xyz; gl_Position = projectionMatrix * mv;
}`,g=`
uniform float uTime, uWire, uSplit, uRings, uSegs; uniform vec3 uDeep, uTeal, uLight, uBright, uSun; uniform vec2 uC;
varying vec3 vP, vN, vView; varying float vK, vTh;
${f}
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
}`;function _(t,n,r,i=72,a=120){let o=r*Math.PI/2,s=o+(n-r),c=[],l=[],u=[],d=[],f=[];for(let e=0;e<=a;e++)for(let f=0;f<=i;f++){let p=f/i,m=e/a*s,h=(p-.5)*t,g,_,v,y;if(m<o){let e=m/r;_=-r+r*Math.sin(e),g=n-r+r*Math.cos(e),v=Math.cos(e),y=Math.sin(e)}else _=0,g=n-r-(m-o),v=0,y=1;c.push(h,g,_),l.push(0,v,y),u.push(p,e/a),d.push(e/a,e/a)}for(let e=0;e<a;e++)for(let t=0;t<i;t++){let n=e*(i+1)+t,r=n+1,a=n+i+1,o=a+1;f.push(n,a,r,r,a,o)}let p=new e.BufferGeometry;return p.setAttribute(`position`,new e.Float32BufferAttribute(c,3)),p.setAttribute(`normal`,new e.Float32BufferAttribute(l,3)),p.setAttribute(`uv`,new e.Float32BufferAttribute(u,2)),p.setAttribute(`aTB`,new e.Float32BufferAttribute(d,2)),p.setIndex(f),p}var v=22,y=72;function b(t,n){let r=e=>n*(1+.5*Math.max(0,Math.sin(e))**1.5)*(1+.1*Math.sin(2*e+.7)+.08*Math.sin(3*e+2.1)+.05*Math.sin(5*e+.3)+.03*Math.sin(9*e+1)),i=[],a=[],o=[],s=[];for(let e=0;e<=v;e++)for(let n=0;n<=y;n++){let s=n/y*Math.PI*2,c=(e/v)**1.5*r(s);i.push(t[0]+Math.cos(s)*c,0,t[1]+Math.sin(s)*c),a.push(e/v),o.push(n/y)}for(let e=0;e<v;e++)for(let t=0;t<y;t++){let n=e*73+t,r=n+1,i=n+y+1,a=i+1;s.push(n,i,r,r,i,a)}let c=new e.BufferGeometry;return c.setAttribute(`position`,new e.Float32BufferAttribute(i,3)),c.setAttribute(`aK`,new e.Float32BufferAttribute(a,1)),c.setAttribute(`aTh`,new e.Float32BufferAttribute(o,1)),c.setIndex(s),c}function x(t,n,r=30){let i=document.createElement(`canvas`);i.width=i.height=128;let a=i.getContext(`2d`),o=n,s=()=>(o=o*16807%2147483647)/2147483647;for(let e=0;e<t;e++){let e=s()*6.283,t=Math.sqrt(s())*r,n=64+Math.cos(e)*t*1.15,i=64+Math.sin(e)*t*.8,o=6+s()*12,c=a.createRadialGradient(n,i,0,n,i,o);c.addColorStop(0,`rgba(255,255,255,0.6)`),c.addColorStop(.55,`rgba(255,255,255,0.4)`),c.addColorStop(.85,`rgba(255,255,255,0.1)`),c.addColorStop(1,`rgba(255,255,255,0)`),a.fillStyle=c,a.fillRect(0,0,128,128)}let c=new e.CanvasTexture(i);return c.colorSpace=e.SRGBColorSpace,c}var S=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)},C={deep:`#2a7568`,teal:`#4fbfae`,light:`#86ecdc`,bright:`#dafff7`},w={deep:`#3f6a63`,teal:`#5d8e86`,light:`#8ebcb7`,bright:`#b4d9d5`},T=(t,n=w)=>Object.fromEntries([`deep`,`teal`,`light`,`bright`].map(r=>[r,new e.Color(t[r]??n[r])]));function E(f={}){let E=f.width??1.6,D=f.height??2.5,ee=f.bend??.45,O=T(f,C),k=T(f,w),A=O.deep.clone(),j=O.teal.clone(),M=O.light.clone(),N=O.bright.clone(),te=new e.Vector3(.5,.8,.6),P=new e.Group,F={uTime:{value:0},uStep:{value:r},uDisp:{value:1},uDeep:{value:A},uTeal:{value:j},uLight:{value:M},uBright:{value:N},uSun:{value:te}},I=new e.Mesh(_(E,D,ee),new e.ShaderMaterial({vertexShader:p,fragmentShader:m,uniforms:F,side:e.DoubleSide,transparent:!0,depthWrite:!1}));I.position.y=-.22,I.renderOrder=2,P.add(I);let L=[0,-.02],R=1.7,z={uTime:F.uTime,uWire:{value:0},uSplit:{value:1},uDepth:{value:1},uRings:{value:v},uSegs:{value:y},uC:{value:new e.Vector2(L[0],L[1])},uDeep:{value:new e.Color(`#33625d`)},uTeal:{value:k.teal},uLight:{value:k.light},uBright:{value:k.bright},uSun:F.uSun},B=new e.Mesh(b(L,R),new e.ShaderMaterial({vertexShader:h,fragmentShader:g,uniforms:z,side:e.DoubleSide}));B.renderOrder=1,P.add(B);let V=2600,H=1700,U=new Float32Array(V*3),W=new Float32Array(V),G=new Float32Array(V),K=new e.BufferGeometry;for(let e=0;e<V;e++){let t=e<H;W[e]=t?.03+S(e,9)*.07:.015+S(e,9)**2*.05,G[e]=t?.55:.9}K.setAttribute(`position`,new e.BufferAttribute(U,3)),K.setAttribute(`aSize`,new e.BufferAttribute(W,1)),K.setAttribute(`aAlpha`,new e.BufferAttribute(G,1));let q=new e.Points(K,new e.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{uPx:{value:600}},vertexShader:`attribute float aSize, aAlpha; uniform float uPx; varying float vA; void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uPx / -mv.z; }`,fragmentShader:`varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.95, 1.0, 1.0), smoothstep(1.0, 0.3, d) * vA); }`}));q.renderOrder=4,q.frustumCulled=!1,P.add(q);let J=(t,n,r)=>{let i=new e.Group;for(let a=0;a<t;a++){let t=new e.Sprite(new e.SpriteMaterial({map:n,transparent:!0,depthWrite:!1,color:`#f2fcff`}));t.renderOrder=r,i.add(t)}return P.add(i),i},Y=J(44,x(40,7,30),5),X=J(84,x(46,91,36),6),Z=2.15,Q=new e.Mesh(new e.RingGeometry(Z,2.26,128,1,0,Math.PI),new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,uniforms:{uR:{value:new e.Vector2(Z,.10999999999999988)}},vertexShader:`varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`uniform vec2 uR; varying vec2 vP; void main(){ float r = (length(vP) - uR.x) / uR.y; vec3 c = clamp(abs(mod((1.0 - r) * 4.6 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); float a = smoothstep(0.0, 0.3, r) * smoothstep(1.0, 0.7, r) * smoothstep(1.12, 1.35, vP.y); gl_FragColor = vec4(mix(vec3(1.0), c, 0.8), a * 0.32); }`}));Q.position.set(0,-1.1,-.35),Q.renderOrder=0,P.add(Q);let $=t.length-1;function ne(e){$=Math.max(0,Math.min(t.length-1,e)),F.uStep.value=Math.min($,r),F.uDisp.value=+($>=r);let f=$>=o?k:O;A.copy(f.deep),j.copy(f.teal),M.copy(f.light),N.copy(f.bright);let p=$>=n;I.material.transparent!==p&&(I.material.transparent=p,I.material.depthWrite=!p,I.material.needsUpdate=!0);let m=$===i||$===a,h=$>=s&&$<=l,g=$>=u;I.visible=!m&&!h,B.visible=m||$===o||g,z.uWire.value=+!!m,z.uSplit.value=$===i?0:1,z.uDepth.value=$===i?0:1,q.visible=$===s||g,Y.visible=$===c||g,X.visible=$===l||g,Q.visible=$>=d}function re(e,t){F.uTime.value=e,t&&(q.material.uniforms.uPx.value=t*1.9);for(let t=0;t<V;t++){let n=t<H,r=(n?.45:.55)+S(t,1)*(n?.6:.75),i=(e/r+S(t,2))%1*r,a=(S(t,3)+S(t,7)+S(t,8)-1.5)*E*(n?.5:.7),o=S(t,4)*Math.PI-Math.PI/2,s=n?.1+S(t,5)*.7:.3+S(t,5)**2*2.4,c=n?.4+S(t,6)*1.3:.5+S(t,6)**2*2.8;U[t*3]=a+Math.sin(o)*s*i*.9,U[t*3+1]=Math.max(-.05,.03+S(t,11)*.12+c*i-3.4*i*i),U[t*3+2]=L[1]+.12+S(t,10)*.3+Math.cos(o)*s*i*.8}K.attributes.position.needsUpdate=!0;let n=(t,n,r,i,a,o,s)=>t.children.forEach((t,c)=>{let l=(e/(r*(.8+S(c,n)*.5))+S(c,n+1))%1,u=1-(1-l)*(1-l),d=(S(c,n+2)+S(c,n+8)-1)*E*o,f=L[1]+.15+S(c,n+3)*.5*o;t.position.set(d*(1+u*.3),.12+u*a*(.5+S(c,n+4)*.8),f+u*.3);let p=i*(.6+u*.8)*(.7+S(c,n+5)*.6);t.scale.set(p*1.2,p,1),t.material.opacity=Math.sin(Math.PI*Math.min(1,l*1.1))*s,t.material.rotation=S(c,n+6)*6.28+e*.2*(S(c,n+7)-.5)});n(Y,10,1.5,.66,.26,.4,.85),n(X,30,2.4,1,.5,.75,.58)}return ne($),re(0),{group:P,sheet:I,pool:B,setStep:ne,update:re,get step(){return $},size:{W:E,H:D,pool:R}}}function D(t){let{path:n,len:i,halfWidth:a}=t,o=t.unit??4,s=t.step??.08,c=t.cols??28,l=t.over??1.4,u=t.y??.03,d=t.speed??.7,{deep:f,teal:h,light:g,bright:_}=T(t),v=Math.ceil(i/s)+1,y=[],b=[],x=[],S=[],C=[];for(let e=0;e<v;e++){let r=e/(v-1)*i,s=n(r),d=n(Math.max(0,r-.05)),f=n(Math.min(i,r+.05)),p=f[0]-d[0],m=f[1]-d[1],h=Math.hypot(p,m)||1;p/=h,m/=h;let g=a(r)*l,_=t.t0??0,w=t.tail??0;for(let e=0;e<=c;e++){let t=e/c,n=(t*2-1)*g;y.push(s[0]-m*n,u+(s[2]??0),s[1]+p*n),b.push(0,1,0),x.push(t,(r+_)/o),S.push((r+_)/o,1-(i-r+w)/o)}if(e)for(let t=0;t<c;t++){let n=(e-1)*(c+1)+t,r=n+1,i=n+c+1,a=i+1;C.push(n,r,i,r,a,i)}}let w=new e.BufferGeometry;w.setAttribute(`position`,new e.Float32BufferAttribute(y,3)),w.setAttribute(`normal`,new e.Float32BufferAttribute(b,3)),w.setAttribute(`uv`,new e.Float32BufferAttribute(x,2)),w.setAttribute(`aTB`,new e.Float32BufferAttribute(S,2)),w.setIndex(C);let E={uTime:{value:0},uStep:{value:t.stage??r},uDisp:{value:t.disp??.35},uDeep:{value:f},uTeal:{value:h},uLight:{value:g},uBright:{value:_},uSun:{value:new e.Vector3(...t.sunDir??[.5,.8,.6])}},D=new e.Mesh(w,new e.ShaderMaterial({vertexShader:p,fragmentShader:m,uniforms:E,side:e.DoubleSide,transparent:!0,depthWrite:!1}));return D.renderOrder=2,D.frustumCulled=!1,{mesh:D,uniforms:E,update(e){E.uTime.value=e*d/(.9*o)}}}export{E as n,D as r,t};