import{$ as e,A as t,C as n,D as r,Dt as i,E as a,Et as o,F as s,G as c,H as l,I as u,K as d,M as f,N as p,O as m,Ot as h,Q as g,R as _,St as v,Y as y,Z as b,_ as x,at as S,b as C,c as w,d as T,dt as E,g as D,gt as O,h as k,ht as A,it as ee,j as te,k as ne,kt as j,lt as re,mt as ie,q as ae,r as oe,rt as se,s as ce,st as le,u as ue,ut as M,v as de,w as N,yt as fe}from"./camp-scene-B9F6mY_1.js";import{t as P}from"./en-glyph-DeKUliMk.js";var pe={view:[0,-.5,-.8660254],band:1,reach:.6,hold:[.4,2.5,.05],win:[24,4],pad:[3,1],detour:[.6,1.5,4,.2],spike:40,simplify:.02,step:.05,sigma:.2,near:.2,maxSeg:32,wrap:40};function F(e,t,n,r={}){let i={...pe,...r},a=n.length,o=e.length/3,s=t=>e[t*3],c=t=>e[t*3+1],l=t=>e[t*3+2],[u,d,f]=i.view;{let e=Math.hypot(u,d,f)||1;u/=e,d/=e,f/=e}let p=1-u*u,m=-u*d,h=-u*f;{let e=Math.hypot(p,m,h)||1;p/=e,m/=e,h/=e}let g=d*h-f*m,_=f*p-u*h,v=u*m-d*p,y=(e,t,n)=>e*p+t*m+n*h,b=(e,t,n)=>e*g+t*_+n*v,x=(e,t,n)=>e*u+t*d+n*f,S=new Float64Array(o*2);for(let e=0;e<o;e++)S[e*2]=y(s(e),c(e),l(e)),S[e*2+1]=b(s(e),c(e),l(e));let C=(e,t)=>Math.hypot(S[e*2]-S[t*2],S[e*2+1]-S[t*2+1]),w=(e,t,n)=>{let r=S[t*2],i=S[t*2+1],a=S[n*2]-r,o=S[n*2+1]-i,s=a*a+o*o,c=S[e*2]-r,l=S[e*2+1]-i,u=s>0?Math.max(0,Math.min(1,(c*a+l*o)/s)):0;return Math.hypot(c-u*a,l-u*o)},T=new Uint8Array(o);for(let e=0;e<a;e++)if(n[e])for(let n=0;n<3;n++)T[t[e*3+n]]=1;let E=new Map;for(let e=0;e<a;e++)for(let r=0;r<3;r++){let i=t[e*3+r],a=t[e*3+(r+1)%3];if(i===a)continue;if(i>a){let e=i;i=a,a=e}let s=i*o+a,c=E.get(s);c||(c=[i,a,-1,-1],E.set(s,c)),n[e]?c[2]<0&&(c[2]=e):c[3]<0&&(c[3]=e)}let D=(n,r)=>(e[t[n*3]*3+r]+e[t[n*3+1]*3+r]+e[t[n*3+2]*3+r])/3,O=e=>{let n=t[e*3],r=t[e*3+1],i=t[e*3+2],a=s(r)-s(n),o=c(r)-c(n),p=l(r)-l(n),m=s(i)-s(n),h=c(i)-c(n),g=l(i)-l(n);return-((o*g-p*h)*u+(p*m-a*g)*d+(a*h-o*m)*f)>0},k=[],A=[],ee=[],te=[];for(let[e,t,n,r]of E.values()){if(n<0||r<0)continue;let i=D(n,0)-D(r,0),a=D(n,1)-D(r,1),o=D(n,2)-D(r,2),s=Math.hypot(i,a,o)||1;k.push(e),A.push(t),ee.push(i/s,a/s,o/s),te.push(O(n)&&O(r)?1:0)}let ne=k.length,j=new Map;for(let e=0;e<ne;e++)for(let t of[k[e],A[e]]){let n=j.get(t);n||j.set(t,n=[]),n.push(e)}let re=new Uint8Array(ne),ie=[],ae=(e,t)=>{let n=[e],r=[],i=e,a=t;for(;;){re[a]=1,r.push(a);let t=k[a]===i?A[a]:k[a];n.push(t);let o=j.get(t);if(o.length!==2||t===e)break;let s=o[0]===a?o[1]:o[0];if(re[s])break;i=t,a=s}return{ids:n,eds:r,closed:n[0]===n[n.length-1]}};for(let[e,t]of j)if(t.length!==2)for(let n of t)re[n]||ie.push(ae(e,n));for(let e=0;e<ne;e++)re[e]||ie.push(ae(k[e],e));for(let e of ie){let t=e.ids.length,n=new Float64Array(t*3);for(let r=0;r<t;r++){let i=0,a=0,o=0;for(let n of[r-1,r]){let r=n;if(e.closed&&(r=(n+t-1)%(t-1)),r<0||r>=e.eds.length)continue;let s=e.eds[r];i+=ee[s*3],a+=ee[s*3+1],o+=ee[s*3+2]}let s=Math.hypot(i,a,o)||1;n[r*3]=i/s,n[r*3+1]=a/s,n[r*3+2]=o/s}e.S=n}let[oe,se,ce,le]=i.detour,ue=Math.cos(i.spike*Math.PI/180),M={edges:ne,chains:ie.length,closed:0,detours:0,angularPts:0,smoothPts:0},de=(e,t,n)=>{let r=S[e*2]-S[t*2],i=S[e*2+1]-S[t*2+1],a=S[n*2]-S[t*2],o=S[n*2+1]-S[t*2+1],s=Math.hypot(r,i)*Math.hypot(a,o);return s>1e-12?(r*a+i*o)/s:-1};for(let e of ie){e.closed&&M.closed++;let t=e.ids.map((e,t)=>t);for(let n=!0,r=0;n&&r<400;r++){n=!1;for(let r=0;r<t.length&&!n;r++)for(let a=Math.min(ce,t.length-r-2);a>=1;a--){let o=e.ids[t[r]],s=e.ids[t[r+a+1]],c=C(o,s);if(c>oe)continue;let l=0;for(let n=r;n<=r+a;n++)l+=C(e.ids[t[n]],e.ids[t[n+1]]);if(!(l>se*Math.max(c,1e-4)||a===1&&de(o,e.ids[t[r+1]],s)>ue))continue;let u=0;for(let n=t[r]+1;n<t[r+a+1];n++)u=Math.max(u,w(e.ids[n],o,s));if(!(u>le)){i.log&&i.log.push([c,l,u,a]),t.splice(r+1,a),M.detours++,n=!0;break}}}e.keep=t}let N=(e,t,n)=>{let r=0,i=0;for(let a=Math.max(0,t-1);a<Math.min(e.eds.length,n+1);a++)r++,i+=te[e.eds[a]];return+(r>0&&i===r)},fe=(e,t)=>Math.hypot(s(e)-s(t),c(e)-c(t),l(e)-l(t)),P=[],F=[];for(let e of ie){let t=e.keep,n=e.ids.length,r=new Uint8Array(t.length);r[0]=r[t.length-1]=1;let a=[[0,t.length-1]];for(;a.length;){let[n,o]=a.pop(),s=-1,c=-1;for(let r=n+1;r<o;r++){let i=w(e.ids[t[r]],e.ids[t[n]],e.ids[t[o]]);i>s&&(s=i,c=r)}c>=0&&s>i.simplify&&(r[c]=1,a.push([n,c],[c,o]))}let o=t.filter((e,t)=>r[t]),u=new Float64Array(o.length*3),d=new Float64Array(o.length*3);o.forEach((t,n)=>{let r=e.ids[t];u[n*3]=s(r),u[n*3+1]=c(r),u[n*3+2]=l(r);for(let r=0;r<3;r++)d[n*3+r]=e.S[t*3+r]});let f=new Int32Array(n),p=new Uint8Array(Math.max(0,o.length-1));for(let t=0;t+1<o.length;t++){for(let e=o[t];e<=o[t+1];e++)f[e]=t;p[t]=N(e,o[t],o[t+1])}F.push(K({X:u,S:d,closed:e.closed,map:f,vis:p})),M.angularPts+=o.length;let m=[],h=[],g=new Int32Array(n),_=[];for(let n=0;n+1<t.length;n++){let r=e.ids[t[n]],a=e.ids[t[n+1]],o=Math.max(1,Math.round(fe(r,a)/i.step)),u=m.length/3,d=N(e,t[n],t[n+1]);for(let e=0;e<o;e++)_.push(d);for(let e=t[n];e<=t[n+1];e++)g[e]=Math.min(u+o-1,u+Math.floor((e-t[n])/Math.max(1,t[n+1]-t[n])*o));for(let i=0;i<o;i++){let u=i/o;m.push(s(r)+(s(a)-s(r))*u,c(r)+(c(a)-c(r))*u,l(r)+(l(a)-l(r))*u);for(let r=0;r<3;r++)h.push(e.S[t[n]*3+r]*(1-u)+e.S[t[n+1]*3+r]*u)}}let v=t[t.length-1],y=e.ids[v];m.push(s(y),c(y),l(y));for(let t=0;t<3;t++)h.push(e.S[v*3+t]);let b=Float64Array.from(m),x=Float64Array.from(h),S=b.length/3,C=Math.round(2*(i.sigma/i.step)**2),T=new Float64Array(S*3);for(let t of[b,x])for(let n=0;n<C;n++){for(let n=0;n<S;n++){let r=n-1,i=n+1;if(e.closed)r<0&&(r=S-2),i>S-1&&(i=1);else if(r<0||i>S-1){for(let e=0;e<3;e++)T[n*3+e]=t[n*3+e];continue}for(let e=0;e<3;e++)T[n*3+e]=.5*t[n*3+e]+.25*(t[r*3+e]+t[i*3+e])}t.set(T)}if(e.closed&&S>1)for(let e=0;e<3;e++)b[(S-1)*3+e]=b[e],x[(S-1)*3+e]=x[e];P.push(K({X:b,S:x,closed:e.closed,map:g,vis:Uint8Array.from(_)})),M.smoothPts+=S}let I=new Map;for(let[e,t]of E.values()){let n=fe(e,t);for(let[r,i]of[[e,t],[t,e]]){let e=I.get(r);e||I.set(r,e=[]),e.push(i,n)}}let L=new Int32Array(o).fill(-1),me=new Int32Array(o),R=new Float64Array(o).fill(1/0),z=[],B=(e,t)=>{z.push([e,t]);let n=z.length-1;for(;n>0;){let e=n-1>>1;if(z[e][0]<=z[n][0])break;[z[e],z[n]]=[z[n],z[e]],n=e}},he=()=>{let e=z[0],t=z.pop();if(z.length){z[0]=t;let e=0;for(;;){let t=e*2+1,n=t+1,r=e;if(t<z.length&&z[t][0]<z[r][0]&&(r=t),n<z.length&&z[n][0]<z[r][0]&&(r=n),r===e)break;[z[r],z[e]]=[z[e],z[r]],e=r}}return e};for(ie.forEach((e,t)=>{for(let n=0;n<e.ids.length-+!!e.closed;n++){let r=e.ids[n];R[r]>0&&(R[r]=0,L[r]=t,me[r]=n,B(0,r))}});z.length;){let[e,t]=he();if(e>R[t])continue;let n=I.get(t);if(n)for(let r=0;r<n.length;r+=2){let a=n[r],o=e+n[r+1];o<R[a]&&o<=i.reach&&(R[a]=o,L[a]=L[t],me[a]=me[t],B(o,a))}}let ge=i.band,_e=[0,0],ve=new Uint8Array(o);for(let e=0;e<a;e++)if(!n[e])for(let n=0;n<3;n++)ve[t[e*3+n]]=1;let V=new Float32Array(o);for(let e=0;e<o;e++)V[e]=T[e]&&ve[e]?0:(T[e]?1:-1)*Math.min(ge,R[e]);let[ye,be,xe]=i.hold,Se=(e,t,n,r,i,a)=>{let o=e.U,s=e.N,c=e.X.length/3-1,l=1/0,u=-1,d=0;for(let s=-n;s<=n;s++){let n=t+s;if(e.closed)n=(n%c+c)%c;else if(n<0||n>=c)continue;if(!e.O[n])continue;let f=o[n*2+2]-o[n*2],p=o[n*2+3]-o[n*2+1],m=f*f+p*p;if(m<1e-12)continue;let h=Math.max(0,Math.min(1,((r-o[n*2])*f+(i-o[n*2+1])*p)/m)),g=Math.hypot(r-o[n*2]-h*f,i-o[n*2+1]-h*p);g<l&&Math.abs(a-(e.Zd[n]+(e.Zd[n+1]-e.Zd[n])*h))<=be*g+xe&&(l=g,u=n,d=h)}if(u<0)return!1;let f=o[u*2]+(o[u*2+2]-o[u*2])*d,p=o[u*2+1]+(o[u*2+3]-o[u*2+1])*d,m=s[u*2],h=s[u*2+1];if(d>=1){let t=u+1;e.closed&&(t%=c),t<c&&(m+=s[t*2],h+=s[t*2+1])}let g=(r-f)*m+(i-p)*h;return _e[0]=d>0&&d<1?g:g>=0?l:-l,_e[1]=u,!0},H=(e,t)=>{let n=new Float32Array(o),r=new Int32Array(o).fill(-1);for(let i=0;i<o;i++){let a=L[i];a<0||!Se(e[a],e[a].map[me[i]],t,S[i*2],S[i*2+1],x(s(i),c(i),l(i)))?n[i]=V[i]:(n[i]=Math.max(V[i]-ye,Math.min(V[i]+ye,_e[0])),r[i]=_e[1])}return{out:n,seg:r}},Ce=H(P,i.win[0]),we=H(F,i.win[1]),Te=1024,Ee=i.wrap,De=i.maxSeg,Oe=[[],[]],U=0;[P,F].forEach((e,t)=>e.forEach(e=>{Oe[t].push(U),U+=e.X.length/3+(e.closed?Ee:0)}));let W=new Float32Array(Math.ceil(U/Te)*Te*4);[P,F].forEach((e,t)=>e.forEach((e,n)=>{let r=e.X.length/3,i=r-1,a=r+(e.closed?Ee:0);for(let r=0;r<a;r++){let a=e.closed&&i>0?r%i:r,o=Math.max(0,Math.min(i-1,a)),s=(Oe[t][n]+r)*4;W[s]=e.U[a*2],W[s+1]=e.U[a*2+1],W[s+2]=e.Zd[a],W[s+3]=i>0?e.O[o]:0}}));let G=[new Float32Array(a*4),new Float32Array(a*4)];return[[P,Ce,i.pad[0]],[F,we,i.pad[1]]].forEach(([e,n,r],o)=>{let s=G[o];for(let c=0;c<a;c++){let a=!1,l=0,u=1/0,d=0,f=!1,p=[];for(let e=0;e<3;e++){let i=t[c*3+e],o=n.out[i],s=o>=0?1:-1;e===0?l=s:s!==l&&(a=!0),u=Math.min(u,Math.abs(o)),d=Math.max(d,C(i,t[c*3+(e+1)%3])),n.seg[i]>=0&&(f=!0,p.push([L[i],n.seg[i]-r,n.seg[i]+r]))}if(!f||!a&&u>Math.max(i.near,d))continue;let m=[];for(let[t,n,r]of p){let i=e[t].X.length/3-1,a=n,o=r,s=!1;for(let n of m){if(n[0]!==t)continue;let r=0;if(e[t].closed&&(r=i*Math.round((n[1]-a)/i)),a+r<=n[2]+1&&o+r>=n[1]-1){n[1]=Math.min(n[1],a+r),n[2]=Math.max(n[2],o+r),s=!0;break}}s||m.push([t,a,o])}let h=0;for(let[t,n,r]of m){if(h>=2)break;let i=e[t],a=i.X.length/3-1,l=n,u=r;if(i.closed){for(;l<0;)l+=a,u+=a;for(;l>=a;)l-=a,u-=a;u=Math.min(u,a+Ee-1)}else l=Math.max(0,l),u=Math.min(a-1,u);u<l||u-l+1>De||(s[c*4+h*2]=Oe[o][t]+l,s[c*4+h*2+1]=u-l+1,h++)}}}),M.packTexels=U,M.packRows=W.length/4/Te,{smooth:Ce.out,angular:we.out,lines:{smooth:P,angular:F},pack:{data:W,width:Te,height:W.length/4/Te,axes:[p,m,h,g,_,v,u,d,f],hold:i.hold},triSeg:G,stats:M};function K(e){let{X:t,S:n}=e,r=t.length/3,i=new Float64Array(r*2),a=new Float64Array(Math.max(0,r-1)*2);for(let e=0;e<r;e++)i[e*2]=y(t[e*3],t[e*3+1],t[e*3+2]),i[e*2+1]=b(t[e*3],t[e*3+1],t[e*3+2]);let o=0,s=new Float64Array(Math.max(0,r-1));for(let e=0;e+1<r;e++){let t=i[e*2+2]-i[e*2],r=i[e*2+3]-i[e*2+1],c=Math.hypot(t,r);if(c<1e-9)continue;let l=-r/c,u=t/c,d=(n[e*3]+n[e*3+3])/2,f=(n[e*3+1]+n[e*3+4])/2,p=(n[e*3+2]+n[e*3+5])/2,m=y(d,f,p),h=b(d,f,p),g=Math.hypot(m,h)||1;s[e]=(m*l+h*u)/g,o+=s[e]*c,a[e*2]=l,a[e*2+1]=u}let c=new Int8Array(Math.max(0,r-1)),l=new Float64Array(r);for(let t=0;t+1<r;t++){let n=(Math.abs(s[t])>.3?Math.sign(s[t]):o>=0?1:-1)*+!!e.vis[t];c[t]=n,a[t*2]*=n,a[t*2+1]*=n}for(let e=0;e<r;e++)l[e]=x(t[e*3],t[e*3+1],t[e*3+2]);return e.U=i,e.N=a,e.O=c,e.Zd=l,e}}var I=e=>new i(parseInt(e.slice(1,3),16)/255,parseInt(e.slice(3,5),16)/255,parseInt(e.slice(5,7),16)/255),L={rock:`#DEAEA2`,cliff:`#A27E8A`},me={video:{rock:`#E8CB96`,cliff:`#B09969`,warm:`#F3D7A4`,cool:`#98976D`,deep:`#9B9A90`,ink:`#322D57`,k:[.24,.2,.32,.45],sat:[1,1,1,1],cast:[.6,.62,.87],pebble:`#BFAE90`},bright:{rock:`#CBB3BD`,cliff:`#9A8485`,warm:`#FFF0EA`,cool:`#6A6270`,deep:`#4E4A66`,ink:`#2E2A3E`,k:[.24,.2,.32,.45],sat:[1,1,1.05,1]},before:{rock:`#DEAEA2`,cliff:`#A27E8A`,warm:`#FFE9B0`,cool:`#7068B0`,deep:`#40387A`,ink:`#33214D`,k:[.24,.2,.32,.45],sat:[1,1.15,1.2,1.1]}},R={video:{zone:[`#8F8A3D`,`#7B8536`,`#64732E`,`#52632B`],cast:[.62,.66,.84]},before:null};function z(t,a={}){let s=t.P,c=t.COL,u=!!a.smooth,d=new Set,f={uIslMode:{value:0},uIslSunMax:{value:1},uIslT:{value:new i(.86,.3,.02)},uIslGain:{value:new h(1.05,.8,.62,.45)},uIslK:{value:new h(.24,.2,.32,.45)},uIslSat:{value:new h(1,1.15,1.2,1.1)},uIslWarm:{value:I(`#FFE9B0`)},uIslCool:{value:I(`#7068B0`)},uIslDeep:{value:I(`#40387A`)},uIslInk:{value:I(`#33214D`)},uIslRWarm:{value:I(`#FFE9B0`)},uIslRCool:{value:I(`#7068B0`)},uIslRDeep:{value:I(`#40387A`)},uIslRInk:{value:I(`#33214D`)},uIslRK:{value:new h(.24,.2,.32,.45)},uIslRSat:{value:new h(1,1.15,1.2,1.1)},uIslRCast:{value:new h(1,1,1,0)},uRimMap:{value:null},uRimOn:{value:0},uRimBox:{value:new h(0,0,1,1)},uRimP:{value:new h(.25,0,4,.5)},uRimPx:{value:.03},uRimMap2:{value:null},uRimDetail:{value:0},uRimMoss:{value:new h(.04,.3,.46,.64)},uRimJoin:{value:new h(.1,.32,.15,.05)},uRimGroove:{value:new h(.035,.04,.11,1.1)},uIslSunXY:{value:new o(t.toSun[0],t.toSun[1]).normalize()},uIslGrassOn:{value:0},uIslGrass:{value:[0,1,2,3].map(()=>new i(.45,.68,.27))},uIslGZone:{value:new h(.8,.4,.53,.1)},uIslGCast:{value:new h(1,1,1,0)},uIslCrev:{value:new i(1,.3,.62)},uIslStoneCrev:{value:.5},uIslAo:{value:new o(0,.34)},uIslFreshMax:{value:t.freshMax},uIslP:{value:[s.STEEP,s.CLIFF,s.BANK,s.LUSH_DARK,s.LUSH,s.WOBBLE,s.SAND_Z,s.WET_Z,s.PEBBLE]},uIslC:{value:[...[c.dry,c.pebble,c.lush,c.lush_dark,c.bank,c.sand,c.wet].map(e=>new i(e[0],e[1],e[2])),I(L.rock),I(L.cliff)]},uIslDebug:{value:0},uIslTuftA:{value:1},uSmSun:{value:new i(.88,.82,.7)},uSmSky:{value:new i(.44,.51,.66)},uSmGnd:{value:new i(.36,.31,.3)},uSmP:{value:new h(.12,.55,.35,.3)},uRockProp:{value:new h(.15,.74,1,.35)},uRkH:{value:null},uRkBox:{value:new h(0,0,1,1)},uRkAo:{value:new i(.2,.3,1)},uSmRock:{value:new o(.15,.74)}},m={uSeaMap:{value:null},uSeaBox:{value:new h(0,0,1,1)},uSeaRange:{value:new o(-.5,3.5)},uSeaC:{value:[I(`#FAFFFF`),I(`#C2EEEE`),I(`#A8E0EC`)]},uSeaD:{value:new i(.11,.62,1.7)},uIslTime:{value:0}};function _(e,t,n=!1,r=!1){return u&&(e.defines={...e.defines||{},ISL_SMOOTH:``}),d.add(e),e.addEventListener(`dispose`,()=>d.delete(e)),e.onBeforeCompile=i=>{Object.assign(i.uniforms,f);let a=!!e.userData.islRockProp;i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_pars_fragment>`,`
varying vec3 vViewPosition;
struct ToonMaterial { vec3 diffuseColor; };          // 여기서는 화면 색(sRGB) 그대로의 바탕색
uniform float uIslMode, uIslSunMax, uIslFreshMax, uIslDebug, uIslStoneCrev;
uniform vec3 uIslT, uIslWarm, uIslCool, uIslDeep, uIslInk, uIslCrev;
uniform vec3 uIslRWarm, uIslRCool, uIslRDeep, uIslRInk;
uniform vec4 uIslGain, uIslK, uIslSat, uIslRK, uIslRSat, uIslRCast, uIslGCast;
uniform vec2 uIslAo;
uniform float uIslP[9];
uniform vec3 uIslC[9];
float gIslCrev = 0.0, gIslAo = 0.0, gIslRock = 0.0, gIslGround = 0.0, gIslCap = 0.0;
float gIslCapLv = 2.0, gIslLvAdd = 0.0, gIslGrass = 0.0;       // 칠한 윗면의 단계(보통 2 = 빛, 홈 옆 그늘 띠는 1·0) · 벽 앞면 위쪽의 밝은 띠(+1) · 풀 바탕(그늘 = 곱하기)
#if defined(ISL_SMOOTH) || defined(ISL_TUFT)
uniform vec3 uSmSun, uSmSky, uSmGnd;
uniform vec4 uSmP;
uniform vec2 uSmRock;
#endif

vec3 islSat(vec3 c, float k) { float l = dot(c, vec3(0.299, 0.587, 0.114)); return clamp(vec3(l) + (c - vec3(l)) * k, 0.0, 1.0); }
/** 단계 색: lv 3 하이라이트 · 2 빛 · 1 반그늘 · 0 그늘 · -1 틈 */
vec3 islRamp(vec3 b, float lv) {
  if (uIslMode > 0.5) {
    float k = lv > 2.5 ? uIslGain.x : lv > 1.5 ? 1.0 : lv > 0.5 ? uIslGain.y : lv > -0.5 ? uIslGain.z : uIslGain.w;
    return min(b * k, vec3(1.0));
  }
  bool r = gIslRock > 0.5;                                       // 바위는 바위 전용 색조로(밝기 비율 uIslGain 은 함께 씀)
  vec4 k = r ? uIslRK : uIslK, st = r ? uIslRSat : uIslSat;
  if (lv > 2.5) return islSat(min(mix(b, r ? uIslRWarm : uIslWarm, k.x) * uIslGain.x, vec3(1.0)), st.x);
  if (lv > 1.5) return b;
  if (lv > 0.5) return islSat(mix(b * uIslGain.y, r ? uIslRCool : uIslCool, k.y), st.y);
  if (lv > -0.5) return islSat(mix(b * uIslGain.z, r ? uIslRDeep : uIslDeep, k.z), st.z);
  return islSat(mix(b * uIslGain.w, r ? uIslRInk : uIslInk, k.w), st.w);
}
vec3 islToLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
vec3 islToScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }

void RE_Direct_Toon(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
#ifdef ISL_SMOOTH
  // 매끈한 방식: 같은 바탕색에 부드러운 햇빛 + 부드러운 그림자 + 하늘·땅에서 오는 둘레 빛. 틈과 구석은 서서히 어둡게
  float smS = clamp(max(directLight.color.r, max(directLight.color.g, directLight.color.b)) / uIslSunMax, 0.0, 1.0);
  float smD = clamp(dot(geometryNormal, directLight.direction) * (1.0 - uSmP.x) + uSmP.x, 0.0, 1.0);
  float smUp = inverseTransformDirection(geometryNormal, viewMatrix).y * 0.5 + 0.5;
  float smAo = (1.0 - uSmP.y * smoothstep(0.12, 0.75, gIslCrev)) * (1.0 - uSmP.z * smoothstep(0.15, 0.60, gIslAo));
  vec3 smC = islToLinear(material.diffuseColor) * (mix(uSmGnd, uSmSky, smUp) * smAo + uSmSun * (smD * smS * mix(1.0, smAo, 0.6)));
  smC /= max(1.0, max(smC.r, max(smC.g, smC.b)));            // 가장 밝은 면이 하얗게 날아가지 않게(색조는 그대로)
  if (uIslDebug > 2.5) smC = islToLinear(material.diffuseColor);
  reflectedLight.directDiffuse += smC;
  return;
#endif
  float s = max(directLight.color.r, max(directLight.color.g, directLight.color.b)) / uIslSunMax;   // 1 = 해가 닿음, 0 = 드리운 그림자
  float nl = dot(geometryNormal, directLight.direction);
  float lv = nl >= uIslT.x ? 3.0 : nl >= uIslT.y ? 2.0 : nl >= uIslT.z ? 1.0 : 0.0;
  if (gIslGround > 0.5) lv = nl >= uIslT.z ? 2.0 : 0.0;          // 땅(풀·모래)은 빛/그늘 두 단계만: 넓은 면이 삼각형 조각으로 얼룩지지 않게
  if (gIslCap > 0.5) lv = gIslCapLv;                             // 칠한 덩어리 윗면은 면 방향과 상관없이 정해 둔 단계(윗면의 삼각형 조각이 얼룩으로 드러나지 않게)
  else if (gIslRock > 0.5) lv = clamp(lv + gIslLvAdd, 0.0, 3.0); // 벽 앞면 위쪽의 밝은 띠
  bool grassMul = gIslGrass > 0.5 && uIslGCast.w > 0.5;          // 풀 바탕: 그늘(드리운 그림자·해를 등진 면) = 햇빛 색 × 그늘 빛
  bool castMul = s < 0.5 && gIslRock > 0.5 && uIslRCast.w > 0.5;   // 바위의 드리운 그림자를 '햇빛 색 × 그늘 빛'으로(영상의 어두운 곳)
  if (grassMul) lv = (s < 0.5 || lv < 1.0) ? 0.0 : 2.0;
  else if (s < 0.5) lv = castMul ? min(lv, 2.0) : 0.0;           // 그 밖에는 드리운 그림자 = 항상 그늘 단계
  if (uIslCrev.x > 0.5 && gIslRock > 0.5) {                      // 틈은 항상 그늘, 깊은 곳은 짙은 보라
    if (gIslCrev > uIslCrev.z) lv = -1.0;
    else if (gIslCrev > uIslCrev.y) lv = min(lv, 0.0);
  }
  if (uIslAo.x > 0.5 && gIslAo > uIslAo.y) lv = min(lv, 0.0);    // 벽 밑·구석
  vec3 c = grassMul ? (lv < 1.0 ? material.diffuseColor * uIslGCast.rgb : material.diffuseColor) : islRamp(material.diffuseColor, lv);
  if (castMul) c *= uIslRCast.rgb;
  if (uIslDebug > 2.5) c = material.diffuseColor;
  else if (uIslDebug > 1.5) c = vec3(gIslCrev);
  else if (uIslDebug > 0.5) c = vec3((lv + 1.0) / 4.0);
  reflectedLight.directDiffuse += islToLinear(c);
}
void RE_IndirectDiffuse_Toon(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
  // 둘레 빛은 따로 더하지 않는다: 그늘 색이 단계 색 안에 이미 들어 있음
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`+(t||r?`
varying vec3 vIslWp;
uint islHash(ivec3 p) {
  uint h = uint(p.x) * 0x8da6b343u ^ uint(p.y) * 0xd8163841u ^ uint(p.z) * 0xcb1ab31fu;
  h ^= h >> 15; h *= 0x2c1b3c6du; h ^= h >> 12; h *= 0x297a2d39u; h ^= h >> 15;
  return h;
}
float islGrad(uint h, vec3 p) {
  h &= 15u;
  float u = h < 8u ? p.x : p.y;
  float v = h < 4u ? p.y : ((h == 12u || h == 14u) ? p.x : p.z);
  return ((h & 1u) == 0u ? u : -u) + ((h & 2u) == 0u ? v : -v);
}
float islPerlin(vec3 p) {
  vec3 pf = floor(p); ivec3 i = ivec3(pf); vec3 f = p - pf;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = mix(mix(islGrad(islHash(i), f), islGrad(islHash(i + ivec3(1, 0, 0)), f - vec3(1, 0, 0)), u.x),
                mix(islGrad(islHash(i + ivec3(0, 1, 0)), f - vec3(0, 1, 0)), islGrad(islHash(i + ivec3(1, 1, 0)), f - vec3(1, 1, 0)), u.x), u.y);
  float b = mix(mix(islGrad(islHash(i + ivec3(0, 0, 1)), f - vec3(0, 0, 1)), islGrad(islHash(i + ivec3(1, 0, 1)), f - vec3(1, 0, 1)), u.x),
                mix(islGrad(islHash(i + ivec3(0, 1, 1)), f - vec3(0, 1, 1)), islGrad(islHash(i + ivec3(1, 1, 1)), f - vec3(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z);
}
float islFbm(vec3 p, int oct) {
  float s = 0.0, a = 1.0, m = 0.0;
  for (int i = 0; i < oct; i++) { s += islPerlin(p) * a; m += a; a *= 0.5; p *= 2.0; }
  return 0.5 * s / m + 0.5;
}

varying float vIslUp;
varying vec4 vIslData;
uniform sampler2D uRimMap, uRimMap2;
uniform float uRimOn, uRimPx, uRimDetail, uIslGrassOn;
uniform vec4 uRimBox, uRimP, uRimMoss, uRimJoin, uRimGroove, uIslGZone;      // 지도가 덮는 곳(x0, y0, 1/가로, 1/세로) · (거리 범위 m, 높이 z0, z1, 높이 허용 폭)
uniform vec3 uIslGrass[4];
uniform vec2 uIslSunXY;
float gRimCap = 1.0, gRimBand = 1.0, gRimZ = 0.0, gRimT = 0.0, gRimSeed = 0.0, gIslKind = 0.0, gIslMoss = 0.0, gIslWet = 0.0;
#ifdef ISL_SMOOTH
varying float vIslTone;
float gIslTone = 1.0;
#endif
vec2 gRimDir = vec2(1.0, 0.0);
float gIslJz = 0.0, gIslJd = 0.0, gIslJn = 0.0;      // 경계 섞기(ISL_TEX): 알갱이 값으로 높이·민물 거리·풀 구역 무늬를 조금 밀어 경계가 알갱이를 따라가게. 평소에는 0
/** 바위 테 지도 읽기(p = Blender 좌표): 덩어리 윗면까지·테 전체까지 거리(m, 안쪽이 -), 그 자리 벽 윗모서리의 높이. 지도 밖이면 false */
bool islRimRead(vec3 p) {
  vec2 uv = (p.xy - uRimBox.xy) * uRimBox.zw;
  if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return false;
  vec3 m = texture2D(uRimMap, uv).rgb;
  gRimCap = (m.r - 0.5) * 2.0 * uRimP.x; gRimBand = (m.g - 0.5) * 2.0 * uRimP.x; gRimZ = mix(uRimP.y, uRimP.z, m.b);
  return true;
}
/** 둘째 지도: 덩어리 안 가로 자리(0 왼쪽 홈 ~ 1 오른쪽 홈, 밖에서 볼 때), 벽이 오른쪽으로 뻗은 방향, 덩어리마다 다른 값 */
void islRimRead2(vec3 p) {
  vec3 m = texture2D(uRimMap2, (p.xy - uRimBox.xy) * uRimBox.zw).rgb;
  float a = (m.g - 0.5) * 6.2831853;
  gRimT = m.r; gRimDir = vec2(cos(a), sin(a)); gRimSeed = m.b;
}
/** 윗면 가장자리의 바위 테: 0 = 아님, 1 = 덩어리 윗면, 2 = 덩어리 사이 틈, 3 = 테 바로 바깥(24cm 안). islRimRead 뒤에 부름 */
float islRimKind() {
  if (gRimBand >= 0.0) return gRimBand < 0.24 ? 3.0 : 0.0;
  // 틈은 그림 한 칸보다 가늘면 점선처럼 끊기므로 한 칸 남짓이 되게 윗면을 조금 줄인다. 뒤쪽 가장자리(테의 경계 가까이)는 줄이지 않는다
  float grow = max(0.0, 0.55 * uRimPx - 0.025);
  bool cap = gRimCap < 0.0 && (gRimCap < -grow || gRimBand > -(grow + 0.02));
  return cap ? 1.0 : 2.0;
}
/** 풀 바탕 구역 번호: 큼직한 구역 셋(0 = 밝은 올리브 / 1 = 초록 / 2 = 짙은 초록) + 3 = 가장 짙은 초록(바위 위 이끼). wet = 물에 가까운 정도 0~1(가까울수록 짙은 구역이 늘어남). 바위 위 이끼(gIslMoss)는 둘레 풀보다 늘 짙게 */
float islGrassZone(vec3 p, float wet) {
  float n = islFbm(p * uIslGZone.x + vec3(7.3, 2.1, 0.0), 2);
  n += (islFbm(p * uIslGZone.x * 2.7 + vec3(1.7, 9.2, 4.4), 1) - 0.5) * 0.10;      // 경계가 너무 매끈하지 않게
  n -= wet * uIslGZone.w;
  n += gIslJn;
  float z = n < uIslGZone.y ? 2.0 : n < uIslGZone.z ? 1.0 : 0.0;
  if (gIslMoss > 0.5) z = max(z, 1.0) + 1.0;                  // 바위 위 이끼: 둘레 풀보다 늘 짙게(짙은 초록 둘 중 하나)
  return min(z, 3.0);
}
/** 풀 바탕색 = 구역 번호의 색 */
vec3 islGrassCol(vec3 p, float wet) {
  float z = islGrassZone(p, wet);
  return z < 0.5 ? uIslGrass[0] : z < 1.5 ? uIslGrass[1] : z < 2.5 ? uIslGrass[2] : uIslGrass[3];
}
#ifdef ISL_TEX
uniform sampler2D uTxC[4], uTxN[4];
uniform vec4 uTxS;           // 텍스처 한 장이 덮는 m 의 역수(바위, 풀, 흙, 모래)
uniform vec2 uTxK;           // (결의 세기: 그림 밝기 무늬를 곱하는 정도, 울퉁불퉁한 결 세기)
uniform vec4 uTxB;           // 경계 섞기: (경계선을 흔드는 폭 m, 알갱이를 따라 번지는 폭 m, 흔드는 무늬의 잦기 1/m, 가장자리 부드러움 m)
uniform vec3 uTxJ;           // 땅 종류끼리의 경계를 알갱이로 미는 양: (높이 m, 민물 거리 m, 풀 구역 무늬)
uniform float uTxMix;        // 1 = 경계 섞기 켬
varying float vIslEdge;      // 바위/땅 경계까지의 거리(m): 바위 쪽 +, 땅 쪽 -
uniform float uTxLine;       // 바위/땅 경계선(경계 섞기를 켰을 때): 0 = 물결(흔들기 + 알갱이), 1 = 부드러운 선, 2 = 각진 선
uniform float uTxLineDbg;    // 확인용(0 = 끔)
varying vec4 vIslSegA, vIslSegB;   // 이 삼각형에서 다시 잴 선 토막(부드러운 선, 각진 선): (시작, 토막 수, 둘째 묶음 시작, 토막 수). 토막 수 0 = 선에서 멂(점마다 잰 값을 씀)
varying vec3 vIslQ;          // 이 자리를 게임 카메라 화면에 놓은 자리(m): 가로, 세로, 깊이
uniform highp sampler2D uTxSeg;   // 다듬은 선의 점들: (화면 가로, 세로, 깊이, 그 점에서 시작하는 토막의 바위 쪽: +1 왼쪽 / -1 오른쪽 / 0 안 보이는 토막). 한 줄 1024 칸
uniform vec3 uTxLineK;       // (처음 경계에서 벗어나도 되는 거리 m, 깊이 확인: 화면 거리 × 이 값 + 다음 값 m 보다 깊이 차가 크면 앞에 있는 다른 면)
vec4 islSegAt(int k) { return texelFetch(uTxSeg, ivec2(k % 1024, k / 1024), 0); }
vec2 islSegN(vec4 a, vec4 b) { vec2 d = b.xy - a.xy; float l = length(d); return l > 1e-6 ? a.w * vec2(-d.y, d.x) / l : vec2(0.0); }
// 다듬은 선까지 화면에서 잰 거리(바위 쪽 +): st 번째 점부터 n 토막 가운데 가장 가까운 토막. 안 보이는 토막·깊이가 크게 다른 자리는 건너뜀(잴 수 없으면 1e4)
// 꺾인 곳(토막 끝)은 다음 토막과 법선을 합쳐 바위 쪽을 정함
float islLineDist(float st, float n, vec3 q) {
  int s0 = int(st + 0.5), nn = int(n + 0.5), bi = -1;
  float bd = 1e9, bt = 0.0; vec2 bq = vec2(0.0), bn = vec2(0.0);
  vec4 a = islSegAt(s0);
  for (int i = 0; i < 32; i++) {
    if (i >= nn) break;
    vec4 b = islSegAt(s0 + i + 1);
    vec2 ab = b.xy - a.xy; float l2 = dot(ab, ab);
    if (a.w != 0.0 && l2 > 1e-12) {
      float t = clamp(dot(q.xy - a.xy, ab) / l2, 0.0, 1.0);
      vec2 dq = q.xy - (a.xy + t * ab); float d = length(dq);
      if (d < bd && abs(q.z - mix(a.z, b.z, t)) <= uTxLineK.y * d + uTxLineK.z) { bd = d; bi = s0 + i; bt = t; bq = dq; bn = islSegN(a, b); }
    }
    a = b;
  }
  if (bi < 0) return 1e4;
  if (bt >= 1.0) bn += islSegN(islSegAt(bi + 1), islSegAt(bi + 2));
  float sd = dot(bq, bn);
  return (bt > 0.0 && bt < 1.0) ? sd : (sd >= 0.0 ? bd : -bd);
}
varying vec3 vIslLine;       // 경계선 다듬기(island-edge.js): 선까지 거리(m 쯤, 바위 쪽 +) — x = 부드러운 선, y = 각진 선 · z = 바위 바탕색 값(땅 면도 바위와 맞닿은 점은 그 바위 값)
varying vec4 vIslRim;        // 바위 면: 그 삼각형의 볼록한 모서리 셋까지의 거리(÷ 테 폭. 모서리가 아니면 9) · 판마다 다른 값(-1~1)
uniform vec4 uTxP;           // 바위 채색 규칙: (판마다 밝기 차 ±, 모서리 밝기 +, 판 가운데 어둡기 -, 얼룩 세기 배수)
uniform vec4 uTxQ;           // (큰 얼룩의 잦기 1/m, 어두운 부분의 잦기 1/m, 어두운 부분의 문턱, 어두운 정도)
uniform float uTxPaint;      // 1 = 바위 채색 규칙 켬
uniform vec4 uTxSt;          // 지층 줄: (줄 자리 간격 m, 줄 어둡기, 줄 굵기(반쯤 진한 폭) m, 띠마다 밝기 ±)
uniform vec4 uTxSt2;         // (큰 물결 m, 잔 물결 m, 아주 큰 기울기 m, 줄이 빠지는 몫(가장 적을 때))
uniform vec4 uTxSt3;         // (줄 자리 흔들기(간격 배), 더 휘는 줄의 몫, 모든 줄이 휘는 정도, -): 휘는 정도 = 둘레보다 튀어나온(+)·들어간(-) m 에 곱함
uniform vec4 uTxSt4;         // (경계 우글우글 m, 우글우글 잦기 1/m, 줄마다 큰 흐름(간격 배), 줄마다 잔 흔들림(간격 배)): 줄을 따라 자리가 바뀜 → 한 띠 안에서도 두께가 바뀜
uniform vec4 uTxSt5;         // (큰 흐름 잦기 1/m, 잔 흔들림 잦기 1/m, 줄 가장자리 부드러움 0~1, -)
uniform vec4 uTxSt6;         // (빠지는 몫의 폭, 더 휘는 줄이 휘는 정도(튀어나온 m 에 곱함), 이웃 줄에 닿을 때 부드러움(간격 배), -)
uniform float uTxStrataOn;   // 1 = 지층 줄 켬
varying float vIslRelief;    // 바위 면이 둘레(0.7m 안)보다 튀어나온(+)·들어간(-) m
float islH1(float k) { return fract(sin(k * 127.1 + 31.7) * 43758.5453); }
float islH2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float islVN1(float x) { float i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); return mix(islH1(i + 0.37), islH1(i + 1.37), f); }      // 값 잡음(0~1, 가벼움)
float islVN2(vec2 p) {
  vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  return mix(mix(islH2(i), islH2(i + vec2(1.0, 0.0)), f.x), mix(islH2(i + vec2(0.0, 1.0)), islH2(i + vec2(1.0, 1.0)), f.x), f.y);
}
/** 지층 줄 k 가 빠질 몫: 천천히 바뀌어서 빠지는 줄이 몰린 곳(두꺼운 띠)과 촘촘한 곳(얇은 띠)이 생김 */
float islStSkip(float k) { return uTxSt2.w + uTxSt6.x * smoothstep(0.3, 0.7, islVN1(k * 0.29 + 11.0)); }
/** 지층 줄 k 의 자리(줄 자리 간격 단위) = 줄 번호 + 줄마다 흔들기 + 줄을 따라 천천히 바뀌는 큰 흐름 + 잔 흔들림(줄마다 따로) */
float islStZ(float k, vec2 xy) {
  return k + (islH1(k) - 0.5) * uTxSt3.x
       + (islVN2(xy * uTxSt5.x + vec2(k * 7.13, k * 3.71)) - 0.5) * 2.0 * uTxSt4.z
       + (islVN2(xy * uTxSt5.y + vec2(k * 5.31 + 0.3, k * 2.17)) - 0.5) * 2.0 * uTxSt4.w;
}
vec3 gTxDx = vec3(0.0), gTxDy = vec3(0.0);      // 화면 한 점이 땅에서 얼마를 덮는지(그림을 읽을 때 씀)
/** 세 방향에서 비춰 입히기(옆·위·앞 평면에 그림을 깔고 면 방향 무게로 섞음): 절벽에서도 그림이 늘어나지 않게 */
vec3 islTri(sampler2D t, vec3 p, vec3 bw, float s) {
  return textureGrad(t, p.zy * s, gTxDx.zy * s, gTxDy.zy * s).rgb * bw.x + textureGrad(t, p.xz * s, gTxDx.xz * s, gTxDy.xz * s).rgb * bw.y + textureGrad(t, p.xy * s, gTxDx.xy * s, gTxDy.xy * s).rgb * bw.z;
}
/** 울퉁불퉁한 결을 세 방향에서(평면마다 그림의 결을 면 방향에 얹어 섞음) → 세계 좌표 면 방향 */
vec3 islTriN(sampler2D t, vec3 p, vec3 bw, vec3 n, float s, float k) {
  vec3 a = textureGrad(t, p.zy * s, gTxDx.zy * s, gTxDy.zy * s).xyz * 2.0 - 1.0, b = textureGrad(t, p.xz * s, gTxDx.xz * s, gTxDy.xz * s).xyz * 2.0 - 1.0, c = textureGrad(t, p.xy * s, gTxDx.xy * s, gTxDy.xy * s).xyz * 2.0 - 1.0;
  a.xy *= k; b.xy *= k; c.xy *= k;
  a = vec3(a.xy + n.zy, abs(a.z) * n.x); b = vec3(b.xy + n.xz, abs(b.z) * n.y); c = vec3(c.xy + n.xy, abs(c.z) * n.z);
  return normalize(a.zyx * bw.x + b.xzy * bw.y + c.xyz * bw.z);
}
#endif
/** p = Blender 좌표(x 오른쪽, y 안쪽, z 위), nz = 면이 위를 향한 정도, fresh = 민물까지 거리(m). gIslKind 에 표면 종류를 남김(2·3 = 풀) */
vec3 islSurface(vec3 p, float nz, float fresh) {
  // 겹치는 횟수는 Blender 보다 줄임: 작은 화면에서 경계가 자잘한 점으로 흩어지지 않고 큼직한 덩어리로 나뉘게.
  // 덜 겹치면 흔들림 폭이 커지므로 Blender 와 같은 폭이 되게 줄여 줌(× 0.655, × 0.825)
  float z = p.z + (islFbm(p * 0.9, 1) - 0.5) * 0.35 * 0.655 + gIslJz;
  float dw = fresh + (islFbm(p * 0.55, 2) - 0.5) * uIslP[5] * 0.825 + gIslJd;
  float kind = islFbm(p * 0.16, 2) > uIslP[8] ? 1.0 : 0.0;         // 마른 땅 / 자갈
  if (dw < uIslP[4]) kind = 2.0;                                   // 물 가까운 곳 = 풀
  if (dw < uIslP[3]) kind = 3.0;                                   // 물 바로 옆 = 짙은 풀
  if (z < uIslP[6]) kind = 5.0;                                    // 낮은 곳 = 모래
  if (p.z + gIslJz < uIslP[7]) kind = 6.0;                                  // 물가 = 젖은 모래
  if (fresh < uIslP[2]) kind = 4.0;                                // 물길 둑
  if (nz < uIslP[0]) kind = 7.0;                                   // 가파른 면 = 바위
  if (nz < uIslP[1]) kind = 8.0;                                   // 절벽
  gIslKind = kind;
#ifdef ISL_SMOOTH
  if (kind > 6.5) return mix(uIslC[8], uIslC[7], smoothstep(uSmRock.x, uSmRock.y, gIslTone));      // 매끈한 방식: 바위는 한 가지 돌(앞면 색 ~ 윗면 색을 서서히). 면마다 문턱으로 딱 가르면 꺾이는 곳마다 삼각형 조각이 드러남
#endif
  if (kind > 1.5 && kind < 3.5) {                                  // 풀: 바탕 구역을 나눠 칠함(끄면 처음 색 두 가지)
    gIslWet = 1.0 - smoothstep(0.0, uIslP[3] * 2.2, dw);
    if (uIslGrassOn > 0.5) return islGrassCol(p, gIslWet);
    return (kind > 2.5 || gIslMoss > 0.5) ? uIslC[3] : uIslC[2];
  }
  return uIslC[int(kind + 0.5)];
}
`:n?`
varying vec3 vIslWp;
uint islHash(ivec3 p) {
  uint h = uint(p.x) * 0x8da6b343u ^ uint(p.y) * 0xd8163841u ^ uint(p.z) * 0xcb1ab31fu;
  h ^= h >> 15; h *= 0x2c1b3c6du; h ^= h >> 12; h *= 0x297a2d39u; h ^= h >> 15;
  return h;
}
float islGrad(uint h, vec3 p) {
  h &= 15u;
  float u = h < 8u ? p.x : p.y;
  float v = h < 4u ? p.y : ((h == 12u || h == 14u) ? p.x : p.z);
  return ((h & 1u) == 0u ? u : -u) + ((h & 2u) == 0u ? v : -v);
}
float islPerlin(vec3 p) {
  vec3 pf = floor(p); ivec3 i = ivec3(pf); vec3 f = p - pf;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = mix(mix(islGrad(islHash(i), f), islGrad(islHash(i + ivec3(1, 0, 0)), f - vec3(1, 0, 0)), u.x),
                mix(islGrad(islHash(i + ivec3(0, 1, 0)), f - vec3(0, 1, 0)), islGrad(islHash(i + ivec3(1, 1, 0)), f - vec3(1, 1, 0)), u.x), u.y);
  float b = mix(mix(islGrad(islHash(i + ivec3(0, 0, 1)), f - vec3(0, 0, 1)), islGrad(islHash(i + ivec3(1, 0, 1)), f - vec3(1, 0, 1)), u.x),
                mix(islGrad(islHash(i + ivec3(0, 1, 1)), f - vec3(0, 1, 1)), islGrad(islHash(i + ivec3(1, 1, 1)), f - vec3(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z);
}
float islFbm(vec3 p, int oct) {
  float s = 0.0, a = 1.0, m = 0.0;
  for (int i = 0; i < oct; i++) { s += islPerlin(p) * a; m += a; a *= 0.5; p *= 2.0; }
  return 0.5 * s / m + 0.5;
}

uniform sampler2D uSeaMap;
uniform vec4 uSeaBox;       // 지도가 덮는 곳: x0, y0, 1/가로, 1/세로 (Blender 좌표)
uniform vec2 uSeaRange;     // 밝기 0 → 이 거리(m), 밝기 1 → 이 거리
uniform vec3 uSeaC[3];      // 물거품, 얕은 물, 중간 (깊은 물 = 재질 색)
uniform vec3 uSeaD;         // 띠 경계 거리(m): 물거품, 얕은 물, 중간
uniform float uIslTime;
vec3 islSea(vec3 deep, vec3 p) {
  vec2 uv = (p.xy - uSeaBox.xy) * uSeaBox.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return deep;
  float d = mix(uSeaRange.x, uSeaRange.y, texture2D(uSeaMap, uv).r);
  float w = islPerlin(vec3(p.xy * 0.9, uIslTime * 0.35)) ;             // 경계 일렁임(-1~1)
  float breath = sin(uIslTime * 1.1 + p.x * 0.7 + p.y * 0.4) * 0.035;   // 물거품이 들락날락
#ifdef ISL_SMOOTH
  {                                                                    // 매끈한 방식: 띠를 끊지 않고 서서히(물거품 줄만 또렷하게)
    float e1 = uSeaD.x + w * 0.05 + breath, e2 = uSeaD.y + w * 0.28, e3 = uSeaD.z + w * 0.55;
    vec3 c = mix(uSeaC[1], uSeaC[2], smoothstep(e1, e2, d));
    c = mix(c, deep, smoothstep(e2 * 0.7, e3 * 1.3, d));
    return mix(uSeaC[0], c, smoothstep(e1 - 0.015, e1 + 0.03, d));
  }
#endif
  if (d < uSeaD.x + w * 0.05 + breath) return uSeaC[0];
  if (d < uSeaD.y + w * 0.28) return uSeaC[1];
  if (d < uSeaD.z + w * 0.55) return uSeaC[2];
  return deep;
}
`:a?`varying float vRkTone;
varying float vRkCav;
varying vec3 vRkWp;
uniform vec4 uRockProp, uRkBox;
uniform vec3 uRkAo;
uniform sampler2D uRkH;
`:``)),e.defines&&`ISL_TUFT`in e.defines&&(i.fragmentShader=i.fragmentShader.replace(`varying vec4 vIslData;`,`varying vec4 vIslData;
varying float vTuftH;
uniform float uIslTuftA;`).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
gl_FragColor.a = uIslTuftA;`)),n?(Object.assign(i.uniforms,m),i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vIslWp;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vIslWp = (modelMatrix * vec4(transformed, 1.0)).xyz;`),i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_fragment>`,`
ToonMaterial material;
material.diffuseColor = islSea(islToScreen(diffuseColor.rgb), vec3(vIslWp.x, -vIslWp.z, vIslWp.y));
`)):t?(i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec2 aIslData;
attribute vec2 aIslData2;
attribute float aIslUp;
varying vec3 vIslWp;
varying float vIslUp;
varying vec4 vIslData;
#ifdef ISL_SMOOTH
attribute float aIslTone;
varying float vIslTone;
#endif
#ifdef ISL_TEX
attribute float aIslEdge;
varying float vIslEdge;
attribute vec3 aIslLine;
varying vec3 vIslLine;
attribute vec4 aIslSegA, aIslSegB;
varying vec4 vIslSegA, vIslSegB;
varying vec3 vIslQ;
uniform vec3 uTxAx, uTxBx, uTxVw;
attribute vec4 aIslRim;
varying vec4 vIslRim;
attribute float aIslRelief;
varying float vIslRelief;
#endif`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vIslWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
vIslUp = aIslUp;
vIslData = vec4(aIslData, aIslData2);
#ifdef ISL_SMOOTH
vIslTone = aIslTone;
#endif
#ifdef ISL_TEX
vIslEdge = aIslEdge;
vIslLine = aIslLine;
vIslSegA = aIslSegA;
vIslSegB = aIslSegB;
vIslQ = vec3(dot(transformed, uTxAx), dot(transformed, uTxBx), dot(transformed, uTxVw));
vIslRim = aIslRim;
vIslRelief = aIslRelief;
#endif`),i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_fragment>`,`
ToonMaterial material;
bool islStone = vIslData.w > 1.5 && vIslData.w < 2.5;      // 다시 빚은 돌의 면(표시 2)
bool islNotch = vIslData.w > 2.5;                           // 홈이 윗면을 파고든 자리의 면(표시 3)
float islUp = islStone ? min(vIslUp, uIslP[0] - 0.01) : vIslUp;      // 다시 빚은 돌의 면은 누워 있어도 바위로 침 → 풀·모래 색이 아니라 밝은 바위 윗면
vec3 islPos = vec3(vIslWp.x, -vIslWp.z, vIslWp.y);
float islFresh = vIslData.x * uIslFreshMax;
gIslAo = vIslData.z;
// 윗면 가장자리의 바위 테: 땅 면과, 홈이 윗면을 파고든 자리의 면에 칠한다(다시 빚은 돌의 면은 그대로)
bool islTop = islNotch || (!islStone && vIslUp >= uIslP[0]);
float rim = 0.0;
if (uRimOn > 0.5 && islRimRead(islPos)) {
  float below = gRimZ - islPos.z;                             // 그 자리 벽 윗모서리에서 얼마나 내려왔나(m)
  if (islTop) { if (abs(below) <= uRimP.w) rim = islRimKind(); }      // 같은 자리 아래쪽의 해변 같은 다른 높이는 빼고
  else if (uRimDetail > 0.5 && !islStone && gRimBand < 0.0 && below > -0.04 && below < 0.8) {
    // 벽 앞면의 위쪽(윗면과 이어지는 곳): 윗면 색이 모서리를 넘어 조금 내려오고, 그 아래는 한 단계 밝은 띠.
    // 덩어리의 해 쪽 끝으로 갈수록 깊게 → 경계가 비스듬한 계단이 됨(둥근 덩어리가 위·해 쪽에서 빛을 받은 모양)
    islRimRead2(islPos);
    float tl = dot(uIslSunXY, gRimDir) >= 0.0 ? gRimT : 1.0 - gRimT;        // 0 = 해 반대쪽 끝, 1 = 해 쪽 끝
    float w1 = islFbm(vec3(islPos.xy * 2.3, 3.7), 2), w2 = islFbm(vec3(islPos.xy * 1.4, 8.1), 2);
    float spill = uRimJoin.x * mix(uRimJoin.z, 1.0, tl) * (0.4 + 1.2 * w1);
    float light = spill + uRimJoin.y * mix(uRimJoin.w, 1.0, tl) * (0.5 + 1.0 * w2);
    if (below < spill) { islUp = uIslP[0] - 0.01; gIslCap = 1.0; }
    else if (below < light) gIslLvAdd = 1.0;
  }
}
if (rim > 0.5 && rim < 2.5) {                                 // 덩어리 윗면·틈 = 바위
  islUp = uIslP[0] - 0.01; gIslCap = 1.0;
  if (rim < 1.5 && uRimDetail > 0.5) {
    islRimRead2(islPos);
    float back = -gRimBand, side = -gRimCap;                  // 테의 뒤쪽 선에서 들어온 거리 · 가장 가까운 윗면 가장자리까지
    float tl = dot(uIslSunXY, gRimDir) >= 0.0 ? gRimT : 1.0 - gRimT;
    // ① 이끼: 뒤쪽(풀 쪽)에서 들쭉날쭉 넘어옴. 덩어리마다 양이 다름. 뒤가 풀일 때만
    islSurface(islPos, 1.0, islFresh);
    if (gIslKind > 1.5 && gIslKind < 3.5) {
      float m1 = islFbm(vec3(islPos.xy * 1.15, 5.0), 2), m2 = islFbm(vec3(islPos.xy * 4.5, 9.0), 1);
      float amt = smoothstep(uRimMoss.z, uRimMoss.w, m1) * (0.3 + 1.0 * gRimSeed);
      // 이끼가 있는 곳은 화면에서 한 칸 남짓은 되게(더 가늘면 점선처럼 끊김: 누운 면이라 한 칸 = 땅에서 약 1.6칸 거리), 없는 곳은 아예 없이
      float mossD = amt > 0.03 ? max((uRimMoss.x + uRimMoss.y * amt) * (0.7 + 0.6 * m2), 1.6 * uRimPx) : 0.0;
      if (back < mossD) gIslMoss = 1.0;
    }
    // ③ 홈: 틈이 앞으로 갈수록 벌어지고(V 모양의 짙은 곳), 해 반대쪽 가장자리는 그늘 → 반그늘 띠(앞으로 갈수록 넓게, 화면에서 한 칸은 되게)
    if (back - side > 0.03) {
      float fr = clamp(back / 0.4, 0.0, 1.0);
      if (side < uRimGroove.x * fr) rim = 2.0;
      else if (gIslMoss < 0.5 && tl < 0.5) {
        float w = uRimGroove.x * fr + max(mix(uRimGroove.y, uRimGroove.z, fr), uRimGroove.w * uRimPx);
        if (side < w) gIslCapLv = side < uRimGroove.x * fr + (w - uRimGroove.x * fr) * 0.4 ? 0.0 : 1.0;
      }
    }
  }
  if (rim > 1.5) gIslMoss = 0.0;                              // 벌어진 틈은 이끼로 덮지 않음
  if (gIslMoss > 0.5) islUp = 1.0;                            // 이끼 = 풀 색(둘레 풀보다 짙게), 밝기는 윗면처럼 한 가지
} else if (rim > 2.5 && islNotch) { islUp = 1.0; gIslCap = 1.0; }      // 테 뒤로 삐져나온 홈 자리 = 둘레 땅과 같은 색으로 덮음(풀밭에 어두운 쐐기가 남지 않게)
#ifdef ISL_SMOOTH
gIslTone = (gIslCap > 0.5 || islStone) ? 1.0 : vIslTone;      // 칠한 덩어리 윗면·다시 빚은 돌 = 윗면 색
#endif
material.diffuseColor = islSurface(islPos, islUp, islFresh);
#ifdef ISL_TEX
if (uIslDebug < 3.5) {      // 지형 텍스처(2026-12-13 시험): 바탕색(지금 팔레트)에 그림의 밝기 무늬를 곱하고, 면 방향에 울퉁불퉁한 결을 얹음. 풀포기를 심을 자리 지도(debug 4)를 찍을 때는 건너뜀 → 풀포기 자리는 그대로
  gTxDx = dFdx(vIslWp) + vec3(1e-5, 2e-5, 3e-5); gTxDy = dFdy(vIslWp) + vec3(3e-5, 1e-5, 2e-5);      // 아주 작은 값을 더함: 한 평면에서 기울기가 딱 0 이면 그림 읽기가 깨지는 그래픽 장치가 있음(면이 통째로 하얗게 나옴)
  vec3 txN = normalize(inverseTransformDirection(normal, viewMatrix));
  vec2 txQd = fwidth(vIslQ.xy);      // 화면 점 한 칸의 크기(m): 경계선 다듬기에서 선 가장자리를 부드럽게 할 폭
  vec3 txB = pow(abs(txN), vec3(4.0)); txB /= txB.x + txB.y + txB.z;
  float txR = gIslKind > 6.5 ? 1.0 : 0.0, txKg = gIslKind;      // 바위인 정도(0 땅 ~ 1 바위) · 땅 쪽의 종류
  if (uTxLineDbg > 2.5) { gl_FragColor = vec4(txR, 1.0 - txR, uTxLineDbg > 3.5 ? clamp(abs(vIslEdge) * 2.0, 0.0, 1.0) : 0.0, 1.0); return; }      // 확인용: 3 = 바위/땅 나누기 그대로, 4 = + 경계까지 면을 따라 잰 거리(파랑)
  vec3 txCr = material.diffuseColor, txCg = material.diffuseColor;
  if (uTxMix > 0.5) {
    // 경계 섞기(2026-12-13 사용자: 경계가 섞이게, 2 + 3 만): ③ 바위/땅 경계선을 큰 무늬로 흔들고 ② 그 가장자리는 알갱이가 튀어나온 곳부터 번지게.
    // 면이 아니라 그리는 점마다 정함: 경계까지의 거리(vIslEdge) + 흔들기 + 알갱이 → 삼각형 모서리 모양이 사라짐
    float txG = clamp((islTri(uTxC[1], vIslWp, txB, uTxS.y).g - 0.502) * 14.0, -1.0, 1.0);
    if (uTxLine > 0.5) {
      // 경계선 다듬기(2026-12-13 사용자: 선을 깔끔하게 — 암벽 곡선을 따라 부드러운 선 / 암벽이 끝나는 선까지 꽉 채워 각지게):
      // 점마다 잰 '다듬은 선까지 거리'의 0 이 경계. 흔들기·알갱이 번짐 없이 화면 점 한 칸 폭으로만 부드럽게
      // 선 가까이의 삼각형은 그리는 점마다 다듬은 선을 그대로 잼(부드러운 선은 매끄럽게, 각진 선은 곧고 꺾인 곳은 또렷하게), 먼 삼각형은 점마다 잰 값
      float txL = uTxLine > 1.5 ? vIslLine.y : vIslLine.x;
      vec4 txS = uTxLine > 1.5 ? vIslSegB : vIslSegA;
      float txE = vIslEdge + (txR > 0.5 ? 0.002 : -0.002);      // 처음 경계까지 면을 따라 잰 거리(세 꼭짓점이 모두 경계 위인 삼각형은 그 삼각형 쪽으로)
      if (txS.y > 0.5) {
        float d1 = islLineDist(txS.x, txS.y, vIslQ);
        if (txS.w > 0.5) { float d2 = islLineDist(txS.z, txS.w, vIslQ); if (abs(d2) < abs(d1)) d1 = d2; }      // 경계의 두 갈래가 걸친 삼각형: 더 가까운 갈래
        txL = d1 < 1e3 ? d1 : txE;      // 잴 수 없으면(안 보이는 경계·앞에 다른 면) 처음 경계 그대로
      }
      txL = clamp(txL, txE - uTxLineK.x, txE + uTxLineK.x);      // 처음 경계에서 멀리 벗어나지 않게(화면에서 겹쳐 보이는 다른 곳의 선 때문에 생기는 얼룩 막기)
      float txA = 0.7 * max(max(txQd.x, txQd.y), 1e-5);      // 화면 점 한 칸만큼만 부드럽게
      txR = smoothstep(-txA, txA, txL);
      if (uTxLineDbg > 0.5) { float pv = uTxLine > 1.5 ? vIslLine.y : vIslLine.x; gl_FragColor = vec4(txR, uTxLineDbg > 1.5 ? step(0.0, pv) : 1.0 - txR, txS.y > 0.5 ? 0.8 : 0.0, 1.0); return; }      // 확인용: 빨강 = 바위, 초록 = 땅(2 = 점마다 잰 값), 파랑 = 그리는 점마다 잰 삼각형
      if (gIslCap < 0.5 && !islStone) gIslTone = vIslLine.z;      // 선이 땅 면으로 들어간 곳의 바위색 = 맞닿은 벽의 색(윗면 크림색 띠가 생기지 않게)
    } else {
      float txW = (islFbm(islPos * uTxB.z + vec3(3.1, 7.7, 1.3), 2) - 0.5) * 2.0;
      txR = smoothstep(-uTxB.w, uTxB.w, vIslEdge + txW * uTxB.x + txG * uTxB.y);
    }
    gIslJz = txG * uTxJ.x; gIslJd = txG * uTxJ.y; gIslJn = txG * uTxJ.z;      // 풀·흙·모래·풀 구역끼리의 경계도 알갱이를 따라
    if (txR < 1.0) { txCg = islSurface(islPos, 1.0, islFresh); txKg = gIslKind; }
    if (txR > 0.0) txCr = islSurface(islPos, uIslP[0] - 0.01, islFresh);
    gIslJz = 0.0; gIslJd = 0.0; gIslJn = 0.0;
  }
  if (uTxPaint > 0.5 && txR > 0.0) {
    // 바위 채색 규칙(2026-12-02 두 바위 팩의 그림에서 잰 것을 2026-12-13 에 옮김). 그림이 아니라 자리마다 계산 → 같은 무늬가 되풀이되지 않음. 색조는 그대로, 밝기만
    //  ③ 얼룩은 클수록 진하게(큰 얼룩 ±6%, 중간은 그 3분의 1) ④ 어두운 부분 = 면의 4분의 1쯤·10~15% 어둡게·들쭉날쭉 ⑤ 경계는 모두 번지게(또렷한 얼룩 없음)
    float pBig = islFbm(islPos * uTxQ.x, 2) - 0.5, pMid = islFbm(islPos * uTxQ.x * 2.7 + vec3(11.3, 4.1, 7.9), 1) - 0.5;
    float pK = 1.0 + (pBig * 0.24 + pMid * 0.06) * uTxP.w;
    float pDk = islFbm(islPos * uTxQ.y + vec3(5.7, 1.9, 8.3), 2) + pBig * 0.5;
    pK *= 1.0 - uTxQ.w * uTxP.w * (1.0 - smoothstep(uTxQ.z - 0.07, uTxQ.z + 0.07, pDk));      // 경계를 넓게 번지게(좁으면 색종이를 붙인 것처럼 보임: 2026-12-02 에 겪은 것)
    if (vIslUp < uIslP[0]) {      // 바위 면에서만: ① 판마다 기본 밝기가 다름 ② 모서리는 밝고(그라데이션) 판 가운데는 살짝 어두움
      pK *= 1.0 + vIslRim.w * uTxP.x;
      pK *= 1.0 + mix(uTxP.y, -uTxP.z, smoothstep(0.0, 1.0, min(vIslRim.x, min(vIslRim.y, vIslRim.z))));
    }
    txCr = clamp(txCr * pK, 0.0, 1.0);
  }
  if (uTxStrataOn > 0.5 && txR > 0.0) {
    // 지층 줄(2026-12-13, 사용자: 파스텔 구름 섬 무늬 따와봐도 좋을 듯 → 바위 옆면의 지층 줄부터). 그 영상에서 잰 것(그림은 쓰지 않고 그리는 법만):
    //  줄은 둘레보다 어둡고 가늚 · 줄 사이 띠마다 밝기 ± · 물결치며 이어지다 군데군데 끊김 · 위를 향한 면에는 없음
    // 2판: 줄이 빠지는 몫이 높이 따라 천천히 바뀜(두꺼운 띠·얇은 띠), 경계 우글우글, 튀어나온 곳은 아래로·들어간 곳은 위로 휘는 줄
    // 3판: 진하기 1.5배, 가운데만 진하고 양옆으로 서서히 옅어지는 굵은 줄, 줄마다 자리가 줄을 따라 바뀜(islStZ → 한 띠 안에서도 두께 차이)
    // 4판(같은 날 사용자: 휘는 줄 5줄 중 하나 훨씬 더 크게, 얇은 띠 수를 줄이고, 영상처럼 깔끔하면서 선은 불규칙하게,
    //   곡선이 이웃과 닿아도 되지만 넘어가지 않게, 닿으면 어느 정도 닿은 채 이어지다 떨어지게):
    //  · 줄 자리 간격을 넓히고(빠지는 몫은 줄임) 흔들기를 키움 → 얇은 띠가 드물고 띠 두께는 고르게 다름
    //  · 줄을 따라 바뀌는 자리를 키움(선이 더 불규칙)
    //  · 다섯 줄에 하나는 줄마다 따로 훨씬 크게 휨: 이웃 줄(휘기 전 자리)까지만 가고 거기서 멈춤 → 닿은 채 이어지다 떨어짐, 넘어가지 않음
    //    (이웃 줄이 같은 쪽으로 더 휘더라도 휘기 전 자리까지만 가므로 줄끼리 엇갈리지 않음)
    //  · 닿은 두 줄은 한 줄로 그리고, 띠 밝기는 '그 자리 아래에 있는 가장 위 줄'로 정함(닿은 곳에서 띠 색이 틀리지 않게)
    //  자리마다 계산(되풀이 없음), 멀어서 줄이 한 점보다 가늘면 그만큼 옅게(반짝임 막기)
    float sS = uTxSt.x;
    float sZ = islPos.z + (islFbm(vec3(islPos.xy * 0.55, 1.7), 2) - 0.5) * uTxSt2.x + (islFbm(vec3(islPos.xy * 2.1, 4.3), 1) - 0.5) * uTxSt2.y
             + (islFbm(vec3(islPos.xy * 0.12, 7.0), 1) - 0.5) * uTxSt2.z + vIslRelief * uTxSt3.z
             + (islFbm(vec3(islPos.xy * uTxSt4.y, islPos.z * 3.0 + 2.2), 1) - 0.5) * 2.0 * uTxSt4.x;
    float sU = sZ / sS, sK0 = floor(sU), sBd = 1e3;
    // 1) 보이는 줄을 기본 자리(줄마다 흔들기만)로 모으고, 가장 가까운 줄을 찾음
    float sVk[15];
    for (int i = 0; i < 15; i++) sVk[i] = 0.0;
    int sN = 0, sNi = 0;
    for (int j = -7; j <= 7; j++) {
      float k = sK0 + float(j);
      if (islH1(k + 17.3) < islStSkip(k)) continue;
      float dd = abs(sU - (k + (islH1(k) - 0.5) * uTxSt3.x));
      if (dd < sBd) { sBd = dd; sNi = sN; }
      sVk[sN] = k; sN++;
    }
    // 2) 그 둘레 보이는 줄 일곱(아래 셋·가까운 줄·위 셋)의 진짜 자리(줄을 따라 바뀌는 흐름 포함, 더 휘기 전)
    float sL[7], sZu[7], sZf[7];
    for (int i = 0; i < 7; i++) {
      int ix = sNi - 3 + i;
      bool ok = ix >= 0 && ix < sN;
      float k = ok ? sVk[clamp(ix, 0, 14)] : sK0 + (ix < 0 ? -30.0 : 30.0) + float(ix);
      sL[i] = k; sZu[i] = ok ? islStZ(k, islPos.xy) : k;
    }
    // 3) 다섯 줄에 하나는 훨씬 더 휨(튀어나온 곳은 아래로·들어간 곳은 위로). 이웃 줄의 휘기 전 자리에 닿으면 거기 머묾(부드럽게 닿고 떨어짐)
    float sDb = -vIslRelief * uTxSt6.y / sS, sKs = uTxSt6.z;
    sZf[0] = sZu[0]; sZf[6] = sZu[6];
    for (int i = 1; i <= 5; i++) {
      float z = sZu[i];
      if (islH1(sL[i] + 71.3) < uTxSt3.y) {
        float room = max(sDb < 0.0 ? z - sZu[i - 1] : sZu[i + 1] - z, 0.0), am = abs(sDb);
        float h = max(sKs - abs(am - room), 0.0) / sKs;
        z += sign(sDb) * max(min(am, room) - h * h * sKs * 0.25, 0.0);
      }
      sZf[i] = z;
    }
    // 4) 가장 가까운 줄 자리, 그 위 띠·아래 띠(닿은 줄은 같은 자리 → 그 가운데 가장 위 줄이 위 띠)
    float zN = sZf[1], sD = abs(sU - sZf[1]);
    for (int i = 2; i <= 5; i++) { float d = abs(sU - sZf[i]); if (d < sD) { sD = d; zN = sZf[i]; } }
    float kA = sL[0] - 1.0, kB = sL[0] - 1.0;
    for (int i = 0; i <= 6; i++) { if (sZf[i] <= zN + 1e-3) kA = sL[i]; if (sZf[i] < zN - 1e-3) kB = sL[i]; }
    // 5) 줄 그리기: 가까이 있는 줄마다(닿은 줄은 겹쳐 하나로 보임). 가운데만 진하고 양옆으로 서서히 옅어짐
    float sFw = max(fwidth(sZ), 1e-5), sH = uTxSt.z * 0.5, sF = max(2.0 * uTxSt5.z * sH, sFw), sC = max(sH - 0.5 * sF, 0.0), sLine = 0.0;
    for (int i = 1; i <= 5; i++) {
      float d = abs(sU - sZf[i]) * sS;
      if (d < sC + sF) {
        float l = (1.0 - smoothstep(sC, sC + sF, d)) * (0.6 + 0.8 * islH1(sL[i] + 5.1))       // 줄마다 진하기 다름
                * smoothstep(0.30, 0.42, islFbm(vec3(islPos.xy * 0.9 + vec2(sL[i] * 3.1, sL[i] * 1.7), 2.9), 2));   // 군데군데 끊김
        sLine = max(sLine, l);
      }
    }
    sLine *= min(1.0, uTxSt.z / sFw);
    float sBw = max(fwidth(sU), sH / sS);
    float sB = mix(islH1(kB + 41.0), islH1(kA + 41.0), smoothstep(-sBw, sBw, sU - zN)) - 0.5;            // 줄 아래·위 띠의 밝기(줄 폭에 걸쳐 서서히 바뀜)
    float sK = 1.0 + sB * 2.0 * uTxSt.w - uTxSt.y * sLine;
    txCr = clamp(txCr * mix(1.0, sK, 1.0 - smoothstep(0.45, 0.75, txN.y)), 0.0, 1.0);                       // 위를 향한 면에서는 사라짐
  }
  vec3 txC = vec3(0.0), txW3 = vec3(0.0);
  if (txR > 0.0) { txC += txR * txCr * mix(vec3(1.0), islTri(uTxC[0], vIslWp, txB, uTxS.x) * (255.0 / 128.0), uTxK.x); txW3 += txR * islTriN(uTxN[0], vIslWp, txB, txN, uTxS.x, uTxK.y); }
  if (txR < 1.0) {
    vec3 c, w;
    if (txKg > 1.5 && txKg < 3.5 || gIslMoss > 0.5) { c = islTri(uTxC[1], vIslWp, txB, uTxS.y); w = islTriN(uTxN[1], vIslWp, txB, txN, uTxS.y, uTxK.y); }
    else if (txKg > 4.5 && txKg < 6.5) { c = islTri(uTxC[3], vIslWp, txB, uTxS.w); w = islTriN(uTxN[3], vIslWp, txB, txN, uTxS.w, uTxK.y); }
    else { c = islTri(uTxC[2], vIslWp, txB, uTxS.z); w = islTriN(uTxN[2], vIslWp, txB, txN, uTxS.z, uTxK.y); }
    txC += (1.0 - txR) * txCg * mix(vec3(1.0), c * (255.0 / 128.0), uTxK.x); txW3 += (1.0 - txR) * w;
  }
  material.diffuseColor = clamp(txC, 0.0, 1.0);
  normal = normalize((viewMatrix * vec4(normalize(txW3), 0.0)).xyz);
  if (uTxMix > 0.5) { islUp = txR > 0.5 ? min(islUp, uIslP[0] - 0.01) : max(islUp, uIslP[0]); gIslKind = txR > 0.5 ? 7.0 : txKg; }
}
#endif
gIslRock = islUp < uIslP[0] ? 1.0 : 0.0; gIslGround = 1.0 - gIslRock;
gIslGrass = (gIslGround > 0.5 && gIslKind > 1.5 && gIslKind < 3.5 && uIslGrassOn > 0.5) ? 1.0 : 0.0;
#ifdef ISL_SMOOTH
gIslCrev = (rim > 1.5 && rim < 2.5) ? 1.0 : rim > 0.5 ? 0.0 : vIslData.y;      // 세로 틈 정도(점마다 미리 잰 값) · 윗면 덩어리 사이 틈 = 가장 깊게
#ifdef ISL_TEX
gIslCrev = 0.0;      // 원래 지형 + 텍스처(2026-12-13 사용자: 풀과 만나는 부분의 듬성듬성 이상한 그림자 없애기): 홈이 없는 지형이라 이 값이 벽 윗모서리 둘레(풀밭·바위 어깨)에 짙은 얼룩으로만 나왔음 → 쓰지 않음
#endif
if (islStone) gIslCrev = clamp((gIslCrev - uIslStoneCrev) / (1.0 - uIslStoneCrev), 0.0, 1.0);
#endif
// 풀결(세운 풀 그림)을 심을 자리 지도(island-turf.js 가 위에서 내려다보고 찍어 감): 빨강 = 풀 면(바위 테의 돌 윗면은 빼고, 돌 위로 넘어온 이끼 자리는 넣음), 초록 = 높이, 파랑 = 이끼 자리, 투명도 자리 = 풀 바탕 구역 번호((번호 + 0.5) / 4)
if (uIslDebug > 3.5) { gl_FragColor = vec4(gIslGrass > 0.5 && (gIslCap < 0.5 || gIslMoss > 0.5) ? 1.0 : 0.0, clamp(vIslWp.y / 16.0 + 0.25, 0.0, 1.0), gIslMoss > 0.5 ? 1.0 : 0.0, gIslGrass > 0.5 ? (islGrassZone(islPos, gIslWet) + 0.5) / 4.0 : 1.0); return; }
`)):r?(i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec4 aTurf;
attribute vec2 aTurfFoot;
varying vec3 vIslWp;
varying float vIslUp;
varying vec4 vIslData;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vIslWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
vIslUp = 1.0;
vIslData = aTurf;`).replace(`#include <worldpos_vertex>`,`#include <worldpos_vertex>
#ifdef USE_SHADOWMAP
#ifdef ISL_TUFT
worldPosition.xyz = vec3(aTurf.x, aTurf.z + 0.02, -aTurf.y);
#else
worldPosition.yz = aTurfFoot;
#endif
#endif`),e.defines&&`ISL_TUFT`in e.defines&&(i.vertexShader=i.vertexShader.replace(`varying vec4 vIslData;`,`varying vec4 vIslData;
varying float vTuftH;`).replace(`vIslData = aTurf;`,`vIslData = aTurf;
vTuftH = uv.y;`)),i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_fragment>`,`
ToonMaterial material;
float islTw = vIslData.w;
if (islTw > 1.5) { gIslMoss = 1.0; islTw -= 2.0; }             // 돌 위로 넘어온 이끼 자리에 선 조각(island-turf 가 2 를 더해 둠): 그 자리에 칠한 색(둘레 풀보다 짙은 초록)을 띰
islSurface(vIslData.xyz, 1.0, islTw * uIslFreshMax);          // 물 가까운 정도(gIslWet)를 얻으려고 부름
material.diffuseColor = islGrassCol(vIslData.xyz, gIslWet);
#ifdef TURF_TONE
material.diffuseColor *= diffuseColor.rgb * (255.0 / 128.0);   // 밝기 단계가 있는 풀 그림: 그림의 색 자리에 적힌 값(128 = 1배)을 바탕색에 곱함
#endif
#ifdef ISL_TUFT
material.diffuseColor = min(material.diffuseColor * mix(0.86, 1.0 + uSmP.w, vTuftH) + vec3(0.05, 0.045, 0.0) * vTuftH, vec3(1.0));   // 3D 풀포기: 밑동은 땅보다 조금 어둡게, 끝은 밝고 노랗게
#endif
gIslGround = 1.0; gIslGrass = 1.0;                              // 그늘 = 풀 바탕과 같은 규칙(색 × 그늘 빛)
`)):a?(i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
attribute float aRkTone;
attribute float aRkCav;
varying float vRkTone;
varying float vRkCav;
varying vec3 vRkWp;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vRkTone = aRkTone;
vRkCav = aRkCav;
vRkWp = (modelMatrix * vec4(transformed, 1.0)).xyz;`),i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_fragment>`,`
ToonMaterial material;
material.diffuseColor = mix(uIslC[8], uIslC[7], smoothstep(uRockProp.x, uRockProp.y, vRkTone));
// 맞닿는 곳 그늘: 이 자리 아래 땅까지의 높이가 낮을수록, 그리고 둘레의 지형이 이 자리보다 높으면(= 벽이 가까이 있음) 가까울수록 어둡게.
// 벽 쪽은 여덟 방향으로 세 거리씩 재서 방향마다 가장 가까이 막힌 정도를 평균 → 띠가 지지 않고 서서히, 오목한 구석은 더 어둡게
vec2 rkUv = (vRkWp.xz - uRkBox.xy) * uRkBox.zw;
float rkG = 1.0 - smoothstep(0.0, uRkAo.x, vRkWp.y - texture2D(uRkH, rkUv).r), rkW = 0.0;
for (int i = 0; i < 8; i++) {
  float an = float(i) * 0.7853982 + 0.3; vec2 d = vec2(cos(an), sin(an)) * uRkBox.zw; float m = 0.0;
  for (int k = 1; k <= 3; k++) {
    float fr = float(k) / 3.0;
    m = max(m, smoothstep(0.02, 0.16, texture2D(uRkH, rkUv + d * (uRkAo.y * fr)).r - vRkWp.y) * (1.0 - 0.75 * fr * fr));
  }
  rkW += m;
}
float rkA = max(rkG, min(rkW / 3.2, 1.0));
// 바위의 틈·금: 바탕색부터 어둡게(빛을 받아도 밝아지지 않게)
float rkC = smoothstep(0.22, 0.62, vRkCav) * uRkAo.z;
material.diffuseColor = mix(material.diffuseColor, uIslC[8] * vec3(0.46, 0.42, 0.50), rkC);
gIslRock = 1.0; gIslAo = rkA * uRockProp.z; gIslCrev = max(rkC, rkA * uRockProp.w);
`)):i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_fragment>`,`
ToonMaterial material;
material.diffuseColor = islToScreen(diffuseColor.rgb);
`)},e.customProgramCacheKey=()=>`island-look-14`+(t?`-terrain`:n?`-sea`:r?`-turf`:``)+(e.defines&&e.defines.TURF_TONE?`-tone`:``)+(u?`-smooth`:``)+(e.defines&&`ISL_TUFT`in e.defines?`-tuft`:``)+(e.userData.islRockProp?`-rockprop`:``)+(e.defines&&`ISL_TEX`in e.defines?`-tex`:``),e.userData.islandLook=!0,e}let v=()=>_(new g({color:`#ffffff`}),!0),y=()=>{let e=new g({color:`#ffffff`});return e.defines={ISL_TEX:``},_(e,!0)};function b(e,t){if(f.uTxC={value:e.c},f.uTxN={value:e.n},f.uTxS={value:new h(...t.map(e=>1/e))},f.uTxK=f.uTxK||{value:new o(1,1)},f.uTxB=f.uTxB||{value:new h(.12,.02,2.2,.012)},f.uTxJ=f.uTxJ||{value:new i(.03,.3,.035)},f.uTxMix=f.uTxMix||{value:1},f.uTxLine=f.uTxLine||{value:1},f.uTxLineDbg=f.uTxLineDbg||{value:0},!f.uTxSeg){let e=new r(new Float32Array(4096),1024,1,re,p);e.needsUpdate=!0,f.uTxSeg={value:e}}f.uTxAx=f.uTxAx||{value:new i(1,0,0)},f.uTxBx=f.uTxBx||{value:new i(0,1,0)},f.uTxVw=f.uTxVw||{value:new i(0,0,1)},f.uTxLineK=f.uTxLineK||{value:new i(.4,2.5,.05)},f.uTxP=f.uTxP||{value:new h(.04,.04,.02,.3)},f.uTxQ=f.uTxQ||{value:new h(5.5,1.7,.43,.12)},f.uTxPaint=f.uTxPaint||{value:1},f.uTxSt=f.uTxSt||{value:new h(.17,.0675,.0255,.0525)},f.uTxSt2=f.uTxSt2||{value:new h(.5,.06,1,.05)},f.uTxSt3=f.uTxSt3||{value:new h(.45,.2,.25,0)},f.uTxSt4=f.uTxSt4||{value:new h(.008,9,.17,.05)},f.uTxSt5=f.uTxSt5||{value:new h(.35,2.5,.75,0)},f.uTxSt6=f.uTxSt6||{value:new h(.25,3.5,.15,0)},f.uTxStrataOn=f.uTxStrataOn||{value:1}}function x(t){if(!t)return;let n=new r(t.data,t.width,t.height,re,p);n.minFilter=n.magFilter=e,n.generateMipmaps=!1,n.needsUpdate=!0,f.uTxSeg.value&&f.uTxSeg.value.dispose(),f.uTxSeg.value=n,f.uTxAx.value.set(...t.axes.slice(0,3)),f.uTxBx.value.set(...t.axes.slice(3,6)),f.uTxVw.value.set(...t.axes.slice(6,9)),f.uTxLineK.value.set(...t.hold)}let S=(e,t={})=>_(new g({color:e,...t}),!1),C=(e,t=!1)=>{let n=new g({color:`#ffffff`,map:e,alphaTest:.5,side:2});return t&&(n.defines={...n.defines||{},TURF_TONE:``}),_(n,!1,!1,!0)},w=(e,t,n)=>{f.uRkH.value=e,f.uRkBox.value.set(...t),f.uRkAo.value.set(n.ground,n.wall,n.cav)},T=()=>{let e=new g({color:`#ffffff`});return e.userData.islRockProp=!0,_(e,!1)},E=()=>{let e=new g({color:`#ffffff`});return e.defines={ISL_TUFT:``},_(e,!1,!1,!0)},D=(e,t,n)=>(t.minFilter=t.magFilter=l,t.generateMipmaps=!1,t.colorSpace=``,m.uSeaMap.value=t,m.uSeaBox.value.set(n.x0,n.y0,1/(n.x1-n.x0),1/(n.y1-n.y0)),m.uSeaRange.value.set(n.min,n.max),_(new g({color:e}),!1,!0)),O=(e=`#B8E6F5`,t=`#F2FDFF`)=>k(new A({defines:u?{ISL_SMOOTH:``}:{},uniforms:{uIslTime:m.uIslTime,uC:{value:new N(e)},uS:{value:new N(t)}},vertexShader:`
      varying vec3 vWp; varying float vUp;
      void main() { vWp = (modelMatrix * vec4(position, 1.0)).xyz; vUp = normalize(mat3(modelMatrix) * normal).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
      uniform float uIslTime; uniform vec3 uC, uS; varying vec3 vWp; varying float vUp;
      float h1(float x) { return fract(sin(x * 91.7) * 43758.5453); }
      void main() {
        vec3 c = uC;
        if (abs(vUp) < 0.6) {                                   // 떨어지는 물: 세로 줄마다 다른 박자로 흰 토막이 내려감
          float col = floor(vWp.x * 9.0 + vWp.z * 9.0);
          float t = fract(vWp.y * (0.55 + 0.3 * h1(col)) + uIslTime * (0.9 + 0.5 * h1(col + 7.0)) + h1(col + 3.0));
          #ifdef ISL_SMOOTH
          float f = fract(vWp.x * 9.0 + vWp.z * 9.0);           // 매끈한 방식: 흰 토막의 가장자리를 부드럽게
          c = mix(uC, uS, smoothstep(0.0, 0.05, t) * smoothstep(0.42, 0.34, t) * smoothstep(0.0, 0.22, f) * smoothstep(1.0, 0.78, f));
          #else
          if (t < 0.42) c = uS;
          #endif
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`}));function k(e){return d.add(e),e.addEventListener(`dispose`,()=>d.delete(e)),e}return{uniforms:f,sea:m,get smooth(){return u},setSmooth:e=>{u=!!e;for(let e of d)e.defines={...e.defines||{}},u?e.defines.ISL_SMOOTH=``:delete e.defines.ISL_SMOOTH,e.needsUpdate=!0},terrainMaterial:v,texMaterial:y,setTerrainTex:b,setLineTex:x,plainMaterial:S,turfMaterial:C,tuftMaterial:E,rockMaterial:T,setRockHeight:w,seaMaterial:D,fallMaterial:O,setRockTone:e=>{let t=me[e]||me.video;f.uIslC.value[7].copy(I(t.rock)),f.uIslC.value[8].copy(I(t.cliff)),f.uIslRWarm.value.copy(I(t.warm)),f.uIslRCool.value.copy(I(t.cool)),f.uIslRDeep.value.copy(I(t.deep)),f.uIslRInk.value.copy(I(t.ink)),f.uIslRK.value.set(...t.k),f.uIslRSat.value.set(...t.sat),f.uIslRCast.value.set(...t.cast||[1,1,1],+!!t.cast),t.pebble?f.uIslC.value[1].copy(I(t.pebble)):f.uIslC.value[1].set(c.pebble[0],c.pebble[1],c.pebble[2])},setRim:(e,t,r=null)=>{for(let t of[e,r])t&&(t.minFilter=t.magFilter=l,t.generateMipmaps=!1,t.colorSpace=``,t.wrapS=t.wrapT=n);return f.uRimMap.value=e,f.uRimMap2.value=r||e,f.uRimBox.value.set(t.x0,t.y0,1/(t.x1-t.x0),1/(t.y1-t.y0)),f.uRimP.value.set(t.range,t.z0,t.z1,t.ztol),!!r},setGrassTone:e=>{let t=R[e];f.uIslGrassOn.value=+!!t,t?(t.zone.forEach((e,t)=>f.uIslGrass.value[t].copy(I(e))),f.uIslGCast.value.set(...t.cast,1)):f.uIslGCast.value.set(1,1,1,0)}}}function B(e){let t=e.index?e.toNonIndexed():e.clone();return t.computeVertexNormals(),t.getAttribute(`uv`)&&(t.setAttribute(`aIslData`,t.getAttribute(`uv`)),t.deleteAttribute(`uv`)),t.getAttribute(`uv1`)&&(t.setAttribute(`aIslData2`,t.getAttribute(`uv1`)),t.deleteAttribute(`uv1`)),t}function he(e,t,n=[26,40],r=null){let i=B(e),a=i.getAttribute(`normal`),o=a.count/3,s=i.getAttribute(`aIslData2`),c=new Uint8Array(o),l=new Float32Array(o);for(let e=0;e<o;e++)l[e]=a.getY(e*3),c[e]=l[e]<t||s&&s.getY(e*3)>1.5?1:0;let u=r?_e(i,t,c,l,{...ge,...r}):null,d=u&&u.stats,f=null;if(u){let{vid:e,NV:t,area:n}=u,i=new Float32Array(t*3),s={...ge,...r};for(let t=0;t<o;t++)if(c[t])for(let r=0;r<3;r++){let o=e[t*3+r]*3;i[o]+=a.getX(t*3)*n[t],i[o+1]+=a.getY(t*3)*n[t],i[o+2]+=a.getZ(t*3)*n[t]}f=new Float32Array(t).fill(1);for(let e=0;e<t;e++){let t=Math.hypot(i[e*3],i[e*3+1],i[e*3+2]);t>0&&(f[e]=i[e*3+1]/t)}for(let n=0;n<s.toneSmooth;n++){let n=new Float32Array(t),r=new Float32Array(t);for(let t=0;t<o;t++)if(c[t])for(let i=0;i<3;i++){let a=e[t*3+i],o=e[t*3+(i+1)%3];n[a]+=f[o],r[a]++,n[o]+=f[a],r[o]++}for(let e=0;e<t;e++)r[e]&&(f[e]=.5*f[e]+.5*n[e]/r[e])}}let p=null;if(u&&r.edge){let{vid:e,NV:t}=u,n=i.getAttribute(`position`),r=new Float32Array(t*3),a=new Uint8Array(t),s=new Uint8Array(t);for(let t=0;t<o*3;t++){let i=e[t];r[i*3]=n.getX(t),r[i*3+1]=n.getY(t),r[i*3+2]=n.getZ(t),c[Math.floor(t/3)]?a[i]=1:s[i]=1}p=new Float32Array(t).fill(1.5);for(let e=0;e<t;e++)a[e]&&s[e]&&(p[e]=0);let l=(e,t)=>Math.hypot(r[e*3]-r[t*3],r[e*3+1]-r[t*3+1],r[e*3+2]-r[t*3+2]);for(let t=0,n=!0;n&&t<80;t++){n=!1;for(let t=0;t<o;t++)for(let r=0;r<3;r++){let i=e[t*3+r],a=e[t*3+(r+1)%3],o=l(i,a);p[i]+o<p[a]-1e-5&&(p[a]=p[i]+o,n=!0),p[a]+o<p[i]-1e-5&&(p[i]=p[a]+o,n=!0)}}for(let e=0;e<t;e++)a[e]||(p[e]=-p[e])}let m=null;if(u&&r.edge){let{vid:e,NV:t}=u,n=i.getAttribute(`position`),a=new Float64Array(t*3);for(let t=0;t<o*3;t++){let r=e[t];a[r*3]=n.getX(t),a[r*3+1]=n.getY(t),a[r*3+2]=n.getZ(t)}m=F(a,e,c,r.lines||{}),d.lines=m.stats}let h=null;if(u&&r.edge){let{vid:e,NV:t}=u,n=i.getAttribute(`position`),s=r.reliefR||.9,l=s*s,f=new Float32Array(o*3),p=new Float32Array(o*3),m=new Map,g=(e,t,n)=>e+512+(t+512)*1024+(n+512)*1048576;for(let e=0;e<o;e++){if(!c[e])continue;let t=e*3,r=n.getX(t),i=n.getY(t),o=n.getZ(t),l=n.getX(t+1)-r,u=n.getY(t+1)-i,d=n.getZ(t+1)-o,h=n.getX(t+2)-r,_=n.getY(t+2)-i,v=n.getZ(t+2)-o;f[t]=r+(l+h)/3,f[t+1]=i+(u+_)/3,f[t+2]=o+(d+v)/3;let y=Math.hypot(u*v-d*_,d*h-l*v,l*_-u*h)/2,b=Math.hypot(a.getX(t),a.getY(t),a.getZ(t))||1;p[t]=a.getX(t)/b*y,p[t+1]=a.getY(t)/b*y,p[t+2]=a.getZ(t)/b*y;let x=g(Math.floor(f[t]/s),Math.floor(f[t+1]/s),Math.floor(f[t+2]/s));m.has(x)||m.set(x,[]),m.get(x).push(e)}let _=new Float32Array(t*3),v=new Uint8Array(t);for(let t=0;t<o*3;t++){let r=e[t];_[r*3]=n.getX(t),_[r*3+1]=n.getY(t),_[r*3+2]=n.getZ(t),c[Math.floor(t/3)]&&(v[r]=1)}h=new Float32Array(t);for(let e=0;e<t;e++){if(!v[e])continue;let t=_[e*3],n=_[e*3+1],r=_[e*3+2],i=Math.floor(t/s),a=Math.floor(n/s),o=Math.floor(r/s),c=0,u=0,d=0,y=0,b=0,x=0,S=0;for(let e=-1;e<=1;e++)for(let s=-1;s<=1;s++)for(let h=-1;h<=1;h++){let _=m.get(g(i+e,a+s,o+h));if(_)for(let e of _){let i=e*3,a=f[i]-t,o=f[i+1]-n,s=f[i+2]-r,m=a*a+o*o+s*s;if(m>l)continue;let h=Math.hypot(p[i],p[i+1],p[i+2])*(1-m/l);c+=h,u+=f[i]*h,d+=f[i+1]*h,y+=f[i+2]*h,b+=p[i]*(1-m/l),x+=p[i+1]*(1-m/l),S+=p[i+2]*(1-m/l)}}let C=Math.hypot(b,x,S);c>0&&C>0&&(h[e]=((t-u/c)*b+(n-d/c)*x+(r-y/c)*S)/C)}for(let n=0;n<(r.reliefSmooth??10);n++){let n=new Float32Array(t),r=new Float32Array(t);for(let t=0;t<o;t++)if(c[t])for(let i=0;i<3;i++){let a=e[t*3+i],o=e[t*3+(i+1)%3];n[a]+=h[o],r[a]++,n[o]+=h[a],r[o]++}for(let e=0;e<t;e++)r[e]&&(h[e]=.5*h[e]+.5*n[e]/r[e])}let y=Array.from(h).filter((e,t)=>v[t]).sort((e,t)=>e-t),b=e=>y[Math.floor(e*(y.length-1))]||0,x=b(.5);for(let e=0;e<t;e++)v[e]&&(h[e]-=x);d.relief=[b(.05),b(.25),b(.5),b(.75),b(.95)].map(e=>+(e-x).toFixed(3)),d.reliefMid=+x.toFixed(3)}let g=null;if(u&&r.edge){let{vid:e}=u,t=i.getAttribute(`position`),n=e=>[t.getX(e),t.getY(e),t.getZ(e)],r=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],a=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],s=new Float32Array(o*3),l=new Float32Array(o*3),d=new Float32Array(o),f=new Map;for(let t=0;t<o;t++){let i=n(t*3),a=n(t*3+1),o=n(t*3+2),c=r(a,i),u=r(o,i),p=[c[1]*u[2]-c[2]*u[1],c[2]*u[0]-c[0]*u[2],c[0]*u[1]-c[1]*u[0]],m=Math.hypot(...p)||1;d[t]=m/2;for(let e=0;e<3;e++)s[t*3+e]=p[e]/m,l[t*3+e]=(i[e]+a[e]+o[e])/3;for(let n=0;n<3;n++){let r=e[t*3+(n+1)%3],i=e[t*3+(n+2)%3],a=r<i?r*4194304+i:i*4194304+r;f.has(a)||f.set(a,[]),f.get(a).push(t)}}let p=e=>[s[e*3],s[e*3+1],s[e*3+2]],m=e=>[l[e*3],l[e*3+1],l[e*3+2]],h=new Int32Array(o).map((e,t)=>t),_=e=>{for(;h[e]!==e;)h[e]=h[h[e]],e=h[e];return e};for(let e of f.values())e.length===2&&c[e[0]]&&c[e[1]]&&a(p(e[0]),p(e[1]))>.978&&(h[_(e[0])]=_(e[1]));let v=new Float32Array(o);for(let e=0;e<o;e++)c[e]&&(v[_(e)]+=d[e]);let y=(e,t,n)=>{let r=Math.sin(e*127.1+t*311.7+n*74.7)*43758.5453;return(r-Math.floor(r))*2-1};g=new Float32Array(o*3*4).fill(9);for(let t=0;t<o;t++){if(!c[t]){for(let e=0;e<3;e++)g[(t*3+e)*4+3]=0;continue}let i=_(t),o=Math.min(.25,Math.max(.04,.15*Math.sqrt(v[i]))),s=y(l[i*3],l[i*3+1],l[i*3+2]);for(let e=0;e<3;e++)g[(t*3+e)*4+3]=s;for(let s=0;s<3;s++){let l=e[t*3+(s+1)%3],u=e[t*3+(s+2)%3],h=f.get(l<u?l*4194304+u:u*4194304+l).find(e=>e!==t);if(!(h===void 0||(!c[h]||_(h)!==i)&&a(p(t),r(m(h),m(t)))<-1e-4))continue;let v=r(n(t*3+(s+2)%3),n(t*3+(s+1)%3)),y=2*d[t]/(Math.hypot(...v)||1);for(let e=0;e<3;e++)g[(t*3+e)*4+s]=e===s?y/o:0}}}let _=e=>{let t=[];for(let n=0;n<o;n++)c[n]===1===e&&t.push(n*3,n*3+1,n*3+2);let a=new de;for(let e of Object.keys(i.attributes)){let n=i.getAttribute(e),r=new Float32Array(t.length*n.itemSize);for(let e=0;e<t.length;e++)for(let i=0;i<n.itemSize;i++)r[e*n.itemSize+i]=n.array[t[e]*n.itemSize+i];a.setAttribute(e,new x(r,n.itemSize))}let s=a.getAttribute(`normal`),d=new Float32Array(s.count);for(let e=0;e<s.count;e++)d[e]=r?l[Math.floor(t[e]/3)]:s.getY(e);if(a.setAttribute(`aIslUp`,new x(d,1)),g){let e=new Float32Array(s.count*4);for(let n=0;n<s.count;n++)for(let r=0;r<4;r++)e[n*4+r]=g[t[n]*4+r];a.setAttribute(`aIslRim`,new x(e,4))}if(h){let e=new Float32Array(s.count);for(let n=0;n<s.count;n++)e[n]=h[u.vid[t[n]]];a.setAttribute(`aIslRelief`,new x(e,1))}if(p){let e=new Float32Array(s.count);for(let n=0;n<s.count;n++)e[n]=p[u.vid[t[n]]];a.setAttribute(`aIslEdge`,new x(e,1))}if(m){let n=new Float32Array(s.count*3);for(let e=0;e<s.count;e++){let r=u.vid[t[e]];n[e*3]=m.smooth[r],n[e*3+1]=m.angular[r],n[e*3+2]=f?f[r]:1}for(let t=0;t<s.count;t+=3)for(let r=0;r<2;r++)if(Math.max(Math.abs(n[t*3+r]),Math.abs(n[t*3+3+r]),Math.abs(n[t*3+6+r]))<.001)for(let i=0;i<3;i++)n[(t+i)*3+r]=e?.003:-.003;a.setAttribute(`aIslLine`,new x(n,3));for(let[e,n]of[[`aIslSegA`,m.triSeg[0]],[`aIslSegB`,m.triSeg[1]]]){let r=new Float32Array(s.count*4);for(let e=0;e<s.count;e++){let i=Math.floor(t[e]/3);for(let t=0;t<4;t++)r[e*4+t]=n[i*4+t]}a.setAttribute(e,new x(r,4))}}if(f){let n=new Float32Array(s.count);for(let r=0;r<s.count;r++)n[r]=e?f[u.vid[t[r]]]:1;a.setAttribute(`aIslTone`,new x(n,1))}let _=n[+!e];return _>0&&T(a,_*Math.PI/180),a.computeBoundingSphere(),a.computeBoundingBox(),a};return{rock:_(!0),ground:_(!1),stats:d,lines:m&&m.lines,linePack:m&&m.pack}}var ge={seed:.5,minRock:1.2,minGround:.3,passes:2,maj:.7,soft:[.5,.9],toneSmooth:2};function _e(e,t,n,r,a){let o=e.getAttribute(`position`).array,s=e.getAttribute(`aIslData2`),c=r.length,l=new Map,u=new Int32Array(c*3);for(let e=0;e<c*3;e++){let t=Math.round(o[e*3]*2e3)+`,`+Math.round(o[e*3+1]*2e3)+`,`+Math.round(o[e*3+2]*2e3),n=l.get(t);n===void 0&&(n=l.size,l.set(t,n)),u[e]=n}let d=l.size,f=new Map,p=Array.from({length:c},()=>[]),m=new Float32Array(c),h=new Uint8Array(c),g=new i,_=new i,v=new i,y=[g,_,v];for(let e=0;e<c;e++){g.fromArray(o,e*9),_.fromArray(o,e*9+3),v.fromArray(o,e*9+6),m[e]=new i().subVectors(_,g).cross(new i().subVectors(v,g)).length()/2,h[e]=s&&s.getY(e*3)>1.5?1:0;for(let t=0;t<3;t++){let n=u[e*3+t],r=u[e*3+(t+1)%3],i=n<r?n*d+r:r*d+n,a=y[t].distanceTo(y[(t+1)%3]),o=f.get(i);o?o.push(e,a):f.set(i,[e,a])}}for(let e of f.values())for(let t=0;t<e.length;t+=2)for(let n=0;n<e.length;n+=2)t!==n&&p[e[t]].push(e[n],e[t+1]);let b=new Uint8Array(c),x=[];for(let e=0;e<c;e++)(h[e]||r[e]<a.seed)&&(b[e]=1,x.push(e));for(;x.length;){let e=x.pop();for(let n=0;n<p[e].length;n+=2){let i=p[e][n];!b[i]&&r[i]<t&&(b[i]=1,x.push(i))}}let S={toGround:0,toRock:0,teeth:0,before:0};for(let e=0;e<c;e++)n[e]!==b[e]&&S.before++;for(let[e,t,n]of[[1,a.minRock,`toGround`],[0,a.minGround,`toRock`]]){let r=new Uint8Array(c);for(let i=0;i<c;i++){if(r[i]||b[i]!==e)continue;let a=[i];r[i]=1;let o=0,s=!1;for(let t=0;t<a.length;t++){let n=a[t];o+=m[n],h[n]&&(s=!0);for(let t=0;t<p[n].length;t+=2){let i=p[n][t];!r[i]&&b[i]===e&&(r[i]=1,a.push(i))}}if(o<t&&!s){for(let t of a)b[t]=1-e;S[n]+=a.length}}}for(let e=0;e<a.passes;e++){let e=[];for(let t=0;t<c;t++){if(h[t])continue;let n=0,i=0;for(let e=0;e<p[t].length;e+=2)b[p[t][e]]===b[t]?n+=p[t][e+1]:i+=p[t][e+1];i>a.maj*(n+i)&&(b[t]?r[t]>=a.soft[0]:r[t]<a.soft[1])&&e.push(t)}for(let t of e)b[t]=1-b[t];S.teeth+=e.length}for(let e=0;e<c;e++)n[e]=b[e],h[e]||(b[e]&&r[e]>=t?r[e]=t-.01:!b[e]&&r[e]<t&&(r[e]=t+.001));return{stats:S,vid:u,NV:d,area:m}}var ve=new r(new Uint8Array(4),1,1);ve.needsUpdate=!0;function V(e,t,n){let r=new k().setFromObject(n),i=t.uniforms,a=r.max.x-r.min.x,o=r.max.z-r.min.z,s=Math.min(25,2048/Math.max(a,o)),c=Math.ceil(a*s),l=Math.ceil(o*s),u=new se(r.min.x,r.max.x,-r.min.z,-r.max.z,.1,r.max.y-r.min.y+20);u.position.set(0,r.max.y+10,0),u.up.set(0,0,-1),u.lookAt(0,0,0),u.updateMatrixWorld();let d=new j(c,l),f=new Uint8Array(c*l*4),p=[i.uIslDebug.value,i.uIslGrassOn.value,e.getRenderTarget()];i.uIslDebug.value=4,i.uIslGrassOn.value=1,e.setRenderTarget(d),e.clear(),e.render(n,u),e.readRenderTargetPixels(d,0,0,c,l,f),e.setRenderTarget(p[2]),i.uIslDebug.value=p[0],i.uIslGrassOn.value=p[1],d.dispose();let m=(e,t)=>{let n=Math.floor((e-r.min.x)/a*c),i=Math.floor((r.max.z-t)/o*l);return n<0||i<0||n>=c||i>=l?-1:(i*c+n)*4},h=(e,t,n)=>{let r=m(e,n);return r<0||!(f[r]>127&&Math.abs((f[r+1]/255-.25)*16-t)<.3)?0:f[r+2]>127?2:1};return h.zone=(e,t,n)=>{let r=m(e,n);return r<0?-1:Math.min(3,Math.floor(f[r+3]/64))},h.y=(e,t)=>{let n=m(e,t);return n<0?NaN:(f[n+1]/255-.25)*16},h}var ye={per:[8,16,28,28],big:.08,blades:[4,6],h:[.06,.1],hBig:[.14,.19],w:.02,lean:[.2,.5]};function be(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function xe(e,t,n,r){let i=e=>Math.round(e*1e3);return(Math.imul(i(e.x+t.x+n.x),73856093)^Math.imul(i(e.y+t.y+n.y),19349663)^Math.imul(i(e.z+t.z+n.z),83492791)^Math.imul(r,2654435761))>>>0}function Se(e,t,n,r={}){let a={...ye,...r},o=r.seed||7,s=Math.max(...a.per),c=n.geometry,l=c.attributes.position,u=c.attributes.aIslData,p=[new i,new i,new i],m=new i,h=new i,g=new i,_=[],v=[],y=[],b=[],x=[],S=[0,1,2],C=0;n.updateMatrixWorld();for(let e=0;e<l.count;e+=3){for(let t=0;t<3;t++)p[t].fromBufferAttribute(l,e+t).applyMatrix4(n.matrixWorld);S.sort((e,t)=>p[e].x-p[t].x||p[e].z-p[t].z||p[e].y-p[t].y);let r=p[S[0]],i=p[S[1]],c=p[S[2]],d=e+S[0],f=e+S[1],w=e+S[2],T=be(xe(r,i,c,o)),E=h.subVectors(i,r).cross(g.subVectors(c,r)).length()/2;for(let e=Math.floor(E*s+T());e>0;e--){let e=T(),n=T();e+n>1&&(e=1-e,n=1-n);let o=1-e-n,l=T(),p=T()*Math.PI*2,h=T(),g=T(),S=T();m.set(0,0,0).addScaledVector(r,o).addScaledVector(i,e).addScaledVector(c,n);let E=t(m.x,m.y,m.z);if(!E)continue;let D=Math.max(0,t.zone(m.x,m.y,m.z));if(l>=a.per[D]/s)continue;let O=u.getX(d)*o+u.getX(f)*e+u.getX(w)*n,k=[m.x,-m.z,m.y,O+(E===2?2:0)],A=h<a.big,ee=A?a.hBig:a.h,te=ee[0]+(ee[1]-ee[0])*S,ne=a.blades[0]+Math.floor(g*(a.blades[1]-a.blades[0]+1)),j=a.w*(A?1.5:1);for(let e=0;e<ne;e++){let t=p+e/ne*Math.PI*2+(T()-.5)*.7,n=te*(.7+.5*T()),r=n*(a.lean[0]+(a.lean[1]-a.lean[0])*T()),i=j*1.2,o=Math.cos(t),s=Math.sin(t),c=_.length/3;for(let[e,a,c]of[[0,1,0],[.55,.62,.3]])for(let l=0;l<3;l++){let u=t+l*Math.PI*2/3;_.push(m.x+o*(i+r*c)+Math.cos(u)*j*a,m.y+n*e-(e?0:.01),m.z+s*(i+r*c)+Math.sin(u)*j*a),y.push(0,e)}_.push(m.x+o*(i+r),m.y+n,m.z+s*(i+r)),y.push(0,1);for(let e=0;e<7;e++)v.push(0,1,0),b.push(...k);for(let e=0;e<3;e++){let t=(e+1)%3;x.push(c+t,c+e,c+3+t,c+3+t,c+e,c+3+e,c+3+t,c+3+e,c+6)}}C++}}if(!x.length)return null;let w=new de;w.setAttribute(`position`,new f(_,3)),w.setAttribute(`normal`,new f(v,3)),w.setAttribute(`uv`,new f(y,2)),w.setAttribute(`aTurf`,new f(b,4)),w.setIndex(x);let T=new d(w,e.tuftMaterial());return T.name=`Tufts`,T.receiveShadow=!0,T.userData.count=C,T.userData.tris=x.length/3,T}var H=(e,t,n)=>new i(e,n,-t),Ce=[`#8A7558`,`#7E6C55`,`#93805F`,`#857A68`,`#76664F`],we=`#5E4C3A`,Te=`#54412F`,Ee=`#B49A72`,De=[`#C2A77A`,`#AE9367`],Oe=`#3B3632`,U={crown:`#C9A23E`,box:`#C9733F`,gear:`#5784A8`,luck:`#7FA06A`,risk:`#B45A4A`};function W(e){let t=e>>>0||1;return()=>(t=t*1664525+1013904223>>>0)/4294967296}function G(e,t,{end:n=null,side:r=null}={}){e=e.index?e.toNonIndexed():e,e.computeVertexNormals();let i=e.attributes.normal,a=new Float32Array(i.count*3),o=new N(t),s=n&&new N(n),c=r&&new N(r),l=new N;for(let e=0;e<i.count;e+=3){let t=Math.abs(i.getX(e)),n=Math.abs(i.getZ(e));l.copy(c?n<.5?c:o:s&&t>.7?s:o);for(let t=0;t<3;t++)l.toArray(a,(e+t)*3)}return e.setAttribute(`color`,new x(a,3)),e}function K(e,t,n,r,{color:i,seg:a=4,warp:o=.012,chip:s=.35}={}){let c=new D(e,t,n,a,1,1),l=c.attributes.position,u=(r()-.5)*2*o,d=(r()-.5)*.02,f=Math.min(e,n)*.025,p=new Map;for(let i=0;i<l.count;i++){let a=l.getX(i),o=l.getY(i),c=l.getZ(i),m=a/e,h=`${Math.round(a*1e4)},${Math.round(o*1e4)},${Math.round(c*1e4)}`;if(!p.has(h)){let i=()=>(r()-.5)*2,o=i()*f,l=i()*t*.12,u=i()*f;Math.abs(m)>.49&&r()<s&&(u-=Math.sign(c)*n*.12*r(),o-=Math.sign(a)*e*.03*r()),p.set(h,[o,l,u])}let[g,_,v]=p.get(h);o+=_+u*(1-4*m*m)+d*m*Math.sign(c),l.setXYZ(i,a+g,o,c+v)}return G(c,i||Ce[Math.floor(r()*Ce.length)],{end:we})}function q(e,t,n,r,{side:i=Te,top:o=Ee,jit:s=.08}={}){let c=new a(e,e,t,n,1).toNonIndexed(),l=c.attributes.position,u=[];for(let e=0;e<n;e++)u.push(1+(r()-.5)*s);for(let e=0;e<l.count;e++){let t=l.getX(e),r=l.getZ(e),i=(Math.round(Math.atan2(r,t)/(2*Math.PI/n))%n+n)%n;Math.hypot(t,r)>1e-6&&l.setXYZ(e,t*u[i],l.getY(e),r*u[i])}c.computeVertexNormals();let d=c.attributes.normal,f=new Float32Array(l.count*3),p=new N(i),m=new N(o);for(let e=0;e<l.count;e+=3){let t=Math.abs(d.getY(e))>.7?m:p;for(let n=0;n<3;n++)t.toArray(f,(e+n)*3)}return c.setAttribute(`color`,new x(f,3)),c}function ke(e,t,n,r,o=5){let s=new i().subVectors(t,e),l=s.length(),u=G(new a(n,n,l,o,1),r),d=new le().setFromUnitVectors(new i(0,1,0),s.clone().normalize());return u.applyMatrix4(new c().compose(e.clone().addScaledVector(s,.5),d,new i(1,1,1))),u}var J=(e,n,r,a,o=0,s=0,l=0)=>e.applyMatrix4(new c().compose(new i(n,r,a),new le().setFromEuler(new t(s,o,l)),new i(1,1,1)));function Ae(e,t,n,r,i){return e.applyMatrix4(new c().makeBasis(n,r,i).setPosition(t))}var Y=(e,t,n)=>new i(e,t,n),X=(e,t,n)=>J(G(new D(.018,.018,.012),Oe),e,t,n);function Z(e,t,n,r){return[Ae(K(t,.035,e,n,{color:r||void 0,seg:2,warp:.004}),Y(0,-t/2+.02,.018),Y(0,1,0),Y(0,0,1),Y(1,0,0)),X(-e*.33,-t+.07,.04),X(e*.33,-t+.07,.04),X(-e*.33,-.05,.04),X(e*.33,-.05,.04)]}function je(e,t,n,r){let i=Y(e,-.045-n,.045),a=Y(e,-.045,.035+t).clone().sub(i),o=a.length(),s=a.clone().normalize(),c=Y(1,0,0),l=c.clone().cross(s).normalize();return Ae(K(o,.03,.045,r,{seg:2,warp:.003,chip:0}),i.clone().addScaledVector(a,.5),s,l,c)}var Me={wide(e,t){let n=[...Z(.56,.3,e,t)];for(let t of[.12,.285])n.push(J(K(.58,.045,.16,e),(e()-.5)*.02,-.0225,t));return n.push(je(-.19,.24,.22,e),je(.19,.24,.22,e)),n},small(e,t){let n=[...Z(.36,.26,e,t)];for(let t of[.1,.225])n.push(J(K(.38,.04,.12,e),(e()-.5)*.015,-.02,t));return n.push(je(0,.18,.18,e)),n},peg(e,t){let n=[...Z(.18,.2,e,t)],r=q(.07,.32,9,e,{side:`#7A654D`,top:Ee});return n.push(Ae(r,Y(0,-.07,.195),Y(1,0,0),Y(0,0,1),Y(0,-1,0))),n},log(e,t){let n=[...Z(.16,.24,e,t)];return n.push(J(q(.14,.07,9,e),0,-.035,.185)),n.push(je(0,.14,.17,e)),n}};function Ne(e,t,n,r){let i=new D(e,.05,t,3,1,3),a=i.attributes.position;for(let n=0;n<a.count;n++)if(a.getY(n)>0){let r=a.getX(n)/e,i=a.getZ(n)/t;a.setY(n,a.getY(n)+.02*(1-4*r*r)*(1-4*i*i))}return G(i,r)}function Pe(e,t,n){let r=new i().subVectors(t,e),a=r.length(),o=Math.max(4,Math.round(a/.12)),s=new i(-r.z,0,r.x).normalize(),c=.07*a+.04,l=t=>e.clone().addScaledVector(r,t).add(new i(0,-c*4*t*(1-t),0)),u=[],d=Math.atan2(-r.z,r.x);for(let e=0;e<o;e++){let t=(e+.5)/o,r=l(t),i=l(Math.min(1,t+.01)),s=K(.07,.022,.28,n,{seg:1,chip:.1});J(s,0,0,0,0,0,Math.atan2(i.y-r.y,.01*a)),u.push(J(s,r.x,r.y-.011,r.z,d))}let f=.15;for(let e of[-1,1])for(let t of[0]){let n=null;for(let r=0;r<=10;r++){let a=r/10,o=l(a).addScaledVector(s,e*f).add(new i(0,t-.02+(t?.12*a*(1-a):0),0));n&&u.push(ke(n,o,.009,De[1],4)),n=o}if(t)for(let t=1;t<6;t++){let n=t/6,r=l(n).addScaledVector(s,e*f);u.push(ke(r.clone().add(new i(0,-.02,0)),r.clone().add(new i(0,.18000000000000002+.12*n*(1-n),0)),.006,De[0],3))}}return u}var Fe={1(e,t){let n=[];for(let r of[-.09,.09])n.push(J(K(.56,.045,.16,e,{color:t||void 0}),0,.03,r));return n},2(e,t){let n=[J(K(.38,.04,.3,e,{color:t||void 0}),0,.2,0)];for(let t of[-1,1])n.push(J(K(.05,.18,.05,e,{seg:1,chip:0}),t*.14,.09,0));return n},3(e,t){return[J(q(.13,.42,9,e,{side:`#7A654D`,top:t||Ee}),0,.21,0)]}};function Ie(e){let t=[];for(let n=0;n<5;n++)t.push(J(K(1.2,.04,.14,e,{seg:4}),(e()-.5)*.04,.1,-.3+n*.15));for(let n of[-.5,.5])for(let r of[-.3,.3])t.push(J(K(.06,.1,.06,e,{seg:1,chip:0}),n,.04,r));return t.push(J(Ne(.3,.3,e,`#6F7F94`),.3,.15,.05)),t}function Le(e,t,n){let r=[],a=new i().subVectors(t,e),o=new i(-a.z,0,a.x).normalize(),s=e.clone();for(let t=1;t<=12;t++){let c=t/12,l=e.clone().addScaledVector(a,c).addScaledVector(o,Math.sin(c*Math.PI*3)*.06).add(new i(0,-.15*Math.sin(c*Math.PI),0));r.push(ke(s,l,.022,`#4F7D35`,5)),t%2&&r.push(J(G(new fe(.06,5,3).scale(1.4,.35,.9),`#6A9B45`),l.x,l.y,l.z,n()*6)),s=l}return r}function Re(e,t,n,{seed:r=11,glassMat:a=null,paths:o=0}={}){let l=W(r),u=new M,f=new s,p={};f.name=`Board`;let m=(t,n,r,a)=>{let o=ue(t.map(e=>e.index?e.toNonIndexed():e),!1);o.applyMatrix4(new c().compose(n,new le().setFromAxisAngle(new i(0,1,0),r),new i(1,1,1)));let s=new d(o,e);return s.castShadow=s.receiveShadow=!0,s.userData.noLine=!0,s.name=a,f.add(s),s},h=(e,n)=>{u.set(H(e,n,60),new i(0,-1,0)),u.far=80;let r=u.intersectObjects(t,!0)[0];return r?r.point.y:null},g=(e,n,r)=>{let a=null;for(let o=0;o<8;o++){let s=Math.PI/2+o*Math.PI/4,c=H(Math.cos(s),Math.sin(s),0).normalize();u.set(H(e,n,r-.15).addScaledVector(c,-1.2),c),u.far=2.6;let l=u.intersectObjects(t,!0)[0];if(!l)continue;let d=l.face.normal.clone().transformDirection(l.object.matrixWorld);if(d.y=0,d.lengthSq()<.05)continue;d.normalize(),d.dot(c)>0&&d.negate();let f=l.distance-1.2;(!a||Math.abs(f)<Math.abs(a.dd))&&(a={p:new i(l.point.x,r,l.point.z),n:d,dd:f})}return a},_={crown:U.crown,box:U.box,hive:U.gear,lever:U.gear,bell:U.gear};for(let e of n.nodes){let[t,n,r]=e.pos,a=_[e.special]||null;if(e.kind===`step`){let o=e.at===`wall`?g(t,n,r):null;if(o){let t=Math.atan2(o.n.x,o.n.z),n=o.p.clone().addScaledVector(o.n,-.01);m(Me[{1:`wide`,2:`small`,3:`peg`}[e.cost]||`small`](l,a),n,t,`칸 ${e.id} · 체력 ${e.cost}`),p[e.id]=n.clone().addScaledVector(o.n,e.cost===1?.21:.17)}else{let o=H(t,n,(h(t,n)??r)-.01);m(Fe[e.cost]?Fe[e.cost](l,a):Fe[2](l,a),o,l()*.6-.3,`칸 ${e.id} · 체력 ${e.cost} · 건너기`),p[e.id]=o.clone().add(new i(0,{1:.06,2:.22,3:.43}[e.cost]||.2,0))}}else if(e.kind===`shelf`){let a=h(t,n),o=a!==null&&a>r-.4?null:g(t,n,r),s=o?o.p.clone().addScaledVector(o.n,.45).add(new i(0,-.12,0)):H(t,n,(a??r)-.02),c=o?Math.atan2(o.n.x,o.n.z):0;m(Ie(l),s,c,`쉼터 선반 ${e.id}`),p[e.id]=s.clone().add(new i(0,.13,0))}else if(e.kind===`front`||e.kind===`top`){let i=h(t,n)??r;e.kind===`top`&&m([J(q(.45,.5,12,l,{side:`#8E8A80`,top:`#C9A23E`}),0,.25,0)],H(t,n,i),0,`제단`),p[e.id]=H(t,n,i+(e.kind===`top`?.52:.02))}else if(e.kind===`start`){let i=h(t,n)??r;p[e.id]=H(t,n,i+.1)}}for(let[e,t]of n.vines)p[e]&&p[t]&&m(Le(p[e],p[t],l),new i,0,`덩굴`);if(o){let e=Object.fromEntries(n.nodes.map(e=>[e.id,e.side])),t={L:[],R:[]};for(let[r,a]of n.links||[]){if(!p[r]||!p[a])continue;let n=e[a]||e[r]||`L`,s=p[r].clone().add(new i(0,.08,0)),c=p[a].clone().add(new i(0,.08,0));t[n].push(ke(s,c,o,n===`L`?`#F76707`:`#1C7ED6`,4))}for(let e of[`L`,`R`])t[e].length&&(m(t[e],new i,0,`길 표시 ${e}`).castShadow=!1)}for(let e of n.bridges){let[t,n]=e.ins.map(e=>p[e]);t&&n&&m(Pe(t.clone(),n.clone(),l),new i,0,`돌다리(임시: 출렁다리 모양)`)}return f.userData.stands=p,f}var ze=(e,t,n)=>new i(e,n,-t),Q=(e,t,n)=>new i(e,t,n),Be=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),Ve=e=>(e=Be(e),e*e*(3-2*e)),$=(e,t,n)=>e+(t-e)*n,He=.55,Ue=ze(0,Math.sin(Math.PI/3),-Math.cos(Math.PI/3)).normalize(),We=null,Ge=e=>We||=Ke(e).catch(e=>{throw We=null,e});async function Ke(e){let t=`./island/`,n=await(await fetch(t+`island-slice.json`)).json(),r=z(n,{smooth:!0}),i=r.uniforms,a=new v,o=[`rock`,`grass`,`dirt`,`sand`],c=async n=>{let r=await a.loadAsync(t+`tex/`+n);return r.wrapS=r.wrapT=E,r.anisotropy=Math.min(8,e.capabilities.getMaxAnisotropy()),r},[l,u,f,p]=await Promise.all([Promise.all(o.map(e=>c(e+`_c.jpg`))),Promise.all(o.map(e=>c(e+`_n.jpg`))),w(window.ISLAND_GLB_ORIG||t+`island-slice-orig.glb`),a.loadAsync(t+n.shore.file)]);r.setTerrainTex({c:l,n:u},[2,2,2,2]),i.uIslMode.value=0,i.uIslCrev.value.x=1,i.uIslStoneCrev.value=.5,i.uRimOn.value=0,i.uRimDetail.value=0,i.uTxMix.value=1,i.uTxLine.value=1,i.uTxPaint.value=1,i.uTxStrataOn.value=1,r.setRockTone(`video`),r.setGrassTone(`video`);let m=new s,h=he(f.scene.getObjectByName(`Island`).geometry,n.P.STEEP,[0,80],{edge:!0,reliefR:.9,reliefSmooth:10,lines:{view:Ue.toArray()}}),g=r.texMaterial(),_=new s;for(let e of[h.rock,h.ground]){let t=new d(e,g);t.castShadow=t.receiveShadow=!0,_.add(t)}r.setLineTex(h.linePack),m.add(_);for(let[e,t]of[[`Waterfall`,null],[`FaceHoles`,`#3A2C3C`],[`Stone`,`#A8949C`]]){let n=f.scene.getObjectByName(e);if(!n)continue;let i=n.geometry.index?n.geometry.toNonIndexed():n.geometry;i.computeVertexNormals();let a=new d(i,t?r.plainMaterial(t):r.fallMaterial());n.updateWorldMatrix(!0,!1),a.applyMatrix4(n.matrixWorld),a.castShadow=a.receiveShadow=!!t,m.add(a)}let y=new d(new S(700,700).rotateX(-Math.PI/2),r.seaMaterial(`#8FD1E6`,p,n.shore));y.position.y=n.shore.seaZ,y.receiveShadow=!0,m.add(y),m.updateMatrixWorld(!0);let b=Se(r,V(e,r,_),_.children[1]);return b&&m.add(b),{look:r,meta:n,group:m,terrain:_,high:qe(_)}}function qe(e){let t=.25,n=new Float32Array(74368).fill(-3),r=Q(),i=Q(),a=Q();for(let o of e.children){let e=o.geometry.attributes.position,s=o.geometry.index,c=s?s.count:e.count;for(let o=0;o<c;o+=3){let c=(t,n)=>t.fromBufferAttribute(e,s?s.getX(o+n):o+n);c(r,0),c(i,1),c(a,2);let l=(i.z-a.z)*(r.x-a.x)+(a.x-i.x)*(r.z-a.z);if(!(Math.abs(l)<1e-10))for(let e=Math.max(0,Math.ceil((Math.min(r.z,i.z,a.z)- -27)/t));e<=Math.min(223,(Math.max(r.z,i.z,a.z)- -27)/t);e++)for(let o=Math.max(0,Math.ceil((Math.min(r.x,i.x,a.x)- -41)/t));o<=Math.min(331,(Math.max(r.x,i.x,a.x)- -41)/t);o++){let s=-41+o*t,c=-27+e*t,u=((i.z-a.z)*(s-a.x)+(a.x-i.x)*(c-a.z))/l,d=((a.z-r.z)*(s-a.x)+(r.x-a.x)*(c-a.z))/l;if(u>=-1e-6&&d>=-1e-6&&u+d<=1+1e-6){let t=u*r.y+d*i.y+(1-u-d)*a.y;t>n[e*332+o]&&(n[e*332+o]=t)}}}}return(e,r)=>{let i=Math.round((e- -41)/t),a=Math.round((r- -27)/t);return i<0||a<0||i>=332||a>=224?-3:n[a*332+i]}}var Je=.74,Ye=(()=>{let e=new O;e.moveTo(-40,-6);for(let[t,n]of[[-47,40],[-22,21],[0,53],[22,21],[47,40],[40,-6]])e.lineTo(t,n);return e.quadraticCurveTo(0,-16,-40,-6),e})(),Xe=new te(Ye,{depth:16,bevelEnabled:!0,bevelSize:4,bevelThickness:4,bevelSegments:2,curveSegments:6}).translate(0,0,-8).scale(.0036,.0036,.0036);async function Ze(e,t,n,r,i){let o=await Ge(e),{look:l,meta:f}=o,p=new ie,h=new ee(30,16/9,.3,600),g=oe();for(let[e,t]of[[`uSkyTL`,`#b4d8ea`],[`uSkyTR`,`#c3dfec`],[`uSkyHL`,`#f3efe0`],[`uSkyHR`,`#fbf0dc`],[`uSunGlow`,`#1c160c`]])g[e].value.set(t);g.uOrtho.value=0,g.uHorizon.value=.5;let v=ze(...f.toSun).normalize(),x=new m(16777215,1);x.castShadow=!0,x.shadow.mapSize.setScalar(navigator.maxTouchPoints>0?2048:4096),x.shadow.radius=2.5,x.shadow.bias=-3e-4,x.shadow.normalBias=.03,p.add(x,x.target,ce(g),o.group,new u(`#ffffff`,`#e9cfa0`,2.2));let S=await(await fetch(`./board/board-${n.length}-${n.layout}.json`)).json(),w=Re(l.plainMaterial(`#ffffff`,{vertexColors:!0}),[o.terrain],S);p.add(w);let T=w.userData.stands,E=n.nodes;for(let e of S.bridges){let[t,n]=e.ins.map(e=>T[e]);T[e.node]=t.clone().add(n).multiplyScalar(.5).add(Q(0,-.07*t.distanceTo(n)-.02,0))}let O=e=>T[e].clone();{let e=[];for(let[t,n]of S.links){let r=T[t],i=T[n],a=Math.max(2,Math.round(r.distanceTo(i)/.3));for(let t=1;t<a;t++){let n=t/a;n*r.distanceTo(i)<.4||(1-n)*r.distanceTo(i)<.25||e.push(r.clone().lerp(i,n).add(Q(0,.06,.12+.25*Math.sin(Math.PI*n))))}}let t=new _(new fe(.045,8,6),new ae({color:`#fff4da`}),e.length),n=new c;e.forEach((e,r)=>t.setMatrixAt(r,n.makeTranslation(e.x,e.y,e.z))),t.frustumCulled=!1,p.add(t)}let A={},te=new b({color:`#ffcf33`,emissive:`#8a5200`,emissiveIntensity:.5,roughness:.45}),j=e=>{if(A[e])return;let t=new d(Xe,te);t.position.copy(T[e]).add(Q(0,.3,0)),t.castShadow=!0,p.add(t),A[e]=t},re=e=>{A[e]&&p.remove(A[e]),delete A[e]},se=e=>new y({color:e}),ue=new D(.24,.2,.24),M=se(`#c08a4e`);for(let e of E)if(e.special===`box`&&T[e.id]){let t=new d(ue,M);t.position.copy(T[e.id]).add(Q(.3,.1,0)),t.castShadow=!0,p.add(t)}let de={hive:[new fe(.13,12,8),`#e8b23a`],lever:[new a(.03,.03,.36,8).rotateZ(-.5),`#c4473a`],bell:[new a(.05,.14,.2,14),`#ffcf33`]};for(let e of E)if(de[e.special]&&T[e.id]){let[t,n]=de[e.special],r=new d(t,se(n));r.position.copy(T[e.id]).add(Q(.3,.14,0)),r.castShadow=!0,p.add(r)}let N=new d(new ne(.24),se(`#8d8378`));N.castShadow=!0,N.visible=!1,p.add(N);let pe={},F=new C(.05,.22,4,10).rotateZ(Math.PI/2),I=se(`#4f8a3a`),L=new d(new fe(.13,14,10),se(`#d9534f`));L.visible=!1,p.add(L);function me(e){for(let t in pe)e.has(+t)||(p.remove(pe[t]),delete pe[t]);for(let t of e)if(!pe[t]){let e=pe[t]=new d(F,I);e.position.copy(T[t]).add(Q(0,.06,.14)),e.castShadow=!0,p.add(e)}}let R=new Set,z=i(),B=(e,t)=>new Promise(n=>R.add({t0:z,d:e,fn:t,ok:n})),he=e=>B(e,()=>{}),ge=(()=>{let e=r[0].doll.object;return r[0].doll.poseMix([[`Idle_Loop`,0,1]]),e.position.set(0,0,0),e.scale.setScalar(1),e.rotation.set(0,0,0),e.updateMatrixWorld(!0),He/new k().setFromObject(e,!0).getSize(Q()).y})(),_e=new fe(1,10,8),ve=new y({color:`#fff3dc`,emissive:`#b9a68a`,emissiveIntensity:.4}),V=r.map(({doll:e,slot:n,color:r},i)=>{let a=document.createElement(`div`);a.className=`bpin`,a.style.background=r,a.innerHTML=P(`${n+1}P`),t.querySelector(`#bpins`).append(a);let o=new s;return o.add(e.object),e.object.position.set(0,0,0),e.object.rotation.set(0,0,0),e.object.scale.setScalar(1),p.add(o),{i,slot:n,doll:e,root:o,pin:a,pos:Q(),node:null,yaw:0,tilt:0,q:0,qT:-9,amp:0,mix:null,arms:0,dizzy:0}}),ye=(e,t)=>{let n=V.filter(n=>n===e||n.node===t),r=n.indexOf(e),i={shelf:.3,start:.42,front:.42,top:0}[E[t].kind]??.24;return O(t).add(Q((r-(n.length-1)/2)*i,0,0))},be=()=>{for(let e of V)if(e.node!=null&&!e.busy){let t=ye(e,e.node);if(t.distanceTo(e.pos)>.01){let n=e.pos.clone();B(.25,r=>{e.busy||e.pos.lerpVectors(n,t,Ve(r))})}}},xe=(e,t)=>{let n=V[e];n.node=t,V.forEach(e=>{e.node===t&&e.pos.copy(ye(e,t))})};function Se(e,t=7,n=.34){for(let r=0;r<t;r++){let i=new d(_e,ve),a=r/t*6.283;p.add(i),B(.45,t=>{let r=1-(1-t)**3;i.position.set(e.x+Math.cos(a)*n*r,e.y+.05+.1*t,e.z+Math.sin(a)*n*.7*r+.04),i.scale.setScalar(.075*(1-t)+.001)}).then(()=>p.remove(i))}}let H=(e,t=.32)=>{e.qT=z,e.amp=t};async function Ce(e,t,{high:n=.35}={}){let r=V[e],i=r.pos.clone();r.busy=!0,r.node=t;let a=ye(r,t),o=a.y-i.y,s=i.distanceTo(a),c=Math.max(i.y,a.y)+n,l=Math.sqrt(c-i.y),u=l/(l+Math.sqrt(c-a.y)),d=Be((a.x-i.x)*1.2,-.9,.9);await B(.13,e=>{r.q=.28*e,r.mix=[[`Jump_Start`,.3+e*.2,e],[`Idle_Loop`,z,1-e]],r.yaw=d*e}),await B(.34+.11*s+Math.max(0,o)*.05,e=>{let t=e<u?c-(c-i.y)*(1-e/u)**2:c-(c-a.y)*((e-u)/(1-u))**2;r.pos.set($(i.x,a.x,Ve(e)*.4+e*.6),t,$(i.z,a.z,e)+.3*Math.sin(Math.PI*e)*Be(s)),r.q=-.16*Math.sin(Math.PI*e),r.mix=[[`Jump_Loop`,e*.5,1]],r.yaw=d*(1-e*.6),r.arms=.7*Math.sin(Math.PI*e)}),r.q=r.arms=0,H(r),Se(r.pos),be(),await B(.17,e=>{r.mix=[[`Jump_Land`,.05+e*.24,1-e],[`Idle_Loop`,z,e]],r.yaw=d*.4*(1-e)}),r.mix=null,r.yaw=0,r.busy=!1}async function we(e,t,n,{hang:r=1.1}={}){let i=V[e],a=i.pos.clone(),o=O(t).add(Q(0,-.5225,.16));i.busy=!0,r?(await B(.12,e=>{i.q=.25*e}),await B(.45,e=>{i.pos.lerpVectors(a,o,e),i.pos.y+=.25*Math.sin(Math.PI*e),i.mix=[[`Jump_Loop`,e*.5,1]],i.arms=Ve(e*1.4),i.q=-.1}),await B(r,(e,t)=>{i.arms=1,i.tilt=.28*Math.exp(-1.8*t)*Math.sin(t*8)+.05*Math.sin(t*14)*e,i.pos.copy(o).y-=.08*Ve((e-.75)*4),i.mix=[[`Swim_Idle_Loop`,t*1.4,1]]})):r===0&&await B(.5,e=>{i.pos.copy(a).y+=e<.4?0:.5*Math.sin((e-.4)/.6*Math.PI/2),i.mix=e<.4?[[`Idle_Loop`,.4,1]]:[[`Jump_Loop`,e*.5,1]],i.arms=e<.4?0:1}),i.node=n;let s=i.pos.clone(),c=ye(i,n);await B(.4+.09*s.distanceTo(c),e=>{i.pos.set($(s.x,c.x,e),$(s.y,c.y,e*e),$(s.z,c.z,e)+.5*Math.sin(Math.PI*e)),i.mix=[[`Hit_Knockback`,$(.05,.3,e),1]],i.arms=1-e,i.tilt=-.7*Math.sin(Math.PI*e)}),i.arms=i.tilt=0,H(i,.5),Se(i.pos,10,.5),Ae=z,be(),await B(1,e=>{i.dizzy=1,i.mix=[[`Hit_Knockback`,$(.3,.82,Ve(e*2.5)),1]]}),await B(1.2,(e,t)=>{i.dizzy=1-e,i.mix=[[`Hit_Knockback`,.82,Be(1-t/.2)],[`LayToIdle`,t*1.25,Be(t/.2)]]}),i.dizzy=0,i.mix=null,i.q=0,i.busy=!1}async function Te(e,t){let n=V[e].pos.clone().add(Q(0,.4,0)),r=V[t];L.visible=!0,await B(.5+n.distanceTo(r.pos)*.05,e=>{L.position.lerpVectors(n,G.copy(r.pos).add(K.set(0,.3,0)),e),L.position.y+=Math.sin(Math.PI*e)*1.2,L.rotation.x=e*12}),L.visible=!1,H(r,.4),Se(r.pos)}async function Ee(e,t,n){let r=V[e],i=r.pos.clone(),a=null;N.visible=!0,r.busy=!0;let o=e=>{if(a==null)return;let t=Be((e-a)/.22);r.pos.copy(i).add(G.set(.42*Ve(t),.22*Math.sin(Math.PI*t),0))};if(await B(t,(e,t)=>{a==null&&n()&&(a=t),o(t),N.position.copy(i).add(K.set(0,.4+6*(1-e*e),.05)),N.rotation.set(e*5,e*3,0)}),a==null&&n()&&(a=t),Ae=z,Se(i,9,.5),await B(.7,(e,n)=>{o(t+n),N.position.copy(i).add(K.set(-.7*e,.4+1.2*e-7*e*e,.05+1.6*e)),N.rotation.x+=.1,a==null&&n>.05&&(N.visible=e<1)}),N.visible=!1,a!=null){let e=r.pos.clone();await B(.25,t=>{r.pos.lerpVectors(e,i,Ve(t))})}return r.busy=!1,be(),a!=null}function De(e,t,n){let r=[V[e],V[t]],i=O(n),a=!0;return r.forEach(e=>{e.busy=!0}),(async()=>{for(;a;)await B(.16,e=>{a&&r.forEach((t,n)=>{let r=n?1:-1;t.pos.copy(i).add(G.set(r*(.2-.05*Math.sin(e*6.28+n*3)),0,0)),t.yaw=-r*1.3,t.mix=[[n?`Punch_Cross`:`Punch_Jab`,z*1.6,1]]})}).then(()=>{a&&Se(i.clone().add(Q((Math.random()-.5)*.4,.15+Math.random()*.25,.15)),4,.42)})})(),()=>{a=!1,r.forEach(e=>{e.busy=!1,e.mix=null,e.yaw=0})}}let Oe=(e,t=!0)=>{V[e].dance=t},U=Array.from({length:3},()=>{let e=new d(Xe,te);return e.scale.setScalar(.28),e.visible=!1,p.add(e),e}),W=Q(),G=Q(),K=Q(),q=new le,ke=new le;function J(e,t){let n=e.doll.B;e.root.updateMatrixWorld(!0);for(let r of[`l`,`r`]){let i=n[`upperarm_${r}`],a=n[`lowerarm_${r}`];i&&a&&(G.setFromMatrixPosition(i.matrixWorld),K.setFromMatrixPosition(a.matrixWorld).sub(G).normalize(),W.set(r===`l`?.25:-.25,1,.1).normalize().applyQuaternion(e.root.quaternion),q.setFromUnitVectors(K,W),ke.identity().slerp(q,t),i.parent.getWorldQuaternion(q),i.quaternion.premultiply(q.clone().invert().multiply(ke).multiply(q)),i.updateMatrixWorld(!0))}}let Ae=-9;function Y(e){let n=z-e.qT,r=e.q+(n<1.2?e.amp*Math.exp(-7*n)*Math.cos(n*21):0);e.doll.poseMix(e.mix||[[e.dance?`Dance_Loop`:`Idle_Loop`,z+e.i*.7,1]]),e.doll.swish(z,1),e.root.position.copy(e.pos),e.root.rotation.set(0,e.yaw,e.tilt),e.root.scale.set(ge*(1+r*.5),ge*(1-r),ge*(1+r*.5)),e.arms>0&&J(e,e.arms),G.copy(e.pos).add(K.set(0,He*(1-r)+.1,0)).project(h),e.pin.style.transform=`translate(${((G.x*.5+.5)*t.clientWidth).toFixed(1)}px, ${((.5-G.y*.5)*t.clientHeight).toFixed(1)}px) translate(-50%, -100%)`,e.pin.classList.toggle(`on`,G.z<1)}let X={p:Q(0,9,0),d:46,yaw:0,pit:.2},Z={p:Q(0,9,0),d:46,yaw:0,pit:.2},je=3.2,Me=(e,t)=>Q(Math.sin(e)*Math.cos(t),Math.sin(t),Math.cos(e)*Math.cos(t)),Ne=(e,t,n)=>{for(let r=.5;r<n;r+=.22)if(o.high(e.x+t.x*r,e.z+t.z*r)>e.y+.25+t.y*r)return!1;return!0};function Pe(e,{min:t=6,pad:n=1.35,side:r=0,cut:i=!1}={}){let a=new k().setFromPoints(e).getCenter(Q()),s=Math.tan(h.fov*Math.PI/360),c=null;for(let r of[0,.3,-.3,.6,-.6,.9,-.9])for(let i of[.2,.36,.08,.55,.75]){let l=Me(r,i),u=Q(Math.cos(r),0,-Math.sin(r)),d=Q().crossVectors(l,u),f=0,p=0,m=0;for(let t of e)G.copy(t).sub(a),f=Math.max(f,Math.abs(G.dot(u))),p=Math.max(p,Math.abs(G.dot(d))),m=Math.max(m,G.dot(l));let g=Math.max(t,m+n*Math.max((p+.45)/s,(f+.5)/s/h.aspect/Je)),_=e.filter(e=>!Ne(e,K.copy(a).addScaledVector(l,g).sub(e).normalize().clone(),g)).length,v=_*3+Math.abs(r)*.9+Math.abs(i-.2)*.9+Math.abs(r-Z.yaw)*.25+(o.high(a.x+l.x*g,a.z+l.z*g)>a.y+l.y*g-.5?9:0);(!c||v<c.cost)&&(c={cost:v,yaw:r,pit:i,d:g,hid:_})}return Z.p.copy(a),Z.d=c.d,Z.yaw=c.yaw,Z.pit=c.pit,Z.side=r,je=3.2,i&&Ie(),c}function Fe(e){Z.p.set(-.5,10.4,-9),Z.d=50,Z.yaw=0,Z.pit=.2,je=2.2,e&&Ie()}let Ie=()=>{X.p.copy(Z.p),X.d=Z.d,X.yaw=Z.yaw,X.pit=Z.pit},Le=null;function Ue(e,t=6.2){Le=e==null?null:{c:V[e],d:t}}let We=[];function Ke(e){let n=t.querySelector(`#bmarks`);n.innerHTML=``,We=e.map(e=>{let t=document.createElement(`div`);return t.className=`bmark`+(e.on?` on`:``)+(e.big?` big`:``)+(e.end?` end`:``),t.dataset.id=e.id,t.innerHTML=`<i>${e.text===`?`?`?`:P(String(e.text))}</i>${e.end?`<em>${String(e.end).replace(/[0-9]+/g,e=>P(e))}</em>`:``}`,n.append(t),{e:t,p:O(e.id).add(Q(0,e.big?.62:e.text===`?`?.5:.02,.2))}})}let qe=Q().crossVectors(Q(0,1,0),v).normalize(),Ye=Q().crossVectors(v,qe).normalize();function Ze(e,t){let n=x.shadow.camera;Math.abs(n.right-t)>.01&&(n.left=n.bottom=-t,n.right=n.top=t,n.near=1,n.far=150,n.updateProjectionMatrix());let r=2*t/x.shadow.mapSize.x;x.target.position.set(0,0,0).addScaledVector(qe,Math.round(e.dot(qe)/r)*r).addScaledVector(Ye,Math.round(e.dot(Ye)/r)*r).addScaledVector(v,e.dot(v)),x.position.copy(x.target.position).addScaledVector(v,75)}let Qe=i();function $e(){let n=i(),r=Math.min(.1,n-Qe);Qe=n,z=n;for(let e of[...R]){let t=z-e.t0,n=e.d>0?Be(t/e.d):1;e.fn(n,t),n>=1&&(R.delete(e),e.ok())}if(Le){Z.p.copy(Le.c.pos).add(G.set(0,.7,0)),Z.d=Le.d,je=5;let e=Me(Z.yaw,Z.pit);if(!Ne(Le.c.pos,e,Z.d)){for(let[e,t]of[[0,.36],[.5,.3],[-.5,.3],[0,.7],[.9,.5],[-.9,.5],[0,1]])if(Ne(Le.c.pos,Me(e,t),Z.d)){Z.yaw=e,Z.pit=t;break}}}let a=1-Math.exp(-je*r);X.p.lerp(Z.p,a),X.d=Math.exp($(Math.log(X.d),Math.log(Z.d),a)),X.yaw=$(X.yaw,Z.yaw,a),X.pit=$(X.pit,Z.pit,a),h.position.copy(X.p).addScaledVector(Me(X.yaw,X.pit),X.d),h.lookAt(X.p);let o=z-Ae;if(o<.5){let e=.05*(1-o*2)**2;h.position.x+=e*Math.sin(o*60),h.position.y+=e*Math.sin(o*47)}h.updateMatrixWorld(),g.uT.value=z,l.sea.uIslTime.value=z,G.set(h.position.x-Math.sin(X.yaw)*390,h.position.y,h.position.z-Math.cos(X.yaw)*390).project(h),g.uHorizon.value=G.y*.5+.5,Ze(X.p,Be(X.d*.62,7,34));let s=0;for(let e of V)if(Y(e),e.dizzy>0)for(let t=0;t<3&&s<3;t++){let n=U[s++],r=z*5+t*2.09;n.visible=!0,n.position.copy(e.pos).add(G.set(Math.cos(r)*.22,He*.75,Math.sin(r)*.22+.1)),n.rotation.y=r}for(;s<3;s++)U[s].visible=!1;for(let e in A)A[e].rotation.y=z*1.6,A[e].position.y=T[e].y+.3+.04*Math.sin(z*2.2+ +e);for(let e of We)G.copy(e.p).project(h),e.e.style.transform=`translate(${((G.x*.5+.5)*t.clientWidth).toFixed(1)}px, ${((.5-G.y*.5)*t.clientHeight).toFixed(1)}px) translate(-50%, -50%)`;e.render(p,h)}function et(e,t,n){h.aspect=e/t,h.setViewOffset(e,t,-.075*e,0,e,t),g.uRes.value.set(e*n,t*n)}function tt(){p.remove(o.group),w.traverse(e=>e.geometry?.dispose()),x.shadow.map?.dispose(),V.forEach(e=>{e.pin.remove(),e.root.remove(e.doll.object)}),Ke([])}return{scene:p,cam:h,C:V,stand:O,run:B,wait:he,hop:Ce,fall:we,place:xe,cheer:Oe,frame:Pe,overview:Fe,follow:Ue,showMarks:Ke,mark:e=>t.querySelector(`#bmarks [data-id="${e}"]`),addCrown:j,takeCrown:re,setTraps:me,throwYarn:Te,rock:Ee,brawl:De,draw:$e,resize:et,dispose:tt,now:X,goal:Z,seen:e=>{let t=O(e);return Ne(t,Me(0,.2),12)},puff:Se}}export{Ze as n,Ge as r,He as t};