import{Dt as e,Qi as t,U as n,Wr as r,ar as i,ir as a,jr as o,or as s,pa as c,qt as l,ro as u,sn as d,ta as f}from"./three.core-CVy_Bt7O.js";var p=`
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float valueNoise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }
float noise2(vec2 p) { return valueNoise(p) * 0.65 + valueNoise(p * 2.13 + 17.0) * 0.35; }
float ringNoise(float u, float scale, float s) { float a = u * 6.2832; return noise2(vec2(cos(a), sin(a)) * scale + s); }
`,m=`
${p}
uniform int uShape; uniform float uAge, uSize, uStrength, uSeed;
varying float vTear; varying vec2 vUv;
void main() {
  float t = clamp(uAge, 0.0, 1.0), u = uv.x, v = uv.y;
  vec3 P;
  if (uShape == 0) {   // 왕관: 빠르게 솟았다가 잠깐 머물고 떨어짐
    float a = u * 6.2832;
    float up = smoothstep(0.0, 0.22, t) * (1.0 - smoothstep(0.4, 1.0, t));
    float spikes = 0.35 + 1.1 * ringNoise(u, 2.2, uSeed);
    float h = uSize * (0.6 + 0.9 * uStrength) * up * spikes;
    float r = uSize * (0.3 + 0.7 * sqrt(t)) + v * h * 0.6 * (0.6 + 0.4 * t);
    r += v * v * h * 0.25;
    P = vec3(cos(a) * r, v * h, sin(a) * r);
    vTear = smoothstep(0.25, 1.0, t) * 1.05 + v * 0.35 * t;
  } else {             // 물 위에 퍼지는 거품 고리
    float a = u * 6.2832;
    float outer = uSize * (0.5 + 1.5 * sqrt(t));
    float width = uSize * (0.45 - 0.25 * t) * (0.7 + 0.6 * ringNoise(u, 1.7, uSeed + 5.0));
    float r = outer - width * (1.0 - v);
    P = vec3(cos(a) * r, 0.04 * uSize, sin(a) * r);
    vTear = t * 0.95 + abs(v - 0.5) * 0.5;
  }
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.0);
}`,h=`
${p}
uniform int uShape; uniform float uSeed; uniform vec3 uColor, uFoot;
varying float vTear; varying vec2 vUv;
void main() {
  float a = vUv.x * 6.2832;
  float n = noise2(vec2(cos(a), sin(a)) * 3.0 + vec2(vUv.y * 2.5, uSeed));
  if (n < vTear) discard;
  float foot = uShape == 1 ? 1.0 : smoothstep(0.0, 0.45, vUv.y);
  vec3 c = mix(uFoot, uColor, foot);
  if (!gl_FrontFacing) c = mix(c, uFoot, 0.45);
  c += vec3(0.06) * (1.0 - smoothstep(0.0, 0.06, n - vTear));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,g=(e,t)=>new o(1,1,e,t);function _(o,p,_={}){let y=o.scale,b={crownSize:(_.crownSize??1.2)*y,crownTime:_.crownTime??.9,drops:_.drops??[24,140],height:(_.height??3)*y,width:_.width??.6,spawnRadius:(_.spawnRadius??.5)*y,dropSize:(_.dropSize??.12)*y,gravity:9.8*(_.gravityScale??y),drag:.6,shrinkStart:.5,sink:.3*y,minSpeed:(_.minSpeed??1)*y,fullSpeed:(_.fullSpeed??6)*y,reach:.6*y,cooldown:.35},x=new n().setRGB(.96,1,1,t),S=new n().setRGB(.55,.92,.95,t),C=new l;C.name=`Splashes`,p.add(C);let w=(e,t,n)=>{let r=new i(g(t,n),new f({vertexShader:m,fragmentShader:h,side:2,uniforms:{uShape:{value:e},uAge:{value:1},uSize:{value:1},uStrength:{value:1},uSeed:{value:0},uColor:{value:x},uFoot:{value:S}}}));return r.frustumCulled=!1,r.visible=!1,r.userData.age=1,r.userData.noLine=!0,C.add(r),r},T=[0,1,2].map(()=>w(0,32,6)),E=[0,1,2].map(()=>w(1,40,2)),D=_.maxDrops??400,O=new d(new c(.5,8,4),new s({color:16777215}),D);O.instanceMatrix.setUsage(e),O.count=0,O.frustumCulled=!1,O.userData.noLine=!0,C.add(O);let k=[],A=[],j=Math.random;function M(e,t,n,r){k.length>=D&&k.shift(),k.push({p:e.clone(),v:t.clone(),size:n,age:0,life:Math.max(r,.05),surf:e.y,shade:1-j()*.08})}function N(e,t,n,r,i,a){let o=b.height*(.25+.75*i);for(let s=0;s<r;s++){let r=j()*Math.PI*2,s=new u(Math.cos(r),0,Math.sin(r)),c=j(),l=Math.sqrt(2*b.gravity*o)*(.35+.65*Math.sqrt(c)),d=s.clone().multiplyScalar(l*b.width*(.5+j()*.8)).add(new u(0,l,0));a&&d.add(a),M(new u(e,n,t).addScaledVector(s,b.spawnRadius*(.6+j()*.4)),d,b.dropSize*(1.8+-1.35*c)*(.7+.5*i),.45+j()*.55)}}function P(e,t,n,r,i,a){let o=e[0];for(let t of e)t.userData.age>o.userData.age&&(o=t);o.userData.age=0,o.position.set(t,n,r),o.rotation.y=j()*Math.PI*2;let s=o.material.uniforms;s.uSize.value=i,s.uStrength.value=a,s.uSeed.value=j()*50,s.uAge.value=0,o.visible=!0}let F=[],I={group:C,splash(e,t,n=1,r=null){n=Math.min(1,Math.max(0,n));let i=o.getHeight(e,t,2);N(e,t,i,Math.round(b.drops[0]+(b.drops[1]-b.drops[0])*n),n,r);let a=b.crownSize*(.45+.55*n);P(T,e,i,t,a,n),P(E,e,i,t,a,n),A.push({x:e,y:i,z:t,t:.14,k:n})},watch(e){let t={obj:e,depth:null,wait:0,prev:null};return F.push(t),t},unwatch(e){let t=F.indexOf(e);t>=0&&F.splice(t,1)},update(e){if(e<=0)return;for(let t of F){let n=t.obj.getWorldPosition(new u);t.wait-=e;let r=o.getHeight(n.x,n.z,2)-n.y;if(t.depth!=null&&Math.abs(r)<b.reach&&t.wait<=0){let i=(r-t.depth)/e;i>=b.minSpeed&&(t.wait=b.cooldown,I.splash(n.x,n.z,(i-b.minSpeed)/Math.max(b.fullSpeed-b.minSpeed,.01)))}t.depth=r}let t=Math.max(b.crownTime,.05);for(let n of T)n.userData.age<1&&(n.userData.age=Math.min(1,n.userData.age+e/t),n.material.uniforms.uAge.value=n.userData.age,n.visible=n.userData.age<1);for(let n of E)n.userData.age<1&&(n.userData.age=Math.min(1,n.userData.age+e/(t*2)),n.material.uniforms.uAge.value=n.userData.age,n.visible=n.userData.age<1,n.position.y=o.getHeight(n.position.x,n.position.z,1));for(let t=A.length-1;t>=0;t--){let n=A[t];if(n.t-=e,n.t>0)continue;A.splice(t,1);let r=b.height*(.4+.9*n.k);for(let e=0;e<Math.round(2+4*n.k);e++){let e=Math.sqrt(2*b.gravity*r)*(.6+j()*.4);M(new u(n.x,n.y,n.z),new u((j()*2-1)*.4*o.scale,e,(j()*2-1)*.4*o.scale),b.dropSize*(1.6+j()),.7+j()*.3)}}let n=new a,i=new r,s=new u,c=new u(0,1,0),l=0;for(let t=k.length-1;t>=0;t--){let n=k[t];n.age+=e/(2*n.life),n.v.y-=b.gravity*e,n.v.multiplyScalar(1-Math.min(b.drag*e,1)),n.p.addScaledVector(n.v,e),(n.age>=1||n.v.y<0&&n.p.y<n.surf-b.sink)&&k.splice(t,1)}for(let e of k){let t=e.size*(1-v(b.shrinkStart,1,e.age)),r=e.v.length(),a=1+Math.min(r*.06/Math.sqrt(o.scale),.6);i.setFromUnitVectors(c,r>.01?e.v.clone().normalize():c),n.compose(e.p,i,s.set(t,t*a,t)),O.setMatrixAt(l,n),O.setColorAt(l,x.clone().multiplyScalar(e.shade)),l++}O.count=l,O.instanceMatrix.needsUpdate=!0,O.instanceColor&&(O.instanceColor.needsUpdate=!0)}};return I}var v=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)};export{_ as t};