import{D as e,Dt as t,Ot as n,Ut as r,Wt as i,_t as a,b as o,g as s,ht as c,kt as l,lt as u,qt as d,st as f,tt as p,wt as m}from"./three.module-CqPSPd3t.js";var h=360;function g(){return v(new Uint8Array([88,88,88,255,170,170,170,255,255,255,255,255]),3)}function _(){let e=[96,96,96,96,96,96,96,96,132,150,168,186,204,222,240,255];return v(new Uint8Array(e.flatMap(e=>[e,e,e,255])),e.length)}function v(e,t){let n=new o(e,t,1,m);return n.magFilter=n.minFilter=u,n.needsUpdate=!0,n}function ee(){return new l({uniforms:{uId:{value:0}},vertexShader:`
      #include <common>
      #include <batching_pars_vertex>
      #include <skinning_pars_vertex>
      varying vec3 vN;
      varying float vZ;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        vN = normalize(transformedNormal);
        vZ = -mvPosition.z;
      }`,fragmentShader:`
      uniform float uId;
      varying vec3 vN;
      varying float vZ;
      void main() {
        vec3 n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        gl_FragColor = vec4(uId, vZ, n.x, n.y);
      }`,side:2})}function y(){return new l({uniforms:{tColor:{value:null},tId:{value:null},texel:{value:new r},lineDark:{value:.6},innerMode:{value:1},creaseCos:{value:.9},innerDark:{value:.58},innerLight:{value:1.3},uPaintOn:{value:1},hiLit:{value:.55},hiGain:{value:1.3},edgeCos:{value:.94},pix:{value:.01},lightView:{value:new i(.4,.6,.7).normalize()}},vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`
      uniform sampler2D tColor, tId;
      uniform vec2 texel;
      uniform float lineDark, innerDark, innerLight, creaseCos, innerMode, uPaintOn, edgeCos, hiLit, hiGain, pix;
      uniform vec3 lightView;   // 해 방향 (카메라 기준)
      varying vec2 vUv;
      vec3 nrm(vec4 d) { return vec3(d.z, d.w, sqrt(max(0.0, 1.0 - d.z * d.z - d.w * d.w))); }
      void main() {
        // 큰 화면의 이 픽셀이 속한 작은 픽셀의 한가운데를 읽음 (네모 픽셀 그대로)
        vec2 uv = (floor(vUv / texel) + 0.5) * texel;
        vec4 c = texture2D(tColor, uv);
        vec4 d = texture2D(tId, uv);
        float edge = 0.0, inner = 0.0, hi = 0.0, lo = 0.0;
        if (d.x > 0.5) {
          vec3 n = nrm(d);
          vec2 offs[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
          // 번호 = 물체 × 16 + 손그림 여부 × 8 + 재질 칸
          float obj = floor(d.x / 16.0 + 0.01);
          bool painted = mod(floor(d.x / 8.0 + 0.01), 2.0) > 0.5 && uPaintOn > 0.5;
          for (int i = 0; i < 4; i++) {
            vec4 e = texture2D(tId, uv + offs[i] * texel);
            float eobj = floor(e.x / 16.0 + 0.01);
            bool other = abs(eobj - obj) > 0.5;
            // 0) 내부선: 같은 물체 안에서 재질이 바뀌는 곳 (이끼↔바위, 잎↔줄기). 한쪽에만
            if (!other && innerMode > 0.5 && e.x > 0.5 && d.x > e.x + 0.5) inner = 1.0;
            // 1) 물체 경계: 가까운 쪽에 선 (배경 쪽은 항상 멀다)
            if (other && (e.x < 0.5 || d.y < e.y - 0.02)) edge = 1.0;   // (e.x < 0.5 = 배경)
            // 2) 같은 물체 안의 깊이 차이: 가파른 면일수록 기준을 넉넉하게
            float slope = 1.0 / max(0.15, n.z);
            if (!other && e.y - d.y > 0.06 * slope * max(1.0, d.y * 0.25)) edge = 1.0;
            // 3) 인라인(능선): 같은 물체 안에서 면 방향이 꺾이는 곳 (발표의 "노멀로 능선 찾기 + 각도 기준")
            //    선이 2픽셀로 두꺼워지지 않게 한쪽에만 긋는다:
            //    어두운 선(손그림 느낌) = 그늘 쪽 면에, 밝은 선(발표 방식) = 해를 받는 쪽 면에
            if (!other && innerMode > 0.5 && !painted) {
              vec3 ne = nrm(e);
              if (dot(n, ne) < creaseCos) {
                float me = dot(n, lightView), you = dot(ne, lightView);
                if (innerMode < 1.5 ? me < you : me >= you) inner = 1.0;
              }
            }
          }
          // 4) 손그림 선 (userData.paint 를 단 물체, 2026-12-02 사용자 결정):
          //    오목한 틈 = 어두운 선, 해를 바로 받는 볼록 모서리 = 밝은 선, 중간 밝기의 모서리 = 선 없음.
          //    볼록/오목: 꺾인 곳 너머 면이 바깥(그 방향)으로 더 기울면 볼록. 선은 한쪽에만 1픽셀.
          if (painted) {
            for (int i = 0; i < 4; i++) {
              vec2 o = offs[i];
              vec4 e = texture2D(tId, uv + o * texel);
              if (abs(floor(e.x / 16.0 + 0.01) - obj) > 0.5) continue;   // 다른 물체·배경
              if (abs(e.y - d.y) > pix * 5.0) continue;                  // 뒤쪽 다른 면
              vec3 ne = nrm(e);
              if (dot(n, ne) >= edgeCos) continue;                       // 꺾이지 않음
              float me = dot(n, lightView), you = dot(ne, lightView);
              if (dot(ne.xy - n.xy, o) > 0.0) {
                // 볼록 모서리: 모서리 자체가 해를 정면으로 받을 때만, 해 쪽 면에 밝은 선
                if (dot(normalize(n + ne), lightView) > hiLit && me >= you) hi = 1.0;
              } else if (me < you || (me == you && o.x + o.y > 0.0)) {
                lo = 1.0;                                                // 오목한 틈: 그늘 쪽 면에 어두운 선
              }
            }
          }
        }
        vec3 col = c.rgb;
        // 선 색 = 그 자리 색을 진하고 살짝 진하게(채도 올림)
        vec3 dark = pow(col, vec3(1.6)) * lineDark;
        if (edge > 0.5) col = dark;
        else if (inner > 0.5) col = innerMode < 1.5 ? col * innerDark : min(col * innerLight + 0.04, vec3(1.0));
        else if (lo > 0.5) col = pow(col, vec3(1.3)) * 0.68;                          // 틈: 어둡고 진한 선
        else if (hi > 0.5) col = min(col * hiGain, vec3(1.0)) * vec3(1.03, 1.0, 0.95);  // 밝은 모서리: 그 면보다 한 단계만 밝게(하얗게 튀지 않게), 살짝 따뜻하게
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,depthTest:!1,depthWrite:!1})}function b(o,l,{orthoHeight:m=3}={}){let v=g(),b=_(),x=ee(),S=y(),C=new p(new a(2,2),S);C.frustumCulled=!1;let w=new n;w.add(C);let T=new c(-1,1,1,-1,0,1),E=new c(-1,1,1,-1,.1,80),D=null,O=null,k=0,A=h;function j(){let n=o.getSize(new r),i=Math.max(1,Math.round(n.y/h));A=Math.round(n.y/i),k=Math.round(A*n.x/n.y),D?.dispose(),O?.dispose(),D=new d(k,A,{minFilter:u,magFilter:u,samples:0}),D.texture.colorSpace=t,O=new d(k,A,{type:e,minFilter:u,magFilter:u}),S.uniforms.tColor.value=D.texture,S.uniforms.tId.value=O.texture,S.uniforms.texel.value.set(1/k,1/A);let a=k/A;E.top=m/2,E.bottom=-m/2,E.left=-m*a/2,E.right=m*a/2,E.updateProjectionMatrix()}let M=[],N=new Map;function P({on:e,edge:t,lit:n,gain:r}={}){r!==void 0&&(S.uniforms.hiGain.value=r),e!==void 0&&(S.uniforms.uPaintOn.value=+!!e),t!==void 0&&(S.uniforms.edgeCos.value=Math.cos(t*Math.PI/180)),n!==void 0&&(S.uniforms.hiLit.value=n)}function F(e,t=!1,n=!1){let r=t||n?e.uuid+(t?`:nomap`:``)+(n?`:fine`:``):e;if(N.has(r))return N.get(r);let i;return e.isMeshBasicMaterial||e.isShaderMaterial||e.isMeshNormalMaterial?i=e:(i=new f({color:e.color?e.color.clone():new s(1,1,1),map:t?null:e.map||null,vertexColors:!!e.vertexColors,gradientMap:n?b:v,transparent:e.transparent,opacity:e.opacity,side:e.side,flatShading:!!e.flatShading,alphaTest:e.alphaTest||0,emissive:e.emissive?e.emissive.clone():new s(0,0,0)}),e.clearcoat>.5&&i.color.multiplyScalar(.8),M.push([e,i])),N.set(r,i),i}let I=1;function L(e){e.traverse(e=>{if(!e.isMesh||e.userData.spriteReady)return;e.userData.spriteReady=!0,e.userData.feltMat=e.material;let t=!1;for(let n=e;n;n=n.parent)n.userData.spriteId>9e3&&(t=!0);let n=!1;for(let t=e;t&&!n;t=t.parent)t.userData.paint&&(n=t.userData.paint===!0?`rock`:t.userData.paint);e.userData.paintKind=n,e.userData.toonMat=Array.isArray(e.material)?e.material.map(e=>F(e,t,!!n)):F(e.material,t,!!n);let r=e,i=0;for(;r&&!i;)i=r.userData.spriteId||0,r=r.parent;e.userData.oid=i||I++;let a=e.onBeforeRender;e.onBeforeRender=function(e,t,n,r,i,o){i===x&&(x.uniforms.uId.value=this.userData.oid*16+(this.userData.paintKind?8:0)+(o&&o.materialIndex||0)%8,x.uniformsNeedUpdate=!0),a?.call(this,e,t,n,r,i,o)}})}function R(e,t){if(e.material=t,e.userData.spriteReady){let n=!!e.userData.paintKind;e.userData.feltMat=t,e.userData.toonMat=Array.isArray(t)?t.map(e=>F(e,!1,n)):F(t,!1,n)}}function z(e){l.traverse(t=>{t.isMesh&&t.userData.spriteReady&&(t.material=e?t.userData.toonMat:t.userData.feltMat)})}function B(){for(let[e,t]of M)e.emissive&&(t.emissive.copy(e.emissive),t.emissiveIntensity=e.emissiveIntensity)}let V=new i,H=new i,U=new i,W=()=>m/A;function G(e,t){E.position.copy(e).addScaledVector(t,-20),E.lookAt(e),E.updateMatrixWorld(),E.matrixWorld.extractBasis(V,H,U);let n=W(),r=E.position,i=r.dot(V)/n,a=r.dot(H)/n,o=r.dot(U);i=Math.round(i),a=Math.round(a),k&1&&(i-=.5),A&1&&(a-=.5),r.copy(V).multiplyScalar(i*n).addScaledVector(H,a*n).addScaledVector(U,o),E.updateMatrixWorld()}function K(e){let t=W(),n=e.position,r=n.dot(V),i=n.dot(H);n.addScaledVector(V,Math.round(r/t)*t-r).addScaledVector(H,Math.round(i/t)*t-i)}function q({mode:e,angle:t}={}){e!==void 0&&(S.uniforms.innerMode.value=e),t!==void 0&&(S.uniforms.creaseCos.value=Math.cos(t*Math.PI/180))}let J=new i(6,9,9).normalize();function Y(e){J.copy(e).normalize()}let X=new s;function Z(){S.uniforms.pix.value=W(),S.uniforms.lightView.value.copy(J).transformDirection(E.matrixWorldInverse),B();let e=l.background;o.setRenderTarget(D),o.clear(),o.render(l,E),l.background=null,l.overrideMaterial=x,o.getClearColor(X);let t=o.getClearAlpha();o.setClearColor(0,0),o.setRenderTarget(O),o.clear(),x.uniforms.uId.value=0,o.render(l,E),l.overrideMaterial=null,l.background=e,o.setClearColor(X,t),o.setRenderTarget(null),o.render(w,T)}function Q(e){if(e===m)return;m=e;let t=k/A;E.top=e/2,E.bottom=-e/2,E.left=-e*t/2,E.right=e*t/2,E.updateProjectionMatrix()}let $=new i;function te(e){$.copy(e).project(E);let t=o.getSize(new r);return[($.x*.5+.5)*t.x,(-$.y*.5+.5)*t.y]}return j(),{camera:E,prepare:L,setMaterial:R,setInner:q,setSun:Y,setPaint:P,setOrthoHeight:Q,toScreen:te,get orthoHeight(){return m},useToon:z,placeCamera:G,snap:K,render:Z,resize:j,get pixel(){return W()},get size(){return[k,A]}}}export{b as t};