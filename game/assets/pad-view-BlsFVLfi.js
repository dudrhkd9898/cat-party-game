import{t as e}from"./en-glyph-DeKUliMk.js";var t=t=>String(t).replace(/[&<>]/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`})[e]).replace(/(?<![&#])\b[0-9A-Z]+(?![a-z;])|[0-9]+/g,t=>e(t)),n=`
.pad { --me: #2f6f86; text-align: center; word-break: keep-all; color: #5a3427; font: 18px/1.4 'Jua', sans-serif; }
.pad .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 14px; }
.pad .who { padding: 7px 14px 6px; border-radius: 30px; background: var(--me); color: #fff; font: 19px/1.1 'Kedu', 'Jua', sans-serif; }
.pad .stat { font: 18px/1.2 'Kedu', 'Jua', sans-serif; white-space: nowrap; }
.pad .stat + .stat { margin-left: 12px; }
.pad h2 { margin: 0; font: 27px/1.25 'Kedu', 'Jua', sans-serif; text-wrap: balance; }
.pad p { margin: 6px 0 0; min-height: 0; }
.pad .opts { display: grid; gap: 10px; margin-top: 16px; }
.pad .opts.two { grid-template-columns: 1fr 1fr; }
.pad button { min-height: 64px; padding: 10px 12px 8px; border: 0; border-radius: 24px; background: #ead9b4; color: #5a3427; font: 25px/1.15 'Kedu', 'Jua', sans-serif; touch-action: manipulation; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.pad button small { display: block; margin-top: 3px; font: 16px/1.25 'Jua', sans-serif; }
.pad button.bad small { color: #b0362b; }
.pad button.on { background: #ef8f35; color: #fff; box-shadow: 0 5px 0 #b9611b; }
.pad button.on small { color: #fff; }
.pad button.go { width: 100%; margin-top: 16px; min-height: 68px; border-radius: 34px; background: var(--me); color: #fff; box-shadow: 0 5px 0 #0003; font-size: 27px; }
.pad button:disabled { opacity: .45; }
.pad button.shake { position: relative; overflow: hidden; width: 100%; min-height: 190px; margin-top: 16px; border-radius: 34px; background: var(--me); color: #fff; box-shadow: 0 5px 0 #0003; font-size: 30px; }
.pad button.shake i { position: absolute; inset: auto 0 0; height: 0; background: #ffffff55; transition: height .12s; }
.pad button.shake span { position: relative; }
.pad .cells { display: flex; gap: 2px; height: 22px; }
.pad .cells i { flex: 1 1 0; border-radius: 4px; background: #2f7d6b; }
.pad .cells i.use { background: repeating-linear-gradient(135deg, #f0962f 0 4px, #ffc36f 4px 8px); }
.pad .cells i.q, .pad .key i.q { display: grid; place-items: center; background: #fff; box-shadow: inset 0 0 0 2px #8a6a4a; color: #8a6a4a; font: 14px/1 'Kedu', 'Jua', sans-serif; font-style: normal; }
.pad .key i.q { display: inline-grid; font-size: 11px; vertical-align: 1px; }
.pad .cells i.may { background: repeating-linear-gradient(135deg, #f0962f 0 2px, #2f7d6b 2px 8px); }
.pad .cells i.over { background: #fff; box-shadow: inset 0 0 0 2px #c5352a; }
.pad .cells i.pad0 { background: none; }
.pad .cells i.gone { background: #e4d6b4; }
.pad .line, .pad button.line { display: grid; grid-template-columns: var(--lw, 46px) 1fr 80px; align-items: center; gap: 8px; text-align: left; }
.pad .now { margin-top: 10px; padding: 0 12px; font: 19px/1.1 'Kedu', 'Jua', sans-serif; }
.pad .now + .opts { gap: 6px; margin-top: 7px; }
.pad .now ~ .go { position: sticky; bottom: 8px; margin-top: 12px; min-height: 60px; }
.pad .now ~ .go:disabled { opacity: 1; background: #d9c69c; box-shadow: none; }
.pad .now .cells { height: 26px; }
.pad .line > :last-child { text-align: right; }
.pad button.line { min-height: 50px; padding: 5px 12px 4px; border-radius: 16px; background: #fff6dd; box-shadow: inset 0 0 0 2px #e2cf9f; font-size: 22px; }
.pad button.line > :first-child, .pad button.line em { white-space: nowrap; }
.pad button.line em { font: 18px/1.1 'Kedu', 'Jua', sans-serif; }
.pad button.line.bad em { color: #b0362b; }
.pad button.line small { margin-top: 2px; font-size: 15px; line-height: 1.15; }
.pad button.line.on { background: #fff; color: inherit; box-shadow: inset 0 0 0 4px var(--me); }
.pad button.line.on small, .pad button.line.bad small { color: inherit; }
.pad .key { display: flex; justify-content: center; gap: 14px; margin-top: 6px; font-size: 16px; }
.pad .key i { display: inline-block; width: 14px; height: 14px; margin-right: 5px; border-radius: 4px; vertical-align: -2px; background: #2f7d6b; }
.pad .key i.use { background: repeating-linear-gradient(135deg, #f0962f 0 4px, #ffc36f 4px 8px); }
.pad .key i.over { background: #fff; box-shadow: inset 0 0 0 2px #c5352a; }
@media (max-height: 610px) { .pad .top { margin-bottom: 6px; } .pad h2 { font-size: 23px; } .pad .key { margin-top: 2px; font-size: 14px; } .pad .now { margin-top: 5px; } .pad .now .cells, .pad .cells { height: 17px; } .pad .now + .opts { gap: 4px; margin-top: 4px; } .pad button.line { min-height: 42px; padding: 3px 12px 2px; } .pad button.line small { margin-top: 0; font-size: 14px; } .pad .now ~ .go { min-height: 50px; margin-top: 8px; } }
.pad .run { margin-top: 18px; }
.pad .run .cells { height: 34px; }
.pad button:active { transform: translateY(3px); }
.pad button:focus-visible { outline: 3px solid #5a3427; outline-offset: 3px; }`,r=[],i=0;typeof addEventListener==`function`&&addEventListener(`devicemotion`,e=>{let t=e.accelerationIncludingGravity;if(!t||t.x==null||!r.length)return;let n=performance.now();Math.abs(Math.hypot(t.x,t.y,t.z)-9.8)>9&&n-i>90&&(i=n,r=r.filter(e=>e()))});function a(e,n,i){let a=document.createElement(`button`),o=document.createElement(`i`),s=document.createElement(`span`),c=0,l=0,u=0;a.className=`shake`,s.innerHTML=t(n.shake),a.append(o,s),e.append(a);let d=()=>{u=0,c!==l&&(l=c,i({t:`shk`,id:n.id,n:c}))},f=()=>a.isConnected?(c++,n.need&&(o.style.height=`${Math.min(100,c/n.need*100)}%`),navigator.vibrate?.(15),u||=setTimeout(d,80),!0):!1;r.push(f),a.onpointerdown=e=>{e.preventDefault(),f()},a.onkeydown=e=>{e.repeat||e.key!==` `&&e.key!==`Enter`||f()}}var o=3,s=e=>e.use+e.q;function c(e,t,n){let r=s(t),i=Math.max(e,r),a=[];for(let o=0;o<n;o++){let n=i-1-o;a.push(o>=r&&o>=e?`pad0`:o>=e?`over`:n<t.use?`use`:n<r?`q`:n<t.hi?`may`:``)}return`<span class="cells" aria-hidden="true">${a.map(e=>`<i${e?` class="${e}"`:``}>${e===`q`?`?`:``}</i>`).join(``)}</span>`}var l=(e,t)=>t>e?`${e}~${t}`:`${e}`,u=(e,t)=>t.use>e?`${t.use-e} 부족`:s(t)>e?`부족`:t.qAny?`? 남음`:`${l(Math.max(0,e-t.hi),e-t.use)} 남음`,d=e=>`${e.qAny?e.useHi?`${l(e.use,e.useHi)}+?`:`?`:l(e.use,e.hi)} 사용`;function f(e,n,r){e.className=`pad`,e.style.setProperty(`--me`,n.color);let i=n.sel??null,l=n.opts||[],f=n.pick&&l.length>3;if(e.innerHTML=`<div class="top"><span class="who">${t(`${n.slot+1}P`)} ${t(n.name)}</span><span><span class="stat">체력 ${t(n.stam)}</span><span class="stat">왕관 ${t(n.crowns)}</span></span></div><h2>${t(n.head||``)}</h2>${n.sub?`<p>${t(n.sub)}</p>`:``}`,n.shake){a(e,n,r);return}let p=l.some(e=>e.bar),m=p?Math.max(1,n.stam+Math.min(o,Math.max(0,...l.map(e=>e.bar?s(e.bar)-n.stam:0)))):0;p&&e.style.setProperty(`--lw`,l.some(e=>e.b.length>3)?`84px`:`46px`),p&&e.insertAdjacentHTML(`beforeend`,`<div class="key"><span><i></i>남음</span><span><i class="use"></i>사용</span>${l.some(e=>e.bar?.qAny)?`<span><i class="q">?</i>안 밟은 칸 ${t(n.unk||`1~4`)}</span>`:``}${l.some(e=>e.bar&&s(e.bar)>n.stam)?`<span><i class="over"></i>부족</span>`:``}</div><div class="line now"><span>지금</span>${c(n.stam,{use:0,q:0,hi:0},m)}<span>체력 ${t(n.stam)}</span></div>`),n.bar&&e.insertAdjacentHTML(`beforeend`,`<div class="run"><span class="cells" aria-hidden="true">${Array.from({length:Math.max(n.bar.max,n.stam)},(e,t)=>`<i${t<n.stam?``:` class="gone"`}></i>`).join(``)}</span><p>남은 체력 ${t(n.stam)}</p></div>`);let h=document.createElement(`div`);h.className=`opts`+(f&&!p?` two`:``);let g=null;for(let e of l){let a=document.createElement(`button`);a.dataset.v=e.v,n.pick?(a.classList.toggle(`on`,e.v===i),a.setAttribute(`aria-pressed`,e.v===i)):(e.main||l.length===1)&&(a.className=`go`,a.style.marginTop=`0`),a.disabled=!!e.off,e.bad&&a.classList.add(`bad`),a.innerHTML=t(e.b)+(e.s?`<small>${t(e.s)}</small>`:``),e.bar&&(a.classList.add(`line`),a.setAttribute(`aria-label`,`${e.b}, 체력 ${d(e.bar)}, ${u(n.stam,e.bar)}${e.s?`, ${e.s}`:``}`),a.innerHTML=`<span>${t(e.b)}</span><span>${c(n.stam,e.bar,m)}${e.s?`<small>${t(e.s)}</small>`:``}</span><em>${t(u(n.stam,e.bar))}<small>${t(d(e.bar))}</small></em>`),a.onclick=()=>{if(!n.pick)r({t:`act`,id:n.id,v:e.v});else{i=e.v;for(let e of h.children){let t=e.dataset.v===String(i);e.classList.toggle(`on`,t),e.setAttribute(`aria-pressed`,t)}g.disabled=!1,r({t:`sel`,id:n.id,v:i})}},h.append(a)}l.length&&e.append(h),n.pick&&(g=document.createElement(`button`),g.className=`go`,g.textContent=n.go,g.disabled=i==null,g.onclick=()=>r({t:`act`,id:n.id,v:i}),e.append(g))}export{f as n,t as r,n as t};