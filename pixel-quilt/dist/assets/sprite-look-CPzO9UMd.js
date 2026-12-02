import{D as e,Dt as t,Ot as n,Ut as r,Wt as i,_t as a,b as o,g as s,ht as c,kt as l,lt as u,qt as d,st as f,tt as p,wt as m}from"./three.module-CqPSPd3t.js";var h=360;function g(){let e=new Uint8Array([88,88,88,255,170,170,170,255,255,255,255,255]),t=new o(e,3,1,m);return t.magFilter=t.minFilter=u,t.needsUpdate=!0,t}function _(){return new l({uniforms:{uId:{value:0}},vertexShader:`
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
      }`,side:2})}function v(){return new l({uniforms:{tColor:{value:null},tId:{value:null},texel:{value:new r},lineDark:{value:.6},innerMode:{value:1},creaseCos:{value:.9},innerDark:{value:.58},innerLight:{value:1.3},uPaintOn:{value:1},hiLit:{value:.55},hiGain:{value:1.3},edgeCos:{value:.94},pix:{value:.01},lightView:{value:new i(.4,.6,.7).normalize()}},vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`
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
      }`,depthTest:!1,depthWrite:!1})}function y(o,l,{orthoHeight:m=3}={}){let y=g(),b=_(),x=v(),S=new p(new a(2,2),x);S.frustumCulled=!1;let C=new n;C.add(S);let w=new c(-1,1,1,-1,0,1),T=new c(-1,1,1,-1,.1,80),E=null,D=null,O=0,k=h;function A(){let n=o.getSize(new r),i=Math.max(1,Math.round(n.y/h));k=Math.round(n.y/i),O=Math.round(k*n.x/n.y),E?.dispose(),D?.dispose(),E=new d(O,k,{minFilter:u,magFilter:u,samples:0}),E.texture.colorSpace=t,D=new d(O,k,{type:e,minFilter:u,magFilter:u}),x.uniforms.tColor.value=E.texture,x.uniforms.tId.value=D.texture,x.uniforms.texel.value.set(1/O,1/k);let a=O/k;T.top=m/2,T.bottom=-m/2,T.left=-m*a/2,T.right=m*a/2,T.updateProjectionMatrix()}let j=[],M=new Map;function N({on:e,edge:t,lit:n,gain:r}={}){r!==void 0&&(x.uniforms.hiGain.value=r),e!==void 0&&(x.uniforms.uPaintOn.value=+!!e),t!==void 0&&(x.uniforms.edgeCos.value=Math.cos(t*Math.PI/180)),n!==void 0&&(x.uniforms.hiLit.value=n)}function P(e,t=!1){let n=t?e.uuid+`:nomap`:e;if(M.has(n))return M.get(n);let r;return e.isMeshBasicMaterial||e.isShaderMaterial||e.isMeshNormalMaterial?r=e:(r=new f({color:e.color?e.color.clone():new s(1,1,1),map:t?null:e.map||null,vertexColors:!!e.vertexColors,gradientMap:y,transparent:e.transparent,opacity:e.opacity,side:e.side,flatShading:!!e.flatShading,alphaTest:e.alphaTest||0,emissive:e.emissive?e.emissive.clone():new s(0,0,0)}),e.clearcoat>.5&&r.color.multiplyScalar(.8),j.push([e,r])),M.set(n,r),r}let F=1;function I(e){e.traverse(e=>{if(!e.isMesh||e.userData.spriteReady)return;e.userData.spriteReady=!0,e.userData.feltMat=e.material;let t=!1;for(let n=e;n;n=n.parent)n.userData.spriteId>9e3&&(t=!0);let n=!1;for(let t=e;t&&!n;t=t.parent)t.userData.paint&&(n=t.userData.paint===!0?`rock`:t.userData.paint);e.userData.paintKind=n,e.userData.toonMat=Array.isArray(e.material)?e.material.map(e=>P(e,t)):P(e.material,t);let r=e,i=0;for(;r&&!i;)i=r.userData.spriteId||0,r=r.parent;e.userData.oid=i||F++;let a=e.onBeforeRender;e.onBeforeRender=function(e,t,n,r,i,o){i===b&&(b.uniforms.uId.value=this.userData.oid*16+(this.userData.paintKind?8:0)+(o&&o.materialIndex||0)%8,b.uniformsNeedUpdate=!0),a?.call(this,e,t,n,r,i,o)}})}function L(e,t){e.material=t,e.userData.spriteReady&&(e.userData.feltMat=t,e.userData.toonMat=Array.isArray(t)?t.map(e=>P(e)):P(t))}function R(e){l.traverse(t=>{t.isMesh&&t.userData.spriteReady&&(t.material=e?t.userData.toonMat:t.userData.feltMat)})}function z(){for(let[e,t]of j)e.emissive&&(t.emissive.copy(e.emissive),t.emissiveIntensity=e.emissiveIntensity)}let B=new i,V=new i,H=new i,U=()=>m/k;function W(e,t){T.position.copy(e).addScaledVector(t,-20),T.lookAt(e),T.updateMatrixWorld(),T.matrixWorld.extractBasis(B,V,H);let n=U(),r=T.position,i=r.dot(B)/n,a=r.dot(V)/n,o=r.dot(H);i=Math.round(i),a=Math.round(a),O&1&&(i-=.5),k&1&&(a-=.5),r.copy(B).multiplyScalar(i*n).addScaledVector(V,a*n).addScaledVector(H,o),T.updateMatrixWorld()}function G(e){let t=U(),n=e.position,r=n.dot(B),i=n.dot(V);n.addScaledVector(B,Math.round(r/t)*t-r).addScaledVector(V,Math.round(i/t)*t-i)}function K({mode:e,angle:t}={}){e!==void 0&&(x.uniforms.innerMode.value=e),t!==void 0&&(x.uniforms.creaseCos.value=Math.cos(t*Math.PI/180))}let q=new i(6,9,9).normalize();function J(e){q.copy(e).normalize()}let Y=new s;function X(){x.uniforms.pix.value=U(),x.uniforms.lightView.value.copy(q).transformDirection(T.matrixWorldInverse),z();let e=l.background;o.setRenderTarget(E),o.clear(),o.render(l,T),l.background=null,l.overrideMaterial=b,o.getClearColor(Y);let t=o.getClearAlpha();o.setClearColor(0,0),o.setRenderTarget(D),o.clear(),b.uniforms.uId.value=0,o.render(l,T),l.overrideMaterial=null,l.background=e,o.setClearColor(Y,t),o.setRenderTarget(null),o.render(C,w)}function Z(e){if(e===m)return;m=e;let t=O/k;T.top=e/2,T.bottom=-e/2,T.left=-e*t/2,T.right=e*t/2,T.updateProjectionMatrix()}let Q=new i;function $(e){Q.copy(e).project(T);let t=o.getSize(new r);return[(Q.x*.5+.5)*t.x,(-Q.y*.5+.5)*t.y]}return A(),{camera:T,prepare:I,setMaterial:L,setInner:K,setSun:J,setPaint:N,setOrthoHeight:Z,toScreen:$,get orthoHeight(){return m},useToon:R,placeCamera:W,snap:G,render:X,resize:A,get pixel(){return U()},get size(){return[O,k]}}}export{y as t};