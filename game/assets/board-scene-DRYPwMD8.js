import{A as e,Ct as t,Dt as n,Et as r,Ft as i,Gn as a,H as o,I as s,It as c,J as l,L as u,P as d,Pn as f,Rt as p,S as m,T as h,Un as g,Ut as _,W as v,Wn as y,Xn as b,Zt as x,_r as S,br as C,bt as w,c as T,ct as E,f as ee,g as D,gr as O,h as k,hr as A,j as te,jn as j,k as ne,kt as M,l as N,o as re,s as P,tr as F,tt as ie,vt as ae,yt as I}from"./three.core-C6JXUb1u.js";import{i as oe,r as se,t as L}from"./load-glb-Ctu1xF0B.js";import{r as ce,s as le}from"./camp-scene-D7XN-V3V.js";import{t as R}from"./en-glyph-DeKUliMk.js";var z={view:[0,-.5,-.8660254],band:1,reach:.6,hold:[.4,2.5,.05],win:[24,4],pad:[3,1],detour:[.6,1.5,4,.2],spike:40,simplify:.02,step:.05,sigma:.2,near:.2,maxSeg:32,wrap:40};function B(e,t,n,r={}){let i={...z,...r},a=n.length,o=e.length/3,s=t=>e[t*3],c=t=>e[t*3+1],l=t=>e[t*3+2],[u,d,f]=i.view;{let e=Math.hypot(u,d,f)||1;u/=e,d/=e,f/=e}let p=1-u*u,m=-u*d,h=-u*f;{let e=Math.hypot(p,m,h)||1;p/=e,m/=e,h/=e}let g=d*h-f*m,_=f*p-u*h,v=u*m-d*p,y=(e,t,n)=>e*p+t*m+n*h,b=(e,t,n)=>e*g+t*_+n*v,x=(e,t,n)=>e*u+t*d+n*f,S=new Float64Array(o*2);for(let e=0;e<o;e++)S[e*2]=y(s(e),c(e),l(e)),S[e*2+1]=b(s(e),c(e),l(e));let C=(e,t)=>Math.hypot(S[e*2]-S[t*2],S[e*2+1]-S[t*2+1]),w=(e,t,n)=>{let r=S[t*2],i=S[t*2+1],a=S[n*2]-r,o=S[n*2+1]-i,s=a*a+o*o,c=S[e*2]-r,l=S[e*2+1]-i,u=s>0?Math.max(0,Math.min(1,(c*a+l*o)/s)):0;return Math.hypot(c-u*a,l-u*o)},T=new Uint8Array(o);for(let e=0;e<a;e++)if(n[e])for(let n=0;n<3;n++)T[t[e*3+n]]=1;let E=new Map;for(let e=0;e<a;e++)for(let r=0;r<3;r++){let i=t[e*3+r],a=t[e*3+(r+1)%3];if(i===a)continue;if(i>a){let e=i;i=a,a=e}let s=i*o+a,c=E.get(s);c||(c=[i,a,-1,-1],E.set(s,c)),n[e]?c[2]<0&&(c[2]=e):c[3]<0&&(c[3]=e)}let ee=(n,r)=>(e[t[n*3]*3+r]+e[t[n*3+1]*3+r]+e[t[n*3+2]*3+r])/3,D=e=>{let n=t[e*3],r=t[e*3+1],i=t[e*3+2],a=s(r)-s(n),o=c(r)-c(n),p=l(r)-l(n),m=s(i)-s(n),h=c(i)-c(n),g=l(i)-l(n);return-((o*g-p*h)*u+(p*m-a*g)*d+(a*h-o*m)*f)>0},O=[],k=[],A=[],te=[];for(let[e,t,n,r]of E.values()){if(n<0||r<0)continue;let i=ee(n,0)-ee(r,0),a=ee(n,1)-ee(r,1),o=ee(n,2)-ee(r,2),s=Math.hypot(i,a,o)||1;O.push(e),k.push(t),A.push(i/s,a/s,o/s),te.push(D(n)&&D(r)?1:0)}let j=O.length,ne=new Map;for(let e=0;e<j;e++)for(let t of[O[e],k[e]]){let n=ne.get(t);n||ne.set(t,n=[]),n.push(e)}let M=new Uint8Array(j),N=[],re=(e,t)=>{let n=[e],r=[],i=e,a=t;for(;;){M[a]=1,r.push(a);let t=O[a]===i?k[a]:O[a];n.push(t);let o=ne.get(t);if(o.length!==2||t===e)break;let s=o[0]===a?o[1]:o[0];if(M[s])break;i=t,a=s}return{ids:n,eds:r,closed:n[0]===n[n.length-1]}};for(let[e,t]of ne)if(t.length!==2)for(let n of t)M[n]||N.push(re(e,n));for(let e=0;e<j;e++)M[e]||N.push(re(O[e],e));for(let e of N){let t=e.ids.length,n=new Float64Array(t*3);for(let r=0;r<t;r++){let i=0,a=0,o=0;for(let n of[r-1,r]){let r=n;if(e.closed&&(r=(n+t-1)%(t-1)),r<0||r>=e.eds.length)continue;let s=e.eds[r];i+=A[s*3],a+=A[s*3+1],o+=A[s*3+2]}let s=Math.hypot(i,a,o)||1;n[r*3]=i/s,n[r*3+1]=a/s,n[r*3+2]=o/s}e.S=n}let[P,F,ie,ae]=i.detour,I=Math.cos(i.spike*Math.PI/180),oe={edges:j,chains:N.length,closed:0,detours:0,angularPts:0,smoothPts:0},se=(e,t,n)=>{let r=S[e*2]-S[t*2],i=S[e*2+1]-S[t*2+1],a=S[n*2]-S[t*2],o=S[n*2+1]-S[t*2+1],s=Math.hypot(r,i)*Math.hypot(a,o);return s>1e-12?(r*a+i*o)/s:-1};for(let e of N){e.closed&&oe.closed++;let t=e.ids.map((e,t)=>t);for(let n=!0,r=0;n&&r<400;r++){n=!1;for(let r=0;r<t.length&&!n;r++)for(let a=Math.min(ie,t.length-r-2);a>=1;a--){let o=e.ids[t[r]],s=e.ids[t[r+a+1]],c=C(o,s);if(c>P)continue;let l=0;for(let n=r;n<=r+a;n++)l+=C(e.ids[t[n]],e.ids[t[n+1]]);if(!(l>F*Math.max(c,1e-4)||a===1&&se(o,e.ids[t[r+1]],s)>I))continue;let u=0;for(let n=t[r]+1;n<t[r+a+1];n++)u=Math.max(u,w(e.ids[n],o,s));if(!(u>ae)){i.log&&i.log.push([c,l,u,a]),t.splice(r+1,a),oe.detours++,n=!0;break}}}e.keep=t}let L=(e,t,n)=>{let r=0,i=0;for(let a=Math.max(0,t-1);a<Math.min(e.eds.length,n+1);a++)r++,i+=te[e.eds[a]];return+(r>0&&i===r)},ce=(e,t)=>Math.hypot(s(e)-s(t),c(e)-c(t),l(e)-l(t)),le=[],R=[];for(let e of N){let t=e.keep,n=e.ids.length,r=new Uint8Array(t.length);r[0]=r[t.length-1]=1;let a=[[0,t.length-1]];for(;a.length;){let[n,o]=a.pop(),s=-1,c=-1;for(let r=n+1;r<o;r++){let i=w(e.ids[t[r]],e.ids[t[n]],e.ids[t[o]]);i>s&&(s=i,c=r)}c>=0&&s>i.simplify&&(r[c]=1,a.push([n,c],[c,o]))}let o=t.filter((e,t)=>r[t]),u=new Float64Array(o.length*3),d=new Float64Array(o.length*3);o.forEach((t,n)=>{let r=e.ids[t];u[n*3]=s(r),u[n*3+1]=c(r),u[n*3+2]=l(r);for(let r=0;r<3;r++)d[n*3+r]=e.S[t*3+r]});let f=new Int32Array(n),p=new Uint8Array(Math.max(0,o.length-1));for(let t=0;t+1<o.length;t++){for(let e=o[t];e<=o[t+1];e++)f[e]=t;p[t]=L(e,o[t],o[t+1])}R.push(Oe({X:u,S:d,closed:e.closed,map:f,vis:p})),oe.angularPts+=o.length;let m=[],h=[],g=new Int32Array(n),_=[];for(let n=0;n+1<t.length;n++){let r=e.ids[t[n]],a=e.ids[t[n+1]],o=Math.max(1,Math.round(ce(r,a)/i.step)),u=m.length/3,d=L(e,t[n],t[n+1]);for(let e=0;e<o;e++)_.push(d);for(let e=t[n];e<=t[n+1];e++)g[e]=Math.min(u+o-1,u+Math.floor((e-t[n])/Math.max(1,t[n+1]-t[n])*o));for(let i=0;i<o;i++){let u=i/o;m.push(s(r)+(s(a)-s(r))*u,c(r)+(c(a)-c(r))*u,l(r)+(l(a)-l(r))*u);for(let r=0;r<3;r++)h.push(e.S[t[n]*3+r]*(1-u)+e.S[t[n+1]*3+r]*u)}}let v=t[t.length-1],y=e.ids[v];m.push(s(y),c(y),l(y));for(let t=0;t<3;t++)h.push(e.S[v*3+t]);let b=Float64Array.from(m),x=Float64Array.from(h),S=b.length/3,C=Math.round(2*(i.sigma/i.step)**2),T=new Float64Array(S*3);for(let t of[b,x])for(let n=0;n<C;n++){for(let n=0;n<S;n++){let r=n-1,i=n+1;if(e.closed)r<0&&(r=S-2),i>S-1&&(i=1);else if(r<0||i>S-1){for(let e=0;e<3;e++)T[n*3+e]=t[n*3+e];continue}for(let e=0;e<3;e++)T[n*3+e]=.5*t[n*3+e]+.25*(t[r*3+e]+t[i*3+e])}t.set(T)}if(e.closed&&S>1)for(let e=0;e<3;e++)b[(S-1)*3+e]=b[e],x[(S-1)*3+e]=x[e];le.push(Oe({X:b,S:x,closed:e.closed,map:g,vis:Uint8Array.from(_)})),oe.smoothPts+=S}let B=new Map;for(let[e,t]of E.values()){let n=ce(e,t);for(let[r,i]of[[e,t],[t,e]]){let e=B.get(r);e||B.set(r,e=[]),e.push(i,n)}}let V=new Int32Array(o).fill(-1),ue=new Int32Array(o),H=new Float64Array(o).fill(1/0),U=[],de=(e,t)=>{U.push([e,t]);let n=U.length-1;for(;n>0;){let e=n-1>>1;if(U[e][0]<=U[n][0])break;[U[e],U[n]]=[U[n],U[e]],n=e}},fe=()=>{let e=U[0],t=U.pop();if(U.length){U[0]=t;let e=0;for(;;){let t=e*2+1,n=t+1,r=e;if(t<U.length&&U[t][0]<U[r][0]&&(r=t),n<U.length&&U[n][0]<U[r][0]&&(r=n),r===e)break;[U[r],U[e]]=[U[e],U[r]],e=r}}return e};for(N.forEach((e,t)=>{for(let n=0;n<e.ids.length-+!!e.closed;n++){let r=e.ids[n];H[r]>0&&(H[r]=0,V[r]=t,ue[r]=n,de(0,r))}});U.length;){let[e,t]=fe();if(e>H[t])continue;let n=B.get(t);if(n)for(let r=0;r<n.length;r+=2){let a=n[r],o=e+n[r+1];o<H[a]&&o<=i.reach&&(H[a]=o,V[a]=V[t],ue[a]=ue[t],de(o,a))}}let W=i.band,pe=[0,0],me=new Uint8Array(o);for(let e=0;e<a;e++)if(!n[e])for(let n=0;n<3;n++)me[t[e*3+n]]=1;let G=new Float32Array(o);for(let e=0;e<o;e++)G[e]=T[e]&&me[e]?0:(T[e]?1:-1)*Math.min(W,H[e]);let[he,ge,_e]=i.hold,ve=(e,t,n,r,i,a)=>{let o=e.U,s=e.N,c=e.X.length/3-1,l=1/0,u=-1,d=0;for(let s=-n;s<=n;s++){let n=t+s;if(e.closed)n=(n%c+c)%c;else if(n<0||n>=c)continue;if(!e.O[n])continue;let f=o[n*2+2]-o[n*2],p=o[n*2+3]-o[n*2+1],m=f*f+p*p;if(m<1e-12)continue;let h=Math.max(0,Math.min(1,((r-o[n*2])*f+(i-o[n*2+1])*p)/m)),g=Math.hypot(r-o[n*2]-h*f,i-o[n*2+1]-h*p);g<l&&Math.abs(a-(e.Zd[n]+(e.Zd[n+1]-e.Zd[n])*h))<=ge*g+_e&&(l=g,u=n,d=h)}if(u<0)return!1;let f=o[u*2]+(o[u*2+2]-o[u*2])*d,p=o[u*2+1]+(o[u*2+3]-o[u*2+1])*d,m=s[u*2],h=s[u*2+1];if(d>=1){let t=u+1;e.closed&&(t%=c),t<c&&(m+=s[t*2],h+=s[t*2+1])}let g=(r-f)*m+(i-p)*h;return pe[0]=d>0&&d<1?g:g>=0?l:-l,pe[1]=u,!0},ye=(e,t)=>{let n=new Float32Array(o),r=new Int32Array(o).fill(-1);for(let i=0;i<o;i++){let a=V[i];a<0||!ve(e[a],e[a].map[ue[i]],t,S[i*2],S[i*2+1],x(s(i),c(i),l(i)))?n[i]=G[i]:(n[i]=Math.max(G[i]-he,Math.min(G[i]+he,pe[0])),r[i]=pe[1])}return{out:n,seg:r}},be=ye(le,i.win[0]),xe=ye(R,i.win[1]),Se=1024,Ce=i.wrap,we=i.maxSeg,Te=[[],[]],Ee=0;[le,R].forEach((e,t)=>e.forEach(e=>{Te[t].push(Ee),Ee+=e.X.length/3+(e.closed?Ce:0)}));let K=new Float32Array(Math.ceil(Ee/Se)*Se*4);[le,R].forEach((e,t)=>e.forEach((e,n)=>{let r=e.X.length/3,i=r-1,a=r+(e.closed?Ce:0);for(let r=0;r<a;r++){let a=e.closed&&i>0?r%i:r,o=Math.max(0,Math.min(i-1,a)),s=(Te[t][n]+r)*4;K[s]=e.U[a*2],K[s+1]=e.U[a*2+1],K[s+2]=e.Zd[a],K[s+3]=i>0?e.O[o]:0}}));let De=[new Float32Array(a*4),new Float32Array(a*4)];return[[le,be,i.pad[0]],[R,xe,i.pad[1]]].forEach(([e,n,r],o)=>{let s=De[o];for(let c=0;c<a;c++){let a=!1,l=0,u=1/0,d=0,f=!1,p=[];for(let e=0;e<3;e++){let i=t[c*3+e],o=n.out[i],s=o>=0?1:-1;e===0?l=s:s!==l&&(a=!0),u=Math.min(u,Math.abs(o)),d=Math.max(d,C(i,t[c*3+(e+1)%3])),n.seg[i]>=0&&(f=!0,p.push([V[i],n.seg[i]-r,n.seg[i]+r]))}if(!f||!a&&u>Math.max(i.near,d))continue;let m=[];for(let[t,n,r]of p){let i=e[t].X.length/3-1,a=n,o=r,s=!1;for(let n of m){if(n[0]!==t)continue;let r=0;if(e[t].closed&&(r=i*Math.round((n[1]-a)/i)),a+r<=n[2]+1&&o+r>=n[1]-1){n[1]=Math.min(n[1],a+r),n[2]=Math.max(n[2],o+r),s=!0;break}}s||m.push([t,a,o])}let h=0;for(let[t,n,r]of m){if(h>=2)break;let i=e[t],a=i.X.length/3-1,l=n,u=r;if(i.closed){for(;l<0;)l+=a,u+=a;for(;l>=a;)l-=a,u-=a;u=Math.min(u,a+Ce-1)}else l=Math.max(0,l),u=Math.min(a-1,u);u<l||u-l+1>we||(s[c*4+h*2]=Te[o][t]+l,s[c*4+h*2+1]=u-l+1,h++)}}}),oe.packTexels=Ee,oe.packRows=K.length/4/Se,{smooth:be.out,angular:xe.out,lines:{smooth:le,angular:R},pack:{data:K,width:Se,height:K.length/4/Se,axes:[p,m,h,g,_,v,u,d,f],hold:i.hold},triSeg:De,stats:oe};function Oe(e){let{X:t,S:n}=e,r=t.length/3,i=new Float64Array(r*2),a=new Float64Array(Math.max(0,r-1)*2);for(let e=0;e<r;e++)i[e*2]=y(t[e*3],t[e*3+1],t[e*3+2]),i[e*2+1]=b(t[e*3],t[e*3+1],t[e*3+2]);let o=0,s=new Float64Array(Math.max(0,r-1));for(let e=0;e+1<r;e++){let t=i[e*2+2]-i[e*2],r=i[e*2+3]-i[e*2+1],c=Math.hypot(t,r);if(c<1e-9)continue;let l=-r/c,u=t/c,d=(n[e*3]+n[e*3+3])/2,f=(n[e*3+1]+n[e*3+4])/2,p=(n[e*3+2]+n[e*3+5])/2,m=y(d,f,p),h=b(d,f,p),g=Math.hypot(m,h)||1;s[e]=(m*l+h*u)/g,o+=s[e]*c,a[e*2]=l,a[e*2+1]=u}let c=new Int8Array(Math.max(0,r-1)),l=new Float64Array(r);for(let t=0;t+1<r;t++){let n=(Math.abs(s[t])>.3?Math.sign(s[t]):o>=0?1:-1)*+!!e.vis[t];c[t]=n,a[t*2]*=n,a[t*2+1]*=n}for(let e=0;e<r;e++)l[e]=x(t[e*3],t[e*3+1],t[e*3+2]);return e.U=i,e.N=a,e.O=c,e.Zd=l,e}}var V=e=>new O(parseInt(e.slice(1,3),16)/255,parseInt(e.slice(3,5),16)/255,parseInt(e.slice(5,7),16)/255),ue={rock:`#DEAEA2`,cliff:`#A27E8A`},H={video:{rock:`#E8CB96`,cliff:`#B09969`,warm:`#F3D7A4`,cool:`#98976D`,deep:`#9B9A90`,ink:`#322D57`,k:[.24,.2,.32,.45],sat:[1,1,1,1],cast:[.6,.62,.87],pebble:`#BFAE90`},bright:{rock:`#CBB3BD`,cliff:`#9A8485`,warm:`#FFF0EA`,cool:`#6A6270`,deep:`#4E4A66`,ink:`#2E2A3E`,k:[.24,.2,.32,.45],sat:[1,1,1.05,1]},before:{rock:`#DEAEA2`,cliff:`#A27E8A`,warm:`#FFE9B0`,cool:`#7068B0`,deep:`#40387A`,ink:`#33214D`,k:[.24,.2,.32,.45],sat:[1,1.15,1.2,1.1]}},U={video:{zone:[`#8F8A3D`,`#7B8536`,`#64732E`,`#52632B`],cast:[.62,.66,.84]},before:null};function de(e,t={}){let r=e.P,i=e.COL,a=!!t.smooth,o=new Set,s={uIslMode:{value:0},uIslSunMax:{value:1},uIslT:{value:new O(.86,.3,.02)},uIslGain:{value:new S(1.05,.8,.62,.45)},uIslK:{value:new S(.24,.2,.32,.45)},uIslSat:{value:new S(1,1.15,1.2,1.1)},uIslWarm:{value:V(`#FFE9B0`)},uIslCool:{value:V(`#7068B0`)},uIslDeep:{value:V(`#40387A`)},uIslInk:{value:V(`#33214D`)},uIslRWarm:{value:V(`#FFE9B0`)},uIslRCool:{value:V(`#7068B0`)},uIslRDeep:{value:V(`#40387A`)},uIslRInk:{value:V(`#33214D`)},uIslRK:{value:new S(.24,.2,.32,.45)},uIslRSat:{value:new S(1,1.15,1.2,1.1)},uIslRCast:{value:new S(1,1,1,0)},uRimMap:{value:null},uRimOn:{value:0},uRimBox:{value:new S(0,0,1,1)},uRimP:{value:new S(.25,0,4,.5)},uRimPx:{value:.03},uRimMap2:{value:null},uRimDetail:{value:0},uRimMoss:{value:new S(.04,.3,.46,.64)},uRimJoin:{value:new S(.1,.32,.15,.05)},uRimGroove:{value:new S(.035,.04,.11,1.1)},uIslSunXY:{value:new A(e.toSun[0],e.toSun[1]).normalize()},uIslGrassOn:{value:0},uIslGrass:{value:[0,1,2,3].map(()=>new O(.45,.68,.27))},uIslGZone:{value:new S(.8,.4,.53,.1)},uIslGCast:{value:new S(1,1,1,0)},uIslCrev:{value:new O(1,.3,.62)},uIslStoneCrev:{value:.5},uIslAo:{value:new A(0,.34)},uIslFreshMax:{value:e.freshMax},uIslP:{value:[r.STEEP,r.CLIFF,r.BANK,r.LUSH_DARK,r.LUSH,r.WOBBLE,r.SAND_Z,r.WET_Z,r.PEBBLE]},uIslC:{value:[...[i.dry,i.pebble,i.lush,i.lush_dark,i.bank,i.sand,i.wet].map(e=>new O(e[0],e[1],e[2])),V(ue.rock),V(ue.cliff)]},uIslDebug:{value:0},uIslTuftA:{value:1},uSmSun:{value:new O(.88,.82,.7)},uSmSky:{value:new O(.44,.51,.66)},uSmGnd:{value:new O(.36,.31,.3)},uSmP:{value:new S(.12,.55,.35,.3)},uRockProp:{value:new S(.15,.74,1,.35)},uRkH:{value:null},uRkBox:{value:new S(0,0,1,1)},uRkAo:{value:new O(.2,.3,1)},uSmRock:{value:new A(.15,.74)}},c={uSeaMap:{value:null},uSeaBox:{value:new S(0,0,1,1)},uSeaRange:{value:new A(-.5,3.5)},uSeaC:{value:[V(`#FAFFFF`),V(`#C2EEEE`),V(`#A8E0EC`)]},uSeaD:{value:new O(.11,.62,1.7)},uIslTime:{value:0}};function l(e,t,n=!1,r=!1){return a&&(e.defines={...e.defines||{},ISL_SMOOTH:``}),o.add(e),e.addEventListener(`dispose`,()=>o.delete(e)),e.onBeforeCompile=i=>{Object.assign(i.uniforms,s);let a=!!e.userData.islRockProp;i.fragmentShader=i.fragmentShader.replace(`#include <lights_toon_pars_fragment>`,`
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
gl_FragColor.a = uIslTuftA;`)),n?(Object.assign(i.uniforms,c),i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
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
`)},e.customProgramCacheKey=()=>`island-look-14`+(t?`-terrain`:n?`-sea`:r?`-turf`:``)+(e.defines&&e.defines.TURF_TONE?`-tone`:``)+(a?`-smooth`:``)+(e.defines&&`ISL_TUFT`in e.defines?`-tuft`:``)+(e.userData.islRockProp?`-rockprop`:``)+(e.defines&&`ISL_TEX`in e.defines?`-tex`:``),e.userData.islandLook=!0,e}let d=()=>l(new n({color:`#ffffff`}),!0),f=()=>{let e=new n({color:`#ffffff`});return e.defines={ISL_TEX:``},l(e,!0)};function p(e,t){if(s.uTxC={value:e.c},s.uTxN={value:e.n},s.uTxS={value:new S(...t.map(e=>1/e))},s.uTxK=s.uTxK||{value:new A(1,1)},s.uTxB=s.uTxB||{value:new S(.12,.02,2.2,.012)},s.uTxJ=s.uTxJ||{value:new O(.03,.3,.035)},s.uTxMix=s.uTxMix||{value:1},s.uTxLine=s.uTxLine||{value:1},s.uTxLineDbg=s.uTxLineDbg||{value:0},!s.uTxSeg){let e=new h(new Float32Array(4096),1024,1,x,u);e.needsUpdate=!0,s.uTxSeg={value:e}}s.uTxAx=s.uTxAx||{value:new O(1,0,0)},s.uTxBx=s.uTxBx||{value:new O(0,1,0)},s.uTxVw=s.uTxVw||{value:new O(0,0,1)},s.uTxLineK=s.uTxLineK||{value:new O(.4,2.5,.05)},s.uTxP=s.uTxP||{value:new S(.04,.04,.02,.3)},s.uTxQ=s.uTxQ||{value:new S(5.5,1.7,.43,.12)},s.uTxPaint=s.uTxPaint||{value:1},s.uTxSt=s.uTxSt||{value:new S(.17,.0675,.0255,.0525)},s.uTxSt2=s.uTxSt2||{value:new S(.5,.06,1,.05)},s.uTxSt3=s.uTxSt3||{value:new S(.45,.2,.25,0)},s.uTxSt4=s.uTxSt4||{value:new S(.008,9,.17,.05)},s.uTxSt5=s.uTxSt5||{value:new S(.35,2.5,.75,0)},s.uTxSt6=s.uTxSt6||{value:new S(.25,3.5,.15,0)},s.uTxStrataOn=s.uTxStrataOn||{value:1}}function m(e){if(!e)return;let t=new h(e.data,e.width,e.height,x,u);t.minFilter=t.magFilter=M,t.generateMipmaps=!1,t.needsUpdate=!0,s.uTxSeg.value&&s.uTxSeg.value.dispose(),s.uTxSeg.value=t,s.uTxAx.value.set(...e.axes.slice(0,3)),s.uTxBx.value.set(...e.axes.slice(3,6)),s.uTxVw.value.set(...e.axes.slice(6,9)),s.uTxLineK.value.set(...e.hold)}let g=(e,t={})=>l(new n({color:e,...t}),!1),_=(e,t=!1)=>{let r=new n({color:`#ffffff`,map:e,alphaTest:.5,side:2});return t&&(r.defines={...r.defines||{},TURF_TONE:``}),l(r,!1,!1,!0)},v=(e,t,n)=>{s.uRkH.value=e,s.uRkBox.value.set(...t),s.uRkAo.value.set(n.ground,n.wall,n.cav)},b=()=>{let e=new n({color:`#ffffff`});return e.userData.islRockProp=!0,l(e,!1)},C=()=>{let e=new n({color:`#ffffff`});return e.defines={ISL_TUFT:``},l(e,!1,!1,!0)},w=(e,t,r)=>(t.minFilter=t.magFilter=E,t.generateMipmaps=!1,t.colorSpace=``,c.uSeaMap.value=t,c.uSeaBox.value.set(r.x0,r.y0,1/(r.x1-r.x0),1/(r.y1-r.y0)),c.uSeaRange.value.set(r.min,r.max),l(new n({color:e}),!1,!0)),T=(e=`#B8E6F5`,t=`#F2FDFF`)=>ee(new y({defines:a?{ISL_SMOOTH:``}:{},uniforms:{uIslTime:c.uIslTime,uC:{value:new D(e)},uS:{value:new D(t)}},vertexShader:`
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
      }`}));function ee(e){return o.add(e),e.addEventListener(`dispose`,()=>o.delete(e)),e}return{uniforms:s,sea:c,get smooth(){return a},setSmooth:e=>{a=!!e;for(let e of o)e.defines={...e.defines||{}},a?e.defines.ISL_SMOOTH=``:delete e.defines.ISL_SMOOTH,e.needsUpdate=!0},terrainMaterial:d,texMaterial:f,setTerrainTex:p,setLineTex:m,plainMaterial:g,turfMaterial:_,tuftMaterial:C,rockMaterial:b,setRockHeight:v,seaMaterial:w,fallMaterial:T,setRockTone:e=>{let t=H[e]||H.video;s.uIslC.value[7].copy(V(t.rock)),s.uIslC.value[8].copy(V(t.cliff)),s.uIslRWarm.value.copy(V(t.warm)),s.uIslRCool.value.copy(V(t.cool)),s.uIslRDeep.value.copy(V(t.deep)),s.uIslRInk.value.copy(V(t.ink)),s.uIslRK.value.set(...t.k),s.uIslRSat.value.set(...t.sat),s.uIslRCast.value.set(...t.cast||[1,1,1],+!!t.cast),t.pebble?s.uIslC.value[1].copy(V(t.pebble)):s.uIslC.value[1].set(i.pebble[0],i.pebble[1],i.pebble[2])},setRim:(e,t,n=null)=>{for(let t of[e,n])t&&(t.minFilter=t.magFilter=E,t.generateMipmaps=!1,t.colorSpace=``,t.wrapS=t.wrapT=k);return s.uRimMap.value=e,s.uRimMap2.value=n||e,s.uRimBox.value.set(t.x0,t.y0,1/(t.x1-t.x0),1/(t.y1-t.y0)),s.uRimP.value.set(t.range,t.z0,t.z1,t.ztol),!!n},setGrassTone:e=>{let t=U[e];s.uIslGrassOn.value=+!!t,t?(t.zone.forEach((e,t)=>s.uIslGrass.value[t].copy(V(e))),s.uIslGCast.value.set(...t.cast,1)):s.uIslGCast.value.set(1,1,1,0)}}}function fe(e){let t=e.index?e.toNonIndexed():e.clone();return t.computeVertexNormals(),t.getAttribute(`uv`)&&(t.setAttribute(`aIslData`,t.getAttribute(`uv`)),t.deleteAttribute(`uv`)),t.getAttribute(`uv1`)&&(t.setAttribute(`aIslData2`,t.getAttribute(`uv1`)),t.deleteAttribute(`uv1`)),t}function W(e,t,n=[26,40],r=null){let i=fe(e),a=i.getAttribute(`normal`),o=a.count/3,s=i.getAttribute(`aIslData2`),c=new Uint8Array(o),l=new Float32Array(o);for(let e=0;e<o;e++)l[e]=a.getY(e*3),c[e]=l[e]<t||s&&s.getY(e*3)>1.5?1:0;let u=r?me(i,t,c,l,{...pe,...r}):null,d=u&&u.stats,f=null;if(u){let{vid:e,NV:t,area:n}=u,i=new Float32Array(t*3),s={...pe,...r};for(let t=0;t<o;t++)if(c[t])for(let r=0;r<3;r++){let o=e[t*3+r]*3;i[o]+=a.getX(t*3)*n[t],i[o+1]+=a.getY(t*3)*n[t],i[o+2]+=a.getZ(t*3)*n[t]}f=new Float32Array(t).fill(1);for(let e=0;e<t;e++){let t=Math.hypot(i[e*3],i[e*3+1],i[e*3+2]);t>0&&(f[e]=i[e*3+1]/t)}for(let n=0;n<s.toneSmooth;n++){let n=new Float32Array(t),r=new Float32Array(t);for(let t=0;t<o;t++)if(c[t])for(let i=0;i<3;i++){let a=e[t*3+i],o=e[t*3+(i+1)%3];n[a]+=f[o],r[a]++,n[o]+=f[a],r[o]++}for(let e=0;e<t;e++)r[e]&&(f[e]=.5*f[e]+.5*n[e]/r[e])}}let p=null;if(u&&r.edge){let{vid:e,NV:t}=u,n=i.getAttribute(`position`),r=new Float32Array(t*3),a=new Uint8Array(t),s=new Uint8Array(t);for(let t=0;t<o*3;t++){let i=e[t];r[i*3]=n.getX(t),r[i*3+1]=n.getY(t),r[i*3+2]=n.getZ(t),c[Math.floor(t/3)]?a[i]=1:s[i]=1}p=new Float32Array(t).fill(1.5);for(let e=0;e<t;e++)a[e]&&s[e]&&(p[e]=0);let l=(e,t)=>Math.hypot(r[e*3]-r[t*3],r[e*3+1]-r[t*3+1],r[e*3+2]-r[t*3+2]);for(let t=0,n=!0;n&&t<80;t++){n=!1;for(let t=0;t<o;t++)for(let r=0;r<3;r++){let i=e[t*3+r],a=e[t*3+(r+1)%3],o=l(i,a);p[i]+o<p[a]-1e-5&&(p[a]=p[i]+o,n=!0),p[a]+o<p[i]-1e-5&&(p[i]=p[a]+o,n=!0)}}for(let e=0;e<t;e++)a[e]||(p[e]=-p[e])}let m=null;if(u&&r.edge){let{vid:e,NV:t}=u,n=i.getAttribute(`position`),a=new Float64Array(t*3);for(let t=0;t<o*3;t++){let r=e[t];a[r*3]=n.getX(t),a[r*3+1]=n.getY(t),a[r*3+2]=n.getZ(t)}m=B(a,e,c,r.lines||{}),d.lines=m.stats}let h=null;if(u&&r.edge){let{vid:e,NV:t}=u,n=i.getAttribute(`position`),s=r.reliefR||.9,l=s*s,f=new Float32Array(o*3),p=new Float32Array(o*3),m=new Map,g=(e,t,n)=>e+512+(t+512)*1024+(n+512)*1048576;for(let e=0;e<o;e++){if(!c[e])continue;let t=e*3,r=n.getX(t),i=n.getY(t),o=n.getZ(t),l=n.getX(t+1)-r,u=n.getY(t+1)-i,d=n.getZ(t+1)-o,h=n.getX(t+2)-r,_=n.getY(t+2)-i,v=n.getZ(t+2)-o;f[t]=r+(l+h)/3,f[t+1]=i+(u+_)/3,f[t+2]=o+(d+v)/3;let y=Math.hypot(u*v-d*_,d*h-l*v,l*_-u*h)/2,b=Math.hypot(a.getX(t),a.getY(t),a.getZ(t))||1;p[t]=a.getX(t)/b*y,p[t+1]=a.getY(t)/b*y,p[t+2]=a.getZ(t)/b*y;let x=g(Math.floor(f[t]/s),Math.floor(f[t+1]/s),Math.floor(f[t+2]/s));m.has(x)||m.set(x,[]),m.get(x).push(e)}let _=new Float32Array(t*3),v=new Uint8Array(t);for(let t=0;t<o*3;t++){let r=e[t];_[r*3]=n.getX(t),_[r*3+1]=n.getY(t),_[r*3+2]=n.getZ(t),c[Math.floor(t/3)]&&(v[r]=1)}h=new Float32Array(t);for(let e=0;e<t;e++){if(!v[e])continue;let t=_[e*3],n=_[e*3+1],r=_[e*3+2],i=Math.floor(t/s),a=Math.floor(n/s),o=Math.floor(r/s),c=0,u=0,d=0,y=0,b=0,x=0,S=0;for(let e=-1;e<=1;e++)for(let s=-1;s<=1;s++)for(let h=-1;h<=1;h++){let _=m.get(g(i+e,a+s,o+h));if(_)for(let e of _){let i=e*3,a=f[i]-t,o=f[i+1]-n,s=f[i+2]-r,m=a*a+o*o+s*s;if(m>l)continue;let h=Math.hypot(p[i],p[i+1],p[i+2])*(1-m/l);c+=h,u+=f[i]*h,d+=f[i+1]*h,y+=f[i+2]*h,b+=p[i]*(1-m/l),x+=p[i+1]*(1-m/l),S+=p[i+2]*(1-m/l)}}let C=Math.hypot(b,x,S);c>0&&C>0&&(h[e]=((t-u/c)*b+(n-d/c)*x+(r-y/c)*S)/C)}for(let n=0;n<(r.reliefSmooth??10);n++){let n=new Float32Array(t),r=new Float32Array(t);for(let t=0;t<o;t++)if(c[t])for(let i=0;i<3;i++){let a=e[t*3+i],o=e[t*3+(i+1)%3];n[a]+=h[o],r[a]++,n[o]+=h[a],r[o]++}for(let e=0;e<t;e++)r[e]&&(h[e]=.5*h[e]+.5*n[e]/r[e])}let y=Array.from(h).filter((e,t)=>v[t]).sort((e,t)=>e-t),b=e=>y[Math.floor(e*(y.length-1))]||0,x=b(.5);for(let e=0;e<t;e++)v[e]&&(h[e]-=x);d.relief=[b(.05),b(.25),b(.5),b(.75),b(.95)].map(e=>+(e-x).toFixed(3)),d.reliefMid=+x.toFixed(3)}let g=null;if(u&&r.edge){let{vid:e}=u,t=i.getAttribute(`position`),n=e=>[t.getX(e),t.getY(e),t.getZ(e)],r=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],a=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],s=new Float32Array(o*3),l=new Float32Array(o*3),d=new Float32Array(o),f=new Map;for(let t=0;t<o;t++){let i=n(t*3),a=n(t*3+1),o=n(t*3+2),c=r(a,i),u=r(o,i),p=[c[1]*u[2]-c[2]*u[1],c[2]*u[0]-c[0]*u[2],c[0]*u[1]-c[1]*u[0]],m=Math.hypot(...p)||1;d[t]=m/2;for(let e=0;e<3;e++)s[t*3+e]=p[e]/m,l[t*3+e]=(i[e]+a[e]+o[e])/3;for(let n=0;n<3;n++){let r=e[t*3+(n+1)%3],i=e[t*3+(n+2)%3],a=r<i?r*4194304+i:i*4194304+r;f.has(a)||f.set(a,[]),f.get(a).push(t)}}let p=e=>[s[e*3],s[e*3+1],s[e*3+2]],m=e=>[l[e*3],l[e*3+1],l[e*3+2]],h=new Int32Array(o).map((e,t)=>t),_=e=>{for(;h[e]!==e;)h[e]=h[h[e]],e=h[e];return e};for(let e of f.values())e.length===2&&c[e[0]]&&c[e[1]]&&a(p(e[0]),p(e[1]))>.978&&(h[_(e[0])]=_(e[1]));let v=new Float32Array(o);for(let e=0;e<o;e++)c[e]&&(v[_(e)]+=d[e]);let y=(e,t,n)=>{let r=Math.sin(e*127.1+t*311.7+n*74.7)*43758.5453;return(r-Math.floor(r))*2-1};g=new Float32Array(o*3*4).fill(9);for(let t=0;t<o;t++){if(!c[t]){for(let e=0;e<3;e++)g[(t*3+e)*4+3]=0;continue}let i=_(t),o=Math.min(.25,Math.max(.04,.15*Math.sqrt(v[i]))),s=y(l[i*3],l[i*3+1],l[i*3+2]);for(let e=0;e<3;e++)g[(t*3+e)*4+3]=s;for(let s=0;s<3;s++){let l=e[t*3+(s+1)%3],u=e[t*3+(s+2)%3],h=f.get(l<u?l*4194304+u:u*4194304+l).find(e=>e!==t);if(!(h===void 0||(!c[h]||_(h)!==i)&&a(p(t),r(m(h),m(t)))<-1e-4))continue;let v=r(n(t*3+(s+2)%3),n(t*3+(s+1)%3)),y=2*d[t]/(Math.hypot(...v)||1);for(let e=0;e<3;e++)g[(t*3+e)*4+s]=e===s?y/o:0}}}let _=e=>{let t=[];for(let n=0;n<o;n++)c[n]===1===e&&t.push(n*3,n*3+1,n*3+2);let a=new N;for(let e of Object.keys(i.attributes)){let n=i.getAttribute(e),r=new Float32Array(t.length*n.itemSize);for(let e=0;e<t.length;e++)for(let i=0;i<n.itemSize;i++)r[e*n.itemSize+i]=n.array[t[e]*n.itemSize+i];a.setAttribute(e,new T(r,n.itemSize))}let s=a.getAttribute(`normal`),d=new Float32Array(s.count);for(let e=0;e<s.count;e++)d[e]=r?l[Math.floor(t[e]/3)]:s.getY(e);if(a.setAttribute(`aIslUp`,new T(d,1)),g){let e=new Float32Array(s.count*4);for(let n=0;n<s.count;n++)for(let r=0;r<4;r++)e[n*4+r]=g[t[n]*4+r];a.setAttribute(`aIslRim`,new T(e,4))}if(h){let e=new Float32Array(s.count);for(let n=0;n<s.count;n++)e[n]=h[u.vid[t[n]]];a.setAttribute(`aIslRelief`,new T(e,1))}if(p){let e=new Float32Array(s.count);for(let n=0;n<s.count;n++)e[n]=p[u.vid[t[n]]];a.setAttribute(`aIslEdge`,new T(e,1))}if(m){let n=new Float32Array(s.count*3);for(let e=0;e<s.count;e++){let r=u.vid[t[e]];n[e*3]=m.smooth[r],n[e*3+1]=m.angular[r],n[e*3+2]=f?f[r]:1}for(let t=0;t<s.count;t+=3)for(let r=0;r<2;r++)if(Math.max(Math.abs(n[t*3+r]),Math.abs(n[t*3+3+r]),Math.abs(n[t*3+6+r]))<.001)for(let i=0;i<3;i++)n[(t+i)*3+r]=e?.003:-.003;a.setAttribute(`aIslLine`,new T(n,3));for(let[e,n]of[[`aIslSegA`,m.triSeg[0]],[`aIslSegB`,m.triSeg[1]]]){let r=new Float32Array(s.count*4);for(let e=0;e<s.count;e++){let i=Math.floor(t[e]/3);for(let t=0;t<4;t++)r[e*4+t]=n[i*4+t]}a.setAttribute(e,new T(r,4))}}if(f){let n=new Float32Array(s.count);for(let r=0;r<s.count;r++)n[r]=e?f[u.vid[t[r]]]:1;a.setAttribute(`aIslTone`,new T(n,1))}let _=n[+!e];return _>0&&oe(a,_*Math.PI/180),a.computeBoundingSphere(),a.computeBoundingBox(),a};return{rock:_(!0),ground:_(!1),stats:d,lines:m&&m.lines,linePack:m&&m.pack}}var pe={seed:.5,minRock:1.2,minGround:.3,passes:2,maj:.7,soft:[.5,.9],toneSmooth:2};function me(e,t,n,r,i){let a=e.getAttribute(`position`).array,o=e.getAttribute(`aIslData2`),s=r.length,c=new Map,l=new Int32Array(s*3);for(let e=0;e<s*3;e++){let t=Math.round(a[e*3]*2e3)+`,`+Math.round(a[e*3+1]*2e3)+`,`+Math.round(a[e*3+2]*2e3),n=c.get(t);n===void 0&&(n=c.size,c.set(t,n)),l[e]=n}let u=c.size,d=new Map,f=Array.from({length:s},()=>[]),p=new Float32Array(s),m=new Uint8Array(s),h=new O,g=new O,_=new O,v=[h,g,_];for(let e=0;e<s;e++){h.fromArray(a,e*9),g.fromArray(a,e*9+3),_.fromArray(a,e*9+6),p[e]=new O().subVectors(g,h).cross(new O().subVectors(_,h)).length()/2,m[e]=o&&o.getY(e*3)>1.5?1:0;for(let t=0;t<3;t++){let n=l[e*3+t],r=l[e*3+(t+1)%3],i=n<r?n*u+r:r*u+n,a=v[t].distanceTo(v[(t+1)%3]),o=d.get(i);o?o.push(e,a):d.set(i,[e,a])}}for(let e of d.values())for(let t=0;t<e.length;t+=2)for(let n=0;n<e.length;n+=2)t!==n&&f[e[t]].push(e[n],e[t+1]);let y=new Uint8Array(s),b=[];for(let e=0;e<s;e++)(m[e]||r[e]<i.seed)&&(y[e]=1,b.push(e));for(;b.length;){let e=b.pop();for(let n=0;n<f[e].length;n+=2){let i=f[e][n];!y[i]&&r[i]<t&&(y[i]=1,b.push(i))}}let x={toGround:0,toRock:0,teeth:0,before:0};for(let e=0;e<s;e++)n[e]!==y[e]&&x.before++;for(let[e,t,n]of[[1,i.minRock,`toGround`],[0,i.minGround,`toRock`]]){let r=new Uint8Array(s);for(let i=0;i<s;i++){if(r[i]||y[i]!==e)continue;let a=[i];r[i]=1;let o=0,s=!1;for(let t=0;t<a.length;t++){let n=a[t];o+=p[n],m[n]&&(s=!0);for(let t=0;t<f[n].length;t+=2){let i=f[n][t];!r[i]&&y[i]===e&&(r[i]=1,a.push(i))}}if(o<t&&!s){for(let t of a)y[t]=1-e;x[n]+=a.length}}}for(let e=0;e<i.passes;e++){let e=[];for(let t=0;t<s;t++){if(m[t])continue;let n=0,a=0;for(let e=0;e<f[t].length;e+=2)y[f[t][e]]===y[t]?n+=f[t][e+1]:a+=f[t][e+1];a>i.maj*(n+a)&&(y[t]?r[t]>=i.soft[0]:r[t]<i.soft[1])&&e.push(t)}for(let t of e)y[t]=1-y[t];x.teeth+=e.length}for(let e=0;e<s;e++)n[e]=y[e],m[e]||(y[e]&&r[e]>=t?r[e]=t-.01:!y[e]&&r[e]<t&&(r[e]=t+.001));return{stats:x,vid:l,NV:u,area:p}}var G=new h(new Uint8Array(4),1,1);G.needsUpdate=!0;function he(e,t,n){let r=new re().setFromObject(n),a=t.uniforms,o=r.max.x-r.min.x,s=r.max.z-r.min.z,c=Math.min(25,2048/Math.max(o,s)),l=Math.ceil(o*c),u=Math.ceil(s*c),d=new i(r.min.x,r.max.x,-r.min.z,-r.max.z,.1,r.max.y-r.min.y+20);d.position.set(0,r.max.y+10,0),d.up.set(0,0,-1),d.lookAt(0,0,0),d.updateMatrixWorld();let f=new C(l,u),p=new Uint8Array(l*u*4),m=[a.uIslDebug.value,a.uIslGrassOn.value,e.getRenderTarget()];a.uIslDebug.value=4,a.uIslGrassOn.value=1,e.setRenderTarget(f),e.clear(),e.render(n,d),e.readRenderTargetPixels(f,0,0,l,u,p),e.setRenderTarget(m[2]),a.uIslDebug.value=m[0],a.uIslGrassOn.value=m[1],f.dispose();let h=(e,t)=>{let n=Math.floor((e-r.min.x)/o*l),i=Math.floor((r.max.z-t)/s*u);return n<0||i<0||n>=l||i>=u?-1:(i*l+n)*4},g=(e,t,n)=>{let r=h(e,n);return r<0||!(p[r]>127&&Math.abs((p[r+1]/255-.25)*16-t)<.3)?0:p[r+2]>127?2:1};return g.zone=(e,t,n)=>{let r=h(e,n);return r<0?-1:Math.min(3,Math.floor(p[r+3]/64))},g.y=(e,t)=>{let n=h(e,t);return n<0?NaN:(p[n+1]/255-.25)*16},g}var ge={per:[8,16,28,28],big:.08,blades:[4,6],h:[.06,.1],hBig:[.14,.19],w:.02,lean:[.2,.5]};function _e(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function ve(e,t,n,r){let i=e=>Math.round(e*1e3);return(Math.imul(i(e.x+t.x+n.x),73856093)^Math.imul(i(e.y+t.y+n.y),19349663)^Math.imul(i(e.z+t.z+n.z),83492791)^Math.imul(r,2654435761))>>>0}function ye(e,t,n,r={}){let i={...ge,...r},a=r.seed||7,o=Math.max(...i.per),c=n.geometry,l=c.attributes.position,u=c.attributes.aIslData,d=[new O,new O,new O],f=new O,p=new O,m=new O,h=[],g=[],_=[],v=[],y=[],b=[0,1,2],x=0;n.updateMatrixWorld();for(let e=0;e<l.count;e+=3){for(let t=0;t<3;t++)d[t].fromBufferAttribute(l,e+t).applyMatrix4(n.matrixWorld);b.sort((e,t)=>d[e].x-d[t].x||d[e].z-d[t].z||d[e].y-d[t].y);let r=d[b[0]],s=d[b[1]],c=d[b[2]],S=e+b[0],C=e+b[1],w=e+b[2],T=_e(ve(r,s,c,a)),E=p.subVectors(s,r).cross(m.subVectors(c,r)).length()/2;for(let e=Math.floor(E*o+T());e>0;e--){let e=T(),n=T();e+n>1&&(e=1-e,n=1-n);let a=1-e-n,l=T(),d=T()*Math.PI*2,p=T(),m=T(),b=T();f.set(0,0,0).addScaledVector(r,a).addScaledVector(s,e).addScaledVector(c,n);let E=t(f.x,f.y,f.z);if(!E)continue;let ee=Math.max(0,t.zone(f.x,f.y,f.z));if(l>=i.per[ee]/o)continue;let D=u.getX(S)*a+u.getX(C)*e+u.getX(w)*n,O=[f.x,-f.z,f.y,D+(E===2?2:0)],k=p<i.big,A=k?i.hBig:i.h,te=A[0]+(A[1]-A[0])*b,j=i.blades[0]+Math.floor(m*(i.blades[1]-i.blades[0]+1)),ne=i.w*(k?1.5:1);for(let e=0;e<j;e++){let t=d+e/j*Math.PI*2+(T()-.5)*.7,n=te*(.7+.5*T()),r=n*(i.lean[0]+(i.lean[1]-i.lean[0])*T()),a=ne*1.2,o=Math.cos(t),s=Math.sin(t),c=h.length/3;for(let[e,i,c]of[[0,1,0],[.55,.62,.3]])for(let l=0;l<3;l++){let u=t+l*Math.PI*2/3;h.push(f.x+o*(a+r*c)+Math.cos(u)*ne*i,f.y+n*e-(e?0:.01),f.z+s*(a+r*c)+Math.sin(u)*ne*i),_.push(0,e)}h.push(f.x+o*(a+r),f.y+n,f.z+s*(a+r)),_.push(0,1);for(let e=0;e<7;e++)g.push(0,1,0),v.push(...O);for(let e=0;e<3;e++){let t=(e+1)%3;y.push(c+t,c+e,c+3+t,c+3+t,c+e,c+3+e,c+3+t,c+3+e,c+6)}}x++}}if(!y.length)return null;let S=new N;S.setAttribute(`position`,new s(h,3)),S.setAttribute(`normal`,new s(g,3)),S.setAttribute(`uv`,new s(_,2)),S.setAttribute(`aTurf`,new s(v,4)),S.setIndex(y);let C=new I(S,e.tuftMaterial());return C.name=`Tufts`,C.receiveShadow=!0,C.userData.count=x,C.userData.tris=y.length/3,C}var be=(e,t,n)=>new O(e,n,-t),xe=[`#8A7558`,`#7E6C55`,`#93805F`,`#857A68`,`#76664F`],Se=`#5E4C3A`,Ce=`#54412F`,we=`#B49A72`,Te=[`#C2A77A`,`#AE9367`],Ee=`#3B3632`,K={crown:`#C9A23E`,box:`#C9733F`,gear:`#5784A8`,luck:`#7FA06A`,risk:`#B45A4A`};function De(e){let t=e>>>0||1;return()=>(t=t*1664525+1013904223>>>0)/4294967296}function Oe(e,t,{end:n=null,side:r=null}={}){e=e.index?e.toNonIndexed():e,e.computeVertexNormals();let i=e.attributes.normal,a=new Float32Array(i.count*3),o=new D(t),s=n&&new D(n),c=r&&new D(r),l=new D;for(let e=0;e<i.count;e+=3){let t=Math.abs(i.getX(e)),n=Math.abs(i.getZ(e));l.copy(c?n<.5?c:o:s&&t>.7?s:o);for(let t=0;t<3;t++)l.toArray(a,(e+t)*3)}return e.setAttribute(`color`,new T(a,3)),e}function ke(e,t,n,r,{color:i,seg:a=4,warp:o=.012,chip:s=.35}={}){let c=new P(e,t,n,a,1,1),l=c.attributes.position,u=(r()-.5)*2*o,d=(r()-.5)*.02,f=Math.min(e,n)*.025,p=new Map;for(let i=0;i<l.count;i++){let a=l.getX(i),o=l.getY(i),c=l.getZ(i),m=a/e,h=`${Math.round(a*1e4)},${Math.round(o*1e4)},${Math.round(c*1e4)}`;if(!p.has(h)){let i=()=>(r()-.5)*2,o=i()*f,l=i()*t*.12,u=i()*f;Math.abs(m)>.49&&r()<s&&(u-=Math.sign(c)*n*.12*r(),o-=Math.sign(a)*e*.03*r()),p.set(h,[o,l,u])}let[g,_,v]=p.get(h);o+=_+u*(1-4*m*m)+d*m*Math.sign(c),l.setXYZ(i,a+g,o,c+v)}return Oe(c,i||xe[Math.floor(r()*xe.length)],{end:Se})}function Ae(e,t,n,r,{side:i=Ce,top:a=we,jit:o=.08}={}){let s=new m(e,e,t,n,1).toNonIndexed(),c=s.attributes.position,l=[];for(let e=0;e<n;e++)l.push(1+(r()-.5)*o);for(let e=0;e<c.count;e++){let t=c.getX(e),r=c.getZ(e),i=(Math.round(Math.atan2(r,t)/(2*Math.PI/n))%n+n)%n;Math.hypot(t,r)>1e-6&&c.setXYZ(e,t*l[i],c.getY(e),r*l[i])}s.computeVertexNormals();let u=s.attributes.normal,d=new Float32Array(c.count*3),f=new D(i),p=new D(a);for(let e=0;e<c.count;e+=3){let t=Math.abs(u.getY(e))>.7?p:f;for(let n=0;n<3;n++)t.toArray(d,(e+n)*3)}return s.setAttribute(`color`,new T(d,3)),s}function je(e,t,n,r,i=5){let a=new O().subVectors(t,e),o=a.length(),s=Oe(new m(n,n,o,i,1),r),c=new _().setFromUnitVectors(new O(0,1,0),a.clone().normalize());return s.applyMatrix4(new ae().compose(e.clone().addScaledVector(a,.5),c,new O(1,1,1))),s}var q=(e,t,n,r,i=0,a=0,o=0)=>e.applyMatrix4(new ae().compose(new O(t,n,r),new _().setFromEuler(new te(a,i,o)),new O(1,1,1)));function J(e,t,n,r,i){return e.applyMatrix4(new ae().makeBasis(n,r,i).setPosition(t))}var Y=(e,t,n)=>new O(e,t,n),Me=(e,t,n)=>q(Oe(new P(.018,.018,.012),Ee),e,t,n);function Ne(e,t,n,r){return[J(ke(t,.035,e,n,{color:r||void 0,seg:2,warp:.004}),Y(0,-t/2+.02,.018),Y(0,1,0),Y(0,0,1),Y(1,0,0)),Me(-e*.33,-t+.07,.04),Me(e*.33,-t+.07,.04),Me(-e*.33,-.05,.04),Me(e*.33,-.05,.04)]}function Pe(e,t,n,r){let i=Y(e,-.045-n,.045),a=Y(e,-.045,.035+t).clone().sub(i),o=a.length(),s=a.clone().normalize(),c=Y(1,0,0),l=c.clone().cross(s).normalize();return J(ke(o,.03,.045,r,{seg:2,warp:.003,chip:0}),i.clone().addScaledVector(a,.5),s,l,c)}var Fe={wide(e,t){let n=[...Ne(.56,.3,e,t)];for(let t of[.12,.285])n.push(q(ke(.58,.045,.16,e),(e()-.5)*.02,-.0225,t));return n.push(Pe(-.19,.24,.22,e),Pe(.19,.24,.22,e)),n},small(e,t){let n=[...Ne(.36,.26,e,t)];for(let t of[.1,.225])n.push(q(ke(.38,.04,.12,e),(e()-.5)*.015,-.02,t));return n.push(Pe(0,.18,.18,e)),n},peg(e,t){let n=[...Ne(.18,.2,e,t)],r=Ae(.07,.32,9,e,{side:`#7A654D`,top:we});return n.push(J(r,Y(0,-.07,.195),Y(1,0,0),Y(0,0,1),Y(0,-1,0))),n},log(e,t){let n=[...Ne(.16,.24,e,t)];return n.push(q(Ae(.14,.07,9,e),0,-.035,.185)),n.push(Pe(0,.14,.17,e)),n}};function Ie(e,t,n,r){let i=new P(e,.05,t,3,1,3),a=i.attributes.position;for(let n=0;n<a.count;n++)if(a.getY(n)>0){let r=a.getX(n)/e,i=a.getZ(n)/t;a.setY(n,a.getY(n)+.02*(1-4*r*r)*(1-4*i*i))}return Oe(i,r)}function Le(e,t,n){let r=new O().subVectors(t,e),i=r.length(),a=Math.max(4,Math.round(i/.12)),o=new O(-r.z,0,r.x).normalize(),s=.07*i+.04,c=t=>e.clone().addScaledVector(r,t).add(new O(0,-s*4*t*(1-t),0)),l=[],u=Math.atan2(-r.z,r.x);for(let e=0;e<a;e++){let t=(e+.5)/a,r=c(t),o=c(Math.min(1,t+.01)),s=ke(.07,.022,.28,n,{seg:1,chip:.1});q(s,0,0,0,0,0,Math.atan2(o.y-r.y,.01*i)),l.push(q(s,r.x,r.y-.011,r.z,u))}let d=.15;for(let e of[-1,1])for(let t of[0]){let n=null;for(let r=0;r<=10;r++){let i=r/10,a=c(i).addScaledVector(o,e*d).add(new O(0,t-.02+(t?.12*i*(1-i):0),0));n&&l.push(je(n,a,.009,Te[1],4)),n=a}if(t)for(let t=1;t<6;t++){let n=t/6,r=c(n).addScaledVector(o,e*d);l.push(je(r.clone().add(new O(0,-.02,0)),r.clone().add(new O(0,.18000000000000002+.12*n*(1-n),0)),.006,Te[0],3))}}return l}var Re={1(e,t){let n=[];for(let r of[-.09,.09])n.push(q(ke(.56,.045,.16,e,{color:t||void 0}),0,.03,r));return n},2(e,t){let n=[q(ke(.38,.04,.3,e,{color:t||void 0}),0,.2,0)];for(let t of[-1,1])n.push(q(ke(.05,.18,.05,e,{seg:1,chip:0}),t*.14,.09,0));return n},3(e,t){return[q(Ae(.13,.42,9,e,{side:`#7A654D`,top:t||we}),0,.21,0)]}};function ze(e){let t=[];for(let n=0;n<5;n++)t.push(q(ke(1.2,.04,.14,e,{seg:4}),(e()-.5)*.04,.1,-.3+n*.15));for(let n of[-.5,.5])for(let r of[-.3,.3])t.push(q(ke(.06,.1,.06,e,{seg:1,chip:0}),n,.04,r));return t.push(q(Ie(.3,.3,e,`#6F7F94`),.3,.15,.05)),t}function Be(e,t,n){let r=[],i=new O().subVectors(t,e),a=new O(-i.z,0,i.x).normalize(),o=e.clone();for(let t=1;t<=12;t++){let s=t/12,c=e.clone().addScaledVector(i,s).addScaledVector(a,Math.sin(s*Math.PI*3)*.06).add(new O(0,-.15*Math.sin(s*Math.PI),0));r.push(je(o,c,.022,`#4F7D35`,5)),t%2&&r.push(q(Oe(new b(.06,5,3).scale(1.4,.35,.9),`#6A9B45`),c.x,c.y,c.z,n()*6)),o=c}return r}function Ve(e,t,n,{seed:r=11,glassMat:i=null,paths:a=0,step:s=null,shelf:c=null}={}){let l=De(r),u=new j,d=new o,f={},p={};d.name=`Board`,d.userData.spots=p;let m=(t,n,r,i)=>{let a=se(t.map(e=>e.index?e.toNonIndexed():e),!1);a.applyMatrix4(new ae().compose(n,new _().setFromAxisAngle(new O(0,1,0),r),new O(1,1,1)));let o=new I(a,e);return o.castShadow=o.receiveShadow=!0,o.userData.noLine=!0,o.name=i,d.add(o),o},h=(e,n)=>{u.set(be(e,n,60),new O(0,-1,0)),u.far=80;let r=u.intersectObjects(t,!0)[0];return r?r.point.y:null},g=(e,n,r)=>{let i=null;for(let a=0;a<8;a++){let o=Math.PI/2+a*Math.PI/4,s=be(Math.cos(o),Math.sin(o),0).normalize();u.set(be(e,n,r-.15).addScaledVector(s,-1.2),s),u.far=2.6;let c=u.intersectObjects(t,!0)[0];if(!c)continue;let l=c.face.normal.clone().transformDirection(c.object.matrixWorld);if(l.y=0,l.lengthSq()<.05)continue;l.normalize(),l.dot(s)>0&&l.negate();let d=c.distance-1.2;(!i||Math.abs(d)<Math.abs(i.dd))&&(i={p:new O(c.point.x,r,c.point.z),n:l,dd:d})}return i},v={crown:K.crown,box:K.box,hive:K.gear,lever:K.gear,bell:K.gear};for(let e of n.nodes){let[t,n,r]=e.pos,i=v[e.special]||null;if(e.kind===`step`){let a=e.at===`wall`?g(t,n,r):null;if(s)f[e.id]=s(e,a,h(t,n)??r);else if(a){let t=Math.atan2(a.n.x,a.n.z),n=a.p.clone().addScaledVector(a.n,-.01);m(Fe[{1:`wide`,2:`small`,3:`peg`}[e.cost]||`small`](l,i),n,t,`칸 ${e.id} · 체력 ${e.cost}`),f[e.id]=n.clone().addScaledVector(a.n,e.cost===1?.21:.17)}else{let a=be(t,n,(h(t,n)??r)-.01);m(Re[e.cost]?Re[e.cost](l,i):Re[2](l,i),a,l()*.6-.3,`칸 ${e.id} · 체력 ${e.cost} · 건너기`),f[e.id]=a.clone().add(new O(0,{1:.06,2:.22,3:.43}[e.cost]||.2,0))}}else if(e.kind===`shelf`){let i=h(t,n),a=i!==null&&i>r-.4?null:g(t,n,r),o=a?a.p.clone().addScaledVector(a.n,.45).add(new O(0,-.12,0)):be(t,n,(i??r)-.02),s=a?Math.atan2(a.n.x,a.n.z):0;c?c(o,s):m(ze(l),o,s,`쉼터 선반 ${e.id}`),f[e.id]=o.clone().add(new O(0,.13,0)),p[e.id]={pos:o,yaw:s}}else if(e.kind===`front`||e.kind===`top`){let i=h(t,n)??r;e.kind===`top`&&m([q(Ae(.45,.5,12,l,{side:`#8E8A80`,top:`#C9A23E`}),0,.25,0)],be(t,n,i),0,`제단`),f[e.id]=be(t,n,i+(e.kind===`top`?.52:.02))}else if(e.kind===`start`){let i=h(t,n)??r;f[e.id]=be(t,n,i+.1)}}for(let[e,t]of n.vines)f[e]&&f[t]&&m(Be(f[e],f[t],l),new O,0,`덩굴`);if(a){let e=Object.fromEntries(n.nodes.map(e=>[e.id,e.side])),t={L:[],R:[]};for(let[r,i]of n.links||[]){if(!f[r]||!f[i])continue;let n=e[i]||e[r]||`L`,o=f[r].clone().add(new O(0,.08,0)),s=f[i].clone().add(new O(0,.08,0));t[n].push(je(o,s,a,n===`L`?`#F76707`:`#1C7ED6`,4))}for(let e of[`L`,`R`])t[e].length&&(m(t[e],new O,0,`길 표시 ${e}`).castShadow=!1)}for(let e of n.bridges){let[t,n]=e.ins.map(e=>f[e]);t&&n&&m(Le(t.clone(),n.clone(),l),new O,0,`돌다리(임시: 출렁다리 모양)`)}return d.userData.stands=f,d}var He=e=>Math.min(1,Math.max(0,e)),Ue=(e,t,n)=>(n=He((n-e)/(t-e)),n*n*(3-2*n)),We=.1,Ge=.2,Ke=`#ffffff`,qe={crown:[[`Crown`,0,0]],box:[[`Box`,0,0]],hive:[[`Hive`,0,0]],lever:[[`LeverBase`,0,0],[`LeverStick`,.03,.5]],bell:[[`BellFrame`,0,0],[`BellBody`,.068,0]]},Je=.165,Ye=-.1,Xe=.85,Ze={round:{Wide:{len:.37,stand:.2},Small:{len:.3,stand:.17},Peg:{len:.38,stand:.24}},paw:{Wide:{len:.45,stand:.24,th:.133},Small:{len:.34,stand:.18,th:.099}}},Qe={round:{Wide:[`GWideBoard`,.15],Small:[`GSmallBoard`,.22],Peg:[`GStump`,.36]},paw:{Wide:[`GPawStump`,.35]}},$e=e=>e<0?0:e<.07?Ue(0,.07,e):Math.exp(-5.5*(e-.07))*Math.cos(19*(e-.07)),et=e=>e<=0?0:e<.16?-.16*Ue(0,.16,e):e<.29?-.16+1.24*((e-.16)/.13)**2:1+.08*Math.exp(-14*(e-.29))*Math.cos(38*(e-.29)),tt=e=>e<=0?1:e<.24?1-1.1*Ue(0,.24,e):-.1*Math.exp(-7*(e-.24))*Math.cos(20*(e-.24)),nt=null,rt=(e=window.FOOTHOLD_GLB||`./foothold/foothold.glb`)=>nt||=L(e).then(e=>{let t={};return e.scene.traverse(e=>{e.isMesh&&(t[e.name]=e.geometry)}),t}).catch(e=>{throw nt=null,e}),it=e=>e<.5?1-Ue(0,.5,e):-.05*Math.exp(-7*(e-.5))*Math.sin(17*(e-.5));function at(e,t,{style:n=`round`,size:r=`Wide`,kind:i=`plain`,ground:a=!1}={}){let s=n===`paw`,c=Ze[n][r],[l,u]=a?Qe[n][r]||Qe[n].Wide:[null,0],d=new o,f=new o,p=new o,m=s?a?.133:c.th:0,h=(n,r,i=`#ffffff`,a=0)=>{let o=new I(e[r],t(i));return o.castShadow=o.receiveShadow=!0,o.position.y=a,n.add(o),o};d.add(f),f.add(p);let g=null;if(a){let e=h(f,l,`#ffffff`,-u),t=(e.geometry=e.geometry.clone()).attributes.position,n=Float32Array.from({length:t.count},(e,n)=>t.getY(n));e.frustumCulled=!1;let r=0;g=e=>{if(e!==r){r=e;for(let r=0;r<n.length;r++)n[r]<.06&&t.setY(r,n[r]-e);t.needsUpdate=!0}},s&&h(p,`GPaw`)}else h(d,r+`Plate`,Ke),s?(h(f,r+`Brace`,`#ffffff`,-.045),h(p,r+`Paw`)):h(f,r+`Board`);let _=qe[i]?new o:null,v=_?Ge:We,y=a?.02:.205;if(_){for(let[e,t,n]of qe[i]){let r=h(_,e,`#ffffff`,t);r.rotation.z=-n,e===`LeverStick`&&(r.geometry=r.geometry.clone().translate(0,-.03,0))}d.add(_)}let b=s?.34:0,x=s?.006:.016,S=a?0:.055,C=0,w=0,T=e=>w-(m*b+x)*C-Math.sin(S*C)*e;function E({pull:e=0,press:t=0,take:n=-1}={}){C=t,w=a?Math.max(-.05,(Xe-u)*e):0,g?.(w);let r=1-b*t;p.scale.set(1+.08*t*!!s,r,1+.06*t*!!s),p.position.y=-m*(1-r);let i=a?1:1-He(e)*(1-(v+.1)/c.len);if(f.scale.z=i,f.position.set(0,w-x*t,a?0:c.len-e*(c.len-v)-i*c.len),f.rotation.x=S*t,_){let t=a?y:Math.max(.135,y-Math.max(0,e)*(c.len-v)),r=He(n/.9),i=.66*Math.sin(Math.min(1,r*1.9)*Math.PI/2);_.position.set(Je+-.265*Ue(.12,.6,r),T(t)+i,t),_.rotation.y=r*11,_.scale.setScalar(1-Ue(.72,1,r))}}return E(),{group:d,pose:E,size:r,ground:u,stand:a?.02:c.stand,grab:-.03,reach:a?.17:c.len+.01,edge:a?s?.17:r===`Peg`?.15:.17:v+.02,top:T,item:_,x:_?Ye:0}}var ot=e=>Math.min(1,Math.max(0,e)),st=(e,t,n)=>(n=ot((n-e)/(t-e)),n*n*(3-2*n)),ct={every:2,wind:.17,turn:.46,turns:2.5},lt=.55;function ut(e,t,n){if(e<=0)return 0;if(e<ct.wind)return-.55*st(0,1,e/ct.wind);let r=(e-ct.wind)/n;if(r<1)return-.55+(t+2*lt)*(r<.35?r*r/.35:1-(1-r)**2/.65);let i=e-ct.wind-n;return t+lt*Math.exp(-6.5*i)*Math.cos(15*i)}var dt=`varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,ft=`
varying vec3 vP; uniform vec3 uC, uW; uniform float uA, uDir, uM, uRows, uH, uFill, uThin;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  float g = fract((atan(-vP.z, vP.x) - uA) * -uDir / 6.2831853);               // 0 = 화살 끝, 뒤로 갈수록 1
  float r = (uFill > 0.5 ? length(vP.xz) / 0.74 : vP.y / uH * 0.5 + 0.5) * uRows, i = floor(r), y = abs(fract(r) - 0.5) * 2.0;
  float two = uFill > 0.5 ? fract(g * 2.0 + h1(i) * 0.25) : fract(g + h1(i + 3.0) * 0.8), len = mix(0.35, 0.98, h1(i + 9.0)) * uM;
  float line = step(y, uThin * (1.0 - two / max(len, 0.01)));
  if (uFill > 0.5) { if (uM < 0.12 || g > uM * 1.25) discard; gl_FragColor = vec4(mix(uC, uW, line * 0.85), 1.0); }
  else { if (line < 0.5 || uM < 0.05) discard; gl_FragColor = vec4(uW, 1.0); }
  #include <colorspace_fragment>
}`,pt=e=>new y({vertexShader:dt,fragmentShader:ft,side:2,uniforms:{uC:{value:new D(e.c||`#fff`)},uW:{value:new D(e.w||`#fffdf4`)},uA:{value:0},uDir:{value:e.dir},uM:{value:0},uRows:{value:e.rows},uH:{value:e.h||1},uFill:{value:+!!e.fill},uThin:{value:e.thin||.7}}}),mt=new ie([[.06,-.15],[.23,-.17],[.27,-.27],[.36,-.25],[.7,-.03],[.735,0],[.7,.03],[.36,.25],[.27,.27],[.23,.17],[.06,.15]].map(e=>new A(...e)),56),ht=null,gt=(e=window.SIGN_GLB||`./sign/sign.glb`)=>ht||=L(e).then(e=>{let t={};for(let n of[`Base`,`Safe`,`Risk`])t[n]=e.scene.getObjectByName(n).geometry;return t}).catch(e=>{throw ht=null,e});function _t(e,t,{phase:n=0}={}){let r=new o,i=new o,a=e=>{let n=new I(e,t);return n.castShadow=n.receiveShadow=!0,n};r.add(a(e.Base),i);let s=[[`Safe`,1.505,1,0,`#4fe0bb`,`#e9fff6`],[`Risk`,.915,-1,Math.PI,`#ff7a9b`,`#fff0ee`]].map(([t,n,r,s,c,l])=>{let u=new o,d=a(e[t]),f=new I(mt,pt({c,w:l,dir:r,rows:7,fill:!0,thin:.62})),p=new I(new m(.86,.8,.5,72,1,!0),pt({dir:r,rows:5,h:.25,thin:.3}));return f.castShadow=!0,f.frustumCulled=p.frustumCulled=!1,u.position.y=n,u.add(d,f,p),i.add(u),{mesh:d,sweep:f,wind:p,dir:r,a0:s}}),c=new l(new b(1,12,9),new w({color:`#fffaf0`}),10),u=new ae;c.frustumCulled=!1,r.add(c);let d=null,f=(e,t)=>{t+=n;let r=Math.floor(t/ct.every),i=ct.turns*2*Math.PI,a=ct.every-ct.wind-ct.turn,o=e=>ut(t-e*ct.every-a,i,ct.turn);return e.a0+e.dir*((r-1)*i+o(r-1)+o(r))},p=(e,t,n)=>{if(!d||t<d.t)return f(e,t);let r=d.from[n],i=(((d.side===`L`==(n===0)?Math.PI:0)-r)*e.dir%(2*Math.PI)+2*Math.PI)%(2*Math.PI);return r+e.dir*ut(t-d.t,8*Math.PI+i,.95)};function h(e){let t=0;s.forEach((n,r)=>{let i=p(n,e,r),a=(p(n,e+.004,r)-p(n,e-.004,r))/.008,o=st(9,26,Math.abs(a));n.mesh.rotation.y=i;let s=Math.min(.12,Math.abs(a)*.006);n.mesh.scale.set(1+s,1-s,1+s),n.mesh.visible=o<.75;for(let e of[n.sweep,n.wind]){e.visible=o>.05;let t=e.material.uniforms;t.uA.value=i,t.uM.value=o}t+=Math.sin(i)*Math.min(1,Math.abs(a)/20)*.02}),i.rotation.z=t;let n=d?e-d.t-ct.wind-.95:-1;if(c.visible=n>0&&n<.5,c.visible){let e=n/.5,t=1-(1-e)**3;for(let n=0;n<10;n++){let r=n*2.4,i=n%2?1.505:.915,a=(n%4<2?1:-1)*(.62+.42*t*(.6+.4*Math.sin(r*3))),o=.06*(1-e)*(.7+.5*Math.abs(Math.sin(r)));u.makeScale(o,o,o).setPosition(a,i+Math.sin(r)*(.12+.34*t),.12+.2*t*Math.cos(r)),c.setMatrixAt(n,u)}c.instanceMatrix.needsUpdate=!0}}return{group:r,update:h,reveal:(e,t)=>{d={side:e,t,from:s.map((e,n)=>p(e,t,n))}},hide:()=>{d=null},get shown(){return d?.side??null}}}var vt={pink:[`#f9d6e5`,`#fff3ee`,`#e3bfe0`,`#c8b3ec`,`#dccbf7`,`#fffdf3`],mint:[`#8be3d5`,`#c1ebf2`,`#a3b4e0`,`#c8b3ec`,`#d6c6f6`,`#fffdf0`]},yt=e=>`attribute vec3 color; varying vec3 vN, vV, vC; void main(){
  vec3 n = normalize(mat3(instanceMatrix) * normal), p = position; ${e?`p += normal * 0.045;`:``}
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vN = n; vV = cameraPosition - w.xyz; vC = color; gl_Position = projectionMatrix * viewMatrix * w; }`,bt=`varying vec3 vN, vV, vC; uniform vec3 uC[6], uSun;
void main(){
  vec3 n = normalize(vN), v = normalize(vV); float nv = clamp(dot(n, v), 0.0, 1.0), f = 1.0 - nv, w = 0.02 + fwidth(vC.r) * 0.7, l = dot(n, uSun);
  float lit = smoothstep(-0.10, 0.02, l) * smoothstep(0.42 - w, 0.42 + w, vC.r), low = smoothstep(0.35, 0.65, vC.g);
  vec3 top = mix(uC[0], uC[1], smoothstep(0.25, 0.95, f) * 0.9 + 0.25 * smoothstep(0.2, -0.6, n.y)), dark = mix(uC[2], mix(uC[3], uC[4], smoothstep(0.3, 0.9, f)), max(low, smoothstep(0.1, -0.7, n.y)));
  vec3 c = mix(dark, top, lit); c = mix(c, uC[5], smoothstep(0.54, 0.92, f) * 0.95);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,xt=`varying vec3 vN, vV, vC; uniform vec3 uC[6]; void main(){ float nv = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC[5], 0.55 * smoothstep(0.0, 0.42, nv)); 
  #include <colorspace_fragment>
}`,St=null,Ct=(e=window.CLOUD_GLB||`./cloud/cloud.glb`)=>St||=L(e).then(e=>[0,1,2,3].map(t=>e.scene.getObjectByName(`Cloud`+t).geometry)).catch(e=>{throw St=null,e});function wt(e,t,{pal:n=`pink`,sun:r=new O(-.3,.86,.42)}={}){let i=new o,a={value:vt[n].map(e=>new D(e))},s={value:r.clone().normalize()},c=[],u=e.map(()=>0);for(let e of t)c.push([e.kind,u[e.kind]++]);let d=new y({vertexShader:yt(!1),fragmentShader:bt,uniforms:{uC:a,uSun:s}}),f=new y({vertexShader:yt(!0),fragmentShader:xt,uniforms:{uC:a},side:1,transparent:!0,depthWrite:!1}),p=e.map((e,t)=>[d,f].map((n,r)=>{let a=new l(e,n,Math.max(1,u[t]));return a.count=u[t],a.frustumCulled=!1,a.castShadow=!r,a.renderOrder=r?3:0,i.add(a),a})),m=new ae,h=new _,g=new O,v=new O,b=new O(0,1,0);return{group:i,set(e,t,n,r,i,a=0,o=0){let[s,l]=c[e];m.compose(g.set(t,n,r),h.setFromAxisAngle(b,a),v.set(i*(1+o*.4),i*(1-o),i*(1+o*.4)));for(let e of p[s])e.setMatrixAt(l,m)},flush(){for(let e of p)for(let t of e)t.instanceMatrix.needsUpdate=!0}}}var X=(e=0,t=0,n=0)=>new O(e,t,n),Tt=e=>Math.min(1,Math.max(0,e)),Et=e=>(e=Tt(e),e*e*(3-2*e)),Dt=e=>1+2.2*(e-1)**3+1.2*(e-1)**2,Ot=e=>{let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}},kt={1:`Wide`,2:`Small`,3:`Peg`},At=.2,jt=.34,Mt=.6,Nt=.75,Pt=.45;function Ft({scene:e,look:n,terrain:r,high:i,geo:a,signGeo:s,cloudGeo:c,pal:u,data:d,route:f}){let p={},m=e=>p[e]||=n.plainMaterial(e,{vertexColors:!0}),h=new j,g={},_={},v=Ot(77+d.layout*13+(d.luck===`R`?7:0)),y=new ae,x=X(),S=X(),C=(e,t=m(`#ffffff`))=>{let n=new I(e,t);return n.castShadow=n.receiveShadow=!0,n},T=0;function E(t,n,i){let o=t.special||`plain`,s=at(a,m,{size:t.special?`Wide`:kt[t.cost]||`Small`,kind:o,ground:!n}),c=s.group;if(n){let e=X(n.n.z,0,-n.n.x),t=0,i=[0,0];[-.22,.22].forEach((t,a)=>{h.set(n.p.clone().addScaledVector(e,t).addScaledVector(n.n,.8).add(X(0,-.08,0)),n.n.clone().negate()),h.far=1.6;let o=h.intersectObjects(r,!0)[0];i[a]=o?.8-o.distance:0}),t=Math.min(.25,Math.max(0,...i)),c.position.copy(n.p).addScaledVector(n.n,t-.02),c.rotation.y=Math.atan2(n.n.x,n.n.z)-Math.atan2(Tt((i[1]-i[0])/2+.5)-.5,.44)*.5}else c.position.set(t.pos[0],i+s.ground-.01+(t.lift||0),-t.pos[1]),c.rotation.y=v()*.5-.25;return c.updateMatrixWorld(!0),e.add(c),g[t.id]={f:s,wall:!!n,cost:t.cost,pull0:-99,push0:-98,press0:-99,off0:-99,load:0,busy:0,take0:-99,taken:!1,kind:o},_[t.id]=c.localToWorld(X(s.x,0,s.stand))}function D(t,n){let r=new o,i=C(a.PadBase),s=C(a.GPaw);i.scale.set(2.2,1.5,1.62),i.position.y=.04,s.scale.set(.8,.55,.8),s.position.set(.36,.20315,.02),r.add(i,s);for(let e of[-.42,.42]){let t=C(a.GPawStump);t.scale.set(.5,.8,.5),t.position.set(e,-.13,0),r.add(t)}r.position.copy(t),r.rotation.y=n,e.add(r)}let O=(e,t)=>{e.busy=Math.max(e.busy,T+t)};function k(e){let t=T-e.press0,n=e.push0<e.pull0?et(T-e.pull0):e.wall?tt(T-e.push0):it(T-e.push0),r=e.load?.16*Tt(t/.1)+$e(t)*.85:$e(T-e.off0)*-.5;e.f.pose({pull:e.push0<-90&&e.pull0<-90?0:n,press:r,take:e.taken?Math.min(2,T-e.take0):-1}),e.taken&&e.f.item&&T-e.take0>.95&&(e.f.item.visible=!1)}function A(e,t){let n=g[e];n&&(t?(n.load++,n.press0=T):n.load&&(n.load--,n.load||(n.off0=T)),O(n,1.4))}let te=e=>{let t=g[e];t.pull0=T,O(t,1e6)},ne=e=>{let t=g[e];t.push0=T,t.busy=T+2},M=e=>{let t=g[e];return t?t.f.top(t.f.stand):0},N=(e,t)=>{let{f:n,wall:r}=g[e];return n.group.localToWorld(X(n.x,n.grab+(r?0:n.top(0)),t||!r?n.edge:n.reach))},re=e=>{let{f:t}=g[e];return t.group.localToWorld(X(t.x,t.top(t.stand),t.stand))},P={};function F(e,t){if(P[e])return P[e];let n=g[e],r=_[t],i=_[e];return!n||!r?null:P[e]=n.wall&&i.y-r.y>.8?ie(n,i.y-r.y):oe(r,i)}function ie(t,n){let{f:i}=t,s=i.group.localToWorld(X(i.x+.12,.02,i.reach+.015));h.set(s.clone().add(X(0,-.1,0)),X(0,-1,0)),h.far=n+.4;let c=h.intersectObjects(r,!0)[0],l=Math.max(.6,Math.min(n+.05,c?c.distance+.05:9)),u=Math.max(3,Math.round(l/At)),d=l/(u*At),f=new o,p=Array.from({length:u},()=>{let e=C(a.RopeSeg);return e.scale.y=d,f.add(e),e}),m=X(0,0,1).transformDirection(i.group.matrixWorld);e.add(f);let g={type:`rope`,t0:T,busy:T+2.6,tip:s,len:l,hold:null,at:e=>{let t=Tt((T-g.t0)/Mt),n=Math.exp(-2.4*Math.max(0,T-g.t0-Mt*.8))*Math.sin((T-g.t0)*9)*.22*t,r=e/l;return x.copy(s).add(S.set(n*r*r,-e,0)).addScaledVector(m,.05+.1*r*r*Math.sin(t*3.14)).clone()},draw(){let e=Tt((T-g.t0)/Mt),t=e<.75?(e/.75)**1.7:1+.05*Math.sin((e-.75)/.25*Math.PI),n=g.at(0);p.forEach((e,r)=>{let i=g.at(Math.min(t,1)*(r+1)*d*At);e.position.copy(n),e.quaternion.setFromUnitVectors(S.set(0,-1,0),x.copy(i).sub(n).normalize()),e.scale.y=Math.max(.05,i.distanceTo(n)/At),n=i})}};return g}function oe(t,n){let r=t.clone().add(X(0,.01,0)),s=n.clone().add(X(0,.01,0)).clone().sub(r),c=Math.hypot(s.x,s.z)||.1,l=Array.from({length:33},(e,t)=>{let n=t/32,a=i(r.x+s.x*n,r.z+s.z*n);return t===0||t===32||a<-2?0:Math.max(.02*Math.sin(Math.PI*n),Math.min(2,a+.09-(r.y+s.y*n)))}),u=[0];for(let e=1;e<=32;e++){for(;u.length>1;){let[t,n]=u.slice(-2);if((l[n]-l[t])*(e-t)<=(l[e]-l[t])*(n-t))u.pop();else break}u.push(e)}let d=l.map((e,t)=>{let n=Math.max(1,u.findIndex(e=>e>=t)),r=u[n-1],i=u[n];return l[r]+(l[i]-l[r])*(t-r)/(i-r)});for(let e=0;e<5;e++)d=d.map((e,t)=>t===0||t===32?0:(d[t-1]+e*2+d[t+1])/4);let f=e=>{let t=Math.min(31.999999,Math.max(0,e*32)),n=Math.floor(t);return X(r.x+s.x*e,r.y+s.y*e+d[n]+(d[n+1]-d[n])*(t-n),r.z+s.z*e)},p=Math.max(3,Math.round(Math.hypot(c,s.y)/jt)),m=new o,h=Math.atan2(-s.z,s.x),g=Array.from({length:p},()=>{let e=C(a.Fold);return m.add(e),e});e.add(m);let _={type:`span`,t0:T,busy:T+1.6,at:f,len:c,draw(){let e=Tt((T-_.t0)/Nt),t=Math.max(.04,e<1?Dt(e):1),n=.5*jt*Math.sqrt(Math.max(0,1-Math.min(1,t)**2)),r=e=>{let r=f(1-e/p*Math.min(t,1));return r.y+=(e%2?-n:n)-n,r},i=r(0);g.forEach((e,t)=>{let n=r(t+1);x.copy(n).sub(i);let a=x.length();e.position.copy(i).addScaledVector(x,.5),e.rotation.set(0,h,Math.atan2(-x.y*1,Math.hypot(x.x,x.z)),`YXZ`),e.scale.set(a/jt,1,1),i=n})}};return _}let se=[];function L(t){let n=m(`#ffffff`);se=f.forks.map(r=>{let a=_t(s,n,{phase:r.i*.63}),o=r.ways.map(e=>_[e.cells[0]].x),c=r.i===0,l=t[r.at];if(a.group.scale.setScalar(c?.95:.6),c){let e=_[r.at].clone().add(X(.15,0,-.95));e.y=i(e.x,e.z),a.group.position.copy(e)}else{let e=[-.52,.52].map(e=>X(e,.1,.02).applyAxisAngle(X(0,1,0),l.yaw).add(l.pos)),t=e=>Math.min(...r.ways.map(t=>e.distanceTo(_[t.cells[0]])));a.group.position.copy(t(e[0])>t(e[1])?e[0]:e[1])}e.add(a.group);let u=r.ways.findIndex(e=>e.type===`luck`);return{s:a,i:r.i,side:o[u]<o[1-u]?`L`:`R`}})}let ce=e=>{for(let t of se)e.has(t.i)&&!t.s.shown&&t.s.reveal(t.side,T)},le=[],R={},z=new Set,B=null;function V(t){for(let e of t)z.add(e);let n=d.nodes.filter(e=>_[e.id]&&!t.has(e.id)).map(e=>_[e.id].clone().add(X(0,.2,0))).concat(d.links.filter(([e,n])=>!t.has(e)&&!t.has(n)&&_[e]&&_[n]).map(([e,t])=>_[e].clone().lerp(_[t],.5)),se.flatMap(e=>[.4,1].map(t=>e.s.group.position.clone().add(X(0,1.75*t*e.s.group.scale.y,0))))),r=(e,t)=>{for(let t=0;t<24&&i(e.x,e.z)>e.y-.1;t++)e.z+=.08;return e.z+=.22*t,e},a=e=>Math.min(...n.map(t=>e.z>t.z?Math.min(...[0,.35,.75].map(n=>Math.hypot(e.x-t.x,e.y-t.y-n*(e.z-t.z)))):t.distanceTo(e)));for(let e of f.forks)e.ways.forEach((n,i)=>{let o=n.cells.filter(e=>t.has(e));if(!o.length)return;let s=`${e.i}-${i}`,c=[_[n.cells[n.cells.indexOf(o[0])-1]],...o.map(e=>_[e])],l=e.rejoin??f.main[n.side]?.[4];_[l]&&c.push(_[l]);let u=X();o.forEach(e=>{u.add(_[e]),R[e]=s}),R[s]=u.divideScalar(o.length);let d=e=>o.reduce((t,n)=>_[n].distanceTo(e)<_[t].distanceTo(e)?n:t),p=(e,t,n)=>le.push({p:e,r:t,r1:t,from:t,id:d(e),must:n,kind:Math.floor(v()*4),yaw:(v()-.5)*.9,k:v()*6.28,t0:-1,to:X()});for(let e of o)p(_[e].clone().add(X((v()-.5)*.1,.1,.14)),Math.min(1.15,Math.max(.66,a(_[e])-.15)),!0);let m=[];for(let e=0;e<260;e++){let e=1+Math.floor(v()*(c.length-1)),t=r(c[e-1].clone().lerp(c[e],v()).add(X((v()-.5)*3,(v()-.42)*1.9,(v()-.35)*.4)),1),n=Math.min(1.2+v()*.55,(a(t)-.32)/.95);n>=.6&&m.push([t,n])}for(let[e,t]of m.sort((e,t)=>t[1]-e[1]))le.some(n=>n.p.distanceTo(e)<(n.r+t)*.47)||p(e,t,!1)});B=wt(c,le,{pal:u}),e.add(B.group)}function ue(e){let t=!1;for(let n of[...z])if(!e.has(n)){z.delete(n),t=!0;let e=_[n];for(let t of le){if(t.gone)continue;let r=t.must&&z.has(t.id),i=t.p.distanceTo(e),a=t.r1*.95+.35;if(t.id!==n&&i>=a)continue;let o=x.copy(t.p).sub(e).setZ(0);if(o.lengthSq()<.02&&o.set(v()-.5,.5,0),o.normalize(),t.from=t.r1,t.t0=T+i*.12,t.id===n)t.gone=!0,t.r1=0,t.to.copy(o).multiplyScalar(.8).setZ(.35);else if(r)t.r1=Math.max(.6,Math.min(t.r1,(i-.2)/.95));else{let e=Math.min(.5,a-i);t.to.copy(o).multiplyScalar(e),t.r1=Math.min(t.r1,(i+e-.35)/.95),t.r1<.5&&(t.gone=!0,t.r1=0)}}}return t&&fe(),t}let H=e=>R[R[e]]?.clone().add(X(0,.1,.9)),U=null,de=[];function fe(){if(!U){for(let[e,t]of d.links){let n=_[e],r=_[t];if(!n||!r)continue;let i=n.distanceTo(r),a=Math.max(2,Math.round(i/.3));for(let o=1;o<a;o++){let s=o/a;s*i<.4||(1-s)*i<.25||de.push({a:e,b:t,p:n.clone().lerp(r,s).add(X(0,.06,.12+.25*Math.sin(Math.PI*s)))})}}U=new l(new b(.045,8,6),new w({color:`#fff4da`}),de.length),U.frustumCulled=!1,e.add(U)}de.forEach((e,t)=>{let n=z.has(e.a)||z.has(e.b)?0:1;U.setMatrixAt(t,y.makeScale(n,n,n).setPosition(e.p))}),U.instanceMatrix.needsUpdate=!0}let W={},pe=t=>{let n=g[t];if(W[t]||n?.kind===`crown`&&!n.taken)return;let r=C(a.Crown);r.scale.setScalar(1.15),e.add(r),W[t]=r},me=t=>{W[t]?(e.remove(W[t]),delete W[t]):g[t]?.kind===`crown`&&(g[t].taken=!0,g[t].take0=T,O(g[t],1.3))},G=C(new ee(.05,.24,6,14).rotateZ(Math.PI/2),new t({color:`#4f8a3a`}));G.visible=!1,e.add(G);let he=-9,ge=null,_e=e=>{he=T,ge=_[e].clone().add(X(.05,.05,.12))};function ve(e,t=null,n=[]){let r=Math.min(.1,Math.max(0,e-T));T=e;for(let e in g){let t=g[e];T<=t.busy?k(t):t.still||=(k(t),!0),T<=t.busy&&(t.still=!1)}for(let e in P){let t=P[e];t&&T<=t.busy&&t.draw()}for(let e of se)e.s.update(T);B&&(le.forEach((e,i)=>{let a=1;if(t&&!e.gone&&!(e.must&&z.has(e.id)))for(let r of n){x.copy(r).sub(t);let n=x.length(),i=S.copy(e.p).sub(t).dot(x)/(n*n);if(i>0&&i<1.02&&S.copy(t).addScaledVector(x,i).distanceTo(e.p)<e.r1*.9+.3){a=0;break}}e.see=(e.see??1)+(a-(e.see??1))*(1-Math.exp(-r*7));let o=e.t0<0?0:Tt((T-e.t0)/.75),s=Et(o),c=e.t0<0?e.r1:e.from+(e.r1-e.from)*(e.gone?Tt((o-.18)/.82)**1.6:s),l=.16*Math.sin(Math.PI*Tt(o*2.2))+.025*Math.sin(T*1.1+e.k);B.set(i,e.p.x+e.to.x*s,e.p.y+e.to.y*s+.03*Math.sin(T*.7+e.k*2),e.p.z+e.to.z*s,Math.max(1e-4,c*e.see),e.yaw,l)}),B.flush());for(let e in W)W[e].position.copy(_[e]).add(x.set(.02,.2+.03*Math.sin(T*2.2+ +e),.05)),W[e].rotation.y=T*1.6;let i=T-he;if(G.visible=i>=0&&i<1.5,G.visible){let e=Dt(Tt(i/.16)),t=Math.max(0,i-.45);G.scale.setScalar(Math.max(.01,e)),G.position.copy(ge).add(x.set(.9*t,1.6*t-5.5*t*t,.9*t)),G.rotation.set(t*9,.4+Math.sin(i*30)*.2*(i<.45),t*5)}}return{step:E,shelf:D,F:g,stands:_,load:A,sink:te,out:ne,lift:M,edge:N,top:re,gift:F,plant:L,setSigns:ce,get signs(){return se},brew:V,setFog:ue,cloudAt:H,hidden:z,dots:fe,addCrown:pe,takeCrown:me,scare:_e,update:ve,puffs:le,gifts:P}}var It=(e,t,n)=>new O(e,n,-t),Z=(e,t,n)=>new O(e,t,n),Q=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),Lt=e=>(e=Q(e),e*e*(3-2*e)),$=(e,t,n)=>e+(t-e)*n,Rt=.55,zt=It(0,Math.sin(Math.PI/3),-Math.cos(Math.PI/3)).normalize(),Bt=null,Vt=e=>Bt||=Ht(e).catch(e=>{throw Bt=null,e});async function Ht(e){let t=`./island/`,n=await(await fetch(t+`island-slice.json`)).json(),r=de(n,{smooth:!0}),i=r.uniforms,a=new F,s=[`rock`,`grass`,`dirt`,`sand`],c=async n=>{let r=await a.loadAsync(t+`tex/`+n);return r.wrapS=r.wrapT=f,r.anisotropy=Math.min(8,e.capabilities.getMaxAnisotropy()),r},[l,u,d,m]=await Promise.all([Promise.all(s.map(e=>c(e+`_c.jpg`))),Promise.all(s.map(e=>c(e+`_n.jpg`))),L(window.ISLAND_GLB_ORIG||t+`island-slice-orig.glb`),a.loadAsync(t+n.shore.file)]);r.setTerrainTex({c:l,n:u},[2,2,2,2]),i.uIslMode.value=0,i.uIslCrev.value.x=1,i.uIslStoneCrev.value=.5,i.uRimOn.value=0,i.uRimDetail.value=0,i.uTxMix.value=1,i.uTxLine.value=1,i.uTxPaint.value=1,i.uTxStrataOn.value=1,r.setRockTone(`video`),r.setGrassTone(`video`);let h=new o,g=W(d.scene.getObjectByName(`Island`).geometry,n.P.STEEP,[0,80],{edge:!0,reliefR:.9,reliefSmooth:10,lines:{view:zt.toArray()}}),_=r.texMaterial(),v=new o;for(let e of[g.rock,g.ground]){let t=new I(e,_);t.castShadow=t.receiveShadow=!0,v.add(t)}r.setLineTex(g.linePack),h.add(v);for(let[e,t]of[[`Waterfall`,null],[`FaceHoles`,`#3A2C3C`],[`Stone`,`#A8949C`]]){let n=d.scene.getObjectByName(e);if(!n)continue;let i=n.geometry.index?n.geometry.toNonIndexed():n.geometry;i.computeVertexNormals();let a=new I(i,t?r.plainMaterial(t):r.fallMaterial());n.updateWorldMatrix(!0,!1),a.applyMatrix4(n.matrixWorld),a.castShadow=a.receiveShadow=!!t,h.add(a)}let y=new I(new p(700,700).rotateX(-Math.PI/2),r.seaMaterial(`#8FD1E6`,m,n.shore));y.position.y=n.shore.seaZ,y.receiveShadow=!0,h.add(y),h.updateMatrixWorld(!0);let b=ye(r,he(e,r,v),v.children[1]);return b&&h.add(b),{look:r,meta:n,group:h,terrain:v,high:Ut(v)}}function Ut(e){let t=.25,n=new Float32Array(74368).fill(-3),r=Z(),i=Z(),a=Z();for(let o of e.children){let e=o.geometry.attributes.position,s=o.geometry.index,c=s?s.count:e.count;for(let o=0;o<c;o+=3){let c=(t,n)=>t.fromBufferAttribute(e,s?s.getX(o+n):o+n);c(r,0),c(i,1),c(a,2);let l=(i.z-a.z)*(r.x-a.x)+(a.x-i.x)*(r.z-a.z);if(!(Math.abs(l)<1e-10))for(let e=Math.max(0,Math.ceil((Math.min(r.z,i.z,a.z)- -27)/t));e<=Math.min(223,(Math.max(r.z,i.z,a.z)- -27)/t);e++)for(let o=Math.max(0,Math.ceil((Math.min(r.x,i.x,a.x)- -41)/t));o<=Math.min(331,(Math.max(r.x,i.x,a.x)- -41)/t);o++){let s=-41+o*t,c=-27+e*t,u=((i.z-a.z)*(s-a.x)+(a.x-i.x)*(c-a.z))/l,d=((a.z-r.z)*(s-a.x)+(r.x-a.x)*(c-a.z))/l;if(u>=-1e-6&&d>=-1e-6&&u+d<=1+1e-6){let t=u*r.y+d*i.y+(1-u-d)*a.y;t>n[e*332+o]&&(n[e*332+o]=t)}}}}return(e,r)=>{let i=Math.round((e- -41)/t),a=Math.round((r- -27)/t);return i<0||a<0||i>=332||a>=224?-3:n[a*332+i]}}var Wt=.74,Gt=(()=>{let e=new a;e.moveTo(-40,-6);for(let[t,n]of[[-47,40],[-22,21],[0,53],[22,21],[47,40],[40,-6]])e.lineTo(t,n);return e.quadraticCurveTo(0,-16,-40,-6),e})(),Kt=new d(Gt,{depth:16,bevelEnabled:!0,bevelSize:4,bevelThickness:4,bevelSegments:2,curveSegments:6}).translate(0,0,-8).scale(.0036,.0036,.0036);async function qt(n,i,a,s,l){let[u,d,f,p]=await Promise.all([Vt(n),rt(),gt(`./sign/sign-low.glb`),Ct()]),{look:m,meta:h}=u,y=new g,x=new c(30,16/9,.3,600),S=ce();for(let[e,t]of[[`uSkyTL`,`#b4d8ea`],[`uSkyTR`,`#c3dfec`],[`uSkyHL`,`#f3efe0`],[`uSkyHR`,`#fbf0dc`],[`uSunGlow`,`#1c160c`]])S[e].value.set(t);S.uOrtho.value=0,S.uHorizon.value=.5;let C=It(...h.toSun).normalize(),w=new ne(16777215,1);w.castShadow=!0,w.shadow.mapSize.setScalar(navigator.maxTouchPoints>0?2048:4096),w.shadow.radius=2.5,w.shadow.bias=-3e-4,w.shadow.normalBias=.03,y.add(w,w.target,le(S),u.group,new v(`#ffffff`,`#e9cfa0`,2.2));let T=await(await fetch(`./board/board-${a.length}-${a.layout}-${a.luck}.json`)).json(),E=Ft({scene:y,look:m,terrain:[u.terrain],high:u.high,geo:d,signGeo:f,cloudGeo:p,pal:new URLSearchParams(location.search).get(`cloud`)||`pink`,data:T,route:a}),ee=Ve(m.plainMaterial(`#ffffff`,{vertexColors:!0}),[u.terrain],T,{step:E.step,shelf:E.shelf});y.add(ee);let D=Object.assign(E.stands,ee.userData.stands),O=a.nodes;for(let e of T.bridges){let[t,n]=e.ins.map(e=>D[e]);D[e.node]=t.clone().add(n).multiplyScalar(.5).add(Z(0,-.07*t.distanceTo(n)-.02,0))}let k=e=>D[e].clone();E.dots(),E.plant(ee.userData.spots);let A=new r({color:`#ffcf33`,emissive:`#8a5200`,emissiveIntensity:.5,roughness:.45}),te=e=>new t({color:e}),j=new I(new e(.24),te(`#8d8378`));j.castShadow=!0,j.visible=!1,y.add(j);let M=new I(new b(.13,14,10),te(`#d9534f`));M.visible=!1,y.add(M);let N=new Set,P=l(),F=(e,t)=>new Promise(n=>N.add({t0:P,d:e,fn:t,ok:n})),ie=e=>F(e,()=>{}),ae=(()=>{let e=s[0].doll.object;return s[0].doll.poseMix([[`Idle_Loop`,0,1]]),e.position.set(0,0,0),e.scale.setScalar(1),e.rotation.set(0,0,0),e.updateMatrixWorld(!0),Rt/new re().setFromObject(e,!0).getSize(Z()).y})(),oe=new b(1,10,8),se=new t({color:`#fff3dc`,emissive:`#b9a68a`,emissiveIntensity:.4}),L=s.map(({doll:e,slot:t,color:n},r)=>{let a=document.createElement(`div`);a.className=`bpin`,a.style.background=n,a.innerHTML=R(`${t+1}P`),i.querySelector(`#bpins`).append(a);let s=new o;return s.add(e.object),e.object.position.set(0,0,0),e.object.rotation.set(0,0,0),e.object.scale.setScalar(1),y.add(s),{i:r,slot:t,doll:e,root:s,pin:a,pos:Z(),node:null,yaw:0,tilt:0,q:0,qT:-9,amp:0,mix:null,arms:0,dizzy:0,foot:null}}),z=(e,t)=>{e.foot!==t&&(e.foot!=null&&E.load(e.foot,!1),e.foot=t!=null&&E.F[t]?t:null,e.foot!=null&&E.load(e.foot,!0))},B=(e,t)=>{let n=L.filter(n=>n===e||n.node===t),r=n.indexOf(e),i={shelf:.3,start:.42,front:.42,top:0}[O[t].kind]??.24;return k(t).add(Z((r-(n.length-1)/2)*i,0,0))},V=()=>{for(let e of L)if(e.node!=null&&!e.busy){let t=B(e,e.node);if(t.distanceTo(e.pos)>.01){let n=e.pos.clone();F(.25,r=>{e.busy||e.pos.lerpVectors(n,t,Lt(r))})}}},ue=(e,t)=>{let n=L[e];n.node=t,z(n,t),L.forEach(e=>{e.node===t&&e.pos.copy(B(e,t))})};function H(e,t=7,n=.34){for(let r=0;r<t;r++){let i=new I(oe,se),a=r/t*6.283;y.add(i),F(.45,t=>{let r=1-(1-t)**3;i.position.set(e.x+Math.cos(a)*n*r,e.y+.05+.1*t,e.z+Math.sin(a)*n*.7*r+.04),i.scale.setScalar(.075*(1-t)+.001)}).then(()=>y.remove(i))}}let U=(e,t=.32)=>{e.qT=P,e.amp=t};async function de(e,t,{high:n=.35,how:r=null}={}){if(r===`trap`&&E.F[t])return _e(e,t);if(r===`gift`&&E.F[t]){let n=E.gift(t,L[e].node);if(n)return n.type===`rope`?ve(e,t,n):ye(e,t,n)}let i=L[e],a=i.pos.clone();i.busy=!0,i.node=t,await W(i,a,B(i,t),n),await pe(i,t)}async function fe(e,t=0){await F(.13,n=>{e.q=.28*n,e.mix=[[`Jump_Start`,.3+n*.2,n],[`Idle_Loop`,P,1-n]],e.yaw=t*n}),z(e,null)}async function W(e,t,n,r,{arms:i=.7,fast:a=1,up:o=!1}={}){let s=n.y-t.y,c=t.distanceTo(n),l=Math.max(t.y,n.y)+r,u=Math.sqrt(l-t.y),d=u/(u+Math.sqrt(l-n.y)),f=Q((n.x-t.x)*1.2,-.9,.9);await fe(e,f),await F((.34+.11*c+Math.max(0,s)*.05)*a,r=>{let a=r<d?l-(l-t.y)*(1-r/d)**2:l-(l-n.y)*((r-d)/(1-d))**2;e.pos.set($(t.x,n.x,Lt(r)*.4+r*.6),a,$(t.z,n.z,r)+.3*Math.sin(Math.PI*r)*Q(c)),e.q=-.16*Math.sin(Math.PI*r),e.mix=[[`Jump_Loop`,r*.5,1]],e.yaw=f*(1-r*.6),e.arms=o?Lt(r*1.6):i*Math.sin(Math.PI*r)}),e.q=0}async function pe(e,t){let n=e.yaw;e.q=e.arms=e.tilt=0,z(e,t),U(e),H(e.pos),V(),await F(.17,t=>{e.mix=[[`Jump_Land`,.05+t*.24,1-t],[`Idle_Loop`,P,t]],e.yaw=n*(1-t)}),e.mix=null,e.yaw=0,e.busy=!1}let me=(e,t)=>E.edge(e,t).add(Z(0,-.3905,.1)),G=e=>F(Pt,(t,n)=>{let r=Q(n/.24);e.pos.y=e.y0+.09*Math.sin(Math.PI*r),e.q=-.2*Math.exp(-6*n)*Math.cos(n*18)}),he=(e,t,n)=>{let r=n*1.75%1;e.pos.copy(t).y+=.13*Math.sin(Math.PI*r)**2*Q(n/.3)-.05*Q(n/.1),e.arms=1,e.tilt=.2*Math.exp(-2*n)*Math.sin(n*9)+.07*Math.sin(n*11),e.q=-.14*Math.sin(Math.PI*r)**2,e.mix=[[`Swim_Idle_Loop`,n*2.6,1]]};async function ge(e,t,n=.45){let r=e.pos.clone();await F(n,n=>{let i=E.top(t);e.pos.set($(r.x,i.x,n),$(r.y,i.y,n)+.32*Math.sin(Math.PI*n)*(1-n*.4),$(r.z,i.z,n)+.1*Math.sin(Math.PI*n)),e.arms=1-n,e.tilt=0,e.q=-.12*Math.sin(Math.PI*n),e.mix=[[`Jump_Loop`,n*.5,1]]})}async function _e(e,t){let n=L[e],r=E.F[t];n.busy=!0,n.y0=n.pos.y,E.sink(t),H(r.wall?E.stands[t]:E.stands[t].clone().add(K.set(0,-.2,0)),8,.4),await G(n),await F(.12,()=>{}),n.node=t,await W(n,n.pos.clone(),me(t,!0),.3,{up:!0,fast:.8}),U(n,.15);let i=n.pos.clone();await F(1.35,(e,t)=>he(n,i,t)),r.wall&&ie(.05).then(()=>E.out(t)),await ge(n,t),n.pos.copy(k(t)),await pe(n,t),r.wall||(await ie(.12),E.out(t),n.busy=!0,await ie(.5),U(n,.22),H(n.pos),await ie(.25),n.busy=!1)}async function ve(e,t,n){let r=L[e];r.busy=!0,r.y0=r.pos.y,P-n.t0<.1&&await F(Mt+.25,e=>{r.q=e>.6?-.06*Math.sin((e-.6)/.4*Math.PI):0}),r.node=t;let i=Q(n.tip.y-r.pos.y-.45,.45,n.len-.12),a=e=>n.at(e).add(De.set(0,-.55*.74,.12));await W(r,r.pos.clone(),a(i),.12,{up:!0,fast:.8});let o=Math.max(.5,(i-.1)*.62);await F(o,(e,t)=>{let n=Math.max(2,Math.round((i-.1)/.3)),o=e*n,s=Math.floor(o),c=Math.min(1,s/n+Lt((o-s)*1.5)/n);r.pos.copy(a($(i,.1,c))),r.arms=1,r.yaw=Math.PI,r.tilt=.12*Math.sin(o*Math.PI),r.q=-.1*Math.sin(Math.PI*Q((o-s)*1.5)),r.mix=[[`Swim_Idle_Loop`,t*2.6,1]]}),await ge(r,t,.4),r.yaw=0,r.pos.copy(k(t)),await pe(r,t)}async function ye(e,t,n){let r=L[e];r.busy=!0,r.y0=r.pos.y,P-n.t0<.1&&await ie(Nt+.2);let i=n.at(0),a=n.at(1),o=Math.atan2(a.x-i.x,a.z-i.z),s=r.pos.clone();z(r,null),r.node=t,await F(Math.max(.7,n.len*.42),(e,t)=>{r.pos.copy(n.at(e)),r.pos.lerp(s,Math.max(0,1-t/.15)),r.pos.y+=.035*Math.abs(Math.sin(t*11)),r.yaw=o*Q(t/.15)*Q((1-e)/.12),r.mix=[[`Walk_Loop`,t*1.5,1]]}),r.mix=null,r.pos.copy(k(t)),await pe(r,t)}async function be(e,t,n,{hang:r=1.1,how:i=null}={}){let a=L[e],o=E.F[t],s=i===`trap`&&o,c=o?null:k(t).add(Z(0,-.5225,.16));if(a.busy=!0,r){s&&(a.y0=a.pos.y,E.sink(t),await G(a),await ie(.12));let e=c||me(t,!!s);await W(a,a.pos.clone(),e,.25,{up:!0,fast:.85}),await F(r,(t,n)=>{he(a,e,n),a.pos.y-=.1*Lt((t-.75)*4)}),s&&ie(.35).then(()=>E.out(t))}else if(r===0){let e=a.pos.clone();await F(.5,t=>{t>=.4&&z(a,null),a.pos.copy(e).y+=t<.4?0:.5*Math.sin((t-.4)/.6*Math.PI/2),a.mix=t<.4?[[`Idle_Loop`,.4,1]]:[[`Jump_Loop`,t*.5,1]],a.arms=t<.4?0:1})}z(a,null),a.tilt=0,a.node=n;let l=a.pos.clone(),u=B(a,n);await F(.4+.09*l.distanceTo(u),e=>{a.pos.set($(l.x,u.x,e),$(l.y,u.y,e*e),$(l.z,u.z,e)+.5*Math.sin(Math.PI*e)),a.mix=[[`Hit_Knockback`,$(.05,.3,e),1]],a.arms=1-e,a.tilt=-.7*Math.sin(Math.PI*e)}),a.arms=a.tilt=0,U(a,.5),H(a.pos,10,.5),je=P,z(a,n),V(),await F(1,e=>{a.dizzy=1,a.mix=[[`Hit_Knockback`,$(.3,.82,Lt(e*2.5)),1]]}),await F(1.2,(e,t)=>{a.dizzy=1-e,a.mix=[[`Hit_Knockback`,.82,Q(1-t/.2)],[`LayToIdle`,t*1.25,Q(t/.2)]]}),a.dizzy=0,a.mix=null,a.q=0,a.busy=!1}async function xe(e,t){let n=L[e].pos.clone().add(Z(0,.4,0)),r=L[t];M.visible=!0,await F(.5+n.distanceTo(r.pos)*.05,e=>{M.position.lerpVectors(n,K.copy(r.pos).add(De.set(0,.3,0)),e),M.position.y+=Math.sin(Math.PI*e)*1.2,M.rotation.x=e*12}),M.visible=!1,U(r,.4),H(r.pos)}async function Se(e,t,n){let r=L[e],i=r.pos.clone(),a=null;j.visible=!0,r.busy=!0;let o=e=>{if(a==null)return;let t=Q((e-a)/.22);r.pos.copy(i).add(K.set(.42*Lt(t),.22*Math.sin(Math.PI*t),0))};if(await F(t,(e,t)=>{a==null&&n()&&(a=t),o(t),j.position.copy(i).add(De.set(0,.4+6*(1-e*e),.05)),j.rotation.set(e*5,e*3,0)}),a==null&&n()&&(a=t),je=P,H(i,9,.5),await F(.7,(e,n)=>{o(t+n),j.position.copy(i).add(De.set(-.7*e,.4+1.2*e-7*e*e,.05+1.6*e)),j.rotation.x+=.1,a==null&&n>.05&&(j.visible=e<1)}),j.visible=!1,a!=null){let e=r.pos.clone();await F(.25,t=>{r.pos.lerpVectors(e,i,Lt(t))})}return r.busy=!1,V(),a!=null}function Ce(e,t,n){let r=[L[e],L[t]],i=k(n),a=!0;return r.forEach(e=>{e.busy=!0}),(async()=>{for(;a;)await F(.16,e=>{a&&r.forEach((t,n)=>{let r=n?1:-1;t.pos.copy(i).add(K.set(r*(.2-.05*Math.sin(e*6.28+n*3)),0,0)),t.yaw=-r*1.3,t.mix=[[n?`Punch_Cross`:`Punch_Jab`,P*1.6,1]]})}).then(()=>{a&&H(i.clone().add(Z((Math.random()-.5)*.4,.15+Math.random()*.25,.15)),4,.42)})})(),()=>{a=!1,r.forEach(e=>{e.busy=!1,e.mix=null,e.yaw=0})}}let we=(e,t=!0)=>{L[e].dance=t},Te=Array.from({length:3},()=>{let e=new I(Kt,A);return e.scale.setScalar(.28),e.visible=!1,y.add(e),e}),Ee=Z(),K=Z(),De=Z(),Oe=new _,ke=new _;function Ae(e,t){let n=e.doll.B;e.root.updateMatrixWorld(!0);for(let r of[`l`,`r`]){let i=n[`upperarm_${r}`],a=n[`lowerarm_${r}`];i&&a&&(K.setFromMatrixPosition(i.matrixWorld),De.setFromMatrixPosition(a.matrixWorld).sub(K).normalize(),Ee.set(r===`l`?.25:-.25,1,.1).normalize().applyQuaternion(e.root.quaternion),Oe.setFromUnitVectors(De,Ee),ke.identity().slerp(Oe,t),i.parent.getWorldQuaternion(Oe),i.quaternion.premultiply(Oe.clone().invert().multiply(ke).multiply(Oe)),i.updateMatrixWorld(!0))}}let je=-9;function q(e){let t=P-e.qT,n=e.q+(t<1.2?e.amp*Math.exp(-7*t)*Math.cos(t*21):0);e.doll.poseMix(e.mix||[[e.dance?`Dance_Loop`:`Idle_Loop`,P+e.i*.7,1]]),e.doll.swish(P,1),e.root.position.copy(e.pos),e.foot!=null&&(e.root.position.y+=E.lift(e.foot)),e.root.rotation.set(0,e.yaw,e.tilt),e.root.scale.set(ae*(1+n*.5),ae*(1-n),ae*(1+n*.5)),e.arms>0&&Ae(e,e.arms),K.copy(e.pos).add(De.set(0,Rt*(1-n)+.1,0)).project(x),e.pin.style.transform=`translate(${((K.x*.5+.5)*i.clientWidth).toFixed(1)}px, ${((.5-K.y*.5)*i.clientHeight).toFixed(1)}px) translate(-50%, -100%)`,e.pin.classList.toggle(`on`,K.z<1)}let J={p:Z(0,9,0),d:46,yaw:0,pit:.2},Y={p:Z(0,9,0),d:46,yaw:0,pit:.2},Me=3.2,Ne=null,Pe=[],Fe=(e,t)=>Z(Math.sin(e)*Math.cos(t),Math.sin(t),Math.cos(e)*Math.cos(t)),Ie=(e,t,n)=>{for(let r=.5;r<n;r+=.22)if(u.high(e.x+t.x*r,e.z+t.z*r)>e.y+.25+t.y*r)return!1;return!0};function Le(e,{min:t=6,pad:n=1.35,side:r=0,cut:i=!1}={}){let a=new re().setFromPoints(e).getCenter(Z()),o=Math.tan(x.fov*Math.PI/360),s=null;Pe=e.map(e=>e.clone());for(let r of[0,.3,-.3,.6,-.6,.9,-.9])for(let i of[.2,.36,.08,.55,.75]){let c=Fe(r,i),l=Z(Math.cos(r),0,-Math.sin(r)),d=Z().crossVectors(c,l),f=0,p=0,m=0;for(let t of e)K.copy(t).sub(a),f=Math.max(f,Math.abs(K.dot(l))),p=Math.max(p,Math.abs(K.dot(d))),m=Math.max(m,K.dot(c));let h=Math.max(t,m+n*Math.max((p+.45)/o,(f+.5)/o/x.aspect/Wt)),g=e.filter(e=>!Ie(e,De.copy(a).addScaledVector(c,h).sub(e).normalize().clone(),h)).length,_=g*3+Math.abs(r)*.9+Math.abs(i-.2)*.9+Math.abs(r-Y.yaw)*.25+(u.high(a.x+c.x*h,a.z+c.z*h)>a.y+c.y*h-.5?9:0);(!s||_<s.cost)&&(s={cost:_,yaw:r,pit:i,d:h,hid:g})}return Y.p.copy(a),Y.d=s.d,Y.yaw=s.yaw,Y.pit=s.pit,Y.side=r,Me=3.2,i&&ze(),s}function Re(e){Y.p.set(-.5,10.4,-9),Y.d=50,Y.yaw=0,Y.pit=.2,Me=2.2,e&&ze()}let ze=()=>{J.p.copy(Y.p),J.d=Y.d,J.yaw=Y.yaw,J.pit=Y.pit};function Be(e,t=6.2){Ne=e==null?null:{c:L[e],d:t}}let He=[];function Ue(e){let t=i.querySelector(`#bmarks`);t.innerHTML=``,He=e.map(e=>{let n=document.createElement(`div`);return n.className=`bmark`+(e.on?` on`:``)+(e.big?` big`:``)+(e.end?` end`:``),n.dataset.id=e.id,n.innerHTML=`<i>${e.text===`?`?`?`:R(String(e.text))}</i>${e.end?`<em>${String(e.end).replace(/[0-9]+/g,e=>R(e))}</em>`:``}`,t.append(n),{e:n,p:e.at||k(e.id).add(Z(0,e.big?.62:e.text===`?`?.5:.02,.2))}})}let We=Z().crossVectors(Z(0,1,0),C).normalize(),Ge=Z().crossVectors(C,We).normalize();function Ke(e,t){let n=w.shadow.camera;Math.abs(n.right-t)>.01&&(n.left=n.bottom=-t,n.right=n.top=t,n.near=1,n.far=150,n.updateProjectionMatrix());let r=2*t/w.shadow.mapSize.x;w.target.position.set(0,0,0).addScaledVector(We,Math.round(e.dot(We)/r)*r).addScaledVector(Ge,Math.round(e.dot(Ge)/r)*r).addScaledVector(C,e.dot(C)),w.position.copy(w.target.position).addScaledVector(C,75)}let qe=l();function Je(){let e=l(),t=Math.min(.1,e-qe);qe=e,P=e;for(let e of[...N]){let t=P-e.t0,n=e.d>0?Q(t/e.d):1;e.fn(n,t),n>=1&&(N.delete(e),e.ok())}if(E.update(P,x.position,J.d>26?[]:Ne?[K.copy(Ne.c.pos).add(De.set(0,.3,0)).clone()]:Pe.filter(e=>![...E.hidden].some(t=>D[t].distanceTo(e)<.3))),Ne){Y.p.copy(Ne.c.pos).add(K.set(0,.7,0)),Y.d=Ne.d,Me=5;let e=Fe(Y.yaw,Y.pit);if(!Ie(Ne.c.pos,e,Y.d)){for(let[e,t]of[[0,.36],[.5,.3],[-.5,.3],[0,.7],[.9,.5],[-.9,.5],[0,1]])if(Ie(Ne.c.pos,Fe(e,t),Y.d)){Y.yaw=e,Y.pit=t;break}}}let r=1-Math.exp(-Me*t);J.p.lerp(Y.p,r),J.d=Math.exp($(Math.log(J.d),Math.log(Y.d),r)),J.yaw=$(J.yaw,Y.yaw,r),J.pit=$(J.pit,Y.pit,r),x.position.copy(J.p).addScaledVector(Fe(J.yaw,J.pit),J.d),x.lookAt(J.p);let a=P-je;if(a<.5){let e=.05*(1-a*2)**2;x.position.x+=e*Math.sin(a*60),x.position.y+=e*Math.sin(a*47)}x.updateMatrixWorld(),S.uT.value=P,m.sea.uIslTime.value=P,K.set(x.position.x-Math.sin(J.yaw)*390,x.position.y,x.position.z-Math.cos(J.yaw)*390).project(x),S.uHorizon.value=K.y*.5+.5,Ke(J.p,Q(J.d*.62,7,34));let o=0;for(let e of L)if(q(e),e.dizzy>0)for(let t=0;t<3&&o<3;t++){let n=Te[o++],r=P*5+t*2.09;n.visible=!0,n.position.copy(e.pos).add(K.set(Math.cos(r)*.22,Rt*.75,Math.sin(r)*.22+.1)),n.rotation.y=r}for(;o<3;o++)Te[o].visible=!1;for(let e of He)K.copy(e.p).project(x),e.e.style.transform=`translate(${((K.x*.5+.5)*i.clientWidth).toFixed(1)}px, ${((.5-K.y*.5)*i.clientHeight).toFixed(1)}px) translate(-50%, -50%)`;n.render(y,x)}function Ye(e,t,n){x.aspect=e/t,x.setViewOffset(e,t,-.075*e,0,e,t),S.uRes.value.set(e*n,t*n)}function Xe(){y.remove(u.group),ee.traverse(e=>e.geometry?.dispose()),w.shadow.map?.dispose(),L.forEach(e=>{e.pin.remove(),e.root.remove(e.doll.object)}),Ue([])}return{scene:y,cam:x,C:L,stand:k,run:F,wait:ie,hop:de,fall:be,place:ue,cheer:we,frame:Le,overview:Re,follow:Be,showMarks:Ue,mark:e=>i.querySelector(`#bmarks [data-id="${e}"]`),addCrown:E.addCrown,takeCrown:E.takeCrown,scare:E.scare,brew:E.brew,setFog:E.setFog,setSigns:E.setSigns,cloudAt:E.cloudAt,set:E,throwYarn:xe,rock:Se,brawl:Ce,draw:Je,resize:Ye,dispose:Xe,now:J,goal:Y,seen:e=>{let t=k(e);return Ie(t,Fe(0,.2),12)},puff:H}}export{gt as a,it as c,tt as d,_t as i,$e as l,qt as n,at as o,Vt as r,rt as s,Rt as t,et as u};