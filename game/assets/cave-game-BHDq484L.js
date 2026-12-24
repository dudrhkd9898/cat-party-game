import{$r as e,Dr as t,Qi as n,Rt as r,U as i,_r as a,ar as o,do as s,ea as c,ft as l,hr as u,jr as d,no as f,ro as p,ta as m,tr as h}from"./three.core-CVy_Bt7O.js";import"./felt-doll-DUoxKzvJ.js";var g=360;function _(){return y(new Uint8Array([88,88,88,255,170,170,170,255,255,255,255,255]),3)}function v(){let e=[96,96,96,96,96,96,96,96,132,150,168,186,204,222,240,255];return y(new Uint8Array(e.flatMap(e=>[e,e,e,255])),e.length)}function y(t,n){let r=new l(t,n,1,e);return r.magFilter=r.minFilter=a,r.needsUpdate=!0,r}var b=new l(new Uint8Array([255,255,255,255]),1,1);b.needsUpdate=!0;function x(){return new m({uniforms:{uId:{value:0},uCut:{value:b},uCutOn:{value:0}},vertexShader:`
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
      }`,side:2})}function ee(){return new m({uniforms:{tColor:{value:null},tId:{value:null},texel:{value:new f},lineDark:{value:.6},depthK:{value:.06},innerMode:{value:1},creaseCos:{value:.9},innerDark:{value:.58},innerLight:{value:1.3},uPaintOn:{value:1},uPaintDark:{value:1},hiLit:{value:.55},hiGain:{value:1.3},edgeCos:{value:.94},pix:{value:.01},hazeOn:{value:0},hazeColor:{value:new i(`#a9cdef`)},hazeNear:{value:30},hazeFar:{value:70},hazeMax:{value:.75},lightView:{value:new p(.4,.6,.7).normalize()}},vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`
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
      }`,depthTest:!1,depthWrite:!1})}function S(e,l,{orthoHeight:m=3,lowH:h=g}={}){let y=_(),S=v(),C=x(),w=ee(),T=new o(new d(2,2),w);T.frustumCulled=!1;let E=new c;E.add(T);let te=new t(-1,1,1,-1,0,1),D=new t(-1,1,1,-1,.1,80),O=null,k=null,A=0,j=g;function M(){let t=e.getSize(new f),i=Math.max(1,Math.round(t.y/h));j=Math.round(t.y/i),A=Math.round(j*t.x/t.y),O?.dispose(),k?.dispose(),O=new s(A,j,{minFilter:a,magFilter:a,samples:0}),O.texture.colorSpace=n,k=new s(A,j,{type:r,minFilter:a,magFilter:a}),w.uniforms.tColor.value=O.texture,w.uniforms.tId.value=k.texture,w.uniforms.texel.value.set(1/A,1/j);let o=A/j;D.top=m/2,D.bottom=-m/2,D.left=-m*o/2,D.right=m*o/2,D.updateProjectionMatrix()}let N=[],P=new Map;function ne({on:e,edge:t,lit:n,gain:r,dark:i}={}){i!==void 0&&(w.uniforms.uPaintDark.value=+!!i),r!==void 0&&(w.uniforms.hiGain.value=r),e!==void 0&&(w.uniforms.uPaintOn.value=+!!e),t!==void 0&&(w.uniforms.edgeCos.value=Math.cos(t*Math.PI/180)),n!==void 0&&(w.uniforms.hiLit.value=n)}function F(e){w.uniforms.depthK.value=e}function I({on:e,color:t,near:n,far:r,max:i}={}){let a=w.uniforms;e!==void 0&&(a.hazeOn.value=+!!e),t!==void 0&&a.hazeColor.value.set(t),n!==void 0&&(a.hazeNear.value=n),r!==void 0&&(a.hazeFar.value=r),i!==void 0&&(a.hazeMax.value=i)}function L(e,t=!1,n=!1){let r=t||n?e.uuid+(t?`:nomap`:``)+(n?`:fine`:``):e;if(P.has(r))return P.get(r);let a;return e.isMeshBasicMaterial||e.isShaderMaterial||e.isMeshNormalMaterial?a=e:(a=new u({color:e.color?e.color.clone():new i(1,1,1),map:t?null:e.map||null,vertexColors:!!e.vertexColors,gradientMap:n?S:y,transparent:e.transparent,opacity:e.opacity,side:e.side,flatShading:!!e.flatShading,alphaTest:e.alphaTest||0,alphaMap:e.alphaMap||null,emissive:e.emissive?e.emissive.clone():new i(0,0,0)}),e.clearcoat>.5&&a.color.multiplyScalar(.8),N.push([e,a])),P.set(r,a),a}let R=1,z=[];function B(e){e.traverse(e=>{if(!e.isMesh||e.userData.spriteReady)return;e.userData.spriteReady=!0,e.userData.glass&&z.push(e),e.userData.feltMat=e.material;let t=!1;for(let n=e;n;n=n.parent)n.userData.spriteId>9e3&&(t=!0);let n=!1;for(let t=e;t&&!n;t=t.parent)t.userData.paint&&(n=t.userData.paint===!0?`rock`:t.userData.paint);e.userData.paintKind=n;let r=!1;for(let t=e;t&&!r;t=t.parent)t.userData.noLine&&(r=!0);e.userData.noLineKind=r,e.userData.toonMat=Array.isArray(e.material)?e.material.map(e=>L(e,t,!!n)):L(e.material,t,!!n);let i=e,a=0;for(;i&&!a;)a=i.userData.spriteId||0,i=i.parent;e.userData.oid=a||R++;let o=e.onBeforeRender;e.onBeforeRender=function(e,t,n,r,i,a){if(i===C){C.uniforms.uId.value=this.userData.oid*32+(this.userData.paintKind?16:0)+(this.userData.noLineKind?8:0)+(a&&a.materialIndex||0)%8;let e=this.userData.cutMap||null;C.uniforms.uCut.value=e||b,C.uniforms.uCutOn.value=+!!e,C.uniformsNeedUpdate=!0}o?.call(this,e,t,n,r,i,a)}})}function V(e,t){if(e.material=t,e.userData.spriteReady){let n=!!e.userData.paintKind;e.userData.feltMat=t,e.userData.toonMat=Array.isArray(t)?t.map(e=>L(e,!1,n)):L(t,!1,n)}}function H(e){l.traverse(t=>{t.isMesh&&t.userData.spriteReady&&(t.material=e?t.userData.toonMat:t.userData.feltMat)})}function U(){for(let[e,t]of N)e.emissive&&(t.emissive.copy(e.emissive),t.emissiveIntensity=e.emissiveIntensity)}let W=new p,G=new p,K=new p,q=()=>m/j;function J(e,t){D.position.copy(e).addScaledVector(t,-20),D.lookAt(e),D.updateMatrixWorld(),D.matrixWorld.extractBasis(W,G,K);let n=q(),r=D.position,i=r.dot(W)/n,a=r.dot(G)/n,o=r.dot(K);i=Math.round(i),a=Math.round(a),A&1&&(i-=.5),j&1&&(a-=.5),r.copy(W).multiplyScalar(i*n).addScaledVector(G,a*n).addScaledVector(K,o),D.updateMatrixWorld()}function Y(e){let t=q(),n=e.position,r=n.dot(W),i=n.dot(G);n.addScaledVector(W,Math.round(r/t)*t-r).addScaledVector(G,Math.round(i/t)*t-i)}function X({mode:e,angle:t}={}){e!==void 0&&(w.uniforms.innerMode.value=e),t!==void 0&&(w.uniforms.creaseCos.value=Math.cos(t*Math.PI/180))}let Z=new p(6,9,9).normalize();function re(e){Z.copy(e).normalize()}let Q=new i;function ie(t=null){w.uniforms.pix.value=q(),w.uniforms.lightView.value.copy(Z).transformDirection(D.matrixWorldInverse),U();let n=l.background;e.setRenderTarget(O),e.clear(),e.render(l,D),l.background=null,l.overrideMaterial=C;for(let e of z)e.visible=!1;e.getClearColor(Q);let r=e.getClearAlpha();e.setClearColor(0,0),e.setRenderTarget(k),e.clear(),C.uniforms.uId.value=0,e.render(l,D),l.overrideMaterial=null;for(let e of z)e.visible=!0;l.background=n,e.setClearColor(Q,r),e.setRenderTarget(t),e.render(E,te)}function ae(e){if(e===m)return;m=e;let t=A/j;D.top=e/2,D.bottom=-e/2,D.left=-e*t/2,D.right=e*t/2,D.updateProjectionMatrix()}let $=new p;function oe(t){$.copy(t).project(D);let n=e.getSize(new f);return[($.x*.5+.5)*n.x,(-$.y*.5+.5)*n.y]}return M(),{camera:D,setDepthLine:F,prepare:B,setMaterial:V,setInner:X,setSun:re,setPaint:ne,setHaze:I,setOrthoHeight:ae,toScreen:oe,get orthoHeight(){return m},useToon:H,placeCamera:J,snap:Y,render:ie,resize:M,get pixel(){return q()},get size(){return[A,j]}}}[[-2.05,-1.55,.15],[-1.75,-1.85,.15],[-2.35,-1.25,.15],[-1.9,-1.15,.15],[2.05,-1.55,.15],[1.75,-1.85,.15],[2.35,-1.25,.15],[1.9,-1.15,.15]].map(([e,t,n],r)=>r%2?[e-.1,t-.05,n]:[e+.1,t+.05,n]);var C=`
.cave-tools{position:absolute;right:6px;top:6px;z-index:3;display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:70%;font-family:'Galmuri11',system-ui,sans-serif}
.cave-tools button{font:inherit;font-size:12px;padding:4px 7px;border:2px solid #11131a;background:#fffdf6;color:#2b2a33;cursor:pointer}
.cave-tools button.on{background:#7ff0d8}
.cave-tools .lbl{color:#fff;font-size:11px;align-self:center;text-shadow:1px 1px #000}
.cave-art{position:absolute;right:6px;top:40px;bottom:6px;width:min(330px,92%);overflow-y:auto;z-index:3;background:#2b2a33;border:3px solid #fff;padding:8px 10px;font:12px/1.35 'Galmuri11',system-ui,sans-serif;color:#fff}
.cave-art h4{margin:0 0 4px;font-size:14px}
.cave-art p{margin:2px 0 6px;color:#d8d3c4}
.cave-art .slot{border-top:2px solid #3a3c48;padding:6px 0}
.cave-art .slot b{font-size:13px}
.cave-art .slot small{color:#8f8a9c}
.cave-art .thumbs{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}
.cave-art .thumbs span{display:inline-flex;flex-direction:column;align-items:center;background:#1d1c24;padding:2px;font-size:10px;color:#9ff7e0}
.cave-art .thumbs img{image-rendering:pixelated;height:40px;min-width:20px;object-fit:contain}
.cave-art button{font:inherit;font-size:12px;padding:3px 8px;border:2px solid #11131a;background:#fffdf6;color:#2b2a33;cursor:pointer;margin-right:4px}
.cave-art button.del{background:#4a4b55;color:#fff}
.cave-art .warn{color:#ffb38a}
`,w=`
.cave-tune{position:absolute;left:6px;top:40px;bottom:6px;width:min(250px,62%);overflow-y:auto;z-index:3;background:rgba(43,42,51,.88);border:3px solid #fff;padding:6px 8px;font:12px/1.3 'Galmuri11',system-ui,sans-serif;color:#fff}
.cave-tune h4{margin:0 0 2px;font-size:14px}
.cave-tune h5{margin:8px 0 2px;font-size:12px;color:#9ff7e0;border-top:2px solid #3a3c48;padding-top:5px}
.cave-tune label{display:grid;grid-template-columns:1fr 44px;align-items:center;gap:2px 6px;margin:3px 0}
.cave-tune label span{grid-column:1}.cave-tune label output{text-align:right;color:#ffe9a8}
.cave-tune input[type=range]{grid-column:1 / span 2;width:100%;margin:0;height:22px}
.cave-tune input[type=color]{width:44px;height:24px;padding:0;border:2px solid #11131a;background:none}
.cave-tune .btns{display:flex;gap:4px;margin:8px 0 4px}
.cave-tune button{font:inherit;padding:5px 7px;border:2px solid #11131a;background:#fffdf6;color:#2b2a33;cursor:pointer}
.cave-tune textarea{width:100%;box-sizing:border-box;height:70px;font:10px/1.2 monospace;background:#1d1c24;color:#d8d3c4;border:2px solid #3a3c48}
.cave-tune p{margin:2px 0;color:#d8d3c4;font-size:11px}
/* 휴대폰(세로): 그림을 가리지 않게 화면 아래쪽(조작 칸 자리)에 깔림 */
@media (max-width:700px){.cave-tune{position:fixed;left:0;right:0;top:auto;bottom:0;width:auto;height:46vh;background:#2b2a33;z-index:50}}`;h.degToRad(40);var T=C+w+`
.cave-hud{position:absolute;inset:0;pointer-events:none;font-family:'Galmuri11',system-ui,sans-serif;color:#fff}
.cave-hud i{display:inline-block;width:10px;height:10px;border:2px solid #fff;margin-right:3px;vertical-align:middle}
.cave-hud .ctop{position:absolute;left:8px;top:8px;right:8px;display:flex;justify-content:space-between;align-items:center;text-shadow:2px 0 #000,-2px 0 #000,0 2px #000,0 -2px #000}
.cave-hud .ctime{font-size:22px;font-weight:700;color:#9ff7e0}
.cave-hud .ccats{position:absolute;left:8px;top:36px;display:flex;flex-wrap:wrap;gap:6px;font-size:12px}
.cave-hud .ccats span{background:rgba(0,0,0,.55);padding:2px 6px}
.cave-hud .ccats span.out{opacity:.35;text-decoration:line-through}
.cave-hud .cbig{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font-size:48px;font-weight:700;color:#ffe27a;text-shadow:3px 0 #2b2a33,-3px 0 #2b2a33,0 3px #2b2a33,0 -3px #2b2a33}
.cave-hud .cwarn{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);background:#2b2a33;border:3px solid #9ff7e0;padding:4px 12px;font-size:16px;white-space:nowrap}
.cave-hud .cend{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#2b2a33;border:3px solid #fff;padding:10px 18px;font-size:17px;display:grid;gap:4px}
.cave-pad{display:grid;grid-template-columns:1fr auto;grid-template-rows:1fr auto;gap:8px;height:100%;min-height:200px}
.cave-pad .stick{position:relative;border-radius:50%;background:#1d1c24;border:3px solid #11131a;aspect-ratio:1;max-height:200px;align-self:center;justify-self:center;width:min(100%,200px);touch-action:none}
.cave-pad .knob{position:absolute;left:50%;top:50%;width:40%;height:40%;margin:-20% 0 0 -20%;border-radius:50%;background:#fffdf6;border:3px solid #11131a}
.cave-pad .cbtns{display:grid;gap:10px;align-content:center}
#pad .cave-pad .cbtns button{font:inherit;font-size:20px;font-weight:700;width:96px;height:72px;border:3px solid #11131a;box-shadow:0 3px 0 #11131a;background:#fffdf6;color:#2b2a33;touch-action:none}
#pad .cave-pad .cbtns .cpush{color:#fff;text-shadow:2px 0 #2b2a33,-2px 0 #2b2a33,0 2px #2b2a33,0 -2px #2b2a33}
.cave-pad .chint{grid-column:1/3;margin:0;font-size:11px;color:#8f8a9c}
`;export{S as n,T as t};