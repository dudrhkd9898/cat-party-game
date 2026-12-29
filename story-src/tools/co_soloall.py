# 혼자 하기로 이야기를 차례로 끝까지(진짜 단추로 고르고 봇이 풂). python3 co_soloall.py 1,2,3 — 사진은 shots/$OUT/챕터_번호.png
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
L=[int(x) for x in (sys.argv[1] if len(sys.argv)>1 else ','.join(map(str,range(1,16)))).split(',')]; T='/home/claude/ch1/shots/'+os.environ.get('OUT','sa')+'/'; os.makedirs(T,exist_ok=True); EV=float(os.environ.get('EVERY','9')); LIM=float(os.environ.get('LIM','300')); O=json.loads(os.environ.get('BOT','{}'))
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000)
def press(g,s,t):
    v=g.evaluate("([s,t])=>{const b=[...document.querySelectorAll(s)].find(e=>e.innerText.replace(/\\s+/g,' ').includes(t)&&e.offsetParent!==null); if(!b) return false; b.click(); return true;}",[s,t])
    if not v: print('   단추 없음:',s,t)
    return v
VS="(()=>{const {V,LOG}=__v0,k=sessionStorage.getItem('nb-kid');let n=0,s=0;for(const [,q] of LOG)for(const e of q.ev.values()){n++;s+=JSON.stringify(e).length}return {coins:Object.values(V.coins[k]||{}).reduce((a,[v])=>a+v,0),notes:(V.notes[k]||[]).length,events:n,bytes:s,ls:(localStorage.getItem('nb-vault')||'').length,kinds:(V.notes[k]||[]).filter(e=>e.ch===__t.ch).reduce((a,e)=>{const q=(e.kind+' '+(e.q||''))+(e.ok===false?' x':'');a[q]=(a[q]||0)+1;return a},{})}})()"
with sync_playwright() as p:
    c=Class(p,'A'+str(int(time.time())%1000000),tv=None,pads=((800,1165),),quick=True); g=c.G[0]; NET=[0,0]; g.on('response',lambda r:(NET.__setitem__(0,NET[0]+int(r.headers.get('content-length') or 0)),NET.__setitem__(1,NET[1]+1))); ready(g); g.wait_for_timeout(3000); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1500); press(g,'#home button','모래'); g.wait_for_timeout(2500); ready(g); g.wait_for_timeout(1500)
    if os.environ.get('LV'): g.evaluate("(v)=>{const k=sessionStorage.getItem('nb-kid');__v0.add('set',{s:'lvfix',v:1});for(const sj of ['국','수'])__v0.add('lv',{k,sj,v});}",int(os.environ['LV'])); g.wait_for_timeout(300)
    for ch in L:
        n0=len(c.err); NET[:]=[0,0]; g.wait_for_function("[...document.querySelectorAll('#home button')].some(b=>b.innerText.includes('이야기 고르기')&&b.offsetParent)",timeout=60000); press(g,'#home button','이야기 고르기'); g.wait_for_timeout(700); g.evaluate("(n)=>document.querySelectorAll('#atlas .mp')[n].click()",ch); g.wait_for_timeout(400); g.evaluate("[...document.querySelectorAll('#atlas .keys button')].find(b=>b.innerText.includes('처음부터')).click()"); g.wait_for_timeout(1500)
        g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%ch,timeout=170000); g.evaluate("__t.G.blind=true"); g.wait_for_function('__t.G.playing',timeout=60000); g.evaluate("async(o)=>{ await import('./bot.js'); Object.assign(bot,o); }",O); t0=time.time(); nxt=time.time()+5; k=0; mx=[0,0,0,0]; prev=None; st=time.time(); r='시간 넘음'
        while time.time()-t0<LIM:
            g.wait_for_timeout(600); s=g.evaluate('bot.state()')
            if time.time()>nxt:
                g.evaluate('bot.on=false'); g.wait_for_timeout(60); c.snap(g,f'{T}{ch:02d}_{k:02d}.png'); R=g.evaluate('(()=>{const r=__t.G.R.info;return [r.render.calls,r.render.triangles,r.memory.textures,r.memory.geometries]})()'); mx=[max(a,b) for a,b in zip(mx,R)]; g.evaluate('bot.on=true'); k+=1; nxt=time.time()+EV
            sig=json.dumps(g.evaluate('[bot.seen.size,__t.X.n,__t.S.step]'))
            if sig!=prev: prev=sig; st=time.time()
            if time.time()-st>40: r='멈춤 '+json.dumps(s,ensure_ascii=False)[:500]; break
            if s['s']=='free': g.wait_for_timeout(4000); r='끝까지 감'; break
            if any(e[1].startswith('ERR') for e in c.err[n0:]): r='오류'; break
        g.evaluate('bot.on=false'); c.snap(g,f'{T}{ch:02d}_z.png'); print(ch,r,'그리기',mx,'받은 것',round(NET[0]/1e6,1),'MB',NET[1],'개',round(time.time()-t0),'초',json.dumps(g.evaluate(VS),ensure_ascii=False),c.err[n0:][:2],flush=True)
        g.evaluate("sessionStorage.setItem('nb-back','0')"); g.reload(); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1800)
        if g.evaluate("document.querySelector('#home').hidden"): print('   첫 화면이 안 나옴'); c.snap(g,f'{T}{ch:02d}_home.png'); break
    print('도장 없는 문제',json.dumps(g.evaluate("(async(L)=>{const S=await import('./js/stamp.js'),B=await import('./js/book.js'),k=sessionStorage.getItem('nb-kid'),T=S.stamps(k);return L.flatMap(n=>B.BOOK[n].P.filter(p=>!T[n+'|'+p[0]]).map(p=>n+' '+p[1]))})"+'('+json.dumps(L)+')'),ensure_ascii=False)); g.screenshot(path=T+'home.png'); press(g,'#home button','내 도감'); g.wait_for_timeout(500); press(g,'#album nav button','도장'); g.wait_for_timeout(500); g.screenshot(path=T+'stamps.png'); c.close()
