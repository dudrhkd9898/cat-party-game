import{At as e,Gt as t,Kt as n,O as r,Yt as i,at as a,et as o,g as s,gt as c,jt as l,kt as u,n as d,nt as f,qt as p,rt as m,ut as h,vt as g}from"./three.module-BwV-ayB1.js";import{s as _}from"./sew-B5HBRSsf.js";import{t as v}from"./mountain-D8vzVLrn.js";var y=480,b=270,{scene:x}=v(_()),S=12.6,C=S*b/y,w=new n(0,3.4,-.6),T=new c(-12.6,S,C,-7.0875,.1,120);T.position.copy(w).add(new n(0,.3,1).normalize().multiplyScalar(45)),T.lookAt(w),T.updateMatrixWorld();var E=document.getElementById(`view`),D=new d({canvas:E,antialias:!1});D.setSize(y,b,!1),D.outputColorSpace=u;var O=new l({vertexShader:`
    varying vec3 vP;
    void main(){
      vec4 p = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        p = instanceMatrix * p; // 바늘땀처럼 같은 모양을 여러 개 찍은 것
      #endif
      vec4 mv = modelViewMatrix * p;
      vP = mv.xyz; gl_Position = projectionMatrix * mv;
    }`,fragmentShader:`varying vec3 vP; void main(){ gl_FragColor = vec4(vP, 1.0); }`});function k(e){x.traverse(t=>{if(!t.isMesh)return;t.userData.orig||(t.userData.orig=t.material);let n=t.userData.orig;t.material=e===`albedo`?new m({map:n.map||null,color:n.color||16777215,vertexColors:!!n.vertexColors,side:n.side}):e===`normal`?new a({side:n.side}):O})}var A=()=>new i(y,b,{type:r,minFilter:h,magFilter:h}),j={albedo:A(),normal:A(),pos:A()};D.setClearColor(0,0);for(let e of[`albedo`,`normal`,`pos`])k(e),D.setRenderTarget(j[e]),D.clear(),D.render(x,T);D.setRenderTarget(null);var M=new l({uniforms:{tAlb:{value:j.albedo.texture},tNrm:{value:j.normal.texture},tPos:{value:j.pos.texture},uSize:{value:new t(y,b)},uOrtho:{value:new p(-12.6,S,-7.0875,C)},uSunDir:{value:new n},uSunCol:{value:new s},uAmbTop:{value:new s},uAmbBot:{value:new s},uSkyTop:{value:new s},uSkyBot:{value:new s},uShadows:{value:1}},vertexShader:`void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`
    uniform sampler2D tAlb, tNrm, tPos;
    uniform vec2 uSize; uniform vec4 uOrtho;
    uniform vec3 uSunDir, uSunCol, uAmbTop, uAmbBot, uSkyTop, uSkyBot;
    uniform float uShadows;

    // 4×4 점무늬: 밝기 경계를 픽셀 점으로 섞는다
    float bayer(vec2 p) {
      vec2 q = mod(floor(p), 4.0);
      int i = int(q.x + q.y * 4.0);
      int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
      return (float(m[i]) + 0.5) / 16.0;
    }
    vec2 toPx(vec3 q) { return vec2((q.x - uOrtho.x) / (uOrtho.y - uOrtho.x), (q.y - uOrtho.z) / (uOrtho.w - uOrtho.z)) * uSize; }
    // 해 쪽으로 조금씩 걸어가며, 그 사이에 더 앞에 있는 픽셀이 있으면 그림자
    float shadow(vec3 p, vec3 dir) {
      if (uShadows < 0.5) return 1.0;
      for (int i = 1; i <= 48; i++) {
        vec3 q = p + dir * (float(i) * 0.16);
        vec2 px = toPx(q);
        if (px.x < 0.0 || px.y < 0.0 || px.x >= uSize.x || px.y >= uSize.y) break;
        vec4 o = texture2D(tPos, (floor(px) + 0.5) / uSize);
        if (o.a > 0.5 && o.z > q.z + 0.06 && o.z < q.z + 2.0) return 0.0;
      }
      return 1.0;
    }
    void main() {
      vec2 px = floor(gl_FragCoord.xy) + 0.5;
      vec2 uv = px / uSize;
      vec4 pos = texture2D(tPos, uv);
      vec3 col;
      if (pos.a < 0.5) {
        float k = floor(uv.y * 6.0 + bayer(px)) / 6.0;   // 하늘도 디더 띠로
        col = mix(uSkyBot, uSkyTop, k);
      } else {
        vec3 alb = texture2D(tAlb, uv).rgb;
        vec3 N = normalize(texture2D(tNrm, uv).xyz * 2.0 - 1.0);
        float d = max(dot(N, uSunDir), 0.0);
        float s = d > 0.0 ? shadow(pos.xyz + N * 0.05, uSunDir) : 0.0;
        float sun = floor(d * s * 3.0 + bayer(px)) / 3.0;   // 3단계 명암 + 점무늬 경계
        vec3 amb = mix(uAmbBot, uAmbTop, N.y * 0.5 + 0.5);
        col = alb * (amb + uSunCol * sun);
      }
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`}),N=new e;N.add(new f(new g(2,2),M));var P=new c(-1,1,1,-1,0,1),F={day:{sun:`#FFF1D6`,sunI:1.1,ambT:`#B8C8D8`,ambB:`#8A7464`,skyT:`#9CC8E8`,skyB:`#F3E4C8`},sunset:{sun:`#FFB366`,sunI:1.3,ambT:`#A890B8`,ambB:`#6E5050`,skyT:`#F7D7AE`,skyB:`#D58C94`},night:{sun:`#8FA6D8`,sunI:.55,ambT:`#4A5280`,ambB:`#2A2436`,skyT:`#1B2144`,skyB:`#3B3560`}},I=`day`,L=55,R=M.uniforms;function z(){let e=F[I];R.uSunCol.value.set(e.sun).multiplyScalar(e.sunI),R.uAmbTop.value.set(e.ambT).multiplyScalar(.62),R.uAmbBot.value.set(e.ambB).multiplyScalar(.62),R.uSkyTop.value.set(e.skyT),R.uSkyBot.value.set(e.skyB),document.querySelectorAll(`[data-time]`).forEach(e=>e.setAttribute(`aria-pressed`,e.dataset.time===I))}function B(){let e=o.degToRad(L),t=new n(Math.cos(e),Math.sin(e)*.9+.15,.6).normalize();R.uSunDir.value.copy(t).transformDirection(T.matrixWorldInverse)}document.querySelectorAll(`[data-time]`).forEach(e=>e.addEventListener(`click`,()=>{I=e.dataset.time,z()}));var V=document.getElementById(`sun`);V.addEventListener(`input`,()=>{L=+V.value,B()});var H=document.getElementById(`shadow`);H.addEventListener(`click`,()=>{let e=R.uShadows.value<.5;R.uShadows.value=+!!e,H.textContent=e?`그림자 끄기`:`그림자 켜기`}),z(),B();function U(){D.render(N,P),requestAnimationFrame(U)}document.getElementById(`loading`).remove(),U(),window.__ready=!0;