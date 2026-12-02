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
      }`,side:2})}function v(){return new l({uniforms:{tColor:{value:null},tId:{value:null},texel:{value:new r},lineDark:{value:.6},innerDark:{value:.78}},vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`
      uniform sampler2D tColor, tId;
      uniform vec2 texel;
      uniform float lineDark, innerDark;
      varying vec2 vUv;
      vec3 nrm(vec4 d) { return vec3(d.z, d.w, sqrt(max(0.0, 1.0 - d.z * d.z - d.w * d.w))); }
      void main() {
        // 큰 화면의 이 픽셀이 속한 작은 픽셀의 한가운데를 읽음 (네모 픽셀 그대로)
        vec2 uv = (floor(vUv / texel) + 0.5) * texel;
        vec4 c = texture2D(tColor, uv);
        vec4 d = texture2D(tId, uv);
        float edge = 0.0, inner = 0.0;
        if (d.x > 0.5) {
          vec3 n = nrm(d);
          vec2 offs[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
          for (int i = 0; i < 4; i++) {
            vec4 e = texture2D(tId, uv + offs[i] * texel);
            bool other = abs(e.x - d.x) > 0.5;
            // 1) 물체 경계: 가까운 쪽에 선 (배경 쪽은 항상 멀다)
            if (other && (e.x < 0.5 || d.y < e.y - 0.02)) edge = 1.0;
            // 2) 같은 물체 안의 깊이 차이: 가파른 면일수록 기준을 넉넉하게
            float slope = 1.0 / max(0.15, n.z);
            if (!other && e.y - d.y > 0.06 * slope * max(1.0, d.y * 0.25)) edge = 1.0;
            // 3) 주름(면 방향이 크게 꺾이는 곳): 옅은 안쪽 선
            if (!other && dot(n, nrm(e)) < 0.55) inner = 1.0;
          }
        }
        vec3 col = c.rgb;
        // 선 색 = 그 자리 색을 진하고 살짝 진하게(채도 올림)
        vec3 dark = pow(col, vec3(1.6)) * lineDark;
        if (edge > 0.5) col = dark;
        else if (inner > 0.5) col *= innerDark;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,depthTest:!1,depthWrite:!1})}function y(o,l,{orthoHeight:m=3}={}){let y=g(),b=_(),x=v(),S=new p(new a(2,2),x);S.frustumCulled=!1;let C=new n;C.add(S);let w=new c(-1,1,1,-1,0,1),T=new c(-1,1,1,-1,.1,80),E=null,D=null,O=0,k=h;function A(){let n=o.getSize(new r),i=Math.max(1,Math.round(n.y/h));k=Math.round(n.y/i),O=Math.round(k*n.x/n.y),E?.dispose(),D?.dispose(),E=new d(O,k,{minFilter:u,magFilter:u,samples:0}),E.texture.colorSpace=t,D=new d(O,k,{type:e,minFilter:u,magFilter:u}),x.uniforms.tColor.value=E.texture,x.uniforms.tId.value=D.texture,x.uniforms.texel.value.set(1/O,1/k);let a=O/k;T.top=m/2,T.bottom=-m/2,T.left=-m*a/2,T.right=m*a/2,T.updateProjectionMatrix()}let j=[],M=new Map;function N(e,t=!1){let n=t?e.uuid+`:nomap`:e;if(M.has(n))return M.get(n);let r;return e.isMeshBasicMaterial||e.isShaderMaterial||e.isMeshNormalMaterial?r=e:(r=new f({color:e.color?e.color.clone():new s(1,1,1),map:t?null:e.map||null,vertexColors:!!e.vertexColors,gradientMap:y,transparent:e.transparent,opacity:e.opacity,side:e.side,flatShading:!!e.flatShading,alphaTest:e.alphaTest||0,emissive:e.emissive?e.emissive.clone():new s(0,0,0)}),e.clearcoat>.5&&r.color.multiplyScalar(.8),j.push([e,r])),M.set(n,r),r}let P=1;function F(e){e.traverse(e=>{if(!e.isMesh||e.userData.spriteReady)return;e.userData.spriteReady=!0,e.userData.feltMat=e.material;let t=!1;for(let n=e;n;n=n.parent)n.userData.spriteId>9e3&&(t=!0);e.userData.toonMat=Array.isArray(e.material)?e.material.map(e=>N(e,t)):N(e.material,t);let n=e,r=0;for(;n&&!r;)r=n.userData.spriteId||0,n=n.parent;e.userData.oid=r||P++;let i=e.onBeforeRender;e.onBeforeRender=function(e,t,n,r,a,o){a===b&&(b.uniforms.uId.value=this.userData.oid,b.uniformsNeedUpdate=!0),i?.call(this,e,t,n,r,a,o)}})}function I(e){l.traverse(t=>{t.isMesh&&t.userData.spriteReady&&(t.material=e?t.userData.toonMat:t.userData.feltMat)})}function L(){for(let[e,t]of j)e.emissive&&(t.emissive.copy(e.emissive),t.emissiveIntensity=e.emissiveIntensity)}let R=new i,z=new i,B=new i,V=()=>m/k;function H(e,t){T.position.copy(e).addScaledVector(t,-20),T.lookAt(e),T.updateMatrixWorld(),T.matrixWorld.extractBasis(R,z,B);let n=V(),r=T.position,i=r.dot(R)/n,a=r.dot(z)/n,o=r.dot(B);i=Math.round(i),a=Math.round(a),O&1&&(i-=.5),k&1&&(a-=.5),r.copy(R).multiplyScalar(i*n).addScaledVector(z,a*n).addScaledVector(B,o),T.updateMatrixWorld()}function U(e){let t=V(),n=e.position,r=n.dot(R),i=n.dot(z);n.addScaledVector(R,Math.round(r/t)*t-r).addScaledVector(z,Math.round(i/t)*t-i)}let W=new s;function G(){L();let e=l.background;o.setRenderTarget(E),o.clear(),o.render(l,T),l.background=null,l.overrideMaterial=b,o.getClearColor(W);let t=o.getClearAlpha();o.setClearColor(0,0),o.setRenderTarget(D),o.clear(),b.uniforms.uId.value=0,o.render(l,T),l.overrideMaterial=null,l.background=e,o.setClearColor(W,t),o.setRenderTarget(null),o.render(C,w)}function K(e){if(e===m)return;m=e;let t=O/k;T.top=e/2,T.bottom=-e/2,T.left=-e*t/2,T.right=e*t/2,T.updateProjectionMatrix()}let q=new i;function J(e){q.copy(e).project(T);let t=o.getSize(new r);return[(q.x*.5+.5)*t.x,(-q.y*.5+.5)*t.y]}return A(),{camera:T,prepare:F,setOrthoHeight:K,toScreen:J,get orthoHeight(){return m},useToon:I,placeCamera:H,snap:U,render:G,resize:A,get pixel(){return V()},get size(){return[O,k]}}}export{y as t};