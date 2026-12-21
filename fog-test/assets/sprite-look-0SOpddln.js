import*as e from"three";var t=360;function n(){return i(new Uint8Array([88,88,88,255,170,170,170,255,255,255,255,255]),3)}function r(){let e=[96,96,96,96,96,96,96,96,132,150,168,186,204,222,240,255];return i(new Uint8Array(e.flatMap(e=>[e,e,e,255])),e.length)}function i(t,n){let r=new e.DataTexture(t,n,1,e.RGBAFormat);return r.magFilter=r.minFilter=e.NearestFilter,r.needsUpdate=!0,r}var a=new e.DataTexture(new Uint8Array([255,255,255,255]),1,1);a.needsUpdate=!0;function o(){return new e.ShaderMaterial({uniforms:{uId:{value:0},uCut:{value:a},uCutOn:{value:0}},vertexShader:`
      #include <common>
      #include <batching_pars_vertex>
      #include <skinning_pars_vertex>
      varying vec3 vN;
      varying float vZ;
      varying vec2 vCutUv;
      void main() {
        vCutUv = uv;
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
      uniform sampler2D uCut;
      uniform float uCutOn;
      varying vec3 vN;
      varying float vZ;
      varying vec2 vCutUv;
      void main() {
        // 오려 낸 그림(풀·잎 카드): 투명한 곳은 번호·깊이에도 안 그림 → 네모 테두리에 선이 안 생김
        if (uCutOn > 0.5 && texture2D(uCut, vCutUv).a < 0.5) discard;
        vec3 n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        gl_FragColor = vec4(uId, vZ, n.x, n.y);
      }`,side:e.DoubleSide})}function s(){return new e.ShaderMaterial({uniforms:{tColor:{value:null},tId:{value:null},texel:{value:new e.Vector2},lineDark:{value:.6},depthK:{value:.06},innerMode:{value:1},creaseCos:{value:.9},innerDark:{value:.58},innerLight:{value:1.3},uPaintOn:{value:1},uPaintDark:{value:1},hiLit:{value:.55},hiGain:{value:1.3},edgeCos:{value:.94},pix:{value:.01},hazeOn:{value:0},hazeColor:{value:new e.Color(`#a9cdef`)},hazeNear:{value:30},hazeFar:{value:70},hazeMax:{value:.75},lightView:{value:new e.Vector3(.4,.6,.7).normalize()}},vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`
      uniform sampler2D tColor, tId;
      uniform vec2 texel;
      uniform float depthK, lineDark, innerDark, innerLight, creaseCos, innerMode, uPaintOn, uPaintDark, edgeCos, hiLit, hiGain, pix, hazeOn, hazeNear, hazeFar, hazeMax;
      uniform vec3 hazeColor;
      uniform vec3 lightView;   // 해 방향 (카메라 기준)
      varying vec2 vUv;
      vec3 nrm(vec4 d) { return vec3(d.z, d.w, sqrt(max(0.0, 1.0 - d.z * d.z - d.w * d.w))); }
      void main() {
        // 큰 화면의 이 픽셀이 속한 작은 픽셀의 한가운데를 읽음 (네모 픽셀 그대로)
        vec2 uv = (floor(vUv / texel) + 0.5) * texel;
        vec4 c = texture2D(tColor, uv);
        vec4 d = texture2D(tId, uv);
        float edge = 0.0, inner = 0.0, hi = 0.0, lo = 0.0;
        bool noLine = false;   // userData.noLine 을 단 물체: 외곽선·내부선 없음(손그림 선은 그대로)
        if (d.x > 0.5) {
          vec3 n = nrm(d);
          vec2 offs[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
          // 번호 = 물체 × 32 + 손그림 여부 × 16 + 외곽선 없음 × 8 + 재질 칸
          float obj = floor(d.x / 32.0 + 0.01);
          bool painted = mod(floor(d.x / 16.0 + 0.01), 2.0) > 0.5 && uPaintOn > 0.5;
          noLine = mod(floor(d.x / 8.0 + 0.01), 2.0) > 0.5;
          for (int i = 0; i < 4; i++) {
            vec4 e = texture2D(tId, uv + offs[i] * texel);
            float eobj = floor(e.x / 32.0 + 0.01);
            bool other = abs(eobj - obj) > 0.5;
            // 0) 내부선: 같은 물체 안에서 재질이 바뀌는 곳 (이끼↔바위, 잎↔줄기). 한쪽에만
            if (!other && innerMode > 0.5 && e.x > 0.5 && d.x > e.x + 0.5) inner = 1.0;
            // 1) 물체 경계: 가까운 쪽에 선 (배경 쪽은 항상 멀다)
            if (other && (e.x < 0.5 || d.y < e.y - 0.02)) edge = 1.0;   // (e.x < 0.5 = 배경)
            // 2) 같은 물체 안의 깊이 차이: 가파른 면일수록 기준을 넉넉하게
            float slope = 1.0 / max(0.15, n.z);
            if (!other && e.y - d.y > depthK * slope * max(1.0, d.y * 0.25)) edge = 1.0;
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
              if (abs(floor(e.x / 32.0 + 0.01) - obj) > 0.5) continue;   // 다른 물체·배경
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
        if (noLine) { edge = 0.0; inner = 0.0; }
        vec3 col = c.rgb;
        // 선 색 = 그 자리 색을 진하고 살짝 진하게(채도 올림)
        vec3 dark = pow(col, vec3(1.6)) * lineDark;
        if (edge > 0.5) col = dark;
        else if (inner > 0.5) col = innerMode < 1.5 ? col * innerDark : min(col * innerLight + 0.04, vec3(1.0));
        else if (lo > 0.5 && uPaintDark > 0.5) col = pow(col, vec3(1.3)) * 0.68;                          // 틈: 어둡고 진한 선
        else if (hi > 0.5) col = min(col * hiGain, vec3(1.0)) * vec3(1.03, 1.0, 0.95);  // 밝은 모서리: 그 면보다 한 단계만 밝게(하얗게 튀지 않게), 살짝 따뜻하게
        // 5) 공기(먼 곳은 하늘색으로): 발표처럼 0/25/50/75% 계단으로 섞음 (선까지 함께)
        if (hazeOn > 0.5 && d.x > 0.5) {
          float h = clamp((d.y - hazeNear) / (hazeFar - hazeNear), 0.0, 1.0) * hazeMax;
          // 계단 경계는 바둑판으로 섞어 띠가 딱 끊겨 보이지 않게 (픽셀 아트의 디더)
          float chk = mod(floor(uv.x / texel.x) + floor(uv.y / texel.y), 2.0);
          h = floor(h * 4.0 + (chk - 0.5) * 0.35 + 0.0001) / 4.0;
          h = max(h, 0.0);
          col = mix(col, hazeColor, h);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,depthTest:!1,depthWrite:!1})}function c(i,c,{orthoHeight:l=3,lowH:u=t}={}){let d=n(),f=r(),p=o(),m=s(),h=new e.Mesh(new e.PlaneGeometry(2,2),m);h.frustumCulled=!1;let g=new e.Scene;g.add(h);let _=new e.OrthographicCamera(-1,1,1,-1,0,1),v=new e.OrthographicCamera(-1,1,1,-1,.1,80),y=null,b=null,x=0,S=t;function C(){let t=i.getSize(new e.Vector2),n=Math.max(1,Math.round(t.y/u));S=Math.round(t.y/n),x=Math.round(S*t.x/t.y),y?.dispose(),b?.dispose(),y=new e.WebGLRenderTarget(x,S,{minFilter:e.NearestFilter,magFilter:e.NearestFilter,samples:0}),y.texture.colorSpace=e.SRGBColorSpace,b=new e.WebGLRenderTarget(x,S,{type:e.FloatType,minFilter:e.NearestFilter,magFilter:e.NearestFilter}),m.uniforms.tColor.value=y.texture,m.uniforms.tId.value=b.texture,m.uniforms.texel.value.set(1/x,1/S);let r=x/S;v.top=l/2,v.bottom=-l/2,v.left=-l*r/2,v.right=l*r/2,v.updateProjectionMatrix()}let w=[],T=new Map;function E({on:e,edge:t,lit:n,gain:r,dark:i}={}){i!==void 0&&(m.uniforms.uPaintDark.value=+!!i),r!==void 0&&(m.uniforms.hiGain.value=r),e!==void 0&&(m.uniforms.uPaintOn.value=+!!e),t!==void 0&&(m.uniforms.edgeCos.value=Math.cos(t*Math.PI/180)),n!==void 0&&(m.uniforms.hiLit.value=n)}function D(e){m.uniforms.depthK.value=e}function O({on:e,color:t,near:n,far:r,max:i}={}){let a=m.uniforms;e!==void 0&&(a.hazeOn.value=+!!e),t!==void 0&&a.hazeColor.value.set(t),n!==void 0&&(a.hazeNear.value=n),r!==void 0&&(a.hazeFar.value=r),i!==void 0&&(a.hazeMax.value=i)}function k(t,n=!1,r=!1){let i=n||r?t.uuid+(n?`:nomap`:``)+(r?`:fine`:``):t;if(T.has(i))return T.get(i);let a;return t.isMeshBasicMaterial||t.isShaderMaterial||t.isMeshNormalMaterial?a=t:(a=new e.MeshToonMaterial({color:t.color?t.color.clone():new e.Color(1,1,1),map:n?null:t.map||null,vertexColors:!!t.vertexColors,gradientMap:r?f:d,transparent:t.transparent,opacity:t.opacity,side:t.side,flatShading:!!t.flatShading,alphaTest:t.alphaTest||0,alphaMap:t.alphaMap||null,emissive:t.emissive?t.emissive.clone():new e.Color(0,0,0)}),t.clearcoat>.5&&a.color.multiplyScalar(.8),w.push([t,a])),T.set(i,a),a}let A=1,j=[];function M(e){e.traverse(e=>{if(!e.isMesh||e.userData.spriteReady)return;e.userData.spriteReady=!0,e.userData.glass&&j.push(e),e.userData.feltMat=e.material;let t=!1;for(let n=e;n;n=n.parent)n.userData.spriteId>9e3&&(t=!0);let n=!1;for(let t=e;t&&!n;t=t.parent)t.userData.paint&&(n=t.userData.paint===!0?`rock`:t.userData.paint);e.userData.paintKind=n;let r=!1;for(let t=e;t&&!r;t=t.parent)t.userData.noLine&&(r=!0);e.userData.noLineKind=r,e.userData.toonMat=Array.isArray(e.material)?e.material.map(e=>k(e,t,!!n)):k(e.material,t,!!n);let i=e,o=0;for(;i&&!o;)o=i.userData.spriteId||0,i=i.parent;e.userData.oid=o||A++;let s=e.onBeforeRender;e.onBeforeRender=function(e,t,n,r,i,o){if(i===p){p.uniforms.uId.value=this.userData.oid*32+(this.userData.paintKind?16:0)+(this.userData.noLineKind?8:0)+(o&&o.materialIndex||0)%8;let e=this.userData.cutMap||null;p.uniforms.uCut.value=e||a,p.uniforms.uCutOn.value=+!!e,p.uniformsNeedUpdate=!0}s?.call(this,e,t,n,r,i,o)}})}function N(e,t){if(e.material=t,e.userData.spriteReady){let n=!!e.userData.paintKind;e.userData.feltMat=t,e.userData.toonMat=Array.isArray(t)?t.map(e=>k(e,!1,n)):k(t,!1,n)}}function P(e){c.traverse(t=>{t.isMesh&&t.userData.spriteReady&&(t.material=e?t.userData.toonMat:t.userData.feltMat)})}function F(){for(let[e,t]of w)e.emissive&&(t.emissive.copy(e.emissive),t.emissiveIntensity=e.emissiveIntensity)}let I=new e.Vector3,L=new e.Vector3,R=new e.Vector3,z=()=>l/S;function B(e,t){v.position.copy(e).addScaledVector(t,-20),v.lookAt(e),v.updateMatrixWorld(),v.matrixWorld.extractBasis(I,L,R);let n=z(),r=v.position,i=r.dot(I)/n,a=r.dot(L)/n,o=r.dot(R);i=Math.round(i),a=Math.round(a),x&1&&(i-=.5),S&1&&(a-=.5),r.copy(I).multiplyScalar(i*n).addScaledVector(L,a*n).addScaledVector(R,o),v.updateMatrixWorld()}function V(e){let t=z(),n=e.position,r=n.dot(I),i=n.dot(L);n.addScaledVector(I,Math.round(r/t)*t-r).addScaledVector(L,Math.round(i/t)*t-i)}function H({mode:e,angle:t}={}){e!==void 0&&(m.uniforms.innerMode.value=e),t!==void 0&&(m.uniforms.creaseCos.value=Math.cos(t*Math.PI/180))}let U=new e.Vector3(6,9,9).normalize();function W(e){U.copy(e).normalize()}let G=new e.Color;function K(e=null){m.uniforms.pix.value=z(),m.uniforms.lightView.value.copy(U).transformDirection(v.matrixWorldInverse),F();let t=c.background;i.setRenderTarget(y),i.clear(),i.render(c,v),c.background=null,c.overrideMaterial=p;for(let e of j)e.visible=!1;i.getClearColor(G);let n=i.getClearAlpha();i.setClearColor(0,0),i.setRenderTarget(b),i.clear(),p.uniforms.uId.value=0,i.render(c,v),c.overrideMaterial=null;for(let e of j)e.visible=!0;c.background=t,i.setClearColor(G,n),i.setRenderTarget(e),i.render(g,_)}function q(e){if(e===l)return;l=e;let t=x/S;v.top=e/2,v.bottom=-e/2,v.left=-e*t/2,v.right=e*t/2,v.updateProjectionMatrix()}let J=new e.Vector3;function Y(t){J.copy(t).project(v);let n=i.getSize(new e.Vector2);return[(J.x*.5+.5)*n.x,(-J.y*.5+.5)*n.y]}return C(),{camera:v,setDepthLine:D,prepare:M,setMaterial:N,setInner:H,setSun:W,setPaint:E,setHaze:O,setOrthoHeight:q,toScreen:Y,get orthoHeight(){return l},useToon:P,placeCamera:B,snap:V,render:K,resize:C,get pixel(){return z()},get size(){return[x,S]}}}export{c as t};