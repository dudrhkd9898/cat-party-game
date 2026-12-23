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
.pad .cells i.gone { background: #e4d6b4; }
.pad .run { margin-top: 18px; }
.pad .run .cells { height: 34px; }
.pad button:active { transform: translateY(3px); }
.pad button:focus-visible { outline: 3px solid #5a3427; outline-offset: 3px; }`,r=[],i=0;typeof addEventListener==`function`&&addEventListener(`devicemotion`,e=>{let t=e.accelerationIncludingGravity;if(!t||t.x==null||!r.length)return;let n=performance.now();Math.abs(Math.hypot(t.x,t.y,t.z)-9.8)>9&&n-i>90&&(i=n,r=r.filter(e=>e()))});function a(e,n,i){let a=document.createElement(`button`),o=document.createElement(`i`),s=document.createElement(`span`),c=0,l=0,u=0;a.className=`shake`,s.innerHTML=t(n.shake),a.append(o,s),e.append(a);let d=()=>{u=0,c!==l&&(l=c,i({t:`shk`,id:n.id,n:c}))},f=()=>a.isConnected?(c++,n.need&&(o.style.height=`${Math.min(100,c/n.need*100)}%`),navigator.vibrate?.(15),u||=setTimeout(d,80),!0):!1;r.push(f),a.onpointerdown=e=>{e.preventDefault(),f()},a.onkeydown=e=>{e.repeat||e.key!==` `&&e.key!==`Enter`||f()}}function o(e,n,r){e.className=`pad`,e.style.setProperty(`--me`,n.color);let i=n.sel??null,o=n.opts||[],s=n.pick&&o.length>3;if(e.innerHTML=`<div class="top"><span class="who">${t(`${n.slot+1}P`)} ${t(n.name)}</span><span><span class="stat">체력 ${t(n.stam)}</span><span class="stat">왕관 ${t(n.crowns)}</span></span></div><h2>${t(n.head||``)}</h2>${n.sub?`<p>${t(n.sub)}</p>`:``}`,n.shake){a(e,n,r);return}n.bar&&e.insertAdjacentHTML(`beforeend`,`<div class="run"><span class="cells" aria-hidden="true">${Array.from({length:Math.max(n.bar.max,n.stam)},(e,t)=>`<i${t<n.stam?``:` class="gone"`}></i>`).join(``)}</span><p>남은 체력 ${t(n.stam)}</p></div>`);let c=document.createElement(`div`);c.className=`opts`+(s?` two`:``);let l=null;for(let e of o){let a=document.createElement(`button`);a.dataset.v=e.v,n.pick?(a.classList.toggle(`on`,e.v===i),a.setAttribute(`aria-pressed`,e.v===i)):(e.main||o.length===1)&&(a.className=`go`,a.style.marginTop=`0`),a.disabled=!!e.off,e.bad&&a.classList.add(`bad`),a.innerHTML=t(e.b)+(e.s?`<small>${t(e.s)}</small>`:``),a.onclick=()=>{if(!n.pick)r({t:`act`,id:n.id,v:e.v});else{i=e.v;for(let e of c.children){let t=e.dataset.v===String(i);e.classList.toggle(`on`,t),e.setAttribute(`aria-pressed`,t)}l.disabled=!1,r({t:`sel`,id:n.id,v:i})}},c.append(a)}o.length&&e.append(c),n.pick&&(l=document.createElement(`button`),l.className=`go`,l.textContent=n.go,l.disabled=i==null,l.onclick=()=>r({t:`act`,id:n.id,v:i}),e.append(l))}export{o as n,t as r,n as t};