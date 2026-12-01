import{A as e,C as t,D as n,E as r,I as i,M as a,N as o,P as s,T as c,_ as l,a as u,c as d,d as f,f as p,g as m,h,i as g,j as _,k as v,l as y,m as b,n as x,o as S,p as C,r as w,s as T,t as E,x as D,y as ee}from"./mountain-D7LPUeMW.js";var te=class extends v{constructor(){super(),this.name=`RoomEnvironment`,this.position.y=-3.5;let e=new u;e.deleteAttribute(`uv`);let r=new D({side:1}),i=new D,a=new n(16777215,900,28,2);a.position.set(.418,16.199,.3),this.add(a);let o=new l(e,r);o.position.set(-.757,13.219,.717),o.scale.set(31.713,28.305,28.591),this.add(o);let s=new b(e,i,6),c=new t;c.position.set(-10.906,2.009,1.846),c.rotation.set(0,-.195,0),c.scale.set(2.328,7.905,4.651),c.updateMatrix(),s.setMatrixAt(0,c.matrix),c.position.set(-5.607,-.754,-.758),c.rotation.set(0,.994,0),c.scale.set(1.97,1.534,3.955),c.updateMatrix(),s.setMatrixAt(1,c.matrix),c.position.set(6.167,.857,7.803),c.rotation.set(0,.561,0),c.scale.set(3.927,6.285,3.687),c.updateMatrix(),s.setMatrixAt(2,c.matrix),c.position.set(-2.017,.018,6.124),c.rotation.set(0,.333,0),c.scale.set(2.002,4.566,2.064),c.updateMatrix(),s.setMatrixAt(3,c.matrix),c.position.set(2.291,-.756,-2.621),c.rotation.set(0,-.286,0),c.scale.set(1.546,1.552,1.496),c.updateMatrix(),s.setMatrixAt(4,c.matrix),c.position.set(-2.193,-.369,-5.547),c.rotation.set(0,.516,0),c.scale.set(3.875,3.487,2.986),c.updateMatrix(),s.setMatrixAt(5,c.matrix),this.add(s);let d=new l(e,O(50));d.position.set(-16.116,14.37,8.208),d.scale.set(.1,2.428,2.739),this.add(d);let f=new l(e,O(50));f.position.set(-16.109,18.021,-8.207),f.scale.set(.1,2.425,2.751),this.add(f);let p=new l(e,O(17));p.position.set(14.904,12.198,-1.832),p.scale.set(.15,4.265,6.331),this.add(p);let m=new l(e,O(43));m.position.set(-.462,8.89,14.52),m.scale.set(4.38,5.441,.088),this.add(m);let h=new l(e,O(20));h.position.set(3.235,11.486,-12.541),h.scale.set(2.5,2,.1),this.add(h);let g=new l(e,O(100));g.position.set(0,20,0),g.scale.set(1,.1,1),this.add(g)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function O(e){return new ee({color:0,emissive:16777215,emissiveIntensity:e})}var k=`out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;function ne(t){let n=t.getDrawingBufferSize(new o),s=new i(n.x,n.y,{samples:4,type:p,depthBuffer:!0,generateMipmaps:!1});s.depthTexture=new d(n.x,n.y,a);let c=new i(n.x,n.y,{depthBuffer:!1,generateMipmaps:!1}),u=new i(n.x,n.y,{type:p,depthBuffer:!1,generateMipmaps:!1}),h=new i(n.x,n.y,{type:p,depthBuffer:!1,generateMipmaps:!1}),g={value:new o(1/n.x,1/n.y)},_=new e({glslVersion:f,depthTest:!1,depthWrite:!1,uniforms:{tDepth:{value:s.depthTexture},uTexel:g,uInverse:{value:new m},uScale:{value:1},uReach:{value:.5}},vertexShader:k,fragmentShader:`
      precision highp float;
      uniform sampler2D tDepth; uniform vec2 uTexel; uniform mat4 uInverse; uniform float uScale; uniform float uReach;
      in vec2 vUv;
      layout(location = 0) out vec4 outC;
      // where the point drawn at uv is, seen from the camera
      vec3 seen(vec2 uv) { vec4 p = uInverse * vec4(uv * 2.0 - 1.0, texture(tDepth, uv).r * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
      void main() {
        vec3 P = seen(vUv);
        if (-P.z > 160.0) { outC = vec4(1.0); return; }
        // which way the surface faces, from its nearer neighbour each way
        vec3 r = seen(vUv + vec2(uTexel.x, 0.0)), l = seen(vUv - vec2(uTexel.x, 0.0)), u = seen(vUv + vec2(0.0, uTexel.y)), d = seen(vUv - vec2(0.0, uTexel.y));
        vec3 dx = abs(r.z - P.z) < abs(P.z - l.z) ? r - P : P - l, dy = abs(u.z - P.z) < abs(P.z - d.z) ? u - P : P - d;
        vec3 N = normalize(cross(dx, dy));
        float px = min(uReach * uScale / -P.z, 70.0);
        // the looks are turned one of sixteen ways, in a pattern four pixels square, which the next pass smooths away
        ivec2 c = ivec2(gl_FragCoord.xy) & 3;
        float turn = float((c.x * 5 + c.y * 3 + (c.x ^ c.y) * 7) & 15) / 16.0 * 6.2831853;
        float sum = 0.0;
        for (int i = 0; i < 11; i++) {
          float a = turn + float(i) * 2.39996323, far = sqrt((float(i) + 0.5) / 11.0) * px;
          vec3 v = seen(vUv + vec2(cos(a), sin(a)) * far * uTexel) - P;
          float d2 = dot(v, v);
          // something stands over this point if it is out along the way the surface faces, and near
          sum += max(dot(N, v) - 0.012 - 0.0015 * -P.z, 0.0) / (d2 + 0.006) * (1.0 - smoothstep(uReach * uReach, uReach * uReach * 4.0, d2));
        }
        outC = vec4(vec3(clamp(1.0 - sum * uReach * 0.21, 0.0, 1.0)), 1.0);
      }`}),y=new e({glslVersion:f,depthTest:!1,depthWrite:!1,uniforms:{tColor:{value:s.texture},tDark:{value:c.texture},tDepth:{value:s.depthTexture},uTexel:g,uNear:{value:.3},uFar:{value:400},uDeep:{value:.8}},vertexShader:k,fragmentShader:`
      precision highp float;
      uniform sampler2D tColor; uniform sampler2D tDark; uniform sampler2D tDepth; uniform vec2 uTexel; uniform float uNear; uniform float uFar; uniform float uDeep;
      in vec2 vUv;
      layout(location = 0) out vec4 outC;
      float metres(vec2 uv) { float z = texture(tDepth, uv).r * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
      void main() {
        float d0 = metres(vUv), sum = 0.0, weight = 0.0;
        for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) {
          vec2 uv = vUv + (vec2(float(x), float(y)) + 0.5) * uTexel;
          // only what is at about the same distance: a thing's own dark doesn't leak onto what is behind it
          float w = 1.0 - smoothstep(0.02, 0.06, abs(metres(uv) - d0) / d0);
          sum += texture(tDark, uv).r * w; weight += w;
        }
        float open = weight > 0.0 ? sum / weight : 1.0;
        vec3 c = texture(tColor, vUv).rgb;
        // the dark of a crease keeps a little of the cloth's own colour: it is cloth lit by cloth
        outC = vec4(c * mix(vec3(1.0), pow(vec3(open), vec3(1.0, 1.08, 1.2)), uDeep), 1.0);
      }`}),b=new e({glslVersion:f,depthTest:!1,depthWrite:!1,uniforms:{tColor:{value:u.texture},tDepth:{value:s.depthTexture},uTexel:g,uNear:{value:.3},uFar:{value:400},uFocus:{value:8},uLens:{value:26},uMost:{value:22},uStep:{value:1.5}},vertexShader:k,fragmentShader:`
      precision highp float;
      uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uTexel;
      uniform float uNear; uniform float uFar; uniform float uFocus; uniform float uLens; uniform float uMost; uniform float uStep;
      in vec2 vUv;
      layout(location = 0) out vec4 outC;
      float metres(vec2 uv) { float z = texture(tDepth, uv).r * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
      // how wide, in pixels, a point at that distance is smeared
      // (nothing within a sixth of the distance to the plane of focus is smeared at all, and the smear comes on
      // slowly: the world he walks in is to be seen clearly, and only what is far behind it or right against the
      // glass melts)
      float blurOf(float d) { float x = max(abs(d - uFocus) - 0.16 * uFocus, 0.0) / d; return clamp(uLens * x * x, 0.0, uMost); }
      void main() {
        float d0 = metres(vUv), b0 = blurOf(d0);
        vec3 sum = texture(tColor, vUv).rgb;
        float count = 1.0, r = uStep;
        // a spiral of looks outward; turned differently at every pixel so that no pattern shows
        float a = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        for (int i = 0; i < 220 && r < uMost; i++) {
          vec2 uv = vUv + vec2(cos(a), sin(a)) * uTexel * r;
          float d = metres(uv), b = blurOf(d);
          // something behind can't smear over something sharp in front of it
          if (d > d0) b = clamp(b, 0.0, b0 * 2.0);
          float m = smoothstep(r - 0.5, r + 0.5, b);
          sum += mix(sum / count, texture(tColor, uv).rgb, m);
          count += 1.0;
          a += 2.39996323;
          r += uStep / r;
        }
        outC = vec4(sum / count, 1.0);
      }`}),x=new e({glslVersion:f,depthTest:!1,depthWrite:!1,uniforms:{tColor:{value:h.texture},uExposure:{value:1},uTime:{value:0},uGrain:{value:.022},uSize:{value:n.clone()}},vertexShader:k,fragmentShader:`
      precision highp float;
      uniform sampler2D tColor; uniform float uExposure; uniform float uTime; uniform float uGrain; uniform vec2 uSize;
      in vec2 vUv;
      layout(location = 0) out vec4 outC;
      // a film curve (ACES, as fitted by Stephen Hill)
      vec3 film(vec3 c) {
        c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
        c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
        return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
      }
      void main() {
        vec3 c = texture(tColor, vUv).rgb * uExposure;
        vec2 q = vUv - 0.5;
        c *= 1.0 - 0.34 * smoothstep(0.25, 0.85, length(q * vec2(1.0, uSize.y / uSize.x) * 1.25));
        c = film(c * 1.05);
        // a touch more colour than the film gives: these are scraps chosen for being bright
        c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.14);
        c = pow(c, vec3(1.0 / 2.2));
        float g = fract(sin(dot(gl_FragCoord.xy + uTime * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        outC = vec4(c + g * uGrain, 1.0);
      }`}),C=new l(new r(2,2),b);C.frustumCulled=!1;let w=new v;w.add(C);let T=new S,E=(e,n)=>{C.material=e,t.setRenderTarget(n),t.render(w,T)};return{focus:b.uniforms,develop:x.uniforms,depth:s.depthTexture,overlay:null,resize(){t.getDrawingBufferSize(n);for(let e of[s,c,u,h])e.setSize(n.x,n.y);g.value.set(1/n.x,1/n.y),x.uniforms.uSize.value.copy(n)},render(e,r,i){let a=n.y/1080;for(let e of[b.uniforms,y.uniforms])e.uNear.value=r.near,e.uFar.value=r.far;b.uniforms.uFocus.value=i,b.uniforms.uLens.value=this.lens*a,b.uniforms.uMost.value=this.most*a,t.setRenderTarget(s),t.clear(),t.render(e,r),this.deep>0?(_.uniforms.uInverse.value.copy(r.projectionMatrixInverse),_.uniforms.uScale.value=r.projectionMatrix.elements[5]*n.y*.5,_.uniforms.uReach.value=this.reach,y.uniforms.uDeep.value=this.deep,E(_,c),E(y,u),b.uniforms.tColor.value=u.texture):b.uniforms.tColor.value=s.texture,E(b,h),this.overlay&&t.render(this.overlay,r),E(x,null)},lens:20,most:15,reach:.5,deep:.8}}var A=new g({antialias:!1,powerPreference:`high-performance`});A.setPixelRatio(Math.min(devicePixelRatio,1.5)),A.setSize(innerWidth,innerHeight),A.autoClear=!1,A.shadowMap.enabled=!0,A.shadowMap.type=1,document.getElementById(`view`).appendChild(A.domElement);var{scene:j,rests:M,pathPts:N}=E(x(),{tableDepth:60});j.environment=new w(A).fromScene(new te,.04).texture,j.environmentIntensity=.42;var P=new y(`#ffdcae`,3.5);P.castShadow=!0,P.shadow.mapSize.set(4096,4096),Object.assign(P.shadow.camera,{left:-16,right:16,top:14,bottom:-14,near:5,far:80}),P.shadow.camera.updateProjectionMatrix(),P.shadow.bias=-3e-4,P.shadow.normalBias=.025,P.shadow.radius=4,j.add(P,P.target);var F=new C(`#cfe0ff`,`#7a5a44`,.6);j.add(F);var I={day:{key:`#ffe6c4`,keyI:3.4,sky:`#9cc8e8`,fillT:`#cfe0ff`,fillB:`#8a6a50`,fillI:.7,env:.45},sunset:{key:`#ffa860`,keyI:3.2,sky:`#e8a88c`,fillT:`#c8a8d0`,fillB:`#6e4a44`,fillI:.55,env:.32},night:{key:`#9fb4e8`,keyI:1.1,sky:`#232a50`,fillT:`#5a6496`,fillB:`#2a2436`,fillI:.45,env:.16}},L=`day`,R=55;function z(){let e=I[L];P.color.set(e.key),P.intensity=e.keyI,F.color.set(e.fillT),F.groundColor.set(e.fillB),F.intensity=e.fillI,j.environmentIntensity=e.env,j.background=new T(e.sky),document.querySelectorAll(`[data-time]`).forEach(e=>e.setAttribute(`aria-pressed`,e.dataset.time===L))}function B(){let e=h.degToRad(R);P.position.set(Math.cos(e),Math.sin(e)*.9+.15,.6).normalize().multiplyScalar(40)}document.querySelectorAll(`[data-time]`).forEach(e=>e.addEventListener(`click`,()=>{L=e.dataset.time,z()}));var V=document.getElementById(`sun`);V.addEventListener(`input`,()=>{R=+V.value,B()}),z(),B();var H=new c(30,innerWidth/innerHeight,.3,200),U={map:(()=>{let e=new s(0,3.2,-.6);return{target:e,pos:e.clone().add(new s(0,.3,1).normalize().multiplyScalar(32))}})(),close:(()=>{let e=M[0].clone().add(new s(0,.4,0));return{target:e,pos:e.clone().add(new s(.25,.4,1).normalize().multiplyScalar(7))}})()},W={pos:U.map.pos.clone(),target:U.map.target.clone()},G=null;function K(e){G={from:{pos:W.pos.clone(),target:W.target.clone()},to:U[e],t:0},document.querySelectorAll(`[data-shot]`).forEach(t=>t.setAttribute(`aria-pressed`,t.dataset.shot===e))}document.querySelectorAll(`[data-shot]`).forEach(e=>e.addEventListener(`click`,()=>K(e.dataset.shot)));var q=ne(A),J=new URLSearchParams(location.search);J.has(`lens`)&&(q.lens=+J.get(`lens`)),J.has(`ao`)&&(q.deep=+J.get(`ao`));var Y=document.getElementById(`fx`),X={lens:q.lens,deep:q.deep};Y.addEventListener(`click`,()=>{let e=q.deep===0;q.lens=e?X.lens:0,q.deep=e?X.deep:0,Y.textContent=e?`효과 끄기`:`효과 켜기`}),addEventListener(`resize`,()=>{A.setSize(innerWidth,innerHeight),H.aspect=innerWidth/innerHeight,H.updateProjectionMatrix(),q.resize()});var Z=new l(new _(.22,16,12),new D({color:`#f08a3a`,roughness:.9}));Z.castShadow=!0,j.add(Z);var Q=performance.now(),$=0,re=e=>e<.5?4*e*e*e:1-(-2*e+2)**3/2;function ie(){let e=performance.now(),t=Math.min(.05,(e-Q)/1e3);if(Q=e,$++,G){G.t=Math.min(1,G.t+t/1.6);let e=re(G.t);W.pos.lerpVectors(G.from.pos,G.to.pos,e),W.target.lerpVectors(G.from.target,G.to.target,e),G.t>=1&&(G=null)}H.position.copy(W.pos),H.lookAt(W.target);let n=Math.floor((Math.sin(e/2600)*.5+.5)*(N.length-1));Z.position.copy(N[n]).add(new s(0,.3,0)),q.develop.uTime.value=$,q.render(j,H,H.position.distanceTo(W.target))}await A.compileAsync(j,H),document.getElementById(`loading`).remove(),A.setAnimationLoop(ie),window.__ready=!0;