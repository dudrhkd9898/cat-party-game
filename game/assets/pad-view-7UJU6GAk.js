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
.pad button.go:disabled { opacity: .45; }
.pad button:active { transform: translateY(3px); }
.pad button:focus-visible { outline: 3px solid #5a3427; outline-offset: 3px; }`;function r(e,n,r){e.className=`pad`,e.style.setProperty(`--me`,n.color);let i=n.sel??null,a=n.opts||[],o=n.pick&&a.length>2;e.innerHTML=`<div class="top"><span class="who">${t(`${n.slot+1}P`)} ${t(n.name)}</span><span><span class="stat">체력 ${t(n.stam)}</span><span class="stat">왕관 ${t(n.crowns)}</span></span></div><h2>${t(n.head||``)}</h2>${n.sub?`<p>${t(n.sub)}</p>`:``}`;let s=document.createElement(`div`);s.className=`opts`+(o?` two`:``);let c=null;for(let e of a){let a=document.createElement(`button`);a.dataset.v=e.v,n.pick?(a.classList.toggle(`on`,e.v===i),a.setAttribute(`aria-pressed`,e.v===i)):(a.className=`go`,a.style.marginTop=`0`),e.bad&&a.classList.add(`bad`),a.innerHTML=t(e.b)+(e.s?`<small>${t(e.s)}</small>`:``),a.onclick=()=>{if(!n.pick)r({t:`act`,id:n.id,v:e.v});else{i=e.v;for(let e of s.children){let t=e.dataset.v===String(i);e.classList.toggle(`on`,t),e.setAttribute(`aria-pressed`,t)}c.disabled=!1,r({t:`sel`,id:n.id,v:i})}},s.append(a)}a.length&&e.append(s),n.pick&&(c=document.createElement(`button`),c.className=`go`,c.textContent=n.go,c.disabled=i==null,c.onclick=()=>r({t:`act`,id:n.id,v:i}),e.append(c))}export{r as n,t as r,n as t};