import{Et as e,I as t,It as n,Lt as r,R as i,Tt as a,U as o,Xt as s,Zt as c,ct as l,dt as u,h as d,k as f,lt as p,mt as m,tn as h,v as g,xt as _}from"./sew-Fy1Iia3K.js";var v=class extends n{constructor(){super(),this.name=`RoomEnvironment`,this.position.y=-3.5;let t=new d;t.deleteAttribute(`uv`);let n=new m({side:1}),r=new m,i=new e(16777215,900,28,2);i.position.set(.418,16.199,.3),this.add(i);let a=new p(t,n);a.position.set(-.757,13.219,.717),a.scale.set(31.713,28.305,28.591),this.add(a);let s=new o(t,r,6),c=new _;c.position.set(-10.906,2.009,1.846),c.rotation.set(0,-.195,0),c.scale.set(2.328,7.905,4.651),c.updateMatrix(),s.setMatrixAt(0,c.matrix),c.position.set(-5.607,-.754,-.758),c.rotation.set(0,.994,0),c.scale.set(1.97,1.534,3.955),c.updateMatrix(),s.setMatrixAt(1,c.matrix),c.position.set(6.167,.857,7.803),c.rotation.set(0,.561,0),c.scale.set(3.927,6.285,3.687),c.updateMatrix(),s.setMatrixAt(2,c.matrix),c.position.set(-2.017,.018,6.124),c.rotation.set(0,.333,0),c.scale.set(2.002,4.566,2.064),c.updateMatrix(),s.setMatrixAt(3,c.matrix),c.position.set(2.291,-.756,-2.621),c.rotation.set(0,-.286,0),c.scale.set(1.546,1.552,1.496),c.updateMatrix(),s.setMatrixAt(4,c.matrix),c.position.set(-2.193,-.369,-5.547),c.rotation.set(0,.516,0),c.scale.set(3.875,3.487,2.986),c.updateMatrix(),s.setMatrixAt(5,c.matrix),this.add(s);let l=new p(t,y(50));l.position.set(-16.116,14.37,8.208),l.scale.set(.1,2.428,2.739),this.add(l);let u=new p(t,y(50));u.position.set(-16.109,18.021,-8.207),u.scale.set(.1,2.425,2.751),this.add(u);let f=new p(t,y(17));f.position.set(14.904,12.198,-1.832),f.scale.set(.15,4.265,6.331),this.add(f);let h=new p(t,y(43));h.position.set(-.462,8.89,14.52),h.scale.set(4.38,5.441,.088),this.add(h);let g=new p(t,y(20));g.position.set(3.235,11.486,-12.541),g.scale.set(2.5,2,.1),this.add(g);let v=new p(t,y(100));v.position.set(0,20,0),v.scale.set(1,.1,1),this.add(v)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function y(e){return new u({color:0,emissive:16777215,emissiveIntensity:e})}var b=`out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;function x(e){let o=e.getDrawingBufferSize(new c),u=new h(o.x,o.y,{samples:4,type:i,depthBuffer:!0,generateMipmaps:!1});u.depthTexture=new f(o.x,o.y,s);let d=new h(o.x,o.y,{depthBuffer:!1,generateMipmaps:!1}),m=new h(o.x,o.y,{type:i,depthBuffer:!1,generateMipmaps:!1}),_=new h(o.x,o.y,{type:i,depthBuffer:!1,generateMipmaps:!1}),v={value:new c(1/o.x,1/o.y)},y=new r({glslVersion:t,depthTest:!1,depthWrite:!1,uniforms:{tDepth:{value:u.depthTexture},uTexel:v,uInverse:{value:new l},uScale:{value:1},uReach:{value:.5}},vertexShader:b,fragmentShader:`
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
      }`}),x=new r({glslVersion:t,depthTest:!1,depthWrite:!1,uniforms:{tColor:{value:u.texture},tDark:{value:d.texture},tDepth:{value:u.depthTexture},uTexel:v,uNear:{value:.3},uFar:{value:400},uDeep:{value:.8}},vertexShader:b,fragmentShader:`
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
      }`}),S=new r({glslVersion:t,depthTest:!1,depthWrite:!1,uniforms:{tColor:{value:m.texture},tDepth:{value:u.depthTexture},uTexel:v,uNear:{value:.3},uFar:{value:400},uFocus:{value:8},uLens:{value:26},uMost:{value:22},uStep:{value:1.5}},vertexShader:b,fragmentShader:`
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
      }`}),C=new r({glslVersion:t,depthTest:!1,depthWrite:!1,uniforms:{tColor:{value:_.texture},uExposure:{value:1},uTime:{value:0},uGrain:{value:.022},uSize:{value:o.clone()}},vertexShader:b,fragmentShader:`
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
      }`}),w=new p(new a(2,2),S);w.frustumCulled=!1;let T=new n;T.add(w);let E=new g,D=(t,n)=>{w.material=t,e.setRenderTarget(n),e.render(T,E)};return{focus:S.uniforms,develop:C.uniforms,depth:u.depthTexture,overlay:null,resize(){e.getDrawingBufferSize(o);for(let e of[u,d,m,_])e.setSize(o.x,o.y);v.value.set(1/o.x,1/o.y),C.uniforms.uSize.value.copy(o)},render(t,n,r){let i=o.y/1080;for(let e of[S.uniforms,x.uniforms])e.uNear.value=n.near,e.uFar.value=n.far;S.uniforms.uFocus.value=r,S.uniforms.uLens.value=this.lens*i,S.uniforms.uMost.value=this.most*i,e.setRenderTarget(u),e.clear(),e.render(t,n),this.deep>0?(y.uniforms.uInverse.value.copy(n.projectionMatrixInverse),y.uniforms.uScale.value=n.projectionMatrix.elements[5]*o.y*.5,y.uniforms.uReach.value=this.reach,x.uniforms.uDeep.value=this.deep,D(y,d),D(x,m),S.uniforms.tColor.value=m.texture):S.uniforms.tColor.value=u.texture,D(S,_),this.overlay&&e.render(this.overlay,n),D(C,null)},lens:20,most:15,reach:.5,deep:.8}}export{v as n,x as t};